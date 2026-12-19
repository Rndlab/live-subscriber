// factcheck-v4.mjs — copy / claims / forbidden-term audit for the v4 promo film and covers.
// Scans ONLY copy authored for v4 (stage.html motion copy, timeline titles+subtitles+tags,
// cover-v4.html, README.md, storyboard.md). Real UI pixels inside the recordings are NOT scanned
// (they are real product UI; see checks/v4-acceptance.md for how masks/crops hide internal lines).
// v4 rule changes vs v3: every old disclaimer / affiliation word and every old npm CTA is now FORBIDDEN
// (zero hits, no negation whitelist); "免费" is forbidden; old v3 required copy is no longer required.
// Writes checks/factcheck-v4.json + .md and exits 1 on any failure.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .split('\n').map((s) => s.trim()).filter(Boolean).join('\n');
// Markdown visible text: fenced code + inline code are stripped, so doc sections can *name* forbidden terms
// inside backticks for the record without being counted as copy.
const mdVisible = (md) => md.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ');

const timeline = JSON.parse(read('src/v4/timeline.json'));
const stageHtml = read('src/v4/stage.html');
const coverHtml = read('src/v4/cover-v4.html');
const stageCopy = strip(stageHtml);
const timelineCopy = timeline.scenes.flatMap((s) => [
  s.kicker || '', strip(s.titleHtml || ''), s.meta || '', s.submeta || '', s.tag || '',
  ...(s.tracks || []).map((t) => t.tag || ''),
  ...(s.subs || []).map((x) => x[2]),
]).filter(Boolean).join('\n');
const filmCopy = stageCopy + '\n' + timelineCopy;
const coverCopy = strip(coverHtml);
const docsCopy = mdVisible(read('README.md')) + '\n' + mdVisible(read('storyboard.md'));

const A = (text, from, to) => text.slice(Math.max(0, from - 14), Math.min(text.length, to + 14)).replace(/\s+/g, ' ');
// ---- forbidden rules on authored overlay copy (film + cover): zero hits, no whitelist ----
const rules = [
  // old disclaimers / affiliation words — removed everywhere in v4 (user feedback #4)
  { label: 'old:免责/关系词', re: /非官方|非联名|不代表官方|不代表联名|不代表[^。；\n]{0,10}(?:官方|联名|代言)|代言|授权|联名|官方/g },
  { label: 'old-4b:旧素材声明', re: /原创通用鱼|原创小鱼|未使用第三方角色美术|用户提供|仅作装饰/g },
  { label: 'old-v3:npm 搜索 CTA', re: /npm|搜索\s*live-subscriber|一键安装/gi },
  { label: 'old-v3:旧片名/旧文案', re: /关注的 UP 主，又更新了|可你还没时间看|慢慢看，也不错过|每日图文日报|把关注的 UP 主/g },
  // export must not be demonstrated or named in v4
  { label: 'export:导出/Markdown/一键', re: /导出|Markdown|一键|下载/gi },
  // unverified / hype claims
  { label: 'hype:自动/实时/秒级/定时', re: /自动|实时|秒级|定时/g },
  { label: 'hype:每场/所有直播都有摘要', re: /每场直播|所有直播|每场都有|全部直播/g },
  { label: 'hype:逐字稿/逐字摘要', re: /逐字稿|逐字摘要|逐字/g },
  { label: 'hype:免费/0元', re: /免费|0\s*元/g },
  { label: 'hype:上架/已发布/商店', re: /上架|已发布|官方市场|应用商店|插件市场/g },
  { label: 'dev:版本号/demo', re: /0\.3\.8|\bdemo\b|demo/gi },
  { label: 'dev:开发状态/手动安装', re: /开发中|内测|尚未发布|未发布|手动安装|按\s*README/g },
  // internal implementation lines must not appear as authored copy (real UI residue is documented in checks)
  { label: 'impl:模型/字幕来源/ASR', re: /模型|字幕来源|ASR|只读|默认模型/gi },
  { label: 'impl:工具/Cookie/账号/额度', re: /Cookie|账号|额度|token|轮询|重试|退避|风控|工具数量/g },
  { label: 'hype:提醒承诺', re: /提醒你|DSH\s*里提醒|DSH\s*内提醒|叫你/g },
  { label: 'zero:小红书', re: /小红书/g },
];
const scanCopy = (text, label) => {
  const hits = [];
  for (const r of rules) {
    for (const m of text.matchAll(r.re)) hits.push({ where: label, rule: r.label, match: m[0], ctx: A(text, m.index, m.index + m[0].length) });
  }
  return hits;
};
const hitsFilm = scanCopy(filmCopy, 'film overlay copy');
const hitsCover = scanCopy(coverCopy, 'cover copy');

