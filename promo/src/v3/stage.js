/* Live Subscriber v3 stage controller.
 * Deterministic: window.__seek(t) renders the exact film state at time t seconds.
 * Animation scenes: S1 (pain point), S2 (brand), S7 quote (fallback), S8 (CTA).
 * Real scenes: data-driven from window.__V3_TL__ (timeline.js generated from timeline.json);
 *   screen frames come from out/v3/screens/<shot>/f_XXXXX.jpg (extracted from real recordings).
 */
(function () {
  'use strict';
  const TL = window.__V3_TL__;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ramp = (t, t0, d) => clamp((t - t0) / d, 0, 1);
  const eout = x => 1 - Math.pow(1 - x, 3);
  const anims = TL.scenes.filter(s => s.kind === 'anim');
  const reals = TL.scenes.filter(s => s.kind === 'real');
  const animById = id => anims.find(s => s.id === id);
  const el = { real: $('real'), title: $('rTitle'), card: $('rCard'), img: $('rImg'), sub: $('rSub'), fade: $('fade'), badge: $('badge') };
  const SC = window.__V3_SCREENS__ || {};
  const ripple = $('rRipple');
  const masksBox = $('rMasks');
  let maskEls = [];
  let lastImgKey = '';
  let lastSceneId = '';

  // opacity of an animation scene (crossfades with neighbours; last scene is faded by #fade)
  function animOpacity(t, sc, isFirst, isLast) {
    const a = isFirst ? ramp(t, 0, 0.42) : ramp(t, sc.start - 0.14, 0.32);
    const b = isLast ? 1 : 1 - ramp(t, sc.end - 0.24, 0.38);
    return clamp(a, 0, 1) * clamp(b, 0, 1);
  }

  function animS1(t) {
    let a = eout(ramp(t, 0.12, 0.52));
    let l1 = $('s1L1'); l1.style.opacity = a; l1.style.transform = `translateY(${(1 - a) * 36}px)`;
    a = eout(ramp(t, 0.30, 0.52));
    let l2 = $('s1L2'); l2.style.opacity = a; l2.style.transform = `translateY(${(1 - a) * 36}px)`;
    a = eout(ramp(t, 0.74, 0.50));
    let sub = $('s1Sub'); sub.style.opacity = a; sub.style.transform = `translateY(${(1 - a) * 18}px)`;
    const sc = animById('s1');
    a = eout(ramp(t, 0.34, 0.72));
    let art = $('s1Art');
    art.style.opacity = a;
    art.style.transform = `translate(${(1 - a) * 74}px, ${Math.sin((t - (sc ? sc.start : 0)) * 1.35 + 0.5) * 8}px) scale(${0.955 + 0.045 * a})`;
  }

  function animS2(t) {
    const sc = animById('s2'); const u = t - sc.start;
    let a = eout(ramp(u, 0.06, 0.50));
    let brand = $('s2Brand'); brand.style.opacity = a; brand.style.transform = `translateY(${(1 - a) * 26}px) scale(${0.965 + 0.035 * a})`;
    a = ramp(u, 0.34, 0.44);
    let bar = $('s2Bar'); bar.style.opacity = a; bar.style.transform = `scaleX(${0.2 + 0.8 * eout(a)})`;
    a = eout(ramp(u, 0.42, 0.52));
    let tag = $('s2Tag'); tag.style.opacity = a; tag.style.transform = `translateY(${(1 - a) * 18}px)`;
    a = eout(ramp(u, 0.16, 0.64));
    let art = $('s2Art');
    art.style.opacity = a;
    art.style.transform = `translate(${(1 - a) * 46}px, ${Math.sin(t * 1.2 + 1.0) * 7}px)`;
  }

  function animS7(t) {
    const sc = animById('s7quote'); const u = t - sc.start;
    let a = eout(ramp(u, 0.06, 0.48));
    let l1 = $('s7L1'); l1.style.opacity = a; l1.style.transform = `translateY(${(1 - a) * 34}px)`;
    a = eout(ramp(u, 0.22, 0.48));
    let l2 = $('s7L2'); l2.style.opacity = a; l2.style.transform = `translateY(${(1 - a) * 34}px)`;
    a = eout(ramp(u, 0.58, 0.48));
    let sub = $('s7Sub'); sub.style.opacity = a; sub.style.transform = `translateY(${(1 - a) * 16}px)`;
    a = eout(ramp(u, 0.24, 0.68));
    let art = $('s7Art');
    art.style.opacity = a;
    art.style.transform = `translate(${(1 - a) * 62}px, ${Math.sin(t * 1.3 + 0.3) * 8}px) scale(${0.96 + 0.04 * a})`;
  }

  function animS8(t) {
    const sc = animById('s8'); const u = t - sc.start;
    let a = eout(ramp(u, 0.06, 0.46));
    let brand = $('s8Brand'); brand.style.opacity = a; brand.style.transform = `translateY(${(1 - a) * 20}px)`;
    a = eout(ramp(u, 0.22, 0.50));
    let cta = $('s8Cta'); cta.style.opacity = a; cta.style.transform = `translateY(${(1 - a) * 28}px) scale(${0.972 + 0.028 * a})`;
    a = eout(ramp(u, 0.48, 0.42));
    let inst = $('s8Install'); inst.style.opacity = a; inst.style.transform = `translateY(${(1 - a) * 16}px)`;
    a = eout(ramp(u, 0.62, 0.42));
    let line = $('s8Line'); line.style.opacity = a; line.style.transform = `translateY(${(1 - a) * 14}px)`;
    a = eout(ramp(u, 0.82, 0.46));
    let notes = $('s8Notes'); notes.style.opacity = a; notes.style.transform = `translateY(${(1 - a) * 14}px)`;
    a = eout(ramp(u, 1.05, 0.45));
    let foot = $('s8Foot'); foot.style.opacity = a; foot.style.transform = `translateY(${(1 - a) * 10}px)`;
    a = eout(ramp(u, 0.14, 0.72));
    let art = $('s8Art');
    art.style.opacity = a;
    art.style.transform = `translate(${(1 - a) * 54}px, ${Math.sin(t * 1.15 + 0.2) * 7}px)`;
    // subtle CTA pulse on the amber border glow
    const pulse = 0.5 + 0.5 * Math.sin((u - 0.7) * 2.2);
    cta.style.boxShadow = `0 18px 48px rgba(0,0,0,.38), inset 0 1px 0 rgba(255,236,200,.28), 0 0 ${18 + pulse * 14}px rgba(255,196,107,${0.10 + pulse * 0.10})`;
  }
  const animators = { s1: animS1, s2: animS2, s7quote: animS7, s8: animS8 };

  async function setReal(t) {
    if (!reals.length) return;
    let sc = reals.find(s => t >= s.start && t < s.end);
    if (!sc && t < reals[0].start && t >= reals[0].start - 0.24) sc = reals[0];
    if (!sc) return;
    if (lastSceneId !== sc.id) {
      lastSceneId = sc.id;
      el.title.innerHTML = sc.titleHtml || '';
      el.title.style.fontSize = (sc.titleSize || 96) + 'px';
      el.sub.textContent = '';
      el.sub.style.opacity = '0';
      lastImgKey = '';
      // rebuild white-out redaction patches (native full-window coords -> card coords via the crop)
      masksBox.innerHTML = '';
      maskEls = [];
      const m0 = SC[sc.shot] || {};
      if (m0.crop) {
        const [cx0, cy0, cw0] = m0.crop; const k0 = 1560 / cw0;
        for (const m of (sc.masks || [])) {
          const d = document.createElement('div'); d.className = 'r-mask';
          d.style.left = ((m[0] - cx0) * k0).toFixed(1) + 'px';
          d.style.top = ((m[1] - cy0) * k0).toFixed(1) + 'px';
          d.style.width = (m[2] * k0).toFixed(1) + 'px';
          d.style.height = (m[3] * k0).toFixed(1) + 'px';
          // optional local-time window [m4, m5] (seconds relative to the scene start)
          const aa = m[4] === undefined ? -1 : m[4], bb = m[5] === undefined ? 1e9 : m[5];
          d.style.display = 'none';
          maskEls.push({ el: d, a: aa, b: bb });
          masksBox.appendChild(d);
        }
      }
    }
    const u = t - sc.start;
    const tin = eout(ramp(u, 0.02, 0.32));
    el.title.style.opacity = String(tin);
    el.title.style.transform = `translateY(${(1 - tin) * 16}px)`;
    // subtitle: at most one visible; short fades
    let best = '', bo = 0;
    for (const s of (sc.subs || [])) {
      const [a, b, txt] = s;
      const o = Math.min(ramp(u, a, 0.16), 1 - ramp(u, b - 0.14, 0.14));
      if (o > bo) { bo = o; best = txt; }
    }
    if (best) el.sub.textContent = best;
    el.sub.style.opacity = String(clamp(bo, 0, 1));
    // real screen frames
    const fps = TL.fps || 30;
    const count = sc.count || 0;
    if (count > 0) {
      const idx = clamp((sc.offset || 0) + Math.floor((t - sc.start) * fps + 1e-6), 0, count - 1);
      const key = sc.shot + ':' + idx;
      if (key !== lastImgKey) {
        lastImgKey = key;
        const im = el.img;
        const nextSrc = (sc.dir || ('../../out/v3/screens/' + sc.shot)) + '/f_' + String(idx).padStart(5, '0') + '.jpg';
        // Wait for the frame file to actually load (load/error, with a safety timeout).
        // Avoids depending on requestAnimationFrame, which headless pages may throttle.
        const loaded = new Promise(res => {
          let done = false; const fin = () => { if (!done) { done = true; res(); } };
          im.addEventListener('load', fin, { once: true });
          im.addEventListener('error', fin, { once: true });
          setTimeout(fin, 1800);
        });
        im.src = nextSrc;
        await loaded;
      }
      const meta = SC[sc.shot] || {};
      const naturalH = Math.round(1560 * (meta.h || 0) / (meta.w || 1));
      const p = clamp((t - sc.start) / Math.max(0.001, sc.end - sc.start), 0, 1);
      let pan;
      if (Array.isArray(sc.panKeys) && sc.panKeys.length) {
        const ks = sc.panKeys;
        if (u <= ks[0][0]) pan = ks[0][1];
        else if (u >= ks[ks.length - 1][0]) pan = ks[ks.length - 1][1];
        else {
          pan = ks[ks.length - 1][1];
          for (let ki = 0; ki < ks.length - 1; ki++) {
            if (u >= ks[ki][0] && u <= ks[ki + 1][0]) {
              const q = (u - ks[ki][0]) / Math.max(1e-6, ks[ki + 1][0] - ks[ki][0]);
              const e = q * q * (3 - 2 * q);
              pan = ks[ki][1] + (ks[ki + 1][1] - ks[ki][1]) * e;
              break;
            }
          }
        }
      } else {
        pan = (sc.panFrom || 0) + ((sc.panTo || 0) - (sc.panFrom || 0)) * p;
      }
      const imgH = sc.imgH || naturalH || 730;
      const cardH = sc.cardH || imgH;
      el.img.style.height = imgH + 'px';
      el.card.style.height = cardH + 'px';
      el.card.style.top = ((sc.cardTop === undefined ? 206 : sc.cardTop)) + 'px';
      el.img.style.transform = `translateY(${pan.toFixed(2)}px)`;
      masksBox.style.transform = `translateY(${pan.toFixed(2)}px)`;
      for (const it of maskEls) it.el.style.display = (u >= it.a && u <= it.b) ? 'block' : 'none';
      // click ripples: [tRelative, nativeX, nativeY] in the original full-window frame; mapped through the crop
      if (ripple) {
        let act = null;
        for (const c of (sc.clicks || [])) { const age = u - c[0]; if (age >= 0 && age < 0.62) act = { age, c }; }
        if (act && meta.crop) {
          const [cx, cy, cw] = meta.crop; const k = 1560 / cw;
          const dx = (act.c[1] - cx) * k, dy = (act.c[2] - cy) * k + pan;
          const q = act.age / 0.62;
          ripple.style.left = dx.toFixed(1) + 'px';
          ripple.style.top = dy.toFixed(1) + 'px';
          ripple.style.opacity = String((1 - q) * 0.95);
          ripple.style.transform = `scale(${(0.35 + 0.95 * q).toFixed(3)})`;
        } else {
          ripple.style.opacity = '0';
        }
      }
    }
  }

  window.__seek = async function (t) {
    t = clamp(t, 0, TL.duration);
    // animation scenes
    for (const sc of anims) {
      const node = $(sc.id); if (!node) continue;
      const idx = anims.indexOf(sc);
      const isFirst = idx === 0, isLast = idx === anims.length - 1;
      node.style.opacity = String(animOpacity(t, sc, isFirst, isLast));
    }
    // real section opacity: fade in at first real start; fade out at last real end
    if (reals.length) {
      const a = ramp(t, reals[0].start - 0.14, 0.32);
      const b = 1 - ramp(t, reals[reals.length - 1].end - 0.24, 0.38);
      el.real.style.opacity = String(clamp(a, 0, 1) * clamp(b, 0, 1));
    } else {
      el.real.style.opacity = '0';
    }
    // animation element states
    for (const sc of anims) {
      const fn = animators[sc.id];
      if (fn) fn(t);
    }
    await setReal(t);
    // global black fades: opening 0.42s, closing 0.62s
    const fo = Math.max(1 - ramp(t, 0, 0.42), ramp(t, TL.duration - 0.62, 0.62));
    el.fade.style.opacity = String(clamp(fo, 0, 1));
    el.badge.style.opacity = String(clamp(ramp(t, 0.25, 0.4), 0, 1));
    await Promise.race([
      new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
      new Promise(r => setTimeout(r, 90)),
    ]);
  };

  window.__v3 = { total: TL.duration, fps: TL.fps, scenes: TL.scenes.length };
  // signal ready after images are decoded (fonts are system fonts)
  Promise.all(Array.from(document.images).map(i => i.decode().catch(() => {}))).then(() => {
    window.__ready = true;
  });
})();
