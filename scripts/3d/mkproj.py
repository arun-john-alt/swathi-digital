import json, sys
import cv2
import numpy as np
d, model = sys.argv[1], sys.argv[2]
ren = cv2.imread(f'{d}/ortho-{model}.png'); src = cv2.imread(f'{d}/girl-1-src.jpg')
hr, wr = ren.shape[:2]; hs, ws = src.shape[:2]
M = np.array(json.load(open(f'{d}/girl-1-map.json'))['m'])
A = np.array([[wr, 0, 0], [0, -hr, hr], [0, 0, 1]], float); B = np.array([[1 / ws, 0, 0], [0, -1 / hs, 1], [0, 0, 1]], float)
H = np.linalg.inv(B) @ M @ np.linalg.inv(A)
warp = cv2.warpPerspective(src, np.linalg.inv(H), (wr, hr), flags=cv2.INTER_LANCZOS4, borderValue=(255, 255, 255))
# 1. the drawing's white background is not part of her
ff = warp.copy(); mask = np.zeros((hr + 2, wr + 2), np.uint8)
for pt in ((0, 0), (wr - 1, 0), (0, hr - 1), (wr - 1, hr - 1), (wr // 2, 0)):
    cv2.floodFill(ff, mask, pt, (0, 0, 0), (14, 14, 14), (14, 14, 14), cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8))
fg = 255 - mask[1:-1, 1:-1]
fg = cv2.erode(fg, np.ones((9, 9), np.uint8))
# 2. a guard band along the model's hairline: there the drawing's hair edge and the model's do not quite meet
hsv = cv2.cvtColor(ren, cv2.COLOR_BGR2HSV)
hair = ((hsv[..., 2] < 95) & (hsv[..., 1] < 90)).astype(np.uint8) * 255
hair = cv2.morphologyEx(hair, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (71, 71)))
band = cv2.dilate(hair, np.ones((27, 27), np.uint8)) - cv2.erode(hair, np.ones((15, 15), np.uint8))
a = (fg / 255.0) * (1 - band / 255.0)
a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 4)
out = np.dstack([warp, (a * 255).astype(np.uint8)])
cv2.imwrite(f'{d}/girl-1-proj.png', out)
cv2.imwrite(f'{d}/proj-mask.jpg', cv2.resize(np.hstack([warp, cv2.cvtColor((a * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)]), None, fx=0.5, fy=0.5))
print('saved', out.shape)

