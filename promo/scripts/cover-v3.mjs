// v3 covers: render 16:9 (1920x1080) and 9:16 (1080x1920) low-density covers + layout audit.
// usage: node scripts/cover-v3.mjs   (cwd = promo)
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync, existsSync, statSync } from 'node:fs';
const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = pathToFileURL(join(promo, 'src', 'v3', 'cover-v3.html')).href;
const targets = [
  { fmt: '16x9', out: join(promo, 'final', 'cover.png'), w: 1920, h: 1080, artMaxH: 0.60, artMaxA: 0.20 },
  { fmt: '9x16', out: join(promo, 'final', 'cover-9x16.png'), w: 1080, h: 1920, artMaxH: 0.45, artMaxA: 0.18 },
];
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files'],
});
const report = { generatedAt: new Date().toISOString(), chrome: await browser.version(), covers: [] };
for (const tg of targets) {
  const page = await browser.newPage();
  await page.setViewport({ width: tg.w, height: tg.h, deviceScaleFactor: 1 });
  await page.goto(url + '?fmt=' + tg.fmt, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 500));
  // force-load image check
  await page.evaluate(() => Promise.all(Array.from(document.images).map(i => i.decode().catch(() => {}))));
  await new Promise(r => setTimeout(r, 200));
  const audit = await page.evaluate((tg) => {
    const $ = s => document.querySelector(s);
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
    const cs = el => el ? getComputedStyle(el) : null;
    const sel = { brand: '.brand', title: 'h1.title', sub: '.sub', cta: '.cta', install: '.install', art: '.art-wrap', artImg: '.art-wrap img', notes: '.notes', badge: '.badge-off', small: '.notes .small', foot: '.foot' };
    const boxes = {}; for (const [k, s] of Object.entries(sel)) boxes[k] = rect($(s));
    const fonts = { title: cs($('h1.title'))?.fontSize, sub: cs($('.sub'))?.fontSize, cta: cs($('.cta'))?.fontSize, install: cs($('.install'))?.fontSize, badge: cs($('.badge-off'))?.fontSize, small: cs($('.notes .small'))?.fontSize, foot: cs($('.foot'))?.fontSize };
    const issues = [];
    const W = tg.w, H = tg.h, safeX = 36, safeTop = 40, safeBottom = 60;
    for (const [k, b] of Object.entries(boxes)) {
      if (!b) { issues.push('missing ' + k); continue; }
      if (b.x < safeX || b.y < safeTop || b.right > W - safeX || b.bottom > H - safeBottom) issues.push(`${k} outside safe area (x>=${safeX}, bottom<=${H - safeBottom}): ${JSON.stringify(b)}`);
    }
    const ov = (a, b) => { if (!a || !b) return false; const ix = Math.min(a.right, b.right) - Math.max(a.x, b.x), iy = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y); return ix > 2 && iy > 2; };
    // art must not overlap any text block
    for (const k of ['brand', 'title', 'sub', 'cta', 'install', 'notes', 'foot']) {
      if (ov(boxes.art, boxes[k])) issues.push(`art overlaps ${k}`);
    }
    // text blocks should not overlap each other
    const textKeys = ['brand', 'title', 'sub', 'cta', 'install', 'notes', 'foot'];
    for (let i = 0; i < textKeys.length; i++) for (let j = i + 1; j < textKeys.length; j++) if (ov(boxes[textKeys[i]], boxes[textKeys[j]])) issues.push(`${textKeys[i]} overlaps ${textKeys[j]}`);
    // art size ratios (use image natural box inside wrapper: wrapper height = displayed img height)
    const a = boxes.artImg || boxes.art;
    const artH = a.h, artW = a.w, artArea = artW * artH;
    const hRatio = artH / H, aRatio = artArea / (W * H);
    if (hRatio > tg.artMaxH + 0.002) issues.push(`art height ratio ${(hRatio * 100).toFixed(1)}% > ${(tg.artMaxH * 100)}%`);
    if (aRatio > tg.artMaxA + 0.002) issues.push(`art area ratio ${(aRatio * 100).toFixed(1)}% > ${(tg.artMaxA * 100)}%`);
    // font minimums
    const px = v => parseFloat(v || '0');
    if (px(fonts.title) < 70) issues.push('title font < 70: ' + fonts.title);
    if (px(fonts.sub) < 34) issues.push('sub font < 34: ' + fonts.sub);
    if (px(fonts.badge) < 24) issues.push('badge font < 24: ' + fonts.badge);
    if (px(fonts.small) < 24) issues.push('small note font < 24: ' + fonts.small);
    // text content checks
    const text = document.body.innerText.replace(/\s+/g, ' ');
    const banned = ['0.3.8', 'demo', '尚未发布', '未发布', '手动安装', 'README', '演示数据', '界面示意', '小红书', '原创通用鱼', '未使用第三方角色美术'];
    const hitBanned = banned.filter(w => text.toLowerCase().includes(w.toLowerCase()));
    if (hitBanned.length) issues.push('banned words: ' + hitBanned.join(','));
    const required = ['npm 搜索 live-subscriber', '非官方 · 非联名', '大肥鱼贴图由用户提供，仅作装饰', '把关注的 UP 主，', '变成每日图文日报。', '安装到 DeepSeek Harness'];
    const missReq = required.filter(w => !text.includes(w));
    if (missReq.length) issues.push('missing required: ' + missReq.join(' | '));
    const imgOk = (() => { const im = $('.art-wrap img'); return im ? (im.complete && im.naturalWidth > 0) : false; })();
    if (!imgOk) issues.push('art image failed to load');
    return { viewport: { w: tg.w, h: tg.h }, boxes, fonts, art: { hRatio: +(hRatio * 100).toFixed(2), areaRatio: +(aRatio * 100).toFixed(2), imgNatural: (() => { const im = $('.art-wrap img'); return im ? [im.naturalWidth, im.naturalHeight] : null; })() }, text, issues, imgOk };
  }, tg);
  await page.screenshot({ path: tg.out, type: 'png' });
  await page.close();
  report.covers.push({ format: tg.fmt, out: tg.out.replace(promo + '\\', '').replace(promo + '/', ''), bytes: statSync(tg.out).size, ...audit });
  console.log(`[${tg.fmt}] ${tg.out} ${statSync(tg.out).size} bytes issues=${audit.issues.length}` + (audit.issues.length ? ' :: ' + audit.issues.join(' ; ') : ''));
  console.log(`   art height ${audit.art.hRatio}% area ${audit.art.areaRatio}% fonts ${JSON.stringify(audit.fonts)}`);
}
report.ok = report.covers.every(c => c.issues.length === 0);
await browser.close();
writeFileSync(join(promo, 'checks', 'cover-v3-layout.json'), JSON.stringify(report, null, 2) + '\n');
console.log('layout audit ok=' + report.ok + ' -> checks/cover-v3-layout.json');
process.exit(report.ok ? 0 : 2);
