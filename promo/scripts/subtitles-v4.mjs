// Live Subscriber promo v4 — Chinese subtitles, transcript and embedded soft-subtitle MP4.
// Source of truth: src/v4/timeline.json (burned-in bottom captions) + src/v4/transcript.zh.json (full on-screen copy).
// Output:
//   final/live-subscriber-promo-16x9-1080p.zh.srt          (19 captions, absolute film time)
//   final/live-subscriber-promo-16x9-1080p.zh.vtt          (WebVTT twin)
//   final/live-subscriber-promo-16x9-1080p.transcript.zh.md (human/agent readable full transcript)
//   final/live-subscriber-promo-16x9-1080p.zh-subtitled.mp4 (stream-copy remux + one zho mov_text track)
//   checks/subtitles-v4.json + checks/subtitles-v4.md      (audit report)
// usage: node scripts/subtitles-v4.mjs [--no-embed] [--out-dir=final]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveFfmpeg, resolveFfprobe } from './tools.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const outDir = resolve(promo, args['out-dir'] || 'final');
const checksDir = join(promo, 'checks');
const SRC = { tl: join(promo, 'src', 'v4', 'timeline.json'), tr: join(promo, 'src', 'v4', 'transcript.zh.json') };
const MAIN = join(outDir, 'live-subscriber-promo-16x9-1080p.mp4');
const BASE = 'live-subscriber-promo-16x9-1080p';
const OUT = { srt: join(outDir, `${BASE}.zh.srt`), vtt: join(outDir, `${BASE}.zh.vtt`), md: join(outDir, `${BASE}.transcript.zh.md`), embed: join(outDir, `${BASE}.zh-subtitled.mp4`) };
const FF = resolveFfmpeg(), FP = resolveFfprobe();
const sha256 = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const bytes = p => readFileSync(p).length;
const pad = (n, w = 2) => String(n).padStart(w, '0');
const r3 = x => Math.round(x * 1000) / 1000;
const esc = s => String(s).replace(/\|/g, '\\|');

// FFmpeg marks every MP4 track with tkhd flag "enabled" (0x1); ffprobe then reports the subtitle
// stream as default=1 even when `-disposition:s:0 0` is passed (ffmpeg ticket #9056). Clear only that
// bit on the subtitle trak so the soft track is present but not auto-selected. No media bytes change.
function clearSubtitleDefaultFlag(file) {
  const b = readFileSync(file);
  const atoms = (start, end) => { const out = []; let o = start; while (o + 8 <= end) { let size = b.readUInt32BE(o); const type = b.toString('latin1', o + 4, o + 8); let hdr = 8; if (size === 1) { size = Number(b.readBigUInt64BE(o + 8)); hdr = 16; } if (size === 0) size = end - o; if (size < 8 || o + size > end) break; out.push({ type, off: o, start: o + hdr, end: o + size }); o += size; } return out; };
  const top = atoms(0, b.length); const moov = top.find(a => a.type === 'moov'); if (!moov) throw new Error('no moov');
  const traks = atoms(moov.start, moov.end).filter(a => a.type === 'trak');
  const find = (start, end, type) => atoms(start, end).find(a => a.type === type);
  const patches = [];
  for (const trak of traks) {
    const tkhd = find(trak.start, trak.end, 'tkhd'); const mdia = find(trak.start, trak.end, 'mdia');
    if (!tkhd || !mdia) continue;
    const hdlr = find(mdia.start, mdia.end, 'hdlr'); if (!hdlr) continue;
    const handler = b.toString('latin1', hdlr.start + 8, hdlr.start + 12);
    if (!['sbtl', 'text', 'subt'].includes(handler)) continue;
    const flagsOff = tkhd.start + 1; const before = b.readUIntBE(flagsOff, 3); const after = before & ~1;
    if (after !== before) b.writeUIntBE(after, flagsOff, 3);
    const ver = b[tkhd.start]; const trackId = ver === 1 ? b.readUInt32BE(tkhd.start + 20) : b.readUInt32BE(tkhd.start + 12);
    patches.push({ trackId, handler, tkhdOffset: tkhd.off, flagsBefore: '0x' + before.toString(16).padStart(6, '0'), flagsAfter: '0x' + after.toString(16).padStart(6, '0'), applied: after !== before });
  }
  if (patches.length !== 1) throw new Error(`expected exactly one subtitle trak, found ${patches.length}`);
  writeFileSync(file, b);
  return patches[0];
}

