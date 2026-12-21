/* XPHERE site — xp-glyphs.js (11/27 designer picks). Plays the icon slots that are not Lottie, with the Lottie slots' behaviour.
   Slot markup (inside the usual <span class="ico-slot …" aria-hidden="true">):
     A  <span class="lot xg" [data-xn="block"] [data-seq="k"]><animate-icons name="box" size="30" is-animated="false"></animate-icons></span>
        Lucide Animated = AnimateIcons (@animateicons/vanilla 0.2.0, MIT; Lucide shapes ISC). Uses the page's own CDN bundle; when that
        is unreachable (offline zip, file:// without network) the vendored copy assets/vendor/animateicons-lucide-0.2.0.js is loaded.
     st <span class="lot xg xg-st"><svg viewBox="0 0 24 24">…</svg></span>  a static Lucide / Hugeicons-free glyph, line-draw motion (WAAPI).
   Behaviour: rest pose; plays once when scrolled into view (staggered like the Lottie loaders, data-seq honoured); replays on host
   hover/focus; live beats by name (wraps XP.lot.play / XPLot.play, so data-xn="block|time|validators" follow the chain like before);
   records join XPLot.all so the stake/security scroll sequences play them too. No loops. Reduced motion = rest pose only.
   Size and stroke weight: assets/css/icons.css (.lot.xg, --xk). Loaded by the bootstrap at the end of the Lottie bundles. */
(function () {
  'use strict';
  if (window.XPG) return;
  var XPG = window.XPG = { play: playName, all: [] };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var base = window.__xpgBase || 'assets/lottie/';
  var HOSTS = '.kf, .pt, .fcol, .hs, .tk-s, .u-it, .uh, .fx-it, .q-big, .mt-top, .g-tr, .ga-st, .bn-it, .lh, .fg, .wl > li, .sc-never > li, .sc-imp, .sc-au-top, .es, .join';
  var reg = {};
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- AnimateIcons availability (+ offline fallback) ---------- */
  var CE = window.customElements, waiting = [];
  function aiReady() { return !!(CE && CE.get('animate-icons')); }
  function whenAI(fn) { if (aiReady()) fn(); else waiting.push(fn); }
  if (CE) CE.whenDefined('animate-icons').then(function () {
    setTimeout(function () { var w = waiting; waiting = []; w.forEach(function (f) { try { f(); } catch (e) {} }); }, 30);
  });
  function fallback() {
    if (aiReady() || !document.querySelector('.lot.xg animate-icons') || document.querySelector('script[data-xpg-ai]')) return;
    var s = document.createElement('script'); s.src = base + '../vendor/animateicons-lucide-0.2.0.js'; s.setAttribute('data-xpg-ai', '');
    (document.head || document.documentElement).appendChild(s);
  }
  if (document.readyState === 'complete') setTimeout(fallback, 1200);
  else window.addEventListener('load', function () { setTimeout(fallback, 1200); });

  /* ---------- players ---------- */
  function aiPlayer(el) {
    return function () {
      whenAI(function () {
        var ic = el.querySelector('animate-icons'); if (!ic || !ic.startAnimation) return;
        try { ic.stopAnimation && ic.stopAnimation(); ic.startAnimation(); } catch (e) {}
      });
    };
  }
  function stPlayer(el) {
    var els = $$('path, circle, rect, line, polyline, polygon, ellipse', el).filter(function (n) {
      var h = n.closest('[stroke]'); return h && h.getAttribute('stroke') !== 'none';
    });
    els.forEach(function (n) { n.setAttribute('pathLength', '1'); });
    var anims = [];
    return function () {
      if (!els.length || !els[0].animate) return;
      anims.forEach(function (a) { a.cancel(); }); anims = [];
      els.forEach(function (n, i) {
        anims.push(n.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }],
          { duration: 760, delay: i * 70, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' }));
      });
    };
  }

  function init() {
    var XP = window.XP || {};
    if (XP.reduce) reduce = true;
    $$('.lot.xg').forEach(function (el, idx) {
      if (el.__xg) return;
      var run = el.querySelector('animate-icons') ? aiPlayer(el) : stPlayer(el);
      var last = 0;
      function play() { if (reduce) return; var t = Date.now(); if (t - last < 380) return; last = t; run(); }
      var rec = el.__xg = { el: el, play: play };
      var nm = el.getAttribute('data-xn'); if (nm) (reg[nm] = reg[nm] || []).push(rec);
      XPG.all.push(rec);
      if (window.XPLot && window.XPLot.all) window.XPLot.all.push(rec);
      var host = el.closest(HOSTS) || (el.parentNode && el.parentNode.parentNode) || el;
      host.addEventListener('mouseenter', play); host.addEventListener('focusin', play);
      if (reduce) return;
      var seq = parseFloat(el.getAttribute('data-seq') || 'NaN'), once = false, io = null;
      function reveal() { if (once) return; once = true; if (io) io.disconnect(); setTimeout(play, isFinite(seq) ? 120 + seq * 110 : 160 + (idx % 4) * 120); }
      rec.kick = function () { if (!once) { once = true; if (io) io.disconnect(); play(); } };   /* jump-scroll safety net */
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) reveal(); }, { threshold: .6 });
        io.observe(el);
      } else reveal();
    });
    /* live beats: the page loaders call these by name (new block → block/time, council change → validators) */
    var XPn = window.XP;
    if (XPn && XPn.lot && XPn.lot.play && !XPn.lot.play.__xg) {
      var p1 = XPn.lot.play; XPn.lot.play = function (n) { var r = p1.apply(this, arguments); playName(n); return r; }; XPn.lot.play.__xg = 1;
    }
    if (window.XPLot && window.XPLot.play && !window.XPLot.play.__xg) {
      var p2 = window.XPLot.play; window.XPLot.play = function (n) { var r = p2.apply(this, arguments); playName(n); return r; }; window.XPLot.play.__xg = 1;
    }
  }
  function playName(n) { (reg[n] || []).forEach(function (r) { r.play(); }); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
