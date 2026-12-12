"""The link-preview picture for /v2/ (what WhatsApp, Instagram and others show when the link is pasted).

1200 x 630, navy, the logo and the hero's line, with a frame of the film in a phone on the right. Built from the
site's own pieces: the outlined logo (public/v2/brand), the hero headline (data/v2.js wording, repeated here) and
the film's still (public/v2/film/poster.jpg). Re-run after the logo, the line or the film changes.

    python scripts/make-og-image.py        (needs: pip install playwright pillow)

Writes public/v2/og.jpg.
"""
import base64
import io
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
LOGO = (ROOT / "public/v2/brand/the-extra-hands-line-on-navy.svg").read_text(encoding="utf-8")
POSTER = base64.b64encode((ROOT / "public/v2/film/poster.jpg").read_bytes()).decode()
ANTON = base64.b64encode((ROOT / "node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2").read_bytes()).decode()

HTML = f"""<!doctype html><html><head><style>
@font-face {{ font-family: Anton; src: url(data:font/woff2;base64,{ANTON}) format('woff2'); }}
* {{ box-sizing: border-box; margin: 0; }}
body {{ width: 1200px; height: 630px; background: #0b1526; color: #fff; overflow: hidden; position: relative;
  font-family: Anton, Impact, sans-serif; }}
.glow {{ position: absolute; right: -180px; top: -140px; width: 760px; height: 760px; border-radius: 50%;
  background: radial-gradient(circle, rgba(255,106,43,.34), rgba(255,106,43,0) 62%); }}
.logo {{ position: absolute; left: 72px; top: 64px; height: 44px; }}
.logo svg {{ height: 100%; width: auto; display: block; }}
h1 {{ position: absolute; left: 72px; bottom: 132px; font-weight: 400; font-size: 90px; line-height: .97;
  text-transform: uppercase; letter-spacing: .5px; }}
h1 b {{ font-weight: 400; color: #ff6a2b; }}
p {{ position: absolute; left: 74px; bottom: 70px; font: 600 27px/1.2 Arial, sans-serif; color: rgba(255,255,255,.78); }}
.phone {{ position: absolute; right: 96px; top: 62px; width: 248px; height: 506px; padding: 10px; border-radius: 40px;
  background: #05080f; box-shadow: 0 0 0 2px #2a3650, 0 40px 80px -30px rgba(0,0,0,.8); transform: rotate(4deg); }}
.phone img {{ width: 100%; height: 100%; object-fit: cover; border-radius: 31px; display: block; }}
</style></head><body>
<div class="glow"></div>
<div class="logo">{LOGO.replace('<rect', '<rect opacity="0"', 1)}</div>
<h1>Websites, ads<br>and the <b>extra<br>hands</b> to run it all.</h1>
<p>Websites · Ads · Support teams · P&amp;L</p>
<div class="phone"><img src="data:image/jpeg;base64,{POSTER}"></div>
</body></html>"""

with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={"width": 1200, "height": 630})
    p.set_content(HTML)
    p.wait_for_timeout(600)
    png = p.screenshot()
    b.close()
out = ROOT / "public/v2/og.jpg"
Image.open(io.BytesIO(png)).convert("RGB").save(out, quality=86, optimize=True, progressive=True)
print(out.name, out.stat().st_size // 1024, "KB")
