#!/usr/bin/env python3
"""Narrated walkthrough videos of a web app: Playwright records, Kokoro narrates, ffmpeg assembles.

Usage: python walkthrough.py <command> ...
  setup                                  create the data folder: venv, Kokoro model, recorder (once per machine)
  new <dir> [--example]                  start a project from the template (or from the Acme Expenses example)
  samples <lang> [--text "..."]          one audio sample per Kokoro voice of a language (en, es, fr, it, pt, hi, ja, zh)
  tts <project> [--lang en]              narration of every beat (cached per beat)
  rehearse <project> [--lang en] [--from ID] [--until ID] [--at WHO:ROUTE] [--probe] [--audio]
                                         run beats without recording a take; --probe prints the accessibility tree
  record <project> [--lang en]           reset the data, record a take (raw.mp4 + timeline.json)
  assemble <project> [--lang en]         final MP4 + SRT in <project>/out/<lang>/
  check <project> [--lang en]            silences over 0.8 s and white frames
  sheets <project> [--lang en]           contact sheets, one frame per beat
  take <project> [--lang en,es]          tts + record + assemble + check + sheets, for each language
Only the standard library is used here; the heavy work runs in the venv and in Node.
"""

import hashlib
import json
import os
import shutil
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
SCRIPTS = SKILL / "scripts"
ENGINE_SRC = SKILL / "engine"
DATA = Path(os.environ["LOCALAPPDATA"]) / "app-walkthrough" if os.name == "nt" else Path.home() / ".local/share/app-walkthrough"
VENV = DATA / "venv"
PY = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
MODELS = DATA / "models"
ENGINE = DATA / "engine"
PACKAGES = ["kokoro-onnx==0.6.1", "soundfile", "imageio-ffmpeg", "numpy", "pillow"]
MODEL_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
MODEL_FILES = {
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
NODE = shutil.which("node") or "node"
NPM = shutil.which("npm") or "npm"


def run(cmd, **kw):
    """Run a command and stop on failure, showing what failed."""
    r = subprocess.run([str(c) for c in cmd], **kw)
    if r.returncode:
        sys.exit(f"failed ({r.returncode}): {' '.join(str(c) for c in cmd[:4])} ...")
    return r


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


# ── setup ─────────────────────────────────────────────────────────────────────

def sync_engine():
    """Copy the recorder to the data folder; `npm ci` (the exact versions in package-lock.json) only when it changed."""
    ENGINE.mkdir(parents=True, exist_ok=True)
    for f in ENGINE_SRC.iterdir():
        if f.is_file():
            shutil.copy2(f, ENGINE / f.name)
    stamp = ENGINE / ".package.sha256"
    want = sha256(ENGINE / "package-lock.json")
    if not (ENGINE / "node_modules").exists() or not stamp.exists() or stamp.read_text() != want:
        print("npm ci (playwright-core) ...")
        run([NPM, "ci", "--no-audit", "--no-fund", "--loglevel=error"], cwd=ENGINE, shell=os.name == "nt")
        stamp.write_text(want)


def setup(quiet=False):
    if not PY.exists():
        print("creating the venv in", VENV)
        run([sys.executable, "-m", "venv", VENV])
    stamp = VENV / ".packages"
    if not stamp.exists() or stamp.read_text() != " ".join(PACKAGES):
        print("installing", ", ".join(PACKAGES), "...")
        run([PY, "-m", "pip", "install", "-q", "--disable-pip-version-check", *PACKAGES])
        stamp.write_text(" ".join(PACKAGES))
    MODELS.mkdir(parents=True, exist_ok=True)
    for name, digest in MODEL_FILES.items():
        dest = MODELS / name
        if dest.exists():
            continue
        print(f"downloading {name} ...")
        part = dest.with_suffix(dest.suffix + ".part")
        urllib.request.urlretrieve(MODEL_URL + name, part)
        if sha256(part) != digest:
            part.unlink()
            sys.exit(f"{name}: checksum mismatch, download discarded")
        os.replace(part, dest)
    if not shutil.which("node"):
        sys.exit("Node.js 18+ is required (https://nodejs.org)")
    sync_engine()
    if not quiet:
        print("ready:", DATA)
        print("  ffmpeg:", ffmpeg())
        chrome = subprocess.run([NODE, "-e", "const{chromium}=require('playwright-core');console.log(chromium.executablePath())"],
                                cwd=ENGINE, capture_output=True, text=True)
        print("  playwright-core:", "ok" if chrome.returncode == 0 else chrome.stderr.strip()[:200])
        print("  the recorder uses the installed Google Chrome by default (config `channel`).")


def ffmpeg() -> str:
    return subprocess.run([PY, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                          capture_output=True, text=True, check=True).stdout.strip()


# ── project helpers ───────────────────────────────────────────────────────────

def arg(args, name, default=None):
    return args[args.index(name) + 1] if name in args else default


def project_of(args) -> Path:
    if not args or args[0].startswith("--"):
        sys.exit("give the project folder")
    p = Path(args[0]).resolve()
    if not (p / "walkthrough.config.js").exists():
        sys.exit(f"{p} has no walkthrough.config.js (start one with `new`)")
    return p


def config(project: Path) -> dict:
    r = run([NODE, ENGINE / "record.js", project, "--config"], capture_output=True, text=True, cwd=ENGINE)
    return json.loads(r.stdout)


def languages(project: Path, args) -> list[str]:
    cfg = config(project)
    given = arg(args, "--lang")
    langs = given.split(",") if given else list((cfg.get("languages") or {"en": {}}).keys())[:1]
    return [lang.strip() for lang in langs if lang.strip()]


def out_dir(project: Path, lang: str) -> Path:
    return project / "out" / lang


def final_path(project: Path, lang: str) -> Path:
    cfg = config(project)
    slug = cfg.get("name") or project.name
    return out_dir(project, lang) / f"{slug}_{lang}.mp4"


def recorder(project: Path, lang: str, *extra):
    env = {**os.environ, "FFMPEG": ffmpeg()}
    run([NODE, ENGINE / "record.js", project, "--lang", lang, *extra], cwd=ENGINE, env=env)


class Server:
    """Starts the app from the config's `serve` block when it is not running yet, and stops only what it started."""

    def __init__(self, project: Path):
        self.cfg = config(project).get("serve")
        self.project = project
        self.proc = None

    def up(self, url):
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                return r.status < 500
        except Exception:
            return False

    def __enter__(self):
        if not self.cfg:
            return self
        url = self.cfg["url"]
        if self.up(url):
            print("using the app already running at", url)
            return self
        cmd = self.cfg["cmd"]
        if isinstance(cmd, list) and cmd[0] in ("python", "python3"):
            cmd = [sys.executable, *cmd[1:]]  # the same Python that runs this script, whatever it is called here
        cwd = self.project / self.cfg.get("cwd", ".")
        print("starting the app:", cmd if isinstance(cmd, str) else " ".join(cmd))
        # On POSIX the server gets its own process group, so __exit__ can stop the shell and everything it started.
        self.proc = subprocess.Popen(cmd, cwd=cwd, shell=isinstance(cmd, str),
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                     start_new_session=os.name != "nt")
        for _ in range(120):
            if self.up(url):
                return self
            if self.proc.poll() is not None:
                sys.exit("the app's server exited; run its `serve.cmd` by hand to see why")
            time.sleep(0.5)
        self.__exit__()
        sys.exit(f"the app did not answer at {url} within 60 s")

    def __exit__(self, *exc):
        if not self.proc or self.proc.poll() is not None:
            return
        if os.name == "nt":
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(self.proc.pid)], capture_output=True)
            self.proc.wait(timeout=10)
            return
        # A string `cmd` runs under /bin/sh, and `npm run preview` starts more processes below it: terminating only
        # the shell could leave the real server on its port. Stop the whole group, and kill it if it lingers.
        group = self.proc.pid
        if not self._signal(group, signal.SIGTERM):
            return
        deadline = time.monotonic() + 10
        while self._signal(group, 0) and time.monotonic() < deadline:
            time.sleep(0.2)
        if self._signal(group, 0):
            self._signal(group, signal.SIGKILL)
        self.proc.wait(timeout=5)

    def _signal(self, group, sig) -> bool:
        """Send `sig` to the group; False when no process of it is left. Signal 0 only checks."""
        self.proc.poll()  # reap the shell first, or its zombie would count as alive
        try:
            os.killpg(group, sig)
            return True
        except ProcessLookupError:
            return False


