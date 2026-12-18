"""Joins the recording with the narration and the subtitles.

Usage: python assemble.py <out dir> <final.mp4> [language code, e.g. en]
Reads <out>/timeline.json, <out>/beats.json and <out>/audio/*.wav.
Writes <out>/narration.wav, <out>/subs.srt and the final MP4 (H.264 + AAC + a subtitle track).
"""

import json
import re
import subprocess
import sys
import wave
from array import array
from pathlib import Path

import imageio_ffmpeg

# ISO 639-2 tags for the audio and subtitle tracks, so players show the right language.
ISO = {"en": "eng", "es": "spa", "fr": "fra", "it": "ita", "pt": "por", "de": "deu", "hi": "hin", "ja": "jpn", "zh": "zho"}


def ts(sec):
    ms = int(round(sec * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def wrap(text, width=44):
    words, lines, line = text.split(), [], ""
    for w in words:
        if line and len(line) + 1 + len(w) > width:
            lines.append(line)
            line = w
        else:
            line = f"{line} {w}".strip()
    lines.append(line)
    return lines


def chunks(text, limit=88):
    """One or two sentences per cue, at most two lines of ~44 characters."""
    parts = re.split(r"(?<=[.!?:])\s+", text)
    out, cur = [], ""
    for p in parts:
        if cur and len(cur) + 1 + len(p) > limit:
            out.append(cur)
            cur = p
        else:
            cur = f"{cur} {p}".strip()
    if cur:
        out.append(cur)
    # A part that is still too long is cut at a comma, else at a space.
    final_parts = []
    for c in out:
        while len(c) > limit:
            cut = c.rfind(", ", 0, limit)
            if cut < 20:
                cut = c.rfind(" ", 0, limit)
            final_parts.append(c[: cut + 1].strip())
            c = c[cut + 1 :].strip()
        final_parts.append(c)
    return final_parts


def assemble(out: Path, final: Path, lang: str = "en") -> Path:
    iso = ISO.get(lang[:2], "und")
    tl = json.loads((out / "timeline.json").read_text(encoding="utf-8"))
    texts = {b["id"]: b["text"] for b in json.loads((out / "beats.json").read_text(encoding="utf-8"))}
    trim, end = tl["trim"], tl["end"]
    total = end - trim + 0.3

    # 1. Narration: each beat's audio at the second its beat started in the recording.
    with wave.open(str(out / "audio" / f"{tl['beats'][0]['id']}.wav"), "rb") as wf:
        rate = wf.getframerate()
    buf = array("h", bytes(2 * int(total * rate)))
    for b in tl["beats"]:
        with wave.open(str(out / "audio" / f"{b['id']}.wav"), "rb") as wf:
            clip = array("h", wf.readframes(wf.getnframes()))
        start = int((b["at"] - trim) * rate)
        for i, v in enumerate(clip):
            j = start + i
            if j < len(buf):
                buf[j] = max(-32768, min(32767, buf[j] + v))
    with wave.open(str(out / "narration.wav"), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(rate)
        wf.writeframes(buf.tobytes())

    # 2. Subtitles: each beat's text split into cues, timed in proportion to their length.
    cues, n = [], 1
    for b in tl["beats"]:
        parts = chunks(texts[b["id"]])
        start = b["at"] - trim
        total_chars = sum(len(p) for p in parts)
        for p in parts:
            d = b["dur"] * len(p) / total_chars
            cues.append(f"{n}\n{ts(start)} --> {ts(start + d)}\n" + "\n".join(wrap(p)) + "\n")
            start += d
            n += 1
    srt = out / "subs.srt"
    srt.write_text("\n".join(cues), encoding="utf-8")

    # 3. Final video: H.264 + AAC (loudness-normalized) + a subtitle track.
    # The screencast's JPEGs are full range; players expect TV range, so the levels are converted.
    final.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y",
        "-ss", f"{trim:.3f}", "-i", tl["video"],
        "-i", str(out / "narration.wav"),
        "-i", str(srt),
        "-map", "0:v", "-map", "1:a", "-map", "2:s",
        "-t", f"{total:.3f}",
        "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-color_range", "tv",
        "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "160k",
        "-c:s", "mov_text", "-metadata:s:s:0", f"language={iso}", "-metadata:s:a:0", f"language={iso}",
        "-movflags", "+faststart", str(final),
    ]
    subprocess.run(cmd, check=True)
    final.with_suffix(".srt").write_text(srt.read_text(encoding="utf-8"), encoding="utf-8")
    print("done:", final, f"{total:.1f} s,", len(cues), "subtitles")
    return final


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    assemble(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else "en")
