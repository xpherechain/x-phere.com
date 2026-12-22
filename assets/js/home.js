/* XPHERE site — home.js (index.html only; loads after core.js, before home-gl.js)
   Everything here reads REAL data or the page's own copy. No invented figures.
   - Mainnet figures: per-block reactions, hover/focus/tap detail from polled history (blocks, council, burn settlements)
   - dApp stage: hover/focus switches the product screen, auto-advance (paused off-screen / on hover / reduced motion)
   - Vault burn history: RewardDistributor `Settled(total, burned, distributed)` events read with eth_getLogs
     (fallback: the keeper feed stake.x-phere.com/data/stats.json that the official burn page uses)
   - 1.0 → 2.0 rows, split bars, key-feature "+" details, roadmap progress, in-view icon motion
   Shared things (theme, nav, live stats, copy, reveals) live in core.js. */
(function () {
  'use strict';
  var XP = window.XP, $ = XP.$, $$ = XP.$$, reduce = XP.reduce, hasGsap = XP.hasGsap, mqPhone = XP.mqPhone, playIcons = XP.playIcons;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function fmt(n, dp) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 }); }
  function short(a) { return a.slice(0, 6) + '…' + a.slice(-4); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dstr(ts, y) { var d = new Date(ts * 1000); return MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + (y ? ', ' + d.getUTCFullYear() : ''); }
  function inView(node, fn, opts) {
    if (!node) return;
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting, e); }); }, opts || { threshold: .25 });
    io.observe(node); return io;
  }
  function once(nodes, cls, th) {
    nodes.forEach(function (n) { var io = inView(n, function (v) { if (v) { n.classList.add(cls); if (io) io.disconnect(); } }, { threshold: th || .4 }); });
  }

  /* ==================== Lottie icons ====================
     Set C (assets/lottie/c → icons-c.js, the bespoke XPHERE set) everywhere; set A (assets/lottie/a → icons-a.js) on the live
     figures ([data-set="a"]: hero row + Tokenomics figures). Every icon: rest pose at frame 0; hover/focus plays the hover-in
     segment forward, leaving plays it back; it plays once on scroll-in (in and back); a few breathe on a slow idle loop while in
     view; live events (new block, burn, council change) play their figure's icon. Colours come from CSS tokens; reduced motion = rest. */
  var LOT = {};
  /* perf 11/27: lottie-web (165 kB) + the icon bundles load AFTER this file (index.html), so the rest of home.js no longer
     waits for them; the icons are built on DOMContentLoaded (sync scripts below have run by then). Slots are pre-sized. */
  function initLot() {
    var lib = window.lottie, setA = window.XPLOT, setC = window.XPLOTC;
    if (!lib || !setC) return;
    var IDLE = {};   /* 11/27 icon pass: no idle replays — icons play once on reveal and on hover only */
    $$('[data-lot]').forEach(function (el, idx) {
      var isA = el.getAttribute('data-set') === 'a', data = isA ? setA : setC, name = el.getAttribute('data-lot'); if (!data || !data[name]) return;
      var a = lib.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(JSON.stringify(data[name])),
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: false } });
      var IN = 0, hot = false, vis = false, idleT = 0, pend = null;
      function abs() { return Math.round((a.firstFrame || 0) + (a.currentRawFrame || 0)); }
      function seg(to, speed) { if (reduce) return; var f = abs(); if (f === to) return; a.setSpeed(speed || 1); a.playSegments([f, to], true); }
      a.addEventListener('DOMLoaded', function () {
        /* hover-in length: set C = 20 frames by design; set A = the icon's own gesture (half its loop; the lock opens fully) */
        IN = isA ? Math.round(a.totalFrames / 2) : 20;     /* C: 20-frame hover-in by design; A: half the icon's own loop */
        a.goToAndStop(0, true);
      });
      a.addEventListener('complete', function () { if (pend != null) { var t = pend; pend = null; seg(t, .8); } });
      function enter() { hot = true; pend = null; seg(IN, 1.1); }
      function leave() { hot = false; pend = null; seg(0, .9); }
      function pulse(speed) { if (hot || reduce) return; pend = 0; seg(IN, speed || .7); }       /* in, then back to rest */
      el.__lot = { play: function () { pulse(1); } };
      (LOT[name] = LOT[name] || []).push(el.__lot);
      var host = el.closest('.kf, .pt, .fcol, .hs, .tk-s');
      if (host) {
        host.addEventListener('mouseenter', enter); host.addEventListener('mouseleave', leave);
        host.addEventListener('focusin', enter); host.addEventListener('focusout', leave);
      }
      if (!reduce) {
        var once = false;
        inView(el, function (v) {
          vis = v;
          if (v && !once) { once = true; setTimeout(function () { pulse(.8); }, 160 + (idx % 4) * 120); }
          clearInterval(idleT);
          if (v && IDLE[name]) idleT = setInterval(function () { if (!document.hidden) pulse(.45); }, 9000 + (idx % 5) * 900);
        }, { threshold: .6 });
      }
    });
  }
  if ((window.lottie && window.XPLOTC) || document.readyState !== 'loading') initLot();
  else document.addEventListener('DOMContentLoaded', initLot, { once: true });
  XP.lot = { play: function (name) { (LOT[name] || []).forEach(function (l) { l.play(); }); } };

  /* ---------- hero entrance: copy + figures rise in CSS (.rise); the header settles in ---------- */
  /* perf 11/27: the header settle is a CSS animation now (home.css "hdrIn"), so it plays at first paint, not when this file runs */

  /* ==================== Mainnet figures ==================== */
  var blocks = [];                 /* {n, ts, h, tx} real blocks (backfill + live) */
  function addBlock(b) {
    var n = parseInt(b.number, 16); if (!isFinite(n)) return;
    if (blocks.length && n <= blocks[blocks.length - 1].n) return;
    blocks.push({ n: n, ts: parseInt(b.timestamp, 16), h: b.hash || '', tx: (b.transactions || []).length });
    if (blocks.length > 120) blocks.shift();
  }
  XP.on('history', function (list) { list.slice().sort(function (a, b) { return parseInt(a.number, 16) - parseInt(b.number, 16); }).forEach(addBlock); drawDetails(); cadData(); });
  XP.on('blockdata', function (b) { addBlock(b); drawDetails(); cadData(true); if (sheet && sheet.classList.contains('on')) sheetFill(); });

  var hsBlock = $('.hs[data-k="block"]'), hsTime = $('.hs[data-k="time"]'), hsCouncil = $('.hs[data-k="council"]'), hsBurn = $('.hs[data-k="burn"]');
  var lastIconBeat = 0;
  XP.on('block', function (n) {
    if (hsBlock) { hsBlock.classList.remove('go'); void hsBlock.offsetWidth; hsBlock.classList.add('go'); }
    /* icon beat on new blocks, at most every 4 s so the row stays calm beside the orbit */
    var t = Date.now(); if (t - lastIconBeat > 4000) { lastIconBeat = t; XP.lot.play('block'); setTimeout(function () { XP.lot.play('time'); }, 260); }
    mineTick(n);
  });
  var council = null;
  XP.on('stats', function (d) { if (d && d.council != null && d.council !== council) { var first = council == null; council = d.council; drawCouncil(); if (!first) XP.lot.play('validators', true); } });
  XP.on('burn', function (d) {
    if (d && d.changed) {
      $$('.tk-burn').forEach(function (b) { b.classList.remove('flare'); void b.offsetWidth; b.classList.add('flare'); });
      if (hsBurn) { hsBurn.classList.remove('go'); void hsBurn.offsetWidth; hsBurn.classList.add('go'); }
      XP.lot.play('burn', true);
    }
  });

  /* micro-sparklines (84×26): real history only */
  function sparkLine(hs, vals) {
    var svg = hs && $('.hs-spark svg', hs); if (!svg || vals.length < 2) return;
    var W = 84, H = 26, mx = Math.max.apply(0, vals), mn = Math.min.apply(0, vals), rg = (mx - mn) || 1, pts = [];
    vals.forEach(function (v, i) { pts.push([(i / (vals.length - 1) * W).toFixed(1), (H - 3 - (v - mn) / rg * (H - 6)).toFixed(1)]); });
    var d = 'M' + pts.map(function (q) { return q.join(' '); }).join('L');
    var len = 0; for (var i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.setProperty('--len', Math.ceil(len));
    var q = pts[pts.length - 1];
    svg.innerHTML = '<path class="ar" d="' + d + 'L' + W + ' ' + H + 'L0 ' + H + 'Z"/><path d="' + d + '"/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="2"/>';
  }
  function sparkBars(hs, vals) {
    var svg = hs && $('.hs-spark svg', hs); if (!svg || !vals.length) return;
    var W = 84, H = 26, mx = Math.max.apply(0, vals) || 1, w = W / vals.length, h = '';
    vals.forEach(function (v, i) { var hh = Math.max(2, v / mx * H); h += '<rect x="' + (i * w + .6).toFixed(1) + '" y="' + (H - hh).toFixed(1) + '" width="' + Math.max(1, w - 1.2).toFixed(1) + '" height="' + hh.toFixed(1) + '" rx=".8"' + (i === vals.length - 1 ? ' class="n"' : '') + '/>'; });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = h;
  }

  function sparkCells(hs, list) {
    var svg = hs && $('.hs-spark svg', hs); if (!svg || !list.length) return;
    var W = 84, H = 26, n = list.length, w = W / n, sz = Math.min(w - 2.4, 6.4), h = '';
    list.forEach(function (b, i) { var isN = i === n - 1, z = isN ? sz + 1.6 : sz; h += '<rect x="' + (i * w + (w - z) / 2).toFixed(1) + '" y="' + ((H - z) / 2).toFixed(1) + '" width="' + z.toFixed(1) + '" height="' + z.toFixed(1) + '" rx="1.2"' + (isN ? ' class="n"' : '') + '/>'; });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = h;
  }
  function setHM(hs, l, r, fl, fr) {
    var h = $('.hm-h', hs), f = $('.hm-f', hs);
    if (h) h.innerHTML = '<span>' + l + '</span><b>' + r + '</b>';
    if (f) f.innerHTML = '<span>' + fl + '</span><span>' + fr + '</span>';
  }
  function drawDetails() {
    if (!blocks.length) return;
    var last = blocks.slice(-40);
    /* block height: the last 40 real blocks as cells (newest red; a block that carried transactions is filled) */
    if (hsBlock) {
      var svg = $('.hm-bars', hsBlock); svg.setAttribute('viewBox', '0 0 400 60'); svg.innerHTML = '';
      var cw = 400 / 20, pad = 3;
      last.forEach(function (b, i) {
        var j = i + (40 - last.length), r = Math.floor(j / 20), c = j % 20, isN = i === last.length - 1;
        var rc = el('rect', { x: c * cw + pad, y: r * 30 + pad, width: cw - pad * 2, height: 30 - pad * 2, rx: 2.5, 'class': (isN ? 'n ' : '') + (b.tx ? 'tx' : 'e') }, svg);
        rc.style.setProperty('--i', j);
      });
      var L = last[last.length - 1];
      var fig = $('.hs-v', hsBlock), figN = fig && /\d/.test(fig.textContent) ? fig.textContent.replace(/\s/g, '') : XP.group(L.n);
      setHM(hsBlock, 'Last 40 blocks', '#' + figN, '<span class="lgd"><i></i>With transactions</span><span class="lgd"><i class="e"></i>Empty</span>', '#' + XP.group(last[0].n));
      sparkCells(hsBlock, last.slice(-10));
    }
    /* block time: real intervals between those blocks */
    if (hsTime && last.length > 2) {
      var sv = $('.hm-ticks', hsTime); sv.setAttribute('viewBox', '0 0 400 60'); sv.innerHTML = '';
      var t0 = last[0].ts, span = Math.max(1, last[last.length - 1].ts - t0), iv = [];
      el('path', { d: 'M0 30H400' }, sv);
      last.forEach(function (b, i) {
        var x = (b.ts - t0) / span * 396 + 2;
        el('line', { x1: x, x2: x, y1: 12, y2: 48, 'class': i === last.length - 1 ? 'n' : '' }, sv);
        if (i) iv.push(b.ts - last[i - 1].ts);
      });
      var avg = iv.reduce(function (a, b) { return a + b; }, 0) / iv.length;
      setHM(hsTime, 'Measured interval', 'avg ' + avg.toFixed(2) + ' s', last.length + ' blocks', 'min ' + Math.min.apply(0, iv) + ' s · max ' + Math.max.apply(0, iv) + ' s');
      sparkLine(hsTime, iv.slice(-24));
    }
  }
  function drawCouncil() {
    if (!hsCouncil || council == null) return;
    var g = $('.hm-seats', hsCouncil), html = '';
    for (var i = 0; i < council; i++) html += '<i class="on" style="--i:' + i + '"></i>';
    g.innerHTML = html;
    setHM(hsCouncil, 'Council size', council + ' nodes', 'Union slots + Foundation nodes', '');
    var seats = []; for (var k = 0; k < council; k++) seats.push(1);
    sparkBars(hsCouncil, seats);
  }
  function drawBurnDetail(days) {
    if (!hsBurn || !days.length) return;
    var svg = $('.hm-bars', hsBurn), last = days.slice(-30), mx = Math.max.apply(0, last.map(function (d) { return d.burned; })) || 1, w = 400 / 30;
    svg.setAttribute('viewBox', '0 0 400 60'); svg.innerHTML = '';
    last.forEach(function (d, i) { var hgt = Math.max(2, d.burned / mx * 60); var r = el('rect', { x: (i + (30 - last.length)) * w + 1, y: 60 - hgt, width: w - 2, height: hgt, rx: 1.2, 'class': i === last.length - 1 ? 'n' : '' }, svg); r.style.setProperty('--i', i); });
    var L = last[last.length - 1];
    setHM(hsBurn, 'Last Vault settlement', dstr(L.ts, true), 'Burned', '+' + fmt(L.burned, 2) + ' XP');
    sparkBars(hsBurn, days.slice(-14).map(function (d) { return d.burned; }));
  }
  /* figures: hover/focus on desktop (CSS panel above the row), click pins it. Phones: a solid sheet opens under the row. */
  /* while a figure's panel is open its number holds still (XP.paint waits on .od-hold), then catches up */
  var sheet = $('#hsSheet');
  function holdSync(hs) {
    var on = hs.matches(':hover') || hs.classList.contains('open') || hs.matches(':focus-visible');
    if (on) hs.classList.add('od-hold'); else if (hs.classList.contains('od-hold')) { hs.classList.remove('od-hold'); XP.release(hs); }
  }
  function sheetFill() {
    if (!sheet) return; var o = $('.hs.open');
    if (!o || !mqPhone.matches) { sheet.classList.remove('on'); return; }
    sheet.innerHTML = '<div class="hs-sheet-in"><div class="sh-card">' + $('.hs-more', o).innerHTML + '</div></div>'; sheet.classList.add('on');
  }
  XP.sheetFill = sheetFill;
  function closeAll(except) { $$('.hs.open').forEach(function (x) { if (x !== except) { x.classList.remove('open'); holdSync(x); } }); if (!except) sheetFill(); }
  $$('.hs').forEach(function (hs) {
    hs.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var o = !hs.classList.contains('open'); closeAll(hs); hs.classList.toggle('open', o); holdSync(hs); sheetFill();
    });
    hs.addEventListener('keydown', function (e) { if (e.key === 'Escape') { hs.classList.remove('open'); hs.blur(); holdSync(hs); sheetFill(); } });
    ['mouseenter', 'mouseleave', 'focusin', 'focusout'].forEach(function (ev) { hs.addEventListener(ev, function () { setTimeout(function () { holdSync(hs); }, 0); }); });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.hs, .hs-sheet')) closeAll(); });

  /* ==================== dApp stage ==================== */
  (function () {
    var apx = $('#apx'); if (!apx) return;
    var items = $$('.apf', apx), shots = $$('.shot', apx), cur = 0, T = 7000, timer = 0, vis = false, hover = false;
    apx.style.setProperty('--apx-t', T / 1000 + 's');
    var order = items.map(function (it) { return it.getAttribute('data-shot'); });
    function show(i, user) {
      var next = (i + items.length) % items.length;
      if (next === cur && apx.classList.contains('pinned')) return;
      cur = next;
      items.forEach(function (it, j) { if (j === cur && !apx.classList.contains('pinned')) { it.classList.remove('on'); void it.offsetWidth; } it.classList.toggle('on', j === cur); });
      var k = items[cur].getAttribute('data-shot');
      /* upgrade-1127: screens already passed lift away, later ones wait below (direction follows the list order) */
      shots.forEach(function (s) { var j = order.indexOf(s.getAttribute('data-k')); s.classList.toggle('on', j === cur); s.classList.toggle('past', j < cur); });
      schedule();
    }
    apx.__show = function (i) { show(i); }; apx.__cur = function () { return cur; };
    function schedule() {
      clearTimeout(timer);
      var run = vis && !hover && !reduce && !mqPhone.matches && window.matchMedia('(min-width: 961px)').matches && !apx.classList.contains('pinned');
      apx.classList.toggle('paused', !run);
      if (run) timer = setTimeout(function () { show(cur + 1); }, T);
    }
    items.forEach(function (it, i) {
      it.addEventListener('mouseenter', function () { if (i !== cur) show(i, true); });
      it.addEventListener('focusin', function () { if (i !== cur) show(i, true); });
    });
    apx.addEventListener('mouseenter', function () { hover = true; schedule(); });
    apx.addEventListener('mouseleave', function () { hover = false; schedule(); });
    inView(apx, function (v) { vis = v; schedule(); }, { threshold: .35 });
  })();

  /* ==================== key features ====================
     The whole card toggles its detail (the "+" stays the accessible control). Hovering a card previews its layer in the
     3D diagram (Main Chain for EVM/TPS, Proof Chain for security, both for dual chain); leaving returns to the open one.
     The shared panel's rows stagger in each time it changes. */
  var kfs = $$('.kf'), mqWide = window.matchMedia('(min-width: 961px)');
  function openKf() { return kfs.filter(function (k) { return k.classList.contains('open'); })[0]; }
  function kfSet(kf, o) {
    kfs.forEach(function (k) { var on = k === kf && o; k.classList.toggle('open', on); $('.kf-plus', k).setAttribute('aria-expanded', on ? 'true' : 'false'); });
    var open = openKf();
    if (open) { playIcons($('.kf-more', open)); var more = $('.kf-more-in', open); more.classList.remove('in'); void more.offsetWidth; more.classList.add('in'); }
    if (window.XPDual) XPDual.focus(open ? open.getAttribute('data-k') : null);
    /* upgrade-1127: in the scroll-focus mode rows keep a fixed height, so there is nothing to re-measure (a refresh mid-scroll janks) */
    var sideEl = document.getElementById('kfSide');
    if (hasGsap && !(sideEl && sideEl.classList.contains('kf-scroll'))) setTimeout(function () { ScrollTrigger.refresh(); }, 520);
  }
  kfs.forEach(function (kf) {
    var plus = $('.kf-plus', kf);
    plus.addEventListener('click', function (e) { e.stopPropagation(); kfSet(kf, !kf.classList.contains('open')); });
    kf.addEventListener('click', function (e) {
      if (e.target.closest('a, .kf-more')) return;
      kfSet(kf, !kf.classList.contains('open'));
    });
    kf.addEventListener('mouseenter', function () { if (window.XPDual && mqWide.matches) XPDual.focus(kf.getAttribute('data-k')); });
    kf.addEventListener('mouseleave', function () { var o = openKf(); if (window.XPDual && mqWide.matches) XPDual.focus(o ? o.getAttribute('data-k') : null); });
  });
  document.addEventListener('xp:dual', function () { var o = openKf(); if (window.XPDual) XPDual.focus(o ? o.getAttribute('data-k') : null); });
  once($$('.kf, .fcol, .pt'), 'iv', .55);

  /* ==================== 1.0 → 2.0 ==================== */
  var evo = $('#evo2');
  function setRun() { $$('.ev-txa, .ev-txb').forEach(function (e) { e.style.setProperty('--run', Math.max(60, e.clientWidth - (mqPhone.matches ? 30 : 40)) + 'px'); }); }
  setRun(); window.addEventListener('resize', setRun);
  /* rows light up as they scroll in; hovering (or tapping) a row replays its before/after motion */
  $$('.er:not(.eh)', evo).forEach(function (r) {
    inView(r, function (v) { if (v) r.classList.add('lit'); else if (r.getBoundingClientRect().top > innerHeight) r.classList.remove('lit'); }, { threshold: .5 });
    function replay() { if (reduce || r.__rp) return; r.__rp = 1; r.classList.remove('lit'); void r.offsetWidth; r.classList.add('lit'); setTimeout(function () { r.__rp = 0; }, 1600); }
    r.addEventListener('mouseenter', replay);
    if (r.getAttribute('data-v') === 'blocks') {
      r.addEventListener('mouseenter', function () { cad && cad.classList.add('hl'); });
      r.addEventListener('mouseleave', function () { cad && cad.classList.remove('hl'); });
    }
  });

  /* ---------- block cadence: the section's lead visual (canvas 2D) ----------
     XPHERE 2.0 lane: the REAL Mainnet blocks, placed by their own timestamps on a 24-second window that glides in real time.
       Hover / drag scrubs: time holds, the nearest real block is inspected (number, UTC time, gap to the previous block,
       transactions) and its gap is bracketed; click opens it on XPScan. Every second has a tick on the ruler, so the
       regular one-second rhythm reads at a glance.
     XPHERE 1.0 lane: an honest SCHEMATIC of irregular block times (labelled as such) — no 1.0 values are shown or claimed. */
  var cad = $('#cad'), cv = $('#cadCv'), ctip = $('#cadTip'), cavg = $('.cad-avg', cad || document);
  var cadTouch = window.matchMedia('(hover: none)').matches;   /* 11/30: touch devices read "Tap the lane to inspect" (CSS shows the matching span) */
  var WIN = 24, skew = null, tDisp = 0, hold = null, ptr = null, hovB = null, cadVis = false, cadRaf = 0, arrived = 0;
  var PATTERN = [0, .6, .9, 3.7, 4.4, 4.6, 7.8, 8.4, 11.9, 12.3, 12.5, 12.9, 16.8, 18.1, 18.6, 22.4, 23.5, 24.6, 27.4, 27.8];   /* schematic only, repeats every 30 s */
  var g2 = cv && cv.getContext('2d'), CWd = 1, CHd = 1, dprC = 1, X0 = 0, X1 = 1, Y1 = 0, Y2 = 0, YR = 0, stackedC = false, CC = {};
  function cssv(n) { return getComputedStyle(cad).getPropertyValue(n).trim(); }
  function cadTheme() { if (!cad) return; CC = { tx: cssv('--tx'), tx2: cssv('--tx-2'), tx3: cssv('--tx-3'), line: cssv('--line-2'), line3: cssv('--line-3'), acc: cssv('--accent'), surf: cssv('--surface'), f: cssv('--m') || 'sans-serif' }; }
  function cadSize() {
    if (!cv) return;
    var r = cv.getBoundingClientRect(); CWd = Math.max(1, r.width); CHd = Math.max(1, r.height); dprC = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(CWd * dprC); cv.height = Math.round(CHd * dprC);
    stackedC = CWd < 640; WIN = stackedC ? 12 : 24;
    X0 = stackedC ? 12 : 150; X1 = CWd - (stackedC ? 30 : 40);
    Y1 = stackedC ? 44 : 52; Y2 = stackedC ? 112 : 118; YR = Y2 + (stackedC ? 30 : 34);
    var k1 = $('.cad-k1', cad), k2 = $('.cad-k2', cad);
    if (k1) k1.style.top = (stackedC ? Y1 - 34 : Y1 - 9) + 'px';
    if (k2) k2.style.top = (stackedC ? Y2 - 34 : Y2 - 9) + 'px';
    cadKick();
  }
  function xOf(t) { return X1 - (tDisp - t) / WIN * (X1 - X0); }
  function drop(age) { if (reduce || age < 0) return 0; return -22 * Math.exp(-age * 7) * Math.cos(age * 15); }     /* spring settle, analytic */
  function sq(x, y, s, fill, stroke, lw) { g2.beginPath(); if (g2.roundRect) g2.roundRect(x - s / 2, y - s / 2, s, s, 2); else g2.rect(x - s / 2, y - s / 2, s, s); if (fill) { g2.fillStyle = fill; g2.fill(); } if (stroke) { g2.strokeStyle = stroke; g2.lineWidth = lw || 1; g2.stroke(); } }
  function cadDraw() {
    if (!g2) return;
    var live = Date.now() / 1000 - (skew || 0);
    if (hold != null) tDisp += (hold - tDisp) * .25; else tDisp = tDisp ? tDisp + (live - tDisp) * (reduce ? 1 : .12) : live;
    g2.setTransform(dprC, 0, 0, dprC, 0, 0); g2.clearRect(0, 0, CWd, CHd);
    g2.font = '500 11px ' + CC.f; g2.textBaseline = 'middle';
    /* lanes */
    [Y1, Y2].forEach(function (y, i) { g2.beginPath(); g2.moveTo(X0, y); g2.lineTo(X1, y); g2.strokeStyle = i ? CC.line3 : CC.line; g2.lineWidth = 1; if (!i) g2.setLineDash([2, 4]); g2.stroke(); g2.setLineDash([]); });
    /* ruler: a tick per second glides with time; labels sit still at −5/−10/−15/−20 s from now */
    var t0 = Math.floor(tDisp);
    for (var k = 0; k <= WIN; k++) {
      var x = xOf(t0 - k); if (x < X0 - .5) continue;
      g2.beginPath(); g2.moveTo(x, YR - 4); g2.lineTo(x, YR); g2.strokeStyle = CC.line; g2.stroke();
    }
    for (var m = 5; m < WIN; m += 5) {
      var xm = xOf(tDisp - m); if (xm < X0 + 10) continue;
      g2.beginPath(); g2.moveTo(xm, YR - 8); g2.lineTo(xm, YR); g2.strokeStyle = CC.line3; g2.stroke();
      g2.fillStyle = CC.tx3; g2.textAlign = 'center'; g2.fillText('−' + m + ' s', xm, YR + 12);
    }
    g2.beginPath(); g2.moveTo(X0, YR); g2.lineTo(X1, YR); g2.strokeStyle = CC.line; g2.stroke();
    /* now line */
    g2.beginPath(); g2.moveTo(X1, Y1 - 22); g2.lineTo(X1, YR); g2.strokeStyle = CC.line3; g2.setLineDash([1, 3]); g2.stroke(); g2.setLineDash([]);
    g2.fillStyle = CC.tx3; g2.textAlign = 'center'; g2.fillText(hold != null ? 'paused' : 'now', X1, YR + 12);
    var pulse = reduce ? 0 : Math.max(0, 1 - (performance.now() - arrived) / 700);
    if (pulse > 0) { g2.beginPath(); g2.arc(X1, Y2, 6 + (1 - pulse) * 14, 0, 6.283); g2.strokeStyle = CC.acc; g2.globalAlpha = pulse * .7; g2.stroke(); g2.globalAlpha = 1; }
    /* 1.0 — schematic: hollow blocks at irregular gaps, dashed links */
    var base = Math.floor(tDisp / 30) * 30, xs = [];
    for (var r = -1; r <= 0; r++) PATTERN.forEach(function (pp) { var t = base + r * 30 + pp; if (t <= tDisp && tDisp - t <= WIN + 1) xs.push(t); });
    xs.sort(function (a, b) { return a - b; });
    var px = null;
    xs.forEach(function (t) {
      var x = xOf(t), y = Y1 + drop(tDisp - t); if (x < X0) { px = x; return; }
      if (px != null && px >= X0) { g2.beginPath(); g2.moveTo(px + 5, Y1); g2.lineTo(x - 5, Y1); g2.strokeStyle = CC.line3; g2.setLineDash([2, 3]); g2.stroke(); g2.setLineDash([]); }
      sq(x, y, 8, null, CC.tx3, 1.2); px = x;
    });
    /* 2.0 — real blocks */
    var list = blocks.filter(function (b) { return tDisp - b.ts <= WIN + 1 && b.ts <= tDisp + .5; }), prev = null, nearest = null, nd = 1e9;
    list.forEach(function (b, i) {
      var x = xOf(b.ts); if (x < X0 - 4) { prev = b; return; }
      var y = Y2 + drop(tDisp - b.ts), isNew = i === list.length - 1;
      if (prev) { var xp = Math.max(X0, xOf(prev.ts)); g2.beginPath(); g2.moveTo(xp + 6, Y2); g2.lineTo(x - 6, Y2); g2.strokeStyle = CC.tx3; g2.globalAlpha = .55; g2.stroke(); g2.globalAlpha = 1; }
      var s = 9 + Math.min(6, b.tx) * .5;
      sq(x, y, s, isNew ? CC.acc : CC.tx, null);
      if (ptr) { var d = Math.abs(ptr.x - x); if (d < nd) { nd = d; nearest = { b: b, x: x, prev: prev, i: i }; } }
      prev = b;
    });
    hovB = ptr && nearest && nd < 40 ? nearest : null;
    if (hovB) {
      var hb = hovB, x2 = hb.x;
      g2.beginPath(); g2.moveTo(x2, Y1 - 18); g2.lineTo(x2, YR); g2.strokeStyle = CC.acc; g2.globalAlpha = .5; g2.stroke(); g2.globalAlpha = 1;
      sq(x2, Y2, 20, null, CC.acc, 1.2);
      if (hb.prev) {
        var xa = xOf(hb.prev.ts), yb = Y2 + 17;
        if (xa >= X0) {
          g2.beginPath(); g2.moveTo(xa, yb - 4); g2.lineTo(xa, yb); g2.lineTo(x2, yb); g2.lineTo(x2, yb - 4); g2.strokeStyle = CC.acc; g2.stroke();
        }
      }
      cv.style.cursor = 'pointer';
    } else cv.style.cursor = ptr ? 'col-resize' : '';
    /* inspector: the held block, else the newest real block */
    var ib = hovB ? hovB.b : list[list.length - 1], ip = hovB ? hovB.prev : list[list.length - 2];
    if (ib && ctip.__n !== ib.n + (hovB ? 'h' : '')) {
      ctip.__n = ib.n + (hovB ? 'h' : '');
      ctip.classList.toggle('hold', !!hovB);
      ctip.innerHTML = '<span class="k">' + (hovB ? 'Inspecting' : 'Newest block') + '</span><b>Block #' + XP.group(ib.n) + '</b><span>' + new Date(ib.ts * 1000).toISOString().slice(11, 19) + ' UTC' + (ip ? ' · +' + (ib.ts - ip.ts) + ' s' : '') + '</span><span>' + ib.tx + (ib.tx === 1 ? ' transaction' : ' transactions') + '</span><em>' + (hovB ? (cadTouch ? 'Tap to open in XPScan ↗' : 'Click to open in XPScan ↗') : '<span class="hv-p"' + (cadTouch ? ' aria-hidden="true"' : '') + '>Hover the lane to inspect</span><span class="hv-t"' + (cadTouch ? '' : ' aria-hidden="true"') + '>Tap the lane to inspect</span>') + '</em>';
    }
    /* live average over the visible real blocks */
    if (cavg && list.length > 2) { var a0 = list[0], a1 = list[list.length - 1]; cavg.textContent = 'avg ' + ((a1.ts - a0.ts) / (list.length - 1)).toFixed(2) + ' s'; }
  }
  /* measured gaps between consecutive real blocks in memory (up to 120): how regular 2.0 really is */
  var chist = $('#cadHist');
  function cadHist() {
    if (!chist || blocks.length < 3) return;
    var bins = [0, 0, 0, 0], n = 0;
    for (var i = 1; i < blocks.length; i++) { if (blocks[i].n !== blocks[i - 1].n + 1) continue; var g = blocks[i].ts - blocks[i - 1].ts; bins[Math.max(0, Math.min(3, g - 1))]++; n++; }
    if (!n) return;
    var lab = ['1 s', '2 s', '3 s', '4 s+'], h = '<div class="t"><span>Measured gaps</span><span>' + n + ' blocks</span></div>';
    bins.forEach(function (c, i) { var pc = c / n * 100; h += '<div class="r"><span>' + lab[i] + '</span><i><b style="width:' + pc.toFixed(1) + '%"></b></i><span>' + (pc >= 10 ? pc.toFixed(0) : pc.toFixed(1)) + '%</span></div>'; });
    chist.innerHTML = h;
  }
  function cadFrame() { cadRaf = 0; cadDraw(); if (cadVis && !reduce && !document.hidden) cadRaf = requestAnimationFrame(cadFrame); }
  function cadKick() { if (!cadRaf && g2) cadRaf = requestAnimationFrame(cadFrame); }
  function cadData(live) {
    if (!blocks.length) return;
    var s2 = Date.now() / 1000 - blocks[blocks.length - 1].ts;
    skew = skew == null ? s2 : Math.min(skew, s2) * .2 + skew * .8;
    if (live) arrived = performance.now();
    cadHist(); cadKick();
  }
  if (cad && g2) {
    cadTheme(); cadSize();
    XP.on('theme', function () { setTimeout(function () { cadTheme(); cadKick(); }, 60); });
    var rsT; window.addEventListener('resize', function () { clearTimeout(rsT); rsT = setTimeout(cadSize, 120); });
    inView(cad, function (v) { cadVis = v; if (v) cadKick(); }, { threshold: 0 });
    function loc(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    var touchArm = null;
    cv.addEventListener('pointermove', function (e) { ptr = loc(e); if (hold == null) hold = tDisp; cadKick(); });
    cv.addEventListener('pointerdown', function (e) { ptr = loc(e); if (hold == null) hold = tDisp; cadKick(); });
    cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; ptr = null; hold = null; ctip.__n = null; cadKick(); });
    cv.addEventListener('click', function (e) {
      if (!hovB) return;
      if (e.pointerType === 'touch' || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) { if (touchArm !== hovB.b.n) { touchArm = hovB.b.n; return; } }
      window.open('https://xpscan.io/block/' + hovB.b.n, '_blank', 'noopener');
    });
    document.addEventListener('pointerdown', function (e) { if (!cad.contains(e.target) && hold != null) { ptr = null; hold = null; touchArm = null; cadKick(); } });
  }

  /* ==================== split bars (tokenomics) ==================== */
  $$('.tk-split').forEach(function (s) {
    once([s], 'in', .4);
    var bars = $$('.sp-bar i', s);
    $$('.tk-leg li', s).forEach(function (li, i) {
      li.addEventListener('mouseenter', function () { s.classList.add('hl'); bars.forEach(function (b, j) { b.classList.toggle('on', j === i); }); });
      li.addEventListener('mouseleave', function () { s.classList.remove('hl'); });
    });
  });

  /* ==================== participate visuals ==================== */
  var pvMine = $('.pv-mine'), pvUnion = $('.pv-union'), pvStake = $('.pv-stake');
  if (pvMine) { var mh = ''; for (var i = 0; i < 60; i++) mh += '<i></i>'; pvMine.innerHTML = mh; }
  function mineTick(n) {        /* 60 cells: each real block advances one step of the 60-block reward cycle */
    if (!pvMine || n == null) return;
    var k = n % 60; $$('i', pvMine).forEach(function (c, j) { c.className = j < k ? 'on' : (j === k ? 'hot' : ''); });
  }
  if (pvUnion) { var uh = ''; for (var u = 0; u < 31; u++) uh += '<i></i>'; pvUnion.innerHTML = uh;
    var ucells = $$('i', pvUnion), ut = 0;
    function uFill(keep) { clearInterval(ut); var j = 0; ut = setInterval(function () { if (j < ucells.length) ucells[j++].classList.add('on'); else { clearInterval(ut); if (!keep) setTimeout(uClear, 900); } }, 28); }
    function uClear() { clearInterval(ut); ucells.forEach(function (c) { c.classList.remove('on'); }); }
    var uPt = pvUnion.closest('.pt');
    uPt.addEventListener('mouseenter', function () { uFill(true); });
    uPt.addEventListener('mouseleave', uClear);
    if (!reduce) { var uio = inView(pvUnion, function (v) { if (v) { if (uio) uio.disconnect(); setTimeout(function () { if (!uPt.matches(':hover')) uFill(false); }, 300); } }, { threshold: .8 }); }
  }
  function drawStake(days) {
    if (!pvStake || !days.length) return;
    var L = days[days.length - 1], t = L.burned + L.distributed || 1;
    pvStake.innerHTML = '<span class="pv-bar"><i class="d"></i><i class="b"></i></span><span class="pv-cap">' + dstr(L.ts) + ' · <b>' + fmt(L.distributed) + ' XP</b> to stakers · <b>' + fmt(L.burned) + ' XP</b> burned</span>';
    var d = $('.d', pvStake), b = $('.b', pvStake);
    requestAnimationFrame(function () { requestAnimationFrame(function () { d.style.width = (L.distributed / t * 100) + '%'; b.style.width = (L.burned / t * 100) + '%'; }); });
  }

  /* ==================== Vault burn history (real) ==================== */
  var DIST = '0x24C5912B63a8B41DA80EBDC2115949fcbb41Fddf';
  var SETTLED = '0x0b88c5bd74fc625a4f651904bf835063c6a449220be319924685261fb7709dd5';   /* Settled(uint256 total, uint256 burned, uint256 distributed) */
  var FIRST = 44900000;            /* just before the Vault's first settlement (block 44,987,148) */
  var EPS = ['https://en-bkk.x-phere.com', 'https://en-hkg.x-phere.com'];
  function rpcAt(ep, body) {
    return fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function rpcAny(body, i) { i = i || 0; return rpcAt(EPS[i % EPS.length], body).then(function (j) { if (!j || j.error || (Array.isArray(j) ? false : j.result === undefined)) throw 0; return j; }).catch(function (e) { if (i + 1 < EPS.length) return rpcAny(body, i + 1); throw e; }); }
  function wei(hex) { var v = BigInt('0x' + hex); return Number(v / 100000000000000n) / 10000; }
  function onchain() {
    return rpcAny({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }).then(function (j) {
      var head = parseInt(j.result, 16), CH = 2500000, reqs = [];
      for (var from = FIRST; from <= head; from += CH) {
        reqs.push(rpcAny({ jsonrpc: '2.0', id: 2, method: 'eth_getLogs', params: [{ address: DIST, topics: [SETTLED], fromBlock: '0x' + from.toString(16), toBlock: '0x' + Math.min(head, from + CH - 1).toString(16) }] }));
      }
      return Promise.all(reqs);
    }).then(function (rs) {
      var logs = []; rs.forEach(function (r) { logs = logs.concat(r.result || []); });
      if (!logs.length) throw 0;
      var rows = logs.map(function (l) { var d = l.data.slice(2); return { n: parseInt(l.blockNumber, 16), tx: l.transactionHash, settled: wei(d.slice(0, 64)), burned: wei(d.slice(64, 128)), distributed: wei(d.slice(128, 192)) }; })
        .sort(function (a, b) { return a.n - b.n; });
      /* timestamps of those blocks, in batches */
      var batches = [];
      for (var i = 0; i < rows.length; i += 50) batches.push(rows.slice(i, i + 50));
      return Promise.all(batches.map(function (bs) {
        return rpcAny(bs.map(function (r, k) { return { jsonrpc: '2.0', id: k + 1, method: 'eth_getBlockByNumber', params: ['0x' + r.n.toString(16), false] }; }))
          .then(function (res) { var by = {}; res.forEach(function (x) { by[x.id] = x.result; }); bs.forEach(function (r, k) { var b = by[k + 1]; r.ts = b ? parseInt(b.timestamp, 16) : null; }); });
      })).then(function () { return { rows: rows.filter(function (r) { return r.ts; }), src: 'chain' }; });
    });
  }
  function keeper() {
    return fetch('https://stake.x-phere.com/data/stats.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var rows = (j.days || []).map(function (d) { return { ts: d.settledAt, settled: d.settled, burned: d.burned, distributed: d.distributed }; });
      if (!rows.length) throw 0; return { rows: rows, src: 'keeper' };
    });
  }
  var bh = { rows: [], src: null };
  function loadBurns() { return onchain().catch(function () { return keeper(); }); }
  var bhStarted = false;
  function startBurns() {
    if (bhStarted) return; bhStarted = true;
    loadBurns().then(function (d) { bh = d; drawBH(); drawBurnDetail(d.rows); drawStake(d.rows); })
      .catch(function () { var e = $('#bhEmpty'); if (e) e.textContent = 'Offline'; });
  }
  /* load once the page is idle (or the section is near) */
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1500); };
  if (document.readyState === 'complete') idle(startBurns, { timeout: 2500 }); else window.addEventListener('load', function () { idle(startBurns, { timeout: 2500 }); });
  inView($('#burnHist'), function (v) { if (v) startBurns(); }, { rootMargin: '600px 0px' });

  var bhSvg = $('#bhSvg'), bhTip = $('#bhTip'), bhPlot = $('#bhPlot'), bhAxis = $('#bhAxis'), bhSrc = $('#bhSrc'), bhEmpty = $('#bhEmpty');
  function nice(v) { var e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; }
  function kfmt(v) { return v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); }
  var bhCap = 1;
  function drawBH() {
    var rows = bh.rows; if (!bhSvg || !rows.length) return;
    bhEmpty.hidden = true;
    var W = 1000, H = 240, n = rows.length, cw = W / n, gap = Math.min(3, cw * .22);
    var vals = rows.map(function (r) { return r.burned; }).sort(function (a, b) { return b - a; });
    /* one settlement can be several times the rest (e.g. a catch-up); cap the scale there and mark the break */
    var cap = vals[0] > vals[1] * 1.6 ? vals[1] * 1.18 : vals[0];
    var step = 0, best = 1e9; [1, 2, 2.5, 5].forEach(function (m) { for (var e = 2; e <= 7; e++) { var st = m * Math.pow(10, e), d = Math.abs(cap / st - 4); if (d < best) { best = d; step = st; } } });
    var top = Math.ceil(cap / step) * step; bhCap = top;
    bhSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); bhSvg.innerHTML = '';
    var yl = '';
    for (var v = step; v <= top + 1e-6; v += step) { var y = H - v / top * H; el('line', { x1: 0, x2: W, y1: y, y2: y, 'class': 'gl', 'vector-effect': 'non-scaling-stroke' }, bhSvg); yl += '<span style="top:' + (y / H * 100) + '%">' + kfmt(v) + '</span>'; }
    yl += '<span style="top:100%">0</span>';
    var brk = '';
    rows.forEach(function (r, i) {
      var g = el('g', { 'class': 'col' }, bhSvg), x = i * cw + gap / 2, w = Math.max(1, cw - gap);
      var hb = Math.min(H, r.burned / top * H);
      el('rect', { x: x, y: 0, width: w, height: H, 'class': 'hit' }, g);
      el('rect', { x: x, y: H - hb, width: w, height: Math.max(.5, hb), 'class': 'bb' }, g);
      if (r.burned > top) brk += '<i class="bh-brk" style="left:' + ((i + .5) / n * 100) + '%"></i><span class="bh-brv" style="left:' + ((i + .5) / n * 100) + '%">' + kfmt(r.burned) + '</span>';
    });
    /* cumulative burn (right axis) */
    var cum = 0, tot = rows.reduce(function (a, r) { return a + r.burned; }, 0), cTop = nice(tot / 4) * Math.ceil(tot / nice(tot / 4)), d = '';
    rows.forEach(function (r, i) { cum += r.burned; d += (i ? 'L' : 'M') + ((i + .5) * cw).toFixed(1) + ' ' + (H - cum / cTop * H).toFixed(1); });
    el('path', { d: d, 'class': 'cum' }, bhSvg);
    var y2 = ''; for (var c = cTop / 2; c <= cTop + 1; c += cTop / 2) y2 += '<span style="top:' + ((1 - c / cTop) * 100) + '%">' + kfmt(c) + '</span>';
    $$('.bh-y, .bh-y2, .bh-brk, .bh-brv', bhPlot).forEach(function (x) { x.remove(); });
    bhPlot.insertAdjacentHTML('beforeend', '<div class="bh-y" aria-hidden="true">' + yl + '</div><div class="bh-y2" aria-hidden="true">' + y2 + '</div>' + brk);
    /* axis: first, middle, last settlement dates */
    var ix = [0, Math.floor((n - 1) / 2), n - 1];
    bhAxis.innerHTML = ix.map(function (i) { return '<span style="left:' + ((i + .5) / n * 100) + '%">' + dstr(rows[i].ts, true) + '</span>'; }).join('');
    var sum = $('#bhSum'); if (sum) sum.innerHTML = '<b>' + fmt(Math.floor(tot)) + ' XP</b> · ' + n + ' settlements';
    if (bh.src === 'chain') bhSrc.innerHTML = 'Source: <a href="https://xpscan.io/address/' + DIST + '" target="_blank" rel="noopener">RewardDistributor ' + short(DIST) + '</a> Settled events, read live from Mainnet';
    else bhSrc.innerHTML = 'Source: <a href="https://stake.x-phere.com/burn.html" target="_blank" rel="noopener">stake.x-phere.com</a> settlement feed';
    bhCols = $$('.col .bb', bhSvg); bhCum = $('.cum', bhSvg); bhLen = 0;
    try { bhLen = bhCum.getTotalLength(); } catch (e) {}
    if (bhCum && bhLen) bhCum.style.strokeDasharray = bhLen + ' ' + bhLen;
    bhBuild(bhP);
  }
  /* upgrade-1127: the history is built by the scroll — settlements rise left to right in date order as the chart comes up the
     screen, and the cumulative line draws behind them (reversible; reduced motion = drawn at once) */
  var bhCols = [], bhCum = null, bhLen = 0, bhP = XP.reduce ? 1 : 0;
  function bhBuild(p) {
    bhP = p; var n = bhCols.length; if (!n) return;
    var q = Math.max(0, Math.min(1, (p - .12) / .78)), k = Math.max(6, n * .22), head = q * (n + k);
    for (var i = 0; i < n; i++) {
      var v = Math.max(0, Math.min(1, (head - i) / k)), e = 1 - Math.pow(1 - v, 3);
      var t = e >= .999 ? '' : 'scaleY(' + e.toFixed(3) + ')';
      if (bhCols[i].__t !== t) { bhCols[i].__t = t; bhCols[i].style.transform = t; }
    }
    if (bhCum && bhLen) bhCum.style.strokeDashoffset = (bhLen * (1 - q)).toFixed(1);
    var fig = $('#burnHist'); if (fig) fig.classList.toggle('built', q >= 1);
  }
  if ($('#burnHist') && XP.progress) XP.progress($('#burnHist'), function (p) { bhBuild(p); }, 'center', false);
  if (bhPlot) {
    function hit(e) {
      if (!bh.rows.length) return;
      var r = bhPlot.getBoundingClientRect(), x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left, n = bh.rows.length, i = Math.max(0, Math.min(n - 1, Math.floor(x / r.width * n))), row = bh.rows[i];
      $$('.col', bhSvg).forEach(function (g, j) { g.classList.toggle('on', j === i); }); bhSvg.classList.add('hov');
      var cu = 0; for (var q = 0; q <= i; q++) cu += bh.rows[q].burned;
      bhTip.innerHTML = '<b>' + dstr(row.ts, true) + '</b><br><span class="e">Burned ' + fmt(row.burned, 2) + ' XP</span><br>To stakers ' + fmt(row.distributed, 2) + ' XP<br>Cumulative ' + fmt(cu) + ' XP' + (row.n ? '<br>Block #' + XP.group(row.n) : '');
      bhTip.classList.add('on');
      var tw = bhTip.offsetWidth, cx = (i + .5) / n * r.width, left = Math.max(0, Math.min(r.width - tw, cx - tw / 2));
      bhTip.style.transform = 'translate(' + left + 'px,' + Math.max(6, (1 - Math.min(1, row.burned / bhCap)) * r.height - bhTip.offsetHeight - 12) + 'px)';
    }
    function out() { bhSvg.classList.remove('hov'); bhTip.classList.remove('on'); }
    bhPlot.addEventListener('pointermove', hit); bhPlot.addEventListener('pointerdown', hit); bhPlot.addEventListener('pointerleave', out);
  }

  /* ==================== roadmap progress ====================
     The rail fills to the real status — through the delivered phases into the one in progress — once, when the roadmap
     scrolls in (not tied to scroll position). Works for the vertical rail (desktop + phones) and a horizontal one. */
  var track = $('#rmTrack'), fill = $('#rmFill'), head = $('#rmHead'), rail = $('.rm-rail'), cols = $$('.rm-col', track);
  function vert() { var r = rail.getBoundingClientRect(); return r.height > r.width; }
  function rmReach() {
    var now = $('.rm-col.now .rm-dot', track), rr = rail.getBoundingClientRect(), nr = now.getBoundingClientRect();
    return vert() ? (nr.top + nr.height / 2 - rr.top) / Math.max(1, rr.height) : (nr.left + nr.width / 2 - rr.left) / Math.max(1, rr.width);
  }
  function rmSet(p) {
    var v = vert(), reach = rmReach() * p, rr = rail.getBoundingClientRect(), L = v ? rr.height : rr.width;
    fill.style.transform = v ? 'scaleY(' + reach + ')' : 'scaleX(' + reach + ')';
    head.style.transform = v ? 'translateY(' + (reach * L) + 'px)' : 'translateX(' + (reach * L) + 'px)';
    head.style.opacity = p > .01 ? 1 : 0;
    cols.forEach(function (c) {
      var d = $('.rm-dot', c).getBoundingClientRect(), pos = v ? (d.top + d.height / 2 - rr.top) : (d.left + d.width / 2 - rr.left);
      c.classList.toggle('reached', pos <= reach * L + 2);
    });
  }
  /* upgrade-1127: the rail is tied to the scroll — it travels through the delivered phases and stops at the one in progress
     while the roadmap crosses the screen (reversible; reduced motion = full at once). Geometry is read once per size. */
  var rmG = null;
  /* layout offsets, not client rects: the columns may still be mid-reveal (translated) when this is first read */
  function rmOff(el) { var x = 0, y = 0; while (el && el !== track) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x: x, y: y }; }
  function rmGeo() {
    var v = vert(), ro = rmOff(rail), L = v ? rail.offsetHeight : rail.offsetWidth;
    var pos = cols.map(function (c) { var d = $('.rm-dot', c), o = rmOff(d); return v ? (o.y + d.offsetHeight / 2 - ro.y) : (o.x + d.offsetWidth / 2 - ro.x); });
    var ni = cols.indexOf($('.rm-col.now', track));
    rmG = { v: v, L: L, pos: pos, reach: ni > -1 ? pos[ni] / Math.max(1, L) : 1 };
  }
  function rmPaint(p) {
    if (!rmG) rmGeo();
    var reach = rmG.reach * p;
    fill.style.transform = rmG.v ? 'scaleY(' + reach.toFixed(4) + ')' : 'scaleX(' + reach.toFixed(4) + ')';
    head.style.transform = rmG.v ? 'translateY(' + (reach * rmG.L).toFixed(1) + 'px)' : 'translateX(' + (reach * rmG.L).toFixed(1) + 'px)';
    head.style.opacity = p > .01 ? 1 : 0;
    cols.forEach(function (c, i) { c.classList.toggle('reached', rmG.pos[i] <= reach * rmG.L + 2); });
  }
  if (track) {
    var rmLast = reduce ? 1 : 0;
    if (XP.progress) XP.progress(track, function (p) { rmLast = Math.max(0, Math.min(1, (p - .18) / .62)); rmPaint(rmLast); }, 'center', false);
    else rmSet(1);
    window.addEventListener('resize', function () { rmG = null; rmPaint(rmLast); });
    document.fonts && document.fonts.ready.then(function () { rmG = null; rmPaint(rmLast); });
  }
})();

