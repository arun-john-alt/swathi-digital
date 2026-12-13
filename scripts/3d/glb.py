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
    iv = g["bufferViews"][g["images"][0]["bufferView"]]
    out["image"] = blob[iv.get("byteOffset", 0) : iv.get("byteOffset", 0) + iv["byteLength"]]
    out["image_mime"] = g["images"][0].get("mimeType")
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


def weld(pos, tol=1e-5):
    """Seam-split vertices share a position: returns (welded index per vertex, count)."""
    key = np.round(pos / tol).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    return inv.reshape(-1), int(inv.max()) + 1
