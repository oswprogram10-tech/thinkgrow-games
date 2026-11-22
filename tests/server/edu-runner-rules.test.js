// tg-edu-runner-3d rules (public/js/game-rules.js) without a server: coins, items, obstacles, hearts and the timing
// edges where the screen and the server see the same moment a frame apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const Rules = createRequire(import.meta.url)(join(ROOT, 'server-games', 'tg-edu-runner-3d', 'public', 'js', 'game-rules.js'));

/** A fixed course: one gate at 65 m and the objects we put on it. Without the golem unless asked (every hit a heart). */
function setup(objects, rules = {}) {
  const map = { rules: { speed: 'NORMAL', timeLimit: 7, maxLives: 3, chaser: false, ...rules }, questions: [{ correctAnswer: 'O' }, { correctAnswer: 'X' }] };
  const course = { ...Rules.createCourse(map, () => 0.99), objects: objects.map((o, i) => ({ id: `t-${i}`, lane: 0, ...o })) };
  const p = { ...Rules.createProgress(map.rules), startedAt: 1 };
  const at = (timeMs, distance, extra = {}) => ({ timeMs, distance, ...extra });
  const apply = (kind, event) => Rules.applyEvent(map, course, p, kind, event, 1 + event.timeMs);
  return { map, course, p, at, apply };
}

test('rules: a coin pulled by the magnet still counts for MAGNET_GRACE_MS after the magnet ends, not later', () => {
  const { p, at, apply } = setup([{ type: 'item', itemType: 'MAGNET', d: 10 }, { type: 'coin', d: 120 }, { type: 'coin', d: 125 }]);
  assert.equal(apply('interaction', at(1000, 10, { objectId: 't-0' })), null);
  assert.equal(p.magnetUntil, 9000);
  // 0.5 s after the magnet ran out, 10 m short of the coin: the magnet was pulling it
  assert.equal(apply('interaction', at(9000 + Rules.MAGNET_GRACE_MS - 500, 110, { objectId: 't-1' })), null);
  assert.equal(p.coinCount, 1);
  // after the grace the ordinary 2 m rule is back
  assert.match(apply('interaction', at(9000 + Rules.MAGNET_GRACE_MS + 100, 116, { objectId: 't-2' })), /위치/);
  assert.equal(p.coinCount, 1);
});

test('rules: an obstacle hit while still invulnerable does nothing (no refusal, no heart lost) and is used up', () => {
  const { p, at, apply } = setup([{ type: 'obstacle', subType: 'log', d: 30 }, { type: 'obstacle', subType: 'log', d: 40 }]);
  assert.equal(apply('interaction', at(2000, 30, { objectId: 't-0' })), null);
  assert.equal(p.lives, 2);
  assert.equal(p.invUntil, 3300);
  assert.equal(apply('interaction', at(3290, 40, { objectId: 't-1' })), null, 'one frame before the end of the invulnerability');
  assert.equal(p.lives, 2);
  assert.ok(p.consumed.has('t-1'));
});

test('rules: right after a boost the 0.5 s of invulnerability is the server\'s, so a hit there is not refused', () => {
  const { p, at, apply } = setup([{ type: 'item', itemType: 'BOOST', d: 10 }, { type: 'obstacle', subType: 'arch', d: 100 }]);
  assert.equal(apply('interaction', at(1000, 10, { objectId: 't-0' })), null);
  assert.equal(p.invUntil, 6500);
  assert.equal(apply('interaction', at(6480, 100, { objectId: 't-1' })), null);
  assert.equal(p.lives, 3);
});

