"""Read and write the one-mesh GLB the generator makes (numpy only)."""
import io
import json
import struct

import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def read(path):
    raw = open(path, "rb").read()
    jlen = struct.unpack_from("<I", raw, 12)[0]
    g = json.loads(raw[20 : 20 + jlen])
    b0 = 20 + jlen + 8
    blob = raw[b0 : b0 + struct.unpack_from("<I", raw, 20 + jlen)[0]]

    def acc(i):
        a = g["accessors"][i]
        v = g["bufferViews"][a["bufferView"]]
        off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        n = NC[a["type"]]
        dt = CT[a["componentType"]]
        stride = v.get("byteStride")
        if stride and stride != n * np.dtype(dt).itemsize:
            raise SystemExit("interleaved buffer: not handled")
        arr = np.frombuffer(blob, dt, a["count"] * n, off).reshape(a["count"], n).copy()
        if a.get("normalized"):
            arr = arr.astype(np.float32) / np.iinfo(dt).max
        return arr

    prim = g["meshes"][0]["primitives"][0]
    out = {"gltf": g, "prim": prim, "pos": acc(prim["attributes"]["POSITION"]).astype(np.float64), "uv": acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float64), "idx": acc(prim["indices"]).reshape(-1, 3).astype(np.int64)}
    # the colour picture: the one the material names (a file may carry others, such as a roughness map)
    tex = g["materials"][prim.get("material", 0)].get("pbrMetallicRoughness", {}).get("baseColorTexture", {}).get("index", 0)
    img = g["images"][g["textures"][tex].get("source", 0)]
    if "bufferView" in img:
        iv = g["bufferViews"][img["bufferView"]]
        out["image"] = blob[iv.get("byteOffset", 0) : iv.get("byteOffset", 0) + iv["byteLength"]]
    else:  # stored in the file's text part
        import base64
        out["image"] = base64.b64decode(img["uri"].split(",", 1)[1])
    out["image_mime"] = img.get("mimeType") or ("image/png" if out["image"][:4] == b"\x89PNG" else "image/jpeg")
    # world matrix of the mesh node (parents first)
    nodes = g["nodes"]
    parent = {c: i for i, n in enumerate(nodes) for c in n.get("children", [])}
    mi = next(i for i, n in enumerate(nodes) if "mesh" in n)

    def local(n):
        if "matrix" in n:
            return np.array(n["matrix"], float).reshape(4, 4).T
        m = np.eye(4)
        if "rotation" in n:
            x, y, z, w = n["rotation"]
            m[:3, :3] = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
        if "scale" in n:
            m[:3, :3] = m[:3, :3] * np.array(n["scale"], float)
        if "translation" in n:
            m[:3, 3] = n["translation"]
        return m

    m = np.eye(4)
    i = mi
    while i is not None:
        m = local(nodes[i]) @ m
        i = parent.get(i)
    out["world"] = m
    return out


def write(path, pos, uv, idx, image, mime, extra=None):
    """One mesh, one node with no transform, one unlit-ready material. extra: {name: float array (n, k)}."""
    chunks, views, accs = [], [], []

    def add(data, target=None):
        off = sum(len(c) for c in chunks)
        pad = (-len(data)) % 4
        chunks.append(data + b"\0" * pad)
        v = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
        if target:
            v["target"] = target
        views.append(v)
        return len(views) - 1

    def accessor(arr, ctype, typ, target, minmax=False):
        a = {"bufferView": add(arr.tobytes(), target), "componentType": ctype, "count": len(arr), "type": typ}
        if minmax:
            a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
        accs.append(a)
        return len(accs) - 1

    # positions stay full floats; texture coordinates fit 16 bits and the 0..1 extras fit 8 (padded to 4 per
    # vertex, as the format wants every vertex entry to start on a 4-byte boundary). About 200 KB less.
    attrs = {"POSITION": accessor(pos.astype(np.float32), 5126, "VEC3", 34962, True)}
    attrs["TEXCOORD_0"] = accessor(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), 5123, "VEC2", 34962)
    accs[-1]["normalized"] = True
    for k, v in (extra or {}).items():
        v = np.asarray(v, np.float32).reshape(len(pos), -1)
        v4 = np.zeros((len(pos), 4), np.uint8)
        v4[:, : v.shape[1]] = np.round(np.clip(v, 0, 1) * 255)
        attrs[k] = accessor(v4, 5121, "VEC4", 34962)
        accs[-1]["normalized"] = True
    big = len(pos) > 65535
    ind = accessor(idx.reshape(-1, 1).astype(np.uint32 if big else np.uint16), 5125 if big else 5123, "SCALAR", 34963)
    iv = add(image)
    g = {
        "asset": {"version": "2.0"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "girl"}],
        "meshes": [{"primitives": [{"attributes": attrs, "indices": ind, "material": 0}]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 1}}],
        "textures": [{"source": 0, "sampler": 0, "extensions": {"EXT_texture_webp": {"source": 0}}} if mime == "image/webp" else {"source": 0, "sampler": 0}],
        "extensionsUsed": ["KHR_mesh_quantization"] + (["EXT_texture_webp"] if mime == "image/webp" else []),
        "extensionsRequired": ["KHR_mesh_quantization"] + (["EXT_texture_webp"] if mime == "image/webp" else []),
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "images": [{"bufferView": iv, "mimeType": mime}],
        "accessors": accs,
        "bufferViews": views,
    }
    blob = b"".join(chunks)
    g["buffers"] = [{"byteLength": len(blob)}]
    js = json.dumps(g, separators=(",", ":")).encode()
    js += b" " * ((-len(js)) % 4)
    total = 12 + 8 + len(js) + 8 + len(blob)
    open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    return total


