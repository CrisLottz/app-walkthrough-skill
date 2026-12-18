"""Contact sheets: one frame per beat of the final video, ten per sheet, to check every highlight at a glance.

Usage: python sheets.py <out dir> <final.mp4>
Takes each frame in the middle of its beat's actions (where its highlight usually is) and writes
<out>/frames/NN_<id>.png and <out>/sheet_N.png.
"""

import json
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw


def sheets(out: Path, final: Path) -> list[Path]:
    tl = json.loads((out / "timeline.json").read_text(encoding="utf-8"))
    frames = out / "frames"
    frames.mkdir(exist_ok=True)
    for old in frames.glob("*.png"):
        old.unlink()
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    for n, b in enumerate(tl["beats"], 1):
        t = b["at"] - tl["trim"] + max(0.3, min(b.get("act", b["dur"]), b["dur"] + 0.5) / 2)
        subprocess.run([ff, "-loglevel", "error", "-y", "-ss", f"{t:.2f}", "-i", str(final), "-frames:v", "1",
                        "-vf", "scale=320:-2", str(frames / f"{n:02d}_{b['id']}.png")], check=True)
    fs = sorted(frames.glob("*.png"))
    made = []
    for s in range(0, len(fs), 10):
        imgs = [Image.open(f) for f in fs[s : s + 10]]
        w, h = imgs[0].size
        sheet = Image.new("RGB", (w * 5 + 40, (h + 24) * 2 + 10), "white")
        d = ImageDraw.Draw(sheet)
        for i, (im, f) in enumerate(zip(imgs, fs[s : s + 10])):
            x, y = (i % 5) * (w + 10), (i // 5) * (h + 24)
            sheet.paste(im, (x, y + 20))
            d.text((x + 4, y + 4), f.stem, fill="black")
        path = out / f"sheet_{s // 10 + 1}.png"
        sheet.save(path)
        made.append(path)
    print("sheets:", ", ".join(str(p) for p in made))
    return made


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    sheets(Path(sys.argv[1]), Path(sys.argv[2]))
