// audit-9x16.mjs — formal layout + timeline audit for the 9:16 cutdown (1080x1920, 30 fps, 36.0 s).
// Usage: node scripts/audit-9x16.mjs [--out=checks] [--shots=verify/9x16/frames]
// Outputs: checks/portrait-layout.json + checks/portrait-layout.md (and optional settled-time PNG screenshots).
// Reuses the same geometric rules as the 16:9 layout audit (text leaves / images / boxes inside the safe area,
// no cross-element overlap, no nowrap overflow, no collision with the top bar / progress bar).
import puppeteer from '../.tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { CHROME } from './tools.mjs';

const chromeArgs = ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--no-first-run', '--no-default-browser-check'];

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const arg = (name, dflt) => { const hit = process.argv.find(a => a.startsWith(`--${name}=`)); return hit ? hit.slice(name.length + 3) : dflt; };
const outDir = join(promo, arg('out', 'checks'));
const shotsDir = arg('shots', '');
if (shotsDir) mkdirSync(join(promo, shotsDir), { recursive: true });
mkdirSync(outDir, { recursive: true });

const VIEW = { width: 1080, height: 1920 };
const FPS = 30;
const FRAMES = 1080;
const DURATION = 36.0;
const SAFE = { left: 48, right: VIEW.width - 48, top: 40, bottom: VIEW.height - 24 };
const FISH_SCENES = { b2: 1, b8: 1 }; // every other scene must show zero fish
const ALLOWED_IMGS = ['../../icon.svg', 'generic-fish.svg'];

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: chromeArgs });
const page = await browser.newPage();
await page.setViewport({ ...VIEW, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(pathToFileURL(join(promo, 'src', 'portrait.html')).href, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 20000 });
await page.evaluate(async () => { await document.fonts.ready; });
await new Promise(r => setTimeout(r, 300));

const layout = await page.evaluate(({ SAFE, FISH_SCENES, ALLOWED_IMGS }) => {
  const stage = document.getElementById('stage');
  const sr = stage.getBoundingClientRect();
  const q = s => Array.from(document.querySelectorAll(s));
  const scenes = q('.p-scene').map(el => ({ id: el.id, start: +el.dataset.start, end: +el.dataset.end, nofadeout: el.dataset.nofadeout === '1' }));
  const vis = el => { let op = 1, n = el; while (n && n !== document.documentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; op *= parseFloat(cs.opacity || '1'); n = n.parentElement; } return op; };
  const boxCls = ['card', 'replay', 'claimbox', 'fishnote', 'bound', 'tool', 'pill', 'tag', 'cand', 'syncrow', 'searchbox', 'inputbar', 'notif', 'repocard', 'btn', 'stat', 'chips', 'b8chips', 'toollist', 'bullets', 'tagrow', 'cand-head', 'bullet', 'bl', 'b8claim', 'b8tag', 'claim', 'chips', 'topbar'];
  const isBoxEl = el => boxCls.some(c => el.classList.contains(c));
  const isImgEl = el => el.tagName === 'IMG';
  const rect = r => [r.left, r.top, r.right, r.bottom].map(v => Math.round(v));
  const out = [];
  for (const s of scenes) {
    const mid = +(s.start + (s.end - s.start) * 0.62).toFixed(3);
    window.__promo.seek(mid);
    const scene = document.getElementById(s.id);
    const wrap = scene.querySelector('.wrap');
    const issues = [];
    const nodes = [];
    // settled-state check for every entrance element
    const rises = Array.from(scene.querySelectorAll('.r'));
    const ops = rises.map(el => +parseFloat(getComputedStyle(el).opacity || '0').toFixed(3));
    const riseMin = Math.min(...ops);
    if (riseMin < 0.999) issues.push({ kind: 'unsettled-rise', minOpacity: riseMin });
    for (const el of scene.querySelectorAll('*')) {
      if (['SCRIPT', 'STYLE', 'SVG', 'PATH', 'BR', 'I'].includes(el.tagName)) continue;
      if (el.closest('.bg')) continue;
      const op = vis(el);
      if (op < 0.99) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const ownText = Array.from(el.childNodes).filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(' ');
      const isImg = isImgEl(el);
      const isBox = isBoxEl(el);
      if (ownText || isImg || isBox) {
        if (r.left < SAFE.left || r.right > SAFE.right || r.top < SAFE.top || r.bottom > SAFE.bottom) {
          issues.push({ kind: 'bounds', tag: el.tagName, cls: String(el.className || '').slice(0, 40), rect: rect(r), text: (ownText || el.getAttribute('alt') || '').slice(0, 34) });
        }
      }
      if (ownText && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).whiteSpace === 'nowrap') {
        issues.push({ kind: 'overflow', cls: String(el.className || '').slice(0, 40), sw: el.scrollWidth, cw: el.clientWidth, text: ownText.slice(0, 34) });
      }
      if (ownText || isImg || isBox) nodes.push({ el, r, ownText, isImg, isBox, cls: String(el.className || el.tagName) });
    }
    // top bar (fixed chrome) must never be touched by scene content
    const topbar = document.querySelector('.topbar');
    if (topbar) {
      const tr = topbar.getBoundingClientRect();
      for (const n of nodes) {
        if (n.el.closest('.topbar')) continue;
        if (n.el.contains(topbar) || topbar.contains(n.el)) continue;
        if (!(n.ownText || n.isImg || n.isBox)) continue;
        const ia = Math.max(0, Math.min(n.r.right, tr.right) - Math.max(n.r.left, tr.left));
        const ib = Math.max(0, Math.min(n.r.bottom, tr.bottom) - Math.max(n.r.top, tr.top));
        if (ia * ib > 12) issues.push({ kind: 'topbar-collision', cls: n.cls.slice(0, 30), area: Math.round(ia * ib) });
      }
    }
    const seen = new Set();
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (a.el.closest('.topbar') || b.el.closest('.topbar')) continue;
      if (a.isBox && b.isBox && !(a.el.classList.contains('pill') || b.el.classList.contains('pill'))) continue;
      const ia = Math.max(0, Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left));
      const ib = Math.max(0, Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top));
      const area = ia * ib;
      if (area <= 8) continue;
      if (a.isBox || b.isBox) {
        const leaf = a.isBox ? b : a, box = a.isBox ? a : b;
        if (box.el.contains(leaf.el)) continue;
        if (area > 12) issues.push({ kind: 'overlap-box', a: (a.ownText || a.cls).slice(0, 24), b: (b.ownText || b.cls).slice(0, 24), area: Math.round(area) });
      } else if (a.ownText && b.ownText) {
        issues.push({ kind: 'overlap-text', a: a.ownText.slice(0, 22), b: b.ownText.slice(0, 22), area: Math.round(area) });
      }
    }
    const uniq = []; const ks = new Set();
    for (const it of issues) { const k = JSON.stringify(it); if (!ks.has(k)) { ks.add(k); uniq.push(it); } }
    // images & fish
    const imgs = Array.from(scene.querySelectorAll('img')).map(img => ({ src: img.getAttribute('src'), vis: +vis(img).toFixed(2), rect: rect(img.getBoundingClientRect()) }));
    const badImgs = imgs.filter(i => !ALLOWED_IMGS.includes(i.src));
    const fish = imgs.filter(i => /generic-fish/.test(i.src) && i.vis >= 0.5);
    const expectFish = FISH_SCENES[s.id] || 0;
    if (badImgs.length) uniq.push({ kind: 'disallowed-img', srcs: badImgs.map(i => i.src) });
    if (fish.length !== expectFish) uniq.push({ kind: 'fish-count', expected: expectFish, got: fish.length });
    if (fish.some(f => { const w = f.rect[2] - f.rect[0], h = f.rect[3] - f.rect[1]; return w < 80 || h < 44; })) uniq.push({ kind: 'fish-too-small', fish });
    const wr = wrap.getBoundingClientRect();
    out.push({ id: s.id, start: s.start, end: s.end, mid, wrapTop: Math.round(wr.top), wrapHeight: Math.round(wr.height), riseCount: rises.length, riseMinOpacity: +riseMin.toFixed(3), fishCount: fish.length, fish: fish.map(f => ({ src: f.src, rect: f.rect })), imgs, issues: uniq });
  }
  return { stage: [sr.width, sr.height], scenes: out };
}, { SAFE, FISH_SCENES, ALLOWED_IMGS });

