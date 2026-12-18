// Live Subscriber promo v3 — deterministic frame grab + H.264/AAC encode.
// usage: node scripts/render-v3.mjs [--workers=3] [--only-encode] [--frames-only] [--out=path]
//                                   [--frames=out/v3/frames] [--audio=out/v3/audio.wav]
// Reads src/v3/timeline.json for duration/fps. Stage: src/v3/stage.html (loads timeline.js, screens.js, stage.js).
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CHROME, resolveFfmpeg } from './tools.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const TL = JSON.parse(readFileSync(join(promo, 'src', 'v3', 'timeline.json'), 'utf8'));
const FPS = TL.fps || 30;
const DUR = TL.duration;
const TOTAL = Math.round(DUR * FPS);
const framesDir = resolve(promo, args.frames || 'out/v3/frames');
const audio = resolve(promo, args.audio || 'out/v3/audio.wav');
const outFile = resolve(promo, args.out || 'final/live-subscriber-promo-16x9-1080p.mp4');
const workers = Math.max(1, Math.min(6, Number(args.workers || 3)));

const pad = (n, w = 5) => String(n).padStart(w, '0');

async function capture() {
  mkdirSync(framesDir, { recursive: true });
  const stageUrl = pathToFileURL(join(promo, 'src', 'v3', 'stage.html')).href;
  // One independent headless browser per worker: each has its own active page, so rAF/paint
  // is never throttled by hidden-tab heuristics, and one page cannot stall the others.
  const mkBrowser = () => puppeteer.launch({
    executablePath: CHROME, headless: true, protocolTimeout: 300000,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
  });
  const t0 = Date.now();
  let done = 0;
  const workersRun = [];
  for (let w = 0; w < workers; w++) {
    workersRun.push((async () => {
      const browser = await mkBrowser();
      try {
        const page = await browser.newPage();
        await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
        page.on('pageerror', e => console.log(`[w${w} pageerror]`, e.message));
        await page.goto(stageUrl, { waitUntil: 'load' });
        await page.waitForFunction('window.__ready === true', { timeout: 30000 });
        for (let i = w; i < TOTAL; i += workers) {
          const t = i / FPS;
          await page.evaluate(tt => window.__seek(tt), t);
          await page.screenshot({ path: join(framesDir, `f_${pad(i)}.jpg`), type: 'jpeg', quality: 96, captureBeyondViewport: false });
          done++;
          if (done % 150 === 0) console.log(`  captured ${done}/${TOTAL} frames (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
        }
      } finally {
        await browser.close().catch(() => {});
      }
    })());
  }
  await Promise.all(workersRun);
  console.log(`captured ${done} frames -> ${framesDir} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

function encode() {
  const ffmpeg = resolveFfmpeg();
  if (!existsSync(audio)) { console.error('missing audio:', audio, '— run node scripts/make-audio-v3.mjs first'); process.exit(1); }
  const a = ['-y', '-hide_banner', '-loglevel', 'warning', '-stats',
    '-framerate', String(FPS), '-start_number', '0', '-i', join(framesDir, 'f_%05d.jpg'),
    '-i', audio,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-g', '60', '-bf', '2', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-t', String(DUR), '-movflags', '+faststart',
    '-metadata', 'title=Live Subscriber — daily digest for the UP creators you follow',
    '-metadata', 'artist=Live Subscriber promo (v3)',
    '-metadata', 'comment=Real screen recordings of the Live Subscriber plugin inside DeepSeek Harness; original procedural soundtrack; user-supplied illustration used as decoration only; unofficial, not affiliated.',
    outFile];
  console.log('encoding ->', outFile);
  const r = spawnSync(ffmpeg, a, { stdio: 'inherit' });
  if (r.status !== 0) { console.error('ffmpeg encode failed', r.status); process.exit(1); }
  console.log('wrote', outFile);
}

if (args['only-encode'] || args['frames-only'] ? false : true) { /* capture or encode */ }
if (!args['only-encode']) await capture();
if (!args['frames-only']) encode();
