/* XPHERE site — union.js (union.html only). Runs after core.js (window.XP).
   Every graphic is built from facts already on the page: 31 slots (26 member slots — Tamsa API 2026-12-22 — + 4 Foundation interim nodes = live xp_getCouncilSize 30; 1 empty), 35M XP stake (1M at application),
   40/40/20 block rewards, 50/20/20/10 fees, a reward every 60 blocks (live block height), −26.28% emission a year.
   Modules: seat/cell builders · live 60-block cycle · role diagram seat sweep · overview word light · section index ·
   reward flow map · emission chart · registration stepper. */
(function () {
  'use strict';
  var XP = window.XP || {}, reduce = !!XP.reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var NS = 'http://www.w3.org/2000/svg';
  function f(n) { return (Math.round(n * 10) / 10).toString(); }

  /* ---------- cell builders ---------- */
  function cells(el, n, cls) {
    if (!el) return [];
    var out = [];
    for (var i = 0; i < n; i++) { var c = document.createElement('i'); var k = cls ? cls(i) : ''; if (k) c.className = k; c.style.setProperty('--k', i); el.appendChild(c); out.push(c); }
    return out;
  }
  var seats = cells($('#rlSeats'), 31);
  cells($('#bnSeats'), 31, function (i) { return i < 26 ? '' : i === 26 ? 'me' : 'o'; });
  cells($('#cells'), 31, function (i) { return i < 26 ? '' : i < 30 ? 'im' : 'o'; }).forEach(function (c, i) { if (i >= 30) c.style.setProperty('--k', i - 30); });   /* 26 member slots · 4 interim nodes (hatched) · 1 empty */
  cells($('#qMeter'), 35);
  /* governance votes: one cell per member, not per slot ("Each member holds one vote" — 12 members holding 26 slots,
     docs/union-members.html + docs/faq.html, 2026-11-27) + the Foundation's tie-break cell */
  var gv = $('#gvVotes'); if (gv) { cells(gv, 12); var fd = document.createElement('i'); fd.className = 'fd'; gv.appendChild(fd); }
  var cycA = cells($('#bkCyc'), 60), cycB = cells($('#fxCyc'), 60);
  var em = $('#fxEm'); if (em) for (var y = 0; y < 8; y++) { var b = document.createElement('i'); b.style.height = (100 * Math.pow(1 - .2628, y)).toFixed(1) + '%'; em.appendChild(b); }

  /* 11/27: seat / vote rows fill in sequence once when they scroll into view (.sq → .in, then cleared so hovers keep their own timing) */
  (function () {
    if (reduce || !('IntersectionObserver' in window)) return;
    var rows = (document.documentElement.classList.contains('xp-m') ? ['#bnSeats', '#gvVotes'] : ['#cells', '#bnSeats', '#gvVotes']).map(function (s) { return $(s); }).filter(Boolean);
    rows.forEach(function (r) { $$('i', r).forEach(function (c, i) { c.style.setProperty('--s', i); }); r.classList.add('sq'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var r = e.target, n = r.children.length; r.classList.add('in');
        setTimeout(function () { r.classList.remove('sq', 'in'); }, n * 24 + 700);
      });
    }, { threshold: .6 });
    rows.forEach(function (r) { io.observe(r); });
  })();

  /* ---------- live: position in the 60-block reward cycle (from the real block height) ---------- */
  var bk = $('#bk'), lastSweep = 0;
  function cycle(n) {
    if (n == null || !isFinite(n)) return;
    var p = n % 60 || 60;
    if (bk) bk.textContent = p;
    [cycA, cycB].forEach(function (set) { set.forEach(function (c, i) { c.className = i < p - 1 ? 'f' : i === p - 1 ? 'c' : ''; }); });
  }
  var dia = $('#roleDia'), diaVis = false;
  if (dia && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { diaVis = es[0].isIntersecting; }).observe(dia);
  function sweep() {   /* each new Main Chain block: a validation round passes over the 31 seats (throttled) */
    if (reduce || !diaVis) return;
    var t = performance.now(); if (t - lastSweep < 2600) return; lastSweep = t;
    seats.forEach(function (s) { s.classList.remove('sw'); }); void dia.offsetWidth;
    seats.forEach(function (s) { s.classList.add('sw'); });
  }
  if (XP.on) {
    XP.on('stats', function (s) { if (s && s.block != null) cycle(s.block); });
    XP.on('block', function (n) { cycle(n); sweep(); });
  }


  /* ---------- one shared tooltip behaviour (opaque .xtip, real data only, times in UTC) ---------- */
  function tipAt(tip, host, x, y, html) {
    if (!tip) return;
    if (html == null) { tip.classList.remove('on'); return; }
    if (tip.__h !== html) { tip.innerHTML = html; tip.__h = html; }
    var hw = host.clientWidth, tw = tip.offsetWidth, th = tip.offsetHeight;
    var lx = Math.max(4, Math.min(hw - tw - 4, x - tw / 2)), ly = y - th - 14;
    if (host.getBoundingClientRect().top + ly < 112) ly = y + 18;   /* only drop below when it would hide under the header */
    tip.style.transform = 'translate(' + Math.round(lx) + 'px,' + Math.round(ly) + 'px)';
    tip.classList.add('on');
  }
  function utc(ts) { return new Date(ts * 1000).toISOString().slice(11, 19) + ' UTC'; }
  var BLK = {};                                   /* real block timestamps by number (backfill + live) */
  if (XP.on) {
    XP.on('history', function (list) { list.forEach(function (b) { BLK[parseInt(b.number, 16)] = parseInt(b.timestamp, 16); }); });
    XP.on('blockdata', function (b) { BLK[parseInt(b.number, 16)] = parseInt(b.timestamp, 16); });
  }

  /* hover a cycle cell: the real block it stands for (number + UTC time when known) or how far ahead it is */
  var curN = null;
  if (XP.on) { XP.on('stats', function (s) { if (s && s.block != null) curN = s.block; }); XP.on('block', function (n) { curN = n; }); }
  function cycTip(row, tipEl, host) {
    if (!row || !tipEl || !host) return;
    function at(e) {
      var r = row.getBoundingClientRect(), hr = host.getBoundingClientRect();
      var k = Math.max(0, Math.min(59, Math.floor((e.clientX - r.left) / r.width * 60)));
      if (curN == null) { tipAt(tipEl, host, 0, 0, null); return; }
      var p = curN % 60 || 60, n = curN - (p - 1) + k, html;
      if (k < p) html = '<b>Block #' + XP.group(n) + '</b><span>' + (k + 1) + ' of 60 in this cycle</span>' + (BLK[n] ? '<span>' + utc(BLK[n]) + '</span>' : '');
      else html = '<b>Block #' + XP.group(n) + '</b><span>In ' + (n - curN) + ' block' + (n - curN === 1 ? '' : 's') + '</span>';
      tipAt(tipEl, host, e.clientX - hr.left, r.top - hr.top, html);
    }
    row.addEventListener('pointermove', at); row.addEventListener('pointerdown', at);
    row.addEventListener('pointerleave', function () { tipAt(tipEl, host, 0, 0, null); });
  }
  cycTip($('#fxCyc'), $('#cycTip'), $('#fxCycIt'));

  /* ---------- role diagram · Main Chain: the newest real blocks land on a rail (one square per block) ---------- */
  (function () {
    var box = $('#rlChain'); if (!box) return;
    var row = document.createElement('span'); row.className = 'rl-row'; box.insertBefore(row, box.firstChild);
    var N = 9, seen = false;
    for (var i = 0; i < N; i++) row.appendChild(document.createElement('i'));
    function land() {
      $$('i.nw', row).forEach(function (o) { o.classList.remove('nw'); });
      var c = document.createElement('i'); c.className = 'f nw'; row.appendChild(c);
      while (row.children.length > N) row.removeChild(row.firstElementChild);
      if (!reduce) { row.classList.remove('go'); void row.offsetWidth; row.classList.add('go'); }
    }
    if (XP.on) {
      XP.on('stats', function (s) { if (s && s.block != null && !seen) { seen = true; $$('i', row).forEach(function (c) { c.className = 'f'; }); } });
      XP.on('block', land);
    }
  })();

  /* ---------- hero seat arc (page-local renderer): 31 seats on three arcs (9/10/12).
     Members = 26 registered member slots (Tamsa API, 2026-12-22) (solid); seats above 26 that the live council fills are the
     Foundation's interim nodes (hatched ember, as in the "4 interim nodes" tile); the rest are open (outline).
     Each new Main Chain block sweeps a validation round across the lit seats. ---------- */
  (function () {
    var cv = $('#uSeats'); if (!cv) return;
    var x = cv.getContext('2d'), MEM = 26, council = null, landT = -1e9, introT = reduce || !('IntersectionObserver' in window) ? -1e9 : -1, INTRO = 1700, seats = [], W = 0, H = 0, dpr = 1, vis = true, raf = 0, hatch = null;
    var MARK = new Path2D('M255.99 213.612 C254.687 185.112 219.662 142.844 200.545 121.863 C187.258 107.292 171.293 91.662 154.804 77.347 C163.154 71.682 171.162 66.879 178.544 63.09 C190.935 75.033 199.06 91.575 200.545 109.394 C211.559 97.313 222.065 84.669 231.456 71.375 C240.054 59.024 248.12 46.175 253.107 31.925 C258.494 16.617 257.81 0.272 237.761 0.002 C230.925 -0.064 224.183 1.506 217.667 3.491 C209.754 5.952 202.125 9.186 194.64 12.792 C186.567 16.705 178.785 21.012 171.024 25.677 C161.451 31.444 152.176 37.62 142.988 44.182 C138.045 47.716 133.036 51.446 127.998 55.337 C122.953 51.446 117.951 47.716 113.008 44.182 C103.828 37.62 94.546 31.444 84.973 25.677 C77.219 21.012 69.429 16.705 61.356 12.792 C53.872 9.186 46.242 5.944 38.329 3.491 C31.827 1.506 25.079 -0.056 18.243 0.002 C-1.807 0.272 -2.484 16.617 2.904 31.925 C7.898 46.175 15.957 59.016 24.555 71.375 C33.939 84.676 44.451 97.313 55.466 109.394 C56.951 91.575 65.076 75.04 77.466 63.09 C84.848 66.879 92.857 71.682 101.207 77.347 C84.718 91.67 68.76 107.292 55.466 121.863 C37.579 141.683 20.529 162.635 8.364 186.462 C3.369 196.762 -4.216 214.158 2.911 224.744 C11.363 236.161 32.075 229.993 43.308 226.116 C68.403 216.896 91.19 202.486 113.016 187.082 C95.558 183.44 80.175 173.344 69.859 159.554 C81.952 141.23 105.56 116.074 128.012 97.626 C150.479 116.089 174.06 141.216 186.167 159.554 C175.85 173.336 160.468 183.44 143.002 187.082 C163.372 201.515 184.623 214.911 207.752 224.255 C223.04 230.511 256.317 240.126 255.998 213.626 Z');
    function tk(n) { return getComputedStyle(cv).getPropertyValue(n).trim(); }
    function layout() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var cx = W / 2, cy = H - 24, R2 = Math.min(W * .36, H - 52), rows = [9, 10, 12], radii = [R2 * .58, R2 * .79, R2], A0 = Math.PI * .06;
      seats = [];
      rows.forEach(function (cnt, ri) { for (var i = 0; i < cnt; i++) { var a = Math.PI - A0 - i / (cnt - 1) * (Math.PI - 2 * A0); seats.push({ x: cx + Math.cos(a) * radii[ri], y: cy - Math.sin(a) * radii[ri], a: a, r: ri }); } });
      seats.sort(function (p, q) { return (q.a - p.a) || (p.r - q.r); });
      seats.cx = cx; seats.cy = cy; seats.R = R2; seats.radii = radii; seats.A0 = A0;
      hatch = null; draw();
    }
    function pattern(col) {
      var p = document.createElement('canvas'), s = Math.round(4 * dpr); p.width = p.height = s;
      var c = p.getContext('2d'); c.strokeStyle = col; c.lineWidth = 1.1 * dpr;
      c.beginPath(); c.moveTo(0, s); c.lineTo(s, 0); c.moveTo(-1, 1); c.lineTo(1, -1); c.moveTo(s - 1, s + 1); c.lineTo(s + 1, s - 1); c.stroke();
      var pt = x.createPattern(p, 'repeat');
      if (pt && pt.setTransform && window.DOMMatrix) pt.setTransform(new DOMMatrix().scale(1 / dpr));
      return pt;
    }
    function draw() {
      raf = 0;
      if (!W) return;
      var now = performance.now(), wa = reduce ? 9 : (now - landT) / 1000, it = introT < -1 ? 1e9 : introT < 0 ? 0 : now - introT;
      function ease(v) { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); }
      var red = tk('--tk-red'), emb = tk('--live'), ln = tk('--line-2'), ln3 = tk('--line-3'), hi = tk('--accent-2'), brand = tk('--brand');
      if (!hatch) hatch = pattern(emb);
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      x.fillStyle = ln; x.fillRect(seats.cx - seats.R - 14, seats.cy + 6, (seats.R + 14) * 2, 1);
      x.strokeStyle = ln; x.lineWidth = 1;
      var pa = ease(it / 900), a0 = Math.PI + seats.A0 * .5, a1 = -seats.A0 * .5 + Math.PI * 2;   /* intro: guide arcs draw left → right */
      if (pa > 0) seats.radii.forEach(function (rr, ri) { var q = ease((it - ri * 90) / 900); if (q <= 0) return; x.beginPath(); x.arc(seats.cx, seats.cy, rr, a0, a0 + (a1 - a0) * q); x.stroke(); });
      var sw = Math.min(seats.radii[0] * .52, 30), sc = sw / 256;
      var ma = ease((it - 250) / 600);
      if (ma > 0) { x.save(); x.globalAlpha = ma; x.translate(seats.cx - sw / 2, seats.cy - sw * 231.3 / 256 - 4 + (1 - ma) * 6); x.scale(sc, sc); x.fillStyle = brand; x.fill(MARK); x.restore(); }
      var lit = council == null ? MEM : Math.min(31, council), mem = Math.min(MEM, lit);
      seats.forEach(function (st, i) {
        var kind = i < mem ? 'm' : i < lit ? 'i' : 'o', r0 = Math.max(3.5, Math.min(5.5, seats.R / 34)), q = ease((it - 160 - i * 34) / 420), r = r0 * (.35 + .65 * q);
        if (q <= 0) return;   /* intro: seats take their places in order, left → right */
        x.globalAlpha = q;
        x.beginPath(); x.arc(st.x, st.y, r, 0, Math.PI * 2);
        if (kind === 'm') { x.fillStyle = red; x.fill(); }
        else if (kind === 'i') { x.fillStyle = hatch; x.fill(); x.strokeStyle = emb; x.lineWidth = 1.2; x.stroke(); }
        else { x.beginPath(); x.arc(st.x, st.y, r - .5, 0, Math.PI * 2); x.strokeStyle = ln3; x.lineWidth = 1; x.stroke(); }
        x.globalAlpha = 1;
        if (i === hov) { x.beginPath(); x.arc(st.x, st.y, r0 + 4, 0, Math.PI * 2); x.strokeStyle = tk('--accent'); x.lineWidth = 1.4; x.stroke(); }   /* hovered / tapped seat */
        if (kind !== 'o' && wa < 1.4) {
          var ph = wa * 1.5 - (1 - st.a / Math.PI) * .9 - .05, w = Math.exp(-ph * ph * 60);
          if (w > .03) { x.globalAlpha = w * .85; x.beginPath(); x.arc(st.x, st.y, r + 1.5, 0, Math.PI * 2); x.fillStyle = hi; x.fill(); x.globalAlpha = 1; }
        }
      });
      if (!reduce && vis && (wa < 1.4 || it < INTRO)) raf = requestAnimationFrame(draw);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(draw); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && introT === -1) introT = performance.now() + 350; if (vis) kick(); }).observe(cv);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(cv); else window.addEventListener('resize', layout);
    if (XP.on) {
      XP.on('stats', function (s) { if (s && s.council != null && +s.council !== council) { council = +s.council; kick(); } });
      XP.on('block', function () { landT = performance.now(); kick(); });
      XP.on('theme', function () { hatch = null; requestAnimationFrame(draw); });
    }
    /* hover / tap: what each seat is (member slot · Foundation interim node · open slot), with the live council size */
    var box = $('#uSeatsBox'), tip = $('#uSeatTip'), hov = -1;
    function seatAt(ex, ey) {
      var r = cv.getBoundingClientRect(), px = ex - r.left, py = ey - r.top, best = -1, bd = 1e9;
      seats.forEach(function (st, i) { var d = Math.hypot(st.x - px, st.y - py); if (d < bd) { bd = d; best = i; } });
      return bd < 16 ? best : -1;
    }
    function show(i) {
      if (i < 0 || !seats[i]) { tipAt(tip, box, 0, 0, null); return; }
      var lit = council == null ? MEM : Math.min(31, council), mem = Math.min(MEM, lit);
      var kind = i < mem ? 'Member slot' : i < lit ? 'Foundation interim node' : 'Open slot';
      var note = i < mem ? '' : i < lit ? '<em>Earnings burned until a member takes it</em>' : '<em>Open for a new member</em>';
      tipAt(tip, box, seats[i].x, seats[i].y, '<b>Seat ' + (i + 1) + ' of 31</b><span>' + kind + '</span>' + (council != null ? '<span>Council now: ' + council + ' validators</span>' : '') + note);
    }
    if (box) {
      box.addEventListener('pointermove', function (e) { var i = seatAt(e.clientX, e.clientY); if (i !== hov) { hov = i; kick(); } show(i); });
      box.addEventListener('pointerdown', function (e) { hov = seatAt(e.clientX, e.clientY); kick(); show(hov); });
      box.addEventListener('pointerleave', function () { hov = -1; kick(); show(-1); });
      if (XP.on) XP.on('stats', function () { if (hov > -1) show(hov); });
    }
    layout();
  })();

  /* ---------- responsibilities: "Validate blocks and record data" — one cell per Main Chain block as it is recorded (live) ---------- */
  (function () {
    var tr = $('#gvRecT'); if (!tr) return;
    var N = 40, started = false;
    for (var i = 0; i < N; i++) tr.appendChild(document.createElement('i'));
    function start() { if (started) return; started = true; $$('i', tr).forEach(function (c) { c.className = 'f'; }); }
    if (XP.on) {
      XP.on('stats', function (s) { if (s && s.block != null) start(); });
      XP.on('block', function () {
        start();
        $$('i.nw', tr).forEach(function (o) { o.classList.remove('nw'); });
        var c = document.createElement('i'); c.className = 'f nw'; tr.appendChild(c);
        while (tr.children.length > N) tr.firstElementChild.remove();
        if (!reduce) { tr.classList.remove('go'); void tr.offsetWidth; tr.classList.add('go'); }
      });
    }
  })();

  /* ---------- overview statement: words light up as it scrolls through ---------- */
  var st = $('#ustate'), words = [];
  if (st && !reduce) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var fr = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { fr.appendChild(document.createTextNode(t)); return; }
            var s = document.createElement('span'); s.className = 'w'; s.textContent = t; fr.appendChild(s); words.push(s);
          });
          node.replaceChild(fr, c);
        } else if (c.nodeType === 1) wrap(c);
      });
    })(st);
    st.classList.add('lit');
  }
  function light() {
    if (!words.length) return;
    var r = st.getBoundingClientRect(), vh = innerHeight, p = (vh * .86 - r.top) / (vh * .36);
    var n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
    words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
  }

  /* ---------- section index: appears after the hero, tracks the current section + page progress ---------- */
  var idx = $('#uIdx'), list = $('#uIdxList'), fill = $('#uIdxFill'), links = $$('a', list || document.createElement('i'));
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var hero = $('.u-hero'), foot = $('#footer'), curIdx = -1;
  function index() {
    if (!idx) return;
    var vh = innerHeight, show = hero.getBoundingClientRect().bottom < 90 && foot.getBoundingClientRect().top > vh * .45;
    idx.classList.toggle('on', show);
    var a = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < vh * .4) a = i; });
    if (a !== curIdx) {
      curIdx = a;
      links.forEach(function (l, i) { l.classList.toggle('on', i === a); });
      if (a > -1 && list.scrollWidth > list.clientWidth) {
        var l = links[a], to = l.offsetLeft - (list.clientWidth - l.offsetWidth) / 2;
        list.scrollTo({ left: Math.max(0, to), behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    var top = secs[0].getBoundingClientRect().top + scrollY, end = foot.getBoundingClientRect().top + scrollY - vh;
    var p = Math.max(0, Math.min(1, (scrollY - top + vh * .4) / Math.max(1, end - top + vh * .4)));
    fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }

  /* ---------- reward flow map: two sources split into four destinations (data from the copy) ---------- */
  (function () {
    var s = $('#sankey'); if (!s) return;
    var U = 1.5, X0 = 176, X1 = 800, NW = 10, h = '';
    var src = [{ k: 'Block Rewards', y: 20 }, { k: 'Transaction Fees', y: 222 }];
    var dst = [{ k: 'Union', c: 'un', sub: '40% of rewards + 20% of fees' }, { k: 'Miner', c: 'mn', sub: '40% of rewards + 20% of fees' },
               { k: 'Foundation', c: 'fd', sub: '20% of rewards + 10% of fees' }, { k: 'Burned', c: 'bn', sub: '50% of fees, removed from supply' }];
    var flows = [[0, 0, 40], [0, 1, 40], [0, 2, 20], [1, 0, 20], [1, 1, 20], [1, 2, 10], [1, 3, 50]];
    var y = 20, gap = 17;
    dst.forEach(function (d, i) { d.v = 0; flows.forEach(function (fl) { if (fl[1] === i) d.v += fl[2]; }); d.y = y; d.h = d.v * U; d.f = y; y += d.h + gap; });
    src.forEach(function (o) { o.f = o.y; o.h = 100 * U; });
    h += '<defs><linearGradient id="skU" x1="0" x2="1"><stop offset="0" class="sk-stop-a"/><stop offset="1" class="sk-stop-b"/></linearGradient>' +
      '<pattern id="skB" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="sk-hatch-bg"/><rect width="2" height="6" class="sk-hatch"/></pattern></defs>';
    var g = '', p = '', lbl = '';
    flows.forEach(function (fl, i) {
      var a = src[fl[0]], d = dst[fl[1]], t = fl[2] * U, ya = a.f, yb = d.f; a.f += t; d.f += t;
      var xa = X0 + NW, xb = X1, mx = (xa + xb) / 2;
      var path = 'M' + xa + ',' + f(ya) + ' C' + mx + ',' + f(ya) + ' ' + mx + ',' + f(yb) + ' ' + xb + ',' + f(yb) + ' L' + xb + ',' + f(yb + t) + ' C' + mx + ',' + f(yb + t) + ' ' + mx + ',' + f(ya + t) + ' ' + xa + ',' + f(ya + t) + 'Z';
      g += '<path class="rb ' + d.c + '" data-d="' + d.c + '" d="' + path + '" style="--i:' + i + '"/>';
      lbl += '<text class="pc' + (d.c === 'un' ? ' on' : '') + '" x="' + (xa + 10) + '" y="' + f(ya + t / 2 + 4) + '">' + fl[2] + '%</text>';
      if (d.c === 'un' && !reduce) {
        var c = 'M' + xa + ',' + f(ya + t / 2) + ' C' + mx + ',' + f(ya + t / 2) + ' ' + mx + ',' + f(yb + t / 2) + ' ' + xb + ',' + f(yb + t / 2);
        for (var j = 0; j < 3; j++) p += '<circle class="pt" r="2.2"><animateMotion dur="3.6s" begin="' + (-j * 1.2 - i * .4).toFixed(1) + 's" repeatCount="indefinite" path="' + c + '"/></circle>';
      }
    });
    h += '<g class="rbs">' + g + '</g>' + p + lbl;
    src.forEach(function (o) {
      h += '<rect class="nd" x="' + X0 + '" y="' + o.y + '" width="' + NW + '" height="' + o.h + '" rx="2"/>' +
        '<text class="nk" x="' + (X0 - 16) + '" y="' + (o.y + o.h / 2 - 4) + '" text-anchor="end">' + o.k + '</text>' +
        '<text class="nv" x="' + (X0 - 16) + '" y="' + (o.y + o.h / 2 + 15) + '" text-anchor="end">100%</text>';
    });
    dst.forEach(function (d) {
      h += '<g class="dn" data-d="' + d.c + '"><rect class="nd ' + d.c + '" x="' + X1 + '" y="' + f(d.y) + '" width="' + NW + '" height="' + f(d.h) + '" rx="2"/>' +
        '<rect x="' + X1 + '" y="' + f(d.y) + '" width="256" height="' + f(d.h) + '" fill="transparent"/>' +
        '<text class="nk" x="' + (X1 + NW + 16) + '" y="' + f(d.y + d.h / 2 - 3) + '">' + d.k + '</text>' +
        '<text class="ns" x="' + (X1 + NW + 16) + '" y="' + f(d.y + d.h / 2 + 14) + '">' + d.sub + '</text></g>';
    });
    s.innerHTML = h;
    $$('.dn', s).forEach(function (n) {
      var k = n.getAttribute('data-d');
      n.addEventListener('mouseenter', function () { s.classList.add('hl'); $$('.rb', s).forEach(function (r) { r.classList.toggle('on', r.getAttribute('data-d') === k); }); n.classList.add('on'); });
      n.addEventListener('mouseleave', function () { s.classList.remove('hl'); $$('.rb.on, .dn.on', s).forEach(function (r) { r.classList.remove('on'); }); });
    });
  })();

  /* ---------- emission: −26.28% a year, relative to year 1 (drawn at the real pixel width so labels stay 11px) ---------- */
  (function () {
    var s = $('#curveSvg'); if (!s) return;
    var lastW = 0;
    function draw() {
      var W = Math.round(s.parentNode.clientWidth - 48 > 0 ? s.getBoundingClientRect().width : 560);
      if (!W || Math.abs(W - lastW) < 2) return; lastW = W;
      var sm = W < 480, H = sm ? 230 : 300, L = 2, R = W - 2, T = sm ? 34 : 40, B = H - 36, n = 8, sw = (R - L) / n, bw = Math.min(38, sw * .56), h = '', pts = [];
      s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      h += '<defs><linearGradient id="cvA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="cvA-a"/><stop offset="1" class="cvA-b"/></linearGradient></defs>';
      for (var i = 1; i <= 4; i++) { var gy = B - (B - T) * i / 4; h += '<line class="gl" x1="' + L + '" y1="' + f(gy) + '" x2="' + R + '" y2="' + f(gy) + '"/>'; }
      var bars = '';
      for (i = 0; i < n; i++) {
        var v = Math.pow(1 - .2628, i), bh = (B - T) * v, cx = L + sw * i + sw / 2;
        bars += '<rect class="bar' + (i ? '' : ' y1') + '" x="' + f(cx - bw / 2) + '" y="' + f(B - bh) + '" width="' + f(bw) + '" height="' + f(bh) + '" rx="3" style="--i:' + i + '"/>';
        pts.push([cx, B - bh]);
        h += '<text class="ax" x="' + f(cx) + '" y="' + (B + 24) + '" text-anchor="middle">Y' + (i + 1) + '</text>';
      }
      h += bars + '<line class="gb" x1="' + L + '" y1="' + B + '" x2="' + R + '" y2="' + B + '"/>';
      h += '<path class="ln" d="M' + pts.map(function (q) { return f(q[0]) + ',' + f(q[1] - 8); }).join(' L') + '"/>';
      pts.forEach(function (q, j) { h += '<circle class="pt' + (j ? '' : ' y1') + '" cx="' + f(q[0]) + '" cy="' + f(q[1] - 8) + '" r="3"/>'; });
      h += '<text class="tg" x="' + f(pts[0][0] + 12) + '" y="' + f(pts[0][1] - 4) + '">Earlier members</text>';
      s.innerHTML = h;
      s.__geo = { L: L, sw: sw, n: n };
    }
    draw();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 120); });
    /* hover a year: its emission relative to year 1 (pure arithmetic of the stated −26.28 % a year) */
    var host = $('#erChart'), tip = $('#curveTip'), last = -1;
    function at(e) {
      var g = s.__geo; if (!g) return;
      var r = s.getBoundingClientRect(), hr = host.getBoundingClientRect(), sx = r.width / (g.L * 2 + g.sw * g.n);
      var k = Math.floor(((e.clientX - r.left) / sx - g.L) / g.sw);
      if (k < 0 || k >= g.n) { tipAt(tip, host, 0, 0, null); hl(-1); return; }
      var v = Math.pow(1 - .2628, k) * 100;
      tipAt(tip, host, r.left - hr.left + (g.L + g.sw * (k + .5)) * sx, e.clientY - hr.top - 10,
        '<b>Year ' + (k + 1) + '</b><span>' + (k ? v.toFixed(1) + '% of year-1 emission' : 'The largest block rewards') + '</span>');
      hl(k);
    }
    function hl(k) { if (k === last) return; last = k; $$('.bar', s).forEach(function (b, j) { b.classList.toggle('dim', k > -1 && j !== k); }); }
    if (host) {
      s.addEventListener('pointermove', at); s.addEventListener('pointerdown', at);
      s.addEventListener('pointerleave', function () { tipAt(tip, host, 0, 0, null); hl(-1); });
    }
  })();
  /* draw-in once visible */
  (function () {
    var els = $$('#sankey, #curveSvg');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .3 });
    els.forEach(function (e) { io.observe(e); });
  })();

  /* ---------- registration stepper: rail fills, steps light, the side panel follows ---------- */
  var steps = $('#steps'), rail = $('#prFill'), lis = steps ? $$('li', steps) : [], last = 0;
  var PN = ['Application', 'Evaluation', 'Registration', 'Support', 'Obligation'];
  function pane(n) {
    if (n === last) return; last = n;
    if ($('#psn')) $('#psn').textContent = '0' + n;
    $('#pamt').textContent = n >= 3 ? '35M' : '1M';
    $('#pbar').style.width = (n >= 3 ? 100 : 100 / 35) + '%';
    $('#pcur').textContent = PN[n - 1];
    $$('#psteps i').forEach(function (d, j) { d.className = j < n - 1 ? 'd' : (j === n - 1 ? 'c' : ''); });
  }
  function stepper() {
    if (!steps) return;
    var r = steps.getBoundingClientRect(), mid = innerHeight * .55, n = 0;
    var p = Math.max(0, Math.min(1, (mid - r.top - 30) / Math.max(1, r.height - 60)));
    rail.style.transform = 'scaleY(' + p.toFixed(4) + ')';
    lis.forEach(function (li) { var on = li.getBoundingClientRect().top + 30 < mid; li.classList.toggle('on', on); if (on) n++; });
    pane(Math.max(1, n));
  }

  /* ---------- requirements meter (11/27): scrolling through the figure fills it from the 1M application stake to the full 35M ---------- */
  var qm = $('#qMeter'), qCells = qm ? $$('i', qm) : [], qLast = -1;
  function meter() {
    if (!qm || reduce) return;
    var r = qm.getBoundingClientRect(), vh = innerHeight, p = Math.max(0, Math.min(1, (vh * .9 - r.top) / (vh * .5)));
    var n = 1 + Math.round(p * (qCells.length - 1));
    if (n === qLast) return; qLast = n;
    qCells.forEach(function (c, i) { c.className = i > 0 && i < n ? (i === n - 1 && n < qCells.length ? 'f h' : 'f') : ''; });
  }
  /* hero arc depth: the canvas drifts a little slower than the page while the hero is on screen */
  var seatCv = $('#uSeats');
  function depth() {
    if (!seatCv || reduce) return;
    var y = scrollY; if (y > innerHeight * 1.2) return;
    seatCv.style.setProperty('--py', Math.min(24, y * .06).toFixed(1) + 'px');
  }

  /* ---------- one scroll loop ---------- */
  var queued = false;
  function frame() { queued = false; light(); index(); stepper(); meter(); depth(); }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  if (XP.lenis) XP.lenis.on('scroll', onScroll);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();
})();


