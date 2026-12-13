"""Line the drawing up with the 3D model made from it.

1. Photograph the model straight from the front, flat (no lighting), framed exactly on its bounding box.
2. Match features between that photo and the drawing (same picture, one blurrier) and solve the 3x3 mapping.
3. Save the mapping as "model box coordinates (x right, y up, 0..1) -> drawing texture coordinates" for the shader.
Usage: dir model_name"""
import json
import sys

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

d, model = sys.argv[1], sys.argv[2]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": 800, "height": 800})
    p.goto(f"http://localhost:4395/view2.html?ortho=1&m={model}", wait_until="load")
    p.wait_for_function("document.title.startsWith('ready') || document.title.startsWith('error')", timeout=90000)
    size = p.evaluate("window.__orthoSize")
    p.set_viewport_size({"width": size[0], "height": size[1]})
    p.wait_for_timeout(700)
    p.screenshot(path=f"{d}/ortho-{model}.png")
    print("front view", size, p.title())
    b.close()

ren = cv2.imread(f"{d}/ortho-{model}.png")
src = cv2.imread(f"{d}/girl-1-src.jpg")
sift = cv2.SIFT_create(4000)
k1, d1 = sift.detectAndCompute(cv2.cvtColor(ren, cv2.COLOR_BGR2GRAY), None)
k2, d2 = sift.detectAndCompute(cv2.cvtColor(src, cv2.COLOR_BGR2GRAY), None)
good = [m for m, n in cv2.BFMatcher().knnMatch(d1, d2, k=2) if m.distance < 0.78 * n.distance]
P1 = np.float32([k1[m.queryIdx].pt for m in good])
P2 = np.float32([k2[m.trainIdx].pt for m in good])
H, inl = cv2.findHomography(P1, P2, cv2.RANSAC, 6.0)
print("matches", len(good), "| agree", int(inl.sum()))
hr, wr = ren.shape[:2]
hs, ws = src.shape[:2]
# box coords (x, y up) -> render pixels -> drawing pixels -> texture coords (u, v up)
A = np.array([[wr, 0, 0], [0, -hr, hr], [0, 0, 1]], float)
B = np.array([[1 / ws, 0, 0], [0, -1 / hs, 1], [0, 0, 1]], float)
M = B @ H @ A
json.dump({"m": M.tolist()}, open(f"{d}/girl-1-map.json", "w"))
# a check picture: the drawing warped onto the front view, half and half
warp = cv2.warpPerspective(src, np.linalg.inv(H), (wr, hr))
chk = np.hstack([ren, warp, cv2.addWeighted(ren, 0.5, warp, 0.5, 0)])
cv2.imwrite(f"{d}/align-check.jpg", chk)
