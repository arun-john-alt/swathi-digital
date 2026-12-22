"""Every part of her as its own clean shape, measured off the approved drawing. Writes parts.npz (shapes, colours,
which bone moves what) for bl_ao.py and pack.py.
x to the visitor's right, y up (soles 0, top of hair 1), z to the visitor. Drawing px -> x=(px-911)/2066, y=(2184-py)/2066."""
import os

import numpy as np

import glb

W = os.path.dirname(os.path.abspath(__file__))
HAND = W + "/hand_new.npz"
BN = ["root", "hips", "chest", "head", "armL", "foreL", "handL", "armR", "foreR", "handR", "legL", "legR", "hairL1", "hairL2", "hairR1", "hairR2", "hairB1", "hairB2", "earL", "earR", "fingL", "fingR"]
B = {n: i for i, n in enumerate(BN)}
SKINLAYER, HAIR, KURTA, PLAIN = 0, 1, 2, 3
SKIN = np.array([246, 180, 133]) / 255
TEAL = np.array([24, 146, 147]) / 255
PINK = np.array([208, 40, 110]) / 255
SOLE, STRAP, GOLD = np.array([128, 70, 30]) / 255, np.array([92, 64, 48]) / 255, np.array([214, 168, 84]) / 255
parts = []


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def normals(v, f):
    wid, n = glb.weld(v, 1e-6)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    a = np.zeros((n, 3))
    for k in range(3):
        np.add.at(a, wid[f[:, k]], fn)
    a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-12)
    return a[wid]


def add(name, v, f, mat, col, w, uv=None, gloss=0.0, free=None, nrm=None, flip=False):
    v = np.asarray(v, float); f = np.asarray(f, int)
    if flip: f = f[:, ::-1]
    wt = np.zeros((len(v), len(BN)))
    for k, x in w.items(): wt[:, B[k]] = x
    c = np.broadcast_to(np.asarray(col, float), (len(v), 3)).copy()
    parts.append(dict(name=name, v=v, f=f, n=normals(v, f) if nrm is None else nrm, mat=np.full(len(v), mat), col=c, w=wt / wt.sum(1, keepdims=True),
                      uv=np.zeros((len(v), 2)) if uv is None else uv, gloss=np.full(len(v), float(gloss)), free=np.zeros(len(v)) if free is None else free))


def grid(R):
    """rings R (m, n, 3), going round; the last column repeats the first"""
    m, n = R.shape[:2]
    a = np.arange(m * n).reshape(m, n)
    q = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], -1).reshape(-1, 4)
    f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    v = R.reshape(-1, 3)
    ar = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1)
    f = f[ar > 1e-12]
    # outward: the volume it encloses must be positive
    c = v.mean(0)
    vol = np.einsum("ij,ij->i", v[f[:, 0]] - c, np.cross(v[f[:, 1]] - c, v[f[:, 2]] - c)).sum()
    return v, (f if vol > 0 else f[:, ::-1])


def sup(t, n):
    c, s = np.cos(t), np.sin(t)
    return np.sign(c) * np.abs(c) ** (2 / n), np.sign(s) * np.abs(s) ** (2 / n)


def tube(path, rad, n=20, squash=1.0, capped=True, side=np.array([0, 0, 1.0])):
    path = np.asarray(path, float); rad = np.broadcast_to(np.asarray(rad, float), (len(path),)).copy()
    T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    t = np.linspace(0, 2 * np.pi, n + 1)
    R = []
    for p, d, r in zip(path, T, rad):
        a = np.cross(d, side); a /= np.linalg.norm(a) + 1e-9; b = np.cross(a, d)
        R.append(p + r * (np.cos(t)[:, None] * a + np.sin(t)[:, None] * b * squash))
    if capped:
        R = [np.repeat(path[:1], n + 1, 0)] + R + [np.repeat(path[-1:], n + 1, 0)]
    return np.array(R)


def ball(c, r, m=12, n=16):
    la = np.linspace(-np.pi / 2, np.pi / 2, m + 1)[:, None]; t = np.linspace(0, 2 * np.pi, n + 1)[None]
    r = np.broadcast_to(np.asarray(r, float), (3,))
    return np.stack([np.cos(la) * np.cos(t) * r[0], np.sin(la) * np.ones_like(t) * r[1], np.cos(la) * np.sin(t) * r[2]], -1) + np.asarray(c, float)


# ---------------------------------------------------------------- her head: one smooth, complete shape
HC = np.array([0.0, 0.73, 0.03])
HX, HDN, HUP, HF, HB = 0.159, 0.143, 0.225, 0.152, 0.150


def head_r(d):
    """distance from the head's centre to its surface along unit directions d"""
    a = np.abs(d)
    h = np.where(d[..., 1] < 0, HDN, HUP); z = np.where(d[..., 2] > 0, HF, HB); n = 2.25
    return ((a[..., 0] / HX) ** n + (a[..., 1] / h) ** n + (a[..., 2] / z) ** n) ** (-1 / n)


