/* Live Subscriber v4 stage controller.
 * Deterministic: window.__seek(t) renders the exact film state at time t seconds.
 * Animation scenes: S1 (pain point), S2 (promise), S8 (CTA).
 * Real scenes: data-driven from window.__V4_TL__ (timeline.js generated from timeline.json);
 *   screen frames come from out/v4/screens/<shot>/f_XXXXX.jpg (extracted from real v4 recordings).
 * Each real scene has `tracks` [{ shot, at, offset?, pan? }] to cut between close-up takes.
 */
(function () {
  'use strict';
  const TL = window.__V4_TL__;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ramp = (t, t0, d) => clamp((t - t0) / d, 0, 1);
  const eout = x => 1 - Math.pow(1 - x, 3);
  const anims = TL.scenes.filter(s => s.kind === 'anim');
  const reals = TL.scenes.filter(s => s.kind === 'real');
  const animById = id => anims.find(s => s.id === id);
  const el = { real: $('real'), kicker: $('rKicker'), title: $('rTitle'), meta: $('rMeta'), submeta: $('rSubmeta'), card: $('rCard'), img: $('rImg'), sub: $('rSub'), fade: $('fade'), tag: $('rTag') };
  const SC = window.__V4_SCREENS__ || {};
  const ripple = $('rRipple');
  const masksBox = $('rMasks');
  const pills = { s1: $('s1Pill'), s2: $('s2Pill'), s8: $('s8Pill') };
  let maskEls = [];
  let lastImgKey = '';
  let lastShotKey = '';
  let lastSceneId = '';
  const pad5 = n => String(n).padStart(5, '0');

  // ---------- decorative "timeline flood" for S1 (deterministic) ----------
  (function buildFlood() {
    const box = $('flood'); if (!box) return;
    let seed = 20261219;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let r = 0; r < 8; r++) {
      const row = document.createElement('div'); row.className = 'tl-row';
      row.style.top = (86 + r * 116) + 'px';
      const widths = [230, 150, 300, 120, 200, 260, 140, 180, 320, 130, 240, 170, 210, 280];
      for (let i = 0; i < 18; i++) {
        const c = document.createElement('div'); c.className = 'tl-chip' + ((i + r) % 3 === 0 ? ' b' : '') + ((r === 3 || r === 5) && i === 5 ? ' warm' : '');
        c.style.width = widths[Math.floor(rnd() * widths.length)] + 'px';
        if (rnd() < 0.25) c.style.height = '28px';
        row.appendChild(c);
      }
      box.appendChild(row);
    }
  })();

  function animOpacity(t, sc, isFirst, isLast) {
    const a = isFirst ? ramp(t, 0, 0.42) : ramp(t, sc.start - 0.14, 0.32);
    const b = isLast ? 1 : 1 - ramp(t, sc.end - 0.24, 0.38);
    return clamp(a, 0, 1) * clamp(b, 0, 1);
  }

  function setSubPill(node, subs, u) {
    if (!node) return;
    let best = '', bo = 0;
    for (const s of (subs || [])) {
      const [a, b, txt] = s;
      const o = Math.min(ramp(u, a, 0.16), 1 - ramp(u, b - 0.14, 0.14));
      if (o > bo) { bo = o; best = txt; }
    }
    if (best) node.textContent = best;
    node.style.opacity = String(clamp(bo, 0, 1));
  }

  // ---------- S1: pain point, two beats ----------
  function animS1(t) {
    const sc = animById('s1'); const u = t - sc.start;
    const oA = ramp(u, 0.05, 0.34) * (1 - ramp(u, 2.78, 0.26));
    const oB = ramp(u, 3.10, 0.34);
    const A = $('s1A'), B = $('s1B');
    A.style.opacity = String(oA);
    B.style.opacity = String(oB);
    A.style.transform = `translateY(${(1 - eout(ramp(u, 0.05, 0.5))) * 30}px)`;
    B.style.transform = `translateY(${(1 - eout(ramp(u, 3.10, 0.5))) * 30}px)`;
    $('s1AL1').style.opacity = String(eout(ramp(u, 0.10, 0.46)));
    $('s1AL2').style.opacity = String(eout(ramp(u, 0.24, 0.46)));
    $('s1BL1').style.opacity = String(eout(ramp(u, 3.16, 0.46)));
    $('s1BL2').style.opacity = String(eout(ramp(u, 3.30, 0.46)));
    const sub = $('s1Sub');
    // "刷了半天…" rides with beat A, then fades out as the plugin explanation enters (no 4-layer stack)
    const so = eout(ramp(u, 0.84, 0.46)) * (1 - ramp(u, 2.62, 0.24));
    sub.style.opacity = String(so);
    sub.style.transform = `translateY(${(1 - eout(ramp(u, 0.84, 0.5))) * 16}px)`;
    // v4.1 plugin identity: badge from the very start, explanation under the pain point
    let a = eout(ramp(u, 0.04, 0.34));
    const badge = $('s1Badge'); badge.style.opacity = String(a); badge.style.transform = `translateY(${(1 - a) * 12}px)`;
    a = eout(ramp(u, 2.45, 0.46));
    const ex = $('s1Explain'); ex.style.opacity = String(a); ex.style.transform = `translateY(${(1 - a) * 18}px)`;
    a = eout(ramp(u, 0.30, 0.72));
    const art = $('s1Art');
    art.style.opacity = String(a);
    art.style.transform = `translate(${(1 - a) * 74}px, ${Math.sin(t * 1.35 + 0.5) * 8}px) scale(${0.955 + 0.045 * a})`;
    // flood drift (leftwards; rows move at different speeds)
    const rows = document.querySelectorAll('#flood .tl-row');
    rows.forEach((row, i) => { const sp = 26 + i * 7; row.style.transform = `translateX(${(-140 - sp * u).toFixed(1)}px)`; row.style.opacity = (0.48 + (i % 3) * 0.12).toFixed(2); });
  }

  // ---------- S2: brand + promise ----------
  function animS2(t) {
    const sc = animById('s2'); const u = t - sc.start;
    let a = eout(ramp(u, 0.02, 0.30));
    const brand = $('s2Brand'); brand.style.opacity = String(a); brand.style.transform = `translateY(${(1 - a) * 24}px) scale(${0.965 + 0.035 * a})`;
    a = ramp(u, 0.10, 0.32);
    const bar = $('s2Bar'); bar.style.opacity = String(a); bar.style.transform = `scaleX(${0.2 + 0.8 * eout(a)})`;
    $('s2L1').style.opacity = String(eout(ramp(u, 0.12, 0.38)));
    $('s2L1').style.transform = `translateY(${(1 - eout(ramp(u, 0.12, 0.42))) * 28}px)`;
    $('s2L2').style.opacity = String(eout(ramp(u, 0.22, 0.42)));
    $('s2L2').style.transform = `translateY(${(1 - eout(ramp(u, 0.22, 0.46))) * 28}px)`;
    a = eout(ramp(u, 0.26, 0.36));
    const tag = $('s2Tag'); tag.style.opacity = String(a); tag.style.transform = `translateY(${(1 - a) * 18}px)`;
    // v4.1 plugin identity: same badge position as S1 + explanation under the tagline
    a = eout(ramp(u, 0.02, 0.26));
    const badge = $('s2Badge'); badge.style.opacity = String(a); badge.style.transform = `translateY(${(1 - a) * 12}px)`;
    a = eout(ramp(u, 0.20, 0.48));
    const ex = $('s2Explain'); ex.style.opacity = String(a); ex.style.transform = `translateY(${(1 - a) * 18}px)`;
    a = eout(ramp(u, 0.06, 0.44));
    const art = $('s2Art');
    art.style.opacity = String(a);
    art.style.transform = `translate(${(1 - a) * 46}px, ${Math.sin(t * 1.2 + 1.0) * 7}px)`;
  }

  // ---------- S8: ending CTA ----------
  function animS8(t) {
    const sc = animById('s8'); const u = t - sc.start;
    let a = eout(ramp(u, 0.06, 0.44));
    const brand = $('s8Brand'); brand.style.opacity = String(a); brand.style.transform = `translateY(${(1 - a) * 18}px)`;
    $('s8L1').style.opacity = String(eout(ramp(u, 0.14, 0.44)));
    $('s8L1').style.transform = `translateY(${(1 - eout(ramp(u, 0.14, 0.48))) * 30}px)`;
    $('s8L2').style.opacity = String(eout(ramp(u, 0.28, 0.44)));
    $('s8L2').style.transform = `translateY(${(1 - eout(ramp(u, 0.28, 0.48))) * 30}px)`;
    a = eout(ramp(u, 0.46, 0.44));
    const cta = $('s8Cta'); cta.style.opacity = String(a); cta.style.transform = `translateY(${(1 - a) * 26}px) scale(${0.972 + 0.028 * a})`;
    a = eout(ramp(u, 0.70, 0.42));
    const inst = $('s8Install'); inst.style.opacity = String(a); inst.style.transform = `translateY(${(1 - a) * 16}px)`;
    a = eout(ramp(u, 0.88, 0.42));
    const line = $('s8Line'); line.style.opacity = String(a); line.style.transform = `translateY(${(1 - a) * 14}px)`;
    a = eout(ramp(u, 1.06, 0.44));
    const foot = $('s8Foot'); foot.style.opacity = String(a); foot.style.transform = `translateY(${(1 - a) * 10}px)`;
    a = eout(ramp(u, 0.12, 0.70));
    const art = $('s8Art');
    art.style.opacity = String(a);
    art.style.transform = `translate(${(1 - a) * 54}px, ${Math.sin(t * 1.15 + 0.2) * 7}px)`;
    const pulse = 0.5 + 0.5 * Math.sin((u - 0.6) * 2.2);
    cta.style.boxShadow = `0 18px 48px rgba(0,0,0,.38), inset 0 1px 0 rgba(255,236,200,.28), 0 0 ${18 + pulse * 14}px rgba(255,196,107,${0.10 + pulse * 0.10})`;
  }
  const animators = { s1: animS1, s2: animS2, s8: animS8 };

  // ---------- real close-up scenes ----------
  function buildMasks(sc, shot, meta, cardW) {
    masksBox.innerHTML = ''; maskEls = [];
    const crop = meta.crop; if (!crop) return;
    const k = cardW / crop[2];
    for (const m of ((sc.masks && sc.masks[shot]) || [])) {
      const d = document.createElement('div'); d.className = 'r-mask';
      d.style.left = ((m[0] - crop[0]) * k).toFixed(1) + 'px';
      d.style.top = ((m[1] - crop[1]) * k).toFixed(1) + 'px';
      d.style.width = (m[2] * k).toFixed(1) + 'px';
      d.style.height = (m[3] * k).toFixed(1) + 'px';
      d.style.background = m[6] || '#ffffff';
      d.style.display = 'none';
      maskEls.push({ el: d, a: m[4] === undefined ? -1 : m[4], b: m[5] === undefined ? 1e9 : m[5] });
      masksBox.appendChild(d);
    }
  }

  async function setReal(t) {
    if (!reals.length) return;
    let sc = reals.find(s => t >= s.start && t < s.end);
    if (!sc && t < reals[0].start && t >= reals[0].start - 0.24) sc = reals[0];
    if (!sc) return;
    const u = t - sc.start;
    if (lastSceneId !== sc.id) {
      lastSceneId = sc.id;
      lastShotKey = ''; lastImgKey = '';
      el.kicker.textContent = sc.kicker || '';
      el.title.innerHTML = sc.titleHtml || '';
      el.title.style.fontSize = (sc.titleSize || 90) + 'px';
      el.meta.textContent = sc.meta || '';
      el.submeta.textContent = sc.submeta || '';
      const c = Object.assign({ left: 810, top: 86, w: 960, h: 840 }, sc.card || {});
      el.card.style.left = c.left + 'px'; el.card.style.top = c.top + 'px';
      el.card.style.width = c.w + 'px'; el.card.style.height = c.h + 'px';
      el.img.style.width = c.w + 'px';
      masksBox.innerHTML = ''; maskEls = [];
    }
    const c = Object.assign({ left: 810, top: 86, w: 960, h: 840 }, sc.card || {});
    // entrance animations for annotations
    const tin = eout(ramp(u, 0.02, 0.30));
    el.title.style.opacity = String(tin); el.title.style.transform = `translateY(${(1 - tin) * 16}px)`;
    const kin = eout(ramp(u, 0.0, 0.26));
    el.kicker.style.opacity = String(kin); el.kicker.style.transform = `translateY(${(1 - kin) * 10}px)`;
    const min_ = eout(ramp(u, 0.22, 0.32));
    el.meta.style.opacity = String(min_);
    const smin = eout(ramp(u, 0.36, 0.34));
    el.submeta.style.opacity = String(smin);
    const cardIn = eout(ramp(u, 0.0, 0.34));
    el.card.style.opacity = String(cardIn);
    el.card.style.transform = `translateY(${(1 - cardIn) * 18}px)`;
    // subtitle
    let best = '', bo = 0;
    for (const s of (sc.subs || [])) { const [a, b, txt] = s; const o = Math.min(ramp(u, a, 0.16), 1 - ramp(u, b - 0.14, 0.14)); if (o > bo) { bo = o; best = txt; } }
    if (best) el.sub.textContent = best;
    el.sub.style.opacity = String(clamp(bo, 0, 1));
    // active track (last track whose `at` <= u)
    let tr = sc.tracks[0];
    for (const k of sc.tracks) { if (u >= k.at - 1e-6) tr = k; }
    const shot = tr.shot; const meta = SC[shot] || {};
    // per-track card override (e.g. S7 install flow: wide header button / tall dialog / small badge)
    const tc = Object.assign({}, c, tr.card || {});
    el.card.style.left = tc.left + 'px';
    el.card.style.top = tc.top + 'px';
    el.card.style.width = tc.w + 'px';
    el.card.style.borderRadius = (tr.radius || sc.radius || 26) + 'px';
    el.img.style.width = tc.w + 'px';
    const cardW = tc.w;
    const shotKey = shot + ':' + cardW;
    const fps = TL.fps || 30;
    const count = meta.count || 0;
    if (!count) return;
    if (el.tag) { const tg = tr.tag || sc.tag || ''; el.tag.textContent = tg; el.tag.style.opacity = tg ? '1' : '0'; }
    el.card.style.height = ((tr.h !== undefined ? tr.h : c.h)) + 'px';
    const idx = clamp(Math.floor((u - tr.at) * fps + 1e-6) + (tr.offset || 0), 0, count - 1);
    const key = shot + ':' + idx;
    if (lastShotKey !== shotKey) {
      lastShotKey = shotKey;
      buildMasks(sc, shot, meta, cardW);
    }
    if (key !== lastImgKey) {
      lastImgKey = key;
      const im = el.img;
      const nextSrc = (sc.dir || '../../out/v4/screens/') + shot + '/f_' + pad5(idx) + '.jpg';
      const loaded = new Promise(res => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; im.addEventListener('load', fin, { once: true }); im.addEventListener('error', fin, { once: true }); setTimeout(fin, 1600); });
      im.src = nextSrc;
      await loaded;
    }
    const naturalH = Math.round(cardW * (meta.h || 0) / (meta.w || 1));
    // vertical pan inside the tall card (px, in displayed coords) — static per track or keyed to scene-local time
    let pan = tr.pan || 0;
    if (Array.isArray(tr.panKeys) && tr.panKeys.length) {
      const ks = tr.panKeys;
      if (u <= ks[0][0]) pan = ks[0][1];
      else if (u >= ks[ks.length - 1][0]) pan = ks[ks.length - 1][1];
      else {
        for (let ki = 0; ki < ks.length - 1; ki++) {
          if (u >= ks[ki][0] && u <= ks[ki + 1][0]) {
            const q = (u - ks[ki][0]) / Math.max(1e-6, ks[ki + 1][0] - ks[ki][0]);
            const e = q * q * (3 - 2 * q);
            pan = ks[ki][1] + (ks[ki + 1][1] - ks[ki][1]) * e; break;
          }
        }
      }
    }
    el.img.style.height = naturalH + 'px';
    el.img.style.transform = `translateY(${(-pan).toFixed(2)}px)`;
    masksBox.style.transform = `translateY(${(-pan).toFixed(2)}px)`;
    for (const it of maskEls) it.el.style.display = (u >= it.a && u <= it.b) ? 'block' : 'none';
    // click ripples: { shot: [[sceneU, nativeX, nativeY], ...] }
    if (ripple) {
      let act = null;
      for (const cc of ((sc.clicks && sc.clicks[shot]) || [])) { const age = u - cc[0]; if (age >= 0 && age < 0.66) act = { age, cc }; }
      if (act && meta.crop) {
        const k = cardW / meta.crop[2];
        const dx = (act.cc[1] - meta.crop[0]) * k, dy = (act.cc[2] - meta.crop[1]) * k - pan;
        const q = act.age / 0.66;
        ripple.style.left = dx.toFixed(1) + 'px'; ripple.style.top = dy.toFixed(1) + 'px';
        ripple.style.opacity = String((1 - q) * 0.95);
        ripple.style.transform = `scale(${(0.35 + 0.95 * q).toFixed(3)})`;
      } else { ripple.style.opacity = '0'; }
    }
  }

  window.__seek = async function (t) {
    t = clamp(t, 0, TL.duration);
    for (const sc of anims) {
      const node = $(sc.id); if (!node) continue;
      const idx = anims.indexOf(sc);
      node.style.opacity = String(animOpacity(t, sc, idx === 0, idx === anims.length - 1));
      const u = t - sc.start;
      if (pills[sc.id]) setSubPill(pills[sc.id], sc.subs, u);
    }
    if (reals.length) {
      const a = ramp(t, reals[0].start - 0.14, 0.32);
      const b = 1 - ramp(t, reals[reals.length - 1].end - 0.24, 0.38);
      el.real.style.opacity = String(clamp(a, 0, 1) * clamp(b, 0, 1));
    } else { el.real.style.opacity = '0'; }
    for (const sc of anims) { const fn = animators[sc.id]; if (fn) fn(t); }
    await setReal(t);
    const fo = Math.max(1 - ramp(t, 0, 0.42), ramp(t, TL.duration - 0.62, 0.62));
    el.fade.style.opacity = String(clamp(fo, 0, 1));
    await Promise.race([
      new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
      new Promise(r => setTimeout(r, 90)),
    ]);
  };

  window.__v4 = { total: TL.duration, fps: TL.fps, scenes: TL.scenes.length };
  // decode user illustration before boot (all other imagery is CSS/canvas-free)
  const artImgs = Array.from(document.querySelectorAll('.art img'));
  Promise.all(artImgs.map(i => i.decode().catch(() => {}))).then(() => { window.__ready = true; });
})();
