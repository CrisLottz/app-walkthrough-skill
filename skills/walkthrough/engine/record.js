// Records a narrated walkthrough of a web app: Playwright drives Chrome (headless) beat by beat,
// and Chrome's own screencast is piped to ffmpeg at a constant frame rate.
//
// Usage: node record.js <project> [--lang en] [options]
//   --config            print the project config as JSON (used by walkthrough.py)
//   --dump              write out/<lang>/beats.json (the text for the TTS) and exit
//   --dry               no audio: every beat lasts as long as its actions
//   --from <id>         start at this beat (rehearsal; no intro card)
//   --until <id>        stop after this beat
//   --at <who:route>    start logged in as <who> on <route> (e.g. omar:reports/3). Alone it runs no beat
//                       (with --probe: look at a screen, even before any scene exists); add --from/--until to run beats
//   --probe             at the end, print the page's accessibility tree and save probe.png
//                       (use it to write locators before writing a scene)
//   --no-video          rehearse without recording
// A rehearsal (--dry, --from or --until) records to rehearsal.mp4, never over the take's raw.mp4.
// Environment: FFMPEG = path to the ffmpeg binary (not needed for --config, --dump or --probe with --dry).
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright-core');

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const opt = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
const PROJECT = path.resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : '.');
const LANG = opt('--lang') || 'en';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const config = require(path.join(PROJECT, 'walkthrough.config.js'));
const DEFAULTS = {
  viewport: { width: 1600, height: 900 },
  channel: 'chrome',
  fps: 25,
  toast: '.toast',
  safeTop: 90,
  storage: {},
  brand: {},
};
const C = { ...DEFAULTS, ...config, brand: { ...DEFAULTS.brand, ...(config.brand || {}) } };
const L = (C.languages || {})[LANG] || {};

if (flag('--config')) {
  // Functions (a custom login) are dropped: Python only needs the data.
  console.log(JSON.stringify(config, (k, v) => (typeof v === 'function' ? undefined : v)));
  process.exit(0);
}

// `--at` alone opens one screen and runs no beat: the way to read a screen before writing its scene.
const AT_ONLY = !!opt('--at') && !opt('--from') && !opt('--until');

// Scenes: scenes.<lang>.js, else scenes.js. A module can export the beats array or a function (lang) => beats.
function loadScenes() {
  const own = path.join(PROJECT, `scenes.${LANG}.js`);
  const file = fs.existsSync(own) ? own : path.join(PROJECT, 'scenes.js');
  if (!fs.existsSync(file)) {
    if (AT_ONLY) return [];
    console.error(`ERROR no scenes.${LANG}.js or scenes.js in ${PROJECT}`);
    process.exit(1);
  }
  const mod = require(file);
  const beats = typeof mod === 'function' ? mod(LANG) : mod;
  const seen = new Set();
  for (const b of beats) {
    if (!b.id || !b.say || typeof b.act !== 'function') throw new Error(`beat ${b.id || '?'} needs id, say and act`);
    if (seen.has(b.id)) throw new Error('duplicate beat id ' + b.id);
    seen.add(b.id);
  }
  return beats;
}
const scenes = loadScenes();
const OUT = path.join(PROJECT, 'out', LANG);
fs.mkdirSync(OUT, { recursive: true });

if (flag('--dump')) {
  const beats = scenes.map((b) => ({ id: b.id, say: b.say, text: b.text || b.say }));
  fs.writeFileSync(path.join(OUT, 'beats.json'), JSON.stringify(beats, null, 2));
  console.log('beats:', beats.length);
  process.exit(0);
}

const W = C.viewport.width;
const H = C.viewport.height;
const FPS = C.fps;
const FROM = opt('--from');
const UNTIL = opt('--until');
const DRY = flag('--dry');
const PROBE = flag('--probe');
const durations = DRY ? {} : JSON.parse(fs.readFileSync(path.join(OUT, 'durations.json'), 'utf8'));

