"""Cut her eyes out of the drawing into layers the page can move: for each eye three square tiles, side by side.
  tile 1  the white of the eye with the iris painted out (RGB); where the eye is open (alpha)
  tile 2  the iris and pupil with the catch-lights painted out (RGB); its round edge (alpha)
  tile 3  R = the catch-lights, which stay where they are when the iris moves; G = how far down the opening a point
          is (0 at the upper lid, 1 at the lower), which is what a blink sweeps through; B = the closed lid's cover
Row 1 is the eye on the left of the picture, row 2 the one on the right. Positions go to eyes.json, in the same
0..1 frame as the picture (x right, y down). Usage: dir out.webp out.json"""
import json
import sys

import cv2
import numpy as np
from PIL import Image

d, out_img, out_json = sys.argv[1], sys.argv[2], sys.argv[3]
TILE = 256
src = cv2.imread(f"{d}/girl-1-proj.png", cv2.IMREAD_UNCHANGED)
H, W = src.shape[:2]
bgr = src[..., :3]
hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(int)
hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
white = (vv > 175) & (ss < 70)
brown = (hh <= 24) & (ss > 135) & (vv > 35) & (vv < 235)


def fit_circle(pts):
    A = np.c_[2 * pts, np.ones(len(pts))]
    b = (pts**2).sum(1)
    cx, cy, c = np.linalg.lstsq(A, b, rcond=None)[0]
    return cx, cy, float(np.sqrt(c + cx * cx + cy * cy))


