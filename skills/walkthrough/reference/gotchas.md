# Lessons from the first real videos

These came up while recording two ~8-minute walkthroughs (English and Spanish) of a real business app, and each one is now handled by the engine or by a rule in the skill. They were found by measuring the final files, not by watching them.

## White frames on every reload (~0.8 s)

- **Cause:** the overlay (cursor, cards) waited for `DOMContentLoaded`. In a Vite dev server that event waits for every module, so each login or reload showed a blank page before the card came back.
- **Fix, in two parts:** the overlay installs itself as soon as `<html>` exists (a `MutationObserver` on `document`), and the takes are recorded against a production build (`vite build` + `vite preview`), not the dev server.
- **Measured by:** `check` (mean > 238 and variance < 20 on 160×90 gray frames at 10 fps). Both final videos ended with 0 white frames.

## 7–9 s silences after saves

- **Cause:** "wait for the toast" used `[role=status]`. That also matched the case status bar and a hidden screen-reader text, so the wait ran to its timeout on an invisible element.
- **Fix:** wait on the toast's own class (`toast` in the config).

## Locators that look right but miss

- Some buttons are `role="radio"`; timeline filters are `role="tab"`.
- A label like "Priority" can also match a dialog's `aria-label`: use `exact: true`.
- A field nested in its `<label>` gets its value in its accessible name.
- Two fields with the same label: the dialog's and the filter behind it. Scope to the dialog.
- **Rule:** dump the screen with `rehearse --probe` before writing a scene.

## State that leaks between scenes

Search boxes and filters saved in `sessionStorage` carried an earlier search into a later scene. Type the new search explicitly.

## Clicks that land where the button used to be

After an action that re-renders a list, wait ~0.7 s before computing the next click point.

## The voice is faster than the actions

Kokoro speaks faster than Piper: the same script left 11 overruns. Lengthening the sentences with useful words closed them; the voice speed was left at 1.0.

## The screencast only sends frames when something changes

ffmpeg reads the piped JPEGs at a fixed frame rate, so feeding it only the frames Chrome sends would squeeze every still moment out of the video and break the sync with the narration. The recorder writes a constant 25 fps instead: a ticker repeats the last frame until the next one arrives.

## Full-range frames

The screencast's JPEGs are full range (0–255), while H.264 players expect TV range (16–235). Without a conversion, whites and blacks clip and the contrast is off. `assemble` converts the levels (`scale=in_range=pc:out_range=tv`) and tags the stream as TV range.

## Spell-check squiggles

Text typed in a second language got red squiggles from Chrome's English spell checker. The overlay sets `spellcheck="false"` on `<html>`, which every field inherits unless the app sets it again.

## Second language

- UI labels come from the app's i18n dictionaries, never from a hand translation: a hand-translated label is a locator that misses.
- Foreign terms in the narration are written the way they sound in that language, so the voice does not read them with its own rules ("Bílin" for Billing in Spanish), while the subtitles keep the right spelling.
- Tag the audio and subtitle tracks with the language (`spa`, `eng`).

## Data

A dedicated seeded database, cloned from a template before every take, so every take starts from the same state. Never record against a database with real clients.