function ts(sec, sep = ',') {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(r, 3)}`;
}
function run(bin, a) { const r = spawnSync(bin, a, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 }); return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', error: r.error ? String(r.error) : '' }; }
function fail(msg, details) { console.error('FAIL:', msg, details ? '\n' + details : ''); process.exit(1); }
function norm(s) { return String(s).replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim(); }

const TL = JSON.parse(readFileSync(SRC.tl, 'utf8'));
const TR = JSON.parse(readFileSync(SRC.tr, 'utf8'));
if (!existsSync(MAIN)) fail(`missing main film: ${MAIN}`);
mkdirSync(outDir, { recursive: true }); mkdirSync(checksDir, { recursive: true });

/* ------------------------------------------------------------------ cues */
const cues = [];
for (const sc of TL.scenes) {
  const arr = [...(sc.subs || [])].sort((a, b) => a[0] - b[0]);
  arr.forEach((s, i) => {
    let a = r3(sc.start + s[0]), b = r3(sc.start + s[1]);
    if (i + 1 < arr.length) b = Math.min(b, r3(sc.start + arr[i + 1][0])); // trim the 0.06 s S1 crossfade overlap
    cues.push({ n: cues.length + 1, scene: sc.id, start: a, end: b, text: String(s[2]).trim() });
  });
}
const cueIssues = [];
if (!cues.length) cueIssues.push('no cues');
for (let i = 0; i < cues.length; i++) {
  const c = cues[i];
  if (!c.text) cueIssues.push(`cue ${c.n}: empty text`);
  if (!(c.end > c.start)) cueIssues.push(`cue ${c.n}: end <= start (${c.start}..${c.end})`);
  if (c.start < 0 || c.end > TL.duration + 1e-6) cueIssues.push(`cue ${c.n}: outside film (${c.start}..${c.end})`);
  if (i && c.start < cues[i - 1].end - 1e-6) cueIssues.push(`cue ${c.n}: overlaps previous (${cues[i - 1].end} > ${c.start})`);
}
if (cueIssues.length) fail('cue validation failed', cueIssues.join('\n'));

/* ------------------------------------------------------------------ srt / vtt */
const srt = cues.map(c => `${c.n}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join('\n');
const vtt = 'WEBVTT\nKind: captions\nLanguage: zh-CN\n\n' + cues.map(c => `${c.n}\n${ts(c.start, '.')} --> ${ts(c.end, '.')}\n${c.text}\n`).join('\n');
writeFileSync(OUT.srt, srt, 'utf8');
writeFileSync(OUT.vtt, vtt, 'utf8');

/* ------------------------------------------------------------------ transcript markdown */
const scenesById = new Map(TR.scenes.map(s => [s.id, s]));
const trIssues = [];
for (const sc of TL.scenes) {
  const t = scenesById.get(sc.id);
  if (!t) { trIssues.push(`transcript missing scene ${sc.id}`); continue; }
  if (Math.abs(t.start - sc.start) > 1e-6 || Math.abs(t.end - sc.end) > 1e-6) trIssues.push(`transcript scene ${sc.id} time mismatch`);
  if (!Array.isArray(t.onScreen) || !t.onScreen.length) trIssues.push(`transcript scene ${sc.id}: no onScreen copy`);
}
if (TR.scenes.length !== TL.scenes.length) trIssues.push(`transcript scene count ${TR.scenes.length} != timeline ${TL.scenes.length}`);
const allOn = TR.scenes.flatMap(s => (s.onScreen || []).map(o => o.text)).join('\n');
const anchors = [
  'DeepSeek Harness 插件 · live-subscriber', 'B 站关注越来越多，时间线越刷越长。', '真正关心的，反而被淹没了。',
  '刷了半天，想看的直播回放却没刷到。', '这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。',
  '没刷到的直播回放，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。', '直播回放，也能总结成图文日报。',
  '昨晚的直播，今天看总结。', '在 DSH 里，添加这个插件。', '打开 DeepSeek Harness，在左侧「插件」里添加。',
  'GitHub: Rndlab/live-subscriber', '274 字摘要', '216 字摘要', '221 字摘要',
  '09:48', '1:47:28', '1:58:29', '08:49', '1:46:53', '1:53:10', '00:44', '01:08', '01:49',
];
for (const a of anchors) if (!allOn.includes(a)) trIssues.push(`transcript missing anchor: ${a}`);
if (trIssues.length) fail('transcript validation failed', trIssues.join('\n'));

