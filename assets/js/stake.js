/* stake.html — page motion and the live vault flow.
   · Vault flow (#vfCv): drawn here (not block-stream.js) so it uses the page's red-family tokens; the official XP Union Vault mark
     sits at the split (CSS). Every real Mainnet block (core.js 'block' / 'blockdata', fetched because the stage has [data-xp-blocks])
     sends one pulse along the input and through both bands; band widths are exactly 60 / 40. Hover/tap: the shared opaque tooltip
     shows the newest block (number, UTC time, transactions) — real data only.
   · Live figures: block / council icon beats (set A) on real events; the mechanism rail fills; the reward split wipes in.
   · Reveal safety net: a fast scroll or anchor jump can skip IntersectionObserver entirely; sweep() reveals anything already
     above the trigger line (word reveals, GSAP rise-ins, page states, icons), on scroll and on a short interval until done.
   Reduced motion: static flow (no pulses), everything shown at once. */
(function () {
  'use strict';
  var XP = window.XP || {}, reduce = XP.reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function group(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ==================== vault flow ==================== */
  var stage = $('#vfStage'), cv = $('#vfCv'), tip = $('#vfTip');
  var C = {}, pulses = [], last = null, byNum = {}, vis = true, running = false, ctx = null, W = 0, Hh = 0, dpr = 1;
  function rgb(v) {
    v = (v || '').trim();
    if (v[0] === '#') { var h = v.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    var m = v.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2]] : [128, 128, 128];
  }
  function tokens() {
    var cs = getComputedStyle(document.documentElement);
    C = { ink: rgb(cs.getPropertyValue('--tx')), tx3: rgb(cs.getPropertyValue('--tx-3')), acc: rgb(cs.getPropertyValue('--accent')),
      live: rgb(cs.getPropertyValue('--live')), light: document.documentElement.getAttribute('data-theme') === 'light' };
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
  function eio(x) { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function size() {
    if (!cv) return; var r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; Hh = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); measure(); place(); draw(performance.now());
  }
  /* 11/27: the 60% / 40%+ labels get their own column right of the ribbon ends (measured), so no ribbon runs under text */
  var labS = $('.vf-s'), labB = $('.vf-b'), marks = $$('.vf-mark'), labW = 0;
  function measure() { labW = Math.max(labS ? labS.offsetWidth : 0, labB ? labB.offsetWidth : 0); }
  function place() {
    if (!stage || !labS || !labB || !W) return;
    var g = geo(), lx = Math.round(g.ex + 12);
    var hS = labS.offsetHeight, hB = labB.offsetHeight;
    var tS = Math.max(0, Math.round((g.S[2] + g.S[3]) / 2 - hS / 2)), tB = Math.round((g.B[2] + g.B[3]) / 2 - hB / 2);
    tB = Math.min(Hh - hB, Math.max(tS + hS + 6, tB));
    labS.style.cssText = 'left:' + lx + 'px;top:' + tS + 'px;bottom:auto';
    labB.style.cssText = 'left:' + lx + 'px;top:' + tB + 'px;bottom:auto';
    marks.forEach(function (m) { m.style.left = g.vx + 'px'; });
    stage.classList.add('placed');
  }
  function geo() {
    var cy = Hh * .56, x0 = Math.max(18, W * .05), vx = W * (W < 480 ? .36 : .42), gap = W < 480 ? 24 : 30, ex = W - (labW ? labW + 14 : Math.max(14, W * .035));
    var T = Math.min(50, Hh * .22), tS = T * .6, tB = T * .4, yS = Hh * .27, yB = Hh * .86, x1 = vx + gap, mx = (x1 + ex) / 2, top = cy - T / 2;
    return { cy: cy, x0: x0, vx: vx, gap: gap, ex: ex, x1: x1, mx: mx, S: [top, top + tS, yS - tS / 2, yS + tS / 2], B: [top + tS, top + T, yB - tB / 2, yB + tB / 2] };
  }
  function ribbon(g, q) {
    ctx.beginPath(); ctx.moveTo(g.x1, q[0]); ctx.bezierCurveTo(g.mx, q[0], g.mx, q[2], g.ex, q[2]); ctx.lineTo(g.ex, q[3]);
    ctx.bezierCurveTo(g.mx, q[3], g.mx, q[1], g.x1, q[1]); ctx.closePath();
  }
  function draw(t) {
    if (!ctx) return; ctx.clearRect(0, 0, W, Hh); var g = geo();
    var gs = ctx.createLinearGradient(g.x1, 0, g.ex, 0); gs.addColorStop(0, rgba(C.ink, C.light ? .1 : .1)); gs.addColorStop(1, rgba(C.ink, C.light ? .2 : .17));
    ribbon(g, g.S); ctx.fillStyle = gs; ctx.fill();
    var gb = ctx.createLinearGradient(g.x1, 0, g.ex, 0); gb.addColorStop(0, rgba(C.acc, C.light ? .3 : .34)); gb.addColorStop(1, rgba(C.acc, .06));
    ribbon(g, g.B); ctx.fillStyle = gb; ctx.fill();
    ctx.fillStyle = rgba(C.ink, .5); ctx.fillRect(g.ex, g.S[2], 1.5, g.S[3] - g.S[2]);
    ctx.fillStyle = rgba(C.acc, .7); ctx.fillRect(g.ex, g.B[2], 1.5, g.B[3] - g.B[2]);
    ctx.strokeStyle = rgba(C.tx3, .5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(g.x0, g.cy + .5); ctx.lineTo(g.vx - g.gap, g.cy + .5); ctx.stroke();
    ctx.fillStyle = rgba(C.tx3, .8); ctx.beginPath(); ctx.arc(g.x0, g.cy + .5, 2.5, 0, Math.PI * 2); ctx.fill();
    var busy = false;
    pulses = pulses.filter(function (p) { return (t - p) / 1000 < 2.6; });
    pulses.forEach(function (p0) {
      var a = (t - p0) / 1000; if (a < 0) return; busy = true;
      var p1 = Math.min(1, a / .7), p2 = Math.max(0, Math.min(1, (a - .7) / 1.5));
      if (p1 < 1) {
        var px = g.x0 + (g.vx - g.gap - g.x0) * eio(p1), gl = ctx.createLinearGradient(px - 34, 0, px + 2, 0);
        gl.addColorStop(0, rgba(C.live, 0)); gl.addColorStop(1, rgba(C.live, .95));
        ctx.fillStyle = gl; ctx.fillRect(px - 34, g.cy - .5, 36, 1.6);
        ctx.fillStyle = rgba(C.live, 1); ctx.beginPath(); ctx.arc(px + 1, g.cy + .3, 2.2, 0, Math.PI * 2); ctx.fill();
      } else {
        var u = 1 - Math.pow(1 - p2, 2), sx = g.x1 + (g.ex - g.x1) * u, al = Math.sin(Math.PI * Math.min(1, p2 * 1.1));
        [[g.S, C.ink, .34], [g.B, C.acc, .6]].forEach(function (q) {
          ctx.save(); ribbon(g, q[0]); ctx.clip();
          var gp = ctx.createLinearGradient(sx - 40, 0, sx + 10, 0);
          gp.addColorStop(0, rgba(q[1], 0)); gp.addColorStop(.8, rgba(q[1], q[2] * al)); gp.addColorStop(1, rgba(q[1], 0));
          ctx.fillStyle = gp; ctx.fillRect(sx - 40, 0, 50, Hh); ctx.restore();
        });
      }
    });
    if (stage) stage.classList.toggle('beat', busy && pulses.some(function (p) { var a = (t - p) / 1000; return a > .6 && a < 1.1; }));
    return busy;
  }
  function loop(t) { var busy = draw(t); if (busy && vis) requestAnimationFrame(loop); else running = false; }
  function kick() { if (!running && vis && !reduce) { running = true; requestAnimationFrame(loop); } }
  if (cv) {
    tokens(); size();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size(); });   /* labels re-measured once Outfit is in */
    if ('ResizeObserver' in window) new ResizeObserver(function () { size(); }).observe(cv); else window.addEventListener('resize', size);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }).observe(cv);
    if (XP.on) {
      XP.on('theme', function () { setTimeout(function () { tokens(); draw(performance.now()); }, 30); });
      XP.on('burn', function () { var w = labW; measure(); if (labW !== w) { place(); draw(performance.now()); } });
      XP.on('block', function (n) { last = byNum[n] || { n: n }; if (!reduce) { pulses.push(performance.now()); kick(); } if (tip && tip.classList.contains('on')) fillTip(); });
      XP.on('blockdata', function (b) { var n = parseInt(b.number, 16); byNum[n] = { n: n, ts: parseInt(b.timestamp, 16), tx: (b.transactions || []).length }; if (last && last.n === n) last = byNum[n]; if (tip && tip.classList.contains('on')) fillTip(); });
      XP.on('history', function (list) { list.forEach(function (b) { var n = parseInt(b.number, 16); byNum[n] = { n: n, ts: parseInt(b.timestamp, 16), tx: (b.transactions || []).length }; }); });
    }
  }
  /* shared opaque tooltip: newest block (real data) */
  function fillTip() {
    if (!tip) return;
    if (!last) { tip.innerHTML = '<b>—</b>'; return; }
    var d = last.ts ? new Date(last.ts * 1000).toISOString().slice(11, 19) + ' UTC' : '';
    tip.innerHTML = '<b>Block #' + group(last.n) + '</b>' + (d ? '<span>' + d + (last.tx != null ? ' · ' + last.tx + (last.tx === 1 ? ' transaction' : ' transactions') : '') + '</span>' : '');
  }
  function placeTip(x, y) {
    var r = stage.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    var lx = Math.max(6, Math.min(r.width - tw - 6, x - r.left + 14)), ly = Math.max(6, Math.min(r.height - th - 6, y - r.top - th - 12));
    tip.style.transform = 'translate(' + lx + 'px,' + ly + 'px)';
  }
  if (stage && tip) {
    stage.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; fillTip(); tip.classList.add('on'); placeTip(e.clientX, e.clientY); });
    stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; tip.classList.remove('on'); });
    stage.addEventListener('click', function (e) { if (!tip.classList.contains('on')) { fillTip(); placeTip(e.clientX, e.clientY); } tip.classList.toggle('on'); });
  }

  /* ==================== live figure icons (set A) ==================== */
  var lastBeat = 0, council = null, figs = $('#skFigs');
  if (XP.on) {
    XP.on('block', function () {
      var bh = figs && $('.fg[data-k="block"]', figs); if (bh) { bh.classList.remove('go'); void bh.offsetWidth; bh.classList.add('go'); }
      var t = Date.now(); if (t - lastBeat > 4000 && window.XPLot) { lastBeat = t; XPLot.play('block'); }
    });
    XP.on('stats', function (d) { if (d && d.council != null && d.council !== council) { var first = council == null; council = d.council; if (!first && window.XPLot) XPLot.play('validators'); } });
  }

  /* ==================== page states + reveal safety net ==================== */
  var steps = $('.sk-steps'), bar = $('#skBar');
  /* 11/27: page-local staggers (core's global reveal is opted out on these with data-rv-off) */
  var lists = [];
  if (!reduce && 'IntersectionObserver' in window) {
    if (steps) $$('li', steps).forEach(function (li, i) { li.style.setProperty('--i', i); Array.prototype.forEach.call(li.children, function (c, j) { c.style.setProperty('--j', j); }); });
    ['.sk-dl', '.sk-addr', '.sk-risk'].forEach(function (sel) {
      var el = $(sel); if (!el) return;
      Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--i', i); });
      el.classList.add('arm'); lists.push(el);
    });
    if (steps) steps.classList.add('arm');
    var lio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); lio.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    lists.forEach(function (l) { lio.observe(l); });
  }
  /* closing mark turns into place as the CTA scrolls in */
  var ctaMark = $('.sk-cta-mark');
  function ctaTurn() {
    if (!ctaMark || reduce) return;
    var r = ctaMark.getBoundingClientRect(), vh = innerHeight, p = Math.max(0, Math.min(1, (vh - r.top) / (vh * .55)));
    ctaMark.style.setProperty('--cp', p.toFixed(3));
  }
  function showSteps() { if (steps) steps.classList.add('in'); }
  function showBar() { if (bar) bar.classList.remove('pre'); }
  if (reduce || !('IntersectionObserver' in window)) { showSteps(); return; }
  if (bar && !document.documentElement.classList.contains('xp-m')) bar.classList.add('pre');   /* upgrade 1127: with motion the split is scroll-built instead */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); if (e.target === bar) showBar(); else showSteps(); });
  }, { rootMargin: '0px 0px -15% 0px' });
  if (steps) io.observe(steps);
  if (bar) io.observe(bar);

  function above(el, k) { return el.getBoundingClientRect().top < innerHeight * k; }
  function sweep(k) {
    var pending = 0;
    $$('[data-gen]:not(.in)').forEach(function (el) { if (above(el, k)) el.classList.add('in'); else pending++; });
    if (window.gsap) $$('.cells, [data-rv]').forEach(function (el) {
      if (parseFloat(getComputedStyle(el).opacity) > .05 || gsap.isTweening(el)) return;
      if (above(el, k)) gsap.to(el, { opacity: 1, y: 0, duration: .9, ease: 'expo.out', clearProps: 'transform,opacity' }); else pending++;
    });
    if (steps && !steps.classList.contains('in')) { if (above(steps, k)) showSteps(); else pending++; }
    if (bar && bar.classList.contains('pre')) { if (above(bar, k)) showBar(); else pending++; }
    lists.forEach(function (l) { if (l.classList.contains('in')) return; if (above(l, k)) l.classList.add('in'); else pending++; });
    if (window.XPLot) XPLot.all.forEach(function (l) { if (l.kick && above(l.el, k) && l.el.getBoundingClientRect().bottom < 0) l.kick(); });
    return pending;
  }
  var raf = 0;
  function onScroll() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; sweep(.88); ctaTurn(); }); }
  ctaTurn();
  if (XP.lenis) XP.lenis.on('scroll', onScroll);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', function () { setTimeout(function () { sweep(1); }, 120); });
  var tick = setInterval(function () { if (!sweep(1)) clearInterval(tick); }, 1200);   /* timeout fallback */
})();


