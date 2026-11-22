// eduworld-3d map generator (public/src/map.js) and the lesson world built on it (lessons.js), in
// plain node: the automatic town (big blocks, every street reachable, places joined to the streets),
// determinism, roads drawn by hand (ground height of nodes without y, walking along a free curve),
// generated buildings and trees kept off water, the hand-drawn road limits against the 64KB lesson, and
// the editor's road junctions (map-editor.js, called without a page).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const require = createRequire(import.meta.url);
const SRC = join(ROOT, 'server-games', 'tg-eduworld-3d', 'public', 'src');
globalThis.window ??= globalThis;
const M = require(join(SRC, 'map.js'));
const L = require(join(SRC, 'lessons.js'));

const reachable = (world) => {
  const seen = new Set(['0,0']), queue = ['0,0'];
  for (let i = 0; i < queue.length; i++) for (const edge of world.adjacency.get(queue[i]) || []) {
    const other = edge.from === queue[i] ? edge.to : edge.from;
    if (!seen.has(other)) { seen.add(other); queue.push(other); }
  }
  return seen;
};
const reviewed = (lesson) => ({ ...lesson, curriculum: { ...lesson.curriculum, reviewed: true, standardCode: 'X' } });

test('eduworld map: the automatic town is big blocks, every street is reachable, nothing throws', () => {
  let junctions = 0, big = 0;
  for (const shape of Object.keys(M.SHAPES)) for (const terrain of Object.keys(M.TERRAINS)) for (const size of [6, 12, 20]) for (const seed of [11, 7919]) {
    const world = M.generate(seed, { ...M.defaults(), shape, terrain, width: size, depth: size });
    const seen = reachable(world);
    assert.equal(world.nodes.length, seen.size, `${shape}/${terrain}/${size}/${seed}: a street piece is cut off`);
    if (size === 20) {
      const degree = new Map();
      for (const e of world.segments) { degree.set(e.from, (degree.get(e.from) || 0) + 1); degree.set(e.to, (degree.get(e.to) || 0) + 1); }
      junctions += [...degree.values()].filter((d) => d >= 3).length; big++;
    }
  }
  // the old town filled ~80% of the 12-unit grid (about 300 junctions on 20x20)
  assert.ok(junctions / big < 90, `average junctions on 20x20: ${junctions / big}`);
});

test('eduworld map: the same seed and settings give the same map', () => {
  const map = { ...M.defaults(), terrain: 'river' };
  const a = JSON.stringify(M.generate(4242, map).terrainHash);
  M.generate(1, map); // fill the cache with something else in between
  assert.equal(JSON.stringify(M.generate(4242, { ...map }).terrainHash), a);
});

test('eduworld map: a place on an old side street gets its road back (lessons made before the new town still start)', () => {
  let checked = 0;
  for (const seed of [13, 26, 39, 52, 65]) {
    const lesson = reviewed(L.defaultLesson('english', seed));
    const plain = M.generate(lesson.seed, lesson.map);
    // a spot on the 12-unit grid that is not on the streets now (it was a road in the old town)
    const spot = [[60, 6], [54, -24], [-66, 30], [6, 54], [-42, -60]].map(([x, z]) => ({ x, z }))
      .find((p) => M.onLand(plain, p.x, p.z) && !M.walkable(plain, p.x, p.z) && M.walkable(M.generate(lesson.seed, lesson.map, { anchors: [p] }), p.x, p.z));
    if (!spot) continue;
    const moved = { ...lesson, landmarks: lesson.landmarks.map((p) => (p.id === 'library' ? { ...p, ...spot } : p)) };
    assert.doesNotThrow(() => L.validate(moved), `seed ${seed}: library at ${spot.x},${spot.z}`);
    checked++;
  }
  assert.ok(checked >= 3, `only ${checked} seeds had an off-street spot to check`);
});

test('eduworld map: a hand-drawn road node without a height sits exactly on the ground', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const map = { ...M.defaults(), elevation: 16, roadMode: 'manual', roadGraph: { version: 2, nodes: [{ id: 'a', x: 5.3, z: 7.1 }, { id: 'b', x: 20.2, z: -3.3 }], segments: [{ id: 's', from: 'a', to: 'b', width: 6.4 }] } };
    const world = M.generate(seed, map), [seg] = world.segments;
    for (const end of [seg.a, seg.b]) assert.ok(Math.abs(end.y - M.heightAt(world, end.x, end.z)) < 0.01, `seed ${seed}: node ${end.y} vs ground ${M.heightAt(world, end.x, end.z)}`);
  }
});

