// Fractions and question making for fraction_blitz (no DOM, no SDK), so `node --test` can check them.
// A fraction is { n, d } with integers n >= 0, d >= 1. A whole number k is { n: k, d: 1 }.

export const gcd = (a, b) => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
};

/** The fraction n/d in lowest terms. */
export function frac(n, d = 1) {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new RangeError(`not a fraction: ${n}/${d}`);
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  return { n: (sign * n) / g, d: (sign * d) / g };
}

export const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
export const sameValue = (a, b) => a.n * b.d === b.n * a.d;
export const isLowest = (f) => f.d >= 1 && gcd(f.n, f.d) === 1;
export const keyOf = (f) => `${f.n}/${f.d}`;

/** How a fraction is written in the textbook: a whole number, a proper fraction, or a mixed number (대분수). */
export function parts(f) {
  const { n, d } = frac(f.n, f.d);
  if (d === 1) return { whole: n, n: 0, d: 1 };
  const whole = Math.floor(n / d);
  return { whole, n: n - whole * d, d };
}

/** Korean reading for screen readers: "3분의 2", "1과 2분의 1", "2". */
export function speak(f) {
  const p = parts(f);
  if (p.n === 0) return String(p.whole);
  const proper = `${p.d}분의 ${p.n}`;
  return p.whole ? `${p.whole}과 ${proper}` : proper;
}

/** Plain text form for short messages: "1/2", "1 1/2", "2". */
export function text(f) {
  const p = parts(f);
  if (p.n === 0) return String(p.whole);
  return p.whole ? `${p.whole} ${p.n}/${p.d}` : `${p.n}/${p.d}`;
}

/** Fisher–Yates shuffle into a new array. Every order is equally likely. */
export function shuffle(items, rng = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

/** Levels a teacher can choose (config.level). 2 is the default. */
export const LEVELS = Object.freeze({
  1: '단위분수 × 단위분수',
  2: '진분수 × 진분수',
  3: '자연수 × 진분수',
});
export const DEFAULT_LEVEL = 2;

function operands(level, rng) {
  if (level === 1) return [frac(1, int(rng, 2, 9)), frac(1, int(rng, 2, 9))];
  if (level === 3) {
    const b = int(rng, 2, 9);
    const p = frac(int(rng, 1, b - 1), b);
    const k = frac(int(rng, 2, 9));
    return rng() < 0.5 ? [k, p] : [p, k];
  }
  for (;;) {
    const b = int(rng, 2, 9);
    const d = int(rng, 2, 9);
    const pair = [frac(int(rng, 1, b - 1), b), frac(int(rng, 1, d - 1), d)];
    if (pair[0].n > 1 || pair[1].n > 1) return pair; // level 1 is the unit × unit case
  }
}

/** Wrong answers children typically give for a × c (each reduced; filtered later). */
function misconceptions(x, y) {
  const out = [
    [x.n + y.n, x.d + y.d], // adds tops and bottoms
    [x.n * y.n, x.d + y.d], // multiplies tops, adds bottoms
    [x.n + y.n, x.d * y.d], // adds tops, multiplies bottoms
    [x.n * y.d, x.d * y.n], // multiplies crosswise (as in division)
    [x.n * y.d + y.n * x.d, x.d * y.d], // adds the fractions
  ];
  if (x.d === 1 || y.d === 1) {
    const [k, f] = x.d === 1 ? [x.n, y] : [y.n, x];
    out.push([f.n, f.d * k]); // multiplies the bottom by the whole number
    out.push([f.n + k, f.d]); // adds the whole number to the top
    out.push([f.n, f.d]); // forgets the whole number
  }
  // Cancels only the top: e.g. 2/3 × 3/4 = 6/12 → "1/12" (6 ÷ 6 but 12 kept)
  const g = gcd(x.n * y.n, x.d * y.d);
  if (g > 1) out.push([(x.n * y.n) / g, x.d * y.d]);
  return out.filter(([n, d]) => n > 0 && d > 0).map(([n, d]) => frac(n, d));
}

/**
 * One question: left × right, its answer in lowest terms and four choices in random order.
 * The choices have four different values and exactly one of them equals the answer.
 * `avoid` is the key of the previous question, which is not asked twice in a row.
 */
export function makeQuestion(level = DEFAULT_LEVEL, rng = Math.random, avoid = null) {
  const lv = LEVELS[level] ? level : DEFAULT_LEVEL;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const [left, right] = operands(lv, rng);
    const key = `${keyOf(left)}x${keyOf(right)}`;
    if (key === avoid) continue;
    const answer = mul(left, right);
    const wrong = [];
    const take = (f) => {
      if (wrong.length < 3 && f.n > 0 && f.d <= 99 && !sameValue(f, answer) && !wrong.some((w) => sameValue(w, f))) wrong.push(f);
    };
    shuffle(misconceptions(left, right), rng).forEach(take);
    // Near values when misconceptions run out: answer ± k / (denominator)
    for (let k = 1; wrong.length < 3 && k < 20; k += 1) {
      take(frac(answer.n * 1 + k, answer.d));
      if (answer.n - k > 0) take(frac(answer.n - k, answer.d));
      take(frac(answer.n, answer.d + k));
    }
    if (wrong.length < 3) continue;
    return { key, left, right, answer, choices: shuffle([answer, ...wrong], rng) };
  }
  throw new Error('could not make a question');
}

/** Short working for the answer, shown after a wrong choice: "분자 2×3=6, 분모 3×4=12 → 6/12 = 1/2". */
export function explain(left, right) {
  const answer = mul(left, right);
  const [k, f] = left.d === 1 ? [left.n, right] : right.d === 1 ? [right.n, left] : [null, null];
  const raw = k === null ? { n: left.n * right.n, d: left.d * right.d } : { n: k * f.n, d: f.d };
  const steps = k === null
    ? `분자 ${left.n}×${right.n}=${raw.n}, 분모 ${left.d}×${right.d}=${raw.d}`
    : `${k}×${f.n}=${raw.n}, 분모 ${f.d} 그대로`;
  const rawText = `${raw.n}/${raw.d}`;
  const final = text(answer);
  return final === rawText ? `${steps} → ${rawText}` : `${steps} → ${rawText} = ${final}`;
}