m_, n_ = 38, 56
la = np.linspace(-np.pi / 2, np.pi / 2, m_ + 1); lo_ = np.linspace(-np.pi / 2, 1.5 * np.pi, n_ + 1)  # seam at the back
D = np.stack([np.cos(la)[:, None] * np.cos(lo_)[None], np.repeat(np.sin(la)[:, None], n_ + 1, 1), np.cos(la)[:, None] * np.sin(lo_)[None]], -1)
D /= np.linalg.norm(D, axis=2, keepdims=True)
R = HC + D * head_r(D.reshape(-1, 3)).reshape(D.shape[:2])[..., None]
fr = ss(0.0, 0.08, R[..., 2] - HC[2])
R[..., 2] += fr * (0.013 * np.exp(-((R[..., 0] / 0.0155) ** 2 + ((R[..., 1] - 0.6855) / 0.0125) ** 2)))  # a small round nose
for s in (-1, 1):  # soft cheeks
    R[..., 2] += fr * 0.006 * np.exp(-(((R[..., 0] - s * 0.088) / 0.045) ** 2 + ((R[..., 1] - 0.663) / 0.035) ** 2))
v, f = grid(R)
q_ = v[f].mean(1); f = f[~((q_[:, 2] < -0.035) & (q_[:, 1] > 0.64))]  # the back of her head is never seen: hair covers it
add("head", v, f, SKINLAYER, SKIN, {"head": 1.0})
# neck
yy = np.linspace(0.500, 0.625, 10)
v, f = grid(tube(np.c_[0 * yy, yy, 0.016 + 0.05 * (yy - 0.5)], 0.0295 + 0.010 * ss(0.555, 0.515, yy), 28, capped=False))
add("neck", v, f, PLAIN, np.array([238, 168, 122]) / 255 * (1 - ss(0.518, 0.590, v[:, 1])[:, None] * np.array([0.20, 0.27, 0.32])), {"head": ss(0.55, 0.605, v[:, 1]), "chest": 1 - ss(0.55, 0.605, v[:, 1])})
# ears: a rounded shell with a hollow in front, turned out a little
for s, sd in ((-1, "L"), (1, "R")):
    E = ball((0, 0, 0), (0.030, 0.0435, 0.016), 16, 24)
    hol = np.exp(-(((E[..., 0] - s * 0.003) / 0.015) ** 2 + ((E[..., 1] - 0.002) / 0.024) ** 2)) * (E[..., 2] > 0)
    E[..., 2] -= 0.011 * hol
    a = s * 0.32
    E = np.stack([E[..., 0] * np.cos(a) + E[..., 2] * np.sin(a), E[..., 1], -E[..., 0] * np.sin(a) + E[..., 2] * np.cos(a)], -1)
    v, f = grid(E + np.array([s * 0.1715, 0.6955, 0.030]))
    add("ear" + sd, v, f, SKINLAYER, SKIN, {"head": 1.0})
    ex, ez = s * 0.1575, 0.060
    v, f = grid(ball((ex, 0.6585, ez - 0.004), 0.0052, 8, 12)); add("stud" + sd, v, f, PLAIN, GOLD, {"head": 1.0}, gloss=1)
    v, f = grid(tube([[ex, 0.655, ez], [ex, 0.644, ez + 0.001]], 0.0011, 6)); add("wire" + sd, v, f, PLAIN, GOLD, {"ear" + sd: 1.0}, gloss=1)
    v, f = grid(ball((ex, 0.6365, ez + 0.001), 0.0108, 12, 16)); add("drop" + sd, v, f, PLAIN, GOLD, {"ear" + sd: 1.0}, gloss=1)

# ---------------------------------------------------------------- kurta
KY = np.array([0.166, 0.21, 0.26, 0.31, 0.36, 0.41, 0.45, 0.48, 0.505, 0.522, 0.536, 0.546, 0.553, 0.556])
KX = np.array([0.1165, 0.1135, 0.108, 0.101, 0.0935, 0.0865, 0.084, 0.085, 0.0850, 0.0790, 0.0690, 0.0575, 0.0440, 0.030])
KF = np.array([0.112, 0.112, 0.110, 0.107, 0.101, 0.094, 0.089, 0.085, 0.080, 0.074, 0.066, 0.058, 0.049, 0.040])
KB = np.array([-0.075, -0.073, -0.069, -0.063, -0.055, -0.047, -0.043, -0.041, -0.039, -0.035, -0.029, -0.022, -0.016, -0.010])
from scipy.interpolate import PchipInterpolator as PI
kx, kf, kb = PI(KY, KX), PI(KY, KF), PI(KY, KB)


def torso(y, t):
    cx, sx = sup(t, 2.35)
    f_, b_ = kf(y), kb(y)
    return np.stack([kx(y) * cx, y * np.ones_like(cx), (f_ + b_) / 2 + (f_ - b_) / 2 * sx], -1)


def scoop(x, y, z):
    """below 0: cloth; above 0: the open neck. A round neckline, lower in front than behind."""
    low = np.where(z > 0.018, 0.0455, 0.020)
    low = 0.020 + (0.0455 - 0.020) * ss(-0.02, 0.045, z)
    return 1 - np.sqrt((x / 0.0565) ** 2 + (np.minimum(y - 0.5575, 0) / low) ** 2)


