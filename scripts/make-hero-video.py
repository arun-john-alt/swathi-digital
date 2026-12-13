"""Web copies of the brand film for the /v2/ hero.

The film comes in two shapes (owner, 12 Dec 2026): portrait (9:16), which plays in a phone on portrait screens,
and landscape (16:9), which plays in a wide screen on landscape screens (laptops). For each shape the page uses:
  - a silent B-roll loop in the hero, cut from the full film here (see BROLL below; --film-loop plays the short
    15 s cut of the film there instead, as it did until 13 Dec 2026);
  - the full film (43 s), opened by the play button.
The films live in video/out/ at full size (14 to 37 MB each: far too heavy for a page). This script makes the small
copies the page uses. When a new cut replaces a film in video/out/, run this again and rebuild:

    python scripts/make-hero-video.py                (needs: pip install imageio-ffmpeg)
    python scripts/make-hero-video.py --tall-loop F --tall-full F --wide-loop F --wide-full F   (name them yourself)

Defaults: video/out/the-extra-hands-15s.mp4 and -43s.mp4 (portrait), -15s-wide.mp4 and -43s-wide.mp4 (landscape).
A missing loop cut falls back to the full one. No landscape film at all is fine: the page then shows the phone on
laptops too.

Writes to public/v2/film/:
  hero.mp4, full.mp4, poster.jpg                 portrait: silent loop (360x640), film with sound (720x1280), a still
  hero-wide.mp4, full-wide.mp4, poster-wide.jpg  landscape: 854x480 loop, 1280x720 with sound, a still
and data/film.js, which tells the page whether the landscape film exists and how long the full film is.
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "video/out"
OUT = ROOT / "public/v2/film"
FF = imageio_ffmpeg.get_ffmpeg_exe()
# Seconds into the LOOP cut for the still: the logo landing (not a counter mid-count). Change if a cut moves it.
POSTER_AT = {"tall": "3.25", "wide": "3.25"}


def ff(*args):
    subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def probe(path):
    """(width, height, seconds) of a video, read from ffmpeg's own description of it."""
    out = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
    m = re.search(r"Video:.*?(\d{3,5})x(\d{3,5})", out)
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", out)
    secs = int(d.group(1)) * 3600 + int(d.group(2)) * 60 + float(d.group(3)) if d else 0
    return (int(m.group(1)), int(m.group(2)), secs) if m else (0, 0, 0)


# The hero loop is B-roll (owner, 13 Dec 2026: the short cut played in the hero was the film itself, fast, so there
# was little reason to tap). It is cut from the full film: its most visual shots, slowed down, with soft fades,
# so it reads as a calm background and the film itself is what the play button opens.
# (start, end) in seconds of the FULL film, in the order they play. The first frame is also the still.
BROLL = [(24.9, 26.4), (1.6, 3.9), (21.2, 24.3), (8.3, 9.3)]  # devices, notifications piling up, the wall of sites, the logo
BROLL_SPEED = 0.6
BROLL_FADE = 0.4


def broll_filter(size):
    """ffmpeg filter graph: each shot trimmed and slowed (frames blended, so slow motion stays smooth), then
    cross-faded into the next."""
    parts, lens = [], []
    for i, (a, b) in enumerate(BROLL):
        parts.append(
            f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{BROLL_SPEED},minterpolate=fps=30:mi_mode=blend,"
            f"scale={size}:flags=lanczos,format=yuv420p,settb=AVTB[s{i}]"
        )
        lens.append((b - a) / BROLL_SPEED)
    last, at = "s0", lens[0]
    for i in range(1, len(BROLL)):
        at -= BROLL_FADE
        parts.append(f"[{last}][s{i}]xfade=transition=fade:duration={BROLL_FADE}:offset={at:.3f}[x{i}]")
        last, at = f"x{i}", at + lens[i]
    return ";".join(parts), last


