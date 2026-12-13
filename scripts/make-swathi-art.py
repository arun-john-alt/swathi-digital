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

# Twice the size, for sharp screens (a phone or a laptop with a dense display shows two picture dots per page
# dot, and the photo is only 960 wide). No new detail can be invented here, so: smooth the compression noise a
# little, enlarge with a detail-keeping filter, then sharpen the edges the enlargement softened. The cut-out's
# edge is enlarged separately and tightened, so her outline stays clean.
rgb = cv2.cvtColor(np.array(cut.convert("RGB")), cv2.COLOR_RGB2BGR)
alpha = np.array(cut.split()[3])
rgb = cv2.bilateralFilter(rgb, 5, 18, 5)
big = cv2.resize(rgb, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
soft = cv2.GaussianBlur(big, (0, 0), 2.2)
big = cv2.addWeighted(big, 1.75, soft, -0.75, 0)  # unsharp mask
fine = cv2.GaussianBlur(big, (0, 0), 0.8)
big = cv2.addWeighted(big, 1.35, fine, -0.35, 0)  # and a finer pass for hair and eyes
a2 = cv2.resize(alpha, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
a2 = np.clip((a2.astype(np.float32) - 40) * (255 / 175), 0, 255).astype(np.uint8)
hero = np.dstack([cv2.cvtColor(big, cv2.COLOR_BGR2RGB), a2])
Image.fromarray(hero, "RGBA").save(OUT / "hero.webp", quality=88, method=6)
(OUT / "sketch.webp").unlink(missing_ok=True)  # the line drawing for the first version's lens: no longer used

for name, out, width in ((NOTE, "note.jpg", 760), (OFF, "off-duty.jpg", 640)):
    im = Image.open(src / name).convert("RGB")
    im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(OUT / out, quality=82, optimize=True, progressive=True)
for f in sorted(OUT.iterdir()):
    print(f"{f.name:14s} {f.stat().st_size // 1024:5d} KB  {Image.open(f).size}")
