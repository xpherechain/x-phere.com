/* XPHERE site — core.js (every page). Vanilla JS + GSAP/ScrollTrigger + Lenis (CDN, loaded by the scripts partial).
   block-stream.js (2D ledger renderers) and glass.js (three.js mark) load first; page scripts (home.js, …) load after.
   Exposes window.XP (see SITE.md):
     XP.reduce · XP.lenis · XP.$ / XP.$$ · XP.playIcons(host) · XP.splitWords(el) · XP.reveal(selectorOrEls)
     XP.on('block'|'blockdata'|'history'|'burn'|'theme'|'stats', fn) · XP.rpc.batch([...]) / XP.rpc.post(body) / XP.rpc.getBlocks(a,b)
     XP.set(key, text) (writes every [data-xp-stat=key]) · XP.group(n) · XP.ring(el) · XP.tabs(el)
   Modules: theme toggle · Lenis · animated icons · header/dropdowns/mobile menu · word reveal · live Mainnet stats ·
   section hairlines · marquee clones · pointer light · ring charts · copy · tabs · accordion · in-page anchors ·
   scroll reveals. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var mqMobile = window.matchMedia('(max-width: 960px)');
  var mqPhone = window.matchMedia('(max-width: 760px)');
  var evts = {};
  function on(n, fn) { (evts[n] = evts[n] || []).push(fn); }
  function emit(n, d) { (evts[n] || []).forEach(function (fn) { try { fn(d); } catch (e) { console.warn('[XP] ' + n, e); } }); }
  var XP = window.XP = { reduce: reduce, hasGsap: hasGsap, $: $, $$: $$, mqMobile: mqMobile, mqPhone: mqPhone, on: on, emit: emit, lenis: null };

  /* ---------- theme: toggle (View Transition circle reveal), persisted, follows the system until chosen ---------- */
  var tt = $('#themeToggle'), meta = $('meta[name="theme-color"]');
  function cur() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function sync() { if (tt) tt.setAttribute('aria-checked', cur() === 'light' ? 'true' : 'false'); }
  function applyTheme(t, persist) {
    root.setAttribute('data-theme', t);
    if (meta) meta.content = t === 'light' ? '#f6f4f2' : '#0b0909';
    if (window.XPStream) XPStream.setTheme(t);
    if (window.XPGL) XPGL.setTheme(t);
    if (persist) { try { localStorage.setItem('xp-theme', t); } catch (e) {} }
    sync(); emit('theme', t);
  }
  XP.theme = cur; XP.setTheme = applyTheme;
  sync();
  if (tt) tt.addEventListener('click', function () {
    var next = cur() === 'light' ? 'dark' : 'light';
    var r = tt.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (document.startViewTransition && !reduce) {
      var vt = document.startViewTransition(function () { applyTheme(next, true); });
      vt.ready.then(function () {
        var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 760, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(function () {});
    } else {
      root.classList.add('theming'); applyTheme(next, true);
      setTimeout(function () { root.classList.remove('theming'); }, 520);
    }
  });
  (function () {
    var chosen = false;
    try { chosen = !!localStorage.getItem('xp-theme') || /[?&]theme=/.test(location.search); } catch (e) {}
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    /* 11/26: light is the fixed default — the OS colour scheme no longer switches the site (the toggle still does) */
    void chosen; void mq;
  })();

  /* ---------- smooth scroll (window.lenis) ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    /* upgrade-1127: a slightly longer glide (lerp .085) with a heavier wheel feel; touch keeps native momentum */
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: .92, touchMultiplier: 1 });
    window.lenis = XP.lenis = lenis;
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  }
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- animated icons: play on host hover / focus ---------- */
  function playIcons(host) { if (host) $$('animate-icons', host).forEach(function (i) { try { i.startAnimation && i.startAnimation(); } catch (e) {} }); }
  XP.playIcons = playIcons;
  $$('a, button, .kf, .pc, .evc, .pt, .card, [data-icons-host]').forEach(function (h) {
    if (!h.querySelector('animate-icons')) return;
    h.addEventListener('mouseenter', function () { playIcons(h); });
    h.addEventListener('focus', function () { playIcons(h); });
  });
  if ('IntersectionObserver' in window) {   /* [data-icons-inview]: play once when 60% visible */
    var iio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { playIcons(e.target); iio.unobserve(e.target); } }); }, { threshold: .6 });
    $$('[data-icons-inview]').forEach(function (k) { iio.observe(k); });
  }

  /* ---------- header ---------- */
  var hdr = $('#hdr');
  if (hdr) {
    /* upgrade-1127: scroll-linked header — it steps out of the way while reading down (past ~1 screen) and returns on
       any scroll up, near the top, or when anything inside it is open/focused. Opt out: <body data-hdr-fixed> (docs pages
       keep it by default). */
    var hideOk = !reduce && !document.body.hasAttribute('data-hdr-fixed') && !/(^|\s)pg-docs(\s|$)/.test(document.body.className);
    var lastY = window.scrollY, acc = 0;
    var onScrollHdr = function (y) {
      hdr.classList.toggle('scrolled', y > 24);
      if (!hideOk) return;
      var d = y - lastY; lastY = y;
      acc = (d > 0) === (acc > 0) ? acc + d : d;            /* distance travelled in the current direction */
      var busy = hdr.classList.contains('menu-open') || hdr.contains(document.activeElement) || !!hdr.querySelector('.dd.open');
      if (y < Math.max(320, innerHeight * .8) || busy || acc < -10) hdr.classList.remove('hdr-hide');
      else if (acc > 24) hdr.classList.add('hdr-hide');
    };
    /* read the native position every time (Lenis' own value can lag after a keyboard-focus scroll) */
    if (lenis) lenis.on('scroll', function () { onScrollHdr(window.scrollY); });
    window.addEventListener('scroll', function () { onScrollHdr(window.scrollY); }, { passive: true });
    document.addEventListener('focusin', function () { requestAnimationFrame(function () { onScrollHdr(window.scrollY); }); });
    onScrollHdr(window.scrollY);

    var dds = $$('.dd', hdr);
    var closeAll = function (except) { dds.forEach(function (d) { if (d !== except) { d.classList.remove('open'); $('.dd-t', d).setAttribute('aria-expanded', 'false'); } }); };
    dds.forEach(function (dd) {
      var t = $('.dd-t', dd);
      t.addEventListener('click', function (e) {
        /* 11/30: the Docs trigger is a link to /docs — it navigates on desktop (hover opens the panel);
           on phones / touch it opens the panel instead, and the panel's "All docs" row leads to /docs */
        if (t.tagName === 'A') { if (!mqMobile.matches && window.matchMedia('(hover:hover)').matches) return; e.preventDefault(); }
        e.stopPropagation(); closeAll(dd);
        var o = dd.classList.toggle('open'); t.setAttribute('aria-expanded', o ? 'true' : 'false');
        if (o) playIcons(t);
      });
      dd.addEventListener('mouseenter', function () { if (!mqMobile.matches) { t.setAttribute('aria-expanded', 'true'); playIcons(t); } });
      dd.addEventListener('mouseleave', function () { if (!mqMobile.matches && !dd.classList.contains('open')) t.setAttribute('aria-expanded', 'false'); });
      dd.addEventListener('focusout', function (e) { if (!dd.contains(e.relatedTarget) && !mqMobile.matches) { dd.classList.remove('open'); t.setAttribute('aria-expanded', 'false'); } });
    });
    document.addEventListener('click', function (e) { dds.forEach(function (d) { if (!d.contains(e.target)) { d.classList.remove('open'); $('.dd-t', d).setAttribute('aria-expanded', 'false'); } }); });

    var burger = $('#burger'), menu = $('#menu');
    var setMenu = function (open) {
      menu.classList.toggle('open', open); hdr.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (lenis) open ? lenis.stop() : lenis.start();
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!menu.classList.contains('open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function (e) { if (a.classList.contains('dd-t') && e.defaultPrevented) return; setMenu(false); }); });   /* the Docs trigger (a link) only opens its panel on phones */
    mqMobile.addEventListener && mqMobile.addEventListener('change', function () { if (!mqMobile.matches) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = dds.filter(function (d) { return d.classList.contains('open'); })[0];
      closeAll(null);
      if (open) $('.dd-t', open).focus();
      if (menu.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    var logo = $('.logo', hdr);   /* href="#" only on index: smooth scroll to top */
    if (logo && logo.getAttribute('href') === '#') logo.addEventListener('click', function (e) { e.preventDefault(); if (lenis) lenis.scrollTo(0); else window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- word reveal [data-gen] (words wrapped at runtime; copy unchanged). #hero is started by home.js ---------- */
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var parts = ch.textContent.split(/( +|\n+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^[ \n]+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = p; frag.appendChild(s);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
      });
    })(el);
  }
  XP.splitWords = splitWords;
  var gens = $$('[data-gen]');
  gens.forEach(splitWords);
  if ('IntersectionObserver' in window && !reduce) {
    var gio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); gio.unobserve(e.target); } });
    }, { rootMargin: '100000px 0px -10% 0px' });   /* 11/27 QA: huge top margin = a heading jumped past (anchor, End key) still resolves */
    gens.forEach(function (g) { if (!g.closest('#hero')) gio.observe(g); });
  } else gens.forEach(function (g) { if (!g.closest('#hero')) g.classList.add('in'); });

  /* ---------- live Mainnet stats (logic from the draft) + real block data for the ledger canvases ----------
     Fills [data-xp-stat="block|council|gas|burn"] and [data-xp-live] on any page; feeds XPStream; emits
     'stats' {block,council,gas}, 'block' (number) and 'burn' {value,changed}. Starts only if the page needs it. */
  var RPC = ['https://en-hkg.x-phere.com', 'https://en-bkk.x-phere.com'], idx = 0;
  function group(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function hex(h) { if (typeof h !== 'string') return null; var n = parseInt(h, 16); return isFinite(n) ? n : null; }
  function post(body, tries) {
    tries = tries || RPC.length;
    /* perf 11/27: a page may send its first calls early from <head> (window.XPPRE, keyed by the exact JSON body; index.html):
       use that answer once; if it failed, ask normally */
    var pre = window.XPPRE, pk = pre && JSON.stringify(body), pp = pk && pre[pk];
    if (pp) { delete pre[pk]; return pp.then(function (j) { if (!j) throw 0; return j; }).catch(function () { return post(body, tries); }); }
    return fetch(RPC[idx % RPC.length], { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function (e) { idx++; if (tries > 1) return post(body, tries - 1); throw e; });
  }
  function batch(calls) {
    var body = calls.map(function (c, i) { return typeof c === 'string' ? { jsonrpc: '2.0', id: i + 1, method: c, params: [] } : { jsonrpc: '2.0', id: i + 1, method: c[0], params: c[1] }; });
    return post(body).then(function (j) { var by = {}; (Array.isArray(j) ? j : [j]).forEach(function (x) { by[x.id] = x; }); return body.map(function (p) { var x = by[p.id]; return x && !x.error ? x.result : null; }); });
  }
  function getBlocks(from, to) {
    var calls = []; for (var n = from; n <= to; n++) calls.push(['eth_getBlockByNumber', ['0x' + n.toString(16), false]]);
    return calls.length ? batch(calls).then(function (r) { return r.filter(function (b) { return b && /^0x[0-9a-f]{64}$/i.test(b.hash); }); }) : Promise.resolve([]);
  }
  XP.rpc = { post: post, batch: batch, getBlocks: getBlocks, hex: hex, endpoint: function () { return RPC[idx % RPC.length]; } };
  XP.group = group;
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  /* live numbers (11/27 Mello: "the site wriggles on every block"): no rolling boxes any more — nothing that can change
     the line box. The text is repainted in place; the digits that changed flash in the accent colour (colour only,
     inline spans, no transform/mask), and the value never gets narrower than it has been, so neighbours never move.
     Inside an .od-hold ancestor (an open detail panel) updates wait until XP.release(root). */
  function lockWidth(el) {
    if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
    var w = el.getBoundingClientRect().width;
    if (w && (!el.__mw || w > el.__mw + .5)) { el.__mw = w; el.style.minWidth = Math.ceil(w) + 'px'; }
  }
  function paint(el, v) {
    if (el.closest && el.closest('.od-hold')) { el.__hold = v; return; }
    var prev = el.__v; el.__v = v; el.__hold = null;
    if (prev == null || reduce || prev === v || prev.length !== v.length) {
      el.textContent = v; lockWidth(el);
      if (prev == null) { el.classList.remove('od-flash'); void el.offsetWidth; el.classList.add('od-flash'); }
      return;
    }
    var out = '', i;
    for (i = 0; i < v.length; i++) out += v[i] !== prev[i] && /\d/.test(v[i]) ? '<span class="od-c">' + esc(v[i]) + '</span>' : esc(v[i]);
    el.innerHTML = out; lockWidth(el);
    clearTimeout(el.__ft); el.__ft = setTimeout(function () { if (el.__v === v) el.textContent = v; }, 900);
  }
  XP.release = function (root) { $$('[data-xp-stat]', root).forEach(function (el) { if (el.__hold != null) { var h = el.__hold; el.__hold = null; if (el.__v !== h) paint(el, h); } }); };
  function set(k, v) { $$('[data-xp-stat="' + k + '"]').forEach(function (el) { if (el.__v === v && el.__hold == null) return; paint(el, v); }); }
  XP.set = set; XP.paint = paint;
  function live(ok) { $$('[data-xp-live]').forEach(function (el) { el.classList.toggle('down', !ok); if (!el.classList.contains('live-dot')) el.textContent = ok ? 'Live' : 'Offline'; }); }

  function blockFx(n) {
    $$('.hs-pulse, .bd-pulse, .sec.near .sec-line, [data-xp-pulse]').forEach(function (p) { p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); });
    if (window.XPGL) XPGL.pulse();
    emit('block', n);
  }
  var shown = null, queue = [], tickT = 0, fetchedTo = null, cache = {};
  function tick() {
    var n = queue.shift();
    if (n == null) { clearInterval(tickT); tickT = 0; return; }
    shown = n; set('block', group(n));
    if (cache[n]) { if (window.XPStream) XPStream.land(cache[n]); emit('blockdata', cache[n]); }
    delete cache[n];
    blockFx(n);
    if (!queue.length) { clearInterval(tickT); tickT = 0; }
  }
  function enqueue(h) {
    var from = Math.max(shown + 1, h - 7);
    for (var n = from; n <= h; n++) if (queue.indexOf(n) < 0) queue.push(n);
    clearInterval(tickT); tick();
    if (queue.length) tickT = setInterval(tick, Math.min(1000, 2900 / (queue.length + 1)));
  }
  var backfilled = false, wantBlocks = !!window.XPStream && !!$('#heroStream, #buildStream, #tokStream, #ptStake, #ptMine, #ptUnion, #ftStream, [data-xp-stream], [data-xp-blocks]');
  function onBlock(h) {
    if (shown === null) {
      shown = h; fetchedTo = h; set('block', group(h));
      if (!backfilled && wantBlocks) {
        backfilled = true;
        getBlocks(h - (mqPhone.matches ? 47 : 63), h).then(function (list) { if (window.XPStream && list.length) XPStream.history(list); if (list.length) emit('history', list); }).catch(function () {});
      }
      return;
    }
    var last = queue.length ? queue[queue.length - 1] : shown;
    if (h <= last) return;
    var from = Math.max(fetchedTo + 1, h - 7);
    fetchedTo = h;
    (wantBlocks ? getBlocks(from, h) : Promise.resolve([]))
      .then(function (list) { list.forEach(function (b) { cache[parseInt(b.number, 16)] = b; }); })
      .catch(function () {})
      .then(function () { enqueue(h); });
  }
  /* block height every poll; council and gas once a minute */
  var slowAt = 0, lastC = null, lastG = null;
  function refresh() {
    var slow = Date.now() - slowAt >= 60000;
    batch(slow ? ['eth_blockNumber', 'xp_getCouncilSize', 'eth_gasPrice'] : ['eth_blockNumber']).then(function (o) {
      if (slow) {
        var nc = typeof o[1] === 'number' ? o[1] : hex(o[1]), ng = hex(o[2]);
        if (nc > 0 && nc <= 1000) lastC = nc;
        if (ng !== null) lastG = ng;
        if (nc !== null && ng !== null) slowAt = Date.now();
      }
      var h = hex(o[0]), c = lastC, g = lastG, gs = null;
      if (h !== null) onBlock(h);
      if (c !== null) { set('council', String(c)); if (window.XPStream) XPStream.setCouncil(c); }
      if (g !== null) { var gw = g / 1e9; gs = (gw < 10 ? gw.toFixed(2) : gw.toFixed(1)) + ' gwei'; set('gas', gs); }
      live(h !== null);
      if (h === null && window.XPStream) XPStream.offline();
      emit('stats', { block: h, council: c, gas: gs, gasWei: g });
    }).catch(function () { live(false); if (window.XPStream) XPStream.offline(); emit('stats', null); });
  }
  /* cumulative XP burned — RewardDistributor.totalBurned() */
  function burn() {
    post({ jsonrpc: '2.0', id: 9, method: 'eth_call', params: [{ to: '0x24C5912B63a8B41DA80EBDC2115949fcbb41Fddf', data: '0xd89135cd' }, 'latest'] })
      .then(function (j) {
        if (!j || !j.result) return;
        var xp = BigInt(j.result) / 1000000000000000000n, v = group(xp.toString()), el = $('[data-xp-stat="burn"]');
        var changed = !!el && el.__v !== v; set('burn', v);
        emit('burn', { value: v, changed: changed });
      }).catch(function () {});
  }
  var liveOn = false;
  XP.live = function () {          /* idempotent; call it if a page adds live elements later */
    if (liveOn) return; liveOn = true;
    refresh(); setInterval(function () { if (!document.hidden) refresh(); }, 3000);
    burn(); setInterval(function () { if (!document.hidden) burn(); }, 30000);
  };
  if ($('[data-xp-stat], [data-xp-live]') || wantBlocks) XP.live();

  /* ---------- section hairlines (.sec.band): catch light once on entry, carry each block while near ---------- */
  (function () {
    var secs = $$('.sec.band');   /* dividers only where the surface changes */
    secs.forEach(function (s) { var l = document.createElement('i'); l.className = 'sec-line'; l.setAttribute('aria-hidden', 'true'); s.insertBefore(l, s.firstChild); });
    if (!('IntersectionObserver' in window) || reduce) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('near', e.isIntersecting); if (e.isIntersecting) e.target.classList.add('glint'); }); }, { rootMargin: '0px 0px -25% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  })();

  /* ---------- marquee (.mq-track > .mq-set): clone each set for a seamless loop (clone is aria-hidden + data-dup) ---------- */
  $$('.mq-track').forEach(function (tr) {
    var set0 = $('.mq-set', tr), c = set0.cloneNode(true);
    c.setAttribute('aria-hidden', 'true'); c.setAttribute('data-dup', '');
    $$('img', c).forEach(function (im) { im.alt = ''; });
    tr.appendChild(c);
  });

  /* ---------- pointer light on cells / cards ---------- */
  if (window.matchMedia('(hover:hover)').matches) {
    $$('.cell, .gcard, .evc, .card, [data-spot]').forEach(function (c) {
      c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    });
  }

  /* ---------- ring charts: .tk-ring[data-split="40,40,20"][data-c="ink,ember,mute"] (+ sibling .tk-leg hover) ---------- */
  function ring(w) {
    var sp = w.dataset.split.split(',').map(Number), cs = w.dataset.c.split(','), R = 88, C = 2 * Math.PI * R, gap = 3, acc = 0;
    var o = '<svg viewBox="0 0 212 212" aria-hidden="true"><circle class="trk" cx="106" cy="106" r="' + R + '"/>';
    for (var t = 0; t < 60; t++) { var a = t / 60 * Math.PI * 2, r1 = 99, r2 = t % 5 ? 101 : 104; o += '<line class="tick" x1="' + (106 + r1 * Math.cos(a)).toFixed(2) + '" y1="' + (106 + r1 * Math.sin(a)).toFixed(2) + '" x2="' + (106 + r2 * Math.cos(a)).toFixed(2) + '" y2="' + (106 + r2 * Math.sin(a)).toFixed(2) + '"/>'; }
    sp.forEach(function (v, i) {
      var len = Math.max(0, C * v / 100 - gap);
      o += '<circle class="seg" data-i="' + i + '" cx="106" cy="106" r="' + R + '" style="stroke:var(--tk-' + cs[i] + ');transition-delay:' + (i * .16) + 's" stroke-dasharray="' + len.toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + len.toFixed(2) + '" transform="rotate(' + (acc * 3.6).toFixed(2) + ' 106 106)"/>';
      acc += v;
    });
    w.insertAdjacentHTML('afterbegin', o + '</svg>');
    var segs = $$('.seg', w);
    function show() { segs.forEach(function (s) { s.setAttribute('stroke-dashoffset', '0'); s.style.strokeDashoffset = '0'; }); }
    if (reduce || !('IntersectionObserver' in window)) show();
    else { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { show(); io.disconnect(); } }, { threshold: .4 }); io.observe(w); }
    var leg = w.parentNode.querySelector('.tk-leg');
    if (leg) $$('li', leg).forEach(function (li, i) {
      li.addEventListener('mouseenter', function () { w.classList.add('hl'); segs.forEach(function (s, j) { s.classList.toggle('on', j === i); }); });
      li.addEventListener('mouseleave', function () { w.classList.remove('hl'); segs.forEach(function (s) { s.classList.remove('on'); }); });
    });
  }
  XP.ring = ring;
  $$('.tk-ring[data-split]').forEach(ring);

  /* ---------- copy: any [data-cp] (value = attribute; empty = text of the nearest .code pre / [data-cp-scope] pre|code) ---------- */
  function copyText(v) {
    try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(v).catch(fallbackCopy.bind(null, v)); } catch (e) {}
    fallbackCopy(v);
  }
  function fallbackCopy(v) {
    try { var ta = document.createElement('textarea'); ta.value = v; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;left:-9999px'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cp]');
    if (!b) return;
    var v = b.getAttribute('data-cp');
    if (!v) { var box = b.closest('.code, [data-cp-scope]'), src = box && box.querySelector('pre, code'); v = src ? src.innerText.replace(/\n$/, '') : ''; }
    if (!v) return;
    copyText(v);
    var t = $('.cp-t', b) || (b.children.length ? null : b), ic = $('.cp-i', b);
    if (t && b.__orig == null) b.__orig = t.textContent;
    if (t) t.textContent = 'Copied';
    b.classList.add('done'); if (ic) ic.setAttribute('name', 'check');
    clearTimeout(b.__t); b.__t = setTimeout(function () { if (t) t.textContent = b.__orig; b.classList.remove('done'); if (ic) ic.setAttribute('name', 'copy'); }, 1600);
  });

  /* ---------- tabs: .tabs[role=tablist] > .tab[role=tab][aria-controls] ; emits 'xp:tab' (bubbles) on the tablist ---------- */
  function tabs(tl) {
    var list = $$('[role="tab"]', tl);
    if (!list.length || tl.__tabs) return; tl.__tabs = true;
    var ind = document.createElement('i'); ind.className = 'tabs-ind'; ind.setAttribute('aria-hidden', 'true'); tl.insertBefore(ind, tl.firstChild);
    function move(t) { ind.style.width = t.offsetWidth + 'px'; ind.style.transform = 'translateX(' + t.offsetLeft + 'px)'; }
    function select(t, focus) {
      list.forEach(function (x) {
        var sel = x === t, p = x.getAttribute('aria-controls') && document.getElementById(x.getAttribute('aria-controls'));
        x.setAttribute('aria-selected', sel ? 'true' : 'false'); x.tabIndex = sel ? 0 : -1;
        if (p) { p.hidden = !sel; if (sel && !reduce) { p.classList.remove('tp-in'); void p.offsetWidth; p.classList.add('tp-in'); } }
      });
      move(t); if (focus) t.focus();
      tl.dispatchEvent(new CustomEvent('xp:tab', { bubbles: true, detail: { tab: t, value: t.dataset.value || t.textContent.trim() } }));
      if (hasGsap) ScrollTrigger.refresh();
    }
    list.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, j = list.indexOf(t);
        if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'Home' || k === 'End') {
          e.preventDefault();
          j = k === 'Home' ? 0 : k === 'End' ? list.length - 1 : (j + (k === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
          select(list[j], true);
        }
      });
    });
    var first = list.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || list[0];
    list.forEach(function (x) { var p = x.getAttribute('aria-controls') && document.getElementById(x.getAttribute('aria-controls')); x.setAttribute('aria-selected', x === first ? 'true' : 'false'); x.tabIndex = x === first ? 0 : -1; if (p) p.hidden = x !== first; });
    ind.style.transition = 'none'; move(first); void ind.offsetWidth; ind.style.transition = '';
    function re() { var s = list.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0]; if (s) move(s); }
    window.addEventListener('resize', re);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(re);
  }
  XP.tabs = tabs;
  $$('.tabs[role="tablist"]').forEach(tabs);

  /* ---------- accordion: .acc-i > button.acc-t[aria-expanded] + .acc-p > .acc-in ---------- */
  function accOpen(i, o) {
    var t = $('.acc-t', i); i.classList.toggle('open', o); if (t) t.setAttribute('aria-expanded', o ? 'true' : 'false');
    if (o) playIcons(i);
    if (hasGsap) setTimeout(function () { ScrollTrigger.refresh(); }, 480);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.acc-t');
    if (!t) return;
    var i = t.closest('.acc-i'); if (i) accOpen(i, !i.classList.contains('open'));
  });

  /* ---------- in-page anchors: smooth with Lenis, clear the fixed header; open an accordion that holds the target ---------- */
  function target(hash) { try { return hash && hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch (e) { return null; } }
  function revealTarget(el) { var i = el.closest && el.closest('.acc-i'); if (i && !i.classList.contains('open')) accOpen(i, true); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#' || e.defaultPrevented) return;
    var el = target(a.getAttribute('href')); if (!el) return;
    e.preventDefault(); revealTarget(el);
    if (lenis) lenis.scrollTo(el, { offset: -84 }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (history.pushState) history.pushState(null, '', a.getAttribute('href'));
  });
  if (location.hash) { var t0 = target(location.hash); if (t0) revealTarget(t0); }

  /* ---------- scroll reveals: these blocks rise in once; add [data-rv] to any element to join ---------- */
  XP.reveal = function (sel) {
    if (!hasGsap || reduce) return;
    gsap.set(sel, { opacity: 0, y: 16 });
    ScrollTrigger.batch(sel, {
      start: 'top 90%', once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .08, clearProps: 'transform,opacity' }); }
    });
  };
  if (hasGsap) {
    if (!reduce) {
      var sel = $$('.cells, .pt, .rm-col, .evc, .term, .evo2, [data-rv]').filter(function (el) { return !el.closest('[data-rv-off]'); });
      if (sel.length) XP.reveal(sel);
      $$('.sec-head').forEach(function (h) {
        var parts = $$('.eyebrow, .lede', h);
        if (parts.length) gsap.from(parts, { opacity: 0, y: 10, duration: .9, ease: 'expo.out', stagger: .08, clearProps: 'transform,opacity', scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
      });
    }
    window.addEventListener('load', function () { ScrollTrigger.refresh(); if (window.XPStream) XPStream.relayout(); });
  }
})();

