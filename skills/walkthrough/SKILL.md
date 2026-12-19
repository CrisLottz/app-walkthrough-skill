---
name: walkthrough
description: Make a narrated, screen-recorded walkthrough video of a web app (product demo, training or onboarding tutorial, feature tour, a workflow shown role by role) — Playwright drives a real Chrome scene by scene, Kokoro (local TTS) narrates, ffmpeg assembles a 1600×900 MP4 with a subtitle track and an SRT; free, offline, repeatable, on fictitious data. Use when the user asks for "a demo video of our app", "a walkthrough / tutorial video", "un video demostrativo", "un video tutorial del sistema", "graba un recorrido de la app", or wants to show a business process on screen with a voice. For vertical TikTok-style explainers, use a different skill.
---

# App walkthrough videos

> **Paths:** `walkthrough.py` below means `python <this skill's folder>/scripts/walkthrough.py`. A project is a folder with `walkthrough.config.js` and the script (`scenes.js` or `scenes.<lang>.js`); outputs go to `<project>/out/<lang>/`. Keep projects outside the app's repository.

What the video is:
- the real app, recorded live in a headless Chrome at 1600×900 and 25 fps: no mocked screens;
- a drawn cursor that glides to each element, a ripple on every click, a highlight box on what the voice talks about, and full-screen title cards between steps;
- a local neural voice (Kokoro) that says one beat while the browser does that beat's actions;
- subtitles embedded as a track and as an `.srt` next to the MP4, loudness-normalized audio.

Everything is a script: change a sentence or an action and re-render, instead of recording again by hand.

## Rules

- **Fictitious data only.** Record against a local or staging copy seeded for the video, never against a database with real clients or employees. Reset it before every take (`reset` in the config) so every take starts from the same state.
- **The same code people will use.** Record the branch that is deployed (or about to be); say in the delivery which commit it was.
- **Nothing mocked.** Only the cursor, highlight, ripple and cards are added on top of the page.
- **Everything runs locally:** no API keys, no paid services, no tokens.

## 0. Setup (once per machine)

`walkthrough.py setup` creates the data folder (`%LOCALAPPDATA%\app-walkthrough\`, elsewhere `~/.local/share/app-walkthrough/`):
- a Python venv with `kokoro-onnx`, `soundfile`, `imageio-ffmpeg` (brings its own ffmpeg), `numpy`, `pillow`;
- the Kokoro v1.0 model (~355 MB, checksum verified);
- the recorder with `playwright-core`.

Needs Python 3.10+, Node 18+ and Google Chrome (or set `channel: null` and run `npx playwright-core install chromium` in the engine folder). Every other command runs `setup` quietly first.

## 1. Ask before writing

Ask in one message, offering defaults:
- **Who watches and what they should take away** (a client in a demo, a new employee, a sponsor). This decides the story and the length: ~8–10 beats per minute; a full workflow across roles fits in 6–8 minutes, a feature tour in 1–2.
- **The flow:** the roles involved and what each one does, start to end. Follow one record (one client, one order, one report) through every step: it is easier to follow than a tour of screens.
- **Language(s):** one take per language; the second one reuses the actions.
- **Voice:** default `af_heart` (English) and `ef_dora` (Spanish). Offer `walkthrough.py samples <lang>` to hear every voice of a language. Catalog: `reference/voices.md`.
- **The app:** URL, how to start it, how to log in as each role without a login screen, and how to reset its data. See `reference/config.md` for the usual answers (session cookies made by the backend, `createdb -T` from a seeded template).

## 2. Project

- `walkthrough.py new <dir>` copies the template; `walkthrough.py new <dir> --example` copies the Acme Expenses example (a small bilingual app with three roles, a full script and a config).
- Fill `walkthrough.config.js` (`reference/config.md`). Put session files and anything with credentials outside git.

## 3. Look before writing a scene

Locators that look right often miss. Before writing a beat, open the screen and read its accessibility tree:

```
walkthrough.py rehearse <project> --at <who>:<route> --probe
walkthrough.py rehearse <project> --until <beat id> --probe     # state after a beat, e.g. with a dialog open
```

`--at` alone runs no beat, so the first line works before any scene exists; add `--from`/`--until` to run beats after it.
`--probe` prints the ARIA tree (roles and accessible names, options of selects) of the open dialog or the page, and saves `probe.png`. Write locators from it: `getByRole('button', { name, exact: true })`, `getByLabel(name, { exact: true })`, scoped to the dialog when the page behind it has a field with the same name.

## 4. Write the script

Reference: `reference/scenes.md`. The essentials:
- One beat = one sentence or two of narration (`say`) + the actions that happen while it is said (`act`).
- `say` is for the ear: numbers, amounts and acronyms spelled out ("four hundred eighty-six dollars", "C R M"). `text` is the subtitle, written properly ("$486.20", "CRM"); omit it when equal.
- The first beat has `start: true`: it logs in and puts up the opening card with `instant` set; the video starts there.
- Change roles under a card: `h.card(...)` then `h.login(...)` in the same beat, and `h.uncard()` at the start of the next one. The card survives the reload.
- Highlight what the voice names (`h.spot`), in the order it names it.
- Keep each beat's actions shorter than its sentence. When they are longer, the next sentence waits and the video has a silence.

## 5. Rehearse, then take

- `walkthrough.py rehearse <project> [--from ID] [--until ID]`: runs the beats with no audio (each lasts as long as its actions) into `rehearsal.mp4`. Fast way to fix locators.
- `walkthrough.py take <project> --lang en[,es]`: narration (cached per beat) → reset → record → assemble → check → contact sheets. Outputs: `out/<lang>/<name>_<lang>.mp4` and `.srt`, `sheet_N.png`.
- The steps also run one by one: `tts`, `record`, `assemble`, `check`, `sheets`.

## 6. Read the check, fix, repeat

`check` lists every silence over 0.8 s with the overrun that caused it, and every run of white frames.
- **Silence after a beat** (actions longer than the voice): lengthen the sentence with useful words (preferred: the video stays natural), or remove waits. Do not speed up the voice.
- **Long silence after a save:** a wait for something that never shows; usually `h.toast()` with the wrong selector (`toast` in the config).
- **White frames:** see `reference/gotchas.md` (dev servers that render late; record against a production build).
- Look at every frame of the contact sheets: each highlight on the right element, no error states, no real data.

Repeat until `check` shows no silence over ~1 s (except a deliberate pause before a closing card) and 0 white runs. Kokoro only re-synthesizes the beats whose text changed.

## 7. Second language

- Same actions, labels in the other language. Take them from the app's own i18n dictionaries, never translate them by hand: the example's `scenes.js` reads `app/i18n.js`; for `*.en.ts` / `*.es.ts` dictionaries, `node <engine>/i18n_map.js <dir> en es <wanted.txt>` maps each English label to its translation.
- Write foreign product terms in `say` the way they sound in that language (Spanish: "Bílin" for Billing, "Lígal Ínteik" for Legal Intake) and keep the right spelling in `text`.
- Audio and subtitle tracks are tagged with the language (`spa`, `eng`, …).

## 8. Deliver

Report:
- the MP4 and SRT paths, duration, voice and language;
- the code version recorded (branch/commit) and that the data is fictitious;
- the `check` result (silences, white runs);
- that someone must listen to it once: the pipeline cannot judge pronunciation.

Keep the project folder: the next change is an edit and a new take.
