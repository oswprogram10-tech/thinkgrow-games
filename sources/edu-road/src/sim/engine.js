// Pure simulation engine: no React, no DOM, no sounds, no Math.random. Plain JS (see engine.d.ts)
// so `node --test` can run it without a build. step() never mutates its input; it returns events.
import { findPath, isPassable } from './pathfinding.js';

/** @typedef {import('../types/game').Building} Building */
/** @typedef {import('../types/game').Vehicle} Vehicle */
/** @typedef {import('../types/game').GridPosition} GridPosition */
/** @typedef {import('../types/game').StageData} StageData */
/** @typedef {import('./engine').EngineState} EngineState */
/** @typedef {import('./engine').EngineEvent} EngineEvent */

export const MAX_BLOCKED_SEC = 3.0; // safety valve: ignore vehicle blocking after this long
export const LAUNCH_SPACING_SEC = 0.6; // min game time between launches from one building
export const BUS_CAPACITY = 4; // demand units one bus carries
const BUS_LANE_SPEED = 1.5; // bus speed factor on a bus lane
const ROUNDABOUT_SPEED = 0.8; // speed factor on a roundabout tile
const YIELD_DIST = 0.6; // a vehicle this close to a junction tile has "claimed" it
const SIREN_DIST = 1.5; // others yield to a fire truck this close to a junction, heading in
const NEVER = -999;

/** @param {StageData} stage @returns {EngineState} */
export function createStageState(stage) {
  const [cols, rows] = stage.grid_size;
  /** @type {import('../types/game').TileType[][]} */
  const grid = Array.from({ length: cols }, () => Array.from({ length: rows }, () => 'empty'));
  stage.river_tiles.forEach(([rx, ry]) => {
    if (rx < cols && ry < rows) grid[rx][ry] = 'water';
  });
  stage.mountain_tiles.forEach(([mx, my]) => {
    if (mx < cols && my < rows) grid[mx][my] = 'mountain';
  });

  /** @type {Building[]} */
  const buildings = stage.spawn_rules.map((rule, idx) => ({
    id: `b_${idx}_${rule.category}_${rule.pos[0]}_${rule.pos[1]}`,
    type: rule.type,
    category: rule.category,
    color: rule.color,
    pos: rule.pos,
    name: rule.name,
    icon: rule.icon || (rule.type === 'producer' ? '🌾' : '🏪'),
    demandCount: rule.type === 'consumer' ? 1 : 0,
    maxDemand: 6,
    overloadTime: 0,
    demandIntervalSec: rule.demand_interval_sec || 6.0,
    lastDemandTime: 0,
    spawnTimeSec: rule.time_sec,
    isActive: rule.time_sec === 0,
    requiresItem: rule.requires_item,
    storedItems: 0,
    lastLaunchTime: NEVER,
  }));

  return {
    grid,
    resources: { ...stage.initial_resources },
    buildings,
    vehicles: [],
    trafficLights: new Map(),
    congestion: Array.from({ length: cols }, () => Array.from({ length: rows }, () => 0)),
    peakBottleneck: null,
    score: 0,
    elapsed: 0,
    pollution: stage.has_pollution_meter ? 15 : 0,
    lastWeekCheck: 0,
    nextVehicleSeq: 0,
  };
}

/**
 * Unit direction a vehicle is travelling in (next waypoint, else heading).
 * @param {Vehicle} v
 */
function directionOf(v) {
  const w = v.path[v.pathIndex + 1];
  if (w) {
    const dx = w[0] - v.pos.x;
    const dy = w[1] - v.pos.y;
    const len = Math.hypot(dx, dy);
    if (len > 1e-6) return { x: dx / len, y: dy / len };
  }
  return { x: Math.cos(v.heading), y: Math.sin(v.heading) };
}

/**
 * Is `v` held up by another vehicle? Opposite flows (other lane) are ignored; same-direction
 * vehicles ahead block; crossing vehicles block only if they spawned earlier (strict priority), except
 * at a plain junction where the junction rule orders crossings.
 * @param {Vehicle} v @param {Vehicle[]} all @param {boolean} [ignoreCrossing]
 */
