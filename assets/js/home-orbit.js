/* H04 Dual Orbit — the dual-chain story as a precise, interactive live diagram (canvas 2D + the official mark as SVG).
   Two rails around the mark. Inner rail = Main Chain (PBFT): every real Mainnet block enters at the same point and the
   rail advances one slot (~1 s). Outer rail = Proof Chain (xpHash): as each block enters, a hairline beam anchors it to
   the Proof rail, which keeps the anchor as a tick and turns slowly (history anchors are spread by real timestamps).
   Interaction: hover a block -> highlight + tooltip (block #, time, tx count, short hash); click -> XPScan in a new tab;
   the cursor gently attracts / brightens nearby blocks and tilts the orbit plane (springs); hovering the mark pulses
   both rails; the newest block breathes. Touch: first tap shows the tooltip, a second tap opens XPScan.
   Layout: the rings fill the CSS .slot, then shrink / drop until they clear the headline, sub and CTAs (auto-fit).
   Values shown are real block data only. Reduced motion -> still frame (hover still works). Hidden / off screen -> no frames.
   Needs window.XPL (live.js): XPL.on('history'|'block'|'theme'|'scroll'), XPL.loop, XPL.group, XPL.MARK, XPL.reduce, XPL.theme. */
(function () {
  'use strict';
  var XPL = window.XPL, root = document.documentElement, reduce = XPL.reduce;
  var stage = document.getElementById('stage'), slot = document.getElementById('slot');
  var cb = document.getElementById('cvBack'), cf = document.getElementById('cvFront'), labels = document.getElementById('labels');
  var markEl = document.getElementById('orbMark');
  document.getElementById('markPath').setAttribute('d', XPL.MARK);
  var gb = cb.getContext('2d'), gf = cf.getContext('2d');
  var TAU = Math.PI * 2, SLOTS = 36, D = TAU / SLOTS, A_IN = 1.0, KEEP = 30, TICKS = 150, OMEGA = .07;
  var EXPLORER = 'https://xpscan.io/block/';
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mqWide = matchMedia('(min-width: 901px)');

  labels.innerHTML =
    '<span class="ol ol-main"><b>Main Chain</b><em>PBFT</em></span>' +
    '<span class="ol ol-proof"><b>Proof Chain</b><em>xpHash</em></span>' +
    '<span class="ol ol-new" id="olNew"><i></i><span data-n>—</span></span>' +
    '<div class="orb-tip" id="orbTip" role="presentation"></div>';
  var lMain = labels.querySelector('.ol-main'), lProof = labels.querySelector('.ol-proof'), lNew = document.getElementById('olNew'), lNewN = lNew.querySelector('[data-n]');
  var tip = document.getElementById('orbTip');
  /* fix-1130: the tooltip lives on the hero itself (not inside the z-index:-1 stage), so it paints above the headline and
     copy. The stage fills the hero (inset 0), so its coordinates are unchanged. Touch: the open tooltip is tappable and
     opens that block on XPScan (a second tap on the block still works too). */
  tip.setAttribute('aria-hidden', 'true');
  (stage.parentNode || document.body).appendChild(tip);
  if (!fine) tip.classList.add('tap');
  tip.addEventListener('click', function (e) {
    if (!tipBlock) return;
    e.preventDefault(); e.stopPropagation();
    window.open(EXPLORER + tipBlock.n, '_blank', 'noopener');
  });

  /* ---------- layout + auto-fit against the copy ---------- */
  var W = 1, H = 1, dpr = 1, cx = 0, cy = 0, R1 = 100, R2 = 150, K0 = .42, ROT0 = -.17, stacked = false, markS = 80, markY = 0;
  var rot = ROT0, tiltK = K0;
  function ellipseHits(x0, y0, r, rects) {
    var c = Math.cos(ROT0), s = Math.sin(ROT0);
    for (var i = 0; i < 96; i++) {
      var t = i / 96 * TAU, x = (r + 10) * Math.cos(t), y = (r + 10) * Math.sin(t) * K0, px = x0 + x * c - y * s, py = y0 + x * s + y * c;
      for (var k = 0; k < rects.length; k++) { var q = rects[k]; if (px > q.l && px < q.r && py > q.t && py < q.b) return true; }
    }
    return false;
  }
  function resize() {
    var r = stage.getBoundingClientRect(), s = slot.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); stacked = !mqWide.matches;   /* same breakpoint as the CSS (≤900 px stacked; 900 was a dead zone) */
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [cb, cf].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    cx = s.left - r.left + s.width / 2; cy = s.top - r.top + s.height / 2; R2 = s.width / 2;
    var free = !!document.documentElement.getAttribute('data-hero');   /* ?hero=Lxx layouts place type over/behind the orbit on purpose */
    if (!stacked && !free) {   /* clear the headline, sub and CTAs by 24 px: drop the centre a little, then shrink */
      var rects = ['.h1', '.sub', '.ctas'].map(function (sel) {
        var e = document.querySelector('#hero ' + sel).getBoundingClientRect();
        return { l: e.left - r.left - 24, r: e.right - r.left + 24, t: e.top - r.top - 24 - 14, b: e.bottom - r.top + 24 };
      });
      var R0 = R2, y0 = cy, guard = 0;
      while (ellipseHits(cx, cy, R2, rects) && guard++ < 60) {
        if (cy < y0 + H * .1) cy += H * .01; else { R2 *= .97; cy = y0; if (R2 < R0 * .55) break; }
      }
    }
    R1 = R2 * .64;
    markS = R2 * (stacked ? .46 : .49);       /* 11/26 Mello: mark larger; desktop ratio raised to .49 when the orbit shrank ~10%, so the mark keeps its size */
    markY = cy - markS * .3;                  /* …and lifted: it floats above the orbit plane instead of sitting in it */
    markEl.style.width = markS + 'px'; markEl.style.left = cx + 'px'; markEl.style.top = markY + 'px';
    if (reduce) draw(0, 0, true); else kick && kick();
  }

  /* ---------- state ---------- */
  var blocks = [], ticks = [], beams = [], latest = null, phi = 0, phiT = 0, psi = 0, now = 0, scrollP = 0;
  var ptr = { x: -1e4, y: -1e4, in: false }, hover = null, tipBlock = null, markHover = false, railPulse = 0;
  var sp = { k: 0, kv: 0, r: 0, rv: 0 };       /* plane tilt springs (offsets from K0 / ROT0) */
  function addBlock(b, live) {
    if (latest !== null && b.n <= latest) return;
    var first = latest === null;
    latest = b.n; phiT = latest * D; if (first) phi = phiT;
    blocks.push({ n: b.n, tx: b.tx, ts: b.ts, hash: b.hash, born: live ? now : -9, ox: 0, oy: 0, vx: 0, vy: 0, glow: 0, px: 0, py: 0, vis: 0 });
    if (blocks.length > KEEP + 4) blocks.shift();
    if (live && !reduce) beams.push({ n: b.n, t0: now });
    else ticks.push({ a: A_IN + D * .5 - psi, born: -9, n: b.n, ts: b.ts });
    if (ticks.length > TICKS) ticks.shift();
    lNewN.textContent = '#' + XPL.group(b.n);
    if (live) { lNew.classList.remove('in'); void lNew.offsetWidth; lNew.classList.add('in'); }
    if (tipBlock) showTip(tipBlock);     /* keep "x s ago" fresh */
  }

  /* ---------- projection ---------- */
  var cosR = Math.cos(rot), sinR = Math.sin(rot);
  function P(r, t) { var x = r * Math.cos(t), y = r * Math.sin(t) * tiltK; return [cx + x * cosR - y * sinR, cy + x * sinR + y * cosR]; }
  function front(t) { return Math.sin(t) > 0; }

  var C = {};
  function palette() {
    var dark = XPL.theme() === 'dark';
    C = dark
      ? { rail: 'rgba(255,240,236,.32)', rail2: 'rgba(255,240,236,.17)', pulse: '255,77,99', tick: '255,77,99', blk: '243,238,236', hot: '#ff3d57', hotRGB: '255,61,87', beam: '255,61,87', faint: 'rgba(255,240,236,.07)' }
      : { rail: 'rgba(36,20,18,.38)', rail2: 'rgba(36,20,18,.2)', pulse: '187,0,34', tick: '187,0,34', blk: '22,17,16', hot: '#c8001f', hotRGB: '200,0,31', beam: '187,0,34', faint: 'rgba(36,20,18,.07)' };
  }
  function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function railHalf(g, r, isFront, style, w) {
    g.beginPath(); g.ellipse(cx, cy, r, r * tiltK, rot, isFront ? 0 : Math.PI, isFront ? Math.PI : TAU); g.strokeStyle = style; g.lineWidth = w; g.stroke();
  }

  /* ---------- frame ---------- */
  function draw(dt, t, still) {
    if (!still && !reduce) {
      now += dt;
      phi += (phiT - phi) * (1 - Math.exp(-dt * 3.2));
      psi += dt * OMEGA;
      /* plane tilt follows the cursor a little (critically-damped-ish springs) */
      var nx = 0, ny = 0;
      if (ptr.in) { nx = Math.max(-1, Math.min(1, (ptr.x - cx) / R2)); ny = Math.max(-1, Math.min(1, (ptr.y - cy) / (R2 * .6))); }
      sp.kv += ((ny * .06) - sp.k) * 38 * dt; sp.kv *= Math.exp(-11 * dt); sp.k += sp.kv * dt;
      sp.rv += ((nx * .045) - sp.r) * 38 * dt; sp.rv *= Math.exp(-11 * dt); sp.r += sp.rv * dt;
      railPulse *= Math.exp(-dt * 1.8);
      if (markHover && railPulse < .05) railPulse = 1;
    } else if (still) phi = phiT;
    tiltK = Math.max(.04, (K0 + sp.k) * (1 - scrollP * .9));
    rot = ROT0 + sp.r; cosR = Math.cos(rot); sinR = Math.sin(rot);
    [gb, gf].forEach(function (g) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); });

    /* construction ring + rails */
    gb.beginPath(); gb.ellipse(cx, cy, R2 * 1.14, R2 * 1.14 * tiltK, rot, 0, TAU); gb.strokeStyle = C.faint; gb.lineWidth = 1; gb.setLineDash([2, 6]); gb.stroke(); gb.setLineDash([]);
    var pw = railPulse;
    [[gb, false], [gf, true]].forEach(function (L) {
      railHalf(L[0], R2, L[1], C.rail2, 1 + pw * .8);
      railHalf(L[0], R1, L[1], C.rail, 1.3 + pw * .8);
      if (pw > .02) {    /* mark hover: a wave runs out from the main rail to the proof rail */
        var rr = R1 + (R2 - R1) * (1 - pw);
        railHalf(L[0], rr, L[1], 'rgba(' + C.pulse + ',' + (pw * .55).toFixed(3) + ')', 1.2);
        railHalf(L[0], R1, L[1], 'rgba(' + C.pulse + ',' + (pw * .5).toFixed(3) + ')', 1.6);
      }
    });
    /* proof rail scale */
    for (var i = 0; i < 96; i++) {
      var a = i / 96 * TAU + psi, g = front(a) ? gf : gb, len = i % 8 ? 3.5 : 8;
      var p1 = P(R2, a), p2 = P(R2 + len, a);
      g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.strokeStyle = C.rail2; g.lineWidth = 1; g.stroke();
    }
    /* anchors */
    for (var k = 0; k < ticks.length; k++) {
      var tk = ticks[k], ang = tk.a + psi, age = now - tk.born;
      var fade = tk.born < -5 ? .55 : Math.max(.22, 1 - age / 140), flash = tk.born < -5 ? 0 : Math.max(0, 1 - age / .9);
      var gg = front(ang) ? gf : gb, q1 = P(R2 - 6, ang), q2 = P(R2 + 11 + flash * 7, ang);
      gg.beginPath(); gg.moveTo(q1[0], q1[1]); gg.lineTo(q2[0], q2[1]);
      gg.strokeStyle = 'rgba(' + C.tick + ',' + (Math.min(1, fade + pw * .3) * (front(ang) ? 1 : .55)).toFixed(3) + ')'; gg.lineWidth = 1.6 + flash; gg.stroke();
    }
    /* beams: entry on the main rail -> anchor on the proof rail (0.55 s) */
    for (var bI = beams.length - 1; bI >= 0; bI--) {
      var bm = beams[bI], u = (now - bm.t0) / .55;
      if (u >= 1) { ticks.push({ a: A_IN + D * .5 - psi, born: now, n: bm.n }); if (ticks.length > TICKS) ticks.shift(); beams.splice(bI, 1); continue; }
      var e = 1 - Math.pow(1 - Math.max(0, u), 3), s0 = P(R1, A_IN + D * .5), s1 = P(R2, A_IN + D * .5);
      var ex = s0[0] + (s1[0] - s0[0]) * e, ey = s0[1] + (s1[1] - s0[1]) * e;
      gf.beginPath(); gf.moveTo(s0[0], s0[1]); gf.lineTo(ex, ey); gf.strokeStyle = 'rgba(' + C.beam + ',.9)'; gf.lineWidth = 1.3; gf.stroke();
      gf.beginPath(); gf.arc(ex, ey, 2.6, 0, TAU); gf.fillStyle = C.hot; gf.fill();
    }
    /* blocks */
    var unit = stacked ? 5.2 : 6.6;               /* ~1.2x the first version */
    for (var j = 0; j < blocks.length; j++) {
      var b = blocks[j], slotK = latest - b.n, th = A_IN + D * .5 + (phi - phiT) + slotK * D;
      b.vis = 0;
      if (slotK > KEEP) continue;
      var base = P(R1, th), fr = front(th), G = fr ? gf : gb;
      var ageA = 1 - sstep(KEEP * .55, KEEP, slotK + (phiT - phi) / D);
      var born = b.born < -5 ? 1 : (reduce ? 1 : sstep(0, .35, now - b.born));
      var al = ageA * born * (fr ? 1 : .5);
      /* cursor proximity: attract (max ~8 px) + brighten, on springs */
      var near = 0, tox = 0, toy = 0;
      if (ptr.in && fine && al > .05) {
        var dx = ptr.x - base[0], dy = ptr.y - base[1], dd = Math.sqrt(dx * dx + dy * dy);
        near = Math.max(0, 1 - dd / 150); near *= near;
        if (dd > .1) { var pull = Math.min(8, dd * .14) * near; tox = dx / dd * pull; toy = dy / dd * pull; }
      }
      if (!reduce && !still) {
        b.vx += (tox - b.ox) * 120 * dt; b.vx *= Math.exp(-14 * dt); b.ox += b.vx * dt;
        b.vy += (toy - b.oy) * 120 * dt; b.vy *= Math.exp(-14 * dt); b.oy += b.vy * dt;
        b.glow += ((b === hover ? 1 : near) - b.glow) * Math.min(1, dt * 10);
      } else { b.ox = tox; b.oy = toy; b.glow = b === hover ? 1 : near; }
      var x = base[0] + b.ox, y = base[1] + b.oy;
      if (al <= .01) continue;
      b.px = x; b.py = y; b.vis = al;
      var sz = unit + Math.min(10, b.tx) * .4;
      var isNew = slotK === 0, isHover = b === hover;
      var breathe = isNew && !reduce ? .5 + .5 * Math.sin(now * 3.9) : 0;   /* the newest block breathes: "this is live, try me" */
      var k2 = 1 + b.glow * .35 + (isHover ? .25 : 0);
      var pa = P(R1, th - .01), pb = P(R1, th + .01), ang2 = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
      G.save(); G.translate(x, y); G.rotate(ang2);
      if (isNew || isHover) {
        var hr = sz * (isHover ? 1.55 : 1.1 + breathe * .45);
        G.strokeStyle = 'rgba(' + C.hotRGB + ',' + (isHover ? .9 : .25 + breathe * .4).toFixed(3) + ')'; G.lineWidth = 1;
        G.strokeRect(-hr, -hr, hr * 2, hr * 2);
      }
      var s2 = sz * k2 * (isNew ? 1.3 : 1);
      if (isNew || isHover) { G.fillStyle = C.hot; G.globalAlpha = Math.max(al, isHover ? 1 : al); }
      else { G.fillStyle = 'rgba(' + C.blk + ',' + Math.min(1, al * (.85 + b.glow * .6)).toFixed(3) + ')'; }
      G.fillRect(-s2 / 2, -s2 / 2, s2, s2);
      G.restore(); G.globalAlpha = 1;
    }
    /* labels */
    var pm = P(R1, -Math.PI / 2), top = P(R2 + 10, -Math.PI / 2);
    if (!stacked) {
      var ly = top[1] - 30;
      gb.beginPath(); gb.moveTo(pm[0], pm[1] - 3); gb.lineTo(pm[0], ly + 6); gb.strokeStyle = C.rail2; gb.lineWidth = 1; gb.setLineDash([1, 3]); gb.stroke(); gb.setLineDash([]);
      gb.beginPath(); gb.arc(pm[0], pm[1], 2, 0, TAU); gb.fillStyle = C.rail; gb.fill();
      var pp = P(R2 + 18, Math.PI / 2 + .62), pn = P(R2 + 16, A_IN + D * .5);
      lMain.style.transform = 'translate(' + pm[0].toFixed(1) + 'px,' + (ly - 8).toFixed(1) + 'px) translate(-50%,-100%)';
      lProof.style.transform = 'translate(' + pp[0].toFixed(1) + 'px,' + (pp[1] + 6).toFixed(1) + 'px) translate(-100%,0)';
      var nw = lNew.offsetWidth || 110, nx = pn[0] + 4 + nw > W - 16 ? pn[0] - nw - 4 : pn[0] + 4;
      lNew.style.transform = 'translate(' + nx.toFixed(1) + 'px,' + (pn[1] + 4).toFixed(1) + 'px)';
    } else {   /* stacked: both labels centred under the front of their rail */
      var fm = P(R1, Math.PI / 2), fp = P(R2, Math.PI / 2);
      lMain.style.transform = 'translate(' + fm[0].toFixed(1) + 'px,' + (fm[1] + 9).toFixed(1) + 'px) translate(-50%,0)';
      lProof.style.transform = 'translate(' + fp[0].toFixed(1) + 'px,' + (fp[1] + 14).toFixed(1) + 'px) translate(-50%,0)';
    }
    labels.style.opacity = (1 - scrollP * 1.6).toFixed(3);
    if (tipBlock && tipBlock.vis) placeTip(tipBlock);
    else if (tipBlock && !tipBlock.vis) hideTip();
  }

  /* ---------- tooltip ---------- */
  function ago(ts) { var s = Math.max(0, Math.round(Date.now() / 1000 - ts)); return s < 60 ? s + ' s ago' : Math.round(s / 60) + ' min ago'; }
  function showTip(b) {
    tipBlock = b;
    var time = new Date(b.ts * 1000).toISOString().slice(11, 19) + ' UTC';      /* UTC everywhere on the page */
    tip.innerHTML = '<b>Block #' + XPL.group(b.n) + '</b>' +
      '<span>' + time + ' · ' + ago(b.ts) + '</span>' +
      '<span>' + b.tx + (b.tx === 1 ? ' transaction' : ' transactions') + '</span>' +
      '<code>' + b.hash.slice(0, 10) + '…' + b.hash.slice(-6) + '</code>' +
      '<em>' + (fine ? 'Click' : 'Tap again') + ' to open in XPScan ↗</em>';
    tip.classList.add('on'); placeTip(b);
  }
  function placeTip(b) {   /* always away from the mark: below/above and left/right of the block, outward */
    var tw = tip.offsetWidth || 190, th = tip.offsetHeight || 100;
    var x = b.px >= cx ? b.px + 16 : b.px - tw - 16, y = b.py >= cy ? b.py + 16 : b.py - th - 16;
    x = Math.max(12, Math.min(W - tw - 12, x)); if (y < 72) y = b.py + 16; if (y + th > H - 8) y = b.py - th - 16;
    if (stacked) {   /* phones/tablets: keep the tip inside the orbit band, never over the headline */
      var cp = document.querySelector('#hero .copy'), lim = cp ? cp.getBoundingClientRect().top - stage.getBoundingClientRect().top - 10 : H;
      if (y + th > lim) y = Math.max(68, b.py - th - 14); if (y + th > lim) y = Math.max(68, lim - th);
    }
    tip.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
  }
  function hideTip() { tipBlock = null; tip.classList.remove('on'); }

  /* ---------- pointer ---------- */
  function pick(x, y) {
    var best = null, bd = 18 * 18;
    for (var i = 0; i < blocks.length; i++) { var b = blocks[i]; if (b.vis < .12) continue; var dx = b.px - x, dy = b.py - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = b; } }
    return best;
  }
  function local(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onMove(e) {
    var p = local(e);
    ptr.x = p.x; ptr.y = p.y; ptr.in = p.y > 0 && p.y < H;
    if (e.pointerType === 'touch') return;
    var h = pick(p.x, p.y);
    var mh = Math.hypot(p.x - cx, p.y - markY) < markS * .5;
    if (mh && !markHover) railPulse = 1;
    markHover = mh; markEl.classList.toggle('hot', mh);
    if (h !== hover) { hover = h; if (h) showTip(h); else hideTip(); }
    stage.style.cursor = h ? 'pointer' : '';
    if (reduce) draw(0, 0, true); else kick && kick();
  }
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerleave', function () { ptr.in = false; hover = null; markHover = false; markEl.classList.remove('hot'); hideTip(); stage.style.cursor = ''; if (reduce) draw(0, 0, true); });
  stage.addEventListener('click', function (e) {
    var p = local(e), b = pick(p.x, p.y) || (fine && tipBlock && tipBlock.vis ? tipBlock : null);   /* fix-1130: a block that drifted from under a still pointer keeps its open tooltip clickable */
    if (!b) { if (tipBlock && e.pointerType !== 'mouse') hideTip(); return; }
    if (!fine && tipBlock !== b) { hover = b; showTip(b); if (reduce) draw(0, 0, true); return; }   /* touch: first tap = tooltip */
    window.open(EXPLORER + b.n, '_blank', 'noopener');
  });

  XPL.on('scroll', function (p) { scrollP = p; if (reduce) draw(0, 0, true); else kick && kick(); });

  palette();
  var kick = null;
  resize();
  kick = XPL.loop(cf, function (dt, t) { draw(dt, t, false); });
  window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  setTimeout(resize, 1400);          /* after the copy's intro rise settles */
  XPL.on('theme', function () { palette(); kick(); if (reduce) draw(0, 0, true); });
  XPL.on('history', function (list) {
    list.forEach(function (b) { addBlock(b, false); });
    var last = list.length ? list[list.length - 1].ts : 0;
    ticks.forEach(function (tk) { if (tk.ts) tk.a = A_IN + D * .5 - psi - (last - tk.ts) * OMEGA; });
    kick(); if (reduce) draw(0, 0, true);
  });
  XPL.on('block', function (b) { addBlock(b, true); kick(); if (reduce) draw(0, 0, true); });
  /* read-only hook for tests / integration: visible blocks in stage coordinates */
  XPL.orbit = { P: function (r, t) { return P(r, t); }, geo: function () { return { cx: cx, cy: cy, R1: R1, R2: R2, rot: rot, k: tiltK, markS: markS, markY: markY, W: W, H: H, stacked: stacked, psi: psi }; }, visible: function () { return blocks.filter(function (b) { return b.vis > .5; }).map(function (b) { return { n: b.n, x: b.px, y: b.py }; }); } };
  root.classList.add('cv-on');
})();