const L = [];
L.push(`# ${TR.title}`, '');
L.push(`> 版本：${TR.version} · 语言：${TR.language} · 片长：${TL.duration.toFixed(1)} 秒（${Math.round(TL.duration * TL.fps)} 帧 @ ${TL.fps} fps）`);
L.push(`> 对应成片：\`${BASE}.mp4\`（1920×1080 · 30 fps · 44.3 s）`, '');
L.push('## 0. 速览', '', ...TR.summary.map(s => `- ${s}`), '');
L.push(`> 音轨与字幕说明：${TR.audioNote}`, '');
L.push(`## 1. 逐句中文字幕（共 ${cues.length} 条）`, '');
L.push('| # | 开始 | 结束 | 场景 | 字幕 |', '| ---: | --- | --- | --- | --- |');
for (const c of cues) L.push(`| ${c.n} | ${ts(c.start)} | ${ts(c.end)} | ${c.scene.toUpperCase()} | ${esc(c.text)} |`);
L.push('', '## 2. 分场景全稿（画面文字 + 底部字幕）', '');
for (const sc of TR.scenes) {
  L.push(`### ${sc.heading}`, '');
  L.push(`- **时间段**：${sc.start.toFixed(1)}–${sc.end.toFixed(1)} s`);
  L.push(`- **画面**：${sc.visual}`);
  L.push('- **画面文字（按出现顺序；时间为成片绝对时间，约数表示淡入/切换点）**：');
  for (const o of sc.onScreen) L.push(`  - \`${o.at}\` ${o.text}`);
  L.push('- **底部字幕（已烧录进画面，与 .zh.srt / .zh.vtt 逐字一致）**：');
  const scCues = cues.filter(c => c.scene === sc.id);
  if (!scCues.length) L.push('  - （本场景无底部字幕）'); else for (const c of scCues) L.push(`  - \`${ts(c.start, '.')} --> ${ts(c.end, '.')}\` ${c.text}`);
  L.push('');
}
L.push('## 3. 给其他 agent 的读取说明', '');
L.push('- **先快速了解视频**：读本文件 §0 速览与 §2 分场景全稿；画面里出现的身份标、说明句、栏目标题、CTA 等都在 §2。');
L.push('- **只要底部字幕**：读 `' + `${BASE}.zh.srt` + '`（UTF-8，' + cues.length + ' 条，起止时间为成片绝对时间，可直接用于 B 站 CC 上传或播放器外挂）。');
L.push('- **网页/播放器外挂**：读 `' + `${BASE}.zh.vtt` + '`（WebVTT）。');
L.push('- **拿视频文件**：主成片 `' + `${BASE}.mp4` + '` 已烧录底部字幕；`' + `${BASE}.zh-subtitled.mp4` + '` 另内嵌一条中文软字幕轨（language=zho，默认不强制显示），其视频、音频流与主成片逐字节一致（stream copy）。');
L.push('- **从内嵌版再提取字幕**：`ffmpeg -i ' + `${BASE}.zh-subtitled.mp4` + ' -map 0:s:0 -f srt -`。');
L.push(`- **时间基准**：00:00:00 = 成片第一帧；总长 ${TL.duration.toFixed(3)} s，${TL.fps} fps，${Math.round(TL.duration * TL.fps)} 帧。`, '');
L.push(`> 本文件由 \`promo/scripts/subtitles-v4.mjs\` 从 \`promo/src/v4/timeline.json\` 与 \`promo/src/v4/transcript.zh.json\` 生成；请勿手工改生成物。`, '');
writeFileSync(OUT.md, L.join('\n'), 'utf8');

/* ------------------------------------------------------------------ public-copy scan */
const FORBIDDEN = ['非官方', '非联名', '官方', '联名', '一键安装', 'npm', '免费', '0.3.8', 'demo', '导出', 'Markdown', '自动', '实时', '秒级', '定时', '每场直播', '所有直播', '上架', '已发布', '内测', '开发中', '模型', '字幕来源', 'ASR', '只读', '默认模型', 'Cookie', '账号', '私信', '点赞', '投币', '收藏', '小红书'];
const publicFiles = { srt: OUT.srt, vtt: OUT.vtt, md: OUT.md };
const forbiddenHits = [];
for (const [k, p] of Object.entries(publicFiles)) {
  const txt = readFileSync(p, 'utf8');
  for (const w of FORBIDDEN) {
    let idx = txt.indexOf(w);
    while (idx >= 0) { forbiddenHits.push({ file: k, word: w, context: txt.slice(Math.max(0, idx - 18), idx + w.length + 18).replace(/\n/g, ' ') }); idx = txt.indexOf(w, idx + w.length); }
  }
}
if (forbiddenHits.length) fail('public subtitle copy contains forbidden words', JSON.stringify(forbiddenHits, null, 2));

