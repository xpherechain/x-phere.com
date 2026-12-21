/* XPHERE line figures for stake.html — built by _src/hairline_build.py */
/* figure: xp-burn */
(function () {
/**
 * Burn grate: an open firebox, its walls with thickness, topped by a grate of
 * five rounded bars. Flat coins lie on the bars in a loose scatter. The
 * pointer heats the bar nearest it, and pulls the coins round it down: each
 * slides over its nearest gap, tips part way (never on edge) and sinks through,
 * the bar in front of it closing over it until it is gone; the farther, the
 * less. Leaving, they rise back. At rest one coin is half through its gap, in
 * front of a hot bar: the bright mark. The slider is the pull's radius.
 *
 * The pattern: a continuous field. A spring per coin, a clamped falloff, a hit
 * test on the grate's plane (which never moves), and a paint order that moves
 * a coin's group below the bar in front of its gap once it tips in. The bars
 * are deep enough that each one's face covers the gap behind it, all the way
 * down, so a sunk coin is hidden by geometry, not removed.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, rrect, run, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const L = 136, D = 109, WT = 6, ZR = 3, ZB = -30, ZF = -26;     // the box: length, depth, wall, rim, base, floor
const BW = 5, BT = 11, PITCH = 17, NB = 5, Y0 = WT + 12;          // the bars: width, depth, pitch; gaps 12 wide
const R = 8.5, T = 2.4, TMAX = 42, SA = 0.3, Z_END = -18;         // a coin: radius, thickness, most tilt; SA ends the tip; Z_END is out of sight
const SLOTS = Array.from({ length: NB + 1 }, (_, j) => WT + 6 + j * PITCH);
// The scatter: rest centres on the grate; one coin rests half through (s0).
const REST = [[22, 26], [44, 20], [30, 48], [54, 42], [40, 72], [68, 66], [88, 30, 0.55], [104, 58], [76, 86], [116, 80], [56, 94], [66, 18], [112, 32], [20, 90], [86, 48], [94, 94], [18, 66]];

const smooth = (t) => t * t * (3 - 2 * t);
/** The pull at u radii from the pointer: whole to .3, easing to none at 1 and beyond; bowed so the coins well inside go all the way. */
const falloff = (u) => 1 - (u <= 0.3 ? 0 : u >= 1 ? 1 : smooth((u - 0.3) / 0.7)) ** 2;

/** The cyclic run of indices whose flag is set, in ring order. */
function runIdx(flags) {
  const n = flags.length, out = [];
  let s = flags.findIndex((f, i) => f && !flags[(i + n - 1) % n]);
  if (s < 0) return flags[0] ? flags.map((_, i) => i) : out;
  for (let k = 0; k < n && flags[(s + k) % n]; k++) out.push((s + k) % n);
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[0, 0, ZB], [L, D, ZB], [L, 0, ZB], [0, D, ZB], [0, 0, ZR], [L, 0, ZR], [0, D, ZR], [88, 22, 9]], 200, 166);
  const P = proj(C), front = facing(C);
  let rad0 = value, over = null;

  const g = mk("g", {}, svg);
  const [outer, crease] = rings(0, 0, L, D, 11, 1.4);
  const inner = rrect(WT, WT, L - WT, D - WT, 5, 6);
  // far half of the box: its body, the mouth, and the seam where the far walls meet the floor
  mk("path", { d: poly(hull(ringAt(P, outer, ZB).concat(ringAt(P, outer, ZR)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, inner, ZR)), class: "nf" }, g);
  mk("path", { d: open(ringAt(P, run(inner, (q) => !front(q)), ZF)), class: "nf lo" }, g);

  // Inside, back to front: a group per gap, each before the bar in front of it, then the coins lying on top.
  const inside = mk("g", {}, g), gaps = [], bars = [];
  for (let j = 0; j <= NB; j++) {
    gaps.push(mk("g", {}, inside));
    if (j === NB) break;
    const y = Y0 + j * PITCH, [br, bi] = rings(WT, y, L - WT, y + BW, 2.2, 0.8);
    const b = solid(inside);
    put(b, prism(P, front, br, bi, -BT, 0));
    bars.push(b);
  }
  const onTop = mk("g", {}, inside);

  // near half: one opaque piece from the mouth's near edge down to the base, so what has gone in is hidden
  const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());
  const iF = LR(ringAt(P, run(inner, front), ZR)), oT = LR(ringAt(P, run(outer, front), ZR)), oB = LR(ringAt(P, run(outer, front), ZB));
  mk("path", { d: poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), class: "fo" }, g);
  mk("path", { d: open(ringAt(P, run(crease, front), ZR)), class: "nf lo" }, g);
  mk("path", { d: open(iF), class: "nf" }, g);
  mk("path", { d: open([oT[0], ...oB, oT[oT.length - 1]]), class: "nf sil" }, g);
  // the draft: a rounded slot low in the near long face, where air gets in under the grate
  const onFace = (ring) => poly(ring.map((q) => P(q.u, D, q.v)));
  mk("path", { d: onFace(rrect(L / 2 - 18, ZB + 8, L / 2 + 18, ZB + 15, 3.5, 5)), class: "nf" }, g);
  mk("path", { d: onFace(rrect(L / 2 - 16.4, ZB + 9.6, L / 2 + 16.4, ZB + 13.4, 1.9, 5)), class: "nf lo" }, g);

  const disc = circ(R, 24), face = circ(R * 0.62, 20);
  const coins = REST.map(([x, y, s0 = 0]) => ({ x, y, s0, ys: SLOTS.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a)) }))
    .sort((a, b) => a.x + a.y - (b.x + b.y));
  coins.forEach((c) => {
    c.sp = spring(c.s0, { eps: 0.002 }); c.el = solid(onTop); c.drawn = NaN; c.inG = null;
    c.gap = gaps[SLOTS.indexOf(c.ys)];
  });
  const restCoin = coins.find((c) => c.s0 > 0), restBar = bars[SLOTS.indexOf(restCoin.ys)];
  let hot = null;

  /** Coin c at pull s: slid over its gap and tipped part way, then sunk straight down through it. Writes its paths. */
  function drawCoin(c) {
    const s = clamp(c.sp.x, 0, 1);
    if (Math.abs(s - c.drawn) < 1e-4) return;
    c.drawn = s;
    const a = smooth(Math.min(1, s / SA)), b = Math.max(0, (s - SA) / (1 - SA));
    const th = rad(TMAX * a), st = Math.sin(th), ct = Math.cos(th);
    const yc = lerp(c.y, c.ys, a), zc = b > 0 ? lerp(0, Z_END, b) : lerp(T / 2, 0, a);
    // the disc's own plane: u along the bars, v down the tilt, faces T apart along its normal (0, st, ct)
    const at = (q, k, f = 1) => P(c.x + q.u * f, yc + q.v * f * ct + k * st * T / 2, zc - q.v * f * st + k * ct * T / 2);
    const top = disc.map((q) => at(q, 1)), bot = disc.map((q) => at(q, -1));
    const o = at({ u: 0, v: 0 }, 1), o2 = at({ u: 0, v: 0 }, -1), d = [o2[0] - o[0], o2[1] - o[1]];
    // the top face's near rim: the samples whose outward normal on screen points toward the lower face
    const n = top.length, flags = top.map((p, i) => {
      const a0 = top[(i + n - 1) % n], a1 = top[(i + 1) % n];
      let nx = a1[1] - a0[1], ny = a0[0] - a1[0];
      if (nx * (p[0] - o[0]) + ny * (p[1] - o[1]) < 0) { nx = -nx; ny = -ny; }
      return nx * d[0] + ny * d[1] > 0;
    });
    const rim = runIdx(flags).map((i) => top[i]);
    put(c.el, { sil: poly(hull(top.concat(bot))), crease: (rim.length > 1 ? open(rim) : "") + poly(face.map((q) => at(q, 1))) });
    // once it tips into the gap, paint it there, before the bar in front of it, which then closes over it as it sinks
    const g2 = a > 0.4 ? c.gap : onTop;
    if (g2 !== c.inG) { c.inG = g2; for (const k of coins) if (k.inG) k.inG.append(k.el.g); }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of coins) { if (stepS(c.sp, dt)) m = true; drawCoin(c); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let want = restBar;
    if (over) {
      for (const c of coins) c.sp.t = falloff(Math.hypot(c.x - over[0], c.y - over[1]) / rad0);
      const k = clamp(Math.round((over[1] - Y0 - BW / 2) / PITCH), 0, NB - 1);
      want = bars[k];
      read.textContent = `bar ${k + 1}`;
    } else {
      for (const c of coins) c.sp.t = c.s0;
      read.textContent = "rest";
    }
    if (want !== hot) { for (const b of bars) b.sil.classList.toggle("hi", b === want); hot = want; }
    B.wake();
  }
  retarget();

  bag.add(pointer(stage, {
    move: (p) => {
      const w = unproj(C, p[0], p[1], 0);
      over = w[0] > -10 && w[0] < L + 10 && w[1] > -10 && w[1] < D + 10 ? w : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { rad0 = v; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-burn",
  means: "Coins on a firebox grate tip into its gaps and sink out of sight near the hot bar under the pointer, then rise back.",
  rules: [1, 3, 5, 6],
  range: [36, 56, 80],
  tour: [[124, 142], [201, 145], [271, 155], null],
  mount,
});

})();
/* figure: ic-deposit */
(function () {
/**
 * ic-deposit: a strongbox with a coin slot in its lid and a door on its face.
 * At rest a coin stands half into the slot. The pointer anywhere on the box
 * drops the coin in, on the 700ms tween; it is drawn only above the lid, so it
 * sinks honestly, and the bright passes from the coin to the slot that took it.
 * The slider is how much of the coin stands out of the slot at rest.
 */
const { Cam, fit, hull, open, poly, prism, proj, facing, rings, rrect, clamp, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const X = 46, Y = 34, H = 48, R = 23, T = 7, SL = 27, SW = 5;
const V = [1, 1, 0.8165]; // toward the viewer

/** Clips a closed loop of world points to f(p) >= 0 (f linear). */
function clip(pts, f) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * t)); }
  });
  return out;
}
/** A coin: centre c, plane axes e1 e2, normal n, cut to f >= 0. Silhouette and its rim crease, as paths. */
function coin(P, c, e1, e2, n, f) {
  const ring = (r, s) => Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    return [0, 1, 2].map((i) => c[i] + r * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]) + s * n[i]);
  });
  const vis = Math.sign(n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) * T / 2;
  const pts = clip(ring(R, vis), f).concat(clip(ring(R, -vis), f));
  if (pts.length < 3) return { sil: "", crease: "" };
  const inner = ring(R - 3.4, vis), keep = inner.map((p) => f(p) >= 0);
  let s = keep.findIndex((k, i) => k && !keep[(i + 39) % 40]), run = [];
  if (s < 0) run = keep[0] ? inner.concat([inner[0]]) : [];
  else for (let i = s; keep[i % 40] && run.length < 40; i++) run.push(inner[i % 40]);
  return { sil: poly(hull(pts.map((p) => P(...p)))), crease: run.length > 1 ? open(run.map((p) => P(...p))) : "" };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const ends = [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0], [0, 0, H + R * 1.5]];
  fit(C, ends, 200, 172);
  const P = proj(C), front = facing(C);
  let out = value;

  const g = mk("g", {}, svg);
  // the box: a rounded body, its lid crease, and a door set in the left face with a handle
  const [ring, inner] = rings(-X, -Y, X, Y, 12, 2.2);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  const onFace = (u, v) => P(u, Y, v);
  mk("path", { d: poly(rrect(-X + 11, 8, X - 11, H - 10, 6, 5).map((q) => onFace(q.u, q.v))), class: "nf lo" }, g);
  mk("path", { d: poly(Array.from({ length: 24 }, (_, k) => onFace(X - 26 + 7 * Math.cos(k * Math.PI / 12), H / 2 - 1 + 7 * Math.sin(k * Math.PI / 12)))), class: "nf" }, g);
  // the slot in the lid: an opening and the dim far wall inside it
  const slot = mk("path", { d: poly(rrect(-SL, -SW, SL, SW, SW, 5).map((q) => P(q.u, q.v, H))), class: "nf" }, g);
  mk("path", { d: open([P(-SL + SW, -SW + 1.4, H - 2), P(SL - SW, -SW + 1.4, H - 2)]), class: "nf lo" }, g);

  // the coin, upright in the slot's plane, drawn only above the lid
  const cn = solid(g);
  const zc = (o) => H + R * (2 * o - 1), z = tween(zc(out));
  const cut = (p) => p[2] - H;
  let drawn = NaN, on = false;
  function draw(zz) {
    if (zz === drawn) return;
    drawn = zz;
    put(cn, coin(P, [0, 0, zz], [1, 0, 0], [0, 0, 1], [0, 1, 0], cut));
  }
  function light() { cn.sil.classList.toggle("hi", !on); slot.classList.toggle("hi", on); }

  const B = register(stage, (_dt, now) => { draw(tval(z, now)); return !tdone(z, now); });
  bag.add(B.unregister);

  // hit: the box's rest outline on screen, which never moves
  const q = ends.map((p) => P(...p)), bx = [Math.min(...q.map((p) => p[0])) - 8, Math.max(...q.map((p) => p[0])) + 8];
  const by = [Math.min(...q.map((p) => p[1])) - 8, Math.max(...q.map((p) => p[1])) + 8];
  function set(o) {
    if (o === on) return;
    on = o;
    tset(z, on ? H - R - 4 : zc(out), performance.now(), 0);
    read.textContent = on ? "in" : "rest";
    light(); B.wake();
  }
  const hit = (p) => p[0] > bx[0] && p[0] < bx[1] && p[1] > by[0] && p[1] < by[1];
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  light(); read.textContent = "rest";

  return {
    set: (v) => { out = clamp(v, 0.3, 0.8); if (!on) { tset(z, zc(out), performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-deposit",
  means: "A strongbox with a coin half in its slot: point at it and the coin drops in.",
  rules: [1, 4, 6, 9],
  range: [0.45, 0.6, 0.75],
  tour: [[200, 150], [240, 200], null],
  mount,
});

})();
/* figure: ic-settle */
(function () {
/**
 * ic-settle: a validator node, a server block with two bays and a status
 * light, and a small stack of settled coins beside it. At rest a coin rises
 * half out of the slot in the node's top. The pointer anywhere on it lifts the
 * coin out and lays it on the stack, on the 700ms tween: the daily settlement.
 * The slider is how many coins the stack already holds.
 */
const { Cam, fit, hull, open, poly, prism, proj, facing, rings, rrect, circ, ringAt, clamp, lerp, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid, place } = HL;

const X0 = -48, X1 = 4, Y = 28, H = 46, R = 20, T = 7, SX = 34, SY = -4;
const V = [1, 1, 0.8165]; // toward the viewer

/** Clips a closed loop of world points to f(p) >= 0 (f linear). */
function clip(pts, f) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * t)); }
  });
  return out;
}
/** A coin: centre c, plane axes e1 e2, normal n, cut to f >= 0. Silhouette and its rim crease, as paths. */
function coin(P, c, e1, e2, n, f) {
  const ring = (r, s) => Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    return [0, 1, 2].map((i) => c[i] + r * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]) + s * n[i]);
  });
  const vis = Math.sign(n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) * T / 2;
  const pts = clip(ring(R, vis), f).concat(clip(ring(R, -vis), f));
  if (pts.length < 3) return { sil: "", crease: "" };
  const inner = ring(R - 3.4, vis), keep = inner.map((p) => f(p) >= 0);
  let s = keep.findIndex((k, i) => k && !keep[(i + 39) % 40]), run = [];
  if (s < 0) run = keep[0] ? inner.concat([inner[0]]) : [];
  else for (let i = s; keep[i % 40] && run.length < 40; i++) run.push(inner[i % 40]);
  return { sil: poly(hull(pts.map((p) => P(...p)))), crease: run.length > 1 ? open(run.map((p) => P(...p))) : "" };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const CX = (X0 + X1) / 2, Z0 = H + R * 0.15;
  const ends = [[X0, -Y, 0], [X1, Y, 0], [X1, -Y, 0], [X0, Y, 0], [SX + R, SY + R, 0], [CX, 0, Z0 + R], [SX, SY, 4 * T + 2]];
  fit(C, ends, 200, 170);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the node: a server block, two bays and a status light on its face, a slot in its top
  const [ring, inner] = rings(X0, -Y, X1, Y, 10, 2.2);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  const onFace = (u, v) => P(u, Y, v);
  for (const v of [13, 27]) mk("path", { d: poly(rrect(X0 + 9, v - 4, X1 - 20, v + 4, 4, 4).map((q) => onFace(q.u, q.v))), class: "nf lo" }, g);
  place(mk("circle", { r: 4.2, class: "dot m" }, g), onFace(X1 - 11, 20));
  mk("path", { d: poly(rrect(CX - 24, -4.5, CX + 24, 4.5, 4.5, 5).map((q) => P(q.u, q.v, H))), class: "nf" }, g);

  // the stack beside it, rebuilt when the slider changes its count
  const sg = mk("g", {}, g);
  const at = (r) => circ(r, 36).map((q) => ({ ...q, u: q.u + SX, v: q.v + SY })), face = at(R), rim = at(R - 3.4);
  let n = Math.round(value);
  function stack() {
    sg.replaceChildren();
    for (let i = 0; i < n; i++) put(solid(sg), { sil: prism(P, front, face, null, i * T, (i + 1) * T).sil, crease: poly(ringAt(P, rim, (i + 1) * T)) });
  }
  stack();

  // the coin: upright in the slot, cut at the node's top; on its way it turns flat and lands on the stack
  const cn = solid(g), t = tween(0);
  let drawn = NaN, on = false;
  function draw(k) {
    if (k === drawn) return;
    drawn = k;
    const a = clamp((k - 0.15) / 0.7, 0, 1) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const x = lerp(CX, SX, k), y = lerp(0, SY, k);
    const z = lerp(Z0, n * T + T / 2, k * k) + Math.sin(Math.PI * Math.min(1, k * 1.15)) * 26;
    const cut = k < 0.5 ? (p) => p[2] - H : () => 1;
    put(cn, coin(P, [x, y, z], [1, 0, 0], [0, -s, c], [0, c, s], cut));
  }
  cn.sil.classList.add("hi");

  const B = register(stage, (_dt, now) => { draw(tval(t, now)); return !tdone(t, now); });
  bag.add(B.unregister);

  // hit: the rest outline's box on screen, which never moves
  const q = ends.map((p) => P(...p)), bx = [Math.min(...q.map((p) => p[0])) - 8, Math.max(...q.map((p) => p[0])) + 8];
  const by = [Math.min(...q.map((p) => p[1])) - 8, Math.max(...q.map((p) => p[1])) + 8];
  function set(o) {
    if (o === on) return;
    on = o;
    tset(t, on ? 1 : 0, performance.now(), 0);
    read.textContent = on ? "settled" : "rest";
    B.wake();
  }
  const hit = (p) => p[0] > bx[0] && p[0] < bx[1] && p[1] > by[0] && p[1] < by[1];
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";

  return {
    set: (v) => { n = clamp(Math.round(v), 1, 3); stack(); drawn = NaN; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-settle",
  means: "A validator node with a coin rising from its top: point at it and the coin settles onto the stack beside it.",
  rules: [1, 4, 6, 9],
  range: [1, 2, 3],
  tour: [[180, 150], [250, 210], null],
  mount,
});

})();
/* figure: ic-split */
(function () {
/**
 * ic-split: a chute that forks. Two outlet troughs leave a round hopper and
 * slope away from it, a wider one and a narrower one. At rest a coin
 * stands in the hub, at the fork. The pointer anywhere on it rolls the coin
 * down the wider trough, on the 700ms tween. The slider is the wider trough's
 * share of the flow, which sets the two widths.
 */
const { Cam, fit, hull, open, poly, prism, proj, facing, rrect, circ, ringAt, run, rad, clamp, lerp, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const R = 18, T = 7, HR = 24, HH = 22, B0 = 23, B1 = 100, Z0 = 16, Z1 = 6, WT = 64;
const V = [1, 1, 0.8165]; // toward the viewer

/** Clips a closed loop of world points to f(p) >= 0 (f linear). */
function clip(pts, f) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * t)); }
  });
  return out;
}

