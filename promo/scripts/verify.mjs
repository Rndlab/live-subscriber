// Formal acceptance harness for promo deliverables: hashes, container/stream probe,
// full-stream decode, tail loudness/silence/peak, MP4 faststart atom order, keyframes.
// usage (run inside promo/):
//   node scripts/verify.mjs                       # 16:9 master + both covers + default keyframe times -> verify/
//   node scripts/verify.mjs --video=final/live-subscriber-promo-9x16-1080x1920.mp4 --label=9x16 \
//        --out=verify/9x16 --covers=final/cover-9x16.png --times=0.5,2,4,...
//   node scripts/verify.mjs --skip-frames          # metadata/audio only
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveFfmpeg, resolveFfprobe } from './tools.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const args = process.argv.slice(2);
const flag = name => args.includes('--' + name);
const opt = (name, def) => { const a = args.find(x => x.startsWith('--' + name + '=')); return a ? a.slice(name.length + 3) : def; };

const FFMPEG = resolveFfmpeg();
const FFPROBE = resolveFfprobe();
const videoArg = opt('video', 'final/live-subscriber-promo-16x9-1080p.mp4');
const outArg = opt('out', 'verify');
const label = opt('label', '16x9');
const outDir = join(promo, outArg);
const framesDir = join(outDir, 'frames');
mkdirSync(outDir, { recursive: true });
const VIDEO = join(promo, videoArg);
if (!existsSync(VIDEO)) throw new Error('video not found: ' + VIDEO);
const T = Number(opt('tail-start', '56.0'));
const TEND = Number(opt('tail-end', '59.5'));
const tailDur = (TEND - T).toFixed(3);

// Default keyframe schedule for the 16:9 film: first/mid/last of S1–S9, subtitle switches,
// fish/receipt overlays and final CTA. 9:16 passes its own --times.
const DEFAULT_TIMES = [
  0.60, 1.40, 2.00, 2.80, 3.45, 4.10,
  4.90, 6.20, 7.90,
  9.20, 10.40, 11.90, 13.00, 14.80, 15.60, 17.00, 17.80,
  18.90, 19.90, 21.60, 22.40, 23.90, 24.80,
  26.40, 27.60, 28.30, 28.90, 29.50, 31.20, 32.60, 33.40, 34.60,
  35.80, 36.90, 38.40, 40.80, 41.40,
  42.60, 43.30, 44.60, 45.80, 46.80,
  47.90, 48.70, 49.50, 50.80, 51.80,
  53.20, 54.20, 55.20, 55.80, 56.60, 57.40, 58.50, 59.35,
];
const timesArg = opt('times', '');
const TIMES = timesArg ? timesArg.split(',').map(Number).filter(n => Number.isFinite(n)) : DEFAULT_TIMES;

const rel = p => relative(promo, p).replace(/\\/g, '/');
const sha256 = p => createHash('sha256').update(readFileSync(p)).digest('hex').toUpperCase();
function run(cmd, a) {
  const r = spawnSync(cmd, a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, signal: r.signal, error: r.error ? String(r.error) : null, stdout: r.stdout || '', stderr: r.stderr || '' };
}
const writeLog = (name, res, cmdLine) => {
  const text = `$ ${cmdLine}\n# exit: ${res.status}${res.signal ? ' signal ' + res.signal : ''}${res.error ? ' error ' + res.error : ''}\n--- stdout ---\n${res.stdout}\n--- stderr ---\n${res.stderr}\n`;
  writeFileSync(join(outDir, name), text, 'utf8');
  return text;
};

const report = { generatedAt: new Date().toISOString(), label, video: videoArg.replace(/\\/g, '/'), ffmpeg: null, ffprobe: null, files: [], atoms: null, checks: {}, audio: {}, frames: [] };

// --- tool versions -------------------------------------------------------
report.ffmpeg = run(FFMPEG, ['-version']).stdout.split('\n')[0].trim();
report.ffprobe = run(FFPROBE, ['-version']).stdout.split('\n')[0].trim();

