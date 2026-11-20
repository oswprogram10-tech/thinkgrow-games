import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyTool, createStageState, step } from '../src/sim/engine.js';
import { isPassable } from '../src/sim/pathfinding.js';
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

/**
 * Place tiles on a state through applyTool (the same rules as the game). Each entry is [x, y, tool];
 * 'traffic_light' goes on an existing road tile. Throws when a placement is refused.
 */
function place(state, stage, tiles) {
  for (const [x, y, tool] of tiles) {
    const r = applyTool({ grid: state.grid, resources: state.resources, trafficLights: state.trafficLights }, state.buildings, x, y, tool, false);
    assert.ok(r.changed, `${tool} at ${x},${y} refused`);
    state.grid = r.board.grid;
    state.resources = r.board.resources;
    state.trafficLights = r.board.trafficLights;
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
const STAGE3_LINES = [
  ...line(2, 2, 13, 2), [9, 3, 'road'], // trunk to the office (9,4)
  ...line(3, 8, 14, 8), // south town (2,8) -> city hall (14,7), its own purple line
];
const LAYOUTS = {
  stage_01_neighborhood: [
    ...line(3, 2, 7, 2), ...line(7, 3, 7, 6), // houses (2,2) -> school (7,7)
    ...line(13, 3, 13, 8), ...line(12, 8, 3, 8), // fire station (13,2) -> district (3,7)
  ],
  stage_02_logistics: STAGE2_LAYOUT,
  stage_03_rush_hour: STAGE3_LINES,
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


// --- target choice, reservation, blocked paths, applyTool, outcome cause ------------------------------

const byName = (state, name) => state.buildings.find((b) => b.name === name);
const stage1 = stageById('stage_01_neighborhood');
const stage3 = stageById('stage_03_rush_hour');
const stage4 = stageById('stage_04_smart_green_city');
const SCHOOL_ROAD = [...line(3, 2, 7, 2), ...line(7, 3, 7, 6)]; // houses (2,2) -> school (7,7)

test('reservation: a consumer with demand 1 gets exactly one vehicle in flight', () => {
  const state = build(stage1, SCHOOL_ROAD);
  const school = byName(state, '햇살 초등학교').id;
  const launched = new Set();
  let s = state;
  // The school's first extra pin comes at 6 s (demand interval); before that demand stays 1.
  for (let t = 0; t < 5.5; t += DT) {
    s = step(s, stage1, DT, seeded(1)).state;
    const inFlight = s.vehicles.filter((v) => v.targetId === school && !v.isReturn);
    assert.ok(inFlight.length <= 1, `in flight ${inFlight.length}`);
    s.vehicles.filter((v) => v.targetId === school).forEach((v) => launched.add(v.id));
  }
  assert.equal(launched.size, 1);
});

test('pairing: stage 3 purple producer only goes to city hall, blue producers only to the office', () => {
  // Every building is connected to every other, so only the pairing rule keeps the flows apart.
  const state = build(stage3, [...STAGE3_LINES, ...line(2, 3, 2, 7)]);
  const pairs = new Set();
  const res = run(state, stage3, 150, {
    onStep: (s) => s.vehicles.forEach((v) => pairs.add(`${s.buildings.find((b) => b.id === v.originId).name}>${s.buildings.find((b) => b.id === v.targetId).name}`)),
  });
  assert.ok(res.deliveries > 10);
  const all = [...pairs].sort();
  assert.ok(all.some((p) => p.startsWith('남부 신도시 단지>')), 'the purple producer launched');
  for (const p of all) {
    const [from, to] = p.split('>');
    if (from === '남부 신도시 단지') assert.equal(to, '스마트 시청 타운', p);
    else assert.equal(to, '센트럴 비즈니스 오피스', p);
  }
});

test('an unreachable first candidate is skipped: vehicles still go to the connected consumer', () => {
  // A nearer, same-colour school at (2,6) has no road; the real school (7,7) does.
  const stage = {
    ...stage1,
    clear_condition: { ...stage1.clear_condition, max_overload_time: 1e9 },
    spawn_rules: [...stage1.spawn_rules, { time_sec: 0, type: 'consumer', category: 'school', color: '#10B981', pos: [2, 6], name: '길 없는 학교' }],
  };
  const state = build(stage, SCHOOL_ROAD);
  const targets = new Set();
  const res = run(state, stage, 40, { onStep: (s) => s.vehicles.forEach((v) => targets.add(s.buildings.find((b) => b.id === v.targetId).name)) });
  assert.deepEqual([...targets], ['햇살 초등학교']);
  assert.ok(res.deliveries >= 2);
});

test('hub: a hub with stored items and a mart with demand 1 launches one truck, not three', () => {
  let s = build(stage2, STAGE2_LAYOUT);
  s.elapsed = 20;
  s.buildings = s.buildings.map((b) => ({
    ...b,
    isActive: b.spawnTimeSec <= 20,
    lastDemandTime: 20,
    demandCount: b.name === '신선 식품 가공공장' ? 0 : b.type === 'consumer' ? 1 : 0,
    storedItems: b.name === '신선 식품 가공공장' ? 3 : 0,
  }));
  const ids = new Set();
  for (let t = 0; t < 3; t += DT) {
    s = step(s, stage2, DT, seeded(1)).state;
    s.vehicles.filter((v) => v.originId === byName(s, '신선 식품 가공공장').id).forEach((v) => ids.add(v.id));
  }
  assert.equal(ids.size, 1);
  assert.equal(byName(s, '신선 식품 가공공장').storedItems, 2);
});

test('hub: a producer whose hub is not active yet launches nothing, even with a reachable mart', () => {
  // A direct farm -> mart road exists and the mart is active with demand, but the factory appears at 2 s.
  let s = build(stage2, [...line(3, 3, 3, 4), ...line(4, 4, 7, 4), [8, 4, 'bridge'], ...line(9, 4, 12, 4)]);
  s.buildings = s.buildings.map((b) => (b.name === '도시 하나로마트' ? { ...b, isActive: true, demandCount: 1, lastDemandTime: 1e9 } : b));
  for (let t = 0; t < 1.9; t += DT) {
    s = step(s, stage2, DT, seeded(1)).state;
    assert.equal(s.vehicles.length, 0, `vehicle launched at ${s.elapsed}`);
  }
});

/** Running state on the sandbox straight road, farm trucks only, until one is mid-route. */
function runUntilVehicleAhead(state) {
  let s = state;
  for (let i = 0; i < 600; i++) {
    s = step(s, sandbox, DT, seeded(1)).state;
    const v = s.vehicles.find((x) => !x.isReturn && x.pathIndex >= 2 && x.path.length > x.pathIndex + 4);
    if (v) return { s, v };
  }
  throw new Error('no vehicle');
}

function eraseTile(state, x, y) {
  const r = applyTool({ grid: state.grid, resources: state.resources, trafficLights: state.trafficLights }, state.buildings, x, y, 'eraser', true);
  assert.ok(r.changed);
  return { ...state, grid: r.board.grid, resources: r.board.resources, trafficLights: r.board.trafficLights };
}

function assertOnPassableTiles(s) {
  for (const v of s.vehicles) {
    const o = s.buildings.find((b) => b.id === v.originId).pos;
    const t = s.buildings.find((b) => b.id === v.targetId).pos;
    assert.ok(isPassable(s.grid, [Math.round(v.pos.x), Math.round(v.pos.y)], t, o), `${v.id} on a blocked tile at ${v.pos.x},${v.pos.y}`);
  }
}

test('blocked path: erased road ahead -> the vehicle reroutes over another road', () => {
  // Two parallel roads between the farm and the mart (y=2 and y=3, bridges over the river at x=8).
  const tiles = [...line(2, 2, 7, 2), [8, 2, 'bridge'], ...line(9, 2, 12, 2), ...line(2, 3, 7, 3), [8, 3, 'bridge'], ...line(9, 3, 12, 3)];
  const { s: s0, v } = runUntilVehicleAhead(build(sandbox, tiles));
  const [tx, ty] = v.path[v.pathIndex + 2];
  assert.ok(![[1, 2], [13, 2]].some(([x, y]) => x === tx && y === ty));
  let s = eraseTile(s0, tx, ty);
  let deliveries = 0;
  let alive = true;
  for (let t = 0; t < 12; t += DT) {
    const r = step(s, sandbox, DT, seeded(1));
    s = r.state;
    assertOnPassableTiles(s);
    if (r.events.includes('delivery')) deliveries++;
    if (!s.vehicles.some((x) => x.id === v.id) && t < 3) alive = false;
  }
  assert.ok(alive, 'the vehicle with the erased tile ahead kept driving');
  assert.ok(deliveries >= 1);
});

test('blocked path: erased road with no other route -> the vehicle is removed, no score', () => {
  const tiles = [...line(2, 2, 7, 2), [8, 2, 'bridge'], ...line(9, 2, 12, 2)];
  const { s: s0, v } = runUntilVehicleAhead(build(sandbox, tiles));
  const [tx, ty] = v.path[v.pathIndex + 2];
  let s = eraseTile(s0, tx, ty);
  const score0 = s.score;
  for (let t = 0; t < 4; t += DT) {
    s = step(s, sandbox, DT, seeded(1)).state;
    assertOnPassableTiles(s);
  }
  assert.ok(!s.vehicles.some((x) => x.id === v.id), 'vehicle removed');
  assert.equal(s.score, score0);
});

test('applyTool: bus lane erase refunds a bus lane, bus lane over road refunds the road', () => {
  const state = createStageState(stage4);
  const board = { grid: state.grid, resources: state.resources, trafficLights: state.trafficLights };
  const lane = applyTool(board, state.buildings, 3, 3, 'bus_lane', false);
  assert.equal(lane.board.grid[3][3], 'bus_lane');
  assert.equal(lane.board.resources.bus_lanes, board.resources.bus_lanes - 1);
  const erased = applyTool(lane.board, state.buildings, 3, 3, 'eraser', false);
  assert.equal(erased.sound, 'erase');
  assert.deepEqual(erased.board.resources, board.resources);
  assert.equal(erased.board.grid[3][3], 'empty');

  const road = applyTool(board, state.buildings, 4, 3, 'road', false);
  assert.equal(road.sound, 'draw');
  const over = applyTool(road.board, state.buildings, 4, 3, 'bus_lane', false);
  assert.equal(over.board.grid[4][3], 'bus_lane');
  assert.deepEqual(over.board.resources, { ...board.resources, bus_lanes: board.resources.bus_lanes - 1 });
});

test('applyTool: roundabout over a road with a light removes and refunds the light', () => {
  const state = createStageState(stage3);
  let board = { grid: state.grid, resources: state.resources, trafficLights: state.trafficLights };
  board = applyTool(board, state.buildings, 5, 5, 'road', false).board;
  board = applyTool(board, state.buildings, 5, 5, 'traffic_light', false).board;
  assert.ok(board.trafficLights.has('5,5'));
  const r = applyTool(board, state.buildings, 5, 5, 'roundabout', false);
  assert.equal(r.board.grid[5][5], 'roundabout');
  assert.equal(r.board.trafficLights.has('5,5'), false);
  assert.deepEqual(r.board.resources, { ...stage3.initial_resources, roundabouts: stage3.initial_resources.roundabouts - 1 });
  // Erase a lit road: road and light both come back.
  const e = applyTool(board, state.buildings, 5, 5, 'road', true);
  assert.deepEqual(e.board.resources, stage3.initial_resources);
  assert.equal(e.board.trafficLights.size, 0);
});

test('applyTool: building tiles (also future ones) are untouchable; resources never go below 0; input not mutated', () => {
  const state = createStageState(stage3);
  const board = { grid: state.grid, resources: state.resources, trafficLights: state.trafficLights };
  for (const b of state.buildings) {
    for (const tool of ['road', 'roundabout', 'bus_lane', 'eraser']) {
      assert.equal(applyTool(board, state.buildings, b.pos[0], b.pos[1], tool, false).changed, false, `${tool} on ${b.name}`);
    }
    assert.equal(applyTool(board, state.buildings, b.pos[0], b.pos[1], 'road', true).changed, false);
  }
  assert.ok(state.buildings.some((b) => !b.isActive), 'stage 3 has future buildings');
  // Stage 3 has 2 roundabouts: the third is refused; the road tool is refused with no road tiles left.
  let r = { board };
  for (let i = 0; i < 3; i++) r = applyTool(r.board, state.buildings, 4 + i, 5, 'roundabout', false);
  assert.equal(r.changed, false);
  assert.equal(r.board.resources.roundabouts, 0);
  const none = { ...r.board, resources: { ...r.board.resources, road_tiles: 0 } };
  assert.equal(applyTool(none, state.buildings, 0, 0, 'road', false).changed, false);
  assert.equal(applyTool(none, state.buildings, 0, 0, 'bridge', false).changed, false);
  for (const v of Object.values(r.board.resources)) assert.ok(v >= 0);

  deepFreeze(board);
  deepFreeze(state.buildings);
  const snapshot = structuredClone(board);
  applyTool(board, state.buildings, 3, 3, 'road', false);
  applyTool(board, state.buildings, 3, 3, 'traffic_light', false);
  assert.deepEqual(board, snapshot);
});

test('outcome cause: no roads -> unconnected with the building name', () => {
  const res = run(createStageState(stage1), stage1, 200);
  assert.equal(res.outcome.reason, 'traffic_paralysis');
  assert.equal(res.outcome.cause, 'unconnected');
  assert.ok(['햇살 초등학교', '안전 점검 지구'].includes(res.outcome.building), res.outcome.building);
});

test('outcome cause: connected but overloaded -> congested', () => {
  // Test-local stage: the school wants a car every 0.5 s, far more than three cars on a road can bring.
  const stage = {
    ...stage1,
    clear_condition: { ...stage1.clear_condition, max_overload_time: 8 },
    spawn_rules: stage1.spawn_rules.map((r) => (r.name === '햇살 초등학교' ? { ...r, demand_interval_sec: 0.5 } : r)),
  };
  const res = run(build(stage, SCHOOL_ROAD), stage, 200);
  assert.equal(res.outcome.reason, 'traffic_paralysis');
  assert.equal(res.outcome.cause, 'congested');
  assert.equal(res.outcome.building, '햇살 초등학교');
});

test('launch spacing and cap; opposite directions on one road never block each other', () => {
  const tiles = [...line(2, 2, 7, 2), [8, 2, 'bridge'], ...line(9, 2, 12, 2)];
  const farm = 'b_0_food_1_2';
  const seen = new Map();
  let maxActive = 0;
  let sawOpposite = false;
  let maxBlocked = 0;
  run(build(sandbox, tiles), sandbox, 90, {
    onStep: (s) => {
      const mine = s.vehicles.filter((v) => v.originId === farm);
      maxActive = Math.max(maxActive, mine.length);
      for (const v of mine) if (!seen.has(v.id)) seen.set(v.id, s.elapsed);
      for (const a of s.vehicles) {
        maxBlocked = Math.max(maxBlocked, a.blockedTime);
        for (const b of s.vehicles) {
          if (a.isReturn === false && b.isReturn === true && Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y) < 0.8) sawOpposite = true;
        }
      }
    },
  });
  assert.ok(maxActive <= 3 && maxActive >= 2, `max active ${maxActive}`);
  const times = [...seen.values()].sort((a, b) => a - b);
  assert.ok(times.length >= 5);
  for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] >= 0.6 - 1e-6, `gap ${times[i] - times[i - 1]}`);
  assert.ok(sawOpposite, 'outbound and returning vehicles met');
  assert.equal(maxBlocked, 0, 'nothing was ever blocked on the straight two-lane road');
});

