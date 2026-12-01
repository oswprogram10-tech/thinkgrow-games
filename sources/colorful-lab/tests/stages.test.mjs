// Stage data (src/data/chapters.ts): every room can be finished, and no room can be finished
// by walking around its puzzle. Walking is checked on a grid of player positions with the same
// collision rules as the game (solid boxes; water/rivers/chasms/cliffs only on a solved bridge).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const skip = process.features?.typescript ? false : 'needs Node with TypeScript type stripping (22.18+)';
const loadStages = async () => {
  const { CHAPTERS_DATA } = await import(new URL('../src/data/chapters.ts', import.meta.url));
  return CHAPTERS_DATA.flatMap((c) => c.stages);
};
const rules = () => import(new URL('../src/logic/rules.ts', import.meta.url));

const RADIUS = 18;
const MIN = RADIUS + 20;
const MAX_X = 800 - RADIUS - 20;
const MAX_Y = 600 - RADIUS - 20;
const STEP = 4;

/** Objects as they are after solving `which` (the game's reactions that change walking). */
function solve(objects, which) {
  const objs = structuredClone(objects);
  for (const o of objs) {
    if (!which(o)) continue;
    o.isSolved = true;
    if (o.metadata?.targetX) o.x = o.metadata.targetX; // magnet cart
    if (o.acceptedBrushes.includes('BASE_AGENT')) o.isSolid = false; // neutralised slime
  }
  return objs;
}

function openDoors(objs, { isRequired }) {
  if (objs.every((o) => !isRequired(o) || o.isSolved)) {
    for (const o of objs) if (o.type === 'lab_door') { o.isSolved = true; o.isSolid = false; }
  }
}

/** Can the player walk from the start into an open exit? */
function canReachExit(stage, objs, { isBarrier, onBridge, allRequiredSolved }) {
  const exitOpen = allRequiredSolved(objs);
  const exits = objs.filter((o) => (o.type === 'exit_portal' && exitOpen) || (o.type === 'lab_door' && o.isSolved));
  const hits = (o, x, y) => x + RADIUS > o.x && x - RADIUS < o.x + o.width && y + RADIUS > o.y && y - RADIUS < o.y + o.height;
  const free = (x, y) => {
    if (objs.some((o) => isBarrier(o) && hits(o, x, y)) && !onBridge(objs, x, y, RADIUS)) return false;
    return !objs.some((o) => !isBarrier(o) && o.isSolid && !(o.isSolved && o.isWalkableWhenSolved) && circleHitsBox(o, x, y));
  };
  const key = (x, y) => `${x},${y}`;
  const snap = (v) => Math.round(v / STEP) * STEP;
  const start = [snap(stage.playerStart.x), snap(stage.playerStart.y)];
  const seen = new Set([key(...start)]);
  const queue = [start];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (exits.some((e) => x > e.x && x < e.x + e.width && y > e.y && y < e.y + e.height)) return true;
    for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < MIN || nx > MAX_X || ny < MIN || ny > MAX_Y || seen.has(key(nx, ny)) || !free(nx, ny)) continue;
      seen.add(key(nx, ny));
      queue.push([nx, ny]);
    }
  }
  return false;
}

function circleHitsBox(o, x, y) {
  const cx = Math.max(o.x, Math.min(x, o.x + o.width));
  const cy = Math.max(o.y, Math.min(y, o.y + o.height));
  return (x - cx) ** 2 + (y - cy) ** 2 < RADIUS * RADIUS;
}

test('stages: 12 stages, unique ids, every stage has an exit and something to solve', { skip }, async () => {
  const stages = await loadStages();
  const { isRequired } = await rules();
  assert.equal(stages.length, 12);
  assert.equal(new Set(stages.map((s) => s.id)).size, 12);
  for (const s of stages) {
    const exits = s.objects.filter((o) => o.type === 'exit_portal' || o.type === 'lab_door');
    assert.equal(exits.length, 1, `${s.id}: one exit`);
    assert.ok(s.objects.some(isRequired), `${s.id}: something to solve`);
    assert.ok(s.hint && s.clearConditionDescription && s.introStory, `${s.id}: texts`);
    for (const o of s.objects) for (const b of o.acceptedBrushes) assert.ok(s.availableBrushes.includes(b) || b === 'ERASER', `${s.id}/${o.id}: ${b} is in the palette`);
  }
});

