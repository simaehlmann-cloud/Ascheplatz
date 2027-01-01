"""Sculpts the seamless player as distance fields, one closed form per material.

figur.py <out.npz> [spacing]
Game axes: y up, z forward, left side is +x. Arms are bound 50 degrees out.
"""
import sys
import numpy as np
from multiprocessing import Pool
from skimage.measure import marching_cubes

ARM, LEG, HEAD, LIFT = np.radians(50), np.radians(5), .84, .240
HIP = np.array([.095, .78, 0]); SHO = np.array([.205, 1.25, 0]); NECK = np.array([0, 1.40, 0])
CUFF, HEMX, SHORT = -.158, .748, -.245


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k): return -smin(-a, -b, k)


def ell(p, c, r):
    q = (p - np.array(c)) / np.array(r); n = np.linalg.norm(q, axis=-1)
    g = np.linalg.norm(q / np.array(r), axis=-1); return n * (n - 1) / np.maximum(g, 1e-6)


def cap(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a, b = np.array(a, float), np.array(b, float); d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def spline(y, rows, k):
    """Smooth interpolation of column k over rows sorted by height."""
    from scipy.interpolate import PchipInterpolator
    r = np.array(sorted(rows)); return PchipInterpolator(r[:, 0], r[:, k])(np.clip(y, r[0, 0], r[-1, 0]))


def loft(p, rows, e=2.0):
    """rows: height, centre x, centre z, radius x, radius z."""
    y = p[..., 1]; cx, cz, rx, rz = (spline(y, rows, k) for k in (1, 2, 3, 4))
    q = (np.abs((p[..., 0] - cx) / rx) ** e + np.abs((p[..., 2] - cz) / rz) ** e) ** (1 / e)
    d = (q - 1) * np.minimum(rx, rz) * .96
    lo, hi = min(r[0] for r in rows), max(r[0] for r in rows)
    return np.maximum(d, np.maximum(lo - y, y - hi))


def rz(p, a, c):
    """Into the frame of a limb that was turned by a around z at c."""
    q = p - c; s, k = np.sin(a), np.cos(a)
    return np.stack([q[..., 0] * k + q[..., 1] * s, -q[..., 0] * s + q[..., 1] * k, q[..., 2]], -1)


def side(p): return np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)


def armp(p): return rz(side(p), ARM, SHO)
def legp(p): return rz(side(p), LEG, HIP)
def headp(p): return (p - NECK) / HEAD - np.array([0, LIFT, 0])


# ---------------------------------------------------------------- body
ARMR = [(0.07, 0, 0, 0.0339, 0.0384), (0.03, 0, 0, 0.0588, 0.0633), (-0.03, 0.003, 0.0, 0.0678, 0.0723), (-0.1, 0.0, 0.003, 0.0565, 0.0621), (-0.17, 0, 0.005, 0.052, 0.0588), (-0.24, 0, 0, 0.0441, 0.0486), (-0.285, 0, -0.001, 0.0452, 0.0486), (-0.335, 0.002, 0.002, 0.0497, 0.0508), (-0.4, 0, 0.002, 0.0407, 0.0407), (-0.46, 0, 0.003, 0.0297, 0.0346), (-0.5, 0, 0.004, 0.0281, 0.0356), (-0.53, 0, 0.004, 0.0259, 0.0367)]
LEGR = [(0.05, -0.01, -0.005, 0.0867, 0.0969), (-0.06, 0, 0.002, 0.0877, 0.0959), (-0.16, 0, 0.006, 0.0796, 0.0877), (-0.27, 0, 0.006, 0.0676, 0.0741), (-0.335, 0, 0.008, 0.0589, 0.0654), (-0.37, 0, 0.009, 0.0578, 0.0665), (-0.41, 0, 0.004, 0.0545, 0.061), (-0.47, 0.002, -0.01, 0.0578, 0.0665), (-0.53, 0.002, -0.011, 0.0534, 0.0621), (-0.61, 0, -0.004, 0.0414, 0.0469), (-0.68, 0, 0, 0.036, 0.0414), (-0.75, 0, 0, 0.0371, 0.0436)]
TORSO = [(.69, 0, -.004, .170, .112), (.76, 0, -.007, .168, .117), (.88, 0, -.004, .146, .104), (.96, 0, .002, .140, .099),
         (1.05, 0, .006, .160, .109), (1.14, 0, .006, .181, .119), (1.21, 0, .000, .181, .112), (1.27, 0, -.006, .142, .090),
         (1.31, 0, -.010, .092, .070), (1.345, 0, -.010, .056, .056)]


