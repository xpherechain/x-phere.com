/* XPHERE site — grant.js (grant.html only). Runs after core.js + union-lot.js (icon behaviour).
   · hero block rail: the newest real Mainnet blocks (core.js backfill + live 'blockdata'); one square per block, its height
     follows the block's transaction count, the newest is red; hover/tap shows block number, UTC time and transactions
   · 14-business-day calendar: three Mon–Sun weeks, weekends dimmed, the 14 business days light up in order once visible. */
(function () {
  'use strict';
  var XP = window.XP || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  function $(s) { return document.querySelector(s); }

  /* ---------- hero rail ---------- */
  (function () {
    var row = $('#gRailRow'), box = $('#gRail'), tip = $('#gRailTip'); if (!row || !XP.on) return;
    var list = [], N = 24, hov = -1;
    function cap() { return Math.max(8, Math.min(N, Math.floor((row.clientWidth + 6) / (row.firstElementChild ? row.firstElementChild.offsetWidth + 6 : 20)))); }
    function add(b) {
      var n = parseInt(b.number, 16); if (!isFinite(n)) return false;
      if (list.length && n <= list[list.length - 1].n) return false;
      list.push({ n: n, ts: parseInt(b.timestamp, 16), tx: (b.transactions || []).length }); if (list.length > 60) list.shift();
      return true;
    }
    function draw(landed) {
      var k = cap(), items = list.slice(-k), html = '';
      for (var i = 0; i < k - items.length; i++) html += '<i class="e"></i>';
      items.forEach(function (b, j) { html += '<i' + (j === items.length - 1 ? ' class="nw"' : '') + ' style="--t:' + Math.min(90, b.tx * 8) + ';--j:' + j + '"></i>'; });
      row.innerHTML = html;
      if (landed && !reduce) { row.classList.remove('go'); void row.offsetWidth; row.classList.add('go'); }
    }
    for (var i = 0; i < N; i++) row.appendChild(document.createElement('i')).className = 'e';
    var grown = false;
    XP.on('history', function (l) {
      l.slice().sort(function (a, b) { return parseInt(a.number, 16) - parseInt(b.number, 16); }).forEach(add); draw(false);
      /* 11/27: the first real history grows in, oldest to newest (once; live blocks then land from the right) */
      if (!grown && !reduce && list.length) { grown = true; row.classList.add('grow'); setTimeout(function () { row.classList.remove('grow'); }, 1600); }
    });
    XP.on('blockdata', function (b) { if (add(b)) draw(true); });
    window.addEventListener('resize', function () { draw(false); });
    /* tooltip (real block data only, UTC) */
    function show(e) {
      var k = cap(), items = list.slice(-k), cells = row.children, r = row.getBoundingClientRect(), hr = box.getBoundingClientRect(), idx = -1;
      for (var j = 0; j < cells.length; j++) { var c = cells[j].getBoundingClientRect(); if (e.clientX >= c.left - 3 && e.clientX <= c.right + 3) { idx = j; break; } }
      var off = cells.length - items.length, b = idx >= off ? items[idx - off] : null;
      if (hov > -1 && cells[hov]) cells[hov].classList.remove('hv');
      if (!b) { hov = -1; tip.classList.remove('on'); return; }
      hov = idx; if (idx !== cells.length - 1) cells[idx].classList.add('hv');
      var html = '<b>Block #' + XP.group(b.n) + '</b><span>' + new Date(b.ts * 1000).toISOString().slice(11, 19) + ' UTC</span><span>' + b.tx + ' transaction' + (b.tx === 1 ? '' : 's') + '</span>';
      if (tip.__h !== html) { tip.innerHTML = html; tip.__h = html; }
      var c2 = cells[idx].getBoundingClientRect(), tw = tip.offsetWidth, x = Math.max(0, Math.min(hr.width - tw, c2.left - hr.left + c2.width / 2 - tw / 2));
      tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(r.top - hr.top - tip.offsetHeight - 8) + 'px)';
      tip.classList.add('on');
    }
    row.addEventListener('pointermove', show); row.addEventListener('pointerdown', show);
    row.addEventListener('pointerleave', function () { if (hov > -1 && row.children[hov]) row.children[hov].classList.remove('hv'); hov = -1; tip.classList.remove('on'); });
  })();

  /* ---------- 11/27: overview tracks: the app marks and community marks step in one by one when the row is in view ---------- */
  (function () {
    var r3 = $('.g-row3'); if (!r3) return;
    if (reduce || !hasIO) { r3.classList.add('in'); return; }
    r3.classList.add('pre');
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { r3.classList.add('in'); o.disconnect(); } }, { threshold: .35 });
    o.observe(r3);
  })();

  /* ==========================================================================
     UPGRADE 11/27
     ========================================================================== */
  var root = document.documentElement;
  function motion() { return !reduce && root.classList.contains('xp-m') && !!XP.progress; }

  /* ---------- overview statement: lit word by word as it scrolls up the screen (text is static HTML; JS only wraps words) ---------- */
  (function () {
    var el = $('.g-state'); if (!el || !motion()) return;
    var words = [];
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
            var w = document.createElement('span'); w.className = 'w'; w.textContent = t; frag.appendChild(w); words.push(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    })(el);
    el.classList.add('lit');
    var last = -1;
    XP.progress(el, function (p) {
      /* through: 0 = enters at the bottom … 1 = leaves at the top; the sentence is fully lit by ~45% of the way */
      var k = Math.round(Math.max(0, Math.min(1, (p - .12) / .34)) * words.length);
      if (k === last) return; last = k;
      words.forEach(function (w, i) { w.classList.toggle('on', i < k); });
    }, 'through', false);
  })();

  /* ---------- apply: the grant timeline ----------
     A real calendar: Monday of this week → four weeks. Today is outlined; the 14 business days after today are counted
     (Saturdays and Sundays skipped, hatched). Scroll first rolls the review queue up to the gate, then fills day 1 … 14. */
  var cal = $('#gaCal'), scene = $('#gaScene'), ga = $('.ga'), bar = $('#gaDaysP');
  if (!cal) return;
  var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var dow = (today.getDay() + 6) % 7, start = new Date(today); start.setDate(today.getDate() - dow);
  var days = [], html = '', k = 0;
  for (var i = 0; i < 28; i++) {
    var d = new Date(start); d.setDate(start.getDate() + i);
    var we = i % 7 >= 5, cls;
    if (d < today) cls = we ? 'we' : 'd-past';
    else if (+d === +today) cls = 'd-today';
    else if (we) cls = 'we';
    else if (k < 14) { k++; cls = 'bd' + (k === 14 ? ' last' : ''); }
    else cls = 'd-fut';
    html += '<i class="' + cls + '">' + d.getDate() + '</i>';
  }
  cal.innerHTML = html;
  days = Array.prototype.slice.call(cal.querySelectorAll('i.bd'));
  function fill(n, edge) { days.forEach(function (c, j) { c.classList.toggle('on', j < n); c.classList.toggle('cur', j === n - 1 && n < 14); }); if (bar) bar.style.setProperty('--dq', (n / 14).toFixed(3)); }
  if (!motion()) { fill(14); return; }
  cal.classList.add('scr'); if (scene) scene.classList.add('scr');
  var pinMQ = window.matchMedia('(min-width:1100px) and (min-height:700px)'), gah = 0, scH = 0;
  function measure() { gah = ga.offsetHeight; ga.style.setProperty('--gah', gah + 'px'); scH = scene.offsetHeight; }
  window.addEventListener('resize', function () { scH = 0; });
  function drive(q) {
    var rq = Math.max(0, Math.min(1, q / .25)), dq = Math.max(0, Math.min(1, (q - .28) / .57));
    scene.style.setProperty('--rq', rq.toFixed(3));
    scene.classList.toggle('gate', rq >= 1);
    fill(Math.round(dq * 14));
  }
  if (pinMQ.matches || !pinMQ.matches) {
    XP.progress(scene, function (p) {
      if (!scH) measure();
      var vh = innerHeight, top = vh - p * (vh + scH), q;
      if (pinMQ.matches) {     /* pinned: the scroll through the tall scene */
        var st = parseFloat(getComputedStyle(ga).top) || 0;
        q = (st - top) / Math.max(1, scH - gah);
      } else {                 /* not pinned: the rolling track as the section enters, then the calendar fills while it rises from 92% to 45% of the screen */
        var cr = cal.getBoundingClientRect(), rr = (vh - top) / (vh * .5);
        var cq = (vh * .92 - cr.top) / (vh * .47);
        q = cq > 0 ? .28 + Math.min(1, cq) * .6 : Math.min(.25, rr * .25);
      }
      drive(Math.max(0, Math.min(1, q)));
    }, 'through', false);
  }
})();
