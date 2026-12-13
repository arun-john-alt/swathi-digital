"""Pictures of a client site for the work lists (home page, samples): public/work/<slug>/desktop.jpg (960 x 600),
phone.jpg (360 x 779) and thumb.jpg (440 x 275). Run it for a new site, then add the site to `work` in data/site.js.

    python scripts/make-work-shots.py ecr-resorts https://ecrresorts.in/        (needs: pip install playwright pillow)
"""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

slug, url = sys.argv[1], sys.argv[2]
out = Path(__file__).resolve().parent.parent / "public/work" / slug
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, (w, h), size, mobile in (("desktop", (1440, 900), (960, 600), False), ("phone", (390, 844), (360, 779), True)):
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
        p = ctx.new_page()
        p.goto(url, wait_until="load", timeout=90000)
        p.wait_for_timeout(6000)  # past any opening animation
        im = Image.open(io.BytesIO(p.screenshot())).convert("RGB").resize(size, Image.LANCZOS)
        im.save(out / f"{name}.jpg", quality=84, optimize=True, progressive=True)
        if name == "desktop":
            im.resize((440, 275), Image.LANCZOS).save(out / "thumb.jpg", quality=80, optimize=True, progressive=True)
            print("title:", p.title(), "| generator:", p.evaluate("(document.querySelector('meta[name=generator]') || {}).content || ''"), "| h1:", p.evaluate("(document.querySelector('h1') || {}).innerText || ''")[:80])
        ctx.close()
    b.close()
for f in sorted(out.iterdir()):
    print(f.name, f.stat().st_size // 1024, "KB")
