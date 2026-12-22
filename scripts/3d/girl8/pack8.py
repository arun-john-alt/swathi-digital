"""Pictures and file: the approved drawing cleaned into a face layer and a hair layer, her cloth, her eyes; then one
.glb with the skeleton. Usage: pack.py out_dir model_name eyes_name"""
import io
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../build")
import glb

W = os.path.dirname(os.path.abspath(__file__))
OUT, MODEL, EYES = sys.argv[1:4]
im = cv2.imread(os.path.dirname(W) + "/girl-churidar-full.png")[..., ::-1].astype(np.float32)
H_, W_ = im.shape[:2]
hair2d = cv2.imread(W + "/../build/m-hair.png", 0) > 0
yy, xx = np.mgrid[0:H_, 0:W_].astype(np.float32)
X, Y = (xx - 911) / 2066, (2184 - yy) / 2066


def fill(img, ok):
    """spread the good pixels smoothly over the rest, coarse to fine: no streaks, no hard edges"""
    if min(ok.shape) <= 4:
        return np.where(ok[..., None], img, (img * ok[..., None]).sum((0, 1)) / max(ok.sum(), 1))
    k = ok.astype(np.float32)
    a = cv2.resize(cv2.GaussianBlur(img * k[..., None], (5, 5), 0), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    b = cv2.resize(cv2.GaussianBlur(k, (5, 5), 0), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    lo = fill(a / np.maximum(b, 1e-6)[..., None], b > 0.08)
    up = cv2.GaussianBlur(cv2.resize(lo.astype(np.float32), (ok.shape[1], ok.shape[0]), interpolation=cv2.INTER_LINEAR), (5, 5), 0)
    return np.where(ok[..., None], img, up)


def feather(img, filled, ok, px):
    a = np.clip(cv2.distanceTransform(ok.astype(np.uint8), cv2.DIST_L2, 5) / px, 0, 1)[..., None]
    soft = cv2.GaussianBlur(filled, (0, 0), px)
    return filled * a + soft * (1 - a)


# ---------------- face layer: everything that is skin or a feature; hair and its thin strands are taken out
r, g, b = im[..., 0], im[..., 1], im[..., 2]
face = (np.abs(X) / 0.159) ** 2.25 + (np.abs(Y - 0.73) / np.where(Y < 0.73, 0.143, 0.225)) ** 2.25 < 0.925 ** 2.25
box = np.zeros((H_, W_), bool)
box[496:596, 622:822] = box[496:596, 1002:1202] = True
box[505:566, 892:932] = True
box[590:760, 612:1212] = True
box[760:900, 700:1120] = True
darkish = (r < 205) & ~box
hairish = cv2.dilate((darkish | hair2d).astype(np.uint8), np.ones((17, 17), np.uint8)) > 0
hairish &= ~(box & ~(cv2.dilate(hair2d.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0))
okf = face & ~hairish
skinpix = (r > 200) & (r - b > 55) & (g > 110)
ear = cv2.erode((skinpix & (np.abs(X) > 0.156) & (yy > 640) & (yy < 850)).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
ok = okf | ear
SX0, SX1, SY0, SY1 = 470, 1352, 150, 1010
s = slice(SY0, SY1), slice(SX0, SX1)
full = fill(im[s], ok[s])
skin = np.where(box[s][..., None] & ok[s][..., None], full, feather(im[s], full, ok[s], 7))

# ---------------- strands: fine soft streaks running down; the page tints and shines each lock with them
rs = np.random.default_rng(5); streak = np.zeros((822, 578), np.float32)
for sx, sy, a in ((1.6, 80, 0.26), (3.6, 130, 0.70), (10.0, 170, 0.75)):
    q = cv2.GaussianBlur(rs.normal(size=(822 + 600, 578 + 80)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy)[300:-300, 40:-40]; streak += a * q / q.std()
streak = np.clip(0.5 + 0.16 * streak / streak.std(), 0, 1); hair = np.repeat(streak[..., None] * 255, 3, 2)

# ---------------- kurta cloth, drawn from its real shape so every border sits where the shape puts it
import importlib.util, contextlib
sp = importlib.util.spec_from_file_location("P", W + "/torso.py"); P = importlib.util.module_from_spec(sp); sp.loader.exec_module(P)
KW, KH = 1024, 560
u, v = (np.arange(KW) + 0.5) / KW, (np.arange(KH) + 0.5) / KH
y = 0.166 + 0.390 * v
R = np.array([P.torso(a, -np.pi / 2 + 2 * np.pi * u) for a in y])
sc = P.scoop(R[..., 0], R[..., 1], R[..., 2])
teal, pink, skc = np.array([24, 146, 147.0]), np.array([208, 40, 110.0]), np.array([238, 168, 122.0])
yv = y[:, None] * np.ones(KW)


def st(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return (t * t * (3 - 2 * t))[..., None]


tex = np.ones((KH, KW, 3)) * teal
tex *= (1 + 0.018 * np.sign(np.sin(np.arange(KW) * 2.2))[None, :, None] * np.sign(np.sin(np.arange(KH) * 2.2))[:, None, None])  # a hint of weave
t_ = -np.pi / 2 + 2 * np.pi * u
side = np.abs(np.abs(np.cos(t_)) - 1) < 0.0005
line = (np.abs(np.abs(np.cos(t_)) - 0.955) < 0.006)[None] & (yv < 0.33) & ((np.arange(KH)[:, None] // 3) % 2 == 0)
tex = np.where((side[None] & (yv < 0.33))[..., None], tex * 0.80, tex)
tex = tex * (0.88 + 0.09 * st(0.22, 0.42, yv))
band = 1 - st(0.1865, 0.1880, yv)
tex = tex * (1 - band) + pink * band
hem = (np.abs(yv - 0.1845) < 0.0006) & ((np.arange(KW)[None] // 4) % 2 == 0)
tex = np.where(hem[..., None], tex * 0.78, tex)
nb = st(-0.175, -0.155, sc)
tex = tex * (1 - nb) + pink * nb
sk = st(-0.012, 0.012, sc)
tex = tex * (1 - sk) + skc * sk

# ---------------- one picture
AW, AH = 1480, 1448
atlas = np.ones((AH, AW, 3)) * np.array([60, 48, 44.0])
atlas[0:860, 0:882] = skin
atlas[0:822, 896:1474] = hair
atlas[880:1440, 0:1024] = tex
atlas[1440:1448, 0:1024] = tex[-1:]
atlas[872:880, 0:1024] = tex[:1]
img = Image.fromarray(np.clip(atlas, 0, 255).astype(np.uint8))
img.save(W + "/atlas.png")
buf = io.BytesIO(); img.save(buf, "WEBP", quality=88, method=6)

# ---------------- where each point finds its colour
d = np.load(os.environ.get("OUTDIR", W) + "/parts.npz", allow_pickle=True)
V, F, N, mat, col, wt, uv, gloss, free = [d[k] for k in ("v", "f", "n", "mat", "col", "w", "uv", "gloss", "free")]
ao = np.load(os.environ.get("OUTDIR", W) + "/ao.npy")
UV = np.zeros((len(V), 2))
names, off = list(d["names"]), d["off"]
q = mat == 0
UV[q] = np.c_[np.clip(911 + 2066 * uv[:, 0] - SX0, 4, 878) / AW, np.clip(2184 - 2066 * uv[:, 1] - SY0, 4, 856) / AH][q]
q = mat == 1
UV[q] = np.c_[896 + 4 + np.clip(uv[:, 0], 0, 1) * 570, 4 + np.clip(uv[:, 1], 0, 1) * 814][q] / [AW, AH]
q = mat == 2
UV[q] = np.c_[uv[:, 0] * 1024, 880 + uv[:, 1] * 560][q] / [AW, AH]
fx = np.c_[free, ao, mat / 3.0, gloss]
bones = [(str(n), str(p) or None, x * 0.96) for n, p, x in zip(d["bn"], d["bp"], d["bx"])]
tot = glb.write_skinned(f"{OUT}/{MODEL}", V * 0.96, UV, F, buf.getvalue(), "image/webp", {"_FX": fx, "_NRM": N * 0.5 + 0.5, "_COL": col}, bones, wt)


def tighten(path):
    """The same numbers in an order that zips far smaller: each point stored as its step from the one before, and all
    first bytes together, then all second bytes. girl3d.js (loosen) puts them back before three.js reads the file."""
    import struct
    raw = bytearray(open(path, "rb").read()); jl = struct.unpack_from("<I", raw, 12)[0]; g = json.loads(raw[20 : 20 + jl]); b0 = 20 + jl + 8; plan = []
    for a in g["accessors"]:
        vw = g["bufferViews"][a["bufferView"]]; size = {5121: 1, 5122: 2, 5123: 2}.get(a["componentType"])
        if not size: continue
        o_, n_ = b0 + vw["byteOffset"], vw["byteLength"]; w_ = 1 if a["type"] == "SCALAR" else n_ // size // a["count"]
        q_ = np.frombuffer(bytes(raw[o_ : o_ + n_]), np.uint16 if size == 2 else np.uint8).reshape(-1, w_); d_ = q_.copy(); d_[1:] = q_[1:] - q_[:-1]
        if size == 2: d_ = (d_ << 1) ^ np.where(d_ >> 15, 0xFFFF, 0).astype(np.uint16)
        raw[o_ : o_ + n_] = d_.T.reshape(-1).view(np.uint8).reshape(-1, size).T.tobytes(); plan.append([vw["byteOffset"], n_, size, w_])
    g["extras"] = {"tight": plan}; js = json.dumps(g, separators=(",", ":")).encode(); js += b" " * ((-len(js)) % 4); rest = bytes(raw[20 + jl :])
    open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, 20 + len(js) + len(rest)) + struct.pack("<I4s", len(js), b"JSON") + js + rest)


tighten(f"{OUT}/{MODEL}")
import gzip
print("on the wire", len(gzip.compress(open(f"{OUT}/{MODEL}", "rb").read(), 6)) // 1024, "KB")

# ---------------- eyes: white, iris and lid as separate layers, so the iris can roll
S = 6
E0, EY0, EW, EHt = 600, 560, 250, 200  # the left eye's patch of the drawing
CX, CY, RI = 600 + 585 / 4, 560 + 480 / 4, 257 / 4
open_ = [(247, 520), (250, 480), (262, 430), (284, 390), (318, 348), (360, 310), (412, 278), (468, 254), (540, 230), (620, 226), (700, 246), (770, 298), (815, 365), (838, 430), (846, 500), (842, 560), (828, 615), (800, 660), (750, 702), (700, 720), (600, 727), (500, 725), (440, 720), (360, 692), (300, 645), (262, 585)]
poly = [(x / 4, y / 4) for x, y in open_]
T = 256
hx = hy = 100.0  # half size of a tile on the drawing, in pixels
atl = np.zeros((2 * T, 4 * T, 4), np.uint8)
info = []
for row, mir in ((0, 1), (1, -1)):
    ec = (CX - 6 if mir > 0 else 1822 - (CX - 6), CY - 6)  # tile centre
    g_ = (np.arange(T) + 0.5) / T * 2 - 1
    gx, gy = np.meshgrid(ec[0] + g_ * hx, ec[1] + g_ * hy)
    def take(a, inter=cv2.INTER_CUBIC):
        return cv2.remap(a.astype(np.float32), gx.astype(np.float32) - 0.5, gy.astype(np.float32) - 0.5, inter, borderMode=cv2.BORDER_REPLICATE)
    rgb = take(im)
    pp = [((E0 + a) if mir > 0 else 1822 - (E0 + a), EY0 + b_) for a, b_ in poly]
    big = Image.new("L", (T * 4, T * 4), 0)
    ImageDraw.Draw(big).polygon([((a - ec[0] + hx) / (2 * hx) * T * 4, (b_ - ec[1] + hy) / (2 * hy) * T * 4) for a, b_ in pp], fill=255)
    op = np.asarray(big.resize((T, T), Image.LANCZOS), np.float32) / 255
    # the iris: measured on this eye (the right one is not an exact mirror)
    warm = (rgb[..., 0] > rgb[..., 2] + 28) & (rgb[..., 0] < 215) & (op > 0.9)
    icx = CX if mir > 0 else 1822 - CX
    if mir < 0:
        ys, xs = np.where(warm); icx = ec[0] + ((np.percentile(xs, 1) + np.percentile(xs, 99)) / 2 / T * 2 - 1) * hx
    icy = CY
    rr = np.hypot(gx - icx, gy - icy)
    lum = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    spot = ((lum > 95) & (sat < 60) & (rr < RI - 6)).astype(np.uint8)
    n, lab, stt, _ = cv2.connectedComponentsWithStats(spot)
    for j in range(1, n):
        if stt[j, 4] < 25: spot[lab == j] = 0
    sd = cv2.dilate(spot, np.ones((13, 13), np.uint8))
    hole = ((sd > 0) | (op < 0.98) | (rr > RI - 2.5)).astype(np.uint8)
    # behind the highlights and past the lids the iris is completed from its own rings of colour
    ring = np.zeros((80, 3)); ang = np.arctan2(gy - icy, gx - icx)
    good = (hole == 0)
    base = np.zeros_like(rgb)
    for k_ in range(3):
        for r0 in range(80):
            m = good & (rr >= r0) & (rr < r0 + 1.5) & (gy > icy - 8)
            ring[r0, k_] = np.median(rgb[..., k_][m]) if m.sum() > 3 else (ring[r0 - 1, k_] if r0 else 5)
        base[..., k_] = np.interp(rr, np.arange(80) + 0.5, cv2.GaussianBlur(ring[:, k_ : k_ + 1], (1, 5), 0)[:, 0])
    shade = np.clip((gy - (icy - RI)) / (1.15 * RI), 0.0, 1)[..., None]  # darker towards the upper lid
    base = base * (0.12 + 0.88 * shade)
    a = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 2.0)[..., None]
    a = np.where(hole[..., None] > 0, 1, np.clip(a * 1.6, 0, 1))
    iris = rgb * (1 - a) + base * a
    ia = np.clip((RI - rr) / 1.2 + 0.5, 0, 1)
    white = (lum > 150) & (sat < 40) & (op > 0.9) & (rr > RI + 1)
    wc = np.percentile(rgb[white], 75, axis=0) if white.sum() > 20 else np.array([240, 236, 238.0])
    top = np.clip((gy - (ec[1] - 62)) / 70, 0, 1)[..., None]
    plate = wc * (0.80 + 0.20 * top)
    # the lid comes down over the whole eye, thick upper lashes included
    blk = ((lum < 62) & (np.abs(gx - icx) < 92) & (gy < icy + 62)).astype(np.uint8)
    n, lab, stt, _ = cv2.connectedComponentsWithStats(np.maximum(cv2.morphologyEx(blk, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)), (op > 0.5).astype(np.uint8)))
    cov = (lab == lab[T // 2, T // 2]).astype(np.uint8)
    cov = cv2.dilate(cv2.morphologyEx(cov, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), np.ones((7, 7), np.uint8))
    # the closed lid: her own skin carried across the eye and every fine lash, so no disc shows and no lash is left over
    near = (np.abs(gx - icx) < 97) & (gy > icy - 92) & (gy < icy + 70)
    dark_ = cv2.dilate((lum < 150).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    red = cv2.dilate(((rgb[..., 0] - rgb[..., 1] > 84) & (gy < icy - 20)).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0  # the painted fold above the open eye
    n, lab, stt, _ = cv2.connectedComponentsWithStats(((dark_ & near) | (red & near) | (cov > 0)).astype(np.uint8)); allc = cv2.dilate((lab == lab[T // 2, T // 2]).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    good_ = (allc == 0) & ~dark_ & ~red & (rgb[..., 0] > 190)
    closed = cv2.GaussianBlur(fill(rgb, good_), (0, 0), 7)
    rim_ = np.minimum(np.minimum(np.arange(T), np.arange(T)[::-1])[None], np.minimum(np.arange(T), np.arange(T)[::-1])[:, None])
    wide_c = cv2.GaussianBlur(allc.astype(np.float32), (0, 0), 3.0) * np.clip((rim_ - 1) / 8, 0, 1)
    lid = np.zeros((T, T), np.float32)
    ys, xs = np.where(cov); bot = np.interp(np.arange(T), *zip(*[(c, np.where(cov[:, c])[0].max()) for c in np.unique(xs)])); tp = np.interp(np.arange(T), *zip(*[(c, np.where(cov[:, c])[0].min()) for c in np.unique(xs)]))
    lid = np.clip((np.arange(T)[:, None] - tp[None]) / np.maximum(bot - tp, 1)[None], 0, 1)
    cova = cv2.GaussianBlur(cov.astype(np.float32), (0, 0), 1.3)
    sp = cv2.GaussianBlur(np.clip((lum - 60) / 150, 0, 1) * (cv2.dilate(spot, np.ones((7, 7), np.uint8)) > 0), (0, 0), 0.8)
    put = lambda c, rgb_, al: atl.__setitem__((slice(row * T, (row + 1) * T), slice(c * T, (c + 1) * T)), np.dstack([np.clip(rgb_, 0, 255), np.clip(al * 255, 0, 255)]).astype(np.uint8))
    put(0, plate, op); put(1, iris, ia); put(2, np.dstack([sp, lid, cova]) * 255, np.ones((T, T))); put(3, closed, np.clip(wide_c, 0, 1))
    lc = np.median(im[int(ec[1] - 92) : int(ec[1] - 82), int(ec[0] - 20) : int(ec[0] + 20)].reshape(-1, 3), 0) / 255
    info.append(dict(c=[round(float((ec[0] - SX0) / AW), 5), round(float((ec[1] - SY0) / AH), 5)], h=[round(hx / AW, 5), round(hy / AH, 5)],
                     iris=[round(float((icx - ec[0]) / (2 * hx) + 0.5), 5), round(float((icy - ec[1]) / (2 * hy) + 0.5), 5), round(RI / (2 * hx), 5)], lid=[round(float(c), 3) for c in lc]))
    # the drawing itself, without the painted eye: just the lashes, so nothing shows double when the iris rolls
Image.fromarray(atl, "RGBA").save(f"{OUT}/{EYES}", quality=92, method=6, exact=True)
Image.fromarray(atl[..., :3]).save(W + "/eyes-debug.png")
print("model", tot // 1024, "KB | picture", len(buf.getvalue()) // 1024, "KB | eyes", os.path.getsize(f"{OUT}/{EYES}") // 1024, "KB | points", len(V), "triangles", len(F))
print("EYES", json.dumps(info))
