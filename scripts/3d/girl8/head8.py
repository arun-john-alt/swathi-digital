"""Her new head (Dec 2026): the drawing's own face on a gently rounded head, and hair made of separate thick locks.
Takes ../build/parts.npz (her clothes, hands, feet, as they are live), swaps head, ears and hair, moves the earrings.
Writes parts.npz here for bl_ao.py and pack8.py. Axes: x to the visitor's right, y up (soles 0, hair top 1), z to the visitor.
For hair, `col` holds which way the strands run and `gloss` the lock's own tone. For face and ears, `gloss` is how much
of the drawing shows (1 on the face, 0 round the sides, where `col` carries its colours on)."""
import json
import os
import sys

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator as PI
from scipy.ndimage import gaussian_filter as gf

W = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/"); OLD = os.path.dirname(W) + "/build"
sys.path.insert(0, OLD)
import glb

o = np.load(OLD + "/parts.npz", allow_pickle=True)
BN = [str(b) for b in o["bn"]]; B = {n: i for i, n in enumerate(BN)}
parts = []


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def normals(v, f):
    wid, n = glb.weld(v, 1e-6); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); a = np.zeros((n, 3))
    for k in range(3): np.add.at(a, wid[f[:, k]], fn)
    return (a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-12))[wid]


def tri(m, n):
    a = np.arange(m * n).reshape(m, n); q = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], -1).reshape(-1, 4)
    return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def clean(v, f):
    f = f[np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) > 1e-10]
    u, inv = np.unique(f, return_inverse=True); return u, inv.reshape(-1, 3)


def add(name, v, f, mat, col, w, nrm, uv=None, gloss=1.0, free=0.0):
    k = (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * nrm[f].sum(1)).sum(1) < 0; f = np.where(k[:, None], f[:, ::-1], f)  # every triangle faces the way its shading says
    u, f = clean(v, f); n = len(v); wt = np.zeros((n, len(BN)))
    for k, x in w.items(): wt[:, B[k]] = x
    full = lambda a, k: np.broadcast_to(np.asarray(a, float).reshape((-1, k) if np.ndim(a) else (1,)), (n, k)).copy()
    parts.append(dict(name=name, v=v[u], f=f, n=nrm[u], mat=np.full(len(u), mat), col=full(col, 3)[u], w=(wt / wt.sum(1, keepdims=True))[u], uv=(np.zeros((n, 2)) if uv is None else uv)[u], gloss=full(gloss, 1)[u, 0], free=full(free, 1)[u, 0]))


G2 = lambda x, y, cx, cy, sx, sy: np.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))
# ------------------------------------------------------------------ the head: only gently rounded, her face is the drawing's
HC = np.array([0.0, 0.73, 0.03]); HX, HDN, HUP, HF, HB = 0.159, 0.143, 0.225, 0.150, 0.150


def head_r(d):
    a = np.abs(d); h = np.where(d[..., 1] < 0, HDN, HUP); z = np.where(d[..., 2] > 0, HF, HB)
    return ((a[..., 0] / HX) ** 2.25 + (a[..., 1] / h) ** 2.25 + (a[..., 2] / z) ** 2.25) ** (-1 / 2.25)


def sphere(la, lo): return np.stack(np.broadcast_arrays(np.cos(la) * np.cos(lo), np.sin(la), np.cos(la) * np.sin(lo)), -1)


# Her face shape: widest just under her eyes, then one round curve down to a small chin. curve, tip: how early the cheeks
# start to draw in, and how small the chin is; puff: a little fullness of cheek; small: how much smaller her whole head
# is; frame: how far the locks by her ears come in over her cheeks.
SHAPE = {"curve": 1.70, "tip": 0.58, "puff": 0.02, "low": 0.02, "small": 0.07, "frame": 0.008, "back": 0.065, "crown": 0.065, "brow": 0.012, "corner": 0.09, **json.loads(os.environ.get("FACE", "{}"))}; OUT = os.environ.get("OUTDIR", W)


