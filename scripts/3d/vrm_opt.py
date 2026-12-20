"""Make one of the public-domain VRoid sample models (opengameart.org/content/vroid-studio-cc0-models; the licence
block inside each file allows commercial use and modification, no credit needed) ready for the page:
  - restyle: black hair, brown eyes, warmer skin, the outfit in teal and pink
  - shrink: pictures to WebP at most 1024 px, unused pictures dropped, only the face shapes the page uses kept,
    pieces that share a material joined into one (far fewer things to draw)
  - notes for the page (asset.extras): which face shape is which, and which bones are hair and skirt springs
Usage: in.vrm out.glb style   (style: shino | vivi)"""
import io
import json
import struct
import sys

import cv2
import numpy as np
from PIL import Image

src, out, style = sys.argv[1], sys.argv[2], sys.argv[3]
raw = open(src, "rb").read()
jlen = struct.unpack_from("<I", raw, 12)[0]
g = json.loads(raw[20 : 20 + jlen])
b0 = 20 + jlen + 8
blob = raw[b0 : b0 + struct.unpack_from("<I", raw, 20 + jlen)[0]]
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def read_acc(i):
    a = g["accessors"][i]
    dt, n = CT[a["componentType"]], NC[a["type"]]
    if "bufferView" in a:
        v = g["bufferViews"][a["bufferView"]]
        off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = v.get("byteStride") or n * np.dtype(dt).itemsize
        if stride == n * np.dtype(dt).itemsize:
            arr = np.frombuffer(blob, dt, a["count"] * n, off).reshape(a["count"], n).copy()
        else:
            arr = np.stack([np.frombuffer(blob, dt, n, off + k * stride) for k in range(a["count"])])
    else:
        arr = np.zeros((a["count"], n), dt)
    if "sparse" in a:
        s = a["sparse"]
        iv = g["bufferViews"][s["indices"]["bufferView"]]
        idx = np.frombuffer(blob, CT[s["indices"]["componentType"]], s["count"], iv.get("byteOffset", 0) + s["indices"].get("byteOffset", 0))
        vv = g["bufferViews"][s["values"]["bufferView"]]
        arr[idx] = np.frombuffer(blob, dt, s["count"] * n, vv.get("byteOffset", 0) + s["values"].get("byteOffset", 0)).reshape(s["count"], n)
    return arr


def image_bytes(i):
    v = g["bufferViews"][g["images"][i]["bufferView"]]
    return blob[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]


# ---------- restyle the pictures ----------
def hsv_edit(rgba, fn):
    a = np.asarray(rgba.convert("RGBA")).copy()
    hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV).astype(np.float32)  # hue 0..180
    h, s, v = fn(hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255)
    hsv = np.stack([(h % 360) / 2, np.clip(s, 0, 1) * 255, np.clip(v, 0, 1) * 255], -1).astype(np.uint8)
    a[..., :3] = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
    return Image.fromarray(a, "RGBA")


def black_hair(h, s, v):  # keep the painted strands and shine, in a soft black with a little warmth
    vv = v / max(1e-6, np.percentile(v, 97))
    return np.full_like(h, 18.0), np.full_like(s, 0.26), np.clip(vv, 0, 1) ** 1.15 * 0.30 + 0.035


def brown_eyes(h, s, v):
    col = s > 0.18
    return np.where(col, 24.0, h), np.where(col, np.clip(s * 1.15, 0, 0.9), s), np.where(col, v * 0.78, v)


def warm_skin(h, s, v):
    m = (((h + 20) % 360) < 75) & (v > 0.45)  # skin only: socks and the like on the same picture stay as they are
    return np.where(m, 22.0 + (((h + 180) % 360 - 180) - 22.0) * 0.5, h), np.where(m, np.clip(s * 1.22 + 0.035, 0, 1), s), np.where(m, v * 0.965, v)


def to(hue, sat=1.0, val=1.0, lo=None, hi=None, min_s=0.12):
    def fn(h, s, v):
        m = (s > min_s) & (v >= 0.45 if lo == 180 else True)
        if lo is not None:
            m &= ((h - lo) % 360) <= ((hi - lo) % 360)
        return np.where(m, hue, h), np.where(m, np.clip(s * sat, 0, 1), s), np.where(m, np.clip(v * val, 0, 1), v)
    return fn


def chain(*fns):
    def fn(h, s, v):
        for f in fns:
            h, s, v = f(h, s, v)
        return h, s, v
    return fn