/* ==================== 11/27 motion (home only; transform/opacity only, honours reduced motion) ====================
   - Hero scroll-out: the split headline's two lines drift apart at different depths and the copy eases back as the
     hero leaves (the orbit already flattens in home-orbit.js). Fine pointers and touch alike; off with reduced motion.
   - Product stage: rises in once when the showcase enters; on a fine pointer it tilts a few degrees toward the cursor
     (CSS transition = the spring). Uses individual translate/scale + transform, so core's reveal and this never collide. */
(function () {
  'use strict';
  var XP = window.XP; if (!XP) return;
  var reduce = XP.reduce, root = document.documentElement;
  var hero = document.getElementById('hero');
  if (hero && !reduce) {
    var l1 = hero.querySelector('.h1 .l1'), l2 = hero.querySelector('.h1 .l2'), copy = hero.querySelector('.copy');   /* opacity on the wrapper: its children carry the .rise intro animation, which would win over inline styles */
    var raf = 0, lastP = -1;
    function frame() {
      raf = 0;
      var h = hero.offsetHeight || 1, p = Math.max(0, Math.min(1, (window.scrollY || 0) / h));
      if (Math.abs(p - lastP) < .001) return; lastP = p;
      var e = p * p * (3 - 2 * p);   /* smoothstep: still at rest, then a gentle pull */
      /* upgrade-1127: where the two lines stack (≤900) line 1 would drift down into line 2 — there they part sideways and line 1 lifts */
      var stacked = window.innerWidth <= 900;
      if (l1) l1.style.transform = p ? 'translate3d(' + (-e * 18).toFixed(1) + 'px,' + (stacked ? -e * h * .03 : e * h * .16).toFixed(1) + 'px,0)' : '';
      if (l2) l2.style.transform = p ? 'translate3d(' + (e * 18).toFixed(1) + 'px,' + (-e * h * .03).toFixed(1) + 'px,0)' : '';   /* never down into the figures row */
      var q = Math.max(0, (p - .3) / .7), f = q * q * (3 - 2 * q);   /* CTAs stay at full strength while they are comfortably in view */
      if (copy) copy.style.opacity = f ? (1 - f * .85).toFixed(3) : '';
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { lastP = -1; onScroll(); });
    onScroll();
  }

  var apx = document.getElementById('apx'), frameEl = apx && apx.querySelector('.stage-frame');
  if (apx && frameEl) {
    if (!reduce && 'IntersectionObserver' in window) {
      apx.classList.add('pre');
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { apx.classList.add('in'); io.disconnect(); } }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
      io.observe(apx);
    }
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!reduce && fine.matches) {
      var stage = apx.querySelector('.apx-stage'), tr = 0, tx = 0, ty = 0;
      function tilt() { tr = 0; frameEl.style.transform = 'perspective(1400px) rotateX(' + ty.toFixed(2) + 'deg) rotateY(' + tx.toFixed(2) + 'deg)'; }
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        tx = nx * 5; ty = -ny * 4; if (!tr) tr = requestAnimationFrame(tilt);
      });
      stage.addEventListener('pointerleave', function () { tx = ty = 0; if (!tr) tr = requestAnimationFrame(tilt); });
    }
  }
})();

