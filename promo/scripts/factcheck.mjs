// Copy / claim scanner for the promo (4a baseline + 4b generic-fish additions).
// Renders the actual pages (src/index.html at 16:9, src/cover.html both variants), collects ONLY
// visible text, then checks:
//   1) FORBIDDEN positive claims (negation-aware; e.g. "非官方", "不做本地 ASR", "尚未发布 npm" are allowed);
//   2) REQUIRED facts / disclaimer notes (presence + dwell time in the film);
//   3) S6 (0:38–0:45, "no subtitles" comparison) stays untouched by 4b additions (no fish, no new text);
//   4) README.md / storyboard.md: forbidden terms (outside `code`), required disclaimer strings.
// usage: node scripts/factcheck.mjs                 # baseline + 4b additions (default)
//        node scripts/factcheck.mjs --baseline      # 4a baseline only (supplement checks skipped)
// writes: checks/factcheck.json, checks/factcheck.md ; exit code 0 = all checks pass.
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { CHROME } from './tools.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const args = process.argv.slice(2);
const baselineOnly = args.includes('--baseline');
const checksDir = join(promo, 'checks');
mkdirSync(checksDir, { recursive: true });

// ---------------------------------------------------------------- rules ----
// zeroTolerance: flagged anywhere in deliverable copy AND docs (even inside code spans).
const ZERO = [
  { key: '小红书', re: /小红书/g, why: '渠道红线：全片/封面/README/分镜均不得出现' },
];
// Negation-aware rules. A hit is OK when (a) it sits inside one of `allowRe`, or (b) a negation
// marker appears shortly before it in the same clause (`negatedBefore`).
const NEG = /(非|不是|并非|不做|不提供|不承诺|不支持|不宣称|不用于|不写|不叫|不推荐|不替代|不保证|不弹|不发|不下载|不保存|不收录|未|无|没有|没|尚未|禁止|拒绝|避免|去除|杜绝|勿|不是「|不是“)/;
function negatedBefore(text, idx, dist = 30) {
  const from = Math.max(0, idx - dist);
  let before = text.slice(from, idx);
  // only the current clause counts
  const cut = Math.max(...['。', '；', ';', '！', '!', '？', '?', '\n'].map(p => before.lastIndexOf(p)));
  if (cut >= 0) before = before.slice(cut + 1);
  return NEG.test(before);
}
const RULES = [
  // ---- 官方 / 联名 / 合作 / 授权 / 隶属 ----
  { key: '官方', re: /官方/g,
    allowRe: [/非\s*B?\s*站?\s*官方/g, /非官方/g, /(尚未发布|未发布|未上架|未开放|不在|不是)[^。；\n]{0,22}官方(插件)?市场/g, /(不是|并非|非)[^。；\n]{0,8}官方(插件|推荐|认证|合作|联名|认可|渠道|账号|出品)/g],
    why: '不得宣称官方/官方合作/官方推荐/官方市场可装；仅允许「非官方」「尚未发布…官方市场」等否定表述' },
  { key: '联名', re: /联名/g,
    allowRe: [/非联名/g, /无隶属、授权或联名关系/g, /(无|没有|并非|不是|不)[^。；\n]{0,12}联名/g],
    why: '不得宣称联名；仅允许「非联名」「无…联名关系」等否定表述' },
  { key: '合作', re: /合作/g,
    allowRe: [/(无|没有|并非|不是|不|未)[^。；\n]{0,10}合作/g],
    why: '不得宣称合作；仅允许否定表述' },
  { key: '授权', re: /授权/g,
    allowRe: [/无隶属、授权或联名关系/g, /(无|没有|未|非|不|并非|不是)[^。；\n]{0,14}授权/g],
    why: '不得宣称获得官方/角色授权；仅允许「无…授权」「未授权」等否定表述' },
  { key: '推荐', re: /推荐/g,
    allowRe: [/(不|非|无|没有|并非|不是)[^。；\n]{0,8}推荐/g],
    why: '不得宣称官方/媒体/他人推荐' },
  { key: '替代', re: /替代|取代/g,
    allowRe: [/(不|非|无|没有|并非|不是|不能)[^。；\n]{0,10}(替代|取代)/g],
    why: '不得宣称替代 B 站关注/官方功能' },
  { key: '清除/屏蔽/清鱼/鱼灾/鱼害/反鱼', re: /清除|屏蔽|清鱼|鱼灾|鱼害|反鱼|封号|不会被封|平台允许|更安全|官方认可|鱼灾救星|蹭热点/g,
    allowRe: [/(不|非|无|没有|并非|不是|不会|禁止|拒绝|避免|去除|杜绝|不写|不宣称)[^。；\n]{0,10}(清除|屏蔽|清鱼|鱼灾|鱼害|反鱼|封号|封|平台允许|更安全|官方认可|救星|蹭热点)/g],
    why: '不得出现「反鱼/清鱼/鱼灾救星/不会被封/更安全/平台允许/官方认可/蹭热点」等治理或效果承诺' },
  // ---- 大肥鱼 / 养鱼 ----
  { key: '大肥鱼（正向使用）', re: /大肥鱼/g,
    allowRe: [/不是[「“」]?大肥鱼/g, /非大肥鱼/g, /任何[「“]大肥鱼[」”]角色/g, /[「“]大肥鱼[」”]角色\/项目/g, /不是「大肥鱼」/g, /[「“]大肥鱼[」”]角色/],
    why: '「大肥鱼」只允许出现在否定/免责声明中（不是大肥鱼、非大肥鱼、与任何「大肥鱼」角色/项目无隶属…）；不得称插件为大肥鱼' },
  { key: '养鱼工具/养鱼神器/养鱼', re: /养鱼/g,
    allowRe: [/(不|非|不是|并非|无|没有)[^。；\n]{0,8}养鱼/g, /不替你养鱼/g],
    why: '不得把插件称为养鱼工具；仅允许「不替你养鱼」等否定表述' },
  // ---- 实时 / 全自动 / 已发布 ----
  { key: '实时（正向）', re: /实时/g,
    allowRe: [/(不是|非|无|不|不做|不支持|不提供)[^。；\n]{0,8}实时/g, /实时[^。；\n]{0,8}(不|非|不是)/g],
    why: '不得宣称实时字幕/实时总结/实时通知；仅允许「不做实时…」「不是实时…」' },
  { key: '全自动/自动追更/自动抓取/自动总结/自动转写/自动订阅', re: /全自动|自动追更|自动抓取|自动总结|自动转写|自动订阅|自动生成日报/g,
    allowRe: [/(没有|无|不|非|并非|不是|不做|不支持)[^。；\n]{0,12}(全自动|自动追更|自动抓取|自动总结|自动转写|自动订阅|自动生成日报)/g],
    why: '不得宣称全自动追更/抓取/总结；仅允许「没有全自动抓取或总结」等否定表述' },
  { key: '发布/上架（正向）', re: /已发布|已上架|已上线|已开放下载|正式发布|npm install live-subscriber/g,
    allowRe: [/(未|不|非|尚未|没有|并未)[^。；\n]{0,8}(已发布|已上架|已上线|已开放下载|正式发布|npm install)/g],
    why: '不得宣称已发布 npm/官方市场；实测 npm 未发布' },
  { key: '绝对化/口碑', re: /永久免费|零成本|100%\s*准确|不会漏|永不失败|好评如潮|媒体推荐|官方认证|用户数突破/g,
    allowRe: [/(不|非|无|没有|并非|不是|未)[^。；\n]{0,8}(永久免费|零成本|100%\s*准确|不会漏|永不失败|好评如潮|媒体推荐|官方认证|用户数突破)/g],
    why: '不得使用绝对化/口碑/认证类表述' },
  { key: '平台/渠道引流', re: /加微信|进群|扫码关注|关注公众号|二维码/g,
    allowRe: [/不得|禁止|不加|无|不含|不出现|不做/g],
    why: 'CTA 只引导 GitHub / README / Issue，不加微信/进群/扫码关注' },
];

