"""Pictures of the design samples for their cards (home page and /samples/). Only needed for a sample that has no
live `scene` in data/samples.js (the first two have scenes, so their pictures here are spare).

Opens each sample in a headless browser and saves public/samples/<slug>.jpg (1200 x 750). Run it against a local
build or the live site after a sample changes or a new one is added (add its slug and a wait below):

    python scripts/make-sample-shots.py https://theextrahands.github.io      (needs: pip install playwright pillow)
"""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SITE = (sys.argv[1] if len(sys.argv) > 1 else "https://theextrahands.github.io").rstrip("/")
# slug: milliseconds to wait before the picture (past the loading screen, into a good moment)
SHOTS = {"pendulum": 6500, "pass": 5000}

(ROOT / "public/samples").mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for slug, wait in SHOTS.items():
        p = b.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1.5)
        p.goto(f"{SITE}/samples/{slug}/", wait_until="load")
        p.wait_for_timeout(wait)
        p.add_style_tag(content=".sample-tag{display:none!important}")  # the tag is not part of the design
        png = p.screenshot()
        p.close()
        out = ROOT / f"public/samples/{slug}.jpg"
        Image.open(io.BytesIO(png)).convert("RGB").resize((1200, 750), Image.LANCZOS).save(out, quality=82, optimize=True, progressive=True)
        print(out.name, out.stat().st_size // 1024, "KB")
    b.close()
