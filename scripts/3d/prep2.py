"""First pass on the model Hunyuan3D made from the arms-out drawing: stand it in our axes (x right, y up, z to the
viewer), take away the floor slab it came with (the drawing's shadow became a floor), and save it as one clean
mesh. Usage: in.glb out.glb"""
import sys

import cv2
import numpy as np

import glb

src, out = sys.argv[1], sys.argv[2]
m = glb.read(src)
P = (m["world"] @ np.c_[m["pos"], np.ones(len(m["pos"]))].T).T[:, :3]
UV, TRI = m["uv"], m["idx"]
print("verts", len(P), "tris", len(TRI), "box", P.min(0).round(3), P.max(0).round(3), "image", m["image_mime"], len(m["image"]) // 1024, "KB")
lo, hi = P.min(0), P.max(0)
# the floor: a wide, flat sheet at the very bottom. Her feet are near the middle; anything that low and far from
# them is floor. Work per triangle so the soles of her sandals stay.
C = P[TRI].mean(1)
n = np.cross(P[TRI[:, 1]] - P[TRI[:, 0]], P[TRI[:, 2]] - P[TRI[:, 0]])
n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
h = hi[1] - lo[1]
low = C[:, 1] < lo[1] + 0.035 * h
# where are the feet? the columns of the model just above the floor
band = (P[:, 1] > lo[1] + 0.05 * h) & (P[:, 1] < lo[1] + 0.12 * h)
fx0, fx1, fz0, fz1 = P[band, 0].min(), P[band, 0].max(), P[band, 2].min(), P[band, 2].max()
pad = 0.012 * h
near = (C[:, 0] > fx0 - pad) & (C[:, 0] < fx1 + pad) & (C[:, 2] > fz0 - pad) & (C[:, 2] < fz1 + pad * 1.6)
# and the flat top of the slab round her feet: low, facing up, and not her sandals (which sit higher)
near &= ~((n[:, 1] > 0.85) & (C[:, 1] < lo[1] + 0.012 * h))
floor = low & ~near
print("feet span x", round(fx0, 3), round(fx1, 3), "z", round(fz0, 3), round(fz1, 3), "| floor tris", int(floor.sum()), "| low tris kept", int((low & near).sum()))
T2 = TRI[~floor]
# also drop anything left that is not joined to the main body (stray flakes of floor)
wid, nw = glb.weld(P)
parent = np.arange(nw)


def find(a):
    while parent[a] != a:
        parent[a] = parent[parent[a]]
        a = parent[a]
    return a


for a, b, c in wid[T2]:
    ra, rb, rc = find(a), find(b), find(c)
    parent[rb] = ra
    parent[rc] = ra
root = np.array([find(a) for a in wid[T2][:, 0]])
ids, cnt = np.unique(root, return_counts=True)
main = ids[np.argmax(cnt)]
print("pieces", len(ids), "largest", int(cnt.max()), "of", len(T2))
big = set(ids[cnt > 60].tolist())
T2 = T2[np.array([r in big for r in root])]
used = np.zeros(len(P), bool)
used[T2] = True
remap = np.cumsum(used) - 1
P2 = P[used]
# stand her on y = 0, centred, 1 tall
lo2, hi2 = P2.min(0), P2.max(0)
k = 1.0 / (hi2[1] - lo2[1])
P2 = (P2 - [(lo2[0] + hi2[0]) / 2, lo2[1], (lo2[2] + hi2[2]) / 2]) * k
total = glb.write(out, P2, UV[used], remap[T2], m["image"], m["image_mime"])
print("wrote", out, total // 1024, "KB", len(P2), "verts", len(T2), "tris", "box", P2.min(0).round(3), P2.max(0).round(3))
