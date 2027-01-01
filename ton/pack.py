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
    'jubel':  (.85, [(511788, .05, 2.1, .9), (511788, 3.90, 2.2, .9), (852097, 0, 4.2, 1.6), (724172, .80, 2.4, .8), (699904, 32.55, 3.3, 1.1), (763830, .30, 1.8, .6)]),
    'sigh':   (.75, [(619007, .18, 1.6, .6)]),
    'boo':    (.60, [(752707, .05, 1.9, .5)]),
    'aah':    (.80, [(264499, 2.42, 1.3, .4), (264499, 14.15, 1.3, .4), (264499, 8.59, 1.05, .35)]),
    'ole':    (.75, [(438434, 4.68, 1.5, .4), (438434, 7.24, 1.3, .4), (438434, 10.20, 1.6, .4)]),
    'woo':    (.70, [(333421, .17, .85, .3), (699904, .05, 1.7, .6), (333409, .11, 1.2, .3)]),
    'lachen': (.60, [(678670, .07, 1.35, .3), (678669, .12, 1.2, .3)]),
    'pfiffe': (.55, [(637438, 6.18, 2.0, .3), (797586, .52, .6, .1), (797586, 4.68, .36, .08)]),
    'troete': (.45, [(557276, .10, 1.28, .2)]),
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


def drum(seed=3, f=74):
    """The big drum every block seems to have."""
    t = np.arange(int(.5 * SR)) / SR
    skin = np.random.default_rng(seed).normal(size=len(t)) * np.exp(-t * 60) * .5
    return np.tanh(1.8 * (np.sin(2 * np.pi * f * t * (1 + .25 * np.exp(-t * 30))) * np.exp(-t * 8) + .5 * np.sin(2 * np.pi * f * 2.6 * t) * np.exp(-t * 17) + skin))


def block(beats, calls, beat, length, seed=5):
    """Drum, clapping hands and the whole block shouting hey, without any tune."""
    rnd = np.random.default_rng(seed)
    out, d, hey = np.zeros(int((length * beat + .9) * SR)), drum(), load(527740)[int(.03 * SR):int(.46 * SR)]
    hey = highpass(hey, 140) / np.abs(hey).max()
    def add(x, at, gain):
        i = int(at * SR); x = x[:len(out) - i]; out[i:i + len(x)] += x * gain
    for b, v in beats:
        add(d, b * beat, .55 * v)
        for _ in range(9):
            n = int(.045 * SR)
            add(rnd.normal(size=n) * np.exp(-np.arange(n) / SR / rnd.uniform(.006, .012)), b * beat + abs(rnd.normal(0, .016)), .09 * v)
    for b in calls:
        for _ in range(7):  # the same crowd, standing in different places
            k = rnd.uniform(.88, 1.14)
            add(np.interp(np.arange(0, len(hey) - 1, k), np.arange(len(hey)), hey), b * beat + abs(rnd.normal(0, .022)), rnd.uniform(.16, .34))
    for s, g in ((.037, .24), (.071, .15), (.113, .1)):
        k = int(s * SR)
        out[k:] += out[:-k] * g
    b = int(.2 * SR)
    out[-b:] *= np.linspace(1, 0, b)
    return highpass(out, 60)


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
out['klatschen'] = [encode(claps(), .5), encode(block([(0, 1), (1, 1), (2, 1), (2.5, .8), (3, 1), (4, 1), (4.5, .7), (5, 1), (5.5, .7), (6, 1)], [], .40, 7), .55)]
out['anfeuern'] = [
    encode(block([(0, 1), (1, 1), (2, .8), (2.5, .8), (3, 1)], [3.5], .46, 4.5), .7),
    encode(block([(0, 1), (.75, .8), (1.5, 1), (3, 1), (3.75, .8), (4.5, 1)], [2, 5], .42, 6), .7),
    encode(block([(0, 1), (.5, .7), (1, 1), (2, 1), (2.5, .7), (3, 1)], [1.5, 3.5], .50, 4.5), .7)]
target = here.parent / 'www/js/street-sounds.js'
target.write_text('/* Free recordings (CC0), built by ton/pack.py. Sources: ton/quellen.txt */\nwindow.StreetSamples=' + json.dumps(out, separators=(',', ':')) + ';\n')
print(target.stat().st_size, {k: len(v) for k, v in out.items()})