def dark_to(hue, sat, val):  # a dark navy cloth becomes a bright colour, keeping its folds
    def fn(h, s, v):
        m = (v < 0.45) & (s > 0.05)
        vv = np.clip(v / 0.30, 0, 1.25)
        return np.where(m, hue, h), np.where(m, sat, s), np.where(m, np.clip(val * (0.55 + 0.45 * vv), 0, 1), v)
    return fn


TEAL, PINK = 181.0, 331.0
RULES = {
    "shino": [("Hair", black_hair), ("Face_00", warm_skin), ("Body_00", warm_skin), ("FaceMouth", warm_skin),
              ("Tops", chain(to(PINK, 1.1, 1.0, 180, 260, 0.35), dark_to(TEAL, 0.78, 0.74))), ("Bottoms", dark_to(PINK, 0.76, 0.90)), ("Accessory", to(PINK, 1.0, 1.0))],
    "vivi": [("Hair", black_hair), ("Face_00", warm_skin), ("Body_00", warm_skin), ("FaceMouth", warm_skin), ("EyeIris", brown_eyes),
             ("Onepiece", chain(to(TEAL, 1.6, 0.9, 60, 160), to(PINK, 1.3, 1.0, 0, 50, 0.3))), ("Accessory", to(PINK, 1.0, 1.0, 0, 60))],
}[style]

used_tex = {}
for m in g["materials"]:
    t = m.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    if t is not None:
        used_tex[t["index"]] = None
new_images, new_textures, tex_map = [], [], {}
pics = {}
for ti in sorted(used_tex):
    si = g["textures"][ti]["source"]
    if si not in pics:
        name = g["images"][si].get("name", "")
        im = Image.open(io.BytesIO(image_bytes(si))).convert("RGBA")
        for key, fn in RULES:
            if key in name and "_nml" not in name:
                im = hsv_edit(im, fn)
                break
        if max(im.size) > 1024:
            im.thumbnail((1024, 1024), Image.LANCZOS)
        has_a = np.asarray(im)[..., 3].min() < 250
        buf = io.BytesIO()
        (im if has_a else im.convert("RGB")).save(buf, "WEBP", quality=86, method=5)
        pics[si] = (len(new_images), buf.getvalue(), name)
        new_images.append(buf.getvalue())
    tex_map[ti] = len(new_textures)
    new_textures.append({"sampler": 0, "extensions": {"EXT_texture_webp": {"source": pics[si][0]}}})

# ---------- face shapes: keep only the ones the page uses ----------
vrm = g["extensions"]["VRM"]
WANT = {"blink", "blink_l", "blink_r", "joy", "fun", "a", "o", "sorrow"}
shapes, keep_t = {}, {}
for grp in vrm["blendShapeMaster"]["blendShapeGroups"]:
    nm = grp.get("presetName", "unknown")
    nm = grp["name"].lower() if nm == "unknown" else nm
    if nm in WANT or nm == "surprised":
        for bd in grp.get("binds", []):
            keep_t.setdefault(bd["mesh"], [])
            if bd["index"] not in keep_t[bd["mesh"]]:
                keep_t[bd["mesh"]].append(bd["index"])
        shapes[nm] = [[bd["mesh"], bd["index"], bd["weight"] / 100] for bd in grp.get("binds", [])]

# ---------- geometry: repack, joining pieces that share a material ----------
chunks, views, accs, acc_map = [], [], [], {}


def view(data, target=None):
    off = sum(len(c) for c in chunks)
    chunks.append(data + b"\0" * ((-len(data)) % 4))
    views.append({"buffer": 0, "byteOffset": off, "byteLength": len(data), **({"target": target} if target else {})})
    return len(views) - 1


def put(arr, ctype, typ, target=34962, norm=False, minmax=False):
    a = {"bufferView": view(np.ascontiguousarray(arr).tobytes(), target), "componentType": ctype, "count": len(arr), "type": typ}
    if norm:
        a["normalized"] = True
    if minmax:
        a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
    accs.append(a)
    return len(accs) - 1


def keep_acc(i, target=34962):
    if i not in acc_map:
        a = g["accessors"][i]
        acc_map[i] = put(read_acc(i), a["componentType"], a["type"], target, a.get("normalized", False), a["type"] == "VEC3" and a["componentType"] == 5126)
    return acc_map[i]


