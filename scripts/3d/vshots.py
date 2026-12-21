"""Sheet of renders. Usage: out.jpg width height url url ..."""
import io
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

out, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": w, "height": h})
    errs = []
    p.on("pageerror", lambda e: errs.append(str(e)[:300]))
    p.on("console", lambda m: errs.append(m.text[:300]) if m.type == "error" else None)
    for u in sys.argv[4:]:
        p.goto(u, wait_until="load")
        p.wait_for_function("document.title.startsWith('ready') || document.title.startsWith('error')", timeout=90000)
        p.wait_for_timeout(600)
        if not p.title().startswith("ready"):
            print(p.title())
        ims.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB"))
    print("errors:", errs[:3])
    b.close()
sheet = Image.new("RGB", (len(ims) * (w + 4), h), "white")
for i, im in enumerate(ims):
    sheet.paste(im, (i * (w + 4), 0))
sheet.save(out, quality=90)
