// Dev preview: render stage.html at given film times to out/v4/preview/t<time>.png
// usage: node scripts/shot-v4.mjs 1.6 5.2 8.6 30.2   (cwd = promo)
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync } from 'node:fs';
const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const outDir = join(promo, 'out', 'v4', 'preview');
mkdirSync(outDir, { recursive: true });
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const times = process.argv.slice(2).filter(x => !x.startsWith('--')).map(Number).filter(x => Number.isFinite(x));
if (!times.length) times.push(1.6, 3.2, 5.4, 7.2, 9.0, 13.0, 18.0, 24.0, 30.0, 33.5, 37.0, 39.5);
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('pageerror', e => console.log('[pageerror]', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('[page:error]', m.text()); });
await page.goto(pathToFileURL(join(promo, 'src', 'v4', 'stage.html')).href, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });
await new Promise(r => setTimeout(r, 200));
for (const t of times) {
  await page.evaluate(tt => window.__seek(tt), t);
  const f = join(outDir, `t${t.toFixed(2).padStart(5, '0')}.png`);
  await page.screenshot({ path: f, type: 'png' });
  console.log('shot', t, '->', f);
}
await browser.close();
