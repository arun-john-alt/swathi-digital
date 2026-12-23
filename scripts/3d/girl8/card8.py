import io, sys
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
w = sys.argv[1]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1.5)
    p.goto("http://127.0.0.1:4392/samples/swathi-3d/", wait_until="load"); p.wait_for_selector(".s3--3d", timeout=20000); p.wait_for_timeout(1500)
    p.add_style_tag(content=".sample-tag,.s3-hint{display:none!important}")
    Image.open(io.BytesIO(p.screenshot())).convert("RGB").resize((1200, 750), Image.LANCZOS).save("C:/Users/aj/Downloads/swathi-digital/public/samples/swathi-3d.jpg", quality=84, optimize=True, progressive=True)
    b.close()
H = 900
d = Image.open(w + "/../girl-churidar-full.png").convert("RGB"); d = d.resize((int(d.width * H / d.height), H))
g = Image.open("C:/Users/aj/Downloads/swathi-digital/public/samples/swathi-3d/girl10.webp").convert("RGBA"); bg = Image.new("RGBA", g.size, "white"); bg.alpha_composite(g)
k = 900 * 0.90 / 622; g = bg.convert("RGB").crop((250, 90, 650, 830)); g = g.resize((int(400 * H / 740), H), Image.LANCZOS)
s = Image.new("RGB", (d.width + g.width + 20, H), "white"); s.paste(d, (0, 0)); s.paste(g, (d.width + 20, 0)); s.save(w + "/compare.jpg", quality=90)

