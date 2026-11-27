// Pure game rules (src/logic/*.ts). Node loads TypeScript by stripping types (Node 22.18+);
// on an older Node these tests are skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const skip = process.features?.typescript ? false : 'needs Node with TypeScript type stripping (22.18+)';
const load = async (name) => import(new URL(`../src/logic/${name}.ts`, import.meta.url));

// --- circuit -------------------------------------------------------------------------------

const battery = { x: 160, y: 300, width: 160, height: 80 }; // stage 4-1
const bulb = { id: 'bulb', x: 440, y: 260, width: 80, height: 80 };
function line(grid, pts, kind = 'conductor', r = 10) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
    for (let k = 0; k <= n; k++) grid.paint(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, r, kind);
  }
}
const TOP = [[179, 297], [179, 200], [480, 200], [480, 252]]; // (+) to the top of the bulb
const BOTTOM = [[301, 297], [301, 285], [400, 285], [400, 420], [480, 420], [480, 348]]; // bulb bottom to (-)

async function analyze(draw, devices = [bulb], options) {
  const { CircuitGrid, batteryTerminals } = await load('circuit');
  const grid = new CircuitGrid();
  draw(grid);
  const { pos, neg } = batteryTerminals(battery);
  return grid.analyze(pos, neg, devices, options);
}

test('circuit: the two terminals of a battery do not touch', { skip }, async () => {
  const r = await analyze(() => {});
  assert.equal(r.short, false);
  assert.deepEqual(r.powered, []);
});

test('circuit: one wire to the bulb is an open circuit', { skip }, async () => {
  const r = await analyze((g) => line(g, TOP));
  assert.deepEqual(r.powered, []);
  assert.deepEqual(r.touchedButOpen, ['bulb']);
});

test('circuit: (+) -> bulb -> (-) lights the bulb', { skip }, async () => {
  const r = await analyze((g) => { line(g, TOP); line(g, BOTTOM); });
  assert.deepEqual(r.powered, ['bulb']);
  assert.equal(r.short, false);
});

test('circuit: a wire straight from (+) to (-) is a short circuit and nothing works', { skip }, async () => {
  const r = await analyze((g) => { line(g, TOP); line(g, BOTTOM); line(g, [[179, 290], [301, 290]]); });
  assert.equal(r.short, true);
  assert.deepEqual(r.powered, []);
});

test('circuit: a dead-end branch does not light a second bulb', { skip }, async () => {
  const bulb2 = { id: 'bulb2', x: 600, y: 440, width: 60, height: 60 };
  const r = await analyze((g) => { line(g, TOP); line(g, BOTTOM); line(g, [[400, 420], [400, 470], [592, 470]]); }, [bulb, bulb2]);
  assert.deepEqual(r.powered, ['bulb']);
  assert.deepEqual(r.touchedButOpen, ['bulb2']);
});

test('circuit: the sponge cuts a wire', { skip }, async () => {
  const r = await analyze((g) => { line(g, TOP); line(g, BOTTOM); g.paint(400, 350, 22 * 1.2, 'erase'); });
  assert.deepEqual(r.powered, []);
});

const fan1 = { id: 'f1', x: 500, y: 140, width: 70, height: 70 };
const fan2 = { id: 'f2', x: 500, y: 390, width: 70, height: 70 };
const series = (g) => {
  line(g, [[179, 297], [179, 120], [535, 120], [535, 132]]);
  line(g, [[535, 218], [535, 380]]);
  line(g, [[535, 468], [535, 540], [301, 540], [301, 297]]);
};
const parallel = (g) => {
  line(g, [[179, 297], [179, 100], [460, 100], [460, 500]]);
  line(g, [[460, 175], [492, 175]]);
  line(g, [[460, 425], [492, 425]]);
  line(g, [[578, 175], [620, 175], [620, 560], [340, 560], [340, 290], [301, 290]]);
  line(g, [[578, 425], [620, 425]]);
};

test('circuit: two fans in a row work in any stage but not in a parallel stage', { skip }, async () => {
  assert.deepEqual((await analyze(series, [fan1, fan2])).powered, ['f1', 'f2']);
  const r = await analyze(series, [fan1, fan2], { parallel: true });
  assert.deepEqual(r.powered, []);
  assert.deepEqual(r.seriesOnly, ['f1', 'f2']);
});

test('circuit: two fans on their own branches work in a parallel stage', { skip }, async () => {
  const r = await analyze(parallel, [fan1, fan2], { parallel: true });
  assert.deepEqual(r.powered, ['f1', 'f2']);
});

test('circuit: a wire on water leaks unless rubber is under it; stray copper on water does not matter', { skip }, async () => {
  const water = { x: 340, y: 16, width: 90, height: 568 };
  const leak = await analyze((g) => { g.setHazard(water); line(g, TOP); line(g, BOTTOM); });
  assert.equal(leak.leak, true);
  assert.deepEqual(leak.powered, []);
  const insulated = await analyze((g) => {
    g.setHazard(water);
    line(g, [[330, 200], [440, 200]], 'insulator', 22);
    line(g, [[330, 285], [440, 285]], 'insulator', 22);
    line(g, [[390, 280], [390, 445]], 'insulator', 22);
    line(g, [[340, 420], [440, 420]], 'insulator', 22);
    line(g, TOP);
    line(g, BOTTOM);
  });
  assert.equal(insulated.leak, false);
  assert.deepEqual(insulated.powered, ['bulb']);
  const stray = await analyze((g) => { g.setHazard(water); line(g, [[0, 0], [0, 0]]); g.paint(385, 60, 10, 'conductor'); });
  assert.equal(stray.leak, false);
});

