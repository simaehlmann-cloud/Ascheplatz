"""Composes the extra menu tracks and writes www/js/street-music.js.

    python3 musik.py

Needs numpy and ffmpeg. Everything here is original: synthesized, no samples.
Every track is rendered onto a ring, so the end runs into the beginning.
"""
import base64, json, pathlib, subprocess
from multiprocessing import Pool
import numpy as np

SR = 32000
here = pathlib.Path(__file__).resolve().parent
TAU = 2 * np.pi


class Ring:
    """Stereo loop buffer. Notes that ring past the end come back at the start."""
    def __init__(self, bpm, bars, swing=0.0, seed=1):
        self.step = 60 / bpm / 4
        self.n = int(round(bars * 16 * self.step * SR))
        self.swing, self.rnd = swing, np.random.default_rng(seed)
        self.bus = {}

    def at(self, s):
        """Start sample of a sixteenth. Every second one comes late when swung."""
        return int((s + (self.swing if int(s) % 2 else 0)) * self.step * SR)

    def put(self, bus, s, x, gain=1.0, pan=0.0, human=.003):
        b = self.bus.setdefault(bus, np.zeros((2, self.n)))
        at = self.at(s) + int(abs(self.rnd.normal(0, human)) * SR)
        i = (at + np.arange(len(x))) % self.n
        for c, g in ((0, np.cos((pan + 1) * np.pi / 4)), (1, np.sin((pan + 1) * np.pi / 4))):
            np.add.at(b[c], i, x * gain * g * 1.414)


hz = lambda m: 440 * 2 ** ((m - 69) / 12)
t_ = lambda d: np.arange(int(d * SR)) / SR


def env(d, a=.004, k=5.0, r=.02):
    t = t_(d)
    e = np.minimum(1, t / a) * np.exp(-t * k)
    n = int(r * SR)
    e[-n:] *= np.linspace(1, 0, n)
    return e


def filt(x, lo=None, hi=None, order=2):
    F = np.fft.rfft(x, len(x) + 4096)
    f = np.fft.rfftfreq(len(x) + 4096, 1 / SR)
    if hi: F *= 1 / (1 + (f / hi) ** (2 * order))
    if lo: F *= (f / lo) ** (2 * order) / (1 + (f / lo) ** (2 * order))
    return np.fft.irfft(F, len(x) + 4096)[:len(x)]


def kick(d=.34, f=48, click=.5, punch=4.2):
    t = t_(d)
    ph = TAU * np.cumsum(f * (1 + punch * np.exp(-t * 38))) / SR
    x = np.sin(ph) * np.exp(-t * 9) * np.minimum(1, t / .001)
    x += click * np.random.default_rng(3).normal(size=len(t)) * np.exp(-t * 420)
    x = np.tanh(x * 1.7)
    x[-600:] *= np.linspace(1, 0, 600)
    return x


def snare(d=.24, f=186, tone=.55, seed=5, bright=7800):
    t, r = t_(d), np.random.default_rng(seed)
    n = filt(r.normal(size=len(t)), 900, bright)
    x = tone * np.sin(TAU * f * t + 2 * np.exp(-t * 60)) * np.exp(-t * 26) + .55 * n * (np.exp(-t * 19) + .5 * np.exp(-t * 90))
    return np.tanh(x * 1.5) * env(d, .0008, 0)


def clap(seed=8):
    t, r = t_(.26), np.random.default_rng(seed)
    e = sum(np.where(t >= o, np.exp(-(t - o) * k), 0) for o, k in ((0, 190), (.011, 190), (.022, 170), (.033, 20)))
    return filt(r.normal(size=len(t)), 850, 4800) * e * .55


def hat(d=.05, seed=11, k=75):
    return filt(np.random.default_rng(seed).normal(size=int(d * SR)), 6800) * env(d, .0006, k, .005) * .8