// timeline sweep: every frame of the 30 fps timeline (1080 frames)
const timeline = await page.evaluate(({ FRAMES, FPS }) => {
  const scenes = Array.from(document.querySelectorAll('.p-scene'));
  const vis = el => { let op = 1, n = el; while (n && n !== document.documentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; op *= parseFloat(cs.opacity || '1'); n = n.parentElement; } return op; };
  let badFrames = 0, minRise = Infinity, minRiseAt = 0, minVisible = 9, maxVisible = 0;
  const bad = [], cuts = [];
  const cutsAt = new Set(scenes.map(s => +s.dataset.start));
  for (let f = 0; f < FRAMES; f++) {
    const t = f / FPS;
    window.__promo.seek(t);
    const active = scenes.filter(s => +parseFloat(s.style.opacity || '0') > 0.5);
    if (active.length !== 1) { badFrames++; if (bad.length < 8) bad.push({ f, t: +t.toFixed(3), active: active.map(s => s.id) }); continue; }
    const sc = active[0];
    const rises = Array.from(sc.querySelectorAll('.r')).map(vis);
    const sum = rises.reduce((a, b) => a + b, 0);
    if (sum < minRise) { minRise = sum; minRiseAt = +t.toFixed(3); }
    if (rises.length < minVisible) minVisible = rises.length;
    if (rises.length > maxVisible) maxVisible = rises.length;
    if (f === 0) cuts.push({ f, t: 0, active: sc.id, riseSum: +sum.toFixed(3) });
    for (const c of cutsAt) if (Math.abs(t - c) < 1e-6) cuts.push({ f, t: +t.toFixed(3), active: sc.id, riseSum: +sum.toFixed(3) });
  }
  window.__promo.seek(0);
  return { frames: FRAMES, fps: FPS, badFrames, bad, minRiseSum: +minRise.toFixed(3), minRiseAt, minRiseCount: minVisible, maxRiseCount: maxVisible, cuts };
}, { FRAMES, FPS });