test('stages: the start is free and every stage can be finished once everything is solved', { skip }, async () => {
  const r = await rules();
  for (const s of await loadStages()) {
    const objs = solve(s.objects, r.isRequired);
    openDoors(objs, r);
    assert.ok(canReachExit(s, objs, r), `${s.id}: the exit can be reached`);
  }
});

test('stages: no stage can be finished while a required object is unsolved', { skip }, async () => {
  const r = await rules();
  for (const s of await loadStages()) {
    const required = s.objects.filter(r.isRequired);
    for (const skipped of required) {
      const objs = solve(s.objects, (o) => r.isRequired(o) && o.id !== skipped.id);
      openDoors(objs, r);
      assert.equal(canReachExit(s, objs, r), false, `${s.id}: finished without ${skipped.id}`);
    }
  }
});

test('stages: bridges are needed - water, rivers, chasms and cliffs cannot be walked around', { skip }, async () => {
  const r = await rules();
  for (const s of await loadStages()) {
    if (!s.objects.some(r.isBarrier)) continue;
    // everything solved except the bridges, and the exit forced open: the far side must stay out of reach
    const objs = solve(s.objects, (o) => r.isRequired(o) && !o.isWalkableWhenSolved);
    for (const o of objs) if (o.type === 'lab_door') { o.isSolved = true; o.isSolid = false; }
    const forced = objs.map((o) => (o.type === 'exit_portal' ? { ...o } : o));
    const fakeRules = { ...r, allRequiredSolved: () => true };
    assert.equal(canReachExit(s, forced, fakeRules), false, `${s.id}: the barrier can be walked around`);
  }
});

test('stages: texts shown to students have no English words (M10)', { skip }, async () => {
  const { CHAPTERS_DATA } = await import(new URL('../src/data/chapters.ts', import.meta.url));
  const { ALL_BRUSHES, ERASER_TOOL } = await import(new URL('../src/data/brushes.ts', import.meta.url));
  const texts = [];
  for (const c of CHAPTERS_DATA) {
    texts.push([`chapter ${c.id}`, c.title], [`chapter ${c.id}`, c.theme], [`chapter ${c.id}`, c.targetGrades]);
    for (const s of c.stages) {
      for (const key of ['title', 'subtitle', 'curriculum', 'introStory', 'hint', 'clearConditionDescription']) texts.push([`${s.id}.${key}`, s[key]]);
      const cs = s.conceptSummary;
      texts.push([`${s.id}.concept`, cs.title], [`${s.id}.concept`, cs.gradeCurriculum], [`${s.id}.funFact`, cs.funFact], ...cs.keyPoints.map((k) => [`${s.id}.keyPoints`, k]));
      for (const o of s.objects) {
        texts.push([`${s.id}/${o.id}.name`, o.name]);
        if (o.reactionFeedback) texts.push([`${s.id}/${o.id}.reactionFeedback`, o.reactionFeedback]);
        for (const m of Object.values(o.wrongBrushFeedback ?? {})) texts.push([`${s.id}/${o.id}.wrongBrushFeedback`, m]);
      }
    }
  }
  for (const b of [...ALL_BRUSHES, ERASER_TOOL]) for (const key of ['name', 'subname', 'grade', 'description', 'scienceTip']) texts.push([`brush ${b.id}.${key}`, b[key]]);
  const english = texts.filter(([, t]) => /[A-Za-z]{3,}/.test(t ?? ''));
  assert.deepEqual(english, [], 'English words in student-facing text');
});

test('stages: every room has a teacher note (steps, what to watch for, questions) in Korean', { skip }, async () => {
  const stages = await loadStages();
  const { TEACHER_NOTES } = await import(new URL('../src/data/teacherNotes.ts', import.meta.url));
  assert.deepEqual(Object.keys(TEACHER_NOTES).sort(), stages.map((s) => s.id).sort(), 'one note per room, no extra notes');
  for (const s of stages) {
    const n = TEACHER_NOTES[s.id];
    assert.ok(n.steps.length >= 2 && n.watchFor.length >= 1 && n.questions.length >= 2, `${s.id}: note is complete`);
    const english = [...n.steps, ...n.watchFor, ...n.questions].filter((t) => /[A-Za-z]{3,}/.test(t));
    assert.deepEqual(english, [], `${s.id}: English words in the teacher note`);
  }
});