def hand(a):
    """a: arm frame of the left side; palm faces the body, thumb forward."""
    q = (a - np.array([0, -.515, .004])) / 1.20
    d = ell(q, (0, -.040, .000), (.0225, .052, .041))
    d = smin(d, ell(q, (-.007, -.030, .026), (.019, .035, .019)), .016)
    for j, (z, l, r) in enumerate([(.0285, .061, .0118), (.0095, .070, .0124), (-.0100, .065, .0120), (-.0280, .050, .0108)]):
        k = np.array([0, -.078 + .004 * abs(j - 1.3), z]); bend = .012 + .003 * j
        m = k + np.array([-.004, -l * .55, z * .10]); t = m + np.array([-bend, -l * .48, z * .02])
        f = smin(cap(q, k + np.array([0, .02, 0]), m, r * 1.05, r), cap(q, m, t, r, r * .86), .004)
        d = smin(d, f, .0045)
        d = smin(d, ell(q, k + np.array([.006, .002, 0]), (.010, .011, .0095)), .008)
    t0, t1, t2 = (-.006, -.020, .030), (-.016, -.050, .056), (-.021, -.078, .062)
    return 1.20 * smin(d, smin(cap(q, t0, t1, .0165, .0135), cap(q, t1, t2, .0132, .0112), .006), .010)


def arms(p):
    a = armp(p); d = loft(a, ARMR, 2.05)
    d = smin(d, ell(a, (.004, -.125, .024), (.034, .060, .030)), .03)      # biceps
    d = smin(d, ell(a, (-.002, -.285, -.036), (.018, .022, .012)), .02)     # elbow
    return smin(d, hand(a), .022)


def legs(p):
    a = legp(p); d = loft(a, LEGR, 2.1)
    d = smin(d, ell(a, (.0, -.368, .046), (.030, .036, .020)), .022)        # kneecap
    for x in (-.024, .024): d = smin(d, ell(a, (x, -.325, .036), (.022, .038, .022)), .022)
    return smin(d, ell(a, (.016, -.478, -.040), (.030, .070, .028)), .03)


def neck(p):
    d = loft(p, [(1.20, 0, -.02, .085, .07), (1.28, 0, -.016, .070, .062), (1.33, 0, -.008, .056, .057), (1.38, 0, .002, .055, .058), (1.47, 0, .010, .058, .062)])
    q = side(p); d = smin(d, cap(q, (.052, 1.40, -.005), (.016, 1.292, .050), .013, .011), .018)
    d = smin(d, cap(q, (.030, 1.335, -.022), (.165, 1.262, -.012), .040, .034), .04)           # trapezius
    return smin(d, ell(q, (.066, 1.285, .030), (.060, .013, .016)), .02)


# ---------------------------------------------------------------- head, in units where the skull is .25
EYE = np.array([.091, -.006, .134]); ER = .084


def almond(q, grow=0.):
    """Opening of the lids as a true distance, negative inside. q on the left side."""
    x = q[..., 0] - .0915; y = q[..., 1] + .0060 - .10 * x
    w = .062 + grow; u = np.clip(np.abs(x) / w, 0, 1)
    top = (.0375 + grow) * (1 - u ** 2.6) ** .62; bot = -(.0385 + grow) * (1 - u ** 2.4) ** .62
    mid, half = (top + bot) / 2, (top - bot) / 2
    return np.maximum(np.maximum(np.abs(y - mid) - half, np.abs(x) - w), -.02)


def mouthline(x):
    """Height of the closed lips: a confident smile, a touch higher on one side."""
    return -.150 + 2.4 * x ** 2 + .06 * x


