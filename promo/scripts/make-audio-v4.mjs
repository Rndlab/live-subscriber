// Live Subscriber promo v4 — ORIGINAL procedural soundtrack.
// Everything is synthesized from scratch with plain math (sine/noise; no samples, no third-party music).
// Output: 48 kHz / 16-bit stereo WAV, duration = src/v4/timeline.json duration.
// usage: node scripts/make-audio-v4.mjs   ->  out/v4/audio.wav
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const promo = join(here, '..');
const outDir = join(promo, 'out', 'v4');
mkdirSync(outDir, { recursive: true });
const TL = JSON.parse(readFileSync(join(promo, 'src', 'v4', 'timeline.json'), 'utf8'));
const DUR = TL.duration;
const sceneAt = id => TL.scenes.find(s => s.id === id);
const S2 = sceneAt('s2').start, REAL0 = TL.scenes.find(s => s.kind === 'real').start;
const LASTREAL = [...TL.scenes].reverse().find(s => s.kind === 'real');
const S7 = sceneAt('s7quote') ? sceneAt('s7quote').start : LASTREAL.end;
const S8 = sceneAt('s8').start;
const S6 = sceneAt('s6');

const SR = 48000;
const N = Math.round(SR * DUR);
const TAU = Math.PI * 2;
const BEAT = 0.6;            // 100 BPM
const BAR = BEAT * 4;        // 2.4 s
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

let seed = 0x5eed1234;
function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) / 4294967296) * 2 - 1; }

const bus = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
const main = bus(), arp = bus(), mel = bus(), pad = bus(), low = bus(), drums = bus();
function voice(b, t0, dur, pan, fn) {
  const i0 = Math.round(t0 * SR), n = Math.floor(dur * SR);
  const a = (clamp(pan, -1, 1) + 1) * Math.PI / 4;
  const gL = Math.cos(a) * Math.SQRT2, gR = Math.sin(a) * Math.SQRT2;
  for (let k = 0; k < n; k++) {
    const i = i0 + k; if (i < 0 || i >= N) continue;
    const v = fn(k / SR, k);
    b.L[i] += v * gL; b.R[i] += v * gR;
  }
}

/* ------------------------------------------------------------------ harmony */
const CH = {
  D:  { root: 38, fifth: 45, pad: [50, 57, 62, 66, 69], arp: [62, 66, 69, 74, 78, 74, 69, 66], top: [81, 78, 76, 81] },
  Bm: { root: 35, fifth: 42, pad: [47, 54, 59, 62, 66], arp: [59, 62, 66, 71, 74, 71, 66, 62], top: [78, 74, 76, 78] },
  G:  { root: 43, fifth: 50, pad: [43, 50, 55, 59, 62], arp: [55, 59, 62, 67, 71, 67, 62, 59], top: [83, 81, 79, 74] },
  A:  { root: 45, fifth: 52, pad: [45, 52, 57, 61, 64], arp: [57, 61, 64, 69, 73, 69, 64, 61], top: [81, 76, 78, 76] },
};
const PROG = ['D', 'Bm', 'G', 'A'];
const BAR_N = Math.ceil(DUR / BAR);
const BARS = Array.from({ length: BAR_N }, (_, b) => {
  const t = b * BAR;
  if (t < S2) return 'D';
  if (t < REAL0) return 'G';
  if (t < S7) return PROG[(b - 3) % 4];
  if (t < S8) return 'Bm';
  return 'D';
});
// energy per bar, keyed to picture sections
const ENERGY = BARS.map((_, b) => {
  const t = b * BAR;
  if (t < S2) return 0.36;
  if (t < REAL0) return 0.62;
  if (t < S7) return 0.92;
  if (t < S8) return 0.5;
  return 1.0;
});
const BREAK = b => { const t = b * BAR; return t >= S7 - 0.05 && t < S8 - 0.05; };