ky = np.concatenate([[0.166, 0.1665, 0.169], np.linspace(0.1785, 0.48, 14), np.linspace(0.488, 0.556, 13)])
t = np.linspace(-np.pi / 2, 1.5 * np.pi, 65)
R = np.array([torso(y, t) for y in ky])
C = np.stack([0 * R[..., 0], R[..., 1], np.repeat(((kf(ky) + kb(ky)) / 2)[:, None], len(t), 1)], -1)
out = R - C; out /= np.linalg.norm(out, axis=2, keepdims=True) + 1e-9
sc = scoop(R[..., 0], R[..., 1], R[..., 2])
R -= out * (0.0040 * ss(-0.02, 0.16, sc))[..., None]  # the neck opening sits under the cloth's edge
ang = np.minimum(np.abs(np.cos(t)), 1)
slit = ss(0.985, 1.0, ang)[None] * ss(0.33, 0.28, ky)[:, None]
R -= out * (slit * 0.006)[..., None]  # the side slits
R += out * (0.0016 * np.sin(6 * t + 0.7)[None] * ss(0.34, 0.18, ky)[:, None])[..., None]  # the skirt falls in soft folds
# the hem has a thickness and turns under
inner = R[0] - out[0] * 0.006
R = np.concatenate([(inner + [0, 0.05, 0])[None] - out[:1] * 0.004, inner[None], R], 0)
kyy = np.concatenate([[0.166, 0.166], ky])
uv = np.stack(np.broadcast_arrays(np.linspace(0, 1, len(t))[None], ((kyy - 0.166) / 0.390)[:, None]), -1).reshape(-1, 2)
v, f = grid(R)


def bodyw(y):
    up = ss(0.24, 0.40, y)
    return {"chest": up, "hips": 1 - up}


add("kurta", v, f, KURTA, TEAL, bodyw(v[:, 1]), uv=uv)

# ---------------------------------------------------------------- sleeves and hands. The arms hang at rest.
SH, EL, WR, FG = {}, {}, {}, {}
hand = np.load(HAND)
for s, sd in ((-1, "L"), (1, "R")):
    sh = np.array([s * 0.079, 0.4985, 0.022])
    d = np.array([s * np.sin(0.40), -np.cos(0.40), 0.10]); d /= np.linalg.norm(d)
    L = 0.158
    wr = sh + d * L; el = sh + d * L * 0.5
    SH[sd], EL[sd], WR[sd] = sh, el, wr
    u = np.concatenate([np.linspace(-0.98, 0, 8)[:-1] * 0.036 / L, np.linspace(0, 0.835, 15), [0.8351], np.linspace(0.8352, 0.992, 5), [1.0]])
    r = np.where(u < 0, 0.036 * np.sqrt(np.clip(1 - (u * L / 0.036) ** 2, 0, 1)), 0.036 - 0.0085 * ss(0, 0.8, u))
    r = r + 0.0010 * np.sin(u * 70) * np.exp(-((u - 0.52) / 0.12) ** 2)  # a few creases at the elbow
    r = np.where(u > 0.8350, r + 0.0022, r)
    P = sh + u[:, None] * L * d
    G = tube(P, r, 18, capped=False)
    lip = tube([wr - d * 1e-4, wr - d * 0.018], [r[-1] - 0.006, r[-1] - 0.007], 18, capped=False)
    G = np.concatenate([G, lip])
    v, f = grid(G)
    uu = np.repeat(np.r_[u, 1, 0.9], 19)
    fo = ss(0.36, 0.64, uu)
    add("sleeve" + sd, v, f, PLAIN, np.where((uu > 0.83505)[:, None], PINK, TEAL), {"arm" + sd: 1 - fo, "fore" + sd: fo})
    # the hand: thumb forward, back of the hand outward, as a hanging hand is
    # hanging, the palm faces her body and the thumb points forward; the page turns the wrist and the fingers from there
    palm = -np.array([s, 0, 0.0]) + d * d[0] * s; palm /= np.linalg.norm(palm)
    thumb = s * np.cross(palm, d)
    M = np.array([d, thumb, palm])
    base_ = wr - d * 0.007
    hf = hand["f"] if np.linalg.det(M) > 0 else hand["f"][:, ::-1]
    FG[sd] = base_ + hand["knuckle"] @ M
    add("hand" + sd, base_ + hand["v"] @ M, hf, PLAIN, SKIN, {"hand" + sd: 1 - hand["fw"], "fing" + sd: hand["fw"]}, nrm=hand["n"] @ M)

# ---------------------------------------------------------------- dupatta: over the shoulder on the visitor's right
def outer(x, phi):
    """how far the clothes reach from (y .45, z .023) in the plane x, looking at angle phi (0 front, 90 up, 180 back)"""
    dy, dz = np.sin(phi), np.cos(phi)
    q = np.linspace(0.012, 0.16, 300)
    y, z = 0.45 + dy * q, 0.023 + dz * q
    yk = np.clip(y, 0.166, 0.556)
    F = (np.abs(x) / kx(yk)) ** 2.35 + (np.abs(z - (kf(yk) + kb(yk)) / 2) / ((kf(yk) - kb(yk)) / 2)) ** 2.35
    ins = (F < 1) & (y < 0.556)
    ins |= (x - SH["R"][0]) ** 2 + (y - SH["R"][1]) ** 2 + (z - SH["R"][2]) ** 2 < 0.0375 ** 2
    return q[ins].max() if ins.any() else 0.05