// docs: relation / disclaimer words, old CTA and "免费" must be zero in visible prose as well.
// (Terms that docs must *record* — UI literals, old words — are written inside backticks and stripped by mdVisible.)
const docRules = [
  { label: 'doc:免责/关系词', re: /非官方|非联名|不代表官方|不代表联名|代言|授权|联名|官方/g },
  { label: 'doc:旧 npm CTA', re: /npm|一键安装|搜索\s*live-subscriber/gi },
  { label: 'doc:免费', re: /免费|0\s*元/g },
  { label: 'doc:已上架/已发布/商店', re: /上架|已发布|官方市场|应用商店/g },
  { label: 'doc:小红书', re: /小红书/g },
];
const hitsDocs = [];
for (const r of docRules) for (const m of docsCopy.matchAll(r.re)) hitsDocs.push({ where: 'README/storyboard', rule: r.label, match: m[0], ctx: A(docsCopy, m.index, m.index + m[0].length) });

// ---- required copy ----
const has = (text, s) => text.replace(/\s+/g, '').includes(s.replace(/\s+/g, ''));
const req = [];
const need = (scope, text, s, must = true) => req.push({ scope, s, must, ok: has(text, s) });
// film: pain point
['B 站关注越来越多，', '时间线越刷越长。', '真正关心的，', '反而被淹没了。', '刷了半天，想看的直播回放却没刷到。',
  'B 站关注越来越多，时间线越刷越长。', '真正关心的，反而被淹没了。'].forEach((s) => need('film', filmCopy, s));
// film: v4.1 plugin identity (top badge on both S1 + S2) and the two explanation sentences
['DeepSeek Harness 插件 · live-subscriber',
  '这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。',
  '没刷到的直播回放，', '就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。'].forEach((s) => need('film', filmCopy, s));
const s1sc = timeline.scenes.find((x) => x.id === 's1');
const s2sc = timeline.scenes.find((x) => x.id === 's2');
req.push({ scope: 'film', s: 'v4.1 首两屏身份标与说明块各 2 处（S1/S2 同位置同规格）', must: true, ok: (stageHtml.match(/class="plug-badge"/g) || []).length === 2 && (stageHtml.match(/class="plug-explain"/g) || []).length === 2 && stageHtml.includes('id="s1Badge"') && stageHtml.includes('id="s2Badge"') && stageHtml.includes('id="s1Explain"') && stageHtml.includes('id="s2Explain"') });
req.push({ scope: 'film', s: 'v4.1 时间线：S1 0–6.0、S2 6.0–10.2、总长 44.3s（S3–S8 整体 +2.4s 顺延）', must: true, ok: timeline.version === 'v4.1' && !!s1sc && s1sc.start === 0 && s1sc.end === 6.0 && !!s2sc && s2sc.start === 6.0 && s2sc.end === 10.2 && Math.abs(timeline.duration - 44.3) < 1e-6 });
// film: brand promise
['Live Subscriber', '直播回放，', '也能总结成图文日报。', '昨晚的直播，今天看总结。', '把昨晚的直播，整理成图文总结。'].forEach((s) => need('film', filmCopy, s));
// film: S3 nalin summary
['01 · 直播回放', '昨晚的直播回放，', '今天读图文总结。', '乃琳Queen · 直播回放', '274 字摘要 · 5 个要点 · 3 个时间点', '直播回放 · 点开总结', '直播回放，也有摘要和要点。', '274 字摘要，先看昨晚播了什么。'].forEach((s) => need('film', filmCopy, s));
// film: S4 nalin points + highlights
['02 · 直播回放', '要点和亮点，', '一眼找到重点。', '5 个要点 · 3 个亮点，都带时间点', '要点 + 亮点时间点', '直播回放的要点，一条条列好了。', '亮点标了时间点，回去直接看。'].forEach((s) => need('film', filmCopy, s));
// film: S5 huize replay
['03 · 另一场直播回放', '另一场直播回放，', '也有摘要和亮点。', '灰泽满Hazel · 直播回放', '216 字摘要 · 5 个要点 · 3 个时间点', '灰泽满的直播回放，也整理好了。', '216 字摘要，一场直播讲了什么。', '要点、亮点时间点，都列好了。'].forEach((s) => need('film', filmCopy, s));
// film: S6 ordinary post
['04 · 普通投稿', '普通投稿，', '也能读图文总结。', '乃琳Queen · 普通投稿', '221 字摘要 · 5 个要点 · 3 个时间点', '投稿 · 摘要', '投稿 · 要点 + 亮点时间点', '普通投稿，也能总结成图文日报。', '摘要、要点，一眼看清。'].forEach((s) => need('film', filmCopy, s));
// film: S8 ending CTA
['昨晚的直播，', '帮你总结好了。', '开源 · MIT', 'GitHub: Rndlab/live-subscriber', '把昨晚的直播，装进你的日报。', '打开 DSH，在「插件」里添加 live-subscriber。'].forEach((s) => need('film', filmCopy, s));
// film: S7 install — S7 is now a REAL recording scene (tracks cut from the R7_add_plugin recording).
// Its on-screen labels come from the timeline scene fields + subtitles; the UI pixels are real UI.
const s7 = timeline.scenes.find((x) => x.id === 's7');
const s7IsReal = !!s7 && s7.kind === 'real';
['05 · 装进 DeepSeek Harness', '在 DSH 里，', '添加', '这个插件。', 'live-subscriber', '左侧「插件」→ 页头「添加插件」',
  '在「插件」页，点「添加插件」。', '输入 live-subscriber，点「安装」。', '正在安装，稍等一下。', '装好了，点「立即启用」。', '装好了，底部出现 Live Subscriber。'].forEach((s) => need('film', filmCopy, s));
