"""Everything the player can wear or choose: eight hair styles, hats, chain, ear rings, gloves, captain's band.

Distance fields like figur.py, in the same places on the same head.
"""
import numpy as np
from scipy.spatial import cKDTree
import figur as F
from figur import sm, smin, smax, ell, cap, side, headp, armp, SKULL, HEAD

SK = np.array([.216, .205, .226])


def crown(w): return ell(w, SKULL, SK)


def edge(w): return F.line(np.arctan2(np.abs(w[..., 0]), w[..., 2] - SKULL[2])) - w[..., 1]


def fib(n):
    i = np.arange(n); y = 1 - (i + .5) / n * 2; q = np.sqrt(1 - y * y); a = i * 2.399963
    return np.stack([np.cos(a) * q, y, np.sin(a) * q], -1)


def over(n, room=.0):
    """Spots on the skull above the hairline."""
    d = fib(n); p = SKULL + d * SK; return p[edge(p) < -room], d[edge(p) < -room]


def strand(q, pts, rad, out, flat=.35, soft=None):
    """One lock along a curve, squeezed along its outward direction."""
    c = F.bend(np.asarray(pts)) if len(pts) == 4 else np.asarray(pts); rr = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(rad)), rad); m = c[len(c) // 2]
    f = lambda p: p + ((p - m) @ out)[..., None] * out * flat
    d = np.full(q.shape[:-1], 9.); g = f(q); k = f(c)
    for i in range(len(c) - 1): d = np.minimum(d, cap(g, k[i], k[i + 1], rr[i], rr[i + 1]))
    return d * .85


def add(w, d, items, k=.0045, flat=.35):
    for pts, rad, out in items:
        P = np.asarray(pts); m = P.mean(0); near = np.linalg.norm(w - m, axis=-1) < np.linalg.norm(P - m, axis=1).max() + .07
        if near.any(): d[near] = smin(d[near], strand(w[near], pts, rad, np.asarray(out), flat), k)
    return d


def capped(w, low=.0015, high=.0080): return smax(crown(w) - low - high * sm(0, .030, -edge(w)), edge(w), .002)


def buzz(p):
    w = headp(p); return capped(w, .0015, .0085) * HEAD


CURL = None


def locken(p):
    global CURL
    if CURL is None:
        r = np.random.default_rng(3); c, d = over(330, .022); lift = (.020 + .030 * sm(.05, .17, c[:, 1]) + r.uniform(-.008, .012, len(c)))[:, None]
        CURL = cKDTree(c + d * lift), r.uniform(.026, .035, len(c)), c + d * lift, d, r.uniform(0, 6.3, len(c))
    tree, rad, cen, out, ph = CURL; w = headp(p); d = capped(w, .0015, .020); near = crown(w) < .09
    if near.any():
        q = w[near]; _, ix = tree.query(q, k=4); s = d[near]
        for j in range(4):
            i = ix[:, j]; v = q - cen[i]; n = out[i]; h = np.einsum('ij,ij->i', v, n); t = np.cross(n, [0.3, .2, 1.]); t /= np.linalg.norm(t, axis=1, keepdims=True); b = np.cross(n, t)
            x, y = np.einsum('ij,ij->i', v, t), np.einsum('ij,ij->i', v, b); rho = np.hypot(x, y)
            ring = .0035 * np.sin(np.arctan2(y, x) + ph[i] + 190 * rho) * sm(.0, .012, rho)                  # each curl winds up like a snail
            s = smin(s, np.linalg.norm(v, axis=1) - rad[i] + ring, .006)
        d[near] = s
    return smax(d, edge(w) - .012, .006) * HEAD


CLOUD = None


def afro(p):
    global CLOUD
    w = headp(p); up = -edge(w); grow = np.sqrt(np.clip(sm(-.012, .095, up), 0, 1))
    if CLOUD is None: r = np.random.default_rng(5); q = fib(460) + r.normal(0, .030, (460, 3)); CLOUD = cKDTree(q / np.linalg.norm(q, axis=1, keepdims=True))
    v = w - SKULL; v = v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6); far = CLOUD.query(v.reshape(-1, 3))[0].reshape(v.shape[:-1])
    bump = .012 * np.clip(1 - (far / .085) ** 2, 0, 1)
    d = crown(w) - .004 - grow * (.100 + bump + .020 * sm(.0, .2, w[..., 1]))
    return smax(d, edge(w) - .004, .010) * HEAD * .8


