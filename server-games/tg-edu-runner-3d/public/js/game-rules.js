// Shared course and scoring rules. The server owns the official player state.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EduRules = factory();
})(globalThis, function () {
  const SPEED = { SLOW: 9, NORMAL: 12, FAST: 15 };
  const COUNTDOWN_MS = 2650; // the screen counts 3, 2, 1 (one beat each) and shows RUN! for COUNTDOWN_LAST_MS
  const COUNTDOWN_LAST_MS = 400;
  // A coin that the magnet was pulling when it ran out is still counted for this long (the screen and the server
  // measure time a frame apart; without it the last pulled coins were refused and the run stopped).
  const MAGNET_GRACE_MS = 1000;
  // The chaser (rules.chaser, on unless the teacher turns it off): a hit or a wrong answer makes the runner stumble and
  // the golem close in; another one before STUMBLE_MS is over and it catches up (one heart). Without it every hit is a heart.
  const STUMBLE_MS = 4000;
  // Corners stay this far after a question junction (or the start) and before the next one (or the finish).
  const TURN_AFTER = 34;
  const TURN_BEFORE = 48;
  // Gaps in the road (to jump over; falling in is a hit): this long, clear of the turns and the question junctions.
  const GAP_LEN = 3;
  function createCourse(map, random = Math.random) {
    const base = SPEED[map.rules.speed] || 12;
    const gap = map.rules.timeLimit * base * 1.4 + 38;
    const gateDist = map.questions.map((_, i) => 65 + i * gap);
    const finishDist = gateDist[gateDist.length - 1] + 50;
    const objects = [];
    const add = x => objects.push({ id: 'track-' + objects.length, ...x });
    for (let d = 28; d < finishDist - 25;) {
      const at = d;
      d += 12 + random() * 10;
      if (gateDist.some(g => at > g - 32 && at < g + 16)) continue;
      const lane = random() < 0.5 ? -1 : 1; // two lanes, left and right (one draw, as before: the rest of the course is the same)
      const roll = random();
      if (roll < 0.15) add({ type: 'item', d: at, lane, itemType: ['SHIELD', 'MAGNET', 'HINT', 'BOOST'][Math.floor(random() * 4)] });
      else if (roll < 0.60) {
        const low = random() < 0.52;
        add({ type: 'obstacle', d: at, lane, subType: low ? (random() < 0.5 ? 'log' : 'stones') : 'arch' });
      } else for (let i = 0; i < 4; i++) add({ type: 'coin', d: at + i * 2.2, lane });
    }
    // Corners: the path turns left or right and the student turns with it (a missed corner is a hit, like an obstacle).
    // Only between two questions, clear of the question junctions (turning there is the answer), the start and the
    // finish. Made after the objects so a seed keeps the objects it had; the objects at a corner are taken away.
    const anchors = [0, ...gateDist, finishDist];
    const turns = [];
    for (let i = 0; i + 1 < anchors.length; i++) {
      const from = anchors[i] + TURN_AFTER, to = anchors[i + 1] - TURN_BEFORE;
      if (to < from) continue;
      const n = Math.max(1, Math.floor((to - from) / 75)); // about one every 75-150 m, at least 37 m apart
      // zig-zag inside one stretch between questions: the path never comes round onto itself
      const first = random() < 0.5 ? -1 : 1;
      for (let k = 0; k < n; k++) turns.push({ d: Math.round(from + (to - from) * (k + 0.25 + random() * 0.5) / n), dir: k % 2 ? -first : first });
    }
    // Gaps: drawn after the corners (a seed still keeps its objects); d is the middle of the gap.
    const gaps = [];
    if (map.rules.gaps !== false) for (let i = 0; i + 1 < anchors.length; i++) { // a teacher can leave them out
      const to = anchors[i + 1] - 40;
      for (let d = anchors[i] + (i === 0 ? 30 : 24) + random() * 14; d < to; d += 38 + random() * 34) {
        if (random() < 0.75 && !turns.some(t => Math.abs(t.d - d) < 22)) gaps.push(Math.round(d));
      }
    }
    const kept = objects.filter(o => !turns.some(t => o.d > t.d - 16 && o.d < t.d + 14) && !gaps.some(g => o.d > g - 12 && o.d < g + 10));
    turns.forEach((t, k) => kept.push({ id: 'turn-' + k, type: 'turn', d: t.d, lane: 0, dir: t.dir }));
    gaps.forEach((d, k) => kept.push({ id: 'gap-' + k, type: 'gap', d, lane: 0, len: GAP_LEN }));
    kept.sort((a, b) => a.d - b.d);
    return { base, gateDist, finishDist, objects: kept };
  }
  /** A seeded random number generator (mulberry32): the same seed gives the same course on the server and the screen. */
  function seededRandom(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** The course of a lesson from its seed: only the seed is sent and saved, not thousands of objects. */
  function courseFor(map, seed) {
    return createCourse(map, seededRandom(seed));
  }
  // Objects by id (an event names one; the course can hold thousands): built once per course.
  const objectIndex = new WeakMap();
  function objectById(course, id) {
    let byId = objectIndex.get(course);
    if (!byId) objectIndex.set(course, byId = new Map(course.objects.map(o => [o.id, o])));
    return byId.get(id);
  }
  function createProgress(rules) {
    return { qIndex: 0, lives: rules.maxLives, score: 0, combo: 0, answers: [], coinCount: 0,
      shield: false, hintActive: false, boostUntil: 0, magnetUntil: 0, invUntil: 0, stumbleUntil: 0, caught: 0,
      timeMs: 0, distance: 0, consumed: new Set(), finished: false, eliminated: false, endReason: null,
      out: false }; // out: no hearts left under the "keep going" rule (still answering, the score stays)
  }
  /** withConsumed: the used-up objects (a growing list) only when a screen resumes a run, not with every event. */
  function snapshot(p, withConsumed = true) {
    return { qIndex: p.qIndex, lives: p.lives, score: p.score, combo: p.combo, answers: p.answers,
      coinCount: p.coinCount, shield: p.shield, hintActive: p.hintActive, timeMs: p.timeMs, distance: p.distance,
      boostTimer: Math.max(0, p.boostUntil - p.timeMs) / 1000,
      magnetTimer: Math.max(0, p.magnetUntil - p.timeMs) / 1000,
      inv: Math.max(0, p.invUntil - p.timeMs) / 1000,
      stumble: Math.max(0, p.stumbleUntil - p.timeMs) / 1000, caught: p.caught,
      finished: p.finished, eliminated: p.eliminated, endReason: p.endReason, out: !!p.out,
      consumed: withConsumed ? [...p.consumed] : undefined };
  }
  /** What a question looks like before it is answered: no answer, no explanation (they come with revealFor). */
  function hideAnswers(questions) {
    return questions.map(q => ({ id: q.id, order: q.order, statement: q.statement }));
  }
  /** The answer of one question, told after its gate is passed. */
  function revealFor(map, i) {
    const q = map.questions[i];
    return q ? { correctAnswer: q.correctAnswer, explanation: q.explanation || '' } : null;
  }
  /**
   * The progress a screen is told: the snapshot, the wrong side of the next gate while a hint is active,
   * and every answer once this run has ended (for the result screen).
   */
  function progressFor(map, p, lessonOver = false, withConsumed = true) {
    const out = snapshot(p, withConsumed);
    const q = map.questions[p.qIndex];
    out.hintWrong = p.hintActive && q ? (q.correctAnswer === 'O' ? 'X' : 'O') : null;
    // every answer only when the whole lesson is over: a student who finished or dropped out early must not be
    // able to pass the answers of questions not yet reached to the others still running
    out.review = lessonOver ? map.questions.map((_, i) => revealFor(map, i)) : null;
    return out;
  }
  function movementError(course, p, event, now) {
    const { timeMs, distance } = event;
    if (!Number.isFinite(timeMs) || !Number.isFinite(distance) || timeMs < p.timeMs || distance < p.distance || distance > course.finishDist + 2) return '진행 정보가 올바르지 않습니다.';
    if (!p.startedAt || timeMs > Math.max(0, now - p.startedAt) + 1500) return '진행 시간이 올바르지 않습니다.';
    if (distance > course.base * 1.4 * 1.55 * timeMs / 1000 + 2) return '이동 거리가 올바르지 않습니다.';
    if (distance - p.distance > course.base * 1.4 * 1.55 * (timeMs - p.timeMs) / 1000 + 2) return '이동 거리가 올바르지 않습니다.';
    return null;
  }
  /** A hit or a wrong answer that no shield took: a stumble, or (stumbling already, or no chaser) a heart. */
  function hurt(map, p, timeMs, invMs) {
    p.invUntil = timeMs + invMs;
    if (map.rules.chaser !== false) {
      if (!(p.stumbleUntil > timeMs)) { p.stumbleUntil = timeMs + STUMBLE_MS; return; }
      p.stumbleUntil = 0; // caught: the golem lets go, the next hit is a stumble again
      p.caught = (p.caught || 0) + 1;
    }
    if (map.rules.maxLives > 0 && !p.out) p.lives--;
  }
  function applyEvent(map, course, p, kind, event, now = Date.now()) {
    if (p.finished || p.eliminated || p.endReason) return '이미 종료된 플레이입니다.';
    const error = movementError(course, p, event, now);
    if (error) return error;
    if (kind === 'gate') {
      // choice null: no answer (counted as not correct); screens before the junctions sent it for the middle lane
      if (!Number.isInteger(event.qIndex) || event.qIndex !== p.qIndex || event.qIndex >= map.questions.length || !['O', 'X', null].includes(event.choice)) return '문항 순서 또는 답이 올바르지 않습니다.';
      if (Math.abs(event.distance - course.gateDist[p.qIndex]) > 2) return '게이트 위치가 올바르지 않습니다.';
      const isCorrect = event.choice !== null && event.choice === map.questions[p.qIndex].correctAnswer;
      p.answers.push({ choice: event.choice, isCorrect, timeMs: event.timeMs });
      p.qIndex++;
      p.hintActive = false;
      if (isCorrect) {
        p.combo++;
        if (!p.out) p.score += 100 + Math.min(p.combo, 5) * 20;
      } else if (p.shield) p.shield = false;
      else {
        p.combo = 0;
        hurt(map, p, event.timeMs, 2000);
      }
    } else if (kind === 'interaction') {
      const object = typeof event.objectId === 'string' ? objectById(course, event.objectId) : null;
      if (!object || p.consumed.has(object.id)) return '이미 처리되었거나 존재하지 않는 오브젝트입니다.';
      const radius = object.type === 'coin' && p.magnetUntil > 0 && p.magnetUntil + MAGNET_GRACE_MS > event.timeMs ? 17 : 2;
      if (Math.abs(object.d - event.distance) > radius) return '오브젝트 위치가 올바르지 않습니다.';
      // 'turn': a corner the runner did not take; 'gap': a gap in the road the runner fell into
      if (object.type === 'obstacle' || object.type === 'turn' || object.type === 'gap') {
        if (p.boostUntil > event.timeMs) { if (!p.out) p.score += 25; }
        else if (p.invUntil > event.timeMs) {
          // still invulnerable here (the screen's timer can end a frame earlier): the hit does nothing
        } else {
          if (p.shield) p.shield = false;
          else hurt(map, p, event.timeMs, 1300);
        }
      } else if (object.type === 'coin') {
        p.coinCount++;
        if (!p.out) p.score += 10;
        if (p.coinCount % 15 === 0 && map.rules.maxLives > 0 && !p.out) p.lives++;
      } else if (object.itemType === 'SHIELD') p.shield = true;
      else if (object.itemType === 'HINT') p.hintActive = true;
      else if (object.itemType === 'MAGNET') p.magnetUntil = event.timeMs + 8000;
      else if (object.itemType === 'BOOST') {
        p.boostUntil = event.timeMs + 5000;
        p.invUntil = Math.max(p.invUntil, p.boostUntil + 500);
      }
      p.consumed.add(object.id);
    } else if (kind === 'finish') {
      if (p.qIndex !== map.questions.length || event.distance < course.finishDist) return '아직 결승선을 통과하지 않았습니다.';
      p.finished = true;
      p.endReason = 'completed';
    } else return '알 수 없는 이벤트입니다.';
    p.timeMs = event.timeMs;
    p.distance = event.distance;
    if (map.rules.maxLives > 0 && p.lives <= 0 && !p.out) {
      // "keep going": no hearts left is not the end; the student answers every question, the score stops here
      if (map.rules.keepGoing) p.out = true;
      else {
        p.eliminated = true;
        p.endReason = 'eliminated';
      }
    }
    return null;
  }
  return { seededRandom, courseFor, COUNTDOWN_MS, COUNTDOWN_LAST_MS, SPEED, MAGNET_GRACE_MS, STUMBLE_MS, GAP_LEN, createCourse, createProgress, snapshot, applyEvent, hideAnswers, revealFor, progressFor };
});
