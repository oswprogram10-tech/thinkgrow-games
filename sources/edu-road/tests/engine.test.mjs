import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStageState, step } from '../src/sim/engine.js';
import { STAGES } from '../src/data/stages.js';
import { getRandomUpgrades } from '../src/data/upgrades.js';

const DT = 1 / 30;
const stageById = (id) => STAGES.find((s) => s.stage_id === id);

/** Small seeded PRNG (mulberry32). */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RESOURCE_OF = { road: 'road_tiles', bridge: 'bridges', tunnel: 'tunnels', bus_lane: 'bus_lanes', roundabout: 'roundabouts' };
const BASE_OF = { road: 'empty', bridge: 'water', tunnel: 'mountain', bus_lane: 'empty', roundabout: 'empty' };

/**
 * Place tiles on a state's grid, deducting resources. Each entry is [x, y, kind].
 * Throws on building tiles, wrong terrain or missing resources. Also accepts 'traffic_light'
 * entries, which go on an existing road tile.
 */
function place(state, stage, tiles) {
  const buildingTiles = new Set(stage.spawn_rules.map((r) => `${r.pos[0]},${r.pos[1]}`));
  for (const [x, y, kind] of tiles) {
    const key = `${x},${y}`;
    if (buildingTiles.has(key)) throw new Error(`building tile ${key}`);
    if (kind === 'traffic_light') {
      assert.ok(['road', 'bus_lane'].includes(state.grid[x][y]), `light needs road at ${key}`);
      state.trafficLights.set(key, { pos: [x, y], state: 'NS_GREEN', timer: 0, interval: 4.0 });
      state.resources.traffic_lights -= 1;
    } else {
      assert.equal(state.grid[x][y], BASE_OF[kind], `${kind} at ${key} needs ${BASE_OF[kind]}, found ${state.grid[x][y]}`);
      state.grid[x][y] = kind;
      state.resources[RESOURCE_OF[kind]] -= 1;
    }
    for (const v of Object.values(state.resources)) assert.ok(v >= 0, `out of resources at ${key}`);
  }
}

/** Straight line of road tiles from (x1,y1) to (x2,y2), axis aligned, inclusive. */
function line(x1, y1, x2, y2, kind = 'road') {
  const out = [];
  const sx = Math.sign(x2 - x1);
  const sy = Math.sign(y2 - y1);
  let x = x1;
  let y = y1;
  for (;;) {
    out.push([x, y, kind]);
    if (x === x2 && y === y2) break;
    x += sx;
    y += sy;
  }
  return out;
}

/** Fresh state with tiles placed. */
function build(stage, tiles) {
  const state = createStageState(stage);
  place(state, stage, tiles);
  return state;
}

/** Run until outcome or maxSec; applies the first card of a seeded draw on 'weekly'. */
function run(state, stage, maxSec, { rng = seeded(1), onStep } = {}) {
  let s = state;
  const all = { deliveries: 0, events: new Set(), peakPollution: s.pollution };
  for (let t = 0; t < maxSec; t += DT) {
    const r = step(s, stage, DT, rng);
    s = r.state;
    for (const e of r.events) {
      all.events.add(e);
      if (e === 'delivery') all.deliveries++;
      if (e === 'weekly') {
        const reward = getRandomUpgrades(3, rng)[0].reward;
        s = { ...s, resources: { ...s.resources } };
        for (const [k, n] of Object.entries(reward)) s.resources[k] += n;
      }
    }
    all.peakPollution = Math.max(all.peakPollution, s.pollution);
    onStep?.(s, r);
    if (r.outcome) return { state: s, outcome: r.outcome, ...all };
  }
  return { state: s, outcome: null, ...all };
}

const sandbox = stageById('stage_sandbox');

test('straight road: steady deliveries and no long vehicle blocking', () => {
  // Farm (1,2) -> mart (13,2), a bridge over the river at (8,2).
  const tiles = [...line(2, 2, 7, 2), [8, 2, 'bridge'], ...line(9, 2, 12, 2)];
  const state = build(sandbox, tiles);
  let maxBlocked = 0;
  const res = run(state, sandbox, 120, {
    onStep: (s) => s.vehicles.forEach((v) => (maxBlocked = Math.max(maxBlocked, v.blockedTime))),
  });
  assert.ok(res.deliveries >= 8, `deliveries ${res.deliveries}`);
  assert.ok(maxBlocked <= 5, `max blocked ${maxBlocked}s`);
});