atlas = np.zeros((TILE * 2, TILE * 3, 4), np.uint8)
info = {"eyes": []}
debug = []
for row, (gx, gy) in enumerate(((349, 500), (639, 494))):  # rough centres, from a first look
    R0 = 95
    x0, y0 = gx - R0, gy - R0
    sl = (slice(y0, y0 + 2 * R0), slice(x0, x0 + 2 * R0))
    yy, xx = np.mgrid[0 : 2 * R0, 0 : 2 * R0]
    # the iris: the strongest circle of about the right size near the middle of the tile
    g = cv2.medianBlur(cv2.cvtColor(np.ascontiguousarray(bgr[sl]), cv2.COLOR_BGR2GRAY), 5)
    found = cv2.HoughCircles(g, cv2.HOUGH_GRADIENT, dp=1, minDist=400, param1=120, param2=20, minRadius=46, maxRadius=64)
    cx, cy, r = [float(v) for v in found[0][0]]
    rr = np.hypot(xx - cx, yy - cy)
    disc = rr <= r
    # the opening: the iris, plus the white of the eye that touches it
    n, lab = cv2.connectedComponents(white[sl].astype(np.uint8))
    near = cv2.dilate(disc.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    touching = [k for k in range(1, n) if (near & (lab == k)).any() and (lab == k).sum() > 40]
    lidskin = disc & (ss[sl] < 172) & (vv[sl] > 150) & ~white[sl] & (rr > r * 0.8)  # where a lid covers the iris edge
    inside = ((disc & ~lidskin) | np.isin(lab, touching)).astype(np.uint8)
    inside = cv2.morphologyEx(inside, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    cnts, _ = cv2.findContours(inside, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    opening = np.zeros_like(inside)
    cv2.drawContours(opening, [max(cnts, key=cv2.contourArea)], -1, 1, -1)
    # how far down the opening each point is, column by column
    lid = np.zeros((2 * R0, 2 * R0), np.float32)
    cols = np.where(opening.any(0))[0]
    tops = np.array([np.argmax(opening[:, c]) for c in cols], float)
    bots = np.array([2 * R0 - 1 - np.argmax(opening[::-1, c]) for c in cols], float)
    k = np.ones(9) / 9
    if len(cols) > 20:
        tops[4:-4], bots[4:-4] = np.convolve(tops, k, "valid"), np.convolve(bots, k, "valid")
    for c, t, b in zip(cols, tops, bots):
        lid[:, c] = np.clip((np.arange(2 * R0) - t) / max(4.0, b - t), 0, 1)
    lid[:, : cols[0]] = lid[:, [cols[0]]]
    lid[:, cols[-1] + 1 :] = lid[:, [cols[-1]]]
    # catch-lights: the white spots inside the iris
    spots = (white[sl] & (rr < r * 0.93)).astype(np.uint8)
    spots_soft = cv2.GaussianBlur(cv2.dilate(spots, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.0)
    # iris with the spots and anything the lid covered painted out
    hole = cv2.dilate(spots, np.ones((7, 7), np.uint8)) | cv2.dilate((disc & (lidskin | (opening == 0))).astype(np.uint8), np.ones((5, 5), np.uint8))
    # outside the iris there is white and skin; so that the fill never pulls those in, the outside is first
    # painted with the colour of the iris's own dark rim
    rim = bgr[sl][(rr > r * 0.88) & (rr < r * 0.96) & (hole == 0) & ~white[sl]]
    canvas = bgr[sl].copy()
    canvas[rr > r - 1.5] = np.median(rim, 0)
    iris = cv2.inpaint(canvas, (hole & (rr <= r - 1.5)).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
    iris_a = np.clip((r - rr) / 1.6 + 0.5, 0, 1)
    # the white of the eye, painted fresh: its own colour, a touch greyer toward the corners
    wpix = bgr[sl][white[sl] & (opening > 0) & ~disc]
    wcol = np.percentile(wpix, 70, axis=0) if len(wpix) > 30 else np.array([245, 245, 245.0])
    ox = (xx - cols.mean()) / max(1.0, (cols[-1] - cols[0]) / 2)
    plate = np.clip(wcol[None, None, :] * (1 - 0.10 * np.clip(np.abs(ox), 0, 1)[..., None] ** 2), 0, 255)
    open_a = cv2.GaussianBlur(cv2.erode(opening, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.2)
    # the closed lid: a slightly wider cover than the opening (so no white shows round it), in the colour of the
    # skin just outside the lashes
    cover = cv2.GaussianBlur(cv2.dilate(opening, np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 1.4)
    ring = (cv2.dilate(opening, np.ones((41, 41), np.uint8)) > 0) & (cv2.dilate(opening, np.ones((23, 23), np.uint8)) == 0) & (vv[sl] > 150) & ~white[sl]
    skin = np.median(bgr[sl][ring], 0)

    def tile(rgb, a):
        t = np.dstack([rgb[..., ::-1], np.clip(a * 255, 0, 255)]).astype(np.uint8)
        return cv2.resize(t, (TILE, TILE), interpolation=cv2.INTER_CUBIC)

    extra = np.dstack([spots_soft * 255, lid * 255, cover * 255])[..., ::-1]  # tile() flips to RGB order
    atlas[row * TILE : (row + 1) * TILE, 0:TILE] = tile(plate, open_a)
    atlas[row * TILE : (row + 1) * TILE, TILE : 2 * TILE] = tile(iris, iris_a)
    atlas[row * TILE : (row + 1) * TILE, 2 * TILE :] = tile(np.clip(extra, 0, 255), np.ones_like(lid))
    info["eyes"].append({
        "cx": (x0 + R0) / W, "cy": (y0 + R0) / H, "hx": R0 / W, "hy": R0 / H,  # the tile on the picture
        "iris": [(cx - R0) / (2 * R0), (cy - R0) / (2 * R0), r / (2 * R0)],  # centre offset and radius, in tile units
        "skin": [round(float(c) / 255, 4) for c in skin[::-1]],
    })
    print("eye", row, "iris", round(x0 + cx, 1), round(y0 + cy, 1), "r", round(r, 1), "opening px", int(opening.sum()), "cols", cols[0], cols[-1], "skin", skin.round())
    dbg = bgr[sl].copy()
    cv2.circle(dbg, (int(round(cx)), int(round(cy))), int(round(r)), (0, 255, 0), 1)
    c2, _ = cv2.findContours(opening, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(dbg, c2, -1, (255, 0, 255), 1)
    debug += [dbg, np.clip(plate, 0, 255).astype(np.uint8), (iris * iris_a[..., None] + 128 * (1 - iris_a[..., None])).astype(np.uint8), cv2.cvtColor((lid * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)]
Image.fromarray(atlas, "RGBA").save(out_img, quality=92, method=6, exact=True)
json.dump(info, open(out_json, "w"), indent=1)
rows = [np.hstack(debug[i : i + 4]) for i in (0, 4)]
cv2.imwrite(f"{d}/eyes-debug.jpg", cv2.resize(np.vstack(rows), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC))
import os
print("wrote", out_img, os.path.getsize(out_img) // 1024, "KB")