def reset(project: Path):
    cmd = config(project).get("reset")
    if cmd:
        print("reset:", cmd)
        run(cmd if isinstance(cmd, list) else [cmd], shell=isinstance(cmd, str), cwd=project)


# ── commands ──────────────────────────────────────────────────────────────────

def cmd_new(args):
    if not args:
        sys.exit("usage: new <dir> [--example]")
    dest = Path(args[0]).resolve()
    if dest.exists() and any(dest.iterdir()):
        sys.exit(f"{dest} is not empty")
    src = SKILL / ("examples/acme-expenses" if "--example" in args else "templates/project")
    shutil.copytree(src, dest, dirs_exist_ok=True, ignore=shutil.ignore_patterns("out"))
    print("project:", dest)


def cmd_samples(args):
    setup(quiet=True)
    if not args:
        sys.exit("usage: samples <lang> [--text ...]")
    out = DATA / "samples" / args[0]
    extra = [arg(args, "--text")] if "--text" in args else []
    run([PY, SCRIPTS / "tts_kokoro.py", "--samples", MODELS, args[0], out, *extra])


def tts(project: Path, lang: str, args=()):
    cfg = (config(project).get("languages") or {}).get(lang, {})
    voice = arg(list(args), "--voice") or cfg.get("voice") or ("ef_dora" if lang == "es" else "af_heart")
    speed = arg(list(args), "--speed") or str(cfg.get("speed", 1.0))
    run([NODE, ENGINE / "record.js", project, "--lang", lang, "--dump"], cwd=ENGINE)
    run([PY, SCRIPTS / "tts_kokoro.py", out_dir(project, lang), MODELS, voice, speed])


