"""Close-ups that follow each hand through the page's real poses. hands_qa.py out.jpg [size]"""
import functools
import http.server
import json
import os
import sys
import threading

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = "C:/Users/aj/Downloads/swathi-digital"
HTML = b"""<!doctype html><style>body{margin:0;background:#f3efe6}canvas{width:900px;height:900px;display:block}</style><div><canvas id=c></canvas></div>
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type=module>import{mountGirl,newMotion,stepMotion}from'/components/samples/girl3d.js';
window.g=await mountGirl(document.getElementById('c'),'/public/samples/swathi-3d',{still:true,ratio:3});window.m={newMotion,stepMotion};window.ok=1</script>"""


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(self):
        if not self.path.startswith("/shot.html"): return super().do_GET()
        self.send_response(200); self.send_header("Content-Type", "text/html"); self.send_header("Content-Length", str(len(HTML))); self.end_headers(); self.wfile.write(HTML)


Q.extensions_map = {**Q.extensions_map, ".js": "text/javascript"}
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT)); srv.request_queue_size = 128
threading.Thread(target=srv.serve_forever, daemon=True).start()
out = sys.argv[1]
POSES = [("rest", "none", 0, 3, 0), ("points right", "present", 1, 1.6, 0), ("points left", "present", -1, 1.6, 0), ("wave a", "wave", 0, 1.05, 0), ("wave b", "wave", 0, 1.35, 0), ("cheer", "cheer", 0, 1.3, 0), ("walk a", "none", 0, 0.9, 1), ("walk b", "none", 0, 1.2, 1)]
if len(sys.argv) > 2: POSES = [(f"wave {x:.2f}s", "wave", 0, x, 0) for x in (0.35, 0.55, 0.75, 0.95, 1.15, 1.45, 1.9, 2.4)]
SIM = """([k,side,secs,walk]) => { const s = m.newMotion(); s.blinkIn = 99; s.gKind='none'; const f=1/60; let q; for (let i=0;i<120;i++) q=m.stepMotion(s,f,()=>0.9);
 s.side=side; s.want=side*0.3; s.gKind=k; s.gAge=-0.15; if(k!=='none') s.hop=0; for (let i=0;i<secs*60;i++){ s.moved+=walk*f*1.2; q=m.stepMotion(s,f,()=>0.9);} g.pose(q); return g.at ? [g.at('handL'), g.at('handR')] : null; }"""
F = ImageFont.truetype("arial.ttf", 20)
rows, errs = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": 900, "height": 900}, device_scale_factor=3)
    p.on("pageerror", lambda e: errs.append(str(e)[:300])); p.on("console", lambda m: errs.append(m.text[:300]) if m.type == "error" else None)
    p.goto(f"http://127.0.0.1:{srv.server_port}/shot.html"); p.wait_for_function("window.ok", timeout=25000)
    for name, *a in POSES:
        at = p.evaluate(SIM, a)
        p.screenshot(path=out + ".tmp.png"); im = Image.open(out + ".tmp.png").convert("RGB")
        tiles = [im.crop((750, 100, 1950, 2600)).resize((158, 330), Image.LANCZOS)]
        for x, y in at:
            cx, cy = (x * 0.5 + 0.5) * 2700, (-y * 0.5 + 0.5) * 2700
            tiles.append(im.crop((int(cx - 165), int(cy - 165), int(cx + 165), int(cy + 165))))
        t = Image.new("RGB", (158 + 664, 356), "white"); x = 0
        for q in tiles: t.paste(q, (x, 26)); x += q.width + 4
        ImageDraw.Draw(t).text((4, 2), name, fill="black", font=F); rows.append(t)
    b.close()
os.remove(out + ".tmp.png")
s = Image.new("RGB", (2 * 826, 4 * 360), "white")
for i, t in enumerate(rows): s.paste(t, ((i % 2) * 826, (i // 2) * 360))
s.save(out, quality=90); print("errors", errs[:3])
