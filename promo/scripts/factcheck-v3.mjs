// factcheck-v3.mjs — copy / claims / forbidden-term audit for the v3 promo film and covers.
// Scans ONLY copy authored for v3 (stage.html motion copy, timeline titles+subtitles, cover-v3.html,
// README.md, storyboard.md). Real UI pixels inside the recordings are NOT scanned (they are real product UI;
// see checks/v3-acceptance.md for how masks hide internal-model lines).
// Writes checks/factcheck-v3.json + .md and exits 1 on any failure.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .split('\n').map((s) => s.trim()).filter(Boolean).join('\n');
const mdVisible = (md) => md.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ');

const timeline = JSON.parse(read('src/v3/timeline.json'));
const stageHtml = read('src/v3/stage.html');
const coverHtml = read('src/v3/cover-v3.html');
const stageCopy = strip(stageHtml);
const filmCopy = [stageCopy, ...timeline.scenes.flatMap((s) => [strip(s.titleHtml || ''), ...(s.subs || []).map((x) => x[2])])].join('\n');
const coverCopy = strip(coverHtml);
const docsCopy = mdVisible(read('README.md')) + '\n' + mdVisible(read('storyboard.md'));

// ---- forbidden rules on authored overlay copy (film + cover) ----
const A = (text, from, to) => text.slice(Math.max(0, from - 14), Math.min(text.length, to + 14));
const rules = [
  { label: 'dev:版本号 0.3.8', re: /0\.3\.8/g },
  { label: 'dev:demo', re: /\bdemo\b|demo/gi },
  { label: 'dev:开源 demo', re: /开源\s*demo/g },
  { label: 'dev:尚未发布/未发布', re: /尚未发布|未发布/g },
  { label: 'dev:按 README/手动安装', re: /按\s*README|手动安装/g },
  { label: 'dev:开发状态', re: /开发中|内测|早期版本|首个公开/g },
  { label: 'impl:字幕来源/仅B站字幕', re: /B\s*站中文字幕|B\s*站字幕|字幕来源|仅\s*B\s*站/g },
  { label: 'impl:模型/ASR', re: /默认模型|模型|ASR/gi },
  { label: 'impl:下载/保存/ASR/硬编', re: /不下载|不保存|标题速览|硬编|不做本地|没字幕/g },
  { label: 'impl:工具/Cookie/账号/额度/轮询', re: /对话工具|工具数量|Cookie|单账号|模型额度|token|轮询|重试|退避|风控/g },
  { label: 'export:导出/Markdown', re: /导出|Markdown|一键/gi },
  { label: 'hype:自动/实时/秒级', re: /自动|实时|秒级/g },
  { label: 'impl:提醒承诺', re: /提醒你|DSH\s*里提醒|DSH\s*内提醒/g },
  { label: 'old-4b:旧素材声明', re: /原创通用鱼|原创小鱼|未使用第三方角色美术/g },
];
function scanCopy(text, label) {
  const hits = [];
  for (const r of rules) {
    for (const m of text.matchAll(r.re)) hits.push({ where: label, rule: r.label, match: m[0], ctx: A(text, m.index, m.index + m[0].length).replace(/\s+/g, ' ') });
  }
  // positive official / affiliation claims (negated forms are allowed on film & cover)
  const allowRe = [
    /非官方/, /不代表官方/, /非联名/, /不代表[^。；\n]{0,12}联名/, /不代表[^。；\n]{0,12}代言/,
  ];
  for (const r of [{ label: 'claim:正向官方/联名/合作/推荐/同款/代言/授权', re: /官方|联名|合作|推荐|同款|代言|授权/g }]) {
    for (const m of text.matchAll(r.re)) {
      const w = A(text, m.index, m.index + m[0].length);
      if (!allowRe.some((a) => a.test(w))) hits.push({ where: label, rule: r.label, match: m[0], ctx: w.replace(/\s+/g, ' ') });
    }
  }
  for (const m of text.matchAll(/小红书/g)) hits.push({ where: label, rule: 'zero:小红书', match: m[0], ctx: A(text, m.index, m.index + 3) });
  return hits;
}
const hitsFilm = scanCopy(filmCopy, 'film overlay copy');
const hitsCover = scanCopy(coverCopy, 'cover copy');
// docs: only hard zero-terms + old-4b misstatement guard
const hitsDocs = [];
for (const m of docsCopy.matchAll(/小红书/g)) hitsDocs.push({ where: 'README/storyboard', rule: 'zero:小红书', match: m[0], ctx: '' });

// ---- required copy ----
const has = (text, s) => text.replace(/\s+/g, '').includes(s.replace(/\s+/g, ''));
const req = [];
const need = (scope, text, s, must = true) => req.push({ scope, s, must, ok: has(text, s) });
const stageNow = stageCopy.replace(/\s+/g, ' ');
// film
['非官方 · 非联名', '大肥鱼贴图由用户提供，仅作装饰', '不代表官方、联名或代言', 'npm 搜索', 'live-subscriber', '安装到 DeepSeek Harness', '开源', 'MIT', 'GitHub: Rndlab/live-subscriber', '关注的 UP 主，又更新了。', '可你还没时间看。', '把关注的 UP 主，变成', '每日图文日报', '慢慢看，也不错过。', '关注的更新，都会整理好。']
  .forEach((s) => need('film', filmCopy, s));
