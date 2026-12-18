// Dev helper: render stills at given times for visual QA + layout warnings.
// usage: node scripts/shot.mjs 0.9 2.8 5.2 ...
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const outDir = join(promo, 'out', 'preview');
mkdirSync(outDir, { recursive: true });
const pageUrl = pathToFileURL(join(promo, 'src', 'index.html')).href;
const times = process.argv.slice(2).map(Number).filter(n => !Number.isNaN(n));
if (!times.length) times.push(0.9, 2.8, 5.2, 7.4, 9.5, 12.6, 15.5, 17.0, 19.8, 22.3, 24.2, 26.9, 29.4, 33.0, 36.6, 38.6, 40.6, 43.0, 44.8, 46.2, 48.6, 51.0, 54.4, 56.9);

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check'],
  defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') console.log('[page]', m.type(), m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(pageUrl, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });

async function layoutReport(t) {
  return page.evaluate(() => {
    const out = [];
    const stage = document.getElementById('stage').getBoundingClientRect();
    const visible = el => {
      let n = el;
      while (n && n !== document.documentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.5) return false;
        n = n.parentElement;
      }
      return true;
    };
    document.querySelectorAll('#scenes *, #subtitle').forEach(el => {
      if (!visible(el)) return;
      if (el.closest('.ticker-window') || el.closest('.toast')) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const hasOwnText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (!hasOwnText) return;
      const txt = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 36);
      if (r.right > stage.right + 1 || r.left < stage.left - 1 || r.bottom > stage.bottom + 1 || r.top < stage.top - 1) {
        out.push({ kind: 'OUTSIDE', cls: el.className, id: el.id, txt, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
      } else if (r.right > 1900 || r.left < 20 || r.bottom > 1010 || r.top < 12) {
        out.push({ kind: 'EDGE', cls: el.className, id: el.id, txt, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
      }
      const cs = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') {
        out.push({ kind: 'CLIPPED-X', cls: el.className, txt, sw: el.scrollWidth, cw: el.clientWidth });
      }
    });
    return out;
  });
}

for (const t of times) {
  await page.evaluate(tt => window.__promo.seek(tt), t);
  await new Promise(r => setTimeout(r, 60));
  const rep = await layoutReport(t);
  if (rep.length) console.log(`t=${t} warnings:`, JSON.stringify(rep));
  const name = 't' + String(t.toFixed(2)).padStart(5, '0') + '.png';
  await page.screenshot({ path: join(outDir, name), type: 'png' });
  console.log('shot', name);
}
await browser.close();