def slick(w, goals, part=False):
    """Combed tight towards one or two ties; fine ridges follow the pull."""
    d = crown(w) - .0015 - .0110 * sm(0, .035, -edge(w)); v = w - SKULL
    for k, g in enumerate(goals):
        g = np.asarray(g, float); g = g / np.linalg.norm(g); a = np.cross(g, [0, 0, 1.] if abs(g[2]) < .8 else [0, 1., 0]); a /= np.linalg.norm(a); b = np.cross(g, a)
        phi = np.arctan2(v @ b, v @ a); u = v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6); close = u @ g
        mine = np.ones(w.shape[:-1]) if len(goals) == 1 else (w[..., 0] * g[0] > 0) * 1.
        ridge = (.5 + .5 * np.sin(30 * phi + 1.3 * np.sin(5 * phi))) ** .7 * .0052 * sm(.99, .90, close)
        d = d - mine * (ridge + .016 * sm(.80, .99, close)) * sm(0, .03, -edge(w))
    if part: d = d + .010 * np.exp(-(w[..., 0] / .0075) ** 2) * sm(-.16, -.02, w[..., 2])
    return smax(d, edge(w), .003)


TAIL = SKULL + np.array([0, .5, -.87]) / np.hypot(.5, .87) * SK * 1.06
BUN = SKULL + np.array([0, .86, -.51]) * SK * 1.34
PIG = SKULL + np.array([.90, -.16, -.42]) / np.linalg.norm([.9, .16, .42]) * SK * 1.07


def wisps(seed=2):
    """A few loose strands in front of the ear."""
    out = []
    for s in (-1, 1):
        for k in range(2):
            a = np.array([s * (.172 + .010 * k), .098 - .01 * k, .118 - .03 * k]); out.append(([a, a + [s * .030, -.055, -.004], a + [s * .034, -.115, -.016], a + [s * .020, -.165 - .02 * k, -.004]], (.0075, .0085, .0065, .002), np.array([s, 0, .25]) / 1.03))
    return out


def ring(w, c, n, R, r):
    v = w - c; n = np.asarray(n) / np.linalg.norm(n); h = v @ n; return np.hypot(np.sqrt(np.maximum((v ** 2).sum(-1) - h * h, 0)) - R, h) - r


def zopf(p): w = headp(p); return add(w, slick(w, [TAIL - SKULL]), wisps()) * HEAD


def zopf_tail(p):
    w = headp(p) - TAIL; t = np.clip(-w[..., 1] / .42, -.2, 1.05); z = -.030 - .075 * np.sin(np.clip(t, 0, 1) * 2.6) ; x = .012 * np.sin(7 * t)
    r = np.interp(t, [-.2, -.08, .0, .18, .45, .75, .95, 1.05], [.01, .030, .034, .058, .062, .045, .020, .002]); ang = np.arctan2(w[..., 2] - z, w[..., 0] - x)
    d = np.hypot(w[..., 0] - x, (w[..., 2] - z) * 1.1) - r - .0050 * np.sin(9 * ang + 9 * t) * sm(.02, .15, t); d = np.maximum(d * .8, np.maximum(-w[..., 1] - .43, w[..., 1] - .032))
    stem = cap(w, (0, 0, .03), (0, .012, -.035), .030, .034); return smin(d, stem, .02) * HEAD


def zopf_tie(p): w = headp(p); return ring(w, TAIL + [0, .004, -.004], [0, .5, -.87], .034, .013) * HEAD