/* ==========================================================================
   UPGRADE 1127 (design pass): scroll scenes on the shared progress hook (XP.progress, core.js module 7).
   Rewards: a pinned scene builds the flow map — block rewards first, then transaction fees, then each destination lights.
   Expansion: the figure counts 1 → 26 member slots with the scroll, the 4 interim seats follow and the 31st (open) seat lights last.
   Without JS / reduced motion: XP.progress reports p = 1 → everything is drawn and finished.
   ========================================================================== */
(function () {
  'use strict';
  var XP = window.XP || {}; if (!XP.progress) return;
  var reduce = !!XP.reduce, motion = document.documentElement.classList.contains('xp-m') && !reduce;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function seg(p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }
  function io(v) { return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- rewards: pinned build of the flow map ---------- */
  (function () {
    var sk = $('#sankey'), scene = $('#rwScene'), fm = $('.fm-svg'), bar = $('.rw-prog');
    $$('.fm-g').forEach(function (g) { XP.progress(g, null, 'center'); });   /* phone ledger bars (CSS reads --p) */
    if (!sk || !scene || !motion) return;
    var rbs = $$('.rb', sk), pcs = $$('.pc', sk); if (rbs.length !== 7) return;
    var X = 180, WMAX = 632;
    var defs = sk.querySelector('defs') || sk.insertBefore(document.createElementNS(NS, 'defs'), sk.firstChild);
    function clip(id) {
      var c = document.createElementNS(NS, 'clipPath'); c.setAttribute('id', id);
      var r = document.createElementNS(NS, 'rect'); r.setAttribute('x', X); r.setAttribute('y', -20); r.setAttribute('width', 0); r.setAttribute('height', 440);
      c.appendChild(r); defs.appendChild(c); return r;
    }
    var ra = clip('rwClipA'), rb = clip('rwClipB'), host = rbs[0].parentNode;
    function group(id, list) { var g = document.createElementNS(NS, 'g'); g.setAttribute('clip-path', 'url(#' + id + ')'); host.appendChild(g); list.forEach(function (n) { g.appendChild(n); }); }
    group('rwClipA', rbs.slice(0, 3)); group('rwClipB', rbs.slice(3));
    pcs.forEach(function (t, i) { t.classList.add(i < 3 ? 'ga' : 'gb'); });
    /* the second source (Transaction Fees) waits dimmed until its turn */
    $$(':scope > rect.nd, :scope > text.nk, :scope > text.nv', sk).forEach(function (n) { if (+(n.getAttribute('y')) > 200) n.classList.add('src', 'src-b'); });
    var dn = {}; $$('.dn', sk).forEach(function (g) { dn[g.getAttribute('data-d')] = g; });
    var mqPin = window.matchMedia('(min-width:961px) and (min-height:700px)'), lastPin = 1, lastCtr = 1;
    function build(p) {
      var a = io(seg(p, .04, .4)), b = io(seg(p, .4, .76));
      ra.setAttribute('width', (a * WMAX).toFixed(1)); rb.setAttribute('width', (b * WMAX).toFixed(1));
      sk.style.setProperty('--a', a.toFixed(3)); sk.style.setProperty('--b', b.toFixed(3));
      sk.style.setProperty('--b0', seg(p, .32, .42).toFixed(3)); sk.style.setProperty('--c', seg(p, .78, .9).toFixed(3));
      ['un', 'mn', 'fd'].forEach(function (k) { if (dn[k]) dn[k].classList.toggle('lit', a > .96); });
      if (dn.bn) dn.bn.classList.toggle('lit', b > .96);
      if (bar) bar.style.setProperty('--rp', p.toFixed(4));
    }
    sk.classList.add('scrub');
    XP.progress(scene, function (p) { lastPin = p; if (mqPin.matches) build(p); }, 'pin');
    if (fm) XP.progress(fm, function (p) { lastCtr = p; if (!mqPin.matches) build(seg(p, .2, 1)); }, 'center');
    var onMq = function () { build(mqPin.matches ? lastPin : seg(lastCtr, .2, 1)); };
    if (mqPin.addEventListener) mqPin.addEventListener('change', onMq); else if (mqPin.addListener) mqPin.addListener(onMq);
    build(mqPin.matches ? lastPin : seg(lastCtr, .2, 1));
  })();

  /* ---------- expansion: the seat bar fills with the scroll; the figure counts with it ---------- */
  (function () {
    var sec = $('#expansion'), mt = $('#expansion .mt'), cells = $$('#cells i'), n = $('#expansion .mt-n');
    if (!sec || !mt || !cells.length) return;
    cells.forEach(function (c, i) { c.style.setProperty('--n', i); });
    var num = null;
    if (n) {   /* wrap the two numbers (text unchanged) so the first can count and the second can light */
      var tn = Array.prototype.filter.call(n.childNodes, function (c) { return c.nodeType === 3 && c.textContent.trim(); });
      if (tn.length === 2) {
        num = document.createElement('span'); num.className = 'mt-30'; num.textContent = tn[0].textContent; n.replaceChild(num, tn[0]);
        var s31 = document.createElement('span'); s31.className = 'mt-31'; s31.textContent = tn[1].textContent; n.replaceChild(s31, tn[1]);
      }
    }
    if (!motion) { sec.classList.add('lit'); return; }
    if (num) { num.style.display = 'inline-block'; num.style.textAlign = 'right'; num.style.minWidth = num.getBoundingClientRect().width + 'px'; }
    var last = -1;
    XP.progress(mt, function (p) {
      var k = Math.max(1, Math.min(26, Math.round((p - .18) * 52)));
      if (num && k !== last) { last = k; num.textContent = k; }
      sec.classList.toggle('lit', p > .86);
    }, 'center');
    window.addEventListener('beforeprint', function () { if (num) num.textContent = '26'; });
  })();
})();
