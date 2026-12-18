// Render the promo covers (16:9 master + 9:16 vertical) from src/cover.html and audit layout.
// usage: node scripts/cover.mjs            # renders both covers into promo/final/
//        node scripts/cover.mjs --16x9     # only landscape
//        node scripts/cover.mjs --9x16     # only vertical
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { CHROME } from './tools.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const finalDir = join(promo, 'final');
const checksDir = join(promo, 'checks');
mkdirSync(finalDir, { recursive: true });
mkdirSync(checksDir, { recursive: true });
const args = process.argv.slice(2);
const wantLandscape = !args.includes('--9x16');
const wantPortrait = !args.includes('--16x9');
const baseUrl = pathToFileURL(join(promo, 'src', 'cover.html')).href;

const variants = [
  { key: '16x9', width: 1920, height: 1080, url: baseUrl, out: join(finalDir, 'cover.png') },
  { key: '9x16', width: 1080, height: 1920, url: baseUrl + '?vertical=1', out: join(finalDir, 'cover-9x16.png') },
].filter(v => (v.key === '16x9' ? wantLandscape : wantPortrait));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check'],
});
const report = {};
let warnTotal = 0;

for (const v of variants) {
  const page = await browser.newPage();
  await page.setViewport({ width: v.width, height: v.height, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.log(`[${v.key} pageerror]`, e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${v.key} page ${m.type()}]`, m.text()); });
  const resp = await page.goto(v.url, { waitUntil: 'load' });
  if (!resp || !resp.ok()) throw new Error(`failed to load cover.html (${resp && resp.status()})`);
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await Promise.all(Array.from(document.images).map(im => (im.decode ? im.decode().catch(() => {}) : Promise.resolve())));
  });
  await new Promise(r => setTimeout(r, 200));

  const audit = await page.evaluate(() => {
    const cover = document.getElementById('cover');
    const cr = cover.getBoundingClientRect();
    const cls = cover.className;
    const warnings = [];
    const round = r => [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
    const visible = el => {
      let n = el;
      while (n && n !== document.documentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
        n = n.parentElement;
      }
      return true;
    };
    const leaves = [];
    cover.querySelectorAll('*').forEach(el => {
      if (!visible(el)) return;
      if (el.closest('.bg')) return; // decorative blurred blobs are intentionally larger than the canvas
      const hasOwnText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (hasOwnText) {
        const txt = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 48);
        leaves.push({ el, r, txt });
        const cs = getComputedStyle(el);
        if (r.right > cr.right + 0.5 || r.left < cr.left - 0.5 || r.bottom > cr.bottom + 0.5 || r.top < cr.top - 0.5) {
          warnings.push({ kind: 'OUTSIDE', cls: el.className, txt, r: round(r) });
        } else if (r.right > cr.right - 8 || r.left < cr.left + 8 || r.bottom > cr.bottom - 8 || r.top < cr.top + 8) {
          warnings.push({ kind: 'NEAR_EDGE', cls: el.className, txt, r: round(r) });
        }
        if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') {
          warnings.push({ kind: 'CLIPPED-X', cls: el.className, txt, sw: el.scrollWidth, cw: el.clientWidth });
        }
        if (el.scrollHeight > el.clientHeight + 2 && cs.overflow !== 'visible') {
          warnings.push({ kind: 'CLIPPED-Y', cls: el.className, txt, sh: el.scrollHeight, ch: el.clientHeight });
        }
      }
      const cs = getComputedStyle(el);
      if (['hidden', 'clip'].includes(cs.overflow) || ['hidden', 'clip'].includes(cs.overflowX)) {
        if (el.scrollWidth > el.clientWidth + 1 && !hasOwnText) {
          warnings.push({ kind: 'OVERFLOW-SCROLL-X', cls: el.className, sw: el.scrollWidth, cw: el.clientWidth });
        }
      }
    });
    // floating badges must not overlap any report text or controls
    const floats = Array.from(cover.querySelectorAll('.float')).map(el => ({ el, r: el.getBoundingClientRect(), txt: el.textContent.trim().slice(0, 24) }));
    const texts = leaves.filter(x => x.el.closest('.report') && x.el !== x.el.closest('.report'));
    const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    for (const f of floats) {
      for (const t of texts) {
        if (hit(f.r, t.r)) warnings.push({ kind: 'FLOAT-OVERLAP', float: f.txt, txt: t.txt, fr: round(f.r), tr: round(t.r) });
      }
      for (const o of floats) if (o !== f && hit(f.r, o.r)) warnings.push({ kind: 'FLOAT-FLOAT-OVERLAP', a: f.txt, b: o.txt });
    }
    // 4b · 原创通用小鱼：必须完整落在画布内，且不遮挡自身贴纸（鱼+「日报」吊牌）以外的任何文字
    const fishes = Array.from(cover.querySelectorAll('img[src*="generic-fish"]')).filter(visible).map(img => {
      const holder = img.closest('.fish-sticker') || img.parentElement;
      return { img, holder, r: img.getBoundingClientRect(), hr: holder.getBoundingClientRect(), alt: img.getAttribute('alt') || '' };
    });
    for (const f of fishes) {
      if (f.r.left < cr.left + 8 || f.r.right > cr.right - 8 || f.r.top < cr.top + 8 || f.r.bottom > cr.bottom - 8) {
        warnings.push({ kind: 'FISH-NEAR-EDGE', r: round(f.r) });
      }
      if (f.hr.left < cr.left - 0.5 || f.hr.right > cr.right + 0.5 || f.hr.top < cr.top - 0.5 || f.hr.bottom > cr.bottom + 0.5) {
        warnings.push({ kind: 'FISH-STICKER-OUTSIDE', r: round(f.hr) });
      }
      for (const t of leaves) {
        if (f.holder && f.holder.contains(t.el)) continue; // 「日报」吊牌有意贴在鱼身上
        if (hit(f.r, t.r)) warnings.push({ kind: 'FISH-OVERLAP', fish: round(f.r), txt: t.txt, tr: round(t.r) });
      }
    }
    // leaf text blocks that overlap each other (ignoring ancestor/descendant pairs)
    for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i], b = leaves[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (hit(a.r, b.r)) warnings.push({ kind: 'TEXT-OVERLAP', a: a.txt, b: b.txt, ra: round(a.r), rb: round(b.r) });
    }
    const q = s => Array.from(document.querySelectorAll(s)).find(visible) || document.querySelector(s);
    const fishInfo = fishes.map(f => ({
      img: round(f.r), sticker: round(f.hr), alt: f.alt,
      text: (f.holder.parentElement ? f.holder.parentElement.textContent : '').trim().replace(/\s+/g, ' ').slice(0, 120),
    }));
    return {
      viewport: [innerWidth, innerHeight], coverClass: cls, coverRect: round(cr), title: document.title,
      box: Object.fromEntries(['.top', '.main', '.copy', 'h1', '.sub', '.chips', '.fish-club', '.art', '.report', '.bottom', '.repo', '.fine', '.fish-foot'].map(s => { const e = q(s); const r = e.getBoundingClientRect(); return [s, [...round(r), 'h=' + Math.round(r.height)]]; })),
      counts: { textLeaves: leaves.length, floats: floats.length, fishImages: fishes.length }, fish: fishInfo, warnings,
    };
  });
  await page.screenshot({ path: v.out, type: 'png', clip: { x: 0, y: 0, width: v.width, height: v.height } });
  // repo-relative deliverable path (portable; no absolute machine paths in checks/)
  report[v.key] = { file: 'final/' + basename(v.out), ...audit };
  warnTotal += audit.warnings.length;
  console.log(`[${v.key}] ${v.width}x${v.height} -> ${v.out}  warnings=${audit.warnings.length}`);
  for (const w of audit.warnings.slice(0, 12)) console.log('  ', JSON.stringify(w));
  console.log('   boxes:', JSON.stringify(audit.box));
  await page.close();
}
await browser.close();
writeFileSync(join(checksDir, 'cover-layout.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(`layout warnings total: ${warnTotal}`);
process.exitCode = warnTotal ? 2 : 0;
