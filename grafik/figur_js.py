"""figur_js.py <folder with figur.npz and maps> <www/js/street-figur.js>: packs the figure for the game."""
import sys, json, base64, io
import numpy as np
from PIL import Image
import figur_teile as T
from figur_bau import KIND
d = np.load(sys.argv[1] + '/figur.npz'); b = lambda a: base64.b64encode(a.tobytes()).decode()
def pic(f, **q):
    o = io.BytesIO(); Image.open(f).save(o, 'WEBP', method=6, **q); print(f, len(o.getvalue()) // 1024, 'KB'); return base64.b64encode(o.getvalue()).decode()
def mesh(q, worn):
    o = {'p': b(np.round(d[q + 'P'] * 16000).astype('<i2')), 'n': b(np.round(d[q + 'N'] * 127).astype('i1')), 'i': b(d[q + 'I'].astype('<u2'))}; j, w = d[q + 'J'], d[q + 'W']
    if worn: o['t'] = b(np.round(np.clip(d[q + 'U'], 0, 1) * 255).astype('u1'))                 # shade and gloss
    else: o['t'] = b(np.round(np.clip(d[q + 'U'], 0, 1) * 65535).astype('<u2')); o['k'] = b(d[q + 'K'])
    if (w[:, 0] == 255).all() and len(set(j[:, 0])) == 1: o['b'] = int(j[0, 0])                 # hangs on a single joint
    else: o['j'] = b(j); o['w'] = b(w)
    return o
out = {'body': [mesh(q, False) for q in ('', 'L')], 'worn': {n: {'kind': KIND.index(v[4]), 'lod': [mesh(f'{q}{n}:', True) for q in ('', 'L')]} for n, v in T.PARTS.items()},
       'normal': pic(sys.argv[1] + '/figur-n.png', quality=95, use_sharp_yuv=True), 'mask': pic(sys.argv[1] + '/figur-m.png', lossless=True)}
run = json.load(open(sys.argv[1] + '/run.json'))                               # jog and sprint, see lauf.py
out['run'] = {k: {'n': v['n'], 'stride': v['stride'], 'y': v['y'], 'q': b(np.round(np.array(v['q']) * 32000).astype('<i2'))} for k, v in run.items()}
s = 'window.StreetFigur=' + json.dumps(out, separators=(',', ':')) + ';\n'; open(sys.argv[2], 'w').write(s); print(len(s) // 1024, 'KB')
