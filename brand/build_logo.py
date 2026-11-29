"""Swathi Digital logo (approved by the owner, 30 Nov 2026): "swathi" in Archivo Black with the dot of the i as a
small tile hanging on a thread, a few degrees into its swing; DIGITAL in Archivo semi-bold underneath, spaced to the
same width. The letters are outlined from the site's own fonts, so the logo needs no font and the tile sits exactly
over the i's stem.

Run from the repo root after `npm ci`:  python brand/build_logo.py
Writes public/brand/*.svg (the logo files to hand out), public/favicon.svg and data/logo.js (used by Logo.jsx).
Needs: pip install fonttools brotli"""
import json
import re
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
NM = ROOT / "node_modules/@fontsource"
OUT = ROOT / "public/brand"
OUT.mkdir(parents=True, exist_ok=True)
BLACK = TTFont(NM / "archivo-black/files/archivo-black-latin-400-normal.woff2")
SEMI = TTFont(NM / "archivo/files/archivo-latin-600-normal.woff2")


def run(font, text, size, track_em, x0=0.0, baseline=0.0):
    """Outline a string; returns (path d, advance width, per-char boxes)."""
    upm = font["head"].unitsPerEm
    cmap = font.getBestCmap()
    gs = font.getGlyphSet()
    k = size / upm
    x = x0
    parts, boxes = [], []
    for ch in text:
        name = cmap[ord(ch)]
        g = gs[name]
        pen = SVGPathPen(gs)
        # font units are y-up; SVG is y-down
        g.draw(TransformPen(pen, (k, 0, 0, -k, x, baseline)))
        parts.append(pen.getCommands())
        bp = BoundsPen(gs)
        g.draw(bp)
        if bp.bounds:
            xmin, ymin, xmax, ymax = bp.bounds
            boxes.append({"ch": ch, "x0": x + xmin * k, "x1": x + xmax * k, "top": baseline - ymax * k, "bottom": baseline - ymin * k})
        else:
            boxes.append({"ch": ch})
        x += g.width * k + track_em * size
    return " ".join(parts), x - x0 - track_em * size, boxes


FS = 100  # wordmark size: the box is in these units
word_d, word_w, boxes = run(BLACK, "swath\u0131", FS, -0.035)
i_box = boxes[-1]
h_box = boxes[4]
x_height_top = i_box["top"]
stem_cx = (i_box["x0"] + i_box["x1"]) / 2
stem_w = i_box["x1"] - i_box["x0"]

# DIGITAL: semi-bold caps, tracked out so it spans exactly the width of "swathi".
cap = 45
raw_d, raw_w, _ = run(SEMI, "DIGITAL", cap, 0)
n = len("DIGITAL") - 1
track = (word_w - raw_w) / n / cap
dig_d, dig_w, dig_boxes = run(SEMI, "DIGITAL", cap, track, 0, 0)
dig_top = min(b["top"] for b in dig_boxes if "top" in b)

geo = {
    "word_w": round(word_w, 2),
    "ascender_top": round(h_box["top"], 2),
    "x_height_top": round(x_height_top, 2),
    "stem_cx": round(stem_cx, 2),
    "stem_w": round(stem_w, 2),
    "digital_track_em": round(track, 4),
    "digital_cap_top": round(dig_top, 2),
}
print(json.dumps(geo, indent=1))

# ---- The dot: a small rounded tile on a thread, at rest a few degrees into its swing. ----
GAP = 7.5                      # between the tile and the top of the i, like a normal i's dot
TILE = round(stem_w * 1.12, 2)  # a touch wider than the stem, so it reads as a weight, not a dot
THREAD = 26
REST = -9                      # degrees: the still logo already hints at the swing
tile_top = x_height_top - GAP - TILE
pivot_y = tile_top - THREAD
L_rx = TILE * 0.27

# DIGITAL sits under the word, its cap tops 20 units below the baseline.
dig_shift = 20 - dig_top
dig_d, _, _ = run(SEMI, "DIGITAL", cap, track, 0, dig_shift)
bottom = dig_shift


def dot_group(tile_fill, thread_col, cls=""):
    return (
        f'<g class="dot {cls}" transform="rotate({REST} {stem_cx:.2f} {pivot_y:.2f})">'
        f'<line x1="{stem_cx:.2f}" y1="{pivot_y:.2f}" x2="{stem_cx:.2f}" y2="{tile_top:.2f}" stroke="{thread_col}" stroke-width="2.2" stroke-linecap="round"/>'
        f'<rect x="{stem_cx - TILE / 2:.2f}" y="{tile_top:.2f}" width="{TILE}" height="{TILE}" rx="{L_rx:.2f}" fill="{tile_fill}"/></g>'
    )