['打开，就是日报。', '点底部 Live Subscriber 徽标，打开面板。', '搜名字，订阅 UP 主。', '输入 UP 主名字，搜一搜。', '认准头像和 UID，点「订阅」。', '订阅成功，出现在管理列表里。', '每天一份图文日报。', '点一下「生成日报」，等它整理。', '日报已生成，更新的内容都在这里。', '展开总结，摘要和要点一眼看清。', '亮点还标了时间点，回看更方便。', '一周的日报，汇总成周报。', '把一周的日报，汇总成周报。', '周期摘要、要点、来源都在一页。']
  .forEach((s) => need('film', filmCopy, s));
// cover
['把关注的 UP 主，', '变成每日图文日报。', '搜名字订阅 · 每天一份图文日报', 'npm 搜索', 'live-subscriber', '安装到 DeepSeek Harness', '非官方 · 非联名', '大肥鱼贴图由用户提供，仅作装饰', '不代表官方、联名或代言', 'GitHub: Rndlab/live-subscriber', '开源 · MIT']
  .forEach((s) => need('cover', coverCopy, s));
// docs
['非官方 · 非联名', '大肥鱼贴图由用户提供，仅作装饰', '不代表官方、联名或代言', 'npm 搜索 live-subscriber', '真实录屏', 'R0_open_panel_main_masked.mp4', 'R1_subscribe_infinite_main_masked.mp4', 'R3_generate_report_main_masked.mp4', 'R6_aggregate_weekly_main_masked.mp4', '用户提供', '49.0']
  .forEach((s) => need('docs', docsCopy, s, false));

// ---- expected absent from overlay copy ----
const absent = [];
const no = (scope, text, s) => absent.push({ scope, s, ok: !has(text, s) });
['0.3.8', 'demo', '尚未发布', '手动安装', '演示数据', '界面示意', '非实际录屏', '导出', 'Markdown', '模型', '字幕来源', 'ASR', 'Cookie', '自动', '实时', '一键', '原创通用鱼', '未使用第三方角色美术'].forEach((s) => { no('film', filmCopy, s); no('cover', coverCopy, s); });

// ---- covers layout audit ----
let coverAudit = null;
try { coverAudit = JSON.parse(read('checks/cover-v3-layout.json')); } catch {}
const coverAuditOk = !!coverAudit && (coverAudit.ok === true || (Array.isArray(coverAudit.covers) && coverAudit.covers.every((c) => !c.issues || c.issues.length === 0)));

const failed = [
  ...hitsFilm.map((h) => `forbidden film: ${h.rule} «${h.match}» @ ${h.ctx}`),
  ...hitsCover.map((h) => `forbidden cover: ${h.rule} «${h.match}» @ ${h.ctx}`),
  ...hitsDocs.map((h) => `forbidden docs: ${h.rule} «${h.match}»`),
  ...req.filter((r) => r.must && !r.ok).map((r) => `missing ${r.scope}: ${r.s}`),
  ...absent.filter((r) => !r.ok).map((r) => `unexpected ${r.scope}: ${r.s}`),
  ...(coverAuditOk ? [] : ['cover layout audit missing or has issues']),
];
const out = {
  kind: 'factcheck-v3', generatedAt: new Date().toISOString(),
  ok: failed.length === 0, failed,
  overlayCopy: { chars: filmCopy.length, forbiddenHits: [...hitsFilm, ...hitsCover] },
  required: req.map((r) => ({ ...r, must: r.must ? 'must' : 'info' })),
  absentInOverlay: absent,
  coverAuditOk,
  note: 'Scans authored v3 copy only (stage.html motion copy, timeline titles/subtitles, cover-v3.html, README.md, storyboard.md). Real UI pixels in recordings are not authored copy; see checks/v3-acceptance.md.',
};
writeFileSync(join(ROOT, 'checks/factcheck-v3.json'), JSON.stringify(out, null, 2));
const md = ['# factcheck-v3 ' + (out.ok ? 'PASS' : 'FAIL'), '', `- generated: ${out.generatedAt}`, `- authored overlay copy chars: ${filmCopy.length}`, `- forbidden overlay hits: ${hitsFilm.length + hitsCover.length}`, `- required: ${req.filter((r) => r.ok).length}/${req.length} ok (must ${req.filter((r) => r.must).length})`, `- absent-in-overlay checks: ${absent.filter((r) => r.ok).length}/${absent.length}`, `- cover layout audit ok: ${coverAuditOk}`, ''];
if (failed.length) md.push('## FAILED', ...failed.map((f) => '- ' + f), '');
md.push('## Required copy', ...req.map((r) => `- [${r.ok ? 'x' : ' '}] (${r.scope}${r.must ? '' : ', info'}) ${r.s}`), '', '## Absent from overlay copy', ...absent.map((r) => `- [${r.ok ? 'x' : ' '}] (${r.scope}) 不应出现：${r.s}`), '');
writeFileSync(join(ROOT, 'checks/factcheck-v3.md'), md.join('\n'));
console.log(`[factcheck-v3] ok=${out.ok} failed=${failed.length} overlayForbidden=${hitsFilm.length + hitsCover.length} req=${req.filter((r) => r.ok).length}/${req.length} coverAuditOk=${coverAuditOk}`);
for (const f of failed.slice(0, 30)) console.log('  FAIL ' + f);
process.exit(out.ok ? 0 : 1);
