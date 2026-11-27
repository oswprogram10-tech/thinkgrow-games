// Stage judging, checked with the game's own code (src/utils/judge.ts, geometry.ts, data/stages.ts bundled
// with esbuild). Every stage must be solvable with the game's cut rule, also with small hand errors, and a
// shortcut shape that skips the stage's idea must not pass. Skipped when the source dependencies are not
// installed (run `npm ci` in sources/shape-clippers).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, '..');
const ESBUILD = join(SRC, 'node_modules', 'esbuild', 'lib', 'main.js');
const skip = existsSync(ESBUILD) ? false : 'sources/shape-clippers/node_modules is not installed';

async function loadGame() {
  const esbuild = await import(pathToFileURL(ESBUILD).href);
  const dir = mkdtempSync(join(tmpdir(), 'tg-shape-judge-'));
  const out = join(dir, 'game.mjs');
  await esbuild.build({
    stdin: {
      contents: "export * from './src/utils/geometry'; export * from './src/utils/judge'; export { STAGES } from './src/data/stages';",
      resolveDir: SRC,
      loader: 'ts',
    },
    bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent',
  });
  const mod = await import(pathToFileURL(out).href);
  rmSync(dir, { recursive: true, force: true });
  return mod;
}

// Small seeded random numbers so the test is the same on every run.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function makeChar(G, shape) {
  const p = shape === 'circle' ? G.createCircle(70) : shape === 'square' ? G.createSquare(140) : G.createRoundedRect(140, 140, 24);
  return { poly: p, init: G.calculatePolygonArea(p), pos: { x: 0, y: 0 }, rot: 0 };
}

/** The game's cut (GameCanvas.performCut): target minus cutter, at least 10% of the start area left. */
function cut(G, target, cutter) {
  const r = G.cutPolygon(G.transformPolygon(target.poly, target.pos, target.rot), G.transformPolygon(cutter.poly, cutter.pos, cutter.rot), target.init * 0.1);
  if (r.status !== 'ok') return r.status;
  target.poly = r.main.map((p) => G.worldToLocal(p, target.pos, target.rot));
  return 'ok';
}

/** Rotation a child can set: a multiple of 15° (default snap), or of 5° in free mode when 15° is too far off. */
function reachableAngle(deg) {
  const s15 = Math.round(deg / 15) * 15;
  return Math.abs(s15 - deg) <= 2 ? s15 : Math.round(deg / 5) * 5;
}

/**
 * Solve a silhouette stage by hand-like cuts: the square semoni slides along each edge of the target's convex
 * hull, then one corner cut per inner (reflex) corner. `jitter` px of random error on every placement.
 */
function solve(G, stage, jitter, rand) {
  const t = stage.targetSilhouette;
  const N = makeChar(G, stage.nemoniStart.shape ?? 'roundSquare');
  const S = makeChar(G, stage.semoniStart.shape ?? 'circle');
  const err = () => (rand() * 2 - 1) * jitter;
  // Lay nemoni over the target's bounding box (a target is not always centred on its box).
  const xs = t.polygon.map((p) => p[0]), ys = t.polygon.map((p) => p[1]);
  const bx = (Math.min(...xs) + Math.max(...xs)) / 2, by = (Math.min(...ys) + Math.max(...ys)) / 2;
  N.pos = { x: t.position.x + bx + err(), y: t.position.y + by + err() };
  N.rot = 0;
  const local = t.polygon;
  const hull = convexHull(local);
  const world = (p) => [p[0] + t.position.x, p[1] + t.position.y];
  let usedFree = false;
  for (let i = 0; i < hull.length; i++) {
    const a = world(hull[i]);
    const b = world(hull[(i + 1) % hull.length]);
    const ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey), ux = ex / L, uy = ey / L;
    const nx = uy, ny = -ux; // outward normal (positive-area hull)
    const exact = (Math.atan2(ey, ex) * 180) / Math.PI;
    const ang = reachableAngle(exact);
    // A hull chord across a notch is only a helper cut; count free rotation for real sides of the target.
    const ia = local.indexOf(hull[i]), ib = local.indexOf(hull[(i + 1) % hull.length]);
    const realSide = Math.abs(ia - ib) === 1 || Math.abs(ia - ib) === local.length - 1;
    if (ang % 15 !== 0 && realSide) usedFree = true;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    for (const depth of [70, 210]) {
      for (let s = -280; s <= 280; s += 70) {
        const d = depth + err();
        S.rot = ang;
        S.pos = { x: mx + nx * d + ux * s, y: my + ny * d + uy * s };
        cut(G, N, S);
      }
    }
  }
  for (const [cx, cy, qx, qy] of reflexCorners(local)) {
    // Put the semoni's corner on the inner corner, covering the quadrant (qx, qy) that lies outside the shape.
    S.rot = 0;
    S.pos = { x: t.position.x + cx + qx * (70 + err()), y: t.position.y + cy + qy * (70 + err()) };
    cut(G, N, S);
  }
  const j = G.judgeSilhouette(G.transformPolygon(N.poly, N.pos, N.rot), G.transformPolygon(local, t.position, t.rotation));
  return { ...j, usedFree };
}

