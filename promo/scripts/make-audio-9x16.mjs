// Live Subscriber promo — ORIGINAL procedural soundtrack for the 9:16 cutdown (36.0 s, 15 bars @ 100 BPM).
// Same generator family as scripts/make-audio.mjs (the 16:9 master); everything is synthesized from
// scratch with plain math (sine/noise, no samples, no third-party music, no external assets).
// The 36 s edit re-uses the 16:9 harmony, energy curve and sound palette, re-timed so the final
// D-major resolve lands on the 9:16 end card (33.6–36.0 s). Output: 48 kHz / 16-bit stereo WAV, 36.0 s.
// usage: node scripts/make-audio-9x16.mjs  ->  out/audio-9x16.wav
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'out');
mkdirSync(outDir, { recursive: true });

const SR = 48000;
const DUR = 36.0;
const N = Math.round(SR * DUR);
const TAU = Math.PI * 2;
const BEAT = 0.6;            // 100 BPM
const BAR = BEAT * 4;        // 2.4 s
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// deterministic noise
let seed = 0x5eed1234;
function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) / 4294967296) * 2 - 1; }

const bus = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
const main = bus(), arp = bus(), mel = bus(), pad = bus(), low = bus(), drums = bus();
function put(b, t, v, pan = 0) {
  const i = Math.round(t * SR); if (i < 0 || i >= N) return;
  const a = (clamp(pan, -1, 1) + 1) * Math.PI / 4;
  b.L[i] += v * Math.cos(a) * Math.SQRT2; b.R[i] += v * Math.sin(a) * Math.SQRT2;
}
// add a voice that spans [t0, t0+dur) with generator fn(localTime, i)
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
// 15 bars: 14 full bars + final D hold. Loop D-Bm-G-A, closing G-A-D in the last three bars.
const PROG = ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'G', 'A', 'D'];
const barT = n => n * BAR;
// section energy per bar (0..1.2); defined around the picture edit
const ENERGY = [0.34, 0.46, 0.72, 0.80, 0.92, 0.92, 0.93, 0.93, 0.95, 0.95, 0.95, 0.82, 0.70, 0.88, 0.92];
const KICK_ON = [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0];

