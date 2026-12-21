/* XPHERE line figures for union.html — built by _src/hairline_build.py */
/* figure: ic-layers */
(function () {
/**
 * ic-layers: three rounded layers, each smaller than the one under it and set
 * back toward the far right, with a thin gap of daylight between them. The
 * top layer carries the bright edge. Over the icon the stack opens into an
 * exploded view, each layer lifting on its own spring and settling; leaving
 * closes it. The slider is the exploded gap, in world units.
 *
 * The pattern: one answer. The hit test is the rest pose's screen box, which
 * never moves; the layers are painted bottom to top, so an upper one covers
 * the one under it.
 */
const { Cam, fit, proj, facing, prism, rings, spring, stepS, mk, pointer, put, register, disposer, solid } = HL;

// each layer: centre x, centre y, half-width along x, half-depth along y
const L = [[0, 0, 46, 36], [5, -7, 37, 28], [10, -14, 28, 20]];
const T = 11, R = 9, B = 1.8, GAP0 = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value, over = false;
  const zAt = (k, g) => k * (T + g);

  const C = Cam(45, 0.5, 2.6);
  const corners = (k, z) => {
    const [cx, cy, hx, hy] = L[k];
    return [[cx - hx, cy - hy, z], [cx + hx, cy + hy, z], [cx + hx, cy - hy, z], [cx - hx, cy + hy, z]];
  };
  fit(C, [...corners(0, 0), ...corners(2, zAt(2, 24) + T)], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const layers = L.map(([cx, cy, hx, hy], k) => {
    const [ring, inner] = rings(cx - hx, cy - hy, cx + hx, cy + hy, R, B);
    return { ring, inner, el: solid(g), sp: spring(zAt(k, GAP0)), drawn: NaN };
  });
  layers[2].el.sil.classList.add("hi");

  function draw() {
    for (const l of layers) {
      if (l.sp.x === l.drawn) continue;
      l.drawn = l.sp.x;
      put(l.el, prism(P, front, l.ring, l.inner, l.sp.x, l.sp.x + T));
    }
  }

  const loop = register(stage, (dt) => {
    let m = false;
    for (const l of layers) if (stepS(l.sp, dt)) m = true;
    draw();
    return m;
  });
  bag.add(loop.unregister);

  // the hit area: the rest pose's box on screen, padded; it never moves
  const rest = [0, 1, 2].flatMap((k) => corners(k, zAt(k, GAP0)).concat(corners(k, zAt(k, GAP0) + T))).map((p) => P(...p));
  const xs = rest.map((p) => p[0]), ys = rest.map((p) => p[1]);
  const box = [Math.min(...xs) - 10, Math.min(...ys) - 10, Math.max(...xs) + 10, Math.max(...ys) + 10];
  const inside = ([x, y]) => x > box[0] && x < box[2] && y > box[1] && y < box[3];

  function retarget() {
    layers.forEach((l, k) => { l.sp.t = zAt(k, over ? gap : GAP0); });
    read.textContent = over ? "split" : "rest";
    loop.wake();
  }

  draw();
  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: (p) => { const o = inside(p); if (o !== over) { over = o; retarget(); } },
    leave: () => { over = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { gap = v; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-layers",
  means: "Three rounded layers stacked smaller to the top: over the icon they open into an exploded stack and settle.",
  rules: [1, 5, 8, 9],
  range: [12, 18, 24],
  tour: [[200, 150], [240, 190], null],
  mount,
});

})();
/* figure: ic-validate */
(function () {
/**
 * ic-validate: a rounded block, and a stamp hanging over it: a square foot, a
 * round neck and a round knob. At rest the knob carries the bright edge. Over
 * the icon the stamp presses down onto the block's top and lifts again; when
 * it lifts, the block is validated: its edge takes the bright stroke and the
 * stamp's footprint stays printed on its top. The slider is the stamp's lift.
 *
 * The pattern: one answer, as a chain of two 700ms tweens (down, then up).
 * The hit test is the rest pose's screen box, which never moves.
 */
const { Cam, circ, extremes, seg, fit, proj, facing, prism, rings, poly, ringAt, tween, tset, tval, tdone, mk, pointer, put, register, disposer, solid } = HL;

const BH = 30, BX = 34, BR = 10;                  // the block: half-width, height, corner
const FX = 18, FT = 8, NR = 6, NH = 12, KR = 13, KH = 11;   // stamp: foot half-width and thickness, neck, knob

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, over = false, done = false, down = false;

  const C = Cam(45, 0.5, 2.65);
  const top = BH + 30 + FT + NH + KH;
  fit(C, [[-BX, -BX, 0], [BX, BX, 0], [BX, -BX, 0], [-BX, BX, 0], [-KR, -KR, top], [KR, -KR, top], [-KR, KR, top]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [br, bi] = rings(-BX, -BX, BX, BX, BR, 2);
  const block = solid(g);
  put(block, prism(P, front, br, bi, 0, BH));
  const [fr, fi] = rings(-FX, -FX, FX, FX, 7, 1.4);
  // the target: the foot's outline, dashed on the block's top, and dashed drops to it; the press turns it into a print
  const print = mk("path", { class: "nf dash", d: poly(ringAt(P, fi, BH)) }, g);
  const drops = mk("path", { class: "nf dash" }, g);
  const ends = extremes(P, fr).slice(0, 2);
  const foot = solid(g), neck = solid(g), knob = solid(g);
  const nr = circ(NR, 24), kr = circ(KR, 28), ki = circ(KR - 1.6, 28);
  const press = tween(0);
  let drawn = NaN;

  function draw(p) {
    const z = BH + lift * (1 - p);
    if (z === drawn) return;
    drawn = z;
    drops.setAttribute("d", z - BH > 3 ? ends.map((q) => seg(P(q.u, q.v, BH), P(q.u, q.v, z))).join("") : "");
    put(foot, prism(P, front, fr, fi, z, z + FT));
    put(neck, prism(P, front, nr, nr, z + FT, z + FT + NH));
    put(knob, prism(P, front, kr, ki, z + FT + NH, z + FT + NH + KH));
  }
  function mark(v) {
    done = v;
    block.sil.classList.toggle("hi", v);
    knob.sil.classList.toggle("hi", !v);
    print.setAttribute("class", v ? "nf hi" : "nf dash");
  }

  const loop = register(stage, (_dt, now) => {
    draw(tval(press, now));
    if (down && tdone(press, now)) { down = false; tset(press, 0, now, 0); mark(true); }
    return down || !tdone(press, now);
  });
  bag.add(loop.unregister);

  // the hit area: the rest pose's box on screen, padded; it never moves
  const rest = [[-BX, -BX, 0], [BX, BX, 0], [BX, -BX, 0], [-BX, BX, 0], [-KR, -KR, BH + value + FT + NH + KH], [KR, KR, BH + value + FT + NH + KH]].map((q) => P(...q));
  const xs = rest.map((q) => q[0]), ys = rest.map((q) => q[1]);
  const box = [Math.min(...xs) - 10, Math.min(...ys) - 10, Math.max(...xs) + 10, Math.max(...ys) + 10];
  const inside = ([x, y]) => x > box[0] && x < box[2] && y > box[1] && y < box[3];

  function enter(o) {
    if (o === over) return;
    over = o;
    const now = performance.now();
    down = o;
    tset(press, o ? 1 : 0, now, 0);
    if (!o) mark(false);
    read.textContent = o ? "stamp" : "rest";
    loop.wake();
  }

  draw(0);
  mark(false);
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => enter(inside(p)), leave: () => enter(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; drawn = NaN; draw(tval(press, performance.now())); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-validate",
  means: "A stamp over a block: over the icon it presses down and lifts, and the block takes the bright edge, validated.",
  rules: [1, 4, 5, 8],
  range: [20, 25, 30],
  tour: [[200, 120], [200, 210], null],
  mount,
});

})();
/* figure: ic-decline */
(function () {
/**
 * ic-decline: five rounded columns in a row, tallest first, each one about a
 * quarter shorter than the one before it: emission falling year on year. The
 * first, tallest column carries the bright edge. Over the icon every column
 * eases lower by the yearly rate, staggered outward from the column nearest
 * the pointer, then settles. The slider is that rate.
 *
 * The pattern: discrete items on the 700ms tween, a stagger by distance
 * (rule 02), and a hit test on the rest pose: the rest box decides whether
 * the icon is hovered, the rest centres decide where the stagger starts.
 */
const { Cam, fit, proj, facing, prism, rings, tween, tset, tval, tdone, mk, pointer, put, register, disposer, solid } = HL;

const N = 5, CW = 22, PITCH = 28, H0 = 84, DECAY = 0.7372, CR = 6, CB = 1.6, STEP = 45;
const REST = Array.from({ length: N }, (_, i) => H0 * Math.pow(DECAY, i));
const X = (i) => i * PITCH;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rate = value, over = false;

  const C = Cam(45, 0.5, 2.2);
  const h = CW / 2;
  fit(C, [[X(0) - h, -h, 0], [X(N - 1) + h, h, 0], [X(N - 1) + h, -h, 0], [X(0) - h, h, 0], [X(0) - h, -h, H0], [X(N - 1) + h, -h, REST[N - 1]]], 200, 166);
  const P = proj(C), front = facing(C);

  // back to front: ascending x, which is the order of the row
  const g = mk("g", {}, svg);
  const cols = REST.map((z, i) => {
    const [ring, inner] = rings(X(i) - h, -h, X(i) + h, h, CR, CB);
    return { ring, inner, el: solid(g), tw: tween(z), drawn: NaN };
  });
  cols[0].el.sil.classList.add("hi");

  const loop = register(stage, (_dt, now) => {
    let m = false;
    for (const c of cols) {
      const z = tval(c.tw, now);
      if (z !== c.drawn) { c.drawn = z; put(c.el, prism(P, front, c.ring, c.inner, 0, z)); }
      if (!tdone(c.tw, now)) m = true;
    }
    return m;
  });
  bag.add(loop.unregister);

  // rest pose only: its padded screen box, and each column's rest centre on screen
  const pts = cols.flatMap((_, i) => [[X(i) - h, -h, 0], [X(i) + h, h, 0], [X(i) + h, -h, 0], [X(i) - h, h, 0], [X(i) - h, -h, REST[i]]]).map((q) => P(...q));
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const box = [Math.min(...xs) - 10, Math.min(...ys) - 10, Math.max(...xs) + 10, Math.max(...ys) + 10];
  const mid = cols.map((_, i) => P(X(i), 0, REST[i] / 2)[0]);
  const nearest = (x) => mid.reduce((b, m, i) => (Math.abs(m - x) < Math.abs(mid[b] - x) ? i : b), 0);

  let from = 0;
  function retarget(o, x) {
    if (o === over) return;
    over = o;
    if (o) from = nearest(x);
    const now = performance.now();
    cols.forEach((c, i) => tset(c.tw, REST[i] * (o ? 1 - rate : 1), now, Math.abs(i - from) * STEP));
    read.textContent = o ? "decline" : "rest";
    loop.wake();
  }

  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: ([x, y]) => retarget(x > box[0] && x < box[2] && y > box[1] && y < box[3], x),
    leave: () => retarget(false, 0),
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { rate = v; if (over) { over = false; retarget(true, mid[from]); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-decline",
  means: "Five columns stepping down, each a quarter lower than the last: over the icon they all ease lower, one after another.",
  rules: [1, 2, 5, 8],
  range: [0.15, 0.26, 0.36],
  tour: [[150, 130], [260, 220], null],
  mount,
});

})();
/* figure: ic-rack */
(function () {
/**
 * Ic-rack: a server rack at icon size. A rounded cabinet under a cap holds
 * four thick server units on rails, each with a status light. At rest the
 * third unit stands a little ajar and its light is the bright mark. Over the
 * rack, that unit slides out on its rails toward the viewer and takes the
 * bright edge. The slider is how far it slides out.
 *
 * The pattern: one simple answer. One tween, and a hit test on the rack's
 * resting box on screen, which never moves.
 */
const {
  Cam, facing, fit, hull, open, poly, proj, prism, put, ringAt, rings, rrect, run, seg,
  solid, tdone, tset, tval, tween, disposer, mk, place, pointer, register,
} = HL;

const X0 = 0, X1 = 88, Y0 = 0, Y1 = 56, T = 3.2, ZW = 75, ZC = 79;
const N = 4, UX0 = T, UX1 = X1 - T - 0.3, WI = X1 - T - 0.9, UY0 = T + 1, UY1 = Y1 - 1, UW = UX1 - UX0;
const UH = 14, PITCH = 17, Z0 = 5, PICK = 2, AJAR = 5, LMAX = 40;

const zb = (i) => Z0 + i * PITCH;

/** Unit i slid out by s: its solid, its rail, the vents and the light on its face. */
function pose(P, front, ring, inner, i, s) {
  const Ps = (x, y, z) => P(x, y + s, z), z0 = zb(i);
  const face = (u, v) => P(UX0 + u, UY1 + s, z0 + v);
  const slot = rrect(5, 4.2, UW - 17, UH - 4.2, 2.4, 4);
  return {
    body: prism(Ps, front, ring, inner, z0, z0 + UH),
    rail: s > 3 ? seg(P(UX1, Y1, z0 + UH / 2), P(UX1, UY1 + s - 2, z0 + UH / 2)) : "",
    vents: poly(slot.map((q) => face(q.u, q.v))),
    led: face(UW - 8.5, UH / 2),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pull = value;

  const C = Cam(45, 0.5, 2.5), out = UY1 + LMAX;
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, ZC], [X0, Y0, ZC], [UX0, out, zb(PICK) + UH], [UX0, out, zb(PICK)], [UX1, out, zb(PICK)]], 200, 166);
  const P = proj(C), front = facing(C);
  const shell = rings(X0, Y0, X1, Y1, 2.6, 1);
  const g = mk("g", {}, svg);

  // far: the shell, the left jamb and the floor's front edge
  mk("path", { d: poly(hull(ringAt(P, shell[0], 0).concat(ringAt(P, shell[0], ZW)))), class: "sil" }, g);
  mk("path", { d: seg(P(T, Y1, Z0 - 1.5), P(T, Y1, ZW)), class: "nf lo" }, g);
  mk("path", { d: seg(P(T, Y1, Z0 - 1.5), P(WI, Y1, Z0 - 1.5)), class: "nf lo" }, g);

  const [ur, ui] = rings(UX0, UY0, UX1, UY1, 2.2, 1.2);
  const units = [];
  for (let i = 0; i < N; i++) {
    const grp = mk("g", {}, g), body = solid(grp);
    const rail = mk("path", { class: "nf lo" }, grp), vents = mk("path", { class: "nf lo" }, grp);
    const led = mk("circle", { r: 4, class: i === PICK ? "dot" : "dot m" }, grp);
    units.push({ body, rail, vents, led, s: tween(i === PICK ? AJAR : 0), last: NaN });
  }

  // near: the right wall, opaque over the units' inner ends, its jamb and outer edge restroked; then the cap
  const [wr] = rings(WI, Y0, X1, Y1, 1.5, 0.6);
  mk("path", { d: poly(hull(ringAt(P, wr, 0).concat(ringAt(P, wr, ZW)))), class: "fo" }, g);
  mk("path", { d: seg(P(WI, Y1, 0), P(WI, Y1, ZW)), class: "nf" }, g);
  const foot = ringAt(P, run(shell[0], (q) => front(q) && q.u > WI - 1), 0);
  const fr = foot[0][0] > foot[foot.length - 1][0] ? foot : foot.slice().reverse();
  mk("path", { d: open([...fr.slice().reverse(), P(X1, Y0 + 2.6, ZW)]), class: "nf sil" }, g);
  const [cr, ci] = rings(X0 - 0.8, Y0 - 0.8, X1 + 0.8, Y1 + 0.8, 3.4, 1.6);
  put(solid(g), prism(P, front, cr, ci, ZW, ZC));

  // Hit test: the rack's resting box on screen. It never moves, so nothing here reads a tween.
  const rest = [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, ZC], [X1, Y1, ZC], [X1, Y0, ZC], [X0, Y1, ZC]].map((p) => P(...p));
  const bx = [Math.min(...rest.map((p) => p[0])), Math.max(...rest.map((p) => p[0])), Math.min(...rest.map((p) => p[1])), Math.max(...rest.map((p) => p[1]))];
  const hit = ([x, y]) => x > bx[0] - 6 && x < bx[1] + 6 && y > bx[2] - 6 && y < bx[3] + 6;

  function draw(u, i, s) {
    if (s === u.last) return;
    u.last = s;
    const q = pose(P, front, ur, ui, i, s);
    put(u.body, q.body);
    u.rail.setAttribute("d", q.rail);
    u.vents.setAttribute("d", q.vents);
    place(u.led, q.led);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    units.forEach((u, i) => { draw(u, i, tval(u.s, now)); if (!tdone(u.s, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  let on = false;
  function aim() {
    tset(units[PICK].s, on ? pull : AJAR, performance.now(), 0);
    units[PICK].body.sil.classList.toggle("hi", on);
    read.textContent = on ? "slide" : "rest";
    B.wake();
  }
  function setOn(v) { if (v !== on) { on = v; aim(); } }

  aim();
  bag.add(pointer(stage, { move: (p) => setOn(hit(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { pull = v; if (on) aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-rack",
  means: "A server rack of four units, each with a status light: over it, the unit standing ajar slides out on its rails.",
  rules: [1, 4, 5, 6],
  range: [24, 32, 40],
  tour: [[200, 160], [200, 210], null],
  mount,
});

})();
/* figure: ic-ballot */
(function () {
/**
 * Ic-ballot: a ballot box at icon size. A rounded box under a lid with a slot
 * in it, and a ballot card standing half in the slot, its mark the bright dot.
 * Over the box, the card drops in through the slot and the slot takes the
 * bright edge. The slider is how far the card drops.
 *
 * The pattern: one simple answer. One tween, and a hit test on the figure's
 * resting box on screen, which never moves. The card is cut at the lid's top,
 * so what has gone into the box is never drawn over it.
 */
const {
  Cam, clamp, facing, fit, poly, proj, prism, put, rings, rrect, seg,
  solid, tdone, tset, tval, tween, disposer, mk, place, pointer, register,
} = HL;

const X1 = 92, Y1 = 70, ZB = 52, ZT = 62, YC = Y1 / 2;
const CU0 = 20, CU1 = 72, CH = 70, UP = 44, SL = [15, YC - 4.5, 77, YC + 4.5];

/** The card dropped by d: its back, its face (cut at the lid), and its mark and rule, or nothing once they are in. */
function card(P, d) {
  const top = ZT + UP - d, bot = top - CH;
  const shape = rrect(CU0, bot, CU1, top, 4, 4).map((q) => [q.u, Math.max(q.v, ZT)]);
  const at = (y) => (p) => P(p[0], y, p[1]);
  const shown = top > ZT + 1;
  return {
    back: shown ? poly(shape.map(at(YC - 1))) : "",
    face: shown ? poly(shape.map(at(YC + 1))) : "",
    rule: top - 15 > ZT + 2 ? seg(P(CU0 + 17, YC + 1, top - 15), P(CU1 - 7, YC + 1, top - 15)) : "",
    mark: P(CU0 + 10, YC + 1, top - 15),
    markIn: top - 15 > ZT + 4,
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value;

  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [0, 0, ZT], [CU0, YC, ZT + UP], [CU1, YC, ZT + UP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the box, then its lid, a little wider, then the slot cut in the lid
  const [br, bi] = rings(0, 0, X1, Y1, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, ZB));
  const [lr, li] = rings(-2, -2, X1 + 2, Y1 + 2, 6, 1.8);
  const lid = solid(g);
  put(lid, prism(P, front, lr, li, ZB, ZT));
  const slot = mk("path", { d: poly(rrect(...SL, 4.5, 4).map((q) => P(q.u, q.v, ZT))), class: "nf" }, g);
  mk("path", { d: seg(P(SL[0] + 4, YC, ZT), P(SL[2] - 4, YC, ZT)), class: "nf lo" }, g);

  // the card, standing in the slot
  const back = mk("path", { class: "lo" }, g), face = mk("path", { class: "sil" }, g);
  const rule = mk("path", { class: "nf lo" }, g);
  const mark = mk("circle", { r: 4.2, class: "dot" }, g);

  // Hit test: the figure's resting box on screen. It never moves, so nothing here reads a tween.
  const pts = [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [0, 0, ZT], [X1, 0, ZT], [0, Y1, ZT], [CU0, YC, ZT + UP], [CU1, YC, ZT + UP]].map((p) => P(...p));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const hit = ([x, y]) => x > Math.min(...xs) - 6 && x < Math.max(...xs) + 6 && y > Math.min(...ys) - 6 && y < Math.max(...ys) + 6;

  const tw = tween(0);
  let last = NaN;
  function draw(d) {
    if (d === last) return;
    last = d;
    const q = card(P, clamp(d, 0, CH));
    back.setAttribute("d", q.back);
    face.setAttribute("d", q.face);
    rule.setAttribute("d", q.rule);
    place(mark, q.mark);
    mark.setAttribute("r", q.markIn ? 4.2 : 0);
  }

  const B = register(stage, (_dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(B.unregister);

  let on = false;
  function aim() {
    tset(tw, on ? drop : 0, performance.now(), 0);
    slot.classList.toggle("hi", on);
    mark.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? "cast" : "rest";
    B.wake();
  }
  function setOn(v) { if (v !== on) { on = v; aim(); } }

  aim();
  bag.add(pointer(stage, { move: (p) => setOn(hit(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { drop = v; if (on) aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-ballot",
  means: "A ballot box with a card standing half in its slot: over it, the card drops in through the slot.",
  rules: [1, 4, 5, 6],
  range: [34, 40, 46],
  tour: [[200, 120], [200, 200], null],
  mount,
});

})();
/* figure: ic-gauge */
(function () {
/**
 * Ic-gauge: a dial gauge at icon size. A squat round instrument lies face up:
 * a bezel round its face, dim tick marks on a sweep, a band marking the high
 * zone, and a needle on a hub whose cap is the bright mark. Over the gauge
 * the needle swings across, on a spring, into the high zone and takes the
 * bright edge. The slider is how far it swings, in degrees.
 *
 * The pattern: one simple answer. One spring, and a hit test on the gauge's
 * resting box on screen, which never moves.
 */
const {
  Cam, fillet, fit, poly, proj, prism, put, rad, ringAt, rrect, run, seg, solid, spring, stepS,
  disposer, facing, mk, open, place, pointer, register,
} = HL;

const R = 62, H = 20, B = 6, F = H - 4, HR = 8, HH = 6, LO = 212, HI = -32, REST = 196;
const TICKS = 9, ZONE = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;

  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R, -R, H + HH]], 200, 166);
  const P = proj(C), front = facing(C);
  // a dial direction: angle 0 points right on screen, 90 away from the viewer
  const dir = (deg, r) => { const c = Math.cos(rad(deg)) * r, s = Math.sin(rad(deg)) * r; return [(c - s) / Math.SQRT2, (-c - s) / Math.SQRT2]; };
  const on = (deg, r, z) => P(...dir(deg, r), z);
  const g = mk("g", {}, svg);

  // the body: a round, squat solid whose crease is the bezel's inner edge
  const ring = rrect(-R, -R, R, R, R, 14), inner = rrect(-R + B, -R + B, R - B, R - B, R - B, 14);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  // the bezel's inner edge all round, and the seam where the sunken face meets it, far side only
  mk("path", { d: poly(ringAt(P, inner, H)), class: "nf" }, g);
  mk("path", { d: open(ringAt(P, run(inner, (q) => !front(q)), F)), class: "nf lo" }, g);

  // the face: dim ticks on the sweep, and a band along its high end
  const ticks = [];
  for (let i = 0; i < TICKS; i++) {
    const a = LO + ((HI - LO) * i) / (TICKS - 1), r0 = i % 2 ? 0.66 : 0.56;
    ticks.push(seg(on(a, R * r0, F), on(a, R * 0.74, F)));
  }
  mk("path", { d: ticks.join(""), class: "nf lo" }, g);
  const arc = (r) => Array.from({ length: 13 }, (_, k) => on(HI + ZONE * (k / 12), r, F));
  mk("path", { d: poly(fillet([...arc(R * 0.78), ...arc(R * 0.86).reverse()], Array(26).fill(1.5), 2)), class: "nf lo" }, g);

  // the needle, a long taper on the hub, then the hub's cap and the dot on it
  const shape = fillet([[-18, -6.4], [R * 0.84, -1.4], [R * 0.84, 1.4], [-18, 6.4]], [3.5, 1.1, 1.1, 3.5], 4);
  const needle = mk("path", { class: "sil" }, g);
  put(solid(g), prism(P, front, rrect(-HR, -HR, HR, HR, HR, 6), rrect(-HR + 1.4, -HR + 1.4, HR - 1.4, HR - 1.4, HR - 1.4, 6), F, F + HH));
  const cap = mk("circle", { r: 4, class: "dot" }, g);
  place(cap, P(0, 0, F + HH));

  // Hit test: the gauge's resting box on screen. It never moves, so nothing here reads the spring.
  const pts = [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R, -R, H], [R, -R, H], [-R, R, H]].map((p) => P(...p));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const hit = ([x, y]) => x > Math.min(...xs) - 6 && x < Math.max(...xs) + 6 && y > Math.min(...ys) - 6 && y < Math.max(...ys) + 6;

  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    needle.setAttribute("d", poly(shape.map(([u, v]) => {
      const a1 = dir(a, u), a2 = dir(a + 90, v);
      return P(a1[0] + a2[0], a1[1] + a2[1], F + 2);
    })));
  }

  const L = register(stage, (dt) => { const moving = stepS(sp, dt); draw(sp.x); return moving; });
  bag.add(L.unregister);

  let over = false;
  function aim() {
    sp.t = over ? REST - swing : REST;
    needle.classList.toggle("hi", over);
    cap.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? "high" : "rest";
    L.wake();
  }
  function setOn(v) { if (v !== over) { over = v; aim(); } }

  aim();
  draw(sp.x);
  bag.add(pointer(stage, { move: (p) => setOn(hit(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { swing = v; if (over) aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-gauge",
  means: "A dial gauge lying face up: over it, the needle swings across on a spring into the high zone.",
  rules: [1, 4, 5, 8],
  range: [194, 208, 222],
  tour: [[200, 160], [250, 190], null],
  mount,
});

})();
/* figure: ic-globe */
(function () {
/**
 * ic-globe: a desk globe. A round foot and a short neck hold a sphere whose
 * axis leans to the right; three meridians and the equator are drawn on its
 * near side only, and a tilted orbit ring passes behind it and in front of it,
 * carrying one bright partner dot. Over the icon the globe turns on its axis,
 * on one spring, and the sphere's outline takes the bright stroke from the
 * dot. The slider is how far it turns, in degrees.
 *
 * The pattern: one answer on a spring. The sphere is an opaque disc facing the
 * camera; the orbit's far half is painted before it and its near half after.
 */
const { Cam, circ, fit, proj, facing, prism, poly, open, rad, spring, stepS, mk, place, pointer, put, register, disposer, solid } = HL;

const RS = 42, ZC = 70, RO = 66, TILT = 20, OTILT = 24, BR = 26, BH = 7, NR = 5;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const O = [0, 0, ZC];

/** The circle cos t·e1 + sin t·e2 at radius r round O, as world points. */
const loop = (e1, e2, r, n = 72) => Array.from({ length: n }, (_, i) => add(O, add(e1.map((x) => x * Math.cos((i / n) * 2 * Math.PI)), e2, Math.sin((i / n) * 2 * Math.PI)), r));
/** The one run of a closed loop on the given side of the centre plane facing the viewer. */
function half(pts, V, near) {
  const f = pts.map((p) => (dot(add(p, O, -1), V) >= 0) === near);
  const s = f.findIndex((x, i) => x && !f[(i + f.length - 1) % f.length]);
  if (s < 0) return f[0] ? pts.concat([pts[0]]) : [];
  const n = pts.length, out = [pts[(s + n - 1) % n]];
  let i = s;
  for (; f[i % n] && out.length < n; i++) out.push(pts[i % n]);
  out.push(pts[i % n]);
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turn = value, over = false;

  // the direction toward the viewer: the one the projection flattens
  const P1 = proj(Cam(45, 0.5, 1)), o = P1(0, 0, 0), d = [P1(1, 0, 0), P1(0, 1, 0), P1(0, 0, 1)].map((q) => [q[0] - o[0], q[1] - o[1]]);
  let V = unit(cross(d.map((q) => q[0]), d.map((q) => q[1])));
  if (V[2] < 0) V = V.map((x) => -x);
  const sx = unit(cross([0, 0, 1], V)), sy = cross(V, sx);        // the screen plane, in world directions

  // the axis leans toward screen right; the orbit's normal leans toward screen left
  const R = [Math.SQRT1_2, -Math.SQRT1_2, 0];
  const e3 = unit(add(R.map((x) => x * Math.sin(rad(TILT))), [0, 0, Math.cos(rad(TILT))]));
  const e1 = unit(cross([Math.SQRT1_2, Math.SQRT1_2, 0], e3)), e2 = cross(e3, e1);
  const on = unit(add([0, 0, Math.cos(rad(OTILT))], unit([-1, 1, 0]), Math.sin(rad(OTILT))));
  const o1 = unit(cross(on, [0, 0, 1])), o2 = cross(on, o1);
  const orbit = loop(o1, o2, RO, 96), outline = loop(sx, sy, RS, 96);

  const C = Cam(45, 0.5, 2.2);
  const foot = circ(BR, 28), footIn = circ(BR - 2, 28);
  fit(C, [...orbit, ...outline, ...foot.map((q) => [q.u, q.v, 0])], 200, 166);
  const P = proj(C), front = facing(C), S = (pts) => pts.map((p) => P(...p));

  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, foot, footIn, 0, BH));
  put(solid(g), prism(P, front, circ(NR, 20), circ(NR, 20), BH, ZC - RS + 6));
  mk("path", { d: open(S(half(orbit, V, false))), class: "nf" }, g);
  // the sphere: an opaque disc, the near halves of its rings, then its outline over their ends
  mk("path", { d: poly(S(outline)), class: "fo" }, g);
  const lines = mk("path", { class: "nf lo" }, g);
  const ball = mk("path", { d: poly(S(outline)), class: "nf sil" }, g);
  mk("path", { d: open(S(half(orbit, V, true))), class: "nf" }, g);
  const partner = mk("circle", { r: 6.5, class: "dot" }, g);
  place(partner, P(...orbit[Math.round(orbit.length * 0.16)]));

  const spin = spring(0);
  let drawn = NaN;
  function draw() {
    if (spin.x === drawn) return;
    drawn = spin.x;
    let d = open(S(half(loop(e1, e2, RS), V, true)));
    for (let k = 0; k < 3; k++) {
      const a = rad(spin.x + 25 + k * 60), n = add(e1.map((x) => x * Math.cos(a)), e2, Math.sin(a));
      d += open(S(half(loop(n, e3, RS), V, true)));
    }
    lines.setAttribute("d", d);
  }
  const L = register(stage, (dt) => { const m = stepS(spin, dt); draw(); return m; });
  bag.add(L.unregister);

  // the hit area: the sphere and its foot at rest, which never move
  const c = P(...O), r = RS * 2.2 + 14, fb = P(0, 0, 0)[1] + 30;
  const inside = ([x, y]) => Math.hypot(x - c[0], y - c[1]) < r || (Math.abs(x - c[0]) < r * 0.6 && y > c[1] && y < fb);

  function retarget(o) {
    if (o === over) return;
    over = o;
    spin.t = o ? turn : 0;
    ball.classList.toggle("hi", o);
    partner.setAttribute("class", o ? "dot m" : "dot");
    read.textContent = o ? "turn" : "rest";
    L.wake();
  }

  draw();
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => retarget(inside(p)), leave: () => retarget(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { turn = v; if (over) { spin.t = v; L.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-globe",
  means: "A desk globe inside an orbit ring: over the icon it turns on its axis and its outline takes the bright edge.",
  rules: [1, 4, 6, 8],
  range: [20, 30, 40],
  tour: [[200, 140], [180, 200], null],
  mount,
});

})();
/* figure: ic-growth */
(function () {
/**
 * ic-growth: five rounded columns in a row that runs away to the right, each
 * taller than the one before it: value rising with every use case. The last,
 * tallest column carries the bright edge. Over the icon every column grows by
 * the rate, staggered outward from the column nearest the pointer, then
 * settles. The slider is that rate. It mirrors ic-decline's row.
 *
 * The pattern: discrete items on the 700ms tween, a stagger by distance
 * (rule 02), and a hit test on the rest pose: the rest box decides whether
 * the icon is hovered, the rest centres decide where the stagger starts.
 */
const { Cam, fit, proj, facing, prism, rings, tween, tset, tval, tdone, mk, pointer, put, register, disposer, solid } = HL;

const N = 5, CW = 22, PITCH = 28, H0 = 80, RISE = 0.75, GMAX = 0.3, CR = 6, CB = 1.6, STEP = 45;
const REST = Array.from({ length: N }, (_, i) => H0 * Math.pow(RISE, N - 1 - i));
const Y = (i) => -i * PITCH;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rate = value, over = false;

  const C = Cam(45, 0.5, 2.0);
  const h = CW / 2;
  fit(C, [[-h, Y(0) - h, 0], [h, Y(N - 1) + h, 0], [h, Y(0) + h, 0], [-h, Y(N - 1) - h, 0], [-h, Y(0) - h, REST[0]], [-h, Y(N - 1) - h, H0 * (1 + GMAX)]], 200, 166);
  const P = proj(C), front = facing(C);

  // back to front: ascending x + y, which is the row from its far end
  const g = mk("g", {}, svg);
  const cols = REST.map((z) => ({ ring: null, inner: null, el: null, tw: tween(z), drawn: NaN }));
  for (let i = N - 1; i >= 0; i--) {
    [cols[i].ring, cols[i].inner] = rings(-h, Y(i) - h, h, Y(i) + h, CR, CB);
    cols[i].el = solid(g);
  }
  cols[N - 1].el.sil.classList.add("hi");

  const loop = register(stage, (_dt, now) => {
    let m = false;
    for (const c of cols) {
      const z = tval(c.tw, now);
      if (z !== c.drawn) { c.drawn = z; put(c.el, prism(P, front, c.ring, c.inner, 0, z)); }
      if (!tdone(c.tw, now)) m = true;
    }
    return m;
  });
  bag.add(loop.unregister);

  // rest pose only: its padded screen box, and each column's rest centre on screen
  const pts = cols.flatMap((_, i) => [[-h, Y(i) - h, 0], [h, Y(i) + h, 0], [h, Y(i) - h, 0], [-h, Y(i) + h, 0], [-h, Y(i) - h, REST[i]]]).map((q) => P(...q));
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const box = [Math.min(...xs) - 10, Math.min(...ys) - 10, Math.max(...xs) + 10, Math.max(...ys) + 10];
  const mid = cols.map((_, i) => P(0, Y(i), REST[i] / 2)[0]);
  const nearest = (x) => mid.reduce((b, m, i) => (Math.abs(m - x) < Math.abs(mid[b] - x) ? i : b), 0);

  let from = 0;
  function retarget(o, x) {
    if (o === over) return;
    over = o;
    if (o) from = nearest(x);
    const now = performance.now();
    cols.forEach((c, i) => tset(c.tw, REST[i] * (o ? 1 + rate : 1), now, Math.abs(i - from) * STEP));
    read.textContent = o ? "grow" : "rest";
    loop.wake();
  }

  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: ([x, y]) => retarget(x > box[0] && x < box[2] && y > box[1] && y < box[3], x),
    leave: () => retarget(false, 0),
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { rate = v; if (over) { over = false; retarget(true, mid[from]); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-growth",
  means: "Five columns stepping up and away, each taller than the last: over the icon they all grow, one after another.",
  rules: [1, 2, 5, 8],
  range: [0.12, 0.2, 0.3],
  tour: [[150, 130], [260, 220], null],
  mount,
});

})();
/* figure: ic-support */
(function () {
/**
 * ic-support: a toolbox. A long rounded body, a lid hinged along its far
 * edge, and a carry handle standing on the lid, which carries the bright edge
 * at rest. Over the icon the lid swings open on its hinge, the handle going
 * with it, and shows a wrench lying in the tray inside, which takes the bright
 * edge. The slider is how far the lid opens, in degrees.
 *
 * The pattern: one answer on the 700ms tween. The lid is a rounded plate drawn
 * in its own turned plane: its silhouette is the hull of its two faces, its
 * crease the inset ring on whichever face looks at the viewer.
 */
const {
  Cam, fit, fillet, proj, facing, prism, rings, rrect, hull, poly, open, run, rad, ringAt,
  tween, tset, tval, tdone, mk, pointer, put, register, disposer, solid,
} = HL;

const X = 50, Y = 21, BH = 32, BR = 8, LT = 7, HW = 21, HI = 15, HH = 12, HD = 3.5;
const dotv = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The wrench, lying along x: a shaft with a rounded end, and an open jaw in a round head. */
function wrench() {
  const hc = 25, r = 13, w = 5.5, a = Math.asin(w / r), at = (t) => [hc + r * Math.cos(t), r * Math.sin(t)];
  const pts = [[-38, -w], [hc + r * Math.cos(Math.PI + a), -w]];
  for (let k = 1; k <= 4; k++) pts.push(at(Math.PI + a + (k / 5) * (Math.PI - 2 * a)));
  pts.push([hc + r * Math.cos(a), -w], [hc + 3, -w], [hc + 3, w], [hc + r * Math.cos(a), w]);
  for (let k = 1; k <= 4; k++) pts.push(at(a + (k / 5) * (Math.PI - 2 * a)));
  pts.push([hc + r * Math.cos(Math.PI - a), w], [-38, w]);
  const radii = pts.map((_, i) => (i === 0 || i === pts.length - 1 ? 5 : i === 7 || i === 8 ? 1 : 2.5));
  return fillet(pts, radii, 4);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let angle = value, over = false;

  // a point of the lid at x, d along it from the hinge, t up through it, with the lid turned by th degrees
  const lidAt = (x, d, t, th) => {
    const c = Math.cos(rad(th)), s = Math.sin(rad(th));
    return [x, -Y + d * c - t * s, BH + d * s + t * c];
  };
  // the direction toward the viewer: the one the projection flattens
  const P1 = proj(Cam(45, 0.5, 1)), o = P1(0, 0, 0), q = [P1(1, 0, 0), P1(0, 1, 0), P1(0, 0, 1)].map((p) => [p[0] - o[0], p[1] - o[1]]);
  const V = [q[1][0] * q[2][1] - q[2][0] * q[1][1], q[2][0] * q[0][1] - q[0][0] * q[2][1], q[0][0] * q[1][1] - q[1][0] * q[0][1]].map((v, _, a) => (a[2] < 0 ? -v : v));
  const C = Cam(45, 0.5, 2.6);
  const box = [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0]];
  const lidPts = (th) => [[-X, 0], [X, 0], [-X, 2 * Y], [X, 2 * Y]].flatMap(([x, d]) => [lidAt(x, d, 0, th), lidAt(x, d, LT + HH, th)]);
  fit(C, [...box, ...lidPts(0), ...lidPts(120)], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [br, bi] = rings(-X, -Y, X, Y, BR, 2);
  put(solid(g), prism(P, front, br, bi, 0, BH));
  const [, tray] = rings(-X, -Y, X, Y, BR, 4);
  mk("path", { d: poly(ringAt(P, tray, BH)), class: "nf lo" }, g);
  const tool = mk("path", { d: poly(wrench().map(([x, y]) => P(x, y, BH))), class: "nf" }, g);

  // the lid and its handle; the handle is painted before the lid once the lid's outer face turns away
  const lid = solid(g), handle = mk("g", {}, g);
  const hBack = mk("path", { class: "lo" }, handle), hFront = mk("path", { class: "sil" }, handle);
  const lr = rrect(-X, 0, X, 2 * Y, BR, 5), li = rrect(-X + 2, 2, X - 2, 2 * Y - 2, BR - 2, 5);
  const arch = fillet([[-HW, 0], [-HI, 0], [-HI, HH - 5], [HI, HH - 5], [HI, 0], [HW, 0], [HW, HH], [-HW, HH]], [1, 1, 2, 2, 1, 1, 5, 5], 4);
  let drawn = NaN, behind = false;

  function draw(th) {
    if (th === drawn) return;
    drawn = th;
    const ring = (rg, t) => rg.map((s) => P(...lidAt(s.u, s.v, t, th)));
    const nt = [0, -Math.sin(rad(th)), Math.cos(rad(th))], outer = dotv(nt, V) > 0;
    const keep = (s) => dotv([s.nu, s.nv * Math.cos(rad(th)), s.nv * Math.sin(rad(th))], V) > 0;
    lid.sil.setAttribute("d", poly(hull(ring(lr, 0).concat(ring(lr, LT)))));
    lid.cr.setAttribute("d", open(ring(run(li, keep), outer ? LT : 0)));
    const side = (d) => poly(arch.map(([x, w]) => P(...lidAt(x, d, LT + w, th))));
    const near = th < 90;
    hBack.setAttribute("d", side(near ? Y - HD : Y + HD));
    hFront.setAttribute("d", side(near ? Y + HD : Y - HD));
    if (outer === behind) { behind = !outer; if (behind) tool.after(handle); else lid.g.after(handle); }
  }

  const lift = tween(0);
  const L = register(stage, (_dt, now) => { draw(tval(lift, now)); return !tdone(lift, now); });
  bag.add(L.unregister);

  // the hit area: the closed box's screen box, padded; it never moves
  const rest = [...box, ...lidPts(0)].map((p) => P(...p)), xs = rest.map((p) => p[0]), ys = rest.map((p) => p[1]);
  const hb = [Math.min(...xs) - 10, Math.min(...ys) - 10, Math.max(...xs) + 10, Math.max(...ys) + 10];

  function retarget(on) {
    if (on === over) return;
    over = on;
    tset(lift, on ? angle : 0, performance.now(), 0);
    hFront.classList.toggle("hi", !on);
    tool.classList.toggle("hi", on);
    read.textContent = on ? "open" : "rest";
    L.wake();
  }

  draw(0);
  hFront.classList.add("hi");
  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: ([x, y]) => retarget(x > hb[0] && x < hb[2] && y > hb[1] && y < hb[3]),
    leave: () => retarget(false),
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { angle = v; if (over) { tset(lift, v, performance.now(), 0); L.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-support",
  means: "A toolbox with a handle on its lid: over the icon the lid swings open and shows the wrench inside.",
  rules: [1, 4, 6, 9],
  range: [95, 108, 120],
  tour: [[200, 150], [240, 200], null],
  mount,
});

})();
window.__hlBoot();