def jaw(x, y):
    """her features keep their places; only the outer cheeks and jaw come in"""
    y0, y1 = 0.722, HC[1] - HDN; half = HX * np.clip(1 - (np.abs(y - HC[1]) / np.where(y < HC[1], HDN, HUP)) ** 2.25, 1e-9, 1) ** (1 / 2.25)
    u = np.clip((y0 - y) / (y0 - y1), 0, 1 - 1e-6); want = HX * (1 - u ** SHAPE["curve"]) ** SHAPE["tip"] if SHAPE["curve"] else half
    k = np.where(y < y0, np.minimum(want / half, 1), 1) + SHAPE["puff"] * np.exp(-((y - 0.684) / 0.026) ** 2) + SHAPE["low"] * np.exp(-((y - 0.630) / 0.022) ** 2); w = ss(0.12, 0.92, np.abs(x) / np.maximum(half, 1e-3))
    return x * (1 + (k - 1) * w)


def head(la, lo, shaped=False):
    D = sphere(la, lo); H = HC + D * head_r(D)[..., None]; x, y = H[..., 0], H[..., 1]; dz = 0 * x
    for s in (-1, 1): dz = dz + 0.0110 * G2(x, y, s * 0.086, 0.660, 0.044, 0.036) - 0.0035 * G2(x, y, s * 0.074, 0.745, 0.040, 0.030)
    dz += 0.0050 * G2(x, y, 0, 0.690, 0.10, 0.075) + 0.0085 * G2(x, y, 0, 0.646, 0.040, 0.022) + 0.0105 * G2(x, y, 0, 0.608, 0.036, 0.020)
    dz += 0.0145 * np.exp(-((x / 0.0190) ** 2 + ((y - 0.6865) / 0.0150) ** 2) ** 1.5)
    H[..., 2] += ss(0.0, 0.07, H[..., 2] - HC[2]) * dz
    if shaped: H[..., 0] = jaw(H[..., 0], H[..., 1])
    return H


la = np.r_[np.linspace(-np.pi / 2, -0.75, 8)[:-1], np.linspace(-0.75, 0.30, 34)[:-1], np.linspace(0.30, np.pi / 2, 14)][:, None]
lo = np.r_[np.linspace(0, np.pi, 65)[:-1], np.linspace(np.pi, 2 * np.pi, 17)][None]
H = head(la, lo); S1 = head(la, lo, True); e = 1e-3; dn = np.cross(head(la, lo + e, True) - head(la, lo - e, True), head(np.clip(la + e, -1.5707, 1.5707), lo, True) - head(np.clip(la - e, -1.5707, 1.5707), lo, True))
dn /= np.linalg.norm(dn, axis=2, keepdims=True) + 1e-15; dn *= np.sign((dn * (H - HC)).sum(2, keepdims=True)); dn[0], dn[-1] = [0, -1, 0], [0, 1, 0]
v, n = H.reshape(-1, 3), dn.reshape(-1, 3); f = tri(*H.shape[:2]); q = v[f].mean(1); f = f[~((q[:, 2] < -0.02) & (q[:, 1] > 0.63)) & (q[:, 1] < 0.93)]
at = cv2.imread(W + "/face-layer.png")[..., ::-1].astype(np.float32)  # the drawing's face, her hair taken out (882 x 860)
half = 0.159 * np.clip(1 - (np.abs(v[:, 1] - 0.73) / np.where(v[:, 1] < 0.73, 0.143, 0.225)) ** 2.25, 0, 1) ** (1 / 2.25); r_ = np.abs(v[:, 0]) / np.maximum(half, 1e-4)
Yq, Xq = np.mgrid[0:860, 0:882]; keep = np.ones((860, 882), np.float32)  # lashes and brows must not smudge into the skin
for cx in (746, 1076): keep[(np.abs(Xq + 470 - cx) < 142) & (np.abs(Yq + 150 - 625) < 150)] = 0
keep[np.abs(Xq - 441) > 330] = 0; wb = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
soft = (wb(at * keep[..., None], 24) + 1e-3 * wb(at * keep[..., None], 90)) / (wb(keep, 24) + 1e-3 * wb(keep, 90) + 1e-9)[..., None]
xs = np.sign(v[:, 0]) * np.minimum(r_, 0.80) * half
side = soft[np.clip(2184 - 2066 * v[:, 1] - 150, 0, 859).astype(int), np.clip(911 + 2066 * xs - 470, 0, 881).astype(int)] / 255
SKIN = np.array([250, 180, 132]) / 255; t = 0.85 * ss(0.105, 0.030, v[:, 2])[:, None]
shy = ss(0.018, -0.004, v[:, 2]) * ss(0.705, 0.665, v[:, 1]); shy = shy[:, None]  # behind her ears, under the hair, it is dim
add("head", S1.reshape(-1, 3), f, 0, (side * (1 - t) + SKIN * t) * (1 - shy * np.array([0.50, 0.60, 0.64])), {"head": 1.0}, n, uv=v[:, :2], gloss=ss(0.93, 0.80, r_) * ss(0.045, 0.075, v[:, 2]))
EARX = float(jaw(np.array(0.152), np.array(0.672))) - 0.152  # her ears and earrings go with her cheeks
for s, sd in ((-1, "L"), (1, "R")):  # ears: a rolled rim and a bowl
    a, b = np.linspace(-np.pi / 2, np.pi / 2, 19)[:, None], np.linspace(0, 2 * np.pi, 27)[None]; E = sphere(a, b)[..., [0, 2, 1]]
    rho = np.hypot(E[..., 0] + s * 0.10, E[..., 1] - 0.03); up = E[..., 2]; fr = (up > 0) * ss(0, 0.3, up); E = E * [0.029, 0.043, 0.0135]
    E[..., 2] += fr * (0.0042 * np.exp(-((rho - 0.74) / 0.15) ** 2) - 0.0135 * np.exp(-((rho / 0.50) ** 3))); k = s * 0.78  # turned to the side as well as the front, so it reads as an ear from both
    E = np.stack([E[..., 0] * np.cos(k) + E[..., 2] * np.sin(k), E[..., 1], -E[..., 0] * np.sin(k) + E[..., 2] * np.cos(k)], -1) + [s * (0.1665 + EARX), 0.694, 0.033]
    v = E.reshape(-1, 3); f = tri(*E.shape[:2]); n = normals(v, f); n *= np.sign(((v - v.mean(0)) * n).sum()); inn = (np.exp(-(rho / 0.55) ** 2) * fr).reshape(-1, 1)
    add("ear" + sd, v, f, 0, SKIN * (1 - 0.35 * inn) + np.array([232, 120, 92]) / 255 * 0.35 * inn, {"head": 1.0}, n, uv=v[:, :2], gloss=0.0)