// Sessions: an object or a JSON file, key -> cookie value (string) or a list of full cookie objects.
function loadSessions() {
  if (!C.sessions) return {};
  if (typeof C.sessions === 'string') return JSON.parse(fs.readFileSync(path.resolve(PROJECT, C.sessions), 'utf8'));
  return C.sessions;
}
const sessions = loadSessions();

// Cursor, click ripple, highlight box and title cards. Injected into every document before the app's own code.
function overlayInit(o) {
  try {
    for (const [k, v] of Object.entries(o.storage)) localStorage.setItem(k, v);
  } catch (e) {}
  const b = o.brand;
  const CSS = `
    #__cur{position:fixed;left:0;top:0;width:28px;height:28px;z-index:2147483646;pointer-events:none;transform:translate(-4px,-3px)}
    .__rip{position:fixed;z-index:2147483645;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
      border:3px solid ${b.ripple};background:${b.rippleFill};animation:__r .6s ease-out forwards}
    @keyframes __r{from{transform:scale(.25);opacity:1}to{transform:scale(1.3);opacity:0}}
    .__spot{position:fixed;z-index:2147483644;pointer-events:none;border:3px solid ${b.accent};border-radius:12px;
      box-shadow:0 0 0 6px ${b.glow};opacity:0;transition:opacity .35s}
    #__card{position:fixed;inset:0;z-index:2147483647;background:${b.card};display:flex;flex-direction:column;align-items:center;
      justify-content:center;color:#fff;opacity:0;transition:opacity .5s}
    #__card .k{font:600 18px ${b.font}!important;letter-spacing:4px;color:${b.kicker}!important}
    #__card .b{width:120px;height:4px;background:${b.accent};margin:22px 0 26px}
    #__card h1{font:600 58px ${b.titleFont}!important;color:#fff!important;margin:0 0 16px!important;letter-spacing:0!important}
    #__card .s{font:400 24px ${b.font}!important;color:${b.sub}!important}`;
  const root = () => document.documentElement;
  function install() {
    if (!root() || document.getElementById('__cur')) return;
    // No red spell-check squiggles in a demo (they show under any word the browser's dictionary does not know).
    root().setAttribute('spellcheck', 'false');
    const st = document.createElement('style');
    st.textContent = CSS;
    root().appendChild(st);
    const c = document.createElement('div');
    c.id = '__cur';
    c.innerHTML = '<svg width="28" height="28" viewBox="0 0 28 28"><path d="M4 2 L4 22 L9 17.5 L12.6 25.5 L16.4 23.8 L12.8 16 L19.5 16 Z" fill="#fff" stroke="#111" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    const p = JSON.parse(sessionStorage.getItem('__pos') || JSON.stringify(o.center));
    c.style.left = p[0] + 'px';
    c.style.top = p[1] + 'px';
    root().appendChild(c);
    // A card that was showing before a reload or a login comes back instantly, so the change of page never shows.
    const card = sessionStorage.getItem('__card');
    if (card) window.__card(JSON.parse(card), true);
  }
  window.__card = (d, instant) => {
    let el = document.getElementById('__card');
    if (!el) {
      el = document.createElement('div');
      el.id = '__card';
      root().appendChild(el);
    }
    el.innerHTML = `<div class="k">${d.kicker || ''}</div><div class="b"></div><h1>${d.title}</h1><div class="s">${d.sub || ''}</div>`;
    if (instant) {
      el.style.transition = 'none';
      el.style.opacity = '1';
      requestAnimationFrame(() => (el.style.transition = ''));
    } else requestAnimationFrame(() => requestAnimationFrame(() => (el.style.opacity = '1')));
    sessionStorage.setItem('__card', JSON.stringify(d));
  };
  window.__uncard = () => {
    sessionStorage.removeItem('__card');
    const el = document.getElementById('__card');
    if (el) {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 600);
    }
  };
  window.__ripple = (x, y) => {
    const r = document.createElement('div');
    r.className = '__rip';
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    root().appendChild(r);
    setTimeout(() => r.remove(), 700);
  };
  window.__spot = (x, y, w, h, ms) => {
    const s = document.createElement('div');
    s.className = '__spot';
    Object.assign(s.style, { left: x - 8 + 'px', top: y - 8 + 'px', width: w + 16 + 'px', height: h + 16 + 'px' });
    root().appendChild(s);
    requestAnimationFrame(() => requestAnimationFrame(() => (s.style.opacity = '1')));
    setTimeout(() => (s.style.opacity = '0'), Math.max(400, ms - 400));
    setTimeout(() => s.remove(), ms + 200);
  };
  document.addEventListener('mousemove', (e) => {
    const c = document.getElementById('__cur');
    if (c) {
      c.style.left = e.clientX + 'px';
      c.style.top = e.clientY + 'px';
    }
    sessionStorage.setItem('__pos', JSON.stringify([e.clientX, e.clientY]));
  }, true);
  document.addEventListener('mousedown', (e) => window.__ripple(e.clientX, e.clientY), true);
  // The script runs before <html> exists. Install as soon as it appears instead of waiting for the app:
  // in a Vite dev server DOMContentLoaded waits for every module, which left ~0.8 s of blank page on each reload.
  if (root()) install();
  else {
    const mo = new MutationObserver(() => {
      if (root()) {
        mo.disconnect();
        install();
      }
    });
    mo.observe(document, { childList: true });
  }
  document.addEventListener('DOMContentLoaded', install);
}