function blockedByVehicle(v, all, ignoreCrossing = false) {
  const dir = directionOf(v);
  for (const o of all) {
    if (o === v) continue;
    const ox = o.pos.x - v.pos.x;
    const oy = o.pos.y - v.pos.y;
    if (ox * ox + oy * oy >= 0.65) continue;
    if (ox * dir.x + oy * dir.y <= 0.05) continue; // not in front
    const od = directionOf(o);
    const d = dir.x * od.x + dir.y * od.y;
    if (d < -0.5) continue; // opposite lane
    if (d > 0.5) return true; // same direction, queue behind
    if (o.seq < v.seq && v.type !== 'firetruck' && !ignoreCrossing) return true; // crossing: older vehicle goes first (fire trucks have priority)
  }
  return false;
}

/**
 * Junction tiles: passable road tiles with >= 3 passable orthogonal neighbours (buildings count).
 * @param {import('../types/game').TileType[][]} grid @param {Building[]} buildings
 * @returns {Set<string>} keys "x,y"
 */
function findJunctions(grid, buildings) {
  const out = new Set();
  const bset = new Set(buildings.map((b) => `${b.pos[0]},${b.pos[1]}`));
  /** @type {GridPosition} */
  const none = [-9, -9];
  for (let x = 0; x < grid.length; x++) {
    for (let y = 0; y < grid[x].length; y++) {
      if (!isPassable(grid, [x, y], none, none, 'bus')) continue;
      let n = 0;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const p = /** @type {GridPosition} */ ([x + dx, y + dy]);
        if (bset.has(`${p[0]},${p[1]}`) || isPassable(grid, p, none, none, 'bus')) n++;
      }
      if (n >= 3) out.add(`${x},${y}`);
    }
  }
  return out;
}

/** Is `o` heading for tile `wp` as its next or second-next waypoint? @param {Vehicle} o @param {GridPosition} wp */
function headingInto(o, wp) {
  const a = o.path[o.pathIndex + 1];
  const b = o.path[o.pathIndex + 2];
  return (!!a && a[0] === wp[0] && a[1] === wp[1]) || (!!b && b[0] === wp[0] && b[1] === wp[1]);
}

/**
 * Must `v` wait before entering junction tile `wp`? Fire trucks never wait. Others yield to a fire truck
 * heading in, and (plain junctions only) wait while the tile is occupied or another vehicle with a
 * different heading has claimed it first (closer, seq as tie-break).
 * @param {Vehicle} v @param {GridPosition} wp @param {number} dist distance of v to wp
 * @param {Vehicle[]} all @param {boolean} plain no light, not a roundabout
 */
function junctionHeld(v, wp, dist, all, plain) {
  const dir = directionOf(v);
  for (const o of all) {
    if (o === v) continue;
    const odx = o.pos.x - wp[0];
    const ody = o.pos.y - wp[1];
    const od = Math.hypot(odx, ody);
    if (o.type === 'firetruck') {
      if (od < SIREN_DIST && headingInto(o, wp)) {
        const ahead = dir.x * directionOf(o).x + dir.y * directionOf(o).y > 0.9 && dist <= od; // v leads the same lane
        if (!ahead) return true;
      }
      if (!plain) continue;
    } else if (!plain) continue;
    if (Math.abs(odx) < 0.5 && Math.abs(ody) < 0.5) return true; // occupied
    const next = o.path[o.pathIndex + 1];
    if (od < YIELD_DIST && next && next[0] === wp[0] && next[1] === wp[1]) {
      const od2 = directionOf(o);
      if (dir.x * od2.x + dir.y * od2.y < 0.9 && (od < dist - 1e-6 || (Math.abs(od - dist) <= 1e-6 && o.seq < v.seq))) return true;
    }
  }
  return false;
}

/**
 * Does any building (active or not yet active) act as a hub for this producer's goods?
 * @param {Building} src @param {Building[]} buildings
 */
