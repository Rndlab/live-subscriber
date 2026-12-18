// Copy / claim scanner for the 9:16 cutdown (src/portrait.html, 1080x1920, 36.0 s).
// Same negation-aware rule table as the 16:9 master (scripts/factcheck-rules.mjs, extracted verbatim
// from scripts/factcheck.mjs). Renders the portrait page, samples every 0.05 s, and checks:
//   1) FORBIDDEN positive claims / governance red lines (negation-aware, e.g. 非官方 / 非联名 / 不下载… allowed);
//   2) REQUIRED facts + 4b disclaimers with dwell windows (S2 brand claim, CTA chip + legal note, fish note);
//   3) generic original fish only in B2 (brand) and B8 (CTA) — never in the hook, feature scenes or 0:27–0:31.6 boundary;
//   4) "大肥鱼" appears only inside the explicit no-affiliation disclaimer; no #大肥鱼 / call-to-action / governance claims.
// usage: node scripts/factcheck-9x16.mjs    # writes checks/factcheck-9x16.json + checks/factcheck-9x16.md; exit 0 = pass
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { CHROME } from './tools.mjs';
import { ZERO as BASE_ZERO, RULES, scanForbidden } from './factcheck-rules.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const checksDir = join(promo, 'checks');
mkdirSync(checksDir, { recursive: true });
const DUR = 36.0, STEP = 0.05;

// Extra zero-tolerance terms specific to the 4b governance brief: no call-to-action around the fish,
// no "will not be banned / safer / platform allows / official recognition" claims, no #大肥鱼 hashtag.
const ZERO = [
  ...BASE_ZERO,
  { key: '大肥鱼话题 / 引流', re: /#大肥鱼|让鱼来|评论区接龙|来评论区|打卡|@大肥鱼/g, why: '不得加 #大肥鱼 话题、不号召让鱼来评论区/接龙/打卡、不 @ 鱼相关账号' },
  { key: '治理效果/安全承诺', re: /不会被封|更安全|平台允许|官方认可|鱼灾救星|清鱼|反鱼|鱼灾|鱼害|蹭热点/g, why: '治理背景只作内部取舍依据，不进视频文案（不写不会被封/更安全/平台允许/清鱼/反鱼等）' },
  { key: '官方合作/联名/推荐（正向）', re: /官方合作|官方联名|官方推荐|官方认证|品牌合作|联合出品/g, why: '不得暗示官方合作/联名/推荐' },
  { key: '已发布/已上架（正向）', re: /已发布|已上架|已上线|已开放下载|正式发布/g, why: '尚未发布 npm / 官方市场，只能否定表述' },
];
function scan(text, source) {
  // base rules + portrait-specific zero-tolerance list
  const hits = scanForbidden(text, source);
  for (const r of ZERO) {
    for (const m of String(text || '').matchAll(r.re)) {
      if (hits.some(h => h.source === source && h.match === m[0] && h.key === r.key)) continue;
      if (BASE_ZERO.some(z => z.key === r.key)) continue; // already handled by scanForbidden
      hits.push({ source, key: r.key, match: m[0], why: r.why, ctx: String(text).slice(Math.max(0, m.index - 26), m.index + m[0].length + 26).replace(/\s+/g, ' ') });
    }
  }
  return hits;
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
await page.goto(pathToFileURL(join(promo, 'src', 'portrait.html')).href, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });
await new Promise(r => setTimeout(r, 250));

const film = await page.evaluate(async ({ STEP, END }) => {
  const norm = s => (s || '').replace(/\s+/g, ' ').trim();
  const effOpacity = el => { let op = 1, n = el; while (n && n !== document.documentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; op *= parseFloat(cs.opacity || '1'); n = n.parentElement; } return op; };
  const stage = document.getElementById('stage');
  const sr = stage.getBoundingClientRect();
  const sceneEls = Array.from(document.querySelectorAll('.p-scene'));
  const samples = [];
  for (let t = 0; t <= END + 1e-9; t += STEP) {
    window.__promo.seek(Math.min(t, END - 0.001));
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
    for (const el of stage.querySelectorAll('img[src*="generic-fish"]')) {
      const op = effOpacity(el);
      if (op >= 0.05) { const r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2) fish.push({ src: el.getAttribute('src'), op: +op.toFixed(2), r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] }); }
    }
    const active = sceneEls.filter(s => parseFloat(s.style.opacity) > 0.5).map(s => s.id);
    samples.push({ t: +t.toFixed(2), texts, fishCount: fish.length, fish, active });
  }
  return { step: STEP, samples, imgSrcs: Array.from(new Set(Array.from(stage.querySelectorAll('img')).map(i => i.getAttribute('src')))) };
}, { STEP, END: DUR });

