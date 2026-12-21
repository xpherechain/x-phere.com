/* XPHERE site — home-hero.js (index.html only): hero layout variants for Mello's comparison — ?hero=L01…L10.
   Without the query nothing happens (default layout). In every variant the orbit + mark sit centred (CSS moves .slot;
   home-orbit.js skips its copy-avoidance when html[data-hero] is set). Copy stays verbatim: anything this file adds
   (marquee repeats, words on the orbit) is an aria-hidden visual duplicate. Links and their new-tab behaviour are unchanged.
   Per variant:  L02 magnetic pills · L03 CTAs ride the Main rail · L05 headline marquee · L08 command-bar keyboard ·
   L09 round CTAs flank the mark · L10 headline words drift along the orbit. Reduced motion = still positions. */
(function () {
  'use strict';
  var root = document.documentElement, V = root.getAttribute('data-hero');
  if (!V) return;
  var XP = window.XP, XPL = window.XPL, reduce = XP ? XP.reduce : false;
  var hero = document.getElementById('hero'), stage = document.getElementById('stage'), copy = hero && hero.querySelector('.copy');
  var h1 = hero && hero.querySelector('.h1'), ctas = hero && hero.querySelector('.ctas'), btns = ctas ? [].slice.call(ctas.querySelectorAll('.btn')) : [];
  if (!hero || !copy || !h1) return;
  var mqDesk = window.matchMedia('(min-width: 901px)');
  function geo() { return XPL && XPL.orbit && XPL.orbit.geo ? XPL.orbit.geo() : null; }
  /* stage → copy coordinates (the copy box is offset from the stage by the header band) */
  function off() { var a = stage.getBoundingClientRect(), b = copy.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top }; }

  var vis = true, raf = 0, clock = 0, last = 0, tick = null;
  function loop(t) { raf = 0; if (!vis || document.hidden || !tick) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; clock += dt; tick(dt, clock); if (!reduce) raf = requestAnimationFrame(loop); }
  function kick() { if (!raf && tick) { last = 0; raf = requestAnimationFrame(loop); } }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }).observe(hero);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  window.addEventListener('resize', function () { setTimeout(kick, 160); });

  /* ---- L02: magnetic pills (pull toward the pointer, spring back) ---- */
  if (V === 'L02') {
    btns.forEach(function (b) {
      var x = 0, y = 0, tx = 0, ty = 0, r = 0;
      function go() { x += (tx - x) * .2; y += (ty - y) * .2; b.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)'; if (Math.abs(tx - x) + Math.abs(ty - y) > .1) r = requestAnimationFrame(go); else r = 0; }
      b.addEventListener('pointermove', function (e) { if (reduce) return; var q = b.getBoundingClientRect(); tx = (e.clientX - q.left - q.width / 2) * .28; ty = (e.clientY - q.top - q.height / 2) * .38; if (!r) r = requestAnimationFrame(go); });
      b.addEventListener('pointerleave', function () { tx = ty = 0; if (!r) r = requestAnimationFrame(go); });
    });
  }

  /* ---- L03: the two CTAs ride the Main rail as labelled nodes; hover/focus pauses them ---- */
  if (V === 'L03') {
    var held = false, ang = 0;
    btns.forEach(function (b) {
      ['pointerenter', 'focus'].forEach(function (e) { b.addEventListener(e, function () { held = true; }); });
      ['pointerleave', 'blur'].forEach(function (e) { b.addEventListener(e, function () { held = false; kick(); }); });
    });
    tick = function (dt) {
      var g = geo(); if (!g) return;
      if (!mqDesk.matches) { btns.forEach(function (b) { b.style.transform = ''; }); return; }
      if (!held && !reduce) ang += dt * .045;
      var o = off();
      btns.forEach(function (b, i) {
        var t = 1.15 + i * 1.05 + ang, p = XPL.orbit.P(g.R1, t), back = Math.sin(t) < 0;
        b.style.transform = 'translate(' + (p[0] - o.x).toFixed(1) + 'px,' + (p[1] - o.y).toFixed(1) + 'px) translate(-50%,-50%)';
        b.classList.toggle('back', back);
      });
    };
  }

  /* ---- L05: the headline as a slow single-line marquee behind the orbit (repeats are aria-hidden) ---- */
  if (V === 'L05') {
    [].slice.call(h1.querySelectorAll('br')).forEach(function (br) { br.parentNode.replaceChild(document.createTextNode(' '), br); });   /* one line: the line breaks become spaces */
    var band = document.createElement('div'); band.className = 'tick-band';
    var track = document.createElement('div'); track.className = 'tick-track';
    h1.parentNode.insertBefore(band, h1); band.appendChild(track); track.appendChild(h1);
    for (var k = 0; k < 3; k++) { var d = document.createElement('div'); d.className = 'h1 tick-dup'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = h1.innerHTML; track.appendChild(d); }
    tick = function () {
      var g = geo(); if (!g) return;
      var o = off(); band.style.top = (mqDesk.matches ? g.cy - o.y : 0) + 'px';
    };
  }

  /* ---- L08: the CTAs as one command bar: ⌘K / Ctrl+K focuses it, arrows move between the two actions ---- */
  if (V === 'L08' && ctas) {
    ctas.setAttribute('role', 'group');
    var kb = document.createElement('span'); kb.className = 'cmd-k'; kb.setAttribute('aria-hidden', 'true'); kb.textContent = '⌘'; ctas.appendChild(kb);
    var lead = document.createElement('span'); lead.className = 'cmd-lead'; lead.setAttribute('aria-hidden', 'true');
    lead.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>'; ctas.insertBefore(lead, ctas.firstChild);
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); btns[0] && btns[0].focus(); }
    });
    btns.forEach(function (b, i) {
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); btns[(i + btns.length - 1) % btns.length].focus(); }
      });
    });
  }

  /* ---- L09: two round CTAs flank the mark, left and right ---- */
  if (V === 'L09') {
    tick = function () {
      var g = geo(); if (!g) return;
      if (!mqDesk.matches) { btns.forEach(function (b) { b.style.transform = ''; }); return; }
      var o = off(), dx = g.markS * .78 + 96;
      btns.forEach(function (b, i) {
        var x = g.cx + (i ? dx : -dx) - o.x, y = g.markY - o.y + g.markS * .12;
        b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      });
    };
  }

  /* ---- L10: the headline's words drift along the outer orbit (aria-hidden copies; the real H1 stays for readers) ---- */
  if (V === 'L10') {
    var tmp = document.createElement('div'); tmp.innerHTML = h1.innerHTML.replace(/<br[^>]*>/gi, ' ');
    var words = (tmp.textContent || '').replace(/\s+/g, ' ').trim().split(' ');
    var ring = document.createElement('div'); ring.className = 'w-ring'; ring.setAttribute('aria-hidden', 'true');
    var spans = words.map(function (w) { var s = document.createElement('span'); s.textContent = w; ring.appendChild(s); return s; });
    copy.appendChild(ring);
    var lens = words.map(function (w) { return w.length + 1.6; }), tot = lens.reduce(function (a, b) { return a + b; }, 0);
    var drift = 0;
    tick = function (dt) {
      var g = geo(); if (!g) return;
      if (!reduce) drift += dt * .035;
      var o = off(), R = mqDesk.matches ? g.R2 * 1.13 : g.R1 * 1.12, acc = 0;
      spans.forEach(function (s, i) {
        var mid = acc + lens[i] / 2; acc += lens[i];
        var t = Math.PI * .5 + (mid / tot) * Math.PI * 2 - drift, p = XPL.orbit.P(R, t);
        var depth = (Math.sin(t) + 1) / 2;                 /* 1 = front (near the viewer), 0 = back */
        s.style.transform = 'translate(' + (p[0] - o.x).toFixed(1) + 'px,' + (p[1] - o.y).toFixed(1) + 'px) translate(-50%,-50%) scale(' + (.72 + depth * .34).toFixed(3) + ')';
        s.style.opacity = (.32 + depth * .68).toFixed(3);
        s.style.zIndex = depth > .5 ? 2 : 0;
      });
    };
  }

  if (tick) { setTimeout(kick, 400); if (XP) XP.on('theme', kick); }
})();
