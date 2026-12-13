"""Drawings for the staff-pass design sample (/samples/pass/), whose brand, Slow Sunday Yoga, is made up.

A made-up brand has no photographs, and we don't put a real person's face on an invented business, so its
pictures are flat drawings made here from plain shapes: the teacher's portrait on the pass, and one picture for
each class. Writes SVGs to public/samples/pass/.

    python scripts/make-pass-art.py
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public/samples/pass"
OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob("*.svg"):
    old.unlink()
INK, ORANGE, CREAM, TEAL, SAND, MUSTARD, LEAF, SKIN, HAIR = "#1b1a17", "#ff6a2b", "#fbf7f0", "#2f6f73", "#eadfce", "#e9b44c", "#3f7d4f", "#c98f5b", "#2a1c14"


def r(x, y, w, h, fill, rx=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}"/>'


def c(x, y, rad, fill):
    return f'<circle cx="{x}" cy="{y}" r="{rad}" fill="{fill}"/>'


def line(pts, col, w):
    d = "M" + " L".join(f"{x} {y}" for x, y in pts)
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


def plant(x, y, s=1.0):
    leaves = "".join(f'<ellipse cx="{x + dx * s}" cy="{y - 58 * s + dy * s}" rx="{15 * s}" ry="{36 * s}" fill="{LEAF}" transform="rotate({a} {x + dx * s} {y - 30 * s})"/>' for dx, dy, a in ((0, -8, 0), (-16, 4, -28), (16, 4, 28)))
    return leaves + r(x - 24 * s, y - 34 * s, 48 * s, 40 * s, ORANGE, 8 * s)


def svg(w, h, body, name):
    (OUT / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>', encoding="utf-8")
    print(name, (OUT / name).stat().st_size, "bytes")


def figure(hips, shoulders, legs, arms):
    """A person from thick round strokes: legs (dark leggings), torso (teal top), arms and head (skin), a bun."""
    hx, hy = shoulders[0], shoulders[1] - 52
    return (
        "".join(line([hips, *leg], INK, 34) for leg in legs)
        + line([hips, shoulders], TEAL, 50)
        + "".join(line([shoulders, *arm], SKIN, 24) for arm in arms)
        + c(hx, hy - 30, 17, HAIR) + c(hx, hy, 32, SKIN) + f'<path d="M{hx - 32} {hy - 2} A32 32 0 0 1 {hx + 32} {hy - 2} Q{hx} {hy - 22} {hx - 32} {hy - 2}Z" fill="{HAIR}"/>'
    )


def studio(wall, body, name, sun=(770, 130)):
    floor = r(0, 470, 960, 130, "#d9c8ad")
    mat = r(250, 462, 460, 22, ORANGE, 11)
    svg(960, 600, r(0, 0, 960, 600, wall) + c(*sun, 70, "#ffd9a0") + floor + mat + plant(130, 470, 1.5) + body, name)


# Tara's portrait for the pass (800 x 1000): head and shoulders, eyes closed, a small smile.
svg(
    800, 1000,
    r(0, 0, 800, 1000, "#cfe3e1") + c(610, 230, 120, "#ffe2b5")
    + f'<path d="M110 1000 Q130 720 400 700 Q670 720 690 1000Z" fill="{TEAL}"/>'                     # shoulders
    + f'<path d="M330 640 L330 760 Q400 800 470 760 L470 640Z" fill="{SKIN}"/>'                      # neck
    + c(400, 230, 78, HAIR)                                                                         # bun
    + f'<ellipse cx="400" cy="470" rx="170" ry="200" fill="{SKIN}"/>'                                # face
    + f'<path d="M226 470 Q220 280 400 270 Q580 280 574 470 Q540 350 400 345 Q260 350 226 470Z" fill="{HAIR}"/>'  # hair
    + f'<path d="M300 480 q34 26 68 0" fill="none" stroke="{HAIR}" stroke-width="9" stroke-linecap="round"/>'
    + f'<path d="M432 480 q34 26 68 0" fill="none" stroke="{HAIR}" stroke-width="9" stroke-linecap="round"/>'
    + f'<path d="M350 570 q50 40 100 0" fill="none" stroke="#9c5a3c" stroke-width="10" stroke-linecap="round"/>'
    + c(232, 500, 13, MUSTARD) + c(568, 500, 13, MUSTARD),                                          # earrings
    "tara.svg",
)
# One picture for each class (960 x 600).
studio("#f3e9da", figure((480, 330), (480, 210), [[(462, 458)], [(498, 458)]], [[(452, 120)], [(508, 120)]]), "morning-flow.svg")
studio("#e4eeeb", figure((480, 340), (480, 222), [[(585, 372), (592, 458)], [(352, 458)]], [[(350, 226)], [(610, 226)]]), "strength.svg", (190, 120))
studio("#f4e4d8", figure((480, 330), (480, 210), [[(480, 458)], [(548, 378), (492, 404)]], [[(428, 160), (476, 104)], [(532, 160), (484, 104)]]), "balance.svg")
studio("#e9e6f2", figure((480, 432), (480, 318), [[(386, 448), (470, 452)], [(574, 448), (490, 452)]], [[(424, 380), (398, 432)], [(536, 380), (562, 432)]]), "rest.svg", (480, 120))
