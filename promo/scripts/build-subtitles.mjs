// Generate promo/src/subtitles.js (browser global) and promo/src/subtitles.srt from subtitles.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', 'src');
const subs = JSON.parse(readFileSync(join(src, 'subtitles.json'), 'utf8'));

writeFileSync(join(src, 'subtitles.js'),
  '// AUTO-GENERATED from subtitles.json by promo/scripts/build-subtitles.mjs\n' +
  'window.PROMO_SUBTITLES = ' + JSON.stringify(subs, null, 2) + ';\n', 'utf8');

const pad = (n, w = 2) => String(n).padStart(w, '0');
function ts(sec) {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(r, 3)}`;
}
const srt = subs.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.text}\n`).join('\n');
writeFileSync(join(src, 'subtitles.srt'), srt, 'utf8');
console.log(`wrote ${subs.length} subtitles; last out = ${subs[subs.length - 1].end}s`);
