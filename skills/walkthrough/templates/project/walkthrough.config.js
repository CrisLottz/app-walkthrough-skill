// Project config. Every key is explained in reference/config.md of the walkthrough skill.
module.exports = {
  name: 'my_app_walkthrough',
  app: 'http://localhost:5173/#/',
  viewport: { width: 1600, height: 900 },
  languages: {
    en: { voice: 'af_heart', speed: 1.0, locale: 'en-US' },
    // es: { voice: 'ef_dora', speed: 1.0, locale: 'es-ES' },
  },
  // localStorage set before every page load ({lang} = the take's language).
  storage: {},
  // One session per fictitious user, made ahead of time by the app's backend (see reference/config.md).
  // If they live in the database that `reset` restores, make them in its template or inside `reset` itself.
  session: { cookie: 'sessionid', url: 'http://localhost:8000' },
  sessions: 'sessions.json',
  toast: '.toast',
  safeTop: 80,
  // serve: { cmd: 'npm run preview -- --port 5173', cwd: '../my-app', url: 'http://localhost:5173/' },
  // reset: 'dropdb --force app_video && createdb -T app_video_base app_video',
};
