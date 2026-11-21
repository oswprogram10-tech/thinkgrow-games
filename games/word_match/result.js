// Pure scoring helpers for word_match (no DOM, no SDK), so `node --test` can check them.
//
// Score: 25 points per matched pair, minus 10 for every wrong try, never below 0.
// maxScore = 25 x pairs (6 pairs by default = 150). correct = matched pairs, total = pairs.

export const PAIR_POINTS = 25; // points per matched pair
export const MISS_PENALTY = 10; // points taken off for every wrong try
export const MAX_DURATION_MS = 86400000; // the result schema's upper bound for durationMs (24 h)

const count = (n) => Math.max(0, Math.floor(n) || 0);

/** The score when `pairCount` pairs are matched in total, with no wrong try: 25 points each. */
export const maxScore = (pairCount) => PAIR_POINTS * count(pairCount);

/** The score for `matched` pairs and `mistakes` wrong tries: 25 each, minus 10 per mistake, at least 0. */
export const scoreOf = (matched, mistakes) => Math.max(0, PAIR_POINTS * count(matched) - MISS_PENALTY * count(mistakes));

/** The object for sdk.submitResult. `matched` is clamped into 0..pairCount, durationMs into 0..24 h. */
export function buildResult({ matched, mistakes = 0, pairCount, durationMs }) {
  const total = count(pairCount);
  const correct = Math.min(total, count(matched));
  return {
    score: scoreOf(correct, mistakes),
    maxScore: maxScore(total),
    correct,
    total,
    durationMs: Math.min(MAX_DURATION_MS, Math.max(0, Math.round(durationMs) || 0)),
  };
}
