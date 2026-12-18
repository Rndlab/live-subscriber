// Live Subscriber promo — deterministic frame-by-frame capture + H.264/AAC encode.
// usage:
//   node scripts/render.mjs                 # capture all frames (4 parallel Chrome workers) + encode final MP4
//   node scripts/render.mjs --resume        # skip frames already on disk, then encode
//   node scripts/render.mjs --only-encode   # just run ffmpeg on existing frames
//   node scripts/render.mjs --workers=1     # single-process capture
//   node scripts/render.mjs --from=0 --to=120   # partial capture (debug, no encode)
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { CHROME, resolveFfmpeg } from './tools.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const framesDir = join(promo, 'out', 'frames');
const finalDir = join(promo, 'final');
mkdirSync(framesDir, { recursive: true });
mkdirSync(finalDir, { recursive: true });

const args = process.argv.slice(2);
const flag = name => args.includes('--' + name);
const opt = (name, def) => { const a = args.find(x => x.startsWith('--' + name + '=')); return a ? a.split('=')[1] : def; };
const FFMPEG = resolveFfmpeg();
const FPS = parseInt(opt('fps', '30'), 10);
const DUR = 59.5;
const TOTAL_FRAMES = Math.round(DUR * FPS);
const OUT = join(finalDir, opt('out', 'live-subscriber-promo-16x9-1080p.mp4'));
const AUDIO = join(promo, 'out', 'audio.wav');
const fmt = opt('format', 'jpeg');
const pageUrl = pathToFileURL(join(promo, 'src', 'index.html')).href;
const isWorker = args.some(x => x.startsWith('--worker='));
const onlyEncode = flag('only-encode');
const workers = parseInt(opt('workers', '4'), 10);
const from = parseInt(opt('from', '0'), 10);
const to = parseInt(opt('to', String(TOTAL_FRAMES - 1)), 10);

async function capture(myFrom, myTo, label) {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
    defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
  });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log(`[${label} pageerror]`, e.message));
  page.on('console', m => { if (m.type() === 'error') console.log(`[${label} page:error]`, m.text()); });
  await page.goto(pageUrl, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 30000 });
  // Web fonts + the SVG icon are already loaded before __ready flips; wait a tick for the first paint.
  await new Promise(r => setTimeout(r, 150));
  const t0 = Date.now();
  let shot = 0, skipped = 0;
  for (let i = myFrom; i <= myTo; i++) {
    const file = join(framesDir, `f_${String(i).padStart(5, '0')}.${fmt}`);
    if (flag('resume') && existsSync(file)) { skipped++; continue; }
    const t = i / FPS;
    await page.evaluate(tt => { window.__promo.seek(tt); return new Promise(r => requestAnimationFrame(r)); }, t);
    const opts = { path: file, type: fmt, captureBeyondViewport: false };
    if (fmt === 'jpeg') { opts.quality = 97; opts.optimizeForSpeed = true; }
    else opts.optimizeForSpeed = true;
    await page.screenshot(opts);
    shot++;
    if (shot % 50 === 0 || i === myTo) {
      const el = (Date.now() - t0) / 1000;
      const rate = shot / Math.max(el, 0.001);
      console.log(`[${label}] frame ${i}/${myTo}  t=${t.toFixed(2)}s  ${rate.toFixed(2)} fps  eta ${(((myTo - i) / Math.max(rate, 0.01)) / 60).toFixed(1)} min`);
    }
  }
  await browser.close();
  console.log(`[${label}] captured ${shot} frames (skipped ${skipped}) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

function encode() {
  const pattern = join(framesDir, `f_%05d.${fmt}`);
  const first = join(framesDir, `f_00000.${fmt}`);
  if (!existsSync(first)) throw new Error('missing first frame: ' + first);
  const nFrames = readdirSync(framesDir).filter(f => f.endsWith('.' + fmt)).length;
  console.log(`encoding ${nFrames} frames -> ${OUT}`);
  const hasAudio = existsSync(AUDIO);
  if (!hasAudio && !flag('allow-no-audio')) {
    // 4b 教训：out/ 被清理后 `--only-encode` 曾静默产出无音轨成片。成片必须有音轨；
    // 确需无声调试版时显式传 --allow-no-audio，绝不能默认静默。
    throw new Error(`missing audio: ${AUDIO} — run "node scripts/make-audio.mjs" first (or pass --allow-no-audio for a silent debug stub)`);
  }
  const a = [
    '-y', '-hide_banner', '-loglevel', 'warning', '-stats',
    '-framerate', String(FPS), '-start_number', '0', '-i', pattern,
    ...(hasAudio ? ['-i', AUDIO] : []),
    '-map', '0:v:0', ...(hasAudio ? ['-map', '1:a:0'] : []),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-profile:v', 'high', '-level', '4.2', '-g', String(FPS * 2), '-bf', '2',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    // NOTE: do not add `-frames:v` here. With this ffmpeg build (N-92722-gf22fcd4483)
    // the video frame limit stops muxing early and truncates the AAC stream (~56.9s of 59.5s).
    // Output length is bounded by `-t DUR` below; image2 input has exactly TOTAL_FRAMES frames.
    '-r', String(FPS),
    ...(hasAudio ? ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'] : ['-an']),
    '-t', String(DUR), '-movflags', '+faststart',
    '-metadata', 'title=Live Subscriber 0.3.8-demo · 产品介绍（原创示意动画）',
    '-metadata', 'artist=Live Subscriber promo',
    '-metadata', 'comment=Original schematic animation; not a screen recording; fictional demo data. MIT.',
    OUT,
  ];
  const r = spawnSync(FFMPEG, a, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed with exit code ' + r.status);
  console.log('encoded:', OUT);
}

if (isWorker) {
  const k = parseInt(opt('worker', '0'), 10);
  const begin = from + Math.floor((to - from + 1) * k / workers);
  const end = from + Math.floor((to - from + 1) * (k + 1) / workers) - 1;
  await capture(begin, end, 'w' + k);
} else if (onlyEncode) {
  encode();
} else if (workers > 1 && from === 0 && to === TOTAL_FRAMES - 1) {
  // parallel capture: one Chrome per worker, contiguous slices, then encode
  const self = fileURLToPath(import.meta.url);
  const t0 = Date.now();
  await Promise.all(Array.from({ length: workers }, (_, k) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [self, `--worker=${k}`, `--workers=${workers}`, `--format=${fmt}`, ...(flag('resume') ? ['--resume'] : [])], { stdio: 'inherit' });
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`worker ${k} exited with ${code}`)));
    child.on('error', reject);
  })));
  console.log(`all workers done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  encode();
} else {
  await capture(from, to, 'main');
  if (from === 0 && to === TOTAL_FRAMES - 1) encode();
}
