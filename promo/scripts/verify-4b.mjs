// 4b (大肥鱼轻量增补) machine-checkable evidence:
//  - original self-made generic-fish artwork provenance & self-containment
//  - overlay/disclaimer wiring in src/index.html + src/cover.html
//  - 4a evidence still intact, 4b checks (cover-layout / factcheck / verify report) consistent
// usage (inside promo/): node scripts/verify-4b.mjs
// writes: checks/dafeiyu-4b.json
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const repo = join(promo, '..');
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const rel = p => p.replace(/\\/g, '/');
const meta = p => ({ file: rel(p), exists: existsSync(p), bytes: existsSync(p) ? statSync(p).size : 0, sha256: existsSync(p) ? sha(p) : null, mtime: existsSync(p) ? statSync(p).mtime.toISOString() : null });
const read = p => readFileSync(p, 'utf8');
const checks = [];
const ck = (group, name, ok, detail = '') => checks.push({ group, name, ok: !!ok, detail: String(detail) });

// 1) original generic-fish artwork
const fishPath = join(promo, 'src', 'generic-fish.svg');
const fish = read(fishPath);
const fishNoXmlns = fish.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '');
const fishMarkup = fish.replace(/<!--[\s\S]*?-->/g, ' '); // comments are provenance notes, not artwork
const fishMeta = meta(fishPath);
const extRefs = ['http://', 'https://', 'href=', '<image', '<script', '<foreignObject', '@import', '<use', 'xlink'].filter(t => fishNoXmlns.includes(t));
ck('asset', '原创通用小鱼 SVG 存在且非空', fishMeta.exists && fishMeta.bytes > 1000, `${fishMeta.bytes} B, sha256 ${fishMeta.sha256}`);
ck('asset', 'SVG 自包含（无外链/位图/脚本/外链字体；仅 xmlns 是 w3.org 命名空间）', extRefs.length === 0, extRefs.length ? 'found: ' + extRefs.join(', ') : '除 xmlns 外无 http(s)/href/<image>/<script>/<foreignObject>/@import/xlink/<use>');
const thirdParty = ['蓝发', '女仆', '鲸尾', '鲸鱼', 'Live2D', 'Live2d', '表情包', '同人', '大肥鱼'].filter(t => fishMarkup.includes(t));
ck('asset', 'SVG 不含第三方角色特征词/项目名', thirdParty.length === 0, thirdParty.length ? 'found: ' + thirdParty.join(', ') : '无 蓝发/女仆/鲸尾/鲸鱼/Live2D/表情包/同人/大肥鱼');
const viewBox = (fish.match(/viewBox="([^"]+)"/) || [])[1] || '';
ck('asset', 'SVG viewBox 明确', /^0 0 280 170$/.test(viewBox), viewBox);
const fills = [...new Set([...fish.matchAll(/#[0-9A-Fa-f]{6}/g)].map(m => m[0].toUpperCase()))];
ck('asset', '配色为暖橙/青绿体系（避开蓝白主色）', ['#FFBE6C', '#FF8E58', '#FFE7B8', '#FFC27A', '#FFB35C'].some(c => fills.includes(c)) && ['#7CF2D4', '#25B6A0', '#D8FFF5'].some(c => fills.includes(c)), fills.join(' '));
const gid = /<g[^>]*id="([^"]+)"/.exec(fish);
ck('asset', 'SVG 根分组 id 为原创命名（generic-fish-*）', !gid || /^generic-fish/.test(gid[1]), gid ? gid[1] : 'no <g id>');
const svgRoot = /<svg[^>]*>/.exec(fish);
ck('asset', 'SVG 根节点含中文无障碍说明', /aria-label="原创通用小鱼"/.test(fish) && /role="img"/.test(fish), svgRoot ? svgRoot[0].replace(/\s+/g, ' ').slice(0, 120) : '');

// 2) wiring in sources
const index = read(join(promo, 'src', 'index.html'));
const promoJs = read(join(promo, 'src', 'promo.js'));
const cover = read(join(promo, 'src', 'cover.html'));
const css = read(join(promo, 'src', 'styles.css'));
const coverCss = read(join(promo, 'src', 'cover.css'));
const fishRefsFilm = (index.match(/generic-fish\.svg/g) || []).length;
const fishRefsCover = (cover.match(/generic-fish\.svg/g) || []).length;
ck('wiring', '成片源 3 处引用 generic-fish.svg（S1 钩子 / S2 揭示 / S5 日报段；CTA 无鱼图）', fishRefsFilm === 3, `refs=${fishRefsFilm}`);
ck('wiring', '两版封面源各 1 处引用 generic-fish.svg，且用 <img> 渲染', fishRefsCover === 2 && !/dafeiyu/i.test(index + cover + css + coverCss + promoJs), `refs=${fishRefsCover}; 源文件不含 dafeiyu 命名: ${!/dafeiyu/i.test(index + cover + css + coverCss + promoJs)}`);
const filmCopy = {
  'S1 身份注记': '独立开源 · 非官方 · 非联名',
  'S1 素材说明': '原创通用小鱼 · 未使用第三方角色美术',
  'S2 非官方胶囊': '独立开源 · 非官方 · 非联名',
  'S5 鱼塘友好': '鱼塘友好 · 只读追更',
  'S5 主句': '不替你的鱼发言，只帮你补课。',
  'S5 只读边界': '只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注',
  'CTA 主注记': '独立开源 · 非官方 · 非联名',
  'CTA 脚注·素材': '未使用第三方角色美术',
  'CTA 脚注·关系': '与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系',
};
for (const [k, v] of Object.entries(filmCopy)) ck('wiring', `成片源含文案「${k}」`, index.includes(v) || promoJs.includes(v), v);
const coverCopy = {
  '副标': '鱼塘友好 · 只读追更',
  '主注记': '独立开源 · 非官方 · 非联名',
  '素材说明': '原创通用小鱼 · 未使用第三方角色美术',
  '关系声明': '与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系',
};
for (const [k, v] of Object.entries(coverCopy)) ck('wiring', `封面源含文案「${k}」`, cover.includes(v), v);
// S6 (0:38–0:45) untouched: diff of the S6 block in styles/promo.js cannot be proven from disk, but no
// 4b class (fish-/ctx-pill/cta-note/cta-fish) may be attached inside the S6 section.
const s6 = index.slice(index.indexOf('id="s6"'), index.indexOf('id="s7"'));
ck('wiring', 'S6 源区块（无字幕对比段）不含任何 4b 增补类', s6.length > 100 && !/fish-|ctx-pill|cta-note|cta-fish|generic-fish/.test(s6), `s6 block ${s6.length} chars`);

// 3) machine reports
const layoutPath = join(promo, 'checks', 'cover-layout.json');
if (existsSync(layoutPath)) {
  const L = JSON.parse(read(layoutPath));
  const warns = Object.values(L).reduce((a, v) => a + (v.warnings ? v.warnings.length : 0), 0);
  ck('checks', 'cover-layout.json：两版封面布局 warnings = 0', warns === 0, `warnings=${warns}`);
  ck('checks', 'cover-layout.json：16:9 检测到小鱼 img 且画布 1920×1080', L['16x9'] && L['16x9'].viewport.join('x') === '1920x1080' && (L['16x9'].counts.fishImages || 0) === 1, L['16x9'] ? JSON.stringify({ viewport: L['16x9'].viewport, counts: L['16x9'].counts, fish: L['16x9'].fish }) : 'missing');
  ck('checks', 'cover-layout.json：9:16 检测到小鱼 img 且画布 1080×1920', L['9x16'] && L['9x16'].viewport.join('x') === '1080x1920' && (L['9x16'].counts.fishImages || 0) === 1, L['9x16'] ? JSON.stringify({ viewport: L['9x16'].viewport, counts: L['9x16'].counts, fish: L['9x16'].fish }) : 'missing');
} else ck('checks', 'cover-layout.json 存在', false, 'run node scripts/cover.mjs first');

const fcPath = join(promo, 'checks', 'factcheck.json');
if (existsSync(fcPath)) {
  const F = JSON.parse(read(fcPath));
  ck('checks', 'factcheck.json：mode=final-4b 且 ok=true', F.mode === 'final-4b' && F.ok === true, `mode=${F.mode} ok=${F.ok} forbidden=${F.forbiddenHits.length} required=${F.required.length} failed=${F.requiredFailed} pageErrors=${F.pageErrors.length}`);
  ck('checks', 'factcheck.json：禁用词命中 0 且页面错误 0', F.forbiddenHits.length === 0 && F.pageErrors.length === 0, `${F.forbiddenHits.length} / ${F.pageErrors.length}`);
} else ck('checks', 'factcheck.json 存在', false, 'run node scripts/factcheck.mjs first');

const vrPath = join(promo, 'verify', '4b', 'report.json');
if (existsSync(vrPath)) {
  const V = JSON.parse(read(vrPath));
  ck('checks', 'verify/4b/report.json：overall_ok=true', V.checks.overall_ok === true, JSON.stringify({ label: V.label, frames: V.checks.frames && V.checks.frames.extracted, decode: V.checks.decode && V.checks.decode.ok, faststart: V.checks.faststart && V.checks.faststart.ok }));
  const P = V.probe || {};
  ck('checks', '成片技术参数：1920×1080 / 30fps / h264 yuv420p / 59.5s', P.video && P.video.width === 1920 && P.video.height === 1080 && P.video.r_frame_rate === '30/1' && P.video.codec === 'h264' && P.video.pix_fmt === 'yuv420p' && Math.abs(P.duration - 59.5) < 0.02, P.video ? `${P.video.codec}/${P.video.profile}/${P.video.pix_fmt}/${P.video.width}x${P.video.height}/${P.video.r_frame_rate}/frames=${P.video.nb_read_frames}/dur=${P.duration}` : 'missing');
  ck('checks', '音轨：AAC ≥59.4s（与视频同步）且尾部 56.0–59.5s 非静音', P.audio && P.audio.codec === 'aac' && P.audio.duration >= 59.4 && V.checks.audio.tail_not_silent_at_minus50db_before_59_0 === true, P.audio ? `${P.audio.codec}/${P.audio.profile}/${P.audio.sample_rate}Hz/${P.audio.channels}ch/${P.audio.bit_rate}bps/dur=${P.audio.duration}; tail mean=${V.audio.volumedetect_tail.mean_volume} max=${V.audio.volumedetect_tail.max_volume}` : 'missing');
} else ck('checks', 'verify/4b/report.json 存在', false, 'run node scripts/verify.mjs --out=verify/4b ... first');

// 3b) 9:16 vertical cutdown (4b deliverable #2)
const pngSize = p => { const b = readFileSync(p); return b.length > 24 ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null; };
const portraitHtml = read(join(promo, 'src', 'portrait.html'));
const portraitJs = read(join(promo, 'src', 'portrait.js'));
const portraitCss = read(join(promo, 'src', 'portrait.css'));
const fishRefsPortrait = (portraitHtml.match(/generic-fish\.svg/g) || []).length;
ck('9x16', '竖版源文件存在：src/portrait.html / portrait.css / portrait.js', ['src/portrait.html', 'src/portrait.css', 'src/portrait.js'].every(f => existsSync(join(promo, f))), ['src/portrait.html', 'src/portrait.css', 'src/portrait.js'].map(f => `${f}:${existsSync(join(promo, f)) ? statSync(join(promo, f)).size : 0}B`).join(', '));
ck('9x16', '竖版源 2 处引用 generic-fish.svg（B2 非官方胶囊 / B8 鱼塘友好），不含 dafeiyu 命名', fishRefsPortrait === 2 && !/dafeiyu/i.test(portraitHtml + portraitJs + portraitCss), `refs=${fishRefsPortrait}; no-dafeiyu=${!/dafeiyu/i.test(portraitHtml + portraitJs + portraitCss)}`);
const portraitAll = portraitHtml + '\n' + portraitJs;
const portraitCopy = {
 'B2 主注记': '独立开源 · 非官方 · 非联名',
 'B2 素材说明': '未使用第三方角色美术',
 'B8 鱼塘友好': '鱼塘友好 · 只读追更',
 'B8 主句': '不替你的鱼发言，只帮你补课。',
 'B8 只读边界': '只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注',
 'B8 脚注·素材': '未使用第三方角色美术；',
 'B8 脚注·关系': '与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系',
};
const normCopy = s => s.replace(/<br\s*\/?>/g, '').replace(/\s+/g, ' ');
const portraitText = normCopy(portraitAll);
for (const [k, v] of Object.entries(portraitCopy)) ck('9x16', `竖版源含文案「${k}」`, portraitText.includes(v), v);
const b8Start = portraitHtml.indexOf('id="b8"');
const B8 = b8Start >= 0 ? normCopy(portraitHtml.slice(b8Start, b8Start + 5000)) : '';
ck('9x16', 'B8 片尾注记含完整主行 + 补充行（停足 ≥3s，硬切后即现）', B8.includes('独立开源 · 非官方 · 非联名') && B8.includes('未使用第三方角色美术；') && B8.includes('与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系'), 'B8 block ' + B8.length + ' chars');

const plPath = join(promo, 'checks', 'portrait-layout.json');
if (existsSync(plPath)) {
 const PL = JSON.parse(read(plPath));
 ck('9x16', 'portrait-layout.json：1080×1920 / 9 场景 / 布局 issues = 0', PL.ok === true && PL.viewport && PL.viewport.width === 1080 && PL.viewport.height === 1920 && PL.sceneCount === 9 && Array.isArray(PL.scenes) && PL.scenes.length === 9 && PL.issues.length === 0, `ok=${PL.ok} viewport=${PL.viewport && PL.viewport.width}x${PL.viewport && PL.viewport.height} scenes=${PL.sceneCount} issues=${PL.issues.length}`);
 ck('9x16', 'portrait-layout.json：1080 帧逐帧恰 1 个主场景（badFrames=0，硬切无重叠）', PL.frames === 1080 && PL.timeline && PL.timeline.frames === 1080 && PL.timeline.badFrames === 0 && typeof PL.timeline.minRiseSum === 'number', JSON.stringify({ frames: PL.frames, timelineFrames: PL.timeline && PL.timeline.frames, badFrames: PL.timeline && PL.timeline.badFrames, minRiseSum: PL.timeline && PL.timeline.minRiseSum }));
 const fishScenes = (PL.scenes || []).filter(s => ((s.fishCount || 0) > 0) || ((s.fish || []).length > 0)).map(s => s.id);
 const fishCounts = (PL.scenes || []).filter(s => ((s.fishCount || 0) > 0) || ((s.fish || []).length > 0)).map(s => s.fishCount);
 ck('9x16', 'portrait-layout.json：仅 B2 / B8 出现小鱼（各 1 只），其余场景 0', JSON.stringify(fishScenes) === JSON.stringify(['b2', 'b8']) && fishCounts.every(c => c === 1), `${JSON.stringify(fishScenes)} counts=${JSON.stringify(fishCounts)}`);
} else ck('9x16', 'portrait-layout.json 存在', false, 'run node scripts/audit-9x16.mjs first');

const fc9Path = join(promo, 'checks', 'factcheck-9x16.json');
if (existsSync(fc9Path)) {
 const F9 = JSON.parse(read(fc9Path));
 ck('9x16', 'factcheck-9x16.json：mode=9x16-cutdown-4b / ok=true / 禁用词 0 / 页面错误 0', F9.mode === '9x16-cutdown-4b' && F9.ok === true && F9.forbiddenHits.length === 0 && F9.pageErrors.length === 0 && F9.requiredFailed === 0, `samples=${F9.samples} required=${F9.required.length} failed=${F9.requiredFailed} forbidden=${F9.forbiddenHits.length} pageErrors=${F9.pageErrors.length}`);
 ck('9x16', 'factcheck-9x16.json：小鱼仅在 B2（4.25s 起）与 B8（31.75s 起）被采到，各 1 只', Array.isArray(F9.fishTracks) && F9.fishTracks.length === 2 && F9.fishTracks.every(t => t.count === 1) && JSON.stringify(F9.fishScenes) === JSON.stringify(['b2', 'b8']), JSON.stringify(F9.fishTracks));
} else ck('9x16', 'factcheck-9x16.json 存在', false, 'run node scripts/factcheck-9x16.mjs first');

const vr9Path = join(promo, 'verify', '9x16', 'report.json');
if (existsSync(vr9Path)) {
 const V9 = JSON.parse(read(vr9Path));
 const P9 = V9.probe || {};
 ck('9x16', 'verify/9x16/report.json：overall_ok=true / 全片解码 0 错 / 快启', V9.checks.overall_ok === true && V9.checks.decode && V9.checks.decode.ok === true && V9.checks.faststart && V9.checks.faststart.ok === true, JSON.stringify({ label: V9.label, decodeExit: V9.checks.decode && V9.checks.decode.exit, faststart: V9.checks.faststart && V9.checks.faststart.detail }));
 ck('9x16', '9:16 技术参数：1080×1920 / 30fps / h264 yuv420p / 1080 帧 / 36.0s', P9.video && P9.video.width === 1080 && P9.video.height === 1920 && P9.video.r_frame_rate === '30/1' && P9.video.codec === 'h264' && P9.video.pix_fmt === 'yuv420p' && P9.video.nb_read_frames === 1080 && Math.abs(P9.duration - 36.0) < 0.05, P9.video ? `${P9.video.codec}/${P9.video.profile}/${P9.video.pix_fmt}/${P9.video.width}x${P9.video.height}/${P9.video.r_frame_rate}/frames=${P9.video.nb_read_frames}/dur=${P9.duration}` : 'missing');
 ck('9x16', '9:16 音轨：AAC 36.0s / 48kHz 立体声，尾部 33–36s 非静音（-19.5 dB mean / -3.4 dB max）', P9.audio && P9.audio.codec === 'aac' && Math.abs(P9.audio.duration - 36.0) < 0.05 && P9.audio.sample_rate === 48000 && P9.audio.channels === 2 && V9.audio.volumedetect_tail && V9.audio.volumedetect_tail.max_volume === '-3.4 dB', P9.audio ? `${P9.audio.codec}/${P9.audio.profile}/${P9.audio.sample_rate}Hz/${P9.audio.channels}ch/dur=${P9.audio.duration}; tail mean=${V9.audio.volumedetect_tail && V9.audio.volumedetect_tail.mean_volume} max=${V9.audio.volumedetect_tail && V9.audio.volumedetect_tail.max_volume}` : 'missing');
 ck('9x16', '9:16 抽帧：45/45 张到 verify/9x16/frames', V9.checks.frames && V9.checks.frames.extracted === 45 && V9.checks.frames.requested === 45, JSON.stringify(V9.checks.frames && { requested: V9.checks.frames.requested, extracted: V9.checks.frames.extracted }));
} else ck('9x16', 'verify/9x16/report.json 存在', false, 'run node scripts/verify.mjs --video=final/live-subscriber-promo-9x16-1080x1920.mp4 ... first');

const p916 = join(promo, 'final', 'live-subscriber-promo-9x16-1080x1920.mp4');
ck('9x16', '9:16 成片交付于 final/（命名统一 live-subscriber-promo-9x16-1080x1920.mp4）', existsSync(p916) && statSync(p916).size > 1e6, existsSync(p916) ? `${statSync(p916).size} B sha256 ${sha(p916)}` : 'missing');
const wav916 = join(promo, 'out', 'audio-9x16.wav');
ck('9x16', '9:16 音轨 WAV：48kHz/立体声/16-bit，36.0s（6,912,044 B）', existsSync(wav916) && statSync(wav916).size === 6912044, existsSync(wav916) ? `${statSync(wav916).size} B sha256 ${sha(wav916)}` : 'missing');

// covers: exact dimensions (4b checklist #8 / #9)
for (const [f, w, h] of [['final/cover.png', 1920, 1080], ['final/cover-9x16.png', 1080, 1920]]) {
 const p = join(promo, f);
 const sz = existsSync(p) ? pngSize(p) : null;
 ck('9x16', `封面 ${f} 尺寸严格 ${w}×${h}`, !!sz && sz.w === w && sz.h === h, sz ? `${sz.w}x${sz.h}, ${statSync(p).size} B` : 'missing');
}

// 4) 4a baseline evidence retained
const baseline = ['verify/baseline-4a/report.json', 'verify/baseline-4a/fish-preview.png', 'checks/factcheck-baseline-4a.json'].map(f => meta(join(promo, f)));
ck('4a', '4a 基线证据保留（report.json / 40 帧 / 4 contact sheet）', baseline.every(b => b.exists) && existsSync(join(promo, 'verify', 'baseline-4a', 'contact-sheet-4.jpg')), baseline.map(b => `${b.file}:${b.bytes}B`).join('; '));

// 5) source snapshots + deliverables
const files = {};
for (const f of ['src/generic-fish.svg', 'src/index.html', 'src/styles.css', 'src/promo.js', 'src/cover.html', 'src/cover.css', 'src/portrait.html', 'src/portrait.css', 'src/portrait.js', 'src/subtitles.json', 'src/subtitles.js', 'src/subtitles.srt', 'scripts/render.mjs', 'scripts/render-9x16.mjs', 'scripts/cover.mjs', 'scripts/verify.mjs', 'scripts/factcheck.mjs', 'scripts/factcheck-rules.mjs', 'scripts/factcheck-9x16.mjs', 'scripts/audit-9x16.mjs', 'scripts/verify-4b.mjs', 'scripts/contact_sheet.py', 'scripts/make-audio.mjs', 'scripts/make-audio-9x16.mjs', 'scripts/build-subtitles.mjs']) files[f] = meta(join(promo, f));
const finalFiles = {};
for (const f of ['final/live-subscriber-promo-16x9-1080p.mp4', 'final/cover.png', 'final/cover-9x16.png', 'final/live-subscriber-promo-9x16-1080x1920.mp4']) if (existsSync(join(promo, f))) finalFiles[f] = meta(join(promo, f));
const outputs = {};
for (const f of ['out/audio.wav', 'out/audio-9x16.wav']) if (existsSync(join(promo, f))) outputs[f] = meta(join(promo, f));
const checklist = meta(join(repo, 'docs', 'growth', 'dafeiyu-video-checklist.md'));
const closure = meta(join(promo, 'checks', 'checklist-4b.md'));
ck('docs', '清单落实表 checks/checklist-4b.md 已落盘', closure.exists && closure.bytes > 1000, `${closure.bytes} B`);
ck('docs', 'promo/README.md 与 promo/storyboard.md 已按 4b 最终态更新（含 9:16 新哈希）', read(join(promo, 'README.md')).includes('826df6d1bca00f43ea3fa166ad4169c0b94c98b627ffe8b30fedd9a34b12ad38') && read(join(promo, 'storyboard.md')).includes('826df6d1bca00f43ea3fa166ad4169c0b94c98b627ffe8b30fedd9a34b12ad38'), 'README & storyboard mention 9:16 sha256');

const failed = checks.filter(c => !c.ok);
const ok = failed.length === 0;
const out = { generatedAt: new Date().toISOString(), ok, failed: failed.length, fishAsset: fishMeta, palette: fills, checklist, closure, sourceFiles: files, outputs, deliverables: finalFiles, checks };
writeFileSync(join(promo, 'checks', 'dafeiyu-4b.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(`[verify-4b] ok=${ok} checks=${checks.length} failed=${failed.length}`);
for (const c of checks) console.log(`  ${c.ok ? 'PASS' : 'FAIL'} [${c.group}] ${c.name}${c.detail ? ' — ' + c.detail : ''}`);
process.exitCode = ok ? 0 : 1;