/* ------------------------------------------------------------------ pad */
function padVoice(t0, midi, amp, pan, att = 0.55, rel = 0.9, dur = BAR + 0.5) {
  const f = mtof(midi);
  const detL = 1 + 0.0016, detR = 1 - 0.0016;
  const i0 = Math.round(t0 * SR), n = Math.floor(dur * SR);
  for (let k = 0; k < n; k++) {
    const i = i0 + k; if (i < 0 || i >= N) continue;
    const t = k / SR;
    let env = smooth(0, att, t) * (1 - smooth(dur - rel, dur, t));
    env *= 0.86 + 0.14 * Math.sin(TAU * 0.17 * t + midi);
    const ph = TAU * f * t;
    const r = (Math.sin(ph * detL) + 0.22 * Math.sin(2 * ph * detL) + 0.06 * Math.sin(3 * ph * detL)) * env * amp;
    const l = (Math.sin(ph * detR) + 0.22 * Math.sin(2 * ph * detR) + 0.06 * Math.sin(3 * ph * detR)) * env * amp;
    const gl = Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
    pad.L[i] += r * gl + 0.18 * l * gr;
    pad.R[i] += l * gr + 0.18 * r * gl;
  }
}
for (let b = 0; b < BAR_N; b++) {
  const ch = CH[BARS[b]], e = ENERGY[b], t = b * BAR;
  const last = b === BAR_N - 1;
  ch.pad.forEach((m, k) => {
    padVoice(t, m, (last ? 0.046 : 0.03) * (0.72 + 0.38 * e), (k - 2) * 0.28, last ? 0.2 : 0.55, last ? 1.4 : 0.9, last ? Math.max(0.8, DUR - t) : BAR + 0.5);
  });
  if (e > 0.8 && !last) padVoice(t, ch.pad[3] + 12, 0.012, 0.3, 0.7, 0.9, BAR + 0.4);
}

/* ------------------------------------------------------------------ bass */
function bassNote(t0, dur, midi, amp) {
  const f = mtof(midi);
  voice(low, t0, dur, 0, (t) => {
    const env = smooth(0, 0.012, t) * Math.exp(-t * 3.2) * (1 - smooth(dur - 0.03, dur, t));
    const ph = TAU * f * t;
    return (Math.sin(ph) + 0.28 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph)) * env * amp;
  });
}
for (let b = 1; b < BAR_N - 1; b++) {
  const ch = CH[BARS[b]], t = b * BAR, e = ENERGY[b];
  if (t < S2 + 0.2) { bassNote(t, 1.7, ch.root, 0.15); continue; }
  const A = 0.2 * e;
  [[0, 0.44, ch.root], [0.9, 0.26, ch.root], [1.2, 0.24, ch.fifth], [1.5, 0.22, ch.root], [2.1, 0.24, b % 2 ? ch.root + 12 : ch.root]].forEach(([dt, d, m]) => { if (t + dt < S8 + 0.3 || t >= S8) bassNote(t + dt, d, m, A); });
}
bassNote(S8, Math.max(0.6, DUR - S8 - 0.5), 38, 0.22);

/* ------------------------------------------------------------------ drums */
function kick(t0, amp) {
  const n = Math.floor(0.36 * SR); const i0 = Math.round(t0 * SR);
  for (let k = 0; k < n; k++) {
    const i = i0 + k; if (i < 0 || i >= N) continue;
    const t = k / SR;
    const ph = TAU * (46 * t + (95 / 36) * (1 - Math.exp(-36 * t)));
    const env = Math.exp(-t * 11.5) * (1 - Math.exp(-t * 700));
    const v = (Math.sin(ph) * env + 0.12 * Math.sin(TAU * 180 * t) * Math.exp(-t * 45)) * amp;
    main.L[i] += v; main.R[i] += v;
  }
}
function hat(t0, amp, pan = 0.16, dec = 90) {
  let prev = 0;
  voice(drums, t0, 0.06, pan, (t) => {
    const x = rnd(); const hp = x - prev * 0.86; prev = x;
    return hp * Math.exp(-t * dec) * (1 - Math.exp(-t * 1800)) * amp;
  });
}
function clap(t0, amp) {
  voice(drums, t0, 0.18, -0.08, (t) => {
    const n = rnd();
    const band = n * Math.sin(TAU * 1750 * t) + 0.6 * n * Math.sin(TAU * 1100 * t);
    const env = Math.exp(-t * 26) * (1 - Math.exp(-t * 1100));
    return band * env * amp + Math.sin(TAU * 185 * t) * Math.exp(-t * 36) * amp * 0.55;
  });
}
for (let b = 0; b < BAR_N; b++) {
  const t = b * BAR, e = ENERGY[b];
  if (t >= S2 - 0.05 && t < DUR - 2.2 && !BREAK(b)) {
    const heavy = t >= REAL0 - 0.05 && e > 0.8;
    kick(t, (heavy ? 0.4 : 0.27) * (0.8 + 0.25 * e));
    if (!(b % 4 === 3)) kick(t + 2 * BEAT, 0.34 * (0.8 + 0.25 * e));
    if (b % 4 === 3) kick(t + 3.5 * BEAT, 0.16);
    for (let s = 0; s < 8; s++) {
      const accent = s % 2 === 1 ? 1 : 0.42;
      hat(t + s * 0.3, (heavy ? 0.05 : 0.032) * accent * (0.7 + 0.45 * e), s % 2 ? 0.24 : -0.16, s % 2 ? 100 : 130);
    }
    if (heavy) { for (let s = 0; s < 4; s++) hat(t + s * 0.6 + 0.45, 0.024 * e, 0.05, 160); clap(t + BEAT, 0.085 * e); clap(t + 3 * BEAT, 0.095 * e); for (let s = 0; s < 16; s++) hat(t + s * 0.15, 0.016 * e * (s % 4 === 2 ? 1.4 : 0.7), s % 2 ? -0.3 : 0.3, 220); }
  }
}
if (S8 + 0.02 < DUR - 0.5) kick(S8 + 0.02, 0.34);

