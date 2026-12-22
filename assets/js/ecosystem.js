/* ==========================================================================
   XPHERE site — ecosystem.js (ecosystem.html only; runs after core.js)
   Same language as the final home: featured product screens (hover-switch, timed cycle) + a one-column directory
   table, both filtered by segmented tabs and search (rows re-flow with FLIP); hero counts with set A figures that
   filter the directory and show the matching marks in the shared tooltip; everyday-life apps; Lottie icons.
   The data below is copied verbatim from draft/ecosystem.html (the draft renders these cards from JS as well, so the
   copy stays in JS here too). Image paths keep the draft's "images/" prefix and are mapped to assets/media/ at render.
   ========================================================================== */
(function () {
  'use strict';
  var XP = window.XP || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqWide = window.matchMedia('(min-width: 961px)'), mqHover = window.matchMedia('(hover: hover)');
  var EASE = 'cubic-bezier(.22,1,.36,1)';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  /* final QA 2: right-sized copies of oversized logo files (≥3x their largest on-screen size; originals kept) */
  var SMALL = { 'images/xcroll_mark.png': 'xcroll_mark-128.png', 'images/phos-black.png': 'phos-black-192.png', 'images/xeffy-mark.png': 'xeffy-mark-168.png', 'images/xeffy.png': 'xeffy-168.png',
    'images/pumpkinswap.svg': 'pumpkinswap.png', 'images/life-kwan.png': 'life-kwan-176.png', 'images/life-yaknaru.png': 'life-yaknaru-96.png' };
  function media(src) { return SMALL[src] ? 'assets/media/' + SMALL[src] : src.replace(/^images\//, 'assets/media/'); }
  /* logo treatment, same as the home directory: opaque square artwork fills its tile; small marks sit padded */
  var TILE = { 'images/phos-black.png': 'tile', 'images/xeffy-mark.png': 'tile', 'images/xeffy.png': 'tile', 'images/eco-xpscan.png': 'tile', 'images/life-kwan.png': 'tile', 'images/life-campass.svg': 'tile pad lt',
    'images/eco-tamsa.png': 'tile pad', 'images/eco-zigap.png': 'tile pad', 'images/eco-vault.png': 'tile pad', 'images/eco-ankr.png': 'tile pad' };
  /* the Vault mark has per-theme versions (its own gradient; the only orange on the site) */
  var THEMED = { 'images/eco-vault.png': ['eco-vault-ondark.svg', 'eco-vault-onlight.svg'] };
  /* featured three (same as the home showcase) with their real product screens */
  var FEAT = ['Xmarket', 'Xeffy', 'Phos'];   /* 11/27: same featured order as the home showcase */
  var SHOT = {
    Xmarket: ['app-xmarket-dark.webp', 'app-xmarket-light.webp'],
    Phos: ['app-phos-dark.webp', 'app-phos-light.webp'],
    Xeffy: ['app-xeffy.webp'],
    XCROLL: ['app-xcroll-dark.webp', 'app-xcroll.webp']
  };

  /* ---------- directory data (same entries as the Home "Apps running on XPHERE" cards) ---------- */
  var CAT={defi:'DeFi',apps:'Apps',wallets:'Wallets',explorers:'Explorers',infra:'Infrastructure'};
  var P=[
    {n:'XCROLL',c:'apps',k:'Watch short videos, earn rewards',t:'Watch-to-earn · Shorts · Viewer rewards',u:'https://xcroll.ai/',img:'images/xcroll_mark.png'},
    {n:'Phos',c:'apps',k:'Token launchpad built on XPHERE',t:'Launchpad · Token launches · XPHERE-native',u:'https://phos.land/',img:'images/phos-black.png',s:1.25},
    {n:'Xeffy',c:'defi',k:'An institutional-grade gateway to vaults and RWA',t:'Vault strategies · Real-world assets · XEF token on XPHERE',u:'https://xeffy.io/',img:'images/xeffy.png'},
    {n:'Faiyah',c:'defi',k:'Multichain DeFi, from swaps to launches',t:'Staking · P2P swap · Burn pools · Launchpad · DEX',u:'https://faiyah.app/',img:'images/faiyah.svg'},
    {n:'PumpkinSwap',c:'defi',k:'Swap tokens on XPHERE in one step',t:'Swap · Pools · Bridge',u:'https://pumpkinswap.app/swap',img:'images/pumpkinswap.svg'},
    {n:'XP Union Vault',c:'defi',k:'Real-yield staking for XP',t:'Up to 60% to stakers · 40%+ burned · 0% fees',u:'https://stake.x-phere.com/',img:'images/eco-vault.png'},
    {n:'ZIGAP',c:'wallets',k:'The wallet with XPHERE built in',t:'Partner wallet · No network setup',u:'https://about.zigap.io/',img:'images/eco-zigap.png'},
    {n:'XPScan',c:'explorers',k:'The XPHERE explorer',t:'Blocks · Contract verification · Union · Burn dashboards',u:'https://xpscan.io/',img:'images/eco-xpscan.png',raw:1},
    {n:'Tamsa Explorer',c:'explorers',k:'Mainnet explorer with a public API',t:'Blocks · Union · Network data',u:'https://xp.tamsa.io/',img:'images/eco-tamsa.png'},
    {n:'Ankr RPC',c:'infra',k:'Global RPC for Mainnet and Testnet',t:'Public endpoints · Mainnet · Testnet',u:'https://www.ankr.com/rpc/xphere/',img:'images/eco-ankr.png'}
  ];
  /* 11/27 ADDITION — not in the draft (logged in _src/labels-added.md): Xmarket, featured on the home page; copy from xmarket.app */
  P.push({n:'Xmarket',c:'defi',k:'The creator-owned prediction market',t:'Prediction markets · Creator markets · Recurring creator fees',u:'https://xmarket.app/',img:'images/xmarket-mark.svg'});
  /* everyday services: Web2-style app cards, kept apart from the crypto directory */
  var LIFE=[
    {n:"Let's Ticket",c:'life',k:'A new way to book tickets that stops forgery and scalping, with every ticket recorded on-chain',t:'Ticketing · On-chain records · Rewards',st:'Live',mono:'LT',img:'images/life-letsticket.png',u:'https://letsticket.io/',sq:1},
    {n:'SuperWallet',c:'life',k:'A digital identity you carry yourself, and anyone can check it is real. Starting with SuperWallet for Laos.',t:'Digital identity · DID · Laos',st:'Coming soon',mono:'SW',img:'images/life-superwallet.svg',sq:1},
    {n:'Campass',c:'life',k:'Digital identity for universities. Student documents arrive on your phone and can be verified on the spot.',t:'University · Digital ID · Certificates',st:'Live',mono:'CP',img:'images/life-campass.svg',sq:1},
    {n:'Yaknaru',c:'life',k:'A health app with XPHERE-based rewards on the way',t:'Health shop · Prescriptions · Points',st:'Coming to XPHERE',mono:'약',img:'images/life-yaknaru.png',sq:1},
    {n:'KWAN',c:'life',k:'A Korean won stablecoin built for real-time tax refunds for visitors, and for local businesses',t:'KRW stablecoin · Tax refunds · Local economy',st:'In development',mono:'₩',img:'images/life-kwan.png'},
    {n:'Local currency',c:'life',k:'Local currency programs on XPHERE',t:'Local payments · Community',st:'Coming soon',mono:'LC'}
  ];
  var PARTNERS = 19;   /* draft: same 19 logos as the Home logo strip (16 partners + 3 media) */

  function count(c) { return c === 'all' ? P.length : P.filter(function (p) { return p.c === c; }).length; }
  /* tags wrap without a dangling separator: each item carries its dot on the left, the first dot of every line is clipped */
  function tags(t, cls) { return '<p class="tags ' + (cls || '') + '"><span class="tg">' + t.split(' · ').map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + '</span></p>'; }
  function logo(p, cls) {
    if (!p.img) return '<span class="' + cls + ' mono" aria-hidden="true">' + esc(p.mono || p.n.charAt(0)) + '</span>';
    var th = THEMED[p.img], inner = th ? '<img class="th-d" src="assets/media/' + th[0] + '" alt="" loading="lazy"><img class="th-l" src="assets/media/' + th[1] + '" alt="" loading="lazy">'
      : '<img src="' + media(p.img) + '" alt="" style="--s:' + (p.s || 1) + '" loading="lazy" decoding="async">';
    return '<span class="' + cls + (TILE[p.img] ? ' ' + TILE[p.img] : '') + '">' + inner + '</span>';
  }
  /* final QA 2: the phone card (.apf-m) also offers an 800w copy; 12/22: so does the desktop stage (≤700px wide; 2x screens still get 1600w) */
  function shotImg(f, cls, phone) {
    var u = 'assets/media/' + f, set = ' srcset="' + u.replace(/\.webp$/, '-800.webp') + ' 800w, ' + u + ' 1600w" sizes="' + (phone ? '(max-width:760px) 72vw, 50vw' : '700px') + '"';
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + u + '"' + set + ' alt="" loading="lazy" width="1600" height="1000">';
  }
  function shotImgs(n, phone) {
    var s = SHOT[n]; if (!s) return '';
    if (s.length === 1) return shotImg(s[0], '', phone);
    return shotImg(s[0], 'th-d', phone) + shotImg(s[1], 'th-l', phone);
  }
  var GO = '<span class="go">Visit <animate-icons name="arrow-up-right" size="13"></animate-icons></span>';
  function playOn(el) { ['mouseenter', 'focusin'].forEach(function (ev) { el.addEventListener(ev, function () { if (XP.playIcons) XP.playIcons(el); }); }); }
  function inView(el, fn, th) {
    if (!('IntersectionObserver' in window)) { fn(true); return null; }
    var io = new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }, { threshold: th || .4 }); io.observe(el); return io;
  }

  /* ---------- Lottie icons (same player as the home): rest pose at frame 0; hover/focus plays the hover-in segment,
     leaving plays it back; once on scroll-in; set A = figures (hero counts), set C = concept (build band) ---------- */
  var LOT = {};
  (function () {
    var lib = window.lottie, E = window.XPLOTE; if (!lib || !E) return;
    $$('[data-lot]').forEach(function (el, idx) {
      var isA = el.getAttribute('data-set') === 'e', data = isA ? E.a : E.c, name = el.getAttribute('data-lot'); if (!data || !data[name]) return;
      var a = lib.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(JSON.stringify(data[name])),
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: false } });
      var IN = 0, hot = false, pend = null;
      function abs() { return Math.round((a.firstFrame || 0) + (a.currentRawFrame || 0)); }
      function seg(to, speed) { if (reduce) return; var f = abs(); if (f === to) return; a.setSpeed(speed || 1); a.playSegments([f, to], true); }
      a.addEventListener('DOMLoaded', function () { IN = isA ? Math.round(a.totalFrames / 2) : 20; a.goToAndStop(0, true); });
      a.addEventListener('complete', function () { if (pend != null) { var t = pend; pend = null; seg(t, .8); } });
      function enter() { hot = true; pend = null; seg(IN, 1.1); }
      function leave() { hot = false; pend = null; seg(0, .9); }
      function pulse(speed) { if (hot || reduce) return; pend = 0; seg(IN, speed || .7); }
      (LOT[name] = LOT[name] || []).push({ play: function () { pulse(1); } });
      var host = el.closest('.es, .join');
      if (host) {
        host.addEventListener('mouseenter', enter); host.addEventListener('mouseleave', leave);
        host.addEventListener('focusin', enter); host.addEventListener('focusout', leave);
      }
      if (!reduce) { var once = false; inView(el, function (v) { if (v && !once) { once = true; setTimeout(function () { pulse(.8); }, 160 + (idx % 4) * 120); } }, .6); }
    });
  })();
  function lotPlay(name) { (LOT[name] || []).forEach(function (l) { l.play(); }); }

  /* ---------- directory ---------- */
  var cur = 'all', tl = $('#tabs'), q = $('#q'), empty = $('#empty'), body = $('#grid');
  var apx = $('#apx'), apxList = $('#apxList'), stage = $('#apxStage'), apl = $('#apl');
  tl.innerHTML = ['all'].concat(Object.keys(CAT)).map(function (c) {
    return '<button class="tab" type="button" role="tab" data-value="' + c + '">' + (c === 'all' ? 'All' : CAT[c]) + '<span class="tab-n">' + count(c) + '</span></button>';
  }).join('');

  var items = P.map(function (p, i) { return { p: p, i: i }; });
  var feat = FEAT.map(function (n) { return items.filter(function (it) { return it.p.n === n; })[0]; });
  var rest = items.filter(function (it) { return FEAT.indexOf(it.p.n) < 0; });

  /* featured: the home's accordion list (left) driving one product screen (right); each entry is one link */
  apxList.innerHTML = feat.map(function (it) {
    var p = it.p;
    return '<a class="apf" href="' + p.u + '" target="_blank" rel="noopener" data-k="' + esc(p.n) + '">' +
      '<span class="apf-hd">' + logo(p, 'apf-lg') + '<span class="apf-t"><span class="cat">' + CAT[p.c] + '</span><h3>' + esc(p.n) + '</h3></span><i class="apf-bar" aria-hidden="true"><i></i></i></span>' +
      '<span class="apf-bd"><span class="apf-in"><span class="apf-k">' + esc(p.k) + '</span>' + tags(p.t) + GO + '</span></span>' +
      '<span class="apf-m shot-frame" aria-hidden="true">' + shotImgs(p.n, true) + '</span></a>';
  }).join('');
  stage.innerHTML = feat.map(function (it) { return '<figure class="shot" data-k="' + esc(it.p.n) + '">' + shotImgs(it.p.n) + '</figure>'; }).join('');
  /* the other seven: the home's one-column directory table, every row one link */
  apl.innerHTML = rest.map(function (it) {
    var p = it.p, top = logo(p, 'apr-lg') + '<span class="apr-t"><span class="cat">' + CAT[p.c] + '</span><span class="apr-l"><h3>' + esc(p.n) + '</h3><span class="apr-k">' + esc(p.k) + '</span></span></span>';
    if (p.u) return '<a class="apr" href="' + p.u + '" target="_blank" rel="noopener">' + top + tags(p.t, 'apr-tg') + GO + '</a>';
    return '<div class="apr">' + top + tags(p.t, 'apr-tg') + '<span class="go"><span class="st">' + esc(p.st || 'Coming soon') + '</span> <span class="by">by Seoul Labs</span></span></div>';
  }).join('');
  var fEls = $$('.apf', apxList), shots = $$('.shot', stage), rEls = $$('.apr', apl);
  feat.forEach(function (it, j) { it.el = fEls[j]; });
  rest.forEach(function (it, j) { it.el = rEls[j]; });
  fEls.concat(rEls).forEach(playOn);

  /* featured stage: hover / focus switches, otherwise a slow timed cycle while in view (desktop) */
  var on = 0, T = 7000, timer = 0, vis = false, hover = false;
  apx.style.setProperty('--apx-t', T / 1000 + 's');
  function visFeat() { return feat.filter(function (it) { return !it.el.hidden; }); }
  function show(it) {
    var list = visFeat(); if (!list.length) return;
    if (!it || it.el.hidden) it = list[0];
    var was = on, prev = shots.filter(function (s) { return s.classList.contains('on'); })[0];
    on = list.indexOf(it);
    apx.classList.toggle('rev', on < was);
    feat.forEach(function (f) { if (f === it) { f.el.classList.remove('on'); void f.el.offsetWidth; } f.el.classList.toggle('on', f === it); });
    shots.forEach(function (s) {
      var me = s.getAttribute('data-k') === it.p.n;
      s.classList.toggle('was', !me && s === prev);
      if (!me && s !== prev) s.classList.remove('was');
      s.classList.toggle('on', me);
    });
    var ct = $('#apxCt b'); if (ct) ct.textContent = ('0' + (on + 1)).slice(-2);
    schedule();
  }
  /* upgrade 11/27: on desktop with motion allowed, the showcase is a pinned scene and scroll picks the product (no timer) */
  var scene = $('#apxScene'), rootEl = document.documentElement;
  function scrub() { return !reduce && mqWide.matches && rootEl.classList.contains('xp-m') && !scene.classList.contains('flt') && visFeat().length > 1; }
  function schedule() {
    clearTimeout(timer);
    apx.classList.toggle('scrub', scrub());
    if (scrub()) { apx.classList.remove('paused'); return; }
    var list = visFeat(), run = vis && !hover && !reduce && mqWide.matches && list.length > 1 && !document.hidden;
    apx.classList.toggle('paused', !run);
    if (run) timer = setTimeout(function () { var l = visFeat(); show(l[(on + 1) % l.length]); }, T);
  }
  function segTo(it) {   /* keyboard focus inside the pinned scene: scroll to that product's segment */
    var j = feat.indexOf(it), r = scene.getBoundingClientRect(), H = scene.offsetHeight - apx.offsetHeight;
    var y = window.scrollY + r.top - stickTop() + H * (j + .5) / feat.length;
    if (XP.lenis) XP.lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
  }
  feat.forEach(function (it) {
    it.el.addEventListener('mouseenter', function () { if (scrub()) return; if (!it.el.classList.contains('on')) show(it); });
    it.el.addEventListener('focusin', function () { if (scrub()) { segTo(it); return; } if (!it.el.classList.contains('on')) show(it); });
  });
  apx.addEventListener('mouseenter', function () { hover = true; schedule(); });
  apx.addEventListener('mouseleave', function () { hover = false; schedule(); });
  inView(apx, function (v) { vis = v; schedule(); }, .35);
  if (mqWide.addEventListener) mqWide.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);

  function match(p, term) { return (cur === 'all' || p.c === cur) && (!term || (p.n + ' ' + p.k + ' ' + p.t).toLowerCase().indexOf(term) >= 0); }
  function apply(animate) {
    var term = q.value.trim().toLowerCase(), n = 0, br = body.getBoundingClientRect(), h0 = br.height, before = [];
    animate = animate && !reduce;
    rest.forEach(function (it, i) { before[i] = animate && !it.el.hidden && !apl.hidden ? it.el.getBoundingClientRect() : null; });
    items.forEach(function (it) { it.show = match(it.p, term); if (it.show) n++; });
    if (animate) {
      /* rows that leave fade out in place as inert ghosts while the rest re-flow (FLIP) */
      rest.forEach(function (it, i) {
        if (it.show || !before[i]) return;
        var r = before[i], g = it.el.cloneNode(true);
        g.classList.add('ghost'); g.setAttribute('aria-hidden', 'true'); g.removeAttribute('href'); g.tabIndex = -1;
        g.style.cssText = 'position:absolute;left:' + (r.left - br.left) + 'px;top:' + (r.top - br.top) + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
        body.appendChild(g);
        g.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(-6px)' }], { duration: 240, easing: EASE, fill: 'forwards' }).onfinish = function () { g.remove(); };
      });
    }
    var fWas = feat.map(function (it) { return !it.el.hidden && !apx.hidden; });
    items.forEach(function (it) { it.el.hidden = !it.show; });
    apx.hidden = !feat.some(function (it) { return it.show; });
    apl.hidden = !rest.some(function (it) { return it.show; });
    apx.classList.toggle('solo', visFeat().length === 1);
    scene.classList.toggle('flt', cur !== 'all' || !!term);
    empty.hidden = n > 0;
    if (!apx.hidden) show(feat.filter(function (it) { return it.el.classList.contains('on') && !it.el.hidden; })[0]);
    clearTimeout(apply.t); apply.t = setTimeout(function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, animate ? 600 : 0);
    if (!animate) return;
    var h1 = body.getBoundingClientRect().height, k = 0;
    if (Math.abs(h1 - h0) > 1) body.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 520, easing: EASE });
    feat.forEach(function (it, i) {
      if (it.show && !fWas[i]) it.el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 60, easing: EASE, fill: 'backwards' });
    });
    rest.forEach(function (it, i) {
      if (!it.show) return;
      var r = it.el.getBoundingClientRect(), f = before[i];
      if (f) {
        var dx = f.left - r.left, dy = f.top - r.top;
        if (Math.abs(dx) > .5 || Math.abs(dy) > .5) it.el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 560, easing: EASE });
      } else {
        it.el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 90 + k++ * 40, easing: EASE, fill: 'backwards' });
      }
    });
  }

  /* phones: the segmented control scrolls sideways; fade the clipped edge and keep the chosen tab in view */
  function edges() {
    var max = tl.scrollWidth - tl.clientWidth;
    tl.classList.toggle('fade-r', max > 2 && tl.scrollLeft < max - 2);
    tl.classList.toggle('fade-l', max > 2 && tl.scrollLeft > 2);
  }
  tl.addEventListener('scroll', edges, { passive: true });
  window.addEventListener('resize', edges);
  tl.addEventListener('xp:tab', function (e) {
    var t = e.detail && e.detail.tab, v = t && t.dataset.value;
    if (t && tl.scrollWidth > tl.clientWidth) tl.scrollTo({ left: Math.max(0, t.offsetLeft - (tl.clientWidth - t.offsetWidth) / 2), behavior: reduce ? 'auto' : 'smooth' });
    if (v && v !== cur) { cur = v; apply(true); }
  });
  q.addEventListener('input', function () { apply(true); });
  apply(false);
  show(feat[0]);
  if (XP.tabs) XP.tabs(tl);
  edges();
  /* 11/27: the showcase rises as one block, the table rows follow one by one (batched stagger) */
  if (XP.reveal) XP.reveal([apx].concat(rEls));

  /* ---------- hero counts: values from the data (as in the draft); each count filters the directory, and on hover
     the shared tooltip shows the marks of the projects it counts (logos only, no new words) ---------- */
  var vals = { all: P.length, defi: count('defi'), apps: count('apps'), partners: PARTNERS };
  var tip = $('#esTip'), hero = $('.eco-hero');
  $$('#ecoStats .es').forEach(function (es) {
    var k = es.getAttribute('data-c'), dd = $('dd', es);
    if (XP.paint) XP.paint(dd, String(vals[k])); else dd.textContent = vals[k];
    es.tabIndex = 0;
    function go() {
      if (k === 'partners') { var t = $('#partners'); if (XP.lenis) XP.lenis.scrollTo(t, { offset: -84 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
      var b = $('.tab[data-value="' + k + '"]', tl); if (b) b.click();
      if (XP.lenis) XP.lenis.scrollTo($('#list'), { offset: -84 }); else $('#list').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    }
    es.addEventListener('click', go);
    es.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    es.addEventListener('mouseenter', function () {
      if (!mqHover.matches || !tip || $('#ecoMap')) return;
      if (k === 'partners') return;
      var list = items.filter(function (it) { return k === 'all' || it.p.c === k; });
      tip.innerHTML = '<span class="tip-row">' + list.map(function (it) { return logo(it.p, 'tip-lg'); }).join('') + '</span>';
      var r = es.getBoundingClientRect(), hr = hero.getBoundingClientRect();
      tip.style.left = Math.round(r.left - hr.left) + 'px'; tip.style.top = Math.round(r.bottom - hr.top + 10) + 'px';
      tip.classList.add('on');
    });
    es.addEventListener('mouseleave', function () { if (tip) tip.classList.remove('on'); });
  });

  /* ---------- everyday services ---------- */
  var life = $('#lifeGrid');
  life.innerHTML = LIFE.map(function (p) {
    var tag = p.u ? 'a' : 'div', attr = p.u ? ' href="' + p.u + '" target="_blank" rel="noopener"' : '';
    return '<' + tag + ' class="life-card' + (p.st === 'Live' ? ' on-air' : '') + '"' + attr + '>' + logo(p, 'apr-lg') +
      '<div class="life-b"><h3>' + esc(p.n) + '</h3><p>' + esc(p.k) + '</p>' + tags(p.t, 'lt') + '</div>' +
      '<div class="life-f"><span class="st' + (p.st === 'Live' ? ' st-live' : '') + '">' + esc(p.st) + '</span>' +
      (p.u ? GO : '<span class="by">by Seoul Labs</span>') + '</div></' + tag + '>';
  }).join('');
  $$('a.life-card', life).forEach(playOn);
  if (XP.reveal) XP.reveal($$('.life-card', life));
  /* core contributors: the list sits under [data-rv-off] (so core's block reveal skips it); the two entries rise one by one */
  if (XP.reveal) XP.reveal($$('.core-list .core'));

  /* ---------- 11/27 motion pass (page-local; core owns buttons, heads and generic reveals) ----------
     · rows and everyday cards: the hover wash follows the pointer (a soft light under the cursor), desktop pointers only
     · featured screen: drifts a little against the scroll and the screenshot settles from 1.06 to 1 (scrubbed, desktop) */
  if (!reduce && mqHover.matches) {
    $$('.apr, a.life-card').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }
  /* ==========================================================================
     UPGRADE 11/27 — scroll scenes and data graphics (all built from the data above; no new words)
     ========================================================================== */
  /* ---------- featured: pinned scene. The scroll through the tall #apxScene picks the product (3 segments);
     the active entry's bar fills with the segment, the rail under the screen with the whole scene ---------- */
  var stTop = 0, scH = 0, apH = 0;
  function measure() { apH = apx.offsetHeight; apx.style.setProperty('--apxh', apH + 'px'); stTop = parseFloat(getComputedStyle(apx).top) || 0; scH = scene.offsetHeight; }
  function stickTop() { if (!scH) measure(); return stTop; }
  window.addEventListener('resize', function () { scH = 0; schedule(); });
  window.addEventListener('load', function () { scH = 0; });
  if (XP.progress) XP.progress(scene, function (p) {
    if (!scrub()) return;
    if (!scH) measure();
    var vh = innerHeight, top = vh - p * (vh + scH), range = Math.max(1, scH - apH);
    var q = Math.max(0, Math.min(1, (stTop - top) / range)), list = visFeat(), n = list.length;
    var idx = Math.min(n - 1, Math.floor(q * n)), lp = Math.min(1, q * n - idx);
    apx.style.setProperty('--lp', lp.toFixed(3));
    var rail = $('#apxRail'); if (rail) rail.style.setProperty('--q', q.toFixed(3));
    if (list[idx] && !list[idx].el.classList.contains('on')) show(list[idx]);
  }, 'through', false);
  if (mqWide.addEventListener) mqWide.addEventListener('change', function () { scH = 0; });

  /* phones: the featured carousel's position dots */
  (function () {
    var dots = $('#apxDots'); if (!dots) return;
    dots.innerHTML = feat.map(function () { return '<i></i>'; }).join('');
    var ds = $$('i', dots), raf = 0;
    function upd() {
      raf = 0;
      var vf = visFeat(), f = vf[0] && vf[0].el; if (!f) return;
      var k = Math.round(apxList.scrollLeft / (f.offsetWidth + 12));
      ds.forEach(function (d, i) { d.style.display = i < vf.length ? '' : 'none'; d.classList.toggle('on', i === Math.min(k, vf.length - 1)); });
    }
    apxList.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    upd();
  })();

  /* ---------- hero: every directory project as one mark, grouped by category (featured first); a count highlights its group ---------- */
  var map = $('#ecoMap');
  if (map) {
    var k2 = 0, order = FEAT.concat(P.map(function (p) { return p.n; }).filter(function (n) { return FEAT.indexOf(n) < 0; }));
    map.innerHTML = Object.keys(CAT).map(function (c, g) {
      var ps = order.map(function (n) { return P.filter(function (p) { return p.n === n; })[0]; }).filter(function (p) { return p.c === c; });
      return '<span class="em-g" data-c="' + c + '" style="--g:' + g + '"><span class="em-row">' + ps.map(function (p) {
        return logo(p, 'em-t').replace('<span class="em-t', '<span style="--k:' + (k2++) + '" class="em-t');
      }).join('') + '</span><i class="em-b"></i></span>';
    }).join('');
    $$('#ecoStats .es').forEach(function (es) {
      var c = es.getAttribute('data-c');
      function hl() { map.setAttribute('data-hl', c); $$('.em-g', map).forEach(function (g) { g.classList.toggle('on', c === 'all' || g.getAttribute('data-c') === c); }); }
      function off() { map.removeAttribute('data-hl'); $$('.em-g', map).forEach(function (g) { g.classList.remove('on'); }); }
      es.addEventListener('mouseenter', hl); es.addEventListener('focusin', hl);
      es.addEventListener('mouseleave', off); es.addEventListener('focusout', off);
    });
  }

  /* ---------- everyday services: bento roles (wide / tall) ---------- */
  $$('.life-card', life).forEach(function (c, i) { if (i === 0 || i === 4) c.classList.add('lg-w'); if (i === 1) c.classList.add('lg-t'); });

  /* ---------- partner wall: column / row index for the scrubbed assembly (core writes --p on the list) ---------- */
  function wallIdx() {
    ['#ptGrid', '#ptMedia'].forEach(function (s) {
      var ul = $(s); if (!ul) return;
      var cols = getComputedStyle(ul).gridTemplateColumns.split(' ').length || 1;
      $$('.lg', ul).forEach(function (li, i) { li.style.setProperty('--c', i % cols); li.style.setProperty('--r', Math.floor(i / cols) + (s === '#ptMedia' ? 1 : 0)); });
    });
  }
  wallIdx(); window.addEventListener('resize', wallIdx);
})();
