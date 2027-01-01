"""lauf.py <run.json>: jog and sprint for the joints of the player.

One stride per leg, built like a runner moves: the foot is planted and travels
back exactly as fast as the ground, the knee gives under load, the heel leaves
first, then the heel folds up to the seat and the thigh drives through. Hip
peaks of about 40 (jog) and 75 degrees (sprint) at two thirds of the swing and
contact of a quarter to a third of the cycle follow published gait studies
(Mann and Hagy 1980). t = 0 is the touch-down of the left foot.
"""
import sys, json
import numpy as np
from scipy.interpolate import CubicSpline

N, THIGH, SHANK = 32, .37, .36
ANKLE, BALL, TIP = .072, .088, .142                                            # sole below, ball and toe tip ahead of the ankle
D = np.radians
GAITS = {
    # stride in body units, contact share, ball at touch-down, hip height (mean, bounce), lowest point
    'jog': dict(stride=2.60, duty=.275, ahead=.285, hip=(.772, .019), low=.14, land=6, off=58,
                thigh=[(.33, -19), (.42, 2), (.52, 26), (.64, 42), (.72, 44), (.84, 36), (.94, 27)],
                knee=[(.33, 48), (.42, 82), (.52, 98), (.64, 84), (.72, 62), (.84, 30), (.94, 15)],
                ankle=[(.33, -28), (.45, -16), (.60, -4), (.80, 3), (.94, 2)],
                pelvis=dict(pitch=5, yaw=5, list=3.5), chest=dict(pitch=9, yaw=11, roll=2.5),
                arm=(13, 28, 9), elbow=(86, 9)),
    'sprint': dict(stride=2.88, duty=.215, ahead=.245, hip=(.776, .018), low=.11, land=-2, off=62,
                   thigh=[(.27, -25), (.36, -6), (.46, 30), (.57, 63), (.66, 74), (.77, 61), (.88, 39), (.95, 29)],
                   knee=[(.27, 44), (.36, 96), (.46, 124), (.57, 112), (.66, 86), (.77, 50), (.88, 18), (.95, 14)],
                   ankle=[(.27, -34), (.38, -22), (.55, -4), (.75, 6), (.94, -2)],
                   pelvis=dict(pitch=8, yaw=8, list=4), chest=dict(pitch=13, yaw=15, roll=3),
                   arm=(15, 45, 10), elbow=(92, 15)),
}


def wave(t, mean, amp, peak): return mean + amp * np.cos(2 * np.pi * (t - peak))


def hip(g, t):
    m, a = g['hip']; return m - a * np.cos(4 * np.pi * (t - g['low']))


def ik(z, y):
    """Thigh from the vertical (forward positive) and knee bend for an ankle at z, y from the hip."""
    d = np.clip(np.hypot(z, y), .2, THIGH + SHANK - .0015)
    knee = np.pi - np.arccos(np.clip((THIGH ** 2 + SHANK ** 2 - d * d) / (2 * THIGH * SHANK), -1, 1))
    return np.arctan2(z, -y) + np.arccos(np.clip((THIGH ** 2 + d * d - SHANK ** 2) / (2 * THIGH * d), -1, 1)), knee


def ankle_at(ball, pitch):
    """Ankle for a foot that rolls over its toes; pitch > 0 lifts the heel, < 0 the toes."""
    c, s = np.cos(pitch), np.sin(pitch)
    if pitch >= 0: return ball + TIP - BALL - TIP * c + ANKLE * s, ANKLE * c + TIP * s  # a stiff boot turns over its tip
    heel = ball - BALL - .05; c, s = np.cos(-pitch), np.sin(-pitch); return heel + .05 * c - ANKLE * s, ANKLE * c + .05 * s


def stance(g, t):
    u = t / g['duty']; ball = g['ahead'] - g['stride'] * t
    land = -D(g['land']) * (1 - np.clip(u / .22, 0, 1)) ** 2
    roll = D(g['off']) * np.clip((u - .42) / .58, 0, 1) ** 1.7
    pitch = land + roll; h = hip(g, t)
    for _ in range(200):                                                       # the heel rises as far as the leg asks for
        z, y = ankle_at(ball, pitch)
        if np.hypot(z, y - h) < THIGH + SHANK - .006 or pitch > 1.35: break
        pitch += .01
    a, k = ik(z, y - h); return a, k, pitch


