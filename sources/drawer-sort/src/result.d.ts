export interface GameResult {
  score: number;
  maxScore: number;
  correct: number;
  total: number;
  durationMs: number;
}
export function computeResult(stageProgress: Record<string, number>, stageIds: string[], durationMs: number): GameResult;
export function countCleared(stageProgress: Record<string, number>, stageIds: string[]): number;
export function allCleared(stageProgress: Record<string, number>, stageIds: string[]): boolean;