# ------------------------------------------------------------------ hair: flow curves first, then thick locks laid along them
SLIM = 0.0085  # the locks stand this far off the flow curves, so the curves sit that much nearer her head
GW, GH, GF, GB = 0.2090 - SLIM, 0.2660 - SLIM, 0.172 - SLIM, 0.188 - SLIM


def env(d):
    p = 2.2; return ((np.abs(d[..., 0]) / GW) ** p + (np.abs(d[..., 1]) / np.where(d[..., 1] > 0, GH, 0.6)) ** p + (np.abs(d[..., 2]) / np.where(d[..., 2] > 0, GF, GB)) ** p) ** (-1 / p)


def on_head(x, y, gap=0.010): return (x, y, HC[2] + HF * np.clip(1 - (abs(x) / HX) ** 2.25 - (abs(y - HC[1]) / HUP) ** 2.25, 0, 1) ** (1 / 2.25) + gap)


PART = [(0.0755, 0.905, 0.138), (0.078, 0.950, 0.100), (0.066, 0.980, 0.040), (0.048, 0.970, -0.045), (0.020, 0.910, -0.115)]
UC = [0.0, 0.17, 0.42, 0.70, 1.0]
ends = lambda s, x, z: [(s * x, 0.60, z), (s * (x + 0.008), 0.48, z + 0.002), (s * (x + 0.002), 0.38, z + 0.004), (s * (x - 0.022), 0.322, z * 0.86 + 0.004)]
LEFT = [
    [PART[0]] + [on_head(*p) for p in ((0.052, 0.8850), (0.021, 0.868), (-0.016, 0.850), (-0.0595, 0.832), (-0.098, 0.8120), (-0.130, 0.788))] + [(-0.1620, 0.752, 0.082), (-0.1880, 0.708, 0.055), (-0.1970, 0.652, 0.018)] + ends(-1, 0.188, -0.006),
    [PART[1], (0.02, 0.938, 0.135), (-0.06, 0.906, 0.135), (-0.128, 0.852, 0.106), (-0.176, 0.795, 0.070), (-0.199, 0.730, 0.030), (-0.200, 0.67, -0.018)] + ends(-1, 0.200, -0.030),
    [PART[2], (-0.02, 0.984, 0.045), (-0.102, 0.948, 0.035), (-0.164, 0.880, 0.010), (-0.195, 0.80, -0.020), (-0.198, 0.70, -0.055)] + ends(-1, 0.189, -0.075),
    [PART[3], (-0.02, 0.963, -0.055), (-0.085, 0.920, -0.080), (-0.132, 0.85, -0.102), (-0.148, 0.76, -0.120), (-0.146, 0.68, -0.130)] + ends(-1, 0.134, -0.126),
    [PART[4], (0.026, 0.88, -0.136), (0.024, 0.82, -0.150), (0.022, 0.75, -0.155), (0.020, 0.68, -0.157)] + ends(-1, -0.018, -0.153)]
