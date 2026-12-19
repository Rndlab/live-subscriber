// v4 covers: render 16:9 (1920x1080) and 9:16 (1080x1920) low-density covers + layout/copy audit.
// usage: node scripts/cover-v4.mjs   (cwd = promo)
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = pathToFileURL(join(promo, 'src', 'v4', 'cover-v4.html')).href;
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
  await new Promise(r => setTimeout(r, 400));
  await page.evaluate(() => Promise.all(Array.from(document.images).map(i => i.decode().catch(() => {}))));
  await new Promise(r => setTimeout(r, 200));
  const audit = await page.evaluate((tg) => {
    const $ = s => document.querySelector(s);
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
    const cs = el => el ? getComputedStyle(el) : null;
    const sel = { brand: '.brand', kicker: '.kicker', title: 'h1.title', sub: '.sub', cta: '.cta', steps: '.steps', art: '.art-wrap', artImg: '.art-wrap img', foot: '.foot' };
    const boxes = {}; for (const [k, s] of Object.entries(sel)) boxes[k] = rect($(s));
    const fonts = { name: cs($('.brand .name'))?.fontSize, kicker: cs($('.kicker'))?.fontSize, title: cs($('h1.title'))?.fontSize, sub: cs($('.sub'))?.fontSize, cta: cs($('.cta'))?.fontSize, steps: cs($('.steps'))?.fontSize, foot: cs($('.foot'))?.fontSize };
    const issues = [];
    const W = tg.w, H = tg.h, safeX = 36, safeTop = 40, safeBottom = 60;
    for (const [k, b] of Object.entries(boxes)) {
      if (!b) { issues.push('missing ' + k); continue; }
      if (b.x < safeX || b.y < safeTop || b.right > W - safeX || b.bottom > H - safeBottom) issues.push(`${k} outside safe area (x>=${safeX}, bottom<=${H - safeBottom}): ${JSON.stringify(b)}`);
    }
    const ov = (a, b) => { if (!a || !b) return false; const ix = Math.min(a.right, b.right) - Math.max(a.x, b.x), iy = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y); return ix > 2 && iy > 2; };
    for (const k of ['brand', 'kicker', 'title', 'sub', 'cta', 'steps', 'foot']) if (ov(boxes.art, boxes[k])) issues.push('art overlaps ' + k);
    const textKeys = ['brand', 'kicker', 'title', 'sub', 'cta', 'steps', 'foot'];
    for (let i = 0; i < textKeys.length; i++) for (let j = i + 1; j < textKeys.length; j++) if (ov(boxes[textKeys[i]], boxes[textKeys[j]])) issues.push(`${textKeys[i]} overlaps ${textKeys[j]}`);
    const a = boxes.artImg || boxes.art;
    const artH = a.h, artW = a.w, artArea = artW * artH;
    const hRatio = artH / H, aRatio = artArea / (W * H);
    if (hRatio > tg.artMaxH + 0.002) issues.push(`art height ratio ${(hRatio * 100).toFixed(1)}% > ${(tg.artMaxH * 100)}%`);
    if (aRatio > tg.artMaxA + 0.002) issues.push(`art area ratio ${(aRatio * 100).toFixed(1)}% > ${(tg.artMaxA * 100)}%`);
    const px = v => parseFloat(v || '0');
    if (px(fonts.title) < 80) issues.push('title font < 80: ' + fonts.title);
    if (px(fonts.kicker) < 30) issues.push('kicker font < 30: ' + fonts.kicker);
    if (px(fonts.sub) < 36) issues.push('sub font < 36: ' + fonts.sub);
    if (px(fonts.cta) < 42) issues.push('cta font < 42: ' + fonts.cta);
    if (px(fonts.steps) < 30) issues.push('steps font < 30: ' + fonts.steps);
    if (px(fonts.foot) < 24) issues.push('foot font < 24: ' + fonts.foot);
    // line counts: title lines must be exactly 2 visually (two .line spans); check overflow of each .line
    for (const ln of document.querySelectorAll('h1.title .line')) { const r = ln.getBoundingClientRect(); const c = ln.closest('.copy').getBoundingClientRect(); if (r.right > c.right + 1) issues.push('title line overflows copy: ' + ln.textContent); if (ln.scrollWidth > ln.clientWidth + 2) issues.push('title line clipped: ' + ln.textContent); }
    const text = document.body.innerText.replace(/\s+/g, ' ');
    // v4 §6.2 public-material banned words (old disclaimers, old CTA, dev state, internal impl, over-claims, channel red lines)
    const banned = ['非官方', '非联名', '不代表', '独立开源声明', '免责', '代言', '授权', '联名', '官方', '同款', '认证', '背书', '合作', '推荐', '联合出品', '合作伙伴',
      'npm', '搜索 live-subscriber', '一键安装', '已上架', '已发布', '免费', '安装到 DeepSeek Harness', '命令行', '包管理器',
      'demo', '0.3.8', '未发布', '尚未发布', '开发中', '内测', '早期版本', '首个公开', '手动安装', 'README', '测试版', 'beta',
      '模型', '字幕来源', 'B 站字幕', '中文字幕', 'ASR', '下载', '不下载', '保存', '音视频', '标题速览', '硬编', '没字幕', '无字幕', 'Cookie', '单账号', '额度', 'token', '轮询', '重试', '接口', '风控', '只读', '工具数量', '个对话工具',
      '导出', 'Markdown', '源文', '存成文件',
      '自动', '实时', '秒级', '每场', '所有直播', '全部直播', '逐字', '100%', '保证', '永不漏', '最全', '唯一', '首创', '最强', '第一', '准确率', '省钱', '替代', '清除', '反鱼', '鱼灾', '鱼害', '养鱼', '不会被封', '更安全', '下载量', '用户数', '好评', '刷屏',
      '小红书', '刷量', '买赞', '控评', '抽奖', '集赞', '诱导', '评论区', '大肥鱼', '原神', '界面示意', '非实际录屏', '演示数据', '原创通用鱼', '未使用第三方角色美术', '用户提供', '仅作装饰'];
    const hitBanned = banned.filter(w => text.toLowerCase().includes(w.toLowerCase()));
    if (hitBanned.length) issues.push('banned words: ' + hitBanned.join(','));
    const required = ['Live Subscriber', '关注越来越多，想看的别被时间线淹没。', '直播回放，', '也能总结成图文日报。', '昨晚的直播，今天看总结；普通投稿也能读。', 'DSH 添加插件：', 'live-subscriber', '插件', '添加插件', '输入包名', '安装并启用', 'GitHub: Rndlab/live-subscriber', '开源 MIT'];
    const missReq = required.filter(w => !text.includes(w));
    if (missReq.length) issues.push('missing required: ' + missReq.join(' | '));
    const imgOk = (() => { const im = $('.art-wrap img'); return im ? (im.complete && im.naturalWidth > 0) : false; })();
    if (!imgOk) issues.push('art image failed to load');
    return { viewport: { w: tg.w, h: tg.h }, boxes, fonts, art: { hRatio: +(hRatio * 100).toFixed(2), areaRatio: +(aRatio * 100).toFixed(2), imgNatural: (() => { const im = $('.art-wrap img'); return im ? [im.naturalWidth, im.naturalHeight] : null; })() }, text, issues, imgOk };
  }, tg);
  await page.screenshot({ path: tg.out, type: 'png' });
  await page.close();
  const bytes = statSync(tg.out).size; const sha256 = createHash('sha256').update(readFileSync(tg.out)).digest('hex').toUpperCase();
  report.covers.push({ format: tg.fmt, out: tg.out.replace(promo + '\\', '').replace(promo + '/', ''), bytes, sha256, ...audit });
  console.log(`[${tg.fmt}] ${tg.out} ${bytes} B sha256=${sha256} issues=${audit.issues.length}` + (audit.issues.length ? ' :: ' + audit.issues.join(' ; ') : ''));
  console.log(`   art height ${audit.art.hRatio}% area ${audit.art.areaRatio}% fonts ${JSON.stringify(audit.fonts)}`);
}
report.ok = report.covers.every(c => c.issues.length === 0);
await browser.close();
writeFileSync(join(promo, 'checks', 'cover-v4-layout.json'), JSON.stringify(report, null, 2) + '\n');
console.log('layout audit ok=' + report.ok + ' -> checks/cover-v4-layout.json');
process.exit(report.ok ? 0 : 2);
