"""The live page as different phones, scrolled by touch-like steps, not by jumps. phones.py base out_dir"""
import os, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright
BASE, OUT = sys.argv[1].rstrip("/"), sys.argv[2]
SETS = {"iphone": ("webkit", "iPhone 14"), "iphonese": ("webkit", "iPhone SE (3rd gen)"), "pixel": ("chromium", "Pixel 7"), "galaxy": ("chromium", "Galaxy S9+")}
if len(sys.argv) < 4:
    os.makedirs(OUT, exist_ok=True)
    ps = [(n, subprocess.Popen([sys.executable, __file__, BASE, OUT, n], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8")) for n in SETS]
    for n, p in ps: print("==", n, p.communicate()[0].strip()[-900:])
    sys.exit()
n = sys.argv[3]; eng, dev = SETS[n]
with sync_playwright() as pw:
    b = getattr(pw, eng).launch(**({"args": ["--use-angle=d3d11", "--ignore-gpu-blocklist"]} if eng == "chromium" else {}))
    c = b.new_context(**pw.devices[dev]); p = c.new_page(); log = []
    p.on("console", lambda m: log.append(m.type + ": " + m.text[:300]) if m.type in ("error", "warning") else None); p.on("pageerror", lambda e: log.append("PAGE " + str(e)[:300])); p.on("requestfailed", lambda r: log.append("FAILED " + r.url[-60:]))
    p.goto(BASE + "/samples/swathi-3d/", wait_until="load"); ims = []
    try: p.wait_for_selector(".s3--3d", timeout=20000)
    except Exception: log.append("3D never came on")
    p.wait_for_timeout(2500)
    vh = p.evaluate("innerHeight")
    for i in range(7):
        f = f"{OUT}/{n}-{i}.png"; p.screenshot(path=f); ims.append(Image.open(f).convert("RGB"))
        for _ in range(12): p.evaluate("d => scrollBy(0, d)", vh / 12); p.wait_for_timeout(30)
        p.wait_for_timeout(1500)
    print(p.evaluate("""() => { const h = document.querySelector('.s3-her').getBoundingClientRect(), g = document.createElement('canvas').getContext('webgl2'); return JSON.stringify({ cls: document.querySelector('.s3').className, vw: innerWidth, vh: innerHeight, her: [h.left, h.top, h.width, h.height].map(Math.round), webgl: !!g, sw: document.documentElement.scrollWidth, y: scrollY, stop: document.querySelector('.s3').dataset.stop }); }"""), log[:6])
    s = Image.new("RGB", (sum(int(i.width * 620 / i.height) + 6 for i in ims), 620), "white"); x = 0
    for i in ims: i = i.resize((int(i.width * 620 / i.height), 620)); s.paste(i, (x, 0)); x += i.width + 6
    s.save(f"{OUT}/{n}.jpg", quality=88); b.close()
