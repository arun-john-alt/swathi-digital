"""What real phones do and simulators do not. stress.py base out.jpg"""
import re, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
BASE, OUT = sys.argv[1].rstrip("/"), sys.argv[2]
CASES = ["chip", "bar", "text", "old", "lost", "back"]
if len(sys.argv) < 4:
    ps = [(c, subprocess.Popen([sys.executable, __file__, BASE, OUT, c], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8")) for c in CASES]
    for c, p in ps: print("==", c, p.communicate()[0].strip()[-700:])
    F = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 26); s = Image.new("RGB", (len(CASES) * 380, 1500), "white"); d = ImageDraw.Draw(s)
    for i, c in enumerate(CASES):
        d.text((i * 380 + 6, 4), c, font=F, fill=0)
        for k in (0, 1):
            f = f"{OUT}.{c}{k}.png"
            if os.path.exists(f): im = Image.open(f).convert("RGB"); im.thumbnail((372, 725)); s.paste(im, (i * 380, 40 + k * 730)); os.remove(f)
    s.save(OUT, quality=88); sys.exit()
c = sys.argv[3]; args = ["--use-angle=d3d11", "--ignore-gpu-blocklist"] + (["--blink-settings=forceDarkModeEnabled=true"] if c == "dark" else [])
SMALL = 732  # the height with the address bar showing; the screen below is taller, as once it has slid away


def chip(route):
    """pow() of a negative number gives rubbish, as on a phone's graphics chip"""
    r = route.fetch(); t = r.text(); k = "uniform sampler2D eyes;"
    if k in t:
        i = t.index(k); e = t.index("gl_FragColor", i); body = re.sub(r"\bpow\(", "chipPow(", t[i:e])
        t = t[:i] + "float chipPow(float a, float b) { return a < 0.0 ? uintBitsToFloat(0x7fc00000u) : pow(a, b); } " + body + t[e:]; log.append("CHIP ON")
    route.fulfill(response=r, body=t)


def css(route):
    r = route.fetch(); t = r.text()
    if c == "bar": t = re.sub(r"(\d*\.?\d+)svh", lambda m: f"{float(m[1]) * SMALL / 100:.2f}px", t)
    if c == "text": t = re.sub(r"font-size:\s*([^;}]+)", r"font-size:calc((\1) * 1.3)", t)
    if c == "bar": t = re.sub(r"--svh:\s*1s?vh", f"--svh:{SMALL / 100}px", t)
    if c == "old": t = t.replace("(height:1svh)", "(height:1zzz)").replace("(height: 1svh)", "(height: 1zzz)"); t = re.sub(r"(\d*\.?\d+)svh", r"\1zzz", t); t = re.sub(r"(?<=[;{])(translate|scale|rotate):", r"x-\1:", t); t = t.replace(":has(", ":hazz("); t = re.sub(r"@supports not \(translate:\s*0 0\)", "@supports (color: red)", t)
    route.fulfill(response=r, body=t)


with sync_playwright() as pw:
    b = pw.chromium.launch(args=args); x = b.new_context(**{**pw.devices["Pixel 7"], "viewport": {"width": 412, "height": 839}}); p = x.new_page(); log = []
    p.on("pageerror", lambda e: log.append(str(e)[:200])); p.on("console", lambda m: log.append(m.text[:200]) if m.type == "error" else None)
    if c in ("bar", "old", "text"): p.route("**/*.css*", css)
    if c == "chip": p.route("**/*.js*", chip)
    p.goto(BASE + "/samples/swathi-3d/", wait_until="load")
    try: p.wait_for_selector(".s3--3d", timeout=15000)
    except Exception: log.append("3D never on")
    p.wait_for_timeout(1200); p.screenshot(path=f"{OUT}.{c}0.png")
    go = lambda i: p.evaluate("(i) => { const s = (document.documentElement.scrollHeight - innerHeight) / 6; scrollTo({ top: i * s, behavior: 'instant' }); }", i)
    if c in ("lost", "back"): p.evaluate("() => { const k = document.querySelector('canvas'); const g = k.getContext('webgl2'); window.L = g.getExtension('WEBGL_lose_context'); L.loseContext(); }"); p.wait_for_timeout(500)
    if c == "back": p.evaluate("() => L.restoreContext()"); p.wait_for_timeout(800)
    if c == "asleep":  # another app for a while, then back
        p.evaluate("() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }"); p.wait_for_timeout(800)
        p.evaluate("() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }")
    go(4); p.wait_for_timeout(2200); p.screenshot(path=f"{OUT}.{c}1.png")
    print(p.evaluate("() => { const r = q => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }; return JSON.stringify({ her: r('.s3-her'), title: r('.is-on .s3-line:last-child > span'), text: r('.is-on .s3-text') }); }"), log[:4], p.evaluate("document.querySelector('.s3').className + ' ' + document.querySelector('.s3').style.cssText")); b.close()
