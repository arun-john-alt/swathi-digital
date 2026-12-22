"""Blender: thin the hand to a phone-friendly number of triangles, keeping its shape. hand_raw.npz -> hand_new.npz"""
import sys

import bpy
import numpy as np

w, tris = sys.argv[sys.argv.index("--") + 1 :][:2]
d = np.load(w + "/hand_raw.npz")
me = bpy.data.meshes.new("h"); me.from_pydata((d["v"] * 100).tolist(), [], d["f"].tolist())
ob = bpy.data.objects.new("h", me); bpy.context.scene.collection.objects.link(ob)
m = ob.modifiers.new("d", "DECIMATE"); m.ratio = float(tris) / len(d["f"])
o = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); o.calc_loop_triangles()
np.savez(w + "/hand_new.npz", v=np.array([x.co[:] for x in o.vertices]) / 100, f=np.array([t.vertices[:] for t in o.loop_triangles]))
print("HAND", len(o.vertices), len(o.loop_triangles))