// --- coverage ------------------------------------------------------------------------------

test('coverage: counts the area really painted, per brush, and the sponge takes it away', { skip }, async () => {
  const { CoverageMap } = await load('coverage');
  const map = new CoverageMap();
  const obj = { id: 'o', x: 0, y: 0, width: 80, height: 80 };
  assert.equal(map.ratio(obj, 'WATER'), 0);
  map.paint(obj, 'WATER', 40, 40, 1000);
  assert.equal(map.ratio(obj, 'WATER'), 1);
  assert.equal(map.ratio(obj, 'LIGHT'), 0);
  // painting next to the object (outside it) adds nothing
  const near = { id: 'n', x: 0, y: 0, width: 80, height: 80 };
  map.paint(near, 'WATER', 130, 40, 30);
  assert.equal(map.ratio(near, 'WATER'), 0);
  // the same dab twice counts once
  const a = map.paint(near, 'WATER', 40, 40, 20);
  assert.equal(map.paint(near, 'WATER', 40, 40, 20), a);
  map.erase(obj, 40, 40, 1000);
  assert.equal(map.best(obj), 0);
});

// --- rules ---------------------------------------------------------------------------------

test('rules: indicators follow the 5th-grade table', { skip }, async () => {
  const { indicatorReaction } = await load('rules');
  assert.equal(indicatorReaction('ACID_INDICATOR', 'acid').state, 'red_acid_revealed');
  assert.equal(indicatorReaction('ACID_INDICATOR', 'base').state, 'blue_base_revealed');
  assert.equal(indicatorReaction('PHENOLPHTHALEIN', 'acid').state, 'colorless_not_base');
  assert.equal(indicatorReaction('PHENOLPHTHALEIN', 'neutral').state, 'colorless_not_base');
  assert.equal(indicatorReaction('PHENOLPHTHALEIN', 'base').state, 'pink_base_revealed');
  assert.equal(indicatorReaction('WATER', 'acid'), null);
});

test('rules: same poles push, different poles pull', { skip }, async () => {
  const { magnetsMatch } = await load('rules');
  assert.equal(magnetsMatch('same', 'MAGNET_N', 'MAGNET_N'), true);
  assert.equal(magnetsMatch('same', 'MAGNET_N', 'MAGNET_S'), false);
  assert.equal(magnetsMatch('different', 'MAGNET_S', 'MAGNET_N'), true);
  assert.equal(magnetsMatch('different', 'MAGNET_S', 'MAGNET_S'), false);
});

// --- session (teacher settings, saved progress) ---------------------------------------------

test('session: chapters from the start info', { skip }, async () => {
  const { chaptersFromConfig } = await load('session');
  const all = [1, 2, 3, 4];
  assert.deepEqual(chaptersFromConfig({}, all), all);
  assert.deepEqual(chaptersFromConfig(null, all), all);
  assert.deepEqual(chaptersFromConfig({ chapters: [3] }, all), [3]);
  assert.deepEqual(chaptersFromConfig({ chapters: ['2', 9, 1] }, all), [1, 2]);
  assert.deepEqual(chaptersFromConfig({ chapters: ['x'] }, all), all);
  assert.deepEqual(chaptersFromConfig({ grade: 3 }, all), [1, 2]);
  assert.deepEqual(chaptersFromConfig({ grade: '5' }, all), [3, 4]);
  assert.deepEqual(chaptersFromConfig({ grade: 6 }, all), [3, 4]);
  assert.deepEqual(chaptersFromConfig({ grade: 6, chapters: [1] }, all), [1]);
  assert.deepEqual(chaptersFromConfig({ grade: 1 }, all), all);
});

test('session: saved progress is read defensively', { skip }, async () => {
  const { clearedFromSaved, elapsedFromSaved, progressToSave } = await load('session');
  const ids = ['stage-1-1', 'stage-1-2'];
  const saved = progressToSave(new Set(['stage-1-2', 'stage-9-9']), 1234.4);
  assert.deepEqual(saved, { v: 1, cleared: ['stage-1-2', 'stage-9-9'], elapsedMs: 1234 });
  assert.deepEqual(clearedFromSaved(saved, ids), ['stage-1-2']);
  assert.deepEqual(clearedFromSaved(null, ids), []);
  assert.deepEqual(clearedFromSaved({ cleared: 'stage-1-1' }, ids), []);
  assert.equal(elapsedFromSaved(saved), 1234);
  assert.equal(elapsedFromSaved({ elapsedMs: -5 }), 0);
  assert.equal(elapsedFromSaved({ elapsedMs: 1e12 }), 86400000);
});