def head(p):
    w = headp(p); q = side(w); x, y, z = w[..., 0], w[..., 1], w[..., 2]
    d = ell(w, (0, .030, -.022), (.216, .205, .226))
    d = smin(d, ell(w, (0, -.050, .030), (.184, .165, .172)), .07)            # full face
    d = smin(d, cap(q, (.122, -.120, .006), (.050, -.196, .100), .062, .056), .07)   # jaw line
    d = smin(d, ell(w, (0, -.200, .128), (.060, .036, .040)), .05)            # chin
    d = smin(d, ell(q, (.098, -.108, .104), (.070, .056, .066)), .07)         # cheek
    d = smin(d, ell(w, (0, -.145, .126), (.080, .050, .058)), .05)            # muzzle
    d = smin(d, ell(w, (0, .070, .100), (.160, .060, .100)), .06)             # brow, one soft arch
    # eye bulge and lids
    e = np.linalg.norm(q - EYE, axis=-1); a = almond(q)
    d = smax(d, -(e - ER * .93), .03)
    d = smin(d, e - ER - .0080, .034)
    rim = np.exp(-((a - .006) / .0055) ** 2) * (e < ER + .05) * (z > .08)
    d = d - .0032 * rim
    d = smax(d, -np.maximum(a, np.maximum(e - ER - .03, .08 - z)), .004)
    d = np.minimum(d, e - ER + .0045)                                           # closes the socket behind the eyeball
    # nose: short, with a round tip
    n = cap(w, (0, .018, .176), (0, -.066, .214), .0150, .0230)
    n = smin(n, ell(w, (0, -.070, .222), (.0290, .0255, .0270)), .018)
    n = smin(n, ell(q, (.0240, -.080, .200), (.0165, .0160, .0210)), .016)
    d = smin(d, n, .026)
    d = smax(d, -ell(q, (.0125, -.0985, .212), (.0055, .0035, .0070)), .010)
    # lips: a clean line, the lower one a little fuller
    m = mouthline(x); span = np.clip(1 - (x / .084) ** 2, 0, 1); zz = z + 1.9 * x ** 2
    up = ell(np.stack([x, y - m - .0080 * np.sqrt(span), zz], -1), (0, 0, .164), (.074, .0105, .024))
    lo = ell(np.stack([x, y - m + .0110 * np.sqrt(span), zz], -1), (0, 0, .163), (.056, .0135, .027))
    d = smin(d, up, .022); d = smin(d, lo, .020)
    slit = np.maximum(np.abs(y - m) - .0034 * np.sqrt(span) - .0010, np.maximum(np.abs(x) - .080, .1 - z))
    d = smax(d, -slit, .003)
    d = np.maximum(d, -ell(w, (0, -.150, .100), (.066, .038, .060)))
    # ears
    er = rz(q, -.16, np.array([.211, -.030, -.018]))
    s = np.stack([er[..., 0] - .35 * er[..., 2] * (er[..., 2] < 0), er[..., 1], er[..., 2]], -1)
    o = ell(s, (.010, 0, -.012), (.0175, .060, .041)); o = smin(o, ell(s, (.008, -.044, .002), (.014, .023, .020)), .012)
    o = smax(o, -ell(s, (.031, .006, -.009), (.0180, .040, .0245)), .010)
    o = smin(o, cap(s, (.012, .022, -.014), (.012, -.018, -.022), .0060), .007)
    o = smin(o, ell(s, (.008, -.004, .020), (.010, .013, .008)), .006)
    d = smin(d, o, .014)
    return d * HEAD


def skin(p):
    d = smin(neck(p), head(p), .020)
    limb = np.minimum(arms(p), legs(p))
    return np.minimum(d, limb)


# ---------------------------------------------------------------- cloth
def wave(t, sharp=1.6):
    """Folds with a broad crest and a tight valley."""
    s = .5 + .5 * np.sin(t); return 1 - (1 - s) ** sharp - .45