def shaker(seed):
    t = t_(.085)
    return filt(np.random.default_rng(seed).normal(size=len(t)), 4200, 11000) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 2 * .6


def rim(f=1650):
    t = t_(.05)
    return (np.sin(TAU * f * t) + .6 * np.sin(TAU * f * 1.47 * t)) * np.exp(-t * 130) * .7


def conga(f=210, d=.26):
    t = t_(d)
    return (np.sin(TAU * f * t * (1 + .1 * np.exp(-t * 45))) + .25 * np.sin(TAU * f * 2.3 * t) * np.exp(-t * 50)) * env(d, .001, 15)


def rhodes(m, d, v=1.0):
    t, f = t_(d), hz(m)
    bell = np.sin(TAU * f * 14 * t) * np.exp(-t * 22) * .13 * v
    body = np.sin(TAU * f * t + (1.25 * v) * np.exp(-t * 3.2) * np.sin(TAU * f * t))
    return (body + bell) * env(d, .003, 1.7, .07) * v


def pluck(m, d, tone=.5, seed=2, pos=.18):
    """Karplus-Strong string, written out period by period."""
    f = hz(m)
    p = int(SR / f - .5)
    r = np.random.default_rng(seed + m)
    line = r.uniform(-1, 1, p)
    line -= np.roll(line, max(1, int(p * pos)))
    out = np.empty(int(d * SR) + p)
    i = 0
    while i < len(out):
        k = min(p, len(out) - i)
        out[i:i + k] = line[:k]
        line = (line * tone + np.roll(line, 1) * (1 - tone)) * .996
        i += p
    out = out[:int(d * SR)] * env(d, .0008, 1.1, .03)
    # bring the rounded period back in tune
    return np.interp(np.arange(len(out)) * f * (p + .5) / SR, np.arange(len(out)), out, right=0) * .8


def bass(m, d, grit=.9, cut=620, slide=0):
    t = t_(d)
    f = hz(m + slide * np.exp(-t * 28))
    ph = TAU * np.cumsum(f) / SR
    x = np.sin(ph) + .42 * np.sin(2 * ph) + .2 * np.sin(3 * ph) + .1 * np.sin(5 * ph) * np.exp(-t * 20)
    return filt(np.tanh(x * grit), None, cut * 2, 1) * env(d, .005, 1.2, .03)


def saws(ms, d, cut=2600, a=.01, k=2.2, width=.10):
    """A short brass or string stab from a few detuned saws."""
    t, out = t_(d), 0
    for m in ms:
        for j, c in enumerate((-width, 0, width)):
            f = hz(m + c)
            for h in range(1, int(min(26, 7000 / f)) + 1):
                out = out + np.sin(TAU * f * h * t + j * 1.7 + h) / h * (1 / (1 + (f * h / (cut * (.35 + .65 * np.exp(-t * 5)))) ** 4))
    return out * env(d, a, k, .05) / len(ms) * .5


def marimba(m, d=.5):
    t, f = t_(d), hz(m)
    return (np.sin(TAU * f * t) + .32 * np.sin(TAU * f * 3.93 * t) * np.exp(-t * 30) + .1 * np.sin(TAU * f * 9.2 * t) * np.exp(-t * 70)) * env(d, .0015, 7.5)


def whistle(m, d, frm=None):
    """Someone whistling along, with a little slide and vibrato."""
    t = t_(d)
    note = m + ((frm or m) - m) * np.exp(-t * 30) + .16 * np.sin(TAU * 5.4 * t) * np.minimum(1, t / .22)
    x = np.sin(TAU * np.cumsum(hz(note)) / SR)
    air = filt(np.random.default_rng(int(m * 7 + d * 100)).normal(size=len(t)), hz(m) * .8, hz(m) * 1.3) * .22
    return (x + air) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .05) * .5