wn = 16
ww = np.linspace(-1, 1, wn + 1)
rowsv = []
yf = np.linspace(0.2225, 0.45, 13)[:-1]; ph = np.linspace(0, np.pi, 25); ybk = np.linspace(0.45, 0.205, 14)[1:]
for y in yf:  # up the front
    k = (y - 0.2225) / 0.2275
    x = (0.056 + 0.004 * k) + ww * (0.0365 - 0.0105 * k)
    F = np.clip(1 - (np.abs(x) / kx(y)) ** 2.35, 0.02, 1) ** (1 / 2.35)
    z = (kf(y) + kb(y)) / 2 + (kf(y) - kb(y)) / 2 * F
    rowsv.append(np.c_[x, y * np.ones_like(x), z, 0 * x, 0 * x, np.ones_like(x)])
for p in ph:  # over the shoulder
    x = 0.060 + ww * 0.026
    q = np.array([outer(a, p) for a in x])
    q = np.convolve(np.pad(q, 3, "edge"), np.ones(7) / 7, "valid")
    rowsv.append(np.c_[x, 0.45 + np.sin(p) * q, 0.023 + np.cos(p) * q, 0 * x, np.sin(p) * np.ones_like(x), np.cos(p) * np.ones_like(x)])
for y in ybk:  # down the back, drifting outwards
    k = (0.45 - y) / 0.245
    x = (0.060 + 0.046 * k) + ww * (0.026 + 0.007 * k)
    F = np.clip(1 - np.minimum(np.abs(x) / kx(y), 1) ** 2.35, 0.02, 1) ** (1 / 2.35)
    z = (kf(y) + kb(y)) / 2 - (kf(y) - kb(y)) / 2 * F
    rowsv.append(np.c_[x, y * np.ones_like(x), z, 0 * x, 0 * x, -np.ones_like(x)])
S = np.array(rowsv)
from scipy.ndimage import gaussian_filter1d as g1
S = np.concatenate([S[:1], g1(S, 1.3, axis=0, mode="nearest")[1:-1], S[-1:]])
S[..., 3:] /= np.linalg.norm(S[..., 3:], axis=2, keepdims=True)
soft_ = np.concatenate([np.ones(len(yf)), 1 - 0.55 * np.sin(ph), np.ones(len(ybk))])[:, None]  # folds lie flatter over the shoulder
pleat = 0.0034 * np.cos(ww * np.pi * 2.6 + 0.3)[None] * soft_
edge = ss(1.0, 0.86, np.abs(ww))[None]
top_ = S[..., :3] + S[..., 3:] * (0.0085 + pleat + 0.003 * edge)[..., None]
und = S[..., :3] + S[..., 3:] * (0.0030 + pleat * 0.6)[..., None]
G = np.concatenate([top_, und[:, ::-1], top_[:, :1]], 1)
G = np.concatenate([G[:1].mean(1, keepdims=True).repeat(G.shape[1], 1), G, G[-1:].mean(1, keepdims=True).repeat(G.shape[1], 1)])
v, f = grid(G)
add("dupatta", v, f, PLAIN, PINK * 0.95, bodyw(v[:, 1]))