/* ---------- interaction + scroll layer (11/27 core pass) — every page, no page code needed ----------
   Magnetic + pointer sheen on .btn / [data-magnetic] · sliding nav highlight · dropdown + mobile-menu cascades ·
   header scroll-progress hairline · reveal engine (section heads, section blocks, list/grid children, footer) ·
   scroll-linked [data-parallax] / [data-scale-in] · marquee pauses off-screen.
   Motion = WAAPI opacity + the individual `translate` / `scale` properties only (never `transform`, so page transforms
   compose). Nothing is hidden without JS; reduced motion = no arming at all. Hooks (SITE.md "Core motion hooks"):
     data-magnetic[="1.4"] · data-magnetic-off · data-rv-off · data-stagger[="70"] · data-rv-fx="fade|left|right|scale" ·
     data-parallax="0.08" · data-scale-in · data-lift · data-spot.  API: XP.arm(el, {fx, d, y}) · XP.magnetic(el). */
(function () {
  'use strict';
  var XP = window.XP; if (!XP) return;
  var $ = XP.$, $$ = XP.$$, reduce = XP.reduce, root = document.documentElement;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)');
  var hasIO = 'IntersectionObserver' in window;
  var EASE = 'cubic-bezier(.16,1,.3,1)';
  var canAnimate = !!(Element.prototype.animate);
  function clamp(v, a) { return v > a ? a : v < -a ? -a : v; }

  /* ---------- 1. buttons: magnetic pull (spring, interruptible) + pointer sheen (--bx/--by) ---------- */
  var MAG = '.btn, [data-magnetic]';
  function magSkip(el) {
    return !!(el.closest('[data-magnetic-off], .menu, .dd-p') || (root.hasAttribute('data-hero') && el.closest('#hero .ctas')));
  }
  function initBtn(el) {
    if (el.__mg) return el.__mg; 
    var st = el.__mg = { enter: null };
    var mag = !reduce && !magSkip(el), k = parseFloat(el.getAttribute('data-magnetic')) || 1;
    var x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, inside = false;
    function frame() {
      vx = (vx + (tx - x) * .17) * .72; vy = (vy + (ty - y) * .17) * .72; x += vx; y += vy;
      if (!inside && Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) < .06) {
        raf = 0; x = y = vx = vy = 0; el.style.translate = ''; el.style.removeProperty('--mgx'); el.style.removeProperty('--mgy'); return;
      }
      el.style.translate = x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
      el.style.setProperty('--mgx', (x * .4).toFixed(2) + 'px'); el.style.setProperty('--mgy', (y * .4).toFixed(2) + 'px');
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    function move(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--bx', (e.clientX - r.left).toFixed(0) + 'px'); el.style.setProperty('--by', (e.clientY - r.top).toFixed(0) + 'px');
      if (!mag || el.style.transform) return;      /* a page script owns this element's transform: stay out */
      inside = true;
      var cx = r.left + r.width / 2 - x, cy = r.top + r.height / 2 - y;
      tx = clamp((e.clientX - cx) * .3 * k, Math.min(12, r.width * .12) * k);
      ty = clamp((e.clientY - cy) * .42 * k, Math.min(8, r.height * .24) * k);
      kick();
    }
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', function () { inside = false; tx = ty = 0; kick(); });
    st.enter = move;
    return st;
  }
  XP.magnetic = initBtn;
  if (fine.matches) document.addEventListener('pointerover', function (e) {     /* lazy + works for buttons added later */
    var el = e.target.closest && e.target.closest(MAG);
    if (el && !el.__mg) initBtn(el).enter(e);
  }, { passive: true });

  /* ---------- 1b. magnetic arrow (11/27): rows that are one big link (home .apr with its row-wide .pill overlay, ecosystem
     a.apr › .go, or any [data-magnetic-icon] host) keep the link itself still — only the small arrow icon at the row's end
     leans toward the cursor once it is near (≤ 5 × 4 px), then springs back. Fine pointer only; reduced motion = off.
     Writes the `translate` property, so the CSS hover nudge (transform) still composes. ---------- */
  var MICON = '.apr, [data-magnetic-icon]';
  function initIcon(host) {
    if (host.__mi !== undefined) return host.__mi;
    var ic = host.querySelector('.pill animate-icons, .go animate-icons, [data-magnetic-icon] animate-icons') ||
             (host.hasAttribute('data-magnetic-icon') ? host.querySelector('animate-icons') : null);
    if (!ic || reduce) return (host.__mi = null);
    var x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, R = 150;
    function frame() {
      vx = (vx + (tx - x) * .16) * .7; vy = (vy + (ty - y) * .16) * .7; x += vx; y += vy;
      if (!tx && !ty && Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) < .05) { raf = 0; x = y = vx = vy = 0; ic.style.translate = ''; return; }
      ic.style.translate = x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    function move(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var r = ic.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2 - x), dy = e.clientY - (r.top + r.height / 2 - y);
      var d = Math.hypot(dx, dy), f = d < R ? 1 - d / R : 0; f = f * f * (3 - 2 * f);     /* smooth falloff to 0 at R px from the arrow */
      tx = clamp(dx * .3 * f, 5); ty = clamp(dy * .3 * f, 4); kick();
    }
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerleave', function () { tx = ty = 0; kick(); });
    return (host.__mi = { enter: move });
  }
  XP.magneticIcon = initIcon;
  if (fine.matches && !reduce) document.addEventListener('pointerover', function (e) {   /* lazy: ecosystem builds its rows later */
    var h = e.target.closest && e.target.closest(MICON);
    if (h && h.__mi === undefined) { var m = initIcon(h); if (m) m.enter(e); }
  }, { passive: true });

  /* ---------- 2. header: sliding hover pill, dropdown/mobile cascades, scroll progress ---------- */
  var hdr = $('#hdr'), menu = $('#menu');
  if (menu) {
    $$(':scope > *', menu).forEach(function (c, i) { c.style.setProperty('--mi', i); });
    $$('.dd-p', menu).forEach(function (p) {
      var gs = $$('.dg', p);
      if (gs.length) gs.forEach(function (g, gi) { $$('a, .dh', g).forEach(function (a, i) { a.style.setProperty('--di', Math.min(i + gi, 8)); }); });
      else $$('a', p).forEach(function (a, i) { a.style.setProperty('--di', i); });
    });
    if (fine.matches) {
      var hl = document.createElement('i'); hl.className = 'nav-hl'; hl.setAttribute('aria-hidden', 'true');
      menu.insertBefore(hl, menu.firstChild); menu.classList.add('has-hl');
      var shown = false;
      $$(':scope > a, .dd-t', menu).forEach(function (it) {
        it.addEventListener('pointerenter', function () {
          if (XP.mqMobile.matches) return;
          var m = menu.getBoundingClientRect(), r = it.getBoundingClientRect();
          if (!shown) { hl.style.transition = 'none'; }
          hl.style.width = r.width + 'px'; hl.style.transform = 'translateX(' + (r.left - m.left) + 'px)';
          if (!shown) { void hl.offsetWidth; hl.style.transition = ''; shown = true; }
          menu.classList.add('hl-on');
        });
      });
      menu.addEventListener('pointerleave', function () { shown = false; menu.classList.remove('hl-on'); });
    }
  }
  if (hdr) {
    var prog = document.createElement('i'); prog.className = 'hdr-prog'; prog.setAttribute('aria-hidden', 'true'); hdr.appendChild(prog);
    var max = 0, praf = 0;
    var measure = function () { max = Math.max(0, root.scrollHeight - innerHeight); hdr.classList.toggle('has-prog', max > innerHeight * 1.5); };
    var paintP = function () { praf = 0; prog.style.transform = 'scaleX(' + (max ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ')'; };
    var onS = function () { if (!praf) praf = requestAnimationFrame(paintP); };
    measure(); paintP();
    if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); onS(); }).observe(document.body);
    window.addEventListener('resize', function () { measure(); onS(); });
    window.addEventListener('scroll', onS, { passive: true });
  }

  /* ---------- 3. reveal engine ---------- */
  var FX = {
    up: function (o) { return [{ opacity: 0, translate: '0 ' + (o.y || 18) + 'px' }, { opacity: 1, translate: '0 0' }]; },
    fade: function () { return [{ opacity: 0 }, { opacity: 1 }]; },
    left: function (o) { return [{ opacity: 0, translate: -(o.x || 14) + 'px 0' }, { opacity: 1, translate: '0 0' }]; },
    right: function (o) { return [{ opacity: 0, translate: (o.x || 14) + 'px 0' }, { opacity: 1, translate: '0 0' }]; },
    scale: function () { return [{ opacity: 0, scale: .96, translate: '0 10px' }, { opacity: 1, scale: 1, translate: '0 0' }]; },
    /* upgrade-1127: a wipe from the bottom edge (images, panels) and a soft focus pull (large type) */
    clip: function () { return [{ clipPath: 'inset(18% 0 0 0 round 14px)', opacity: 0, translate: '0 24px' }, { clipPath: 'inset(0 0 0 0 round 0px)', opacity: 1, translate: '0 0' }]; },
    blur: function (o) { return [{ opacity: 0, filter: 'blur(10px)', translate: '0 ' + (o.y || 12) + 'px' }, { opacity: 1, filter: 'blur(0px)', translate: '0 0' }]; }
  };
  var rio = null, pendingBatch = [], batchT = 0;
  function play(el, instant, order) {
    var o = el.__rv; if (!o || o.done) return; o.done = true;
    el.classList.remove('rv-a');
    if (o.ey) el.classList.add('ey-in');
    if (instant || !canAnimate) return;
    try {
      el.animate((FX[o.fx] || FX.up)(o), { duration: o.dur || 900, delay: (o.d || 0) + (order || 0) * 75, easing: EASE, fill: 'backwards' });
    } catch (e) {}
  }
  function flush() {
    batchT = 0;
    var b = pendingBatch; pendingBatch = [];
    /* one batch = everything that entered together: auto blocks cascade in document order (group members keep their own delays) */
    b.sort(function (a, c) { return a.compareDocumentPosition(c) & 4 ? -1 : 1; });
    var n = 0;
    b.forEach(function (el) { play(el, false, el.__rv.g ? 0 : Math.min(n++, 5)); });
  }
  function onRv(es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      rio.unobserve(e.target);
      if (e.boundingClientRect.bottom < 0) play(e.target, true);     /* jumped past it (anchor / End key): just show it */
      else pendingBatch.push(e.target);
    });
    if (pendingBatch.length && !batchT) batchT = requestAnimationFrame(flush);
  }
  function arm(el, o) {
    if (reduce || !hasIO || !el || el.__rv) return;
    if (getComputedStyle(el).display === 'contents') {      /* no box: it never intersects and its opacity does nothing — arm its children */
      Array.prototype.slice.call(el.children).forEach(function (k, i) { if (!owned(k)) arm(k, { d: ((o && o.d) || 0) + Math.min(i, 8) * 70, g: 1, fx: o && o.fx }); });
      return;
    }
    el.__rv = o || {};
    if (!rio) rio = new IntersectionObserver(onRv, { rootMargin: '100000px 0px -7% 0px' });   /* huge top margin: anything above the fold counts as seen */
    el.classList.add('rv-a');
    rio.observe(el);
  }
  XP.arm = arm;
  window.addEventListener('beforeprint', function () { $$('.rv-a').forEach(function (el) { play(el, true); }); });

  var CORE_GSAP = '.cells, .pt, .rm-col, .evc, .term, .evo2, [data-rv], .rise, [data-parallax], [data-scale-in]';
  /* never nest reveals (11/27 final QA): a block inside an armed one, or one that holds an element another system
     (core GSAP batch, word reveal, a page's own gsap.from, an already armed head) reveals, would fade twice */
  function inArmed(el) { return !!(el.parentElement && el.parentElement.closest('.rv-a')); }
  function holdsReveal(el) { return !!el.querySelector('.rv-a, [data-gen], [style*="opacity: 0"], ' + CORE_GSAP); }
  function owned(el) {          /* true if another system already animates it, or it isn't a normal visible block */
    if (el.closest('[data-rv-off]') || el.matches(CORE_GSAP) || el.__rv) return true;
    if (inArmed(el) || holdsReveal(el)) return true;
    if (/^(SCRIPT|STYLE|TEMPLATE|LINK|BR|HR)$/.test(el.tagName) || el.hidden) return true;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed' || parseFloat(cs.opacity) < .99) return true;
    if (cs.animationName && cs.animationName !== 'none') return true;
    return false;
  }
  function listy(el) {
    var kids = Array.prototype.slice.call(el.children);
    if (kids.length < 2 || kids.length > 12) return null;
    var cs = getComputedStyle(el), isList = /^(UL|OL|DL)$/.test(el.tagName) || cs.display.indexOf('grid') > -1 || cs.display.indexOf('flex') > -1;
    if (!isList) return null;
    var tag = kids[0].tagName, same = kids.filter(function (k) { return k.tagName === tag; }).length;
    if (same < kids.length * .75) return null;
    var vh = innerHeight;
    if (kids.some(function (k) { return k.getBoundingClientRect().height > vh * .9; })) return null;
    return kids;
  }
  function autoArm() {
    if (reduce || !hasIO || !canAnimate) return;
    var main = $('main') || document.body;
    var secs = $$('section', main).filter(function (s) { return s.parentElement === main || s.parentElement.parentElement === main; });
    var first = secs[0];
    /* (a) section heads: eyebrow slides in + its rule draws; everything after .hd-t rises after the heading */
    $$('.hd', main).forEach(function (hd) {
      var sec = hd.closest('section');
      if (!sec || sec === first || hd.closest('#hero, .phero, [data-rv-off]')) return;
      var ey = $('.hd-t .eyebrow', hd);
      if (ey && !owned(ey)) arm(ey, { fx: 'left', dur: 800, ey: true, g: 1 });
      $$(':scope > :not(.hd-t)', hd).forEach(function (c, i) { if (!owned(c)) arm(c, { d: 160 + i * 80, y: 14, g: 1 }); });
    });
    /* (b) section blocks after the head; a list/grid block cascades its children */
    secs.forEach(function (sec) {
      if (sec === first || sec.matches('#hero, .phero, [data-rv-off]')) return;
      $$(':scope > .wrap, :scope > div > .wrap', sec).forEach(function (wrap) {
        Array.prototype.slice.call(wrap.children).forEach(function block(b, depth, arr) {
          if (arr) depth = 0;             /* called by forEach: (el, index, array) */
          if (b.classList.contains('hd')) return;
          if (owned(b)) {     /* a wrapper around another system's reveal: look one level in instead (e.g. head + figures) */
            if (depth < 2 && !b.closest('[data-rv-off]') && !b.matches(CORE_GSAP) && !b.__rv && !inArmed(b) && holdsReveal(b))
              Array.prototype.slice.call(b.children).forEach(function (c) { block(c, depth + 1); });
            return;
          }
          var st = b.hasAttribute('data-stagger');
          var kids = st ? Array.prototype.slice.call(b.children) : listy(b);
          if (kids) {
            var step = parseFloat(b.getAttribute('data-stagger')) || 70, n = 0;
            kids.forEach(function (k) { if (!owned(k)) arm(k, { d: Math.min(n++, 8) * step, g: 1, fx: b.getAttribute('data-rv-fx') || k.getAttribute('data-rv-fx') }); });
          } else arm(b, { fx: b.getAttribute('data-rv-fx') });
        });
      });
    });
    /* (c) explicit [data-stagger] anywhere else */
    $$('[data-stagger]').forEach(function (b) {
      if (b.closest('[data-rv-off]')) return;
      var step = parseFloat(b.getAttribute('data-stagger')) || 70;
      Array.prototype.slice.call(b.children).forEach(function (k, i) { if (!owned(k)) arm(k, { d: Math.min(i, 8) * step, g: 1, fx: b.getAttribute('data-rv-fx') }); });
    });
  }

  /* ---------- 4. footer: logo, mail and links rise in; the mark settles onto its ring ---------- */
  function footer() {
    var ft = $('#footer'); if (!ft || reduce || !hasIO) return;
    if (ft.getBoundingClientRect().top < innerHeight) return;
    ft.classList.add('ft-pre');
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      ft.classList.add('ft-go');
      setTimeout(function () { ft.classList.remove('ft-pre', 'ft-go'); }, 2400);
    }, { rootMargin: '100000px 0px -12% 0px' });
    io.observe(ft);
  }

  /* ---------- 5. scroll-linked: [data-parallax="0.08"] drifts against the scroll, [data-scale-in] grows to 1 as it enters ---------- */
  function scrollLinked() {
    if (reduce || !hasIO) return;
    var items = $$('[data-parallax], [data-scale-in]'); if (!items.length) return;
    var act = [], raf = 0;
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = act.indexOf(e.target); if (e.isIntersecting && i < 0) act.push(e.target); else if (!e.isIntersecting && i > -1) act.splice(i, 1); });
      tick();
    }, { rootMargin: '20% 0px' });
    function upd() {
      raf = 0; var vh = innerHeight;
      var rs = act.map(function (el) { return el.getBoundingClientRect(); });     /* all reads, then all writes */
      act.forEach(function (el, i) {
        var r = rs[i];
        if (el.hasAttribute('data-parallax')) {
          var f = parseFloat(el.getAttribute('data-parallax')) || .08, v = clamp(((r.top + r.height / 2) - vh / 2) * -f, 90);
          el.style.translate = '0 ' + v.toFixed(1) + 'px';
        } else {
          var p = Math.max(0, Math.min(1, (vh - r.top) / (vh * .6))), e = 1 - Math.pow(1 - p, 3);
          el.style.scale = (.94 + .06 * e).toFixed(4); el.style.translate = '0 ' + ((1 - e) * 28).toFixed(1) + 'px';
        }
      });
    }
    function tick() { if (!raf) raf = requestAnimationFrame(upd); }
    items.forEach(function (el) { sio.observe(el); });
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
  }

  /* ---------- 6. marquees pause while off-screen ---------- */
  if (hasIO) {
    var mio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('mq-off', !e.isIntersecting); }); });
    $$('.mq').forEach(function (m) { mio.observe(m); });
  }

  /* ---------- 7. scroll progress (upgrade-1127): [data-progress] writes --p = 0…1 on the element while it moves ----------
     Modes (attribute value):  through (default) 0 = top enters at the bottom … 1 = bottom leaves at the top
                               enter   0 = top at the bottom edge … 1 = top at 25% of the viewport
                               center  0 = top at the bottom edge … 1 = element centred in the viewport
                               pin     0 = top reaches the top … 1 = bottom reaches the bottom (a tall scene with a sticky child)
     CSS reads var(--p, 1), so without JS / with reduced motion everything sits in its finished state (--p is set to 1).
     API: XP.progress(el, fn, mode) calls fn(p, el) on change (page scripts build scrubbed scenes on it). */
  var PR = [], prRaf = 0, prIo = null;
  function prCalc(o, r, vh) {
    var m = o.mode, p;
    if (m === 'pin') p = -r.top / Math.max(1, r.height - vh);
    else if (m === 'enter') p = (vh - r.top) / (vh * .75);
    else if (m === 'center') p = (vh - r.top) / Math.max(1, (vh + r.height) / 2);
    else p = (vh - r.top) / (vh + r.height);
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }
  function prFrame() {
    prRaf = 0; var vh = innerHeight;
    var act = PR.filter(function (o) { return o.on; }), rs = act.map(function (o) { return o.el.getBoundingClientRect(); });
    act.forEach(function (o, i) {
      var p = prCalc(o, rs[i], vh);
      if (Math.abs(p - o.p) < .0004) return;
      o.p = p;
      if (o.css) o.el.style.setProperty('--p', p.toFixed(4));
      if (o.end) { if (p >= .999) o.el.setAttribute('data-p-end', ''); else o.el.removeAttribute('data-p-end'); }
      o.fns.forEach(function (fn) { try { fn(p, o.el); } catch (e) {} });
    });
  }
  function prKick() { if (!prRaf) prRaf = requestAnimationFrame(prFrame); }
  function progress(el, fn, mode, css) {
    if (!el) return;
    var o = el.__pr;
    if (!o) {
      o = el.__pr = { el: el, mode: mode || el.getAttribute('data-progress') || 'through', p: -1, on: false, fns: [], css: css !== false, end: el.hasAttribute('data-expand') };
      PR.push(o);
      if (reduce || !hasIO) { o.p = 1; if (o.css) el.style.setProperty('--p', 1); if (o.end) el.setAttribute('data-p-end', ''); }
      else {
        if (!prIo) {
          prIo = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.__pr.on = e.isIntersecting; }); prKick(); }, { rootMargin: '25% 0px' });
          window.addEventListener('scroll', prKick, { passive: true });
          window.addEventListener('resize', function () { PR.forEach(function (q) { q.p = -1; }); prKick(); });
        }
        prIo.observe(el);
      }
    }
    if (fn) { o.fns.push(fn); if (reduce || !hasIO) fn(1, el); else if (o.p >= 0) fn(o.p, el); }
    return o;
  }
  XP.progress = progress;

  /* ---------- 8. [data-count]: the figures inside count up once as the element comes into view ----------
     Numbers keep their own format (grouping commas, decimals, signs and units around them); each number is held at its
     final width so nothing beside it moves. Live figures ([data-xp-stat]) are skipped — they animate on their own. */
  function fmtN(v, it) { var s = v.toFixed(it.dp); if (it.grp) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return s; }
  function countUp(host) {
    var nodes = [], tw = document.createTreeWalker(host, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) if (/\d/.test(n.textContent) && !n.parentElement.closest('[data-xp-stat], [aria-hidden="true"], .cnt')) nodes.push(n);
    var items = [];
    nodes.forEach(function (t) {
      var m = /(\d[\d,]*)(\.\d+)?/.exec(t.textContent); if (!m) return;
      var raw = m[0], dp = m[2] ? m[2].length - 1 : 0, val = parseFloat(raw.replace(/,/g, '')), grp = raw.indexOf(',') > -1;
      if (!isFinite(val) || val === 0) return;
      /* the whole text node becomes one span (prefix + number + suffix), so flex/grid parents keep the same item count */
      var full = t.textContent, sp = document.createElement('span'); sp.className = 'cnt'; sp.textContent = full; t.parentNode.replaceChild(sp, t);
      items.push({ sp: sp, raw: full, pre: full.slice(0, m.index), post: full.slice(m.index + raw.length), val: val, dp: dp, grp: grp });
    });
    if (!items.length) return;
    var ws = items.map(function (it) { return it.sp.getBoundingClientRect().width; });
    items.forEach(function (it, i) { it.sp.style.minWidth = ws[i] + 'px'; it.sp.textContent = it.pre + fmtN(0, it) + it.post; });
    var t0 = 0, D = 1500;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 4);
      items.forEach(function (it) { it.sp.textContent = k >= 1 ? it.raw : it.pre + fmtN(it.val * e, it) + it.post; });
      if (k < 1) requestAnimationFrame(step); else items.forEach(function (it) { it.sp.style.minWidth = ''; });
    }
    requestAnimationFrame(step);
  }
  XP.countUp = countUp;
  function counts() {
    if (reduce || !hasIO) return;
    var els = $$('[data-count]'); if (!els.length) return;
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; cio.unobserve(e.target);
        if (e.boundingClientRect.bottom < 0) return;          /* jumped past it: leave the final value */
        countUp(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .4 });
    els.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- 9. [data-expand]: a section or panel opens from an inset, rounded frame to full bleed as it enters
     (core.css draws it from --p; the clip is dropped entirely once it is open, so tooltips/shadows are never cut) ---------- */
  function expands() { $$('[data-expand], [data-progress]').forEach(function (el) { progress(el, null, el.getAttribute('data-progress') || (el.hasAttribute('data-expand') ? 'enter' : null)); }); }

  /* page scripts run after core.js: arm once they have set their own states */
  function boot() { try { autoArm(); footer(); scrollLinked(); counts(); expands(); } catch (e) { console.warn('[XP] motion', e); } }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();