def voice(ms, d, seed=0):
    """A small wordless choir: saws through the formants of an open 'oh'."""
    t, r, out = t_(d), np.random.default_rng(seed), 0
    for m in ms:
        for _ in range(4):
            f = hz(m + r.normal(0, .09) + .12 * np.sin(TAU * r.uniform(4.6, 5.8) * t + r.uniform(0, 6)))
            ph = TAU * np.cumsum(f) / SR
            for h in range(1, int(min(18, 3600 / hz(m))) + 1):
                fh = hz(m) * h
                a = np.exp(-((fh - 480) / 190) ** 2) + .5 * np.exp(-((fh - 860) / 200) ** 2) + .12 * np.exp(-((fh - 2700) / 400) ** 2)
                out = out + a * np.sin(h * ph + r.uniform(0, .4))
    return out * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .09) / (len(ms) * 4) * .9


def room(n, d=1.1, k=5.5, seed=21, lo=260, hi=5200):
    """Impulse response of a small place, one per ear."""
    r, t = np.random.default_rng(seed), t_(d)
    return [filt(r.normal(size=len(t)) * np.exp(-t * k), lo, hi) * .055 for _ in range(2)]


def wet(b, ir):
    n = b.shape[1]
    return np.stack([np.fft.irfft(np.fft.rfft(b[c]) * np.fft.rfft(np.pad(ir[c], (0, max(0, n - len(ir[c]))))[:n]), n) for c in (0, 1)])


def mix(r, levels, send, kicks, duck=.35):
    """Buses to one stereo loop, each brought to its level in dB first.
    Everything but the drums ducks under the kick."""
    g = np.ones(r.n)
    dip = np.exp(-t_(.30) * 11) * duck
    for s in kicks:
        i = (r.at(s) + np.arange(len(dip))) % r.n
        g[i] = np.minimum(g[i], 1 - dip)
    ir, out = room(r.n), np.zeros((2, r.n))
    for name, b in r.bus.items():
        loud = np.sqrt((b ** 2).mean()) + 1e-9
        x = b / loud * 10 ** (levels[name] / 20) * (1 if name in ('drums', 'tops') else g)
        out += x + wet(x, ir) * send.get(name, .0)
    # cut what a phone speaker cannot play, then glue it together
    F, f = np.fft.rfft(out), np.fft.rfftfreq(r.n, 1 / SR)
    out = np.fft.irfft(F * (f / 34) ** 4 / (1 + (f / 34) ** 4), r.n)
    out *= .30 / np.sqrt((out ** 2).mean()) * .62
    return np.tanh(out * 1.25) / 1.25


def hinterhof():
    """Lazy boom bap in D minor: electric piano, upright-like bass, a whistle."""
    r = Ring(88, 16, .22, 4)
    K, S = kick(), snare()
    chords = [([50, 53, 57, 60, 64], 38), ([46, 53, 57, 60, 62], 34), ([43, 53, 58, 62, 65], 43), ([45, 52, 55, 61, 64], 33)]
    kicks = []
    for bar in range(16):
        b, (ch, root) = bar * 16, chords[bar % 4]
        brk = bar in (7, 15)
        for s in (0, 7, 10) if bar % 2 == 0 else (0, 3, 10):
            if not (brk and s == 10):
                kicks.append(b + s); r.put('drums', b + s, K, 1 if s == 0 else .82)
        for s in (4, 12): r.put('drums', b + s, S, .9)
        if bar % 4 == 3: r.put('drums', b + 15, S, .32)
        if brk:
            for s, v in ((13, .4), (14, .55), (15, .75)): r.put('drums', b + s, S, v)
        for s in range(0, 16, 2): r.put('tops', b + s, hat(.05, 11 + s), .5 if s % 4 else .34, .22)
        if bar % 2: r.put('tops', b + 11, hat(.05, 9), .22, .22)
        for i, m in enumerate(ch):
            r.put('keys', b, rhodes(m + (12 if m < 50 else 0), 1.55, .8), .5, -.35 + i * .17, .012)
            if bar % 4 != 3: r.put('keys', b + 9, rhodes(m + (12 if m < 50 else 0), .8, .55), .36, -.35 + i * .17, .012)
        for s, m, d in ((0, root, .55), (6, root, .18), (7, root + 7, .25), (10, root + 12, .3), (14, root + 10 if bar % 4 != 2 else root + 2, .2)):
            r.put('bass', b + s, bass(m, d, 1.1, 480), .9)
        if bar >= 8:
            line = {0: [(0, 74, 5, None), (6, 77, 2, 74), (8, 76, 3, None), (12, 72, 3, 74)], 1: [(0, 70, 7, 72), (10, 72, 2, None), (12, 74, 3, 72)],
                    2: [(0, 77, 5, 74), (6, 79, 2, 77), (8, 77, 3, None), (12, 74, 3, 77)], 3: [(0, 73, 6, 74), (8, 76, 7, 73)]}[bar % 4]
            for s, m, l, frm in line: r.put('lead', b + s, whistle(m + 12, l * r.step, frm and frm + 12), .6, .1, .008)
        elif bar % 4 == 1:
            for s, m in ((8, 69), (10, 72), (11, 74), (14, 77)): r.put('lead', b + s, rhodes(m + 5, .5, .7), .3, .4)
    return r, mix(r, dict(drums=-13, tops=-25, keys=-15, bass=-14, lead=-24), dict(keys=.5, lead=1.1, drums=.14, tops=.1), kicks, .3)


