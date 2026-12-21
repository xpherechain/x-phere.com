/* stake.html + security.html — Lottie icon player (same behaviour as the home page's icons).
   Sources: set C (bespoke XPHERE, window.XPLOTS from assets/lottie/icons-stake.js, _src/lottie_brand_stake.py),
   set A figures (window.XPLOTS stake-a-* and window.XPLOT from icons-a.js). Licences: assets/lottie/LICENSES.md.
   Every icon rests at frame 0. Hover/focus on its host (.lh, .fg, or the slot's row) plays the hover-in segment, leaving plays it back;
   it plays once when scrolled into view (in, then back to rest); live events can play figures (XP.lot.play(name)).
   Slots: <span class="ico-slot" aria-hidden="true"><span class="lot" data-lot="name" [data-set="a"] [data-seq="k"]></span></span>.
   Reduced motion: icons stay at rest. Colours come from CSS tokens (stroke = currentColor, .a/.fa = accent). */
(function () {
  'use strict';
  var lib = window.lottie, XPx = window.XP || {};
  var reduce = XPx.reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var own = window.XPLOTS || {}, setA = window.XPLOT || {}, setC = window.XPLOTC || {};
  var reg = {};
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function inView(el, fn, th) {
    if (!('IntersectionObserver' in window)) { fn(true); return null; }
    var io = new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }, { threshold: th || .5 });
    io.observe(el); return io;
  }
  var api = window.XPLot = { play: function (name) { (reg[name] || []).forEach(function (l) { l.play(); }); }, all: [] };
  if (!lib) return;

  $$('.lot[data-lot]').forEach(function (el, idx) {
    var name = el.getAttribute('data-lot'), isA = el.getAttribute('data-set') === 'a';
    var data = own[name] || (isA ? setA[name] : setC[name]);
    if (!data) return;
    var a = lib.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(JSON.stringify(data)),
      rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: false } });
    var IN = 20, hot = false, pend = null, ready = false;
    function abs() { return Math.round((a.firstFrame || 0) + (a.currentRawFrame || 0)); }
    function seg(to, speed) { if (reduce || !ready) return; var f = abs(); if (f === to) return; a.setSpeed(speed || 1); a.playSegments([f, to], true); }
    a.addEventListener('DOMLoaded', function () { ready = true; IN = isA ? Math.round(a.totalFrames / 2) : 20; a.goToAndStop(0, true); });
    a.addEventListener('complete', function () { if (pend != null) { var t = pend; pend = null; seg(t, .8); } });
    function enter() { hot = true; pend = null; seg(IN, 1.1); }
    function leave() { hot = false; pend = null; seg(0, .9); }
    function pulse(speed) { if (hot || reduce) return; pend = 0; seg(IN, speed || .8); }
    var rec = { el: el, play: function () { pulse(1); } };
    (reg[name] = reg[name] || []).push(rec); api.all.push(rec);
    var host = el.closest('.lh, .fg, .wl > li, .sc-never > li, .sc-imp, .sc-au-top') || el.parentNode;
    host.addEventListener('mouseenter', enter); host.addEventListener('mouseleave', leave);
    host.addEventListener('focusin', enter); host.addEventListener('focusout', leave);
    if (!reduce) {
      var seq = parseFloat(el.getAttribute('data-seq') || 'NaN');
      var once = false, io = inView(el, function (v) {
        if (!v || once) return; once = true; if (io) io.disconnect();
        var d = isFinite(seq) ? 120 + seq * 110 : 160 + (idx % 4) * 120;
        setTimeout(function () { pulse(.8); }, d);
      }, .6);
      rec.kick = function () { if (!once) { once = true; if (io) io.disconnect(); pulse(.8); } };   /* safety net for jump-scrolls */
    }
  });
})();
