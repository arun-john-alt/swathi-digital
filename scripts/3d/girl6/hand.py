"""Her hand, measured off the drawing (its right-hand one): forearm end, palm, thumb and four separate fingers, melted
together smoothly. Own axes: x along the arm towards the fingertips, y towards the thumb, z out of the palm.
Writes hand_raw.npz; bl_hand.py thins it to hand_new.npz."""
import os

import numpy as np
from skimage.measure import marching_cubes

W = os.path.dirname(os.path.abspath(__file__))
U = 1 / 3 / 2066 * 1.02  # the crop was 3x the drawing
A = np.radians(17)
O = np.array([205, 305.0])


def P(x, y, z=0.0):
    a, b = (x - O[0]) * U, -(y - O[1]) * U
    return np.array([a * np.cos(A) - b * np.sin(A), a * np.sin(A) + b * np.cos(A), z])


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def cone(p, a, b, ra, rb, flat=1.0):
    """a capsule from a to b, thickness ra to rb; flat < 1 makes it thinner through the palm"""
    q = p.copy(); q[..., 2] /= flat; a = a / [1, 1, flat]; b = b / [1, 1, flat]
    d = b - a; t = np.clip(((q - a) @ d) / (d @ d), 0, 1)
    return (np.linalg.norm(q - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)) * (0.5 + 0.5 * flat)


# finger: root, middle joint, tip (drawing pixels), and how thick; each bends a little towards the palm
# a little shorter and plumper than drawn: at page size thin fingers turn spidery
FING = [((505, 330), (595, 342), (672, 358), 34, 30), ((495, 396), (584, 424), (664, 452), 34.5, 30), ((462, 456), (545, 486), (618, 514), 33, 29), ((418, 508), (488, 538), (550, 564), 31, 27.5)]


def field(p):
    arm = cone(p, P(60, 268), P(235, 312), 90 * U, 82 * U, 0.86)
    palm = arm
    for (rx, ry), r in zip(((478, 345), (468, 398), (440, 448), (402, 492)), (42, 42, 40, 37)):
        palm = smin(palm, cone(p, P(290, 335 + (ry - 400) * 0.45), P(rx, ry), 62 * U, r * U, 0.80), 0.0050)
    thenar = cone(p, P(285, 285, 0.0025), P(375, 262, 0.0040), 62 * U, 47 * U)
    palm = smin(palm, thenar, 0.0045)
    palm = smin(palm, cone(p, P(300, 390, 0.001), P(385, 470, 0.0015), 52 * U, 42 * U), 0.005)  # the pad under the little finger
    th = smin(cone(p, P(370, 258, 0.004), P(440, 216, 0.0055), 47 * U, 41 * U), cone(p, P(440, 216, 0.0055), P(488, 176, 0.0048), 41 * U, 36 * U), 0.002)
    out = smin(palm, th, 0.0045)
    fs = None
    for i, (a, b, c, ra, rb) in enumerate(FING):
        f = smin(cone(p, P(*a, 0.0), P(*b, 0.0012), ra * U, ra * 0.95 * U), cone(p, P(*b, 0.0012), P(*c, 0.0042), ra * 0.95 * U, rb * U), 0.0010)
        fs = f if fs is None else smin(fs, f, 0.0007)
    return smin(out, fs, 0.0032)


h = 0.0008
lo, hi = np.array([-0.026, -0.052, -0.022]), np.array([0.104, 0.076, 0.026])  # room for the whole thumb
ax = [np.arange(lo[i], hi[i], h) for i in range(3)]
G = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
F = field(G.reshape(-1, 3)).reshape(G.shape[:3])
v, f, _, _ = marching_cubes(F, 0, spacing=(h, h, h))
v += lo
c = v[f]
vol = np.einsum("ij,ij->i", c[:, 0], np.cross(c[:, 1], c[:, 2])).sum()
if vol < 0: f = f[:, ::-1]
np.savez(W + "/hand_raw.npz", v=v, f=f)
print("hand", len(v), len(f), "box", v.min(0).round(4), v.max(0).round(4))
if __name__ == "__main__":
    import subprocess
    r = subprocess.run(["C:/Program Files/Blender Foundation/Blender 5.3/blender.exe", "-b", "-P", W + "/bl_hand.py", "--", W, "2100"], capture_output=True, text=True)
    print([l for l in r.stdout.splitlines() if "HAND" in l or "Error" in l], r.stderr[-300:] if "Error" in r.stderr else "")
    d = np.load(W + "/hand_new.npz"); v = d["v"]
    e = 0.0006; n = np.stack([field(v + np.eye(3)[i] * e) - field(v - np.eye(3)[i] * e) for i in range(3)], 1); n /= np.linalg.norm(n, axis=1, keepdims=True)
    k = P(478, 420)[0]
    t = np.clip((v[:, 0] - k + 0.004) / 0.012, 0, 1); fw = t * t * (3 - 2 * t)
    q = P(395, 250); r_ = P(465, 196) - q; tt = np.clip(((v - q) @ r_) / (r_ @ r_), 0, 1); near = (field(v) < 9) & (v[:, 1] > P(440, 285)[1])
    fw = np.where(near, 0.45 * tt * tt * (3 - 2 * tt), fw)  # the thumb follows less than the fingers
    np.savez(W + "/hand_new.npz", v=v, f=d["f"], n=n, fw=fw, knuckle=np.array([k, 0, 0]))