/* ------------------------------------------------------------------ pad */
function padVoice(t0, midi, amp, pan, att = 0.55, rel = 0.9, dur = BAR + 0.5) {
  const f = mtof(midi);
  const detL = 1 + 0.0016, detR = 1 - 0.0016;
  const i0 = Math.round(t0 * SR), n = Math.floor(dur * SR);
  for (let k = 0; k < n; k++) {
    const i = i0 + k; if (i < 0 || i >= N) continue;
    const t = k / SR;
    let env = smooth(0, att, t) * (1 - smooth(dur - rel, dur, t));
    env *= 0.86 + 0.14 * Math.sin(TAU * 0.17 * t + midi);       // slow shimmer
    const ph = TAU * f * t;
    const r = (Math.sin(ph * detL) + 0.22 * Math.sin(2 * ph * detL) + 0.06 * Math.sin(3 * ph * detL)) * env * amp;
    const l = (Math.sin(ph * detR) + 0.22 * Math.sin(2 * ph * detR) + 0.06 * Math.sin(3 * ph * detR)) * env * amp;
    const gl = Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
    pad.L[i] += r * gl + 0.18 * l * gr;
    pad.R[i] += l * gr + 0.18 * r * gl;
  }
}
for (let b = 0; b < 15; b++) {
  const ch = CH[PROG[b]];
  const e = ENERGY[b];
  const t = barT(b);
  ch.pad.forEach((m, k) => {
    const pan = (k - 2) * 0.28;
    const amp = (b === 14 ? 0.044 : 0.03) * (0.72 + 0.38 * e);
    padVoice(t, m, amp, pan, b === 14 ? 0.25 : 0.55, b === 14 ? 1.5 : 0.9, b === 14 ? DUR - t : BAR + 0.5);
  });
  if (e > 0.8) padVoice(t, ch.pad[3] + 12, 0.012, 0.3, 0.7, 0.9, BAR + 0.4);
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
for (let b = 2; b < 14; b++) {
  const ch = CH[PROG[b]], t = barT(b), e = ENERGY[b];
  const A = 0.2 * e;
  const pattern = [[0, 0.44, ch.root], [0.9, 0.26, ch.root], [1.2, 0.24, ch.fifth], [1.5, 0.22, ch.root], [2.1, 0.24, b % 2 ? ch.root + 12 : ch.root]];
  pattern.forEach(([dt, d, m]) => bassNote(t + dt, d, m, A));
}
bassNote(barT(14), 1.9, 38, 0.2);

/* ------------------------------------------------------------------ kick / drums */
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
for (let b = 2; b < 14; b++) {
  const t = barT(b), e = ENERGY[b];
  if (KICK_ON[b]) {
    kick(t, 0.4 * (0.8 + 0.25 * e));
    if (b !== 12) kick(t + 2 * BEAT, 0.37 * (0.8 + 0.25 * e));
    if (b % 4 === 3) kick(t + 3.5 * BEAT, 0.17);                      // pickup
  }
  for (let s = 0; s < 8; s++) {
    const accent = s % 2 === 1 ? 1 : 0.42;
    hat(t + s * 0.3, 0.05 * accent * (0.7 + 0.45 * e), s % 2 ? 0.24 : -0.16, s % 2 ? 100 : 130);
  }
  if (b >= 4) for (let s = 0; s < 4; s++) hat(t + s * 0.6 + 0.45, 0.026 * e, 0.05, 160);
  if (b >= 4 && b !== 12) { clap(t + BEAT, 0.085 * e); clap(t + 3 * BEAT, 0.095 * e); }
  if (b >= 9 && b !== 12) for (let s = 0; s < 16; s++) hat(t + s * 0.15, 0.018 * e * (s % 4 === 2 ? 1.4 : 0.7), s % 2 ? -0.3 : 0.3, 220);
}
// soft downbeat when the 9:16 end card lands (31.6 s) and on the final resolve (33.6 s)
kick(31.6, 0.30);
kick(33.6, 0.22);

/* ------------------------------------------------------------------ arp (pluck) */
function pluck(t0, midi, amp, pan, dec = 7.5, dur = 0.75) {
  const f = mtof(midi);
  voice(arp, t0, dur, pan, (t) => {
    const env = (1 - Math.exp(-t * 900)) * Math.exp(-t * dec);
    const ph = TAU * f * t;
    return (Math.sin(ph) + 0.42 * Math.sin(2 * ph) * Math.exp(-t * 14) + 0.16 * Math.sin(3.01 * ph) * Math.exp(-t * 22)) * env * amp;
  });
}
const ARP_VEL = [1, 0.58, 0.82, 0.62, 0.92, 0.58, 0.8, 0.66];
for (let b = 2; b < 14; b++) {
  const ch = CH[PROG[b]], t = barT(b), e = ENERGY[b];
  const amp = (b === 12 ? 0.075 : 0.058) * (0.75 + 0.4 * e);
  for (let s = 0; s < 8; s++) {
    pluck(t + s * 0.3, ch.arp[s], amp * ARP_VEL[s], (s % 2 ? 0.42 : -0.42));
  }
}
pluck(barT(14) + 0.02, 74, 0.07, -0.3, 3.5, 1.6);
pluck(barT(14) + 0.32, 78, 0.065, 0.3, 3.5, 1.6);
pluck(barT(14) + 0.62, 81, 0.058, 0.0, 3.2, 1.5);

/* ------------------------------------------------------------------ music-box melody */
function bell(t0, midi, amp, pan, dec = 4.2, dur = 1.6) {
  const f = mtof(midi);
  voice(mel, t0, dur, pan, (t) => {
    const env = (1 - Math.exp(-t * 420)) * Math.exp(-t * dec);
    const ph = TAU * f * t;
    return (Math.sin(ph) + 0.3 * Math.sin(2.0 * ph) * Math.exp(-t * 9) + 0.12 * Math.sin(3.01 * ph) * Math.exp(-t * 16)) * env * amp;
  });
}
for (let b = 4; b < 14; b++) {
  if (b === 12) {                        // breathing break (boundary cards): only two high, quiet notes
    const ch = CH[PROG[b]];
    bell(barT(b) + 0.3, ch.top[0] + 12, 0.035, 0.25, 3.4); bell(barT(b) + 1.5, ch.top[2] + 12, 0.028, -0.25, 3.4);
    continue;
  }
  const ch = CH[PROG[b]], e = ENERGY[b];
  const amp = 0.048 * (0.75 + 0.35 * e);
  ch.top.forEach((m, k) => bell(barT(b) + k * 0.6, m + (b >= 22 ? 0 : 0), amp * (k === 1 ? 0.8 : 1), k % 2 ? 0.34 : -0.34, 4.4));
}
// final resolve flourish
[[0.0, 88], [0.14, 93], [0.28, 90], [0.46, 86], [0.7, 93]].forEach(([dt, m], i) => bell(barT(14) + dt, m, 0.05 - i * 0.004, i % 2 ? 0.36 : -0.36, 2.6, 2.4));

/* ------------------------------------------------------------------ UI sounds (synced to the timeline) */
function tick(t0, amp = 0.16, f = 1850) {
  voice(main, t0, 0.05, 0, (t) => (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.5 * t)) * Math.exp(-t * 150) * (1 - Math.exp(-t * 3000)) * amp);
}
function chime(t0, midi, amp, pan, dec = 3.0, dur = 1.8) { bell(t0, midi, amp, pan, dec, dur); }
tick(9.42, 0.15);
chime(9.58, 81, 0.075, 0.18, 3.2); chime(9.70, 86, 0.08, -0.18, 2.8); chime(9.92, 93, 0.05, 0.1, 3.2);
tick(12.42, 0.15);
chime(12.62, 78, 0.06, -0.14, 3.4); chime(12.74, 81, 0.06, 0.14, 3.2); chime(12.92, 86, 0.055, 0, 2.8);
tick(17.34, 0.13);
chime(17.48, 81, 0.07, -0.2, 3.0); chime(17.60, 86, 0.07, 0.2, 2.8); chime(17.74, 90, 0.065, 0.02, 2.6); chime(17.96, 93, 0.05, -0.1, 2.8);
tick(20.10, 0.08, 1400);
// final CTA shimmer (31.6 s)
[[0.0, 74], [0.09, 81], [0.18, 86], [0.3, 90], [0.46, 93], [0.72, 98]].forEach(([dt, m], i) => chime(31.6 + dt, m, 0.062 - i * 0.004, i % 2 ? 0.34 : -0.34, 2.0, 3.2));

