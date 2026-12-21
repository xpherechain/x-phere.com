/* security.html — page motion. Icons are set C Lottie (assets/js/stake-lot.js plays them: scroll-in once, in sequence along the
   whitelist and the "will never" list via data-seq; hover replays). The hero ledger's verified state loops in CSS.
   This file: the disclosure rail fills once in view, plus the reveal safety net (a fast scroll / anchor jump can skip
   IntersectionObserver entirely; sweep() reveals anything already above the trigger line, on scroll and on a short interval). */
(function () {
  'use strict';
  var XP = window.XP || {}, reduce = XP.reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var steps = document.querySelector('.sc-steps');

  /* 11/27: "will never" reading light: each statement lights as its top passes 72% of the viewport (desktop and phones);
     colour only. Without GSAP / with reduced motion the list simply stays fully lit. */
  var never = document.querySelector('.sc-never');
  if (never && !reduce && window.gsap && window.ScrollTrigger) {
    never.classList.add('rd');
    $$('li', never).forEach(function (li) {
      ScrollTrigger.create({ trigger: li, start: 'top 72%', onEnter: function () { li.classList.add('lit'); }, onLeaveBack: function () { li.classList.remove('lit'); } });
    });
  }
  function showSteps() { if (steps) steps.classList.add('in'); }
  if (reduce || !('IntersectionObserver' in window)) { showSteps(); return; }

  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); showSteps(); } }); }, { rootMargin: '0px 0px -15% 0px' });
  if (steps) io.observe(steps);

  function above(el, k) { return el.getBoundingClientRect().top < innerHeight * k; }
  function sweep(k) {
    var pending = 0;
    $$('[data-gen]:not(.in)').forEach(function (el) { if (above(el, k)) el.classList.add('in'); else pending++; });
    if (window.gsap) $$('.cells, [data-rv]').forEach(function (el) {
      if (parseFloat(getComputedStyle(el).opacity) > .05 || gsap.isTweening(el)) return;
      if (above(el, k)) gsap.to(el, { opacity: 1, y: 0, duration: .9, ease: 'expo.out', clearProps: 'transform,opacity' }); else pending++;
    });
    if (steps && !steps.classList.contains('in')) { if (above(steps, k)) showSteps(); else pending++; }
    if (window.XPLot) XPLot.all.forEach(function (l) { if (l.kick && l.el.getBoundingClientRect().bottom < 0) l.kick(); });
    return pending;
  }
  var raf = 0;
  function onScroll() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; sweep(.88); }); }
  if (XP.lenis) XP.lenis.on('scroll', onScroll);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', function () { setTimeout(function () { sweep(1); }, 120); });
  var tick = setInterval(function () { if (!sweep(1)) clearInterval(tick); }, 1200);   /* timeout fallback */
})();
/* ==========================================================================
   UPGRADE 11/27 — security.html scroll scenes (page-local; core.js provides XP.progress and html.xp-m)
   · whitelist scan: a line follows a reading line at 62% of the screen down each official list; a row it passes settles as
     verified (text brightens, the check plays once). Rows stay verified.
   · "will never" (desktop ≥1100 × ≥760 tall): the section pins and the scroll focuses one statement at a time; a numeral
     counter rolls 01 → 05. Elsewhere the existing reading light runs.
   ========================================================================== */
(function () {
  'use strict';
  var XP = window.XP || {}, root = document.documentElement;
  var reduce = XP.reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !XP.progress || !root.classList.contains('xp-m')) return;
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- whitelist scan ---------- */
  $$('.wl').forEach(function (ul) {
    var rows = $$(':scope > li', ul), mids = [], H = 0;
    ul.classList.add('scan');
    function measure() { H = ul.offsetHeight; mids = rows.map(function (r) { return r.offsetTop + r.offsetHeight * .5; }); }
    measure(); window.addEventListener('resize', measure); window.addEventListener('load', measure);
    XP.progress(ul, function (p) {
      var vh = innerHeight, top = vh - p * (vh + H), line = vh * .62, sy = line - top;
      var y = Math.max(0, Math.min(H, sy));
      ul.style.setProperty('--sy', y.toFixed(1) + 'px');
      ul.style.setProperty('--so', sy > 0 && sy < H + 40 ? '1' : '0');
      rows.forEach(function (r, i) {
        if (r.classList.contains('ok') || sy < mids[i]) return;
        r.classList.add('ok', 'fl');
        setTimeout(function () { r.classList.remove('fl'); }, 1200);
        var lot = r.querySelector('.lot');
        if (lot && window.XPLot) XPLot.all.forEach(function (rec) { if (rec.el === lot) rec.play(); });
      });
    }, 'through', false);
  });

  /* ---------- "will never": pinned focus sequence ---------- */
  var scene = document.getElementById('nvScene'), list = document.querySelector('.sc-never');
  if (!scene || !list) return;
  var grid = scene.querySelector('.sc-nv-grid'), ct = scene.querySelector('.nv-ct-d'), items = $$('li', list);
  var mq = window.matchMedia('(min-width:1100px) and (min-height:760px)'), scH = 0, gh = 0;
  function measure() { gh = grid.offsetHeight; grid.style.setProperty('--nvh', gh + 'px'); scH = scene.offsetHeight; }
  function mode() {
    var pin = mq.matches;
    list.classList.toggle('pin', pin);
    if (pin) list.classList.remove('rd');
    else { items.forEach(function (li) { li.classList.remove('cur', 'done'); }); if (window.ScrollTrigger) list.classList.add('rd'); }
    scH = 0;
  }
  mode(); if (mq.addEventListener) mq.addEventListener('change', mode);
  window.addEventListener('resize', function () { scH = 0; });
  XP.progress(scene, function (p) {
    if (!mq.matches) return;
    if (!scH) measure();
    var vh = innerHeight, top = vh - p * (vh + scH), st = parseFloat(getComputedStyle(grid).top) || 0;
    var q = Math.max(0, Math.min(1, (st - top) / Math.max(1, scH - gh))), n = items.length;
    var idx = Math.min(n - 1, Math.floor(q * n * .999));
    list.style.setProperty('--nq', q.toFixed(3));
    if (ct) ct.style.setProperty('--ni', idx);
    items.forEach(function (li, i) { li.classList.toggle('cur', i === idx); li.classList.toggle('done', i < idx); });
  }, 'through', false);
})();
