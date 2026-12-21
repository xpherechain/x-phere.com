/* xpl-adapter.js — for the production site only (NOT used by this sample page).
   Builds the small window.XPL interface hero.js expects on top of the site's core.js (window.XP), so the hero
   needs no second RPC poller. Load order on the site: block-stream.js → core.js → xpl-adapter.js → orbit hero.js.
   Requires the hero stage to carry [data-xp-blocks] so core.js fetches real blocks (history + 'blockdata'). */
(function () {
  'use strict';
  var XP = window.XP; if (!XP || window.XPL) return;
  var root = document.documentElement, evts = {};
  function on(n, fn) { (evts[n] = evts[n] || []).push(fn); }
  function emit(n, d) { (evts[n] || []).forEach(function (fn) { try { fn(d); } catch (e) { console.warn('[XPL] ' + n, e); } }); }
  function norm(b) {
    return { n: parseInt(b.number, 16), ts: parseInt(b.timestamp, 16), hash: b.hash, tx: (b.transactions || []).length,
      gasUsed: parseInt(b.gasUsed, 16) || 0, gasLimit: parseInt(b.gasLimit, 16) || 0, miner: b.miner || '' };
  }
  var XPL = window.XPL = {
    reduce: XP.reduce, on: on, emit: emit, group: XP.group, scroll: 0,
    theme: function () { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; },
    MW: 256, MH: 231.298,
    MARK: 'M255.99 213.612 C254.687 185.112 219.662 142.844 200.545 121.863 C187.258 107.292 171.293 91.662 154.804 77.347 C163.154 71.682 171.162 66.879 178.544 63.09 C190.935 75.033 199.06 91.575 200.545 109.394 C211.559 97.313 222.065 84.669 231.456 71.375 C240.054 59.024 248.12 46.175 253.107 31.925 C258.494 16.617 257.81 0.272 237.761 0.002 C230.925 -0.064 224.183 1.506 217.667 3.491 C209.754 5.952 202.125 9.186 194.64 12.792 C186.567 16.705 178.785 21.012 171.024 25.677 C161.451 31.444 152.176 37.62 142.988 44.182 C138.045 47.716 133.036 51.446 127.998 55.337 C122.953 51.446 117.951 47.716 113.008 44.182 C103.828 37.62 94.546 31.444 84.973 25.677 C77.219 21.012 69.429 16.705 61.356 12.792 C53.872 9.186 46.242 5.944 38.329 3.491 C31.827 1.506 25.079 -0.056 18.243 0.002 C-1.807 0.272 -2.484 16.617 2.904 31.925 C7.898 46.175 15.957 59.016 24.555 71.375 C33.939 84.676 44.451 97.313 55.466 109.394 C56.951 91.575 65.076 75.04 77.466 63.09 C84.848 66.879 92.857 71.682 101.207 77.347 C84.718 91.67 68.76 107.292 55.466 121.863 C37.579 141.683 20.529 162.635 8.364 186.462 C3.369 196.762 -4.216 214.158 2.911 224.744 C11.363 236.161 32.075 229.993 43.308 226.116 C68.403 216.896 91.19 202.486 113.016 187.082 C95.558 183.44 80.175 173.344 69.859 159.554 C81.952 141.23 105.56 116.074 128.012 97.626 C150.479 116.089 174.06 141.216 186.167 159.554 C175.85 173.336 160.468 183.44 143.002 187.082 C163.372 201.515 184.623 214.911 207.752 224.255 C223.04 230.511 256.317 240.126 255.998 213.626 Z',
    /* rAF loop: pauses when the tab is hidden or the element is off screen; reduced motion draws on demand only */
    loop: function (el, draw) {
      var vis = true, raf = 0, last = 0;
      function frame(t) { raf = 0; if (!vis || document.hidden) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; draw(dt, t / 1000); if (!XP.reduce) raf = requestAnimationFrame(frame); }
      function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: '60px 0px' }).observe(el);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
      kick(); return kick;
    }
  };
  XP.on('history', function (list) { emit('history', list.map(norm).filter(function (b) { return isFinite(b.n); }).sort(function (a, b) { return a.n - b.n; })); });
  XP.on('blockdata', function (b) { emit('block', norm(b)); });
  XP.on('theme', function (t) { emit('theme', t); });
  var hero = document.getElementById('hero');
  function onScroll() { var p = Math.max(0, Math.min(1, window.scrollY / ((hero && hero.offsetHeight) || innerHeight))); if (p !== XPL.scroll) { XPL.scroll = p; emit('scroll', p); } }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();
