"""Screenshots of /samples/swathi-3d/ at every stop on a phone, a short phone and a laptop, plus basic checks.
Usage: base_url out_dir"""
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

# GPU=1 in the environment draws on the real graphics chip (much faster, and closer to a phone)
import os
GPU = ["--use-angle=d3d11", "--ignore-gpu-blocklist"] if os.environ.get("GPU") else ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]

base, out = sys.argv[1].rstrip("/"), sys.argv[2]
SIZES = {"phone": (390, 844), "short": (360, 640), "tiny": (320, 568), "bar": (390, 664), "mid": (412, 780), "narrow": (360, 740), "land": (740, 360), "land2": (844, 390), "tab": (768, 1024),"laptop": (1366, 768)}
ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else list(SIZES)
problems = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=GPU)
    for name, (w, h) in SIZES.items():
        if name not in ONLY:
            continue
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1 if name == "laptop" else 2, has_touch=name != "laptop", is_mobile=name != "laptop")
        p = ctx.new_page()
        errs = []
        p.on("pageerror", lambda e: errs.append(str(e)[:200]))
        p.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
        p.goto(base + "/samples/swathi-3d/", wait_until="load")
        try:
            p.wait_for_selector(".s3--3d", timeout=60000)
        except Exception:
            problems.append(f"{name}: 3D never came on")
        shots = []
        n = p.evaluate("document.querySelectorAll('.s3-stop').length")
        for i in range(n):
            p.evaluate("(i) => { const s = (document.documentElement.scrollHeight - innerHeight) / (document.querySelectorAll('.s3-stop').length - 1); scrollTo(0, i * s); }", i)
            p.wait_for_timeout(2300)
            on = p.evaluate("document.querySelector('.s3').dataset.stop")
            if str(on) != str(i):
                problems.append(f"{name}: stop {i} shows {on}")
            if p.evaluate("document.documentElement.scrollWidth > innerWidth + 1"):
                problems.append(f"{name}: sideways scroll at stop {i}")
            # the words must not sit on top of her face: compare the words box with the head area of her square
            poster = h > w  # phones held upright: the title stands behind her
            r = p.evaluate("""() => { const a = document.querySelector('.s3-stop.is-on .s3-head').getBoundingClientRect(), h = document.querySelector('.s3-her').getBoundingClientRect();
                return { wb: a.bottom, wl: a.left, wr: a.right, headTop: h.top + h.height * 0.12, headL: h.left + h.width * 0.27, headR: h.right - h.width * 0.27 }; }""")
            if poster:
                c = p.evaluate("""() => { const L = [...document.querySelectorAll('.s3-stop.is-on .s3-line')].pop().getBoundingClientRect(), h = document.querySelector('.s3-her').getBoundingClientRect(); return (L.bottom - (h.top + h.height * 0.165)) / L.height; }""")
                f = p.evaluate("() => { const e = document.querySelector('.s3-stop.is-on .s3-text, .s3-stop.is-on .s3-end').getBoundingClientRect(), h = document.querySelector('.s3-her').getBoundingClientRect(); return Math.round(h.top + h.height * 0.915 - e.top); }")
                if f > 3: problems.append(f"{name}: the words at the bottom cover her feet by {f}px at stop {i}")
                if c > 0.34: problems.append(f"{name}: her head covers {round(c * 100)}% of the title's last line at stop {i}")
            elif r["wb"] > r["headTop"] + 4 and r["wr"] > r["headL"] and r["wl"] < r["headR"]:
                problems.append(f"{name}: words overlap her head at stop {i} by {round(r['wb'] - r['headTop'])}px")
            # nothing may sit on anything else: the scene, the words, her face, the side tag, the dots, the hint
            over = p.evaluate("""() => {
                const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).opacity !== '0' && getComputedStyle(e).display !== 'none' ? { n: e.className.toString().split(' ')[0], l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
                const on = document.querySelector('.s3-stop.is-on'), h = document.querySelector('.s3-her').getBoundingClientRect();
                const face = { n: 'face', l: h.left + h.width * 0.33, r: h.right - h.width * 0.33, t: h.top + h.height * 0.2, b: h.top + h.height * 0.5 };
                const prop = box(on.querySelector('.s3-prop')), up = innerHeight > innerWidth, words = box(on.querySelector(up ? '.s3-text, .s3-end' : '.s3-words')), title = up ? box(on.querySelector('.s3-line:last-child > span')) : null, tag = box(document.querySelector('.sample-tag')), dots = box(document.querySelector('.s3-dots')), hint = box(document.querySelector('.s3-hint')), top = box(document.querySelector('.s3-top'));
                const hit = (a, b, pad = 0) => a && b && a.l < b.r - pad && a.r > b.l + pad && a.t < b.b - pad && a.b > b.t + pad;
                const out = [];
                for (const [a, b] of [[prop, tag], [prop, words], [prop, face], [prop, dots], [prop, top], [tag, words], [tag, dots], [tag, face], [hint, words], [words, top], [words, dots], [prop, title], [title, top]]) if (hit(a, b, 1)) out.push(a.n + ' on ' + b.n);
                const cut = [...on.querySelectorAll('.s3-prop, .s3-prop svg, .s3-words, .s3-line > span, .s3-text, .s3-end')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); });
                if (cut.length) out.push('cut off at the edge: ' + cut[0].className.baseVal || cut[0].className);
                return out; }""")
            for o in over:
                problems.append(f"{name}: stop {i}: {o}")
            f = f"{out}/s3-{name}-{i}.png"
            p.screenshot(path=f)
            shots.append(Image.open(f).convert("RGB"))
        small = p.evaluate("""() => [...document.querySelectorAll('.s3 a, .s3 button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5) && getComputedStyle(e.closest('.s3-stop') || e).pointerEvents !== 'none'; }).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))""")
        if small:
            problems.append(f"{name}: small targets {small[:4]}")
        if errs:
            problems.append(f"{name}: errors {errs[:3]}")
        H = 560
        shots = [s.resize((int(s.width * H / s.height), H)) for s in shots]
        sheet = Image.new("RGB", (sum(s.width + 6 for s in shots), H), "white")
        x = 0
        for s in shots:
            sheet.paste(s, (x, 0))
            x += s.width + 6
        sheet.save(f"{out}/s3-{name}.jpg", quality=86)
        ctx.close()
    # no JavaScript, and less motion
    ctx = b.new_context(viewport={"width": 390, "height": 844}, java_script_enabled=False)
    p = ctx.new_page(); p.goto(base + "/samples/swathi-3d/", wait_until="load"); p.wait_for_timeout(800)
    p.screenshot(path=f"{out}/s3-nojs.png", full_page=True)
    ctx.close()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    p = ctx.new_page(); p.goto(base + "/samples/swathi-3d/", wait_until="load"); p.wait_for_timeout(2500)
    if p.evaluate("!!document.querySelector('.s3--3d')"):
        problems.append("reduced motion: 3D still loaded")
    p.screenshot(path=f"{out}/s3-calm.png")
    ctx.close()
    b.close()
print("PROBLEMS:", len(problems))
for x in problems:
    print(" -", x)
