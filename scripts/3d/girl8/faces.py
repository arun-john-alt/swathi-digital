"""Face shapes side by side: builds each in its own folder, two at a time, and photographs them. faces.py name... (all if none)"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont

W = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/"); BL = "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"
V = json.load(open(W + "/faces.json")); pick = sys.argv[1:] or list(V)


def one(n):
    d = f"{W}/faces/{n}"; os.makedirs(d, exist_ok=True); env = {**os.environ, "FACE": json.dumps(V[n]), "OUTDIR": d, "SHOT_BASE": d}; out = []
    for c in ([sys.executable, W + "/head8.py"], [BL, "-b", "-P", W + "/../build/bl_ao.py", "--", d], [sys.executable, W + "/pack8.py", d, "girl8.glb", "eyes8.webp"],
              [sys.executable, W + "/../build/shot.py", d + "/face.jpg", "620", "face", "face+", "faceside"], [sys.executable, W + "/../build/shot.py", d + "/body.jpg", "620", "front", "wave", "presL"]):
        r = subprocess.run(c, env=env, capture_output=True, text=True)
        if r.returncode or "Traceback" in r.stderr + r.stdout: return n, (r.stdout + r.stderr)[-900:]
        out.append([l for l in r.stdout.splitlines() if "errors" in l or "wire" in l])
    return n, out


with ThreadPoolExecutor(2) as ex:
    for r in ex.map(one, pick): print(*r)
F = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 30); names = [n for n in V if os.path.exists(f"{W}/faces/{n}/body.jpg")]
for kind, cell in (("face", 0), ("body", 0)):
    s = Image.new("RGB", (430 * len(names), 40 + 430 * (3 if kind == "face" else 2)), "white"); dr = ImageDraw.Draw(s)
    for i, n in enumerate(names):
        im = Image.open(f"{W}/faces/{n}/{kind}.jpg"); dr.text((i * 430 + 8, 2), n, font=F, fill=0)
        for k in range(3 if kind == "face" else 2): s.paste(im.crop((k * 624, 0, k * 624 + 620, 620)).resize((424, 424), Image.LANCZOS), (i * 430, 40 + k * 430))
    s.save(f"{W}/faces-{kind}.jpg", quality=90)
