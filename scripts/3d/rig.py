"""Second pass on the baked model (girl-baked.glb), numpy and OpenCV only:
  1. hands: the generator made claws. Their triangles are cut out and each hand is replaced by a small rounded
     mitten with a thumb, shaded in the same painted way as the rest of her.
  2. hair and earrings: every vertex gets a weight saying how freely it may move (0 on the scalp and the body,
     1 at the ends of the hair), smoothed across the mesh so nothing tears. The page moves them in the vertex shader.
The extra vertex data is the attribute _FX = (hair weight, hand shade, earring weight).
Usage: dir out.glb"""
import sys

import cv2
import numpy as np

import glb

d, out = sys.argv[1], sys.argv[2]
m = glb.read(f"{d}/girl-baked.glb")
orig = glb.read(f"{d}/girl-1-3d.glb")
P, UV, TRI = m["pos"], m["uv"], m["idx"]
lo, hi = P.min(0), P.max(0)
size = hi - lo
T = (P - lo) / size  # 0..1 in the box: x right, y up, z to the viewer
wid, nw = glb.weld(P)


def tri_hsv(image):
    tex = cv2.imdecode(np.frombuffer(image, np.uint8), cv2.IMREAD_COLOR)
    H, W = tex.shape[:2]
    c = UV[TRI].mean(1)
    col = tex[np.clip((c[:, 1] * H).astype(int), 0, H - 1), np.clip((c[:, 0] * W).astype(int), 0, W - 1)]
    return cv2.cvtColor(col[None], cv2.COLOR_BGR2HSV)[0].astype(int), col


hsv_o, _ = tri_hsv(orig["image"])
hsv_b, col_b = tri_hsv(m["image"])
C = T[TRI].mean(1)
wt = wid[TRI]  # welded corner ids per triangle

# ---------- 1. hands ----------
teal = (hsv_o[:, 0] > 70) & (hsv_o[:, 0] < 110) & (hsv_o[:, 1] > 60)
pink = (hsv_o[:, 0] > 150) & (hsv_o[:, 0] < 175) & (hsv_o[:, 1] > 90)
black = hsv_o[:, 2] < 55
skin = (hsv_o[:, 0] >= 3) & (hsv_o[:, 0] <= 22) & (hsv_o[:, 1] > 50) & (hsv_o[:, 2] > 120)
# triangles that share a welded edge
edges = {}
for t, (a, b, c) in enumerate(wt):
    for e in ((a, b), (b, c), (c, a)):
        edges.setdefault((min(e), max(e)), []).append(t)
nbr = [[] for _ in TRI]
for ts in edges.values():
    for t in ts:
        nbr[t].extend(x for x in ts if x != t)

cut = np.zeros(len(TRI), bool)
hands = []
teal_b = (hsv_b[:, 0] > 70) & (hsv_b[:, 0] < 110) & (hsv_b[:, 1] > 60)
pink_b = (hsv_b[:, 0] > 150) & (hsv_b[:, 0] < 175) & (hsv_b[:, 1] > 90)
for side, (x0, x1) in (("L", (0.115, 0.29)), ("R", (0.71, 0.885))):
    box = (C[:, 0] > x0) & (C[:, 0] < x1) & (C[:, 1] > 0.13) & (C[:, 1] < 0.262) & (C[:, 2] > 0.38) & (C[:, 2] < 0.74)
    # the fingers are dark slivers in places, like the hair behind them; the hair there is further back
    ok = box & ~teal & ~pink & ~teal_b & ~pink_b & (~black | (C[:, 2] > 0.5))
    skin_b = (hsv_b[:, 0] <= 25) & (hsv_b[:, 1] > 60) & (hsv_b[:, 2] > 90)  # the drawing's hand colour landed on them
    seen = (skin | skin_b) & box
    print(' ', side, 'skin in the generator texture', int((skin & box).sum()), 'in the baked one', int((skin_b & box).sum()))
    todo = list(np.where(seen)[0])
    while todo:
        t = todo.pop()
        for u in nbr[t]:
            if ok[u] and not seen[u]:
                seen[u] = True
                todo.append(u)
    v = np.unique(TRI[seen])
    top = P[v][P[v][:, 1] > P[v][:, 1].max() - 0.012]
    wrist = top.mean(0)
    print(side, "hand tris", int(seen.sum()), "wrist", wrist.round(3), "box", T[v].min(0).round(3), T[v].max(0).round(3))
    cut |= seen
    hands.append((side, wrist))