def dutt(p):
    w = headp(p); d = slick(w, [BUN - SKULL]); v = w - BUN; g = (BUN - SKULL) / np.linalg.norm(BUN - SKULL); a = np.array([1., 0, 0]); b = np.cross(g, a)
    h = v @ g; x, y = v @ a, v @ b; rho = np.hypot(x, y); ball = np.sqrt(rho ** 2 + (h * 1.14) ** 2) - .088
    ball = ball - .0075 * np.abs(np.sin(2.5 * np.arctan2(y, x) + 26 * rho + 9 * h)) ** .8 * sm(.0, .03, rho)
    return add(w, smin(d, ball * .8, .010), wisps()) * HEAD


def dutt_tie(p): w = headp(p); g = BUN - SKULL; return ring(w, SKULL + g * .765, g, .060, .013) * HEAD


def zoepfe(p): w = headp(p); return slick(w, [PIG - SKULL, (PIG - SKULL) * [-1, 1, 1]], True) * HEAD


def zoepfe_tail(p):
    w = side(headp(p)) - PIG; t = -w[..., 1] / .34; d = np.full(w.shape[:-1], 9.)
    for k in range(3):                                                         # three strands that cross over and under
        a = t * 15 + k * 2 * np.pi / 3; q = .030 * (1 - .35 * np.clip(t, 0, 1)); cx = np.sin(a) * q + .014 * t; cz = np.sin(2 * a) * q * .5
        d = smin(d, np.hypot(w[..., 0] - cx, (w[..., 2] - cz)) * .72 - .0195 * (1 - .3 * np.clip(t, 0, 1)), .003)
    d = np.maximum(d, np.maximum(w[..., 1] + .006, -w[..., 1] - .345)); d = smin(d, cap(w, (-.03, .008, .012), (.002, -.008, 0), .027, .033), .010)
    tip = ell(w, (.016, -.395, 0), (.022, .052, .020)) ; return smin(d, tip - .003 * np.sin(8 * np.arctan2(w[..., 2], w[..., 0] - .016)), .004) * HEAD


def zoepfe_tie(p): w = side(headp(p)) - PIG; return np.minimum(ring(w, np.array([.016, -.343, 0]), [0, 1, 0], .016, .0095), ring(w, np.array([0, -.012, 0]), [0, 1, 0], .025, .0095)) * HEAD


SPIKES = None


def iro(p):
    global SPIKES
    if SPIKES is None:
        r = np.random.default_rng(9); SPIKES = []
        for i in range(16):
            for k in (-1, 0, 1):
                t = (i + .5 * (k != 0)) / 15.5; a = .78 - t * 2.55; o = np.array([k * .16, np.cos(a), np.sin(a)]); o /= np.linalg.norm(o); b = np.array([0, np.cos(a - 1.57), np.sin(a - 1.57)])
                h = (.070 + .105 * np.sin(np.clip(t, 0, 1) ** .7 * np.pi)) * (1 - .18 * abs(k)) * r.uniform(.88, 1.12); s = SKULL + o * SK
                SPIKES.append(([s - o * .02, s + o * h * .45, s + o * h * .85 + b * h * .16, s + o * h * 1.02 + b * h * .48], (.028, .030, .021, .004), np.array([1., 0, 0])))
    w = headp(p); return add(w, capped(w, .0015, .0055), SPIKES, .004, 0) * HEAD


# ---------------------------------------------------------------- hats
def turned(f):
    """Worn back to front, a finger's breadth higher over the brows."""
    return lambda p: f(np.stack([-p[..., 0], p[..., 1] - .30 * HEAD * np.clip(p[..., 2] + .05, -.05, .25) * .25, 2 * NZ - p[..., 2]], -1))


NZ = (SKULL[2]) * HEAD


def rim_y(w): return .088 + .10 * (w[..., 2] - .05)


