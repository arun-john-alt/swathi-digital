"""Her colours on the page against the approved drawing, place by place."""
import os

import numpy as np
from PIL import Image

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
g = Image.open("C:/Users/aj/Downloads/swathi-digital/public/samples/swathi-3d/girl7.webp").convert("RGBA")
a = np.asarray(g).astype(float)
d = np.asarray(Image.open(root + "/girl-churidar-full.png").convert("RGB")).astype(float)
f = 450 / np.tan(np.radians(12))
e, t = np.array([0, 0.1, 4.6]), np.array([0, 0.02, 0])
F = (t - e) / np.linalg.norm(t - e)
U = np.array([0, -F[2], F[1]])


def at(x, y, z):
    p = np.array([x * 1.5, y * 1.5 - 0.75, (z - 0.02) * 1.5]) - e
    k = p @ F
    return 450 + p[0] / k * f, 450 - p @ U / k * f


for n, x, y, z in (("forehead", 0.03, 0.815, 0.16), ("chin", 0, 0.612, 0.13), ("kurta", -0.03, 0.40, 0.1), ("kurta low", -0.05, 0.25, 0.11), ("dupatta", 0.056, 0.36, 0.115), ("trouser", -0.0555, 0.14, 0.05), ("hair top", -0.06, 0.91, 0.12), ("neck", 0, 0.568, 0.045)):
    u, v = at(x, y, z)
    px, py = 911 + 2066 * x, 2184 - 2066 * y
    A = np.median(a[int(v) - 4 : int(v) + 5, int(u) - 4 : int(u) + 5, :3].reshape(-1, 3), 0)
    B = np.median(d[int(py) - 12 : int(py) + 13, int(px) - 12 : int(px) + 13].reshape(-1, 3), 0)
    print(f"{n:10s} hers {A.astype(int)} drawing {B.astype(int)} difference {(A - B).astype(int)}")