/* ------------------------------------------------------------------ arp */
function pluck(t0, midi, amp, pan, dec = 7.5, dur = 0.75) {
  const f = mtof(midi);
  voice(arp, t0, dur, pan, (t) => {
    const env = (1 - Math.exp(-t * 900)) * Math.exp(-t * dec);
    const ph = TAU * f * t;
    return (Math.sin(ph) + 0.42 * Math.sin(2 * ph) * Math.exp(-t * 14) + 0.16 * Math.sin(3.01 * ph) * Math.exp(-t * 22)) * env * amp;
  });
}
const ARP_VEL = [1, 0.58, 0.82, 0.62, 0.92, 0.58, 0.8, 0.66];
for (let b = 0; b < BAR_N - 1; b++) {
  const t = b * BAR, e = ENERGY[b];
  if (t < S2 + 0.1) continue;
  const ch = CH[BARS[b]];
  const amp = (BREAK(b) ? 0.052 : 0.058) * (0.75 + 0.4 * e);
  for (let s = 0; s < 8; s++) {
    if (BREAK(b) && s % 2 === 1) continue;
    pluck(t + s * 0.3, ch.arp[s], amp * ARP_VEL[s], s % 2 ? 0.42 : -0.42);
  }
}
// final resolve flourishes at CTA
[[0.02, 74], [0.32, 78], [0.62, 81]].forEach(([dt, m], i) => pluck(S8 + dt, m, 0.07 - i * 0.004, i % 2 ? 0.3 : -0.3, 3.5, 1.8));

/* ------------------------------------------------------------------ music-box melody */
function bell(t0, midi, amp, pan, dec = 4.2, dur = 1.6) {
  const f = mtof(midi);
  voice(mel, t0, dur, pan, (t) => {
    const env = (1 - Math.exp(-t * 420)) * Math.exp(-t * dec);
    const ph = TAU * f * t;
    return (Math.sin(ph) + 0.3 * Math.sin(2.0 * ph) * Math.exp(-t * 9) + 0.12 * Math.sin(3.01 * ph) * Math.exp(-t * 16)) * env * amp;
  });
}
for (let b = 0; b < BAR_N - 1; b++) {
  const t = b * BAR, e = ENERGY[b];
  const ch = CH[BARS[b]];
  if (t < S2 + 0.1) { bell(t + 0.3, ch.top[0], 0.04, 0.2, 3.6); bell(t + 1.25, ch.top[2], 0.034, -0.2, 3.6); continue; }
  if (BREAK(b)) { bell(t + 0.3, ch.top[0] + 12, 0.036, 0.25, 3.4); bell(t + 1.3, ch.top[2] + 12, 0.028, -0.25, 3.4); continue; }
  const amp = 0.046 * (0.75 + 0.35 * e);
  ch.top.forEach((m, k) => bell(t + k * 0.6, m, amp * (k === 1 ? 0.8 : 1), k % 2 ? 0.34 : -0.34, 4.4));
}
[[0.0, 86], [0.14, 90], [0.28, 93], [0.5, 98]].forEach(([dt, m], i) => { if (S8 + dt + 0.2 < DUR) bell(S8 + dt, m, 0.05 - i * 0.004, i % 2 ? 0.36 : -0.36, 2.6, 2.6); });