# ---------------------------------------------------------------- legs, feet, sandals
for s, sd in ((-1, "L"), (1, "R")):
    y = np.concatenate([[0.215], np.linspace(0.20, 0.118, 8), np.linspace(0.113, 0.062, 24)])
    r = 0.0352 - 0.0070 * ss(0.185, 0.085, y)
    gather = ss(0.120, 0.105, y) * ss(0.058, 0.068, y)
    r = r + gather * 0.0024 * np.sin((y - 0.062) * 2 * np.pi / 0.0145) + 0.0012 * ss(0.12, 0.10, y)
    P = np.c_[s * (0.0555 + 0.002 * ss(0.17, 0.07, y)), y, 0.018 + 0 * y] if False else np.stack([s * (0.0555 + 0.002 * ss(0.17, 0.07, y)), y, 0.018 + 0 * y], 1)
    G = tube(P, r, 18, capped=False)
    G[..., 1] += (gather[:, None] * 0.0018 * np.sin(np.linspace(0, 2 * np.pi, 19) * 2 + y[:, None] * 60))
    lip = G[-1] + (P[-1] - G[-1]) * 0.35 + [0, 0.004, 0]
    v, f = grid(np.concatenate([G, lip[None]]))
    add("leg" + sd, v, f, PLAIN, TEAL * (0.62 + 0.24 * ss(0.17, 0.07, v[:, 1]))[:, None], {"leg" + sd: 1.0})
    yaw = s * 0.42
    ax = np.array([np.sin(yaw), 0, np.cos(yaw)]); sx = np.array([np.cos(yaw), 0, -np.sin(yaw)])
    base = np.array([s * 0.0600, 0, 0.004])

    def loc(p):
        p = np.asarray(p, float)
        return base + p[..., :1] * sx + p[..., 1:2] * [0, 1, 0] + p[..., 2:] * ax

    # ankle and foot as one shape: slices from heel to toes
    zz = np.linspace(-0.030, 0.070, 18)
    hw = np.interp(zz, [-0.030, -0.024, -0.008, 0.02, 0.05, 0.063, 0.070], [0.006, 0.017, 0.0235, 0.027, 0.034, 0.033, 0.024])
    ht = np.interp(zz, [-0.030, -0.024, -0.008, 0.015, 0.03, 0.05, 0.063, 0.070], [0.012, 0.030, 0.046, 0.046, 0.035, 0.024, 0.018, 0.011])
    a = np.linspace(0, 2 * np.pi, 25); ca, sa = sup(a, 2.3)
    G = np.stack([hw[:, None] * ca, 0.014 + ht[:, None] * (0.5 + 0.5 * sa), np.repeat(zz[:, None], 25, 1)], -1)
    G = np.concatenate([G[:1].mean(1, keepdims=True).repeat(25, 1), G, G[-1:].mean(1, keepdims=True).repeat(25, 1)])
    v, f = grid(loc(G)); add("foot" + sd, v, f, PLAIN, SKIN, {"leg" + sd: 1.0})
    an = np.linspace(0.040, 0.085, 5)
    v, f = grid(tube(np.stack([0 * an + s * 0.0565, an, 0.0155 + 0 * an], 1), 0.0205, 20, capped=False)); add("ankle" + sd, v, f, PLAIN, SKIN, {"leg" + sd: 1.0})
    # toes: the big one on the inside
    tx = -s * np.array([0.0205, 0.0035, -0.0085, -0.0190, -0.0280]); tr = np.array([0.0125, 0.0082, 0.0076, 0.0071, 0.0064]); tz = np.array([0.072, 0.0745, 0.0725, 0.0675, 0.0605])
    for i in range(5):
        v, f = grid(loc(ball((tx[i], 0.0135 + tr[i] * 0.80, tz[i]), (tr[i], tr[i] * 0.86, tr[i] * 1.35), 10, 14)))
        add(f"toe{i}" + sd, v, f, PLAIN, SKIN, {"leg" + sd: 1.0})
    c = np.array([tx[0], 0.0135 + tr[0] * 1.42, tz[0] + tr[0] * 0.62])
    v, f = grid(loc(ball(c, (0.0066, 0.0026, 0.0062), 8, 14))); add("nail" + sd, v, f, PLAIN, np.array([226, 78, 140]) / 255, {"leg" + sd: 1.0}, gloss=0.5)
    # the sole: a rounded slab
    a = np.linspace(0, 2 * np.pi, 41)
    zc_ = np.sin(a); xo = np.cos(a) * (0.0375 + 0.006 * zc_); zo = 0.026 + zc_ * 0.0665
    rings = [(0.55, 0.0), (0.97, 0.0), (1.0, 0.002), (1.0, 0.0115), (0.97, 0.0142), (0.0, 0.0142)]
    G = np.array([np.stack([xo * k, h + 0 * a, 0.026 + (zo - 0.026) * k], -1) for k, h in rings])
    G = np.concatenate([np.repeat(G[:1].mean(1, keepdims=True), 41, 1), G])
    v, f = grid(loc(G)); add("sole" + sd, v, f, PLAIN, SOLE, {"leg" + sd: 1.0}, gloss=0.25)
    # the straps: one band each side of the foot, meeting between the first two toes
    knot = np.array([tx[0] * 0.42, 0.0405, 0.044])
    for q in (-1, 1):
        k = np.linspace(0, 1, 14)[:, None]
        p0 = np.array([q * 0.0375, 0.013, 0.020]); pm = np.array([q * 0.034, 0.053, 0.030])
        path = (1 - k) ** 2 * p0 + 2 * k * (1 - k) * pm + k ** 2 * knot
        T_ = np.gradient(path, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True)
        wide = np.array([0, 0.25, 1.0]); a = np.linspace(0, 2 * np.pi, 13)
        G = []
        for p, d_ in zip(path, T_):
            b = wide - d_ * (wide @ d_); b /= np.linalg.norm(b); c_ = np.cross(d_, b)
            G.append(p + np.cos(a)[:, None] * b * 0.0085 + np.sin(a)[:, None] * c_ * 0.0026)
        G = np.array(G); G = np.concatenate([G[:1].mean(1, keepdims=True).repeat(13, 1), G, G[-1:].mean(1, keepdims=True).repeat(13, 1)])
        v, f = grid(loc(G)); add(f"strap{q}" + sd, v, f, PLAIN, STRAP, {"leg" + sd: 1.0}, gloss=0.2)
    v, f = grid(loc(ball(knot + [0, 0.0015, 0.001], (0.0082, 0.0036, 0.0082), 8, 16))); add("disc" + sd, v, f, PLAIN, GOLD * 0.85, {"leg" + sd: 1.0}, gloss=0.8)

# ---------------------------------------------------------------- hair: the generator's shape, cleaned, laid over her complete head
h = np.load(W + "/hair_clean.npz"); hv, hf = h["v"].copy(), h["f"]


def clear(p, gap):
    """push anything that is inside her head, or nearer to it than `gap`, out to that distance"""
    q = p - HC; r = np.linalg.norm(q, axis=1); d = q / r[:, None]; want = head_r(d) + gap
    k = (p[:, 1] > 0.60) & (r < want)
    p[k] = HC + d[k] * want[k][:, None]
    return int(k.sum())


print("hair points moved off her head:", clear(hv, 0.007))
# ---- the front hair is built new, outwards from the drawing's own hairline: a smooth curve seen from the front,
# measured round the middle of her face. Its back edge dives under the generator's hair, so no join shows.
crop = lambda a: np.array([((x + 358 - 911) / 2066, (2184 - (y + 115)) / 2066) for x, y in a])
LINE_R = crop([(880, 640), (886, 590), (884, 530), (872, 470), (846, 402), (800, 332), (752, 266), (708, 206)])
LINE_L = crop([(708, 206), (660, 240), (596, 276), (520, 312), (430, 350), (350, 386), (284, 424), (246, 468), (234, 520), (230, 580), (234, 640)])


