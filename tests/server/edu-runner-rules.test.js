// tg-edu-runner-3d rules (public/js/game-rules.js) without a server: coins, items, obstacles, hearts and the timing
// edges where the screen and the server see the same moment a frame apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const Rules = createRequire(import.meta.url)(join(ROOT, 'server-games', 'tg-edu-runner-3d', 'public', 'js', 'game-rules.js'));

/** A fixed course: one gate at 65 m and the objects we put on it. */
function setup(objects, rules = {}) {
  const map = { rules: { speed: 'NORMAL', timeLimit: 7, maxLives: 3, ...rules }, questions: [{ correctAnswer: 'O' }, { correctAnswer: 'X' }] };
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