def write_skinned(path, pos, uv, idx, image, mime, extra, bones, weights):
    """As write(), with a skeleton. bones: [(name, parent name or None, position)], parents first; weights: (n, bones).
    Every bone is a plain node with a position and no rotation; each vertex keeps its four strongest bones."""
    chunks, views, accs = [], [], []

    def add(data, target=None):
        off = sum(len(c) for c in chunks)
        pad = (-len(data)) % 4
        chunks.append(data + b"\0" * pad)
        v = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
        if target:
            v["target"] = target
        views.append(v)
        return len(views) - 1

    def accessor(arr, ctype, typ, target, minmax=False):
        a = {"bufferView": add(arr.tobytes(), target), "componentType": ctype, "count": len(arr), "type": typ}
        if minmax:
            a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
        accs.append(a)
        return len(accs) - 1

    # positions stay full floats; texture coordinates fit 16 bits and the 0..1 extras fit 8 (padded to 4 per
    # vertex, as the format wants every vertex entry to start on a 4-byte boundary). About 200 KB less.
    p16 = np.zeros((len(pos), 4), np.int16)
    p16[:, :3] = np.round(np.clip(pos, -1, 1) * 32767)
    views.append({"buffer": 0, "byteOffset": sum(len(c) for c in chunks), "byteLength": p16.nbytes, "byteStride": 8, "target": 34962})
    chunks.append(p16.tobytes())
    accs.append({"bufferView": len(views) - 1, "componentType": 5122, "normalized": True, "count": len(pos), "type": "VEC3", "min": p16[:, :3].min(0).tolist(), "max": p16[:, :3].max(0).tolist()})
    attrs = {"POSITION": len(accs) - 1}
    attrs["TEXCOORD_0"] = accessor(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), 5123, "VEC2", 34962)
    accs[-1]["normalized"] = True
    for k, v in (extra or {}).items():
        v = np.asarray(v, np.float32).reshape(len(pos), -1)
        v4 = np.zeros((len(pos), 4), np.uint8)
        v4[:, : v.shape[1]] = np.round(np.clip(v, 0, 1) * 255)
        attrs[k] = accessor(v4, 5121, "VEC4", 34962)
        accs[-1]["normalized"] = True
    top = np.argsort(-weights, axis=1)[:, :4]
    w4 = np.take_along_axis(weights, top, 1)
    w4 = w4 / w4.sum(1, keepdims=True)
    w8 = np.floor(w4 * 255).astype(np.int32)
    w8[:, 0] += 255 - w8.sum(1)  # so every vertex adds up to exactly 255
    top = np.where(w8 > 0, top, 0)
    attrs["JOINTS_0"] = accessor(top.astype(np.uint8), 5121, "VEC4", 34962)
    attrs["WEIGHTS_0"] = accessor(w8.astype(np.uint8), 5121, "VEC4", 34962)
    accs[-1]["normalized"] = True
    names = [b[0] for b in bones]
    world = {b[0]: np.asarray(b[2], float) for b in bones}
    inv = np.tile(np.eye(4, dtype=np.float32), (len(bones), 1, 1))
    for i, b in enumerate(bones):
        inv[i, 3, :3] = -world[b[0]]  # stored column by column: the last row here is the translation column
    accs.append({"bufferView": add(inv.tobytes()), "componentType": 5126, "count": len(bones), "type": "MAT4"})
    ibm = len(accs) - 1
    big = len(pos) > 65535
    ind = accessor(idx.reshape(-1, 1).astype(np.uint32 if big else np.uint16), 5125 if big else 5123, "SCALAR", 34963)
    iv = add(image)
    g = {
        "asset": {"version": "2.0"},
        "scene": 0,
        "scenes": [{"nodes": [0, 1]}],
        "nodes": [{"mesh": 0, "name": "girl", "skin": 0}] + [
            {"name": b[0], "translation": (world[b[0]] - (world[b[1]] if b[1] else 0)).tolist(), **({"children": [1 + names.index(c[0]) for c in bones if c[1] == b[0]]} if any(c[1] == b[0] for c in bones) else {})}
            for b in bones
        ],
        "skins": [{"joints": list(range(1, len(bones) + 1)), "inverseBindMatrices": ibm, "skeleton": 1}],
        "meshes": [{"primitives": [{"attributes": attrs, "indices": ind, "material": 0}]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 1}}],
        "textures": [{"source": 0, "sampler": 0, "extensions": {"EXT_texture_webp": {"source": 0}}} if mime == "image/webp" else {"source": 0, "sampler": 0}],
        "extensionsUsed": ["KHR_mesh_quantization"] + (["EXT_texture_webp"] if mime == "image/webp" else []),
        "extensionsRequired": ["KHR_mesh_quantization"] + (["EXT_texture_webp"] if mime == "image/webp" else []),
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "images": [{"bufferView": iv, "mimeType": mime}],
        "accessors": accs,
        "bufferViews": views,
    }
    blob = b"".join(chunks)
    g["buffers"] = [{"byteLength": len(blob)}]
    js = json.dumps(g, separators=(",", ":")).encode()
    js += b" " * ((-len(js)) % 4)
    total = 12 + 8 + len(js) + 8 + len(blob)
    open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    return total




def weld(pos, tol=1e-5):
    """Seam-split vertices share a position: returns (welded index per vertex, count)."""
    key = np.round(pos / tol).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    return inv.reshape(-1), int(inv.max()) + 1