function hasHubSupply(src, buildings) {
  return buildings.some((b) => b.type === 'hub' && b.requiresItem === src.category);
}

/**
 * Pairing rules: may `src` send vehicles to `t`? A producer with a hub only serves that hub; otherwise
 * it serves consumers of the same category AND colour. A hub serves consumers of its category.
 * @param {Building} src @param {Building} t @param {Building[]} buildings
 */
function canServe(src, t, buildings) {
  if (src.type === 'producer') {
    if (hasHubSupply(src, buildings)) return t.type === 'hub' && t.requiresItem === src.category;
    return t.type === 'consumer' && t.category === src.category && t.color === src.color;
  }
  if (src.type === 'hub') return t.type === 'consumer' && t.category === src.category;
  return false;
}

/** @param {Building} a @param {Building} b */
const manhattan = (a, b) => Math.abs(a.pos[0] - b.pos[0]) + Math.abs(a.pos[1] - b.pos[1]);

/**
 * Apply a tool at one tile. Pure: returns a new board (or the same one when nothing changed).
 * Building tiles (active or not yet active) are never built on or erased.
 * @param {import('./engine').Board} board
 * @param {Building[]} buildings
 * @param {number} x @param {number} y
 * @param {import('../types/game').ToolType} tool
 * @param {boolean} erase right click or the eraser tool
 * @returns {{ board: import('./engine').Board, changed: boolean, sound: 'draw' | 'erase' | null }}
 */
export function applyTool(board, buildings, x, y, tool, erase) {
  const none = { board, changed: false, sound: /** @type {null} */ (null) };
  const tile = board.grid[x]?.[y];
  if (!tile) return none;
  if (buildings.some((b) => b.pos[0] === x && b.pos[1] === y)) return none;

  const key = `${x},${y}`;
  const res = { ...board.resources };
  let next = /** @type {import('../types/game').TileType} */ (tile);
  let removeLight = false;
  /** @type {'draw' | 'erase' | null} */
  let sound = null;
  const hasLight = board.trafficLights.has(key);

  if (erase || tool === 'eraser') {
    if (tile === 'road') { next = 'empty'; res.road_tiles += 1; }
    else if (tile === 'bus_lane') { next = 'empty'; res.bus_lanes += 1; }
    else if (tile === 'bridge') { next = 'water'; res.bridges += 1; }
    else if (tile === 'tunnel') { next = 'mountain'; res.tunnels += 1; }
    else if (tile === 'roundabout') { next = 'empty'; res.roundabouts += 1; }
    if (hasLight) { removeLight = true; res.traffic_lights += 1; }
    if (next !== tile || removeLight) sound = 'erase';
  } else if (tool === 'road') {
    if (tile === 'empty' && res.road_tiles > 0) { next = 'road'; res.road_tiles -= 1; }
    else if (tile === 'water' && res.bridges > 0) { next = 'bridge'; res.bridges -= 1; }
    else if (tile === 'mountain' && res.tunnels > 0) { next = 'tunnel'; res.tunnels -= 1; }
  } else if (tool === 'bridge') {
    if (tile === 'water' && res.bridges > 0) { next = 'bridge'; res.bridges -= 1; }
  } else if (tool === 'tunnel') {
    if (tile === 'mountain' && res.tunnels > 0) { next = 'tunnel'; res.tunnels -= 1; }
  } else if (tool === 'roundabout') {
    if ((tile === 'empty' || tile === 'road') && res.roundabouts > 0) {
      if (tile === 'road') res.road_tiles += 1;
      next = 'roundabout';
      res.roundabouts -= 1;
      if (hasLight) { removeLight = true; res.traffic_lights += 1; }
    }
  } else if (tool === 'bus_lane') {
    if ((tile === 'empty' || tile === 'road') && res.bus_lanes > 0) {
      if (tile === 'road') res.road_tiles += 1;
      next = 'bus_lane';
      res.bus_lanes -= 1;
    }
  }

  let lights = board.trafficLights;
  let lightAdded = false;
  if (!erase && tool === 'traffic_light' && (tile === 'road' || tile === 'bus_lane') && !hasLight && res.traffic_lights > 0) {
    lights = new Map(lights);
    lights.set(key, { pos: [x, y], state: 'NS_GREEN', timer: 0, interval: 4.0 });
    res.traffic_lights -= 1;
    lightAdded = true;
  }
  if (removeLight) {
    lights = new Map(lights);
    lights.delete(key);
  }

  if (next === tile && !removeLight && !lightAdded) return none;
  if (next !== tile || lightAdded) sound ??= 'draw';
  let grid = board.grid;
  if (next !== tile) {
    grid = grid.map((col, i) => (i === x ? col.map((t, j) => (j === y ? next : t)) : col));
  }
  return { board: { grid, resources: res, trafficLights: lights }, changed: true, sound };
}

