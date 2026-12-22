var HOMEMARK_BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
/* XPHERE site — home-mark.js (index.html only): hero mark variants for Mello's comparison — ?mark=m1|m2|m3.
   Without the query the hero keeps the flat official SVG mark (#orbMark). Every variant is built from the official vector
   (XPL.MARK = brand-kit XPHERE symbol), sits exactly where home-orbit.js places #orbMark (markS / markY: it follows that
   element's left/top/width), keeps the mark hover (home-orbit toggles .hot on #orbMark → scale here + rail pulse there),
   renders only while the hero is on screen and the tab is visible, and draws one still frame under reduced motion.
     m1 Satin Metal  — extruded, chamfered, anodised satin red metal (low specular, anisotropic sheen), soft studio light,
                       no bloom; spring tilt toward the cursor; one slow light sweep across it per new block.
     m2 Edge Light   — matte near-black (dark) / paper-white (light) body; red light lives only in the chamfered edges and
                       travels once round the outline per new block.
     m3 Engraved     — canvas 2D: inset/outset contour lines of the official shape (engraving), red family, breathing slowly;
                       the cursor moves the light, shifting the contours for relief; a ripple runs outward per new block.
   11/26 (2nd round, ?mark=m4…m8 — same holder, idle float, cursor spring, hover and block event, both themes):
     m4 Forged Metal   — thick extrusion, deep 8-step bevel; dark brushed red metal faces, graphite gunmetal chamfers;
                         procedural studio env (PMREM) at low intensity; one light sweep per block.
     m5 Glass Shell    — frosted transmissive glass mark (roughness .35) with a slimmer solid red core inside; core glows
                         briefly per block. No bloom.
     m6 Ceramic        — thick matte red enamel, rounded bevel, hemisphere + soft key, clearcoat .15, soft contact shadow.
     m7 Layered Plates — six thin plates, inset toward the front, red → deep red; they breathe apart on idle / hover and
                         a wave runs through them per block.
     m8 Chrome-edged   — matte red face, polished chrome bevel rim (material groups: caps vs sides); one glint per block. */
