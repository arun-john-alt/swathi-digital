"""Sheet of poses drawn by the site's own girl3d.js. Usage: out.jpg size "query" "query" ...  (queries for pose.html)"""
import io
import shutil
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

out, size = sys.argv[1], int(sys.argv[2])
shutil.copy(r"C:\Users\aj\Downloads\swathi-digital\components\samples\girl3d.js", sys.path[0] + r"\girl3d.js")
ims = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": size, "height": size})
    errs = []
    p.on("pageerror", lambda e: errs.append(str(e)[:300]))
    p.on("console", lambda m: errs.append(m.text[:300]) if m.type in ("error", "warning") else None)
    for s in sys.argv[3:]:
        p.goto(f"http://localhost:4395/pose.html?{s}", wait_until="load")
        p.wait_for_function("document.title.startsWith('ready') || document.title.startsWith('error')", timeout=60000)
        p.wait_for_timeout(250)
        if not p.title().startswith("ready"):
            print(p.title())
        ims.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB"))
    print("errors:", errs[:4])
    b.close()
per = 6 if len(ims) > 6 else len(ims)
rows = (len(ims) + per - 1) // per
sheet = Image.new("RGB", (per * (size + 4), rows * (size + 4)), "white")
for i, im in enumerate(ims):
    sheet.paste(im, ((i % per) * (size + 4), (i // per) * (size + 4)))
sheet.save(out, quality=90)
