// Pure scoring for the SDK result. Plain JS (see result.d.ts) so `node --test` can run it without a build.
// This game has no stars: score = stages cleared, maxScore = all stages.

/**
 * @param {Iterable<string>} clearedIds ids of the stages the student cleared
 * @param {string[]} stageIds ids of every stage of the game
 * @param {number} durationMs
 */
export function computeResult(clearedIds, stageIds, durationMs) {
  const total = stageIds.length;
  const correct = countCleared(clearedIds, stageIds);
  const duration = Number.isFinite(durationMs) ? Math.max(0, Math.min(86400000, Math.round(durationMs))) : 0;
  return { score: correct, maxScore: total, correct, total, durationMs: duration };
}

/** Only ids that belong to the game count; repeated ids count once. */
export function countCleared(clearedIds, stageIds) {
  const cleared = new Set(clearedIds ?? []);
  return stageIds.filter((id) => cleared.has(id)).length;
}

export function allCleared(clearedIds, stageIds) {
  return stageIds.length > 0 && countCleared(clearedIds, stageIds) === stageIds.length;
}
