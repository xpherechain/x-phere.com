var HOMEGL_BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
/* XPHERE site — home-gl.js (index.html only): the Key features 3D scene. three.js r169.
   (The hero is the canvas-2D dual orbit in home-orbit.js since 11/26.)
   KEY FEATURES "dual chain": an isometric two-layer diagram — Main Chain (PBFT) plate above, Proof Chain
     (xpHash) plate below. Every real block lands as a cube on the Main Chain plate, anchored by a beam to the
     Proof Chain plate. Layers part as the section scrolls in / on hover; the open feature focuses its layer.
   Renders only while on screen and the tab is visible; DPR cap; reduced motion = still frames updated per
   block; no WebGL2 / CDN failure -> html.dual-off and the static fallback shows. */
(function () {
  'use strict';
  var XP = window.XP; if (!XP) return;
  var root = document.documentElement, reduce = XP.reduce;
  var dualC = document.getElementById('dualGL');
  if (!dualC) return;
  function off() { root.classList.add('dual-off'); }
  if (!('WebGL2RenderingContext' in window)) { off(); return; }   /* 11/27 QA perf: feature test, no throwaway context; a failing real context lands in dual()'s catch */

  /* live data shared by both scenes */
  var chain = [], listeners = [];
  function norm(b) { return { n: parseInt(b.number, 16), ts: parseInt(b.timestamp, 16), h: b.hash || '0x00', tx: (b.transactions || []).length }; }
  function push(b, live) {
    var o = norm(b); if (!isFinite(o.n)) return;
    if (chain.length && o.n <= chain[chain.length - 1].n) return;
    chain.push(o); if (chain.length > 96) chain.shift();
    if (live) listeners.forEach(function (fn) { fn(o); });
  }
  XP.on('history', function (list) { list.slice().sort(function (a, b) { return parseInt(a.number, 16) - parseInt(b.number, 16); }).forEach(function (b) { push(b, false); }); listeners.forEach(function (fn) { fn(null); }); });
  XP.on('blockdata', function (b) { push(b, true); });
  function hashByte(h, i) { return parseInt(h.substr(2 + (i || 0) * 2, 2), 16) / 255 || 0; }
  function css(v) { return getComputedStyle(root).getPropertyValue(v).trim(); }
  function isDark() { return root.getAttribute('data-theme') !== 'light'; }

  var loadThree = function () { return (window.__xpThree = window.__xpThree || new Promise(function (res, rej) { if (window.XPTHREE) return res(window.XPTHREE); var s = document.createElement('script'); s.src = HOMEGL_BASE + '../vendor/three-r169-bundle.js'; s.onload = function () { window.XPTHREE ? res(window.XPTHREE) : rej(new Error('three bundle')); }; s.onerror = rej; document.head.appendChild(s); })).then(function (x) { return [x[0], x[1]]; }); };
  /* 11/27 QA perf: the scene sits far below the hero — build it (renderer, geometry, shaders) only when it comes within ~1.5
     screens, so it no longer shares the page-load long task with the hero mark. Blocks are collected from the start. */
  function start() {
    var slow = setTimeout(off, 9000);
    loadThree().then(function (m) {
      clearTimeout(slow);
      var THREE = m[0];
      try { if (dualC) dual(THREE); } catch (e) { console.warn('[home-gl] dual', e); root.classList.add('dual-off'); }
    }).catch(function (e) { clearTimeout(slow); console.warn('[home-gl] three.js unavailable', e); off(); });
  }
  if ('IntersectionObserver' in window) {
    var nio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { nio.disconnect(); start(); } }, { rootMargin: '150% 0px' });
    nio.observe(dualC);
  } else start();

  /* ---------- shared helpers ---------- */
  function looper(canvas, draw) {
    var vis = false, raf = 0, last = 0;
    function frame(t) { raf = 0; if (!vis || document.hidden) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; if (draw(dt, t / 1000) !== false && !reduce) raf = requestAnimationFrame(frame); }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: '80px 0px' }).observe(canvas);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
    return kick;
  }
  /* =================================================================================== DUAL CHAIN */
  function dual(THREE) {
    var stage = document.getElementById('dualStage');
    var lMain = stage.querySelector('.dl-main'), lProof = stage.querySelector('.dl-proof'), lBlk = stage.querySelector('.dl-blk'), lN = stage.querySelector('.dl-n');
    var renderer = new THREE.WebGLRenderer({ canvas: dualC, antialias: true, alpha: true });
    renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
    var scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
    var iso = new THREE.Group(); scene.add(iso);
    iso.rotation.set(Math.atan(1 / Math.SQRT2), -Math.PI / 4, 0, 'XYZ');   /* true isometric */
    var hemi = new THREE.HemisphereLight(0xffffff, 0x404040, 1.1); scene.add(hemi);
    var dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(3, 6, 4); scene.add(dl);

    var PW = 4.4, PD = 2.8, PT = .16, COLS = 14, ROWS = 8;
    function plate(w, d, r) {
      var s = new THREE.Shape(), x = -w / 2, y = -d / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
      s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      var g = new THREE.ExtrudeGeometry(s, { depth: PT, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0); return g;
    }
    /* Proof Chain surface: the hashes of the real blocks, one row per block, one dot per hex nibble (64 per hash).
       Bigger, brighter dots = higher nibble; the newest row is warm. Before data arrives the plate shows an empty grid. */
    var hashCv = document.createElement('canvas'); hashCv.width = 1024; hashCv.height = 640;
    var hashTex = null, proofBoost = 1;
    function drawHashes(dark) {
      var x = hashCv.getContext('2d'), rows = 40, cols = 64, cwp = 1024 / cols, chp = 640 / rows, list = chain.slice(-rows);
      x.clearRect(0, 0, 1024, 640);
      for (var r = 0; r < rows; r++) {
        var b = list[list.length - 1 - r], age = r / rows;
        for (var c = 0; c < cols; c++) {
          var v = b ? parseInt(b.h.charAt(2 + c), 16) / 15 : 0, cx = c * cwp + cwp / 2, cy = 640 - (r * chp + chp / 2);
          var a = b ? (.16 + v * .55) * (1 - age * .7) * proofBoost : .1;
          x.fillStyle = r === 0 && b ? (dark ? 'rgba(255,110,70,' + Math.min(1, a + .25) + ')' : 'rgba(190,20,40,' + Math.min(1, a + .2) + ')') : (dark ? 'rgba(255,236,230,' + a + ')' : 'rgba(40,24,22,' + a + ')');
          x.beginPath(); x.arc(cx, cy, b ? 1.4 + v * 3.6 : 1.2, 0, 7); x.fill();
        }
      }
      if (!hashTex) { hashTex = new THREE.CanvasTexture(hashCv); hashTex.colorSpace = THREE.SRGBColorSpace; hashTex.anisotropy = 4; }
      hashTex.needsUpdate = true; return hashTex;
    }
    var gPlate = plate(PW, PD, .22);
    var mainMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: .4, metalness: 0, depthWrite: false });
    var proofMat = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0 });
    var main = new THREE.Mesh(gPlate, mainMat), proof = new THREE.Mesh(gPlate, proofMat);
    var top = new THREE.Group(), bot = new THREE.Group(); iso.add(top); iso.add(bot);
    top.add(main); bot.add(proof);
    var eMat = new THREE.LineBasicMaterial({ transparent: true }), eMat2 = new THREE.LineBasicMaterial({ transparent: true });
    var edges = new THREE.EdgesGeometry(gPlate, 30);
    top.add(new THREE.LineSegments(edges, eMat)); bot.add(new THREE.LineSegments(edges, eMat2));
    var ditherPlane = new THREE.Mesh(new THREE.PlaneGeometry(PW - .2, PD - .2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    ditherPlane.rotation.x = -Math.PI / 2; ditherPlane.position.y = PT + .002; bot.add(ditherPlane);
    /* Main Chain grid: one cell per block (ledger plate) */
    var gl = [], cw = (PW - .5) / COLS, cd = (PD - .5) / ROWS, x0 = -(PW - .5) / 2, z0 = -(PD - .5) / 2;
    for (var i = 0; i <= COLS; i++) gl.push(x0 + i * cw, PT + .003, z0, x0 + i * cw, PT + .003, -z0);
    for (var j = 0; j <= ROWS; j++) gl.push(x0, PT + .003, z0 + j * cd, -x0, PT + .003, z0 + j * cd);
    var gridG = new THREE.BufferGeometry(); gridG.setAttribute('position', new THREE.Float32BufferAttribute(gl, 3));
    var gridMat = new THREE.LineBasicMaterial({ transparent: true }); top.add(new THREE.LineSegments(gridG, gridMat));
    var N = COLS * ROWS, cubeG = new THREE.BoxGeometry(cw * .62, 1, cd * .62); cubeG.translate(0, .5, 0);
    var cubeMat = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .05 });
    var cubes = new THREE.InstancedMesh(cubeG, cubeMat, N); top.add(cubes);
    var cellB = new Array(N), head = -1, landT = -9, dummy = new THREE.Object3D(), col = new THREE.Color();
    /* anchor beams Main -> Proof */
    var beamG = new THREE.BufferGeometry(); beamG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    var beamMat = new THREE.LineBasicMaterial({ transparent: true }); var beam = new THREE.Line(beamG, beamMat); iso.add(beam);
    var gap = 1.3, gapT = 1.3, tNow = 0;
    function cellPos(k) { var c = k % COLS, r = Math.floor(k / COLS); return [x0 + (c + .5) * cw, z0 + (r + .5) * cd]; }
    function layout(t) {
      var dark = isDark();
      for (var k = 0; k < N; k++) {
        var b = cellB[k], p = cellPos(k); dummy.position.set(p[0], PT, p[1]);
        if (!b) { dummy.scale.set(0, 0, 0); }
        else {
          var age = (head - k + N) % N, hgt = .05 + hashByte(b.h, 2) * .09 + Math.min(.2, b.tx * .03);
          var drop = age === 0 ? Math.max(0, 1 - (t - landT) * 2.2) : 0;
          dummy.position.y = PT + drop * drop * .9; dummy.scale.set(1, hgt, 1);
          var k2 = Math.max(0, 1 - age / N);
          if (age === 0) col.setRGB(1, .22, .08);
          else if (dark) { var g0 = .14 + .3 * k2; col.setRGB(g0 * 1.15, g0 * .95, g0 * .92); }
          else { var g1 = .95 - .3 * k2; col.setRGB(g1, g1 * .95, g1 * .94); }
          cubes.setColorAt(k, col);
        }
        dummy.updateMatrix(); cubes.setMatrixAt(k, dummy.matrix);
      }
      cubes.instanceMatrix.needsUpdate = true; if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
    }
    function fillAll() { var list = chain.slice(-N); cellB = new Array(N); head = -1; list.forEach(function (b) { head = (head + 1) % N; cellB[head] = b; }); drawHashes(isDark()); layout(0); kick && kick(); }
    /* the feature cards light the layer they talk about: dual = both, EVM / throughput = Main Chain, security = Proof Chain */
    var focusK = null;
    function applyFocus() {
      var dark = isDark(), m = focusK === 'evm' || focusK === 'tps', pf = focusK === 'sec';
      eMat.opacity = (dark ? .8 : .75) * (pf ? .35 : 1);
      eMat2.color.set(pf ? (dark ? 0xff3d57 : 0xbb0022) : (dark ? 0xd9cfcc : 0x6e6664)); eMat2.opacity = pf ? .85 : (m ? .18 : (dark ? .35 : .45));
      mainMat.opacity = (dark ? .55 : .62) * (pf ? .55 : 1);
      proofBoost = pf ? 1.5 : (m ? .55 : 1); drawHashes(dark);
      stage.classList.toggle('f-main', m); stage.classList.toggle('f-proof', pf);
      if (kick) kick();      /* upgrade-1127: the scroll can focus a layer before the render loop below exists */
    }
    window.XPDual = { focus: function (k) { focusK = k; applyFocus(); } };
    function theme() {
      var dark = isDark();
      mainMat.color.set(dark ? 0x2a1616 : 0xffffff); mainMat.opacity = dark ? .55 : .62; mainMat.emissive.set(dark ? 0x1a0606 : 0x000000);
      proofMat.color.set(dark ? 0x141010 : 0xf3f0ee);
      eMat.color.set(dark ? 0xff3d57 : 0xbb0022); eMat.opacity = dark ? .8 : .75;
      eMat2.color.set(dark ? 0xd9cfcc : 0x6e6664); eMat2.opacity = dark ? .35 : .45;
      gridMat.color.set(dark ? 0xffd0d6 : 0x5a2a22); gridMat.opacity = dark ? .09 : .12;
      beamMat.color.set(dark ? 0xff3d57 : 0xbb0022);
      hemi.intensity = dark ? .9 : 1.9; hemi.groundColor.set(dark ? 0x404040 : 0xd8d2cf); dl.intensity = dark ? 1.2 : .8;
      ditherPlane.material.map = drawHashes(dark); ditherPlane.material.needsUpdate = true;
      applyFocus();
      layout(tNow); kick && kick();
    }
    XP.on('theme', theme);
    var W = 1, H = 1;
    function size() {
      var r = stage.getBoundingClientRect(); W = r.width; H = r.height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
      var span = W < 760 ? 3.1 : 2.85, aspect = W / H, hh = span, hw = hh * aspect;
      var minW = W < 520 ? 3.5 : 3.7;   /* 11/26 R4: the stage is a column beside the feature list (desktop) or a short band (phones) — fill it */
      if (hw < minW) { hw = minW; hh = hw / aspect; }
      var sh = hw * (W < 520 ? .27 : .17);   /* model left of centre: its MAIN CHAIN / PROOF CHAIN labels sit on its right */
      cam.left = -hw + sh; cam.right = hw + sh; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix(); kick && kick();
    }
    var hov = false, pointer = { x: 0, y: 0 };
    stage.addEventListener('pointerenter', function () { hov = true; kick && kick(); });
    stage.addEventListener('pointerleave', function () { hov = false; pointer.x = pointer.y = 0; kick && kick(); });
    stage.addEventListener('pointermove', function (e) { var r = stage.getBoundingClientRect(); pointer.x = (e.clientX - r.left) / r.width - .5; pointer.y = (e.clientY - r.top) / r.height - .5; kick && kick(); });
    /* layers part as the section scrolls in */
    var prog = reduce ? 1 : 0;
    if (XP.hasGsap && !reduce) ScrollTrigger.create({ trigger: stage, start: 'top 85%', end: 'center 50%', scrub: .6, onUpdate: function (s) { prog = s.progress; kick && kick(); } });
    else prog = 1;

    var v3 = new THREE.Vector3();
    function label(el, obj, lx, ly, lz, left) {
      v3.set(lx, ly, lz); obj.localToWorld(v3); v3.project(cam);
      var x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H; if (left) x -= el.offsetWidth + 6;
      el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y - 8) + 'px)'; el.classList.add('vis');
    }
    listeners.push(function (b) {
      if (!b) { fillAll(); return; }
      head = (head + 1) % N; cellB[head] = b; landT = tNow; if (lN) lN.textContent = '#' + XP.group(b.n);
      drawHashes(isDark());
      layout(tNow); kick && kick();
    });
    var kick = looper(dualC, function (dt, t) {
      tNow = t;
      gapT = (.35 + prog * 1.05) + (hov ? .35 : 0);
      gap += (gapT - gap) * Math.min(1, reduce ? 1 : dt * 3.2);
      top.position.y = gap / 2 + Math.sin(t * .8) * (reduce ? 0 : .025); bot.position.y = -gap / 2 - PT;
      iso.rotation.y = -Math.PI / 4 + pointer.x * .18; iso.rotation.x = Math.atan(1 / Math.SQRT2) + pointer.y * .08;
      layout(t);
      /* beam from the newest block down to the Proof Chain */
      if (head >= 0 && cellB[head]) {
        var p = cellPos(head), a = beamG.attributes.position.array, age = t - landT;
        a[0] = p[0]; a[1] = top.position.y + PT; a[2] = p[1]; a[3] = p[0]; a[4] = bot.position.y + PT; a[5] = p[1]; beamG.attributes.position.needsUpdate = true;
        beamMat.opacity = reduce ? .6 : Math.max(.18, 1 - age * .9); beam.visible = true;
        label(lBlk, top, p[0], PT + .55, p[1]);
        if (lN && !lN.textContent.replace(/[#—]/g, '')) lN.textContent = '#' + XP.group(cellB[head].n);
      } else beam.visible = false;
      if (W > 960) { label(lMain, top, -PW / 2 - .05, PT, PD / 2 - .3, true); label(lProof, bot, -PW / 2 - .05, PT, PD / 2 - .3, true); }
      else { label(lMain, top, PW / 2 + .05, PT, -PD / 2 + .3); label(lProof, bot, PW / 2 + .05, PT, -PD / 2 + .3); }
      renderer.render(scene, cam);
      return true;
    });
    theme(); size(); fillAll();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 120); });
    root.classList.add('dual-on');
    document.dispatchEvent(new Event('xp:dual'));
  }
})();