test('a vehicle blocked by a stuck queue proceeds after MAX_BLOCKED_SEC', () => {
  // B waits at a light that stays NS_GREEN (blocks east-west movers) for good; A is right behind B.
  const base = createStageState(sandbox);
  const mk = (id, seq, x, path, pathIndex) => ({
    id, category: 'food', color: '#F59E0B', type: 'car', originId: 'b_0_food_1_2', targetId: 'b_1_food_13_2', isReturn: false,
    pos: { x, y: 2 }, gridPos: [Math.round(x), 2], path, pathIndex, speed: 2.2, currentSpeed: 2.2, heading: 0, state: 'moving', waitTime: 0, seq, blockedTime: 0,
  });
  const road = line(2, 2, 7, 2).map(([x, y]) => [x, y]);
  let s = build(sandbox, line(2, 2, 7, 2));
  s.trafficLights = new Map([['7,2', { pos: [7, 2], state: 'NS_GREEN', timer: 0, interval: 1e9 }]]);
  s.buildings = s.buildings.map((b) => ({ ...b, lastLaunchTime: 1e9 }));
  s.vehicles = [mk('B', 1, 6, road, 4), mk('A', 2, 5.3, road, 3)];
  assert.deepEqual(road[4], [6, 2]);
  const xs = [];
  for (let t = 0; t < 4; t += DT) {
    s = step(s, sandbox, DT, seeded(1)).state;
    xs.push(s.vehicles.find((v) => v.id === 'A').pos.x);
  }
  assert.equal(xs[Math.floor(2.5 / DT)], 5.3, 'A is held for the first seconds');
  assert.ok(xs[xs.length - 1] > 5.3, 'A moves on after the safety valve');
  assert.equal(base.vehicles.length, 0);
});

