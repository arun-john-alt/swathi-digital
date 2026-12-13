import io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
out = sys.argv[1]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": 900, "height": 900})
    p.goto("http://localhost:4395/pose.html?clear=1", wait_until="load")
    p.wait_for_function("document.title.startsWith('ready') || document.title.startsWith('error')", timeout=60000)
    p.wait_for_timeout(300)
    im = Image.open(io.BytesIO(p.screenshot(omit_background=True)))
    b.close()
print(im.size, im.mode, im.getpixel((5, 5)))
im.save(out, quality=86, method=6)