/** Count round-trip turnarounds (delivery attempts) per target building id. */
function turnaroundCounter() {
  const prev = new Map();
  const counts = new Map();
  return {
    counts,
    onStep: (s) => {
      for (const v of s.vehicles) {
        if (prev.get(v.id) === false && v.isReturn) counts.set(v.targetId, (counts.get(v.targetId) || 0) + 1);
        prev.set(v.id, v.isReturn);
      }
    },
  };
}

test('two flows crossing at one tile both keep delivering', () => {
  // Flow A: farm (1,2) -> mart (13,2) along y=2. Flow B: house (2,7) -> school (14,7) must go up x=6,
  // cross A at (6,2), run along y=0 and come back down x=14. The only shared tile is (6,2).
  const tiles = [
    ...line(2, 2, 5, 2), ...line(6, 2, 7, 2), [8, 2, 'bridge'], ...line(9, 2, 12, 2),
    ...line(3, 7, 5, 7), ...line(6, 7, 6, 3), ...line(6, 1, 6, 0), ...line(7, 0, 7, 0), [8, 0, 'bridge'], ...line(9, 0, 14, 0), ...line(14, 1, 14, 6),
  ];
  // Test-local stage copy: the long detour for flow B would overload the school, which is not what is tested here.
  const stage = { ...sandbox, clear_condition: { ...sandbox.clear_condition, max_overload_time: 1e9 } };
  const state = build(stage, tiles);
  const counter = turnaroundCounter();
  let maxBlocked = 0;
  run(state, stage, 180, {
    onStep: (s, r) => {
      counter.onStep(s, r);
      s.vehicles.forEach((v) => (maxBlocked = Math.max(maxBlocked, v.blockedTime)));
    },
  });
  const [mart, school] = ['b_1_food_13_2', 'b_3_school_14_7'];
  assert.ok((counter.counts.get(mart) || 0) >= 5, `mart ${counter.counts.get(mart)}`);
  assert.ok((counter.counts.get(school) || 0) >= 5, `school ${counter.counts.get(school)}`);
  assert.ok(maxBlocked <= 5, `max blocked ${maxBlocked}s`);
});

const stage2 = stageById('stage_02_logistics');
const STAGE2_LAYOUT = [
  ...line(3, 3, 5, 3), ...line(5, 4, 5, 5), // farm (2,3) -> factory (5,6)
  ...line(3, 7, 3, 6), [4, 6, 'road'], // orchard (3,8) -> factory
  ...line(6, 6, 7, 6), [8, 6, 'bridge'], ...line(9, 6, 9, 4), ...line(10, 4, 12, 4), // factory -> mart (13,4)
];

test('hub: farm -> factory -> mart, farms never deliver straight to the mart', () => {
  const state = build(stage2, STAGE2_LAYOUT);
  const hubId = 'b_1_food_5_6';
  const martId = 'b_2_food_13_4';
  let hubDeliveries = 0;
  let launchedToMart = 0;
  let farmToMart = 0;
  let sawStored = false;
  let prevStored = 0;
  const seen = new Set();
  run(state, stage2, 100, {
    onStep: (s) => {
      const hub = s.buildings.find((b) => b.id === hubId);
      if (hub.storedItems > prevStored) hubDeliveries++;
      if (hub.storedItems > 0) sawStored = true;
      prevStored = hub.storedItems;
      for (const v of s.vehicles) {
        if (v.targetId === martId && v.originId !== hubId) farmToMart++;
        if (v.targetId === martId && v.originId === hubId && !seen.has(v.id)) {
          seen.add(v.id);
          launchedToMart++;
        }
      }
    },
  });
  assert.ok(hubDeliveries >= 3, `hub deliveries ${hubDeliveries}`);
  assert.ok(sawStored);
  assert.ok(launchedToMart >= 2, `factory launches ${launchedToMart}`);
  assert.equal(farmToMart, 0);
});

test('hub: delivery lowers factory demand and raises storedItems', () => {
  const state = build(stage2, STAGE2_LAYOUT);
  let checked = false;
  let s = state;
  for (let t = 0; t < 60 && !checked; t += DT) {
    const before = s.buildings.find((b) => b.id === 'b_1_food_5_6');
    const r = step(s, stage2, DT, seeded(2));
    const after = r.state.buildings.find((b) => b.id === 'b_1_food_5_6');
    if (r.events.includes('delivery') && after.storedItems > before.storedItems) {
      assert.equal(after.storedItems, before.storedItems + 1);
      assert.ok(after.demandCount <= before.demandCount); // a new pin may pop in the same frame
      checked = true;
    }
    s = r.state;
  }
  assert.ok(checked, 'a delivery reached the factory');
});