/* ------------------------------------------------------------------ srt / vtt self-check */
const srtBack = readFileSync(OUT.srt, 'utf8');
const blocks = norm(srtBack).split(/\n{2,}/);
const srtCues = blocks.map(b => { const ls = b.split('\n'); const m = ls[1] && ls[1].match(/^(\d\d:\d\d:\d\d,\d{3}) --> (\d\d:\d\d:\d\d,\d{3})$/); return { n: Number(ls[0]), start: m && m[1], end: m && m[2], text: ls.slice(2).join('\n') }; });
const srtRoundtrip = srtCues.length === cues.length && srtCues.every((c, i) => c.n === cues[i].n && c.start === ts(cues[i].start) && c.end === ts(cues[i].end) && c.text === cues[i].text);
const vttBack = readFileSync(OUT.vtt, 'utf8');
const vttBody = norm(vttBack).replace(/^WEBVTT\nKind: captions\nLanguage: zh-CN\n+/, '');
const vttBlocks = vttBody.split(/\n{2,}/);
const vttOk = vttBack.startsWith('WEBVTT\n') && vttBlocks.length === cues.length && vttBlocks.every((b, i) => { const ls = b.split('\n'); return Number(ls[0]) === cues[i].n && ls[1] === `${ts(cues[i].start, '.')} --> ${ts(cues[i].end, '.')}` && ls.slice(2).join('\n') === cues[i].text; });
if (!srtRoundtrip || !vttOk) fail('subtitle roundtrip check failed', JSON.stringify({ srtRoundtrip, vttOk }));

/* ------------------------------------------------------------------ embed soft subtitles (stream copy) */
const report = {
  schema: 'live-subscriber-promo-subtitles-v1', generatedAt: new Date().toISOString(),
  version: TL.version, language: 'zh-CN',
  source: {
    timeline: { file: 'promo/src/v4/timeline.json', version: TL.version, duration: TL.duration, fps: TL.fps, frames: Math.round(TL.duration * TL.fps), sha256: sha256(SRC.tl) },
    transcript: { file: 'promo/src/v4/transcript.zh.json', schema: TR.schema, scenes: TR.scenes.length, sha256: sha256(SRC.tr) },
    mainFilm: { file: `promo/final/${BASE}.mp4`, bytes: bytes(MAIN), sha256: sha256(MAIN) },
  },
  cueCount: cues.length,
  cues,
  checks: { cues: true, anchors: anchors.length, srtRoundtrip, vttOk, forbiddenPublicHits: 0 },
  files: {
    srt: { name: `${BASE}.zh.srt`, bytes: bytes(OUT.srt), sha256: sha256(OUT.srt), encoding: 'UTF-8', cues: cues.length },
    vtt: { name: `${BASE}.zh.vtt`, bytes: bytes(OUT.vtt), sha256: sha256(OUT.vtt), encoding: 'UTF-8', cues: cues.length },
    transcriptMd: { name: `${BASE}.transcript.zh.md`, bytes: bytes(OUT.md), sha256: sha256(OUT.md), encoding: 'UTF-8', description: '全稿：速览 + 19 条底部字幕 + 8 个场景全部画面文字' },
  },
  embed: { status: 'skipped', reason: args['no-embed'] ? '--no-embed' : '' },
};
let embedOk = true;