/* external links open in a new tab (review 11/25 #4): any http(s) link to another host
   that has no explicit target gets target=_blank + rel=noopener. mailto/tel/internal untouched. */
(function () {
  function mark(root) {
    (root || document).querySelectorAll('a[href^="http"]').forEach(function (a) {
      if (a.hasAttribute('target')) return;
      try { if (new URL(a.href).host === location.host && location.protocol !== 'file:') return; } catch (e) { return; }
      a.setAttribute('target', '_blank');
      var rel = (a.getAttribute('rel') || '').split(/\s+/);
      if (rel.indexOf('noopener') < 0) rel.push('noopener');
      a.setAttribute('rel', rel.join(' ').trim());
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mark(); });
  else mark();
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) mark(n); }); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();

/* footer mark (11/27): run its CSS idle only while the footer is on screen */
(function () {
  var st = document.getElementById('ftStage'); if (!st || !('IntersectionObserver' in window)) { if (st) st.classList.add('ft-live'); return; }
  new IntersectionObserver(function (es) { st.classList.toggle('ft-live', es[0].isIntersecting); }, { rootMargin: '80px 0px' }).observe(st);
})();

/* ---------- FOOTER 1130: Docs disclosure in the footer sitemap ----------
   button.ftr-dt[aria-expanded][aria-controls] opens .ftr-dp (CSS animates the height; closed links are visibility:hidden,
   so they leave the tab order). Esc closes and returns focus. If the opened panel ends below the fold it is scrolled
   into view once it has finished opening (Lenis when present). */