test('outcome precedence: success beats paralysis, paralysis beats pollution', () => {
  // Success + paralysis in one frame: the last delivery lands while the fire district hits its overload limit.
  let s = build(stage1, SCHOOL_ROAD);
  const school = byName(s, '햇살 초등학교');
  const house = byName(s, '푸른마을 주택가');
  s.elapsed = 50;
  s.score = stage1.clear_condition.target_score - 1;
  s.buildings = s.buildings.map((b) => ({
    ...b,
    isActive: true,
    lastDemandTime: 50,
    demandCount: b.id === school.id ? 1 : b.name === '안전 점검 지구' ? 5 : 0,
    overloadTime: b.name === '안전 점검 지구' ? stage1.clear_condition.max_overload_time - 0.001 : 0,
    lastLaunchTime: 1e9,
  }));
  const path = [[7, 6], [7, 7]];
  s.vehicles = [{
    id: 'X', category: 'school', color: '#10B981', type: 'car', originId: house.id, targetId: school.id, isReturn: false,
    pos: { x: 7, y: 7 }, gridPos: [7, 7], path, pathIndex: 1, speed: 2.2, currentSpeed: 2.2, heading: 0, state: 'moving', waitTime: 0, seq: 0, blockedTime: 0,
  }];
  const r = step(s, stage1, DT, seeded(1));
  assert.equal(r.outcome.reason, 'target_reached');
  assert.equal(r.outcome.isSuccess, true);

  // Paralysis + pollution in one frame (stage 4): paralysis wins; pollution alone ends with its own reason.
  const p = createStageState(stage4);
  p.elapsed = 50;
  p.pollution = 100;
  p.buildings = p.buildings.map((b) => ({ ...b, isActive: true, lastDemandTime: 50, demandCount: 0 }));
  const alone = step(p, stage4, DT, seeded(1));
  assert.equal(alone.outcome.reason, 'pollution_overflow');
  p.buildings[1] = { ...p.buildings[1], demandCount: 5, overloadTime: stage4.clear_condition.max_overload_time };
  const both = step(p, stage4, DT, seeded(1));
  assert.equal(both.outcome.reason, 'traffic_paralysis');
});