const s7Shots = (s7 && s7.tracks || []).map((t) => t.shot);
req.push({ scope: 'film', s: 'S7 为真实安装流程录屏（kind=real，4 段真机剪辑：add_btn/add_input/add_inst/add_done + add_badge）', must: true, ok: s7IsReal && ['add_btn', 'add_input', 'add_inst', 'add_done', 'add_badge'].every((x) => s7Shots.includes(x)) });
// real S7 screens must carry masks (they hide disclaimer-warning / version / description in real UI)
req.push({ scope: 'film', s: 'S7 真实弹窗三态均带自遮罩（警告框/英文简介+版本行）', must: true, ok: ['add_input', 'add_inst', 'add_done'].every((x) => s7.masks && s7.masks[x] && s7.masks[x].length > 0) });
// cover
['Live Subscriber', '开源 MIT', '关注越来越多，想看的别被时间线淹没。', '直播回放，', '也能总结成图文日报。', '昨晚的直播，今天看总结；普通投稿也能读。', 'DSH 添加插件：', 'live-subscriber', '添加插件', '输入包名', '安装并启用', 'GitHub: Rndlab/live-subscriber'].forEach((s) => need('cover', coverCopy, s));
// docs (info-level; filled by README/storyboard)
['16:9', '直播回放', '乃琳Queen', '灰泽满Hazel', '274', '216', '221', '00:44', '01:08', '01:49', '09:48', '1:47:28', '1:58:29', '08:49', '1:46:53', '1:53:10',
  '自遮罩', '遮', '脉冲', 'drawMouse', '没有系统光标', 'v3', '4b', '历史', 'B 站关注越来越多',
  '41.9', '1257', '44.3', '1329', 'v4.1', 'DeepSeek Harness 插件', '没刷到的直播回放', '添加插件', '立即启用', '已安装', '警告框', '英文简介', '版本行', '真实录屏']
  .forEach((s) => need('docs', docsCopy, s, false));

// ---- expected absent from overlay copy (explicit absent checks, v4) ----
const absent = [];
const no = (scope, text, s) => absent.push({ scope, s, ok: !has(text, s) });
['0.3.8', 'demo', '尚未发布', '手动安装', '把 Live Subscriber，', '装进你的 DeepSeek Harness。', '完成页点', '原视频', '模型', '字幕来源', 'ASR', 'Cookie', '自动', '实时', '一键', 'npm', '免费', '官方', '联名', '代言', '授权', '非官方', '非联名', '导出', 'Markdown', '下载', '演示数据', '界面示意', '非实际录屏', '每场直播', '所有直播', '逐字稿', '逐字摘要', '提醒', '用户提供', '仅作装饰', '原创通用鱼'].forEach((s) => { no('film', filmCopy, s); no('cover', coverCopy, s); });

