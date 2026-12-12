"""The Extra Hands logo (12 Dec 2026). Brief and the two review rounds: brand/extra-hands-logo-brief.md.

The idea: the x of "extra" is a figure with both hands up. Its two upper strokes are orange arms, stretched a
little above the x-height and opened wider (so it is top-heavy, not a symmetric "close" X), and a head the width of
a stroke sits nested in the V between them (a floating dot would read as an accent; a nested one reads as a head).
The letters are outlined from Bricolage Grotesque 800, so the logo needs no font.

Run from the repo root after `npm ci`:  python brand/build_extra_hands_logo.py
Writes public/v2/brand/*.svg (wordmark on white and navy, one line and stacked; the icon; a 16 px icon),
public/v2/favicon.svg, public/v2/apple-touch-icon.png (if Playwright is installed) and data/logo-xh.js
(used by components/v2/LqLogo.jsx). Needs: pip install fonttools brotli
"""
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT = TTFont(ROOT / "node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2")
OUT = ROOT / "public/v2/brand"
OUT.mkdir(parents=True, exist_ok=True)
INK, PAPER, ACC = "#0b1526", "#ffffff", "#ff6a2b"
SIZE = 100       # type size the logo is drawn at
TRACK = -0.015   # letter spacing, in em
KERN_X = 0.016   # extra room each side of the figure (its arms are wider than the x), in em


def r(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def run(text, x0=0.0, base=0.0, size=SIZE, track=TRACK):
    """Outline text. Returns (path d, end x, [glyph boxes])."""
    upm = FONT["head"].unitsPerEm
    cmap, gs = FONT.getBestCmap(), FONT.getGlyphSet()
    k, x, parts, boxes = size / upm, x0, [], []
    for ch in text:
        g = gs[cmap[ord(ch)]]
        pen = SVGPathPen(gs, ntos=lambda v: r(v))
        g.draw(TransformPen(pen, (k, 0, 0, -k, x, base)))
        bp = BoundsPen(gs)
        g.draw(bp)
        b = bp.bounds or (0, 0, g.width, 0)
        boxes.append({"x": x, "adv": g.width * k, "x0": x + b[0] * k, "x1": x + b[2] * k, "top": base - b[3] * k, "bottom": base - b[1] * k})
        parts.append(pen.getCommands())
        x += g.width * k + track * size
    return " ".join(parts), x, boxes


def glyph_box(ch, size=SIZE):
    return run(ch, 0, 0, size, 0)[2][0]


def figure(x_box, base, size=SIZE, stroke_scale=1.0, head_scale=1.0):
    """The figure, built from strokes in the place of the x glyph whose box is x_box.
    Returns (legs polygons, arms polygons, head (cx, cy, r), top y, left x, right x)."""
    lb = glyph_box("l", size)
    stem = (lb["x1"] - lb["x0"]) * stroke_scale      # the face's stem width: the head's diameter
    x_h = base - x_box["top"]
    cx = (x_box["x0"] + x_box["x1"]) / 2
    half = (x_box["x1"] - x_box["x0"]) / 2
    hw = stem * 1.22                                  # a diagonal's width measured along the baseline
    cut = base - x_h * 0.5                            # the colour break: one flat cut through the crossing
    top = base - x_h * 1.07                           # arms reach 7% above the x-height
    spread = half * 1.09                              # and open a little wider than the legs
    legs = [
        [(cx - hw / 2, cut), (cx + hw / 2, cut), (cx - half + hw, base), (cx - half, base)],
        [(cx - hw / 2, cut), (cx + hw / 2, cut), (cx + half, base), (cx + half - hw, base)],
    ]
    arms = [
        [(cx - hw / 2, cut), (cx + hw / 2, cut), (cx - spread + hw, top), (cx - spread, top)],
        [(cx - hw / 2, cut), (cx + hw / 2, cut), (cx + spread, top), (cx + spread - hw, top)],
    ]
    rad = stem * 0.5 * head_scale
    head = (cx, top - rad / 3, rad)                   # nested: its lower third sits below the arm tips
    return legs, arms, head, head[1] - rad, cx - spread, cx + spread


def poly(points):
    return " ".join(f"{r(x)},{r(y)}" for x, y in points)


def fig_svg(fig, fg="currentColor", arm=ACC):
    legs, arms, (hx, hy, hr), *_ = fig
    return (
        f'<g class="xh-fig"><g class="xh-legs" fill="{fg}">' + "".join(f'<polygon points="{poly(p)}"/>' for p in legs) + "</g>"
        f'<g class="xh-arms" fill="{arm}">' + "".join(f'<polygon points="{poly(p)}"/>' for p in arms) + "</g>"
        f'<circle class="xh-head" cx="{r(hx)}" cy="{r(hy)}" r="{r(hr)}" fill="{arm}"/></g>'
    )


def line(text_before, text_after, x0, base, fg="currentColor", arm=ACC):
    """One line of type with the figure standing in for the x between the two strings.
    Returns (svg inner, end x, figure tuple)."""
    d1, x, _ = run(text_before, x0, base)
    x += KERN_X * SIZE
    xb = run("x", x, base)[2][0]
    fig = figure(xb, base)
    x = xb["x"] + xb["adv"] + TRACK * SIZE + KERN_X * SIZE
    d2, x_end, _ = run(text_after, x, base)
    inner = f'<path class="xh-type" fill="{fg}" d="{d1} {d2}"/>' + fig_svg(fig, fg, arm)
    return inner, x_end - TRACK * SIZE, fig


def wordmark(stacked=False, fg="currentColor", arm=ACC):
    asc = glyph_box("h")["top"]                      # ascender height (negative: above the baseline)
    if not stacked:
        inner, w, fig = line("the e", "tra hands", 0, 0, fg, arm)
        top = min(asc, fig[3])
        box = (0, top, w, 2 - top)                    # a hair under the baseline for the round letters
    else:
        inner1, w1, fig = line("the e", "tra", 0, 0, fg, arm)
        gap = SIZE * 0.94
        d2, x2, _ = run("hands", 0, gap)
        inner = inner1 + f'<path class="xh-type xh-type--2" fill="{fg}" d="{d2}"/>'
        w = max(w1, x2 - TRACK * SIZE)
        top = min(asc, fig[3])
        box = (0, top, w, gap + 2 - top)
    pad = SIZE * 0.06
    vb = f"{r(box[0] - pad)} {r(box[1] - pad)} {r(box[2] + 2 * pad)} {r(box[3] + 2 * pad)}"
    return inner, vb, fig


def icon(ground=INK, legs_col=PAPER, arm=ACC, tile=True, size=100):
    """The figure alone on a navy squircle: 60% of the tile's height, set 3.5% below centre (the head is light)."""
    xb = glyph_box("x")
    fig = figure(xb, 0)
    top, left, right = fig[3], fig[4], fig[5]
    h, w = -top, right - left
    k = size * 0.60 / h
    tx = size / 2 - (left + w / 2) * k
    ty = size / 2 + size * 0.035 - (top + h / 2) * k
    bg = f'<rect width="{size}" height="{size}" rx="{r(size * 0.22)}" fill="{ground}"/>' if tile else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">{bg}<g transform="translate({r(tx)} {r(ty)}) scale({k:.4f})">{fig_svg(fig, legs_col, arm)}</g></svg>'


def icon16():
    """Hand-fitted to a 16 px grid: full-bleed navy, a 12 px figure with 2 px strokes and a 2x3 head."""
    P = lambda pts: " ".join(f"{x},{y}" for x, y in pts)  # noqa: E731
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">'
        f'<rect width="16" height="16" rx="3" fill="{INK}"/>'
        f'<polygon fill="{ACC}" points="{P([(7, 9), (9, 9), (4.4, 4), (2.2, 4)])}"/>'
        f'<polygon fill="{ACC}" points="{P([(7, 9), (9, 9), (13.8, 4), (11.6, 4)])}"/>'
        f'<rect fill="{ACC}" x="7" y="2" width="2" height="3" rx="1"/>'
        f'<polygon fill="{PAPER}" points="{P([(7, 9), (9, 9), (5, 14), (2.8, 14)])}"/>'
        f'<polygon fill="{PAPER}" points="{P([(7, 9), (9, 9), (13.2, 14), (11, 14)])}"/></svg>'
    )


