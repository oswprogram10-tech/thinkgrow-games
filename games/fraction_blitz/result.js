// Pure scoring helpers for fraction_blitz (no DOM, no SDK), so `node --test` can check them.
//
// Rules of one run (all times are play time: a teacher pause does not count):
// - The run lasts `seconds` (30 by default; a teacher may choose 20..120).
// - A new question shows its choices locked for THINK_MS, then they can be pressed.
// - After a right answer the next question comes RIGHT_DELAY_MS later; after a wrong one
//   WRONG_DELAY_MS later, while the right choice and the working are shown. Losing that time
//   is the cost of a guess, so pressing at random scores less than solving.
// - A right answer that makes the combo `c` (1, 2, 3, ...) earns 10 + 2 * min(c, 5) points.
//
// For a server-side plausibility check (the score is computed in the browser): with c right
// answers, 12 * c <= score <= the sum of gainFor(1..c), and total <= maxAnswers(seconds).

export const TOTAL_TIME_SEC = 30; // default length of one run
export const MIN_SECONDS = 20;
export const MAX_SECONDS = 120;
export const THINK_MS = 800; // choices stay locked this long after a question appears
export const RIGHT_DELAY_MS = 550; // right answer → next question
export const WRONG_DELAY_MS = 1800; // wrong answer → next question (the working is on screen)
export const BASE_POINTS = 10;
export const COMBO_POINTS = 2;
export const COMBO_CAP = 5; // the combo bonus stops growing here

/** Points of a right answer when it makes the combo `combo` (1, 2, 3, ...). */
export const gainFor = (combo) => BASE_POINTS + Math.min(combo, COMBO_CAP) * COMBO_POINTS;

/** Length of a run in seconds: a whole number in MIN_SECONDS..MAX_SECONDS, else the default. */
export function runSeconds(value) {
  return Number.isInteger(value) && value >= MIN_SECONDS && value <= MAX_SECONDS ? value : TOTAL_TIME_SEC;
}

/**
 * The most answers one run can hold. The first answer can come at THINK_MS; the fastest
 * cycle after that is a right answer: RIGHT_DELAY_MS until the next question plus THINK_MS.
 * Only answers before the end (t < seconds * 1000) count.
 * 30 s: floor((30000 - 1 - 800) / 1350) + 1 = 22.
 */
export function maxAnswers(seconds = TOTAL_TIME_SEC) {
  const last = seconds * 1000 - 1 - THINK_MS;
  return last < 0 ? 0 : Math.floor(last / (RIGHT_DELAY_MS + THINK_MS)) + 1;
}

/**
 * Upper bound of the score: every possible answer right, in one combo.
 * 30 s: 12 + 14 + 16 + 18 + 20 + 17 * 20 = 420.
 */
export function maxScore(seconds = TOTAL_TIME_SEC) {
  let sum = 0;
  for (let combo = 1; combo <= maxAnswers(seconds); combo += 1) sum += gainFor(combo);
  return sum;
}

export const MAX_SCORE = maxScore();

/**
 * The object for sdk.submitResult. The score is clamped into 0..maxScore and counts into 0..total.
 * durationMs is play time (pauses left out).
 */
export function buildResult({ score, correct, total, durationMs, seconds = TOTAL_TIME_SEC }) {
  const max = maxScore(runSeconds(seconds));
  const t = Math.max(0, Math.floor(total) || 0);
  return {
    score: Math.min(max, Math.max(0, Math.round(score) || 0)),
    maxScore: max,
    correct: Math.min(t, Math.max(0, Math.floor(correct) || 0)),
    total: t,
    durationMs: Math.max(0, Math.round(durationMs) || 0),
  };
}
