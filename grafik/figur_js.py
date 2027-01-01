"""figur_js.py <folder with figur.npz and maps> <www/js/street-figur.js>: packs the figure for the game."""
import sys, json, base64, io
import numpy as np
from PIL import Image
d = np.load(sys.argv[1] + '/figur.npz'); b = lambda a: base64.b64encode(a.tobytes()).decode()
def pic(f, **q):
    o = io.BytesIO(); Image.open(f).save(o, 'WEBP', method=6, **q); print(f, len(o.getvalue()) // 1024, 'KB'); return base64.b64encode(o.getvalue()).decode()
out = {'p': b(np.round(d['P'] * 16000).astype('<i2')), 'n': b(np.round(d['N'] * 127).astype('i1')), 't': b(np.round(np.clip(d['U'], 0, 1) * 65535).astype('<u2')),
       'j': b(d['J']), 'w': b(d['W']), 'k': b(d['K']), 'i': b(d['I'].astype('<u2')),
       'normal': pic(sys.argv[1] + '/figur-n.png', quality=95, use_sharp_yuv=True), 'mask': pic(sys.argv[1] + '/figur-m.png', lossless=True)}
run = json.load(open(sys.argv[1] + '/run.json'))                               # jog and sprint, see lauf.py
out['run'] = {k: {'n': v['n'], 'stride': v['stride'], 'y': v['y'], 'q': b(np.round(np.array(v['q']) * 32000).astype('<i2'))} for k, v in run.items()}
s = 'window.StreetFigur=' + json.dumps(out, separators=(',', ':')) + ';\n'; open(sys.argv[2], 'w').write(s); print(len(s) // 1024, 'KB')