def svg_file(inner, vb, ground=None, fg=INK):
    x, y, w, h = (float(v) for v in vb.split())
    bg = f'<rect x="{r(x)}" y="{r(y)}" width="{r(w)}" height="{r(h)}" fill="{ground}"/>' if ground else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="The Extra Hands" color="{fg}">{bg}{inner}</svg>'


def main():
    data = {}
    for name, stacked in (("line", False), ("stack", True)):
        inner, vb, fig = wordmark(stacked)
        data[name] = {"vb": vb, "svg": inner}
        if name == "line":
            # for the opening animation: the arms grow from the crossing, the head pops out of the V
            data["origin"] = [float(r(fig[2][0])), float(r(-glyph_box("x")["top"] * -0.5))]
            data["cut"] = [float(r(fig[2][0])), float(r(glyph_box("x")["top"] * 0.5))]
            data["head"] = [float(r(fig[2][0])), float(r(fig[2][1]))]
        (OUT / f"the-extra-hands-{name}-on-white.svg").write_text(svg_file(inner, vb, PAPER, INK), encoding="utf-8")
        (OUT / f"the-extra-hands-{name}-on-navy.svg").write_text(svg_file(inner, vb, INK, PAPER), encoding="utf-8")
        (OUT / f"the-extra-hands-{name}-one-colour.svg").write_text(svg_file(wordmark(stacked, INK, INK)[0], vb, PAPER, INK), encoding="utf-8")
    del data["origin"]
    (OUT / "the-extra-hands-icon.svg").write_text(icon(), encoding="utf-8")
    (OUT / "the-extra-hands-icon-16.svg").write_text(icon16(), encoding="utf-8")
    (ROOT / "public/v2/favicon.svg").write_text(icon(), encoding="utf-8")
    (ROOT / "data/logo-xh.js").write_text(
        "// Generated by brand/build_extra_hands_logo.py: The Extra Hands logo, outlined. Don't edit by hand.\n"
        f"export const logoXh = {json.dumps(data, indent=2)};\n",
        encoding="utf-8",
    )
    try:
        from playwright.sync_api import sync_playwright
        sq = icon().replace('rx="22"', 'rx="0"')
        with sync_playwright() as pw:
            b = pw.chromium.launch()
            p = b.new_page(viewport={"width": 180, "height": 180})
            p.set_content(f"<body style='margin:0'>{sq.replace('<svg ', '<svg width=180 height=180 ')}</body>")
            p.screenshot(path=str(ROOT / "public/v2/apple-touch-icon.png"), clip={"x": 0, "y": 0, "width": 180, "height": 180})
            b.close()
    except Exception as e:  # noqa: BLE001
        print("apple-touch-icon skipped:", str(e)[:80])
    print("line", data["line"]["vb"], "| stack", data["stack"]["vb"], "| head", data["head"], "cut", data["cut"])


if __name__ == "__main__":
    main()
