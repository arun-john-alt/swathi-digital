"""The character with a skeleton (owner, 20 Dec 2026: "now that we have Blender ... 100 times better").
Takes the baked mesh (rigbase.py: claws cut out, hair loops pressed in), puts the hand Blender modelled
(bl_hand.py -> hand.npz) at each wrist, and gives every vertex its bones: head, chest, hips, two-part arms with
hands, legs, three chains of hair and the two earrings. The page (girl3d.js) moves the bones.
Bones have no rotation of their own at rest, so a turn about x, y or z means the same for every bone.
Usage: dir out.glb [texture quality]"""
import io
import json
import sys

import numpy as np
from PIL import Image

from rigbase import *

out = sys.argv[2]
q = int(sys.argv[3]) if len(sys.argv) > 3 else 84


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mp(t):  # box position 0..1 -> model units
    return lo + np.array(t, float) * size


x, y, z = Tw[:, 0], Tw[:, 1], Tw[:, 2]
Pw = lo + Tw * size
body = ~hairv & ~goldv

# ---------- bones ----------
BONES = []  # name, parent, position (model units)


def bone(name, parent, pos):
    BONES.append((name, parent, np.array(pos, float)))
    return len(BONES) - 1


B = {}
B["root"] = bone("root", None, mp((0.5, 0.0, 0.52)))
B["hips"] = bone("hips", "root", mp((0.5, 0.16, 0.52)))
B["chest"] = bone("chest", "hips", mp((0.5, 0.33, 0.52)))
B["head"] = bone("head", "chest", mp((0.5, 0.515, 0.57)))
arms = {}
for side, sx in (("L", 0.36), ("R", 0.64)):
    wrist = hands[side]["wrist"]
    ring = hands[side]["ring"]
    hands[side]["ring"] = ring[body[ring] & (np.linalg.norm(Pw[ring] - wrist, axis=1) < 0.035)]  # the cuff only
    near = body & (np.abs(x - sx) < 0.05) & (np.abs(y - 0.455) < 0.03) & (z > 0.4)
    sh = mp((sx, 0.455, 0.5))
    sh[2] = np.median(Pw[near][:, 2]) if near.any() else wrist[2]
    el = sh + (wrist - sh) * 0.5
    arms[side] = (sh, el, wrist)
    B["arm" + side] = bone("arm" + side, "chest", sh)
    B["fore" + side] = bone("fore" + side, "arm" + side, el)
    B["hand" + side] = bone("hand" + side, "fore" + side, wrist)
for side, sx in (("L", 0.42), ("R", 0.58)):
    B["leg" + side] = bone("leg" + side, "hips", mp((sx, 0.15, 0.57)))
for side, sx in (("L", 0.17), ("R", 0.83)):
    B["hair" + side + "1"] = bone("hair" + side + "1", "chest", mp((sx + (0.5 - sx) * 0.25, 0.64, 0.5)))
    B["hair" + side + "2"] = bone("hair" + side + "2", "hair" + side + "1", mp((sx - (0.5 - sx) * 0.15, 0.40, 0.48)))
B["hairB1"] = bone("hairB1", "chest", mp((0.5, 0.62, 0.12)))
B["hairB2"] = bone("hairB2", "hairB1", mp((0.5, 0.38, 0.08)))
for side in "LR":
    g = goldv & ((x < 0.5) if side == "L" else (x > 0.5))
    top = Pw[g][Pw[g][:, 1] > Pw[g][:, 1].max() - 0.006].mean(0)
    B["ear" + side] = bone("ear" + side, "head", top)
nb = len(BONES)
W = np.zeros((nw, nb))

# ---------- weights: the body ----------
head_w = ss(0.495, 0.535, y)
arm_w = {}
for side in "LR":
    sh, el, wr = arms[side]
    geo = geodesic(hands[side]["ring"], body)
    axis = wr - sh
    L = np.linalg.norm(axis)
    axis /= L
    t = ((Pw - sh) @ axis) / L
    foot = sh + np.clip(t, -0.15, 1.04)[:, None] * L * axis
    perp = np.linalg.norm(Pw - foot, axis=1)
    a = (1 - ss(0.044, 0.064, perp)) * (geo < 0.29) * ss(-0.04, 0.18, t) * (t < 1.06)
    a = np.where(body, a, 0)
    fore = ss(0.40, 0.60, t)
    arm_w[side] = a
    W[:, B["arm" + side]] = a * (1 - fore)
    W[:, B["fore" + side]] = a * fore