def leg(g):
    """Thigh, knee and ankle as smooth loops over the whole cycle."""
    ts = np.linspace(0, g['duty'], 9); S = np.array([stance(g, t) for t in ts])
    foot = S[:, 2] + S[:, 0] - S[:, 1]                                         # ankle joint: foot against the shin, heel up is positive
    def loop(vals, keys, sign=1):
        t = np.r_[ts, [k for k, _ in keys], 1.]; v = np.r_[vals, [D(x) * sign for _, x in keys], vals[0]]
        return CubicSpline(t, v, bc_type='periodic')
    return loop(S[:, 0], g['thigh']), loop(S[:, 1], g['knee']), loop(foot, g['ankle'], -1)


def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def quat(m):
    w = np.sqrt(max(0, 1 + np.trace(m))) / 2
    return np.array([(m[2, 1] - m[1, 2]) / (4 * w), (m[0, 2] - m[2, 0]) / (4 * w), (m[1, 0] - m[0, 1]) / (4 * w), w])


def frame(g, t, curves):
    th, kn, an = curves; p, c = g['pelvis'], g['chest']; drive = .66 if g['duty'] < .25 else .70
    # the pelvis turns with the thigh that swings forward and drops on that side
    yaw = -wave(t, 0, D(p['yaw']), drive); roll = wave(t, 0, D(p['list']), g['duty'] * .5)
    H = ry(yaw) @ rz(roll) @ rx(D(p['pitch'])); out = [H]
    C = ry(wave(t, 0, D(c['yaw']), drive)) @ rz(-wave(t, 0, D(c['roll']), g['duty'] * .5)) @ rx(D(c['pitch'])); out.append(H.T @ C); out.append(C.T @ rx(D(3)))
    for s in (1, -1):
        u = (t + (0 if s > 0 else .5)) % 1; a, k, f = th(u), kn(u), an(u)
        T = rz(s * D(1.5)) @ rx(-a); out += [H.T @ T, rx(k), rx(f)]
    for s in (1, -1):                                                          # each arm swings with the opposite leg
        u = (t + (.5 if s > 0 else 0)) % 1; m, amp, outw = g['arm']; sw = wave(u, D(-m), D(amp), drive); e, ea = g['elbow']
        fwd = np.clip(sw / D(amp), -1, 1); A = C @ ry(-s * D(8 + 10 * fwd)) @ rz(s * D(outw)) @ rx(-sw - D(c['pitch']))
        out += [C.T @ A, rx(-D(e) - D(ea) * fwd)]
    return out


def solve(out_path):
    data = {}
    for name, g in GAITS.items():
        cv = leg(g); rows = []
        for i in range(N):
            q = np.concatenate([quat(m) for m in frame(g, i / N, cv)])
            if rows:
                for j in range(0, len(q), 4):
                    if q[j:j + 4] @ rows[-1][j:j + 4] < 0: q[j:j + 4] *= -1
            rows.append(q)
        y = [float(hip(g, i / N)) for i in range(N)]
        data[name] = dict(n=N, stride=g['stride'], q=[[round(float(x), 5) for x in r] for r in rows], y=[round(v, 5) for v in y])
        check(name, g, cv)
    json.dump(data, open(out_path, 'w'), separators=(',', ':'))


def check(name, g, cv):
    """Slip of the planted foot and height of the sole, in per cent of body height."""
    slip, deep, clear, at = 0, 0, 9, 0
    for t in np.linspace(0, 1, 200, endpoint=False):
        a, k, f = (c(t) for c in cv); h = hip(g, t); sh = a - k
        z = THIGH * np.sin(a) + SHANK * np.sin(sh); y = h - THIGH * np.cos(a) - SHANK * np.cos(sh); p = f - sh
        pt = lambda d: (z + d * np.cos(p) - ANKLE * np.sin(p), y - d * np.sin(p) - ANKLE * np.cos(p)); ball = pt(TIP); low = min(pt(BALL)[1], pt(-.05)[1], pt(TIP)[1])
        if low < deep: deep, at = low, t
        if t < g['duty'] and p > -.02: slip = max(slip, abs(ball[0] - (g['ahead'] + TIP - BALL - g['stride'] * t)), abs(ball[1]))
        if g['duty'] + .04 < t < .97: clear = min(clear, low)
    ts = np.linspace(0, 1, 200); print(name, 'deep at %.2f' % at, 'slip %.1f%%  deepest %.1f%%  swing clearance %.1f%%' % tuple(100 * v / 1.8 for v in (slip, deep, clear)),
          'thigh %d..%d knee %d..%d' % tuple(np.degrees(v) for v in (cv[0](ts).min(), cv[0](ts).max(), cv[1](ts).min(), cv[1](ts).max())),
          'contact knee %d mid %d off %d' % tuple(np.degrees(cv[1](x)) for x in (0, g['duty'] * .5, g['duty'])))


if __name__ == '__main__': solve(sys.argv[1])