/* ==================== upgrade-1127: scroll scenes (home only) ====================
   Built on core.js XP.progress (one rAF, IO-gated). Every scene is gated on html.xp-m (motion allowed) and degrades to
   the static page without JS or with reduced motion; nothing here changes copy.
   1. Finance — the lede is read by the scroll (once): words come to full ink as it rises, and each clause lights the row it
      describes (yield → Staking Vault, stable value → Stablecoins, identity → Digital Identity).
   2. Apps — desktop: the featured showcase pins for ~1.5 screens; the scroll walks Xmarket → Xeffy → Phos, each item's
      hairline fills with its share of the scroll and the product screen changes with it. Hover still previews.
   3. Key features — desktop: the diagram stays put while the four features pass the middle of the screen; the one in the
      middle opens and the 3D diagram focuses the layer it is about. Rows are held at the tallest open height (no shifts). */
(function () {
  'use strict';
  var XP = window.XP; if (!XP || !XP.progress) return;
  var $ = XP.$, $$ = XP.$$, reduce = XP.reduce, root = document.documentElement;
  var motion = !reduce && root.classList.contains('xp-m');
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ---------- 1. finance: reading line ---------- */
  var fr = $('#finRead'), fin = $('#finance');
  if (fr && fin && motion) {
    XP.splitWords(fr);
    var ws = $$('.w', fr), rows = $$('.fcol', fin), lit = -1;
    var key = function (w) { return w.textContent.toLowerCase().replace(/[^a-z]/g, ''); };
    var starts = ['yield', 'stable', 'identity'].map(function (k) { for (var i = 0; i < ws.length; i++) if (key(ws[i]) === k) return i; return -1; });
    fin.classList.add('reading');
    XP.progress(fr, function (p) {
      var n = Math.max(lit, Math.round(clamp((p - .3) / .62) * ws.length));   /* latches: once read, it stays read */
      if (n === lit) return;
      var a = Math.min(n, lit < 0 ? 0 : lit), b = Math.max(n, lit < 0 ? ws.length : lit);
      for (var i = a; i < b; i++) ws[i].classList.toggle('on', i < n);
      lit = n;
      rows.forEach(function (r, k) {
        var on = starts[k] > -1 && n > starts[k];
        if (on && !r.classList.contains('lit')) { var l = $('.lot', r); if (l && l.__lot) l.__lot.play(); }   /* the row's own icon answers */
        r.classList.toggle('lit', on);
      });
    }, 'center', false);
  }

  /* ---------- 2. apps: pinned walk through the featured three ---------- */
  var scene = $('#apxScene'), apx = $('#apx');
  if (scene && apx && apx.__show) {
    var items = $$('.apf', apx), bars = items.map(function (it) { return $('.apf-bar i', it); });
    var mqPin = window.matchMedia('(min-width: 961px) and (min-height: 600px)');
    var setPin = function () {
      var on = motion && mqPin.matches;
      scene.classList.toggle('on', on); apx.classList.toggle('pinned', on);
      if (!on) bars.forEach(function (b) { if (b) b.style.transform = ''; });
    };
    setPin();
    if (mqPin.addEventListener) mqPin.addEventListener('change', setPin);
    XP.progress(scene, function (p) {
      if (!apx.classList.contains('pinned')) return;
      var n = items.length, f = Math.min(n - 1e-4, p * n), i = Math.floor(f), seg = f - i;
      if (apx.__cur() !== i) apx.__show(i);
      bars.forEach(function (b, j) { if (b) b.style.transform = 'scaleX(' + (j < i ? 1 : j > i ? 0 : seg).toFixed(4) + ')'; });
      scene.style.setProperty('--sp', p.toFixed(4));
    }, 'pin', false);
  }

  /* ---------- 3. key features: scroll focus ---------- */
  var side = $('#kfSide'), body = $('#featBody');
  if (side && body && 'IntersectionObserver' in window) {
    var kfs = $$('.kf', side), mqF = window.matchMedia('(min-width: 961px) and (min-height: 600px)');
    var userAt = 0, kio = null, H = 0;
    side.addEventListener('click', function (e) { if (e.isTrusted) userAt = performance.now(); }, true);
    var measure = function () {
      side.classList.add('kf-measure');
      var h = 0; kfs.forEach(function (k) { h = Math.max(h, k.getBoundingClientRect().height); });
      side.classList.remove('kf-measure');
      side.style.setProperty('--kf-h', Math.ceil(h + 6) + 'px');
      H = side.getBoundingClientRect().height;
    };
    var activate = function (kf) {
      if (performance.now() - userAt < 1600 || kf.classList.contains('open')) return;
      var plus = $('.kf-plus', kf); if (plus) plus.click();
    };
    var setF = function () {
      var on = motion && mqF.matches;
      side.classList.toggle('kf-scroll', on); body.classList.toggle('kf-scene', on);
      if (on) {
        measure();
        if (!kio) {
          kio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && side.classList.contains('kf-scroll')) activate(e.target); }); }, { rootMargin: '-46% 0px -46% 0px' });
          kfs.forEach(function (k) { kio.observe(k); });
        }
      } else side.style.removeProperty('--kf-h');
    };
    setF();
    if (mqF.addEventListener) mqF.addEventListener('change', setF);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (side.classList.contains('kf-scroll')) measure(); }, 200); });
    if (document.fonts) document.fonts.ready.then(function () { if (side.classList.contains('kf-scroll')) measure(); });
    /* the rail beside the list: 0 when the first feature reaches the middle of the screen, 1 when the last one does */
    XP.progress(side, function (p) {
      if (!H) return;
      var vh = innerHeight, top = vh - p * (vh + H), h0 = H / kfs.length;
      side.style.setProperty('--kp', clamp((vh / 2 - top - h0 / 2) / Math.max(1, H - h0)).toFixed(4));
    }, 'through', false);
  }
})();