def kaefig():
    """Two-step at 130 bpm in F minor: string plucks, deep bass, short choir."""
    r = Ring(130, 24, .16, 7)
    K, S, C = kick(.26, 51, .4), snare(.17, 215, .4, 6, 9500), clap()
    prog = [([56, 60, 63, 67], 41), ([56, 60, 63, 68], 37), ([55, 58, 63, 67], 39), ([55, 60, 63, 65], 36)]
    kicks = []
    for bar in range(24):
        b, (ch, root) = bar * 16, prog[bar // 2 % 4]
        thin = 8 <= bar < 10
        if not thin:
            for s in (0, 10) if bar % 2 == 0 else (0, 7, 10): kicks.append(b + s); r.put('drums', b + s, K, .95)
        for s in (4, 12): r.put('drums', b + s, S, .62); r.put('drums', b + s, C, .6)
        for s in range(16):
            if s % 4 == 2: r.put('tops', b + s, hat(.11, 30, 28), .42, -.2)
            elif s % 2 or s % 4 == 0: r.put('tops', b + s, hat(.035, 11 + s, 110), .2 + .12 * (s % 3 == 0), .25)
        if bar % 4 == 3:
            for s in (13, 14, 15): r.put('tops', b + s, rim(), .35 + .1 * (s - 13), -.3)
        arp = [0, 2, 1, 3, 2, 1, 3, 2]
        for i, s in enumerate((0, 3, 6, 8, 11, 14)):
            m = ch[arp[(i + bar) % 8]] + (12 if bar % 2 and i > 2 else 0)
            r.put('pluck', b + s, pluck(m + 12, .5, .62, bar % 3), .62, .35 * (-1) ** i)
        for s, m, d, sl in ((0, root, .3, 0), (3, root, .12, 0), (6, root + 12, .14, -4), (10, root, .34, 0), (14, root + 7, .13, 0)):
            if not thin: r.put('bass', b + s, bass(m, d, 1.5, 520, sl), .95)
        if bar >= 10:
            if bar % 2 == 0: r.put('choir', b + 2, voice([ch[1], ch[3]], 2.5 * r.step, bar), .8, -.15); r.put('choir', b + 8, voice([ch[2], ch[3] + (1 if bar % 8 == 4 else 0)], 3 * r.step, bar + 50), .7, .15)
            if bar % 4 == 3: r.put('choir', b + 11, voice([ch[3], ch[1] + 12], 4 * r.step, bar + 9), .7)
        if bar >= 16:
            for s in (0, 6, 12): r.put('stab', b + s, saws([m + 12 for m in ch[1:]], .2, 2100, .004, 9), .42, .2)
    return r, mix(r, dict(drums=-12.5, tops=-23, pluck=-17, bass=-14, choir=-20, stab=-24), dict(pluck=.6, choir=.9, stab=.5, drums=.1), kicks, .42)


def flutlicht():
    """Street funk at 108 bpm in E minor: clavinet, slapped bass, brass."""
    r = Ring(108, 16, .08, 9)
    K, S = kick(.28, 54, .55), snare(.2, 200, .6, 15, 8600)
    roots = [40, 40, 45, 43]
    kicks = []
    for bar in range(16):
        b, root = bar * 16, roots[bar % 4]
        for s in (0, 3, 8, 10) if bar % 2 == 0 else (0, 6, 10, 15): kicks.append(b + s); r.put('drums', b + s, K, .95 if s == 0 else .72)
        for s in (4, 12): r.put('drums', b + s, S, .85)
        for s in (7, 9): r.put('drums', b + s, S, .16)
        for s in range(0, 16, 2): r.put('tops', b + s, hat(.04 if s != 14 else .13, 12 + s, 80 if s != 14 else 24), .36 if s % 4 else .5, .2)
        for s in range(16): r.put('tops', b + s, shaker(40 + s), .2 + .16 * (s % 4 == 2), -.35)
        for s, o, d in ((0, 0, .2), (3, 0, .1), (4, 12, .09), (6, 10, .1), (7, 12, .09), (10, 0, .14), (11, 3, .1), (12, 5, .12), (14, 7 if bar % 2 else 10, .12)):
            m = root + o
            r.put('bass', b + s, bass(m, d + .05, 1.9, 900) + .45 * pluck(m + 12, d + .05, .8, 3, .09), .8 if o < 12 else .62)
        for s, o in ((1, 0), (2, 0), (5, 3), (7, 0), (9, 5), (10, 3), (13, 0), (15, 10)):
            x = pluck(root + 24 + o, .15, .93, 5, .07)
            r.put('clav', b + s, filt(np.tanh(x * 2.4), 350), .46 if s in (2, 7, 10) else .3, -.3)
        if bar % 4 == 3 or bar >= 12:
            for s, ch, d in ((0, (64, 67, 71, 74), .34), (3, (64, 67, 71, 74), .12), (6, (62, 66, 69, 73), .3)): r.put('brass', b + s, saws(ch, d, 3000, .012, 2.5), .8, .18)
        if 4 <= bar < 12 and bar % 2 == 0:
            lick = ((4, 76, 1.5), (6, 79, 1), (7, 78, 1), (8, 76, 2), (11, 74, 1), (12, 71, 3.5)) if bar % 4 == 0 else ((2, 71, 1), (3, 74, 1), (4, 76, 2), (8, 81, 1.5), (10, 79, 1), (12, 76, 3.5))
            for s, m, l in lick: r.put('brass', b + s, saws([m, m - 12], l * r.step, 2600, .014, 1.6), .62, .1)
        if bar == 15:
            for s, f in ((8, 250), (10, 210), (12, 180), (13, 180), (14, 150)): r.put('drums', b + s, conga(f, .22), .6, (200 - f) / 200)
    return r, mix(r, dict(drums=-12.5, tops=-24, bass=-13.5, clav=-20, brass=-18), dict(brass=.7, clav=.3, drums=.16), kicks, .2)


def sommer():
    """Warm block-party groove at 100 bpm in G: marimba, congas, whistle choir."""
    r = Ring(100, 16, .06, 13)
    K, R = kick(.3, 50, .35), snare(.13, 240, .7, 25, 7000)
    prog = [([55, 59, 62], 43), ([57, 60, 64], 45), ([52, 55, 59], 40), ([48, 52, 55], 36)]
    hook = {0: ((0, 71), (3, 74), (6, 79), (8, 78), (11, 74)), 1: ((0, 72), (3, 76), (6, 81), (8, 79), (11, 76)), 2: ((0, 71), (3, 74), (6, 79), (8, 83), (11, 79)), 3: ((0, 76), (3, 79), (6, 76), (8, 74), (11, 72), (14, 74))}
    kicks = []
    for bar in range(16):
        b, (ch, root) = bar * 16, prog[bar % 4]
        for s in (0, 4, 8, 12): kicks.append(b + s); r.put('drums', b + s, K, .9 if s % 8 == 0 else .7)
        for s in (3, 6, 11, 14): r.put('drums', b + s, R, .62 if s in (3, 11) else .5)
        for s in range(16): r.put('tops', b + s, shaker(60 + s), .34 if s % 4 == 2 else .17, .35)
        for s, f, v in ((2, 300, .4), (5, 210, .5), (7, 300, .35), (10, 210, .5), (13, 300, .4), (15, 340, .3)): r.put('tops', b + s, conga(f), v, -.4)
        for s, d, o in ((0, .4, 0), (6, .2, 7), (8, .3, 0), (11, .14, 12), (14, .2, 7)): r.put('bass', b + s, bass(root + o, d, 1, 420), .9)
        for s in (2, 5, 10, 13): r.put('pluck', b + s, sum(pluck(m + 12, .22, .55, 1) for m in ch), .24, .25)
        for s, m in hook[bar % 4]:
            r.put('mar', b + s, marimba(m), .62, -.12)
            if bar % 8 > 3: r.put('mar', b + s + 1, marimba(m - 12), .26, .3)
        if bar >= 8:
            for s, n, l in ((0, ch[0] + 12, 5), (6, ch[1] + 12, 4), (11, ch[2] + 12, 4.5)): r.put('choir', b + s, voice([n, n + (4 if n % 12 in (0, 7, 2) else 3)], l * r.step, bar * 3 + s), .72, .1)
        if bar % 8 == 7:
            for s in range(8, 16): r.put('drums', b + s, R, .2 + .05 * (s - 8))
    return r, mix(r, dict(drums=-13, tops=-22, bass=-14.5, pluck=-22, mar=-17, choir=-20), dict(mar=.5, choir=.9, pluck=.5, drums=.1), kicks, .3)


LAP = .25  # seconds of overlap on both sides, so the MP3 padding never shows


def encode(x):
    n = int(LAP * SR)
    x = np.concatenate([x[:, -n:], x, x[:, :n]], 1)
    x = x / np.abs(x).max() * .66
    cmd = ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', '-b:a', '64k', '-joint_stereo', '1', '-f', 'mp3', '-']
    return subprocess.run(cmd, input=x.T.astype('f4').tobytes(), capture_output=True, check=True).stdout


TRACKS = ('hinterhof', 'kaefig', 'flutlicht', 'sommer')


def make(name):
    return globals()[name]()


if __name__ == '__main__':
    import sys
    out = {}
    with Pool(4) as pool: done = pool.map(make, TRACKS)
    for name, (r, x) in zip(TRACKS, done):
        data = encode(x)
        if len(sys.argv) > 1: (pathlib.Path(sys.argv[1]) / (name + '.mp3')).write_bytes(data)
        out[name] = {'loop': round(r.n / SR, 5), 'lap': LAP, 'data': base64.b64encode(data).decode()}
        b = {k: round(float(20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9)), 1) for k, v in r.bus.items()}
        print(name, round(r.n / SR, 2), 's', len(data), 'rms', round(float(20 * np.log10(np.sqrt((x ** 2).mean()))), 1), b)
    target = here.parent / 'www/js/street-music.js'
    target.write_text('/* Original Ascheplatz tracks, built by ton/musik.py. */\nwindow.StreetMusic=' + json.dumps(out, separators=(',', ':')) + ';\n')
    print(target.stat().st_size)
