"""Checks a take: silences between beats and white frames.

Usage: python check.py <out dir> [video]   (default: the raw.mp4 in <out>/timeline.json)
- Silence: the gap between the end of one beat's voice and the start of the next. Reported over 0.8 s,
  with the overrun that caused it (the beat's actions took longer than its voice).
- White frame: an almost uniform, very light frame (mean > 238 and variance < 20 in gray at 160x90).
Exit code 0 always; the counts are printed on the last line as `check: <silences> silences, <runs> white runs`.
"""

import json
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np

GAP = 0.8


def check(out: Path, video: str | None = None) -> tuple[int, int]:
    tl = json.loads((out / "timeline.json").read_text(encoding="utf-8"))
    video = video or tl["video"]
    beats = tl["beats"]

    print(f"== Silences > {GAP} s ==")
    total_gap, silences = 0.0, 0
    for a, b in zip(beats, beats[1:]):
        gap = b["at"] - (a["at"] + a["dur"])
        total_gap += max(0.0, gap)
        if gap > GAP:
            silences += 1
            over = a.get("act", 0) - a["dur"]
            print(f"  after {a['id']:8} {gap:5.1f} s   (actions {a.get('act', 0):.1f} s, voice {a['dur']:.1f} s, overrun {over:+.1f})")
    span = beats[-1]["at"] + beats[-1]["dur"] - beats[0]["at"]
    print(f"  total silence {total_gap:.1f} s of {span:.1f} s")

    print("== White frames ==")
    W, H, FPS = 160, 90, 10
    trim = tl.get("trim", 0) if video == tl["video"] else 0
    p = subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-ss", f"{trim:.3f}", "-i", video,
         "-vf", f"fps={FPS},scale={W}:{H},format=gray", "-f", "rawvideo", "-"],
        capture_output=True, check=True,
    )
    frames = np.frombuffer(p.stdout, dtype=np.uint8).reshape(-1, H, W).astype(np.float32)
    mean = frames.mean(axis=(1, 2))
    var = frames.var(axis=(1, 2))
    white = np.where((mean > 238) & (var < 20))[0]
    runs = []
    for i in white:
        if runs and i == runs[-1][1] + 1:
            runs[-1][1] = i
        else:
            runs.append([i, i])
    for s, e in runs:
        print(f"  {s / FPS:7.1f} s - {(e + 1) / FPS:7.1f} s  ({(e - s + 1) / FPS:.1f} s)")
    print(f"  {len(runs)} white runs in {len(frames) / FPS:.1f} s of video")
    print(f"check: {silences} silences, {len(runs)} white runs")
    return silences, len(runs)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    check(Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else None)
