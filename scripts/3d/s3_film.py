"""Film strips of the live page: a stop change on a phone, and the pointer moving round her on a laptop.
Usage: base_url out_dir"""
import io
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

# GPU=1 in the environment draws on the real graphics chip (much faster, and closer to a phone)
import os
GPU = ["--use-angle=d3d11", "--ignore-gpu-blocklist"] if os.environ.get("GPU") else ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]

base, out = sys.argv[1].rstrip("/"), sys.argv[2]


def strip(frames, path, h=520):
    fr = [f.resize((int(f.width * h / f.height), h)) for f in frames]
    s = Image.new("RGB", (sum(f.width + 4 for f in fr), h), "white")
    x = 0
    for f in fr:
        s.paste(f, (x, 0))
        x += f.width + 4
    s.save(path, quality=88)


with sync_playwright() as pw:
    b = pw.chromium.launch(args=GPU)
    # phone: scroll from the first stop to the second and watch her turn, hop and settle
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, has_touch=True, is_mobile=True)
    p = ctx.new_page()
    errs = []
    p.on("pageerror", lambda e: errs.append(str(e)[:200]))
    p.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
    p.goto(base + "/samples/swathi-3d/", wait_until="load")
    p.wait_for_selector(".s3--3d", timeout=60000)
    p.wait_for_timeout(1500)
    box = p.evaluate("(() => { const r = document.querySelector('.s3-her').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    clip = {"x": max(0, box[0]), "y": box[1], "width": min(390, box[2]), "height": box[3]}
    p.evaluate("window.scrollBy({ top: innerHeight * 1.0, behavior: 'smooth' })")
    frames = []
    for i in range(12):
        frames.append(Image.open(io.BytesIO(p.screenshot(clip=clip))).convert("RGB"))
        p.wait_for_timeout(90)
    strip(frames, f"{out}/film-stop.jpg")
    ctx.close()
    # laptop: the pointer goes round her face; only her eyes should follow
    ctx = b.new_context(viewport={"width": 1366, "height": 768}, device_scale_factor=2)
    p = ctx.new_page()
    p.on("pageerror", lambda e: errs.append(str(e)[:200]))
    p.goto(base + "/samples/swathi-3d/", wait_until="load")
    p.wait_for_selector(".s3--3d", timeout=60000)
    p.wait_for_timeout(1500)
    r = p.evaluate("(() => { const r = document.querySelector('.s3-her').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    fx, fy = r[0] + r[2] / 2, r[1] + r[3] * 0.34
    clip = {"x": fx - r[2] * 0.2, "y": r[1] + r[3] * 0.14, "width": r[2] * 0.4, "height": r[3] * 0.4}
    frames = []
    for dx, dy in ((0, 0), (-400, 0), (400, 0), (0, -300), (0, 300), (350, -250), (-350, 250)):
        p.mouse.move(fx + dx, fy + dy)
        p.wait_for_timeout(700)
        frames.append(Image.open(io.BytesIO(p.screenshot(clip=clip))).convert("RGB"))
    strip(frames, f"{out}/film-eyes.jpg", 420)
    ctx.close()
    b.close()
print("errors:", errs[:4])
