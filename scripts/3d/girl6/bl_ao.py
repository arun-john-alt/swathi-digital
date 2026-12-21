"""Blender: how much sky each point can see (soft shade in the folds, under the chin, under the hair). The arms
move, so they cast nothing on the body; only they themselves shade the arms. parts.npz -> ao.npy"""
import sys
import time

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

w = sys.argv[sys.argv.index("--") + 1]
d = np.load(w + "/parts.npz", allow_pickle=True)
v, f, g, n = d["v"], d["f"], d["g"], d["n"]
t0 = time.time()
rng = np.random.default_rng(4)
K = 40
i = np.arange(K) + 0.5
r, th = np.sqrt(i / K), np.pi * (1 + 5 ** 0.5) * i
L = np.stack([r * np.cos(th), r * np.sin(th), np.sqrt(1 - i / K)], 1)  # more rays near the normal
up = np.array([0.0, 1, 0])
ao = np.ones(len(v))
for grp in (0, 1):
    tree = BVHTree.FromPolygons(v.tolist(), f[g == grp].tolist())
    for k in np.unique(f[g == grp]):
        N = n[k]
        a = np.cross(N, [0.31, 0.2, 0.93]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(N, a)
        D = L[:, :1] * a + L[:, 1:2] * b + L[:, 2:] * N
        o = Vector(v[k] + N * 0.0025)
        s = tot = 0.0
        for q in D:
            wgt = 0.65 + 0.35 * q[1]
            hit = tree.ray_cast(o, Vector(q), 0.16)[3]
            s += wgt * (1.0 if hit is None else min(1.0, hit / 0.16) ** 0.7); tot += wgt
        ao[k] = s / tot
# smooth over the surface once or twice so single rays never show
e = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
for _ in range(3):
    s = np.bincount(e[:, 0], ao[e[:, 1]], len(v)) + np.bincount(e[:, 1], ao[e[:, 0]], len(v)); c = np.bincount(e.ravel(), minlength=len(v))
    ao = 0.5 * ao + 0.5 * s / np.maximum(c, 1)
np.save(w + "/ao.npy", ao)
print("AO", ao.min().round(2), np.median(ao).round(2), "seconds", round(time.time() - t0, 1))