// optional screenshots at each settled mid + the first frame of each scene (for human review)
if (shotsDir) {
  for (const s of layout.scenes) {
    await page.evaluate(t => window.__promo.seek(t), s.mid);
    await new Promise(r => setTimeout(r, 50));
    await page.screenshot({ path: join(promo, shotsDir, `settled_${s.id}_${s.mid.toFixed(2)}.png`) });
  }
  for (const c of timeline.cuts.filter(c => c.f > 0)) {
    await page.evaluate(t => window.__promo.seek(t), c.t);
    await new Promise(r => setTimeout(r, 50));
    await page.screenshot({ path: join(promo, shotsDir, `cut_${c.t.toFixed(2)}.png`) });
  }
}

const issues = [];
if (errs.length) issues.push({ kind: 'page-errors', detail: errs });
const sceneIssues = layout.scenes.flatMap(s => s.issues.map(i => ({ scene: s.id, ...i })));
if (sceneIssues.length) issues.push(...sceneIssues);
if (layout.stage[0] !== VIEW.width || layout.stage[1] !== VIEW.height) issues.push({ kind: 'stage-size', got: layout.stage });
const want = layout.scenes.map(s => s.id).join(',');
const seqOk = want === 'b1,b2,b3,b4,b5,b5b,b6,b7,b8';
if (!seqOk) issues.push({ kind: 'scene-sequence', got: want });
if (layout.scenes[0].start !== 0 || layout.scenes[layout.scenes.length - 1].end !== DURATION) issues.push({ kind: 'scene-bounds', first: layout.scenes[0].start, last: layout.scenes[layout.scenes.length - 1].end });
if (timeline.badFrames) issues.push({ kind: 'timeline-multi-or-empty-scene', count: timeline.badFrames, sample: timeline.bad });
if (timeline.minRiseSum < 2.0) issues.push({ kind: 'timeline-sparse-first-frame', minRiseSum: timeline.minRiseSum, at: timeline.minRiseAt });
const ok = issues.length === 0;