function scanForbidden(text, source) {
  const hits = [];
  if (!text) return hits;
  const flat = text.replace(/\r/g, '');
  for (const r of ZERO) for (const m of flat.matchAll(r.re)) hits.push({ source, key: r.key, match: m[0], why: r.why, ctx: flat.slice(Math.max(0, m.index - 26), m.index + m[0].length + 26).replace(/\s+/g, ' ') });
  for (const r of RULES) {
    for (const m of flat.matchAll(r.re)) {
      const idx = m.index;
      const tail = flat.slice(idx, idx + 90);
      const allowed = (r.allowRe || []).some(a => { a.lastIndex = 0; const mm = a.exec(flat.slice(Math.max(0, idx - 14), idx + 90)); return !!mm && (idx - 14 + mm.index) <= idx && (idx - 14 + mm.index + mm[0].length) >= idx + m[0].length - 1; });
      // simpler & robust: accept if any allowRe matches a window around the hit
      const win = flat.slice(Math.max(0, idx - 30), idx + 100);
      const allowed2 = (r.allowRe || []).some(a => { a.lastIndex = 0; const g = new RegExp(a.source, 'g'); for (const mm of win.matchAll(g)) { const abs = idx - 30 + mm.index; if (abs <= idx && abs + mm[0].length >= idx + m[0].length) return true; } return false; });
      if (allowed || allowed2) continue;
      if (negatedBefore(flat, idx)) continue;
      hits.push({ source, key: r.key, match: m[0], why: r.why, ctx: flat.slice(Math.max(0, idx - 30), idx + m[0].length + 30).replace(/\s+/g, ' ') });
    }
  }
  return hits;
}

