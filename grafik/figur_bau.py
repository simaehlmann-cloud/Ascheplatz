"""Turns the sculpted figure into the game model: fewer triangles, soft joints, material maps.

figur_bau.py <hi.npz> <folder> <atlas size> <folder with the wearables>
"""
import sys, json
import numpy as np
import bpy, bmesh
from PIL import Image
from multiprocessing import Pool
from scipy.ndimage import distance_transform_edt
import figur as F
import figur_teile as T
from figur import sm

BUDGET = {'face': 6600, 'limb': 3600, 'jersey': 3600, 'shorts': 1500, 'sock': 900, 'boot': 2300, 'sole': 800, 'brow': 200, 'eye': 420, 'teeth': 160}
ROOM = {'face': 1.75, 'limb': .85, 'jersey': 1.25, 'shorts': 1.0, 'sock': .8, 'boot': 1.2, 'sole': .6, 'brow': .8, 'eye': 1.6, 'teeth': .8}
LITE = {'face': 3000, 'limb': 1500, 'jersey': 1500, 'shorts': 560, 'sock': 340, 'boot': 900, 'sole': 260, 'brow': 90, 'eye': 200, 'teeth': 60}
KIND = ['skin', 'jersey', 'shorts', 'sock', 'boot', 'sole', 'hair', 'brow', 'eye', 'teeth', 'hatA', 'hatB', 'metal', 'glove', 'band', 'lash']
FIELD = {k: v[0] for k, v in F.PARTS.items()} | {'face': F.skin, 'limb': F.skin} | {k: v[0] for k, v in T.PARTS.items()}
BONES = ['root', 'hips', 'Lhip', 'Lknee', 'Lank', 'Rhip', 'Rknee', 'Rank', 'spine', 'Lsh', 'Lel', 'Rsh', 'Rel', 'head',
         'LhipH', 'LkneeH', 'RhipH', 'RkneeH', 'LshH', 'LelH', 'RshH', 'RelH', 'jaw', 'Leye', 'Reye', 'Llid', 'Rlid', 'Lbrow', 'Rbrow', 'Lsmile', 'Rsmile', 'tail', 'Ltail', 'Rtail']


def hidden(n, p):
    """Everything that no camera can reach under the cloth."""
    a, l, y = F.armp(p), F.legp(p), p[:, 1]
    if n in ('face', 'limb'):
        under = (F.jersey_out(p) < -.006) & (a[:, 1] > F.CUFF + .035) & (F.collar(p) > .012)
        under = under | ((a[:, 1] > F.CUFF + .055) & (np.abs(p[:, 0]) > .15) & (y > .9) & (y < 1.36))
        return under | ((F.shorts_out(p) < -.006) & (l[:, 1] > F.SHORT + .05)) | (l[:, 1] < -.455) & (y < .5)
    if n == 'jersey':
        arm = np.abs(p[:, 0]) > .2
        return (F.jersey_out(p) < -.008) & (F.collar(p) > .030) & np.where(arm, a[:, 1] > F.CUFF + .035, y > F.HEMX + .035)
    if n == 'shorts': return ((F.shorts_out(p) < -.008) & (l[:, 1] > F.SHORT + .04)) | (y > F.HEMX + .045)
    if n == 'sock': return (F.bootp(p)[:, 1] < .018) | (l[:, 1] > -.420)
    if n == 'boot': return (F.foot(F.bootp(p)) < -.008) & (F.bootp(p)[:, 1] < .03) & False
    if n == 'eye': return F.headp(p)[:, 2] < .0715
    if n.startswith('h_'): return F.ell(F.headp(p), F.SKULL, (.216, .205, .226)) < -.004
    if n[:2] in ('x_', 'y_'): w = F.headp(p); return (w[:, 1] > .150) & (np.einsum('ij,ij->i', normal(n, p), w - F.SKULL) < 0)
    if n == 'glove': return F.armp(p)[:, 1] > -.49
    return np.zeros(len(p), bool)


