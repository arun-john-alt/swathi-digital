"""Web copies of the brand film for the /v2/ hero.

Two cuts (owner, 12 Dec 2026): a portrait one (9:16) that plays in a phone on portrait screens, and a landscape
one (16:9) that plays in a wide screen on landscape screens (laptops). The films live in video/out/ at full size
(about 30 MB each: far too heavy for a page). This script makes the small copies the page uses.

When a new cut replaces a film in video/out/, run this again and rebuild; nothing else changes:

    python scripts/make-hero-video.py                         (needs: pip install imageio-ffmpeg)
    python scripts/make-hero-video.py --tall FILE --wide FILE  (to name the files yourself)

By default it takes video/out/the-extra-hands-30s.mp4 as the portrait film, and as the landscape film the newest
finished .mp4 in video/out/ that is wider than it is tall (silent copies, test clips and render parts are skipped).
No landscape film yet is fine: the page then shows the phone on laptops too.

Writes to public/v2/film/:
  hero.mp4, full.mp4, poster.jpg                 portrait: the silent loop (360x640), the film with sound (720x1280), a still
  hero-wide.mp4, full-wide.mp4, poster-wide.jpg  landscape: 854x480 loop, 1280x720 with sound, a still
and data/film.js, which tells the page whether the landscape film exists.
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "video/out"
OUT = ROOT / "public/v2/film"
FF = imageio_ffmpeg.get_ffmpeg_exe()
# Seconds into each film for the still: a frame that reads at a glance (the logo with its crowd, not a counter
# mid-count). Change these if a new cut moves that moment.
POSTER_AT = {"tall": "9.2", "wide": "9.2"}


def ff(*args):
    subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def size_of(path):
    """(width, height) of a video, read from ffmpeg's own description of it."""
    out = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
    m = re.search(r"Video:.*?(\d{3,5})x(\d{3,5})", out)
    return (int(m.group(1)), int(m.group(2))) if m else (0, 0)


def find_wide():
    skip = re.compile(r"silent|test|part-|-v1")
    found = [p for p in SRC_DIR.glob("*.mp4") if not skip.search(p.name) and p.stat().st_size > 1_000_000]
    wide = [p for p in found if (lambda s: s[0] > s[1])(size_of(p))]
    return max(wide, key=lambda p: p.stat().st_mtime) if wide else None


def encode(src, kind):
    f = "-wide" if kind == "wide" else ""
    loop, full, still = ("854:480", "1280:720", "960:540") if kind == "wide" else ("360:640", "720:1280", "540:960")
    loop_rate, full_rate = ("1000k", "2600k") if kind == "wide" else ("700k", "2200k")
    common = ["-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
    # the hero loop: small, silent, a keyframe every 2 s so it starts at once
    ff("-i", str(src), "-an", "-vf", f"scale={loop}:flags=lanczos,fps=30", *common, "-crf", "30", "-maxrate", loop_rate, "-bufsize", "2000k", "-g", "60", str(OUT / f"hero{f}.mp4"))
    # the full film with sound
    ff("-i", str(src), "-vf", f"scale={full}:flags=lanczos", *common, "-crf", "26", "-maxrate", full_rate, "-bufsize", "5000k", "-c:a", "aac", "-b:a", "128k", str(OUT / f"full{f}.mp4"))
    ff("-ss", POSTER_AT[kind], "-i", str(src), "-frames:v", "1", "-vf", f"scale={still}:flags=lanczos", "-q:v", "4", str(OUT / f"poster{f}.jpg"))
    for name in (f"hero{f}.mp4", f"full{f}.mp4", f"poster{f}.jpg"):
        print(f"  {name:16s} {(OUT / name).stat().st_size / 1024:8.0f} KB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tall", type=Path, default=SRC_DIR / "the-extra-hands-30s.mp4")
    ap.add_argument("--wide", type=Path, default=None)
    a = ap.parse_args()
    if not a.tall.exists():
        sys.exit(f"no portrait film at {a.tall}")
    OUT.mkdir(parents=True, exist_ok=True)
    print("portrait:", a.tall.name, size_of(a.tall))
    encode(a.tall, "tall")
    wide = a.wide or find_wide()
    if wide and wide.exists():
        print("landscape:", wide.name, size_of(wide))
        encode(wide, "wide")
    else:
        print("landscape: none yet (laptops show the portrait film in its phone)")
        for name in ("hero-wide.mp4", "full-wide.mp4", "poster-wide.jpg"):
            (OUT / name).unlink(missing_ok=True)
    (ROOT / "data/film.js").write_text(
        "// Written by scripts/make-hero-video.py: which cuts of the film exist. Don't edit by hand.\n"
        f"export const film = {{ wide: {'true' if wide and wide.exists() else 'false'} }};\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
