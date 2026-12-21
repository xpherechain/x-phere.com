/* Footer orbit (12/01 Mello) — the home hero's dual-orbit look and motion around the footer mark, without block data.
   Same drawing as home-orbit.js: a dotted construction ring, the Proof rail with its scale and red anchor ticks turning
   slowly, the Main rail where blocks step in one slot at a time (the newest red, breathing, framed), a beam from the
   entry point to the Proof rail on each step, the plane tilting a little toward the cursor, a rail pulse on mark hover.
   No numbers, labels or tooltips. Cadence: real Mainnet blocks when the site's live feed runs (XP.on('block')),
   otherwise one step a second. Canvas 2D, two layers so the mark sits between the back and front halves.
   Runs only while the footer is on screen; reduced motion → one still frame. */
(function () {
  'use strict';
  var stage = document.getElementById('ftStage');
  var cb = stage && stage.querySelector('.fo-back'), cf = stage && stage.querySelector('.fo-front');
  var markEl = document.getElementById('ftMark');
  if (!stage || !cb || !cf || !cb.getContext) return;
  var gb = cb.getContext('2d'), gf = cf.getContext('2d'), root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var TAU = Math.PI * 2, SLOTS = 36, D = TAU / SLOTS, A_IN = 1.0, KEEP = 30, TICKS = 110, OMEGA = .07, K0 = .42, ROT0 = -.17;

  /* ---------- layout ---------- */
  var W = 1, H = 1, dpr = 1, cx = 0, cy = 0, R1 = 60, R2 = 90, small = false, markS = 60, markY = 0;
  function resize() {
    /* 12/21: layout size, not getBoundingClientRect — the footer reveal (.ft-pre) scales the stage to .9, and measuring
       then baked a smaller ring with the mark pushed up-left until the next window resize */
    W = Math.max(1, stage.offsetWidth); H = Math.max(1, stage.offsetHeight); small = W < 200;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [cb, cf].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    R2 = Math.min((W / 2 - 6) / 1.16, H / (K0 * 2 + .72)); R1 = R2 * .64;   /* the dotted ring (×1.14) + its ticks stay inside */
    cx = W / 2; cy = H * .6;
    markS = R2 * .52; markY = cy - markS * .34;
    if (markEl) { markEl.style.width = markS + 'px'; markEl.style.left = cx + 'px'; markEl.style.top = markY + 'px'; }
    kick();
  }

  /* ---------- state ---------- */
  var blocks = [], ticks = [], beams = [], n = 0, phi = 0, phiT = 0, psi = 0, now = 0;
  var ptr = { x: 0, y: 0, in: false }, markHover = false, railPulse = 0, sp = { k: 0, kv: 0, r: 0, rv: 0 };
  function step(live) {
    n++; phiT = n * D; if (n === 1) phi = phiT;
    blocks.push({ n: n, born: live ? now : -9, ox: 0, oy: 0, vx: 0, vy: 0, glow: 0, s: 1 + ((n * 7) % 5) * .1 });
    if (blocks.length > KEEP + 4) blocks.shift();
    if (live && !reduce) beams.push({ t0: now });
    else ticks.push({ a: A_IN + D * .5 - psi, born: -9 });
    if (ticks.length > TICKS) ticks.shift();
  }
  /* a settled history so the rails start full: blocks behind the entry, anchors spread round the Proof rail */
  for (var i = 0; i < KEEP; i++) step(false);
  for (var j = 0; j < 46; j++) ticks.push({ a: A_IN + D * .5 - j * .23 - (j % 3) * .05, born: -9 });

  /* ---------- palette (the hero's) ---------- */
  var C = {};
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches; }
  function palette() {
    C = isDark()
      ? { rail: 'rgba(255,240,236,.32)', rail2: 'rgba(255,240,236,.17)', pulse: '255,77,99', tick: '255,77,99', blk: '243,238,236', hot: '#ff3d57', hotRGB: '255,61,87', faint: 'rgba(255,240,236,.08)' }
      : { rail: 'rgba(36,20,18,.38)', rail2: 'rgba(36,20,18,.2)', pulse: '187,0,34', tick: '187,0,34', blk: '22,17,16', hot: '#c8001f', hotRGB: '200,0,31', faint: 'rgba(36,20,18,.09)' };
  }

  /* ---------- projection ---------- */
  var rot = ROT0, tiltK = K0, cosR = Math.cos(rot), sinR = Math.sin(rot);
  function P(r, t) { var x = r * Math.cos(t), y = r * Math.sin(t) * tiltK; return [cx + x * cosR - y * sinR, cy + x * sinR + y * cosR]; }
  function front(t) { return Math.sin(t) > 0; }
  function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function railHalf(g, r, isFront, style, w) {
    g.beginPath(); g.ellipse(cx, cy, r, r * tiltK, rot, isFront ? 0 : Math.PI, isFront ? Math.PI : TAU); g.strokeStyle = style; g.lineWidth = w; g.stroke();
  }

  /* ---------- frame ---------- */
  function draw(dt) {
    if (!reduce) {
      now += dt;
      phi += (phiT - phi) * (1 - Math.exp(-dt * 3.2));
      psi += dt * OMEGA;
      var nx = 0, ny = 0;
      if (ptr.in) { nx = Math.max(-1, Math.min(1, (ptr.x - cx) / R2)); ny = Math.max(-1, Math.min(1, (ptr.y - cy) / (R2 * .6))); }
      sp.kv += ((ny * .06) - sp.k) * 38 * dt; sp.kv *= Math.exp(-11 * dt); sp.k += sp.kv * dt;
      sp.rv += ((nx * .045) - sp.r) * 38 * dt; sp.rv *= Math.exp(-11 * dt); sp.r += sp.rv * dt;
      railPulse *= Math.exp(-dt * 1.8);
      if (markHover && railPulse < .05) railPulse = 1;
    } else phi = phiT;
    tiltK = Math.max(.04, K0 + sp.k); rot = ROT0 + sp.r; cosR = Math.cos(rot); sinR = Math.sin(rot);
    [gb, gf].forEach(function (g) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); });

    gb.beginPath(); gb.ellipse(cx, cy, R2 * 1.14, R2 * 1.14 * tiltK, rot, 0, TAU); gb.strokeStyle = C.faint; gb.lineWidth = 1; gb.setLineDash([2, 6]); gb.stroke(); gb.setLineDash([]);
    var pw = railPulse;
    [[gb, false], [gf, true]].forEach(function (L) {
      railHalf(L[0], R2, L[1], C.rail2, 1 + pw * .8);
      railHalf(L[0], R1, L[1], C.rail, 1.3 + pw * .8);
      if (pw > .02) {
        railHalf(L[0], R1 + (R2 - R1) * (1 - pw), L[1], 'rgba(' + C.pulse + ',' + (pw * .55).toFixed(3) + ')', 1.2);
        railHalf(L[0], R1, L[1], 'rgba(' + C.pulse + ',' + (pw * .5).toFixed(3) + ')', 1.6);
      }
    });
    var sc = small ? .6 : 1;
    for (var i = 0; i < 96; i++) {   /* Proof rail scale */
      var a = i / 96 * TAU + psi, g = front(a) ? gf : gb, len = (i % 8 ? 3.5 : 8) * sc, p1 = P(R2, a), p2 = P(R2 + len, a);
      g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.strokeStyle = C.rail2; g.lineWidth = 1; g.stroke();
    }
    for (var k = 0; k < ticks.length; k++) {   /* anchors */
      var tk = ticks[k], ang = tk.a + psi, age = now - tk.born;
      var fade = tk.born < -5 ? .55 : Math.max(.22, 1 - age / 140), flash = tk.born < -5 ? 0 : Math.max(0, 1 - age / .9);
      var gg = front(ang) ? gf : gb, q1 = P(R2 - 6 * sc, ang), q2 = P(R2 + (11 + flash * 7) * sc, ang);
      gg.beginPath(); gg.moveTo(q1[0], q1[1]); gg.lineTo(q2[0], q2[1]);
      gg.strokeStyle = 'rgba(' + C.tick + ',' + (Math.min(1, fade + pw * .3) * (front(ang) ? 1 : .55)).toFixed(3) + ')'; gg.lineWidth = (1.6 + flash) * (small ? .8 : 1); gg.stroke();
    }
    for (var bI = beams.length - 1; bI >= 0; bI--) {   /* beams: Main entry -> Proof anchor */
      var bm = beams[bI], u = (now - bm.t0) / .55;
      if (u >= 1) { ticks.push({ a: A_IN + D * .5 - psi, born: now }); if (ticks.length > TICKS) ticks.shift(); beams.splice(bI, 1); continue; }
      var e = 1 - Math.pow(1 - Math.max(0, u), 3), s0 = P(R1, A_IN + D * .5), s1 = P(R2, A_IN + D * .5);
      var ex = s0[0] + (s1[0] - s0[0]) * e, ey = s0[1] + (s1[1] - s0[1]) * e;
      gf.beginPath(); gf.moveTo(s0[0], s0[1]); gf.lineTo(ex, ey); gf.strokeStyle = 'rgba(' + C.hotRGB + ',.9)'; gf.lineWidth = 1.3; gf.stroke();
      gf.beginPath(); gf.arc(ex, ey, 2.4 * sc + .4, 0, TAU); gf.fillStyle = C.hot; gf.fill();
    }
    var unit = small ? 3.2 : (W < 330 ? 4.6 : 5.6);
    for (var jb = 0; jb < blocks.length; jb++) {   /* blocks */
      var b = blocks[jb], slotK = n - b.n, th = A_IN + D * .5 + (phi - phiT) + slotK * D;
      if (slotK > KEEP) continue;
      var base = P(R1, th), fr = front(th), G = fr ? gf : gb;
      var al = (1 - sstep(KEEP * .55, KEEP, slotK + (phiT - phi) / D)) * (b.born < -5 || reduce ? 1 : sstep(0, .35, now - b.born)) * (fr ? 1 : .5);
      var near = 0, tox = 0, toy = 0;
      if (ptr.in && fine && al > .05) {
        var dx = ptr.x - base[0], dy = ptr.y - base[1], dd = Math.sqrt(dx * dx + dy * dy);
        near = Math.max(0, 1 - dd / 110); near *= near;
        if (dd > .1) { var pull = Math.min(6, dd * .14) * near; tox = dx / dd * pull; toy = dy / dd * pull; }
      }
      if (!reduce) {
        b.vx += (tox - b.ox) * 120 * dt; b.vx *= Math.exp(-14 * dt); b.ox += b.vx * dt;
        b.vy += (toy - b.oy) * 120 * dt; b.vy *= Math.exp(-14 * dt); b.oy += b.vy * dt;
        b.glow += (near - b.glow) * Math.min(1, dt * 10);
      }
      if (al <= .01) continue;
      var x = base[0] + b.ox, y = base[1] + b.oy, sz = unit * b.s, isNew = slotK === 0;
      var breathe = isNew && !reduce ? .5 + .5 * Math.sin(now * 3.9) : 0;
      var pa = P(R1, th - .01), pb = P(R1, th + .01);
      G.save(); G.translate(x, y); G.rotate(Math.atan2(pb[1] - pa[1], pb[0] - pa[0]));
      if (isNew) {
        var hr = sz * (1.1 + breathe * .45);
        G.strokeStyle = 'rgba(' + C.hotRGB + ',' + (.25 + breathe * .4).toFixed(3) + ')'; G.lineWidth = 1; G.strokeRect(-hr, -hr, hr * 2, hr * 2);
      }
      var s2 = sz * (1 + b.glow * .35) * (isNew ? 1.3 : 1);
      if (isNew) { G.fillStyle = C.hot; G.globalAlpha = al; }
      else G.fillStyle = 'rgba(' + C.blk + ',' + Math.min(1, al * (.85 + b.glow * .6)).toFixed(3) + ')';
      G.fillRect(-s2 / 2, -s2 / 2, s2, s2);
      G.restore(); G.globalAlpha = 1;
    }
  }

  /* ---------- loop: only while on screen ---------- */
  var raf = 0, last = 0, onScreen = false;
  function frame(t) {
    raf = 0; var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    draw(dt);
    if (onScreen && !reduce && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (reduce) { draw(0); return; } if (!raf && onScreen) raf = requestAnimationFrame(frame); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) kick(); }, { rootMargin: '80px 0px' }).observe(stage);
  } else { onScreen = true; }
  document.addEventListener('visibilitychange', kick);

  /* ---------- cadence: live blocks when the feed runs, else one a second ---------- */
  var lastLive = 0;
  if (window.XP && typeof window.XP.on === 'function') window.XP.on('block', function () { lastLive = Date.now(); if (onScreen) step(true); });
  setInterval(function () { if (onScreen && !reduce && !document.hidden && Date.now() - lastLive > 3000) step(true); }, 1000);

  /* ---------- pointer ---------- */
  function local(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  stage.addEventListener('pointermove', function (e) {
    var p = local(e); ptr.x = p.x; ptr.y = p.y; ptr.in = true;
    if (e.pointerType === 'touch') return;
    var mh = Math.hypot(p.x - cx, p.y - markY) < markS * .5;
    if (mh && !markHover) railPulse = 1;
    markHover = mh; kick();
  });
  stage.addEventListener('pointerleave', function () { ptr.in = false; markHover = false; kick(); });
  stage.addEventListener('pointerdown', function () { railPulse = 1; kick(); });

  palette();
  new MutationObserver(function () { palette(); kick(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', resize);
  resize();
  if (reduce) draw(0);
})();