function convexHull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
  for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
  // Positive shoelace area, so (uy, -ux) is the outward normal of each edge.
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Reflex corners of an axis-aligned notch: [x, y, qx, qy] with (qx, qy) the outside quadrant direction. */
function reflexCorners(poly) {
  const out = [];
  let area2 = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area2 += a[0] * b[1] - b[0] * a[1]; }
  for (let i = 0; i < poly.length; i++) {
    const p = poly[(i + poly.length - 1) % poly.length], c = poly[i], n = poly[(i + 1) % poly.length];
    const turn = (c[0] - p[0]) * (n[1] - c[1]) - (c[1] - p[1]) * (n[0] - c[0]);
    if (Math.sign(turn) === Math.sign(area2) || turn === 0) continue; // convex corner
    // The notch lies between the two edges that leave this corner.
    const qx = Math.sign((p[0] - c[0]) + (n[0] - c[0]));
    const qy = Math.sign((p[1] - c[1]) + (n[1] - c[1]));
    out.push([c[0], c[1], qx, qy]);
  }
  return out;
}

test('every silhouette stage can be solved with the game cut, also with ±3 px hand errors', { skip }, async () => {
  const G = await loadGame();
  const free = [];
  for (const stage of G.STAGES.filter((s) => s.type === 'silhouette')) {
    const exact = solve(G, stage, 0, rng(1));
    assert.ok(exact.pass, `${stage.id}: exact solution fails (${exact.reason}, fill ${exact.fill.toFixed(3)}, overflow ${exact.overflow.toFixed(3)}, gap ${exact.shapeGap.toFixed(1)})`);
    if (exact.usedFree) free.push(stage.id);
    const rand = rng(7);
    let passed = 0;
    const runs = 30;
    for (let i = 0; i < runs; i++) if (solve(G, stage, 3, rand).pass) passed++;
    assert.ok(passed / runs >= 0.9, `${stage.id}: only ${passed}/${runs} solutions with ±3 px errors pass`);
  }
  // Only these stages need the free (5°) rotation; their hints say so.
  assert.deepEqual(free, ['4-2']);
});

test('a rectangle or a square cannot pass a stage whose target is neither', { skip }, async () => {
  const G = await loadGame();
  for (const stage of G.STAGES.filter((s) => s.type === 'silhouette')) {
    const t = stage.targetSilhouette;
    const target = G.transformPolygon(t.polygon, t.position, t.rotation);
    const isRect = t.polygon.length === 4 && t.polygon.every(([x, y]) => t.polygon.some(([x2, y2]) => x2 === x && y2 !== y) && t.polygon.some(([x2, y2]) => y2 === y && x2 !== x));
    if (isRect) continue;
    for (let w = 40; w <= 140; w += 5) for (let h = 40; h <= 140; h += 5) for (let ox = -30; ox <= 30; ox += 5) for (let oy = -30; oy <= 30; oy += 5) {
      const rect = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [x + ox + t.position.x, y + oy + t.position.y]);
      const j = G.judgeSilhouette(rect, target);
      assert.ok(!j.pass, `${stage.id}: a ${w}x${h} rectangle at (${ox},${oy}) passes`);
    }
    for (let d = 30; d <= 99; d++) {
      const diamond = [[0, -d], [d, 0], [0, d], [-d, 0]].map(([x, y]) => [x + t.position.x, y + t.position.y]);
      assert.ok(!G.judgeSilhouette(diamond, target).pass, `${stage.id}: a 45° square with half diagonal ${d} passes`);
    }
  }
});

