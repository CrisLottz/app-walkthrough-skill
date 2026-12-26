<p align="center">
  <img src="docs/brand/app-walkthrough-skill_logo_512.png" alt="The app-walkthrough-skill logo: a striped browser window that is also a speech bubble, with an eye" width="140">
</p>

<h1 align="center">app-walkthrough-skill</h1>

<p align="center">
  <b>An agent skill that films your web app and explains it.</b><br>
  Product demos, training videos and processes shown role by role:<br>
  a real browser, a local voice and subtitles, from a script you can run again.
</p>

<p align="center">
  <a href="CHANGELOG.md"><img alt="Version" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FCrisLottz%2Fapp-walkthrough-skill%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&prefix=v&label=version&style=flat-square&color=8C1D33"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/CrisLottz/app-walkthrough-skill?label=license&style=flat-square&color=8C1D33"></a>
  <img alt="runs: offline, free" src="https://img.shields.io/badge/runs-offline%2C%20free-8C1D33?style=flat-square">
</p>

<p align="center">
  <a href="https://www.agensi.io/skills/web-app-demo-tutorial-video-maker"><img alt="Agensi: listed" src="https://img.shields.io/badge/Agensi-listed-8C1D33?style=flat-square"></a>
  <a href="https://www.skills.sh/crislottz/app-walkthrough-skill/walkthrough"><img alt="skills.sh: listed" src="https://img.shields.io/badge/skills.sh-listed-8C1D33?style=flat-square"></a>
  <a href="https://www.skillsdirectory.com/skills/crislottz-walkthrough"><img alt="Skills Directory: listed" src="https://img.shields.io/badge/Skills%20Directory-listed-8C1D33?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://playwright.dev"><img alt="Playwright" src="https://img.shields.io/badge/Playwright-2A2E35?style=for-the-badge"></a>
  <img alt="Chrome" src="https://img.shields.io/badge/Chrome-2A2E35?style=for-the-badge&logo=googlechrome&logoColor=ECE7DC">
  <a href="https://huggingface.co/hexgrad/Kokoro-82M"><img alt="Kokoro TTS" src="https://img.shields.io/badge/Kokoro%20TTS-2A2E35?style=for-the-badge&logo=huggingface&logoColor=ECE7DC"></a>
  <a href="https://ffmpeg.org"><img alt="FFmpeg" src="https://img.shields.io/badge/FFmpeg-2A2E35?style=for-the-badge&logo=ffmpeg&logoColor=ECE7DC"></a>
  <br>
  <a href="https://nodejs.org"><img alt="Node.js" src="https://img.shields.io/badge/Node.js-2A2E35?style=for-the-badge&logo=nodedotjs&logoColor=ECE7DC"></a>
  <a href="https://www.python.org"><img alt="Python" src="https://img.shields.io/badge/Python-2A2E35?style=for-the-badge&logo=python&logoColor=ECE7DC"></a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#use">Use</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#data-and-privacy">Data and privacy</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <b>English</b> · <a href="README.es.md">Español</a>
</p>

