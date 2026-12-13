"""Drawings for the staff-pass design sample (/samples/pass/), whose brand, Nook & Desk, is made up.

A made-up brand has no photographs, and we don't borrow anyone else's, so its pictures are flat drawings made
here from plain shapes: the picture on the pass, and one for each kind of space. Writes SVGs to public/samples/pass/.

    python scripts/make-pass-art.py
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public/samples/pass"
OUT.mkdir(parents=True, exist_ok=True)
INK, ORANGE, CREAM, TEAL, SAND, MUSTARD, LEAF, WOOD = "#1b1a17", "#ff6a2b", "#fbf7f0", "#2f6f73", "#e9dfcf", "#e9b44c", "#3f7d4f", "#c98f5b"


def r(x, y, w, h, fill, rx=0, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" {extra}/>'


def c(x, y, rad, fill):
    return f'<circle cx="{x}" cy="{y}" r="{rad}" fill="{fill}"/>'


def plant(x, y, s=1.0):
    leaves = "".join(f'<ellipse cx="{x + dx * s}" cy="{y - 58 * s + dy * s}" rx="{15 * s}" ry="{36 * s}" fill="{LEAF}" transform="rotate({a} {x + dx * s} {y - 30 * s})"/>' for dx, dy, a in ((0, -8, 0), (-16, 4, -28), (16, 4, 28)))
    return leaves + r(x - 24 * s, y - 34 * s, 48 * s, 40 * s, ORANGE, 8 * s)


def laptop(x, y, s=1.0, screen=INK):
    return r(x - 44 * s, y - 58 * s, 88 * s, 56 * s, screen, 6 * s) + r(x - 56 * s, y - 4 * s, 112 * s, 8 * s, "#9aa0a6", 4 * s)


def lamp(x, top, drop, col=MUSTARD):
    return r(x - 1.5, top, 3, drop, INK) + f'<path d="M{x - 34} {top + drop + 34} Q{x} {top + drop - 22} {x + 34} {top + drop + 34}Z" fill="{col}"/>'


def chair(x, y, col=TEAL):
    return r(x - 26, y - 70, 52, 44, col, 10) + r(x - 30, y - 22, 60, 12, col, 6) + r(x - 24, y - 10, 5, 34, INK) + r(x + 19, y - 10, 5, 34, INK)


def window(x, y, w, h):
    return r(x, y, w, h, "#cfe6ea", 10) + c(x + w * 0.72, y + h * 0.34, min(w, h) * 0.16, "#ffd9a0") + r(x + w / 2 - 3, y, 6, h, CREAM) + r(x, y + h / 2 - 3, w, 6, CREAM)


def svg(w, h, body, name):
    (OUT / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>', encoding="utf-8")
    print(name, (OUT / name).stat().st_size, "bytes")


def room(wall, floor, body, name):
    svg(960, 600, r(0, 0, 960, 600, wall) + r(0, 440, 960, 160, floor) + body, name)


# The picture on the pass (800 x 1000): a desk by a window.
svg(
    800, 1000,
    r(0, 0, 800, 1000, SAND) + r(0, 740, 800, 260, "#d8c7ac") + window(110, 120, 580, 400) + lamp(600, 0, 150, ORANGE)
    + r(90, 690, 620, 26, WOOD, 8) + r(130, 716, 18, 230, INK) + r(652, 716, 18, 230, INK)
    + laptop(360, 690, 2.0) + plant(600, 690, 1.5) + r(170, 640, 70, 50, CREAM, 8) + r(240, 652, 22, 26, "none", 11, f'stroke="{CREAM}" stroke-width="8"'),
    "member.svg",
)
# The four kinds of space (960 x 600).
room(
    "#f1e8d9", "#dccdb4",
    window(60, 70, 300, 230) + window(600, 70, 300, 230) + "".join(lamp(x, 0, 120) for x in (240, 480, 720))
    + r(100, 400, 760, 24, WOOD, 8) + r(140, 424, 14, 130, INK) + r(806, 424, 14, 130, INK)
    + "".join(laptop(x, 400, 1.1) for x in (230, 480, 730)) + "".join(chair(x, 560) for x in (230, 480, 730)) + plant(880, 440, 1.2),
    "hot-desks.svg",
)
room(
    "#e3ecea", "#c9d6d3",
    r(300, 80, 360, 200, INK, 12) + r(320, 100, 320, 160, "#2c3a44", 6) + r(350, 200, 40, 40, ORANGE) + r(410, 160, 40, 80, MUSTARD) + r(470, 130, 40, 110, TEAL) + r(530, 180, 40, 60, CREAM)
    + f'<ellipse cx="480" cy="430" rx="330" ry="46" fill="{WOOD}"/>' + r(470, 440, 20, 120, INK)
    + "".join(chair(x, 560, ORANGE if i % 2 else TEAL) for i, x in enumerate((170, 300, 660, 790))) + lamp(480, 0, 50, CREAM),
    "meeting-room.svg",
)
room(
    "#efe3d6", "#d9c6ad",
    r(330, 70, 300, 490, TEAL, 26) + r(356, 96, 248, 438, "#d7ecee", 14) + r(380, 330, 200, 14, WOOD, 6)
    + laptop(480, 330, 0.9) + c(480, 190, 34, INK) + r(440, 226, 80, 100, INK, 30) + r(440, 430, 80, 16, ORANGE, 8) + r(474, 446, 12, 88, INK)
    + plant(180, 440, 1.5) + lamp(790, 0, 170, MUSTARD) + r(730, 330, 120, 110, CREAM, 12) + r(750, 440, 12, 110, INK) + r(818, 440, 12, 110, INK),
    "phone-booth.svg",
)
room(
    "#f3e6d3", "#d5bf9f",
    r(80, 330, 800, 110, INK, 10) + r(80, 316, 800, 20, WOOD, 6) + r(140, 210, 150, 106, "#9aa0a6", 12) + r(160, 230, 110, 40, INK, 6) + c(185, 290, 10, ORANGE) + c(245, 290, 10, CREAM)
    + "".join(r(x, 276, 40, 40, CREAM, 6) + r(x + 40, 286, 14, 18, "none", 7, f'stroke="{CREAM}" stroke-width="6"') for x in (360, 430))
    + r(560, 250, 60, 66, ORANGE, 8) + r(650, 230, 70, 86, MUSTARD, 8) + plant(810, 316, 1.1)
    + "".join(lamp(x, 0, 110, ORANGE) for x in (300, 480, 660)) + "".join(c(x, 470, 32, TEAL) + r(x - 5, 470, 10, 90, INK) for x in (220, 400, 580, 760))
    + r(360, 110, 240, 60, INK, 8) + f'<text x="480" y="151" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="30" fill="{CREAM}">COFFEE</text>',
    "cafe.svg",
)