def jersey_out(p):
    a = armp(p); q = side(p); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    t = loft(p, [(r[0], r[1], r[2], r[3] + g, r[4] + g) for r, g in zip(TORSO, (.030, .026, .027, .024, .015, .012, .012, .012, .012, .012))], 2.25)
    s = loft(a, [(.075, 0, 0, .040, .045), (.03, -.004, 0, .062, .070), (-.03, .0, .002, .072, .080), (-.10, .001, .003, .076, .084), (-.20, 0, .003, .084, .092)], 2.1)
    d = smin(t, s, .050)
    d = smin(d, cap(q, (.040, 1.312, -.020), (.190, 1.262, -.008), .048, .056), .05)      # slope of the shoulders
    # chest and shoulder blades
    d = smin(d, ell(q, (.066, 1.150, .070), (.078, .062, .052)), .05)
    d = smin(d, ell(q, (.078, 1.160, -.066), (.070, .085, .046)), .05)
    # drape: from the armpits to the waist, slack over the shorts, rings in the sleeve
    wob = .5 * np.sin(9 * y + 4 * x) + .6 * np.sin(13 * x - 5 * z) + .3 * np.sin(23 * y - 8 * z)
    wa = sm(1.04, .86, y) * sm(HEMX - .01, .84, y)
    d = d - .0085 * wa * wave(62 * (y + .42 * np.abs(x) * np.tanh(z * 40) * .6) + 1.9 * wob)
    ang = np.arctan2(y - 1.12, q[..., 0] - .20)
    far = np.hypot(y - 1.12, q[..., 0] - .20)
    d = d - .0060 * np.exp(-((far - .085) / .055) ** 2) * sm(-.01, .05, np.abs(z)) * wave(10 * ang + 1.2 * wob) * sm(-.15, -.05, a[..., 1])
    hang = sm(1.12, .98, y) * sm(HEMX - .02, .86, y)
    d = d - .0048 * hang * wave(40 * x + 9 * np.sin(4.2 * y) + 1.5 * wob + 2 * np.tanh(z * 40))
    sl = sm(.01, -.06, a[..., 1])
    d = d - .0055 * sl * wave(70 * a[..., 1] + 26 * a[..., 2] * .6 + 1.6 * wob)
    return d


def shell(d, thick, *cuts):
    """Keeps a wall of cloth; cuts are positive outside of the garment."""
    d = smax(d, -(d + thick), .003)
    for c in cuts: d = smax(d, c, .004)
    return d


def collar(p):
    """Crew neck: distance to the opening, negative inside the hole."""
    q = p - np.array([0, 1.352, .012]); y = q[..., 1] + .22 * q[..., 2]
    return np.hypot(q[..., 0], q[..., 2] * .97) - .078 - .25 * np.clip(-y, 0, .05) * 0 + 9 * np.clip(-y - .075, 0, 1)


def jersey(p):
    a = armp(p); y = p[..., 1]; d = jersey_out(p)
    hem = HEMX + .010 * np.sin(5 * p[..., 0] + 1) - .012 * (p[..., 2] < 0)
    arm = np.where(p[..., 0] ** 2 + 0 * y > .04, CUFF - a[..., 1], -1)
    c = collar(p)
    s = shell(d, .0140, hem - y, arm, -c)
    ring = np.abs(c - .004) - .0065                                            # ribbed neckband
    band = smax(smax(np.abs(d + .001) - .0068, ring, .004), 1.22 - y, .004)
    for w in (hem + .008,): s = smin(s, smax(np.abs(d + .003) - .0062, np.abs(y - w) - .0075, .003), .003)
    cu = smax(np.abs(d + .003) - .0062, np.abs(a[..., 1] - CUFF - .009) - .0085, .003)
    return smin(smin(s, band, .003), np.where(q0(p) > .2, cu, 1), .003)


def q0(p): return np.abs(p[..., 0])


def shorts_out(p):
    a = legp(p); q = side(p); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    t = loft(p, [(.70, 0, 0, .150, .108), (.745, 0, -.003, .163, .117), (.79, 0, -.007, .158, .116), (.85, 0, -.006, .146, .103), (.875, 0, -.005, .140, .100)], 2.2)
    l = loft(a, [(.06, -.018, -.004, .070, .095), (-.03, -.004, 0, .091, .108), (-.12, .006, .003, .104, .117), (-.27, .012, .004, .118, .126)], 2.15)
    d = smin(t, l, .030)
    d = smin(d, ell(q, (.062, .745, -.076), (.070, .060, .046)), .04)
    wob = .6 * np.sin(11 * x + 3 * y) + .5 * np.sin(17 * y - 6 * z)
    w = sm(.02, -.10, a[..., 1])
    th = np.arctan2(a[..., 2], a[..., 0])
    d = d - .0090 * w * wave(5 * th + 5 * a[..., 1] + 1.3 * wob)
    far = np.hypot(x * .9, y - .735); ang = np.arctan2(y - .735, q[..., 0] + .002)
    d = d - .0065 * np.exp(-((far - .075) / .045) ** 2) * sm(.0, .04, z) * wave(9 * ang + .8 * wob)
    return d


