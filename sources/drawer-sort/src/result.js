// Pure scoring for the SDK result. Plain JS (see result.d.ts) so `node --test` can run it without a build.

/** Stars are 0, 1 or 2 per stage; anything else is clamped. */
function starsOf(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(2, Math.floor(n)));
}

/**
 * @param {Record<string, number>} stageProgress stage_id -> stars
 * @param {string[]} stageIds ids of every stage of the game (custom stages are not part of the result)
 * @param {number} durationMs
 */
export function computeResult(stageProgress, stageIds, durationMs) {
  const total = stageIds.length;
  let score = 0;
  let correct = 0;
  for (const id of stageIds) {
    const stars = starsOf(stageProgress?.[id]);
    score += stars;
    if (stars > 0) correct += 1;
  }
  const duration = Number.isFinite(durationMs) ? Math.max(0, Math.min(86400000, Math.round(durationMs))) : 0;
  return { score, maxScore: 2 * total, correct, total, durationMs: duration };
}

export function countCleared(stageProgress, stageIds) {
  return stageIds.filter((id) => starsOf(stageProgress?.[id]) > 0).length;
}

export function allCleared(stageProgress, stageIds) {
  return stageIds.length > 0 && countCleared(stageProgress, stageIds) === stageIds.length;
}