/* ==========================================================================
   UPGRADE 1127 (design pass) — stake.
   1 Mechanism: a sticky vault stage beside the four steps (desktop ≥1100). The step crossing the middle of the screen sets the
     stage: 01 native XP enters, one XP becomes 1,000 shares · 02 the node earns, a 1-day epoch sweeps, settlement flashes ·
     03 the settled amount splits 60 / 40+ (stream to stakers, the rest falls to the burn address) · 04 seven day cells fill,
     then 100% of principal returns. Smaller screens: each step carries its own panel. Wordless; every number is from the copy.
   2 Parameters: the reward split builds with the scroll — the settled bar arrives whole, then its 40%+ turns to burn.
   3 Contracts: each address decodes into place once (monospace, fixed length — no shift).
   Gated on html.xp-m (motion allowed + JS): otherwise the page keeps its finished, static layout.
   ========================================================================== */
(function () {
  'use strict';
  var XP = window.XP || {}, root = document.documentElement;
  var motion = root.classList.contains('xp-m') && !XP.reduce;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- 1. mechanism stage ----------
     1127b premium pass: one instrument, four readings. Shared, always drawn: a soft brand glow, an engraved bezel
     (120 / 24 / 4 ticks — the 24 are the hours of the 1-day epoch), a recessed track ring, a domed lens holding the
     Union Vault mark, and a recessed tray below. Each state adds its reading on the same track and in the same tray:
     01 coins enter from the staker side (left), 1 XP → 1,000 share cells fill · 02 the epoch sweeps the 24 hour ticks,
     settlement pulses · 03 the track splits 60 (ink, staker side) / 40%+ (red, burn side); ink streams back left,
     red burns away right; the tray shows the same gauge as Parameters · 04 seven day cells fill, the track closes at
     100% and principal returns left. Tray readouts are numbers already in the copy; the whole stage is aria-hidden. */
  var CX = 260, CY = 188, R = 80, VH = 460, TAU = Math.PI * 2, C = TAU * R, GAP = C * 2.4 / 360;
  var uid = 0, kfDone = false;
  function nf(v) { return String(Math.round(v * 100) / 100); }
  /* an engraved tick ring: n ticks as dashes of one circle (dash centred on 12 o'clock) */
  function dial(cls, r, n, dash, attrs) {
    var c = TAU * r;
    return '<circle class="' + cls + '" cx="' + CX + '" cy="' + CY + '" r="' + r + '" stroke-dasharray="' + nf(dash) + ' ' + nf(c / n - dash) +
      '" stroke-dashoffset="' + nf(dash / 2) + '" transform="rotate(-90 ' + CX + ' ' + CY + ')"' + (attrs || '') + '/>';
  }
  function arc(cls, len, off, r) {
    r = r || R; var c = TAU * r;
    return '<circle class="' + cls + '" cx="' + CX + '" cy="' + CY + '" r="' + r + '" style="--len:' + nf(len) + ';--off:' + nf(off) + ';--c:' + nf(c) +
      '" transform="rotate(-90 ' + CX + ' ' + CY + ')"/>';
  }
  function coin(cls, x, i) {
    return '<g class="' + cls + '" style="--i:' + i + '"><circle class="mc-cn" cx="' + x + '" cy="' + CY + '" r="7.5"/><circle class="mc-cni" cx="' + x + '" cy="' + CY + '" r="4.3"/></g>';
  }
  /* S4 day cells fill one after another, then all clear together: per-cell keyframes (a shared delay can't reset them as one) */
  function dayKeyframes() {
    if (kfDone) return; kfDone = true;
    var css = '', T = 6.4, k = function (t) { return (t / T * 100).toFixed(2) + '%'; };
    for (var i = 0; i < 7; i++) {
      var s = .25 + i * .42, e = s + .36;
      css += '@keyframes mcD' + i + '{0%,' + k(s) + '{clip-path:inset(100% 0 0 0 round 9px)}' + k(e) + ',90%{clip-path:inset(0 0 0 0 round 9px);opacity:1}' +
        '96%{clip-path:inset(0 0 0 0 round 9px);opacity:0}100%{clip-path:inset(100% 0 0 0 round 9px);opacity:0}}';
    }
    var st = document.createElement('style'); st.id = 'mcKf'; st.textContent = css; document.head.appendChild(st);
  }
  function art(states) {
    var h = '', i, u = '-' + (uid++);
    var has = function (k) { return states.indexOf(k) > -1; };
    var TX = 90, TW = 340, GY = 386;   /* tray content box; S3 gauge top */
    var inkD = 'M95 ' + GY + 'H292V' + (GY + 10) + 'H95A5 5 0 0 1 95 ' + GY + 'Z', redD = 'M296 ' + GY + 'H425A5 5 0 0 1 425 ' + (GY + 10) + 'H296Z';
    /* ---- defs ---- */
    h += '<defs>' +
      '<radialGradient id="mcGl' + u + '"><stop offset="0" class="mc-gl0"/><stop offset=".55" class="mc-gl1"/><stop offset="1" class="mc-gl2"/></radialGradient>' +
      '<radialGradient id="mcLn' + u + '" cx=".5" cy=".22" r=".85"><stop offset="0" class="mc-ln0"/><stop offset="1" class="mc-ln1"/></radialGradient>' +
      '<linearGradient id="mcTr' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mc-tr0"/><stop offset="1" class="mc-tr1"/></linearGradient>' +
      '<linearGradient id="mcTs' + u + '" gradientUnits="userSpaceOnUse" x1="0" y1="331" x2="0" y2="345"><stop offset="0" class="mc-ts0"/><stop offset="1" class="mc-ts1"/></linearGradient>' +
      '<linearGradient id="mcRl' + u + '" gradientUnits="userSpaceOnUse" x1="12" y1="0" x2="140" y2="0"><stop offset="0" class="mc-rs0"/><stop offset="1" class="mc-rs1"/></linearGradient>' +
      '<linearGradient id="mcRr' + u + '" gradientUnits="userSpaceOnUse" x1="508" y1="0" x2="380" y2="0"><stop offset="0" class="mc-rs0"/><stop offset="1" class="mc-rs1"/></linearGradient>' +
      '<linearGradient id="mcSn' + u + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="mc-sn0"/><stop offset=".5" class="mc-sn1"/><stop offset="1" class="mc-sn0"/></linearGradient>' +
      '<filter id="mcSd' + u + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>' +
      '<filter id="mcBl' + u + '" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<pattern id="mcG' + u + '" x="' + TX + '" y="374" width="3.4" height="5" patternUnits="userSpaceOnUse"><rect width="2.2" height="3.8" rx=".5" class="mc-gc"/></pattern>' +
      '<pattern id="mcGf' + u + '" x="' + TX + '" y="374" width="3.4" height="5" patternUnits="userSpaceOnUse"><rect width="2.2" height="3.8" rx=".5" class="mc-gf"/></pattern>' +
      '<pattern id="mcH' + u + '" x="' + (TX + 1.8) + '" y="378" width="' + nf(TW / 24) + '" height="40" patternUnits="userSpaceOnUse"><rect width="10.6" height="40" rx="3" class="mc-hc"/></pattern>' +
      '<pattern id="mcHf' + u + '" x="' + (TX + 1.8) + '" y="378" width="' + nf(TW / 24) + '" height="40" patternUnits="userSpaceOnUse"><rect width="10.6" height="40" rx="3" class="mc-hf"/></pattern>' +
      '<pattern id="mcBn' + u + '" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.7" height="5" class="mc-bnh"/></pattern>' +
      '<clipPath id="mcGc' + u + '"><path d="' + inkD + '"/><path d="' + redD + '"/></clipPath>' +
      '<mask id="mcTm' + u + '" maskUnits="userSpaceOnUse" x="0" y="0" width="520" height="' + VH + '">' + arc('mc-tmk', 0, 0, 105.5) + '</mask>' +
      '</defs>';
    /* ---- shared instrument ---- */
    h += '<circle class="mc-glow" cx="' + CX + '" cy="' + CY + '" r="190" fill="url(#mcGl' + u + ')"/>';
    h += '<circle class="mc-orbit" cx="' + CX + '" cy="' + CY + '" r="142"/>';
    h += '<path class="mc-rl" d="M12 ' + CY + 'H140" stroke="url(#mcRl' + u + ')"/><path class="mc-rl" d="M380 ' + CY + 'H508" stroke="url(#mcRr' + u + ')"/>';
    h += '<circle class="mc-bz2" cx="' + CX + '" cy="' + CY + '" r="119"/><circle class="mc-bz" cx="' + CX + '" cy="' + CY + '" r="96"/>';
    h += dial('mc-d1', 104, 120, .7) + dial('mc-d2', 105.5, 24, 1.3) + dial('mc-d3', 107, 4, 1.9);
    h += '<circle class="mc-trk" cx="' + CX + '" cy="' + CY + '" r="' + R + '"/><circle class="mc-trk-e" cx="' + CX + '" cy="' + CY + '" r="' + (R + 3.5) + '"/>';
    h += '<circle class="mc-lsd" cx="' + CX + '" cy="' + (CY + 8) + '" r="60" filter="url(#mcSd' + u + ')"/>';
    h += '<circle class="mc-lens" cx="' + CX + '" cy="' + CY + '" r="66" fill="url(#mcLn' + u + ')"/>';
    h += '<circle class="mc-lin" cx="' + CX + '" cy="' + CY + '" r="57"/>';
    h += '<path class="mc-lhi" d="M202.84 155A66 66 0 0 1 317.16 155"/>';
    h += '<path class="mc-stem" d="M' + CX + ' 312V330"/>';
    h += '<rect class="mc-tray" x="70" y="330" width="380" height="106" rx="16" fill="url(#mcTr' + u + ')"/>' +
      '<rect x="70.5" y="330.5" width="379" height="105" rx="15.5" fill="url(#mcTs' + u + ')"/><path class="mc-trh" d="M88 435.5H432"/>';
    /* ---- 01 deposit ---- */
    if (has(1)) {
      var g = '';
      for (i = 0; i < 4; i++) g += coin('mc-coin', 22, i);
      g += '<circle class="mc-glint" cx="' + CX + '" cy="' + CY + '" r="' + R + '"/>';
      g += '<circle class="mc-drop" cx="' + CX + '" cy="312" r="2.2"/>';
      g += '<text class="mc-ro" x="' + TX + '" y="360">1,000</text>';
      g += '<rect x="' + TX + '" y="374" width="' + TW + '" height="50" fill="url(#mcG' + u + ')"/>' +
        '<rect class="mc-gfill" x="' + TX + '" y="374" width="' + TW + '" height="50" fill="url(#mcGf' + u + ')"/>' +
        '<rect class="mc-scan" x="' + (TX - 1) + '" y="370" width="1.4" height="58" rx=".7"/>';
      h += '<g class="sg s1">' + g + '</g>';
    }
    /* ---- 02 earn · epoch · settle ---- */
    if (has(2)) {
      var g2 = dial('mc-tkl', 105.5, 24, 1.3, ' mask="url(#mcTm' + u + ')"');
      g2 += arc('mc-sweep', C, 0);
      g2 += '<g class="mc-head"><circle class="mc-hg" cx="' + CX + '" cy="' + (CY - R) + '" r="7" filter="url(#mcBl' + u + ')"/><circle class="mc-hd" cx="' + CX + '" cy="' + (CY - R) + '" r="3.2"/></g>';
      g2 += '<circle class="mc-pulse" cx="' + CX + '" cy="' + CY + '" r="' + R + '"/>';
      for (i = 0; i < 3; i++) g2 += '<rect class="mc-up" x="' + (CX - 2.5) + '" y="327" width="5" height="5" rx="1.2" style="--i:' + i + '"/>';
      g2 += '<text class="mc-ro" x="' + TX + '" y="360">24</text>';
      g2 += '<rect x="' + TX + '" y="378" width="' + TW + '" height="40" fill="url(#mcH' + u + ')"/>' +
        '<rect class="mc-hfill" x="' + TX + '" y="378" width="' + TW + '" height="40" fill="url(#mcHf' + u + ')"/>';
      h += '<g class="sg s2">' + g2 + '</g>';
    }
    /* ---- 03 split ---- */
    if (has(3)) {
      var g3 = arc('mc-a60', C * .6 - GAP, -(C * .4 + GAP / 2)) + arc('mc-a40', C * .4 - GAP, -GAP / 2);
      for (i = 0; i < 5; i++) g3 += '<circle class="mc-st" cx="' + (CX - R - 4) + '" cy="' + CY + '" r="3.2" style="--i:' + i + '"/>';
      for (i = 0; i < 5; i++) g3 += '<rect class="mc-bd" x="' + (CX + R + 1.5) + '" y="' + (CY - 2.5) + '" width="5" height="5" rx="1" style="--i:' + i + '"/>';
      g3 += '<text class="mc-ro" x="' + TX + '" y="372">60%</text><text class="mc-ro mc-ro-r" x="296" y="372">40%+</text>';
      g3 += '<g class="mc-gz"><path class="mc-gi" d="' + inkD + '"/><g class="mc-grw"><path class="mc-gr" d="' + redD + '"/><path d="' + redD + '" fill="url(#mcBn' + u + ')"/></g>' +
        '<g clip-path="url(#mcGc' + u + ')"><rect class="mc-sheen" x="30" y="' + (GY - 2) + '" width="60" height="14" fill="url(#mcSn' + u + ')"/></g></g>';
      var sc = '';
      for (i = 0; i <= 10; i++) sc += '<path class="' + (i === 6 ? 'mc-sc6' : '') + '" d="M' + nf(TX + i * TW / 10 + (i === 0 ? .5 : i === 10 ? -.5 : 0)) + ' ' + (GY + 18) + 'v' + (i % 5 ? 3 : 6) + '"/>';
      g3 += '<g class="mc-sc">' + sc + '</g>';
      h += '<g class="sg s3">' + g3 + '</g>';
    }
    /* ---- 04 request · 7 days · claim 100% ---- */
    if (has(4)) {
      dayKeyframes();
      var g4 = '', dw = (TW - 6 * 6) / 7;
      for (i = 0; i < 7; i++) {
        var dx = nf(TX + i * (dw + 6));
        g4 += '<rect class="mc-day" x="' + dx + '" y="378" width="' + nf(dw) + '" height="42" rx="9"/>' +
          '<rect class="mc-dayf" x="' + dx + '" y="378" width="' + nf(dw) + '" height="42" rx="9" style="animation-name:mcD' + i + '"/>';
      }
      g4 += arc('mc-claim', C, 0);
      for (i = 0; i < 3; i++) g4 += coin('mc-out', CX - R - 6, i);
      g4 += '<text class="mc-ro" x="' + TX + '" y="360">7</text><text class="mc-ro mc-ro-c" x="430" y="360" text-anchor="end">100%</text>';
      h += '<g class="sg s4">' + g4 + '</g>';
    }
    return '<svg class="mc-svg" viewBox="0 0 520 ' + VH + '" focusable="false" aria-hidden="true">' + h + '</svg>' +
      '<img class="mc-mark th-d" src="assets/media/eco-vault-ondark.svg" alt="" width="64" height="64" loading="lazy">' +
      '<img class="mc-mark th-l" src="assets/media/eco-vault-onlight.svg" alt="" width="64" height="64" loading="lazy">';
  }
  (function () {
    var mc = $('#mc'), stage = $('#mcStage'), list = $('#mc .sk-steps');
    if (!mc || !stage || !list) return;   /* built with or without motion: reduced motion gets the same states, no animation */
    var lis = $$(':scope > li', list);
    root.classList.add('mc-on');
    stage.innerHTML = art([1, 2, 3, 4]) + '<span class="mc-n"><b>01</b></span><span class="mc-pips"><i></i><i></i><i></i><i></i></span>';
    stage.setAttribute('data-s', '1');
    var num = $('.mc-n b', stage), pips = $$('.mc-pips i', stage);
    /* each step also carries its own panel (shown below 1100px instead of the sticky stage) */
    lis.forEach(function (li, i) {
      var m = document.createElement('div'); m.className = 'mc-mini'; m.setAttribute('aria-hidden', 'true');
      m.innerHTML = '<div class="mc-frame" data-s="' + (i + 1) + '">' + art([i + 1]) + '</div>';
      var sv = m.querySelector('svg'); if (sv) sv.setAttribute('viewBox', '0 56 520 392');   /* no numeral here: crop the header band */
      li.appendChild(m);
    });
    var frames = $$('.mc-frame', mc);
    if ('IntersectionObserver' in window) {
      var vio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('vis', e.isIntersecting); }); }, { rootMargin: '0px 0px -10% 0px' });
      frames.forEach(function (f) { vio.observe(f); });
    } else frames.forEach(function (f) { f.classList.add('vis'); });
    var cur = 0;
    function set(k) {
      if (k === cur) return; cur = k;
      stage.setAttribute('data-s', k); num.textContent = '0' + k;
      num.classList.remove('roll'); void num.offsetWidth; num.classList.add('roll');   /* numeral rolls in */
      pips.forEach(function (p, i) { p.className = i < k - 1 ? 'd' : i === k - 1 ? 'c' : ''; });
      lis.forEach(function (li, i) { li.classList.toggle('on', i === k - 1); li.classList.toggle('past', i < k - 1); });
    }
    function pick() {
      var mid = innerHeight * .6, k = 1;
      lis.forEach(function (li, i) { var r = li.getBoundingClientRect(); if (r.top + Math.min(r.height / 2, 260) < mid) k = i + 1; });
      if (list.getBoundingClientRect().bottom < innerHeight * .92) k = lis.length;   /* the last step always gets its turn */
      set(k);
    }
    if (motion && XP.progress) XP.progress(list, pick, 'through');
    else { var q = 0; window.addEventListener('scroll', function () { if (!q) q = requestAnimationFrame(function () { q = 0; pick(); }); }, { passive: true }); }
    window.addEventListener('resize', pick);
    set(1); pick();
  })();

  /* ---------- 2. parameters: the split builds with the scroll (CSS reads --p) ---------- */
  var split = $('.sk-split');
  if (split && XP.progress) XP.progress(split, null, 'center');

  /* ---------- 3. contracts: addresses decode once ---------- */
  (function () {
    var codes = $$('.sk-addr code'); if (!codes.length || !motion || !('IntersectionObserver' in window)) return;
    var HEX = '0123456789abcdefABCDEF';
    function run(el) {
      var fin = el.textContent, n = fin.length, t0 = performance.now(), D = 900;
      el.setAttribute('aria-label', fin);
      (function step(t) {
        var q = Math.min(1, (t - t0) / D), k = Math.floor(q * q * (3 - 2 * q) * (n + 1)), s = fin.slice(0, k);
        for (var i = k; i < n; i++) s += fin[i] === 'x' && i === 1 ? 'x' : HEX[(Math.random() * 22) | 0];
        el.textContent = s;
        if (q < 1) requestAnimationFrame(step); else { el.textContent = fin; el.classList.add('dec'); }
      })(t0);
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e, j) { if (!e.isIntersecting) return; io.unobserve(e.target); setTimeout(function () { run(e.target); }, j * 90); });
    }, { rootMargin: '0px 0px -14% 0px' });
    codes.forEach(function (c) { io.observe(c); });
  })();
})();