def shorts(p):
    a = legp(p); d = shorts_out(p); sidehem = SHORT + .018 * sm(.05, .10, a[..., 0]) * 0
    d = np.where(p[..., 1] > .758, smax(d, jersey_out(p) + .012 + .016 * sm(.766, .80, p[..., 1]), .006), d)
    s = shell(d, .0130, sidehem - a[..., 1], p[..., 1] - .868)
    return smin(s, smax(np.abs(d + .003) - .006, np.abs(a[..., 1] - sidehem - .009) - .008, .003), .003)


def sock_out(a):
    d = loft(a, [(r[0], r[1], r[2], r[3] + .0065, r[4] + .0065) for r in LEGR if r[0] < -.36], 2.1)
    d = smin(d, ell(a, (.016, -.478, -.040), (.036, .076, .034)), .03)
    d = smin(d, smax(ell(a, (0, -.535, .018), (.040, .105, .048)), -a[..., 2], .02), .022)   # shin pad
    wr = np.exp(-((a[..., 1] + .69) / .030) ** 2)
    d = d - .0045 * wr * wave(150 * a[..., 1] + 30 * a[..., 2])
    return d


def sock(p):
    a = legp(p); y = a[..., 1]; d = sock_out(a)
    d = smin(d, smax(d - .0045, np.abs(y + .440) - .018, .004), .004)           # cuff
    return smax(smax(d, y + .424, .004), -.765 - y, .003)


def bootp(p):
    a = side(p) - np.array([.095 + np.sin(LEG) * .73, .05, 0]); c, s = np.cos(.16), np.sin(.16)
    b = np.stack([a[..., 0] * c - a[..., 2] * s, a[..., 1], a[..., 0] * s + a[..., 2] * c], -1)
    return np.stack([b[..., 0] / 1.14, b[..., 1], b[..., 2] / 1.10], -1)


def foot(b):
    """Upper: cross sections along the length, swapped so that loft can run along z."""
    q = np.stack([b[..., 0], b[..., 2], b[..., 1]], -1)
    d = loft(q, [(-.082, 0, -.030, .018, .020), (-.070, 0, -.024, .034, .036), (-.040, 0, -.016, .041, .050), (.0, .001, -.012, .042, .054),
                 (.045, .002, -.019, .045, .046), (.090, .003, -.028, .050, .037), (.130, .001, -.034, .047, .030), (.160, -.003, -.038, .035, .023), (.178, -.006, -.041, .015, .010)], 2.25)
    return smin(d, cap(b, (0, .048, -.008), (0, -.01, -.004), .0445, .043), .025)


def boot(p):
    b = bootp(p); d = foot(b)
    top = .046 + .012 * sm(0, .05, -b[..., 2]) - .1 * np.clip(b[..., 2] - .01, 0, 1)
    d = smax(d, b[..., 1] - top, .006)
    lip = smax(np.abs(foot(b) - .001) - .006, np.abs(b[..., 1] - top + .005) - .006, .004); d = smin(d, lip, .004)
    tongue = smax(foot(b) - .007, np.maximum(np.abs(b[..., 0]) - .019, np.abs(b[..., 2] - .060) - .038), .006); d = smin(d, tongue, .006)
    for i in range(4):
        z = .034 + i * .0165; h = .0
        d = smin(d, smax(np.abs(foot(b) - .008) - .0036, np.maximum(np.abs(b[..., 2] - z - .10 * b[..., 0] * (-1) ** i) - .0034, np.maximum(np.abs(b[..., 0]) - .023, -b[..., 1] - .02)), .003), .002)
    return smax(d, -.052 - b[..., 1], .004)