def encode(loop_src, full_src, kind, broll=True):
    f = "-wide" if kind == "wide" else ""
    loop, full, still = ("854:480", "1280:720", "960:540") if kind == "wide" else ("360:640", "720:1280", "540:960")
    loop_rate, full_rate = ("1000k", "2600k") if kind == "wide" else ("700k", "2200k")
    common = ["-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
    if broll:
        graph, out = broll_filter(loop)
        ff("-i", str(full_src), "-an", "-filter_complex", graph, "-map", f"[{out}]", *common, "-crf", "30", "-maxrate", loop_rate, "-bufsize", "2000k", "-g", "60", str(OUT / f"hero{f}.mp4"))
        ff("-i", str(full_src), *common, "-vf", f"scale={full}:flags=lanczos", "-crf", "26", "-maxrate", full_rate, "-bufsize", "5000k", "-c:a", "aac", "-b:a", "128k", str(OUT / f"full{f}.mp4"))
        ff("-ss", str(BROLL[0][0] + 0.05), "-i", str(full_src), "-frames:v", "1", "-vf", f"scale={still}:flags=lanczos", "-q:v", "4", str(OUT / f"poster{f}.jpg"))
        for name in (f"hero{f}.mp4", f"full{f}.mp4", f"poster{f}.jpg"):
            print(f"  {name:16s} {(OUT / name).stat().st_size / 1024:8.0f} KB")
        return
    # the hero loop: small, silent, a keyframe every 2 s so it starts at once
    ff("-i", str(loop_src), "-an", "-vf", f"scale={loop}:flags=lanczos,fps=30", *common, "-crf", "30", "-maxrate", loop_rate, "-bufsize", "2000k", "-g", "60", str(OUT / f"hero{f}.mp4"))
    # the full film with sound
    ff("-i", str(full_src), "-vf", f"scale={full}:flags=lanczos", *common, "-crf", "26", "-maxrate", full_rate, "-bufsize", "5000k", "-c:a", "aac", "-b:a", "128k", str(OUT / f"full{f}.mp4"))
    ff("-ss", POSTER_AT[kind], "-i", str(loop_src), "-frames:v", "1", "-vf", f"scale={still}:flags=lanczos", "-q:v", "4", str(OUT / f"poster{f}.jpg"))
    for name in (f"hero{f}.mp4", f"full{f}.mp4", f"poster{f}.jpg"):
        print(f"  {name:16s} {(OUT / name).stat().st_size / 1024:8.0f} KB")


def pick(loop, full):
    """Use what exists: a missing loop cut falls back to the full film, and the other way round."""
    loop, full = (loop if loop.exists() else None), (full if full.exists() else None)
    return (loop or full, full or loop)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tall-loop", type=Path, default=SRC / "the-extra-hands-15s.mp4")
    ap.add_argument("--tall-full", type=Path, default=SRC / "the-extra-hands-43s.mp4")
    ap.add_argument("--wide-loop", type=Path, default=SRC / "the-extra-hands-15s-wide.mp4")
    ap.add_argument("--wide-full", type=Path, default=SRC / "the-extra-hands-43s-wide.mp4")
    ap.add_argument("--film-loop", action="store_true", help="loop the short cut of the film in the hero instead of the B-roll")
    a = ap.parse_args()
    broll = not a.film_loop
    OUT.mkdir(parents=True, exist_ok=True)

    t_loop, t_full = pick(a.tall_loop, a.tall_full)
    if not t_full:
        sys.exit(f"no portrait film at {a.tall_full} or {a.tall_loop}")
    for p in (t_loop, t_full):
        w, h, _ = probe(p)
        if w >= h:
            sys.exit(f"{p.name} is not portrait ({w}x{h})")
    print("portrait: loop", t_loop.name, "| full", t_full.name)
    encode(t_loop, t_full, "tall", broll)

    w_loop, w_full = pick(a.wide_loop, a.wide_full)
    has_wide = bool(w_full)
    if has_wide:
        for p in (w_loop, w_full):
            w, h, _ = probe(p)
            if w <= h:
                sys.exit(f"{p.name} is not landscape ({w}x{h})")
        print("landscape: loop", w_loop.name, "| full", w_full.name)
        encode(w_loop, w_full, "wide", broll)
    else:
        print("landscape: none yet (laptops show the portrait film in its phone)")
        for name in ("hero-wide.mp4", "full-wide.mp4", "poster-wide.jpg"):
            (OUT / name).unlink(missing_ok=True)

    secs = round(probe(t_full)[2])
    (ROOT / "data/film.js").write_text(
        "// Written by scripts/make-hero-video.py: which cuts of the film exist. Don't edit by hand.\n"
        f"export const film = {{ wide: {'true' if has_wide else 'false'}, seconds: {secs} }};\n",
        encoding="utf-8",
    )
    print("full film:", secs, "s")


if __name__ == "__main__":
    main()
