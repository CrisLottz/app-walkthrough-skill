"""Narration for every beat with Kokoro (local, CPU), plus its duration.

Usage: python tts_kokoro.py <out dir> <models dir> <voice> [speed]
Reads <out>/beats.json and writes <out>/audio/<id>.wav and <out>/durations.json.
Only re-synthesizes the beats whose text, voice or speed changed (hash in <id>.key):
Kokoro takes about 1 s of compute per second of audio.

       python tts_kokoro.py --samples <models dir> <lang> <out dir> [text]
Writes one sample per voice of that language, to choose a voice by ear.
"""

import hashlib
import json
import sys
import time
from pathlib import Path

import soundfile as sf
from kokoro_onnx import Kokoro

# Kokoro v1.0 voices start with a letter that names their language.
KOKORO_LANG = {"a": "en-us", "b": "en-gb", "e": "es", "f": "fr-fr", "h": "hi", "i": "it", "j": "ja", "p": "pt-br", "z": "cmn"}
PREFIXES = {"en": "ab", "es": "e", "fr": "f", "hi": "h", "it": "i", "ja": "j", "pt": "p", "zh": "z"}
SAMPLE = {
    "en": "Welcome to the walkthrough. In this video we follow one request from the moment it is created "
    "until it is done, and each step belongs to a different role.",
    "es": "Bienvenidos al recorrido. En este video seguimos una solicitud desde que se crea "
    "hasta que se completa, y cada paso le toca a un rol distinto.",
}
PAUSE = 0.35  # seconds between sentences inside a beat


def load(models: Path) -> Kokoro:
    return Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))


def narrate(out: Path, models: Path, voice: str, speed: float = 1.0) -> dict:
    if voice[0] not in KOKORO_LANG:
        sys.exit(f"unknown Kokoro voice {voice!r}")
    lang = KOKORO_LANG[voice[0]]
    audio = out / "audio"
    audio.mkdir(parents=True, exist_ok=True)
    kokoro = None  # loading the model takes a few seconds: skip it when every beat is cached
    beats = json.loads((out / "beats.json").read_text(encoding="utf-8"))
    durations = {}
    for b in beats:
        wav = audio / f"{b['id']}.wav"
        tag = audio / f"{b['id']}.key"
        key = hashlib.sha1(f"kokoro|{voice}|{speed}|{b['say']}".encode()).hexdigest()
        if not (wav.exists() and tag.exists() and tag.read_text() == key):
            kokoro = kokoro or load(models)
            samples, rate = kokoro.create(b["say"], voice=voice, speed=speed, lang=lang, sentence_pause=PAUSE)
            sf.write(str(wav), samples, rate, subtype="PCM_16")
            tag.write_text(key)
            print(b["id"], "new,", end=" ")
        info = sf.info(str(wav))
        durations[b["id"]] = round(info.frames / info.samplerate, 3)
        print(b["id"], durations[b["id"]], "s")
    (out / "durations.json").write_text(json.dumps(durations, indent=2), encoding="utf-8")
    print("total narration:", round(sum(durations.values()), 1), "s")
    return durations


def samples(models: Path, lang: str, out: Path, text: str | None = None) -> None:
    kokoro = load(models)
    text = text or SAMPLE.get(lang) or SAMPLE["en"]
    out.mkdir(parents=True, exist_ok=True)
    voices = [v for v in kokoro.get_voices() if v[0] in PREFIXES.get(lang, lang[:1])]
    if not voices:
        sys.exit(f"no Kokoro voices for {lang!r}")
    for v in voices:
        t = time.time()
        s, sr = kokoro.create(text, voice=v, speed=1.0, lang=KOKORO_LANG[v[0]], sentence_pause=PAUSE)
        sf.write(str(out / f"{v}.wav"), s, sr, subtype="PCM_16")
        print(f"{v:12} {len(s) / sr:5.1f} s of audio in {time.time() - t:.1f} s")
    print("samples in", out)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--samples":
        samples(Path(a[1]), a[2], Path(a[3]), a[4] if len(a) > 4 else None)
    elif len(a) >= 3:
        narrate(Path(a[0]), Path(a[1]), a[2], float(a[3]) if len(a) > 3 else 1.0)
    else:
        sys.exit(__doc__)