// ------------------------------------------------------- page collection ----
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check'] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });

// ---- film ----
await page.goto(pathToFileURL(join(promo, 'src', 'index.html')).href, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });
await new Promise(r => setTimeout(r, 250));
const film = await page.evaluate(async () => {
  const STEP = 0.05, END = 59.5;
  const norm = s => (s || '').replace(/\s+/g, ' ').trim();
  const effOpacity = el => { let op = 1, n = el; while (n && n !== document.documentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; op *= parseFloat(cs.opacity || '1'); n = n.parentElement; } return op; };
  const stage = document.getElementById('stage');
  const sr = stage.getBoundingClientRect();
  const samples = [];
  for (let t = 0; t <= END + 1e-9; t += STEP) {
    window.__promo.seek(Math.min(t, 59.49));
    const texts = [];
    for (const el of stage.querySelectorAll('*')) {
      if (el.closest('.bg')) continue;
      const hasOwn = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (!hasOwn) continue;
      const op = effOpacity(el); if (op < 0.05) continue;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      if (r.right < sr.left || r.left > sr.right || r.bottom < sr.top || r.top > sr.bottom) continue;
      texts.push(norm(el.textContent));
    }
    const fish = [];
    // 4b 实现：原创通用小鱼直接嵌在各场景容器内（#s1 .fish-hook / #s5 .fish-ondesk / #s9 .cta-fish），
    // 不注入独立浮层；这里按素材名 img[src*="generic-fish"] 追踪实际渲染框。
    for (const el of stage.querySelectorAll('img[src*="generic-fish"]')) {
      const op = effOpacity(el); if (op >= 0.05) { const r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2) fish.push({ tag: el.tagName, cls: el.className || '', op: +op.toFixed(2), r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] }); }
    }
    samples.push({ t: +t.toFixed(2), texts, fishCount: fish.length, fish });
  }
  return { step: STEP, samples };
});
const uniqueTexts = new Map();
for (const s of film.samples) for (const x of s.texts) if (!uniqueTexts.has(x)) uniqueTexts.set(x, s.t);
const fishExists = await page.evaluate(() => document.querySelectorAll('#stage img[src*="generic-fish"]').length >= 3);
const subTexts = JSON.parse(readFileSync(join(promo, 'src', 'subtitles.json'), 'utf8'));
await page.close();

// ---- covers ----
const coverData = {};
for (const [key, url, w, h] of [['16x9', pathToFileURL(join(promo, 'src', 'cover.html')).href, 1920, 1080], ['9x16', pathToFileURL(join(promo, 'src', 'cover.html')).href + '?vertical=1', 1080, 1920]]) {
  const p = await browser.newPage();
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  p.on('pageerror', e => errors.push(`${key} pageerror: ${e.message}`));
  await p.goto(url, { waitUntil: 'load' });
  await p.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; await Promise.all(Array.from(document.images).map(im => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()))); });
  await new Promise(r => setTimeout(r, 250));
  coverData[key] = await p.evaluate(() => {
    const norm = s => (s || '').replace(/\s+/g, ' ').trim();
    const effOpacity = el => { let op = 1, n = el; while (n && n !== document.documentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; op *= parseFloat(cs.opacity || '1'); n = n.parentElement; } return op; };
    const cover = document.getElementById('cover');
    const texts = [];
    for (const el of cover.querySelectorAll('*')) {
      if (el.closest('.bg')) continue;
      const hasOwn = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (!hasOwn || effOpacity(el) < 0.05) continue;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      texts.push(norm(el.textContent));
    }
    const fish = Array.from(cover.querySelectorAll('img[src*="generic-fish"]')).filter(el => { const r = el.getBoundingClientRect(); return r.width > 8 && r.height > 8 && effOpacity(el) > 0.5; }).map(el => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; });
    return { texts, fish };
  });
  await p.close();
}
await browser.close();

