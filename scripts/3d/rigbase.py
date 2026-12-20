"""Shared first half for rig2.py: the baked mesh with the claw hands cut out and the hair loops pressed in, and what
each part of it is (hair, earring, sleeve, skin...). Same rules as rig.py. Importing it does the work."""
import heapq
import sys

import cv2
import numpy as np

import glb

d = sys.argv[1]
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
wt = wid[TRI]
teal = (hsv_o[:, 0] > 70) & (hsv_o[:, 0] < 110) & (hsv_o[:, 1] > 60)
pink = (hsv_o[:, 0] > 150) & (hsv_o[:, 0] < 175) & (hsv_o[:, 1] > 90)
black = hsv_o[:, 2] < 55
skin = (hsv_o[:, 0] >= 3) & (hsv_o[:, 0] <= 22) & (hsv_o[:, 1] > 50) & (hsv_o[:, 2] > 120)
teal_b = (hsv_b[:, 0] > 70) & (hsv_b[:, 0] < 110) & (hsv_b[:, 1] > 60)
pink_b = (hsv_b[:, 0] > 150) & (hsv_b[:, 0] < 175) & (hsv_b[:, 1] > 90)
edges = {}
for t, (a, b, c) in enumerate(wt):
    for e in ((a, b), (b, c), (c, a)):
        edges.setdefault((min(e), max(e)), []).append(t)
nbr = [[] for _ in TRI]
for ts in edges.values():
    for t in ts:
        nbr[t].extend(x for x in ts if x != t)

cut = np.zeros(len(TRI), bool)
hands = {}
for side, (x0, x1) in (("L", (0.115, 0.29)), ("R", (0.71, 0.885))):
    box = (C[:, 0] > x0) & (C[:, 0] < x1) & (C[:, 1] > 0.13) & (C[:, 1] < 0.262) & (C[:, 2] > 0.38) & (C[:, 2] < 0.74)
    ok = box & ~teal & ~pink & ~teal_b & ~pink_b & (~black | (C[:, 2] > 0.5))
    skin_b = (hsv_b[:, 0] <= 25) & (hsv_b[:, 1] > 60) & (hsv_b[:, 2] > 90)
    seen = (skin | skin_b) & box
    todo = list(np.where(seen)[0])
    while todo:
        t = todo.pop()
        for u in nbr[t]:
            if ok[u] and not seen[u]:
                seen[u] = True
                todo.append(u)
    v = np.unique(TRI[seen])
    top = P[v][P[v][:, 1] > P[v][:, 1].max() - 0.012]
    cut |= seen
    # the ring where the hand met the sleeve: welded vertices used by both cut and kept triangles
    ring = np.intersect1d(np.unique(wt[seen]), np.unique(wt[~seen]))
    hands[side] = {"wrist": top.mean(0), "ring": ring}

ty = T[:, 1]
limit = np.interp(ty, [0.0, 0.175, 0.2, 0.25, 0.3, 1.0], [0.385, 0.385, 0.415, 0.415, 0.5, 0.5])
off = T[:, 0] - 0.5
pressed = np.abs(off) > limit
T[:, 0] = np.where(pressed, 0.5 + np.sign(off) * limit, T[:, 0])
P[:, 0] = lo[0] + T[:, 0] * size[0]
keep = ~cut

dark = (hsv_b[:, 2] < 75) & (hsv_b[:, 1] < 120)
gold = (hsv_b[:, 0] > 15) & (hsv_b[:, 0] < 35) & (hsv_b[:, 1] > 110) & (hsv_b[:, 2] > 90) & (C[:, 1] > 0.52) & (C[:, 1] < 0.66) & (np.abs(C[:, 0] - 0.5) > 0.2)
face = (C[:, 2] > 0.70) & (C[:, 1] > 0.5) & (np.abs(C[:, 0] - 0.5) < 0.27)


def vertex_share(flag):
    num, den = np.zeros(nw), np.zeros(nw)
    for k in range(3):
        np.add.at(num, wt[:, k], flag.astype(float))
        np.add.at(den, wt[:, k], 1.0)
    return num / np.maximum(den, 1)


hairv = vertex_share(dark & ~face & keep) > 0.5
goldv = vertex_share(gold & keep) > 0.5
Tw = np.zeros((nw, 3))
Tw[wid] = T  # normalised position of each welded vertex
pairs = np.array(list(edges.keys()))
adj = [[] for _ in range(nw)]
for a, b in pairs:
    w = float(np.linalg.norm((Tw[a] - Tw[b]) * size))
    adj[a].append((b, w))
    adj[b].append((a, w))


def geodesic(seeds, allowed, far=9.0):
    """Distance along the surface from the seed vertices, walking only through allowed vertices."""
    dist = np.full(nw, far)
    heap = [(0.0, int(s)) for s in seeds]
    for s in seeds:
        dist[s] = 0
    while heap:
        dd, a = heapq.heappop(heap)
        if dd > dist[a]:
            continue
        for b, w in adj[a]:
            if allowed[b] and dd + w < dist[b]:
                dist[b] = dd + w
                heapq.heappush(heap, (dd + w, b))
    return dist


def smooth(w, rounds, fixed=None):
    for _ in range(rounds):
        acc, cnt = np.zeros(nw), np.zeros(nw)
        np.add.at(acc, pairs[:, 0], w[pairs[:, 1]])
        np.add.at(acc, pairs[:, 1], w[pairs[:, 0]])
        np.add.at(cnt, pairs[:, 0], 1)
        np.add.at(cnt, pairs[:, 1], 1)
        n = 0.5 * w + 0.5 * acc / np.maximum(cnt, 1)
        w = n if fixed is None else np.where(fixed, w, n)
    return w


def picture(path, value, view="front", ylo=0.0, yhi=1.0, S=1100):
    """Triangles drawn in a colour per value (0..1 per welded vertex, or an RGB per vertex), front or side view."""
    a, order = (0, 2) if view == "front" else (2, 0)
    im = np.full((S, S, 3), 235, np.uint8)
    val = np.asarray(value, float)
    if val.ndim == 1:
        g = np.clip(val, 0, 1)
        val = np.stack([255 * (1 - g), 80 + 0 * g, 255 * g], 1)
    sel = np.where(keep & (C[:, 1] > ylo) & (C[:, 1] < yhi))[0]
    for i in sel[np.argsort(C[sel][:, order])]:
        pts = Tw[wt[i]][:, [a, 1]]
        pts = np.c_[pts[:, 0] * S, (yhi - pts[:, 1]) / (yhi - ylo) * S].astype(np.int32)
        cv2.fillPoly(im, [pts], val[wt[i]].mean(0).tolist())
    for k in range(1, 20):
        cv2.line(im, (k * S // 20, 0), (k * S // 20, S), (210, 210, 210), 1)
        cv2.putText(im, f"{k/20:.2f}", (k * S // 20 + 2, 12), 0, 0.4, (0, 0, 0), 1)
        yv = yhi - k * (yhi - ylo) / 20
        cv2.line(im, (0, k * S // 20), (S, k * S // 20), (210, 210, 210), 1)
        cv2.putText(im, f"{yv:.2f}", (2, k * S // 20 - 3), 0, 0.4, (0, 0, 0), 1)
    cv2.imwrite(path, im)