test('rules: hearts: obstacles and wrong answers take one, 15 coins give one, unlimited hearts never end the run', () => {
  const coins = Array.from({ length: 15 }, (_, i) => ({ type: 'coin', d: 20 + i }));
  const { p, at, apply } = setup([...coins, { type: 'obstacle', subType: 'stones', d: 50 }]);
  coins.forEach((c, i) => assert.equal(apply('interaction', at(2000 + i * 100, c.d, { objectId: `t-${i}` })), null));
  assert.equal(p.lives, 4, '15 coins');
  assert.equal(apply('interaction', at(5000, 50, { objectId: 't-15' })), null);
  assert.equal(p.lives, 3);

  const u = setup([{ type: 'obstacle', subType: 'log', d: 30 }], { maxLives: 0 });
  assert.equal(u.apply('interaction', u.at(2000, 30, { objectId: 't-0' })), null);
  assert.equal(u.p.lives, 0);
  assert.equal(u.p.eliminated, false, 'unlimited hearts');
});

test('rules: what a screen is told: no answers before a gate, the wrong side while a hint is active, all answers at the end', () => {
  const { map, p, at, apply } = setup([{ type: 'item', itemType: 'HINT', d: 10 }]);
  map.questions.forEach((q, i) => Object.assign(q, { id: `q${i}`, order: i + 1, statement: `문항 ${i + 1}`, explanation: i ? '' : '해설' }));
  assert.deepEqual(Rules.hideAnswers(map.questions), [{ id: 'q0', order: 1, statement: '문항 1' }, { id: 'q1', order: 2, statement: '문항 2' }]);
  assert.equal(Rules.progressFor(map, p).hintWrong, null);
  assert.equal(apply('interaction', at(1000, 10, { objectId: 't-0' })), null);
  assert.equal(Rules.progressFor(map, p).hintWrong, 'X', 'question 1 is O: X is the side to avoid');
  assert.equal(Rules.progressFor(map, p).review, null);
  assert.deepEqual(Rules.revealFor(map, 0), { correctAnswer: 'O', explanation: '해설' });
  p.endReason = 'eliminated';
  assert.equal(Rules.progressFor(map, p).review, null, 'out early while the others still run: not the answers ahead');
  assert.deepEqual(Rules.progressFor(map, p, true).review, [{ correctAnswer: 'O', explanation: '해설' }, { correctAnswer: 'X', explanation: '' }], 'when the lesson is over');
});

test('rules: without a magnet the coin radius is 2 m from the very start (the grace is only after a magnet)', () => {
  const { at, apply } = setup([{ type: 'coin', d: 30 }]);
  assert.match(apply('interaction', at(500, 15, { objectId: 't-0' })), /위치/);
  assert.equal(apply('interaction', at(2600, 29, { objectId: 't-0' })), null);
});

test('rules: "keep going": no hearts left is not the end; answers still count, the score and hearts stop', () => {
  const run = (keepGoing) => {
    const t = setup([{ type: 'obstacle', subType: 'log', d: 30 }, { type: 'coin', d: 40 }], { maxLives: 1, keepGoing });
    assert.equal(t.apply('interaction', t.at(2000, 30, { objectId: 't-0' })), null);
    return t;
  };
  const out = run(true);
  assert.deepEqual([out.p.lives, out.p.out, out.p.eliminated, out.p.endReason], [0, true, false, null]);
  assert.equal(out.apply('interaction', out.at(3500, 40, { objectId: 't-1' })), null);
  assert.deepEqual([out.p.coinCount, out.p.score], [1, 0], 'a coin is counted, but no points');
  const gate = out.course.gateDist[0];
  assert.equal(out.apply('gate', out.at(6000, gate, { qIndex: 0, choice: 'O' })), null);
  assert.deepEqual([out.p.answers[0].isCorrect, out.p.score, out.p.lives], [true, 0, 0], 'the right answer is recorded; no score, no heart below 0');
  assert.equal(Rules.snapshot(out.p).out, true);

  const ended = run(false);
  assert.deepEqual([ended.p.eliminated, ended.p.endReason, ended.p.out], [true, 'eliminated', false], 'without the rule it is the end, as before');
});

