"""A short phone film of the page being scrolled, and a strip of its frames to look at. Also raw drawing speed with no 60-a-second cap."""
import glob, os, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright

W = os.path.dirname(os.path.abspath(__file__)); D = W + "/film"; os.makedirs(D, exist_ok=True); [os.remove(f) for f in glob.glob(D + "/*")]
GPU = ["--use-angle=d3d11", "--ignore-gpu-blocklist"]; URL = "/samples/swathi-3d/"
with sync_playwright() as pw:
    b = pw.chromium.launch(args=GPU); c = b.new_context(viewport={"width": 540, "height": 960}, record_video_dir=D, record_video_size={"width": 540, "height": 960}); p = c.new_page()
    p.goto("http://127.0.0.1:4392" + URL); p.wait_for_selector(".s3--3d"); p.wait_for_timeout(3000); shots = []
    for i in range(1, 7):
        p.evaluate("""(i) => new Promise((r) => { const s = (document.documentElement.scrollHeight - innerHeight) / 6, a = scrollY, z = i * s, t0 = performance.now(); const f = (n) => { const k = Math.min(1, (n - t0) / 900), e = k * k * (3 - 2 * k); scrollTo(0, a + (z - a) * e); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); })""", i)
        if i in (1, 2):
            for _ in range(5): shots.append(p.screenshot()); p.wait_for_timeout(60)
        p.wait_for_timeout(1700)
    p.wait_for_timeout(700); c.close(); b.close()
    import io
    ims = [Image.open(io.BytesIO(s)).convert("RGB").crop((60, 380, 480, 900)).resize((252, 312)) for s in shots]; s = Image.new("RGB", (252 * 5, 312 * 2))
    for i, im in enumerate(ims): s.paste(im, (i % 5 * 252, i // 5 * 312))
    s.save(W + "/film.jpg", quality=88)
    for nm, base in (("new", "http://127.0.0.1:4392"), ("live", "https://theextrahands.github.io")):
        b = pw.chromium.launch(args=GPU + ["--disable-frame-rate-limit", "--disable-gpu-vsync"]); p = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); p.goto(base + URL); p.wait_for_selector(".s3--3d"); p.wait_for_timeout(2500)
        t = p.evaluate("() => new Promise((r) => { const t = []; let l = performance.now(); const f = (n) => { t.push(n - l); l = n; t.length < 600 ? requestAnimationFrame(f) : r(t.sort((a, b) => a - b)); }; requestAnimationFrame(f); })"); print(nm, "one frame, uncapped: middle", round(t[300], 1), "ms, slowest 5%", round(t[570], 1), "ms"); b.close()
v = glob.glob(D + "/*.webm")[0]
try: subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", v, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", W + "/swathi-moving.mp4"], check=True); print("film", os.path.getsize(W + "/swathi-moving.mp4") // 1024, "KB")
except Exception as e: print("no ffmpeg:", e, v)
