// Pure scoring helpers for fraction_blitz (no DOM, no SDK), so `node --test` can check them.

export const TOTAL_TIME_SEC = 30; // length of one run
export const ANSWER_DELAY_MS = 550; // after an answer the next question appears 550 ms later
export const BASE_POINTS = 10; // points of a correct answer before the combo bonus
export const COMBO_POINTS = 2; // bonus per combo step
export const MAX_DURATION_MS = 86400000; // the result schema's upper bound for durationMs (24 h)

/** Points of a correct answer when it makes the combo `combo` (1, 2, 3, ...). */
export const gainFor = (combo) => BASE_POINTS + combo * COMBO_POINTS;

/**
 * The most answers one run can hold. Answers are blocked for ANSWER_DELAY_MS after each
 * answer (the buttons are disabled until the next question; a question due during a teacher's
 * pause comes ANSWER_DELAY_MS after the resume), the 30 s count playing time only, and the first question is
 * answerable at t = 0. So answers can happen at t = 0, 550, 1100, ... and only those
 * with t < 30000 ms count: floor(30000 / 550) + 1 = 55.
 */
export const maxAnswers = (seconds = TOTAL_TIME_SEC, delayMs = ANSWER_DELAY_MS) => Math.floor((seconds * 1000 - 1) / delayMs) + 1;

/**
 * Fixed upper bound of the score: 55 correct answers in a row.
 * Sum over combo = 1..55 of (10 + 2 * combo) = 55 * 10 + 2 * (55 * 56 / 2) = 550 + 3080 = 3630.
 * It does not depend on the question bank, so it is the same for every run.
 */
export function maxScore(seconds = TOTAL_TIME_SEC, delayMs = ANSWER_DELAY_MS) {
  const n = maxAnswers(seconds, delayMs);
  let sum = 0;
  for (let combo = 1; combo <= n; combo += 1) sum += gainFor(combo);
  return sum;
}

export const MAX_SCORE = maxScore();

/** The object for sdk.submitResult. The score is clamped into 0..MAX_SCORE and counts into 0..total. */
export function buildResult({ score, correct, total, durationMs }) {
  const t = Math.max(0, Math.floor(total) || 0);
  return {
    score: Math.min(MAX_SCORE, Math.max(0, Math.round(score) || 0)),
    maxScore: MAX_SCORE,
    correct: Math.min(t, Math.max(0, Math.floor(correct) || 0)),
    total: t,
    durationMs: Math.min(MAX_DURATION_MS, Math.max(0, Math.round(durationMs) || 0)),
  };
}
