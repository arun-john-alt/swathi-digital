"""Line the drawing up with the model's flat front view (made by align.py): start from matching outlines, then let
the drawing slide, stretch and tilt until the two agree best. Saves the mapping for the shader and a check picture.
Usage: dir model_name"""
import json
import sys

import cv2
import numpy as np

d, model = sys.argv[1], sys.argv[2]
ren = cv2.imread(f"{d}/ortho-{model}.png")
src = cv2.imread(f"{d}/girl-1-src.jpg")
hr, wr = ren.shape[:2]
hs, ws = src.shape[:2]
box = json.load(open(f"{d}/girl-1-box.json"))
x0, y0, x1, y1 = box["u0"] * ws, box["v0"] * hs, box["u1"] * ws, box["v1"] * hs
# outline to outline: front-view pixels -> drawing pixels
S = np.array([[(x1 - x0) / wr, 0, x0], [0, (y1 - y0) / hr, y0], [0, 0, 1]], float)
init = cv2.warpPerspective(src, np.linalg.inv(S), (wr, hr), borderValue=(255, 255, 255))


def prep(im):
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    return cv2.GaussianBlur(g, (0, 0), 5)


best = None
for mode, name in ((cv2.MOTION_AFFINE, "affine"), (cv2.MOTION_HOMOGRAPHY, "homography")):
    W = np.eye(3, dtype=np.float32) if mode == cv2.MOTION_HOMOGRAPHY else np.eye(2, 3, dtype=np.float32)
    if best is not None and mode == cv2.MOTION_HOMOGRAPHY:
        W[:2] = best[1][:2]
    try:
        cc, W = cv2.findTransformECC(prep(ren), prep(init), W, mode, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 400, 1e-6), None, 5)
        W3 = np.vstack([W, [0, 0, 1]]) if W.shape[0] == 2 else W
        print(name, "agreement", round(float(cc), 4))
        if best is None or cc > best[0]:
            best = (cc, W3.astype(float))
    except cv2.error as e:
        print(name, "failed:", str(e)[:80])
H = S @ best[1]  # front-view pixels -> drawing pixels
A = np.array([[wr, 0, 0], [0, -hr, hr], [0, 0, 1]], float)
B = np.array([[1 / ws, 0, 0], [0, -1 / hs, 1], [0, 0, 1]], float)
json.dump({"m": (B @ H @ A).tolist()}, open(f"{d}/girl-1-map.json", "w"))
warp = cv2.warpPerspective(src, np.linalg.inv(H), (wr, hr), borderValue=(255, 255, 255))
half = ren.copy()
half[:, wr // 2 :] = warp[:, wr // 2 :]  # left: the model's own texture; right: the drawing, lined up
chk = np.hstack([cv2.addWeighted(ren, 0.5, init, 0.5, 0), cv2.addWeighted(ren, 0.5, warp, 0.5, 0), half])
cv2.imwrite(f"{d}/align-check.jpg", cv2.resize(chk, None, fx=0.6, fy=0.6))