const unique = new Map();
for (const s of film.samples) for (const x of s.texts) if (!unique.has(x)) unique.set(x, s.t);
const compact = s => (s || '').replace(/\s+/g, '');
const allTexts = [...unique.keys()];

// ------------------------------------------------------------- forbidden ----
const forbidden = [];
for (const [txt, t] of unique) for (const h of scan(txt, `9x16@${t}s`)) forbidden.push(h);
const bigFishPos = allTexts.filter(t => compact(t).replace(/任何「大肥鱼」角色\/项目/g, '').includes('大肥鱼'));
const bigFishOk = bigFishPos.length === 0;

// --------------------------------------------------------------- required ----
const has = (needle, t0, t1) => film.samples.filter(s => s.t >= t0 - 1e-9 && s.t <= t1 + 1e-9 && s.texts.some(x => compact(x).includes(compact(needle))));
const dwell = arr => arr.length ? +(arr.length * film.step).toFixed(2) : 0;
const span = arr => arr.length ? `dwell ${dwell(arr)}s, t=${arr[0].t}–${arr[arr.length - 1].t}s` : 'not visible';
const req = [];
const add = (group, needle, ok, detail) => req.push({ group, needle, ok: !!ok, detail: detail || '' });
// base facts
for (const n of ['0.3.8-demo', '尚未发布 npm', '按 README 手动安装', 'github.com/Rndlab/live-subscriber', '不做本地 ASR', '不下载、不保存视频或音频', '非 B 站官方', '开源 · MIT', '尚未发布 npm / 官方市场', '非 B 站官方插件', '使用 B 站非官方接口', '不做实时字幕、直播录制', '原创示意动画']) {
  const arr = has(n, 0, DUR); add('base', n, arr.length > 0, span(arr));
}
// 4b — brand page (B2)
const c2 = has('独立开源 · 非官方 · 非联名', 4.0, 7.4);
add('4b:B2 brand', '独立开源 · 非官方 · 非联名', c2.length > 0 && dwell(c2) >= 2.5, span(c2));
const c2b = has('原创通用小鱼 · 未使用第三方角色美术', 4.0, 7.4);
add('4b:B2 brand', '原创通用小鱼 · 未使用第三方角色美术', c2b.length > 0 && dwell(c2b) >= 2.5, span(c2b));
const c2c = has('非官方 · 非联名', 4.0, 7.4);
add('4b:B2 brand', '非官方 · 非联名', c2c.length > 0 && dwell(c2c) >= 2.5, span(c2c));
// 4b — CTA (B8)
const cta = [31.6, DUR];
const c8 = has('独立开源 · 非官方 · 非联名', ...cta);
add('4b:B8 CTA', '独立开源 · 非官方 · 非联名（琥珀注记胶囊）', c8.length > 0 && dwell(c8) >= 3.0, span(c8));
add('4b:B8 CTA', '独立开源 · 非官方 · 非联名 @ 最后一帧 35.95s', c8.some(s => s.t === 35.95), '');
const legal = '未使用第三方角色美术；与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系';
const c8b = has(legal, ...cta);
add('4b:B8 CTA', legal, c8b.length > 0 && dwell(c8b) >= 3.0, span(c8b));
for (const n of ['未使用第三方角色美术', '与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目', '无隶属、授权或联名关系']) {
  const arr = has(n, ...cta); add('4b:B8 CTA', n, arr.length > 0 && dwell(arr) >= 3.0, span(arr));
}
// 4b — generic fish: only B2 and B8
const fishSamples = film.samples.filter(s => s.fishCount > 0);
const inB2 = [4.0, 7.4], inB8 = [31.6, DUR];
const f2 = fishSamples.filter(s => s.t >= inB2[0] - 1e-9 && s.t <= inB2[1] + 1e-9);
const f8 = fishSamples.filter(s => s.t >= inB8[0] - 1e-9 && s.t <= inB8[1] + 1e-9);
const stray = fishSamples.filter(s => !(s.t >= inB2[0] - 1e-9 && s.t <= inB2[1] + 1e-9) && !(s.t >= inB8[0] - 1e-9 && s.t <= inB8[1] + 1e-9));
add('4b:fish', '小鱼可见于 B2 品牌页（4.0–7.4s）', f2.length > 0 && dwell(f2) >= 2.0, span(f2));
add('4b:fish', '小鱼可见于 B8 CTA（31.6–36.0s）', f8.length > 0 && dwell(f8) >= 2.5, span(f8));
add('4b:fish', '小鱼不出现在 B2 / B8 之外（钩子、功能段、0:27–0:31.6 边界段均无）', stray.length === 0, `stray samples: ${stray.length}${stray.length ? ' @ ' + stray.slice(0, 5).map(s => s.t).join(',') : ''}`);
const fishScenes = [...new Set(fishSamples.flatMap(s => s.active))];
add('4b:fish', '出现小鱼的场景恰为 B2 与 B8', fishScenes.length === 2 && fishScenes.includes('b2') && fishScenes.includes('b8'), `scenes with fish: ${JSON.stringify(fishScenes)}`);
add('4b:fish', 'B7 边界段（27.0–31.6s）无小鱼', film.samples.filter(s => s.t >= 27.0 && s.t <= 31.6 && s.fishCount > 0).length === 0, '');
// 4b — "鱼塘友好 · 只读追更" suite: CTA only
const pond = has('鱼塘友好 · 只读追更', ...cta);
add('4b:B8 鱼塘友好', '鱼塘友好 · 只读追更', pond.length > 0 && dwell(pond) >= 2.0, span(pond));
const say = has('不替你的鱼发言，只帮你补课。', ...cta);
add('4b:B8 鱼塘友好', '不替你的鱼发言，只帮你补课。', say.length > 0 && dwell(say) >= 2.0, span(say));
const ro = has('只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注', ...cta);
add('4b:B8 鱼塘友好', '只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注', ro.length > 0 && dwell(ro) >= 2.0, span(ro));
const pondEarly = film.samples.filter(s => s.t < 31.6 && s.texts.some(x => compact(x).includes('鱼塘友好') || compact(x).includes('不替你的鱼发言')));
add('4b:B8 鱼塘友好', '「鱼塘友好」文案不出现在 31.6s 之前（非全片主题，仅 CTA 注记旁）', pondEarly.length === 0, `early samples: ${pondEarly.length}`);
// generic artwork provenance
const fishSrcs = film.imgSrcs.filter(s => String(s).includes('fish'));
const allowedImgs = ['../../icon.svg', 'generic-fish.svg'];
add('4b:素材', '页面仅使用原创 generic-fish 素材（无 dafeiyu-* / 第三方角色图）', fishSrcs.length === 1 && fishSrcs[0] === 'generic-fish.svg' && film.imgSrcs.every(s => allowedImgs.includes(s)), `img srcs: ${JSON.stringify(film.imgSrcs)}`);
// "大肥鱼" only inside the disclaimer phrase
add('4b:免责声明', '「大肥鱼」仅出现在 B8 免责声明「任何「大肥鱼」角色/项目」中', bigFishOk, bigFishPos.length ? 'unexpected: ' + bigFishPos.map(x => x.slice(0, 40)).join(' | ') : 'only disclaimer occurrence');
// transition sanity: exactly one scene visible at every 0.05s sample
const badActive = film.samples.filter(s => s.active.length !== 1);
add('timeline', '任一采样时刻恰有一个场景可见（无叠帧/无空帧）', badActive.length === 0, `bad samples: ${badActive.length}${badActive.length ? ' @ ' + badActive.slice(0, 5).map(s => s.t + ':' + s.active.join('+')).join(',') : ''}`);
const firstFrame = film.samples[0];
add('timeline', 't=0 首帧即有钩子文案（非黑场）', firstFrame.texts.some(x => compact(x).includes('关注') && compact(x).includes('直播回放越堆越多')), `t=0 texts: ${firstFrame.texts.length}`);
const lastFrame = film.samples[film.samples.length - 1];
const claimCompact = compact('独立开源 · 非官方 · 非联名');
add('timeline', '最后一帧（36.0s 采样点）CTA 与免责声明仍完整可见', lastFrame.texts.some(x => compact(x).includes(claimCompact)) && lastFrame.texts.some(x => compact(x).includes('无隶属、授权或联名关系')), `t=${lastFrame.t}, texts=${lastFrame.texts.length}`);