# the thin wire-like loops at the ends of her hair, beside each hand, read as mess at the size she is shown.
# Cutting them out leaves ragged edges, so they are pressed flat against the side of the hair instead: below hip
# height nothing may stick out further than the hair itself does.
ty = T[:, 1]
limit = np.interp(ty, [0.0, 0.175, 0.2, 0.25, 0.3, 1.0], [0.385, 0.385, 0.415, 0.415, 0.5, 0.5])
off = T[:, 0] - 0.5
pressed = np.abs(off) > limit
T[:, 0] = np.where(pressed, 0.5 + np.sign(off) * limit, T[:, 0])
P[:, 0] = lo[0] + T[:, 0] * size[0]
print("loop vertices pressed in", int(pressed.sum()))
keep = ~cut
TRI2 = TRI[keep]


def ellipsoid(centre, axes, radii, nlat=12, nlon=18):
    """axes: 3 unit rows (long axis first). Returns positions, normals, triangles."""
    ps, ns, ts = [], [], []
    for i in range(nlat + 1):
        th = np.pi * i / nlat
        for j in range(nlon):
            ph = 2 * np.pi * j / nlon
            u = np.array([np.cos(th), np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph)])
            ps.append(centre + (u * radii) @ axes)
            n = (u / radii) @ axes
            ns.append(n / np.linalg.norm(n))
    for i in range(nlat):
        for j in range(nlon):
            a, b = i * nlon + j, i * nlon + (j + 1) % nlon
            c, e = a + nlon, b + nlon
            ts += [(a, c, b), (b, c, e)]
    return np.array(ps), np.array(ns), np.array(ts)


LIGHT = np.array([-0.35, 0.55, 0.76])
LIGHT /= np.linalg.norm(LIGHT)
newP, newShade, newT = [], [], []
base = len(P)
for side, wrist in hands:
    s = -1 if side == "L" else 1
    down = np.array([0.30 * s, -1.0, 0.10])  # the arm hangs down and a little outward, as in the drawing
    down /= np.linalg.norm(down)
    fwd = np.array([0.0, 0.0, 1.0])
    fwd -= down * (fwd @ down)
    fwd /= np.linalg.norm(fwd)
    across = np.cross(down, fwd)
    parts = [
        (wrist + down * 0.020, np.array([down, across, fwd]), np.array([0.037, 0.019, 0.015])),  # palm and fingers
    ]
    inward = across * (-s * np.sign(across[0]))  # towards her body
    tdir = down * 0.75 + inward * 0.55 + fwd * 0.35  # thumb: inward and forward
    tdir /= np.linalg.norm(tdir)
    t2 = np.cross(tdir, fwd)
    t2 /= np.linalg.norm(t2)
    t3 = np.cross(tdir, t2)
    parts.append((wrist + down * 0.018 + tdir * 0.010, np.array([tdir, t2, t3]), np.array([0.019, 0.008, 0.008])))
    for centre, axes, radii in parts:
        ps, ns, ts = ellipsoid(centre, axes, radii)
        lit = np.clip(ns @ LIGHT, 0, 1)
        along = (ps - wrist) @ down  # darker just under the cuff, as a cuff would shade it
        shade = 0.42 + 0.58 * lit ** 0.8
        shade *= 0.72 + 0.28 * np.clip((along + 0.006) / 0.02, 0, 1)
        newT.append(ts + base + sum(len(x) for x in newP))
        newP.append(ps)
        newShade.append(np.clip(shade, 0.3, 1.0))
newP, newShade, newT = np.concatenate(newP), np.concatenate(newShade), np.concatenate(newT)

