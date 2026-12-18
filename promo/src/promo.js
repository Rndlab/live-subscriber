/* Live Subscriber promo · deterministic timeline.
 * Every animated property is a pure function of t (seconds); the same seek(t) is used
 * for live preview (?play=1), for cover screenshots, and for frame-by-frame capture.
 * All UI shown is an ORIGINAL SCHEMATIC with FICTIONAL demo data — not a screen recording.
 */
(function () {
  'use strict';
  const SUBS = window.PROMO_SUBTITLES || [];
  const TOTAL = 59.5;
  const $ = (s, r) => (r || document).querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const EASE = {
    linear: p => p,
    out: p => 1 - Math.pow(1 - p, 3),
    out5: p => 1 - Math.pow(1 - p, 5),
    inout: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    back: p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
  };
  const tracks = [];
  /* A(selector, frames, ease) — frame = [t, opacity=1, y=0, x=0, scale=1, rotateDeg=0] */
  function A(sel, frames, ease) {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) { console.warn('[promo] missing element for track:', sel); return; }
    tracks.push({
      el,
      ease: typeof ease === 'function' ? ease : (EASE[ease || 'out'] || EASE.out),
      frames: frames.map(f => ({ t: f[0], o: f[1] === undefined ? 1 : f[1], y: f[2] || 0, x: f[3] || 0, s: f[4] === undefined ? 1 : f[4], r: f[5] || 0 })),
    });
  }
  const env = (t, a, b, fi, fo) => {
    fi = fi === undefined ? 0.25 : fi; fo = fo === undefined ? 0.3 : fo;
    if (t <= a || t >= b + fo) return 0;
    return Math.min(clamp((t - a) / fi, 0, 1), clamp((b + fo - t) / fo, 0, 1));
  };

  /* ---------------- timeline ---------------- */
  // S1 · hook 0.0–4.45
  A('#s1', [[0, 1], [4.26, 1], [4.42, 0]]);
  A('#s1Lead', [[0.12, 0, 22], [0.55, 1, 0], [3.95, 1, 0], [4.2, 0, -18]]);
  A('#s1Title', [[0.22, 0, 30], [0.68, 1, 0], [3.95, 1, 0], [4.2, 0, -18]]);
  A('#s1Sub', [[0.55, 0, 24], [0.98, 1, 0], [3.95, 1, 0], [4.2, 0, -18]]);
  A('#s1Stat', [[0.85, 0, 22, 0, 0.94], [1.22, 1, 0, 0, 1], [3.95, 1, 0, 0, 1], [4.2, 0, -18, 0, 1]]);
  A('#s1Foot', [[1.2, 0, 12], [1.5, 1, 0], [3.95, 1, 0], [4.2, 0, -12]]);
  // 4b · 原创通用小鱼 + 非官方注记（钩子内：只读追更的“鱼塘友好”态度；不改变主标题与字幕）
  A('#fishS1', [[1.05, 0, 16, 0, 0.96], [1.45, 1, 0, 0, 1], [3.95, 1, 0, 0, 1], [4.2, 0, -12, 0, 1]]);
  A('#s1Card1', [[0.12, 0, 90, 0, 0.96, -12], [0.58, 1, 0, 0, 1, -4], [4.02, 1, 0, 0, 1, -4], [4.36, 0, 252, -420, 0.22, 0]]);
  A('#s1Card2', [[1.72, 0, 96, 0, 0.96, 13], [2.18, 1, 0, 0, 1, 3], [4.02, 1, 0, 0, 1, 3], [4.36, 0, 32, -550, 0.22, 0]]);
  A('#s1Card3', [[2.58, 0, 96, 0, 0.96, -11], [3.04, 1, 0, 0, 1, -2.2], [4.02, 1, 0, 0, 1, -2.2], [4.36, 0, -188, -430, 0.22, 0]]);

  // S2 · reveal 4.36–8.66
  A('#s2', [[4.36, 0], [4.62, 1], [8.5, 1], [8.66, 0]]);
  A('#s2Icon', [[4.46, 0, 30, 0, 0.5], [4.94, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, 0, 0, 0.92]]);
  A('#s2Orbit1', [[4.4, 0, 0, 0, 0.6], [5.2, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, 0, 0, 0.9]]);
  A('#s2Orbit2', [[4.55, 0, 0, 0, 0.6], [5.35, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, 0, 0, 0.9]]);
  A('#s2Kicker', [[4.78, 0, 18], [5.12, 1, 0], [8.5, 1, 0], [8.66, 0, -10]]);
  A('#s2Wordmark', [[4.62, 0, 44, 0, 0.96], [5.12, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, -14, 0, 1]]);
  A('#s2Tagline', [[5.08, 0, 22], [5.46, 1, 0], [8.5, 1, 0], [8.66, 0, -10]]);
  A('#s2Pills', [[5.28, 0, 20], [5.66, 1, 0], [8.5, 1, 0], [8.66, 0, -8]]);
  // 4b · 揭示段：独立开源 · 非官方 · 非联名（在 pills 下方新增一行，不改动原有 4 枚 pill）
  A('#s2Claim', [[5.55, 0, 18, 0, 0.97], [5.95, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, -8, 0, 1]]);
  A('#s2Chip1', [[5.55, 0, 0, 40, 1], [5.9, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, 0, 24, 1]]);
  A('#s2Chip2', [[5.75, 0, 0, 40, 1], [6.1, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, 0, 24, 1]]);
  A('#s2Chip3', [[5.95, 0, 0, 40, 1], [6.3, 1, 0, 0, 1], [8.5, 1, 0, 0, 1], [8.66, 0, 0, 24, 1]]);

  // S3 · one input 8.5–18.2
  A('#s3', [[8.5, 0], [8.72, 1], [18.02, 1], [18.2, 0]]);
  A('#s3Kicker', [[8.42, 0, 24], [8.82, 1, 0], [17.95, 1, 0], [18.18, 0, -16]]);
  A('#s3Title', [[8.5, 0, 28], [8.95, 1, 0], [17.95, 1, 0], [18.18, 0, -16]]);
  A('#s3Panel', [[8.62, 0, 46], [9.05, 1, 0], [17.95, 1, 0], [18.18, 0, -18]]);
  A('#s3Hint', [[9.3, 0, 10], [9.65, 1, 0], [17.95, 1, 0], [18.18, 0, -10]]);
  A('#searchBtn', [[10.84, 1, 0, 0, 1], [10.88, 1, 0, 0, 0.955], [10.99, 1, 0, 0, 1]]);
  A('#s3Idle', [[9.15, 0, 14], [9.5, 1, 0], [10.8, 1, 0], [11.12, 0, -10]]);
  A('#s3Results', [[11.3, 0, 24], [11.68, 1, 0], [13.98, 1, 0], [14.2, 0, -22]]);
  A('#s3Results .cand1', [[11.42, 0, 22], [11.8, 1, 0], [13.98, 1, 0], [14.2, 0, -16]]);
  A('#s3Results .cand2', [[11.52, 0, 22], [11.9, 1, 0], [13.98, 1, 0], [14.2, 0, -16]]);
  A('#s3Results .results-foot', [[11.66, 0, 14], [12.0, 1, 0], [13.98, 1, 0], [14.2, 0, -12]]);
  A('#s3Rules', [[13.98, 0, 26], [14.32, 1, 0], [17.95, 1, 0], [18.18, 0, -16]]);
  A('#ruleRow', [[14.08, 0, 20], [14.44, 1, 0], [17.95, 1, 0], [18.18, 0, -10]]);
  A('#s3Rules .kw-row', [[14.2, 0, 16], [14.55, 1, 0], [17.95, 1, 0], [18.18, 0, -8]]);
  A('#dynRow', [[14.32, 0, 18], [14.68, 1, 0], [17.95, 1, 0], [18.18, 0, -8]]);
  A('#s3Rules .rule-note', [[14.5, 0, 12], [14.85, 1, 0], [17.95, 1, 0], [18.18, 0, -6]]);
  A('#ring1', [[10.84, 0, 385, 1654, 0.35], [10.87, 1, 385, 1654, 0.55], [11.36, 0, 385, 1654, 2.1]], 'linear');
  A('#ring2', [[12.41, 0, 565, 1680, 0.35], [12.44, 1, 565, 1680, 0.55], [12.93, 0, 565, 1680, 2.1]], 'linear');

  // S4 · sync & backfill 18.15–25.48
  A('#s4', [[18.15, 0], [18.36, 1], [25.3, 1], [25.48, 0]]);
  A('#s4 .kicker', [[18.12, 0, 24], [18.5, 1, 0], [25.3, 1, 0], [25.46, 0, -14]]);
  A('#s4 .h1', [[18.18, 0, 28], [18.58, 1, 0], [25.3, 1, 0], [25.46, 0, -14]]);
  A('#s4Sub', [[18.3, 0, 44], [18.72, 1, 0], [25.3, 1, 0], [25.46, 0, -14]]);
  A('.s4-feed', [[18.36, 0, 44], [18.8, 1, 0], [25.3, 1, 0], [25.46, 0, -14]]);
  A('#s4Empty', [[18.65, 0, 12], [19.0, 1, 0], [19.5, 1, 0], [19.82, 0, -10]]);
  A('#s4Feed1', [[20.15, 0, 30], [20.55, 1, 0], [25.3, 1, 0], [25.46, 0, -8]]);
  A('#s4Feed2', [[20.62, 0, 30], [21.0, 1, 0], [25.3, 1, 0], [25.46, 0, -8]]);
  A('#s4Feed3', [[21.05, 0, 30], [21.45, 1, 0], [25.3, 1, 0], [25.46, 0, -8]]);
  A('#s4Extra', [[23.0, 0, 16], [23.4, 1, 0], [25.3, 1, 0], [25.46, 0, -8]]);
  A('#syncStatus', [[19.28, 0, 8], [19.5, 1, 0], [23.25, 1, 0], [23.52, 0, -6]]);
  A('#ring3', [[19.29, 0, 429, 270, 0.35], [19.32, 1, 429, 270, 0.55], [19.81, 0, 429, 270, 2.1]], 'linear');

  // S5 · subtitle summary 25.48–35.12
  A('#s5', [[25.48, 0], [25.7, 1], [34.95, 1], [35.12, 0]]);
  A('#s5 .kicker', [[25.42, 0, 24], [25.8, 1, 0], [34.95, 1, 0], [35.1, 0, -14]]);
  A('#s5 .h1', [[25.48, 0, 28], [25.86, 1, 0], [34.95, 1, 0], [35.1, 0, -14]]);
  A('#s5Chips', [[25.8, 0, 16], [26.2, 1, 0], [34.95, 1, 0], [35.1, 0, -8]]);
  A('#s5Panel', [[25.72, 0, 46], [26.12, 1, 0], [34.95, 1, 0], [35.1, 0, -14]]);
  A('#vcBody', [[28.3, 0, 14], [28.64, 1, 0], [34.95, 1, 0], [35.1, 0, -8]]);
  // 4b · 摘要段右上角：鱼塘友好 · 只读追更（不遮挡标题/事实胶囊/面板；S6 无字幕对比段不出现）
  A('#fishS5', [[26.35, 0, 18, 0, 0.96], [26.8, 1, 0, 0, 1], [34.95, 1, 0, 0, 1], [35.1, 0, -10, 0, 1]]);

  // S6 · title brief 34.98–42.04
  A('#s6', [[34.98, 0], [35.2, 1], [41.86, 1], [42.04, 0]]);
  A('#s6 .kicker', [[34.92, 0, 24], [35.3, 1, 0], [41.86, 1, 0], [42.0, 0, -14]]);
  A('#s6 .h1', [[34.98, 0, 28], [35.36, 1, 0], [41.86, 1, 0], [42.0, 0, -14]]);
  A('#s6HeadL', [[35.2, 0, 14], [35.55, 1, 0], [41.86, 1, 0], [42.0, 0, -8]]);
  A('#s6HeadR', [[35.45, 0, 14], [35.8, 1, 0], [41.86, 1, 0], [42.0, 0, -8]]);
  A('#s6Left', [[35.3, 0, 34], [35.68, 1, 0], [41.86, 1, 0], [42.0, 0, -10]]);
  A('#s6Right', [[35.55, 0, 34], [35.95, 1, 0], [41.86, 1, 0], [42.0, 0, -10]]);
  A('#s6Right .s6r-hint', [[36.05, 0, 14], [36.4, 1, 0], [41.86, 1, 0], [42.0, 0, -6]]);
  A('#s6Brief', [[37.3, 0, 26, 0, 0.97], [37.72, 1, 0, 0, 1], [41.86, 1, 0, 0, 1], [42.0, 0, -8, 0, 1]]);
  A('#s6Right .s6r-compare', [[39.85, 0, 14], [40.2, 1, 0], [41.86, 1, 0], [42.0, 0, -6]]);
  A('#s6Right .s6r-last', [[40.1, 0, 12], [40.45, 1, 0], [41.86, 1, 0], [42.0, 0, -6]]);

  // S7 · export & aggregate 41.9–47.36
  A('#s7', [[41.9, 0], [42.12, 1], [47.18, 1], [47.36, 0]]);
  A('#s7 .kicker', [[41.86, 0, 24], [42.24, 1, 0], [47.18, 1, 0], [47.34, 0, -14]]);
  A('#s7 .h1', [[41.92, 0, 28], [42.3, 1, 0], [47.18, 1, 0], [47.34, 0, -14]]);
  A('#s7Export', [[42.05, 0, 40], [42.45, 1, 0], [47.18, 1, 0], [47.34, 0, -12]]);
  A('#s7Agg', [[42.15, 0, 40], [42.55, 1, 0], [47.18, 1, 0], [47.34, 0, -12]]);
  A('#fileCard', [[42.86, 1, 0, 0, 1], [42.98, 1, 0, 0, 1.03], [43.16, 1, 0, 0, 1]]);
  A('#aggWeek', [[42.2, 1, 0], [44.98, 1, 0], [45.18, 0, -10]]);
  A('#aggMonth', [[45.02, 0, 10], [45.24, 1, 0], [47.18, 1, 0], [47.34, 0, -8]]);
  A('#toast7', [[42.86, 0, 16], [43.02, 1, 0], [44.05, 1, 0], [44.32, 0, -10]]);
  A('#ring4', [[42.74, 0, 698, 328, 0.35], [42.77, 1, 698, 328, 0.55], [43.26, 0, 698, 328, 2.1]], 'linear');

  // S8 · in-DSH notice, tools, storage 47.1–52.5
  A('#s8', [[47.1, 0], [47.32, 1], [52.34, 1], [52.5, 0]]);
  A('#s8 .kicker', [[47.04, 0, 24], [47.42, 1, 0], [52.34, 1, 0], [52.48, 0, -14]]);
  A('#s8 .h1', [[47.1, 0, 28], [47.48, 1, 0], [52.34, 1, 0], [52.48, 0, -14]]);
  A('.s8-left', [[47.22, 0, 36], [47.62, 1, 0], [52.34, 1, 0], [52.48, 0, -12]]);
  A('#s8Notes', [[47.5, 0, 20], [47.9, 1, 0], [52.34, 1, 0], [52.48, 0, -10]]);
  A('#dockPill', [[47.75, 0, 14, 0, 0.97], [48.1, 1, 0, 0, 1], [52.34, 1, 0, 0, 1], [52.48, 0, 0, 0, 0.98]]);
  A('#toolsCard', [[48.0, 0, 32], [48.4, 1, 0], [52.34, 1, 0], [52.48, 0, -10]]);
  A('#storageCard', [[48.3, 0, 32], [48.7, 1, 0], [52.34, 1, 0], [52.48, 0, -10]]);

  // S9 · boundaries + CTA 52.42–59.5
  A('#s9', [[52.42, 0], [52.64, 1], [59.45, 1]]);
  A('#s9a', [[52.45, 1, 0, 0, 1], [55.56, 1, 0, 0, 1], [55.7, 0, -16, 0, 0.985]]);
  A('#s9a .kicker', [[52.4, 0, 24], [52.78, 1, 0], [55.5, 1, 0], [55.68, 0, -14]]);
  A('#s9a .h1', [[52.46, 0, 28], [52.84, 1, 0], [55.5, 1, 0], [55.68, 0, -14]]);
  const bcards = ['#bcard1', '#bcard2', '#bcard3', '#bcard4', '#bcard5', '#bcard6'];
  bcards.forEach((sel, i) => {
    const t0 = 52.9 + i * 0.12;
    A(sel, [[t0, 0, 26, 0, 0.97], [t0 + 0.38, 1, 0, 0, 1], [55.56, 1, 0, 0, 1]]);
  });
  A('#s9b', [[55.6, 0, 14, 0, 1], [55.9, 1, 0, 0, 1], [59.45, 1, 0, 0, 1]]);
  A('#s9b .cta-top', [[55.62, 0, 34, 0, 0.92], [56.02, 1, 0, 0, 1], [59.45, 1, 0, 0, 1]]);
  A('#s9b .cta-tag', [[55.8, 0, 22], [56.16, 1, 0], [59.45, 1, 0]]);
  A('#repoCard', [[55.92, 0, 36, 0, 0.96], [56.32, 1, 0, 0, 1], [59.45, 1, 0, 0, 1]]);
  A('#s9b .cta-chips', [[56.24, 0, 20], [56.6, 1, 0], [59.45, 1, 0]]);
  A('#s9b .cta-foot', [[56.42, 0, 14], [56.78, 1, 0], [59.45, 1, 0]]);
  // 4b · 片尾法律/来源注记（与 cta-chips 同步淡入，保持到最后一帧 59.45）
  A('#ctaLegal', [[56.24, 0, 10], [56.5, 1, 0], [59.45, 1, 0]]);

  // brand lockup (hidden during hook, then persistent)
  A('#brand', [[4.38, 0, -10], [4.8, 1, 0], [59.45, 1, 0]]);

  // global cursor: S3 search/subscribe, S4 sync, S7 export
  const CUR = [
    [8.3, 0, 660, 1360, 1],
    [8.42, 1, 660, 1360, 1],
    [9.95, 1, 660, 1360, 1],
    [10.6, 1, 381, 1650, 1],
    [10.86, 1, 381, 1650, 1],
    [10.9, 1, 381, 1650, 0.9],
    [10.96, 1, 381, 1650, 1],
    [12.2, 1, 561, 1676, 1],
    [12.44, 1, 561, 1676, 1],
    [12.48, 1, 561, 1676, 0.9],
    [12.54, 1, 561, 1676, 1],
    [12.76, 1, 561, 1676, 1],
    [13.24, 1, 700, 1260, 1],
    [13.95, 1, 700, 1260, 1],
    [14.14, 0, 700, 1260, 1],
    [18.42, 0, 660, 1000, 1],
    [18.52, 1, 660, 1000, 1],
    [19.12, 1, 426, 266, 1],
    [19.32, 1, 426, 266, 1],
    [19.36, 1, 426, 266, 0.9],
    [19.42, 1, 426, 266, 1],
    [20.1, 1, 426, 266, 1],
    [20.52, 0, 426, 266, 1],
    [42.25, 0, 800, 1000, 1],
    [42.35, 1, 800, 1000, 1],
    [42.6, 1, 695, 324, 1],
    [42.76, 1, 695, 324, 1],
    [42.8, 1, 695, 324, 0.9],
    [42.86, 1, 695, 324, 1],
    [43.32, 1, 695, 324, 1],
    [43.72, 0, 695, 324, 1],
  ];
  const curEl = $('#cursor7'); if (curEl) { $('#stage').appendChild(curEl); }
  A('#cursor7', CUR, 'inout');

  /* ---------------- static wiring ---------------- */
  // ticker
  const tickerTrack = $('#tickerTrack');
  const tickerItems = [
    { kind: '开播', color: '#FF9CB8', text: '星野记录簿：周五夜谈' },
    { kind: '新视频', color: '#7FE7FF', text: '星野记录簿 发布了《周五夜谈》' },
    { kind: '新动态', color: '#FFD08A', text: '星野记录簿 发布了图文动态' },
  ];
  if (tickerTrack) {
    const one = tickerItems.map(it => `<span class="tk"><i class="tk-dot" style="background:${it.color};box-shadow:0 0 8px ${it.color}"></i><b style="color:${it.color}">${it.kind}</b><em>｜</em>${it.text}</span>`).join('');
    tickerTrack.innerHTML = one + one + one;
  }
  let tickerHalf = 1300;
  function measureTicker() { if (tickerTrack) tickerHalf = Math.max(200, tickerTrack.scrollWidth / 3); }

  const el = {
    ctxText: $('#ctxText'), sub: $('#subtitle'), subText: $('#subText'), progress: $('#progressFill'),
    b1: $('.b1'), b2: $('.b2'), b3: $('.b3'),
    typeText: $('#typeText'), typePh: $('#typePh'), caret: $('#typeCaret'),
    searchSpin: $('#searchSpin'), searchBtnText: $('#searchBtnText'), results: $('#s3Results'),
    dynRow: $('#dynRow'), syncSpin: $('#syncSpin'), syncBtnText: $('#syncBtnText'), syncFill: $('#syncFill'),
    syncText: $('#syncText'), bfGlow: $('#bfGlow'), s5Panel: $('#s5Panel'), vcDone: $('#vcDone'),
    s6Brief: $('#s6Brief'), exportBtn: $('#exportBtn'), exportBtnText: $('#exportBtnText'), dlIco: $('.dl-ico'), aggFoot: $('#aggFoot'),
    fileCard: $('#fileCard'), tabWeek: $('#tabWeek'), tabMonth: $('#tabMonth'),
    fishHook: $('#fishS1 img'), fishS2: $('#s2Claim img'), fishPond: $('#fishS5 .fish-sticker img'),
  };
  let lastCtx = '', lastType = '', lastSearch = '', lastSub = '', lastSync = '', lastDone = '', lastExport = '', lastVc = '', lastTab = '';

  function setText(node, key, val) {
    const cache = setText.cache || (setText.cache = {});
    if (cache[key] !== val) { cache[key] = val; if (node) node.textContent = val; }
  }

  /* ---------------- seek ---------------- */
  function seek(t) {
    t = clamp(t, 0, TOTAL);
    // background drift
    if (el.b1) el.b1.style.transform = `translate(${(Math.sin(t * 0.33) * 44).toFixed(1)}px,${(Math.cos(t * 0.27) * 30).toFixed(1)}px)`;
    if (el.b2) el.b2.style.transform = `translate(${(Math.cos(t * 0.29) * 40).toFixed(1)}px,${(Math.sin(t * 0.24) * 34).toFixed(1)}px)`;
    if (el.b3) el.b3.style.transform = `translate(${(Math.sin(t * 0.22 + 1.3) * 36).toFixed(1)}px,${(Math.cos(t * 0.31 + 0.6) * 26).toFixed(1)}px)`;

    // opacity / transform tracks
    for (let i = 0; i < tracks.length; i++) {
      const tr = tracks[i], fr = tr.frames, elm = tr.el;
      let a = fr[0], b = fr[0];
      if (t <= fr[0].t) { a = b = fr[0]; }
      else if (t >= fr[fr.length - 1].t) { a = b = fr[fr.length - 1]; }
      else {
        for (let j = 0; j < fr.length - 1; j++) {
          if (t >= fr[j].t && t <= fr[j + 1].t) { a = fr[j]; b = fr[j + 1]; break; }
        }
      }
      const p = (a === b) ? 1 : tr.ease(clamp((t - a.t) / (b.t - a.t), 0, 1));
      elm.style.opacity = lerp(a.o, b.o, p).toFixed(3);
      const tx = lerp(a.x, b.x, p), ty = lerp(a.y, b.y, p), sc = lerp(a.s, b.s, p), ro = lerp(a.r, b.r, p);
      elm.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) rotate(${ro.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    }

    // 4b · 小鱼轻摆（确定性函数；只作用于鱼图 <img> 本身，不与其容器的轨道 transform 冲突）
    {
      const swim = (img, ph, amp) => {
        if (!img) return;
        const y = Math.sin(t * 2.6 + ph) * amp;
        const r = Math.sin(t * 2.1 + ph * 1.7) * 2.2;
        img.style.transform = `translateY(${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg)`;
      };
      swim(el.fishHook, 0.3, 3.2);
      swim(el.fishS2, 1.1, 1.6);
      swim(el.fishPond, 0.7, 3.0);
    }

    // context pill (top-right disclaimer)
    {
      let ctx;
      if (t < 4.4) ctx = '原创示意动画 · 时长为演示数据';
      else if (t < 8.6) ctx = '0.3.8-demo · 开源 demo · MIT';
      else if (t < 52.6) ctx = '界面示意 · 非实际录屏 · 演示数据 · 以 0.3.8-demo 实际界面为准';
      else ctx = '0.3.8-demo · 开源 MIT · 尚未发布 npm';
      setText(el.ctxText, 'ctx', ctx);
    }

    // subtitles
    {
      let cur = '', op = 0;
      for (let i = 0; i < SUBS.length; i++) {
        const s = SUBS[i];
        if (t >= s.start - 0.001 && t <= s.end + 0.001) {
          const a = clamp((t - s.start) / 0.12, 0, 1);
          const b = clamp((s.end - t) / 0.1, 0, 1);
          op = Math.min(a, b); cur = s.text; break;
        }
      }
      el.sub.style.opacity = op.toFixed(3);
      if (cur) setText(el.subText, 'sub', cur);
    }
    if (el.progress) el.progress.style.width = ((t / TOTAL) * 100).toFixed(3) + '%';

    /* --- S3 states --- */
    {
      const full = '星野记录簿';
      const n = t < 8.95 ? 0 : Math.min(full.length, Math.floor((t - 8.95) / 0.16) + 1);
      setText(el.typeText, 'type', full.slice(0, n));
      if (el.typePh) el.typePh.style.opacity = (t > 8.68 && n === 0) ? '1' : '0';
      let caret = 0;
      if (t > 8.68 && t < 10.88) caret = (t >= 8.95 && t < 9.9) ? 1 : (((t * 2.0) % 1) < 0.62 ? 1 : 0.12);
      if (el.caret) el.caret.style.opacity = String(caret);

      const searching = t >= 10.85 && t < 11.35;
      if (el.searchSpin) el.searchSpin.classList.toggle('on', searching);
      setText(el.searchBtnText, 'search', searching ? '正在搜索…' : '搜索 UP 主');

      const subscribed = t >= 12.42;
      if (el.results) el.results.classList.toggle('subscribed', subscribed);

      // highlight the dynamics row while the caption explains it
      const k = env(t, 16.2, 17.75, 0.25, 0.3);
      if (el.dynRow) {
        if (k > 0.001) {
          const pulse = 0.55 + 0.45 * Math.sin((t - 16.2) * 6.5);
          el.dynRow.style.boxShadow = `0 0 0 3px rgba(56,214,255,${(0.6 * k).toFixed(3)}), 0 0 36px rgba(56,214,255,${(0.42 * pulse * k).toFixed(3)})`;
          el.dynRow.style.borderColor = `rgba(56,214,255,${(0.6 * k).toFixed(3)})`;
        } else {
          el.dynRow.style.boxShadow = 'none';
          el.dynRow.style.borderColor = '';
        }
      }
    }

    /* --- S4 states --- */
    {
      const syncing = t >= 19.3 && t < 22.0;
      if (el.syncSpin) el.syncSpin.classList.toggle('on', syncing);
      setText(el.syncBtnText, 'sync', syncing ? '同步中…' : '立即追新');
      const prog = clamp((t - 19.36) / 2.56, 0, 1);
      if (el.syncFill) el.syncFill.style.width = (prog * 100).toFixed(2) + '%';
      let st;
      if (t < 19.5) st = '准备同步…';
      else if (t < 20.8) st = '正在检查普通投稿与回放合集 / 列表…';
      else if (t < 21.98) st = '正在整理新收录的投稿、回放与动态…';
      else st = '同步完成 · 新收录 3 条（演示数据）';
      setText(el.syncText, 'syncText', st);
      // backfill glow
      const e2 = env(t, 22.88, 25.0, 0.28, 0.32);
      if (el.bfGlow) el.bfGlow.style.opacity = e2 > 0 ? (e2 * (0.66 + 0.34 * Math.sin((t - 22.88) * 6.3))).toFixed(3) : '0';
    }

    /* --- S5 states --- */
    {
      const loading = t < 28.35;
      if (el.s5Panel) el.s5Panel.classList.toggle('loading', loading);
      const html = loading ? '<i>◌</i> 正在总结…' : '<i>✓</i> 已总结';
      if (html !== lastVc) { lastVc = html; if (el.vcDone) { el.vcDone.innerHTML = html; el.vcDone.classList.toggle('is-loading', loading); } }
    }

    /* --- S6 brief glow --- */
    {
      const k = env(t, 37.25, 41.75, 0.35, 0.3);
      if (el.s6Brief) {
        if (k > 0.001) {
          const pulse = 0.6 + 0.4 * Math.sin((t - 37.25) * 5.8);
          const glow = (0.28 + 0.16 * pulse) * k;
          el.s6Brief.style.boxShadow = `0 0 0 ${(4 + 2 * pulse).toFixed(1)}px rgba(56,214,255,${(0.10 * k).toFixed(3)}), 0 18px 56px rgba(0,150,230,${glow.toFixed(3)})`;
        } else {
          el.s6Brief.style.boxShadow = '';
        }
      }
    }

    /* --- S7 states --- */
    {
      const done = t >= 42.75;
      if (el.exportBtn) el.exportBtn.classList.toggle('done', done);
      setText(el.exportBtnText, 'export', done ? '已导出 Markdown' : '导出当天 Markdown');
      if (el.dlIco) setText(el.dlIco, 'dl', done ? '✓' : '↓');
      const k = env(t, 42.84, 43.8, 0.1, 0.35);
      if (el.fileCard) el.fileCard.style.boxShadow = k > 0.001 ? `0 0 0 ${(2 + 2 * k).toFixed(1)}px rgba(66,221,168,${(0.5 * k).toFixed(3)}), 0 18px 54px rgba(0,0,0,.45)` : '';
      const month = t >= 45.05;
      if (el.tabWeek) el.tabWeek.classList.toggle('on', !month);
      if (el.tabMonth) el.tabMonth.classList.toggle('on', month);
      // while the export toast floats over the right panel's footnote, fade the footnote so nothing sits under the toast
      if (el.aggFoot) el.aggFoot.style.opacity = (1 - env(t, 42.88, 44.12, 0.14, 0.2)).toFixed(3);
    }

    /* --- S8 ticker --- */
    if (tickerTrack) {
      const dt = Math.max(0, t - 47.42);
      const x = -((dt * 96) % tickerHalf);
      tickerTrack.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    measureTicker();
    seek(0);
    window.__promo = { seek, total: TOTAL, tracks: tracks.length };
    window.__ready = true;
    const q = new URLSearchParams(location.search);
    if (q.get('play') === '1') {
      const t0 = performance.now();
      (function loop() {
        const t = ((performance.now() - t0) / 1000) % TOTAL;
        seek(t);
        requestAnimationFrame(loop);
      })();
    } else if (q.get('cover')) {
      seek(parseFloat(q.get('cover')) || 0);
    } else if (q.get('t')) {
      seek(parseFloat(q.get('t')) || 0);
    }
  }
  if (document.fonts && document.fonts.ready) {
    Promise.all([document.fonts.ready, ...Array.from(document.images).map(im => im.decode ? im.decode().catch(() => {}) : Promise.resolve())]).then(() => setTimeout(boot, 60));
  } else {
    window.addEventListener('load', boot);
  }
})();