def sole(p):
    b = bootp(p); q = np.stack([b[..., 0], b[..., 2], b[..., 1]], -1)
    o = loft(q, [(-.088, 0, 0, .020, 1), (-.074, 0, 0, .037, 1), (-.035, 0, 0, .0415, 1), (.01, .003, 0, .037, 1), (.06, .003, 0, .045, 1), (.10, .003, 0, .0525, 1), (.14, 0, 0, .047, 1), (.168, -.004, 0, .034, 1), (.184, -.007, 0, .014, 1)], 2)
    d = smax(o, np.abs(b[..., 1] + .0485) - .0065, .004)
    for x, z in ((.026, -.055), (-.026, -.055), (.028, .028), (-.024, .032), (.034, .088), (-.028, .092), (.018, .138), (-.016, .140)):
        d = smin(d, smax(np.hypot(b[..., 0] - x, b[..., 2] - z) - .0085 - .10 * (b[..., 1] + .072), np.abs(b[..., 1] + .060) - .012, .003), .004)
    return d


# ---------------------------------------------------------------- hair, brows, eyes, teeth
SKULL = np.array([0, .030, -.022])


def line(ang):
    """Height of the hairline around the head: 0 = forehead, pi = neck."""
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator([0, .35, .70, .90, 1.10, 1.28, 1.40, 1.62, 1.95, 2.25, 2.7, 3.15], [.142, .140, .118, .070, -.030, -.052, .020, .048, .030, -.060, -.128, -.138])(np.clip(ang, 0, 3.15))


def locks():
    """Textured top, swept up and to one side. Roots on the skull, tips free."""
    rnd = np.random.default_rng(5); out = []
    for v, (el, n, l, up) in enumerate([(.60, 8, .120, .95), (.78, 7, .160, 1.05), (.96, 7, .165, .95), (1.10, 7, .150, .80), (1.28, 7, .135, .62), (1.48, 7, .125, .50), (1.72, 6, .115, .40), (1.98, 6, .110, .30), (2.25, 5, .100, .18)]):
        for i in range(n):
            u = (i + .5 * (v % 2) - (n - 1) / 2) / (n / 2); roll = u * .86 + rnd.uniform(-.05, .05); e = el + rnd.uniform(-.05, .05) + .10 * u * u
            up_dir = np.array([np.sin(roll), np.cos(roll) * np.sin(e), np.cos(roll) * np.cos(e)])
            root = SKULL + up_dir * np.array([.208, .200, .220])
            fwd = np.array([0, np.cos(e), -np.sin(e)])      # along the skull to the back
            sweep = np.array([.62 + .25 * u, 0, 0]); w = l * rnd.uniform(.86, 1.16)
            d0 = up_dir * (up + .25) + .10 * fwd; d1 = up_dir * up * .55 + fwd * .75 + sweep * .55; d2 = up_dir * -.10 + fwd * .85 + sweep
            pts = [root - up_dir * .020]; 
            for d, k in ((d0, .30), (d1, .36), (d2, .38)): pts.append(pts[-1] + d / np.linalg.norm(d) * w * k * 1.12)
            out.append((np.array(pts), (.030, .037, .029, .007), up_dir))
    return out


LOCKS = locks()