const BRAND = {
  accent: '#4F46E5',
  glow: 'rgba(79,70,229,.18)',
  ripple: 'rgba(79,70,229,.95)',
  rippleFill: 'rgba(79,70,229,.22)',
  card: '#0F172A',
  kicker: '#A5B4FC',
  sub: '#E2E8F0',
  font: '"Segoe UI",Arial,sans-serif',
  titleFont: 'Georgia,serif',
  ...C.brand,
};
const storage = Object.fromEntries(Object.entries(C.storage).map(([k, v]) => [k, String(v).replace('{lang}', LANG)]));

(async () => {
  const browser = await chromium.launch(C.channel ? { channel: C.channel } : {});
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: L.locale || 'en-US' });
  await ctx.addInitScript(overlayInit, { storage, brand: BRAND, center: [W / 2, H / 2] });
  const page = await ctx.newPage();

  // Recording: JPEG frames from Chrome's screencast -> ffmpeg (H.264) at a constant frame rate.
  // The screencast only sends a frame when something changes, so a ticker repeats the last one.
  // A rehearsal never overwrites the take's raw.mp4.
  const REHEARSAL = DRY || FROM || UNTIL;
  const RECORD = !(DRY && PROBE) && !flag('--no-video');
  const videoPath = path.join(OUT, REHEARSAL ? 'rehearsal.mp4' : 'raw.mp4');
  let stopVideo = async () => {};
  let tVideo = Date.now();
  if (RECORD) {
    if (!process.env.FFMPEG) throw new Error('set FFMPEG to the ffmpeg binary (walkthrough.py does it)');
    const ff = spawn(process.env.FFMPEG, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS),
      '-i', 'pipe:0', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', videoPath]);
    ff.stderr.on('data', (d) => process.stderr.write('[ffmpeg] ' + d));
    const ffDone = new Promise((r) => ff.on('close', r));
    const cdp = await ctx.newCDPSession(page);
    let last = null;
    let written = 0;
    cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
      last = Buffer.from(data, 'base64');
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
    tVideo = Date.now();
    const pump = () => {
      if (!last) return;
      const target = Math.floor(((Date.now() - tVideo) * FPS) / 1000);
      while (written < target) {
        ff.stdin.write(last);
        written++;
      }
    };
    const ticker = setInterval(pump, 15);
    stopVideo = async () => {
      pump();
      clearInterval(ticker);
      await cdp.send('Page.stopScreencast').catch(() => {});
      ff.stdin.end();
      await ffDone;
    };
  }

  let cur = { x: W / 2, y: H / 2 };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  async function moveTo(x, y) {
    const dx = x - cur.x;
    const dy = y - cur.y;
    const dist = Math.hypot(dx, dy);
    const dur = Math.min(1000, Math.max(320, dist * 0.9));
    const n = Math.max(10, Math.round(dur / 18));
    for (let i = 1; i <= n; i++) {
      const e = ease(i / n);
      await page.mouse.move(cur.x + dx * e, cur.y + dy * e);
      await sleep(dur / n / 2);
    }
    cur = { x, y };
  }
  // Scrolls an element into view when it is under a fixed header (safeTop) or below the fold.
  async function visible(loc, block = 'center') {
    await loc.waitFor({ state: 'visible', timeout: 10000 });
    let b = await loc.boundingBox();
    if (!b || b.y < C.safeTop || b.y + Math.min(b.height, 200) > H - 40) {
      await loc.evaluate((el, block) => el.scrollIntoView({ behavior: 'smooth', block }), block);
      await sleep(750);
      b = await loc.boundingBox();
    }
    return b;
  }
  const isText = async (loc) =>
    loc.evaluate((el) => (el.tagName === 'INPUT' && !['checkbox', 'radio'].includes(el.type)) || el.tagName === 'TEXTAREA');
  // Text fields are clicked near their left edge, where a person would click; everything else in the middle.
  async function point(loc) {
    const b = await visible(loc);
    const x = (await isText(loc)) ? b.x + Math.min(70, b.width / 2) : b.x + b.width / 2;
    return { x, y: b.y + b.height / 2, b };
  }

  const h = {
    page,
    ctx,
    lang: LANG,
    state: {},
    tab: (name) => page.getByRole('tab', { name: new RegExp(name) }).or(page.getByRole('button', { name: new RegExp('^' + name) })).first(),
    wait: (ms) => sleep(ms),
    async login(key, route = '') {
      if (C.login) return C.login(h, key, route);
      if (!(key in sessions)) throw new Error(`no session "${key}" in the config's sessions`);
      const s = sessions[key];
      await ctx.clearCookies();
      await ctx.addCookies(Array.isArray(s) ? s : [{ name: C.session.cookie, value: s, url: C.session.url }]);
      await page.goto(C.app + route);
      await page.reload();
      await page.waitForLoadState('networkidle').catch(() => {});
      await sleep(900);
    },
    async go(route) {
      await page.goto(C.app + route);
      await page.waitForLoadState('networkidle').catch(() => {});
      await sleep(600);
    },
    async card(d, instant = false) {
      await page.evaluate(([d, i]) => window.__card(d, i), [d, instant]);
      await sleep(instant ? 100 : 650);
    },
    async uncard() {
      await page.evaluate(() => window.__uncard());
      await sleep(550);
    },
    async hover(loc, ms = 700) {
      const p = await point(loc);
      await moveTo(p.x, p.y);
      await sleep(ms);
    },
    async click(loc) {
      const p = await point(loc);
      await moveTo(p.x, p.y);
      await sleep(160);
      await page.mouse.down();
      await sleep(80);
      await page.mouse.up();
      await sleep(300);
    },
    async type(loc, text) {
      await h.click(loc);
      await page.keyboard.press('Control+A');
      await page.keyboard.type(text, { delay: 45 });
      await sleep(250);
    },
    // For fields where typing letter by letter adds nothing (dates, long values).
    async set(loc, value) {
      await h.click(loc);
      await loc.fill(value);
      await sleep(350);
    },
    // Native <select>: headless Chrome does not paint the open list, so the cursor goes there, ripples and the value changes.
    async pick(loc, value) {
      const p = await point(loc);
      await moveTo(p.x, p.y);
      await sleep(150);
      await page.evaluate(([x, y]) => window.__ripple(x, y), [p.x, p.y]);
      await loc.selectOption(value);
      await sleep(450);
    },
    async scrollTo(loc, block = 'center') {
      await loc.waitFor({ state: 'visible', timeout: 10000 });
      await loc.evaluate((el, block) => el.scrollIntoView({ behavior: 'smooth', block }), block);
      await sleep(800);
    },
    async spot(loc, ms = 2500) {
      const b = await visible(loc);
      await page.evaluate(([b, ms]) => window.__spot(b.x, b.y, b.width, b.height, ms), [b, ms]);
      await moveTo(b.x + Math.min(b.width - 10, 40), b.y + b.height / 2);
      await sleep(ms);
    },
    // Wait for the app's own toast. Use its exact class: a broad selector such as [role=status] can match
    // a hidden element and wait for its whole timeout (that left 7-9 s silences after every save).
    async toast() {
      await page.locator(C.toast).first().waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
      await sleep(500);
    },
    async spotToast(ms) {
      const t = page.locator(C.toast).first();
      if (await t.isVisible().catch(() => false)) {
        const b = await t.boundingBox();
        if (b) await page.evaluate(([b, ms]) => window.__spot(b.x, b.y, b.width, b.height, ms), [b, ms]);
      }
      await sleep(ms);
    },
  };

  const timeline = [];
  let trim = 0;
  const close = async () => {
    await stopVideo();
    await ctx.close();
    await browser.close();
  };
  try {
    // Without this, `--at` with `--probe` ran every beat after opening the route: the opening beat replaced the
    // session and the route, and later beats could submit or approve records before the snapshot.
    let run = AT_ONLY ? [] : FROM ? scenes.slice(scenes.findIndex((b) => b.id === FROM)) : scenes;
    if (FROM && !run.length) throw new Error('no beat ' + FROM);
    if (UNTIL) run = run.slice(0, run.findIndex((b) => b.id === UNTIL) + 1);
    if (FROM) await page.goto(C.app);
    if (opt('--at')) {
      const [who, ...route] = opt('--at').split(':');
      await h.login(who, route.join(':'));
    }
    for (const beat of run) {
      const dur = DRY ? 0 : durations[beat.id];
      if (dur == null) throw new Error('no audio for ' + beat.id + ' (run tts first)');
      if (beat.start && !FROM) {
        // The useful video starts once the opening card covers the page; everything before it is trimmed.
        await beat.act(h);
        trim = (Date.now() - tVideo) / 1000;
        timeline.push({ id: beat.id, at: trim + 0.4, dur });
        await sleep(400 + dur * 1000 + 500);
        continue;
      }
      const t0 = Date.now();
      timeline.push({ id: beat.id, at: (t0 - tVideo) / 1000, dur });
      process.stdout.write(beat.id + ' ');
      await beat.act(h);
      timeline[timeline.length - 1].act = (Date.now() - t0) / 1000;
      // Each beat lasts as long as its voice plus a short tail; if the actions took longer, the overrun shows as silence.
      const left = t0 + dur * 1000 + (beat.tail ?? 500) - Date.now();
      if (left > 0) await sleep(left);
    }
    if (PROBE) {
      const target = (await page.getByRole('dialog').count()) ? page.getByRole('dialog').last() : page.locator('body');
      console.log('\n' + (await target.ariaSnapshot()));
      await page.screenshot({ path: path.join(OUT, 'probe.png') });
      console.log('screenshot:', path.join(OUT, 'probe.png'));
    }
  } catch (e) {
    await page.screenshot({ path: path.join(OUT, 'error.png') }).catch(() => {});
    fs.writeFileSync(path.join(OUT, 'timeline_partial.json'), JSON.stringify(timeline, null, 2));
    await close();
    throw e;
  }
  const end = (Date.now() - tVideo) / 1000;
  await close();
  if (!REHEARSAL) {
    fs.writeFileSync(path.join(OUT, 'timeline.json'), JSON.stringify({ video: videoPath, trim, end, beats: timeline }, null, 2));
    console.log('\nvideo:', videoPath, (end - trim).toFixed(1), 's');
  } else {
    fs.writeFileSync(path.join(OUT, 'timeline_rehearsal.json'), JSON.stringify({ trim, end, beats: timeline }, null, 2));
    console.log('\nrehearsal done:', (end - trim).toFixed(1), 's', RECORD ? '(video: ' + videoPath + ')' : '');
  }
})().catch((e) => {
  console.error('ERROR', e.message);
  process.exit(1);
});