/* ------------------------------------------------------------------ UI touches (synced to scene starts) */
function tick(t0, amp = 0.16, f = 1850) {
  voice(main, t0, 0.05, 0, (t) => (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.5 * t)) * Math.exp(-t * 150) * (1 - Math.exp(-t * 3000)) * amp);
}
function chime(t0, midi, amp, pan, dec = 3.0, dur = 1.8) { bell(t0, midi, amp, pan, dec, dur); }
for (const sc of TL.scenes) {
  if (sc.kind === 'real') {
    const t = sc.start;
    tick(t + 0.02, 0.1);
    chime(t + 0.1, 81, 0.055, -0.18, 3.2); chime(t + 0.24, 86, 0.05, 0.18, 2.8);
  }
}
// gentle confirmation shimmer when the CTA lands
[[0.0, 74], [0.09, 81], [0.18, 86], [0.3, 90], [0.46, 93]].forEach(([dt, m], i) => { if (S8 + dt < DUR - 0.3) chime(S8 + 0.25 + dt, m, 0.05 - i * 0.004, i % 2 ? 0.34 : -0.34, 2.0, 2.6); });

/* ------------------------------------------------------------------ soft noise sweeps at scene changes */
function sweep(t0, dur, amp, dir = 1) {
  let lp = 0, lp2 = 0;
  voice(main, t0, dur, dir * 0.25, (t) => {
    const p = t / dur;
    const n = rnd();
    const cut = 0.04 + 0.5 * p * p;
    lp += cut * (n - lp); lp2 += cut * (lp - lp2);
    const env = Math.pow(Math.sin(Math.PI * clamp(p, 0, 1)), 1.6);
    return (lp - lp2) * env * amp * 3.2;
  });
}
const sceneStarts = TL.scenes.map(s => s.start).filter(t => t > 0.2);
sceneStarts.forEach((t, i) => sweep(Math.max(0.05, t - 0.32), 0.52, i % 3 === 2 ? 0.06 : 0.08, i % 2 ? -1 : 1));

/* ------------------------------------------------------------------ mixdown + ping-pong delays */
function addBus(dst, src, gain = 1) { for (let i = 0; i < N; i++) { dst.L[i] += src.L[i] * gain; dst.R[i] += src.R[i] * gain; } }
addBus(main, pad, 0.95); addBus(main, low, 0.95); addBus(main, drums, 0.8);
const send = bus(); addBus(send, arp, 1); addBus(send, mel, 1.15);
function pingpong(src, delay, fb, wet) {
  const d = Math.round(delay * SR);
  const wl = new Float32Array(N), wr = new Float32Array(N);
  for (let i = d; i < N; i++) {
    wl[i] = src.R[i - d] + fb * wr[i - d];
    wr[i] = src.L[i - d] + fb * wl[i - d];
  }
  for (let i = 0; i < N; i++) { main.L[i] += wl[i] * wet; main.R[i] += wr[i] * wet; }
}
addBus(main, arp, 0.9); addBus(main, mel, 0.95);
pingpong(send, 0.45, 0.36, 0.34);
pingpong(send, 0.30, 0.3, 0.16);

/* ------------------------------------------------------------------ master */
let lpL = 0, lpR = 0;
const outL = new Float32Array(N), outR = new Float32Array(N);
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const a = 0.72;
  lpL += a * (main.L[i] - lpL); lpR += a * (main.R[i] - lpR);
  let g = smooth(0.0, 0.1, t) * (1 - smooth(DUR - 1.05, DUR - 0.12, t));
  if (t < 0.4) g *= 0.55 + 0.45 * smooth(0, 0.4, t);
  const L = Math.tanh(lpL * 1.05) * g, R = Math.tanh(lpR * 1.05) * g;
  outL[i] = L; outR[i] = R;
  const m = Math.max(Math.abs(L), Math.abs(R)); if (m > peak) peak = m;
}
const targetPeak = 0.89;
const gain = targetPeak / (peak || 1);
const bytes = new Uint8Array(44 + N * 4);
const dv = new DataView(bytes.buffer);
const wstr = (o, s) => { for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i); };
wstr(0, 'RIFF'); dv.setUint32(4, 36 + N * 4, true); wstr(8, 'WAVE'); wstr(12, 'fmt ');
dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
dv.setUint32(24, SR, true); dv.setUint32(28, SR * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true);
wstr(36, 'data'); dv.setUint32(40, N * 4, true);
for (let i = 0; i < N; i++) {
  dv.setInt16(44 + i * 4, Math.round(clamp(outL[i] * gain, -1, 1) * 32767), true);
  dv.setInt16(46 + i * 4, Math.round(clamp(outR[i] * gain, -1, 1) * 32767), true);
}
const file = join(outDir, 'audio.wav');
writeFileSync(file, bytes);
console.log('wrote', file, `(${(bytes.length / 1048576).toFixed(2)} MB)`, 'duration', DUR, 'bars', BAR_N, 'peak', peak.toFixed(3), 'prog', BARS.join(' '));
