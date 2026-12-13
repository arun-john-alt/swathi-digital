"""Bake the drawing into the model's texture (bake.html does the painting), fill the gaps between texture islands,
and write a new, lighter GLB that carries the finished texture as a JPEG. Needs the local server on port 4395.
Usage: dir model_name out.glb"""
import base64
import json
import struct
import sys

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

d, model, out = sys.argv[1], sys.argv[2], sys.argv[3]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    p = b.new_page(viewport={"width": 2048, "height": 2048})
    errs = []
    p.on("console", lambda m: errs.append(m.text[:300]) if m.type in ("error", "warning") else None)
    p.goto(f"http://localhost:4395/bake.html?m={model}", wait_until="load")
    p.wait_for_function("document.title.startsWith('ready') || document.title.startsWith('error')", timeout=120000)
    print(p.title(), errs[:3])
    png = base64.b64decode(p.evaluate("window.__png").split(",", 1)[1])
    b.close()
im = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_UNCHANGED)
rgb, a = im[..., :3], im[..., 3]
print("covered", round(float((a > 0).mean()), 3))
# fill the empty space between islands with the nearest colour, so no dark seams show at island edges
hole = (a < 250).astype(np.uint8)
_, lab = cv2.distanceTransformWithLabels(hole, cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL)
ys, xs = np.where(hole == 0)
lut = np.zeros((lab.max() + 1, 3), np.uint8)
lut[lab[ys, xs]] = rgb[ys, xs]
filled = np.where(hole[..., None] == 1, lut[lab], rgb)
cv2.imwrite(f"{d}/baked.png", filled)
ok, jpg = cv2.imencode(".jpg", filled, [cv2.IMWRITE_JPEG_QUALITY, 88])
jpg = jpg.tobytes()

# rewrite the GLB: same mesh, the image swapped for the baked JPEG, and the material made plainly non-metallic
raw = open(f"{d}/{model}.glb", "rb").read()
jlen = struct.unpack_from("<I", raw, 12)[0]
gltf = json.loads(raw[20 : 20 + jlen])
bstart = 20 + jlen + 8
bin_ = raw[bstart : bstart + struct.unpack_from("<I", raw, 20 + jlen)[0]]
img = gltf["images"][0]
iv = img["bufferView"]
views = gltf["bufferViews"]
parts, off = [], 0
for i, v in enumerate(views):
    chunk = jpg if i == iv else bin_[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]
    v["byteOffset"], v["byteLength"] = off, len(chunk)
    pad = (-len(chunk)) % 4
    parts.append(chunk + b"\0" * pad)
    off += len(chunk) + pad
img["mimeType"] = "image/jpeg"
for mat in gltf["materials"]:
    mat.setdefault("pbrMetallicRoughness", {}).update({"metallicFactor": 0, "roughnessFactor": 1})
newbin = b"".join(parts)
gltf["buffers"][0]["byteLength"] = len(newbin)
js = json.dumps(gltf, separators=(",", ":")).encode()
js += b" " * ((-len(js)) % 4)
total = 12 + 8 + len(js) + 8 + len(newbin)
open(out, "wb").write(struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(newbin), b"BIN\0") + newbin)
print("wrote", out, total // 1024, "KB; texture", len(jpg) // 1024, "KB")