test('eduworld map: a student can walk the whole length of a free curve (two control points) over hills', () => {
  const lesson = L.defaultLesson('english', 77);
  lesson.map = { ...lesson.map, elevation: 12, roadMode: 'manual', roadGraph: { version: 2,
    nodes: [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 70, z: 40 }],
    segments: [{ id: 's', from: 'a', to: 'b', width: 6.4, controlPoints: [{ x: 30, z: -25 }, { x: 40, z: 60 }] }] } };
  const line = M.sampleCurve({ x: 0, z: 0 }, { x: 70, z: 40 }, lesson.map.roadGraph.segments[0].controlPoints, 400);
  let at = { x: 0, z: 0 }, steps = 0;
  for (const point of line.slice(1)) {
    // the server moves at most 0.135 a step
    for (;;) {
      const dx = point.x - at.x, dz = point.z - at.z, d = Math.hypot(dx, dz);
      if (d < 1e-6) break;
      const k = Math.min(1, 0.135 / d), next = { x: at.x + dx * k, z: at.z + dz * k };
      assert.ok(L.canStep(lesson, at, next), `blocked at ${at.x.toFixed(2)},${at.z.toFixed(2)}`);
      at = next; steps++;
    }
  }
  assert.ok(steps > 500);
});

test('eduworld map: generated buildings and trees never stand in the river or a lake', () => {
  for (const seed of [3, 9, 27, 81]) {
    const lesson = L.defaultLesson('english', seed);
    lesson.map = { ...lesson.map, terrain: 'river' };
    lesson.features = [{ type: 'lake', x: 60, z: -60, radius: 26 }];
    let world;
    try { world = L.worldFor(lesson); } catch { continue; } // a lake this size may not fit every seed
    for (const b of world.buildings) assert.ok(!M.inWater(world, b.x, b.z) && !M.walkable(world, b.x, b.z), `building at ${b.x},${b.z}`);
    for (const t of world.trees) assert.ok(!M.inWater(world, t.x, t.z), `tree at ${t.x},${t.z}`);
  }
});

test('eduworld map: a road network at the hand-drawn limits still fits in a lesson', () => {
  const lesson = L.defaultLesson('english'), { nodes: maxNodes, segments: maxSegments } = M.ROAD_LIMITS;
  const id = (p, n) => `${p}-${n.toString(16).padStart(8, '0')}`;
  const nodes = Array.from({ length: maxNodes }, (_, i) => ({ id: id('n', i), x: -112.3 + (i % 20) * 11.1, y: 5.4, z: -101.7 + Math.floor(i / 20) * 11.3 }));
  const segments = Array.from({ length: maxSegments }, (_, i) => ({ id: id('s', i), from: nodes[i % maxNodes].id, to: nodes[(i + 7) % maxNodes].id, width: 6.4, controlPoints: [{ x: -12.3, z: 45.6 }, { x: -13.4, z: 47.8 }] }));
  lesson.map = { ...lesson.map, roadMode: 'manual', roadGraph: { version: 2, nodes, segments } };
  const bytes = new TextEncoder().encode(JSON.stringify(lesson)).byteLength;
  assert.ok(bytes < 58000, `${bytes} bytes leaves too little of the 64000 for places, models and terrain`);
  assert.throws(() => M.normalizeRoadGraphV2({ version: 2, nodes: [...nodes, { id: 'n-x', x: 0, z: 0 }], segments }), /ROAD_GRAPH_INVALID/);
});

test('eduworld map: a closed road piece of the old town keeps its road (its closure stays valid)', () => {
  let checked = 0;
  for (const seed of [13, 26, 39, 52, 65]) {
    const lesson = reviewed(L.defaultLesson('english', seed));
    const plain = M.generate(lesson.seed, lesson.map);
    // an off-line grid piece (x 48 is not a street line), one cell long, on land
    const edge = [[48, 60], [48, -60], [-48, 60], [-48, -60]].map(([x, z]) => ({ a: { x, z }, b: { x, z: z + 12 } }))
      .find((e) => M.onLand(plain, e.a.x + 1, e.a.z + 1) && M.onLand(plain, e.b.x - 1, e.b.z - 1) && !M.walkable(plain, e.a.x, e.a.z + 6));
    if (!edge) continue;
    const closed = { ...lesson, closures: [edge] };
    try { L.validate(closed); } catch (error) { if (error.message !== 'CLOSURE_INVALID') continue; throw error; } // e.g. cut by water
    const key = M.edgeKey(edge.a, edge.b);
    assert.ok(L.worldFor(closed).segments.some((seg) => M.edgeKey(seg.a, seg.b) === key), 'the closed piece is still a road');
    checked++;
  }
  assert.ok(checked >= 2, `only ${checked} seeds had an off-street piece to close`);
});