def bend(pts, n=7):
    """Quadratic-looking curve through four control points."""
    t = np.linspace(0, 1, n)[:, None]; a, b, c, d = pts
    return (1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t ** 3 * d


def hair(p):
    w = headp(p); v = w - SKULL; ang = np.arctan2(np.abs(v[..., 0]), v[..., 2])
    edge = line(ang) - w[..., 1]
    sk = ell(w, SKULL, (.216, .205, .226))
    top = sm(.06, .16, w[..., 1])
    capd = smax(sk - .0015 - .0080 * sm(0, .030, -edge) - .016 * top * sm(0, .05, -edge), edge, .002)
    d = capd
    for pts, rad, out in LOCKS:
        c = bend(pts); rr = np.interp(np.linspace(0, 1, 7), [0, .35, .72, 1], rad)
        far = np.linalg.norm(w - c[3], axis=-1); near = far < .20
        if not near.any(): continue
        q = w[near]; s = np.full(q.shape[:-1], 9.)
        # flat locks: squeezed along the outward direction
        flat = q + ((q - c[3]) @ out)[..., None] * out * .35
        for i in range(6): 
            a = c[i] + ((c[i] - c[3]) @ out) * out * .35; b = c[i + 1] + ((c[i + 1] - c[3]) @ out) * out * .35
            s = np.minimum(s, cap(flat, a, b, rr[i], rr[i + 1]))
        d[near] = smin(d[near], s * .85, .0045)
    return d * HEAD


def browpts():
    out = []
    for x, y, r in ((.030, .060, .0100), (.060, .076, .0125), (.100, .084, .0110), (.140, .066, .0050)):
        lo, hi = .0, .30                                                        # depth of the forehead at this spot
        for _ in range(24):
            m = (lo + hi) / 2; q = (np.array([[x, y + LIFT, m]]) * HEAD + NECK)
            lo, hi = (m, hi) if head(q)[0] < 0 else (lo, m)
        out.append((np.array([x, y, lo + .002]), r))
    return out


BROW = []


def brow(p):
    if not BROW: BROW.extend(browpts())
    q = side(headp(p)); d = np.full(q.shape[:-1], 9.)
    for (a, ra), (b, rb) in zip(BROW, BROW[1:]): d = smin(d, cap(q, a, b, ra, rb), .004)
    return d * HEAD


def eye(p):
    q = side(headp(p)); return np.maximum(np.linalg.norm(q - EYE, axis=-1) - ER, .070 - q[..., 2]) * HEAD


def teeth(p):
    w = headp(p); r = np.hypot(w[..., 0], (w[..., 2] - .092) * 1.0) 
    tooth = .0012 * np.abs(np.sin(np.arctan2(w[..., 0], w[..., 2] - .092) * 11)) ** .3
    return smax(np.abs(r - .056) - .005 - tooth, np.maximum(np.abs(w[..., 1] + .1450 - 1.6 * w[..., 0] ** 2) - .0140, .105 - w[..., 2]), .003) * HEAD


PARTS = {  # name: field, bounds, spacing factor
    'skin': (skin, (-.75, .30, -.23), (.75, 1.86, .25), 1),
    'jersey': (jersey, (-.43, .71, -.19), (.43, 1.40, .20), 1),
    'shorts': (shorts, (-.27, .48, -.17), (.27, .89, .18), 1),
    'sock': (sock, (-.24, .00, -.10), (.24, .38, .11), 1),
    'boot': (boot, (-.24, -.03, -.13), (.24, .15, .24), .62),
    'sole': (sole, (-.24, -.04, -.13), (.24, .03, .24), .62),
    'hair': (hair, (-.28, 1.44, -.33), (.28, 2.02, .27), .8),
    'brow': (brow, (-.17, 1.60, .05), (.17, 1.72, .26), .45),
    'eye': (eye, (-.16, 1.50, .05), (.16, 1.70, .20), .8),
    'teeth': (teeth, (-.07, 1.44, .05), (.07, 1.53, .15), .5),
}


def slab(job):
    name, lo, hi, h, a, b = job; f = PARTS[name][0]
    g = np.stack(np.meshgrid(*[lo[i] + h * np.arange(a if i == 0 else 0, b if i == 0 else int((hi[i] - lo[i]) / h) + 1) for i in range(3)], indexing='ij'), -1)
    return f(g).astype(np.float32)


def sculpt(h, names=PARTS):
    out = {}
    with Pool(4) as pool:
        for n in names:
            lo, hi = np.array(PARTS[n][1]), np.array(PARTS[n][2]); s = h * PARTS[n][3]
            nx = int((hi[0] - lo[0]) / s) + 1; cuts = list(range(0, nx, 12)) + [nx]
            v = np.concatenate(pool.map(slab, [(n, lo, hi, s, a, b) for a, b in zip(cuts, cuts[1:]) if b > a], chunksize=1))
            P, F, N, _ = marching_cubes(v, 0, spacing=(s, s, s)); out[n + '_v'] = (P + lo).astype(np.float32); out[n + '_f'] = F.astype(np.int32)
            print(n, v.shape, len(P), len(F), flush=True)
    return out


if __name__ == '__main__':
    np.savez(sys.argv[1], **sculpt(float(sys.argv[2]) if len(sys.argv) > 2 else .004, sys.argv[3].split(',') if len(sys.argv) > 3 else PARTS))
