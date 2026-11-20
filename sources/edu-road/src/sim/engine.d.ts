import type { Building, GridPosition, StageData, TileType, TrafficLightData, Vehicle } from '../types/game';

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
}

export interface StepResult {
  state: EngineState;
  events: EngineEvent[];
  outcome: StageOutcome | null;
}

export const MAX_BLOCKED_SEC: number;
export const LAUNCH_SPACING_SEC: number;
export function createStageState(stage: StageData): EngineState;
export function step(state: EngineState, stage: StageData, dt: number, rng?: () => number): StepResult;
