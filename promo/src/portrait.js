/* Live Subscriber promo · 9:16 cutdown — deterministic timeline (36.0 s).
 * Same rule as the 16:9 master: every animated property is a pure function of t (seconds),
 * so the same seek(t) drives frame-by-frame capture and static previews.
 * Original schematic UI, fictional demo data — not a screen recording. */
(function () {
  'use strict';
  const TOTAL = 36.0;
  // Scene changes are hard cuts on a shared background: inside each [start, end) window the
  // scene is fully opaque. Staggered .r rise/fade animations are pre-rolled so that at the cut
  // the headline is already ~75-100 % formed and the remaining items cascade in — no blank
  // frame and no double-exposed headlines. (Tried both a fade-through scene opacity, which
  // dipped to an empty frame at every cut, and an overlapping cross-fade, which double-exposed
  // full-screen headlines.) Scene 1 gets a longer pre-roll so the hook is on screen at t = 0.
  const PREROLL = 0.52;
  const PREROLL_FIRST = 0.62;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const easeOut = p => 1 - Math.pow(1 - p, 3);

  const scenes = $$('.p-scene').map((el, idx) => ({
    idx,
    el,
    start: parseFloat(el.dataset.start),
    end: parseFloat(el.dataset.end),
    noOut: el.dataset.nofadeout === '1',
    rises: $$('.r[data-at]', el).map(x => ({ el: x, at: parseFloat(x.dataset.at) || 0, dy: x.dataset.dy ? parseFloat(x.dataset.dy) : 26 })),
  }));
  const brand = $('#brand');
  const fill = $('#progressFill');

  // Vertical rhythm: centre each scene's content block in the area below the top bar
  // (deterministic, measured once at boot from layout heights; independent of transforms).
  for (const s of scenes) {
    const wrap = s.el.querySelector('.wrap');
    if (!wrap) continue;
    const h = wrap.offsetHeight;
    const top = Math.max(226, Math.round(168 + (1716 - h) / 2));
    wrap.style.top = top + 'px';
    s.wrapTop = top;
    s.wrapH = h;
  }

  function seek(tRaw) {
    const t = clamp(tRaw, 0, TOTAL);
    for (const s of scenes) {
      const on = t >= s.start && (s.noOut ? true : t < s.end);
      s.el.style.opacity = on ? '1' : '0';
      s.el.style.visibility = on ? 'visible' : 'hidden';
      s.el.style.zIndex = on ? String(10 + s.idx) : '0';
      for (const r of s.rises) {
        const base = s.start - (s.idx === 0 ? PREROLL_FIRST : PREROLL) + r.at;
        const p = easeOut(ramp(t, base, base + 0.42));
        r.el.style.opacity = p.toFixed(4);
        r.el.style.transform = 'translateY(' + ((1 - p) * r.dy).toFixed(2) + 'px)';
      }
    }
    if (brand) brand.style.opacity = ramp(t, 4.02, 4.42).toFixed(4);
    fill.style.width = ((t / TOTAL) * 100).toFixed(3) + '%';
  }

  seek(0);
  window.__promo = { seek, total: TOTAL, scenes: scenes.length };
  window.__ready = true;

  const q = new URLSearchParams(location.search);
  if (q.get('t') !== null) seek(parseFloat(q.get('t')) || 0);
  if (q.get('play') === '1') {
    const t0 = performance.now();
    (function loop() {
      const t = ((performance.now() - t0) / 1000) % TOTAL;
      seek(t);
      requestAnimationFrame(loop);
    })();
  }
})();
