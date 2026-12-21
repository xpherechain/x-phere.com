/* XPHERE line figures for ecosystem.html — built by _src/hairline_build.py */
/* figure: xp-build */
(function () {
/**
 * xp-build: a studded building plate, 4 × 4 cells, with a few small builds of
 * rounded bricks standing on it, each brick carrying its stud: a skyline under
 * construction. One new brick is in hand: at rest it hovers just above its
 * spot, about to seat, and holds the bright edge. The cell under the pointer
 * takes it: the brick lifts a little, carries over and makes a short drop onto
 * the cell, seating on the 700ms lift curve; the builds round it lift their top
 * brick off its studs, less with distance, staggered outwards by |i − a|.
 * Leaving, it lifts off and settles back to hover over its rest spot. It is
 * never made or removed, so nothing pops. The slider is the stagger step, in ms.
 *
 * The pattern: discrete items (Riffle) on a grid. Tweens, a stagger by
 * distance, and a hit test on the rest pose: the pointer's ray is walked down
 * each build's resting column, front first, so a brick moving under the
 * pointer cannot change the choice. The brick in hand moves in the paint
 * order as it crosses the diagonals (a.after(b)), never redrawn from scratch.
 */
const {
  Cam, fit, facing, prism, proj, rings, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, U = 20, M = 4, PT = 4.5, BI = 1.4, BH = 12, BR = 3, SR = 5, SH = 3.4;
const HOVER = 7, HOP = 14, LIFT = [0, 7, 3.5, 1.5];
// REST[j][i]: the bricks standing on cell (i, j) at rest. (0, 0) is the far corner, so the tall builds stand at the back.
const REST = [
  [3, 1, 0, 2],
  [2, 0, 1, 0],
  [0, 1, 0, 0],
  [1, 0, 0, 0],
];
const R0 = [2, 1]; // the build the brick in hand hovers over at rest, its stud showing in the gap: the one bright mark
const dist = (a, b) => Math.max(Math.abs(a.i - b.i), Math.abs(a.j - b.j));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = value;

  // Fitted to the most extreme pose: a lifted top brick on every build, and the brick in hand carried over any cell.
  const C = Cam(45, 0.5, 1.9);
  const ext = [[-M, -M, -PT], [N * U + M, -M, -PT], [-M, N * U + M, -PT], [N * U + M, N * U + M, -PT]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const z = REST[j][i] * BH + Math.max(LIFT[1], HOP) + BH + SH;
    ext.push([i * U, j * U, z], [(i + 1) * U, j * U, z], [i * U, (j + 1) * U, z]);
  }
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // The plate: one thin solid, its thickness the crease.
  const [po, pi] = rings(-M, -M, N * U + M, N * U + M, 7, 1.8);
  put(solid(g), prism(P, front, po, pi, -PT, 0));
  const base = mk("g", {}, g);

  /** A brick at cell corner (x, y), in cells: a rounded square body and the stud on its top. */
  const piece = (parent) => ({ body: solid(parent), stud: solid(parent), drawn: NaN });
  function draw(pc, x, y, z) {
    const key = `${x}|${y}|${z}`;
    if (key === pc.drawn) return;
    pc.drawn = key;
    const cx = (x + 0.5) * U, cy = (y + 0.5) * U;
    const [o, i] = rings(x * U + BI, y * U + BI, (x + 1) * U - BI, (y + 1) * U - BI, BR, 1.3);
    const [ko, ki] = rings(cx - SR, cy - SR, cx + SR, cy + SR, SR, 0.8);
    put(pc.body, prism(P, front, o, i, z, z + BH));
    put(pc.stud, prism(P, front, ko, ki, z + BH, z + BH + SH));
  }

  // Cells back to front, by ascending i + j, a group each: its plate stud, then its bricks bottom up.
  const cells = [];
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = 0; i < N; i++) {
    const j = s - i;
    if (j < 0 || j >= N) continue;
    const cx = (i + 0.5) * U, cy = (j + 0.5) * U, h0 = REST[j][i], cg = mk("g", {}, g);
    const [ko, ki] = rings(cx - SR, cy - SR, cx + SR, cy + SR, SR, 0.8);
    put(solid(cg), prism(P, front, ko, ki, 0, SH));
    const bricks = [];
    for (let k = 0; k < h0; k++) bricks.push(piece(cg));
    cells.push({ i, j, h0, g: cg, bricks, top: tween(0) });
  }
  const R = cells.find((c) => c.i === R0[0] && c.j === R0[1]);

  // The brick in hand: where it is going (x, y in cells, z its seat), and a hop that carries it over the builds between.
  const hg = mk("g", {}, g), hand = piece(hg);
  hand.body.sil.classList.add("hi");
  hand.stud.sil.classList.add("hi");
  const hx = tween(R.i), hy = tween(R.j), hz = tween(R.h0 * BH + HOVER), hop = tween(0);
  let goal = R, carrying = false, after = null;

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cells) {
      const lift = tval(c.top, now);
      c.bricks.forEach((pc, k) => draw(pc, c.i, c.j, k * BH + (k === c.h0 - 1 ? lift : 0)));
      if (!tdone(c.top, now)) moving = true;
    }
    const x = tval(hx, now), y = tval(hy, now);
    // nearly over the cell: let the hop go, a short drop onto the seat
    if (carrying && Math.hypot(goal.i - x, goal.j - y) < 0.12) { carrying = false; tset(hop, 0, now, 0); }
    draw(hand, x, y, tval(hz, now) + tval(hop, now));
    // paint it after the last cell on a diagonal no nearer than its own
    let last = null;
    for (const c of cells) if (c.i + c.j <= x + y + 0.01) last = c;
    if (last !== after) { after = last; (last ? last.g : base).after(hg); }
    for (const t of [hx, hy, hz, hop]) if (!tdone(t, now)) moving = true;
    return moving || carrying;
  });
  bag.add(B.unregister);

  // Hit test on the rest or target pose: walk the pointer's ray down each column as it stands at rest, the chosen one with its new
  // brick seated, front first; the first it passes through is the cell. Nothing read here is a moving value.
  const byFront = cells.slice().reverse();
  function hit([sx, sy]) {
    for (const c of byFront) {
      for (let z = (c.h0 + (c === act ? 1 : 0)) * BH + SH; z > -1; z -= 1.5) {
        const [x, y] = unproj(C, sx, sy, Math.max(z, 0));
        if (x >= c.i * U && x < (c.i + 1) * U && y >= c.j * U && y < (c.j + 1) * U) return c;
      }
    }
    return null;
  }

  let act = null;
  /** Gives the brick in hand to cell a (null sends it back to hover at rest). The lifts spread out from the cell chosen, or the one let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a || act, to = a || R;
    act = a;
    for (const c of cells) tset(c.top, a && c !== a && c.h0 ? LIFT[Math.min(dist(c, a), 3)] : 0, now, dist(c, from) * step);
    if (to !== goal) { carrying = true; tset(hop, HOP, now, 0); }
    goal = to;
    tset(hx, to.i, now, 0); tset(hy, to.j, now, 0); tset(hz, to.h0 * BH + (a ? 0 : HOVER), now, 0);
    read.textContent = a ? `cell ${a.i + 1}·${a.j + 1}` : "rest";
    B.wake();
  }
  read.textContent = "rest";

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { step = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "xp-build",
  means: "A studded plate with small builds on it: the brick in hand drops onto the cell under the pointer, and the builds round it lift in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[173, 182], [200, 102], [254, 215], null],
  mount,
});

})();
window.__hlBoot();
