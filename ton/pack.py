"""Cuts the free recordings in quellen.txt into www/js/street-sounds.js.

    python3 pack.py <folder with {id}.mp3>

Needs numpy and ffmpeg. Every source is CC0 on freesound.org.
"""
import base64, json, pathlib, subprocess, sys
import numpy as np

SR = 32000
here = pathlib.Path(__file__).resolve().parent
src = pathlib.Path(sys.argv[1]).resolve()

# name: (peak, [(source, start, length, fade out)])
CUTS = {
    'kick':   (.95, [(515908, 19.00, .30, .18), (515908, 20.53, .30, .18), (515908, 8.09, .30, .18), (515908, 22.12, .30, .18)]),
    'tap':    (.80, [(521825, .55, .20, .12), (521825, 7.81, .20, .12), (521825, 11.64, .20, .12), (521825, 4.96, .20, .12), (521825, 9.02, .20, .12)]),
    'thump':  (.95, [(816823, .57, .42, .28), (261267, .05, .30, .2)]),
    'net':    (.60, [(816989, .12, .56, .2), (813410, 1.34, .58, .2)]),
    'fence':  (.75, [(575388, 20.81, .85, .4), (575388, 15.21, .9, .4), (189220, 2.35, .7, .35), (189220, 6.22, .65, .3)]),
    'frame':  (.80, [(406490, 0, 1.15, .7), (617148, 0, .5, .35)]),
    'bounce': (.80, [(503126, 1.61, .24, .14), (503126, 3.09, .24, .14), (816839, 2.60, .24, .14)]),
    'step':   (.60, [(888083, .44, .15, .07), (888083, 1.01, .17, .07), (888083, 4.33, .14, .07), (888083, 6.95, .13, .07), (888083, 3.37, .14, .07)]),
    'squeak': (.50, [(376823, 36.96, .17, .06), (376823, 41.05, .16, .06), (187343, .05, .2, .08)]),
    'slide':  (.65, [(504383, .06, .78, .3), (630008, 0, .42, .2)]),
    'effort': (.70, [(511023, 9.06, .24, .08), (511023, 18.28, .18, .07), (511023, 22.28, .2, .08), (511023, 13.75, .22, .08)]),
    'hurt':   (.60, [(803168, 4.26, .28, .1), (803168, 8.73, .25, .1)]),
    'hey':    (.70, [(557375, 4.10, .88, .2), (557375, 7.84, .74, .2)]),
    'pfiff':  (.55, [(538422, .02, .36, .05), (218318, .12, .62, .1)]),
    'ooh':    (.80, [(870650, .35, 2.1, .6), (763876, .95, 1.9, .7), (324898, .60, 1.9, .7)]),
    'jubel':  (.85, [(511788, .05, 2.1, .9), (511788, 3.90, 2.2, .9), (852097, 0, 4.2, 1.6)]),
    'sigh':   (.75, [(619007, .18, 1.6, .6)]),
    'boo':    (.60, [(752707, .05, 1.9, .5)]),
}
LIFT = {'hey': 1.13, 'effort': 1.10}  # younger voices


def load(i):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src / f'{i}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, 'f4').astype('f8')


def highpass(x, f):
    """Removes rumble below f, which a phone can't play anyway."""
    F = np.fft.rfft(x, len(x) * 2)
    k = np.fft.rfftfreq(len(x) * 2, 1 / SR)
    return np.fft.irfft(F * (k / f) ** 4 / (1 + (k / f) ** 4), len(x) * 2)[:len(x)]


def claps(seed=7):
    """Twelve people clapping the short-short-long rhythm of a street crowd."""
    rnd = np.random.default_rng(seed)
    out = np.zeros(int(2.5 * SR))
    for beat in (0, .42, .84, 1.05, 1.26, 1.68):
        for _ in range(12):
            n = int(.045 * SR)
            hit = rnd.normal(size=n) * np.exp(-np.arange(n) / SR / rnd.uniform(.006, .012))
            f = rnd.uniform(900, 2100)
            hit = np.convolve(hit, np.sin(2 * np.pi * f * np.arange(90) / SR) * np.hanning(90))[:n]
            at = int((beat + .05 + abs(rnd.normal(0, .016))) * SR)
            out[at:at + n] += hit * rnd.uniform(.4, 1)
    for d, g in ((.031, .25), (.057, .16), (.089, .1)):
        k = int(d * SR)
        out[k:] += out[:-k] * g
    return out


def encode(x, peak):
    x = x / np.abs(x).max() * peak
    cmd = ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', '-b:a', '56k', '-f', 'mp3', '-']
    return base64.b64encode(subprocess.run(cmd, input=x.astype('f4').tobytes(), capture_output=True, check=True).stdout).decode()


cache, out = {}, {}
for name, (peak, cuts) in CUTS.items():
    out[name] = []
    for i, start, length, fade in cuts:
        x = cache.setdefault(i, load(i))
        lift = LIFT.get(name, 1)
        x = x[int(start * SR):int((start + length) * SR)].copy()
        x = highpass(x, 45 if name in ('kick', 'tap', 'thump') else 110)
        if lift != 1:
            x = np.interp(np.arange(0, len(x) - 1, lift), np.arange(len(x)), x)
        a, b = int(.002 * SR), min(len(x), int(fade * SR))
        x[:a] *= np.linspace(0, 1, a)
        x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
        out[name].append(encode(x, peak))
out['klatschen'] = [encode(claps(), .5)]
target = here.parent / 'www/js/street-sounds.js'
target.write_text('/* Free recordings (CC0), built by ton/pack.py. Sources: ton/quellen.txt */\nwindow.StreetSamples=' + json.dumps(out, separators=(',', ':')) + ';\n')
print(target.stat().st_size, {k: len(v) for k, v in out.items()})
