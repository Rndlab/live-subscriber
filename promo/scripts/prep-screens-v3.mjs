// Extract real screen-recording frames for the v3 film.
// Reads src/v3/screens.json: { fps, shots: { shot: { src, start, dur, crop:[x,y,w,h], outW? } } }
// For each shot: ffmpeg crop -> scale to outW wide (even height) -> fps -> JPEG frames in out/v3/screens/<shot>/f_%05d.jpg
// Writes src/v3/screens.js (window.__V3_SCREENS__ = { shot: {count,w,h,...} }) for stage.js.
// usage: node scripts/prep-screens-v3.mjs [--only=shot1,shot2] [--force]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveFfmpeg, resolveFfprobe } from './tools.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const cfg = JSON.parse(readFileSync(join(promo, 'src', 'v3', 'screens.json'), 'utf8'));
const FPS = cfg.fps || 30;
const ffmpeg = resolveFfmpeg();
const ffprobe = resolveFfprobe();
const only = args.only ? String(args.only).split(',').map(s => s.trim()).filter(Boolean) : null;
const outRoot = join(promo, 'out', 'v3', 'screens');
mkdirSync(outRoot, { recursive: true });
const manifestPath = join(promo, 'src', 'v3', 'screens.js');
let manifest = {};
if (existsSync(manifestPath)) {
  try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8').replace(/^window\.__V3_SCREENS__\s*=\s*/, '').replace(/;\s*$/, '')); } catch { manifest = {}; }
}

for (const [shot, spec] of Object.entries(cfg.shots)) {
  if (only && !only.includes(shot)) continue;
  const src = resolve(promo, spec.src);
  if (!existsSync(src)) { console.error(`[${shot}] MISSING source ${spec.src}`); process.exitCode = 1; continue; }
  const [x, y, w, h] = spec.crop;
  const outW = spec.outW || 1560;
  const dir = join(outRoot, shot);
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const vf = `crop=${w}:${h}:${x}:${y},scale=${outW}:-2:flags=lanczos,fps=${FPS}`;
  // segs: [[clipStart, dur], ...] are concatenated into ONE continuous frame sequence
  // (used for jump-cuts inside the same scene, e.g. skip a long real loading wait).
  const segs = Array.isArray(spec.segs) ? spec.segs : [[spec.start, spec.dur]];
  let merged = 0; let failed = false;
  for (let si = 0; si < segs.length; si++) {
    const [s0, sd] = segs[si];
    const dur = Math.round(sd * FPS) / FPS;
    const tmp = join(outRoot, shot + '_seg' + si);
    if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });
    const a = ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(s0), '-t', String(dur), '-i', src, '-vf', vf, '-q:v', '1', '-start_number', '0', join(tmp, 'f_%05d.jpg')];
    console.log(`[${shot}] seg${si} crop ${x},${y},${w},${h}  t=${s0}..${(s0 + sd).toFixed(2)}  -> ${vf}`);
    const r = spawnSync(ffmpeg, a, { stdio: 'inherit' });
    if (r.status !== 0) { console.error(`[${shot}] ffmpeg failed (seg${si})`); process.exitCode = 1; failed = true; break; }
    for (const f of readdirSync(tmp).filter(f => f.endsWith('.jpg')).sort()) {
      writeFileSync(join(dir, 'f_' + String(merged).padStart(5, '0') + '.jpg'), readFileSync(join(tmp, f)));
      merged++;
    }
    rmSync(tmp, { recursive: true, force: true });
  }
  if (failed) continue;
  const files = readdirSync(dir).filter(f => f.endsWith('.jpg')).sort();
  // probe first frame dims
  const pr = spawnSync(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', join(dir, files[0])], { encoding: 'utf8' });
  const [pw, ph] = pr.stdout.trim().split(',').map(Number);
  manifest[shot] = { count: files.length, w: pw, h: ph, src: spec.src, start: segs[0][0], dur: files.length / FPS, segs: segs.length > 1 ? segs : undefined, crop: spec.crop };
  console.log(`  -> ${files.length} frames, ${pw}x${ph}`);
}
writeFileSync(manifestPath, 'window.__V3_SCREENS__ = ' + JSON.stringify(manifest, null, 2) + ';\n');
console.log('screens.js written:', Object.entries(manifest).map(([k, v]) => `${k}=${v.count}f ${v.w}x${v.h}`).join(', '));