def weights(n, p):
    w = np.zeros((len(p), len(BONES))); B = {b: i for i, b in enumerate(BONES)}
    a, l, h, y = F.armp(p), F.legp(p), F.headp(p), p[:, 1]
    left = p[:, 0] > 0
    S = lambda b: np.where(left, B['L' + b], B['R' + b])
    at = np.arange(len(p))
    if n in ('t_zopf', 't_zoepfe', 'b_zoepfe'):
        w[at, B['tail'] if n == 't_zopf' else S('tail')] = 1; return w
    if n in T.PARTS and n not in ('chain', 'band', 'glove', 'cuff'): w[:, B['head']] = 1; return w
    n = {'chain': 'jersey', 'band': 'jersey', 'glove': 'limb', 'cuff': 'limb'}.get(n, n)
    if n in ('brow', 'eye', 'teeth', 'face'):
        up = sm(1.315, 1.425, y) if n == 'face' else np.ones(len(p))
        w[:, B['head']] = up; w[:, B['spine']] = 1 - up
        if n == 'eye': w[:] = 0; w[at, S('eye')] = 1
        if n == 'brow': w[:] = 0; w[at, S('brow')] = 1
        if n == 'face':
            q = np.stack([np.abs(h[:, 0]), h[:, 1], h[:, 2]], -1); m = F.mouthline(h[:, 0])
            deep = sm(0, .075, m - h[:, 1]); base = np.sqrt(np.clip(1 - (q[:, 0] / .083) ** 2, 0, 1)) * (h[:, 1] < m)
            jaw = (base * (1 - deep) + deep) * sm(-.03, .095, h[:, 2]) * up
            inside = (F.ell(h, (0, -.150, .100), (.069, .041, .063)) < 0); jaw = np.where(inside & (h[:, 1] > -.150), 0, jaw)
            e = np.linalg.norm(q - F.EYE, axis=1) - F.ER; al = F.almond(q)
            pull = .9 * np.exp(-((q[:, 0] - .082) / .034) ** 2 - ((h[:, 1] + .134) / .034) ** 2) * sm(.02, .10, h[:, 2])
            lid = sm(.040, .010, al) * sm(.030, .014, e) * (q[:, 1] > F.EYE[1] + .10 * (q[:, 0] - .0915)) * (h[:, 2] > .05) * (e > -.005)
            lid = lid * sm(.066, .050, np.abs(q[:, 0] - .0915))
            for b, k in ((B['jaw'], jaw),): w[:, b] += k; w[:, B['head']] -= k * 1.0
            w *= (1 - pull)[:, None]; w[at, S('smile')] += pull
            w[at, S('lid')] += lid; w[:, B['head']] -= lid
            w = np.clip(w, 0, 1)
        return w / w.sum(1, keepdims=True)
    if n in ('sock', 'boot', 'sole', 'limb') or n == 'shorts':
        thigh = sm(.03, -.11, l[:, 1]) * sm(-.098, -.050, l[:, 0]); knee = sm(-.300, -.440, l[:, 1]); ank = sm(-.665, -.745, l[:, 1])
        if n in ('boot', 'sole'): thigh[:] = knee[:] = ank[:] = 1
        legs = {'hips': np.maximum(0, 1 - 2 * thigh), 'hipH': 1 - np.abs(2 * thigh - 1), 'hip': np.maximum(0, 2 * thigh - 1)}
        for b in ('hipH',): w[at, S(b)] += legs[b]
        w[:, B['hips']] += legs['hips']; t = legs['hip']
        w[at, S('hip')] += t * np.maximum(0, 1 - 2 * knee); w[at, S('kneeH')] += t * (1 - np.abs(2 * knee - 1)); k = t * np.maximum(0, 2 * knee - 1)
        w[at, S('knee')] += k * (1 - ank); w[at, S('ank')] += k * ank
    if n == 'jersey' or n == 'limb':
        sp = np.maximum(sm(.80, .97, y), np.abs(p[:, 0]) > .30); arm = sm(.040, -.100, a[:, 1]) * sm(-.150, -.070, a[:, 0]); el = sm(-.205, -.335, a[:, 1])
        u = np.zeros_like(w); thigh = .55 * sm(.03, -.11, l[:, 1]) * sm(-.085, -.02, l[:, 0]) * (1 - sp)
        u[at, S('hipH')] += thigh; u[:, B['hips']] += 1 - sp - thigh
        u[:, B['spine']] += sp * np.maximum(0, 1 - 2 * arm); u[at, S('shH')] += sp * (1 - np.abs(2 * arm - 1)); t = sp * np.maximum(0, 2 * arm - 1)
        u[at, S('sh')] += t * np.maximum(0, 1 - 2 * el); u[at, S('elH')] += t * (1 - np.abs(2 * el - 1)); u[at, S('el')] += t * np.maximum(0, 2 * el - 1)
        w = u if n == 'jersey' else np.where((y > .70)[:, None] | (np.abs(p[:, 0]) > .30)[:, None], u, w)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