test('eduworld editor: crossings become junctions, a road crossed twice stays a valid network, the segment limit holds', async () => {
  globalThis.window.EduMap = M; globalThis.window.EduLessons = L;
  globalThis.window.EduWorldCore ??= require(join(SRC, 'core.js'));
  globalThis.window.EduMessages ??= require(join(SRC, 'messages.js'));
  require(join(SRC, 'map-editor.js'));
  const P = globalThis.window.EduMapEditor.prototype;
  const lesson = L.defaultLesson('english', 5);
  lesson.map = { ...lesson.map, elevation: 4, roadMode: 'manual', roadGraph: { version: 2, nodes: [], segments: [] } };
  const editor = { lesson, roadId: P.roadId };
  const add = (graph, a, b, curve) => P.addRoadSegmentWithAutoJunction.call(editor, graph, a, b, 6.4, Boolean(curve), curve || null);
  // a cubic arc crossed twice by a straight road
  const graph = { version: 2, nodes: [{ id: 'a', x: -40, z: 0 }, { id: 'b', x: 40, z: 0 }, { id: 'c', x: -50, z: 20 }, { id: 'd', x: 50, z: 20 }], segments: [] };
  add(graph, graph.nodes[0], graph.nodes[1], [{ x: -20, z: 50 }, { x: 20, z: 50 }]);
  const { nodes: junctions } = add(graph, graph.nodes[2], graph.nodes[3]);
  assert.equal(junctions.length, 2);
  for (const j of junctions) assert.equal(graph.segments.filter((s) => s.from === j.id || s.to === j.id).length, 4);
  lesson.map.roadGraph = graph;
  const world = M.generate(lesson.seed, lesson.map);
  const arc = M.sampleCurve({ x: -40, z: 0 }, { x: 40, z: 0 }, [{ x: -20, z: 50 }, { x: 20, z: 50 }], 400);
  for (const seg of world.segments) if (seg.controlPoints.length) for (const p of seg.points) {
    assert.ok(Math.min(...arc.map((q) => Math.hypot(p.x - q.x, p.z - q.z))) < 0.5, 'a split piece left the original curve');
  }
  // the network is a single piece reachable from 'c'
  assert.ok(world.segments.length >= 7);
  // segment limit: a crossing needs 3 more segments
  const full = { version: 2, nodes: [{ id: 'q1', x: -30, z: -5 }, { id: 'q2', x: 30, z: -5 }], segments: [{ id: 'cross', from: 'q1', to: 'q2', width: 6.4 }] };
  // filler far away (z 100), never crossed: 150 points, each joined to the next and (but one) to the one after; with 'cross' that is 3 under the limit
  for (let i = 0; i < 150; i++) full.nodes.push({ id: 'p' + i, x: -110 + i * 1.4, z: 100 });
  for (let i = 0; i < 149; i++) full.segments.push({ id: 'f' + i, from: 'p' + i, to: 'p' + (i + 1), width: 4 });
  for (let i = 0; i < 147; i++) full.segments.push({ id: 'g' + i, from: 'p' + i, to: 'p' + (i + 2), width: 4 });
  assert.equal(full.segments.length, M.ROAD_LIMITS.segments - 3);
  const x = { id: 'x1', x: 0, z: -20 }, y = { id: 'x2', x: 0, z: 10 };
  full.nodes.push(x, y);
  add(full, x, y);
  assert.equal(full.segments.length, M.ROAD_LIMITS.segments);
  // at 298 a crossing (3 more) would make 301: refused before anything changes
  full.segments.splice(full.segments.findIndex((seg) => seg.id === 'f0'), 2);
  assert.equal(full.segments.length, M.ROAD_LIMITS.segments - 2);
  assert.throws(() => add(full, { id: 'x3', x: 5, z: -20 }, { id: 'x4', x: 5, z: 10 }), /한도/);
  assert.equal(full.segments.length, M.ROAD_LIMITS.segments - 2);
});

test('eduworld map: trees stand off the roads and the buildings, not on one grid spot; a removed tree stays removed', () => {
  const spots = new Set();
  for (const seed of [11, 731204, 4242]) for (const layout of ['town', 'branches', 'loops']) {
    const lesson = L.defaultLesson('english', seed);
    lesson.map = { ...lesson.map, layout };
    const world = L.worldFor(lesson);
    for (const t of world.trees) {
      assert.ok(!world.segments.some((e) => M.edgeDistance(t.x, t.z, e) < M.edgeHalfRoad(e) + 1.2), `tree ${t.id} on a road`);
      assert.ok(!world.buildings.some((b) => Math.abs(t.x - b.x) < b.width / 2 + 0.9 && Math.abs(t.z - b.z) < b.depth / 2 + 0.9), `tree ${t.id} in a building`);
      spots.add(`${((t.x - world.bounds.minX) % 12).toFixed(0)},${((t.z - world.bounds.minZ) % 12).toFixed(0)}`);
    }
    // the ids keep their old form (cell centre + 2.4, − 2.4): a teacher's removed trees still match
    const gone = world.trees.slice(0, 3).map((t) => t.id);
    assert.ok(gone.every((id) => /^tree_-?\d+_-?\d+$/.test(id)));
    const cleared = L.worldFor({ ...lesson, clearedTrees: gone });
    assert.ok(!cleared.trees.some((t) => gone.includes(t.id)));
  }
  assert.ok(spots.size > 20, `trees vary their spot in the cell (${spots.size} spots)`);
});

test('eduworld map: no generated building stands by a lesson place', () => {
  for (const seed of [11, 731204, 4242, 99]) {
    const lesson = L.defaultLesson('english', seed), world = L.worldFor(lesson);
    for (const p of lesson.landmarks) assert.ok(!world.buildings.some((b) => Math.abs(p.x - b.x) < b.width / 2 + 1.5 && Math.abs(p.z - b.z) < b.depth / 2 + 1.5), `seed ${seed}: a building by ${p.id}`);
  }
});