def cap_dome(p):
    w = headp(p); v = w - SKULL - [0, .012, 0]; a = np.arctan2(v[..., 0], v[..., 2]); d = ell(w, SKULL + [0, .016, 0], SK + [.027, .034, .027])
    seam = np.exp(-(((a / (np.pi / 3)) % 1 - .5) / .025) ** 2) * sm(.02, .08, np.hypot(v[..., 0], v[..., 2])); d = d + .0030 * seam
    d = smax(smax(d, -(d + .016), .004), rim_y(w) - w[..., 1], .005); return smin(d, ell(w, SKULL + [0, .016 + .205 + .034, 0], (.019, .011, .019)), .004) * HEAD


def cap_brim(p):
    w = headp(p); x, y, z = w[..., 0], w[..., 1], w[..., 2]; m = .100 - 1.9 * x ** 2 - .10 * (z - .2); out = ((x / .190) ** 2 + ((z - .165) / .215) ** 2) ** .5 - 1
    d = smax(smax(np.abs(y - m) - .0075, out * .19, .006), .150 - z, .004); d = smax(d, -(ell(w, SKULL + [0, .016, 0], SK + [.019, .03, .019])), .002)
    e = ell(w, SKULL + [0, .016, 0], SK + [.027, .034, .027]); band = smax(np.abs(e) - .0055, np.abs(y - rim_y(w) - .012) - .012, .003); return np.minimum(d * .8, band) * HEAD


def knit(w, n=46): return .0042 * np.abs(np.sin(n / 2 * np.arctan2(w[..., 0], w[..., 2] - SKULL[2]))) ** .7


def beanie_top(p):
    w = headp(p); d = ell(w, SKULL + [0, .028, -.012], SK + [.030, .052, .034]); d = smin(d, ell(w, SKULL + [0, .215, -.085], (.11, .060, .10)), .07)
    d = d - .004 * np.sin(38 * w[..., 1] + 3 * np.sin(5 * np.arctan2(w[..., 0], w[..., 2]))) * sm(.12, .20, w[..., 1]) - knit(w) * .7; return smax(smax(d, -(d + .018), .004), .085 + .05 * w[..., 2] - w[..., 1], .005) * HEAD


def beanie_cuff(p):
    w = headp(p); d = ell(w, SKULL + [0, .016, -.006], SK + [.044, .060, .046]) - knit(w); y = w[..., 1] - .112 - .05 * w[..., 2]
    return smax(smax(d, -(d + .024), .010), np.abs(y) - .038, .012) * HEAD


POM = None


def pompom(p):
    global POM
    if POM is None: POM = cKDTree(fib(90))
    v = headp(p) - SKULL - [0, .300, -.105]; r = np.linalg.norm(v, axis=-1); far = POM.query((v / np.maximum(r, 1e-6)[..., None]).reshape(-1, 3))[0].reshape(r.shape); return (r - .056 - .012 * np.clip(1 - (far / .2) ** 2, 0, 1)) * .8 * HEAD


def bucket_top(p):
    w = headp(p); y = w[..., 1]; v = w - SKULL; r = np.hypot(v[..., 0] / .252, v[..., 2] / .262) - np.interp(y, [.05, .12, .25, .30], [1, .995, .87, .80])
    d = smax(r * .25, y - .285, .030); d = smax(d, -(smax(r * .25, y - .285, .03) + .018), .004); return smax(d, .086 - y, .003) * HEAD


def bucket_brim(p):
    w = headp(p); y = w[..., 1]; v = w - SKULL; r = np.hypot(v[..., 0] / .252, v[..., 2] / .262); m = .100 - .20 * (r - 1) + .26 * (r - 1) * sm(-.02, .16, v[..., 2])
    d = smax(smax(np.abs(y - m) * .9 - .0085, (r - 1.42) * .25, .006), (.985 - r) * .25, .003) - .0012 * np.sin(150 * r); return smin(d, smax(np.abs(r - 1.01) * .25 - .005, np.abs(y - .117) - .018, .003), .004) * HEAD


