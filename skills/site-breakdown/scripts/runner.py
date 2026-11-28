#!/usr/bin/env python3
"""Run every stage prompt in <site>/stages.json through Claude Code headlessly and save the REAL outputs.

Usage:  python3 -I runner.py <site_dir> <stage_id> [<stage_id> ...]
Stages listed in one call run in order (use that for chains where a stage has "prev").
Run two invocations in parallel for independent lanes (see run-all.sh).

For each stage it writes <site>/stages/<id>/:
  sent-K.txt     exactly what was sent for message K
  reply-K.md     Claude's final reply for message K (shown on the prompts page)
  turn-K.html    snapshot of index.html after message K (file stages only)
  index.html     the final result (file stages only), plus any extra files Claude made
  thumb.png      screenshot from the smoke test
  status.json    {state, started, finished, turns:[{prompt,secs,exit}], errors, bytes, lines, files}

Prompt text: stage.sendAs[i] if given, else stage.prompts[i] with [brackets] unwrapped
(keep a bracket literal by writing it as [[like this]]). {{SNIPPET}} is replaced with
<site>/stages/_snippet.txt. Env: CLAUDE_BIN (default "claude"), TURN_TIMEOUT (default 1700 s).
"""
import json, os, re, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
CLAUDE = os.environ.get('CLAUDE_BIN', 'claude')
TURN_TIMEOUT = os.environ.get('TURN_TIMEOUT', '1700')

def unwrap(text):
    text = text.replace('[[', '\x01').replace(']]', '\x02')
    text = re.sub(r'\[([^\]\n]{1,160})\]', r'\1', text)
    return text.replace('\x01', '[').replace('\x02', ']')

def message(root, s, i):
    t = (s.get('sendAs') or [None] * len(s['prompts']))[i] or unwrap(s['prompts'][i])
    snip = os.path.join(root, 'stages', '_snippet.txt')
    if '{{SNIPPET}}' in t and os.path.exists(snip):
        t = t.replace('{{SNIPPET}}', open(snip).read())
    return t

def notes(s, turn):
    if not s.get('file', True):
        return "\n\n(Run notes, not part of the learner's message: reply in chat only; don't create or edit any files. Use Markdown.)"
    if turn > 0:
        return ("\n\n(Run notes: keep working on ./index.html in this directory, same rules as before: one self-contained file, "
                "verify it loads with no page errors. Your final message is your chat reply to the learner.)")
    prev = (f" The learner's code from the previous step is at ../{s['prev']}/index.html. Copy it to ./index.html first and extend it; "
            "that is the code they're referring to.") if s.get('prev') else ''
    return ("\n\n(Run notes, not part of the learner's message: work only in the current directory. Save the result as ONE self-contained "
            "./index.html: no CDNs, no external files, no network requests." + prev +
            " Any extra files (e.g. a build script and its output) go in this directory too. If Playwright + Chromium are available, "
            "open the file via file:// in headless Chromium, wait a few seconds and make sure there are no page errors; fix any you find. "
            "Don't start servers. Your final message is shown to the learner as your chat reply: explain what you built and the key ideas, "
            "concisely, in Markdown.)")

def save(d, st): json.dump(st, open(os.path.join(d, 'status.json'), 'w'), indent=1)

def run(root, s):
    d = os.path.join(root, 'stages', s['id']); os.makedirs(d, exist_ok=True)
    st = {'state': 'running', 'started': time.time(), 'turns': []}; save(d, st)
    for k, pi in enumerate(s.get('runs', [0])):
        prompt = message(root, s, pi) + notes(s, k)
        open(os.path.join(d, f'sent-{k+1}.txt'), 'w').write(prompt)
        t0 = time.time()
        cmd = ['timeout', TURN_TIMEOUT, CLAUDE, '-p', '--permission-mode', 'bypassPermissions'] + (['--continue'] if k else [])
        r = subprocess.run(cmd, cwd=d, input=prompt, capture_output=True, text=True)
        reply = r.stdout.strip() or ('(no reply, exit %d)\n%s' % (r.returncode, r.stderr[-1500:]))
        open(os.path.join(d, f'reply-{k+1}.md'), 'w').write(reply)
        idx = os.path.join(d, 'index.html')
        if s.get('file', True) and os.path.exists(idx):
            subprocess.run(['cp', idx, os.path.join(d, f'turn-{k+1}.html')])
        st['turns'].append({'prompt': pi, 'secs': round(time.time() - t0), 'exit': r.returncode}); save(d, st)
    idx = os.path.join(d, 'index.html')
    if s.get('file', True) and os.path.exists(idx):
        try:
            r = subprocess.run(['node', os.path.join(HERE, 'smoke.cjs'), idx, os.path.join(d, 'thumb.png')], capture_output=True, text=True, timeout=120)
            st['errors'] = json.loads(r.stdout.strip().splitlines()[-1])
        except Exception as e:
            st['errors'] = [f'smoke test unavailable: {e}'[:200]]
        txt = open(idx, encoding='utf-8', errors='replace').read()
        st['bytes'] = len(txt.encode()); st['lines'] = txt.count('\n') + 1
    st['files'] = sorted(f for f in os.listdir(d) if not f.startswith(('sent-', 'reply-', 'status', 'turn-', 'thumb')))
    st['state'] = 'done' if st['turns'] and all(t['exit'] == 0 for t in st['turns']) else 'failed'
    st['finished'] = time.time(); save(d, st)
    return st['state']

if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    root = os.path.abspath(sys.argv[1])
    stages = {s['id']: s for s in json.load(open(os.path.join(root, 'stages.json')))}
    for sid in sys.argv[2:]:
        print(sid, run(root, stages[sid]), flush=True)
