#!/usr/bin/env python3
"""Quick technique survey of a (minified) JS file: which browser APIs and graphics/audio tricks it uses.

Usage: python3 -I survey.py <file.js> [--shaders]
--shaders also prints every GLSL-looking string (#version / gl_FragColor / void main) so you can read the look.
"""
import re, sys
GROUPS = {
 'Graphics API': ['webgl2', "'webgl'", 'getContext(\'2d\'', 'WebGPU', 'navigator.gpu', 'OffscreenCanvas', 'THREE.', 'PIXI', 'babylon'],
 'GL features': ['createFramebuffer', 'TEXTURE_CUBE_MAP', 'COMPARE_REF_TO_TEXTURE', 'drawArraysInstanced', 'drawElementsInstanced', 'vertexAttribDivisor', 'EXT_color_buffer_float', 'HALF_FLOAT', 'DEPTH_COMPONENT', 'texImage3D', 'transformFeedback'],
 'Shader tricks': ['bayer', 'dither', 'aces', 'bloom', 'vignette', 'fog', 'grain', 'raymarch', 'sdf', 'smoothstep', 'fract(sin', 'texelFetch', 'shadow'],
 'Procedural': ['noise', 'fbm', 'voronoi', 'worley', 'perlin', 'simplex', '0x6D2B79F5', 'Math.imul', 'seed', 'lathe', 'function*', 'yield'],
 'Audio': ['AudioContext', 'createOscillator', 'createBiquadFilter', 'createConvolver', 'createDynamicsCompressor', 'createBufferSource', 'createWaveShaper', 'createStereoPanner', 'AudioWorklet', 'exponentialRampToValueAtTime'],
 'Input/platform': ['pointerdown', 'touchstart', 'keydown', 'getGamepads', 'requestPointerLock', 'devicePixelRatio', 'safe-area-inset', 'localStorage', 'IndexedDB', 'Worker('],
 'Loop/packing': ['requestAnimationFrame', 'performance.now', 'DecompressionStream', 'CompressionStream', 'atob(', 'eval(', 'new Function('],
}
def main(path, shaders):
    s = open(path, encoding='utf-8', errors='replace').read()
    print(f'{path}: {len(s)} chars, ~{s.count(chr(10))+1} lines')
    low = s.lower()
    for g, keys in GROUPS.items():
        hits = [(k, low.count(k.lower())) for k in keys]
        hits = [f'{k}×{n}' for k, n in hits if n]
        if hits: print(f'  {g}: ' + ', '.join(hits))
    names = sorted(set(re.findall(r"""(?:bQ|bake|makeTexture|genTexture)\(\s*['"](\w+)['"]""", s)))
    if names: print('  named generators/materials:', ', '.join(names))
    if shaders:
        for m in re.finditer(r'(`[^`]*(?:void main|gl_FragColor|#version)[^`]*`|\'[^\']*(?:void main|#version)[^\']*\')', s):
            print('\n----- shader @', m.start(), '-----\n', m.group(0)[:4000])
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(sys.argv[1], '--shaders' in sys.argv)
