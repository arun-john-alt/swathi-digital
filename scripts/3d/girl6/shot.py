"""Stills through the page's own code. shot.py out.jpg size name... ; serves the site folder itself."""
import functools
import http.server
import json
import sys
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = "C:/Users/aj/Downloads/swathi-digital"
HTML = """<!doctype html><style>body{margin:0;background:#f3efe6}canvas{width:%dpx;height:%dpx;display:block}</style><div><canvas id=c></canvas></div>
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type=module>import{mountGirl,newMotion,stepMotion}from'/components/samples/girl3d.js';
const o=%s;const g=await mountGirl(document.getElementById('c'),'/public/samples/swathi-3d',{still:true,ratio:2,...o});
window.m={newMotion,stepMotion};window.g=g;window.ok=1</script>"""
FULL, FACE, BUST = {}, dict(eye=[0, 0.33, 2.1], at=[0, 0.33, 0]), dict(eye=[0, 0.12, 3.0], at=[0, 0.12, 0])
arm = lambda **k: {"bones": k}
SHOTS = {
    "front": (FULL, {}), "q": (FULL, {"ry": 0.55}), "q-": (FULL, {"ry": -0.55}), "side": (FULL, {"ry": 1.57}), "back": (FULL, {"ry": 3.14}),
    "face": (FACE, {}), "face+": (FACE, {"ry": 0.55}), "face-": (FACE, {"ry": -0.55}), "faceside": (FACE, {"ry": 1.2}),
    "lookL": (FACE, {"gx": -1, "gy": 0}), "lookR": (FACE, {"gx": 1, "gy": 0.3}), "lookU": (FACE, {"gx": 0.4, "gy": -1}), "blink": (FACE, {"blink": 1}), "half": (FACE, {"blink": 0.5}),
    "feet": (dict(eye=[0, -0.45, 1.6], at=[0, -0.62, 0]), {}), "feetq": (dict(eye=[0, -0.45, 1.6], at=[0, -0.62, 0]), {"ry": 0.6}), "mid": (dict(eye=[0, -0.15, 2.0], at=[0, -0.2, 0]), {}), "midq": (dict(eye=[0, -0.15, 2.0], at=[0, -0.2, 0]), {"ry": -0.5}),
}


def sim(kind, side, secs, walk=0):
    return {"sim": [kind, side, secs, walk]}


NK = dict(eye=[0, 0.1, 1.2], at=[0, 0.05, 0]); HN = dict(eye=[0.42, -0.05, 1.3], at=[0.42, -0.05, 0])
SHOTS.update({"neck": (NK, {}), "neckq": (NK, {"ry": 0.5}), "handR": (HN, sim("present", 1, 1.6)), "handW": (dict(eye=[0.35, 0.1, 1.5], at=[0.35, 0.1, 0]), sim("wave", 0, 1.2)), "handrest": (dict(eye=[0.25, -0.3, 1.0], at=[0.25, -0.3, 0]), sim("none", 0, 3)), "presR": (FULL, sim("present", 1, 1.6)), "presL": (FULL, sim("present", -1, 1.6)), "wave": (FULL, sim("wave", 0, 1.2)), "cheer": (FULL, sim("cheer", 0, 1.3)), "walk": (FULL, sim("none", 0, 0.9, 1)), "walk2": (FULL, sim("none", 0, 1.15, 1)), "hop": (FULL, sim("present", 1, 0.42)), "rest": (FULL, sim("none", 0, 3))})


PAGE = [b""]


class Q(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith("/shot.html"): return super().do_GET()
        self.send_response(200); self.send_header("Content-Type", "text/html"); self.send_header("Content-Length", str(len(PAGE[0]))); self.end_headers(); self.wfile.write(PAGE[0])

    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); super().end_headers()


Q.extensions_map = {**Q.extensions_map, ".js": "text/javascript"}
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
out, size, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims, errs = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": size, "height": size})
    p.on("console", lambda m: errs.append(m.text[:600]) if m.type in ("error",) else None); p.on("pageerror", lambda e: errs.append(str(e)[:300]))
    base = f"http://127.0.0.1:{srv.server_port}/"
    cur = None
    for n in names:
        cam, pose = SHOTS[n]
        if cam is not cur:
            html = HTML % (size, size, json.dumps(cam))
            PAGE[0] = html.encode()
            p.goto(base + "shot.html"); p.wait_for_function("window.ok", timeout=20000); cur = cam
        if "sim" in pose:
            p.evaluate("""([k,side,secs,walk]) => { const s = m.newMotion(); s.blinkIn = 99; s.gKind='none'; const f=1/60; let q;
              for (let i=0;i<120;i++) q=m.stepMotion(s,f,()=>0.9);
              s.side=side; s.want=side*0.3; s.gKind=k; s.gAge=-0.15; if(k!=='none') s.hop=0;
              for (let i=0;i<secs*60;i++){ s.moved+=walk*f*1.2; q=m.stepMotion(s,f,()=>0.9);} g.pose(q); }""", pose["sim"])
        else:
            p.evaluate("(q) => g.pose(q)", pose)
        if out.endswith(".webp"):
            import base64, io
            u = p.evaluate("document.getElementById('c').toDataURL('image/png')"); Image.open(io.BytesIO(base64.b64decode(u.split(",")[1]))).save(out, quality=88, method=6)
        p.screenshot(path=out + ".tmp.png"); ims.append(Image.open(out + ".tmp.png").convert("RGB"))
    b.close()
import os
os.remove(out + ".tmp.png")
if out.endswith('.webp'):
    sys.exit()
s = Image.new("RGB", (len(ims) * (size + 4), size), "white")
for i, a in enumerate(ims): s.paste(a, (i * (size + 4), 0))
s.save(out, quality=90)
print("errors:", errs[:4])
