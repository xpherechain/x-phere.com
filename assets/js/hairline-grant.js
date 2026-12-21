/* XPHERE line figures for grant.html — built by _src/hairline_build.py */
/* figure: xp-grow */
(function () {
/**
 * xp-grow: an idea becomes a stepped tower. A small block, the idea, stands on
 * a ground slab inside the dashed outlines of the five tiers still to come.
 * The pointer's x scrubs how far it has grown, on one spring: each tier rises
 * out of the one below, walls sloping in, lifting the idea on top. The
 * pointer's y picks a built tier, which takes the bright edge. At rest two
 * tiers stand, a third is half risen, and the idea is the bright mark. The
 * slider is the overlap, in tiers: how many rise at once.
 *
 * The pattern: scrub and pick (the package's Exploded). One spring for the
 * scrubbed number; the pick is tested against the target pose, never the one
 * on screen, and dashed guides are painted between the plates they sit on.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, proj, prism, ringAt, rings, rrect, run,
  spring, stepS, flatDot, mk, place, pointer, put, register, disposer, solid,
} = HL;

const N = 5, TH = 13, TAPER = 2.4, TR = 5, TB = 1.4, SB = 2.6;
const FOOT = [40, 32, 25, 18.5, 13];    // each tier's foot, as a half-width
const PL = 50, PB = 6;                  // the ground slab: half-width, thickness
const IW = 5.5, IH = 11;                // the idea: half-width, height
const ZMAX = N * TH + IH;
/** Tier k's centre: each sets back toward the far left, so the terraces on the near right are the deep ones. */
const CK = (k) => [-SB * k, -0.35 * SB * k];
const IC = CK(N - 1);

const sq = (h, r, c = [0, 0]) => rrect(c[0] - h, c[1] - h, c[0] + h, c[1] + h, r, 5);
const ease = (f) => f * f * (3 - 2 * f);
/** A tier's share of its full height when the growth is g, with `lap` tiers rising at once. */
const share = (g, k, lap) => ease(clamp((g - k) / lap, 0, 1));

/** Tier k standing from z0 up h: its foot ring, and a top that slopes in by TAPER over a full tier. */
function tierPaths(P, front, k, z0, h) {
  const t = FOOT[k] - TAPER * (h / TH);
  const c = CK(k), foot = sq(FOOT[k], TR, c), top = sq(t, TR, c), inner = sq(t - TB, TR - TB, c);
  return {
    sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z0 + h)))),
    crease: open(ringAt(P, run(inner, front), z0 + h)),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lap = value;
  const restG = () => 2 + lap / 2;      // two tiers standing and the third half risen, whatever the overlap
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-PL, -PL, -PB], [PL, PL, -PB], [PL, -PL, -PB], [-PL, PL, -PB], [IC[0] - IW, IC[1] - IW, ZMAX]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PL, -PL, PL, PL, 10, 2.2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));

  // Back to front, which here is bottom to top: each tier's guide, then the tier
  // itself, so a rising tier covers its own outline and the ones above stay on it.
  const tiers = [];
  for (let k = 0; k < N; k++) {
    const ghost = tierPaths(P, front, k, k * TH, TH);
    const gs = mk("path", { class: "nf dash" }, g), gc = mk("path", { class: "nf dash" }, g);
    tiers.push({ ghost, gs, gc, el: solid(g), h: NaN, z: NaN, shown: null });
  }
  // The idea, last: it stands inside the outlines of the tiers still to come.
  const ig = mk("g", {}, g), [ir, ii] = rings(IC[0] - IW, IC[1] - IW, IC[0] + IW, IC[1] + IW, 2.4, 1);
  const idea = solid(ig), spark = flatDot(ig, C, 1.1, "dot");
  let iz = NaN;

  const G = spring(restG());

  function draw() {
    let z = 0;
    tiers.forEach((t, k) => {
      const h = TH * share(G.x, k, lap);
      if (h !== t.h || z !== t.z) {
        t.h = h; t.z = z;
        put(t.el, h < 0.25 ? { sil: "", crease: "" } : tierPaths(P, front, k, z, h));
        const ghost = h < TH - 0.05;
        if (ghost !== t.shown) {
          t.shown = ghost;
          t.gs.setAttribute("d", ghost ? t.ghost.sil : "");
          t.gc.setAttribute("d", ghost ? t.ghost.crease : "");
        }
      }
      z += h;
    });
    if (z !== iz) {
      iz = z;
      put(idea, prism(P, front, ir, ii, z, z + IH));
      place(spark, P(IC[0], IC[1], z + IH));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(G, dt); draw(); return m; });
  bag.add(B.unregister);

  // The pick: a built tier, or the idea, whose middle in the TARGET pose is
  // nearest the pointer's height on screen. Built tiers sit where they will stay.
  const xL = P(-PL, PL, 0)[0] + 36, xR = P(PL, -PL, 0)[0] - 30;
  const midY = (z, c) => P(c[0], c[1], z)[1];
  let pick = -2, over = false;
  function choose(i) {
    if (i !== pick) {
      pick = i;
      tiers.forEach((t, k) => t.el.sil.classList.toggle("hi", k === i));
      idea.sil.classList.toggle("hi", i === N);
      spark.setAttribute("class", i === N ? "dot" : "dot m");
    }
    read.textContent = !over ? "rest" : i === N ? "idea" : `tier ${i + 1}`;
  }
  function move([x, y]) {
    G.t = (N - 1 + lap) * clamp((x - xL) / (xR - xL), 0, 1);
    let zt = 0, best = N, bd = Infinity;
    for (let k = 0; k < N; k++) {
      const f = share(G.t, k, lap);
      if (f >= 1) { const d = Math.abs(y - midY(k * TH + TH / 2, CK(k))); if (d < bd) { bd = d; best = k; } }
      zt += TH * f;
    }
    if (Math.abs(y - midY(zt + IH / 2, IC)) < bd) best = N;
    over = true;
    choose(best);
    B.wake();
  }
  function leave() { over = false; G.t = restG(); choose(N); B.wake(); }

  draw();
  choose(N);
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lap = v; if (!over) G.t = restG(); draw(); B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-grow",
  means: "An idea on a slab grows into a stepped tower: x scrubs how far it has risen, y picks a tier.",
  rules: [1, 5, 6, 9],
  range: [0.5, 1, 2],
  tour: [[100, 185], [205, 225], [298, 112], null],
  mount,
});

})();
/* figure: ic-launch */
(function () {
/**
 * Ic-launch: a launch at icon size. A low round pad, a ring marked on it, and
 * on the pad a small rocket on two fins: a round body under a rounded nose,
 * with a porthole that is the bright mark. Over it, the rocket lifts off the pad, a dashed
 * line under it to the pad's centre, and takes the bright edge. The slider
 * is how high it lifts.
 *
 * The pattern: one simple answer. One tween, and a hit test on the figure's
 * resting box on screen, which never moves.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, proj, prism, put, ringAt, rrect, run, seg,
  solid, tdone, tset, tval, tween, disposer, mk, place, pointer, register,
} = HL;

const PR = 56, PH = 7, CR = 21, FZ = 6, BZ = 40, LMAX = 24;
const OGIVE = [[CR, 0], [CR - 3, 12], [CR - 9, 24], [4, 35]], NZ = BZ + 35;
const FIN = [[CR - 2, 30], [CR + 15, 9], [CR + 15, 0], [CR - 2, 6]], SIDES = [[-1, 1], [1, -1]];
const round = (r, n = 14) => rrect(-r, -r, r, r, r, n);
const E = PR / Math.SQRT2, RIM = [[-E, -E, 0], [E, E, 0], [E, -E, 0], [-E, E, 0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;

  const C = Cam(45, 0.5, 2.45);
  fit(C, [...RIM, [0, 0, PH + FZ + NZ + LMAX]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the pad, and the ring marked on it
  put(solid(g), prism(P, front, round(PR), round(PR - 2), 0, PH));
  mk("path", { d: poly(ringAt(P, round(CR + 12), PH)), class: "nf lo" }, g);
  const trail = mk("path", { class: "nf dash" }, g);

  // the rocket: two fins in the plane across the view, then the body, its rounded nose, a porthole
  const fins = SIDES.map(() => mk("path", { class: "sil" }, g));
  const body = solid(g), nose = solid(g);
  const port = mk("circle", { r: 4.6, class: "dot" }, g);
  const ring = round(CR), inner = round(CR - 1.6), tipIn = round(2.8, 6);
  const finShape = fillet(FIN, [2, 3, 2, 2], 4);

  // Hit test: the figure's resting box on screen. It never moves, so nothing here reads a tween.
  const pts = [...RIM, [0, 0, PH + FZ + NZ], [-CR - 15, CR + 15, PH], [CR + 15, -CR - 15, PH]].map((p) => P(...p));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const hit = ([x, y]) => x > Math.min(...xs) - 6 && x < Math.max(...xs) + 6 && y > Math.min(...ys) - 6 && y < Math.max(...ys) + 6;

  const tw = tween(0);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const zf = PH + z, z0 = zf + FZ;
    trail.setAttribute("d", z > 2 ? seg(P(0, 0, PH), P(0, 0, zf)) : "");
    SIDES.forEach(([a, b], k) => fins[k].setAttribute("d", poly(finShape.map(([r, h]) => P((a * r) / Math.SQRT2, (b * r) / Math.SQRT2, zf + h)))));
    put(body, prism(P, front, ring, inner, z0, z0 + BZ));
    nose.sil.setAttribute("d", poly(hull(OGIVE.flatMap(([r, h]) => ringAt(P, round(r), z0 + BZ + h)))));
    nose.cr.setAttribute("d", open(ringAt(P, run(tipIn, front), z0 + NZ)));
    place(port, P(CR / Math.SQRT2, CR / Math.SQRT2, z0 + BZ * 0.6));
  }

  const B = register(stage, (_dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(B.unregister);

  let on = false;
  function aim() {
    tset(tw, on ? lift : 0, performance.now(), 0);
    body.sil.classList.toggle("hi", on);
    nose.sil.classList.toggle("hi", on);
    fins.forEach((f) => f.classList.toggle("hi", on));
    port.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? "lift" : "rest";
    B.wake();
  }
  function setOn(v) { if (v !== on) { on = v; aim(); } }

  aim();
  draw(0);
  bag.add(pointer(stage, { move: (p) => setOn(hit(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; if (on) aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-launch",
  means: "A rocket standing on its fins on a round launch pad: over it, the rocket lifts off the pad.",
  rules: [1, 4, 5, 9],
  range: [14, 20, 24],
  tour: [[200, 150], [200, 230], null],
  mount,
});

})();
/* figure: ic-infra */
(function () {
/**
 * Ic-infra: building infrastructure at icon size. Two square pillars stand
 * on their own footings, and a long beam, a groove along its face, hangs
 * above them, the bright mark, with dashed drops to where it lands. Over
 * the figure, the beam lowers into place on the pillars. The slider is how
 * high the beam hangs before it is set.
 *
 * The pattern: one simple answer. One tween, and a hit test on the figure's
 * resting box on screen, which never moves.
 */
const {
  Cam, facing, fit, proj, prism, put, rings, seg, solid,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const FT = 8, ZP = 48, BH = 14, W = 20, A = 0, Bx = 90, GMAX = 26;
const BX0 = -8, BX1 = Bx + W + 8, BY0 = -1, BY1 = W + 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;

  const C = Cam(45, 0.5, 2.35);
  fit(C, [[A - 6, -6, 0], [Bx + W + 6, W + 6, 0], [A - 6, W + 6, 0], [Bx + W + 6, -6, 0], [BX0, BY0, ZP + BH + GMAX], [BX1, BY0, ZP + BH + GMAX]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the two footings and their pillars, far one first
  for (const x of [A, Bx]) {
    const [fr, fi] = rings(x - 6, -6, x + W + 6, W + 6, 3, 1.2);
    put(solid(g), prism(P, front, fr, fi, 0, FT));
    const [pr, pi] = rings(x, 0, x + W, W, 3.5, 1.3);
    put(solid(g), prism(P, front, pr, pi, FT, ZP));
  }

  // the drops to where the beam lands, then the beam and the groove along its face
  const drops = mk("path", { class: "nf dash" }, g);
  const beam = solid(g);
  const groove = mk("path", { class: "nf lo" }, beam.g);
  const [br, bi] = rings(BX0, BY0, BX1, BY1, 3.5, 1.4);

  // Hit test: the figure's resting box on screen. It never moves, so nothing here reads a tween.
  const pts = [[A - 6, -6, 0], [Bx + W + 6, W + 6, 0], [A - 6, W + 6, 0], [Bx + W + 6, -6, 0], [BX0, BY0, ZP + BH + GMAX], [BX1, BY0, ZP + BH + GMAX]].map((p) => P(...p));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const hit = ([x, y]) => x > Math.min(...xs) - 6 && x < Math.max(...xs) + 6 && y > Math.min(...ys) - 6 && y < Math.max(...ys) + 6;

  const tw = tween(gap);
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    const z0 = ZP + h;
    drops.setAttribute("d", h > 2 ? [A, Bx].map((x) => seg(P(x + W / 2, W / 2, ZP), P(x + W / 2, W / 2, z0))).join("") : "");
    put(beam, prism(P, front, br, bi, z0, z0 + BH));
    groove.setAttribute("d", seg(P(BX0 + 6, BY1, z0 + BH / 2), P(BX1 - 6, BY1, z0 + BH / 2)));
  }

  const L = register(stage, (_dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(L.unregister);

  let on = false;
  function aim() {
    tset(tw, on ? 0 : gap, performance.now(), 0);
    beam.sil.classList.add("hi");
    read.textContent = on ? "set" : "rest";
    L.wake();
  }
  function setOn(v) { if (v !== on) { on = v; aim(); } }

  aim();
  draw(gap);
  bag.add(pointer(stage, { move: (p) => setOn(hit(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { gap = v; aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-infra",
  means: "Two pillars on their footings and a beam hanging above them: over it, the beam lowers into place.",
  rules: [1, 4, 5, 6],
  range: [16, 22, 26],
  tour: [[200, 150], [150, 190], null],
  mount,
});

})();
/* figure: ic-community */
(function () {
/**
 * Ic-community: a growing community at icon size. Three people stand
 * round a low round hub, and the fourth place, front right, is empty, a
 * dashed circle on the ground. A newcomer, the bright mark, waits outside
 * it. Over the figure, the newcomer slides in on a spring and takes the
 * place. The slider is how far out it waits.
 *
 * The pattern: one simple answer. One spring, and a hit test on the figure's
 * resting box on screen, which never moves. The newcomer stays between the hub
 * and the person in front as it slides, so the paint order never changes.
 */
const {
  Cam, facing, fit, hull, open, poly, proj, prism, put, rad, ringAt, rrect, run, solid, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const HR = 26, HH = 13, RR = 54, FR = 12, NR = 9.5, NZ = 36, N1 = NZ + NR, OMAX = 36;
const BODY = [[FR, 0], [11, 11], [13, 21], [12, 24.5], [7.5, 27.5]], GAP = -20, SEATS = [70, 160, 250];
const HEAD = [-84, -70, -56, -42, -28, -14, 0, 14, 28, 42, 56, 70, 84].map((a) => [NR * Math.cos(rad(a)), NZ + NR * Math.sin(rad(a))]);

/** World [x, y] at angle deg and radius r: angle 0 points right on screen, 90 away from the viewer. */
const dir = (deg, r) => { const c = Math.cos(rad(deg)) * r, s = Math.sin(rad(deg)) * r; return [(c - s) / Math.SQRT2, (-c - s) / Math.SQRT2]; };
const disc = ([x, y], r, n = 8) => rrect(x - r, y - r, x + r, y + r, r, n);
/** The screen extremes of a round solid at c: for the camera's fit and the hit box. */
const ext = (c, r, h) => [0, 90, 180, 270].flatMap((a) => { const d = dir(a, r); return [[c[0] + d[0], c[1] + d[1], 0], [c[0] + d[0], c[1] + d[1], h]]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let outR = value;

  const C = Cam(45, 0.5, 2.3);
  const restPts = [...ext([0, 0], HR, HH), ...SEATS.flatMap((a) => ext(dir(a, RR), FR, N1))];
  fit(C, [...restPts, ...ext(dir(GAP, RR + OMAX), FR, N1)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A person at c: a body with round shoulders, its crease where they turn, and a round head. */
  const person = (parent) => ({ body: solid(parent), head: solid(parent) });
  const lathe = (c, prof) => poly(hull(prof.flatMap(([r, z]) => ringAt(P, disc(c, r), z))));
  const pose = (p, c) => {
    p.body.sil.setAttribute("d", lathe(c, BODY));
    p.body.cr.setAttribute("d", open(ringAt(P, run(disc(c, 11.6), front), 23)));
    p.head.sil.setAttribute("d", lathe(c, HEAD));
  };

  // the empty place on the ground, then far to near (by x + y): two people behind, the hub, the newcomer, the one in front
  mk("path", { d: poly(disc(dir(GAP, RR), FR, 6).map((q) => P(q.u, q.v, 0))), class: "nf dash" }, g);
  pose(person(g), dir(SEATS[0], RR));
  pose(person(g), dir(SEATS[1], RR));
  put(solid(g), prism(P, front, disc([0, 0], HR, 12), disc([0, 0], HR - 2, 12), 0, HH));
  const nw = person(g);
  for (const s of [nw.body, nw.head]) s.sil.classList.add("hi");
  pose(person(g), dir(SEATS[2], RR));

  // Hit test: the figure's resting box on screen. It never moves, so nothing here reads the spring.
  const pts = [...restPts, ...ext(dir(GAP, RR + OMAX), FR, N1)].map((p) => P(...p));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const hit = ([x, y]) => x > Math.min(...xs) - 6 && x < Math.max(...xs) + 6 && y > Math.min(...ys) - 6 && y < Math.max(...ys) + 6;

  const sp = spring(RR + outR);
  let last = NaN;
  function draw(r) {
    if (r === last) return;
    last = r;
    pose(nw, dir(GAP, r));
  }

  const L = register(stage, (dt) => { const moving = stepS(sp, dt); draw(sp.x); return moving; });
  bag.add(L.unregister);

  let on = false;
  function aim() {
    sp.t = on ? RR : RR + outR;
    read.textContent = on ? "join" : "rest";
    L.wake();
  }
  function setOn(v) { if (v !== on) { on = v; aim(); } }

  aim();
  draw(sp.x);
  bag.add(pointer(stage, { move: (p) => setOn(hit(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { outR = v; aim(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ic-community",
  means: "Three people round a hub, one place empty: over it, a newcomer slides in and joins the ring.",
  rules: [1, 4, 5, 8],
  range: [24, 30, 36],
  tour: [[200, 170], [320, 170], null],
  mount,
});

})();
window.__hlBoot();
