// Generate src/v3/timeline.js (window.__V3_TL__ = ...) from src/v3/timeline.json.
// usage: node scripts/build-timeline-v3.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const tl = JSON.parse(readFileSync(join(promo, 'src', 'v3', 'timeline.json'), 'utf8'));
writeFileSync(join(promo, 'src', 'v3', 'timeline.js'), 'window.__V3_TL__ = ' + JSON.stringify(tl, null, 2) + ';\n');
console.log('timeline.js written: duration', tl.duration, 'scenes', tl.scenes.map(s => `${s.id}(${s.kind}) ${s.start}-${s.end}`).join(', '));
