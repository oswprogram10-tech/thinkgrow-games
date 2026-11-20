// A* road pathfinding. Plain JS (see pathfinding.d.ts) so `node --test` can run it without a build.

/** @typedef {import('../types/game').GridPosition} GridPosition */
/** @typedef {import('../types/game').TileType} TileType */
/** @typedef {{x:number,y:number,g:number,h:number,f:number,parent:Node|null}} Node */

/** @param {GridPosition} a @param {GridPosition} b */
export function heuristic(a, b) {
  // Manhattan distance
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

/**
 * Bus lanes are bus-only; every other vehicle type treats them as blocked.
 * @param {TileType[][]} grid @param {GridPosition} pos @param {GridPosition} targetPos @param {GridPosition} originPos
 * @param {string} [vehicleType]
 */
export function isPassable(grid, pos, targetPos, originPos, vehicleType = 'car') {
  const [x, y] = pos;
  const width = grid.length;
  const height = grid[0]?.length || 0;

  if (x < 0 || x >= width || y < 0 || y >= height) return false;

  // Origin or destination building tiles are passable for that specific trip
  if ((x === targetPos[0] && y === targetPos[1]) || (x === originPos[0] && y === originPos[1])) {
    return true;
  }

  const tile = grid[x][y];
  if (tile === 'road' || tile === 'bridge' || tile === 'tunnel' || tile === 'roundabout') {
    return true;
  }

  if (tile === 'bus_lane') {
    return vehicleType === 'bus'; // bus-only lane
  }

  return false;
}

/**
 * @param {TileType[][]} grid
 * @param {GridPosition} start
 * @param {GridPosition} goal
 * @param {number[][]} congestionMap
 * @param {string} [vehicleType]
 * @returns {GridPosition[] | null}
 */
export function findPath(grid, start, goal, congestionMap, vehicleType = 'car') {
  const width = grid.length;
  if (width === 0) return null;

  /** @type {Node[]} */
  const openList = [];
  const closedSet = new Set();

  /** @type {Node} */
  const startNode = {
    x: start[0],
    y: start[1],
    g: 0,
    h: heuristic(start, goal),
    f: heuristic(start, goal),
    parent: null,
  };

  openList.push(startNode);

  const key = (/** @type {number} */ x, /** @type {number} */ y) => `${x},${y}`;

  const directions = [
    [0, -1], // Up
    [1, 0],  // Right
    [0, 1],  // Down
    [-1, 0], // Left
  ];

  while (openList.length > 0) {
    // Find node with lowest f
    let lowestIdx = 0;
    for (let i = 1; i < openList.length; i++) {
      if (openList[i].f < openList[lowestIdx].f) {
        lowestIdx = i;
      }
    }

    const current = openList.splice(lowestIdx, 1)[0];
    const currentKey = key(current.x, current.y);

    if (current.x === goal[0] && current.y === goal[1]) {
      // Reconstruct path
      /** @type {GridPosition[]} */
      const path = [];
      /** @type {Node | null} */
      let curr = current;
      while (curr !== null) {
        path.unshift([curr.x, curr.y]);
        curr = curr.parent;
      }
      return path;
    }

    closedSet.add(currentKey);

    for (const [dx, dy] of directions) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      const neighborKey = key(nx, ny);

      if (closedSet.has(neighborKey)) continue;

      if (!isPassable(grid, [nx, ny], goal, start, vehicleType)) {
        continue;
      }

      // Cost calculation
      let stepCost = 1.0;
      const tile = grid[nx]?.[ny] || 'empty';

      // Congestion penalty
      const congestion = (congestionMap[nx]?.[ny] || 0);
      if (vehicleType === 'bus' && tile === 'bus_lane') {
        stepCost = 0.5; // Bus lane bonus for buses!
      } else {
        stepCost += congestion * 0.35; // Congestion penalty
      }

      // A roundabout costs like a road: its benefit (no stopping at the junction) happens in the
      // simulation, not as a routing discount toward a tile that is driven at 0.8x speed.

      const g = current.g + stepCost;
      const h = heuristic([nx, ny], goal);
      const f = g + h;

      const existingOpen = openList.find(n => n.x === nx && n.y === ny);
      if (existingOpen) {
        if (g < existingOpen.g) {
          existingOpen.g = g;
          existingOpen.f = f;
          existingOpen.parent = current;
        }
      } else {
        openList.push({
          x: nx,
          y: ny,
          g,
          h,
          f,
          parent: current,
        });
      }
    }
  }

  return null; // No path found
}
