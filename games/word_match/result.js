// Pure scoring helpers for word_match (no DOM, no SDK), so `node --test` can check them.

export const PAIR_POINTS = 25; // points per matched pair

/** The score when `pairCount` pairs are matched in total: 25 points each. */
export const maxScore = (pairCount) => PAIR_POINTS * pairCount;

/** The object for sdk.submitResult. `matched` is clamped into 0..pairCount. */
export function buildResult({ matched, pairCount, durationMs }) {
  const total = Math.max(0, Math.floor(pairCount) || 0);
  const correct = Math.min(total, Math.max(0, Math.floor(matched) || 0));
  return {
    score: PAIR_POINTS * correct,
    maxScore: maxScore(total),
    correct,
    total,
    durationMs: Math.max(0, Math.round(durationMs) || 0),
  };
}
