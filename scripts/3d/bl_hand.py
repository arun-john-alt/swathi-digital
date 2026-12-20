"""Blender (run with: blender -b -P bl_hand.py -- out.npz): model one cartoon hand.
A palm, four fingers and a thumb are laid out as rounded capsules, fused into one skin (voxel remesh), smoothed,
and thinned to a few hundred triangles. Saved as plain arrays in the character's own axes: x across the hand
(the thumb is on -x), y up (the wrist is at 0, the fingers point down), z out of the back of the hand towards
the viewer. Units are the character's (she is 1 tall). rig2.py places a copy at each wrist."""
import math
import sys

import bpy
import bmesh
import numpy as np

out = sys.argv[sys.argv.index("--") + 1]
S = 100.0  # build it 100 times larger: Blender's remesher does not like millimetre sizes


def capsule(bm, a, b, r0, r1):
    """A rounded stick from a to b with radius r0 at a and r1 at b."""
    a, b = np.array(a, float) * S, np.array(b, float) * S
    axis = b - a
    length = np.linalg.norm(axis)
    axis /= length
    side = np.cross(axis, [0, 0, 1.0])
    if np.linalg.norm(side) < 1e-6:
        side = np.cross(axis, [1.0, 0, 0])
    side /= np.linalg.norm(side)
    up = np.cross(axis, side)
    res = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=1.0)
    for v in res["verts"]:
        x, y, z = v.co  # the sphere's poles are on z
        r = r0 if z < 0 else r1
        along = (0.0 if z < 0 else length) + z * r * S
        p = a + axis * along + side * (x * r * S) + up * (y * r * S)
        v.co = p


bm = bmesh.new()
capsule(bm, (0, 0.006, 0), (0, -0.012, 0), 0.0105, 0.013)  # wrist, going up into the cuff
capsule(bm, (0, -0.014, 0), (0, -0.030, 0), 0.0150, 0.0165)  # palm
capsule(bm, (-0.006, -0.014, 0.001), (0.006, -0.030, 0.001), 0.012, 0.012)  # palm, a little fuller
# fingers: where each leaves the palm, its tip, its radius (index is next to the thumb)
for x0, x1, y1, z1, r in ((-0.0115, -0.0150, -0.0570, 0.0030, 0.0050), (-0.0040, -0.0050, -0.0620, 0.0040, 0.0053), (0.0040, 0.0055, -0.0600, 0.0035, 0.0051), (0.0112, 0.0150, -0.0530, 0.0020, 0.0046)):
    capsule(bm, (x0, -0.036, 0.0005), (x1, y1, z1), r * 1.08, r)
capsule(bm, (-0.012, -0.016, 0.003), (-0.0265, -0.0350, 0.0090), 0.0068, 0.0056)  # thumb: out to the side and forward
me = bpy.data.meshes.new("hand")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("hand", me)
bpy.context.scene.collection.objects.link(ob)

m = ob.modifiers.new("fuse", "REMESH")
m.mode = "VOXEL"
m.voxel_size = 0.0011 * S
m.use_smooth_shade = True
m = ob.modifiers.new("soften", "LAPLACIANSMOOTH")
m.iterations = 4
m.lambda_factor = 1.2
m = ob.modifiers.new("thin", "DECIMATE")
m.ratio = 1.0  # set below from the fused mesh's size
dg = bpy.context.evaluated_depsgraph_get()
n_full = len(ob.evaluated_get(dg).to_mesh().polygons)
m.ratio = min(1.0, 900 / max(1, n_full) / 2)  # the remesher makes quads: about 900 triangles
m = ob.modifiers.new("tri", "TRIANGULATE")
dg = bpy.context.evaluated_depsgraph_get()
ev = ob.evaluated_get(dg).to_mesh()
v = np.array([p.co[:] for p in ev.vertices]) / S
t = np.array([p.vertices[:] for p in ev.polygons])
n = np.array([p.normal[:] for p in ev.vertices])
print("blender", bpy.app.version_string, "| fused faces", n_full, "| hand", len(v), "verts", len(t), "tris", "| size", (v.max(0) - v.min(0)).round(4))
np.savez(out, v=v, t=t, n=n)
