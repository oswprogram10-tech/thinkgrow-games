import type { Building, GridPosition, StageData, TileType, ToolType, TrafficLightData, Vehicle } from '../types/game';

export interface EngineState {
  grid: TileType[][];
  resources: StageData['initial_resources'];
  buildings: Building[];
  vehicles: Vehicle[];
  trafficLights: Map<string, TrafficLightData>;
  congestion: number[][];
  peakBottleneck: { pos: GridPosition; score: number } | null;
  score: number;
  elapsed: number;
  pollution: number;
  lastWeekCheck: number;
  nextVehicleSeq: number;
}

export type EngineEvent = 'pinPop' | 'warning' | 'siren' | 'delivery' | 'victory' | 'trafficJam' | 'weekly';

export interface StageOutcome {
  isSuccess: boolean;
  reason: 'target_reached' | 'traffic_paralysis' | 'pollution_overflow';
  bottleneckTile: GridPosition | null;
  bottleneckWait: number;
  elapsed: number;
  score: number;
  pollution: number;
  /** traffic_paralysis only: no route from any matching source, or just overloaded */
  cause?: 'unconnected' | 'congested';
  /** traffic_paralysis only: name of the most overloaded building */
  building?: string;
}

export interface StepResult {
  state: EngineState;
  events: EngineEvent[];
  outcome: StageOutcome | null;
}

export interface Board {
  grid: TileType[][];
  resources: StageData['initial_resources'];
  trafficLights: Map<string, TrafficLightData>;
}

export interface ApplyToolResult {
  board: Board;
  changed: boolean;
  sound: 'draw' | 'erase' | null;
}

export function applyTool(board: Board, buildings: Building[], x: number, y: number, tool: ToolType, erase: boolean): ApplyToolResult;
export const MAX_BLOCKED_SEC: number;
export const LAUNCH_SPACING_SEC: number;
export function createStageState(stage: StageData): EngineState;
export function step(state: EngineState, stage: StageData, dt: number, rng?: () => number): StepResult;
export const BUS_CAPACITY: number;
