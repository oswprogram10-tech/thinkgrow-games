// eduworld-3d map generator (public/src/map.js) and the lesson world built on it (lessons.js), in
// plain node: the automatic town (big blocks, every street reachable, places joined to the streets),
// determinism, roads drawn by hand (ground height of nodes without y, walking along a free curve),
// generated buildings and trees kept off water, the hand-drawn road limits against the 64KB lesson, and
// the editor's road junctions (map-editor.js, called without a page).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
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

test('eduworld map: the lesson size, not the road counts, bounds a hand-drawn network; the editor stops an edit past it', () => {
  const lesson = L.defaultLesson('english'), { nodes: maxNodes, segments: maxSegments } = M.ROAD_LIMITS;
  const id = (p, n) => `${p}-${n.toString(16).padStart(8, '0')}`;
  const graph = (nodeCount, segmentCount) => {
    const nodes = Array.from({ length: nodeCount }, (_, i) => ({ id: id('n', i), x: -112.3 + (i % 20) * 11.1, y: 5.4, z: -101.7 + Math.floor(i / 20) * 10.6 }));
    const segments = Array.from({ length: segmentCount }, (_, i) => ({ id: id('s', i), from: nodes[i % nodeCount].id, to: nodes[(i + 1 + Math.floor(i / nodeCount)) % nodeCount].id, width: 6.4, ...(i % 10 < 3 ? { controlPoints: [{ x: -12.3, z: 45.6 }, { x: -13.4, z: 47.8 }] } : {}) }));
    return { version: 2, nodes, segments };
  };
  // the counts themselves are accepted up to the limits, and not past them
  const full = M.normalizeRoadGraphV2(graph(maxNodes, maxSegments));
  assert.equal(full.segments.length, maxSegments);
  assert.throws(() => M.normalizeRoadGraphV2({ ...graph(maxNodes, maxSegments), nodes: [...graph(maxNodes, maxSegments).nodes, { id: 'n-x', x: 0, z: 0 }] }), /ROAD_GRAPH_INVALID/);
  // ... but so many drawn roads do not fit a lesson: the size is what stops them
  assert.ok(L.bytesOf({ ...lesson, map: { ...lesson.map, roadMode: 'manual', roadGraph: full } }) > L.MAX_BYTES);
  assert.throws(() => L.validateDraft({ ...lesson, map: { ...lesson.map, roadMode: 'manual', roadGraph: full } }), /LESSON_INVALID/);
  // the editor stops an edit that takes the lesson over EDIT_BYTES (and says so), not one that shrinks it
  const P = editorProto();
  const flat = { ...lesson, map: { ...lesson.map, shape: 'rectangle', elevation: 1 } }; // (every node on land, no steep piece)
  const editor = { lesson: flat, history: [], future: [], autoConnectBuildings: false, fill() {}, render() {}, onChange() {}, notice() {}, entryEditor: null };
  const big = { ...flat, map: { ...flat.map, roadMode: 'manual', roadGraph: graph(296, 444) } };
  assert.ok(L.bytesOf(big) > L.EDIT_BYTES && L.bytesOf(big) <= L.MAX_BYTES, `${L.bytesOf(big)} bytes`);
  assert.throws(() => P.commit.call(editor, big, 'x'), /편집 한도\(60KB\)/);
  assert.equal(editor.lesson, flat, 'nothing changed');
  editor.lesson = L.validateDraft(big); // (the editor always holds a validated lesson)
  const smaller = { ...big, map: { ...big.map, roadGraph: graph(294, 440) } };
  P.commit.call(editor, smaller, 'x');
  assert.equal(editor.lesson.map.roadGraph.segments.length, 440, 'a smaller lesson may be saved');
  // a lesson already over: anything that grows it is refused, saying why
  assert.ok(L.bytesOf(editor.lesson) > L.EDIT_BYTES);
  assert.throws(() => P.commit.call(editor, { ...editor.lesson, title: editor.lesson.title + ' 더' }, 'x'), /이미 .*KB로 편집 한도\(60KB\)를 넘어/);
});