def polar(L):
    q = L - HC[:2]; a = np.arctan2(q[:, 1], q[:, 0]); a = np.where(a < -1.6, a + 2 * np.pi, a)
    return PI(a, np.hypot(q[:, 0], q[:, 1])), a[0], a[-1]


pr, aR0, aR1 = polar(LINE_R); pl, aL0, aL1 = polar(LINE_L)
q1_ = np.linspace(0, 1, 27) ** 1.5; q2_ = 1 - np.linspace(1, 0, 38) ** 1.5
A = np.concatenate([aR0 + (aR1 - aR0) * q1_, (aL0 + (aL1 - aL0) * q2_)[1:]])
rho0 = np.where(A <= aR1, pr(np.clip(A, aR0, aR1)), pl(np.clip(A, aL0, aL1)))
# the hair's volume: its width and height are the drawing's outline, its depth is the generator's
from scipy.ndimage import gaussian_filter as gf
dirs = lambda a, b: np.stack([np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)], -1)
GW, GH, GF = 0.2095, 0.270, 0.170
yb_ = np.arange(0.34, 0.96, 0.02)
DB = PI(yb_, g1(np.array([-hv[(np.abs(hv[:, 1] - q) < 0.02) & (np.abs(hv[:, 0]) < 0.06), 2].min() + HC[2] for q in yb_]), 1.5, mode="nearest"))
GB_ = float(DB(0.73))
print("hair depth behind her head's centre", [round(float(DB(q)), 3) for q in (0.4, 0.5, 0.6, 0.73, 0.85)])


def env(d):
    """distance to the outside of the hair along d (upper half)"""
    n = 2.3; r0 = 0.2
    for _ in range(3):  # the lobe to the right of the parting sits a little lower
        h_ = GH - 0.013 * ss(0.025, 0.085, d[..., 0] * r0)
        r0 = ((np.abs(d[..., 0]) / GW) ** n + (np.abs(d[..., 1]) / h_) ** n + (np.abs(d[..., 2]) / np.where(d[..., 2] > 0, GF, GB_)) ** n) ** (-1 / n)
    return r0


def hair_r(a, b, start=None):
    d_ = dirs(a, b); h_ = head_r(d_)
    if start is None: return h_ + 0.012
    k_ = ss(-0.12, 0.60, b - start) - ss(-0.12, 0.60, np.zeros(1))
    return h_ + 0.012 + (env(d_) - h_ - 0.012) * k_ / k_.max()


bb = np.linspace(0.2, 1.75, 1500); b0 = []
for a_, r_ in zip(A, rho0):
    q_ = hair_r(np.full_like(bb, a_), bb) * np.sin(bb); b0.append(bb[np.argmax(q_ >= r_)] if (q_ >= r_).any() else bb[np.argmax(q_)])
b0 = g1(np.array(b0), 0.8, mode="nearest")
side_ = np.minimum(A - aR0, aL1 - A)  # 0 at the two lower ends, in front of her ears
wide_ = 0.002 + 0.16 * ss(0.0, 0.30, side_) + 1.8 * ss(0.27, 0.70, side_)
b1 = np.minimum(b0 + wide_, 2.05)
kk = np.concatenate([[0, 0.012, 0.03, 0.06], np.linspace(0.10, 1, 15)])
Bb = b0[None] + (b1 - b0)[None] * kk[:, None]; Aa = np.repeat(A[None], len(kk), 0)
rr_ = hair_r(Aa, Bb, b0[None])
hug = ss(0.62, 0.16, side_)[None]  # in front of her ears the hair lies close to her face
rr_ = rr_ * (1 - hug) + (head_r(dirs(Aa, Bb)) + 0.005) * hug
# round the front edge over, swell a little behind it, and sink at the back edge
rr_ += (0.0035 * ss(0.0, 0.05, kk)[:, None] - 0.013 * ss(0.80, 1.0, kk)[:, None]) * (1 - 0.6 * hug)
part_ = np.exp(-((A - aR1) / 0.05) ** 2)[None] * ss(1.6, 0.9, Bb)  # the parting: a soft valley
rr_ -= 0.0055 * part_
shell = HC + dirs(Aa, Bb) * rr_[..., None]
hd_ = head_r(dirs(Aa, Bb))
und1 = HC + dirs(Aa[:1], Bb[:1] + 0.004) * (rr_[:1] - 0.006)[..., None]
und2 = HC + dirs(Aa[:1], Bb[:1] + 0.05) * (hd_[:1] + 0.001)[..., None]
v_sh, f_sh = grid(np.concatenate([und2, und1, shell]))
vol_ = (np.cross(v_sh[f_sh[:, 1]] - v_sh[f_sh[:, 0]], v_sh[f_sh[:, 2]] - v_sh[f_sh[:, 0]]) * (v_sh[f_sh].mean(1) - HC)).sum(1).sum()
if vol_ < 0: f_sh = f_sh[:, ::-1]
add("fronthair", v_sh, f_sh, HAIR, np.array([58, 47, 43]) / 255, {"head": 1.0}, gloss=0.6)
# the little loose lock that falls from the parting across her forehead
lk = crop([(704, 196), (672, 250), (620, 298), (560, 332), (500, 353), (446, 366)])
s_ = np.linspace(0, 1, 22); c_ = np.linspace(0, 1, len(lk)); lx, ly = PI(c_, lk[:, 0])(s_), PI(c_, lk[:, 1])(s_)
hz = HC[2] + HF * np.clip(1 - (np.abs(lx) / HX) ** 2.25 - (np.abs(ly - HC[1]) / HUP) ** 2.25, 0, 1) ** (1 / 2.25)
lz = hz + 0.016 - 0.007 * s_
wl = 0.0125 * np.sin(np.pi * np.clip(s_ * 0.86 + 0.14, 0, 1)) ** 0.8 * (1 - s_ ** 5) + 0.0004
G = []
T_ = np.gradient(np.c_[lx, ly, lz], axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True); a = np.linspace(0, 2 * np.pi, 13)
for p_, d_, w_ in zip(np.c_[lx, ly, lz], T_, wl):
    n_z = np.array([p_[0] * 2.0, (p_[1] - HC[1]) * 1.2, 0.3]); n_z -= d_ * (n_z @ d_); n_z /= np.linalg.norm(n_z); b_ = np.cross(d_, n_z)
    G.append(p_ + np.cos(a)[:, None] * b_ * w_ + np.sin(a)[:, None] * n_z * w_ * 0.42)