// --- deliverable files: exists / size / sha256 / (image) dims ------------
const coverArgs = opt('covers', 'final/cover.png,final/cover-9x16.png').split(',').map(s => s.trim()).filter(Boolean);
const listed = [videoArg, ...coverArgs];
for (const f of listed) {
  const p = join(promo, f);
  if (!existsSync(p)) { report.files.push({ file: rel(p), exists: false }); continue; }
  const st = statSync(p);
  const entry = { file: f.replace(/\\/g, '/'), exists: true, bytes: st.size, sha256: sha256(p), sha256_lower: null };
  entry.sha256_lower = entry.sha256.toLowerCase();
  if (/\.(png|jpe?g)$/i.test(f)) {
    const r = run(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,pix_fmt', '-of', 'csv=p=0', p]);
    const [w, h, pix] = r.stdout.trim().split(',');
    entry.width = Number(w); entry.height = Number(h); entry.pix_fmt = pix || null;
  }
  report.files.push(entry);
}
// also list any other files in final/ for the delivery manifest
const finalDir = join(promo, 'final');
if (existsSync(finalDir)) report.finalDirListing = readdirSync(finalDir).map(n => ({ name: n, bytes: statSync(join(finalDir, n)).size }));

// --- ffprobe full JSON ----------------------------------------------------
const probeArgs = ['-v', 'error', '-count_frames', '-show_format', '-show_streams', '-of', 'json', VIDEO];
const probe = run(FFPROBE, probeArgs);
writeFileSync(join(outDir, 'ffprobe.json'), probe.stdout || '', 'utf8');
let pj = null;
try { pj = JSON.parse(probe.stdout); } catch { /* reported below */ }
if (pj) {
  const fmt = pj.format || {};
  const v = (pj.streams || []).find(s => s.codec_type === 'video') || {};
  const a = (pj.streams || []).find(s => s.codec_type === 'audio') || {};
  report.probe = {
    format_name: fmt.format_name, major_brand: fmt.tags && fmt.tags.major_brand, duration: Number(fmt.duration), size: Number(fmt.size), bit_rate: Number(fmt.bit_rate),
    tags: fmt.tags || {},
    video: { codec: v.codec_name, profile: v.profile, width: v.width, height: v.height, pix_fmt: v.pix_fmt, r_frame_rate: v.r_frame_rate, avg_frame_rate: v.avg_frame_rate, nb_frames: Number(v.nb_frames || 0), nb_read_frames: Number(v.nb_read_frames || 0), duration: Number(v.duration), bit_rate: Number(v.bit_rate), color_space: v.color_space, color_primaries: v.color_primaries, color_transfer: v.color_transfer, color_range: v.color_range, start_time: v.start_time, level: v.level },
    audio: a.codec_name ? { codec: a.codec_name, profile: a.profile, sample_rate: Number(a.sample_rate), channels: a.channels, channel_layout: a.channel_layout, bit_rate: Number(a.bit_rate), duration: Number(a.duration), start_time: a.start_time, nb_frames: Number(a.nb_frames || 0) } : null,
  };
}
report.checks.probe = { ok: !!pj && probe.status === 0, exit: probe.status, log: 'ffprobe.json' };

// --- faststart: top-level atom order (moov before mdat) -------------------
function topLevelAtoms(file) {
  const buf = readFileSync(file);
  const out = [];
  let off = 0;
  while (off + 8 <= buf.length) {
    let size = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    let hdr = 8;
    if (size === 1) { size = Number(buf.readBigUInt64BE(off + 8)); hdr = 16; }
    else if (size === 0) size = buf.length - off;
    if (size < hdr || off + size > buf.length + 8) { out.push({ type, offset: off, size, note: 'invalid/truncated' }); break; }
    out.push({ type, offset: off, size });
    off += size;
  }
  return out;
}
const atoms = topLevelAtoms(VIDEO);
const moov = atoms.find(x => x.type === 'moov');
const mdat = atoms.find(x => x.type === 'mdat');
report.atoms = { order: atoms.map(a => `${a.type}@${a.offset}+${a.size}`), moov_before_mdat: !!(moov && mdat && moov.offset < mdat.offset), moov: moov || null, mdat: mdat || null };
writeFileSync(join(outDir, 'atoms.json'), JSON.stringify(atoms, null, 2) + '\n', 'utf8');
report.checks.faststart = { ok: report.atoms.moov_before_mdat, detail: report.atoms.order.join(' > ') };

// --- full decode ----------------------------------------------------------
const dec = run(FFMPEG, ['-hide_banner', '-v', 'error', '-i', VIDEO, '-f', 'null', '-']);
writeLog('decode-full.log', dec, `ffmpeg -hide_banner -v error -i ${videoArg} -f null -`);
report.checks.decode = { ok: dec.status === 0 && dec.stderr.trim() === '', exit: dec.status, stderr_bytes: dec.stderr.trim().length, log: 'decode-full.log' };

// --- audio analysis -------------------------------------------------------
const audio = {};
audio.tail_window = { start: T, end: TEND, seconds: Number(tailDur) };
const aTrim = `atrim=start=${T}:end=${TEND},asetpts=PTS-STARTPTS`;

// 1) whole-stream silencedetect (leading/trailing silence, gaps at -50dB for >= 0.15s)
const sdArgs = ['-hide_banner', '-nostats', '-i', VIDEO, '-vn', '-af', 'silencedetect=noise=-50dB:d=0.15', '-f', 'null', '-'];
const sd = run(FFMPEG, sdArgs);
writeLog('audio-silencedetect-whole.log', sd, `ffmpeg ${sdArgs.join(' ')}`);
{
  const starts = [...sd.stderr.matchAll(/silence_start: ([\d.]+)/g)].map(m => Number(m[1]));
  const ends = [...sd.stderr.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map(m => ({ end: Number(m[1]), duration: Number(m[2]) }));
  audio.silence_whole = { threshold: '-50dB', min_duration: 0.15, silence_start: starts, silence_end: ends };
}

// 2) tail volumedetect
const vdArgs = ['-hide_banner', '-nostats', '-i', VIDEO, '-vn', '-af', `${aTrim},volumedetect`, '-f', 'null', '-'];
const vd = run(FFMPEG, vdArgs);
writeLog('audio-volumedetect-tail.log', vd, `ffmpeg ${vdArgs.join(' ')}`);
{
  const g = k => { const m = vd.stderr.match(new RegExp(k + ': ([^\\n]+)')); return m ? m[1].trim() : null; };
  audio.volumedetect_tail = { mean_volume: g('mean_volume'), max_volume: g('max_volume'), n_samples: g('n_samples'), histogram_0db: g('histogram_0db') };
}

// 3) tail silencedetect (absolute timestamps because atrim keeps PTS... we reset PTS so add T back)
const sdtArgs = ['-hide_banner', '-nostats', '-i', VIDEO, '-vn', '-af', `${aTrim},silencedetect=noise=-50dB:d=0.05`, '-f', 'null', '-'];
const sdt = run(FFMPEG, sdtArgs);
writeLog('audio-silencedetect-tail.log', sdt, `ffmpeg ${sdtArgs.join(' ')}`);
{
  const starts = [...sdt.stderr.matchAll(/silence_start: ([\d.]+)/g)].map(m => +(Number(m[1]) + T).toFixed(3));
  const ends = [...sdt.stderr.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map(m => ({ end: +(Number(m[1]) + T).toFixed(3), duration: Number(m[2]) }));
  audio.silence_tail = { threshold: '-50dB', min_duration: 0.05, window: [T, TEND], silence_start: starts, silence_end: ends };
}

// 4) ebur128 loudness: whole film + tail window
function ebur(res) {
  const i = [...res.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  const lra = [...res.stderr.matchAll(/LRA:\s+([\d.]+) LU/g)].pop();
  const tp = [...res.stderr.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].pop();
  return { integrated_lufs: i ? Number(i[1]) : null, lra_lu: lra ? Number(lra[1]) : null, true_peak_dbfs: tp ? Number(tp[1]) : null };
}
const ebFullArgs = ['-hide_banner', '-nostats', '-i', VIDEO, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'];
const ebFull = run(FFMPEG, ebFullArgs);
writeLog('audio-ebur128-whole.log', ebFull, `ffmpeg ${ebFullArgs.join(' ')}`);
const ebTailArgs = ['-hide_banner', '-nostats', '-i', VIDEO, '-vn', '-af', `${aTrim},ebur128=peak=true`, '-f', 'null', '-'];
const ebTail = run(FFMPEG, ebTailArgs);
writeLog('audio-ebur128-tail.log', ebTail, `ffmpeg ${ebTailArgs.join(' ')}`);
audio.ebur128_whole = { ok: ebFull.status === 0, ...ebur(ebFull) };
audio.ebur128_tail = { ok: ebTail.status === 0, ...ebur(ebTail) };

// 5) tail astats (peak / RMS / DC per overall)
const asArgs = ['-hide_banner', '-nostats', '-i', VIDEO, '-vn', '-af', `${aTrim},astats=metadata=0:reset=0`, '-f', 'null', '-'];
const as = run(FFMPEG, asArgs);
writeLog('audio-astats-tail.log', as, `ffmpeg ${asArgs.join(' ')}`);
{
  const overall = as.stderr.split(/Overall\s*\n/).pop() || '';
  const pick = k => { const m = overall.match(new RegExp(k + ':\\s*([^\\n]+)')); return m ? m[1].trim() : null; };
  audio.astats_tail = { peak_level_db: pick('Peak level dB'), rms_level_db: pick('RMS level dB'), rms_peak_db: pick('RMS peak dB'), rms_trough_db: pick('RMS trough dB'), crest_factor: pick('Crest factor'), dc_offset: pick('DC offset'), number_of_samples: pick('Number of samples') };
}
// 6) tail waveform/spectrum images (visual proof of the fixed ending)
if (!flag('skip-frames')) {
  const wave = join(outDir, 'audio-tail-waveform.png');
  const spec = join(outDir, 'audio-tail-spectrum.png');
  run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', VIDEO, '-filter_complex', `[0:a]${aTrim},showwavespic=s=1600x360:colors=#38bdf8|#f472b6:split_channels=0[v]`, '-map', '[v]', '-frames:v', '1', wave]);
  run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', VIDEO, '-filter_complex', `[0:a]${aTrim},showspectrumpic=s=1600x480:legend=1:color=channel[v]`, '-map', '[v]', '-frames:v', '1', spec]);
  audio.images = [rel(wave), rel(spec)].filter(p => existsSync(join(promo, p)));
}
report.audio = audio;
const streamAudioDur = report.probe && report.probe.audio ? report.probe.audio.duration : null;
report.checks.audio = {
  ok: (audio.volumedetect_tail.mean_volume !== null) && (audio.volumedetect_tail.max_volume !== null) && sd.status === 0 && ebFull.status === 0,
  flow_aac_duration: streamAudioDur,
  flow_audio_matches_container: streamAudioDur !== null ? Math.abs(streamAudioDur - report.probe.duration) <= 0.05 : null,
  tail_not_silent_at_minus50db_before_59_0: !(audio.silence_tail.silence_start || []).some(s => s < 59.0),
};

// --- key frames -----------------------------------------------------------
if (!flag('skip-frames')) {
  mkdirSync(framesDir, { recursive: true });
  const uniq = [...new Set(TIMES.map(t => +t.toFixed(2)))].sort((a, b) => a - b);
  for (const t of uniq) {
    const name = `f_${t.toFixed(2).padStart(5, '0')}.jpg`;
    const dest = join(framesDir, name);
    const r = run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(t), '-i', VIDEO, '-frames:v', '1', '-q:v', '1', '-pix_fmt', 'yuvj420p', dest]);
    if (r.status === 0 && existsSync(dest)) report.frames.push({ t, file: rel(dest), bytes: statSync(dest).size });
  }
  report.checks.frames = { ok: report.frames.length === uniq.length, requested: uniq.length, extracted: report.frames.length, dir: rel(framesDir) };
}

// --- write reports --------------------------------------------------------
report.checks.overall_ok = Object.values(report.checks).every(c => !('ok' in c) || c.ok === true);
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

const P = report.probe || { video: {}, audio: {}, format_name: '', duration: 0, size: 0, bit_rate: 0, tags: {} };
const md = [];
md.push(`# Promo 自检报告 · ${label}`, '', `生成时间（UTC）：${report.generatedAt} ｜ 证据目录：\`${outArg}/\`（路径相对 \`promo/\`）`, '', '## 交付文件', '', '| 文件 | 字节 | SHA-256 | 尺寸 |', '|---|---:|---|---|');
for (const f of report.files) md.push(`| \`${f.file}\` | ${f.exists ? f.bytes.toLocaleString('en-US') : 'MISSING'} | ${f.sha256 ? '`' + f.sha256 + '`' : '—'} | ${f.width ? f.width + '×' + f.height : '—'} |`);
md.push('', '## 容器 / 流（ffprobe 实测）', '', '```', `format      : ${P.format_name}  major_brand=${P.major_brand || '?'}  duration=${P.duration}s  size=${P.size}B  bit_rate=${P.bit_rate}`, `video       : ${P.video.codec} ${P.video.profile} level ${P.video.level} ${P.video.width}x${P.video.height} ${P.video.pix_fmt} r_frame_rate=${P.video.r_frame_rate} avg_frame_rate=${P.video.avg_frame_rate}`, `              nb_frames=${P.video.nb_frames} nb_read_frames=${P.video.nb_read_frames} duration=${P.video.duration}s bit_rate=${P.video.bit_rate} color=${P.video.color_space}/${P.video.color_primaries}/${P.video.color_transfer}/${P.video.color_range}`, P.audio ? `audio       : ${P.audio.codec} ${P.audio.profile} ${P.audio.sample_rate}Hz ${P.audio.channels}ch(${P.audio.channel_layout}) bit_rate=${P.audio.bit_rate} duration=${P.audio.duration}s start_time=${P.audio.start_time} nb_frames=${P.audio.nb_frames}` : 'audio       : (none)', '```', '');
md.push('## 通过项', '', '| 检查 | 结果 | 证据 |', '|---|---|---|');
md.push(`| 全片解码（\`-v error -i … -f null -\`，含音视频） | ${report.checks.decode.ok ? 'PASS' : 'FAIL'}（exit ${report.checks.decode.exit}，stderr ${report.checks.decode.stderr_bytes}B） | \`${outArg}/decode-full.log\` |`);
md.push(`| faststart（moov 在 mdat 前） | ${report.checks.faststart.ok ? 'PASS' : 'FAIL'} | \`${outArg}/atoms.json\`：${report.checks.faststart.detail} |`);
md.push(`| 关键帧抽取 | ${report.checks.frames ? (report.checks.frames.ok ? 'PASS' : 'FAIL') + `（${report.checks.frames.extracted}/${report.checks.frames.requested}）` : 'skipped'} | \`${report.checks.frames ? report.checks.frames.dir + '/' : '—'}\` |`, '');
md.push('## 音频实测', '', `尾部窗口：**${T.toFixed(1)}–${TEND.toFixed(1)} s**（\`atrim\` 精确取窗）`, '', '| 指标 | 实测 | 证据 |', '|---|---|---|');
md.push(`| 尾部 mean_volume / max_volume | ${audio.volumedetect_tail.mean_volume} dB / ${audio.volumedetect_tail.max_volume} dB | \`${outArg}/audio-volumedetect-tail.log\` |`);
md.push(`| 整片 silencedetect（-50dB, ≥0.15s） | silence_start=${JSON.stringify(audio.silence_whole.silence_start)}；silence_end=${JSON.stringify(audio.silence_whole.silence_end)} | \`${outArg}/audio-silencedetect-whole.log\` |`);
md.push(`| 尾部 silencedetect（-50dB, ≥0.05s，绝对时间） | silence_start=${JSON.stringify(audio.silence_tail.silence_start)}；silence_end=${JSON.stringify(audio.silence_tail.silence_end)} | \`${outArg}/audio-silencedetect-tail.log\` |`);
md.push(`| 整片 EBU R128 | Integrated ${audio.ebur128_whole.integrated_lufs} LUFS；LRA ${audio.ebur128_whole.lra_lu} LU；True Peak ${audio.ebur128_whole.true_peak_dbfs} dBFS | \`${outArg}/audio-ebur128-whole.log\` |`);
md.push(`| 尾部 EBU R128 | Integrated ${audio.ebur128_tail.integrated_lufs} LUFS；LRA ${audio.ebur128_tail.lra_lu} LU；True Peak ${audio.ebur128_tail.true_peak_dbfs} dBFS | \`${outArg}/audio-ebur128-tail.log\` |`);
md.push(`| 尾部 astats | peak ${audio.astats_tail.peak_level_db} dB；RMS ${audio.astats_tail.rms_level_db} dB；crest ${audio.astats_tail.crest_factor}；DC ${audio.astats_tail.dc_offset}；samples ${audio.astats_tail.number_of_samples} | \`${outArg}/audio-astats-tail.log\` |`);
md.push(`| AAC 流时长 vs 容器 | ${streamAudioDur}s vs ${P.duration}s（差 ${streamAudioDur !== null ? Math.abs(streamAudioDur - P.duration).toFixed(3) : '?'}s） | \`${outArg}/ffprobe.json\` |`, '');
if (audio.images && audio.images.length) md.push('尾部音频可视化：' + audio.images.map(p => `\`${p}\``).join('、'), '');
md.push('## 关键帧清单', '', `${report.frames.length} 张（JPEG q=1，1920×1080 或对应成片分辨率），时间点（秒）：${report.frames.map(f => f.t).join(', ')}`, '', 'contact sheet 与目检结论见 `promo/README.md` / `promo/verify/README.md`。', '');
md.push('> 原始数据：`report.json`、`ffprobe.json`、`atoms.json` 与各 `audio-*.log`、`audio-tail-*.png` 均在本目录。', '');
writeFileSync(join(outDir, 'report.md'), md.join('\n'), 'utf8');

console.log(`[verify:${label}] overall_ok=${report.checks.overall_ok}`);
for (const f of report.files) console.log(`  ${f.file}  ${f.bytes} B  ${f.sha256}  ${f.width ? f.width + 'x' + f.height : ''}`);
console.log('  probe:', JSON.stringify(P.video), '|', JSON.stringify(P.audio));
console.log('  checks:', JSON.stringify(report.checks));
console.log('  audio:', JSON.stringify(report.audio));
process.exitCode = report.checks.overall_ok ? 0 : 1;