# ---------------------------------------------------------------- jewellery, gloves, band
def on_shirt(x, y):
    lo, hi = np.zeros(1), np.full(1, .3)
    for _ in range(26):
        m = (lo + hi) / 2; inside = F.jersey_out(np.array([[x, y, m[0]]]))[0] < 0; lo, hi = (m, hi) if inside else (lo, m)
    return lo[0]


CHAIN = None


def chain(p):
    global CHAIN
    if CHAIN is None:
        u = np.linspace(-1, 1, 17); x = .088 * np.sin(u * 1.45) / np.sin(1.45); y = 1.215 + .135 * np.abs(u) ** 1.9; CHAIN = np.array([[a, b, (on_shirt(a, b) + .0055) if abs(a) < .0865 or b < 1.335 else .028] for a, b in zip(x, y)])
    d = np.full(p.shape[:-1], 9.)
    for a, b in zip(CHAIN, CHAIN[1:]): d = np.minimum(d, cap(p, a, b, .0062))
    s = np.arctan2(p[..., 0], p[..., 1] - 1.34) * 46; d = d + .0016 * np.sin(s)
    c = CHAIN[8] + [0, -.020, .003]; q = p - c; return smin(d, smax(np.hypot(q[..., 0], q[..., 1]) - .021, np.abs(q[..., 2]) - .0055, .004), .003)


LOBE = np.array([.222, -.078, -.012])


def hoops(p): w = side(headp(p)); return ring(w, LOBE + [.006, -.034, 0], [1, 0, .30], .034, .0060) * HEAD
def studs(p): w = side(headp(p)); q = np.abs(w - LOBE - [.016, .004, .004]); return np.maximum(q.sum(-1) * .577 - .0098, q.max(-1) - .0135) * HEAD


def glove(p):
    a = armp(p); d = F.hand(a) - .0085; d = smin(d, ell(a, (.004, -.565, .004), (.034, .062, .056)), .016)
    pad = .0022 * np.sin(190 * a[..., 1]) * (a[..., 0] > 0); return smax(d + pad, a[..., 1] + .500, .006)


def glove_cuff(p): a = armp(p); d = F.loft(a, [(-.43, 0, .002, .046, .050), (-.47, 0, .003, .042, .047), (-.53, 0, .004, .041, .046)], 2.1); return smax(d - .0022 * np.sin(260 * a[..., 1]), np.abs(a[..., 1] + .480) - .036, .008)


def band(p): a = armp(p); d = F.jersey_out(p); return np.where(p[..., 0] > .15, smax(smax(d - .0062, -(d + .004), .002), np.abs(a[..., 1] + .088) - .019, .004), 1)


def lash(p):
    q = side(headp(p)); d = np.full(q.shape[:-1], 9.)
    for x, y, l in ((.138, .020, .024), (.147, .006, .026)):
        v = np.array([x, y, 0]) - [F.EYE[0], F.EYE[1], 0]; z = F.EYE[2] + np.sqrt(max(0, (F.ER + .008) ** 2 - v[0] ** 2 - v[1] ** 2)); a = np.array([x, y, z]); d = np.minimum(d, cap(q, a, a + np.array([l * .86, l * .55, -l * .42]), .0052, .0012))
    return d * HEAD


