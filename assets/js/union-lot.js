/* XPHERE site — union-lot.js (union.html + grant.html). The home page's Lottie icon behaviour, page-local (home.js is index-only).
   Set C (window.XPLOTC: icons-c.js + icons-c-union.js) for concept icons; set A (window.XPLOT: icons-a.js) on figures ([data-set="a"]).
   Rest pose = frame 0; hover/focus on the host plays the hover-in segment, leaving plays it back; scroll-in plays once (in and back);
   live events play their figure's icon (new block → block/time, council change → validators). No idle loops (11/27 icon pass).
   Reduced motion = rest pose only.
   Exposes XP.lot.play(name). */
(function () {
  'use strict';
  var XP = window.XP = window.XP || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lib = window.lottie, setA = window.XPLOT, setC = window.XPLOTC, LOT = {};
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function inView(node, fn, opts) {
    if (!('IntersectionObserver' in window)) { fn(true); return null; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting, e); }); }, opts || { threshold: .25 });
    io.observe(node); return io;
  }
  XP.lot = { play: function (name) { (LOT[name] || []).forEach(function (l) { l.play(); }); } };
  if (!lib || !setC) return;
  $$('[data-lot]').forEach(function (el, idx) {
    var isA = el.getAttribute('data-set') === 'a', data = isA ? setA : setC, name = el.getAttribute('data-lot');
    if (!data || !data[name]) return;
    var a = lib.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(JSON.stringify(data[name])),
      rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: false } });
    var IN = 20, hot = false, pend = null;
    function abs() { return Math.round((a.firstFrame || 0) + (a.currentRawFrame || 0)); }
    function seg(to, speed) { if (reduce) return; var f = abs(); if (f === to) return; a.setSpeed(speed || 1); a.playSegments([f, to], true); }
    a.addEventListener('DOMLoaded', function () { IN = isA ? Math.round(a.totalFrames / 2) : 20; a.goToAndStop(0, true); });
    a.addEventListener('complete', function () { if (pend != null) { var t = pend; pend = null; seg(t, .8); } });
    function enter() { hot = true; pend = null; seg(IN, 1.1); }
    function leave() { hot = false; pend = null; seg(0, .9); }
    function pulse(speed) { if (hot || reduce) return; pend = 0; seg(IN, speed || .7); }
    var me = { play: function () { pulse(1); } };
    (LOT[name] = LOT[name] || []).push(me);
    var host = el.closest('.u-it, .uh, .fx-it, .q-big, .mt-top, .g-tr, .ga-st, .bn-it');
    if (host) {
      host.addEventListener('mouseenter', enter); host.addEventListener('mouseleave', leave);
      host.addEventListener('focusin', enter); host.addEventListener('focusout', leave);
      host.classList.add('lot-host');
    }
    if (!reduce) {
      var done = false, io = inView(el, function (v) {
        if (!v || done) return; done = true; if (io) io.disconnect();
        setTimeout(function () { pulse(.8); }, 160 + (idx % 4) * 120);
      }, { threshold: .6 });
    }
  });
  /* live: icon beats follow real chain events, at most every 4 s so a page stays calm */
  if (XP.on) {
    var lastBeat = 0, council = null;
    XP.on('block', function () {
      var t = Date.now(); if (t - lastBeat < 4000) return; lastBeat = t;
      XP.lot.play('block'); setTimeout(function () { XP.lot.play('time'); }, 260);
    });
    XP.on('stats', function (d) {
      if (d && d.council != null && d.council !== council) { var first = council == null; council = d.council; if (!first) XP.lot.play('validators'); }
    });
  }
})();