/** A coin: centre c, plane axes e1 e2, normal n, cut to f >= 0. Silhouette and its rim crease, as paths. */
function coin(P, c, e1, e2, n, f) {
  const ring = (r, s) => Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    return [0, 1, 2].map((i) => c[i] + r * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]) + s * n[i]);
  });
  const vis = Math.sign(n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) * T / 2;
  const pts = clip(ring(R, vis), f).concat(clip(ring(R, -vis), f));
  if (pts.length < 3) return { sil: "", crease: "" };
  const inner = ring(R - 3.4, vis), keep = inner.map((p) => f(p) >= 0);
  let s = keep.findIndex((k, i) => k && !keep[(i + 39) % 40]), run = [];
  if (s < 0) run = keep[0] ? inner.concat([inner[0]]) : [];
  else for (let i = s; keep[i % 40] && run.length < 40; i++) run.push(inner[i % 40]);
  return { sil: poly(hull(pts.map((p) => P(...p)))), crease: run.length > 1 ? open(run.map((p) => P(...p))) : "" };
}
/** A ring turned to angle a (degrees) round the origin. */
const turn = (ring, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
/** A trough along +u from u0 to u1, w wide, turned to a, its floor on the ground and its top sloping zt(u): silhouette, crease, groove. */
function trough(P, front, u0, u1, w, a, zt) {
  const ring = turn(rrect(u0, -w / 2, u1, w / 2, w / 2.4, 6), a), inner = turn(rrect(u0 + 2, -w / 2 + 2, u1 - 2, w / 2 - 2, w / 2.4 - 2, 6), a);
  const groove = turn(rrect(u0 + w * 0.22, -w * 0.28, u1 - w * 0.22, w * 0.28, w * 0.28, 6), a);
  const top = (q) => { const u = q.u * Math.cos(rad(a)) + q.v * Math.sin(rad(a)); return P(q.u, q.v, zt(u)); };
  return {
    sil: poly(hull(ring.map((q) => P(q.u, q.v, 0)).concat(ring.map(top)))),
    crease: open(run(inner, front).map(top)) + poly(groove.map(top)),
  };
}
const zb = (u) => lerp(Z0, Z1, (u - B0) / (B1 - B0));

const A = 12, AN = 78; // the wide trough and the narrow one: directions on the ground, in degrees
const dir = (a, u, z) => [u * Math.cos(rad(a)), u * Math.sin(rad(a)), z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const ends = [dir(A, B1, 0), dir(AN, B1, 0), dir(A - 20, B1, 0), dir(AN + 20, B1, 0), [-HR, -HR, 0], [0, 0, HH + 2 * R]];
  fit(C, ends, 200, 166);
  const P = proj(C), front = facing(C);
  let share = value;

  const g = mk("g", {}, svg), cg = mk("g", {}, g);
  // the chute, back to front: the round hopper at the fork, the narrow trough, the wide trough
  function chute() {
    cg.replaceChildren();
    put(solid(cg), prism(P, front, circ(HR, 40), circ(HR - 2, 40), 0, HH));
    mk("path", { d: poly(ringAt(P, circ(HR - 7, 40), HH)), class: "nf lo" }, cg);
    put(solid(cg), trough(P, front, B0, B1, WT * (1 - share), AN, zb));
    put(solid(cg), trough(P, front, B0, B1, WT * share, A, zb));
  }
  chute();

  // the coin, upright, rolling from the hub's top down the wide trough
  const cn = solid(g), t = tween(0), e1 = dir(A, 1, 0), nn = [-e1[1], e1[0], 0];
  let drawn = NaN, on = false;
  function draw(k) {
    if (k === drawn) return;
    drawn = k;
    const u = lerp(0, B1 - 22, k), z = u < B0 ? lerp(HH, Z0, clamp((u - HR + 8) / 8, 0, 1)) : zb(u);
    put(cn, coin(P, dir(A, u, z + R), e1, [0, 0, 1], nn, () => 1));
  }
  cn.sil.classList.add("hi");

  const B = register(stage, (_dt, now) => { draw(tval(t, now)); return !tdone(t, now); });
  bag.add(B.unregister);

  // hit: the rest outline's box on screen, which never moves
  const q = ends.map((p) => P(...p)), bx = [Math.min(...q.map((p) => p[0])) - 8, Math.max(...q.map((p) => p[0])) + 8];
  const by = [Math.min(...q.map((p) => p[1])) - 8, Math.max(...q.map((p) => p[1])) + 8];
  function set(o) {
    if (o === on) return;
    on = o;
    tset(t, on ? 1 : 0, performance.now(), 0);
    read.textContent = on ? "stakers" : "rest";
    B.wake();
  }
  const hit = (p) => p[0] > bx[0] && p[0] < bx[1] && p[1] > by[0] && p[1] < by[1];
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";

  return {
    set: (v) => { share = clamp(v, 0.5, 0.75); chute(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-split",
  means: "A chute that forks into a wide and a narrow trough: point at it and the coin at the fork rolls down the wide one.",
  rules: [1, 4, 6, 9],
  range: [0.55, 0.6, 0.7],
  tour: [[200, 120], [270, 200], null],
  mount,
});

})();
/* figure: ic-cooldown */
(function () {
/**
 * ic-cooldown: a time-lock box, its lid hinged along the back edge and a round
 * dial with a pointer on the lid. At rest the dial carries the bright stroke.
 * The pointer anywhere on the box turns the dial one full round, and as it
 * comes home the lid opens a crack, both on the 700ms tween. The slider is
 * how far the lid opens, in degrees.
 */
const { Cam, fit, hull, open, poly, prism, proj, facing, rings, rrect, circ, run, rad, clamp, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const X = 44, Y = 36, HB = 34, HL0 = 46, DR = 20, DH = 7, DIAL = [6, 2];

/** Turns world points up about the hinge, the lid's back edge (y = -Y, z = HB), by phi degrees: the front lifts. */
const hinge = (phi) => {
  const c = Math.cos(rad(phi)), s = Math.sin(rad(phi));
  return ([x, y, z]) => { const v = y + Y, w = z - HB; return [x, v * c - w * s - Y, v * s + w * c + HB]; };
};
/** A solid from z0 to z1 over a ring, moved by M: silhouette and crease. */
function moved(P, front, ring, inner, z0, z1, M, dx = 0, dy = 0) {
  const at = (q, z) => P(...M([q.u + dx, q.v + dy, z]));
  return {
    sil: poly(hull(ring.map((q) => at(q, z0)).concat(ring.map((q) => at(q, z1))))),
    crease: open(run(inner, front).map((q) => at(q, z1))),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.65);
  let open0 = value;
  const ends = [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0], hinge(16)([X, Y, HL0 + 2]), [DIAL[0], DIAL[1], HL0 + DH + 4]];
  fit(C, ends, 200, 168);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the body: a rounded box, and a latch plate on its face below the lid's front edge
  const [ring, inner] = rings(-X, -Y, X, Y, 12, 2.2);
  put(solid(g), prism(P, front, ring, inner, 0, HB));
  mk("path", { d: poly(rrect(-11, HB - 13, 11, HB - 3, 3, 4).map((q) => P(q.u, Y, q.v))), class: "nf" }, g);
  // the lid and the dial on it, moved together by the hinge
  const lid = solid(g), ticks = mk("path", { class: "nf" }, g), dial = solid(g), needle = mk("path", { class: "nf" }, g);
  const [lr, li] = rings(-X - 1, -Y - 1, X + 1, Y + 1, 13, 2.2), dc = circ(DR, 36), di = circ(DR - 2, 36);
  const phi = tween(0), turn = tween(0);
  let drawn = "", on = false;
  function draw(a, th) {
    const key = a + "," + th;
    if (key === drawn) return;
    drawn = key;
    const M = hinge(a);
    put(lid, moved(P, front, lr, li, HB + 0.6, HL0, M));
    put(dial, moved(P, front, dc, di, HL0, HL0 + DH, M, DIAL[0], DIAL[1]));
    // the scale round the dial, on the lid: seven ticks, one a day
    let d = "";
    for (let i = 0; i < 7; i++) {
      const c = Math.cos(rad(-135 + i * 360 / 7)), s = Math.sin(rad(-135 + i * 360 / 7));
      d += open([DR + 4, DR + 10].map((r) => P(...M([DIAL[0] + r * c, DIAL[1] + r * s, HL0]))));
    }
    ticks.setAttribute("d", d);
    // the pointer: a bar across the dial's face from its centre to near its rim, turned by th
    const u = Math.cos(rad(th - 135)), v = Math.sin(rad(th - 135)), z = HL0 + DH;
    const p = (r, s) => P(...M([DIAL[0] + r * u - s * v, DIAL[1] + r * v + s * u, z]));
    needle.setAttribute("d", poly([p(-4, -2.4), p(DR - 5, -1.6), p(DR - 4, 0), p(DR - 5, 1.6), p(-4, 2.4)]));
  }
  dial.sil.classList.add("hi");

  const B = register(stage, (_dt, now) => {
    draw(tval(phi, now), tval(turn, now));
    return !tdone(phi, now) || !tdone(turn, now);
  });
  bag.add(B.unregister);

  // hit: the rest outline's box on screen, which never moves
  const q = ends.map((p) => P(...p)), bx = [Math.min(...q.map((p) => p[0])) - 8, Math.max(...q.map((p) => p[0])) + 8];
  const by = [Math.min(...q.map((p) => p[1])) - 8, Math.max(...q.map((p) => p[1])) + 8];
  function set(o) {
    if (o === on) return;
    on = o;
    const now = performance.now();
    tset(turn, on ? 360 : 0, now, on ? 0 : 250);
    tset(phi, on ? open0 : 0, now, on ? 380 : 0);
    read.textContent = on ? "open" : "rest";
    B.wake();
  }
  const hit = (p) => p[0] > bx[0] && p[0] < bx[1] && p[1] > by[0] && p[1] < by[1];
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";

  return {
    set: (v) => { open0 = clamp(v, 4, 16); if (on) { tset(phi, open0, performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-cooldown",
  means: "A time-lock box with a dial on its lid: point at it and the dial turns a full round, then the lid opens a crack.",
  rules: [1, 4, 8, 9],
  range: [6, 9, 13],
  tour: [[200, 120], [240, 190], null],
  mount,
});

})();
/* figure: ic-realyield */
(function () {
/**
 * ic-realyield: a validator node, a server block with two bays and a status
 * light, and an open tray in front of it already holding what it paid out.
 * At rest a coin stands half out of the slot in the node's face. The pointer
 * anywhere on it pushes the coin out and drops it into the tray, on the 700ms
 * tween: rewards come out of what the node earned, not out of thin air. The
 * slider is how many coins the tray already holds.
 */
const { Cam, fit, hull, open, poly, prism, proj, facing, rings, rrect, circ, ringAt, run, clamp, lerp, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid, place } = HL;

const NX0 = -50, NX1 = -4, NY = 26, NH = 62, R = 18, T = 7, ZC = 38;
const TX0 = 8, TX1 = 78, TY = 32, RIM = 14, WT = 4, LAND = [50, 8];
const HELD = [[26, -16], [24, 18], [62, -14]], CR = 11;
const V = [1, 1, 0.8165]; // toward the viewer

/** Clips a closed loop of world points to f(p) >= 0 (f linear). */
function clip(pts, f) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * t)); }
  });
  return out;
}

