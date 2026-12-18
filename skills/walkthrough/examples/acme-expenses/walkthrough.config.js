// Acme Expenses: the example project. Every key is explained in reference/config.md.
module.exports = {
  name: 'acme_expenses_walkthrough',
  // Base URL of the app; h.login(who, route) and h.go(route) open app + route.
  app: 'http://localhost:4173/#/',
  viewport: { width: 1600, height: 900 },
  // One entry per language: Kokoro voice, speed and the browser locale.
  languages: {
    en: { voice: 'af_heart', speed: 1.0, locale: 'en-US' },
    es: { voice: 'ef_dora', speed: 1.0, locale: 'es-ES' },
  },
  // localStorage keys set before every page load; {lang} becomes the take's language.
  storage: { 'acme.lang': '{lang}' },
  // h.login(key) sets this cookie to sessions[key]. A real app gets a session id per fictitious user
  // from its own backend (see reference/config.md); this example only needs the user's key.
  session: { cookie: 'acme_user', url: 'http://localhost:4173' },
  sessions: { maya: 'maya', omar: 'omar', lena: 'lena' },
  // The app's own toast element (h.toast waits for it).
  toast: '.toast',
  // Space under the sticky header: elements above it are scrolled into view first.
  safeTop: 90,
  // Started before a take when the URL does not answer yet, and stopped afterwards.
  serve: { cmd: ['python', '-m', 'http.server', '4173', '--bind', '127.0.0.1'], cwd: 'app', url: 'http://localhost:4173/' },
  // Run before every take to start from the same data. Here a new browser context already starts with empty
  // localStorage, so nothing is needed; a real app restores its seeded database, e.g.
  // reset: 'dropdb --force demo && createdb -T demo_seed demo',
  reset: null,
  // Colors of the cursor ripple, highlight box and title cards.
  brand: {
    accent: '#F59E0B',
    glow: 'rgba(245,158,11,.20)',
    ripple: 'rgba(245,158,11,.95)',
    rippleFill: 'rgba(245,158,11,.22)',
    card: '#0F172A',
    kicker: '#FCD34D',
  },
};
