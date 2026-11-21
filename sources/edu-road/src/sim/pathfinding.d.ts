import type { GridPosition, TileType } from '../types/game';

export function heuristic(a: GridPosition, b: GridPosition): number;
export function isPassable(grid: TileType[][], pos: GridPosition, targetPos: GridPosition, originPos: GridPosition, vehicleType?: string): boolean;
export function findPath(
  grid: TileType[][],
  start: GridPosition,
  goal: GridPosition,
  congestionMap: number[][],
  vehicleType?: string
): GridPosition[] | null;