/* 11/30 (5) Mello: Key features — each row's icon and +/× button sit on the title line ("Dual chain", "Cancun EVM" …).
   CSS alone can't do it because the title size changes with the viewport, so measure the title's centre and
   nudge the icon / button with the `translate` property (composes with any transform; no layout shift). */
(function () {
  var rows = [].slice.call(document.querySelectorAll('.kf'));
  if (!rows.length) return;
  function align() {
    rows.forEach(function (row) {
      var t = row.querySelector('.kf-foot b'); if (!t) return;
      [row.querySelector('.kf-ic'), row.querySelector('.kf-top')].forEach(function (el) {
        if (!el) return;
        el.style.translate = '';
        var tr = t.getBoundingClientRect(), er = el.getBoundingClientRect();
        if (!tr.height || !er.height) return;
        var dy = Math.round((tr.top + tr.height / 2) - (er.top + er.height / 2));
        if (Math.abs(dy) > 1) el.style.translate = '0 ' + dy + 'px';
      });
    });
  }
  var raf = 0, sched = function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(align); };
  align();
  window.addEventListener('resize', sched);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sched);
  if (window.ResizeObserver) { var ro = new ResizeObserver(sched); rows.forEach(function (r) { var t = r.querySelector('.kf-foot'); if (t) ro.observe(t); }); }
  rows.forEach(function (r) { r.addEventListener('transitionend', sched); });
})();