B = lambda x, y0, y1, z0, z1: ((-x, y0, z0), (x, y1, z1))
PARTS = {  # name: field, bounds, spacing factor, kind, triangles, lite triangles
    'h_sweep': (F.hair, *B(.28, 1.44, 2.02, -.33, .27), .8, 'hair', 3600, 1300),
    'h_buzz': (buzz, *B(.21, 1.44, 1.84, -.24, .20), .9, 'hair', 1000, 450),
    'h_locken': (locken, *B(.27, 1.44, 1.92, -.30, .27), .72, 'hair', 5200, 1900),
    'h_afro': (afro, *B(.33, 1.42, 1.98, -.35, .31), 1, 'hair', 3600, 1400),
    'h_zopf': (zopf, *B(.24, 1.42, 1.86, -.28, .22), .7, 'hair', 2600, 1000),
    't_zopf': (zopf_tail, *B(.09, 1.28, 1.80, -.38, -.10), .8, 'hair', 1000, 420),
    'b_zopf': (zopf_tie, *B(.06, 1.62, 1.78, -.28, -.14), .6, 'glove', 240, 120),
    'h_dutt': (dutt, *B(.24, 1.42, 2.02, -.28, .22), .7, 'hair', 3600, 1300),
    'b_dutt': (dutt_tie, *B(.09, 1.74, 1.92, -.25, -.04), .6, 'glove', 240, 120),
    'h_zoepfe': (zoepfe, *B(.25, 1.42, 1.84, -.25, .20), .7, 'hair', 2600, 1000),
    't_zoepfe': (zoepfe_tail, *B(.27, 1.17, 1.66, -.20, .0), .6, 'hair', 2200, 800),
    'b_zoepfe': (zoepfe_tie, *B(.26, 1.25, 1.63, -.17, -.03), .5, 'glove', 480, 200),
    'h_iro': (iro, *B(.22, 1.44, 2.06, -.36, .26), .8, 'hair', 3200, 1200),
    'x_cap': (cap_dome, *B(.25, 1.64, 1.90, -.26, .22), .8, 'hatA', 1300, 600),
    'y_cap': (cap_brim, *B(.25, 1.60, 1.76, -.26, .36), .6, 'hatB', 1500, 600),
    'x_reverse': (turned(cap_dome), *B(.25, 1.60, 1.90, -.26, .24), .8, 'hatA', 1300, 600),
    'y_reverse': (turned(cap_brim), *B(.25, 1.56, 1.76, -.40, .24), .6, 'hatB', 1500, 600),
    'x_beanie': (beanie_top, *B(.26, 1.64, 1.98, -.30, .22), .72, 'hatB', 2200, 800),
    'y_beanie': (beanie_cuff, *B(.27, 1.62, 1.76, -.28, .24), .6, 'hatA', 2200, 700),
    'z_beanie': (pompom, *B(.08, 1.79, 1.96, -.20, -.02), .6, 'hatA', 700, 260),
    'x_bucket': (bucket_top, *B(.24, 1.64, 1.86, -.26, .22), .8, 'hatA', 900, 450),
    'y_bucket': (bucket_brim, *B(.36, 1.52, 1.74, -.38, .35), .7, 'hatB', 1500, 600),
    'chain': (chain, *B(.12, 1.15, 1.40, -.02, .19), .42, 'metal', 1300, 420),
    'hoops': (hoops, *B(.24, 1.42, 1.56, -.08, .06), .36, 'metal', 560, 240),
    'studs': (studs, *B(.24, 1.49, 1.57, -.05, .04), .3, 'metal', 200, 100),
    'glove': (glove, *B(.80, .70, .97, -.12, .13), .7, 'glove', 2400, 900),
    'cuff': (glove_cuff, *B(.68, .84, 1.04, -.08, .09), .7, 'hatA', 500, 240),
    'band': (band, *B(.38, 1.06, 1.28, -.12, .13), .7, 'band', 420, 200),
    'lash': (lash, *B(.17, 1.56, 1.66, .08, .24), .22, 'lash', 160, 120),
}


if __name__ == '__main__':                                                     # figur_teile.py <folder> [spacing] [parts]
    import sys, os
    F.PARTS.update({k: v[:4] for k, v in PARTS.items()}); os.makedirs(sys.argv[1], exist_ok=True)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else PARTS): np.savez(f'{sys.argv[1]}/{n}.npz', **F.sculpt(float(sys.argv[2]) if len(sys.argv) > 2 else .003, [n]))