# ---------- 2. hair and earring weights ----------
dark = (hsv_b[:, 2] < 75) & (hsv_b[:, 1] < 120)
gold = (hsv_b[:, 0] > 15) & (hsv_b[:, 0] < 35) & (hsv_b[:, 1] > 110) & (hsv_b[:, 2] > 90) & (C[:, 1] > 0.52) & (C[:, 1] < 0.66) & (np.abs(C[:, 0] - 0.5) > 0.2)
face = (C[:, 2] > 0.70) & (C[:, 1] > 0.5) & (np.abs(C[:, 0] - 0.5) < 0.27)  # brows, lashes and pupils are dark but are not hair


def vertex_share(flag):
    """share of each welded vertex's triangles that carry the flag"""
    num, den = np.zeros(nw), np.zeros(nw)
    for k in range(3):
        np.add.at(num, wt[:, k], flag.astype(float))
        np.add.at(den, wt[:, k], 1.0)
    return num / np.maximum(den, 1)


hairv = vertex_share(dark & ~face & keep) > 0.5
goldv = vertex_share(gold & keep) > 0.5
Pw = np.zeros((nw, 3))
Pw[wid] = T
# how free the hair is: nothing above the ears, all of it at the ends; the sides a little freer than the back
free = np.clip((0.66 - Pw[:, 1]) / 0.44, 0, 1) ** 1.3
free *= 0.75 + 0.25 * np.clip(np.abs(Pw[:, 0] - 0.5) / 0.4, 0, 1)
w_hair = np.where(hairv, free, 0.0)
ear_top = 0.635
w_ear = np.where(goldv, np.clip((ear_top - Pw[:, 1]) / 0.07, 0, 1), 0.0)

pairs = np.array(list(edges.keys()))


def smooth(w, fixed_zero, rounds):
    for _ in range(rounds):
        acc, cnt = np.zeros(nw), np.zeros(nw)
        np.add.at(acc, pairs[:, 0], w[pairs[:, 1]])
        np.add.at(acc, pairs[:, 1], w[pairs[:, 0]])
        np.add.at(cnt, pairs[:, 0], 1)
        np.add.at(cnt, pairs[:, 1], 1)
        w = 0.5 * w + 0.5 * acc / np.maximum(cnt, 1)
        w[fixed_zero] = 0
    return w


w_hair = smooth(w_hair, ~hairv, 12)
w_ear = smooth(w_ear, ~goldv, 3)
print("hair verts", int(hairv.sum()), "of", nw, "| moving (w>0.05)", int((w_hair > 0.05).sum()), "| earring verts", int(goldv.sum()))

# ---------- write ----------
fx = np.zeros((len(P) + len(newP), 3), np.float32)
fx[: len(P), 0] = w_hair[wid]
fx[: len(P), 2] = w_ear[wid]
fx[len(P) :, 1] = newShade
allP = np.concatenate([P, newP])
allUV = np.concatenate([UV, np.full((len(newP), 2), 0.5)])
allT = np.concatenate([TRI2, newT])
# drop vertices no triangle uses any more
used = np.zeros(len(allP), bool)
used[allT] = True
remap = np.cumsum(used) - 1
# the texture again from the lossless bake (baked.png), as WebP: about half the JPEG's size at the same look
from PIL import Image
import io as _io
buf = _io.BytesIO()
Image.open(f"{d}/baked.png").convert("RGB").save(buf, "WEBP", quality=int(sys.argv[3]) if len(sys.argv) > 3 else 84, method=6)
print("texture", len(buf.getvalue()) // 1024, "KB webp (was", len(m["image"]) // 1024, "KB jpeg)")
total = glb.write(out, allP[used], allUV[used], remap[allT], buf.getvalue(), "image/webp", {"_FX": fx[used]})
skin_face = (hsv_b[:, 0] >= 5) & (hsv_b[:, 0] <= 22) & (hsv_b[:, 1] > 60) & (hsv_b[:, 2] > 170) & face
print("face skin colour (BGR median)", np.median(col_b[skin_face], 0), "| wrote", out, total // 1024, "KB", int(used.sum()), "verts", len(allT), "tris")
print("box", lo.round(5).tolist(), hi.round(5).tolist())
