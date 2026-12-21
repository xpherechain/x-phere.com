/* XPHERE line figures for index.html — built by _src/hairline_build.py */
/* figure: xp-vault */
(function () {
/**
 * Vault: a round vault door lying flat in a square frame, eight bolts thrown
 * out into the frame round its rim and a spoked wheel at its centre. The
 * pointer pushes the wheel round the door's centre: friction bleeds the spin,
 * then a detent spring catches it on the nearest eighth of a turn. Each eighth
 * turned draws one bolt back into the door, the ones nearest the hand first.
 * Let go, and the wheel winds home and the bolts throw again. The slider is
 * the coast: how long the spin takes to bleed away, in seconds.
 *
 * The pattern: push the camera. Friction, then a spring; a hit test on the
 * door's top plane, which never moves; tweens for which bolts are drawn.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, rad, reducedMotion, ringAt, rrect, run, unproj,
  spring, stepS, tset, tval, tdone, tween, disposer, mk, pointer, put, reflect, register, solid,
} = HL;

const HALF = 72, FR = 16, FZ = 8, R = 48, DTOP = 18, BW = 11, BH = 6, THROW = 19, DRAWN = 3.2;
const RW = 27, ZR0 = DTOP + 3, ZR1 = DTOP + 6.5, SP = 38, HUB = 8, HUBZ = DTOP + 11;
const TH0 = 14, STEP = 45, MAXT = 360, PUSH = 4.5, CATCH = 30, NB = 8, LIT = 1;
const BOLT_A = (i) => 22.5 + i * 45;

/** Wraps an angle in degrees to [-180, 180). */
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/** A ring in its own (radial, tangential) frame, turned to angle a (degrees) about the door's centre. */
const turn = (ring, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
/** A stadium bar lying along the radius from r0 to r1, and its crease ring. */
const bar = (r0, r1, w, b) => {
  const r = Math.min(w, r1 - r0) / 2 - 0.05;
  return [rrect(r0, -w / 2, r1, w / 2, r, 5), rrect(r0 + b, -w / 2 + b, r1 - b, w / 2 - b, Math.max(0.1, r - b), 5)];
};
/** Depth toward the viewer of a direction at angle a: the nearest corner is +x +y. */
const depth = (a) => Math.cos(rad(a)) + Math.sin(rad(a));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tau = value;

  const C = Cam(45, 0.5, 1.52);
  fit(C, [[-HALF, -HALF, 0], [HALF, HALF, -12], [HALF, -HALF, 0], [-HALF, HALF, 0], [-HALF, -HALF, HUBZ]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the frame: a square plinth with large rounded corners, and the round opening the door sits in
  const plate = rrect(-HALF, -HALF, HALF, HALF, FR, 9), plateIn = rrect(-HALF + 2.2, -HALF + 2.2, HALF - 2.2, HALF - 2.2, FR - 2.2, 9);
  reflect(svg, g, P, front, plate, 0, 14);
  put(solid(g), prism(P, front, plate, plateIn, 0, FZ));
  mk("path", { d: poly(ringAt(P, circ(R + 3, 64), FZ)), class: "nf lo" }, g);

  // the bolts, back ones painted before the door and front ones after it
  const bolts = [];
  const mkBolt = (i) => bolts.push({ i, a: BOLT_A(i), el: solid(g), tw: tween(1), drawn: NaN });
  for (let i = 0; i < NB; i++) if (depth(BOLT_A(i)) < 0) mkBolt(i);
  // the door: a thick disc, its crease, and the step of its face plate
  const door = circ(R, 64);
  put(solid(g), prism(P, front, door, circ(R - 2, 64), FZ, DTOP));
  mk("path", { d: poly(ringAt(P, circ(R - 11, 56), DTOP)), class: "nf lo" }, g);
  for (let i = 0; i < NB; i++) if (depth(BOLT_A(i)) >= 0) mkBolt(i);

  // the wheel: a rim on four spokes round a hub
  const rimEl = solid(g), hole = circ(RW - 3.6, 48);
  put(rimEl, prism(P, front, circ(RW, 48), circ(RW - 1.2, 48), ZR0, ZR1));
  mk("path", { d: open(ringAt(P, run(hole, (q) => !front(q)), ZR0 + 0.6)), class: "nf lo" }, g);
  mk("path", { d: poly(ringAt(P, hole, ZR1)), class: "" }, g);
  const hubEl = solid(g);
  put(hubEl, prism(P, front, circ(HUB, 32), circ(HUB - 1.4, 32), DTOP, HUBZ));
  const [spRing, spIn] = bar(HUB - 1, SP, 4.6, 0.9);
  const spokes = [0, 1, 2, 3].map(() => ({ el: solid(g), back: null }));

  // the turn: friction while it coasts, then a spring onto the nearest detent
  let th = TH0, om = 0, sp = null, hand = null, prev = null, aim = 0, drawnTh = NaN, shown = -1;
  const detent = () => TH0 + clamp(Math.round((th - TH0) / STEP) * STEP, -MAXT, MAXT);
  const settle = (to) => { om = 0; sp = spring(th); sp.t = to; };
  settle(TH0);

  function drawWheel() {
    if (th === drawnTh) return;
    drawnTh = th;
    spokes.forEach((s, k) => {
      const a = th + k * 90, back = depth(a) < 0;
      put(s.el, prism(P, front, turn(spRing, a), turn(spIn, a), ZR1 - 1.2, ZR1 + 1.4));
      if (back !== s.back) { s.back = back; if (back) hubEl.g.before(s.el.g); else hubEl.g.after(s.el.g); }
    });
  }

  function light() {
    const on = hand !== null;
    rimEl.sil.classList.toggle("hi", on);
    hubEl.sil.classList.toggle("hi", on);
    spokes.forEach((s) => s.el.sil.classList.toggle("hi", on));
    bolts.forEach((b) => b.el.sil.classList.toggle("hi", !on && b.i === LIT));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    if (sp) { moving = stepS(sp, dt); th = sp.x; } else {
      // under reduced motion the coast lands at once, where friction would have left it
      if (reducedMotion()) { th += om * tau; om = 0; } else { th += om * dt; om *= Math.exp(-dt / tau); }
      moving = true;
      if (Math.abs(th - TH0) > MAXT) { th = TH0 + Math.sign(th - TH0) * MAXT; om = 0; }
      if (Math.abs(om) < CATCH) settle(detent());
    }
    drawWheel();
    // eighths turned: that many bolts drawn back, ranked by their distance from the hand
    const n = clamp(Math.round(Math.abs(th - TH0) / STEP), 0, NB);
    const rank = bolts.slice().sort((p, q) => Math.abs(wrap(p.a - aim)) - Math.abs(wrap(q.a - aim)));
    rank.forEach((b, k) => {
      tset(b.tw, k < n ? 0 : 1, now, 0);
      const L = lerp(DRAWN, THROW, tval(b.tw, now));
      if (!tdone(b.tw, now)) moving = true;
      if (L === b.drawn) return;
      b.drawn = L;
      put(b.el, prism(P, front, ...bar(R - 1, R + L, BW, 1.1).map((r) => turn(r, b.a)), FZ, FZ + BH));
    });
    if (hand !== null && n !== shown) { shown = n; read.textContent = `bolts ${NB - n}`; }
    return moving;
  });
  bag.add(B.unregister);

  /** The hand on the door's top: each move pushes the wheel by the angle it swept round the centre. */
  function move(p) {
    const [x, y] = unproj(C, p[0], p[1], DTOP), d = Math.hypot(x, y);
    if (d > R + 4) return off();
    if (d < HUB) return;
    const phi = (Math.atan2(y, x) * 180) / Math.PI;
    // arriving, the hand flicks the nearest spoke past where it landed; after that it carries the wheel
    const from = prev ?? th + Math.round(wrap(phi - th) / 90) * 90, carry = prev !== null;
    const dphi = wrap(phi - from);
    prev = phi;
    if (hand === null) { hand = phi; shown = -1; light(); }
    hand = aim = phi;
    // the hand carries the wheel with it, and what it sweeps also sets it spinning
    if (sp) { sp = null; om = 0; }
    if (carry) th = TH0 + clamp(th + dphi - TH0, -MAXT, MAXT);
    om += dphi * (carry ? PUSH : PUSH + 1 / tau);
    B.wake();
  }
  function off() {
    if (hand === null) return;
    hand = null; prev = null; shown = -1;
    read.textContent = "rest";
    settle(TH0); light();
    B.wake();
  }

  light();
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: off }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { tau = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-vault",
  means: "A vault door: push its wheel round and the bolts draw back one by one; let go and it winds home and locks.",
  rules: [1, 4, 5, 8, 9],
  range: [0.3, 0.7, 1.4],
  tour: [[256, 161], [215, 181], [144, 161], null],
  mount,
});

})();
/* figure: xp-stable */
(function () {
/**
 * Settlement belt: a conveyor bed on two legs carries flat coins left to
 * right through a gate: a tall post either side and a lintel high over the
 * belt, an opening the coins ride through. Past the gate each coin slides off
 * the end and drops onto a settled stack in a low cup, which sinks one coin's
 * thickness as the next lands. The belt runs on its own while it is on
 * screen, indexing one coin per beat: a move on the lift curve, then a dwell,
 * the gate standing between two stops so no coin waits under its lintel. The
 * pointer slows the clock, on a spring, so one coin can be followed; the coin
 * under it takes the bright stroke. At rest the bright is the coin just
 * through the gate. The slider is the rate, in coins per second.
 *
 * The pattern: dilate time. One clock, a spring on its rate, one element per
 * coin, moved in the paint order (never rebuilt) when the belt indexes, and a
 * frame rewritten only when the clock's pose changed, so each dwell holds still.
 */
const {
  Cam, EASE_LIFT, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, place, pointer, put, reducedMotion, register, solid,
} = HL;

const D = 36, R = 10, T = 2.6, W = 28, L = 172, X0 = 14, NB = 4, G = X0 + 50, Z = 20, ZB = 13;
const XS = 190, YS = W / 2, ZT = 12, CO = 14, CI = 12, CH = 6, M = 0.5, SLOW = 0.2, SLOTS = 11, SL = 12;
const PZ = Z + 30, LZ = PZ + 5; // the gate: posts high enough that the lintel, seen from above, falls clear of the coins

/** A fixed pseudo-random share for coin n, so each coin keeps its own small offset from slot to stack. */
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Where coin n is at q slots along its path: growing onto the belt (0 to 1), riding it (to NB), dropping (to NB + 1), then sinking in the stack. */
function pose(q, n) {
  const jx = (hash(n) - 0.5) * 6, jy = (hash(n + 7) - 0.5) * 8, sx = (hash(n + 3) - 0.5) * 1.4, sy = (hash(n + 5) - 0.5) * 1.4;
  if (q <= NB) return { x: X0 + q * D + jx, y: YS + jy, z: Z, r: R * clamp(q, 0, 1) };
  if (q <= NB + 1) {
    const u = q - NB, x = lerp(X0 + NB * D + jx, XS + sx, u), f = clamp((x - L + 2) / (XS + sx - L + 2), 0, 1);
    return { x, y: lerp(YS + jy, YS + sy, u), z: Z - (Z - ZT) * f * f, r: R };
  }
  const z = ZT - (q - NB - 1) * T;
  return z < -T ? null : { x: XS + sx, y: YS + sy, z, r: R };
}

/** A run of points ordered left to right on screen. */
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cps = value, over = null, phi = 20 + M, drawn = NaN, chosen = -2, said = "";

  const C = Cam(45, 0.5, 1.84);
  const d9 = CO * Math.SQRT1_2;
  fit(C, [[0, 0, Z], [L, 0, Z], [0, W, 0], [L, W, 0], [G - 6, -13, LZ], [G + 6, W + 13, LZ], [G + 6, W + 13, 0], [G - 6, -13, 0],
    [XS + d9, YS + d9, 0], [XS + d9, YS - d9, 0], [XS - d9, YS + d9, 0], [XS, YS, ZT + T + 1], [X0, YS, Z + T]], 200, 166);
  const P = proj(C), front = facing(C);
  const at = (cx, cy) => (x, y, z) => P(x + cx, y + cy, z);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // Back to front: the far post, the legs, the bed and its moving slats, the axles on its near side.
  block(G - 5, -10, G + 5, -3, 2.5, 1, 0, PZ);
  for (const x of [30, L - 30]) block(x - 5, 5, x + 5, W - 5, 2.5, 1, 0, ZB);
  const bed = solid(g);
  put(bed, prism(P, front, rrect(0, 0, L, W, W / 2, 14), rrect(2, 2, L - 2, W - 2, W / 2 - 2, 14), ZB, Z));
  const slats = mk("path", { class: "nf lo" }, g);
  for (const x of [X0, L - X0]) place(mk("circle", { r: 1.1, class: "dot off" }, g), P(x, W, (ZB + Z) / 2));

  // One element per coin in flight, kept by the coin from belt to stack. When the belt indexes, the elements move in the paint order: belt, cup far, stack upwards, the drop, cup near.
  const coin = () => { const s = solid(g); s.rim = mk("path", { class: "nf lo" }, s.g); return s; };
  const pool = Array.from({ length: SLOTS }, coin), of = (n) => pool[((n % SLOTS) + SLOTS) % SLOTS];
  const cup = at(XS, YS), outer = circ(CO, 36), inner = circ(CI, 36);
  const cupFar = mk("path", { d: poly(hull(ringAt(cup, outer, 0).concat(ringAt(cup, outer, CH)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(cup, inner, CH)), class: "nf" }, g);
  const iF = LR(ringAt(cup, run(inner, front), CH)), oT = LR(ringAt(cup, run(outer, front), CH)), oB = LR(ringAt(cup, run(outer, front), 0));
  const cupNear = mk("path", { d: poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), class: "fo" }, g);
  mk("path", { d: open(oT), class: "nf lo" }, g);
  mk("path", { d: open(iF), class: "nf" }, g);
  mk("path", { d: open([oT[0], ...oB, oT[oT.length - 1]]), class: "nf sil" }, g);
  // The gate's near post and its lintel come last: they stand in front of the coins passing under.
  block(G - 5, W + 3, G + 5, W + 10, 2.5, 1, 0, PZ);
  block(G - 6, -13, G + 6, W + 13, 3, 1.3, PZ, LZ);

  const RING = circ(R, 28), CREASE = circ(R - 0.7, 28), RIM = circ(R * 0.68, 28);
  const poses = [];
  let base = NaN;
  function drawCoin(s, p) {
    if (!p || p.r < 0.6) { s.sil.setAttribute("d", ""); s.cr.setAttribute("d", ""); s.rim.setAttribute("d", ""); return; }
    const Q = at(p.x, p.y), full = p.r === R, h = T * Math.min(1, p.r / R);
    put(s, prism(Q, front, full ? RING : circ(p.r, 28), full ? CREASE : circ(p.r * 0.92, 28), p.z, p.z + h));
    s.rim.setAttribute("d", poly(ringAt(Q, full ? RIM : circ(p.r * 0.68, 28), p.z + h)));
  }
  function draw(k, e) {
    if (k !== base) {
      base = k; // slot i holds coin k - i
      for (let i = 0; i < NB; i++) cupFar.before(of(k - i).g);
      for (let i = SLOTS - 1; i >= NB; i--) cupNear.before(of(k - i).g);
    }
    for (let i = 0; i < SLOTS; i++) { poses[i] = pose(i + e, k - i); drawCoin(of(k - i), poses[i]); }
    const off = (e * D) % SL, lines = [];
    for (let x = X0 + off; x <= L - X0 + 0.01; x += SL) lines.push(seg(P(x, 4, Z), P(x, W - 4, Z)));
    slats.setAttribute("d", lines.join(""));
  }

  /** The coin under the pointer, read on the plane of the coins' tops: the nearest one riding or dropping, within half a pitch. */
  function pick() {
    if (!over || Math.abs(over[1] - YS) > 22) return -1;
    let best = -1, bd = D / 2;
    for (let i = 0; i <= NB; i++) {
      const p = poses[i];
      if (!p || p.r < R / 2) continue;
      const d = Math.hypot(p.x - over[0], p.y - over[1]);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  /** The bright: the coin picked, or else the one that has just passed under the lintel. */
  function mark() {
    const hit = pick();
    let c = hit;
    if (c < 0) for (let i = 0, bd = Infinity; i < NB; i++) { const p = poses[i], d = p && p.x >= G ? p.x - G : Infinity; if (d < bd) { bd = d; c = i; } }
    const n = c < 0 ? -1 : base - c;
    if (n !== chosen) { pool.forEach((s) => s.sil.classList.toggle("hi", n >= 0 && s === of(n))); chosen = n; }
    const say = hit < 0 ? "rest" : `coin ${base - hit}`;
    if (say !== said) { said = say; read.textContent = say; }
  }

  const rate = spring(1);
  const B = register(stage, (dt) => {
    const still = reducedMotion(), moving = stepS(rate, dt);
    if (!still) phi += dt * cps * rate.x;
    const k = Math.floor(phi), f = phi - k, e = f < M ? EASE_LIFT(f / M) : 1;
    if (k + e !== drawn) { drawn = k + e; draw(k, e); }
    mark();
    return !still || moving;
  });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], Z + T); rate.t = SLOW; B.wake(); },
    leave: () => { over = null; rate.t = 1; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { cps = v; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-stable",
  means: "Coins ride a belt through a settlement gate onto a stack; the pointer slows the belt so one coin can be followed.",
  rules: [4, 5, 6, 7],
  range: [0.5, 1, 1.6],
  tour: [[138, 127], [231, 174], [320, 231], null],
  mount,
});

})();
/* figure: xp-wallet */
(function () {
/**
 * Wallet: an open leather card holder with four credentials standing in its
 * staggered pockets, the ID card at the front, a little raised and bright. The
 * card under the pointer slides up out of its pocket and stands straight; the
 * ones in front lean forward, the ones behind lean back, staggered outwards
 * from it on the 700ms lift curve. The front wall has a thumb notch and a
 * stitch along its rim. The slider is the lift, in world units.
 *
 * Riffle's pattern: tweens, a stagger by distance, and a hit test on static
 * bands along the RESTING top edges, so a card rising cannot flip the choice.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, proj, rad, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, reflect, register,
} = HL;

const N = 4, W = 62, H = 39, CR = 3.5, TK = 1.3, G = 10, FX = 0, STEP = 4;
const REST = -8, BACK = -14, FWD = 6, RAISE = 3, STAG = 45, LMAX = 20;
const X0 = -(N - 1) * FX - 6, X1 = W + 6, Y0 = -10, Y1 = (N - 1) * G + 7;
const WH = 12, SL = 0.45, WR = 10, WT = 3, HX = W / 2, NR = 12, ND = 6;

/** Card i's pocket: its x offset (the back ones sit further left) and its seat height (the back ones sit higher). */
const xs = (i) => -(N - 1 - i) * FX, zb = (i) => (N - 1 - i) * STEP;
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

/** The rim's height at a ring sample: the holder rises toward the back, and the front wall dips in a thumb notch. */
function rimZ(q) {
  const t = (q.u - HX) / NR, z = WH + SL * (Y1 - q.v);
  return q.v > Y1 - WT - 0.6 && Math.abs(t) < 1 ? z - ND * (1 - t * t) ** 1.6 : z;
}
/** Ring samples with points added along the straight runs, so the notch can bend them. */
function dense(pts, closed) {
  const out = [], n = pts.length, m = closed ? n : n - 1;
  for (let k = 0; k < m; k++) {
    const a = pts[k], b = pts[(k + 1) % n], st = Math.max(1, Math.ceil(Math.hypot(b.u - a.u, b.v - a.v) / 1.5));
    for (let j = 0; j < st; j++) out.push({ u: a.u + ((b.u - a.u) * j) / st, v: a.v + ((b.v - a.v) * j) / st });
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
const atRim = (P, pts, dz) => pts.map((q) => P(q.u, q.v, rimZ(q) + dz));

/** The holder, which never moves: `far` is painted before the cards, `near` after them; each entry is [d, class]. */
function wallet(P, front, outer, inner) {
  const far = [
    [poly(hull(ringAt(P, outer, 0).concat(atRim(P, dense(outer, true), 0)))), "sil"],
    [poly(atRim(P, dense(inner, true), 0)), "nf"],
    [open(ringAt(P, run(inner, (q) => !front(q)), 2.5)), "nf lo"],
  ];
  // near half: one opaque piece from the rim's inner edge down to the floor, the stitch just under the rim
  const oF = dense(run(outer, front)), iF = LR(atRim(P, dense(run(inner, front)), 0));
  const oT = LR(atRim(P, oF, 0)), oB = LR(oF.map((q) => P(q.u, q.v, 0))), st = LR(atRim(P, oF, -3.4));
  const near = [
    [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), "fo"],
    [open(oT), "nf lo"],
    [open(iF), "nf"],
    [open(st.slice(2, -2)), "nf dash"],
    [open([oT[0], ...oB, oT[oT.length - 1]]), "nf sil"],
  ];
  return { far, near };
}

/** What each card carries, in its own plane (u across, v up from its foot): [class, path from w]. */
const box = (w, u0, v0, u1, v1, r) => poly(rrect(u0, v0, u1, v1, r, 3).map((q) => w(q.u, q.v)));
function marks(i) {
  if (i === N - 1) return [ // the ID: a chip with its grooves, a photo window, two lines of name
    ["nf", (w) => box(w, 7, 17, 18, 26, 2)],
    ["nf lo", (w) => seg(w(7, 21.5), w(18, 21.5)) + seg(w(12.5, 21.5), w(12.5, 26))],
    ["nf", (w) => box(w, 43, 12, 56, 31, 2)],
    ["nf lo", (w) => poly(circ(3, 20).map((q) => w(49.5 + q.u, 24.5 + q.v))) +
      open(Array.from({ length: 11 }, (_, k) => w(49.5 - 4.6 * Math.cos((Math.PI * k) / 10), 12 + 6 * Math.sin((Math.PI * k) / 10))))],
    ["nf lo", (w) => seg(w(23, 29), w(38, 29)) + seg(w(23, 24.5), w(34, 24.5))],
  ];
  if (i === N - 2) return [["nf lo", (w) => seg(w(0.4, H - 5), w(W - 0.4, H - 5)) + seg(w(0.4, H - 10), w(W - 0.4, H - 10))]]; // a stripe
  if (i === N - 3) return [["nf", (w) => box(w, W / 2 - 7, H - 7.5, W / 2 + 7, H - 3.8, 1.6)]]; // a badge's lanyard slot
  return [["nf lo", (w) => seg(w(6, H - 6), w(W - 6, H - 6))]]; // a plain card's header rule
}

/** Card i leaning th degrees (negative leans back) and lifted by `lift`: face and back in screen space. */
function pose(P, i, th, lift) {
  const s = Math.sin(rad(th)), c = Math.cos(rad(th)), x0 = xs(i), y0 = i * G, z0 = zb(i) + lift;
  return {
    w: (u, v) => P(x0 + u, y0 + v * s, z0 + v * c),
    wb: (u, v) => P(x0 + u, y0 + v * s - TK * c, z0 + v * c + TK * s),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = clamp(value, 0, LMAX);

  // The camera is fitted to the holder with the back and the front card at the slider's highest lift.
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[X0, Y0, 0], [X1, Y1, -8], [X1, Y0, 0], [X0, Y1, 0], [xs(0), -6, zb(0) + H + LMAX], [W, Y1 - 7, H + LMAX]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = rrect(X0, Y0, X1, Y1, WR, 6), inner = rrect(X0 + WT, Y0 + WT, X1 - WT, Y1 - WT, WR - WT, 6);
  const paths = wallet(P, front, outer, inner);
  const shape = rrect(0, 0, W, H, CR, 4);

  const g = mk("g", {}, svg);
  reflect(svg, g, P, front, outer, 0, 14);
  for (const [d, cls] of paths.far) mk("path", { d, class: cls }, g);

  const cards = [];
  for (let i = 0; i < N; i++) {
    const grp = mk("g", {}, g);
    const back = mk("path", { class: "lo" }, grp), face = mk("path", { class: "sil" }, grp);
    const feats = marks(i).map(([cls, fn]) => ({ el: mk("path", { class: cls }, grp), fn }));
    const top = i === N - 1;
    cards.push({ back, face, feats, a: tween(REST), z: tween(top ? RAISE : 0), last: "" });
    face.classList.toggle("hi", top);
  }

  for (const [d, cls] of paths.near) mk("path", { d, class: cls }, g);

  // hit bands: oblique strips along the RESTING top edges. They never move, and nothing draws them.
  const tip = (i) => P(xs(i) + W / 2, i * G + H * Math.sin(rad(REST)), zb(i) + H * Math.cos(rad(REST)));
  const c0 = tip(0), c1 = tip(1), d = [c1[0] - c0[0], c1[1] - c0[1]];
  const px0 = P(0, 0, 0), px1 = P(1, 0, 0), ex = [px1[0] - px0[0], px1[1] - px0[1]];
  const HALF = W / 2 + 4, det = d[0] * ex[1] - d[1] * ex[0];

  /** The card whose band holds the point; the ID's band runs on down its face. -1 outside. */
  function hit([x, y]) {
    const qx = x - c0[0], qy = y - c0[1];
    const s = (qx * ex[1] - qy * ex[0]) / det, r = (d[0] * qy - d[1] * qx) / det;
    if (Math.abs(r) > HALF || s < -0.6 || s > N + 1.2) return -1;
    return clamp(Math.round(s), 0, N - 1);
  }

  function draw(i, th, z) {
    const cd = cards[i], key = th.toFixed(3) + "," + z.toFixed(3);
    if (key === cd.last) return;
    cd.last = key;
    const { w, wb } = pose(P, i, th, z);
    cd.back.setAttribute("d", poly(shape.map((q) => wb(q.u, q.v))));
    cd.face.setAttribute("d", poly(shape.map((q) => w(q.u, q.v))));
    for (const f of cd.feats) f.el.setAttribute("d", f.fn(w));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cards.forEach((cd, i) => { draw(i, tval(cd.a, now), tval(cd.z, now)); if (!tdone(cd.a, now) || !tdone(cd.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  let act = -1;
  const caption = (a) => (a < 0 ? "rest" : a === N - 1 ? "id" : "card " + (N - a));
  /** Pulls card a (-1 puts them all back). The stagger spreads out from the card pulled, or the one let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((cd, i) => {
      const delay = Math.abs(i - from) * STAG;
      const th = a < 0 ? REST : i < a ? BACK : i > a ? FWD : 0;
      const z = a < 0 ? (i === N - 1 ? RAISE : 0) : i === a ? lift : 0;
      tset(cd.a, th, now, delay); tset(cd.z, z, now, delay);
      cd.face.classList.toggle("hi", a < 0 ? i === N - 1 : i === a);
    });
    read.textContent = caption(a);
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      lift = clamp(v, 0, LMAX);
      if (act >= 0) { tset(cards[act].z, lift, performance.now(), 0); B.wake(); }
    },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-wallet",
  means: "A card wallet: the credential under the pointer slides up out of its pocket, and the others part around it.",
  rules: [1, 2, 5, 10],
  range: [8, 14, 20],
  tour: [[180, 168], [215, 124], [252, 114], null],
  mount,
});

})();
/* figure: xp-stake2 */
(function () {
/**
 * Vault column: a squat rounded strongbox pillar on a low foot, one round dial
 * on its face, and a coin slot in its top. Two coins: one already edge-on and
 * half into the slot, one waiting above it. The pointer's height down the
 * column is how many it draws in: high on the column the entering coin drops
 * in and the waiting one sinks toward the slot; low, both go in. Leave, and
 * they rise back to rest. The slider is the stagger, in ms.
 *
 * The pattern: scrub and pick, on the discrete clock. One tween per coin along
 * a fixed track; a hit test on bands down the column's rest pose.
 */
const {
  Cam, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, run, facing, unproj,
  tset, tval, tdone, tween, disposer, mk, pointer, put, reflect, register, solid,
} = HL;

const FW = 33, FH = 6, BW = 28, TZ = 86, R = 17, TK = 2.6, NC = 2, M = 36;
const SLX = R + 2, SLY = 2.6, SAG = 0.35, DZ = 50, DR = 11;
// the track a coin rides, by queue place s: [s, height over the slot, tilt°, dx, dy, yaw°]; below 0 is inside the column
const TRACK = [
  [-1, -R - 3, 90, 0, 0, 0],
  [0, -3, 90, 0, 0, 0],
  [1, 36, 14, 2, -2, 8],
];
const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The track's pose at place s, piecewise linear between its rows. */
function at(s) {
  const k = Math.max(0, Math.min(TRACK.length - 2, Math.floor(s + 1)));
  const a = TRACK[k], b = TRACK[k + 1], f = Math.max(0, Math.min(1, s - a[0]));
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], f));
}

/** A coin at place s: its normal, per sample the outward direction in its plane, and ring(r, off), a circle of it lifted off along the normal. */
function coin(s) {
  const [z, th, dx, dy, yw] = at(s), t = rad(th), y = rad(yw), c = [dx, dy, TZ + z];
  const e1 = [Math.cos(y), Math.sin(y), 0], h = [-Math.sin(y), Math.cos(y), 0];
  const n = [h[0] * Math.sin(t), h[1] * Math.sin(t), Math.cos(t)];
  const e2 = [h[0] * Math.cos(t), h[1] * Math.cos(t), -Math.sin(t)];
  const dirs = [];
  for (let i = 0; i < M; i++) { const p = (i / M) * Math.PI * 2; dirs.push(add(add([0, 0, 0], e1, Math.cos(p)), e2, Math.sin(p))); }
  const ring = (r, off) => dirs.map((d) => add(add(c, d, r), n, off));
  return { n, dirs, ring };
}

/** Keeps the part of a closed world polygon above the slot's plane. */
function above(pts) {
  const out = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], ia = a[2] >= TZ, ib = b[2] >= TZ;
    if (ia) out.push(a);
    if (ia !== ib) { const f = (TZ - a[2]) / (b[2] - a[2]); out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), TZ]); }
  });
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 1.75);
  const pts = [[-FW, -FW, 0], [FW, FW, -12], [FW, -FW, 0], [-FW, FW, 0], [-BW, -BW, TZ]];
  for (let s = 0; s < NC; s++) for (const p of coin(s).ring(R, 0)) pts.push(p);
  fit(C, pts, 200, 163);
  const P = proj(C), front = facing(C), Q = (p) => P(p[0], p[1], p[2]);
  // the direction toward the viewer: two heights under one screen point
  const g0 = unproj(C, 200, 160, 0), g1 = unproj(C, 200, 160, 10);
  const V = [g1[0] - g0[0], g1[1] - g0[1], 10], vl = Math.hypot(...V);
  V.forEach((v, j) => { V[j] = v / vl; });

  const g = mk("g", {}, svg);
  const [foot, footIn] = rings(-FW, -FW, FW, FW, 13, 1.6);
  reflect(svg, g, P, front, foot, 0, 12);
  put(solid(g), prism(P, front, foot, footIn, 0, FH));
  put(solid(g), prism(P, front, ...rings(-BW, -BW, BW, BW, 12, 1.6), FH, TZ));

  // one round dial on the column's face, and its hub
  const onFace = (r, n, cz) => { const q = []; for (let i = 0; i < n; i++) { const p = (i / n) * Math.PI * 2; q.push(P(r * Math.cos(p), BW, cz + r * Math.sin(p))); } return q; };
  mk("path", { d: poly(onFace(DR, 40, DZ)), class: "nf" }, g);
  mk("path", { d: poly(onFace(2.2, 14, DZ)), class: "nf lo" }, g);

  // the slot sunk in the top
  const slot = rings(-SLX, -SLY, SLX, SLY, SLY - 0.05, 1)[0];
  const slotEl = mk("path", { d: poly(ringAt(P, slot, TZ)), class: "nf" }, g);
  mk("path", { d: open(ringAt(P, run(slot, (q) => !front(q)), TZ - 2.2)), class: "nf lo" }, g);

  // the coins, lowest painted first: the one above is nearer the eye
  const coins = [];
  for (let i = 0; i < NC; i++) coins.push({ el: solid(g), tw: tween(i), drawn: NaN });

  function draw(cn, s) {
    if (s === cn.drawn) return;
    cn.drawn = s;
    const k = coin(s), side = dot(k.n, V) >= 0 ? 1 : -1;
    const faces = above(k.ring(R, TK / 2)).concat(above(k.ring(R, -TK / 2)));
    cn.el.sil.setAttribute("d", faces.length > 2 ? poly(hull(faces.map(Q))) : "M0 0");
    // the crease: the near face's inset edge, where the rim turns toward the eye
    const inset = k.ring(R - 1.3, (side * TK) / 2), back = k.dirs.findIndex((d) => dot(d, V) <= 0);
    const order = inset.map((p, i) => [p, k.dirs[i]]);
    const lap = back < 0 ? order : order.slice(back).concat(order.slice(0, back));
    const arc = lap.filter(([p, d]) => dot(d, V) > 0 && p[2] >= TZ).map(([p]) => Q(p));
    // and the raised rim of its face, a coin's one mark
    const face = k.ring(R - 4, (side * TK) / 2), low = face.findIndex((p) => p[2] < TZ);
    const kept = low < 0 ? [] : face.slice(low).concat(face.slice(0, low)).filter((p) => p[2] >= TZ).map(Q);
    const rim = low < 0 ? poly(face.map(Q)) : kept.length > 1 ? open(kept) : "";
    cn.el.cr.setAttribute("d", (arc.length > 1 ? open(arc) : "M0 0") + rim);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    coins.forEach((cn) => { draw(cn, Math.max(-1, tval(cn.tw, now))); if (!tdone(cn.tw, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // hit bands down the column's RESTING height: the lower the hand, the more coins it draws in. Nothing in them moves.
  const cut = [TZ * 0.55].map((z) => P(BW, BW, z)[1]), cy = at(NC - 1);
  const xs = [P(-FW, FW, 0)[0], P(FW, -FW, 0)[0]], xl = Math.min(...xs) - 10, xr = Math.max(...xs) + 10;
  const yTop = P(cy[2], cy[3], TZ + cy[0])[1] - R, yBot = P(FW, FW, 0)[1] + 4;
  const hit = ([x, y]) => (x < xl || x > xr || y < yTop || y > yBot ? 0 : 1 + cut.filter((c) => y > c).length);

  let drawn = 0;
  const light = () => {
    coins[0].el.sil.classList.toggle("hi", drawn === 0);
    slotEl.classList.toggle("hi", drawn > 0);
  };
  /**
   * Draws the lowest n coins into the slot; the rest keep their places. Sinking, the stagger spreads up from
   * the hand, which is below every coin; rising, it spreads down from the top, so a coin never passes another.
   */
  function setDrawn(n) {
    if (n === drawn) return;
    const now = performance.now(), lo = Math.min(n, drawn), hi = Math.max(n, drawn) - 1;
    coins.forEach((cn, i) => tset(cn.tw, i < n ? -1 : i - SAG * n, now, Math.max(0, n > drawn ? i - lo : hi - i) * stag));
    drawn = n;
    read.textContent = n ? `coin ${n}` : "rest";
    light();
    B.wake();
  }

  light();
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => setDrawn(hit(p)), leave: () => setDrawn(0) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-stake2",
  means: "A vault column with two coins over its slot: bring the hand down it and the coins tip in, one after the other.",
  rules: [1, 2, 4, 5, 8],
  range: [0, 45, 80],
  tour: [[200, 150], [200, 240], null],
  mount,
});

})();
/* figure: xp-cart */
(function () {
/**
 * xp-cart: two mine carts on a short stretch of rails, coming out of a plain
 * round-arched tunnel portal. Each cart is a tub that flares from its foot to
 * a rim, on four little wheels, heaped with a few big rounded lumps of ore.
 * The cart under the pointer rolls out along the rails and its load jolts up
 * and settles; the other rolls less, after it. At rest the first cart has just
 * cleared the portal, and its top lump is the one bright mark. The slider is
 * how far the picked cart rolls.
 *
 * The pattern: one of many (Riffle). Tweens, a stagger by distance, and a hit
 * test against each cart's rest centre, so a cart rolling away from the
 * pointer cannot flip the choice. The track runs along +y, the other diagonal.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, proj, ringAt, rings, prism, rrect, run,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 2, L = 26, TW = 12, FW = 8.5, Z0 = 8, Z1 = 21, GA = 10, WR = 3.6, RT = 4.5, J = 4.5, STEP = 45;
const Y0 = [9, 52], YE = 106, FALL = [1, 0.36];
const A = 21, AI = 15.5, ZS = 16, FD = 7;
/** Ore per cart, in the tub's own coordinates: [cx, cy, w, d, z0, h]. The top lump, the one that can be bright, is last. */
const ORE = [
  [[-3.5, 7.5, 12, 11, 18, 7], [3.5, 18, 12, 11, 17.5, 6.5], [-1, 13, 11, 10, 21.5, 6.5]],
  [[-3, 8, 13, 12, 17.5, 7], [3, 17.5, 13, 12, 18.5, 7]],
];
/** A run of points ordered left to right on screen. */
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());
/** Twice the signed area of a screen polygon: its winding. */
const wind = (q) => q.reduce((s, p, k) => { const n = q[(k + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);

/** A lump of ore, a rounded pebble: a small foot, a full belly a third of the way up, a small top. */
function lump([cx, cy, w, d, z0, h]) {
  const rr = (i) => rrect(cx - w / 2 + i, cy - d / 2 + i, cx + w / 2 - i, cy + d / 2 - i, Math.min(w, d) / 2 - i - 0.2, 6);
  return { foot: rr(2.2), belly: rr(0), top: rr(2.6), inner: rr(3.6), z0, zb: z0 + h * 0.38, z1: z0 + h };
}

/** A tombstone outline in the portal's own plane, (x, z): two legs of half-width r and a round top springing at ZS. */
function stone(r) {
  const pts = [[-r, 0]];
  for (let k = 0; k <= 16; k++) { const t = Math.PI * (1 - k / 16); pts.push([r * Math.cos(t), ZS + r * Math.sin(t)]); }
  pts.push([r, 0]);
  return pts;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let D = value;

  // Fitted to the portal and the farthest roll, with a load at the top of its jolt.
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-A, 0, 0], [A, FD, 0], [-A, 0, ZS + A], [A, 0, ZS + A], [-16, YE, 0], [16, YE, 0], [-TW, Y0[0] + 8, 29 + J * 1.4], [TW, Y0[1] + L + 20, Z1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rail = (y0, y1) => { for (const x of [-GA, GA]) { const [o, i] = rings(x - 1.2, y0, x + 1.2, y1, 1, 0.5); put(solid(g), prism(P, front, o, i, 2, RT)); } };

  // Seen through the portal: the far end of its passage and the rails running in. Painted first; the portal hides the rest.
  const face = (pts, y) => pts.map(([x, z]) => P(x, y, z));
  mk("path", { d: open(face(stone(AI), 0)), class: "nf lo" }, g);
  rail(-3, FD + 1);
  // The portal: one solid, its outline with the opening cut through its front face, and the front face's edge as the crease.
  const out = fillet(stone(A), stone(A).map((_, k) => (k === 0 || k === 18 ? 1.5 : 0.01)), 2);
  const sil = hull(face(out, 0).concat(face(out, FD)));
  let hole = face(stone(AI), FD);
  if (Math.sign(wind(hole)) === Math.sign(wind(sil))) hole = hole.reverse();
  // the front edge runs from where the arch's tangent lines up with the passage (the silhouette's turn) to the near foot
  const ey = [P(0, 1, 0)[0] - P(0, 0, 0)[0], P(0, 1, 0)[1] - P(0, 0, 0)[1]];
  const tan = (t) => { const a = P(-Math.sin(t), FD, ZS + Math.cos(t)), b = P(0, FD, ZS); return (a[0] - b[0]) * ey[1] - (a[1] - b[1]) * ey[0]; };
  let ts = Math.PI;
  for (let k = 1; k < 64; k++) { const t = Math.PI * (1 - k / 64); if (Math.sign(tan(t)) !== Math.sign(tan(Math.PI - 0.001))) { ts = t; break; } }
  const edge = [];
  for (let k = 0; k <= 12; k++) { const t = ts * (1 - k / 12); edge.push(P((A - 0.6) * Math.cos(t), FD, ZS + (A - 0.6) * Math.sin(t))); }
  edge.push(P(A - 0.6, FD, 0));
  put(solid(g), { sil: poly(sil) + poly(hole), crease: open(edge) });
  // Sleepers, then the rails on them, out in front of the portal.
  for (let y = FD + 6; y < YE; y += 22) { const [o, i] = rings(-16, y - 2.6, 16, y + 2.6, 1.3, 0.7); put(solid(g), prism(P, front, o, i, 0, 2)); }
  rail(FD + 1, YE - 2);

  // The tub, in its own coordinates: a foot, a flared top and its rim's inner edge.
  const foot = rrect(-FW, 3, FW, L - 3, 3, 6), top = rrect(-TW, 0, TW, L, 4.5, 6), inner = rrect(-TW + 1.6, 1.6, TW - 1.6, L - 1.6, 2.9, 6);
  const fR = run(foot, front), tR = run(top, front), iR = run(inner, front), wheel = rrect(-WR, -WR, WR, WR, WR, 4);

  const carts = Y0.map((y0, n) => {
    const grp = mk("g", {}, g), wh = (x) => [5.5, L - 5.5].map((y) => ({ x, y, s: solid(grp) }));
    const far = wh(-GA), body = mk("path", { class: "sil" }, grp), rim = mk("path", { class: "nf" }, grp);
    const ore = ORE[n].map(lump);
    ore.forEach((o) => { o.s = solid(grp); });
    const fo = mk("path", { class: "fo" }, grp), oT = mk("path", { class: "nf lo" }, grp), iF = mk("path", { class: "nf" }, grp);
    const sil = mk("path", { class: "nf sil" }, grp);
    return { y0, grp, far, near: wh(GA), body, rim, ore, fo, oT, iF, sil, pos: tween(0), from: 0, to: 0, j0: 0, lift: 0, drawn: "" };
  });

  /** A wheel standing in the y-z plane on its rail: the hull of its two faces. */
  function drawWheel(w, Pc) {
    const ring = (x) => wheel.map((q) => Pc(x, w.y + q.u, RT + WR + q.v));
    put(w.s, { sil: poly(hull(ring(w.x - 1).concat(ring(w.x + 1)))), crease: "" });
  }

  function drawCart(c, dy, lift) {
    const key = dy.toFixed(2) + "," + lift.toFixed(2);
    if (key === c.drawn) return;
    c.drawn = key;
    const Pc = (x, y, z) => P(x, y + c.y0 + dy, z);
    c.far.forEach((w) => drawWheel(w, Pc));
    c.body.setAttribute("d", poly(hull(ringAt(Pc, foot, Z0).concat(ringAt(Pc, top, Z1)))));
    c.rim.setAttribute("d", poly(ringAt(Pc, inner, Z1)));
    c.ore.forEach((o, k) => {
      const up = lift * (k === c.ore.length - 1 ? 1.4 : 1), Po = (x, y, z) => P(x, y + c.y0 + dy, z + up);
      put(o.s, { sil: poly(hull(ringAt(Po, o.foot, o.z0).concat(ringAt(Po, o.belly, o.zb), ringAt(Po, o.top, o.z1)))), crease: open(ringAt(Po, run(o.inner, front), o.z1)) });
    });
    const i = LR(ringAt(Pc, iR, Z1)), t = LR(ringAt(Pc, tR, Z1)), b = LR(ringAt(Pc, fR, Z0));
    c.fo.setAttribute("d", poly([...i, t[t.length - 1], ...b.slice().reverse(), t[0]]));
    c.oT.setAttribute("d", open(t));
    c.iF.setAttribute("d", open(i));
    c.sil.setAttribute("d", open([t[0], ...b, t[t.length - 1]]));
    c.near.forEach((w) => drawWheel(w, Pc));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of carts) {
      const dy = tval(c.pos, now), span = c.to - c.from;
      const p = Math.abs(span) > 0.01 ? clamp((dy - c.from) / span, 0, 1) : 1;
      c.lift = c.j0 * (1 - p) + J * clamp(Math.abs(span) / 12, 0, 1) * Math.sin(Math.PI * p);
      drawCart(c, dy, c.lift);
      if (!tdone(c.pos, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // Hit test: the cart whose REST centre is nearest the pointer, within a reach. Rolling never moves a centre.
  const centre = Y0.map((y0) => P(0, y0 + L / 2, 16));
  function hit([x, y]) {
    let best = -1, bd = 40;
    centre.forEach((c, i) => { const d = Math.hypot(x - c[0], y - c[1]); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  let act = -1, lit = null;
  function mark(c) {
    if (lit) [lit.body, lit.sil, lit.ore[lit.ore.length - 1].s.sil].forEach((el) => el.classList.remove("hi"));
    lit = c;
    const els = act < 0 ? [c.ore[c.ore.length - 1].s.sil] : [c.body, c.sil, c.ore[c.ore.length - 1].s.sil];
    els.forEach((el) => el.classList.add("hi"));
  }
  /** Rolls cart a out (-1 rolls them all back). The stagger spreads out from the cart picked, or the one let go. */
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    carts.forEach((c, i) => {
      const to = a < 0 ? 0 : D * FALL[Math.abs(i - a)];
      if (to !== c.to) { c.j0 = c.lift; c.from = tval(c.pos, now); c.to = to; }
      tset(c.pos, to, now, Math.abs(i - from) * STEP);
    });
    mark(carts[a < 0 ? 0 : a]);
    read.textContent = a < 0 ? "rest" : `cart ${a + 1}`;
    B.wake();
  }
  mark(carts[0]);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { D = v; if (act >= 0) setActive(act, true); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-cart",
  means: "Two ore carts on rails out of a mine tunnel: the cart under the pointer rolls out, its load jolting; the other rolls less.",
  rules: [1, 2, 4, 5, 6],
  range: [6, 13, 20],
  tour: [[249, 136], [175, 173], null],
  mount,
});

})();
/* figure: xp-council */
(function () {
/**
 * Council: a hemicycle. Twelve seats on two smooth stepped tiers, five in
 * front and seven behind, the back tier a step higher, all turned to face a
 * lectern at the centre of the arc. The pointer picks a seat by its angle
 * round the lectern; it stands up and takes the bright stroke, the seats beside
 * it and at its angle on the other tier rise less, staggered outwards on the
 * 700ms lift curve. At rest the fan sits in a gentle swell, and one seat in the
 * back row stands bright. The slider is the spread, in seats.
 *
 * The pattern: discrete items on stepped ground. Tweens, a stagger by distance
 * in (angle, tier), and a hit test on the seats' rest poses, then on each
 * tier's own rest top.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, put, ringAt, rrect, run, solid, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const BACK = -0.75 * Math.PI, SPAN = Math.PI * 0.95, A0 = BACK - SPAN / 2, A1 = BACK + SPAN / 2;
// Two tiers, front to back: inner and outer radius, top height, seats.
const TIERS = [[35, 54, 5, 5], [54, 73, 14, 7]];
const W = 17, D = 9, CR = 3.4, CB = 1.3, RISE = 21, STEP = 42, MARK = 9, RM = 54, PITCH = 27;

/** A ring sample: a point and its outward normal at angle t. */
const smp = (cx, cy, R, t, s) => ({ u: cx + R * Math.cos(t), v: cy + R * Math.sin(t), nu: s * Math.cos(t), nv: s * Math.sin(t) });
/** n + 1 samples of an arc about (cx, cy), from angle t0 to t1; s = -1 turns the normals inward (a concave edge). */
function arc(out, cx, cy, R, t0, t1, n, s = 1) {
  for (let k = 0; k <= n; k++) out.push(smp(cx, cy, R, t0 + ((t1 - t0) * k) / n, s));
}

/** A tier's footprint: a curved band from r0 to r1 between angles a0 and a1, its four corners rounded by rc. Many steps round the arc (rule 09). */
function band(r0, r1, a0, a1, rc) {
  const out = [], qo = rc / (r1 - rc), qi = rc / (r0 + rc), n = Math.round(r1 * 0.5);
  const co = (a) => [(r1 - rc) * Math.cos(a), (r1 - rc) * Math.sin(a)], ci = (a) => [(r0 + rc) * Math.cos(a), (r0 + rc) * Math.sin(a)];
  arc(out, 0, 0, r1, a0 + qo, a1 - qo, n);
  arc(out, ...co(a1 - qo), rc, a1 - qo, a1 + Math.PI / 2, 4);
  arc(out, ...ci(a1 - qi), rc, a1 + Math.PI / 2, a1 - qi + Math.PI, 4);
  for (let k = 0; k <= n; k++) { const t = a1 - qi - ((a1 - a0 - 2 * qi) * k) / n; out.push(smp(0, 0, r0, t, -1)); }
  arc(out, ...ci(a0 + qi), rc, a0 + qi + Math.PI, a0 + 1.5 * Math.PI, 4);
  arc(out, ...co(a0 + qo), rc, a0 - Math.PI / 2, a0 + qo, 4);
  return out;
}

/** A ring turned by th about the origin and carried out to radius rr, its normals turned with it. */
function turn(ring, th, rr) {
  const c = Math.cos(th), s = Math.sin(th);
  return ring.map((q) => ({ ...q, u: rr * c + q.u * c - q.v * s, v: rr * s + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}

/** Screen distance from point p to the segment a–b. */
function segD(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** The share of the rise at distance d (in seats): 1 at the seat, a cosine down to 0 at the spread. */
const share = (d, s) => (d >= s ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / s));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spread = value, act = -1;

  const C = Cam(45, 0.5, 2.15);
  const ext = [];
  for (let k = 0; k <= 12; k++) { const t = A0 + (SPAN * k) / 12; ext.push([73 * Math.cos(t), 73 * Math.sin(t), 0], [65 * Math.cos(t), 65 * Math.sin(t), 14 + 10 + RISE]); }
  ext.push([10, 10, 0], [-10, -10, 0]);
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // Seats, numbered front tier first, left to right; each turned to face the lectern.
  const seats = [];
  const [sr, si] = [rrect(-D / 2, -W / 2, D / 2, W / 2, CR, 4), rrect(-D / 2 + CB, -W / 2 + CB, D / 2 - CB, W / 2 - CB, CR - CB, 4)];
  TIERS.forEach(([r0, r1, z, n], t) => {
    const rm = (r0 + r1) / 2 + 1;
    for (let j = 0; j < n; j++) {
      const th = A0 + ((j + 0.5) * SPAN) / n, i = seats.length;
      // the wave: a slow swell across the fan, shifted a little on each tier; one seat standing
      const h0 = 8 + 1.6 * Math.cos(1.8 * (th - BACK) - 0.9 * t + 0.6);
      seats.push({ i, t, j, th, z, rm, h0, rest: i === MARK ? 18 : h0, want: 0, cx: rm * Math.cos(th), cy: rm * Math.sin(th),
        ring: turn(sr, th, rm), inner: turn(si, th, rm), drawn: NaN });
    }
  });
  for (const s of seats) { s.want = s.rest; s.tw = tween(s.rest); }

  // Paint back to front: the back tier, then its seats far to near round the arc; then the next tier down; the rostrum last (rule 06).
  for (let t = TIERS.length - 1; t >= 0; t--) {
    const [r0, r1, z] = TIERS[t], b = 1.6;
    const ring = band(r0, r1, A0, A1, 4), inner = band(r0 + b, r1 - b, A0 + b / r0, A1 - b / r0, 4 - b);
    put(solid(g), {
      sil: poly(ringAt(P, run(ring, (q) => !front(q)), z).concat(ringAt(P, run(ring, front), 0))),
      crease: open(ringAt(P, run(inner, front), z)),
    });
    seats.filter((s) => s.t === t).sort((a, b2) => a.cx + a.cy - (b2.cx + b2.cy)).forEach((s) => { s.el = solid(g); });
  }
  // the lectern: one solid, a foot widening to a desk that slopes down towards the speaker, turned to the seats
  const foot = turn(rrect(-4.5, -6, 4.5, 6, 3, 4), BACK, 0), top = turn(rrect(-6.5, -10, 6.5, 10, 3.2, 4), BACK, 0);
  const desk = turn(rrect(-5, -8.5, 5, 8.5, 2, 4), BACK, 0);
  const tilt = (ring, z) => ring.map((q) => P(q.u, q.v, z + 0.4 * (q.u * Math.cos(BACK) + q.v * Math.sin(BACK))));
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 0).concat(tilt(top, 17)))), crease: open(tilt(run(desk, front), 17)) });

  function draw(s, now) {
    const h = tval(s.tw, now);
    if (h === s.drawn) return;
    s.drawn = h;
    put(s.el, prism(P, front, s.ring, s.inner, s.z, s.z + h));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of seats) { draw(s, now); if (!tdone(s.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** Distance between two seats, in seats: along the arc at the mean seat spacing, and a tier counts as one and a half. */
  const dist = (s, a) => Math.hypot((Math.abs(s.th - a.th) * RM) / PITCH, 1.5 * Math.abs(s.t - a.t));

  /** The seat under the point: a seat's rest pose first (the chosen one's target), then each tier's own top, by angle. */
  function hit(p) {
    let best = -1, bd = 9;
    for (const s of seats) {
      const d = segD(p, P(s.cx, s.cy, s.z), P(s.cx, s.cy, s.z + Math.max(s.rest, s.i === act ? s.want : 0)));
      if (d < bd) { bd = d; best = s.i; }
    }
    if (best >= 0) return best;
    let tier = -1, score = 1.25, th = 0;
    TIERS.forEach(([r0, r1, z], t) => {
      const [x, y] = unproj(C, p[0], p[1], z), r = Math.hypot(x, y), a = Math.atan2(y, x);
      const da = Math.atan2(Math.sin(a - BACK), Math.cos(a - BACK)), sc = Math.abs(r - (r0 + r1) / 2) / ((r1 - r0) / 2);
      if (Math.abs(da) < SPAN / 2 + 0.04 && sc < score) { score = sc; tier = t; th = BACK + da; }
    });
    if (tier < 0) return -1;
    const n = TIERS[tier][3], j = Math.max(0, Math.min(n - 1, Math.floor(((th - A0) / SPAN) * n)));
    return seats.find((s) => s.t === tier && s.j === j).i;
  }

  /** Stands seat a up and lifts its neighbours less, staggered outwards from it; -1 settles the fan back into its wave. */
  function apply(a) {
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const s of seats) {
      s.want = a < 0 ? s.rest : s.h0 + RISE * share(dist(s, seats[a]), spread);
      tset(s.tw, s.want, now, from < 0 ? 0 : dist(s, seats[from]) * STEP);
      s.el.sil.classList.toggle("hi", a < 0 ? s.i === MARK : s.i === a);
    }
    read.textContent = a < 0 ? "rest" : `seat ${a + 1}`;
    B.wake();
  }
  const pick = (a) => { if (a !== act) apply(a); };
  apply(-1);

  bag.add(pointer(stage, { move: (p) => pick(hit(p)), leave: () => pick(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { spread = v; if (act >= 0) apply(act); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-council",
  means: "Twelve seats in two stepped tiers round one lectern: the seat under the pointer stands, and those near it rise less.",
  rules: [1, 2, 5, 6, 9],
  range: [1.3, 2.3, 3.5],
  tour: [[145, 175], [257, 135], [291, 197], null],
  mount,
});

})();
/* figure: ic-dual */
(function () {
/**
 * ic-dual: two chain links of round wire. The main link lies flat; the proof
 * link stands up through its eye, leaning back a little, and the flat link's
 * end passes through the standing one's eye. The pointer takes hold of a link
 * and pulls it away from the other until the wires meet: the interlock shows.
 * Let go and it slides back and re-seats. The slider is the pull, in units.
 *
 * Drawn as wire: a round wire projects to its centreline swept by a disc, so
 * each outline is the projected centreline offset by the wire's screen radius.
 * Honest order: the flat link is cut by the standing link's plane into a far
 * half, painted before it, and a near half, painted after it.
 */
const { Cam, fit, mk, open, poly, proj, rad, tset, tval, tdone, tween, disposer, pointer, register } = HL;

const S = 3.6, L = 34, RHO = 19, WR = 5.6, D0 = 28, LEAN = 14, PHI = 8, Q = 10;
const H = L - RHO, CC = L - D0 / 2;

/** Half a link's centreline, in its own (u along the chain, w across): from u = +L round the side s to u = -L. */
const half = (s) => {
  const out = [];
  for (let i = 0; i <= Q; i++) { const a = rad((i / Q) * 90); out.push([H + RHO * Math.cos(a), s * RHO * Math.sin(a)]); }
  for (let i = 0; i <= Q; i++) { const a = rad(90 + (i / Q) * 90); out.push([-H + RHO * Math.cos(a), s * RHO * Math.sin(a)]); }
  return out;
};
const add = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

/** A wire's two outlines: screen points offset by the radius r on either side of their tangent. */
function wire(pts, r, closed) {
  const n = pts.length, A = [], B = [];
  for (let i = 0; i < n; i++) {
    const p = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], q = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1;
    A.push([pts[i][0] - (ty / l) * r, pts[i][1] + (tx / l) * r]);
    B.push([pts[i][0] + (ty / l) * r, pts[i][1] - (tx / l) * r]);
  }
  return [A, B];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pull = value;

  // the chain's frame: a along it, n across it on the ground, e up the standing link's leaning plane
  const a = [Math.cos(rad(PHI)), Math.sin(rad(PHI)), 0], n = [-a[1], a[0], 0];
  const e = add([0, 0, Math.cos(rad(LEAN))], n, -Math.sin(rad(LEAN)));
  const m = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]];
  // which side of the standing link's plane the viewer is on: the near half of the flat link is on it
  const near = Math.sign(dot(m, [1, 1, 0.816])) * Math.sign(dot(n, m));
  const flatW = (u, v, off) => add(add([0, 0, 0], a, u - CC + off), n, v);
  const standW = (u, w, off) => add(add([0, 0, 0], a, u + CC + off), e, w);
  const loop = half(1).concat(half(-1).reverse().slice(1, -1));

  const C = Cam(45, 0.5, S);
  const ext = [];
  for (const g of [0, 16]) {
    for (const [u, v] of loop) ext.push(flatW(u, v * (1 + WR / RHO), -g), standW(u * (1 + WR / L), v * (1 + WR / RHO), g));
  }
  fit(C, ext.concat([add(flatW(-L, 0, -16), [0, 0, 1], WR), add(flatW(-L, 0, -16), [0, 0, 1], -WR)]), 200, 166);
  const P = proj(C), r = WR * S;
  const at = (f) => (pt) => P(...f(pt));

  const g = mk("g", {}, svg);
  /** A piece of flat link: fill, crease, and two outline strokes; the cut ends are not stroked. */
  const piece = () => ({ face: mk("path", { class: "fo" }, g), cr: mk("path", { class: "nf lo" }, g), sil: mk("path", { class: "nf sil" }, g) });
  const far = piece();
  const st = { body: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
  const nr = piece();
  const farPts = half(-near), nearPts = half(near);

  const pf = tween(0), ps = tween(0);
  let drawn = "", over = -1;

  function drawPiece(el, pts, off) {
    const sp = pts.map(([u, v]) => P(...flatW(u, v, off)));
    const [A, B] = wire(sp, r, false);
    el.face.setAttribute("d", poly(A.concat(B.slice().reverse())));
    el.sil.setAttribute("d", open(A) + open(B));
    el.cr.setAttribute("d", open(sp.map(([x, y]) => [x, y - r * 0.42])));
  }
  function draw(f, s) {
    const key = f.toFixed(2) + "," + s.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    drawPiece(far, farPts, f);
    drawPiece(nr, nearPts, f);
    const sp = loop.map(([u, w]) => P(...standW(u, w, s)));
    const [A, B] = wire(sp, r, true);
    st.body.setAttribute("d", poly(A) + poly(B.slice().reverse()));
    st.cr.setAttribute("d", poly(sp.map(([x, y]) => [x, y - r * 0.42])));
  }
  function light() {
    const flat = over === 0, stand = over !== 0;
    far.sil.classList.toggle("hi", flat); nr.sil.classList.toggle("hi", flat);
    st.body.classList.toggle("hi", stand);
  }

  const B = register(stage, (_dt, now) => {
    draw(tval(pf, now), tval(ps, now));
    return !tdone(pf, now) || !tdone(ps, now);
  });
  bag.add(B.unregister);

  // hit: the rest centres of the two links, on screen; the pointer takes the nearer one
  const cf = P(...flatW(0, 0, 0)), cs = P(...standW(0, 0, 0)), reach = (L + WR) * S * 0.95;
  function choose(p) {
    const df = Math.hypot(p[0] - cf[0], p[1] - cf[1]), ds = Math.hypot(p[0] - cs[0], p[1] - cs[1]);
    const k = Math.min(df, ds) > reach ? -1 : df < ds ? 0 : 1;
    if (k === over) return;
    over = k;
    const now = performance.now();
    tset(pf, k === 0 ? -pull : 0, now, 0);
    tset(ps, k === 1 ? pull : 0, now, 0);
    read.textContent = k < 0 ? "rest" : k === 0 ? "main" : "proof";
    light(); B.wake();
  }

  light();
  read.textContent = "rest";
  bag.add(pointer(stage, { move: choose, leave: () => choose([-1e4, -1e4]) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { pull = v; const k = over; over = -2; choose(k === 0 ? cf : k === 1 ? cs : [-1e4, -1e4]); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-dual",
  means: "Two chain links, one flat and one standing through it: pull either and they part until the wires catch.",
  rules: [1, 4, 6, 8, 9],
  range: [6, 11, 16],
  tour: [[169, 114], [269, 110], null],
  mount,
});

})();
/* figure: ic-evm */
(function () {
/**
 * ic-evm: a cartridge over the socket it was made for. A rounded socket block
 * has a slot in its top; the cartridge's narrow body hangs in the slot's
 * mouth, its wider grip shell above, a label recessed on its face. The pointer
 * over it slides the cartridge all the way in on the 700ms curve, until the
 * shell's shoulders sit on the block: it fits. Leave, and it lifts back out to
 * rest. The slider is how far it stands out of the slot at rest, in units.
 *
 * Honest order: the block, its slot mouth and the slot's far wall first; then
 * the cartridge's body; then the block's near top and front walls, opaque, so
 * the part of the body inside the slot is hidden by the block, not cut off;
 * then the shell, which always stands above the block's top.
 */
const { Cam, facing, fit, hull, mk, open, poly, prism, proj, put, ringAt, rings, rrect, run, solid,
  tset, tval, tdone, tween, disposer, pointer, register } = HL;

const S = 2.62, BX = 54, BY = 28, ZT = 24, SX = 36, SY = 7.5;
const CX = 31, CY = 5, GX = 40, GY = 9.5, GH = 24, LMAX = 28, FLOOR = 2;

/** A run of points ordered left to right on screen. */
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;

  const C = Cam(45, 0.5, S);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-GX, -GY, ZT + LMAX + GH], [GX, -GY, ZT + LMAX + GH]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the socket block, its slot mouth, and the slot's far wall going down into it
  const outer = rrect(-BX, -BY, BX, BY, 12, 10), crease = rrect(-BX + 2, -BY + 2, BX - 2, BY - 2, 10, 10);
  const slot = rrect(-SX, -SY, SX, SY, 4, 5);
  const block = solid(g);
  put(block, prism(P, front, outer, crease, 0, ZT));
  mk("path", { d: poly(ringAt(P, slot, ZT)), class: "" }, g);
  mk("path", { d: open(ringAt(P, run(slot, (q) => !front(q)), ZT - 9)), class: "nf lo" }, g);

  // the cartridge: a narrow body that enters the slot, and a wider grip shell with a recessed label
  const [bR, bI] = rings(-CX, -CY, CX, CY, 3.5, 1.1), [gR, gI] = rings(-GX, -GY, GX, GY, 6, 1.6);
  const body = solid(g);
  const onFace = (z0) => poly(rrect(-GX + 9, z0 + 5, GX - 9, z0 + GH - 5, 3, 5).map((q) => P(q.u, GY, q.v)));

  // the block's near top and front walls, painted over the body's foot inside the slot
  const iF = LR(ringAt(P, run(slot, front), ZT)), oT = LR(ringAt(P, run(outer, front), ZT)), oB = LR(ringAt(P, run(outer, front), 0));
  mk("path", { d: poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), class: "fo" }, g);
  mk("path", { d: open(LR(ringAt(P, run(crease, front), ZT))), class: "nf lo" }, g);
  mk("path", { d: open(iF), class: "nf" }, g);
  mk("path", { d: open([oT[0], ...oB, oT[oT.length - 1]]), class: "nf sil" }, g);
  // the shell always stands above the block's top, so it is painted after it
  const shell = solid(g), label = mk("path", { class: "nf lo" }, g);

  const tw = tween(lift);
  let drawn = NaN, on = false;
  function draw(d) {
    if (d === drawn) return;
    drawn = d;
    const zb = ZT + d; // the shell's underside, d above its seat
    put(body, prism(P, front, bR, bI, Math.max(FLOOR, zb - ZT + FLOOR), zb));
    put(shell, prism(P, front, gR, gI, zb, zb + GH));
    label.setAttribute("d", onFace(zb));
  }
  function light() {
    body.sil.classList.add("hi");
    shell.sil.classList.add("hi");
  }

  const B = register(stage, (_dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(B.unregister);

  // hit: the rest pose's outline on screen, which never moves
  const shape = hull([...ringAt(P, outer, 0), ...ringAt(P, outer, ZT), ...ringAt(P, gR, ZT + LMAX + GH)]);
  const inside = ([x, y]) => shape.every((p, i) => {
    const q = shape[(i + 1) % shape.length];
    return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0;
  }) || shape.every((p, i) => {
    const q = shape[(i + 1) % shape.length];
    return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) <= 0;
  });
  function aim(next) {
    if (next === on) return;
    on = next;
    tset(tw, on ? 0 : lift, performance.now(), 0);
    read.textContent = on ? "seat" : "rest";
    light(); B.wake();
  }

  light();
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => aim(inside(p)), leave: () => aim(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; if (!on) { tset(tw, lift, performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-evm",
  means: "A cartridge over its socket: point at it and it slides all the way in and seats; it was made to fit.",
  rules: [1, 5, 6, 8, 9],
  range: [12, 20, 28],
  tour: [[200, 83], [237, 238], null],
  mount,
});

})();
/* figure: ic-tps */
(function () {
/**
 * ic-tps: a ducted rotor. A deep round housing holds a flat rotor near its
 * mouth: a hub with a nose, and six swept blades lying flat round it. The
 * pointer over the housing spins the rotor up, a spring on the rate, so it
 * gathers speed and holds it; leave, and the same spring bleeds it to rest.
 * At rest one blade is bright, so the eye can follow it round. The slider is
 * the top rate, in turns a second.
 *
 * The pattern: dilate time (Slow), turned round: a spring on the rate, the
 * angle integrated in the loop. The hit test is the housing's top plane,
 * which never moves.
 */
const { Cam, circ, facing, fillet, fit, mk, open, poly, prism, proj, put, rad, reducedMotion, ringAt, run, solid,
  spring, stepS, disposer, pointer, register, unproj } = HL;

const S = 2.62, RO = 64, RI = 55, ZH = 20, ZB0 = 15, ZB1 = 18.5, HUB = 14, ZN = 27, NB = 6, LIT = 5;

/** A ring of samples with outward normals, from a counter-clockwise outline in (u, v). */
const ringOf = (pts) => pts.map((p, i) => {
  const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
  const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
  return { u: p[0], v: p[1], nu: ty / l, nv: -tx / l };
});
/** Turns a ring by a degrees about the rotor's axis. */
const turn = (ring, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
/** How far a direction at angle a points toward the viewer: the nearest corner is +x +y. */
const depth = (a) => Math.cos(rad(a)) + Math.sin(rad(a));

// one blade: narrow at the root, wide and swept at the tip, all corners rounded
const sweep = (r, t) => [r * Math.cos(rad(t)) , r * Math.sin(rad(t))];
const BLADE = ringOf(fillet([sweep(12, -16), sweep(51, -6), sweep(51, 14), sweep(12, 16)], [3, 7, 7, 3], 4));
const BLADE_IN = BLADE.map((q) => ({ ...q, u: q.u - q.nu * 1.3, v: q.v - q.nv * 1.3 }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;

  const C = Cam(45, 0.5, S);
  fit(C, [[-RO, -RO, 0], [RO, RO, 0], [RO, -RO, 0], [-RO, RO, 0], [-RO, -RO, ZH], [0, 0, ZN]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = circ(RO, 72), inner = circ(RI, 72);

  const g = mk("g", {}, svg);
  // the housing: its body, its mouth, and a seam down its far inner wall
  put(solid(g), prism(P, front, outer, circ(RO - 2, 72), 0, ZH));
  mk("path", { d: poly(ringAt(P, inner, ZH)), class: "nf" }, g);
  mk("path", { d: open(ringAt(P, run(inner, (q) => !front(q)), ZB0 - 3)), class: "nf lo" }, g);

  // the rotor: blades on the far side go behind the hub, the rest in front of it
  const blades = [];
  for (let k = 0; k < NB; k++) blades.push({ k, el: solid(g), back: null });
  const hub = solid(g);
  put(hub, prism(P, front, circ(HUB, 40), circ(HUB - 1.6, 40), ZB0 - 2, ZN));
  for (const b of blades) hub.g.after(b.el.g);

  // the housing's near rim and wall, opaque over the near blade tips
  const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());
  const iF = LR(ringAt(P, run(inner, front), ZH)), oT = LR(ringAt(P, run(outer, front), ZH)), oB = LR(ringAt(P, run(outer, front), 0));
  mk("path", { d: poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), class: "fo" }, g);
  mk("path", { d: open(LR(ringAt(P, run(circ(RO - 2, 72), front), ZH))), class: "nf lo" }, g);
  mk("path", { d: open(iF), class: "nf" }, g);
  mk("path", { d: open([oT[0], ...oB, oT[oT.length - 1]]), class: "nf sil" }, g);

  let th = 8, drawn = NaN, on = false;
  const rate = spring(0);

  function draw() {
    if (th === drawn) return;
    drawn = th;
    for (const b of blades) {
      const a = th + b.k * (360 / NB), back = depth(a + 4) < -0.2;
      put(b.el, prism(P, front, turn(BLADE, a), turn(BLADE_IN, a), ZB0, ZB1));
      if (back !== b.back) { b.back = back; if (back) hub.g.before(b.el.g); else hub.g.after(b.el.g); }
    }
  }
  function light() {
    blades.forEach((b) => b.el.sil.classList.toggle("hi", on || b.k === LIT));
    hub.sil.classList.toggle("hi", on);
  }

  const B = register(stage, (dt) => {
    const moving = stepS(rate, dt);
    if (!reducedMotion()) th = (th + rate.x * 360 * dt) % 360;
    draw();
    return moving || Math.abs(rate.x) > 0.001;
  });
  bag.add(B.unregister);

  function aim(next) {
    if (next === on) return;
    on = next;
    rate.t = on ? top : 0;
    read.textContent = on ? "spin" : "rest";
    light(); B.wake();
  }

  light(); draw();
  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZH); aim(Math.hypot(x, y) < RO + 4); },
    leave: () => aim(false),
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { top = v; if (on) { rate.t = top; B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-tps",
  means: "A rotor in its housing: the pointer spins it up and holds the speed; leave, and it slows to rest.",
  rules: [1, 5, 6, 7, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 180], [255, 160], null],
  mount,
});

})();
/* figure: ic-shield */
(function () {
/**
 * ic-shield: a rampart. A thick wall of heavy rounded stone, its parapet
 * three merlons on the outer edge of the crown with two crenels between them.
 * The pointer pushes the merlon it is over back into the wall, and the block
 * springs straight back to its place: the wall gives a little and holds. The
 * middle merlon is bright at rest. The slider is the push, in units.
 *
 * The pattern: one of many, struck instead of lifted. A spring per merlon,
 * kicked with a velocity toward the back and pulled home; the hit test reads
 * the merlons' rest centres on screen, so a moving block cannot flip it.
 */
const { Cam, facing, fit, hull, mk, open, poly, prism, proj, put, rings, solid, spring, stepS, disposer, pointer, register } = HL;

const S = 2.4, WX = 64, WY = 18, WZ = 46, MW = 30, MY = 15, MZ = 25, MX = [-47, 0, 47], LIT = 1;
const PEAK = 0.037; // the deepest a default spring kicked with velocity v travels: v × PEAK

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let push = value;

  const C = Cam(45, 0.5, S);
  fit(C, [[-WX, -WY, 0], [WX, WY, 0], [WX, -WY, 0], [-WX, WY, 0], [-WX, -WY - 14, WZ + MZ], [WX, -WY, WZ + MZ]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the wall: one heavy course, with the joints its stones would really have on the two faces we see
  const [wall, wallIn] = rings(-WX, -WY, WX, WY, 6, 1.8);
  put(solid(g), prism(P, front, wall, wallIn, 0, WZ));
  const onFront = (pts) => open(pts.map(([x, z]) => P(x, WY, z)));
  const onSide = (pts) => open(pts.map(([y, z]) => P(WX, y, z)));
  mk("path", {
    class: "nf lo",
    d: onFront([[-WX + 6, WZ / 2], [WX - 6, WZ / 2]]) + onFront([[-22, WZ / 2], [-22, WZ - 3]]) + onFront([[22, WZ / 2], [22, WZ - 3]]) + onFront([[0, 3], [0, WZ / 2]])
      + onSide([[-WY + 6, WZ / 2], [WY - 6, WZ / 2]]) + onSide([[0, 3], [0, WZ / 2]]),
  }, g);

  // the merlons, far to near; each keeps its rest centre for the hit test
  const merlons = MX.map((cx, i) => {
    const [ring, inner] = rings(cx - MW / 2, WY - MY, cx + MW / 2, WY, 5, 1.6);
    return { i, cx, ring, inner, el: solid(g), sp: spring(0), drawn: NaN, at: P(cx, WY - MY / 2, WZ + MZ / 2) };
  });

  function draw(m) {
    const d = m.sp.x;
    if (d === m.drawn) return;
    m.drawn = d;
    const shift = (r) => r.map((q) => ({ ...q, v: q.v + d }));
    put(m.el, prism(P, front, shift(m.ring), shift(m.inner), WZ, WZ + MZ));
  }

  let over = -1;
  function light() {
    merlons.forEach((m) => m.el.sil.classList.toggle("hi", m.i === (over < 0 ? LIT : over)));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const m of merlons) { if (stepS(m.sp, dt)) moving = true; draw(m); }
    return moving;
  });
  bag.add(B.unregister);

  // hit: inside the wall's rest outline, the merlon whose rest centre is nearest the pointer's screen x
  const shape = hull([...wall.map((q) => P(q.u, q.v, 0)), ...wall.map((q) => P(q.u, q.v, WZ + MZ))]);
  const side = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const inside = (p) => {
    const s = shape.map((a, i) => side(p, a, shape[(i + 1) % shape.length]));
    return s.every((v) => v >= 0) || s.every((v) => v <= 0);
  };
  function aim(p) {
    let k = -1;
    if (p && inside(p)) k = merlons.reduce((a, m) => (Math.abs(m.at[0] - p[0]) < Math.abs(a.at[0] - p[0]) ? m : a)).i;
    if (k === over) return;
    over = k;
    // struck: the block is shoved back with the push's velocity, and its spring brings it home
    if (k >= 0) merlons[k].sp.v = -push / PEAK;
    read.textContent = k < 0 ? "rest" : `block ${k + 1}`;
    light(); B.wake();
  }

  light();
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { push = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-shield",
  means: "A rampart: push a merlon and it gives a little, then springs straight back into the wall. It holds.",
  rules: [1, 3, 5, 8, 9],
  range: [4, 8, 12],
  tour: [[259, 147], [180, 107], null],
  mount,
});

})();
window.__hlBoot();