const report = {
  generatedAt: new Date().toISOString(),
  tool: 'scripts/audit-9x16.mjs',
  page: 'src/portrait.html',
  viewport: VIEW, fps: FPS, frames: FRAMES, duration: DURATION,
  safeArea: SAFE, fishScenesExpected: FISH_SCENES,
  sceneCount: layout.scenes.length,
  scenes: layout.scenes,
  timeline,
  totals: { issues: issues.length, sceneIssues: sceneIssues.length, overlaps: sceneIssues.filter(i => /overlap/.test(i.kind)).length, overflow: sceneIssues.filter(i => i.kind === 'overflow').length, bounds: sceneIssues.filter(i => i.kind === 'bounds').length, fishViolations: sceneIssues.filter(i => /fish|img/.test(i.kind)).length, topbarCollisions: sceneIssues.filter(i => i.kind === 'topbar-collision').length },
  ok,
  issues,
};
writeFileSync(join(outDir, 'portrait-layout.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

const md = [];
md.push('# 9:16 竖版 cutdown · 排版与时间线自检（portrait-layout）', '');
md.push(`- 生成：\`scripts/audit-9x16.mjs\`（${report.generatedAt}）`);
md.push(`- 页面：\`src/portrait.html\`；视口 ${VIEW.width}×${VIEW.height}；30 fps / ${FRAMES} 帧 / ${DURATION.toFixed(1)} s；场景数 ${layout.scenes.length}`);
md.push(`- 安全区：x ∈ [${SAFE.left}, ${SAFE.right}]，y ∈ [${SAFE.top}, ${SAFE.bottom}]（避开顶栏与底部进度条）；内容框水平居中 + 垂直居中`);
md.push(`- 结论：**${ok ? 'PASS' : 'FAIL'}** — issues=${issues.length}；场景内问题 ${sceneIssues.length}（重叠 ${report.totals.overlaps} / 溢出 ${report.totals.overflow} / 越界 ${report.totals.bounds} / 鱼素材 ${report.totals.fishViolations} / 顶栏碰撞 ${report.totals.topbarCollisions}）；时间线坏帧 ${timeline.badFrames}/${FRAMES}`, '');
md.push('## 逐场景（settled = start + 0.62 × 时长）', '');
md.push('| 场景 | 区间 (s) | settled (s) | 内容块 top/height (px) | 入场元素 | 入场完成最小 opacity | 可见小鱼 | 问题 |');
md.push('|---|---|---|---|---|---|---|---|');
for (const s of layout.scenes) md.push(`| ${s.id} | ${s.start.toFixed(2)}–${s.end.toFixed(2)} | ${s.mid.toFixed(2)} | ${s.wrapTop} / ${s.wrapHeight} | ${s.riseCount} | ${s.riseMinOpacity} | ${s.fishCount}（${s.fish.map(f => f.src).join(',') || '—'}） | ${s.issues.length} |`);
md.push('', '## 时间线（逐帧 30 fps）', '');
md.push(`- 每帧恰有一个场景可见（opacity>0.5）：坏帧 **${timeline.badFrames}** / ${FRAMES}`);
md.push(`- 每帧当前场景已入场文本量（\\sum .r opacity）最小值 **${timeline.minRiseSum}** @ t=${timeline.minRiseAt}s（≥2.0 视为画面不空；首帧即有主标题+副标题）`);
md.push(`- 入场元素数范围：${timeline.minRiseCount}–${timeline.maxRiseCount}`, '');
md.push('### 切点帧（硬切后首帧，预滚入场已在切前完成）', '');
md.push('| 帧 | t (s) | 场景 | 已入场文本量 Σopacity |', '|---|---|---|---|');
for (const c of timeline.cuts) md.push(`| ${c.f} | ${c.t.toFixed(3)} | ${c.active} | ${c.riseSum} |`);
md.push('', '## 规则说明', '');
md.push('- 转场：硬切（场景整体不交叉淡化，避免双曝光）；`.r` 入场提前量 `PREROLL=0.52s`（首场景 0.62s）在切点前预滚，切点主标题已基本成形，其余元素在切后 0.1–0.45s 级联到位；末场景 `data-nofadeout` 保持至 36.0s。');
md.push('- 重叠判定：文本叶/图片/盒子两两求交；盒子与自身的后代文本不算；面积 > 12 px² 才记；顶栏视为固定 chrome，与场景内容相交 > 12 px² 记 topbar-collision。');
md.push('- 小鱼：仅允许原创 `generic-fish.svg`（及项目自有 `../../icon.svg` 图标）；B2/B8 各 1 条（可见框宽 ≥80px、高 ≥44px；素材为 2:1 横向小鱼），其余场景 0 条；B7 边界段（27.0–31.6s）无鱼。');
md.push('- 文字禁用词与注记停留由 `scripts/factcheck-9x16.mjs` → `checks/factcheck-9x16.*` 独立验证。', '');
if (issues.length) { md.push('## 问题明细', ''); for (const i of issues.slice(0, 40)) md.push('- ' + JSON.stringify(i)); }
writeFileSync(join(outDir, 'portrait-layout.md'), md.join('\n') + '\n', 'utf8');

console.log(`[audit-9x16] ok=${ok} scenes=${layout.scenes.length} issues=${issues.length} sceneIssues=${sceneIssues.length}`);
console.log(`  timeline: badFrames=${timeline.badFrames}/${FRAMES} minRiseSum=${timeline.minRiseSum}@${timeline.minRiseAt}s frame0RiseSum=${timeline.cuts[0].riseSum}`);
for (const s of layout.scenes) console.log(`  ${s.id}: top=${s.wrapTop} h=${s.wrapHeight} riseMin=${s.riseMinOpacity} fish=${s.fishCount} issues=${s.issues.length}`);
for (const it of issues.slice(0, 20)) console.log('  ISSUE', JSON.stringify(it));
await browser.close();
process.exit(ok ? 0 : 1);