/**
 * Advance the game by dt seconds (already multiplied by speed).
 * @param {EngineState} state @param {StageData} stage @param {number} dt @param {() => number} [_rng] reserved, no rule is random yet
 * @returns {import('./engine').StepResult}
 */
export function step(state, stage, dt, _rng) {
  /** @type {EngineEvent[]} */
  const events = [];
  const [cols, rows] = stage.grid_size;
  const elapsed = state.elapsed + dt;

  // 1. Weekly upgrade trigger (every 60 s of game time)
  let lastWeekCheck = state.lastWeekCheck;
  const week = Math.floor(elapsed / 60);
  if (week > lastWeekCheck && elapsed > 15) {
    lastWeekCheck = week;
    events.push('weekly');
  }

  // 2. Activate scheduled buildings
  let paralysis = false;
  const buildings = state.buildings.map((b0) => {
    const b = { ...b0 };
    if (!b.isActive && elapsed >= b.spawnTimeSec) {
      events.push('pinPop');
      b.isActive = true;
    }
    if (!b.isActive) return b;

    // 3. Demand pins and overload timers (consumers and hubs)
    if (b.type === 'consumer' || b.type === 'hub') {
      if (elapsed - b.lastDemandTime >= b.demandIntervalSec) {
        b.lastDemandTime = elapsed;
        if (b.demandCount < b.maxDemand) {
          b.demandCount += 1;
          events.push('pinPop');
        }
      }
      if (b.demandCount >= 5) {
        const before = b.overloadTime;
        b.overloadTime += dt;
        // Warn once every 2 s of overload (after the first 5 s), not on every frame.
        if (b.overloadTime > 5.0 && Math.floor(before / 2) !== Math.floor(b.overloadTime / 2)) events.push('warning');
        if (b.overloadTime >= stage.clear_condition.max_overload_time) paralysis = true;
      } else if (b.overloadTime > 0) {
        b.overloadTime = Math.max(0, b.overloadTime - dt * 0.8);
      }
    }
    return b;
  });
  const prevCongestion = state.congestion;

  // 4. Traffic light cycle
  /** @type {Map<string, import('../types/game').TrafficLightData>} */
  const trafficLights = new Map();
  state.trafficLights.forEach((tl, key) => {
    let timer = tl.timer + dt;
    let lightState = tl.state;
    if (timer >= tl.interval) {
      timer = 0;
      lightState = tl.state === 'NS_GREEN' ? 'EW_GREEN' : 'NS_GREEN';
    }
    trafficLights.set(key, { ...tl, timer, state: lightState });
  });

  // 5. Congestion decay
  const congestion = prevCongestion.map((col) => col.map((val) => Math.max(0, val - dt * 0.25)));

  // 6. Launch vehicles
  /** @type {Vehicle[]} */
  const vehicles = state.vehicles.map((v) => ({
    ...v,
    pos: { ...v.pos },
    gridPos: /** @type {GridPosition} */ ([...v.gridPos]),
  }));
  let nextVehicleSeq = state.nextVehicleSeq;
  /** @type {Map<string, number>} */
  const byOrigin = new Map();
  /** @type {Map<string, number>} vehicles on their way TO a building (reserve its pins) */
  const inFlight = new Map();
  vehicles.forEach((v) => {
    byOrigin.set(v.originId, (byOrigin.get(v.originId) || 0) + 1);
    if (!v.isReturn) inFlight.set(v.targetId, (inFlight.get(v.targetId) || 0) + (v.passengers ?? 1));
  });
  const unreserved = (/** @type {Building} */ b) => b.demandCount - (inFlight.get(b.id) || 0);

  buildings.forEach((src) => {
    if (!src.isActive) return;
    const isHubLaunch = src.type === 'hub' && (src.storedItems || 0) > 0;
    if (src.type !== 'producer' && !isHubLaunch) return;
    const active = byOrigin.get(src.id) || 0;
    // Same cap for every vehicle kind (a bus carries up to 4 units, so 3 buses are plenty).
    const maxCapacity = 3;
    if (active >= maxCapacity) return;
    if (elapsed - (src.lastLaunchTime ?? NEVER) < LAUNCH_SPACING_SEC) return;

    // Targets with pins nobody is already driving to: most pins first, then nearest, then array order.
    const candidates = buildings
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => b.isActive && canServe(src, b, buildings) && unreserved(b) > 0)
      .sort((p, q) => unreserved(q.b) - unreserved(p.b) || manhattan(src, p.b) - manhattan(src, q.b) || p.i - q.i)
      .map(({ b }) => b);
    if (candidates.length === 0) return;

    const vType = src.category === 'eco_bus' ? 'bus' : src.category === 'emergency' ? 'firetruck' : 'car';
    /** @type {Building | undefined} */
    let target;
    /** @type {GridPosition[] | null} */
    let path = null;
    for (const cand of candidates) {
      const p = findPath(state.grid, src.pos, cand.pos, congestion, vType);
      if (p && p.length >= 2) {
        target = cand;
        path = p;
        break;
      }
    }
    if (!target || !path) return;

    // A bus reserves up to its capacity of the target's free demand; every other vehicle one unit.
    const units = vType === 'bus' ? Math.min(BUS_CAPACITY, unreserved(target)) : 1;
    const seq = nextVehicleSeq++;
    vehicles.push({
      id: `veh_${seq}`,
      category: src.category,
      color: src.color,
      type: vType,
      originId: src.id,
      targetId: target.id,
      isReturn: false,
      pos: { x: path[0][0], y: path[0][1] },
      gridPos: path[0],
      path,
      pathIndex: 0,
      speed: vType === 'bus' ? 2.4 : vType === 'firetruck' ? 3.0 : 2.2,
      currentSpeed: 2.2,
      heading: Math.atan2(path[1][1] - path[0][1], path[1][0] - path[0][0]),
      state: 'moving',
      waitTime: 0,
      capacity: vType === 'bus' ? BUS_CAPACITY : 1,
      passengers: units,
      seq,
      blockedTime: 0,
    });
    byOrigin.set(src.id, active + 1);
    inFlight.set(target.id, (inFlight.get(target.id) || 0) + units);
    src.lastLaunchTime = elapsed;
    if (isHubLaunch) src.storedItems = (src.storedItems || 0) - 1;
    if (vType === 'firetruck') events.push('siren');
  });

  // 7. Move vehicles, collision avoidance, deliveries
  let scoreIncrement = 0;
  let idleTime = 0;
  let carTiles = 0; // tiles driven this frame by cars, trucks, fire trucks
  let busTiles = 0;
  const junctions = findJunctions(state.grid, buildings);
  /** @type {Vehicle[]} */
  const surviving = [];

  const byId = new Map(buildings.map((b) => [b.id, b]));
  for (const v of vehicles) {
    let wp = v.path[v.pathIndex + 1];
    const originB = byId.get(v.originId);
    const targetB = byId.get(v.targetId);
    if (wp && originB && targetB && !isPassable(state.grid, wp, targetB.pos, originB.pos, v.type)) {
      // The road ahead was erased: re-plan from here, or give up (frees the slot and the pin).
      const dest = v.isReturn ? originB.pos : targetB.pos;
      const here = /** @type {GridPosition} */ ([Math.round(v.pos.x), Math.round(v.pos.y)]);
      const from = isPassable(state.grid, here, targetB.pos, originB.pos, v.type) ? here : v.path[v.pathIndex];
      const np = from && isPassable(state.grid, from, targetB.pos, originB.pos, v.type) ? findPath(state.grid, from, dest, congestion, v.type) : null;
      if (!np) continue;
      v.path = np;
      v.pathIndex = 0;
      v.blockedTime = 0;
      wp = np[1];
    }
    if (!wp) {
      if (v.isReturn) continue; // back home, round trip done
      const tb = buildings.find((b) => b.id === v.targetId);
      if (tb) {
        const origin = buildings.find((b) => b.id === v.originId);
        // A hub only takes goods it asked for (a pin); extra trucks turn back without scoring.
        const n = Math.min(v.passengers ?? 1, tb.demandCount); // units delivered (a bus may carry several)
        if (tb.type === 'hub' && origin?.type === 'producer' && n > 0) {
          tb.demandCount -= n;
          tb.storedItems = (tb.storedItems || 0) + n;
          scoreIncrement += n;
          events.push('delivery');
        } else if (tb.type === 'consumer' && n > 0) {
          tb.demandCount -= n;
          scoreIncrement += n;
          events.push('delivery');
        }
      }
      v.passengers = 0;
      v.isReturn = true;
      v.path = [...v.path].reverse();
      v.pathIndex = 0;
      surviving.push(v);
      continue;
    }

    const dx = wp[0] - v.pos.x;
    const dy = wp[1] - v.pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // Speed: buses are faster on bus lanes, everyone slower on a roundabout.
    const underTile = state.grid[v.gridPos[0]]?.[v.gridPos[1]];
    const moveStep = v.speed * dt * (v.type === 'bus' && underTile === 'bus_lane' ? BUS_LANE_SPEED : underTile === 'roundabout' ? ROUNDABOUT_SPEED : 1);

    const wpKey = `${wp[0]},${wp[1]}`;
    const plainJunction = (/** @type {string} */ k, /** @type {number} */ x, /** @type {number} */ y) =>
      junctions.has(k) && state.grid[x]?.[y] !== 'roundabout' && !trafficLights.has(k);
    const roundabout = (/** @type {number} */ x, /** @type {number} */ y) => state.grid[x]?.[y] === 'roundabout';
    // Crossings on plain junctions are ordered by the junction rule, on roundabouts vehicles just flow through.
    const skipCrossing = plainJunction(wpKey, wp[0], wp[1]) || plainJunction(`${v.gridPos[0]},${v.gridPos[1]}`, v.gridPos[0], v.gridPos[1])
      || roundabout(wp[0], wp[1]) || roundabout(v.gridPos[0], v.gridPos[1]);
    let vehBlocked = blockedByVehicle(v, vehicles, skipCrossing);
    // Junction entry: only when about to step into the junction tile (not once already inside it).
    if (!vehBlocked && junctions.has(wpKey) && state.grid[wp[0]][wp[1]] !== 'roundabout') {
      const inside = Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5;
      if (!inside && dist - moveStep < YIELD_DIST + 0.05 && v.type !== 'firetruck') {
        vehBlocked = junctionHeld(v, wp, dist, vehicles, !trafficLights.has(wpKey));
      }
    }
    v.blockedTime = vehBlocked ? v.blockedTime + dt : 0;
    if (vehBlocked && v.blockedTime > MAX_BLOCKED_SEC) vehBlocked = false;

    let lightBlocked = false;
    const tl = trafficLights.get(`${wp[0]},${wp[1]}`);
    if (tl && v.type !== 'firetruck') { // fire trucks ignore lights
      const mdx = wp[0] - v.gridPos[0];
      const mdy = wp[1] - v.gridPos[1];
      if (Math.abs(mdy) > 0 && tl.state === 'EW_GREEN') lightBlocked = true;
      if (Math.abs(mdx) > 0 && tl.state === 'NS_GREEN') lightBlocked = true;
    }

    if (vehBlocked || lightBlocked) {
      v.state = 'waiting';
      v.waitTime += dt;
      idleTime += dt;
      const gx = Math.round(v.pos.x);
      const gy = Math.round(v.pos.y);
      if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
        congestion[gx][gy] = Math.min(10.0, (congestion[gx][gy] || 0) + dt * 1.5);
      }
    } else {
      v.state = 'moving';
      v.heading = Math.atan2(dy, dx);
      if (dist <= moveStep) {
        if (v.type === 'bus') busTiles += dist; else carTiles += dist;
        v.pos.x = wp[0];
        v.pos.y = wp[1];
        v.gridPos = wp;
        v.pathIndex += 1;
      } else {
        if (v.type === 'bus') busTiles += moveStep; else carTiles += moveStep;
        v.pos.x += (dx / dist) * moveStep;
        v.pos.y += (dy / dist) * moveStep;
        v.gridPos = [Math.round(v.pos.x), Math.round(v.pos.y)];
      }
    }
    surviving.push(v);
  }

  // Peak bottleneck
  let maxWait = 0;
  /** @type {GridPosition | null} */
  let maxCoord = null;
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      if (congestion[x][y] > maxWait) {
        maxWait = congestion[x][y];
        maxCoord = [x, y];
      }
    }
  }
  const peakBottleneck = maxCoord && maxWait > 1.5 ? { pos: maxCoord, score: maxWait } : state.peakBottleneck;

  // Carbon pollution (stage 4)
  let pollution = state.pollution;
  if (stage.has_pollution_meter) {
    pollution = Math.max(5, Math.min(100, pollution + idleTime * 0.15 + carTiles * 0.02 + busTiles * 0.03 - scoreIncrement * 0.3));
  }

  const score = state.score + scoreIncrement;

  /** @type {import('./engine').StageOutcome | null} */
  let outcome = null;
  if (scoreIncrement > 0 && score >= stage.clear_condition.target_score) {
    events.push('victory');
    outcome = { isSuccess: true, reason: 'target_reached', bottleneckTile: maxCoord, bottleneckWait: maxWait, elapsed, score, pollution: state.pollution };
  } else if (paralysis) {
    events.push('trafficJam');
    let highest = 0;
    /** @type {GridPosition} */
    let tile = [Math.floor(cols / 2), Math.floor(rows / 2)];
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        if ((prevCongestion[x]?.[y] || 0) > highest) {
          highest = prevCongestion[x][y];
          tile = [x, y];
        }
      }
    }
    // Worst building: is it cut off from every source that could serve it, or just overloaded?
    const worst = buildings.reduce((m, b) => (b.overloadTime > m.overloadTime ? b : m), buildings[0]);
    const reachable = buildings.some(
      (src) => src.isActive && canServe(src, worst, buildings) && findPath(state.grid, src.pos, worst.pos, prevCongestion, 'car') !== null
    );
    outcome = {
      isSuccess: false, reason: 'traffic_paralysis', bottleneckTile: tile, bottleneckWait: highest, elapsed, score, pollution,
      cause: reachable ? 'congested' : 'unconnected', building: worst.name,
    };
  } else if (stage.has_pollution_meter && pollution >= 100) {
    events.push('trafficJam');
    outcome = { isSuccess: false, reason: 'pollution_overflow', bottleneckTile: maxCoord, bottleneckWait: maxWait, elapsed, score, pollution };
  }

  return {
    state: {
      grid: state.grid,
      resources: state.resources,
      buildings,
      vehicles: surviving,
      trafficLights,
      congestion,
      peakBottleneck,
      score,
      elapsed,
      pollution,
      lastWeekCheck,
      nextVehicleSeq,
    },
    events,
    outcome,
  };
}