// ---- covers layout audit ----
let coverAudit = null;
try { coverAudit = JSON.parse(read('checks/cover-v4-layout.json')); } catch {}
const coverAuditOk = !!coverAudit && (coverAudit.ok === true || (Array.isArray(coverAudit.covers) && coverAudit.covers.every((c) => !c.issues || c.issues.length === 0)));

const failed = [
  ...hitsFilm.map((h) => `forbidden film: ${h.rule} «${h.match}» @ ${h.ctx}`),
  ...hitsCover.map((h) => `forbidden cover: ${h.rule} «${h.match}» @ ${h.ctx}`),
  ...hitsDocs.map((h) => `forbidden docs: ${h.rule} «${h.match}» @ ${h.ctx}`),
  ...req.filter((r) => r.must && !r.ok).map((r) => `missing ${r.scope}: ${r.s}`),
  ...absent.filter((r) => !r.ok).map((r) => `unexpected ${r.scope}: ${r.s}`),
  ...(coverAuditOk ? [] : ['cover layout audit missing or has issues']),
];
const out = {
  kind: 'factcheck-v4', generatedAt: new Date().toISOString(),
  mode: s7IsReal ? 'v4 S7 = real install recording' : 'v4 S7 = typographic steps card (fallback)',
  ok: failed.length === 0, failed,
  overlayCopy: { filmChars: filmCopy.length, coverChars: coverCopy.length, forbiddenHits: [...hitsFilm, ...hitsCover], docForbiddenHits: hitsDocs },
  rules: rules.map((r) => r.label),
  required: req.map((r) => ({ ...r, must: r.must ? 'must' : 'info' })),
  absentInOverlay: absent,
  coverAuditOk,
  note: 'Scans authored v4 copy only: stage.html, timeline.json (kicker/title/meta/submeta/tags/subs), cover-v4.html, README.md, storyboard.md (inline code stripped). Real UI pixels inside the recordings are not authored copy; masks/crops and residual real-UI literals are documented in README §5 and checks/v4-acceptance.md.',
};
writeFileSync(join(ROOT, 'checks/factcheck-v4.json'), JSON.stringify(out, null, 2));
const md = ['# factcheck-v4 ' + (out.ok ? 'PASS' : 'FAIL'), '', `- generated: ${out.generatedAt}`, `- mode: ${out.mode}`, `- authored overlay copy chars: film ${filmCopy.length} / cover ${coverCopy.length}`, `- forbidden overlay hits: ${hitsFilm.length + hitsCover.length}`, `- forbidden doc hits (relation words / old CTA / 免费): ${hitsDocs.length}`, `- required: ${req.filter((r) => r.ok).length}/${req.length} ok (must ${req.filter((r) => r.must).length})`, `- absent-in-overlay checks: ${absent.filter((r) => r.ok).length}/${absent.length}`, `- cover layout audit ok: ${coverAuditOk}`, ''];
if (failed.length) md.push('## FAILED', ...failed.map((f) => '- ' + f), '');
md.push('## Required copy', ...req.map((r) => `- [${r.ok ? 'x' : ' '}] (${r.scope}${r.must ? '' : ', info'}) ${r.s}`), '', '## Absent from overlay copy', ...absent.map((r) => `- [${r.ok ? 'x' : ' '}] (${r.scope}) 不应出现：${r.s}`), '', '> 说明：v4 起旧声明/关系词/旧 npm CTA/「免费」全部改为禁用词（0 命中、无否定白名单）；旧 v3 必现词不再要求。真实录屏像素不在此扫描范围，遮盖与残留见 README §5 与 checks/v4-acceptance.md。', '');
writeFileSync(join(ROOT, 'checks/factcheck-v4.md'), md.join('\n'));
console.log(`[factcheck-v4] ok=${out.ok} failed=${failed.length} overlayForbidden=${hitsFilm.length + hitsCover.length} docForbidden=${hitsDocs.length} req=${req.filter((r) => r.ok).length}/${req.length} absent=${absent.filter((r) => r.ok).length}/${absent.length} coverAuditOk=${coverAuditOk} mode=${out.mode}`);
for (const f of failed.slice(0, 30)) console.log('  FAIL ' + f);
process.exit(out.ok ? 0 : 1);
