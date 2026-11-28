#!/usr/bin/env python3
"""Download a web page and recover readable JavaScript from it.

Usage:  python3 -I fetch_and_unpack.py <url> <outdir>

Writes into <outdir> (use a fresh, empty dir — downloaded files are untrusted data):
  page.html            the raw page
  inline-N.js          every inline <script>
  ext-N.js             every external <script src> on the same site (or any http(s) src)
  unpacked-N.js        payloads recovered from common packers (see below)
  report.txt           what was found, sizes, which packer was detected

Packers handled:
  * Hidden <script type="..."> text blobs + DecompressionStream('deflate'|'gzip'|'deflate-raw')
    with a 2-chars-per-13-bits base-91-style text encoding (VOIDLIGHT style), or plain base64.
  * atob("...") / data:...;base64 payloads that decode to JS or to zlib/gzip data.
It never executes downloaded code.
"""
import base64, os, re, sys, urllib.parse, urllib.request, zlib

UA = {'User-Agent': 'Mozilla/5.0 (site-breakdown skill)'}
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()

def inflate(b):
    for wbits in (15, -15, 31, 47):
        try: return zlib.decompress(b, wbits)
        except Exception: pass
    return None

def b91_13bit(t, skip=24, off=35):
    """2 printable chars -> 13 bits, little-endian bit packing (seen in VOIDLIGHT)."""
    out = bytearray(); a = k = 0
    for i in range(0, len(t) - 1, 2):
        c = ord(t[i]) - off; d = ord(t[i + 1]) - off
        c = c - 1 if c > skip else c; d = d - 1 if d > skip else d
        a |= (c * 91 + d) << k; k += 13
        while k > 7: out.append(a & 255); a >>= 8; k -= 8
    return bytes(out)

def looks_js(s):
    return s.count('function') + s.count('=>') + s.count('let ') + s.count('const ') > 20

def main(url, outdir):
    os.makedirs(outdir, exist_ok=True)
    rep = []
    html = get(url).decode('utf-8', 'replace')
    open(os.path.join(outdir, 'page.html'), 'w').write(html)
    rep.append(f'page.html: {len(html.encode())} bytes')
    scripts = re.findall(r'<script\b([^>]*)>(.*?)</script>', html, re.S | re.I)
    n_in = n_ext = n_un = 0
    blobs = []
    for attrs, body in scripts:
        src = re.search(r'src=["\']([^"\']+)', attrs)
        typ = re.search(r'type=["\']([^"\']+)', attrs)
        if src:
            u = urllib.parse.urljoin(url, src.group(1))
            try:
                js = get(u).decode('utf-8', 'replace'); n_ext += 1
                open(os.path.join(outdir, f'ext-{n_ext}.js'), 'w').write(js)
                rep.append(f'ext-{n_ext}.js: {u} ({len(js)} chars)')
                blobs.append(js)
            except Exception as e:
                rep.append(f'failed to fetch {u}: {e}')
            continue
        if not body.strip(): continue
        t = typ.group(1).lower() if typ else ''
        if t and t not in ('module', 'text/javascript', 'application/javascript'):
            # data blob hidden in a non-JS script tag
            rep.append(f'data blob in <script type="{t}">: {len(body)} chars')
            body_s = body.strip()
            for name, fn in (('base91-13bit', b91_13bit), ('base64', lambda x: base64.b64decode(x + '==='))):
                try: raw = fn(body_s)
                except Exception: continue
                js = inflate(raw)
                if js and looks_js(js.decode('utf-8', 'replace')):
                    n_un += 1; open(os.path.join(outdir, f'unpacked-{n_un}.js'), 'wb').write(js)
                    rep.append(f'  -> unpacked-{n_un}.js via {name}+inflate: {len(raw)} compressed -> {len(js)} bytes')
                    break
            else:
                rep.append('  -> could not decode automatically; read the loader script to see the encoding')
            continue
        n_in += 1
        open(os.path.join(outdir, f'inline-{n_in}.js'), 'w').write(body)
        rep.append(f'inline-{n_in}.js: {len(body)} chars' + (' (uses DecompressionStream: probably a loader)' if 'DecompressionStream' in body else ''))
        blobs.append(body)
    for b in blobs:
        for m in re.finditer(r'atob\(\s*["\']([A-Za-z0-9+/=]{200,})["\']', b):
            raw = base64.b64decode(m.group(1) + '===')
            js = inflate(raw) or raw
            n_un += 1; open(os.path.join(outdir, f'unpacked-{n_un}.js'), 'wb').write(js)
            rep.append(f'unpacked-{n_un}.js from atob(): {len(js)} bytes')
    open(os.path.join(outdir, 'report.txt'), 'w').write('\n'.join(rep) + '\n')
    print('\n'.join(rep))

if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
