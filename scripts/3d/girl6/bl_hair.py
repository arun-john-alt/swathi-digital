"""Blender: make the cut-out hair smooth and light. in: hair_cut.npz  out: hair_clean.npz"""
import sys

import bpy
import numpy as np

w, tris = sys.argv[sys.argv.index("--") + 1 :][:2]
d = np.load(w + "/hair_cut.npz")
v, f = d["v"].copy(), d["f"]
n = len(v)
e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
ue, cnt = np.unique(e, axis=0, return_counts=True)
be = ue[cnt == 1]
isb = np.zeros(n, bool)
isb[be.ravel()] = True


def lap(p, ed):
    s, c = np.zeros_like(p), np.zeros(n)
    np.add.at(s, ed[:, 0], p[ed[:, 1]]); np.add.at(s, ed[:, 1], p[ed[:, 0]])
    np.add.at(c, ed[:, 0], 1); np.add.at(c, ed[:, 1], 1)
    return np.where(c[:, None] > 0, s / np.maximum(c, 1)[:, None], p) - p


# the hairline is smoothed along itself (never pulled in by the hair behind it), the rest over the surface;
# each round shrinks then grows again, so she keeps her volume
for _ in range(60):
    for k in (0.5, -0.52):
        a, b = lap(v, ue), lap(v, be)
        v += k * np.where(isb[:, None], b, a)
me = bpy.data.meshes.new("hair")
me.from_pydata(v.tolist(), [], f.tolist())
ob = bpy.data.objects.new("hair", me)
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob
m = ob.modifiers.new("d", "DECIMATE")
m.ratio = min(1.0, float(tris) / len(f))
dg = bpy.context.evaluated_depsgraph_get()
o2 = ob.evaluated_get(dg).to_mesh()
o2.calc_loop_triangles()
V = np.array([x.co[:] for x in o2.vertices])
F = np.array([t.vertices[:] for t in o2.loop_triangles])
np.savez(w + "/hair_clean.npz", v=V, f=F)
print("HAIR", len(V), len(F), "edge points", int(isb.sum()))
