// Pairs UI texts between two languages using the app's own i18n dictionaries, so a second-language
// script uses the exact labels the app shows instead of hand translations.
//
// Usage: node i18n_map.js <dictionaries dir> <from> <to> <wanted.txt>
//   Reads every *.<from>.ts / <from>.ts (and .js, .json) file in the folder as `'key': 'text'` pairs,
//   then prints, for each line of wanted.txt, the text in <to>. Prefix a line with ~ to match a substring.
//   Example: node i18n_map.js app/src/i18n en es labels.txt
const fs = require('fs');
const path = require('path');

function parse(file) {
  const m = {};
  const src = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.json')) {
    const flat = (o, p = '') =>
      Object.entries(o).forEach(([k, v]) => (typeof v === 'object' ? flat(v, p + k + '.') : (m[p + k] = String(v))));
    flat(JSON.parse(src));
    return m;
  }
  const re = /^\s*['"]?([\w.\-]+)['"]?\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`]*)`)/gm;
  let x;
  while ((x = re.exec(src))) m[x[1]] = (x[2] ?? x[3] ?? x[4]).replace(/\\'/g, "'").replace(/\\"/g, '"');
  return m;
}

function load(dir, lang) {
  const out = {};
  for (const f of fs.readdirSync(dir)) {
    const base = f.replace(/\.(ts|js|json)$/, '');
    if (base === lang || base.endsWith('.' + lang)) Object.assign(out, parse(path.join(dir, f)));
  }
  return out;
}

module.exports = { load, parse };

if (require.main === module) {
  const [dir, from, to, wantedFile] = process.argv.slice(2);
  if (!wantedFile) {
    console.error('usage: node i18n_map.js <dir> <from> <to> <wanted.txt>');
    process.exit(2);
  }
  const a = load(dir, from);
  const b = load(dir, to);
  const want = fs.readFileSync(wantedFile, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
  for (const w of want) {
    const keys = Object.keys(a).filter((k) => (w.startsWith('~') ? a[k].includes(w.slice(1)) : a[k] === w));
    const vals = [...new Set(keys.map((k) => b[k]).filter(Boolean))];
    console.log(`${w}  =>  ${vals.length ? vals.slice(0, 3).join('  ||  ') : '??'}${keys.length ? '   [' + keys.slice(0, 2).join(',') + ']' : ''}`);
  }
}