const forbidBySource = {};
for (const h of forbidden) forbidBySource[h.source] = (forbidBySource[h.source] || 0) + 1;
const reqFail = req.filter(r => !r.ok);
const ok = forbidden.length === 0 && reqFail.length === 0 && errors.length === 0;
const tracks = fishSamples.reduce((acc, s) => { const last = acc[acc.length - 1]; if (last && Math.abs(last.end - s.t) < 0.051) last.end = s.t; else acc.push({ start: s.t, end: s.t, count: s.fishCount }); return acc; }, []);
const result = {
  generatedAt: new Date().toISOString(), mode: '9x16-cutdown-4b', video: 'final/live-subscriber-promo-9x16-1080x1920.mp4',
  duration: DUR, step: film.step, samples: film.samples.length, pageErrors: errors, uniqueTexts: allTexts,
  forbiddenHits: forbidden, forbiddenSummary: forbidBySource, required: req, requiredFailed: reqFail.length,
  fishTracks: tracks, fishScenes, fishImgSrcs: fishSrcs, ok,
};
writeFileSync(join(checksDir, 'factcheck-9x16.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');

const md = [];
md.push('# 9:16 竖版 cutdown 文案与口径扫描（factcheck-9x16）', '', `生成时间（UTC）：${result.generatedAt} ｜ 对象：\`src/portrait.html\`（1080×1920，36.0s，4b 定稿）｜ 结论：**${ok ? 'PASS' : 'FAIL'}**`, '');
md.push(`- 采样：\`window.__promo.seek(t)\` 每 ${film.step}s 一次，t=0–36.0s，共 ${film.samples.length} 帧样本；去重可见文案 ${allTexts.length} 条（仅统计实际可见文本，跨 <br> 的句子拼接后比对）。`, `- 页面错误：${errors.length ? errors.join(' | ') : '无'}`, `- 禁用/风险词命中：**${forbidden.length}**；必现项：${req.length} 项，未通过 **${reqFail.length}**。`, '');
md.push('## 规则来源', '', '- 与 16:9 成片共用同一套否定感知规则（`scripts/factcheck-rules.mjs`，自 `scripts/factcheck.mjs` 原样抽取）：' + RULES.map(r => r.key).join('、') + '。', '- 9:16 额外零容忍：' + ZERO.filter(z => !BASE_ZERO.some(b => b.key === z.key)).map(z => z.key).join('、') + '；另校验「大肥鱼」只出现在免责声明原句中。', '');
md.push('## 禁用词命中明细', '', forbidden.length ? '| 来源 | 命中 | 上下文 |' : '无。', '');
if (forbidden.length) { md.push('|---|---|---|'); for (const h of forbidden.slice(0, 80)) md.push(`| ${h.source} | \`${h.match}\` | …${String(h.ctx).replace(/\|/g, '\\|')}… |`); md.push(''); }
md.push('## 必现项检查', '', '| 组 | 文案 / 元素 | 结果 | 实测 |', '|---|---|---|---|');
for (const r of req) md.push(`| ${r.group} | ${r.needle.replace(/\|/g, '\\|')} | ${r.ok ? 'PASS' : '**FAIL**'} | ${r.detail.replace(/\|/g, '\\|')} |`);
md.push('', '## 小鱼出现窗口（0.05s 采样）', '', '```json', JSON.stringify({ fishTracks: tracks, fishScenes, fishImgSrcs: fishSrcs }, null, 0), '```', '');
md.push('## 去重可见文案（全部）', '', '```text', ...allTexts, '```', '');
if (reqFail.length) { md.push('', '## 未通过项', ''); for (const r of reqFail) md.push(`- ${r.group} / ${r.needle}：${r.detail}`); }
writeFileSync(join(checksDir, 'factcheck-9x16.md'), md.join('\n') + '\n', 'utf8');
console.log(`[factcheck-9x16] ok=${ok} forbidden=${forbidden.length} required=${req.length} failed=${reqFail.length} errors=${errors.length}`);
for (const h of forbidden.slice(0, 20)) console.log('  FORBIDDEN', JSON.stringify(h));
for (const r of reqFail) console.log('  REQ-FAIL', r.group, '|', r.needle, '|', r.detail);
for (const r of req.filter(x => x.ok && x.group !== 'base')) console.log('  req ok:', r.group, '|', r.needle, '|', r.detail);
console.log('  fishTracks:', JSON.stringify(tracks), 'fishScenes:', JSON.stringify(fishScenes));
await browser.close();
process.exitCode = ok ? 0 : 1;