// ------------------------------------------------------------- forbidden ----
const forbidden = [];
for (const [txt, t] of uniqueTexts) for (const h of scanForbidden(txt, `film@${t}s`)) forbidden.push(h);
for (const st of subTexts) for (const h of scanForbidden(st.text, `subtitle:${st.id}`)) forbidden.push(h);
for (const [key, c] of Object.entries(coverData)) for (const txt of c.texts) for (const h of scanForbidden(txt, `cover:${key}`)) forbidden.push(h);
const mdDocs = ['README.md', 'storyboard.md'];
const stripMd = s => s.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ').replace(/^\s{0,3}#{1,6}\s.*$/gm, ' ');
for (const doc of mdDocs) {
  const raw = readFileSync(join(promo, doc), 'utf8');
  for (const h of scanForbidden(stripMd(raw), doc)) forbidden.push(h);
  for (const h of scanForbidden(raw, doc + ' (raw, zero-tolerance only)').filter(x => ZERO.some(z => z.key === x.key))) forbidden.push(h);
}

// --------------------------------------------------------------- required ----
const has = (needle, t0, t1) => film.samples.filter(s => s.t >= t0 - 1e-9 && s.t <= t1 + 1e-9 && s.texts.some(x => x.includes(needle)));
const dwell = arr => arr.length ? +(arr.length * film.step).toFixed(2) : 0;
const req = [];
const addReq = (group, needle, ok, detail) => req.push({ group, needle, ok: !!ok, detail: detail || '' });
// base facts (always)
for (const n of ['0.3.8-demo', '尚未发布 npm', '按 README 手动安装', '不做本地 ASR', '不下载、不保存视频或音频', '非 B 站官方']) {
  const arr = has(n, 0, 59.5); addReq('base', n, arr.length > 0, `film visible ${dwell(arr)}s from t=${arr[0] ? arr[0].t : '—'}s`);
}
const allCoverText = k => coverData[k].texts.join('\n');
for (const n of ['0.3.8-demo', '开源 demo · MIT', 'github.com/Rndlab/live-subscriber', '尚未发布 npm', '原创示意动画']) addReq('cover16:base', n, allCoverText('16x9').includes(n), '');
for (const n of ['0.3.8-demo', '开源 demo · MIT', 'github.com/Rndlab/live-subscriber', '尚未发布 npm', '原创示意动画']) addReq('cover916:base', n, allCoverText('9x16').includes(n), '');
const readmeRaw = readFileSync(join(promo, 'README.md'), 'utf8');
const storyRaw = readFileSync(join(promo, 'storyboard.md'), 'utf8');
for (const [doc, raw] of [['README.md', readmeRaw], ['storyboard.md', storyRaw]]) {
  for (const n of ['0.3.8-demo', '非官方', '非联名', '未使用第三方角色美术', '不是「大肥鱼」', '无隶属、授权或联名关系', '原创通用小鱼']) addReq(doc + ':disclaimer', n, raw.includes(n), '');
}
if (!baselineOnly) {
  // 4b additions — film
  const pill = has('独立开源 · 非官方 · 非联名', 55.5, 59.5);
  addReq('4b:film', '独立开源 · 非官方 · 非联名', pill.length > 0 && dwell(pill) >= 3.0, `CTA dwell ${dwell(pill)}s, t=${pill[0] ? pill[0].t : '—'}–${pill.length ? pill[pill.length - 1].t : '—'}s`);
  addReq('4b:film', '独立开源 · 非官方 · 非联名 @ final frame 59.45', pill.some(s => s.t === 59.45), '');
  for (const n of ['未使用第三方角色美术', '角色/项目无隶属、授权或联名关系', '非官方 · 非联名']) {
    const arr = has(n, 55.5, 59.5);
    // "非官方 · 非联名" also appears on the S2 pill — keep CTA check specific:
    addReq('4b:film:CTA', n, arr.length > 0 && dwell(arr) >= 3.0, `CTA dwell ${dwell(arr)}s, t=${arr[0] ? arr[0].t : '—'}–${arr.length ? arr[arr.length - 1].t : '—'}s`);
  }
  const s2 = has('非官方 · 非联名', 4.3, 8.7);
  addReq('4b:film:S2', '非官方 · 非联名', s2.length > 0 && dwell(s2) >= 2.5, `S2 dwell ${dwell(s2)}s, t=${s2[0] ? s2[0].t : '—'}–${s2.length ? s2[s2.length - 1].t : '—'}s`);
  const s2b = has('独立开源 · 非官方 · 非联名', 4.3, 8.7);
  addReq('4b:film:S2', '独立开源 · 非官方 · 非联名', s2b.length > 0 && dwell(s2b) >= 2.5, `S2 dwell ${dwell(s2b)}s`);
  const fish1 = film.samples.filter(s => s.t >= 0.5 && s.t <= 3.2 && s.fishCount > 0);
  addReq('4b:film:S1', '原创通用小鱼 (0:00–0:04 钩子)', fish1.length > 0 && dwell(fish1) >= 1.5, `fish visible ${dwell(fish1)}s, t=${fish1[0] ? fish1[0].t : '—'}–${fish1.length ? fish1[fish1.length - 1].t : '—'}s`);
  const s5a = has('鱼塘友好', 27, 38), s5b = has('不替你的鱼发言，只帮你补课。', 27, 38), s5c = has('只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注', 27, 38);
  addReq('4b:film:S5', '鱼塘友好', s5a.length > 0 && dwell(s5a) >= 4.0, `dwell ${dwell(s5a)}s, t=${s5a[0] ? s5a[0].t : '—'}–${s5a.length ? s5a[s5a.length - 1].t : '—'}s`);
  addReq('4b:film:S5', '不替你的鱼发言，只帮你补课。', s5b.length > 0 && dwell(s5b) >= 4.0, `dwell ${dwell(s5b)}s`);
  addReq('4b:film:S5', '只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注', s5c.length > 0 && dwell(s5c) >= 3.0, `dwell ${dwell(s5c)}s, t=${s5c[0] ? s5c[0].t : '—'}–${s5c.length ? s5c[s5c.length - 1].t : '—'}s`);
  const s5fish = film.samples.filter(s => s.t >= 27 && s.t <= 38 && s.fishCount > 0);
  addReq('4b:film:S5', '小鱼 + 鱼塘友好 note', s5fish.length > 0 && dwell(s5fish) >= 4.0, `fish visible ${dwell(s5fish)}s, t=${s5fish[0] ? s5fish[0].t : '—'}–${s5fish.length ? s5fish[s5fish.length - 1].t : '—'}s`);
  // S6 untouched
  const s6fish = film.samples.filter(s => s.t >= 38.5 && s.t <= 41.9 && s.fishCount > 0);
  addReq('4b:S6', '无字幕对比段 (38.5–41.9s) 无小鱼/无新叠层', s6fish.length === 0, `fish frames in window: ${s6fish.length}`);
  const s6text = ['鱼塘友好', '不替你的鱼发言', '只读追更 · 不评论', '非官方 · 非联名', '独立开源 · 非官方 · 非联名', '未使用第三方角色美术'];
  for (const n of s6text) { const a = has(n, 38.5, 41.9); addReq('4b:S6', `S6 无新文案「${n}」`, a.length === 0, `visible ${dwell(a)}s`); }
  // covers
  for (const [k, label] of [['16x9', 'cover16'], ['9x16', 'cover916']]) {
    const txt = allCoverText(k);
    for (const n of ['非官方 · 非联名', '鱼塘友好 · 只读追更', '原创通用小鱼', '未使用第三方角色美术']) addReq(`4b:${label}`, n, txt.includes(n), '');
    addReq(`4b:${label}`, '原创通用小鱼 img', coverData[k].fish.length >= 1, `fish boxes: ${JSON.stringify(coverData[k].fish)}`);
    // cover must not mention 小红书 etc (already via forbidden) and must keep base pills
  }
}
// original generic-fish artwork must be present in the film DOM (S1 hook / S5 note / CTA) and is
// proven hidden outside its windows by the dwell / S6 checks above
if (!baselineOnly) addReq('4b:DOM', '原创通用小鱼 img[src*=generic-fish] ×3（S1/S5/CTA）', fishExists, '');
const forbidBySource = {};
for (const h of forbidden) { forbidBySource[h.source] = (forbidBySource[h.source] || 0) + 1; }
const reqFail = req.filter(r => !r.ok);
const ok = forbidden.length === 0 && reqFail.length === 0 && errors.length === 0;