test('eduworld editor: a terrain brush stroke stops at the lesson edit size and keeps what it painted', () => {
  const P = editorProto();
  const id = (p, n) => `${p}-${n.toString(16).padStart(8, '0')}`;
  const base = L.defaultLesson('english');
  const flat = { ...base, map: { ...base.map, shape: 'rectangle', elevation: 1 } };
  // roads that bring the lesson just under the edit size
  let lesson = null;
  for (let n = 200; n < 400; n += 2) {
    const nodes = Array.from({ length: n }, (_, i) => ({ id: id('n', i), x: -112.3 + (i % 20) * 11.1, z: -101.7 + Math.floor(i / 20) * 10.6 }));
    const segments = Array.from({ length: Math.floor(n * 1.5) }, (_, i) => ({ id: id('s', i), from: nodes[i % n].id, to: nodes[(i + 1 + Math.floor(i / n)) % n].id, width: 6.4 }));
    const next = L.validateDraft({ ...flat, map: { ...flat.map, roadMode: 'manual', roadGraph: { version: 2, nodes, segments } } });
    if (L.bytesOf(next) > L.EDIT_BYTES - 1500) break;
    lesson = next;
  }
  assert.ok(lesson && L.bytesOf(lesson) < L.EDIT_BYTES);
  const notes = [];
  const fields = { tool: { value: 'raise' }, brush: { value: '0' }, 'brush-strength': { value: '1' } };
  const editor = { lesson, history: [], future: [], autoConnectBuildings: false, $: (k) => fields[k] || { value: '', checked: false }, fill() {}, render() {}, draw() {}, onChange() {}, notice: (t, error) => notes.push({ t, error }), entryEditor: null };
  for (const k of ['bounds', 'modifyBrush', 'paint', 'endStroke', 'commit']) editor[k] = P[k];
  editor.stroke = { before: L.clone(lesson), visited: new Set(), id: 1 };
  for (let z = -100; z <= 100; z += 12) for (let x = -100; x <= 100; x += 12) editor.paint(x, z);
  assert.ok(editor.stroke.capped, 'the stroke reached the size');
  assert.ok(notes.some((n) => /붓이 여기서 멈췄어요/.test(n.t)));
  const painted = editor.lesson.map.heightEdits.length;
  assert.ok(painted > 0);
  editor.endStroke();
  assert.equal(editor.lesson.map.heightEdits.length, painted, 'what was painted is saved, not thrown away');
  assert.ok(L.bytesOf(editor.lesson) <= L.EDIT_BYTES);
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
  // filler far away (z 100 and on), never crossed: half the segment limit in points, each joined to the next
  // and most to the one after; with 'cross' that is 3 under the limit
  const K = Math.ceil(M.ROAD_LIMITS.segments / 2);
  for (let i = 0; i < K; i++) full.nodes.push({ id: 'p' + i, x: -110 + (i % 150) * 1.4, z: 100 + Math.floor(i / 150) * 6 });
  for (let i = 0; i < K - 1; i++) full.segments.push({ id: 'f' + i, from: 'p' + i, to: 'p' + (i + 1), width: 4 });
  for (let i = 0; i < M.ROAD_LIMITS.segments - 4 - (K - 1); i++) full.segments.push({ id: 'g' + i, from: 'p' + i, to: 'p' + (i + 2), width: 4 });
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

test('eduworld map: a town block has several buildings of the library, side by side, facing their road, never on one another', () => {
  const byId = new Map(M.TOWN_MODELS.map((m) => [m.id, m]));
  for (const seed of [5, 4242, 90210]) {
    const world = M.generate(seed, M.defaults());
    const cells = new Set(world.buildings.map((b) => Math.floor(b.x / M.CELL) + ',' + Math.floor(b.z / M.CELL)));
    assert.ok(world.buildings.length / cells.size > 1.3, `seed ${seed}: ${world.buildings.length} buildings in ${cells.size} blocks`);
    assert.ok(new Set(world.buildings.map((b) => byId.get(b.model)?.kind)).size >= 3, 'shops, houses and flats');
    for (const [i, b] of world.buildings.entries()) {
      const m = byId.get(b.model);
      assert.ok(m, `a library model: ${b.model}`);
      const turned = Math.abs(Math.sin(b.rotation)) > 0.5;
      assert.deepEqual([b.width, b.depth], turned ? [m.d, m.w] : [m.w, m.d], 'its size turned with it');
      assert.ok(Math.abs(b.rotation - Math.round(b.rotation / (Math.PI / 2)) * Math.PI / 2) < 1e-3, 'a quarter turn');
      // the door side is the side by the road: a step out of it is nearer a road than a step out of the back
      const out = (k) => [b.x + Math.sin(b.rotation) * k, b.z + Math.cos(b.rotation) * k], reach = Math.max(b.width, b.depth) / 2 + 1;
      const road = (x, z) => Math.min(...world.segments.map((e) => M.edgeDistance(x, z, e)));
      assert.ok(road(...out(reach)) < road(...out(-reach)), `seed ${seed}: ${b.model} at ${b.x},${b.z} faces its road`);
      for (const c of world.buildings.slice(i + 1)) assert.ok(Math.abs(b.x - c.x) >= (b.width + c.width) / 2 - 1e-6 || Math.abs(b.z - c.z) >= (b.depth + c.depth) / 2 - 1e-6, `seed ${seed}: ${b.x},${b.z} and ${c.x},${c.z} overlap`);
    }
  }
  assert.equal(JSON.stringify(M.generate(4242, M.defaults()).buildings), JSON.stringify(M.generate(4242, { ...M.defaults() }).buildings), 'the same town each time');
});

test('eduworld map: the town models are the catalog\'s, at its sizes, their door side +z, drawn at scale 1', () => {
  const catalog = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-catalog.json'), 'utf8')), f = (k) => catalog.fields.indexOf(k);
  for (const m of M.TOWN_MODELS) {
    const row = catalog.assets.find((r) => r[f('id')] === m.id);
    assert.ok(row, `${m.id} is in the catalog`);
    for (const [ours, key] of [[m.w, 'width'], [m.d, 'depth'], [m.h, 'height']]) assert.ok(Math.abs(ours - row[f(key)]) <= 0.01, `${m.id} ${key}: ${ours} and the catalog's ${row[f(key)]}`);
    assert.deepEqual([row[f('entranceNormalX')], row[f('entranceNormalZ')]], [0, 1], `${m.id}: its door faces +z`);
    assert.ok(row[f('entranceZ')] > 0, `${m.id}: its door on the +z side`);
    assert.equal(row[f('modelScale')], 1, `${m.id}: drawn at the catalog size`);
    assert.match(row[f('hash')], /^[a-f0-9]{64}$/);
  }
});

// view.js's model keeping and its rebuilds, with the class taken out of a page (window.EduWorldView), stand-ins for
// three.js and the asset pack, and a clock of its own (time moves only when the test moves it)
function viewClass(assets) {
  const clock = { now: 0, timers: new Map(), next: 1 };
  clock.setTimeout = (fn, ms) => { const id = clock.next++; clock.timers.set(id, { at: clock.now + ms, fn }); return id; };
  clock.clearTimeout = (id) => clock.timers.delete(id);
  // (promises settle between steps, as they would between the browser's timers)
  clock.advance = async (ms) => {
    const end = clock.now + ms;
    for (;;) {
      await new Promise((done) => setImmediate(done));
      const [id, due] = [...clock.timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0] || [];
      if (!due) break;
      clock.timers.delete(id); clock.now = due.at; due.fn();
    }
    clock.now = end;
    await new Promise((done) => setImmediate(done));
  };
  const win = { THREE: {}, EduMap: M, EduTerrain: { POINTS: {} }, EduAssets: assets };
  vm.runInContext(readFileSync(join(SRC, 'view.js'), 'utf8'), vm.createContext({ window: win, performance: { now: () => clock.now }, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, console: { warn() {}, log() {} } }));
  return { V: win.EduWorldView.prototype, clock };
}
const loadingView = (V, specs) => {
  const view = { models: new Map(), pendingModels: new Map(), assetErrors: new Map(), modelTimings: new Map(), geo: new Set(), sharedMaterials: new Set(), modelUseClock: 0, state: { run: { id: 'r' } }, rebuilds: 0, onAssetError() {}, scheduleRebuild: V.scheduleRebuild, tellAssetError: V.tellAssetError };
  // (a rebuild asks again for every model the scene draws, as build does)
  view.update = () => { view.rebuilds++; for (const spec of specs) V.requestModel.call(view, spec, true); };
  return view;
};
const specsOf = (n) => Array.from({ length: n }, (_, i) => ({ id: 'model:t' + i, name: 't' + i, glb: { hash: String(i).repeat(64) } }));

test('eduworld view: the town\'s models are kept when the screen lets go of models it has not used for a while', () => {
  const { V } = viewClass({ get: (id) => ({ id }) }), town = M.TOWN_MODELS.map((m) => m.id), models = new Map();
  for (const id of town) models.set(id, { lastUsed: 0, meshes: [] }); // (the oldest)
  for (let i = 0; i < 100; i++) models.set('model:other-' + i, { lastUsed: i + 1, meshes: [] });
  const view = { world: { buildings: town.flatMap((model) => [{ model }, { model }]) }, models, geo: new Set(), sharedMaterials: new Set() };
  V.trimModels.call(view, { assets: [] });
  assert.equal(models.size, 80);
  assert.ok(town.every((id) => models.has(id)), 'every town model kept');
});

test('eduworld view: models arriving one after another while others load are drawn in one rebuild', async () => {
  const waiting = new Map(), specs = specsOf(4);
  const { V, clock } = viewClass({ get: (id) => ({ id }), loadModel: (spec) => new Promise((resolve) => waiting.set(spec.id, resolve)) });
  const view = loadingView(V, specs);
  for (const spec of specs) V.requestModel.call(view, spec, true);
  assert.equal(waiting.size, 4);
  for (const spec of specs) { waiting.get(spec.id)({ meshes: [], byteLength: 1 }); await clock.advance(400); }
  await clock.advance(1000);
  assert.equal(view.models.size, 4);
  assert.equal(view.rebuilds, 1, 'one rebuild for the four (they came 0.4 s apart)');
  // one alone (nothing else on its way) is drawn at once
  const more = specsOf(5)[4];
  V.requestModel.call(view, more, true); waiting.get(more.id)({ meshes: [], byteLength: 1 });
  await clock.advance(200);
  assert.equal(view.rebuilds, 2);
});

test('eduworld view: a model that failed for a while is tried again, though another model was drawn in between', async () => {
  const specs = specsOf(2), calls = new Map(), pending = new Map();
  const { V, clock } = viewClass({ get: (id) => ({ id }), loadModel: (spec) => { calls.set(spec.id, (calls.get(spec.id) || 0) + 1); return new Promise((resolve, reject) => pending.set(spec.id, { resolve, reject })); } });
  const view = loadingView(V, specs);
  for (const spec of specs) V.requestModel.call(view, spec, true);
  pending.get('model:t0').reject(Error('http-503')); // (a busy server: tried again after 15 s)
  await clock.advance(1000);
  pending.get('model:t1').resolve({ meshes: [], byteLength: 1 }); // (its rebuild comes first and takes the timer)
  await clock.advance(1000);
  assert.equal(calls.get('model:t0'), 1);
  await clock.advance(15000);
  assert.equal(calls.get('model:t0'), 2, 'asked for again once its 15 s are over');
  pending.get('model:t0').resolve({ meshes: [], byteLength: 1 });
  await clock.advance(1000);
  assert.ok(view.models.has('model:t0'));
});

test('eduworld view: the room textures the game ships are the CC0 files in assets/eduworld-3d/interior, each listed with its source', async () => {
  const { source, OUT } = await import(join(ROOT, 'assets', 'eduworld-3d', 'interior', 'tools', 'build-textures-js.mjs'));
  assert.equal(readFileSync(OUT, 'utf8'), source(), 'interior-textures.js is out of date: run node assets/eduworld-3d/interior/tools/build-textures-js.mjs');
  const view = readFileSync(join(SRC, 'interior-view.js'), 'utf8'), sources = readFileSync(join(ROOT, 'assets', 'eduworld-3d', 'interior', 'SOURCES.md'), 'utf8');
  const files = [...view.matchAll(/file:'([a-z-]+)'/g)].map((m) => m[1]);
  assert.ok(files.length >= 10);
  for (const f of files) { assert.match(source(), new RegExp(`"${f}": 'data:image/jpeg;base64,`), f); assert.match(sources, new RegExp(`\\| ${f}\\.jpg \\|[^\\n]*CC0 1\\.0`), f + ' in SOURCES.md'); }
  // and the other way: every picture in the folder is listed, and every texture is laid somewhere
  const { readdirSync } = await import('node:fs');
  for (const jpg of readdirSync(join(ROOT, 'assets', 'eduworld-3d', 'interior')).filter((x) => x.endsWith('.jpg'))) {
    assert.ok(files.includes(jpg.slice(0, -4)), jpg + ' is drawn'); assert.match(sources, new RegExp(`\\| ${jpg.replace('.', '\\.')} \\|[^\\n]*CC0 1\\.0`), jpg + ' in SOURCES.md');
  }
  const kinds = [...view.matchAll(/(\w+):\{file:'/g)].map((m) => m[1]), rules = view.slice(view.indexOf('const FLOOR_OF='), view.indexOf('const loaded='));
  for (const k of kinds) assert.match(rules, new RegExp(`:'${k}'`), k + ' is used by a room');
});

// interior-view.js drawn without a page: three.js itself, the document only as far as adding a script
function interiorView({ scriptFails = false, assets = { get: () => null } } = {}) {
  const THREE = require(join(SRC, '..', 'vendor', 'three.min.js')), timers = [], tags = [];
  const document = { head: { appendChild(tag) { tags.push(tag); if (scriptFails) tag.onerror(); } }, createElement: () => ({ remove() {} }) };
  const win = { THREE, EduSpaces: require(join(SRC, 'spaces.js')), EduAssets: assets };
  vm.runInContext(readFileSync(join(SRC, 'interior-view.js'), 'utf8'), vm.createContext({ window: win, document, setTimeout: (fn, ms) => timers.push({ fn, ms }), console }));
  return { V: win.EduInteriorView, timers, tags, THREE };
}
const cafeRoom = (extra = {}) => ({ id: 'gen-test', version: 1, generated: true, width: 8, depth: 6, rooms: [{ id: 'r1', use: 'cafe', x: 0, z: 0, width: 8, depth: 6 }],
  boxes: [{ name: 'floor', x: 0, y: -.12, z: 0, width: 8, depth: 6, height: .12, color: '#D9CDB2' }, { name: 'wall-north', x: 0, z: -3, width: 8, depth: .15, height: 3, color: '#EEE4CF' },
    { name: 'wall-north-window-0', x: 0, y: 1.15, z: -2.9, width: 1.3, depth: .04, height: 1.05, color: '#C2D7DA' }, { name: 'door-lintel', x: 0, y: 2.7, z: 3, width: 1.2, depth: .15, height: .3, color: '#CCB894' },
    { name: 'rug', x: 0, z: 0, width: 2, depth: 1.4, height: .02, color: '#C9B9A0' }], ...extra });

test('eduworld view: a made room is drawn with its floor by use, a skirting board under each wall, a café\'s brick in the back wall\'s group', () => {
  const { V } = interiorView(), view = new V(), model = view.boxModel(cafeRoom());
  const group = (n) => model.scene.children.find((g) => g.name === n);
  assert.equal(group('wall-north').children.length, 3, 'the wall, its skirting board, the brick');
  assert.equal(group('wall-north-window-0').children.length, 1, 'no skirting under a window');
  assert.equal(group('door-lintel').children.length, 1, 'nor under a lintel');
  assert.equal(group('floor-r1').children.length, 1, 'the café floor');
  assert.equal(model.meshes.length, 5 + 1 + 1 + 1);
  // a basement's rooms are concrete, and no brick there; a courtyard keeps its ground
  const below = view.boxModel(cafeRoom({ id: 'gen-b', basement: true })), yard = view.boxModel(cafeRoom({ id: 'gen-y', rooms: [{ id: 'r1', use: 'courtyard', x: 0, z: 0, width: 8, depth: 6 }] }));
  assert.equal(below.scene.children.find((g) => g.name === 'wall-north').children.length, 2);
  assert.ok(below.scene.children.some((g) => g.name === 'floor-r1'));
  assert.ok(!yard.scene.children.some((g) => g.name === 'floor-r1'));
});

test('eduworld view: room textures that do not load are tried again three times, then the room keeps its colour', () => {
  const { V, timers, tags } = interiorView({ scriptFails: true }), view = new V();
  const model = view.boxModel(cafeRoom({ rooms: [{ id: 'r1', use: 'shop', x: 0, z: 0, width: 8, depth: 6 }] })); // (one texture: the cream tile)
  return new Promise((done) => setImmediate(done)).then(async () => {
    for (let i = 0; i < 3; i++) { assert.equal(timers.length, i + 1, `retry ${i + 1} scheduled`); assert.equal(timers[i].ms, 5000 * 2 ** i); timers[i].fn(); await new Promise((d) => setImmediate(d)); }
    assert.equal(timers.length, 3, 'no fourth try');
    assert.equal(tags.length, 4, 'the script asked for each time');
    assert.ok(!model.meshes.some((m) => m.material.map), 'the room keeps its colour');
    view.release(model);
  });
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

// the map editor's methods without a page (as the junction test above loads them)
const editorProto = () => {
  globalThis.window.EduMap = M; globalThis.window.EduLessons = L;
  globalThis.window.EduWorldCore ??= require(join(SRC, 'core.js'));
  globalThis.window.EduMessages ??= require(join(SRC, 'messages.js'));
  require(join(SRC, 'map-editor.js'));
  return globalThis.window.EduMapEditor.prototype;
};

// generation 2 (new lessons): higher relief, islands bridged, fewer mazes and dead ends, per-cell random
const gen1 = (map) => { const m = { ...map }; delete m.generation; return m; };

test('eduworld map: a new lesson is generation 2 with relief 12; an old map without it is unchanged', () => {
  const lesson = L.defaultLesson('english', 11);
  assert.equal(lesson.map.generation, 2);
  assert.equal(lesson.map.elevation, 12);
  // hashes of maps saved before generation 2 (computed with the earlier map.js)
  const before = { town: ['8bde8ea6', '58fc7903'], loops: ['0d1d8a4d', '6132f1c8'], branches: ['e2a4e193', 'f5e8080f'] };
  for (const [layout, [plain, islands]] of Object.entries(before)) {
    const old = gen1({ ...M.defaults(), layout, elevation: 8 });
    assert.equal(M.generate(11, old).terrainHash, plain, `${layout}: an old map changed`);
    assert.equal(M.generate(11, { ...old, terrain: 'archipelago' }).terrainHash, islands, `${layout}: an old archipelago changed`);
    assert.equal(M.generate(11, { ...old, generation: 1 }).terrainHash, plain, 'generation 1 is the same as none');
  }
  assert.throws(() => M.generate(11, { ...M.defaults(), generation: 3 }), /MAP_SETTINGS/);
});

test('eduworld map: generation 2 archipelago gives every island roads, joined to the start by a bridge', () => {
  let bridges = 0, oldUnroaded = 0;
  for (const layout of ['town', 'loops', 'branches']) for (const seed of [11, 7919, 42, 123, 999]) {
    const map = { ...M.defaults(), layout, terrain: 'archipelago' };
    for (const [world, isNew] of [[M.generate(seed, map), true], [M.generate(seed, gen1(map)), false]]) {
      const { width: W, depth: H, cells, cellSize: C } = world.terrain, piece = new Int32Array(W * H).fill(-1);
      let count = 0;
      for (let k = 0; k < W * H; k++) if (cells[k] && piece[k] < 0) {
        const queue = [k]; piece[k] = count;
        for (let t = 0; t < queue.length; t++) {
          const c = queue[t], i = c % W, j = (c / W) | 0;
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const a = i + di, b = j + dj, kk = b * W + a;
            if (a >= 0 && b >= 0 && a < W && b < H && cells[kk] && piece[kk] < 0) { piece[kk] = count; queue.push(kk); }
          }
        }
        count++;
      }
      const roaded = new Set(world.nodes.map((n) => piece[Math.floor((n.z - world.bounds.minZ) / C - 0.5) * W + Math.floor((n.x - world.bounds.minX) / C - 0.5)]));
      if (isNew) {
        assert.equal(roaded.size, count, `${layout}/${seed}: an island has no road`);
        assert.equal(reachable(world).size, world.nodes.length, `${layout}/${seed}: an island's roads are cut off`);
        for (const e of world.segments.filter((s) => s.type === 'bridge')) {
          const a = world.nodeById.get(e.from), b = world.nodeById.get(e.to);
          assert.ok(Math.abs(a.y - b.y) / Math.hypot(a.x - b.x, a.z - b.z) <= M.MAX_GRADE + 1e-3, 'a bridge too steep');
          bridges++;
        }
      } else oldUnroaded += count - roaded.size;
    }
  }
  assert.ok(bridges >= 10, `bridges built (${bridges})`);
  assert.ok(oldUnroaded > 0, 'the old archipelago left islands without roads');
});

test('eduworld map: generation 2 loops are fewer and bigger with no dead ends; branches keep fewer dead ends', () => {
  const stats = (map) => {
    let junctions = 0, dead = 0;
    for (const seed of [11, 7919, 42, 123]) {
      const world = M.generate(seed, { ...map, shape: 'rectangle' }), degree = new Map();
      assert.equal(reachable(world).size, world.nodes.length);
      for (const e of world.segments) { degree.set(e.from, (degree.get(e.from) || 0) + 1); degree.set(e.to, (degree.get(e.to) || 0) + 1); }
      junctions += [...degree.values()].filter((d) => d >= 3).length; dead += [...degree.values()].filter((d) => d === 1).length;
    }
    return { junctions, dead };
  };
  const loops = { ...M.defaults(), layout: 'loops' }, branches = { ...M.defaults(), layout: 'branches' };
  const [newLoops, oldLoops, newBranches, oldBranches] = [loops, gen1(loops), branches, gen1(branches)].map(stats);
  assert.ok(newLoops.junctions < oldLoops.junctions * 0.8, `loops junctions ${newLoops.junctions} vs ${oldLoops.junctions}`);
  assert.ok(newLoops.dead <= 2, `loops dead ends ${newLoops.dead}`);
  assert.ok(newBranches.dead < oldBranches.dead * 0.6 && newBranches.dead > 0, `branches dead ends ${newBranches.dead} vs ${oldBranches.dead}`);
});

test('eduworld map: in generation 2 a land change in one corner moves no building or tree elsewhere', () => {
  const map = { ...M.defaults(), shape: 'rectangle' };
  const far = (x) => x.x > -60 || x.z > -60;
  const sig = (world) => [
    world.buildings.filter(far).map((b) => [b.x, b.z, b.width, b.depth, b.height, b.color].join()).sort(),
    world.trees.filter(far).map((t) => [t.id, t.x, t.z, t.scale].join()).sort(),
  ];
  const edit = { cellEdits: [{ i: 1, j: 1, land: false }] };
  assert.deepEqual(sig(M.generate(11, { ...map, ...edit })), sig(M.generate(11, map)));
  assert.notDeepEqual(sig(M.generate(11, gen1({ ...map, ...edit }))), sig(M.generate(11, gen1(map))), 'the old shared stream did move them');
});

test('eduworld editor: a generation 2 island map turns into hand-drawn roads with its bridges kept', () => {
  const P = editorProto();
  let bridges = 0;
  for (const seed of [999, 11, 7919, 42]) for (const layout of ['town', 'loops', 'branches']) {
    const lesson = L.defaultLesson('english', 731204);
    lesson.seed = seed; lesson.map = { ...lesson.map, terrain: 'archipelago', layout };
    const world = L.worldFor(lesson);
    for (const e of world.segments.filter((s) => s.type === 'bridge')) {
      const a = world.nodeById.get(e.from), b = world.nodeById.get(e.to);
      for (let t = 0.05; t < 1; t += 0.05) assert.ok(a.y + (b.y - a.y) * t >= M.heightAt(world, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) - 0.06, `seed ${seed}: a bridge goes into the ground`);
    }
    const next = L.clone(lesson);
    P.ensureManualRoad.call({ lesson }, next);
    const manual = L.worldFor(next);
    bridges += manual.segments.filter((s) => s.type === 'bridge').length;
  }
  assert.ok(bridges > 0, 'bridges kept as bridges');
});

test('eduworld editor: editing the roads by hand takes every road of the map, or leaves room when they do not fit', () => {
  const P = editorProto();
  const take = (map) => {
    const lesson = L.defaultLesson('english', 731204);
    lesson.map = { ...lesson.map, ...map };
    const editor = { lesson }, next = L.clone(lesson);
    P.ensureManualRoad.call(editor, next);
    return { auto: L.worldFor(lesson), manual: L.worldFor(next), graph: next.map.roadGraph, lesson: L.validateDraft(next), text: P.importedRoadsText.call(editor) };
  };
  const all = take({});
  assert.equal(all.graph.segments.length, all.auto.segments.length, 'the whole town comes along (it was 60 pieces)');
  assert.match(all.text, /모두/);
  // the biggest generated network (20x20 rectangle, loops: 361 points, 492 pieces) comes whole too
  const biggest = take({ shape: 'rectangle', layout: 'loops' });
  assert.equal(biggest.graph.segments.length, biggest.auto.segments.length);
  // a lesson already heavy (every land and height edit) takes the nearest roads, leaving room to draw
  const heavy = take({ shape: 'rectangle', layout: 'loops', cellEdits: Array.from({ length: 400 }, (_, k) => ({ i: k % 20, j: Math.floor(k / 20), land: true })), heightEdits: Array.from({ length: 441 }, (_, k) => ({ i: k % 21, j: Math.floor(k / 21), height: 5.123 })) });
  assert.ok(heavy.graph.segments.length > 150 && heavy.graph.segments.length < heavy.auto.segments.length);
  assert.ok(L.bytesOf(heavy.lesson) < L.EDIT_BYTES - 3000, `room left to draw (${L.bytesOf(heavy.lesson)} bytes)`);
  const start = heavy.manual.nodes.reduce((best, n) => (Math.hypot(n.x, n.z) < Math.hypot(best.x, best.z) ? n : best)).id;
  const seen = new Set([start]), queue = [start];
  for (let i = 0; i < queue.length; i++) for (const e of heavy.manual.adjacency.get(queue[i]) || []) { const o = e.from === queue[i] ? e.to : e.from; if (!seen.has(o)) { seen.add(o); queue.push(o); } }
  assert.equal(seen.size, heavy.manual.nodes.length, 'what is taken is one network from the start');
  assert.match(heavy.text, /빠졌습니다/);
});

// ---- Kinds and widths of road ----
test('eduworld map: kinds of road and their widths; automatic roads as main and side', () => {
  const lesson = L.defaultLesson('english', 731204), plain = L.worldFor(lesson);
  const styled = (roads, base = lesson) => L.validateDraft({ ...base, map: { ...base.map, roads } });
  // all avenues of 6.4: nothing kept, the same world
  const same = styled({ main: { kind: 'avenue', width: 6.4 }, side: { kind: 'avenue', width: 6.4 } });
  assert.equal(same.map.roads, undefined);
  assert.equal(L.worldFor(same).fingerprint, plain.fingerprint);
  assert.ok(plain.segments.every((s) => !s.kind && s.width === 6.4));
  // main roads (from the start to the places and out to the edges) and the others
  const town = styled({ main: { kind: 'avenue', width: 7 }, side: { kind: 'alley', width: 4 } }), world = L.worldFor(town);
  const main = world.segments.filter((s) => !s.kind), side = world.segments.filter((s) => s.kind === 'alley');
  assert.ok(main.length >= 10 && side.length > main.length, `${main.length} main, ${side.length} side`);
  assert.ok(main.every((s) => s.width === 7) && side.every((s) => s.width === 4));
  assert.notEqual(world.fingerprint, plain.fingerprint);
  assert.equal(world.segments.length, plain.segments.length, 'the same roads, styled');
  // every place's nearest road is reached from the start by main roads
  const start = world.nodes.reduce((b, n) => (Math.hypot(n.x, n.z) < Math.hypot(b.x, b.z) ? n : b)).id, seen = new Set([start]), queue = [start];
  for (let i = 0; i < queue.length; i++) for (const e of world.adjacency.get(queue[i]) || []) { if (e.kind) continue; const o = e.from === queue[i] ? e.to : e.from; if (!seen.has(o)) { seen.add(o); queue.push(o); } }
  for (const p of M.anchorsFor(town)) { const n = world.nodes.reduce((b, x) => (Math.hypot(x.x - p.x, x.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? x : b)); assert.ok(seen.has(n.id), 'main roads reach ' + p.x + ',' + p.z); }
  // a narrower road is walked narrower
  const s = side.find((e) => e.a.z === e.b.z && e.type !== 'bridge'), mx = (s.a.x + s.b.x) / 2;
  assert.equal(M.walkable(world, mx, s.a.z + 1.7), true);
  assert.equal(M.walkable(plain, mx, s.a.z + 2.9), true, 'the avenue was wider');
  // refused: a kind that is not one, a width out of 3..8 for the automatic roads
  for (const bad of [{ main: { kind: 'highway', width: 6 }, side: { kind: 'alley', width: 4 } }, { main: { kind: 'avenue', width: 9 }, side: { kind: 'alley', width: 4 } }, { main: { kind: 'avenue', width: 6 } }])
    assert.throws(() => styled(bad), /MAP_SETTINGS/, JSON.stringify(bad));
});

test('eduworld map: a hand-drawn road segment keeps its kind and a width of 2 to 12', () => {
  const graph = (segment) => ({ version: 2, nodes: [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 24, z: 0 }], segments: [{ id: 's1', from: 'a', to: 'b', width: 6.4, ...segment }] });
  const norm = (segment) => M.normalizeRoadGraphV2(graph(segment));
  assert.deepEqual(norm({ kind: 'deck', width: 2.4 }).segments[0], { id: 's1', from: 'a', to: 'b', width: 2.4, kind: 'deck', type: 'ground' });
  assert.equal(norm({ kind: 'avenue' }).segments[0].kind, undefined, 'an avenue is written as none');
  assert.throws(() => norm({ kind: 'lava' }), /ROAD_GRAPH_INVALID/);
  assert.throws(() => norm({ width: 1.5 }), /ROAD_GRAPH_INVALID/);
  assert.throws(() => norm({ width: 13 }), /ROAD_GRAPH_INVALID/);
  // in the world: the segment is that kind and width; importing the automatic roads keeps theirs
  const lesson = L.defaultLesson('english', 731204), styled = L.validateDraft({ ...lesson, map: { ...lesson.map, roads: { main: { kind: 'stone', width: 5 }, side: { kind: 'dirt', width: 3 } } } });
  const P = editorProto(), editor = { lesson: styled }, next = L.clone(styled);
  P.ensureManualRoad.call(editor, next);
  const kinds = new Set(next.map.roadGraph.segments.map((x) => x.kind));
  assert.ok(kinds.has('stone') && kinds.has('dirt'));
  const manual = L.worldFor(L.validateDraft(next));
  assert.deepEqual(manual.segments.map((x) => [x.kind, x.width]).sort(), L.worldFor(styled).segments.filter((x) => x.type !== 'bridge').map((x) => [x.kind, x.width]).concat(L.worldFor(styled).segments.filter((x) => x.type === 'bridge').map((x) => [x.kind, x.width])).sort());
});

test('eduworld map: styled automatic roads keep their bridges 6.4 wide; widths over 7.2 are refused', () => {
  let bridges = 0;
  for (const seed of [999, 11, 7919, 42]) {
    const lesson = L.defaultLesson('english', 731204);
    lesson.seed = seed; lesson.map = { ...lesson.map, terrain: 'archipelago', roads: { main: { kind: 'stone', width: 7 }, side: { kind: 'dirt', width: 3 } } };
    const world = L.worldFor(L.validateDraft(lesson));
    for (const e of world.segments.filter((s) => s.type === 'bridge')) { bridges++; assert.equal(e.width, 6.4); assert.equal(e.kind, undefined); }
  }
  assert.ok(bridges > 0, 'some bridges');
  const lesson = L.defaultLesson('english', 731204);
  assert.throws(() => L.validateDraft({ ...lesson, map: { ...lesson.map, roads: { main: { kind: 'avenue', width: 7.4 }, side: { kind: 'alley', width: 4 } } } }), /MAP_SETTINGS/);
});

// Junctions (map.js junctions): where three or more roads on the ground meet, or two that differ, the roads stop
// short and one surface fills the crossing, its kerbs curving from road to road; it takes the first kind of
// avenue, stone, alley, sidewalk, deck, dirt among its roads. Bends of one kind and width and dead ends have none.
test('eduworld map: junctions where roads of different kinds and widths meet', () => {
  const manual = (nodes, segments) => M.generate(5, { ...M.defaults(), elevation: 2, roadMode: 'manual', roadGraph: { version: 2, nodes, segments } });
  const cross = manual([{ id: 'c', x: 0, z: 0 }, { id: 'e', x: 24, z: 0 }, { id: 'w', x: -24, z: 0 }, { id: 'n', x: 0, z: 24 }, { id: 's', x: 0, z: -30 }],
    [{ id: '1', from: 'c', to: 'e', width: 6.4 }, { id: '2', from: 'w', to: 'c', width: 6.4 }, { id: '3', from: 'c', to: 'n', width: 4, kind: 'alley' }, { id: '4', from: 's', to: 'c', width: 3, kind: 'dirt' }]);
  const J = M.junctions(cross);
  assert.equal(J, M.junctions(cross), 'worked out once per world');
  assert.deepEqual(J.list.map((j) => [j.id, j.kind, j.arms.length]), [['c', 'avenue', 4]], 'none at the dead ends');
  const j = J.list[0];
  // each road stops where the widest one's edge is, and a metre on; the trims are by road end
  assert.deepEqual([...J.trim.entries()].sort(), [['1:from', 4.2], ['2:to', 4.2], ['3:from', 4.2], ['4:to', 4.2]]);
  // the outline goes round the point (no step back), and its curved kerbs bend into each corner of the block
  const turn = j.outline.map((p) => Math.atan2(p.z, p.x));
  assert.equal(turn.filter((a, i) => { let d = turn[(i + 1) % turn.length] - a; if (d < -Math.PI) d += Math.PI * 2; return d < 0; }).length, 0);
  assert.ok(M.junctionAt(cross, 2.2, -3.3) && !M.junctionAt(cross, 4, 4), 'the kerb between the avenue and the dirt road');
  // an avenue crossing's asphalt sits inside pale kerbs; zebra crossings lie on the two avenues only
  assert.ok(j.inner && j.inner.length === j.outline.length);
  assert.ok(j.crossings.length > 0 && j.crossings.every((bar) => bar.every((p) => Math.abs(p.z) <= 3.2 * 4.6 / 6.4 && Math.abs(p.x) > 4)), 'bars over the avenues\' asphalt');
  // a stop line 0.6 m before each zebra crossing, over the lanes coming in (on the right: the east road's are at -z)
  const far = Math.max(...j.crossings.map((bar) => Math.max(...bar.map((p) => Math.abs(p.x)))));
  assert.equal(j.stops.length, 2);
  for (const stop of j.stops) {
    assert.ok(stop.every((p) => Math.sign(p.x) * p.z <= 0), JSON.stringify(stop));
    assert.ok(stop.every((p) => Math.abs(Math.abs(p.x) - (far + .6)) < .01 || Math.abs(Math.abs(p.x) - (far + .95)) < .01), JSON.stringify(stop));
  }
  // the avenues' centre lines run up to the stop lines (and the other roads keep theirs)
  assert.deepEqual([...J.plain.keys()].sort(), ['1:from', '2:to']);
  for (const d of J.plain.values()) assert.ok(Math.abs(d - (far + .95)) < .01, `${d} past ${far}`);
  // the curved kerbs are drawn, not walked on: they round off the block's corner, where a saved lesson may have a building
  assert.equal(M.walkable(cross, 2.2, -3.3), false);
  // two roads of one kind and width: a bend keeps its round patch; a change of width on the way tapers over 3 m
  const bend = manual([{ id: 'a', x: -24, z: 0 }, { id: 'c', x: 0, z: 0 }, { id: 'b', x: 0, z: 24 }], [{ id: '1', from: 'a', to: 'c', width: 6.4 }, { id: '2', from: 'c', to: 'b', width: 6.4 }]);
  assert.equal(M.junctions(bend).list.length, 0);
  const taper = M.junctions(manual([{ id: 'a', x: -24, z: 0 }, { id: 'c', x: 0, z: 0 }, { id: 'b', x: 24, z: 1 }], [{ id: '1', from: 'a', to: 'c', width: 8 }, { id: '2', from: 'c', to: 'b', width: 4, kind: 'alley' }])).list;
  assert.deepEqual(taper.map((t) => [t.kind, t.outline.length, t.arms.map((a) => a.s)]), [['avenue', 4, [1.5, 1.5]]]);
  const stone = M.junctions(manual([{ id: 'a', x: -24, z: 0 }, { id: 'c', x: 0, z: 0 }, { id: 'b', x: 0, z: 24 }], [{ id: '1', from: 'a', to: 'c', width: 3, kind: 'dirt' }, { id: '2', from: 'c', to: 'b', width: 4.5, kind: 'stone' }])).list;
  assert.deepEqual(stone.map((t) => [t.kind, Boolean(t.inner), t.crossings.length]), [['stone', false, 0]]);
});

test('eduworld map: zebra crossings at both ends of a short block share it', () => {
  const world = M.generate(11, M.defaults()), J = M.junctions(world).list;
  const bars = J.flatMap((j) => j.crossings.map((bar) => ({ j: j.id, minX: Math.min(...bar.map((p) => p.x)), maxX: Math.max(...bar.map((p) => p.x)), minZ: Math.min(...bar.map((p) => p.z)), maxZ: Math.max(...bar.map((p) => p.z)) })));
  assert.ok(J.length > 20 && bars.length > 100, `${J.length} junctions, ${bars.length} bars`);
  for (let a = 0; a < bars.length; a++) for (let b = a + 1; b < bars.length; b++) {
    const p = bars[a], q = bars[b];
    assert.ok(p.maxX <= q.minX + 1e-6 || q.maxX <= p.minX + 1e-6 || p.maxZ <= q.minZ + 1e-6 || q.maxZ <= p.minZ + 1e-6, `bars of ${p.j} and ${q.j} overlap`);
  }
});

test('eduworld map: a junction follows a curved road to where its strip stops', () => {
  const world = M.generate(5, { ...M.defaults(), elevation: 2, roadMode: 'manual', roadGraph: { version: 2,
    nodes: [{ id: 'c', x: 0, z: 0 }, { id: 'e', x: 30, z: 0 }, { id: 'w', x: -30, z: 0 }, { id: 'n', x: 0, z: 30 }],
    segments: [{ id: 'e', from: 'c', to: 'e', width: 6.4 }, { id: 'w', from: 'w', to: 'c', width: 6.4 }, { id: 'curve', from: 'c', to: 'n', width: 6.4, controlPoints: [{ x: 20, z: 10 }] }] } });
  const j = M.junctions(world).list[0], curve = world.segments.find((s) => s.id === 'curve'), arm = j.arms.find((a) => a.edge === 'curve');
  assert.ok(arm.s > 4);
  // the outline's corners on the curved road lie on its edges (3.2 from its middle), not off on a straight line
  const corners = j.outline.filter((p) => Math.abs(M.edgeDistance(p.x, p.z, curve) - 3.2) < .05 && Math.hypot(p.x, p.z) > 4);
  assert.ok(corners.length >= 2, JSON.stringify(j.outline));
  // and its zebra bars lie on its asphalt
  const bars = j.crossings.filter((bar) => bar.every((p) => M.edgeDistance(p.x, p.z, curve) < 3.2 * 4.6 / 6.4 - .2 + .01));
  assert.equal(bars.length * 3, j.crossings.length, 'a third of the bars, on the curved road');
});

// The players' cameras (person-camera.js): seen from a character, ↑ goes the way the camera looks; the shoulder
// camera comes in front of what is between it and the character.
test('eduworld person camera: keys turn with the camera; boxes in the way are found', () => {
  require(join(SRC, 'person-camera.js')); const P = globalThis.EduPersonCamera;
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
  const look = P.create('shoulder');
  // looking north (yaw π, the start): the keys are the map's own
  look.yaw = Math.PI;
  for (const v of [[0, -1], [0, 1], [-1, 0], [1, 0]]) assert.ok(near(P.vector(look, ...v), v), String(v));
  // looking east: ↑ goes east, → goes south, ← north
  look.yaw = Math.PI / 2;
  assert.ok(near(P.vector(look, 0, -1), [1, 0]));
  assert.ok(near(P.vector(look, 1, 0), [0, 1]));
  assert.ok(near(P.vector(look, -1, 0), [0, -1]));
  // from above, the keys stay the map's
  assert.deepEqual(P.vector({ ...look, mode: 'top' }, 0, -1), [0, -1]);
  // dragging turns it; the pitch and the distance keep to their ranges
  P.drag(look, 100, 10000); assert.ok(look.pitch >= -1 && look.pitch <= .55);
  P.wheel(look, 1e5); assert.equal(look.dist, 6);
  // a 2x2 box 4 high at (0, 5): a line through it at 1.8 high meets it 0.4 along; above it, or past it, nothing
  const block = P.blocker([{ x: 0, z: 5, w: 2, d: 2, angle: 0, bottom: 0, top: 4 }]);
  assert.ok(Math.abs(block({ x: 0, y: 1.8, z: 0 }, { x: 0, y: 1.8, z: 10 }) - .4) < 1e-9);
  assert.equal(block({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: 10 }), null);
  assert.equal(block({ x: 3, y: 1.8, z: 0 }, { x: 3, y: 1.8, z: 10 }), null);
  // turned a quarter round, a long thin wall (8 by 0.2) runs along z: a line along z beside it misses, one across meets it
  const wall = P.blocker([{ x: 0, z: 0, w: 8, d: .2, angle: Math.PI / 2, bottom: 0, top: 3 }]);
  assert.equal(wall({ x: 1, y: 1, z: -5 }, { x: 1, y: 1, z: 5 }), null);
  assert.ok(Math.abs(wall({ x: -5, y: 1, z: 2 }, { x: 5, y: 1, z: 2 }) - .49) < 1e-9);
});

test('eduworld view: a made room\'s pieces are drawn as library models in their place: a row along a shelf, one bed, a chair turned to its table', async () => {
  const S = require(join(SRC, 'spaces.js')), catalog = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-catalog.json'), 'utf8')), f = (k) => catalog.fields.indexOf(k);
  const specOf = (id) => { const r = catalog.assets.find((a) => a[f('id')] === id); return r && { id, glb: { hash: r[f('hash')], modelScale: 1 }, collision: { width: r[f('collisionWidth')], depth: r[f('collisionDepth')] } }; };
  const disposed = [];
  let THREE;
  const assets = { get: specOf, loadModel: () => { const geometry = new THREE.BoxGeometry(1, 1, 1); geometry.dispose = () => disposed.push('geometry'); return Promise.resolve({ meshes: [new THREE.Mesh(geometry, new THREE.MeshBasicMaterial())] }); } };
  const made = interiorView({ assets }); THREE = made.THREE;
  const box = (name, x, z, width, depth, height, y = 0) => ({ name, x, z, width, depth, height, y, color: '#C6AA7D' });
  const room = cafeRoom({ id: 'gen-dress', width: 8, depth: 6, rooms: [{ id: 'r1', use: 'library', x: 0, z: 0, width: 8, depth: 6 }],
    pieces: [
      { id: 'books-back-0', source: 'generated', x: 0, z: -2.6, width: 2.2, depth: .5, rotation: 0, recipe: { piece: 'shelf', args: [2.2, '+z'] } },
      { id: 'reading-0', source: 'generated', x: 0, z: 0, width: 1.7, depth: 1.1, rotation: 0, recipe: { piece: 'table', args: [1.7, 1.1] } },
      { id: 'seat-0', source: 'generated', x: 0, z: 1.1, width: .45, depth: .45, rotation: 0, recipe: { piece: 'stool', args: [] } },
      { id: 'crate-0', source: 'generated', x: 3, z: 2, width: 1, depth: 1, rotation: 0, recipe: { piece: 'crate', args: [1] } }],
    boxes: [...cafeRoom().boxes, box('books-back-0-case', 0, -2.6, 2.2, .5, 1.85), box('reading-0-top', 0, 0, 1.7, 1.1, .12, .72), box('seat-0', 0, 1.1, .45, .45, .45), box('crate-0', 3, 2, 1, 1, .85)] });
  const view = new made.V(), model = view.boxModel(room);
  await new Promise((done) => setImmediate(done));
  const group = (n) => model.scene.children.find((g) => g.name === n);
  assert.deepEqual({ ...model.props }, { 'books-back-0': 'ready', 'reading-0': 'ready', 'seat-0': 'ready' }, 'a crate keeps its box');
  assert.equal(group('prop-books-back-0').children.length, 2, 'a 2.2 long shelf: two bookcases in a row');
  assert.equal(group('prop-reading-0').children.length, 1);
  assert.equal(group('books-back-0-case').visible, false, 'the shelf box gives way to the models');
  assert.equal(group('crate-0').visible, true);
  // the chair at +z of the table looks toward it (-z): its turn is half a circle
  const chair = group('prop-seat-0').children[0], q = new THREE.Quaternion(); chair.matrix.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  assert.ok(Math.abs(Math.abs(new THREE.Euler().setFromQuaternion(q).y) - Math.PI) < 1e-6 || Math.abs(new THREE.Euler().setFromQuaternion(q, 'YXZ').y) > 3.1, 'the chair faces its table');
  assert.equal(S.dressOf({ id: 'bed-0', recipe: { piece: 'bed' } }, 'clinic').role, 'care-bed');
  assert.equal(S.dressOf({ id: 'x', recipe: { piece: 'shelf' }, assetId: 'model:a' }, 'library'), null, 'a teacher\'s catalog piece is a model already');
  // the models are shared: letting the room go leaves them
  view.release(model);
  assert.equal(disposed.length, 0);
});

test('eduworld view: every furniture model is in the catalog, faces +z by the library\'s rule, and fits indoors', () => {
  const S = require(join(SRC, 'spaces.js')), catalog = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-catalog.json'), 'utf8')), f = (k) => catalog.fields.indexOf(k);
  const ids = new Set(catalog.assets.map((r) => r[f('id')]));
  for (const id of S.DRESS_IDS) {
    assert.ok(ids.has(id), id);
    const r = catalog.assets.find((a) => a[f('id')] === id);
    assert.equal(r[f('category')], 'prop', id);
    assert.ok(r[f('collisionWidth')] <= 2.7 && r[f('collisionDepth')] <= 2.1 && r[f('height')] <= 2, id + ' fits a room');
  }
  for (const [recipe, rule] of Object.entries(S.DRESS_RULES)) for (const role of Object.values(rule)) assert.ok(S.DRESS_MODELS[role]?.length, `${recipe}: ${role}`);
});

test('eduworld view: furniture for a piece the teacher added, none that would not fit, and rows that come after the room', async () => {
  const catalog = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-catalog.json'), 'utf8')), f = (k) => catalog.fields.indexOf(k);
  let rows = false, THREE;
  const specOf = (id) => { const r = rows && catalog.assets.find((a) => a[f('id')] === id); return r ? { id, glb: { hash: r[f('hash')], modelScale: 1 }, collision: { width: r[f('collisionWidth')], depth: r[f('collisionDepth')] } } : null; };
  const assets = { get: specOf, loadModel: () => Promise.resolve({ meshes: [new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial())] }) };
  const made = interiorView({ assets }); THREE = made.THREE;
  const box = (name, x, z, width, depth, height, y = 0) => ({ name, x, z, width, depth, height, y, color: '#C6AA7D' });
  const room = cafeRoom({ id: 'gen-added', rooms: [{ id: 'r1', use: 'meeting', x: 0, z: 0, width: 8, depth: 6 }],
    pieces: [{ id: 't1', source: 'added', kind: 'table', x: 2, z: 1, width: 3.4, depth: 1.2, rotation: 0 }, { id: 'small-0', source: 'generated', x: -2, z: 1, width: .9, depth: .5, rotation: 0, recipe: { piece: 'table', args: [.9, .5] } }],
    boxes: [...cafeRoom().boxes, box('added-t1-top', 2, 1, 3.4, 1.2, .12, .72), box('small-0-top', -2, 1, .9, .5, .12, .72)] });
  const view = new made.V(), model = view.boxModel(room);
  assert.deepEqual([...model.undressed].map((x) => String(x.id)), ['t1', 'small-0'], 'no rows yet: both wait');
  rows = true;
  for (const piece of model.undressed.splice(0)) view.dress(room, piece, model);
  await new Promise((done) => setImmediate(done));
  assert.equal(model.props.t1, 'ready', 'the added table is a meeting table');
  assert.ok(model.scene.children.some((g) => g.name === 'prop-t1'));
  assert.equal(model.scene.children.find((g) => g.name === 'added-t1-top').visible, false);
  assert.equal(model.props['small-0'], undefined, 'a meeting table would have to shrink below half in a 0.9 x 0.5 place: the boxes stay');
});

test('eduworld people: the people made to move are built in from roster.json and the pack file list, by the hash of their file in the repository', async () => {
  const A = require(join(SRC, 'assets.js')), { createHash } = require('node:crypto');
  const NPCS = join(ROOT, 'assets', 'eduworld-3d', 'npcs'), roster = JSON.parse(readFileSync(join(NPCS, 'roster.json'), 'utf8'));
  const files = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-pack.json'), 'utf8')).files;
  const people = A.list().filter((s) => s.id.startsWith('npc:'));
  assert.deepEqual(people.map((s) => s.id).sort(), roster.people.map((p) => 'npc:' + p.id).sort(), 'every one in the roster, and only those');
  for (const p of roster.people) {
    const s = A.get('npc:' + p.id), body = readFileSync(join(NPCS, p.file));
    assert.equal(files['characters/npcs/' + p.file]?.hash, s.glb.hash, p.id + ': the pack file list has its file');
    assert.equal(createHash('sha256').update(body).digest('hex'), s.glb.hash, p.id);
    assert.equal(s.libraryGroup, '인물', 'the room editor lists it with the people');
    assert.ok(s.indoorOnly && s.animated && s.category === 'prop' && s.replaces.length);
    assert.ok(s.collision.height > 1.2 && s.collision.height < 2.1, p.id + ': their own height in metres (1 unit = 1 m), as the students and the furniture');
    // a file replaced by a new one (a held bag taken out) stays in the pack: lessons noted with the older pack ask for it
    for (const old of p.replaced || []) assert.ok(files['characters/npcs/' + old], old);
  }
  // the list in assets.js is the roster's (npc_list.mjs)
  const { block } = await import(join(NPCS, 'tools', 'npc_list.mjs'));
  assert.ok(readFileSync(join(SRC, 'assets.js'), 'utf8').includes(block()), 'run assets/eduworld-3d/npcs/tools/npc_list.mjs');
});

test('eduworld people: every library role has a person made to move in its place, or is kept on purpose (mascots, small children)', () => {
  const NPCS = join(ROOT, 'assets', 'eduworld-3d', 'npcs'), roster = JSON.parse(readFileSync(join(NPCS, 'roster.json'), 'utf8'));
  const catalog = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-catalog.json'), 'utf8')), f = (k) => catalog.fields.indexOf(k);
  const roles = new Set(catalog.assets.filter((r) => r[f('libraryGroup')] === '인물').map((r) => r[f('name')].split(' · ')[0]));
  const moved = roster.people.flatMap((p) => p.roles), kept = new Set(roster.kept.roles);
  assert.deepEqual(moved.filter((r) => !roles.has(r)), [], 'each role a person stands for is a library role');
  assert.equal(new Set(moved).size, moved.length, 'one person per role');
  assert.deepEqual([...roles].filter((r) => !moved.includes(r) && !kept.has(r)), [], 'roles with no one');
  assert.deepEqual([...kept].filter((r) => moved.includes(r)), [], 'kept and moved');
});

test('eduworld people: one in a room stands breathing, waves as a talk starts, talks, and stands again as it ends', async () => {
  const made = interiorView({ assets: null }), THREE = made.THREE, win = { THREE };
  const loader = vm.createContext({ ...win, globalThis: win, console, TextDecoder });
  vm.runInContext(readFileSync(join(SRC, 'glb-loader.js'), 'utf8'), loader);
  // (the file's bytes in the loader's own ArrayBuffer: it checks what it is given)
  const bytes = readFileSync(join(ROOT, 'assets', 'eduworld-3d', 'npcs', 'ew3d-npc-doctor-v1.glb')), buffer = vm.runInContext(`new ArrayBuffer(${bytes.byteLength})`, loader);
  new Uint8Array(buffer).set(bytes);
  const A = require(join(SRC, 'assets.js')), spec = A.get('npc:doctor');
  const assets = { get: (id) => (id === 'npc:doctor' ? spec : null), loadModel: () => Promise.resolve(win.EduGLBLoader.parse(buffer, [])) };
  const view = new (interiorView({ assets }).V)();
  const room = cafeRoom({ id: 'gen-people', models: [{ id: 'my-person-1', assetId: 'npc:doctor', x: 1, z: 0, rotation: 90, scale: 1 }],
    boxes: [...cafeRoom().boxes, { name: 'model-my-person-1', x: 1, z: 0, width: .7, depth: .5, height: 2.7, color: '#888888' }] });
  const model = view.boxModel(room);
  await new Promise((done) => setImmediate(done));
  assert.equal(model.props['my-person-1'], 'ready');
  const person = model.people.get('my-person-1'), group = model.scene.children.find((g) => g.name === 'prop-my-person-1');
  assert.ok(group && person, 'drawn as a group of its own, with its clips');
  assert.equal(person.playing(), 'idle');
  const skinned = []; group.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  assert.ok(skinned.length && skinned.every((o) => o.frustumCulled === false && o.userData.box?.height === spec.collision.height), 'never culled; hidden by its own box');
  // the bones move from frame to frame
  const bone = skinned[0].skeleton.bones.find((b) => /arm/i.test(b.name)) || skinned[0].skeleton.bones[1], before = bone.quaternion.clone();
  view.animate(model, .05); view.animate(model, .05); view.animate(model, .05);
  assert.ok(bone.quaternion.angleTo(before) > 1e-4, 'idle moves the body');
  // a talk: it turns to the student (face), waves once, then talks; the end of the talk stands it as before
  view.cache.set(room.id, model); view.activeProfile = room.id;
  assert.ok(view.face('my-person-1', { x: 1, z: 3 }));
  assert.equal(person.playing(), 'wave');
  assert.ok(Math.abs(group.rotation.y + Math.PI / 2) < 1e-6, 'it looks toward +z, the student (its own turn is +90°)');
  // the clips hold the whole body through the wave and into talking (a wave let go at its end left it half at rest)
  let least = 1;
  for (let i = 0; i < 400 && person.playing() === 'wave'; i++) { view.animate(model, .02); least = Math.min(least, person.weight()); }
  assert.equal(person.playing(), 'talk');
  for (let i = 0; i < 25; i++) { view.animate(model, .02); least = Math.min(least, person.weight()); }
  assert.ok(least > .99, `the clips' weight fell to ${least}`);
  view.face('my-person-1', null);
  assert.equal(person.playing(), 'idle');
  assert.equal(group.rotation.y, 0);
  // letting the room go stops its people
  view.release(model);
  assert.equal(model.people.size, 0);
  // a talk started before the person came: as they come, they turn and wave; the card closed with the room not on
  // screen: drawn again, they stand as placed
  const late = new (interiorView({ assets }).V)(), again = late.boxModel(room);
  late.cache.set(room.id, again); late.activeProfile = room.id;
  assert.equal(late.face('my-person-1', { x: 1, z: 3 }), false, 'not here yet');
  await new Promise((done) => setImmediate(done));
  assert.equal(again.people.get('my-person-1').playing(), 'wave');
  late.activeProfile = 'elsewhere'; late.face('my-person-1', null); late.activeProfile = room.id; late.sync(again);
  assert.equal(again.people.get('my-person-1').playing(), 'idle');
  assert.equal(again.scene.children.find((g) => g.name === 'prop-my-person-1').rotation.y, 0);
});

test('eduworld refined models: each refined furniture model or building is the one the catalog or the pack file list names (the pack was built with it), or waits for the next pack', () => {
  const S = require(join(SRC, 'spaces.js')), { createHash } = require('node:crypto'), { readdirSync } = require('node:fs');
  const R = join(ROOT, 'assets', 'eduworld-3d', 'refined'), catalog = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-catalog.json'), 'utf8')), f = (k) => catalog.fields.indexOf(k);
  const rows = new Map(catalog.assets.map((r) => [r[f('id')], r])), dress = new Set(S.DRESS_IDS);
  const files = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-pack.json'), 'utf8')).files;
  let count = 0, buildings = 0, waiting = 0;
  for (const file of readdirSync(join(R, 'manifest'))) for (const [id, entry] of Object.entries(JSON.parse(readFileSync(join(R, 'manifest', file), 'utf8')))) {
    const body = readFileSync(join(R, entry.file)), row = rows.get(id), hash = createHash('sha256').update(body).digest('hex');
    assert.ok(body.length <= 700 * 1024, id + ' at most 700 KB');
    if (entry.role === 'building' || entry.role === 'prop' || entry.role === 'nature') {
      // a town building, a prop or a nature model (the catalog's row) or a built-in building (the pack file list, by its path)
      const want = row ? row[f('hash')] : files[entry.path.replace(/^assets\//, '')]?.hash;
      if (want === entry.refines && hash !== entry.refines) { waiting++; continue; }
      assert.equal(hash, want, id + ': rebuild the asset pack with the refined building');
      buildings++; continue;
    }
    assert.ok(row && dress.has(id), id + ' furnishes rooms');
    // waiting for the next pack: the catalog still names the original it refines
    if (row[f('hash')] === entry.refines && hash !== entry.refines) { waiting++; continue; }
    assert.equal(hash, row[f('hash')], id + ': rebuild the asset pack with the refined file');
    assert.equal(body.length, row[f('bytes')], id);
    count++;
  }
  assert.ok(count >= 96, 'every furnishing role but the exhibits');
  assert.ok(buildings >= 66, 'the packed buildings');
});

test('eduworld view: a long counter by a side wall stays along its length (it backs only onto a wall along its long side) and is dressed', async () => {
  const catalog = JSON.parse(readFileSync(join(SRC, '..', '..', 'data', 'asset-catalog.json'), 'utf8')), f = (k) => catalog.fields.indexOf(k);
  let THREE;
  const specOf = (id) => { const r = catalog.assets.find((a) => a[f('id')] === id); return r ? { id, glb: { hash: r[f('hash')], modelScale: 1 }, collision: { width: r[f('collisionWidth')], depth: r[f('collisionDepth')] } } : null; };
  const assets = { get: specOf, loadModel: () => Promise.resolve({ meshes: [new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial())] }) };
  const made = interiorView({ assets }); THREE = made.THREE;
  // a shop 7 x 7: the counter (1.9 x 0.7, long along x) is 0.45 from the east wall and 1.35 from the south wall
  const room = cafeRoom({ id: 'gen-counter', width: 7, depth: 7, rooms: [{ id: 'r1', use: 'shop', x: 0, z: 0, width: 7, depth: 7 }],
    pieces: [{ id: 'sales-counter', source: 'generated', x: 2.1, z: 1.8, width: 1.9, depth: 0.7, rotation: 0, recipe: { piece: 'counter', args: [1.9, 0.7] } }],
    boxes: [...cafeRoom().boxes, { name: 'sales-counter', x: 2.1, z: 1.8, width: 1.9, depth: 0.7, height: 0.95, color: '#A8C3B5' }] });
  const view = new made.V(), model = view.boxModel(room);
  await new Promise((done) => setImmediate(done));
  assert.equal(model.props['sales-counter'], 'ready', 'a checkout counter, not the box');
  const mesh = model.scene.children.find((g) => g.name === 'prop-sales-counter').children[0], q = new THREE.Quaternion();
  mesh.matrix.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  assert.ok(Math.abs(new THREE.Euler().setFromQuaternion(q, 'YXZ').y) < 1e-6, 'not turned to the side wall');
});
