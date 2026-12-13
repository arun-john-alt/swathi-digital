"""Pictures for the "Swathi does it all" sample (/samples/swathi/), from her own photos.

  hero.webp     her portrait with the background removed (head to hips)
  sketch.webp   the same picture as white lines, shown inside the lens that follows the pointer
  note.jpg      a second photo for the "note from Swathi" section (the page shows it in black and white)
  off-duty.jpg  a third, for the work wall

The photos are in her portfolio folder, outside this repository; pass another folder with --src. When a sharper
portrait arrives, set HERO and BOX below (BOX is the crop: left, top, right, bottom) and run this again; then check
FACE in components/samples/SwathiAll.jsx still points at the middle of her face.

    python scripts/make-swathi-art.py        (needs: pip install rembg opencv-python pillow)
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from rembg import remove

OUT = Path(__file__).resolve().parent.parent / "public/samples/swathi"
HERO = "WhatsApp Image 2026-11-08 at 1.38.11 PM.jpeg"  # facing the camera, smiling
BOX = (190, 235, 850, 960)
NOTE = "WhatsApp Image 2026-11-08 at 1.38.13 PM.jpeg"  # close, looking down
OFF = "WhatsApp Image 2026-11-08 at 1.38.12 PM.jpeg"  # full length, on the terrace

ap = argparse.ArgumentParser()
ap.add_argument("--src", type=Path, default=Path(r"C:\Users\aj\Downloads\swathi-portfolio"))
src = ap.parse_args().src
OUT.mkdir(parents=True, exist_ok=True)

cut = remove(Image.open(src / HERO).convert("RGB")).crop(BOX)
cut.save(OUT / "hero.webp", quality=90, method=6)

# the line drawing: edges inside her, plus her outline, as white on clear
gray = cv2.cvtColor(np.array(cut.convert("RGB")), cv2.COLOR_RGB2GRAY)
alpha = np.array(cut.split()[3])
inner = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 28, 80)
inner[alpha < 40] = 0
lines = cv2.dilate(cv2.bitwise_or(inner, cv2.Canny(alpha, 50, 150)), np.ones((2, 2), np.uint8))
sk = np.zeros((*lines.shape, 4), np.uint8)
sk[..., :3] = 255
sk[..., 3] = lines
Image.fromarray(sk, "RGBA").save(OUT / "sketch.webp", lossless=True, method=6)

for name, out, width in ((NOTE, "note.jpg", 760), (OFF, "off-duty.jpg", 640)):
    im = Image.open(src / name).convert("RGB")
    im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(OUT / out, quality=82, optimize=True, progressive=True)
for f in sorted(OUT.iterdir()):
    print(f"{f.name:14s} {f.stat().st_size // 1024:5d} KB  {Image.open(f).size}")