(function () {
  var b = document.querySelector('.ftr-dt'); if (!b) return;
  var p = document.getElementById(b.getAttribute('aria-controls')); if (!p) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reveal() {
    var r = p.getBoundingClientRect(), over = r.bottom - innerHeight + 24;
    if (over <= 0) return;
    var y = (window.scrollY || window.pageYOffset) + Math.min(over, Math.max(0, r.top - 84));
    if (window.lenis && window.lenis.scrollTo) { try { window.lenis.resize(); } catch (e) {} window.lenis.scrollTo(y, { duration: reduce ? 0 : .9, immediate: reduce }); }
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  function set(o) {
    b.setAttribute('aria-expanded', o ? 'true' : 'false');
    p.classList.toggle('open', o);
    if (o && reduce) reveal();
    if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 600);
  }
  b.addEventListener('click', function () { set(b.getAttribute('aria-expanded') !== 'true'); });
  p.addEventListener('transitionend', function (e) { if (e.target === p && p.classList.contains('open')) reveal(); });
  function esc(e) { if (e.key === 'Escape' && b.getAttribute('aria-expanded') === 'true') { set(false); b.focus(); } }
  b.addEventListener('keydown', esc); p.addEventListener('keydown', esc);
})();

/* ---------- LINE BREAKS 1209: keep tokens whole ----------
   Hyphenated words ("dual-chain", "Proof-of-Work", "stake.x-phere.com") are wrapped in span.nwb so they never split at
   the hyphen, and a number keeps its unit ("35,000,000 XP", "25 gwei", "~1 sec") with a no-break space. Text only:
   code, pre, inputs, scripts and SVG are left alone; nothing is reworded. */