/** A coin: centre c, plane axes e1 e2, normal n, cut to f >= 0. Silhouette and its rim crease, as paths. */
function coin(P, c, e1, e2, n, f) {
  const ring = (r, s) => Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    return [0, 1, 2].map((i) => c[i] + r * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]) + s * n[i]);
  });
  const vis = Math.sign(n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) * T / 2;
  const pts = clip(ring(R, vis), f).concat(clip(ring(R, -vis), f));
  if (pts.length < 3) return { sil: "", crease: "" };
  const inner = ring(R - 3.4, vis), keep = inner.map((p) => f(p) >= 0);
  let s = keep.findIndex((k, i) => k && !keep[(i + 39) % 40]), run = [];
  if (s < 0) run = keep[0] ? inner.concat([inner[0]]) : [];
  else for (let i = s; keep[i % 40] && run.length < 40; i++) run.push(inner[i % 40]);
  return { sil: poly(hull(pts.map((p) => P(...p)))), crease: run.length > 1 ? open(run.map((p) => P(...p))) : "" };
}
/** A run of points ordered left to right on screen. */
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const ends = [[NX0, -NY, NH], [NX1, NY, 0], [NX0, NY, 0], [TX1, -TY, 0], [TX1, TY, 0], [TX0, TY, 0], [NX1, -NY, NH]];
  fit(C, ends, 200, 166);
  const P = proj(C), front = facing(C);
  let n = Math.round(value);

  const g = mk("g", {}, svg);
  // the node: a server block, two bays and a status light on its left face, a slot in its right face
  const [ring, inner] = rings(NX0, -NY, NX1, NY, 10, 2.2);
  put(solid(g), prism(P, front, ring, inner, 0, NH));
  const onLeft = (u, v) => P(u, NY, v), onRight = (u, v) => P(NX1, u, v);
  for (const v of [NH - 18, NH - 32]) mk("path", { d: poly(rrect(NX0 + 9, v - 4, NX1 - 16, v + 4, 4, 4).map((q) => onLeft(q.u, q.v))), class: "nf lo" }, g);
  place(mk("circle", { r: 4.2, class: "dot m" }, g), onLeft(NX1 - 9, NH - 25));
  mk("path", { d: poly(rrect(-4.5, ZC - R - 3, 4.5, ZC + R + 3, 4.5, 5).map((q) => onRight(q.u, q.v))), class: "nf" }, g);

  // the tray: its far half, then what it holds, then its near half over their feet
  const outer = rrect(TX0, -TY, TX1, TY, 12, 10), tin = rrect(TX0 + WT, -TY + WT, TX1 - WT, TY - WT, 12 - WT, 10);
  mk("path", { d: poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, RIM)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, tin, RIM)), class: "nf" }, g);
  mk("path", { d: open(ringAt(P, run(tin, (q) => !front(q)), 2)), class: "nf lo" }, g);
  const held = mk("g", {}, g);
  function fill() {
    held.replaceChildren();
    HELD.slice(0, n).sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([x, y]) => {
      const c = circ(CR, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
      put(solid(held), { sil: prism(P, front, c, null, 2, 2 + T).sil, crease: poly(ringAt(P, c.map((q) => ({ ...q, u: x + (q.u - x) * 0.75, v: y + (q.v - y) * 0.75 })), 2 + T)) });
    });
  }
  fill();
  const cn = solid(g);
  const iF = LR(ringAt(P, run(tin, front), RIM)), oT = LR(ringAt(P, run(outer, front), RIM)), oB = LR(ringAt(P, run(outer, front), 0));
  mk("path", { d: poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), class: "fo" }, g);
  mk("path", { d: open(oT), class: "nf lo" }, g);
  mk("path", { d: open(iF), class: "nf" }, g);
  mk("path", { d: open([oT[0], ...oB, oT[oT.length - 1]]), class: "nf sil" }, g);

  // the coin, upright, cut at the node's face: out of the slot, then down into the tray
  const t = tween(0), cut = (p) => p[0] - NX1;
  let drawn = NaN, on = false;
  function draw(k) {
    if (k === drawn) return;
    drawn = k;
    const x = lerp(NX1, LAND[0], Math.min(1, k * 1.25)), y = LAND[1] * k, z = lerp(ZC, 2 + R, k * k);
    put(cn, coin(P, [x, y, z], [1, 0, 0], [0, 0, 1], [0, 1, 0], cut));
  }
  cn.sil.classList.add("hi");

  const B = register(stage, (_dt, now) => { draw(tval(t, now)); return !tdone(t, now); });
  bag.add(B.unregister);

  // hit: the rest outline's box on screen, which never moves
  const q = ends.map((p) => P(...p)), bx = [Math.min(...q.map((p) => p[0])) - 8, Math.max(...q.map((p) => p[0])) + 8];
  const by = [Math.min(...q.map((p) => p[1])) - 8, Math.max(...q.map((p) => p[1])) + 8];
  function set(o) {
    if (o === on) return;
    on = o;
    tset(t, on ? 1 : 0, performance.now(), 0);
    read.textContent = on ? "paid" : "rest";
    B.wake();
  }
  const hit = (p) => p[0] > bx[0] && p[0] < bx[1] && p[1] > by[0] && p[1] < by[1];
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";

  return {
    set: (v) => { n = clamp(Math.round(v), 1, 3); fill(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-realyield",
  means: "A validator node with a coin half out of its face: point at it and the coin drops into the tray it pays into.",
  rules: [1, 4, 6, 9],
  range: [1, 2, 3],
  tour: [[170, 130], [250, 200], null],
  mount,
});

})();
/* figure: ic-audit */
(function () {
/**
 * ic-audit: an open ledger, two rounded pages rising from the spine, ruled
 * with entry lines. At rest a coin stands on the near page. The pointer
 * anywhere on the book sinks the coin into the page, on the 700ms tween; it
 * is drawn only above the paper, so it goes honestly, and the entry line under
 * it takes the bright stroke: burnt, and on the record. The slider is how much
 * of the coin stands above the page at rest.
 */
const { Cam, fit, hull, open, poly, proj, facing, rrect, run, seg, clamp, lerp, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const BX = 54, BY = 42, Z0 = 3, ZE = 14, R = 23, T = 7, CX = 4, CY = 21, ROWS = [11, 21, 31];
const V = [1, 1, 0.8165]; // toward the viewer

/** Clips a closed loop of world points to f(p) >= 0 (f linear). */
function clip(pts, f) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * t)); }
  });
  return out;
}

