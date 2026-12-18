import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const dir = join(promo, 'out', 'bench'); mkdirSync(dir, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check'], defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 } });
const page = await browser.newPage();
await page.goto(pathToFileURL(join(promo, 'src', 'index.html')).href, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true');
for (const mode of ['png-fast', 'jpeg', 'png']) {
  const t0 = Date.now(); let size = 0;
  for (let i = 0; i < 10; i++) {
    const t = 10 + i * 0.3;
    await page.evaluate(tt => { window.__promo.seek(tt); return new Promise(r => requestAnimationFrame(r)); }, t);
    let buf;
    if (mode === 'jpeg') buf = await page.screenshot({ type: 'jpeg', quality: 96, optimizeForSpeed: true, captureBeyondViewport: false });
    else if (mode === 'png-fast') buf = await page.screenshot({ type: 'png', optimizeForSpeed: true, captureBeyondViewport: false });
    else buf = await page.screenshot({ type: 'png', captureBeyondViewport: false });
    size += buf.length;
  }
  const el = (Date.now() - t0) / 1000;
  console.log(mode, 'fps', (10 / el).toFixed(2), 'avg KB', Math.round(size / 10 / 1024), 'elapsed', el.toFixed(1));
}
await browser.close();