(function () {
  var UNITS = 'XP|TPS|gwei|Gwei|sec|ms|s|days?|hours?|blocks?|years?|minutes?|UTC|M|B|K|USD|USDT|USDC|KRW|KB|MB|GB|TB|GHz|MHz|ETH|BTC|cores?|vCPU';
  var reNum = new RegExp('(\\d[\\d,.]*)[ \\t]+(' + UNITS + ')(?=[\\s.,;:)\\]]|$)', 'g');
  var reHy = /[A-Za-z0-9][A-Za-z0-9.]*(?:-[A-Za-z0-9]+)+/g;
  var SKIP = /^(CODE|PRE|SCRIPT|STYLE|TEXTAREA|INPUT|SVG|KBD|SAMP|BUTTON)$/i;
  function skip(el) {
    for (var e = el; e && e !== document.body; e = e.parentElement) {
      if (SKIP.test(e.tagName) || (e.classList && (e.classList.contains('nwb') || e.classList.contains('nw')))) return true;
    }
    return false;
  }
  /* text sitting directly in a flex/grid box: a span inside it would become its own item and tear the sentence apart (12/21) */
  function boxed(el) { return /flex|grid/.test(getComputedStyle(el).display); }
  function run(root) {
    if (!root) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], whole = [], n;
    while ((n = tw.nextNode())) if (/\S-\S|\d[ \t]+[A-Za-z]/.test(n.nodeValue) && !skip(n.parentElement)) { list.push(n); whole.push(boxed(n.parentElement)); }
    list.forEach(function (node, i) {
      var t = node.nodeValue.replace(reNum, '$1 $2');
      var parts = [], last = 0, m;
      reHy.lastIndex = 0;
      while (!whole[i] && (m = reHy.exec(t))) {
        if (m[0].length > 30) continue;
        parts.push(document.createTextNode(t.slice(last, m.index)));
        var s = document.createElement('span'); s.className = 'nwb'; s.textContent = m[0]; parts.push(s);
        last = m.index + m[0].length;
      }
      if (!parts.length) { if (t !== node.nodeValue) node.nodeValue = t; return; }
      parts.push(document.createTextNode(t.slice(last)));
      var f = document.createDocumentFragment(); parts.forEach(function (p) { f.appendChild(p); });
      node.parentNode.replaceChild(f, node);
    });
  }
  /* no one-word last line: the last two words of a block are joined (both short), and a mark of punctuation that
     follows a link / code chip stays with it */
  var BLOCK = 'p, li, dd, dt, td, figcaption, .lede';   /* headings are balanced instead */
  function tail(el) {
    if (el.dataset.lbT || el.querySelector('p, li, ul, ol, div, table')) return;
    el.dataset.lbT = '1';
    var lw = /(\S+)\s+(\S+)\s*$/.exec(el.textContent.replace(/\u00a0/g, ' '));   /* joined pair must stay short enough to wrap */
    if (!lw || lw[1].length + lw[2].length > (/^T[DH]$/.test(el.tagName) ? 24 : 26)) return;
    var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), ns = [], n;
    while ((n = tw.nextNode())) if (!/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)) ns.push(n);
    var k = ns.length - 1; while (k >= 0 && !/\S/.test(ns[k].nodeValue)) k--;
    if (k < 0) return;
    var v = ns[k].nodeValue, tr = v.replace(/\s+$/, ''), trail = v.slice(tr.length);
    var m = /(\S)[ \t\n]+(\S{1,18})$/.exec(tr);
    if (m) {                                   /* two words in the same text: join them */
      var prev = /\S+$/.exec(tr.slice(0, m.index + 1));
      if (prev && prev[0].length <= 18) ns[k].nodeValue = tr.slice(0, m.index + 1) + '\u00a0' + m[2] + trail;
      return;
    }
    if (tr.replace(/^\s+/, '').length > 18) return;
    if (/^\s/.test(tr)) { ns[k].nodeValue = '\u00a0' + tr.replace(/^\s+/, '') + trail; return; }   /* " word" after an element */
    for (var q = k - 1; q >= 0; q--) {         /* the space sits at the end of an earlier text */
      var pv = ns[q].nodeValue;
      if (/[ \t\n]+$/.test(pv)) { ns[q].nodeValue = pv.replace(/[ \t\n]+$/, '\u00a0'); return; }
      if (/\S/.test(pv)) return;
    }
  }
  function punct(root) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = tw.nextNode())) {
      var pv = n.previousSibling;
      if (/^[.,;:!?)]/.test(n.nodeValue) && pv && pv.nodeType === 1 && !/^(BR|IMG)$/.test(pv.tagName) && pv.textContent.length <= 24 && !skip(n.parentElement)) list.push(n);
      else if (pv && pv.nodeType === 1 && /\d$/.test(pv.textContent) && new RegExp('^[ \\t]+(' + UNITS + ')(?=[\\s.,;:)\\]]|$)').test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/^[ \t]+/, '\u00a0');
    }
    list.forEach(function (node) {
      var pv = node.previousSibling, s = document.createElement('span'); s.className = 'nwb';
      node.parentNode.insertBefore(s, pv); s.appendChild(pv); s.appendChild(document.createTextNode(node.nodeValue.charAt(0)));
      node.nodeValue = node.nodeValue.slice(1);
    });
  }
  function all() {
    ['main', '.dx-doc', '#footer'].forEach(function (s) {
      document.querySelectorAll(s).forEach(function (r) {
        r.querySelectorAll('code').forEach(function (c) { if (!c.closest('pre') && c.textContent.length <= 16) c.classList.add('nwb'); });   /* short chips stay whole */
        run(r); punct(r); r.querySelectorAll(BLOCK).forEach(tail);
      });
    });
  }
  all();
  addEventListener('load', all);
  if ('MutationObserver' in window) {
    var t = 0, mo = new MutationObserver(function (ms) {   /* new elements only (rendered lists), not live text updates */
      var grew = ms.some(function (m) { return [].some.call(m.addedNodes, function (x) { return x.nodeType === 1 && !(x.classList && x.classList.contains('nwb')); }); });
      if (grew) { clearTimeout(t); t = setTimeout(all, 120); }
    });
    document.querySelectorAll('main').forEach(function (m) { mo.observe(m, { childList: true, subtree: true }); });
  }
})();

/* LINE BREAKS 1209 (2): short blocks (2–6 lines: card text, list items, table cells, ledes) get balanced lines so no
   short tail is left; long prose keeps "pretty". Measured after fonts load and again on resize. */
(function () {
  var SEL = 'main p, main li, main dd, main dt, main td, main figcaption, main .lede, #footer p';
  var raf = 0;
  function fit() {
    raf = 0;
    document.querySelectorAll(SEL).forEach(function (el) {
      if (el.closest('.prose, .dx-doc, pre, nav')) return;
      el.classList.remove('tb');
      var cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
      var h = el.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      var n = Math.round(h / lh);
      if (n >= 2 && n <= 6) el.classList.add('tb');
    });
  }
  function sched() { if (!raf) raf = requestAnimationFrame(fit); }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sched);
  var w = innerWidth;
  addEventListener('resize', function () { if (innerWidth !== w) { w = innerWidth; sched(); } });
})();
