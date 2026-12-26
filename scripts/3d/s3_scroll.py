"""A phone's own way of scrolling: the address bar slides away on the way down (the screen gets taller) and comes back on
the way up. Measures her in every frame: she must keep one size, stay under the title, and stops must not flicker.
Also: a fast fling, turning the phone, a reload half way, taps on the dots and on her. Usage: base_url out_dir"""
import os
import re
import subprocess
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

BASE, OUT = sys.argv[1].rstrip("/"), sys.argv[2]
# width, height with the bar showing, how much taller without it
PHONES = {"chrome": (412, 783, 56), "samsung": (412, 760, 130), "iphone": (390, 664, 86), "small": (360, 592, 56)}
if len(sys.argv) < 4:
    os.makedirs(OUT, exist_ok=True)
    ps = [(n, subprocess.Popen([sys.executable, __file__, BASE, OUT, n], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8")) for n in PHONES]
    for n, p in ps: print("==", n, p.communicate()[0].strip()[-1500:])
    sys.exit()
name = sys.argv[3]; W, S, E = PHONES[name]; bad = []; ims = []


def css(route):  # a desktop browser has no address bar, so 1svh is pinned to the height with the bar showing
    r = route.fetch(); t = re.sub(r"--svh:\s*1s?vh", f"--svh:{S / 100}px", r.text()); route.fulfill(response=r, body=t)


REC = """() => { window.rec = []; const her = document.querySelector('.s3-her'), root = document.querySelector('.s3');
  const f = () => { const h = her.getBoundingClientRect(), L = document.querySelector('.is-on .s3-line:last-child'), l = L.getBoundingClientRect(), d = document.querySelector('.s3-dots').getBoundingClientRect(), t = document.querySelector('.is-on .s3-text, .is-on .s3-end').getBoundingClientRect(), g = document.querySelector('.sample-tag').getBoundingClientRect();
    rec.push({ y: scrollY, vh: innerHeight, stop: +root.dataset.stop, w: h.width, gap: h.top + h.height * 0.165 - l.bottom, feet: t.top - (h.top + h.height * 0.915), low: innerHeight - d.bottom, tag: g.top < t.bottom && g.bottom > t.top && g.left < t.right - 1 }); window.rf = requestAnimationFrame(f); }; f(); }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
    p = b.new_context(viewport={"width": W, "height": S}, device_scale_factor=2, is_mobile=True, has_touch=True).new_page(); errs = []
    p.on("pageerror", lambda e: errs.append(str(e)[:200])); p.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
    p.route("**/*.css*", css); p.goto(BASE + "/samples/swathi-3d/", wait_until="load"); p.wait_for_selector(".s3--3d", timeout=20000); p.wait_for_timeout(1200)
    by = lambda d: p.evaluate("d => scrollBy({ top: d, behavior: 'instant' })", d)
    tall = lambda on: p.set_viewport_size({"width": W, "height": S + (E if on else 0)})
    stop = lambda: int(p.evaluate("document.querySelector('.s3').dataset.stop"))
    def snap():
        f = f"{OUT}/{name}.tmp.png"; p.screenshot(path=f); ims.append(Image.open(f).convert("RGB")); os.remove(f)
    snap(); p.evaluate(REC); seen = [0]
    for way in (1, -1):
        by(way * 60); tall(way == 1); p.wait_for_timeout(700)
        for i in range(6):
            for _ in range(10): by(way * S / 10); p.wait_for_timeout(16)
            p.wait_for_timeout(1100); snap(); seen.append(stop())
    rec = p.evaluate("() => { cancelAnimationFrame(rf); return rec; }"); down = [r for r in rec if r["vh"] > S]; up = [r for r in rec if r["vh"] == S]
    ws = [r["w"] for r in rec]; print(f"frames {len(rec)} | her size {min(ws):.0f} to {max(ws):.0f} px | stops {seen}")
    if max(ws) - min(ws) > 1: bad.append(f"she changes size while scrolling: {min(ws):.0f} to {max(ws):.0f} px ({round(100 * (max(ws) / min(ws) - 1))}% bigger)")
    if seen != [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]: bad.append(f"stops out of order: {seen}")
    for lab, rs in (("bar hidden", down), ("bar showing", up)):
        g = [r["gap"] for r in rs]; ft = min(r["feet"] for r in rs); print(f"  {lab}: title to head {min(g):.0f} to {max(g):.0f} px, feet to words {ft:.0f} px, under the dots {max(r['low'] for r in rs):.0f} px")
        if max(g) > 45: bad.append(f"{lab}: a gap of {max(g):.0f} px between the title and her head")
        if ft < -4: bad.append(f"{lab}: words on her feet by {-ft:.0f} px")
        if any(r["tag"] for r in rs[-30:]): bad.append(f"{lab}: the side tab is on the words")
    fl = [r["stop"] for r in rec]; turns = sum(1 for a, c in zip(fl, fl[1:]) if a != c)
    if turns != 12: bad.append(f"the stop changed {turns} times instead of 12")
    # half way between two stops, with the bar coming and going: it must not flip back and forth
    p.evaluate("y => scrollTo({ top: y, behavior: 'instant' })", S * 4.5 - 20); p.wait_for_function("['4', '5'].includes(document.querySelector('.s3').dataset.stop)"); p.wait_for_timeout(300); a = []
    for k in range(6): tall(k % 2 == 0); p.wait_for_timeout(250); a.append(stop())
    if len(set(a)) > 1: bad.append(f"between two stops it flips as the bar moves: {a}")
    tall(True)
    for _ in range(12): by(-S / 2); p.wait_for_timeout(16)  # a fling to the top
    p.wait_for_timeout(1500); snap()
    if stop() != 0: bad.append("a fling to the top ends on stop %d" % stop())
    for k in (3, 6, 0):
        p.locator(".s3-dots button").nth(k).tap(); p.wait_for_timeout(1900)
        if stop() != k: bad.append(f"dot {k} goes to stop {stop()}")
    p.locator(".s3-her").tap(); p.wait_for_timeout(1300)
    tall(False); p.locator(".s3-dots button").nth(2).tap(); p.wait_for_timeout(1500)
    p.set_viewport_size({"width": S, "height": W}); p.wait_for_timeout(900); snap()
    s1 = p.evaluate("() => { const h = document.querySelector('.s3-her').getBoundingClientRect(), i = document.querySelector('.s3-dots .is-on i').getBoundingClientRect(); return i.top - (h.top + h.height * 0.915); }")
    if s1 < 0: bad.append(f"sideways: the dots are on her feet by {-s1:.0f} px")
    p.set_viewport_size({"width": W, "height": S}); p.wait_for_timeout(1200); snap()
    q = p.evaluate("() => { const c = document.querySelector('canvas'), h = document.querySelector('.s3-her').getBoundingClientRect(); return [c.width / c.height, h.width, innerWidth, document.documentElement.scrollWidth]; }")
    if abs(q[0] - 1) > 0.02 or abs(q[1] - ws[0]) > 1 or q[3] > W + 1: bad.append(f"after turning the phone and back: {q}")
    p.evaluate("y => scrollTo({ top: y, behavior: 'instant' })", S * 4); p.wait_for_timeout(500); p.reload(wait_until="load"); p.wait_for_selector(".s3--3d", timeout=20000); p.wait_for_timeout(900)
    if stop() != round(p.evaluate("scrollY") / S): bad.append(f"after a reload: stop {stop()} at {p.evaluate('scrollY')}")
    tw = p.evaluate("document.querySelector('.sample-tag').getBoundingClientRect().height")
    if tw < 150: bad.append(f"the side tab's words are squeezed onto two lines ({tw:.0f} px tall)")
    if errs: bad.append(f"errors {errs[:3]}")
    b.close()
H = 560; ims = [i.resize((int(i.width * H / i.height), H)) for i in ims]; s = Image.new("RGB", (max(sum(i.width + 6 for i in ims[k:k + 8]) for k in (0, 8)), H * 2 + 8), "white")
for k in (0, 8):
    x = 0
    for i in ims[k:k + 8]: s.paste(i, (x, (H + 8) * (k // 8))); x += i.width + 6
s.save(f"{OUT}/scroll-{name}.jpg", quality=86); print("PROBLEMS:", len(bad)); [print(" -", x) for x in bad]