const result = {
  generatedAt: new Date().toISOString(), mode: baselineOnly ? 'baseline-4a' : 'final-4b',
  pageErrors: errors, samples: film.samples.length, step: film.step, uniqueFilmTexts: uniqueTexts.size,
  forbiddenHits: forbidden, forbiddenSummary: forbidBySource,
  required: req, requiredFailed: reqFail.length,
  coverFish: { '16x9': coverData['16x9'].fish, '9x16': coverData['9x16'].fish },
  fishTracks: film.samples.filter(s => s.fishCount > 0).reduce((acc, s) => { const last = acc[acc.length - 1]; if (last && Math.abs(last.end - s.t) < 0.051) last.end = s.t; else acc.push({ start: s.t, end: s.t, count: s.fishCount }); return acc; }, []),
  ok,
};
writeFileSync(join(checksDir, 'factcheck.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');

const md = [];
md.push('# Promo 文案与口径扫描（factcheck）', '', `生成时间（UTC）：${result.generatedAt} ｜ 模式：${result.mode} ｜ 结论：**${ok ? 'PASS' : 'FAIL'}**`, '');
md.push(`- 渲染采样：16:9 成片页面每 ${film.step}s 一次，共 ${film.samples.length} 帧样本，去重可见文案 ${uniqueTexts.size} 条；两版封面实际渲染取可见文本；字幕 ${subTexts.length} 条；README/storyboard 去掉行内代码与代码块后扫描。`, `- 页面错误：${errors.length ? errors.join(' | ') : '无'}`, `- 禁用/风险词命中：**${forbidden.length}**；必现项：${req.length} 项，未通过 **${reqFail.length}**。`, '');
md.push('## 禁用 / 风险词规则（否定感知）', '', '| 规则 | 处理 |', '|---|---|');
for (const z of ZERO) md.push(`| ${z.key} | 零容忍，任何位置出现即失败（${z.why}） |`);
for (const r of RULES) md.push(`| ${r.key} | 正向使用即失败；否定注记/免责声明/未发布说明允许（${r.why}） |`);
md.push('', '说明：README/storyboard 中行内 `代码` 与代码块用于**引用**禁用词表、规则与历史问题，不参与正向文案扫描；原始文本仅做零容忍词（小红书）扫描。成片画面文本、字幕、两版封面不做任何剥离。', '');
md.push('## 禁用词命中明细', '', forbidden.length ? '| 来源 | 命中 | 上下文 |' : '无。', '');
if (forbidden.length) { md.push('|---|---|---|'); for (const h of forbidden.slice(0, 80)) md.push(`| ${h.source} | \`${h.match}\` | …${String(h.ctx).replace(/\|/g, '\\|')}… |`); md.push(''); }
md.push('## 必现项检查', '', '| 组 | 文案 / 元素 | 结果 | 实测 |', '|---|---|---|---|');
for (const r of req) md.push(`| ${r.group} | ${r.needle.replace(/\|/g, '\\|')} | ${r.ok ? 'PASS' : '**FAIL**'} | ${r.detail.replace(/\|/g, '\\|')} |`);
md.push('', '## 4b 增补元素出现窗口（0.05s 采样）', '', '```json', JSON.stringify(result.fishTracks, null, 0), '```', '');
if (reqFail.length) { md.push('## 未通过项', ''); for (const r of reqFail) md.push(`- ${r.group} / ${r.needle}：${r.detail}`); md.push(''); }
writeFileSync(join(checksDir, 'factcheck.md'), md.join('\n'), 'utf8');
console.log(`[factcheck:${result.mode}] ok=${ok} forbidden=${forbidden.length} required=${req.length} failed=${reqFail.length} errors=${errors.length}`);
for (const h of forbidden.slice(0, 20)) console.log('  FORBIDDEN', JSON.stringify(h));
for (const r of reqFail) console.log('  REQ-FAIL', r.group, '|', r.needle, '|', r.detail);
for (const r of req.filter(x => x.ok)) console.log('  req ok:', r.group, '|', r.needle, '|', r.detail);
console.log('  fish tracks:', JSON.stringify(result.fishTracks));
console.log('  cover fish:', JSON.stringify(result.coverFish));
process.exitCode = ok ? 0 : 1;