test('rules: a seed gives the same course every time (server and screen), another seed another course', () => {
  const map = { rules: { speed: 'FAST', timeLimit: 9 }, questions: Array.from({ length: 12 }, () => ({})) };
  const a = JSON.stringify(Rules.courseFor(map, 12345));
  assert.equal(JSON.stringify(Rules.courseFor(map, 12345)), a);
  assert.notEqual(JSON.stringify(Rules.courseFor(map, 54321)), a);
  assert.ok(Rules.courseFor(map, 1).objects.length > 50);
});

test('rules: an event answer leaves out the used-up list (it only grows); a resume carries it', () => {
  const { map, p, at, apply } = setup([{ type: 'coin', d: 30 }]);
  map.questions.forEach((q, i) => Object.assign(q, { statement: `문항 ${i + 1}` }));
  assert.equal(apply('interaction', at(2600, 30, { objectId: 't-0' })), null);
  assert.equal(Rules.progressFor(map, p, false, false).consumed, undefined);
  assert.deepEqual(Rules.progressFor(map, p).consumed, ['t-0']);
});

test('rules: with the golem a hit or a wrong answer is a stumble; another one within STUMBLE_MS is caught (a heart), then it starts over', () => {
  const objs = [10, 20, 30, 40, 50].map((d) => ({ type: 'obstacle', subType: 'log', d }));
  const { course, p, at, apply } = setup(objs, { chaser: true });
  const hit = (i, t) => assert.equal(apply('interaction', at(t, objs[i].d, { objectId: `t-${i}` })), null);
  hit(0, 2500);
  assert.deepEqual([p.lives, p.caught, p.stumbleUntil], [3, 0, 2500 + Rules.STUMBLE_MS], 'the first hit: a stumble, no heart');
  assert.equal(Rules.snapshot(p).stumble, Rules.STUMBLE_MS / 1000);
  hit(1, 5000);
  assert.deepEqual([p.lives, p.caught, p.stumbleUntil], [2, 1, 0], 'again while stumbling: caught');
  hit(2, 9000);
  assert.deepEqual([p.lives, p.caught], [2, 1], 'after a catch the next hit is a stumble again');
  hit(3, 9000 + Rules.STUMBLE_MS + 500);
  assert.deepEqual([p.lives, p.caught], [2, 1], 'the stumble was over: a new stumble');
  // a wrong answer counts the same way (here while still stumbling: caught)
  assert.equal(apply('gate', at(9000 + Rules.STUMBLE_MS + 1600, course.gateDist[0], { qIndex: 0, choice: 'X' })), null);
  assert.deepEqual([p.answers[0].isCorrect, p.lives, p.caught, p.combo], [false, 1, 2, 0]);

  // unlimited hearts: caught takes nothing and never ends the run
  const u = setup(objs, { chaser: true, maxLives: 0 });
  u.apply('interaction', u.at(2500, 10, { objectId: 't-0' }));
  u.apply('interaction', u.at(5000, 20, { objectId: 't-1' }));
  assert.deepEqual([u.p.lives, u.p.caught, u.p.eliminated], [0, 1, false]);
});

test('rules: corners lie only between two questions, clear of the junctions; objects there are taken away; a seed keeps its objects', () => {
  const map = { rules: { speed: 'NORMAL', timeLimit: 20 }, questions: Array.from({ length: 6 }, () => ({})) };
  for (const seed of [1, 2, 3, 12345]) {
    const c = Rules.courseFor(map, seed);
    const turns = c.objects.filter((o) => o.type === 'turn');
    assert.ok(turns.length >= 5, `seed ${seed}: a corner or more between each two questions`);
    for (const t of turns) {
      assert.ok([-1, 1].includes(t.dir));
      assert.ok(c.gateDist.every((g) => t.d < g - 47 || t.d > g + 33), `seed ${seed}: corner ${t.d} clear of the junctions`);
      assert.ok(t.d < c.finishDist - 47 && t.d > 33);
      assert.ok(c.objects.every((o) => o === t || o.d <= t.d - 16 || o.d >= t.d + 14), `seed ${seed}: nothing at corner ${t.d}`);
    }
    assert.deepEqual(c.objects.map((o) => o.d), [...c.objects.map((o) => o.d)].sort((a, b) => a - b), 'in order of distance');
    // two corners with no question between them turn opposite ways (the path does not come round onto itself)
    turns.forEach((t, i) => { const u = turns[i + 1]; if (u && !c.gateDist.some((g) => g > t.d && g < u.d)) assert.equal(u.dir, -t.dir); });
    // the corners are drawn after the objects: the objects keep the ids (and places) they were made with, in order
    const n = c.objects.filter((o) => o.id.startsWith('track-')).map((o) => Number(o.id.replace('track-', '')));
    assert.ok(n.every((x, i) => i === 0 || x > n[i - 1]));
  }
  assert.equal(Rules.courseFor({ rules: map.rules, questions: [{}] }, 1).objects.some((o) => o.type === 'turn'), false, 'one question: no corner');
});