if (!args['no-embed']) {
  const em = report.embed; em.status = 'error'; em.checks = {};
  const eargs = ['-y', '-hide_banner', '-loglevel', 'error', '-i', MAIN, '-i', OUT.srt,
    '-map', '0:v:0', '-map', '0:a:0', '-map', '1:0',
    '-c:v', 'copy', '-c:a', 'copy', '-c:s', 'mov_text',
    '-metadata:s:s:0', 'language=zho', '-metadata:s:s:0', 'title=简体中文', '-metadata:s:s:0', 'handler_name=简体中文',
    '-disposition:s:0', '0', '-map_metadata', '0', '-movflags', '+faststart', '-t', String(TL.duration), OUT.embed];
  const er = run(FF, eargs);
  em.command = `ffmpeg ${eargs.map(x => /[\s]/.test(x) ? JSON.stringify(x) : x).join(' ')}`;
  em.ffmpeg = { exit: er.status, stderr: er.stderr.trim() };
  if (er.status !== 0 || !existsSync(OUT.embed)) fail('ffmpeg embed failed', `${er.stderr}\n${er.error}`);
  em.defaultPatch = clearSubtitleDefaultFlag(OUT.embed);

  const pj = (file) => { const r = run(FP, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file]); if (r.status !== 0) fail('ffprobe failed', r.stderr); return JSON.parse(r.stdout); };
  const srcP = pj(MAIN), outP = pj(OUT.embed);
  const sv = srcP.streams.find(s => s.codec_type === 'video'), sa = srcP.streams.find(s => s.codec_type === 'audio');
  const ov = outP.streams.find(s => s.codec_type === 'video'), oa = outP.streams.find(s => s.codec_type === 'audio'), os = outP.streams.find(s => s.codec_type === 'subtitle');
  const field = (s, fs) => Object.fromEntries(fs.map(f => [f, s ? s[f] : null]));
  const V_FIELDS = ['codec_name', 'codec_tag_string', 'profile', 'width', 'height', 'pix_fmt', 'r_frame_rate', 'avg_frame_rate', 'time_base', 'duration', 'bit_rate', 'nb_frames', 'color_space', 'color_primaries', 'color_transfer', 'color_range', 'level'];
  const A_FIELDS = ['codec_name', 'codec_tag_string', 'profile', 'sample_rate', 'channels', 'channel_layout', 'time_base', 'duration', 'bit_rate', 'nb_frames'];
  const vSrc = field(sv, V_FIELDS), vOut = field(ov, V_FIELDS), aSrc = field(sa, A_FIELDS), aOut = field(oa, A_FIELDS);
  const sameFields = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  em.streams = {
    video: { source: vSrc, output: vOut, equal: sameFields(vSrc, vOut) },
    audio: { source: aSrc, output: aOut, equal: sameFields(aSrc, aOut) },
    subtitle: os ? { index: os.index, codec_name: os.codec_name, codec_tag_string: os.codec_tag_string, tags: os.tags || {}, disposition: { default: os.disposition && os.disposition.default, forced: os.disposition && os.disposition.forced }, duration: os.duration, nb_frames: os.nb_frames } : null,
  };

  // raw packet md5: proves video/audio elementary streams were copied, not re-encoded
  const md5 = (file, map) => { const r = run(FF, ['-v', 'error', '-i', file, '-map', map, '-c', 'copy', '-f', 'md5', '-']); return { exit: r.status, stderr: r.stderr.trim(), md5: (r.stdout.match(/MD5=([0-9a-f]+)/) || [])[1] || null }; };
  em.packetMd5 = { video: { source: md5(MAIN, '0:v:0'), output: md5(OUT.embed, '0:v:0') }, audio: { source: md5(MAIN, '0:a:0'), output: md5(OUT.embed, '0:a:0') } };
  const pmEqual = ['video', 'audio'].every(k => em.packetMd5[k].source.md5 && em.packetMd5[k].source.md5 === em.packetMd5[k].output.md5);

  // extract the embedded subtitle track and compare against the sidecar SRT
  const ex = run(FF, ['-v', 'error', '-i', OUT.embed, '-map', '0:s:0', '-f', 'srt', '-']);
  const extracted = norm(ex.stdout);
  const extractedCues = extracted ? extracted.split(/\n{2,}/).length : 0;
  const extractedMatchesSrt = ex.status === 0 && !ex.stderr.trim() && extracted === norm(srtBack);
  em.extractedSrt = { exit: ex.status, stderr: ex.stderr.trim(), cues: extractedCues, bytes: Buffer.byteLength(extracted, 'utf8'), matchesSidecarSrt: extractedMatchesSrt };
  writeFileSync(join(checksDir, 'subtitles-v4-extracted.srt'), ex.stdout || '', 'utf8');

  // full decode of video + audio (the subtitle track is decoded by the SRT extraction above)
  const dec = run(FF, ['-v', 'error', '-i', OUT.embed, '-map', '0:v:0', '-map', '0:a:0', '-f', 'null', '-']);
  em.decode = { exit: dec.status, stderrBytes: Buffer.byteLength(dec.stderr, 'utf8'), stderr: dec.stderr.trim().slice(0, 800) };

  // top-level atoms -> faststart (moov before mdat)
  const topAtoms = (file) => { const b = readFileSync(file); const out = []; let o = 0; while (o + 8 <= b.length) { let size = b.readUInt32BE(o); const type = b.toString('latin1', o + 4, o + 8); let hdr = 8; if (size === 1) { size = Number(b.readBigUInt64BE(o + 8)); hdr = 16; } if (size === 0) size = b.length - o; out.push({ type, offset: o, size }); if (size < hdr) break; o += size; } return out; };
  const atoms = topAtoms(OUT.embed);
  const moov = atoms.find(a => a.type === 'moov'), mdat = atoms.find(a => a.type === 'mdat'), ftyp = atoms.find(a => a.type === 'ftyp');
  em.atoms = atoms.map(a => `${a.type}@${a.offset}+${a.size}`).join(' ');
  em.faststart = { ftypOffset: ftyp ? ftyp.offset : null, moovOffset: moov ? moov.offset : null, mdatOffset: mdat ? mdat.offset : null, moovBeforeMdat: !!moov && !!mdat && moov.offset < mdat.offset };

  em.output = { name: `${BASE}.zh-subtitled.mp4`, bytes: bytes(OUT.embed), sha256: sha256(OUT.embed), format: { duration: Number(outP.format.duration), size: Number(outP.format.size), bit_rate: Number(outP.format.bit_rate), format_name: outP.format.format_name }, streamCount: outP.streams.length };
  const d = Math.abs(Number(outP.format.duration) - TL.duration);
  em.checks = {
    duration: d <= 0.002, videoFieldsEqual: sameFields(vSrc, vOut), audioFieldsEqual: sameFields(aSrc, aOut),
    subtitleStream: !!os && os.codec_name === 'mov_text' && os.tags && os.tags.language === 'zho' && Number(os.disposition && os.disposition.default) === 0 && Number(os.disposition && os.disposition.forced) === 0 && em.defaultPatch.applied === true,
    packetMd5Equal: pmEqual, extractedMatchesSrt, subtitleExtractClean: ex.status === 0 && !ex.stderr.trim(), decodeClean: dec.status === 0 && Buffer.byteLength(dec.stderr, 'utf8') === 0,
    faststart: em.faststart.moovBeforeMdat,
  };
  embedOk = Object.values(em.checks).every(Boolean);
  em.status = embedOk ? 'ok' : 'failed';
  em.ok = embedOk;
}