test('stage figures say what they are: the point-symmetric stage turns onto itself, the line-symmetric one mirrors', { skip }, async () => {
  const G = await loadGame();
  const area = (pieces) => (pieces ?? []).reduce((a, p) => a + G.calculatePolygonArea(p), 0);
  const at = (poly, f) => poly.map(([x, y]) => f(x, y)).map(([x, y]) => [x + 1000, y + 1000]);
  const s22 = G.STAGES.find((s) => s.id === '2-2');
  assert.equal(s22.symmetryGoal.type, 'point');
  const L = s22.targetSilhouette.polygon;
  const turned = area(G.checkIntersection(at(L, (x, y) => [x, y]), at(L, (x, y) => [-x, -y])));
  assert.ok(Math.abs(turned / G.calculatePolygonArea(L) - 1) < 1e-6, '2-2 target is point symmetric');
  assert.equal(s22.semoniStart.shape, 'square', '2-2 gives a cutter with right angles');
  const s21 = G.STAGES.find((s) => s.id === '2-1');
  assert.equal(s21.symmetryGoal.type, 'line');
  assert.ok(s21.symmetryGoal.axisX < s21.targetSilhouette.position.x - 50, 'the axis is left of the right wing');
});

test('the cut refuses a hole, keeps the largest piece and the 10% floor', { skip }, async () => {
  const G = await loadGame();
  const square = G.createSquare(140).map(([x, y]) => [x + 500, y + 300]);
  const inner = G.createCircle(30).map(([x, y]) => [x + 500, y + 300]);
  assert.equal(G.cutPolygon(square, inner, 0).status, 'hole');
  const far = G.createSquare(140).map(([x, y]) => [x + 900, y + 300]);
  assert.equal(G.cutPolygon(square, far, 0).status, 'no-overlap');
  const cover = G.createSquare(400).map(([x, y]) => [x + 500, y + 300]);
  assert.equal(G.cutPolygon(square, cover, 0).status, 'vanish');
  const half = G.createSquare(140).map(([x, y]) => [x + 570, y + 300]);
  const r = G.cutPolygon(square, half, 0);
  assert.equal(r.status, 'ok');
  assert.ok(Math.abs(r.area - 9800) < 1);
  const most = G.createSquare(140).map(([x, y]) => [x + 510, y + 300]); // leaves a 10 px strip = 7%
  assert.equal(G.cutPolygon(square, most, 19600 * 0.1).status, 'too-small');
});

test('fraction labels are exact only when exact', { skip }, async () => {
  const G = await loadGame();
  assert.equal(G.formatAsFraction(0.5).fractionText, '1/2');
  assert.equal(G.formatAsFraction(0.75).fractionText, '3/4');
  assert.equal(G.formatAsFraction(1).fractionText, '1 (전체)');
  assert.equal(G.formatAsFraction(0.47).fractionText, '1/2보다 조금 작음');
  assert.equal(G.formatAsFraction(0.53).fractionText, '1/2보다 조금 큼');
  assert.equal(G.formatAsFraction(0.46).fractionText, G.formatAsFraction(0.54).fractionText.replace('큼', '작음'), 'symmetric around 1/2');
  assert.equal(G.formatAsFraction(0.29).fractionText, '1/4보다 조금 큼');
  assert.equal(G.formatAsFraction(0.42).fractionText, '약 0.42');
});