# ---------------------------------------------------------------- texture content, all from the place on the body
def normal(n, p):
    f, e = FIELD[n], .0011 if n in ('boot', 'sole', 'brow', 'teeth') or n in T.PARTS else .0014
    g = np.stack([f(p + e * np.eye(3)[i]) - f(p - e * np.eye(3)[i]) for i in range(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)


def occlusion(n, p, nn):
    """How much sky each spot sees, from the distance fields along its normal."""
    b = np.cross(nn, np.where(np.abs(nn[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]])); b /= np.linalg.norm(b, axis=1, keepdims=True); c = np.cross(nn, b)
    near = {'face': ('skin', 'jersey', 'brow'), 'limb': ('skin', 'jersey', 'shorts', 'sock'), 'jersey': ('skin', 'jersey', 'shorts'), 'shorts': ('skin', 'jersey', 'shorts'),
            'sock': ('skin', 'sock', 'boot'), 'boot': ('boot', 'sock', 'sole'), 'sole': ('boot', 'sole'), 'brow': ('brow', 'skin'), 'eye': ('skin',), 'teeth': ('skin',)}.get(n) or (n,) + (('hand',) if n in ('glove', 'cuff') else ('jersey',) if n in ('chain', 'band') else ('skin',))
    hit = np.zeros(len(p))
    for k in range(5):
        an = k * 2 * np.pi / 4; d = nn if k == 4 else .55 * nn + .83 * (np.cos(an) * b + np.sin(an) * c)
        worst = np.zeros(len(p))
        for r in ((.008, .02, .05) if k < 4 else (.01, .03, .08)):
            s = p + d * r + nn * .002; o = np.min([FIELD[m](s) for m in near if m != 'hand'], 0); want = r * (.55 if k < 4 else 1)
            worst = np.maximum(worst, np.clip(1 - o / want, 0, 1) * (1 - 5 * r))
        hit += worst / 5
    return np.clip(1 - .95 * hit, 0, 1)


def marks(n, p):
    """Two masks per part: trim or blush, and accent or dark."""
    a, l, h, y = F.armp(p), F.legp(p), F.headp(p), p[:, 1]; z = p[:, 2]; z0 = np.zeros(len(p)); q = np.stack([np.abs(h[:, 0]), h[:, 1], h[:, 2]], -1)
    line = lambda d, w: sm(w + .0012, w - .0012, np.abs(d))
    if n == 'face':
        m = F.mouthline(h[:, 0])
        g = .75 * np.exp(-(((q[:, 0] - .118) / .045) ** 2 + ((h[:, 1] + .088) / .032) ** 2)) * (h[:, 2] > 0) + .55 * np.exp(-((h[:, 0] / .030) ** 2 + ((h[:, 1] + .074) / .024) ** 2)) * (h[:, 2] > .15) + .6 * sm(.205, .225, q[:, 0]) * (np.abs(h[:, 2]) < .08)
        lip = np.exp(-(((h[:, 1] - m + .002) / .0135) ** 2)) * sm(.080, .058, q[:, 0]) * (h[:, 2] > .1); g = np.maximum(g, .9 * lip)
        al = F.almond(q); e = np.linalg.norm(q - F.EYE, axis=1) - F.ER; upper = q[:, 1] > F.EYE[1] + .10 * (q[:, 0] - .0915)
        lash = sm(.0098, .0060, al) * np.where(upper, 1, .30) * (h[:, 2] > .05) * (e < .03)
        inner = (F.ell(h, (0, -.150, .100), (.069, .041, .063)) < .003) | ((np.abs(h[:, 1] - m) < .0046) & (q[:, 0] < .081) & (h[:, 2] > .1) & (h[:, 2] + 1.9 * h[:, 0] ** 2 < .1740))
        return g, np.maximum(lash, inner * 1.)
    if n == 'limb':
        elbow = np.exp(-((a[:, 1] + .285) / .03) ** 2) * (a[:, 2] < 0) * (y > .7); knee = np.exp(-((l[:, 1] + .365) / .035) ** 2) * (z > 0) * (y < .6)
        return .6 * elbow + .5 * knee + .55 * (a[:, 1] < -.60) * (y > .5), z0
    if n == 'jersey':
        c = F.collar(p); hem = y - F.HEMX - .010 * np.sin(5 * p[:, 0] + 1) + .012 * (z < 0)
        trim = np.maximum(sm(.0125, .0105, c), np.where(np.abs(p[:, 0]) > .2, sm(.0205, .0185, a[:, 1] - F.CUFF), 0))
        side = np.abs(z + .004) - .030 - .020 * sm(.95, .78, y)
        panel = sm(.0015, -.0015, side) * (np.abs(p[:, 0]) > .09) * (a[:, 1] > -.09) * sm(1.085, 1.07, y)
        rag = np.abs(a[:, 2] + .004) - .010                                     # piping from collar to cuff
        pipe = sm(.0012, -.0012, rag) * (np.abs(p[:, 0]) > .07) * (y > 1.17) * (1 - trim)
        return trim, np.maximum(panel, pipe)
    if n == 'shorts':
        st = np.abs(z + .004) - .020 - .010 * sm(.0, -.24, l[:, 1]); s = sm(.0015, -.0015, st) * (l[:, 0] > .03)
        return sm(.0185, .0165, l[:, 1] - F.SHORT), s
    if n == 'sock':
        k = l[:, 1]; return np.maximum(line(k + .440, .0185), line(k + .487, .006)), line(k + .503, .004)
    if n == 'boot':
        b = F.bootp(p); u = b[:, 2] * .75 + b[:, 1] * .9
        flash = np.maximum.reduce([line(u - .030 + k * .024, .0055) for k in range(3)]) * sm(-.036, -.030, b[:, 1]) * sm(.024, .018, b[:, 1]) * (np.abs(b[:, 0]) > .022)
        lace = (F.foot(b) > .0055) * (b[:, 2] > .02) * (np.abs(b[:, 0]) < .030); col = (b[:, 1] > .036) * 1.
        return np.maximum(flash, lace * 1.), col * .0
    if n == 'sole': return z0, (F.bootp(p)[:, 1] < -.0565) * 1.
    if n == 'eye':
        c = F.EYE + np.array([-.007, .001, 0]); v = q - c; r = np.hypot(v[:, 0], v[:, 1]); g = np.hypot(v[:, 0] + .0 - np.where(p[:, 0] > 0, -.012, .012), v[:, 1] - .014)
        return sm(.0395, .0375, r), np.maximum(sm(.0195, .0175, r), .75 * sm(.0330, .0385, r) * sm(.0410, .0385, r))
    if n[:2] in ('h_', 't_'):
        top = sm(.045, .13, h[:, 1]); ang = np.arctan2(h[:, 0], h[:, 2])
        return 1 - top, .5 + .5 * np.sin(95 * ang + 25 * np.sin(18 * h[:, 1]) + 40 * h[:, 2])
    return z0, z0


def charts(n, p, nn):
    """Which pattern piece a triangle belongs to, as a tailor would cut it."""
    a, l, h = F.armp(p), F.legp(p), F.headp(p); left, fwd = (p[:, 0] > 0) * 1, (p[:, 2] > 0) * 1
    if n == 'face':
        mouth = (F.ell(h, (0, -.150, .100), (.072, .044, .068)) < 0) & (F.head(p) > -.02) & (h[:, 2] < .150)
        ear = (np.abs(h[:, 0]) > .195) & (np.abs(h[:, 2] + .03) < .07) & (np.abs(h[:, 1] + .03) < .09)
        c = np.where(h[:, 2] > -.045, 0, 1); c = np.where(ear, 2 + left + 2 * (h[:, 2] < -.045), c); c = np.where(p[:, 1] < 1.375, 6 + fwd, c)
        return np.where(mouth, 8 + (h[:, 1] > -.150), c)
    if n == 'limb':
        arm = p[:, 1] > .7; back = np.where(arm, a[:, 0] > .004, l[:, 2] > .002); return left + 2 * back + 4 * arm + 8 * (arm & (a[:, 1] < -.50))
    if n == 'jersey':
        sl = (np.abs(p[:, 0]) > .17) & (a[:, 1] < -.01) & (a[:, 0] > -.11); ins = F.jersey_out(p) < -.007
        return np.where(sl, 2 + left + 2 * (p[:, 2] > .002), fwd) + 10 * ins
    if n == 'shorts': return left + 2 * fwd + 4 * (F.shorts_out(p) < -.0065)
    if n == 'sock': return left + 2 * (l[:, 2] > -.002)
    if n == 'boot': return left + 2 * (F.bootp(p)[:, 0] > 0) + 4 * (nn[:, 1] < -.75)
    if n == 'sole': return left + 2 * (nn[:, 1] > 0)
    return left + 2 * (nn[:, 2] > .05)


def shade(job):
    n, p = job; nn = normal(n, p)
    if n not in ('jersey',):                                                   # settle onto the sculpted surface
        for _ in range(2): p = p - nn * np.clip(FIELD[n](p), -.006, .006)[:, None]; nn = normal(n, p)
    else:
        for _ in range(2): p = p - nn * np.clip(FIELD[n](p), -.0035, .0035)[:, None]; nn = normal(n, p)
    o = occlusion(n, p, nn); g, b = marks(n, p); return nn, o, g, b


def scalp(p):
    """Skin under the hair steps back, so that no coarse triangle pokes through."""
    w = F.headp(p); q = F.line(np.arctan2(np.abs(w[:, 0]), w[:, 2] - F.SKULL[2])) - w[:, 1]; v = w - F.SKULL; near = np.abs(F.ell(w, F.SKULL, (.216, .205, .226))) < .02
    return p - v * (.060 * sm(-.012, -.040, q) * near)[:, None]


def thin(o, n, want, focus=.80):
    """Blender's decimation; the face keeps its triangles for eyes, nose and mouth."""
    me = o.data; mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = min(1, want / len(me.polygons)); mod.use_collapse_triangulate = True
    if n == 'face':
        g = o.vertex_groups.get('k') or o.vertex_groups.new(name='k'); h = F.headp(np.array([x.co for x in me.vertices]))
        c = np.exp(-((np.abs(h[:, 0]) - .06) / .085) ** 2 - ((h[:, 1] + .055) / .11) ** 2) * (h[:, 2] > .05)
        c = np.maximum(c, .9 * ((np.abs(h[:, 0]) > .19) & (np.abs(h[:, 2] + .03) < .08) & (np.abs(h[:, 1] + .03) < .10)))
        for i, x in enumerate(1 - focus * c): g.add([i], float(x), 'REPLACE')
        mod.vertex_group = 'k'; mod.vertex_group_factor = 2.2
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); return o


def twin(o):
    c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); return c