G = np.array(G); G = np.concatenate([G[:1].mean(1, keepdims=True).repeat(13, 1), G, G[-1:].mean(1, keepdims=True).repeat(13, 1)])
v_, f_ = grid(G); add("lock", v_, f_, HAIR, np.array([58, 47, 43]) / 255, {"head": 1.0}, gloss=0.6)
# the back hair: one sheet from the crown, over the back of her head and down to the ends. How far out it lies is
# measured from the generator's hair; everything else (edges, ends, thickness) is drawn here
th = np.concatenate([[0.10, 0.13, 0.18, 0.24], np.linspace(0.32, np.pi - 0.32, 37), np.pi - np.array([0.24, 0.18, 0.13, 0.10])])
el = np.linspace(np.pi / 2 - 0.02, 0, 10); yd = np.linspace(HC[1], 0.335, 19)[1:]
hd2 = np.stack([np.cos(th), 0 * th, -np.sin(th)], 1)
D_ = np.concatenate([np.cos(e_) * hd2 + [0, np.sin(e_), 0] for e_ in el] + [hd2 for _ in yd])
up_r = env(D_[: len(el) * len(th)]).reshape(len(el), len(th))
WD = PI([0.30, 0.335, 0.38, 0.42, 0.47, 0.53, 0.56, 0.60, 0.66, 0.73], [0.200, 0.206, 0.216, 0.223, 0.226, 0.220, 0.215, 0.210, 0.2085, GW])
lo_r = np.array([((np.abs(hd2[:, 0]) / WD(q)) ** 2.3 + (np.abs(hd2[:, 2]) / DB(max(q, 0.36))) ** 2.3) ** (-1 / 2.3) for q in yd])
rad = np.concatenate([up_r, lo_r])
rad[: len(el)] -= 0.004 * np.sin(np.linspace(np.pi / 2, 0, len(el)))[:, None]
gro = sum(a_ * np.cos(th * f_ + p_) for a_, f_, p_ in ((0.0022, 9, 0.4), (0.0016, 17, 2.0)))
sag = np.concatenate([np.zeros(len(el)), ss(0.70, 0.40, yd)])
rad = rad + gro[None] * (0.15 + sag)[:, None]
tuck = np.concatenate([np.zeros(len(el)), ss(0.405, 0.335, yd)])  # the ends turn in a little
rad = rad - 0.018 * tuck[:, None]
fro = np.minimum(th - th[0], th[-1] - th)  # 0 at the two front edges
endy = 0.332 + 0.011 * np.abs(np.sin(th * 5.5 + 0.5)) + 0.022 * ss(0.7, 0.0, fro)
yy_ = np.concatenate([np.full(len(el), HC[1]), yd]); rows_o, rows_i = [], []
for i, y_ in enumerate(yy_):
    if i < len(el):
        o_ = HC + D_.reshape(len(yy_), len(th), 3)[i] * rad[i][:, None]
        n_ = D_.reshape(len(yy_), len(th), 3)[i]
    else:
        ye = HC[1] + (endy - HC[1]) * (HC[1] - y_) / (HC[1] - 0.335)
        o_ = np.stack([hd2[:, 0] * rad[i], ye, HC[2] + hd2[:, 2] * rad[i]], 1); n_ = hd2
    thk = 0.013 * (1 - 0.9 * tuck[i])
    rows_o.append(o_); rows_i.append(o_ - n_ * thk)