test('hub: deliveries count only for factory pins, so stage 2 cannot be cleared without the mart', () => {
  // Only the farm -> factory leg is built; the mart is never served.
  const state = build(stage2, [...line(3, 3, 5, 3), ...line(5, 4, 5, 5)]);
  let pins = 0;
  let prevDemand = 0;
  let hubScore = 0;
  const res = run(state, stage2, 600, {
    onStep: (s, r) => {
      const hub = s.buildings.find((b) => b.id === 'b_1_food_5_6');
      if (r.events.includes('pinPop') && hub.demandCount > prevDemand) pins++;
      prevDemand = hub.demandCount;
      hubScore = s.score;
    },
  });
  assert.ok(res.outcome, 'the stage ends');
  assert.equal(res.outcome.isSuccess, false, 'the factory alone must not clear the stage');
  assert.ok(hubScore <= pins + 1, `factory deliveries ${hubScore} exceed its pins ${pins}`);
});

/** Winnability layouts: [stage id, tiles]. Only the stage's initial resources are used. */
const LAYOUTS = {
  stage_01_neighborhood: [
    ...line(3, 2, 7, 2), ...line(7, 3, 7, 6), // houses (2,2) -> school (7,7)
    ...line(13, 3, 13, 8), ...line(12, 8, 3, 8), // fire station (13,2) -> district (3,7)
  ],
  stage_02_logistics: STAGE2_LAYOUT,
  stage_03_rush_hour: [
    ...line(2, 2, 13, 2), [9, 3, 'road'], // trunk to the office (9,4)
    ...line(2, 3, 2, 7), // south town (2,8)
    ...line(13, 3, 13, 7), // trunk down to city hall (14,7)
  ],
  stage_04_smart_green_city: [
    ...line(2, 3, 2, 4, 'bus_lane'), ...line(3, 4, 4, 4, 'bus_lane'), [5, 4, 'bridge'], ...line(6, 4, 13, 4, 'bus_lane'), // eco bus line (2,2) -> (14,4)
    ...line(3, 8, 8, 8), [9, 8, 'bridge'], ...line(10, 8, 12, 8), // commuters (2,8) -> (13,8)
  ],
};

for (const id of Object.keys(LAYOUTS)) {
  test(`winnable: ${id}`, () => {
    const stage = stageById(id);
    const state = build(stage, LAYOUTS[id]);
    const res = run(state, stage, 600);
    console.log(`# ${id}: ${res.outcome?.reason} at ${res.outcome?.elapsed.toFixed(1)}s score ${res.outcome?.score}/${stage.clear_condition.target_score} peakPollution ${res.peakPollution.toFixed(1)} weekly ${res.events.has('weekly')}`);
    assert.ok(res.outcome, 'no outcome in 600 s');
    assert.equal(res.outcome.reason, 'target_reached');
    assert.ok(res.outcome.isSuccess);
  });
}

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    if (o instanceof Map) o.forEach((val) => deepFreeze(val));
    else Object.values(o).forEach(deepFreeze);
  }
  return o;
}

test('step() does not mutate its input', () => {
  const stage = stageById('stage_01_neighborhood');
  let s = build(stage, LAYOUTS.stage_01_neighborhood);
  s.trafficLights.set('7,4', { pos: [7, 4], state: 'NS_GREEN', timer: 0, interval: 4 });
  // Advance a while so there are vehicles in flight, then freeze and step again.
  for (let i = 0; i < 600; i++) s = step(s, stage, DT, seeded(3)).state;
  assert.ok(s.vehicles.length > 0);
  const snapshot = structuredClone(s);
  deepFreeze(s);
  const r = step(s, stage, DT, seeded(3));
  assert.deepEqual(s, snapshot);
  assert.notEqual(r.state, s);
  assert.notEqual(r.state.vehicles[0], s.vehicles[0]);
});

test('overload warning sounds at most once every 2 s per building', () => {
  // Stage 3 with no roads: the office overloads and the stage ends in paralysis.
  const stage = stageById('stage_03_rush_hour');
  let s = createStageState(stage);
  const warnings = [];
  for (let t = 0; t < 120; t += DT) {
    const r = step(s, stage, DT, seeded(3));
    s = r.state;
    if (r.events.includes('warning')) warnings.push(s.elapsed);
    if (r.outcome) break;
  }
  assert.ok(warnings.length >= 2, `warnings ${warnings.length}`);
  // One overloaded building at a time here, so consecutive warnings are at least ~2 s apart.
  for (let i = 1; i < warnings.length; i++) assert.ok(warnings[i] - warnings[i - 1] > 1.9, `gap ${warnings[i] - warnings[i - 1]}`);
});