def corners(o, flat=False):
    """Vertices split along texture borders."""
    m = o.data; m.calc_loop_triangles(); lv = np.array([x.vertex_index for x in m.loops]); co = np.array([x.co for x in m.vertices], float); tri = np.array([t.loops for t in m.loop_triangles])
    if flat: return co, lv[tri], None
    uv = np.array([x.uv for x in m.uv_layers[0].data]); key = np.concatenate([lv[:, None], np.round(uv * 65535)], 1).astype(np.int64); u, inv = np.unique(key, axis=0, return_inverse=True)
    return co[u[:, 0]], inv.ravel()[tri], u[:, 1:] / 65535


def four(w):
    top = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, top, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); return top.astype(np.uint8), q.astype(np.uint8)


def wearable(n, src):
    """One thing to wear, in both levels of detail, shaded per vertex."""
    out = {}
    for lod, want in enumerate(T.PARTS[n][5:7]):
        o = twin(src) if lod == 0 else src; thin(o, n, want); p, i, _ = corners(o, True); out[lod] = (p, i)
    return out


def dress(job): n, p = job; nn, o, g, _ = shade((n, p)); return nn, np.stack([o, g], -1), *four(weights(n, p))


def reduce(n, v, f, want):
    """Blender's decimation, then a fresh unwrap."""
    hid = hidden(n, v); f = f[~hid[f].all(1)]; used, f = np.unique(f, return_inverse=True); f = f.reshape(-1, 3); v = v[used]
    me = bpy.data.meshes.new(n); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004)
    seen = set(); 
    for v0 in bm.verts:                                                        # drop crumbs left by cutting
        if v0 in seen: continue
        isle, todo = {v0}, [v0]
        while todo:
            for e in todo.pop().link_edges:
                for w in e.verts:
                    if w not in isle: isle.add(w); todo.append(w)
        seen |= isle
        if len(isle) < 60: bmesh.ops.delete(bm, geom=list(isle), context='VERTS') if all(i.is_valid for i in isle) else None; break
    bm.to_mesh(me); bm.free()
    if want: thin(o, n, want)
    return o


