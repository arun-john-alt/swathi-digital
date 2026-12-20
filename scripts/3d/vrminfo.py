"""What a VRM file holds: its licence block, bones, face shapes, materials, pictures. Usage: file.vrm [dump.json]"""
import json
import struct
import sys

raw = open(sys.argv[1], "rb").read()
jlen = struct.unpack_from("<I", raw, 12)[0]
g = json.loads(raw[20 : 20 + jlen])
vrm = g.get("extensions", {}).get("VRM", {})
meta = vrm.get("meta", {})
print("meta:", {k: meta.get(k) for k in ("title", "author", "version", "allowedUserName", "violentUssageName", "sexualUssageName", "commercialUssageName", "licenseName", "otherLicenseUrl", "otherPermissionUrl")})
print("spec:", vrm.get("specVersion"), "| nodes", len(g["nodes"]), "meshes", len(g["meshes"]), "materials", len(g["materials"]), "images", len(g.get("images", [])), "skins", len(g.get("skins", [])))
hb = {b["bone"]: g["nodes"][b["node"]]["name"] for b in vrm.get("humanoid", {}).get("humanBones", [])}
print("human bones:", len(hb), {k: hb[k] for k in ("hips", "spine", "chest", "neck", "head", "leftUpperArm", "leftLowerArm", "leftHand", "leftUpperLeg", "leftEye") if k in hb})
rot = [n["name"] for n in g["nodes"] if "rotation" in n and max(abs(c) for c in n["rotation"][:3]) > 1e-4]
print("nodes with a rest rotation:", len(rot), rot[:6])
print("face shapes:", [(b["name"], b.get("presetName")) for b in vrm.get("blendShapeMaster", {}).get("blendShapeGroups", [])])
for m in g["meshes"]:
    tg = m["primitives"][0].get("targets", [])
    print(" mesh", m["name"], "prims", len(m["primitives"]), "targets", len(tg), "verts", [g["accessors"][p["attributes"]["POSITION"]]["count"] for p in m["primitives"]])
print("materials:", [(m["name"], m.get("alphaMode", "OPAQUE"), list(m.get("extensions", {}).keys())) for m in g["materials"]])
bin0 = 20 + jlen + 8
for i, im in enumerate(g.get("images", [])):
    v = g["bufferViews"][im["bufferView"]]
    d = raw[bin0 + v.get("byteOffset", 0) : bin0 + v.get("byteOffset", 0) + 32]
    w = h = None
    if d[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", d[16:24])
    print(" image", i, im.get("name"), im.get("mimeType"), v["byteLength"] // 1024, "KB", w, h)
sb = vrm.get("secondaryAnimation", {})
print("spring groups:", [(s.get("comment"), len(s.get("bones", [])), s.get("stiffiness"), s.get("dragForce")) for s in sb.get("boneGroups", [])])
pos = g["accessors"]
mn = [min(pos[p["attributes"]["POSITION"]]["min"][k] for m in g["meshes"] for p in m["primitives"]) for k in range(3)]
mx = [max(pos[p["attributes"]["POSITION"]]["max"][k] for m in g["meshes"] for p in m["primitives"]) for k in range(3)]
print("box", [round(v, 3) for v in mn], [round(v, 3) for v in mx])
if len(sys.argv) > 2:
    json.dump(g, open(sys.argv[2], "w"), indent=1)