RIGHT = [
    [PART[0]] + [on_head(*p) for p in ((0.0963, 0.8727), (0.1196, 0.841), (0.1390, 0.807))] + [(0.1620, 0.752, 0.082), (0.1880, 0.708, 0.055), (0.1970, 0.652, 0.018)] + ends(1, 0.188, -0.006),
    [PART[1], (0.110, 0.914, 0.106), (0.147, 0.862, 0.087), (0.178, 0.80, 0.067), (0.199, 0.730, 0.030), (0.200, 0.67, -0.018)] + ends(1, 0.200, -0.030),
    [PART[2], (0.112, 0.952, 0.035), (0.160, 0.890, 0.015), (0.194, 0.80, -0.020), (0.198, 0.70, -0.055)] + ends(1, 0.189, -0.075),
    [PART[3], (0.090, 0.930, -0.070), (0.129, 0.86, -0.097), (0.148, 0.76, -0.120), (0.146, 0.68, -0.130)] + ends(1, 0.134, -0.126),
    [PART[4], (0.000, 0.87, -0.132), (-0.010, 0.82, -0.146), (-0.014, 0.75, -0.151), (-0.016, 0.68, -0.153)] + ends(1, -0.018, -0.149)]
NV, NU, K = 440, 161, 8


def along(P, n):
    P = np.array(P, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    Q = np.stack([PI(t, P[:, i])(np.linspace(0, t[-1], 400)) for i in range(3)], 1); Q[1:-1] = gf(Q, (7, 0), mode="nearest")[1:-1]
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, t[-1], n), t, Q[:, i]) for i in range(3)], 1)


rng = np.random.default_rng(7)


def swing(v):
    """which bone carries each point: her head down to the ears, then the chains that swing"""
    x, y, z = v.T; loose = ss(0.60, 0.47, y); low = ss(0.47, 0.35, y); back = ss(0.03, -0.07, z) * (1 - ss(0.12, 0.19, np.abs(x))); left = ss(0.06, -0.06, x)
    w = {"head": 1 - loose, "hairB1": loose * back * (1 - low), "hairB2": loose * back * low}
    for sd, k in (("L", left), ("R", 1 - left)): w["hair" + sd + "1"] = loose * (1 - back) * k * (1 - low); w["hair" + sd + "2"] = loose * (1 - back) * k * low
    return w, np.clip((0.62 - y) / 0.30, 0, 1) ** 1.3


def strand(G, across, wide):
    """where on the picture of strands each point sits, and which way the strands run there"""
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G.mean(1), axis=0), axis=1))]; T = np.gradient(G, axis=0); T /= np.linalg.norm(T, axis=2, keepdims=True) + 1e-12
    u0 = rng.uniform(0.01, 0.99 - wide); return np.stack(np.broadcast_arrays(u0 + across[None] * wide, 0.01 + L[:, None] / 0.80), -1).reshape(-1, 2), T.reshape(-1, 3)


def put(name, G, across, wide, tone, rig, out_):
    v = G.reshape(-1, 3); f = tri(*G.shape[:2]); n = normals(v, f)
    if (n * out_.reshape(-1, 3)).sum() < 0: n = -n; f = f[:, ::-1]
    uv, T = strand(G, across, wide); w, free = rig(v); add(name, v, f, 1, T * 0.5 + 0.5, w, n, uv=uv, gloss=tone, free=free)