An agent skill that records a **narrated walkthrough video of your web app**: product demos, training and onboarding videos, a business process shown role by role. Your agent writes the script, [Playwright](https://playwright.dev/) drives a real Chrome scene by scene, [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) narrates with a local neural voice, and ffmpeg assembles an MP4 with subtitles.

It is free and offline: no API keys, no paid voices, no screen-recording app. And it is repeatable: the video is a script, so when the app changes you edit a sentence and render again instead of recording again by hand.

<p align="center">
  <a href="https://github.com/CrisLottz/app-walkthrough-skill/releases/download/demo-v1/acme_expenses_walkthrough_en.mp4"><img src="docs/en/demo.gif" width="820" alt="Animated preview: the cursor creates an expense report and the policy check is highlighted"></a>
</p>
<p align="center">
  <img src="docs/en/step1.jpg" width="270" alt="An employee fills in a new expense report">
  <img src="docs/en/step2.jpg" width="270" alt="The manager approves it with a comment">
  <img src="docs/en/step3.jpg" width="270" alt="The history keeps every step">
</p>

<p align="center"><b><a href="https://github.com/CrisLottz/app-walkthrough-skill/releases/download/demo-v1/acme_expenses_walkthrough_en.mp4">▶ Watch the demo with sound</a></b> (1:34, MP4)<br><sub>Recorded from <a href="skills/walkthrough/examples/acme-expenses/scenes.js"><code>examples/acme-expenses</code></a>, a small fictitious app included in the repo. Voice <code>af_heart</code>.</sub></p>

## What you get

- **The real app, recorded live.** Headless Chrome at 1600×900 and a constant 25 fps. Nothing is mocked: only the cursor, the click ripple, the highlight box and the title cards are drawn on top.
- **A narrator in sync with the screen.** The script is a list of beats: one or two sentences and the actions that happen while they are said. Each action starts with its sentence.
- **Video, subtitles and checks.**
  - An MP4 (H.264, loudness-normalized AAC) with an embedded subtitle track, plus an `.srt` next to it.
  - A check of the take: every silence over 0.8 s with its cause, and every white frame.
  - Contact sheets with one frame per beat.
- **Any number of languages.** One take per language, same actions. Labels come from your app's own i18n dictionaries, never from a hand translation.
- **Multi-role flows.** Change user under a title card without ever showing a login screen. Follow one record (an order, a case, a report) through every role that touches it.

## How it works

```
scenes.js ──► record.js --dump ──► beats.json ──► Kokoro (local TTS) ──► one WAV per beat + its duration
                                                                                     │
reset the data ──► record.js: Playwright runs each beat for as long as its sentence ◄┘
                   Chrome screencast (CDP) ──► ffmpeg at a constant 25 fps ──► raw.mp4 + timeline.json
                                                                                     │
assemble.py: narration placed at each beat's real start + SRT + loudnorm + H.264 ◄───┘
                                                                                     │
check.py (silences, white frames) + sheets.py (one frame per beat) ◄─────────────────┘
```

A beat:

```js
{
  id: 'b04',
  say: 'She enters the amount, four hundred eighty-six dollars and twenty cents, and attaches the receipt.',
  text: 'She enters the amount, $486.20, and attaches the receipt.',
  act: async (h) => {
    await h.type(h.page.getByLabel('Amount (USD)', { exact: true }), '486.20');
    await h.click(h.page.getByRole('button', { name: 'Attach receipt', exact: true }));
    await h.spot(h.page.locator('.policy'), 2600);
  },
}
```

- **`say`** is what the voice reads, with numbers and acronyms spelled out.
- **`text`** is the subtitle.
- **`act`** is plain Playwright through a small helper (`login`, `card`, `click`, `type`, `pick`, `spot`, `toast`…). Full reference: [`reference/scenes.md`](skills/walkthrough/reference/scenes.md).

Each beat lasts as long as its sentence. If its actions take longer, the next sentence starts late and the check reports the gap and its cause. Then you lengthen the sentence or trim the actions, and take again. Kokoro only re-synthesizes the sentences that changed.

## Install

Requirements:
- Python 3.10+, [Node.js](https://nodejs.org/) 18+ and Google Chrome.
- Tested on Windows 11. The code paths are the same on Linux and macOS, but they have not been tested there.

**As a Claude Code plugin:**

```
/plugin marketplace add CrisLottz/app-walkthrough-skill
/plugin install app-walkthrough@app-walkthrough-skill
```

**With the [skills CLI](https://skills.sh)**, for other agents that read `SKILL.md` skills:

```
npx skills add CrisLottz/app-walkthrough-skill
```

**Or by hand.** Clone the repo and link `skills/walkthrough` into your agent's skills folder, e.g. `~/.claude/skills/walkthrough` (a junction on Windows: `New-Item -ItemType Junction`).

**The first run sets itself up** (`walkthrough.py setup`, a few minutes). Everything goes to `%LOCALAPPDATA%\app-walkthrough` (Windows) or `~/.local/share/app-walkthrough`, never into the repo.

### What it installs, sends and downloads

- **Installs, once:**
  - a Python venv with `kokoro-onnx` 0.6.1, `soundfile`, `imageio-ffmpeg` (brings its own ffmpeg), `numpy` and `pillow`, from PyPI;
  - `playwright-core` from npm, with `npm ci`, so exactly the version in [`engine/package-lock.json`](skills/walkthrough/engine/package-lock.json).
- **Downloads:** the Kokoro v1.0 model (~355 MB) from the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). It is checked against the SHA-256 in `walkthrough.py`.
- **Sends:** nothing. The voice runs on your CPU, and the browser only opens the app URL you configure. There is no telemetry, and no API keys or accounts are needed.
- **Writes:** takes to `<project>/out/<lang>/`.

## Use

Ask your agent for a walkthrough video of your app ("make a 2-minute demo of the approval flow for the sales team", "un video tutorial del módulo de facturación en español"). It will ask:
- who watches it;
- which flow to show and the roles in it;
- the language and the voice;
- how to start the app, log in as each role, and reset its data.

Then it writes the script and rehearses it, records the take, and fixes what the check finds.

You can also drive it yourself (`walkthrough.py` = `python skills/walkthrough/scripts/walkthrough.py`):

```bash
walkthrough.py new my-demo --example       # copy the Acme Expenses example
walkthrough.py rehearse my-demo --probe    # dry run; prints the accessibility tree at the end
walkthrough.py take my-demo --lang en,es   # narrate, record, assemble, check and make contact sheets
walkthrough.py samples es                  # hear every Spanish voice
```

| Command | What it does |
|---|---|
| `setup` | Venv, Kokoro model and recorder (once; the other commands run it quietly). |
| `new <dir> [--example]` | A project from the template, or the full example. |
| `samples <lang>` | One sample per voice of a language. [Voice catalog](skills/walkthrough/reference/voices.md). |
| `rehearse <project> [--from ID] [--until ID] [--at who:route] [--probe]` | Runs beats without audio into `rehearsal.mp4`, for fixing locators fast. |
| `tts`, `record`, `assemble`, `check`, `sheets` | The steps of a take, one at a time. |
| `take <project> [--lang en,es]` | All the steps, for each language. |

A project is a folder with `walkthrough.config.js` and its script. The config holds the app URL, viewport, voices, sessions per role, reset command, server command and colors ([`reference/config.md`](skills/walkthrough/reference/config.md)).

## Data and privacy

- **Record on fictitious data only:** a local or staging copy seeded for the video, reset before every take, so every take starts from the same state. Never record against a database with real people in it.
- **Log in with sessions made ahead of time** (e.g. Django's `force_login` for each fictitious user), so the video never shows a password field. The sessions file stays out of git.
- **Nothing leaves your machine:** the voice is local, and the browser only talks to your app.

## Lessons built in

This came out of a real project: two ~8-minute walkthroughs, English and Spanish, of an internal business app. Each problem found there was measured on the final files and is now handled:

- **White frames on every reload.** The overlay now installs as soon as `<html>` exists, and takes are recorded against a production build, not a dev server.
- **7–9 s silences after saves.** A broad `[role=status]` wait matched a hidden element, so the toast wait now uses the app's own class.
- **Frames only when something changes.** The screencast sends frames only on changes, so a ticker repeats the last frame to keep a constant 25 fps in sync with the narration.
- **The voice is faster than the clicks.** The check names the beat and its overrun. Lengthen the sentence; don't speed up the voice.
- **Locators that look right but miss** (radio-role buttons, duplicate labels in a dialog and the page behind it). `--probe` prints the real accessibility tree first.

More in [`reference/gotchas.md`](skills/walkthrough/reference/gotchas.md).

## More projects

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/tiktok-video-skill"><img src="https://raw.githubusercontent.com/CrisLottz/tiktok-video-skill/main/docs/brand/tiktok-video-skill_social_preview.jpg" alt="TikTok Video Skill"></a><br>
      <a href="https://github.com/CrisLottz/tiktok-video-skill"><b>TikTok Video Skill</b></a><br>
      Your AI agent turns an explanation into a vertical video with a voice.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/wayfinder"><img src="https://raw.githubusercontent.com/CrisLottz/wayfinder/main/docs/brand/wayfinder_social_preview.jpg" alt="Wayfinder"></a><br>
      <a href="https://github.com/CrisLottz/wayfinder"><b>Wayfinder</b></a><br>
      A local voice agent for Windows: ask it where something is and it shows you.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/vaultscapes"><img src="https://raw.githubusercontent.com/CrisLottz/vaultscapes/main/docs/brand/vaultscapes_social_preview.jpg" alt="Vaultscapes"></a><br>
      <a href="https://github.com/CrisLottz/vaultscapes"><b>Vaultscapes</b></a><br>
      Your Obsidian vault as a galaxy, a brain or a synoptic chart.
    </td>
  </tr>
</table>

## License

MIT. Third-party pieces keep their own licenses:
- Kokoro-82M: Apache-2.0.
- kokoro-onnx: MIT.
- Playwright: Apache-2.0.
- ffmpeg: through imageio-ffmpeg.

Acme Expenses and everyone in it are fictitious.