/* ------------------------------------------------------------------ section sweeps */
function sweep(t0, dur, amp, dir = 1) {
  // soft band-limited noise swell used as a gentle scene-change whoosh
  let lp = 0, lp2 = 0;
  voice(main, t0, dur, dir * 0.25, (t) => {
    const p = t / dur;
    const n = rnd();
    const cut = 0.04 + 0.5 * p * p;         // rising brightness
    lp += cut * (n - lp); lp2 += cut * (lp - lp2);
    const env = Math.pow(Math.sin(Math.PI * clamp(p, 0, 1)), 1.6);
    return (lp - lp2) * env * amp * 3.2;
  });
}
[[3.55, 0.5, 0.085], [6.95, 0.42, 0.075], [11.35, 0.45, 0.07], [15.35, 0.45, 0.07], [18.75, 0.42, 0.07], [21.95, 0.42, 0.07], [26.55, 0.42, 0.065], [31.15, 0.5, 0.085]].forEach(([t, d, a], i) => sweep(t, d, a, i % 2 ? -1 : 1));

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
pingpong(send, 0.30, 0.3, 0.16);       // a shorter tap for a little depth on the plucks

/* ------------------------------------------------------------------ master: gentle tone shaping, fades, peak-safe gain */
// global fade-in / fade-out and a very gentle high-shelf-ish smoothing to avoid harshness
let lpL = 0, lpR = 0;
const outL = new Float32Array(N), outR = new Float32Array(N);
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  // one-pole low-pass at ~14 kHz just to tame digital top end
  const a = 0.72;
  lpL += a * (main.L[i] - lpL); lpR += a * (main.R[i] - lpR);
  let g = smooth(0.0, 0.08, t) * (1 - smooth(34.0, 35.86, t));
  if (t < 0.4) g *= 0.55 + 0.45 * smooth(0, 0.4, t);
  // duck the tail gently under the final shimmer
  const L = Math.tanh(lpL * 1.05) * g, R = Math.tanh(lpR * 1.05) * g;
  outL[i] = L; outR[i] = R;
  const m = Math.max(Math.abs(L), Math.abs(R)); if (m > peak) peak = m;
}
const targetPeak = 0.89;
const gain = targetPeak / (peak || 1);
// write 16-bit PCM WAV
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
const file = join(outDir, 'audio-9x16.wav');
writeFileSync(file, bytes);
console.log('wrote', file, `(${(bytes.length / 1048576).toFixed(1)} MB)`, 'peak before normalize', peak.toFixed(3));