for sgn, CUR, N in ((-1, LEFT, 15), (1, RIGHT, 12)):
    CUR = [[(c[0][0] - sgn * 0.006, c[0][1], c[0][2])] + c[1:] for c in CUR]  # both sides reach a little past the parting, so no gap shows
    C = np.array([along(c, NV) for c in CUR]); uf = np.linspace(0, 1, NU); S = PI(UC, C, axis=0)(uf)  # (NU, NV, 3)
    d = S - HC; r = np.linalg.norm(d, axis=2); d /= r[..., None]; up = ss(0.70, 0.80, S[..., 1]) * ss(0.0, 0.20, uf)[:, None]
    r = r * (1 - up) + env(d) * up; r = np.where(S[..., 1] > 0.62, np.maximum(r, head_r(d) + 0.009), r); vv = np.linspace(0, 1, NV)
    r -= 0.005 * ss(0.08, 0.0, vv)[None]; S = HC + d * r[..., None]; S = np.stack([gf(S[..., i], (3, 8), mode="nearest") for i in range(3)], -1)
    q = ss(0.30, 0.42, vv)[None, :, None]; S = S * (1 - q) + np.stack([gf(S[..., i], (3, 30), mode="nearest") for i in range(3)], -1) * q  # past the forehead the hair bends in one long easy curve
    dn = np.cross(np.gradient(S, axis=0), np.gradient(S, axis=1)); dn /= np.linalg.norm(dn, axis=2, keepdims=True) + 1e-12
    q = S - np.array([0, 0, -0.01]); q[..., 1] = np.where(S[..., 1] > 0.75, S[..., 1] - 0.75, 0); dn *= np.sign((dn * q).sum(2, keepdims=True))
    ed = np.r_[0, np.cumsum(rng.uniform(0.55, 1.5, N))]; ed /= ed[-1]
    look = lambda A, u, j: np.stack([np.interp(u, uf, A[:, j, i]) for i in range(3)], 1)
    for i in range(N):
        a, b = ed[i] - 0.014 * (i > 0), ed[i + 1] + 0.014; mid = (a + b) / 2; last = rng.uniform(0.972, 1.0) * (NV - 1); lift = 0.0010 * (i % 2) + (0.002 if i == 0 else 0); G, Q = [], []
        for t in np.r_[np.linspace(0, 0.60, 33), np.linspace(0.60, 0.91, 7)[1:], 0.95, 0.98, 1.0]:
            j = int(round(t * last)); w = 1.0 - 0.26 * ss(0.88, 1.0, t) ** 2  # the ends stay wide enough to overlap; they thin and round over instead
            th = 1 - 0.85 * ss(0.90, 1.0, t); uu = np.clip(mid + (np.linspace(a, b, K) - mid) * w, 0, 1)
            p, m = look(S, uu, j), look(dn, uu, j); m /= np.linalg.norm(m, axis=1, keepdims=True)
            h = min(0.24 * np.linalg.norm(p[-1] - p[0]), 0.0085) * (0.16 + 0.84 * ss(0.08, 0.48, t)) * th; arch = np.sin(np.pi * np.linspace(0, 1, K)) ** 0.62
            top = p + m * (arch * h + lift * th)[:, None]
            top[:, 1] += 0.0055 * ss(0.93, 1.0, t) * (np.abs(np.linspace(-1, 1, K)) ** 2)  # each end is a soft curve, not a cut
            und = [p[0] * 0.75 + p[1] * 0.25 - m[0] * 0.0055 * th, p[-1] * 0.75 + p[-2] * 0.25 - m[-1] * 0.0055 * th]
            G.append(np.concatenate([und[:1], top, und[1:]])); Q.append(np.concatenate([m[:1], m, m[-1:]]))
        G, Q = np.array(G), np.array(Q); put(f"hair{sgn}_{i}", G, np.r_[0, np.linspace(0, 1, K), 1], min((b - a) * 2.4, 0.40), rng.uniform(0.42, 0.58), swing, Q)


def lock(name, P, wd, flat, tone, lean, rig, n=12, m=26, wide=0.16):
    C = along(P, m); s = np.linspace(0, 1, m); w = PI(np.linspace(0, 1, len(wd)), wd)(s); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); a = np.linspace(np.pi, 3 * np.pi, n + 1); G, Q = [], []
    for p, t, k in zip(C, T, w):
        nz = np.array([p[0] * lean[0], lean[1] * (p[1] - 0.73), lean[2]]); nz -= t * (nz @ t); nz /= np.linalg.norm(nz); b = np.cross(t, nz); g = np.cos(a)[:, None] * b * k + np.sin(a)[:, None] * nz * k * flat; G.append(p + g); Q.append(g / k)
    put(name, np.array(G), np.abs(np.linspace(-1, 1, n + 1)), wide, tone, rig, np.array(Q))