Go, Gi = np.array(rows_o), np.array(rows_i)
# below the ears the two front edges fall back a little and round over
G = np.concatenate([Go, Gi[:, ::-1], Go[:, :1]], 1)
G = np.concatenate([G, np.repeat(G[-1:].mean(1, keepdims=True), G.shape[1], 1) * 0 + (G[-1:] + np.concatenate([Gi, Go[:, ::-1], Gi[:, :1]], 1)[-1:]) / 2])
hv, hf = grid(G)
cen = np.array([0, 0, HC[2]]); fc = hv[hf].mean(1); fnm = np.cross(hv[hf[:, 1]] - hv[hf[:, 0]], hv[hf[:, 2]] - hv[hf[:, 0]])
print("front hair:", len(f_sh), "| back hair:", len(hf))
# the long lock over her shoulder (visitor's left), built as one smooth tapering lock
def ribbon(name, C_, wd, th, w_, seed=0.0, n=16):
    s_ = np.linspace(0, 1, 34); c_ = np.linspace(0, 1, len(C_)); C_ = np.array(C_, float)
    P_ = np.stack([PI(c_, C_[:, i])(s_) for i in range(3)], 1); P_ = np.concatenate([P_[:1], g1(P_, 1.5, axis=0, mode="nearest")[1:-1], P_[-1:]])
    wv = PI(c_, wd)(s_); T_ = np.gradient(P_, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True); a = np.linspace(0, 2 * np.pi, n + 1); G = []
    for p_, d_, wi in zip(P_, T_, wv):
        nz = np.array([p_[0] * 2.5, 0, 1.0]); nz -= d_ * (nz @ d_); nz /= np.linalg.norm(nz); b_ = np.cross(d_, nz)
        q = th * (1 + 0.16 * np.cos(a * 3 + seed))  # a few strands' worth of grooves
        G.append(p_ + np.cos(a)[:, None] * b_ * wi + (np.sin(a) * q)[:, None] * nz * wi)
    G = np.array(G); G = np.concatenate([G[:1].mean(1, keepdims=True).repeat(n + 1, 1), G, G[-1:].mean(1, keepdims=True).repeat(n + 1, 1)])
    v_, f_ = grid(G); y_ = v_[:, 1]
    add(name, v_, f_, HAIR, np.array([58, 47, 43]) / 255, w_(y_), gloss=0.6, free=np.clip((0.60 - y_) / 0.34, 0, 1))
def lw(y_):
    lo = ss(0.62, 0.52, y_); lw_ = ss(0.52, 0.42, y_)
    return {"head": 1 - lo, "hairL1": lo * (1 - lw_), "hairL2": lo * lw_}
ribbon("sidelock", [(-0.150, 0.665, -0.020), (-0.140, 0.625, -0.002), (-0.115, 0.578, 0.040), (-0.098, 0.532, 0.078), (-0.098, 0.488, 0.092), (-0.106, 0.450, 0.090), (-0.098, 0.408, 0.088)], [0.018, 0.024, 0.029, 0.029, 0.024, 0.015, 0.0006], 0.55, lw)
x, y, z = hv.T
loose = ss(0.60, 0.47, y); low = ss(0.47, 0.35, y)
back = ss(0.03, -0.07, z) * (1 - ss(0.12, 0.19, np.abs(x)))
left = ss(0.06, -0.06, x)
w = {"head": 1 - loose, "hairB1": loose * back * (1 - low), "hairB2": loose * back * low}
for sd, sh_ in (("L", left), ("R", 1 - left)):
    w["hair" + sd + "1"] = loose * (1 - back) * sh_ * (1 - low); w["hair" + sd + "2"] = loose * (1 - back) * sh_ * low
add("hair", hv, hf, HAIR, np.array([58, 47, 43]) / 255, w, gloss=0.6, free=np.clip((0.62 - y) / 0.30, 0, 1) ** 1.3)

# ---------------------------------------------------------------- bones
bones = {"root": (0, 0, 0.02), "hips": (0, 0.19, 0.02), "chest": (0, 0.36, 0.02), "head": (0, 0.585, 0.015), "legL": (-0.0555, 0.185, 0.018), "legR": (0.0555, 0.185, 0.018),
         "hairL1": (-0.15, 0.60, 0.0), "hairL2": (-0.18, 0.45, 0.0), "hairR1": (0.15, 0.60, 0.0), "hairR2": (0.18, 0.45, 0.0), "hairB1": (0, 0.60, -0.12), "hairB2": (0, 0.45, -0.15),
         "earL": (-0.1575, 0.655, 0.06), "earR": (0.1575, 0.655, 0.06)}
for sd in "LR":
    bones["arm" + sd], bones["fore" + sd], bones["hand" + sd], bones["fing" + sd] = SH[sd], EL[sd], WR[sd], FG[sd]
par = {"root": "", "hips": "root", "chest": "hips", "head": "chest", "legL": "hips", "legR": "hips", "earL": "head", "earR": "head", "hairB1": "chest", "hairB2": "hairB1"}
for sd in "LR":
    par.update({"arm" + sd: "chest", "fore" + sd: "arm" + sd, "hand" + sd: "fore" + sd, "fing" + sd: "hand" + sd, "hair" + sd + "1": "chest", "hair" + sd + "2": "hair" + sd + "1"})
off = np.cumsum([0] + [len(p["v"]) for p in parts])
grp = np.concatenate([np.full(len(p["f"]), 1 if p["name"][:-1] in ("sleeve", "hand") else 0) for p in parts])
np.savez(W + "/parts.npz", v=np.concatenate([p["v"] for p in parts]), f=np.concatenate([p["f"] + o for p, o in zip(parts, off)]), g=grp,
         **{k: np.concatenate([p[k] for p in parts]) for k in ("n", "mat", "col", "w", "uv", "gloss", "free")},
         names=[p["name"] for p in parts], off=off, bn=BN, bp=[par[b] for b in BN], bx=np.array([bones[b] for b in BN], float))
print("parts", len(parts), "| points", off[-1], "| triangles", len(grp), "|", {p["name"]: len(p["f"]) for p in parts if len(p["f"]) > 900})
