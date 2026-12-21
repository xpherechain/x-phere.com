/* XPHERE line figures for security.html — built by _src/hairline_build.py */
/* figure: xp-pins */
(function () {
/**
 * Pins: a pin-tumbler lock in cutaway. The near half of the housing is cut
 * away, so its far half stands as a long rounded block whose cut face holds
 * the plug's bore and five pin chambers, and whose front end shows the plug's
 * round end. Five stacks stand in a row, each a key pin with a rounded tip
 * under a driver pin, a zigzag spring above; a key lies in the keyway with its
 * cuts under the pins and its bow out of the front. The shear line is a dashed
 * guide on the cut face, behind the pins. The stack under the pointer lifts
 * until the split between its two pins sits on the shear line, and takes the
 * bright stroke; its neighbours lift a little, staggered outwards on the 700ms
 * curve. At rest the pins stand at uneven heights and one is already set. The
 * slider is the stagger, in ms.
 *
 * The pattern: one of many. Tweens, a stagger by distance, a hit test on
 * static columns taken from the rest pose, so a stack rising under the
 * pointer cannot change the choice.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, proj, prism, rings, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, reflect, register, solid,
} = HL;

const N = 5, PITCH = 20, X0P = 16, R = 5.2, PY = 3.4, FACE = -2;
const HX0 = 0, HX1 = 112, HY0 = -24, HZ0 = -6, HZ1 = 72, ZC = 68, SHEAR = 38, PLUG0 = 2, DL = 14, SPLIT = 0.8;
const DROP = [12, 18, 7, 0, 14];  // how far each split sits under the shear line at rest; pin 4 is set
const CUT = [14, 10, 16, 11, 13];   // the key's cut under each pin, where that pin's tip rests
const NEAR = [1, 0.5, 0.25, 0.1];  // the share of its own way to the shear line a stack lifts, by distance from the pointer
const SET = 3, KB = PY - 2.5, KF = PY + 1.2;
const px = (i) => X0P + i * PITCH;

/** The key's outline in its own (x, z) plane: a blade with a cut under each pin, a shoulder, and a bow. */
function keyShape() {
  const pts = [[5, 5], [1, 11], [8, CUT[0] + 3.4]], rad = [1, 1, 0.8];
  for (let i = 0; i < N; i++) {
    pts.push([px(i) - 3.2, CUT[i]], [px(i) + 3.2, CUT[i]]);
    rad.push(0.6, 0.6);
    if (i < N - 1) { pts.push([px(i) + 10, Math.max(CUT[i], CUT[i + 1]) + 3.4]); rad.push(0.8); }
  }
  pts.push([106, 21], [124, 21], [129, 34], [152, 34], [152, -3], [129, -3], [124, 5]);
  rad.push(1, 1.4, 1.4, 8, 8, 1.4, 1.4);
  return fillet(pts, rad, 4);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 1.78);
  fit(C, [[HX0, HY0, HZ0], [HX1, HY0, HZ1], [HX0, PY + R, HZ1], [152, KF, -3], [152, KF, 34], [HX0, HY0, HZ1]], 200, 166);
  const P = proj(C), front = facing(C);
  const onFace = (u, v) => P(u, FACE, v), onKey = (y) => (q) => P(q[0], y, q[1]);

  const g = mk("g", {}, svg);
  // the housing's far half: a long rounded block, its cut face toward the viewer
  const [hr, hi] = rings(HX0, HY0, HX1, FACE, 2.4, 1.4);
  reflect(svg, g, P, front, hr, HZ0, 14);
  put(solid(g), prism(P, front, hr, hi, HZ0, HZ1));
  // on the cut face: the plug's bore, and the five chambers the stacks ride in
  mk("path", { d: open([onFace(3, PLUG0), onFace(HX1 - 3, PLUG0)]), class: "nf lo" }, g);
  for (let i = 0; i < N; i++) {
    const s = rrect(px(i) - R - 1.4, 8, px(i) + R + 1.4, ZC, 2, 4);
    mk("path", { d: poly(s.map((q) => onFace(q.u, q.v))), class: "nf lo" }, g);
  }
  // on the front end: the plug's round end, cut through its axis
  const arc = [];
  for (let k = 0; k <= 24; k++) { const t = (Math.PI * k) / 24, rr = (SHEAR - PLUG0) / 2; arc.push(P(HX1, FACE - rr * Math.sin(t), PLUG0 + rr + rr * Math.cos(t))); }
  mk("path", { d: open(arc), class: "nf lo" }, g);
  // the shear line: a guide through the pins' axes, painted before the key and the pins that stand on it
  mk("path", { d: seg(P(3, PY, SHEAR), P(HX1 - 3, PY, SHEAR)), class: "nf dash" }, g);

  // the key: its back edge, then its face, and the hole in its bow
  const ks = keyShape();
  mk("path", { d: poly(ks.map(onKey(KB))), class: "lo" }, g);
  mk("path", { d: poly(ks.map(onKey(KF))), class: "sil" }, g);
  mk("path", { d: poly(rrect(135, 10.5, 145, 20.5, 5, 6).map((q) => P(q.u, KF, q.v))), class: "nf lo" }, g);

  // five stacks, far to near: key pin, driver pin, spring
  const ring = circ(R, 24), tip = circ(R * 0.5, 16), [, inner] = rings(-R, -R, R, R, R, 1);
  const lift = (r, x) => r.map((q) => ({ ...q, u: q.u + x, v: q.v + PY }));
  const stacks = [];
  for (let i = 0; i < N; i++) {
    const at = px(i), sg = mk("g", {}, g);
    stacks.push({
      i, at, key: solid(sg), drv: solid(sg), spr: mk("path", { class: "nf" }, sg),
      ring: lift(ring, at), tip: lift(tip, at), inner: lift(inner, at), tw: tween(0), drawn: NaN,
    });
  }
  // the spring's zigzag runs across the screen: along the ground direction the camera sees side-on
  const side = [Math.SQRT1_2, -Math.SQRT1_2], AMP = 3.6, ZIG = 9;

  function draw(s, up) {
    if (up === s.drawn) return;
    s.drawn = up;
    const gc = SHEAR - DROP[s.i] + up, k0 = CUT[s.i] + up, k1 = gc - SPLIT, d0 = gc + SPLIT, d1 = d0 + DL;
    const sil = poly(hull(ringAt(P, s.tip, k0).concat(ringAt(P, s.ring, k0 + 2.6), ringAt(P, s.ring, k1))));
    put(s.key, { sil, crease: open(ringAt(P, run(s.inner, front), k1)) });
    put(s.drv, prism(P, front, s.ring, s.inner, d0, d1));
    const zz = [];
    for (let k = 0; k <= ZIG; k++) {
      const a = k === 0 || k === ZIG ? 0 : (k % 2 ? AMP : -AMP), z = d1 + ((ZC - d1) * k) / ZIG;
      zz.push(P(s.at + side[0] * a, PY + side[1] * a, z));
    }
    s.spr.setAttribute("d", open(zz));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of stacks) { draw(s, tval(s.tw, now)); if (!tdone(s.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // hit columns, from the rest pose: a stack's column is upright on screen, so it is a strip in x
  // from its spring's top down past its key pin's tip. None of it moves.
  const cols = stacks.map((s) => ({ x: P(s.at, PY, 0)[0], top: P(s.at, PY, ZC)[1] - 6, bot: P(s.at, PY, CUT[s.i])[1] + 8 }));
  const half = (cols[1].x - cols[0].x) / 2;
  function hit([x, y]) {
    let best = -1, bd = half;
    cols.forEach((c, i) => { const d = Math.abs(x - c.x); if (d < bd && y > c.top && y < c.bot) { bd = d; best = i; } });
    return best;
  }

  let act = -2;
  /** Picks stack a (-1 lets them all fall back). The stagger spreads out from the one chosen, or the one let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    stacks.forEach((s) => {
      const n = Math.abs(s.i - from), share = a < 0 || n >= NEAR.length ? 0 : NEAR[n];
      tset(s.tw, DROP[s.i] * share, now, n * stag);
      const on = s.i === (a < 0 ? SET : a);
      s.key.sil.classList.toggle("hi", on); s.drv.sil.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : `pin ${a + 1}`;
    B.wake();
  }

  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-pins",
  means: "A pin-tumbler lock in cutaway: the pin under the pointer lifts until its split sits on the shear line, its neighbours rising in turn.",
  rules: [1, 2, 4, 5, 6],
  range: [0, 45, 90],
  tour: [[154, 150], [229, 188], [204, 175], null],
  mount,
});

})();
/* figure: ic-send */
(function () {
/**
 * ic-send: a sealed envelope standing in the slot of a post box. The envelope
 * faces the viewer, its back flap a V crease with a seal dot at the point;
 * hover and it slides down into the slot, and the slot takes the bright edge.
 * Sent, privately. The slider is how far in it goes, in units.
 *
 * The box is painted first; the envelope is a thin plate in the slot's plane,
 * cut at the box's top face, so the part inside is never drawn. One spring on
 * the envelope's height.
 */
const {
  Cam, facing, fillet, fit, hull, mk, open, place, poly, prism, proj, ringAt, rings, rrect, spring, stepS, disposer, pointer, put, register, solid,
} = HL;

const BX = 54, BY = 34, ZB = 92, EW = 80, EH = 54, ET = 2.2, REST = 5, FD = 0.56;

/** A closed polygon's part at or above z0 in (x, z), with the points where it crosses z0. */
function above(pts, z0) {
  const out = [];
  pts.forEach((p, i) => {
    const n = pts[(i + 1) % pts.length];
    if (p[1] >= z0) out.push(p);
    if ((p[1] >= z0) !== (n[1] >= z0)) { const t = (z0 - p[1]) / (n[1] - p[1]); out.push([p[0] + t * (n[0] - p[0]), z0]); }
  });
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value, over = false;

  const C = Cam(45, 0.5, 1.76);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-EW / 2, 0, ZB + EH - REST], [EW / 2, 0, ZB + EH - REST]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the post box: a tall rounded block with a long slot in its top
  put(solid(g), prism(P, front, ...rings(-BX, -BY, BX, BY, 18, 2), 0, ZB));
  const slot = mk("path", { d: poly(ringAt(P, rrect(-EW / 2 - 6, -4.5, EW / 2 + 6, 4.5, 4.5, 4), ZB)), class: "nf" }, g);

  // the envelope: a thin plate in the slot's plane, cut at the top face
  const env = solid(g), flap = mk("path", { class: "nf" }, g), seal = mk("circle", { r: 4.6, class: "dot" }, g);
  const shape = fillet([[-EW / 2, 0], [EW / 2, 0], [EW / 2, EH], [-EW / 2, EH]], [3, 3, 3, 3], 4);
  let drawn = NaN;
  function draw(zb) {
    if (zb === drawn) return;
    drawn = zb;
    const lift = (pts) => pts.map(([x, z]) => [x, z + zb]);
    const face = above(lift(shape), ZB + 0.6), at = (y) => face.map(([x, z]) => P(x, y, z));
    // the flap: from the two top corners down to its point, cut where it enters the slot
    const tz = zb + EH - 3, pz = zb + EH * (1 - FD), V = above([[-EW / 2 + 3, tz], [0, pz], [EW / 2 - 3, tz]], ZB + 1).map(([x, z]) => P(x, ET / 2, z));
    put(env, { sil: poly(hull(at(-ET / 2).concat(at(ET / 2)))), crease: "" });
    flap.setAttribute("d", V.length > 2 && pz >= ZB + 1 ? open(V) : "");
    place(seal, P(0, ET / 2, pz));
    if (pz > ZB + 5) { if (!seal.isConnected) flap.after(seal); } else seal.remove();
  }

  const sp = spring(ZB - REST);
  draw(sp.x);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    draw(sp.x);
    return m;
  });
  bag.add(B.unregister);

  function aim() {
    sp.t = ZB - (over ? deep : REST);
    slot.classList.toggle("hi", over);
    read.textContent = over ? "sent" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: () => { if (!over) { over = true; aim(); } },
    leave: () => { over = false; aim(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { deep = v; aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-send",
  means: "A sealed envelope in the slot of a post box: hover and it slides in. Send the report privately.",
  rules: [1, 4, 5, 6, 9],
  range: [38, 44, 48],
  tour: [[200, 120], [220, 200], null],
  mount,
});

})();
/* figure: ic-wait */
(function () {
/**
 * ic-wait: an hourglass. Two glass bulbs meet at a narrow waist between two
 * round end caps, held by two posts; the sand lies piled in the lower bulb, a
 * thread still running into it. Hover and the hourglass turns over on a
 * spring: the pile is now on top, the wait starts again. The slider is the
 * turn, in degrees.
 *
 * It is built in a frame facing the viewer (u across, w toward the viewer,
 * z up) from projected points: each cap, bulb and post is the hull of a few
 * rings, so it stays honest at any angle of the turn. Parts are painted from
 * the lowest up, and the groups are moved when the turn swaps them.
 */
const {
  Cam, circ, fit, hull, mk, open, poly, proj, rad, seg, spring, stepS, disposer, pointer, put, register, solid,
} = HL;

const RC = 48, TC = 10, GH = 46, WAIST = 5, BMAX = 36, PR = 43, PW = 3.8, SL = 0.5, PH = 16, ZC = GH + TC;
const K = Math.SQRT1_2;
/** The turned frame: u across the screen, w toward the viewer, z up, as a world point. */
const W = (u, w, z) => [(u + w) * K, (w - u) * K, z];
/** The glass's radius at distance d from the waist. */
const r = (d) => WAIST + (BMAX - WAIST) * Math.sin((Math.PI * d) / (GH * 1.62));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turn = value, over = false;

  const C = Cam(45, 0.5, 1.74);
  const ext = [];
  for (let a = 0; a <= 180; a += 10) {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    for (const [u, zb] of [[-RC, -GH - TC], [RC, -GH - TC], [-RC, GH + TC], [RC, GH + TC]])
      for (const w of [-RC, RC]) ext.push(W(u * c - zb * s, w, ZC + u * s + zb * c));
  }
  fit(C, ext, 200, 166);
  const P = proj(C);

  const g = mk("g", {}, svg);
  const part = () => { const p = solid(g); return p; };
  const capA = part(), capB = part(), postL = part(), postR = part(), bulbA = part(), bulbB = part();
  const sand = mk("path", { class: "nf hi" }, bulbA.g), thread = mk("path", { class: "nf lo" }, bulbA.g);
  const disc = circ(RC, 40), discIn = circ(RC - 3.5, 40), rod = circ(PW, 12);
  const glass = [];
  for (let k = 0; k <= 8; k++) glass.push([(k / 8) * GH, circ(r((k / 8) * GH), 28)]);

  let drawn = NaN, lowA = null;
  function draw(deg) {
    if (deg === drawn) return;
    drawn = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    const at = (u, w, zb) => P(...W(u * c - zb * s, w, ZC + u * s + zb * c));
    const ring = (rg, zb, du = 0) => rg.map((q) => at(q.u + du, q.v, zb));
    // a cap: the hull of its two faces; the crease rings the face that is turned toward the viewer
    const cap = (el, sg) => {
      const face = sg * c > 0 ? sg * (GH + TC) : sg * GH;
      put(el, { sil: poly(hull(ring(disc, sg * GH).concat(ring(disc, sg * (GH + TC))))), crease: poly(ring(discIn, face)) });
    };
    cap(capA, -1); cap(capB, 1);
    for (const [el, du] of [[postL, -PR], [postR, PR]]) put(el, { sil: poly(hull(ring(rod, -GH, du).concat(ring(rod, GH, du)))), crease: "" });
    for (const [el, sg] of [[bulbA, -1], [bulbB, 1]]) put(el, { sil: poly(hull(glass.flatMap(([d, rg]) => ring(rg, sg * d)))), crease: "" });
    // the sand: a pile in bulb A, its base the front of a ring, its sides up to a peak, and the thread above it
    const zb = -GH + GH * SL, rb = r(GH - GH * SL) - 2, peak = at(0, 0, zb + PH);
    const front = circ(rb, 28).filter((q) => q.v >= 0).sort((p, q) => p.u - q.u).map((q) => at(q.u, q.v, zb));
    sand.setAttribute("d", open([...front]) + open([at(-rb, 0, zb), peak, at(rb, 0, zb)]));
    thread.setAttribute("d", seg(peak, at(0, 0, -1)));
    // paint from the lowest part up: the turn swaps which cap and bulb is low
    const a = c >= 0;
    if (a !== lowA) {
      lowA = a;
      const order = a ? [capA, postL, postR, bulbA, bulbB, capB] : [capB, postL, postR, bulbB, bulbA, capA];
      order.forEach((p) => g.append(p.g));
    }
  }

  const sp = spring(0);
  draw(0);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    draw(sp.x);
    return m;
  });
  bag.add(B.unregister);

  function aim() {
    sp.t = over ? turn : 0;
    read.textContent = over ? "turn" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: () => { if (!over) { over = true; aim(); } },
    leave: () => { over = false; aim(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { turn = v; aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-wait",
  means: "An hourglass with the sand run down: hover and it turns over. Allow time for the investigation.",
  rules: [1, 5, 6, 8, 9],
  range: [90, 180, 180],
  tour: [[200, 110], [200, 220], null],
  mount,
});

})();
/* figure: ic-nobounty */
(function () {
/**
 * ic-nobounty: a reward chest standing open, and empty. The chest is whole: a
 * rounded body with two bands and a hasp, an arched lid on its back hinge.
 * What is missing is what it would hold: inside there is only the bare floor.
 * Hover and the lid lifts further back, and the inside rim takes the bright
 * edge: nothing there. The slider is how far the lid opens, in degrees.
 *
 * The lid is the hull of its arched profile at both ends, turned about the
 * hinge; it is painted after the body while it leans over the opening and
 * before it once it passes upright. One spring on the lid's angle.
 */
const {
  Cam, facing, fit, hull, mk, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg, spring, stepS, disposer, pointer, put, register, solid,
} = HL;

/** A run of points ordered left to right on screen. */
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());
const BX = 54, BY = 34, HB = 50, WT = 4, FZ = 9, AH = 24, REST = 58, MAXA = 120;

/** The lid's arched profile, (dy from the hinge, dz above the rim), front edge last; scaled by k about its middle for the crease. */
function arch(k = 1) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const f = (Math.PI * i) / 16;
    pts.push([BY - BY * Math.cos(f) * k, AH * Math.sin(f) * k + (1 - k) * 3]);
  }
  return pts;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value, over = false;

  const C = Cam(45, 0.5, 1.8);
  /** A point of the lid at profile (dy, dz), at x, with the lid open a degrees. */
  const lid = (x, dy, dz, a) => {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return [x, -BY + dy * c - dz * s, HB + dy * s + dz * c];
  };
  const prof = arch(), inset = arch(0.86), ext = [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0]];
  for (const a of [REST, MAXA]) for (const [dy, dz] of prof) ext.push(lid(-BX, dy, dz, a), lid(BX, dy, dz, a));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const lidEl = solid(g);
  // the body: an open box, the rim's inner edge, the bare floor seen along the far walls
  const body = mk("g", {}, g);
  const [outer, inner] = rings(-BX, -BY, BX, BY, 10, 2);
  const rimIn = rrect(-BX + WT, -BY + WT, BX - WT, BY - WT, 7, 6);
  put(solid(body), prism(P, front, outer, inner, 0, HB));
  const rimFar = mk("path", { d: poly(ringAt(P, rimIn, HB)), class: "nf" }, body);
  mk("path", { d: open(ringAt(P, run(rimIn, (q) => !front(q)), FZ)), class: "nf lo" }, body);
  // the near walls, one opaque piece over the floor seam, then their edges
  const iF = LR(ringAt(P, run(rimIn, front), HB)), oT = LR(ringAt(P, run(outer, front), HB)), oB = LR(ringAt(P, run(outer, front), 0));
  mk("path", { d: poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), class: "fo" }, body);
  mk("path", { d: open(oT), class: "nf lo" }, body);
  const rimNear = mk("path", { d: open(iF), class: "nf" }, body);
  mk("path", { d: open([oT[0], ...oB, oT[oT.length - 1]]), class: "nf sil" }, body);
  // two bands and a hasp on the front face
  const onFront = (x, z) => P(x, BY + 0.4, z);
  mk("path", { d: seg(onFront(-30, 2), onFront(-30, HB - 1)) + seg(onFront(30, 2), onFront(30, HB - 1)), class: "nf lo" }, body);
  mk("path", { d: poly(rrect(-10, HB - 24, 10, HB - 3, 4, 4).map((q) => onFront(q.u, q.v))), class: "nf" }, body);

  let drawn = NaN, behind = null;
  function draw(a) {
    if (a === drawn) return;
    drawn = a;
    const end = (x, pr) => pr.map(([dy, dz]) => P(...lid(x, dy, dz, a)));
    put(lidEl, { sil: poly(hull(end(-BX, prof).concat(end(BX, prof)))), crease: poly(end(BX - 0.5, inset)) });
    // past upright the lid falls behind the back rim: paint it first, else last
    const b = a > 90;
    if (b !== behind) { behind = b; if (b) body.before(lidEl.g); else body.after(lidEl.g); }
  }

  const sp = spring(REST);
  draw(REST);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    draw(sp.x);
    return m;
  });
  bag.add(B.unregister);

  function aim() {
    sp.t = over ? wide : REST;
    lidEl.sil.classList.toggle("hi", !over);
    rimFar.classList.toggle("hi", over); rimNear.classList.toggle("hi", over);
    read.textContent = over ? "empty" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: () => { if (!over) { over = true; aim(); } },
    leave: () => { over = false; aim(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { wide = v; aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-nobounty",
  means: "A reward chest standing open and empty: hover and the lid lifts back to show there is nothing inside.",
  rules: [1, 4, 5, 6, 9],
  range: [92, 106, 120],
  tour: [[200, 190], [220, 130], null],
  mount,
});

})();
window.__hlBoot();