PAD = 26
VB = f"{-PAD} {pivot_y - PAD:.1f} {word_w + 2 * PAD:.1f} {bottom - pivot_y + 2 * PAD:.1f}"
GROUNDS = {
    # name: (ground, word, dot tile, thread, DIGITAL)
    "on-deep": ("#241008", "#fff8f1", "#ff6a2b", "#fff8f1", "#ff8a52"),
    "on-orange": ("#ff6a2b", "#3a1306", "#2a0c03", "#3a1306", "#fff8f1"),
    "on-cream": ("#fff8f1", "#3a1306", "#ff6a2b", "#3a1306", "#c2410c"),
}


def lockup(ground, word, tile, thread, dig, with_bg=True):
    bg = f'<rect x="{-PAD}" y="{pivot_y - PAD:.1f}" width="{word_w + 2 * PAD:.1f}" height="{bottom - pivot_y + 2 * PAD:.1f}" fill="{ground}"/>' if with_bg else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" role="img" aria-label="Swathi Digital">{bg}'
        f'<path class="word" d="{word_d}" fill="{word}"/>'
        f'<path class="dig" d="{dig_d}" fill="{dig}"/>{dot_group(tile, thread)}</svg>'
    )


for name, cols in GROUNDS.items():
    (OUT / f"swathi-digital-{name}.svg").write_text(lockup(*cols), encoding="utf-8")

# ---- Icon: the i with its hanging dot, on a dark rounded square (favicon, profile picture). ----
i_d, i_w, i_boxes = run(BLACK, "ı", 100, 0)
ib = i_boxes[0]
icx = (ib["x0"] + ib["x1"]) / 2
itile = (ib["x1"] - ib["x0"]) * 1.12
itile_top = ib["top"] - GAP - itile
ipivot = itile_top - THREAD
content_h = ib["bottom"] - ipivot
S = content_h * 1.3
ox, oy = S / 2 - icx, (S - content_h) / 2 - ipivot
icon = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S:.1f} {S:.1f}" role="img" aria-label="Swathi Digital">'
    f'<rect width="{S:.1f}" height="{S:.1f}" rx="{S * 0.24:.1f}" fill="#241008"/>'
    f'<g transform="translate({ox:.2f} {oy:.2f})"><path d="{i_d}" fill="#fff8f1"/>'
    f'<g transform="rotate({REST} {icx:.2f} {ipivot:.2f})"><line x1="{icx:.2f}" y1="{ipivot:.2f}" x2="{icx:.2f}" y2="{itile_top:.2f}" stroke="#fff8f1" stroke-width="4" stroke-linecap="round"/>'
    f'<rect x="{icx - itile / 2:.2f}" y="{itile_top:.2f}" width="{itile:.2f}" height="{itile:.2f}" rx="{itile * 0.27:.2f}" fill="#ff6a2b"/></g></g></svg>'
)
(OUT / "swathi-digital-icon.svg").write_text(icon, encoding="utf-8")
(ROOT / "public/favicon.svg").write_text(icon, encoding="utf-8")

# For Logo.jsx: paths rounded to 0.1 (invisible at any size the site uses), two crops: the word alone (header)
# and the full lockup with DIGITAL (loading screen, footer). The tilted tile reaches past the word's right edge.
r1 = lambda s: re.sub(r"-?\d+\.\d+", lambda m: f"{float(m.group()):.1f}".rstrip("0").rstrip("."), s)
top = pivot_y - 4
right = word_w + 10
data = {
    "word": r1(word_d),
    "digital": r1(dig_d),
    "vbWord": f"-4 {top:.1f} {right + 4:.1f} {6 - top:.1f}",
    "vbFull": f"-4 {top:.1f} {right + 4:.1f} {bottom + 4 - top:.1f}",
    "pivot": [round(stem_cx, 2), round(pivot_y, 2)],
    "tile": [round(stem_cx - TILE / 2, 2), round(tile_top, 2), TILE, round(L_rx, 2)],
    "rest": REST,
}
(ROOT / "data/logo.js").write_text(
    "// Generated by brand/build_logo.py: the outlined logo. Don't edit by hand; change the script and re-run it.\n"
    f"export const logo = {json.dumps(data, indent=2)};\n",
    encoding="utf-8",
)
print("tile", TILE, "pivot_y", round(pivot_y, 1), "viewBox", VB, data["vbWord"], data["vbFull"])