still = lambda v: ({"head": np.ones(len(v))}, 0.0)
g = lambda pts, gap: [on_head(*p, gap=q) for p, q in zip(pts, gap)]
# the loose lock across her forehead, close to her skin, and one soft lock in front of each ear
lock("fore", [(0.0735, 0.908, 0.128)] + g([(0.058, 0.872), (0.034, 0.850), (0.003, 0.834), (-0.026, 0.8245), (-0.050, 0.8195)], (0.0075, 0.0060, 0.0050, 0.0042, 0.0034)), [0.006, 0.0140, 0.0165, 0.0135, 0.0075, 0.0002], 0.36, 0.52, (2, 1.2, 0.5), still)
for s, sd in ((-1, "L"), (1, "R")):
    fr = SHAPE["frame"]; lock("side" + sd, [(s * 0.1500, 0.830, 0.066), (s * (0.1580 - fr * 0.5), 0.790, 0.078 + fr * 0.4), (s * (0.1655 - fr), 0.740, 0.082 + fr), (s * (0.1655 - fr), 0.702, 0.083 + fr), (s * (0.1600 - fr + EARX * 0.5), 0.678, 0.086 + fr), (s * (0.1520 - fr + EARX), 0.660, 0.089 + fr)], [0.006, 0.0150, 0.0180, 0.0145, 0.0080, 0.0002], 0.36, 0.5, (3, 0, 0.55), still, m=20)


def shoulder(v):
    y = v[:, 1]; lo_ = ss(0.62, 0.52, y); lw = ss(0.52, 0.42, y); return {"head": 1 - lo_, "hairL1": lo_ * (1 - lw), "hairL2": lo_ * lw}, np.clip((0.60 - y) / 0.34, 0, 1)


for i, (dx, dz, k, tn) in enumerate(((0, 0, 1.0, 0.54), (-0.020, -0.012, 0.85, 0.46), (0.014, -0.010, 0.72, 0.50))):  # the long lock over her shoulder: three strands together
    lock(f"long{i}", [(-0.166 + dx * 0.2, 0.690, -0.005), (-0.154 + dx * 0.5, 0.640, 0.010), (-0.128 + dx, 0.585, 0.044), (-0.110 + dx, 0.535, 0.076), (-0.106 + dx, 0.485, 0.094), (-0.112 + dx, 0.440, 0.096 + dz), (-0.106 + dx * 0.6, 0.392 + 0.02 * (k < 1), 0.092 + dz)],
         np.array([0.010, 0.019, 0.025, 0.026, 0.022, 0.014, 0.0008]) * k, 0.5, tn, (2.5, 0, 1.0), shoulder, m=28)
# a dark cap just over the skull, so no skin can show between locks
D = sphere(np.linspace(-0.4, np.pi / 2, 24)[:, None], np.linspace(-np.pi / 2, 1.5 * np.pi, 49)[None]); cap = (HC + D * (head_r(D) + 0.004)[..., None]).reshape(-1, 3); f = tri(*D.shape[:2]); c = cap[f].mean(1)
front = np.interp(c[:, 0], [-0.16, -0.13, -0.098, -0.0595, -0.016, 0.021, 0.052, 0.0755, 0.0963, 0.1196, 0.142, 0.16], [0.80, 0.82, 0.842, 0.860, 0.879, 0.897, 0.914, 0.933, 0.904, 0.872, 0.84, 0.80])
f = f[np.where(c[:, 2] > 0.060, c[:, 1] > front, (c[:, 1] > 0.755) | ((c[:, 2] < 0.024) & (c[:, 1] > 0.60)))]; add("cap", cap, f, 1, [0.5, 0.0, 0.5], {"head": 1.0}, D.reshape(-1, 3), uv=np.full((len(cap), 2), 0.5), gloss=0.12)