def cmd_tts(args):
    setup(quiet=True)
    project = project_of(args)
    for lang in languages(project, args):
        tts(project, lang, args)


def cmd_rehearse(args):
    setup(quiet=True)
    project = project_of(args)
    lang = languages(project, args)[0]
    extra = []
    for name in ("--from", "--until", "--at"):
        if name in args:
            extra += [name, arg(args, name)]
    if "--probe" in args:
        extra.append("--probe")
    if "--audio" in args:
        tts(project, lang)
    else:
        extra.append("--dry")
    with Server(project):
        recorder(project, lang, *extra)


def record(project: Path, lang: str):
    reset(project)
    with Server(project):
        recorder(project, lang)


def cmd_record(args):
    setup(quiet=True)
    project = project_of(args)
    for lang in languages(project, args):
        record(project, lang)


def assemble(project: Path, lang: str) -> Path:
    final = final_path(project, lang)
    run([PY, SCRIPTS / "assemble.py", out_dir(project, lang), final, lang])
    return final


def cmd_assemble(args):
    setup(quiet=True)
    project = project_of(args)
    for lang in languages(project, args):
        assemble(project, lang)


def cmd_check(args):
    setup(quiet=True)
    project = project_of(args)
    for lang in languages(project, args):
        run([PY, SCRIPTS / "check.py", out_dir(project, lang)])


def cmd_sheets(args):
    setup(quiet=True)
    project = project_of(args)
    for lang in languages(project, args):
        run([PY, SCRIPTS / "sheets.py", out_dir(project, lang), final_path(project, lang)])


def cmd_take(args):
    setup(quiet=True)
    project = project_of(args)
    for lang in languages(project, args):
        print(f"\n===== {lang} =====")
        tts(project, lang, args)
        record(project, lang)
        final = assemble(project, lang)
        run([PY, SCRIPTS / "check.py", out_dir(project, lang)])
        run([PY, SCRIPTS / "sheets.py", out_dir(project, lang), final])
        print("final:", final)


COMMANDS = {
    "setup": lambda a: setup(),
    "new": cmd_new,
    "samples": cmd_samples,
    "tts": cmd_tts,
    "rehearse": cmd_rehearse,
    "record": cmd_record,
    "assemble": cmd_assemble,
    "check": cmd_check,
    "sheets": cmd_sheets,
    "take": cmd_take,
}

if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in COMMANDS:
        sys.exit(__doc__)
    COMMANDS[sys.argv[1]](sys.argv[2:])