(function () {
  'use strict';
  /* 11/26 Mello picked m1 (Satin Metal) as the default; ?mark=m2|m3 still preview the others, ?mark=flat shows the 2D SVG */
  var mode = null; try { mode = new URLSearchParams(location.search).get('mark'); } catch (e) {}
  if (!mode) mode = 'm6';   /* 11/26 Mello final: Ceramic is the default mark */
  if (!/^m[1-8]$/.test(mode)) return;
  var XP = window.XP, XPL = window.XPL, markEl = document.getElementById('orbMark'), stage = document.getElementById('stage');
  if (!XP || !XPL || !markEl || !stage) return;
  var root = document.documentElement, reduce = XP.reduce;
  root.classList.add('mark-alt', 'mark-' + mode);

  /* ---- holder: follows #orbMark's centre and width ---- */
  var K = 1.6, box = document.createElement('div'); box.className = 'mk-alt'; box.setAttribute('aria-hidden', 'true');
  markEl.parentNode.insertBefore(box, markEl.nextSibling);
  var S = 100, onResize = [];
  function sync() {
    var w = parseFloat(markEl.style.width) || 100, l = parseFloat(markEl.style.left) || 0, t = parseFloat(markEl.style.top) || 0;
    var nS = Math.round(w * K);
    box.style.left = l + 'px'; box.style.top = t + 'px'; box.style.width = box.style.height = nS + 'px';
    if (nS !== S) { S = nS; onResize.forEach(function (f) { f(); }); }
  }
  new MutationObserver(sync).observe(markEl, { attributes: true, attributeFilter: ['style', 'class'] });
  sync();
  function hot() { return markEl.classList.contains('hot'); }
  function dark() { return root.getAttribute('data-theme') !== 'light'; }

  /* ---- shared: pointer (relative to the mark), visibility loop, block events ---- */
  var ptr = { x: 0, y: 0 }, vis = true, raf = 0, last = 0, frameFn = null, blockT = -99, clock = 0;
  window.addEventListener('pointermove', function (e) {
    var r = box.getBoundingClientRect(); if (!r.width) return;
    ptr.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.6)));
    ptr.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 1.6)));
  }, { passive: true });
  function frame(t) {
    raf = 0; if (!vis || document.hidden || !frameFn) return;
    var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; clock += dt;
    frameFn(dt, clock); if (!reduce) raf = requestAnimationFrame(frame);
    /* final QA 2: the flat official mark holds the centre until this first frame is on screen, then they crossfade (home.css) */
    if (!shown) { shown = true; requestAnimationFrame(function () { root.classList.add('mark-on'); }); }
  }
  var shown = false;
  function kick() { if (!raf && frameFn) { last = 0; raf = requestAnimationFrame(frame); } }
  new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: '60px 0px' }).observe(stage);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  XP.on('block', function () { blockT = clock; if (reduce) kick(); });
  XP.on('theme', function () { setTimeout(function () { themeFns.forEach(function (f) { f(); }); kick(); }, 40); });
  var themeFns = [];

  /* ---- the official path, parsed once (M + C … Z, absolute) ---- */
  var nums = XPL.MARK.match(/-?\d*\.?\d+/g).map(Number), MW = XPL.MW, MH = XPL.MH;
  function eachSeg(fn) {   /* fn('M', x, y) then fn('C', x1, y1, x2, y2, x, y) … */
    fn('M', nums[0], nums[1]);
    for (var i = 2; i + 5 < nums.length; i += 6) fn('C', nums[i], nums[i + 1], nums[i + 2], nums[i + 3], nums[i + 4], nums[i + 5]);
  }

  if (mode === 'm3') engraved();
  else {   /* 12/22 perf: the flat official mark is already on screen — build the 3D one only after the page has loaded and is idle */
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); }, later = function () { idle(gl, { timeout: 1500 }); };
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  }

  /* =================================================================== m3 — engraved contour lines (canvas 2D) */
  function engraved() {
    var cv = document.createElement('canvas'); box.appendChild(cv);
    var g = cv.getContext('2d'), dpr = 1, path = null, scale = 1, ox = 0, oy = 0;
    var lx = 0, ly = 0, vx = 0, vy = 0, hs = 1;
    function build() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = cv.height = Math.round(S * dpr); cv.style.width = cv.style.height = S + 'px';
      scale = (S / K) / MW; ox = (S - MW * scale) / 2; oy = (S - MH * scale) / 2;
      path = new Path2D(); eachSeg(function (c, a, b, c2, d, e, f) {
        if (c === 'M') path.moveTo(ox + a * scale, oy + b * scale);
        else path.bezierCurveTo(ox + a * scale, oy + b * scale, ox + c2 * scale, oy + d * scale, ox + e * scale, oy + f * scale);
      }); path.closePath();
      kick();
    }
    onResize.push(build); build();
    var C = {};
    function pal() { C = dark() ? { line: [255, 61, 87], deep: [214, 0, 42], out: [255, 77, 99] } : { line: [187, 0, 34], deep: [150, 0, 28], out: [187, 0, 34] }; }
    pal(); themeFns.push(pal);
    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }
    var off = document.createElement('canvas'), og = off.getContext('2d');
    /* one ring at distance k·d from the outline (both sides): stroke (2kd + w) minus stroke (2kd − w), drawn from the outside in */
    function rings(ctx, N, d, w, sx, sy, colorFor) {
      for (var k = N; k >= 1; k--) {
        ctx.save(); ctx.translate(sx * k, sy * k);
        ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = colorFor(k); ctx.lineWidth = 2 * k * d + w; ctx.lineJoin = 'round'; ctx.stroke(path);
        ctx.globalCompositeOperation = 'destination-out'; ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(0, 2 * k * d - w); ctx.stroke(path);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    frameFn = function (dt, t) {
      var u = S / K / 100;                               /* 1u ≈ 1% of the mark width */
      /* light direction follows the cursor (spring); breathing spacing */
      var tx = reduce ? -.35 : -ptr.x * .9 - .2, ty = reduce ? -.45 : -ptr.y * .9 - .3;
      vx += (tx - lx) * 40 * dt; vx *= Math.exp(-9 * dt); lx += vx * dt;
      vy += (ty - ly) * 40 * dt; vy *= Math.exp(-9 * dt); ly += vy * dt;
      hs += ((hot() ? 1.06 : 1) - hs) * Math.min(1, dt * 8);
      var breathe = reduce ? 0 : Math.sin(t * .7) * .06, d = u * (2.15 + breathe), w = Math.max(.7, u * .42) * dpr / dpr;
      var age = t - blockT, ripple = reduce ? -1 : age;     /* seconds since the last block */
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr * hs, 0, 0, dpr * hs, (1 - hs) * S * dpr / 2, (1 - hs) * S * dpr / 2);
      if (off.width !== cv.width) { off.width = cv.width; off.height = cv.height; }
      var NI = 7, NO = 5, sx = lx * u * .32, sy = ly * u * .32;
      /* inset contours (inside the shape): deeper = slightly darker, the ripple brightens one ring at a time */
      og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, S, S);
      rings(og, NI, d, w * 1.05, sx, sy, function (k) { var rp = ripple >= 0 ? Math.max(0, 1 - Math.abs(ripple * 9 - (NI - k)) / 1.3) : 0; return rgba(k > 4 ? C.deep : C.line, Math.min(1, .95 - k * .07 + rp * .4)); });
      og.globalCompositeOperation = 'destination-in'; og.fillStyle = '#000'; og.fill(path); og.globalCompositeOperation = 'source-over';
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(off, 0, 0); g.restore();
      /* the outline itself, a touch heavier */
      g.save(); g.lineWidth = w * 1.5; g.strokeStyle = rgba(C.line, 1); g.lineJoin = 'round'; g.stroke(path); g.restore();
      /* outset contours (outside): fading, shifted opposite the light for relief */
      og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, S, S);
      rings(og, NO, d * 1.25, w * .9, -sx * .6, -sy * .6, function (k) { var rp = ripple >= 0 ? Math.max(0, 1 - Math.abs(ripple * 9 - NI - k) / 1.3) : 0; return rgba(C.out, Math.max(0, .42 - k * .075 + rp * .35)); });
      og.globalCompositeOperation = 'destination-out'; og.fillStyle = '#000'; og.fill(path); og.globalCompositeOperation = 'source-over';
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(off, 0, 0); g.restore();
    };
    kick();
  }

  /* =================================================================== m1 / m2 — three.js */
  function gl() {
    /* 11/27 QA perf: feature test only (a throwaway WebGL2 context cost ~150 ms on a 4x-throttled phone); if the real context
       fails, build3 throws and the catch below brings the flat mark back */
    if (!('WebGL2RenderingContext' in window)) { root.classList.remove('mark-alt'); return; }
    var loadThree = function () { return (window.__xpThree = window.__xpThree || new Promise(function (res, rej) { if (window.XPTHREE) return res(window.XPTHREE); var s = document.createElement('script'); s.src = HOMEMARK_BASE + '../vendor/three-r169-bundle.js'; s.onload = function () { window.XPTHREE ? res(window.XPTHREE) : rej(new Error('three bundle')); }; s.onerror = rej; document.head.appendChild(s); })).then(function (x) { return [x[0], x[1]]; }); };
    loadThree().then(function (m) { build3(m[0]); }).catch(function (e) { console.warn('[home-mark] three.js unavailable', e); root.classList.remove('mark-alt'); });
  }
  function build3(THREE) {
    if (mode !== 'm1' && mode !== 'm2') return build3x(THREE);
    var cv = document.createElement('canvas'); box.appendChild(cv);
    var renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = mode === 'm1' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; renderer.toneMappingExposure = 1;   /* m2: paper stays paper-white */
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .1, 50);
    cam.position.set(0, 0, (K / 2) / Math.tan(THREE.MathUtils.degToRad(11)) * 1.0); cam.lookAt(0, 0, 0);

    /* official path -> Shape (unit width, centred, y up) -> extruded, chamfered body */
    var shape = new THREE.Shape(), sc = 1 / MW;
    function P(x, y) { return [(x - MW / 2) * sc, -(y - MH / 2) * sc]; }
    eachSeg(function (c, a, b, c2, d, e, f) {
      if (c === 'M') { var p = P(a, b); shape.moveTo(p[0], p[1]); }
      else { var p1 = P(a, b), p2 = P(c2, d), p3 = P(e, f); shape.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); }
    });
    var depth = mode === 'm1' ? .085 : .07;
    var geo = new THREE.ExtrudeGeometry(shape, { depth: depth, curveSegments: 28, bevelEnabled: true, bevelThickness: mode === 'm1' ? .024 : .018, bevelSize: mode === 'm1' ? .015 : .011, bevelSegments: mode === 'm1' ? 5 : 3 });
    geo.translate(0, 0, -depth / 2); geo.computeVertexNormals();

    var group = new THREE.Group(); scene.add(group);
    var env = null, pmrem = new THREE.PMREMGenerator(renderer);
    function studio(darkT) {    /* soft softboxes only, no bloom: three white panels around a dim room */
      var s = new THREE.Scene(); s.background = new THREE.Color(darkT ? 0x0c0a0a : 0xbdb6b1);
      var panel = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      [[0, 3.2, 1.6, 4, .8, darkT ? 2.2 : 1.5], [-3.4, .6, 1.2, .5, 3, darkT ? 1.1 : .9], [3.2, -.8, 1.6, .5, 2.4, darkT ? .8 : .7]].forEach(function (q) {
        var mm = panel.clone(); mm.color.multiplyScalar(q[5]);
        var pl = new THREE.Mesh(new THREE.PlaneGeometry(q[3], q[4]), mm); pl.position.set(q[0], q[1], q[2]); pl.lookAt(0, 0, 0); s.add(pl);
      });
      var tex = pmrem.fromScene(s, .035).texture; return tex;
    }
    var key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(1.2, 1.8, 2.4); scene.add(key);
    var fill = new THREE.DirectionalLight(0xffffff, .35); fill.position.set(-2, -.6, 1.4); scene.add(fill);
    var sweep = new THREE.DirectionalLight(0xffffff, 0); scene.add(sweep);
    var rim = new THREE.DirectionalLight(0xfff1ec, mode === 'm1' ? .9 : 0); rim.position.set(-.6, 2.4, -1.2); scene.add(rim);   /* catches the top chamfer */
    var hemi = new THREE.HemisphereLight(0xffffff, 0xd9d2cc, 0); scene.add(hemi);

    var matBody, matEdge, U = null;
    if (mode === 'm1') {
      matBody = new THREE.MeshPhysicalMaterial({ color: 0xa30a24, metalness: .86, roughness: .36, anisotropy: .8, anisotropyRotation: Math.PI / 3, envMapIntensity: 1, clearcoat: 0 });
      matEdge = matBody;
    } else {
      matBody = new THREE.MeshStandardMaterial({ color: 0x151113, metalness: 0, roughness: .92 });
      U = { uPhase: { value: -1 }, uBase: { value: .32 }, uCol: { value: new THREE.Color(0xff2a48) }, uDark: { value: 1 } };
      matEdge = new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'uniform float uPhase; uniform float uBase; uniform vec3 uCol; uniform float uDark; varying vec3 vP; varying vec3 vN;',
          'float wrapd(float a){ return abs(mod(a + 3.14159265, 6.2831853) - 3.14159265); }',
          'void main(){',
          '  float ang = atan(vP.y, vP.x);',
          '  float band = uPhase < 0.0 ? 0.0 : exp(-pow(wrapd(ang - uPhase * 6.2831853 - 1.5708) / 0.42, 2.0)) * (1.0 - smoothstep(.85, 1.0, uPhase));',
          '  float facing = pow(max(0.0, vN.z * .5 + .5), 1.4);',          /* chamfer faces toward the camera glow more */
          '  float g = uBase * (0.55 + 0.45 * facing) + band * 1.15;',
          '  vec3 base = mix(vec3(0.96,0.94,0.92), vec3(0.09,0.07,0.075), uDark);',
          '  vec3 col = mix(base * 0.55, uCol, clamp(g, 0.0, 1.0)) + uCol * band * 0.35;',
          '  gl_FragColor = vec4(col, 1.0);',
          '  #include <colorspace_fragment>',
          '}'].join('\n')
      });
    }
    var mesh = new THREE.Mesh(geo, [matBody, matEdge]); group.add(mesh);

    function theme() {
      var dk = dark();
      if (env) env.dispose(); env = studio(dk); scene.environment = env;
      if (mode === 'm1') {
        matBody.color.set(dk ? 0xa30a24 : 0xae0c27); matBody.roughness = dk ? .4 : .44; matBody.envMapIntensity = dk ? .95 : .8;
        key.intensity = dk ? 1.1 : .9; renderer.toneMappingExposure = dk ? 1.05 : .95;
      } else {
        matBody.color.set(dk ? 0x161214 : 0xf7f4f0); matBody.roughness = .95;
        U.uDark.value = dk ? 1 : 0; U.uBase.value = dk ? .34 : .55; U.uCol.value.set(dk ? 0xff2a48 : 0xc8001f);
        key.intensity = dk ? .5 : .55; fill.intensity = dk ? .18 : .25; hemi.intensity = dk ? 0 : 1.05; renderer.toneMappingExposure = 1;
      }
    }
    theme(); themeFns.push(theme);
    function size() { var dpr = Math.min(2, window.devicePixelRatio || 1); renderer.setPixelRatio(dpr); renderer.setSize(S, S, false); cv.style.width = cv.style.height = S + 'px'; kick(); }
    onResize.push(size); size();

    var rx = 0, ry = 0, vx = 0, vy = 0, hs = 1;
    frameFn = function (dt, t) {
      /* 11/26 Mello: it should float on its own, not only follow the cursor.
         Idle = slow, non-repeating drift from three incommensurate sines: a gentle bob, a lazy yaw/pitch and a slight roll.
         The cursor spring is added on top, so hovering still steers it. */
      var fy = reduce ? 0 : Math.sin(t * .62) * .055 + Math.sin(t * 1.13 + 1.7) * .018;          /* bob (scene units ≈ 6% of the mark) */
      var iy = reduce ? 0 : -(Math.sin(t * .41) * .21 + Math.sin(t * .23 + 2.1) * .07);           /* yaw — negated (11/26 Mello): it opens looking left, toward the headline */
      var ix = reduce ? 0 : Math.sin(t * .33 + .8) * .09 + Math.sin(t * .71 + .3) * .03;         /* pitch */
      var iz = reduce ? 0 : Math.sin(t * .27 + 1.2) * .05;                                         /* roll */
      var tx = (reduce ? -.08 : ptr.y * .28 - .06) + ix, ty = (reduce ? -.12 : ptr.x * .34) + iy;   /* reduced motion still frame also faces left */
      vx += (tx - rx) * 26 * dt; vx *= Math.exp(-7 * dt); rx += vx * dt;
      vy += (ty - ry) * 26 * dt; vy *= Math.exp(-7 * dt); ry += vy * dt;
      hs += ((hot() ? 1.07 : 1) - hs) * Math.min(1, dt * 7);
      group.rotation.set(rx, ry, iz); group.position.y = fy; group.scale.setScalar(hs);
      var age = t - blockT;
      if (mode === 'm1') {      /* one slow sweep: a light passes left to right across the chamfer */
        var u = reduce ? -1 : age / 1.8;
        if (u >= 0 && u <= 1) { var e = u * u * (3 - 2 * u); sweep.position.set(-3 + 6 * e, 1.2 - .6 * e, 1.6); sweep.intensity = Math.sin(Math.PI * u) * (dark() ? 1.6 : 1.2); }
        else sweep.intensity = 0;
      } else {                  /* the edge light travels once round the outline */
        U.uPhase.value = reduce ? -1 : (age >= 0 && age < 2.2 ? age / 2.2 : -1);
      }
      renderer.render(scene, cam);
    };
    kick();
  }

  /* =================================================================== m4 … m8 — three.js, 2nd round */
  function build3x(THREE) {
    var cv = document.createElement('canvas'); box.appendChild(cv);
    var renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .1, 50);
    cam.position.set(0, 0, (K / 2) / Math.tan(THREE.MathUtils.degToRad(11))); cam.lookAt(0, 0, 0);

    var shape = new THREE.Shape(), sc = 1 / MW;
    function P(x, y) { return [(x - MW / 2) * sc, -(y - MH / 2) * sc]; }
    eachSeg(function (c, a, b, c2, d, e, f) {
      if (c === 'M') { var p = P(a, b); shape.moveTo(p[0], p[1]); }
      else { var p1 = P(a, b), p2 = P(c2, d), p3 = P(e, f); shape.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); }
    });
    /* smooth the side/bevel normals (group 1) across facets < ~60°, keep the outline's sharp cusps and the flat caps */
    function smoothSides(g) {
      var gr = g.groups.filter(function (q) { return q.materialIndex === 1; })[0]; if (!gr) return;
      var a = g.attributes.position.array, n = g.attributes.normal.array, out = new Float32Array(n), buckets = new Map();
      for (var i = gr.start; i < gr.start + gr.count; i++) {
        var k = Math.round(a[3 * i] * 2e4) + ',' + Math.round(a[3 * i + 1] * 2e4) + ',' + Math.round(a[3 * i + 2] * 2e4);
        var l = buckets.get(k); if (!l) buckets.set(k, l = []); l.push(i);
      }
      buckets.forEach(function (l) {
        for (var x = 0; x < l.length; x++) {
          var i = l[x], sx = 0, sy = 0, sz = 0;
          for (var y = 0; y < l.length; y++) {
            var j = l[y]; if (n[3 * i] * n[3 * j] + n[3 * i + 1] * n[3 * j + 1] + n[3 * i + 2] * n[3 * j + 2] < .5) continue;
            sx += n[3 * j]; sy += n[3 * j + 1]; sz += n[3 * j + 2];
          }
          var m = Math.hypot(sx, sy, sz) || 1; out[3 * i] = sx / m; out[3 * i + 1] = sy / m; out[3 * i + 2] = sz / m;
        }
      });
      g.attributes.normal.array.set(out); g.attributes.normal.needsUpdate = true;
    }
    function extrude(depth, bt, bs, seg, s, off) {
      var g = new THREE.ExtrudeGeometry(shape, { depth: depth, curveSegments: 28, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: seg, bevelOffset: off || 0 });
      g.translate(0, 0, -depth / 2); if (s && s !== 1) g.scale(s, s, 1); smoothSides(g); return g;
    }

    var group = new THREE.Group(); scene.add(group);
    var pmrem = new THREE.PMREMGenerator(renderer), env = null;
    function studio(dk, k) {   /* procedural room: dim walls, a large top softbox and two strip lights, no hard hotspots */
      var s = new THREE.Scene(); s.background = new THREE.Color(dk ? 0x0b0a0a : 0xb9b3ae);
      var wall = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 10), new THREE.MeshBasicMaterial({ color: dk ? 0x141212 : 0xc9c3be, side: THREE.BackSide })); s.add(wall);
      [[0, 3.4, 1.4, 4.2, 1, 2.4], [-3.6, .4, 1.4, .45, 3.2, 1.3], [3.4, -.6, 1.8, .45, 2.6, .9], [0, -3.2, 2, 3, .6, .35]].forEach(function (q) {
        var pl = new THREE.Mesh(new THREE.PlaneGeometry(q[3], q[4]), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(q[5] * k), side: THREE.DoubleSide }));
        pl.position.set(q[0], q[1], q[2]); pl.lookAt(0, 0, 0); s.add(pl);
      });
      var tex = pmrem.fromScene(s, .04).texture;
      s.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      return tex;
    }
    var key = new THREE.DirectionalLight(0xffffff, 1); key.position.set(1.2, 1.8, 2.4); scene.add(key);
    var fill = new THREE.DirectionalLight(0xffffff, .3); fill.position.set(-2, -.6, 1.4); scene.add(fill);
    var rim = new THREE.DirectionalLight(0xfff1ec, 0); rim.position.set(-.6, 2.4, -1.2); scene.add(rim);
    var sweep = new THREE.DirectionalLight(0xffffff, 0); scene.add(sweep);
    var hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f78, 0); scene.add(hemi);

    var M = {}, plates = [], core = null, shadow = null, sweepK = 0;
    if (mode === 'm4') {
      /* brushed grain: horizontal streaks as a roughness map (caps UVs = shape coords, so it tiles across the face) */
      var bc = document.createElement('canvas'); bc.width = bc.height = 512; var bg = bc.getContext('2d');
      bg.fillStyle = '#9a9a9a'; bg.fillRect(0, 0, 512, 512);
      for (var i = 0; i < 2600; i++) { var v = 110 + Math.random() * 110 | 0; bg.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.35)'; bg.fillRect(Math.random() * 512 - 200, Math.random() * 512, 120 + Math.random() * 400, Math.random() < .8 ? 1 : 2); }
      var brush = new THREE.CanvasTexture(bc); brush.wrapS = brush.wrapT = THREE.RepeatWrapping; brush.repeat.set(1.5, 1.5); brush.anisotropy = 4;
      M.face = new THREE.MeshPhysicalMaterial({ color: 0x9e0d24, metalness: .86, roughness: .52, roughnessMap: brush, anisotropy: .75, anisotropyRotation: 0, envMapIntensity: 1 });
      M.side = new THREE.MeshPhysicalMaterial({ color: 0x3a383c, metalness: 1, roughness: .3, envMapIntensity: .9 });
      group.add(new THREE.Mesh(extrude(.15, .05, .024, 8), [M.face, M.side])); sweepK = 1.5;
    } else if (mode === 'm5') {
      M.glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .35, transmission: 1, thickness: .3, ior: 1.45,
        attenuationColor: new THREE.Color(0xffe3e6), attenuationDistance: 1.2, specularIntensity: .9, envMapIntensity: .8, transparent: true });
      M.core = new THREE.MeshStandardMaterial({ color: 0xc20e29, roughness: .4, metalness: .1, emissive: 0xff1a3a, emissiveIntensity: 0 });
      core = new THREE.Mesh(extrude(.026, .006, .004, 2, .94, -.042), M.core); group.add(core);
      var shell = new THREE.Mesh(extrude(.13, .032, .02, 6), M.glass); shell.renderOrder = 1; group.add(shell);
      /* three clears the transmission backdrop to 50% white on an alpha canvas (→ a grey shell); give it a milky tint of the
         page background instead, so the frosted shell reads as glass in front of the hero in both themes */
      var setCC = renderer.setClearColor.bind(renderer);
      renderer.setClearColor = function (c, al) { return (c === 0xffffff && al === .5) ? setCC(dark() ? 0x1d1a1b : 0xe6e1de, 1) : setCC(c, al); };
    } else if (mode === 'm6') {
      M.cer = new THREE.MeshPhysicalMaterial({ color: 0xb3142d, metalness: 0, roughness: .66, clearcoat: .15, clearcoatRoughness: .45, sheen: .25, sheenRoughness: .8, sheenColor: new THREE.Color(0xff8c99), envMapIntensity: .3 });
      group.add(new THREE.Mesh(extrude(.11, .042, .024, 10), M.cer));
      var sc2 = document.createElement('canvas'); sc2.width = sc2.height = 128; var sg = sc2.getContext('2d'), rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
      rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.45, 'rgba(0,0,0,.45)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
      M.shadow = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc2), transparent: true, depthWrite: false, color: 0x000000 });
      shadow = new THREE.Mesh(new THREE.PlaneGeometry(.82, .11), M.shadow); shadow.position.set(0, -.56, -.2); scene.add(shadow); sweepK = .7;
    } else if (mode === 'm7') {
      var N = 6;
      for (var p = 0; p < N; p++) {   /* p = 0 front (smallest, brightest) … N-1 back (full outline, deepest) */
        var f = p / (N - 1), col = new THREE.Color(0xe3102f).lerp(new THREE.Color(0x6a0616), f);
        var mt = new THREE.MeshPhysicalMaterial({ color: col, metalness: .2, roughness: .5, envMapIntensity: .5 }),
            me = new THREE.MeshPhysicalMaterial({ color: col.clone().lerp(new THREE.Color(0xffd0d6), .22), metalness: .3, roughness: .35, envMapIntensity: .8 });   /* lighter plate edge so each layer reads */
        var pm = new THREE.Mesh(extrude(.014, .004, .003, 2, .82 + .18 * f), [mt, me]); pm.userData.f = f; plates.push(pm); group.add(pm);
      }
    } else {   /* m8 */
      M.face = new THREE.MeshPhysicalMaterial({ color: 0xa50f27, metalness: 0, roughness: .72, envMapIntensity: .25 });
      M.side = new THREE.MeshPhysicalMaterial({ color: 0xe9e9ee, metalness: 1, roughness: .1, envMapIntensity: .85 });
      group.add(new THREE.Mesh(extrude(.07, .036, .027, 8), [M.face, M.side])); sweepK = 2;
    }

    function theme() {
      var dk = dark();
      if (env) env.dispose(); env = studio(dk, mode === 'm8' ? 1.15 : 1); scene.environment = env;
      renderer.toneMappingExposure = dk ? 1.05 : .95; key.intensity = dk ? 1 : .85; fill.intensity = dk ? .3 : .35; rim.intensity = 0; hemi.intensity = 0;
      if (mode === 'm4') { M.face.color.set(dk ? 0x9e0d24 : 0x940c22); M.side.color.set(dk ? 0x3a383c : 0x3a393c); rim.intensity = dk ? .9 : .5; key.intensity = dk ? 1.5 : 1.1; renderer.toneMappingExposure = dk ? 1.3 : 1; }
      else if (mode === 'm5') { M.glass.color.set(dk ? 0xffffff : 0xf4eeee); M.glass.envMapIntensity = dk ? .4 : 1; M.core.color.set(dk ? 0xc20e29 : 0xb80c26); key.intensity = dk ? 1.2 : 1; }
      else if (mode === 'm6') {
        hemi.color.set(0xffffff); hemi.groundColor.set(dk ? 0x3a2a2a : 0x9c8f88); hemi.intensity = dk ? .9 : 1.2;
        key.intensity = dk ? 1.4 : 1.3; fill.intensity = dk ? .25 : .3; M.cer.color.set(dk ? 0xb3142d : 0xb5162f);
        M.shadow.opacity = dk ? .7 : .32;
      } else if (mode === 'm7') { rim.intensity = dk ? .6 : .3; }
      else { M.face.color.set(dk ? 0xa50f27 : 0xae1129); rim.intensity = dk ? .5 : .3; }
      kick();
    }
    /* 11/27 QA perf: environment, canvas size and shader compile run as separate tasks after the geometry (was one long task) */
    function size() { var dpr = Math.min(2, window.devicePixelRatio || 1); renderer.setPixelRatio(dpr); renderer.setSize(S, S, false); cv.style.width = cv.style.height = S + 'px'; kick(); }
    function later(f) { setTimeout(f, 0); }

    var rx = 0, ry = 0, vx = 0, vy = 0, hs = 1, hv = 0;
    var fx = function (dt, t) {
      /* same idle float + cursor spring as m1 (opens facing left) */
      var fy = reduce ? 0 : Math.sin(t * .62) * .055 + Math.sin(t * 1.13 + 1.7) * .018;
      var iy = reduce ? 0 : -(Math.sin(t * .41) * .21 + Math.sin(t * .23 + 2.1) * .07);
      var ix = reduce ? 0 : Math.sin(t * .33 + .8) * .09 + Math.sin(t * .71 + .3) * .03;
      var iz = reduce ? 0 : Math.sin(t * .27 + 1.2) * .05;
      var tx = (reduce ? -.08 : ptr.y * .28 - .06) + ix, ty = (reduce ? -.12 : ptr.x * .34) + iy;
      vx += (tx - rx) * 26 * dt; vx *= Math.exp(-7 * dt); rx += vx * dt;
      vy += (ty - ry) * 26 * dt; vy *= Math.exp(-7 * dt); ry += vy * dt;
      hs += ((hot() ? 1.07 : 1) - hs) * Math.min(1, dt * 7);
      hv += ((hot() ? 1 : 0) - hv) * Math.min(1, dt * 6);
      group.rotation.set(rx, ry, iz); group.position.y = fy; group.scale.setScalar(hs);
      var age = reduce ? -1 : t - blockT;
      if (sweepK) {   /* one slow light sweep across the bevel per block */
        var u = age / 1.8;
        if (u >= 0 && u <= 1) { var e = u * u * (3 - 2 * u); sweep.position.set(-3 + 6 * e, 1.2 - .6 * e, 1.6); sweep.intensity = Math.sin(Math.PI * u) * sweepK * (dark() ? 1 : .8); }
        else sweep.intensity = 0;
      }
      if (core) { var pu = age >= 0 && age < 1.6 ? Math.sin(Math.PI * age / 1.6) : 0; M.core.emissiveIntensity = pu * .5; }
      if (shadow) { var lift = fy / .073; shadow.scale.set((1 - lift * .12) * hs, 1, 1); M.shadow.opacity = (dark() ? .7 : .32) * (1 - lift * .25); shadow.position.x = ry * -.04; }
      if (plates.length) {   /* layers breathe apart (idle), open on hover, and a wave runs back → front per block */
        var gap = .05 + (reduce ? 0 : Math.sin(t * .9) * .006) + hv * .022, n = plates.length;
        for (var q = 0; q < n; q++) {
          var w = age >= 0 && age < 1.4 ? Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, age * 1.6 - (n - 1 - q) * .1)))) * .018 : 0;
          plates[q].position.z = ((n - 1) / 2 - q) * gap + w;
        }
      }
      renderer.render(scene, cam);
    };
    /* 11/27 QA perf: compile the shaders off the main thread (KHR_parallel_shader_compile) before the first frame; the first
       render used to link them synchronously inside one long task */
    var go = function () { frameFn = fx; kick(); };
    later(function () {
      theme(); themeFns.push(theme);
      later(function () {
        onResize.push(size); size();
        later(function () { if (renderer.compileAsync) renderer.compileAsync(scene, cam).then(go, go); else go(); });
      });
    });
  }
})();