/** A coin: centre c, plane axes e1 e2, normal n, cut to f >= 0. Silhouette and its rim crease, as paths. */
function coin(P, c, e1, e2, n, f) {
  const ring = (r, s) => Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    return [0, 1, 2].map((i) => c[i] + r * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]) + s * n[i]);
  });
  const vis = Math.sign(n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) * T / 2;
  const pts = clip(ring(R, vis), f).concat(clip(ring(R, -vis), f));
  if (pts.length < 3) return { sil: "", crease: "" };
  const inner = ring(R - 3.4, vis), keep = inner.map((p) => f(p) >= 0);
  let s = keep.findIndex((k, i) => k && !keep[(i + 39) % 40]), run = [];
  if (s < 0) run = keep[0] ? inner.concat([inner[0]]) : [];
  else for (let i = s; keep[i % 40] && run.length < 40; i++) run.push(inner[i % 40]);
  return { sil: poly(hull(pts.map((p) => P(...p)))), crease: run.length > 1 ? open(run.map((p) => P(...p))) : "" };
}
/** The paper's height on a page: low at the spine (y = 0), curving up to the outer edge. */
const zp = (y) => lerp(Z0, ZE, Math.sqrt(Math.min(1, Math.abs(y) / BY)));
/** One page, from the spine to side s (-1 far, +1 near): a solid whose top follows the paper, and its crease. */
function page(P, front, s) {
  const y0 = s < 0 ? -BY : 0.6, y1 = s < 0 ? -0.6 : BY;
  const ring = rrect(-BX, y0, BX, y1, 5, 6), inner = rrect(-BX + 2.2, y0 + 2.2, BX - 2.2, y1 - 2.2, 2.8, 6);
  const top = (q) => P(q.u, q.v, zp(q.v));
  return { sil: poly(hull(ring.map((q) => P(q.u, q.v, 0)).concat(ring.map(top)))), crease: open(run(inner, front).map(top)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  const ends = [[-BX - 5, -BY - 5, ZE], [BX + 5, BY + 5, -4], [BX + 5, -BY - 5, ZE], [-BX - 5, BY + 5, -4], [CX, CY, zp(CY) + 2 * R * 0.75]];
  fit(C, ends, 200, 170);
  const P = proj(C), front = facing(C);
  let out = value;

  const g = mk("g", {}, svg);
  // the cover, a board under the pages that shows past them
  const cv = rrect(-BX - 5, -BY - 5, BX + 5, BY + 5, 11, 6);
  put(solid(g), { sil: poly(hull(cv.map((q) => P(q.u, q.v, -4)).concat(cv.map((q) => P(q.u, q.v, 0))))), crease: open(run(rrect(-BX - 3, -BY - 3, BX + 3, BY + 3, 9, 6), front).map((q) => P(q.u, q.v, 0))) });
  // the pages, far then near, each ruled with entry lines on the paper
  const lines = [];
  for (const s of [-1, 1]) {
    put(solid(g), page(P, front, s));
    // the page block's edge on the near side: leaves, as two dim lines
    if (s > 0) for (const z of [ZE * 0.3, ZE * 0.6]) mk("path", { d: open([P(-BX + 9, BY, z), P(BX - 6, BY, z), P(BX, BY - 6, z)]), class: "nf lo" }, g);
    for (const r of ROWS) lines.push(mk("path", { d: seg(P(-BX + 12, s * r, zp(r)), P(BX - 12, s * r, zp(r))), class: "nf lo" }, g));
  }
  const entry = lines[3 + ROWS.indexOf(CY)];

  // the coin, upright on the near page, drawn only above the paper
  const cn = solid(g), zc = (o) => zp(CY) + R * (2 * o - 1), z = tween(zc(out)), cut = (p) => p[2] - zp(CY);
  let drawn = NaN, on = false;
  function draw(zz) {
    if (zz === drawn) return;
    drawn = zz;
    put(cn, coin(P, [CX, CY, zz], [1, 0, 0], [0, 0, 1], [0, 1, 0], cut));
  }
  function light() { cn.sil.classList.toggle("hi", !on); entry.classList.toggle("hi", on); entry.classList.toggle("lo", !on); }

  const B = register(stage, (_dt, now) => { draw(tval(z, now)); return !tdone(z, now); });
  bag.add(B.unregister);

  // hit: the rest outline's box on screen, which never moves
  const q = ends.map((p) => P(...p)), bx = [Math.min(...q.map((p) => p[0])) - 8, Math.max(...q.map((p) => p[0])) + 8];
  const by = [Math.min(...q.map((p) => p[1])) - 8, Math.max(...q.map((p) => p[1])) + 8];
  function set(o) {
    if (o === on) return;
    on = o;
    tset(z, on ? zp(CY) - R - 4 : zc(out), performance.now(), 0);
    read.textContent = on ? "burnt" : "rest";
    light(); B.wake();
  }
  const hit = (p) => p[0] > bx[0] && p[0] < bx[1] && p[1] > by[0] && p[1] < by[1];
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  light(); read.textContent = "rest";

  return {
    set: (v) => { out = clamp(v, 0.3, 0.8); if (!on) { tset(z, zc(out), performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-audit",
  means: "An open ledger with a coin standing on it: point at it and the coin sinks into the page, and its entry line lights.",
  rules: [1, 4, 6, 10],
  range: [0.5, 0.65, 0.8],
  tour: [[200, 140], [250, 200], null],
  mount,
});

})();
/* figure: ic-apr */
(function () {
/**
 * ic-apr: a level meter standing on its own. A broad upright rounded body has
 * a deep channel down its face with a ruler of ticks beside it, and in the
 * channel a rounded level bar stands up from the floor, proud of the face:
 * the rate, the bright mark, filled high. Over the meter the level drops on a
 * spring, dips a little past its mark and settles lower: the rate moves, and
 * it can fall. The slider is how far it falls, in world units.
 *
 * The bar is a rounded solid of its own standing out of the face, painted
 * after the body and the channel it sits in. One spring on its height, and a
 * hit test on the body's resting box on screen, which never moves.
 */
const { Cam, fit, prism, proj, facing, rings, rrect, poly, open, clamp, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const X = 46, Y = 26, H = 92, U0 = -15, U1 = 13, G0 = 12, G1 = H - 12, BO = 7, REST = 62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value, over = false;

  const C = Cam(45, 0.5, 2.35);
  const ends = [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0], [-X, -Y, H], [X, Y + BO, 0]];
  fit(C, ends, 200, 164);
  const P = proj(C), front = facing(C);
  const onFace = (u, z) => P(u, Y, z);

  const g = mk("g", {}, svg);
  // the body: a broad upright rounded block
  const [ring, inner] = rings(-X, -Y, X, Y, 16, 2.2);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  // the channel down the face, its dim far wall, and the ruler beside it, long ticks every other
  mk("path", { d: poly(rrect(U0, G0, U1, G1, 8, 5).map((q) => onFace(q.u, q.v))), class: "nf" }, g);
  mk("path", { d: open([P(U0 + 2, Y - 4, G0 + 8), P(U0 + 2, Y - 4, G1 - 6)]), class: "nf lo" }, g);
  let d = "";
  for (let i = 0; i < 7; i++) {
    const z = G0 + 5 + (i * (G1 - G0 - 10)) / 6;
    const w = i % 2 ? 6 : 11;
    d += open([onFace(U0 - 5, z), onFace(U0 - 5 - w, z)]) + open([onFace(U1 + 5, z), onFace(U1 + 5 + w, z)]);
  }
  mk("path", { d, class: "nf lo" }, g);

  // the level bar, standing up from the channel's floor and proud of the face
  const tab = solid(g);
  tab.sil.classList.add("hi");
  const [tr, ti] = rings(U0 + 3.5, Y, U1 - 3.5, Y + BO, 6, 1.6);
  const sp = spring(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    put(tab, prism(P, front, tr, ti, G0 + 3, z));
  }

  const L = register(stage, (dt) => { const moving = stepS(sp, dt); draw(sp.x); return moving; });
  bag.add(L.unregister);

  // hit: the meter's rest box on screen, which never moves
  const q = ends.map((p) => P(...p)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const hit = ([x, y]) => x > Math.min(...xs) - 6 && x < Math.max(...xs) + 6 && y > Math.min(...ys) - 6 && y < Math.max(...ys) + 6;
  function aim() {
    sp.t = over ? REST - drop : REST;
    read.textContent = over ? "falls" : "rest";
    L.wake();
  }
  function setOn(v) { if (v !== over) { over = v; aim(); } }

  aim();
  draw(sp.x);
  bag.add(pointer(stage, { move: (p) => setOn(hit(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { drop = clamp(v, 24, 40); aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-apr",
  means: "A level meter with its slider set high: point at it and the level drops on a spring and settles lower.",
  rules: [1, 4, 8, 9],
  range: [26, 33, 40],
  tour: [[200, 150], [240, 200], null],
  mount,
});

})();
/* figure: ic-scam */
(function () {
/**
 * ic-scam: a phishing hook with a coin for bait. The hook is one thick round
 * wire bent in a plane that faces the viewer: an eye, a shank, the bend, and a
 * point with a barb. A chunky coin, the bright mark, sits as bait in the bowl
 * of the bend, behind the wire. Over the icon the coin pulls away out of the
 * hook, on the 700ms tween, and the hook is left empty. The slider is how far
 * the coin gets away.
 *
 * The wire is a tube: its outline is the centreline, projected, offset by the
 * tube's radius on screen, with one dim crease along it. The coin is painted
 * first, the hook over it, so the bowl wraps honestly in front of the bait.
 */
const { Cam, fit, fillet, hull, open, poly, proj, clamp, lerp, tween, tset, tval, tdone, disposer, mk, pointer, register } = HL;

const K = Math.SQRT1_2, TW = 7.5, RB = 29, ZB = 37, ZT = 92, ZP = 74, RE = 12, CR = 22, CT = 9;
/** The turned frame: u across the screen, w toward the viewer, z up, as a world point. */
const W = (u, w, z) => [(u + w) * K, (w - u) * K, z];

/** A tube round a screen polyline q, half widths ws: [outer, inner] offset lines. */
function sides(q, ws) {
  const n = q.map((_, i) => {
    const a = q[Math.max(i - 1, 0)], b = q[Math.min(i + 1, q.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
  });
  return [1, -1].map((s) => q.map((p, i) => [p[0] + s * n[i][0] * ws[i], p[1] + s * n[i][1] * ws[i]]));
}
/** A coin facing the viewer in the turned frame, turned by tu: silhouette and rim crease. */
function coin(P, u, z) {
  const tu = 0.3, e1 = [Math.cos(tu), -Math.sin(tu), 0], n = [Math.sin(tu), Math.cos(tu), 0];
  const ring = (r, s) => Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2;
    return P(...W(u + r * Math.cos(a) * e1[0] + s * n[0], -TW - CT + r * Math.cos(a) * e1[1] + s * n[1], z + r * Math.sin(a)));
  });
  return { sil: poly(hull(ring(CR, CT / 2).concat(ring(CR, -CT / 2)))), crease: poly(ring(CR - 3.2, CT / 2)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let away = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [W(-RE - TW, 0, 0), W(2 * RB + TW + 6, 0, ZT + 2 * RE + TW), W(RB + 66 + CR, -TW - CT, 0)], 222, 166);
  const P = proj(C), S = (u, z) => P(...W(u, 0, z));

  // the centreline: shank down from the eye, round the bend, up the point
  const line = [], ws = [];
  for (let z = ZT; z > ZB; z -= 4) { line.push([0, z]); ws.push(TW); }
  for (let k = 0; k <= 24; k++) { const a = Math.PI + (k / 24) * Math.PI; line.push([RB + RB * Math.cos(a), ZB + RB * Math.sin(a)]); ws.push(TW); }
  for (let z = ZB + 3; z <= ZP; z += 3) { line.push([2 * RB, z]); ws.push(lerp(TW, 1.6, clamp((z - ZP + 20) / 20, 0, 1))); }
  const [outer, inner] = sides(line.map(([u, z]) => S(u, z)), ws.map((w) => w * C.S));
  // the barb: from the point's inner side near the tip, back and down toward the shank
  const iTop = line.findIndex(([u, z]) => u === 2 * RB && z >= ZP - 9), iLow = line.findIndex(([u, z]) => u === 2 * RB && z >= ZP - 16);
  const spike = S(2 * RB - TW - 5, ZP - 21);
  const inn = inner.slice(0, iLow).concat([spike], inner.slice(iTop));
  const outline = outer.concat(inn.reverse());
  const rr = outline.map((_, i) => (outline[i] === spike ? 4 : i === outer.length - 1 || i === outer.length ? 3 : 2));
  // the eye: a ring of the same wire, round the top of the shank
  const eye = Array.from({ length: 41 }, (_, k) => { const a = -Math.PI / 2 + (k / 40) * Math.PI * 2; return S(RE * Math.cos(a), ZT + RE + RE * Math.sin(a)); });
  const [eo, ei] = sides(eye, eye.map(() => TW * C.S));

  const g = mk("g", {}, svg);
  const cn = { sil: mk("path", { class: "sil hi" }, g), cr: mk("path", { class: "nf lo" }, g) };
  mk("path", { d: poly(fillet(outline, rr, 3)), class: "sil" }, g);
  mk("path", { d: open(sides(line.slice(0, -8).map(([u, z]) => S(u, z)), ws.map((w) => w * C.S * 0.45))[0]), class: "nf lo" }, g);
  mk("path", { d: poly(eo), class: "sil" }, g);
  mk("path", { d: poly(ei), class: "sil nf" }, g);
  mk("path", { d: open(sides(eye, eye.map(() => TW * C.S * 0.45))[0]), class: "nf lo" }, g);

  const t = tween(0);
  let drawn = NaN, on = false;
  function draw(s) {
    if (s === drawn) return;
    drawn = s;
    const c = coin(P, lerp(RB, RB + away, s), lerp(ZB + 3, CR + 2, s));
    cn.sil.setAttribute("d", c.sil); cn.cr.setAttribute("d", c.crease);
  }
  const B = register(stage, (_dt, now) => { draw(tval(t, now)); return !tdone(t, now); });
  bag.add(B.unregister);

  // hit: the hook's and the bait's rest box on screen, which never moves
  const q = [S(-RE - TW, ZT + 2 * RE + TW), S(2 * RB + TW, 0), S(-TW, 0)], xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const hit = ([x, y]) => x > Math.min(...xs) - 10 && x < Math.max(...xs) + 10 && y > Math.min(...ys) - 10 && y < Math.max(...ys) + 10;
  function set(o) {
    if (o === on) return;
    on = o;
    tset(t, on ? 1 : 0, performance.now(), 0);
    read.textContent = on ? "away" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  draw(0); read.textContent = "rest";

  return {
    set: (v) => { away = clamp(v, 58, 66); drawn = NaN; draw(tval(t, performance.now())); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-scam",
  means: "A fishing hook with a coin for bait in its bend: point at it and the coin pulls safely away, leaving the hook empty.",
  rules: [1, 4, 6, 9],
  range: [58, 62, 66],
  tour: [[190, 170], [230, 220], null],
  mount,
});

})();
/* figure: ic-nomin */
(function () {
/**
 * ic-nomin: a vault, and one small coin is enough. A deep rounded safe stands
 * on its own: a door set in its right face with a round dial standing out of
 * it, and a coin slot in its top. One small coin stands over the slot, its
 * foot just in. The pointer anywhere on the vault drops the coin in, on the
 * 700ms tween; it is drawn only above the top, so it sinks honestly, and the
 * bright passes from the coin to the slot that took it. The slider is how far
 * the coin stands out of the slot at rest.
 */
const { Cam, fit, hull, open, poly, prism, proj, facing, rings, rrect, clamp, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const X = 40, Y = 36, H = 72, R = 17, T = 6, SL = 21, SW = 4.5, DR = 16, DT = 7, DZ = 35;
const V = [1, 1, 0.8165]; // toward the viewer

/** Clips a closed loop of world points to f(p) >= 0 (f linear). */
function clip(pts, f) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * t)); }
  });
  return out;
}
/** A disc of radius r and thickness t: centre c, plane axes e1 e2, normal n, cut to f >= 0. Silhouette and its rim crease. */
function disc(P, c, e1, e2, n, r, t, f) {
  const ring = (rr, s) => Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    return [0, 1, 2].map((i) => c[i] + rr * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]) + s * n[i]);
  });
  const vis = Math.sign(n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) * t / 2;
  const pts = clip(ring(r, vis), f).concat(clip(ring(r, -vis), f));
  if (pts.length < 3) return { sil: "", crease: "" };
  const inner = ring(r - 2.8, vis), keep = inner.map((p) => f(p) >= 0);
  let s = keep.findIndex((k, i) => k && !keep[(i + 39) % 40]), run = [];
  if (s < 0) run = keep[0] ? inner.concat([inner[0]]) : [];
  else for (let i = s; keep[i % 40] && run.length < 40; i++) run.push(inner[i % 40]);
  return { sil: poly(hull(pts.map((p) => P(...p)))), crease: run.length > 1 ? open(run.map((p) => P(...p))) : "" };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const ends = [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0], [X + DT, 0, DZ - DR], [0, 0, H + R * 2]];
  fit(C, ends, 200, 168);
  const P = proj(C), front = facing(C);
  let out = value;

  const g = mk("g", {}, svg);
  // the safe: a deep rounded body, and the door set in its right face
  const [ring, inner] = rings(-X, -Y, X, Y, 13, 2.2);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  const onFace = (v, z) => P(X, v, z);
  mk("path", { d: poly(rrect(-Y + 9, 9, Y - 9, H - 9, 8, 5).map((q) => onFace(q.u, q.v))), class: "nf lo" }, g);
  // the dial: a round boss standing out of the door, its rim crease and its pointer
  put(solid(g), disc(P, [X + DT / 2, 0, DZ], [0, 1, 0], [0, 0, 1], [1, 0, 0], DR, DT, () => 1));
  mk("path", { d: open([P(X + DT, 0, DZ), P(X + DT, 0, DZ + DR - 6)]), class: "nf" }, g);
  // the combination scale round the dial, on the door
  let d = "";
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a); d += open([DR + 3, DR + 8].map((r) => onFace(r * c, DZ + r * s))); }
  mk("path", { d, class: "nf lo" }, g);
  // the slot in the top: an opening and the dim far wall inside it
  const slot = mk("path", { d: poly(rrect(-SL, -SW, SL, SW, SW, 5).map((q) => P(q.u, q.v, H))), class: "nf" }, g);
  mk("path", { d: open([P(-SL + SW, -SW + 1.4, H - 2), P(SL - SW, -SW + 1.4, H - 2)]), class: "nf lo" }, g);

  // the coin, upright in the slot's plane, drawn only above the top
  const cn = solid(g);
  const zc = (o) => H + R * (2 * o - 1), z = tween(zc(out));
  let drawn = NaN, on = false;
  function draw(zz) {
    if (zz === drawn) return;
    drawn = zz;
    put(cn, disc(P, [0, 0, zz], [1, 0, 0], [0, 0, 1], [0, 1, 0], R, T, (p) => p[2] - H));
  }
  function light() { cn.sil.classList.toggle("hi", !on); slot.classList.toggle("hi", on); }

  const B = register(stage, (_dt, now) => { draw(tval(z, now)); return !tdone(z, now); });
  bag.add(B.unregister);

  // hit: the vault's rest outline on screen, which never moves
  const q = ends.map((p) => P(...p)), bx = [Math.min(...q.map((p) => p[0])) - 8, Math.max(...q.map((p) => p[0])) + 8];
  const by = [Math.min(...q.map((p) => p[1])) - 8, Math.max(...q.map((p) => p[1])) + 8];
  function set(o) {
    if (o === on) return;
    on = o;
    tset(z, on ? H - R - 4 : zc(out), performance.now(), 0);
    read.textContent = on ? "in" : "rest";
    light(); B.wake();
  }
  const hit = (p) => p[0] > bx[0] && p[0] < bx[1] && p[1] > by[0] && p[1] < by[1];
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  light(); read.textContent = "rest";

  return {
    set: (v) => { out = clamp(v, 0.6, 1); if (!on) { tset(z, zc(out), performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-nomin",
  means: "A vault with one small coin over its slot: point at it and the coin drops in. One coin is enough.",
  rules: [1, 4, 6, 9],
  range: [0.7, 0.85, 1],
  tour: [[200, 150], [250, 210], null],
  mount,
});

})();
window.__hlBoot();