tealv = vertex_share(teal_b & keep) > 0.5
legmask = body & (y < 0.155) & (z > 0.43) & (np.abs(x - 0.5) < 0.19) & (tealv | (y < 0.045))
leg = np.where(legmask, ss(0.155, 0.105, y), 0)
W[:, B["legL"]] = leg * ss(0.52, 0.48, x)
W[:, B["legR"]] = leg * ss(0.48, 0.52, x)
rest = np.clip(1 - W.sum(1), 0, 1) * body
W[:, B["head"]] += rest * head_w
up = ss(0.22, 0.36, y)
W[:, B["chest"]] += rest * (1 - head_w) * up
W[:, B["hips"]] += rest * (1 - head_w) * (1 - up) * ss(0.02, 0.06, y)
W[:, B["root"]] += rest * (1 - head_w) * (1 - up) * (1 - ss(0.02, 0.06, y))

# ---------- weights: hair and earrings ----------
loose = ss(0.60, 0.45, y)  # round her face the hair goes with her head; below the chin it lies on her body
# (the hair bones hang from her chest: hair that turned with her head cut through her clothes)
low = ss(0.42, 0.28, y)
back = ss(0.42, 0.26, z) * (1 - ss(0.24, 0.36, np.abs(x - 0.5)))
left = ss(0.58, 0.42, x)
h = hairv.astype(float)
W[:, B["head"]] += h * (1 - loose)
W[:, B["hairB1"]] += h * loose * back * (1 - low)
W[:, B["hairB2"]] += h * loose * back * low
for side, share in (("L", left), ("R", 1 - left)):
    W[:, B["hair" + side + "1"]] += h * loose * (1 - back) * share * (1 - low)
    W[:, B["hair" + side + "2"]] += h * loose * (1 - back) * share * low
for side in "LR":
    g = goldv & ((x < 0.5) if side == "L" else (x > 0.5))
    hang = ss(BONES[B["ear" + side]][2][1] + 0.002, BONES[B["ear" + side]][2][1] - 0.008, Pw[:, 1])
    W[:, B["ear" + side]] += g * hang
    W[:, B["head"]] += g * (1 - hang)
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
# soften every border a little, so nothing tears where two bones meet; earrings stay rigid
for k in range(nb):
    W[:, k] = smooth(W[:, k], 3, fixed=goldv)
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
free = np.where(hairv, np.clip((0.66 - y) / 0.44, 0, 1) ** 1.3, 0.0)
free = smooth(free, 10) * hairv

# ---------- the hands Blender made ----------
hand = np.load(f"{d}/hand.npz")
HS = 1.12
LIGHT = np.array([-0.35, 0.55, 0.76])
LIGHT /= np.linalg.norm(LIGHT)
hv, ht = hand["v"], hand["t"]
# how hollow the surface is at each vertex (between the fingers), from its neighbours
hn = hand["n"]
acc, cnt = np.zeros(len(hv)), np.zeros(len(hv))
for a_, b_ in ((0, 1), (1, 2), (2, 0)):
    i, j = ht[:, a_], ht[:, b_]
    e = hv[j] - hv[i]
    ln = np.linalg.norm(e, axis=1) + 1e-9
    np.add.at(acc, i, (e * hn[i]).sum(1) / ln)
    np.add.at(cnt, i, 1)
    np.add.at(acc, j, (-e * hn[j]).sum(1) / ln)
    np.add.at(cnt, j, 1)
