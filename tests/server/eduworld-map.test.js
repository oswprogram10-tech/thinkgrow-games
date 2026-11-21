// eduworld-3d map generator (public/src/map.js) and the lesson world built on it (lessons.js), in
// plain node: the automatic town (big blocks, every street reachable, places joined to the streets),
// determinism, roads drawn by hand (ground height of nodes without y, walking along a free curve),
// generated buildings and trees kept off water, and the hand-drawn road limits against the 64KB lesson.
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
