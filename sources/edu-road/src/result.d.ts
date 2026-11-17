export interface GameResult {
  score: number;
  maxScore: number;
  correct: number;
  total: number;
  durationMs: number;
}
export function computeResult(clearedIds: Iterable<string>, stageIds: string[], durationMs: number): GameResult;
export function countCleared(clearedIds: Iterable<string>, stageIds: string[]): number;
export function allCleared(clearedIds: Iterable<string>, stageIds: string[]): boolean;