# ------------------------------------------------------------------ everything else as it is live; the earrings hang a little further out
GONE = {"head", "earL", "earR", "fronthair", "lock", "sidelock", "hair"}; names, off = [str(x) for x in o["names"]], o["off"]; bx = o["bx"].copy()
for i, nm in enumerate(names):
    if nm in GONE: continue
    s = slice(off[i], off[i + 1]); f = o["f"]; f = f[(f[:, 0] >= off[i]) & (f[:, 0] < off[i + 1])] - off[i]; p = {k: o[k][s].copy() for k in ("v", "n", "mat", "col", "w", "uv", "gloss", "free")}
    if nm[:4] in ("stud", "wire", "drop"):
        p["col"][:] = np.array([255, 198, 66]) / 255; p["v"] += [np.sign(p["v"][0, 0]) * (0.006 + EARX), 0, -0.007]; m = p["v"].mean(0); p["v"] = m + (p["v"] - m) * (1.12 if nm[:4] != "wire" else 1)
    parts.append(dict(name=nm, f=f, **p))
for sd, s in (("L", -1), ("R", 1)): bx[B["ear" + sd]] += [s * (0.006 + EARX), 0, -0.007]
def rounder(v):
    """a real skull under it all: the back of her head swells out behind the ears and tucks in at the neck (back), the
    crown is fuller between top and sides (crown), and the forehead curves instead of standing flat (brow)"""
    d = v - HC; x, y, z = d.T; hor = np.hypot(x, z) + 1e-9; el = np.arctan2(np.maximum(y, 0), hor); b = ss(0.25, -0.55, z / hor)
    d = d * (1 + SHAPE["crown"] * np.sin(2 * el) ** 2 * (0.30 + 0.70 * b))[:, None]; Y = v[:, 1]
    c = np.maximum(-z / hor, 0) * np.abs(x) / hor * 2  # 1 half way between her side and her back: the outline she shows when she turns
    d[:, [0, 2]] *= (1 + SHAPE["corner"] * c ** 0.8 * np.exp(-((Y - 0.815) / np.where(Y > 0.815, 0.13, 0.13)) ** 2))[:, None]
    q = np.maximum(-z, 0) / 0.2; d[:, 2] -= SHAPE["back"] * q * q / (q + 0.25) * np.exp(-((Y - 0.79) / np.where(Y > 0.79, 0.17, 0.155)) ** 2)
    d[:, 2] += SHAPE["brow"] * ss(0.0, 0.10, z) * np.exp(-((Y - 0.805) / 0.075) ** 2 - (x / 0.13) ** 2)
    return HC + d


def bend(p, fn):
    """move a part and turn its shading with it"""
    v, n, e = p["v"], p["n"], 1e-4; J = np.stack([(fn(v + e * a) - fn(v - e * a)) / (2 * e) for a in np.eye(3)], -1)
    m = np.einsum("nji,nj->ni", np.linalg.inv(J), n); p["n"] = m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-12)
    if p["mat"][0] == 1: t = np.einsum("nij,nj->ni", J, p["col"] * 2 - 1); p["col"] = t / (np.linalg.norm(t, axis=1, keepdims=True) + 1e-12) * 0.5 + 0.5  # the way the strands run
    p["v"] = fn(v)


def smaller(v):
    piv = np.array([0, 0.585, 0.0]); return piv + (v - piv) * (1 - SHAPE["small"] * ss(0.44, 0.63, v[:, 1:2]))


for p in parts:
    if p["name"] in ("head", "cap", "foreL_") or p["name"][:3] in ("ear", "wir", "stu", "dro") or p["mat"][0] == 1:
        if p["name"] == "head" or p["mat"][0] == 1: bend(p, rounder)
        p["v"] = smaller(p["v"])
for sd in "LR": bx[B["ear" + sd]] = smaller(bx[B["ear" + sd]][None])[0]
off = np.cumsum([0] + [len(p["v"]) for p in parts]); grp = np.concatenate([np.full(len(p["f"]), 1 if p["name"][:-1] in ("sleeve", "hand") else 0) for p in parts])
np.savez(OUT + "/parts.npz", v=np.concatenate([p["v"] for p in parts]), f=np.concatenate([p["f"] + q for p, q in zip(parts, off)]), g=grp, **{k: np.concatenate([p[k] for p in parts]) for k in ("n", "mat", "col", "w", "uv", "gloss", "free")}, names=[p["name"] for p in parts], off=off, bn=o["bn"], bp=o["bp"], bx=bx)
hr = [p for p in parts if p["mat"][0] == 1]; print("points", off[-1], "triangles", len(grp), "| hair", sum(len(p["v"]) for p in hr), sum(len(p["f"]) for p in hr), "| head", len(parts[0]["v"]), len(parts[0]["f"]))