def main():
    hi, out = np.load(sys.argv[1]), sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
    bpy.ops.wm.read_factory_settings(use_empty=True)
    objs = {}
    for n in BUDGET:
        src = 'skin' if n in ('face', 'limb') else n; v, f = hi[src + '_v'], hi[src + '_f']
        if src == 'skin':
            top = (v[:, 1] > 1.18) & (np.abs(v[:, 0]) < .27); f = f[top[f].all(1) if n == 'face' else ~top[f].all(1)]
            used, f = np.unique(f, return_inverse=True); f = f.reshape(-1, 3); v = v[used]
        objs[n] = reduce(n, v, f, BUDGET[n]); print(n, len(objs[n].data.polygons), flush=True)
    for n, o in objs.items():
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.data
        m.uv_layers.new(name='uv')
        lab = charts(n, np.array([x.center for x in m.polygons]), np.array([x.normal for x in m.polygons]))
        bm = bmesh.new(); bm.from_mesh(m); bm.faces.ensure_lookup_table()
        for _ in range(3):                                                     # straighten ragged borders
            lab = np.array([(lambda v: max(set(v), key=v.count))([lab[g.index] for e in f.edges for g in e.link_faces] + [lab[f.index]]) for f in bm.faces])
        for e in bm.edges: e.seam = len({lab[f.index] for f in e.link_faces}) > 1
        bm.to_mesh(m); bm.free()
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=0)
        bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        m = o.data; m.calc_loop_triangles(); uv = np.array([x.uv for x in m.uv_layers[0].data]); tri = np.array([t.loops for t in m.loop_triangles]); co = np.array([x.co for x in m.vertices]); lv = np.array([x.vertex_index for x in m.loops])
        A = co[lv[tri]]; U = uv[tri]; real = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1).sum()
        D = U[:, 1:] - U[:, :1]; flat = np.abs(D[:, 0, 0] * D[:, 1, 1] - D[:, 0, 1] * D[:, 1, 0]).sum(); k = ROOM[n] * np.sqrt(real / flat); print(n, 'pieces', len(set(lab)))
        for x in m.uv_layers[0].data: x.uv = x.uv * k
    for n, o in objs.items(): o.select_set(True)
    bpy.context.view_layer.objects.active = objs['face']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=4 / size); bpy.ops.object.mode_set(mode='OBJECT')
    nrm, rgb, full = np.zeros((size, size, 3), np.float32), np.zeros((size, size, 3), np.float32), np.zeros((size, size), bool); jobs, spots, done = [], [], {}
    light = {n: thin(twin(o), n, LITE[n], .62) for n, o in objs.items()}
    for lod, set_ in (('', objs), ('L', light)):
        P, U, I, W, K, V, base = [], [], [], [], [], [], 0
        for n, o in set_.items():
            p, i, u = corners(o); q = scalp(p) if n == 'face' else p; P.append(q); U.append(u); I.append(i + base); base += len(p); W.append(weights(n, p)); K += [KIND.index('skin' if n in ('face', 'limb') else n)] * len(p); V.append(normal(n, p))
        P, U, I, V = np.concatenate(P), np.concatenate(U), np.concatenate(I), np.concatenate(V); j, w = four(np.concatenate(W))
        done |= {lod + 'P': P.astype(np.float32), lod + 'U': U.astype(np.float32), lod + 'I': I.astype(np.uint16), lod + 'J': j, lod + 'W': w, lod + 'K': np.array(K, np.uint8), lod + 'N': V.astype(np.float32)}; print(lod or 'body', len(P), 'verts', len(I), 'tris')
    meshes = {}
    for n in T.PARTS:
        d = np.load(f'{sys.argv[4]}/{n}.npz'); got = wearable(n, reduce(n, d[n + '_v'], d[n + '_f'], 0))
        for lod, (p, i) in got.items(): meshes[n, lod] = p, i
    with Pool(4) as pool: dressed = pool.map(dress, [(k[0], m[0]) for k, m in meshes.items()], chunksize=1)
    for ((n, lod), (p, i)), (nn, u, j, w) in zip(meshes.items(), dressed):
        q = f'{"L" if lod else ""}{n}:'; done |= {q + 'P': p.astype(np.float32), q + 'I': i.astype(np.uint16), q + 'N': nn.astype(np.float32), q + 'U': u.astype(np.float32), q + 'J': j, q + 'W': w}; print(q, len(p), len(i))
    for n, o in objs.items():
        m = o.data; m.calc_loop_triangles(); uv = np.array([x.uv for x in m.uv_layers[0].data]); lv = np.array([x.vertex_index for x in m.loops]); co = np.array([x.co for x in m.vertices], float); tri = np.array([t.loops for t in m.loop_triangles])
        # rasterise in texture space
        px, at = [], []
        for t in tri:
            a, b, c = uv[t] * size - .5; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
            X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1, size - 1) + 1), np.arange(max(y0, 0), min(y1, size - 1) + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if abs(d) < 1e-9: continue
            s = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / d; r = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / d
            ok = (s > -.02) & (r > -.02) & (s + r < 1.02); px.append(np.stack([Y[ok], X[ok]], -1)); s, r = s[ok][:, None], r[ok][:, None]; A = co[lv[t]]
            at.append(A[0] * (1 - s - r) + A[1] * s + A[2] * r)
        px, at = np.concatenate(px), np.concatenate(at)
        for i in range(0, len(px), 9000): jobs.append((n, at[i:i + 9000])); spots.append(px[i:i + 9000])
    with Pool(4) as pool: baked = pool.map(shade, jobs, chunksize=1)
    for s, (nn, o, g, b) in zip(spots, baked): nrm[s[:, 0], s[:, 1]] = nn; rgb[s[:, 0], s[:, 1]] = np.stack([o, g, b], -1); full[s[:, 0], s[:, 1]] = True
    near = distance_transform_edt(~full, return_distances=False, return_indices=True); nrm, rgb = nrm[near[0], near[1]], rgb[near[0], near[1]]
    save = lambda a, f: Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype(np.uint8)[::-1]).save(f)
    save(nrm * .5 + .5, out + '/figur-n.png'); save(rgb, out + '/figur-m.png')
    np.savez(out + '/figur.npz', **done); print('atlas filled', full.mean().round(2))


if __name__ == '__main__': main()