test('rules: a corner not taken is a hit (a stumble with the golem, a heart without); not twice; not while invulnerable', () => {
  const { p, at, apply } = setup([{ type: 'turn', d: 30, dir: 1 }, { type: 'turn', d: 40, dir: -1 }], { chaser: false });
  assert.equal(apply('interaction', at(2500, 30, { objectId: 't-0' })), null);
  assert.equal(p.lives, 2);
  assert.match(apply('interaction', at(2600, 31, { objectId: 't-0' })), /이미/);
  assert.equal(apply('interaction', at(3000, 40, { objectId: 't-1' })), null, 'still invulnerable: nothing');
  assert.equal(p.lives, 2);
  const g = setup([{ type: 'turn', d: 30, dir: 1 }], { chaser: true });
  g.apply('interaction', g.at(2500, 30, { objectId: 't-0' }));
  assert.deepEqual([g.p.lives, g.p.stumbleUntil > 0], [3, true]);
});

test('rules: gaps are clear of the corners, the junctions and the start; objects there are taken away; falling in is a hit', () => {
  const map = { rules: { speed: 'NORMAL', timeLimit: 10 }, questions: Array.from({ length: 6 }, () => ({})) };
  let total = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const c = Rules.courseFor(map, seed);
    const turns = c.objects.filter((o) => o.type === 'turn');
    const gaps = c.objects.filter((o) => o.type === 'gap');
    total += gaps.length;
    for (const g of gaps) {
      assert.equal(g.len, Rules.GAP_LEN);
      assert.ok(turns.every((t) => Math.abs(t.d - g.d) >= 22), `seed ${seed}: gap ${g.d} clear of the corners`);
      assert.ok(c.gateDist.every((q) => g.d < q - 39 || g.d > q + 23), `seed ${seed}: gap ${g.d} clear of the junctions`);
      assert.ok(g.d >= 30 && g.d < c.finishDist - 39);
      assert.ok(c.objects.every((o) => o === g || o.d <= g.d - 12 || o.d >= g.d + 10), `seed ${seed}: nothing at gap ${g.d}`);
    }
  }
  assert.ok(total >= 5, 'gaps are there');
  // turned off: no gap, and the rest of the course (corners, objects) is the same as with them
  const off = { rules: { ...map.rules, gaps: false }, questions: map.questions };
  for (const seed of [1, 2, 3]) {
    const withGaps = Rules.courseFor(map, seed);
    const without = Rules.courseFor(off, seed);
    assert.equal(without.objects.some((o) => o.type === 'gap'), false);
    assert.deepEqual(without.objects.filter((o) => o.type === 'turn'), withGaps.objects.filter((o) => o.type === 'turn'), 'the same corners');
    const ids = new Set(without.objects.map((o) => o.id));
    assert.ok(withGaps.objects.every((o) => o.type === 'gap' || ids.has(o.id)), 'the same objects (less those at the gaps)');
  }
  const { p, at, apply } = setup([{ type: 'gap', d: 30, len: 3 }]);
  assert.equal(apply('interaction', at(2500, 29.6, { objectId: 't-0' })), null);
  assert.equal(p.lives, 2, 'without the golem: a heart');
});