mats_used, mat_map = [], {}
n_before = n_after = 0
for mi, mesh in enumerate(g["meshes"]):
    kt = keep_t.get(mi, [])
    groups = {}
    for p in mesh["primitives"]:
        n_before += 1
        key = (p.get("material"), tuple(sorted((k, v) for k, v in p["attributes"].items())), tuple(t["POSITION"] for t in p.get("targets", [])))
        groups.setdefault(key, []).append(p)
    prims = []
    for (mat, attrs, _), ps in groups.items():
        idx = np.concatenate([read_acc(p["indices"]).reshape(-1) for p in ps])
        nv = g["accessors"][ps[0]["attributes"]["POSITION"]]["count"]
        q = {"attributes": {k: keep_acc(v) for k, v in attrs if k not in ("NORMAL", "TANGENT")},
             "indices": put(idx.astype(np.uint32 if nv > 65535 else np.uint16).reshape(-1, 1), 5125 if nv > 65535 else 5123, "SCALAR", 34963)}
        if kt and ps[0].get("targets"):
            q["targets"] = [{"POSITION": keep_acc(ps[0]["targets"][t]["POSITION"])} for t in kt]
        if mat is not None:
            if mat not in mat_map:
                mat_map[mat] = len(mats_used)
                mats_used.append(mat)
            q["material"] = mat_map[mat]
        prims.append(q)
        n_after += 1
    mesh["primitives"] = prims
    mesh.pop("extras", None)
    if kt:
        mesh["weights"] = [0.0] * len(kt)
for nm in shapes:
    shapes[nm] = [[m_, keep_t[m_].index(i_), w_] for m_, i_, w_ in shapes[nm]]
for sk in g.get("skins", []):
    sk["inverseBindMatrices"] = keep_acc(sk["inverseBindMatrices"], None)
materials = []
for mi in mats_used:
    m = g["materials"][mi]
    pbr = {"metallicFactor": 0, "roughnessFactor": 1, "baseColorFactor": m.get("pbrMetallicRoughness", {}).get("baseColorFactor", [1, 1, 1, 1])}
    t = m.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    if t is not None:
        pbr["baseColorTexture"] = {"index": tex_map[t["index"]]}
    nm_ = {"name": m["name"], "pbrMetallicRoughness": pbr, "alphaMode": m.get("alphaMode", "OPAQUE"), "doubleSided": m.get("doubleSided", False), "extensions": {"KHR_materials_unlit": {}}}
    if "alphaCutoff" in m:
        nm_["alphaCutoff"] = m["alphaCutoff"]
    materials.append(nm_)
img_views = [{"bufferView": view(b), "mimeType": "image/webp"} for b in new_images]
hb = {b["bone"]: g["nodes"][b["node"]]["name"] for b in vrm["humanoid"]["humanBones"]}
springs = []
for grp in vrm.get("secondaryAnimation", {}).get("boneGroups", []):
    for bi in grp.get("bones", []):
        springs.append({"bone": g["nodes"][bi]["name"], "kind": (grp.get("comment") or "hair").lower(), "stiff": grp.get("stiffiness", 0.5)})
for n in g["nodes"]:
    n.pop("extras", None)
new = {
    "asset": {"version": "2.0", "generator": "vrm_opt.py", "extras": {"shapes": shapes, "bones": hb, "springs": springs, "source": "VRoid Project sample model, public domain (opengameart.org/content/vroid-studio-cc0-models)"}},
    "scene": g.get("scene", 0), "scenes": g["scenes"], "nodes": g["nodes"], "meshes": g["meshes"], "skins": g.get("skins", []),
    "materials": materials, "textures": new_textures, "images": img_views,
    "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
    "extensionsUsed": ["EXT_texture_webp", "KHR_materials_unlit"], "extensionsRequired": ["EXT_texture_webp"],
    "accessors": accs, "bufferViews": views,
}
bin_ = b"".join(chunks)
new["buffers"] = [{"byteLength": len(bin_)}]
js = json.dumps(new, separators=(",", ":"), ensure_ascii=True).encode()
js += b" " * ((-len(js)) % 4)
total = 12 + 8 + len(js) + 8 + len(bin_)
open(out, "wb").write(struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(bin_), b"BIN\0") + bin_)
print(style, "| pieces", n_before, "->", n_after, "| pictures", len(g.get("images", [])), "->", len(new_images), sum(len(b) for b in new_images) // 1024, "KB | face shapes kept", {k: len(v) for k, v in keep_t.items()}, "| springs", len(springs), "| file", len(raw) // 1024, "->", total // 1024, "KB")