hollow = np.clip(acc / np.maximum(cnt, 1), 0, 1)
newP, newT, newShade, newW = [], [], [], []
base = len(P)
for side in "LR":
    sh, el, wr = arms[side]
    s = -1.0 if side == "L" else 1.0
    down = (wr - sh) / np.linalg.norm(wr - sh)
    down = down * 0.6 + np.array([0, -1.0, 0.05]) * 0.4  # hands hang a little straighter than the sleeve
    down /= np.linalg.norm(down)
    yc = -down
    # at rest the thumb points forward and the back of the hand outward, as a hanging arm's does (owner, 20 Dec
    # 2026: with the thumb pointing in at her body it ended up underneath when she lifted her arm). The page
    # turns the wrist as the arm rises, so the thumb is on top when she shows a scene.
    zc = np.array([s, 0, 0.0]) - yc * yc[0] * s
    zc /= np.linalg.norm(zc)
    xc = np.cross(yc, zc)
    v = hv * [s, 1, 1] * HS  # the thumb is modelled on -x; mirrored for the other hand
    n = hn * [s, 1, 1]
    R = np.array([xc, yc, zc])  # rows: where the hand's own x, y, z point
    pos = wr + down * 0.004 + v @ R
    nrm = n @ R
    lit = np.clip(nrm @ LIGHT, 0, 1)
    shade = (0.50 + 0.50 * lit ** 0.8) * (1 - 0.55 * np.clip(hollow * 2.2, 0, 1))
    shade *= 0.70 + 0.30 * ss(0.002, -0.016, hv[:, 1])  # the cuff shades the wrist
    tri = ht if s > 0 else ht[:, ::-1]
    newT.append(tri + base + sum(len(p_) for p_ in newP))
    newP.append(pos)
    newShade.append(np.clip(shade, 0.25, 1))
    w = np.zeros((len(v), nb))
    w[:, B["hand" + side]] = 1
    newW.append(w)
newP, newT, newShade, newW = np.concatenate(newP), np.concatenate(newT), np.concatenate(newShade), np.concatenate(newW)

# ---------- write ----------
allP = np.concatenate([P, newP])
allUV = np.concatenate([UV, np.full((len(newP), 2), 0.5)])
allT = np.concatenate([TRI[keep], newT])
allW = np.concatenate([W[wid], newW])
fx = np.zeros((len(allP), 3))
fx[: len(P), 0] = free[wid]
fx[len(P) :, 1] = newShade
used = np.zeros(len(allP), bool)
used[allT] = True
remap = np.cumsum(used) - 1
buf = io.BytesIO()
Image.open(f"{d}/baked.png").convert("RGB").save(buf, "WEBP", quality=q, method=6)
total = glb.write_skinned(out, allP[used], allUV[used], remap[allT], buf.getvalue(), "image/webp", {"_FX": fx[used]}, BONES, allW[used])
print("bones", nb, "| verts", int(used.sum()), "tris", len(allT), "| wrote", out, total // 1024, "KB")
for side in "LR":
    print(" arm", side, "verts", int((arm_w[side] > 0.5).sum()), "shoulder", ((arms[side][0] - lo) / size).round(3), "wrist", ((arms[side][2] - lo) / size).round(3))
print(" legs", int((leg > 0.5).sum()), "| hair loose", int((hairv & (loose > 0.5)).sum()), "| most bones on one vertex", int((W > 0.02).sum(1).max()))
json.dump({b[0]: b[2].round(5).tolist() for b in BONES}, open(f"{d}/bones.json", "w"), indent=1)
# pictures of who moves what, to look at
picture(f"{d}/dg-w-arms.jpg", np.clip(W[:, B["armL"]] + W[:, B["foreL"]] + W[:, B["armR"]] + W[:, B["foreR"]], 0, 1), "front", 0.1, 0.6)
picture(f"{d}/dg-w-head.jpg", W[:, B["head"]], "side", 0.0, 1.0)
picture(f"{d}/dg-w-hair.jpg", np.stack([255 * (W[:, B["hairL1"]] + W[:, B["hairL2"]]), 255 * (W[:, B["hairB1"]] + W[:, B["hairB2"]]), 255 * (W[:, B["hairR1"]] + W[:, B["hairR2"]])], 1), "front", 0.0, 1.0)
