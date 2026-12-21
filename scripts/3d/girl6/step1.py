"""Cut her hair out of the generator's shape along a smooth line, and measure the drawing.
Axes everywhere: x to the visitor's right, y up (soles at 0, top of hair at 1), z towards the visitor.
Drawing pixel (px, py) = model (x, y): x = (px - 911) / 2066, y = (2184 - py) / 2066."""
import os

import cv2
import numpy as np

import glb

W = os.path.dirname(os.path.abspath(__file__))
O = os.path.dirname(W)
im = cv2.imread(O + "/girl-churidar-full.png")
H_, W_ = im.shape[:2]
b, g, r = [im[..., i].astype(int) for i in range(3)]
# ---- the drawing's hair: the dark patch that includes the top of her head (brows and lashes are separate patches)
dark = ((r < 135) & (g < 110) & (b < 110) & (r - g < 60) & (np.abs(g - b) < 40)).astype(np.uint8)
dark[1500:] = 0
teal = (g > r + 25) & (b > r + 25)
dark[teal] = 0
n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)))
hair2d = (lab == lab[250, 850]).astype(np.uint8)
hair2d = cv2.morphologyEx(hair2d, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
cv2.imwrite(W + "/m-hair.png", hair2d * 255)
print("hair pixels", int(hair2d.sum()), "| at brow", hair2d[525, 730], "| at lash", hair2d[640, 650])

m = glb.read(O + "/hy-churidar-clean.glb")
P, UV, TRI = m["pos"], m["uv"], m["idx"]
P = (np.c_[P, np.ones(len(P))] @ m["world"].T)[:, :3]
wid, nw = glb.weld(P)
Q = np.zeros((nw, 3)); Q[wid] = P
T = wid[TRI]
T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
keep = (wid[TRI][:, 0] != wid[TRI][:, 1]) & (wid[TRI][:, 1] != wid[TRI][:, 2]) & (wid[TRI][:, 0] != wid[TRI][:, 2])
tex = cv2.imdecode(np.frombuffer(m["image"], np.uint8), cv2.IMREAD_COLOR)
th, tw = tex.shape[:2]
c = UV[TRI[keep]].mean(1)
col = tex[np.clip((c[:, 1] * th).astype(int), 0, th - 1), np.clip((c[:, 0] * tw).astype(int), 0, tw - 1)].astype(int)
B, G, R = col.T
C = Q[T].mean(1)
brown = (R < 120) & (G < 95) & (B < 90) & (R >= G - 4) & (G >= B - 14)
# which triangles are front-most in the front view
D = np.full((400, 400), -9.0)
gx = np.clip(((Q[:, 0] + 0.5) * 399).astype(int), 0, 399); gy = np.clip((Q[:, 1] * 399).astype(int), 0, 399)
np.maximum.at(D, (gy, gx), Q[:, 2])
D = cv2.dilate(D.astype(np.float32), np.ones((5, 5)))
cx = np.clip(((C[:, 0] + 0.5) * 399).astype(int), 0, 399); cy = np.clip((C[:, 1] * 399).astype(int), 0, 399)
front = C[:, 2] > D[cy, cx] - 0.02
px = np.clip((C[:, 0] * 2066 + 911).astype(int), 0, W_ - 1); py = np.clip((2184 - C[:, 1] * 2066).astype(int), 0, H_ - 1)
lab3 = np.where(front & (C[:, 1] > 0.56), hair2d[py, px] > 0, brown) & (C[:, 1] > 0.30)
# smooth the label over the surface, then cut every triangle exactly where the label crosses a half
e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
num, den = np.zeros(nw), np.zeros(nw)
for k in range(3):
    np.add.at(num, T[:, k], lab3.astype(float)); np.add.at(den, T[:, k], 1)
s = num / np.maximum(den, 1)
deg = np.bincount(e.ravel(), minlength=nw)
for _ in range(9):
    a = np.bincount(e[:, 0], s[e[:, 1]], nw) + np.bincount(e[:, 1], s[e[:, 0]], nw)
    s = 0.4 * s + 0.6 * a / np.maximum(deg, 1)
V = list(Q); F = []; cutpt = {}


def mid(i, j):
    k = (min(i, j), max(i, j))
    if k not in cutpt:
        t = (0.5 - s[i]) / (s[j] - s[i])
        cutpt[k] = len(V); V.append(Q[i] + (Q[j] - Q[i]) * t)
    return cutpt[k]


for t in T:
    ins = [s[i] > 0.5 for i in t]
    if all(ins):
        F.append(tuple(t))
    elif any(ins):
        poly = []
        for k in range(3):
            i, j = t[k], t[(k + 1) % 3]
            if ins[k]: poly.append(i)
            if ins[k] != ins[(k + 1) % 3]: poly.append(mid(i, j))
        F += [(poly[0], poly[k], poly[k + 1]) for k in range(1, len(poly) - 1)]
V, F = np.array(V), np.array(F)
# the largest connected piece only
par = np.arange(len(V))
def find(a):
    while par[a] != a:
        par[a] = par[par[a]]; a = par[a]
    return a
for a_, b_, c_ in F:
    ra = find(a_); par[find(b_)] = ra; par[find(c_)] = ra
root = np.array([find(a) for a in F[:, 0]])
ids, cnt = np.unique(root, return_counts=True)
print("hair pieces", sorted(cnt.tolist())[-6:])
F = F[np.isin(root, ids[cnt > 250])]
u, F = np.unique(F, return_inverse=True); V = V[u]; F = F.reshape(-1, 3)
print("hair cut: verts", len(V), "tris", len(F), "box", V.min(0).round(3), V.max(0).round(3))
np.savez(W + "/hair_cut.npz", v=V, f=F)
# the body's depth, where the generator is trustworthy
print("  y    kurta half-width  back z  front z")
isteal = (G > R + 20) & (B > R + 20)
for y in np.arange(0.17, 0.53, 0.03):
    q = isteal & (np.abs(C[:, 1] - y) < 0.012) & (np.abs(C[:, 0]) < 0.13)
    if q.sum() > 4: print(f"  {y:.2f}   {np.percentile(np.abs(C[q, 0]), 97):.3f}   {np.percentile(C[q, 2], 3):.3f}   {np.percentile(C[q, 2], 97):.3f}")
for y in (0.55, 0.6, 0.65, 0.7, 0.75, 0.8):
    q = ~lab3 & (np.abs(C[:, 1] - y) < 0.01) & (np.abs(C[:, 0]) < 0.03); print("  head", y, "front z", C[q, 2].max().round(3) if q.any() else None)
eye = im[560:760, 600:850]
cv2.imwrite(W + "/d-eye.png", cv2.resize(eye, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC))