report.checks.embed = args['no-embed'] ? null : embedOk;
report.overall_ok = report.checks.cues && srtRoundtrip && vttOk && forbiddenHits.length === 0 && embedOk;
report.notes = [
  '底部字幕 19 条来自 timeline.json 的 subs（场景相对时间 + scene.start → 成片绝对时间）；仅 #1/#2 首尾重叠 0.06 s，已将 #1 结束压到 2.880 s。',
  '成片音轨是原创程序化配乐，无旁白配音；字幕为画面叙事字幕，已烧录进画面。',
  '主成片 live-subscriber-promo-16x9-1080p.mp4 不改动；.zh-subtitled.mp4 仅 stream-copy 视频/音频并追加一条 mov_text 中文轨。',
  '画面上的身份标、说明句、栏目标题、CTA 等完整文字见 transcript.zh.md（由 transcript.zh.json 驱动）。',
];
writeFileSync(join(checksDir, 'subtitles-v4.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

/* ------------------------------------------------------------------ markdown audit */
const M = [];
M.push('# v4.1 中文字幕与全稿 · 自检报告', '');
M.push(`- 生成时间：${report.generatedAt}`);
M.push(`- 成片：\`${BASE}.mp4\`，${report.source.mainFilm.bytes.toLocaleString('en-US')} B，SHA-256 \`${report.source.mainFilm.sha256}\`（未改动）`);
M.push(`- 底部字幕：${cues.length} 条；SRT/VTT 逐条回读一致；必现画面锚点 ${anchors.length}/${anchors.length}；公开文稿禁词 0 命中。`, '');
M.push('## 交付文件', '');
M.push('| 文件 | 字节 | SHA-256 | 说明 |', '| --- | ---: | --- | --- |');
for (const f of [report.files.srt, report.files.vtt, report.files.transcriptMd]) M.push(`| \`${f.name}\` | ${f.bytes.toLocaleString('en-US')} | \`${f.sha256}\` | ${f.description || (f.name.endsWith('.srt') ? '底部字幕 SRT（19 条）' : 'WebVTT 同内容')} |`);
if (report.embed.status === 'ok') M.push(`| \`${report.embed.output.name}\` | ${report.embed.output.bytes.toLocaleString('en-US')} | \`${report.embed.output.sha256}\` | 内嵌中文字幕软轨（stream copy，视频/音频包与主成片一致） |`);
M.push('', '## 字幕时间表（绝对时间）', '', '| # | 开始 | 结束 | 场景 | 字幕 |', '| ---: | --- | --- | --- | --- |');
for (const c of cues) M.push(`| ${c.n} | ${ts(c.start)} | ${ts(c.end)} | ${c.scene.toUpperCase()} | ${esc(c.text)} |`);
M.push('', '## 内嵌软字幕版校验', '');
if (report.embed.status === 'ok') {
  const e = report.embed;
  M.push(`- 输出：\`${e.output.name}\`，${e.output.bytes.toLocaleString('en-US')} B，SHA-256 \`${e.output.sha256}\`；流数 ${e.output.streamCount}；容器时长 ${e.output.format.duration} s。`);
  M.push(`- 字幕轨：codec=\`${e.streams.subtitle.codec_name}\`，tag=\`${e.streams.subtitle.codec_tag_string}\`，language=\`${e.streams.subtitle.tags.language}\`，handler=\`${e.streams.subtitle.tags.handler_name || ''}\`，default=\`${e.streams.subtitle.disposition.default}\`，forced=\`${e.streams.subtitle.disposition.forced}\`，${e.streams.subtitle.nb_frames || '?'} 帧。`);
  M.push(`- 默认不自动选中：仅清除字幕 \`trak\` 的 \`tkhd\` enabled 位（trackId=${e.defaultPatch.trackId}，${e.defaultPatch.flagsBefore} → ${e.defaultPatch.flagsAfter}；ffmpeg ticket #9056 / \`-disposition:s:0 0\` 不生效）；视频/音频 track 与所有媒体数据未动。`);
  M.push(`- 视频/音频：字段一致=${e.checks.videoFieldsEqual}/${e.checks.audioFieldsEqual}；原始 packet md5 一致=${e.checks.packetMd5Equal}（视频 \`${e.packetMd5.video.source.md5}\`；音频 \`${e.packetMd5.audio.source.md5}\`）。`);
  M.push(`- 字幕回读：\`-map 0:s:0 -f srt -\` → ${e.extractedSrt.cues} 条，与 sidecar SRT 逐字节一致=${e.extractedSrt.matchesSidecarSrt}；视频+音频全解码 exit=${e.decode.exit}，stderr=${e.decode.stderrBytes} B。`);
  M.push(`- faststart：${e.atoms}（moov 在 mdat 前=${e.faststart.moovBeforeMdat}）。`);
  M.push(`- 全部检查：${Object.entries(e.checks).map(([k, v]) => `${k}=${v}`).join('，')}。`);
} else if (report.embed.status === 'skipped') M.push(`- 未生成（${report.embed.reason}）。`);
M.push('', '## 复现', '', '```powershell', 'cd D:\\project\\live-subscriber\\promo', 'node scripts/subtitles-v4.mjs', '# 只生成 SRT/VTT/全稿（不动 MP4）', 'node scripts/subtitles-v4.mjs --no-embed', '```', '');
M.push('> 原始数据：`checks/subtitles-v4.json`、`checks/subtitles-v4-extracted.srt`（从内嵌轨回读的 SRT）。', '');
writeFileSync(join(checksDir, 'subtitles-v4.md'), M.join('\n'), 'utf8');

console.log(`cues=${cues.length} srt=${report.files.srt.bytes}B vtt=${report.files.vtt.bytes}B md=${report.files.transcriptMd.bytes}B`);
console.log(`embed=${report.embed.status}${report.embed.status === 'ok' ? ` out=${report.embed.output.bytes}B sha256=${report.embed.output.sha256}` : ''}`);
console.log(`overall_ok=${report.overall_ok}`);
if (!report.overall_ok) process.exit(1);
