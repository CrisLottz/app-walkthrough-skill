# walkthrough.config.js

```js
module.exports = {
  name: 'acme_expenses_walkthrough',       // file name of the final video: out/<lang>/<name>_<lang>.mp4
  app: 'http://localhost:4173/#/',         // base URL; login and go append the route
  viewport: { width: 1600, height: 900 },  // also the video size
  fps: 25,
  channel: 'chrome',                       // installed Google Chrome; null = Playwright's own Chromium
  languages: {
    en: { voice: 'af_heart', speed: 1.0, locale: 'en-US' },
    es: { voice: 'ef_dora', speed: 1.0, locale: 'es-ES' },
  },
  storage: { 'app.lang': '{lang}', 'app.theme': 'light' },  // localStorage before every page load
  session: { cookie: 'sessionid', url: 'http://localhost:8000' },
  sessions: 'sessions.json',               // or an object: { maya: '<cookie value>', ... }
  toast: '.toast',
  safeTop: 90,
  serve: { cmd: 'npm run preview -- --port 4173', cwd: '../my-app', url: 'http://localhost:4173/' },
  reset: 'dropdb --force app_video && createdb -T app_video_base app_video',
  brand: { accent: '#F59E0B', card: '#0F172A', kicker: '#FCD34D', titleFont: 'Georgia,serif' },
  login: async (h, who, route) => { /* optional: replaces the cookie login */ },
};
```

| Key | Default | What it does |
|---|---|---|
| `name` | folder name | Base name of the final MP4 and SRT. |
| `app` | — | Base URL. Routes are appended as given (`'reports'`, `'cases/7/summary'`). |
| `viewport` | 1600×900 | Browser and video size. 1600×900 keeps text readable on a laptop screen and in a meeting. |
| `fps` | 25 | Constant frame rate of the recording. |
| `channel` | `'chrome'` | Browser channel for Playwright. |
| `languages` | — | Per language: Kokoro `voice`, `speed` (1.0 recommended) and the browser `locale`. |
| `storage` | `{}` | localStorage keys set before the app's code runs on every page: language, theme, dismissed tours and banners. `{lang}` is replaced. |
| `session` | — | Cookie name and the URL it belongs to (usually the API's origin). |
| `sessions` | — | Key → cookie value, or key → list of full Playwright cookie objects. An object or a JSON file path. Keep the file out of git. |
| `toast` | `'.toast'` | Selector of the app's toast. Use its own class: a broad `[role=status]` may also match a hidden element and wait for its whole timeout. |
| `safeTop` | 90 | Height of a sticky header, so highlighted elements are never under it. |
| `serve` | — | `cmd` (string or list), `cwd` (relative to the project), `url`. Started before a take if `url` does not answer, and stopped after. |
| `reset` | — | Shell command run in the project folder before every recorded take. |
| `brand` | indigo | Colors and fonts of the overlay: `accent`, `glow`, `ripple`, `rippleFill`, `card`, `kicker`, `sub`, `font`, `titleFont`. |
| `login` | — | Custom login `(h, who, route)`, for apps where a cookie is not enough. |

## Logging in without a login screen

The video should never show a password field. Make one session per fictitious user ahead of time and set it as a cookie.

**Django** (session auth): run inside `manage.py shell` against the video database. With the default database session backend the sessions are rows in that database, so a `reset` that restores it deletes them: see [Sessions that live in the database](#sessions-that-live-in-the-database).

```python
import json
from django.test import Client
from django.contrib.auth import get_user_model

out = {}
for u in get_user_model().objects.filter(email__endswith="@example.com"):
    c = Client()
    c.force_login(u)
    out[u.email.split("@")[0].split(".")[0]] = c.cookies["sessionid"].value
json.dump(out, open("sessions.json", "w"))
```

Then `session: { cookie: 'sessionid', url: '<API origin>' }` and `sessions: 'sessions.json'`.

**Token in localStorage** (many SPAs): skip `session` and use `login`:

```js
login: async (h, who, route) => {
  const token = require('./sessions.json')[who];
  await h.page.goto('http://localhost:5173/');            // any page of the app's origin
  await h.page.evaluate((t) => localStorage.setItem('token', t), token);
  await h.page.goto('http://localhost:5173/#/' + route);
  await h.page.waitForLoadState('networkidle');
}
```

**Anything else:** a `login` that fills the real form is fine, as long as the beat that calls it is under a card.

## Resetting the data

Every take should start from the same state: a record created in the last take would otherwise appear twice.

- **PostgreSQL:** keep a seeded template (`app_video_base`) and clone it: `dropdb --force app_video && createdb -T app_video_base app_video`.
- **SQLite:** copy a seeded file over the working one.
- **Browser-only state:** nothing to do. Every take uses a new browser context with empty storage.

Seed with fictitious names and `@example.com` emails. Leave the record the video creates out of the seed: it is created live.

### Sessions that live in the database

`record` and `take` run `reset` right before the recorder starts, so sessions made in the working database before the take are gone when it begins. The recorder reads `sessions.json` after the reset, so either of these works:

- **Make the sessions in the seeded template** (`app_video_base`, or the seeded SQLite file) once. Every clone then carries them. Make them again when they expire (Django: `SESSION_COOKIE_AGE`, two weeks by default).
- **Make them in the same `reset` command**, after the restore. The command runs in the project folder, so the script's `sessions.json` lands where `sessions: 'sessions.json'` reads it:

  ```js
  reset: 'dropdb --force app_video && createdb -T app_video_base app_video && python ../my-app/manage.py shell -c "exec(open(\'make_sessions.py\').read())"',
  ```

  `make_sessions.py` is the Django snippet above. Use `shell -c`, not `shell < make_sessions.py`: Django does not read a script from stdin on Windows.

## Recording a production build

Dev servers can render late (Vite's dev server makes `DOMContentLoaded` wait for every module), which shows as white frames on reloads. Record against a build: `vite build && vite preview` (or your framework's equivalent) in `serve.cmd`.
