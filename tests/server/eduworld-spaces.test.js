// eduworld-3d enterable buildings as they are now (step 0 of docs/plans/eduworld-3d-enterable-buildings-2026-11-22.md):
// which buildings get an inside (public/src/spaces.js profileForAsset), the access path from a road to a
// door and its checks (connect / normalize), walking inside a room (interiorWalkable), and the server's
// entry state machine (server/spaces.cjs through Classroom.command: enter_prepare -> enter_commit -> exit,
// return_to_entry, space_rescue, enter_cancel), in plain node with a test clock. No behaviour is changed
// by this file; it pins the current one before the interiors are rebuilt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const require = createRequire(import.meta.url);
const GAME = join(ROOT, 'server-games', 'tg-eduworld-3d');
const L = require(join(GAME, 'public', 'src', 'lessons.js'));
const S = require(join(GAME, 'public', 'src', 'spaces.js'));
const M = require(join(GAME, 'public', 'src', 'map.js'));
const A = require(join(GAME, 'public', 'src', 'assets.js'));
const Runtime = require(join(GAME, 'server', 'spaces.cjs'));
const { Classroom } = require(join(GAME, 'server', 'classroom.cjs'));
const { MemoryStore, empty } = require(join(GAME, 'server', 'store.cjs'));
const catalog = require(join(GAME, 'data', 'asset-catalog.json'));

const pilotLesson = () => {
  const lesson = S.pilot(L.defaultLesson('english', 731204), L.validateDraft);
  return { ...lesson, curriculum: { ...lesson.curriculum, reviewed: true, standardCode: 'X' } };
};

/** A class with a teacher and two students in a free-exploration run of the pilot map, on a test clock. */
function exploreRun() {
  const clock = { t: 1e6 };
  const data = empty();
  data.classes.c1 = { id: 'c1', ownerId: null, title: '우리 반', code: null, students: [], currentRun: null };
  const room = new Classroom(new MemoryStore(data), { classId: 'c1', packVersion: '1', now: () => clock.t });
  const who = (role, n) => ({ actor_id: `${role}-c1-${n}`, role, game_id: 'tg-eduworld-3d', class_id: 'c1', room_code: 'room', run_id: 'r1', version: '1.0.0', display_name: role === 'teacher' ? '선생님' : `학생${n}` });
  const teacher = room.contextActor(who('teacher', 1));
  const students = [1, 2].map((n) => room.contextActor(who('student', n)));
  const rec = room.createLesson(teacher, pilotLesson());
  const pub = room.publish(teacher, rec.id, rec.version);
  const runId = room.start(teacher, { classId: 'c1', lessonId: rec.id, revisionId: pub.revisions[0].id, mode: 'explore' }).run.id;
  students.forEach((s, i) => room.connect(s, `tab-student-${i + 1}`));
  const run = room.data.runs[runId];
  let request = 0;
  /** Send a command as student `i` (0 or 1); spaceEpoch is the student's own unless given. Errors come back as {error}. */
  const cmd = (i, input) => {
    const actor = run.actors[students[i].id];
    try {
      return room.command(students[i], { classId: 'c1', runId, requestId: `req-${String(++request).padStart(6, '0')}`, spaceEpoch: actor.spaceEpoch || 0, ...input }, `tab-student-${i + 1}`);
    } catch (error) { return { error: error.message }; }
  };
  const actor = (i) => run.actors[students[i].id];
  const walk = (i, x, z, seconds) => { for (let k = 0; k < seconds * 10; k++) { clock.t += 100; cmd(i, { action: 'move', x, z, seq: (actor(i).lastSeq || 0) + 1 }); } };
  return { room, run, clock, students, cmd, actor, walk };
}

test('eduworld spaces: which buildings have an inside, and which inside they get', () => {
  const f = catalog.fields, at = (row, key) => row[f.indexOf(key)];
  const buildings = catalog.assets.filter((row) => at(row, 'category') === 'building');
  assert.ok(buildings.length > 1000);
  // the three pilot buildings keep their own rooms
  for (const id of ['pilot-library', 'pilot-home', 'pilot-courtyard']) assert.equal(S.profileForAsset(A.get(S.PROFILES[id].assetId))?.id, id);
  // a building with a use gets the shared room of that use; 'none' gets none; a tree or a bench gets none
  const byType = buildings.find((row) => at(row, 'interiorType') === 'shop' && !Object.values(S.PROFILES).some((p) => p.assetId === at(row, 'id')));
  assert.equal(S.profileForAsset(A.get(at(byType, 'id')))?.id, 'shared-shop');
  const none = buildings.find((row) => at(row, 'interiorType') === 'none');
  assert.equal(S.profileForAsset(A.get(at(none, 'id'))), null);
  const notBuilding = catalog.assets.find((row) => at(row, 'category') !== 'building');
  assert.equal(S.profileForAsset(A.get(at(notBuilding, 'id'))), null);
  // every profile is a room with a door: its spawn and exit stand inside it, outside its walls is not
  for (const p of Object.values(S.PROFILES)) {
    assert.ok(S.interiorWalkable(p, p.spawn.x, p.spawn.z), `${p.id}: spawn`);
    assert.ok(S.interiorWalkable(p, p.exit.x, p.exit.z), `${p.id}: exit`);
    assert.ok(!S.interiorWalkable(p, p.width, 0) && !S.interiorWalkable(p, 0, -p.depth), `${p.id}: beyond the walls`);
  }
});

test('eduworld spaces: the pilot map joins each building to the road by a checked path that ends at its door', () => {
  const lesson = pilotLesson(), world = L.worldFor(lesson), bindings = S.bindingList(lesson);
  assert.deepEqual(bindings.map((b) => b.profileId), ['pilot-library', 'pilot-home', 'pilot-courtyard']);
  for (const b of bindings) {
    const entry = S.resolve(lesson, b.instanceId), start = b.approach[0], end = b.approach.at(-1);
    assert.ok(M.walkable(world, start.x, start.z, lesson.closures), `${b.profileId}: starts on a road`);
    assert.ok(M.path(world, { x: 0, z: 0 }, start, lesson.closures), `${b.profileId}: the start point can be walked to`);
    assert.ok(Math.hypot(end.x - entry.outside.x, end.z - entry.outside.z) <= 0.05, `${b.profileId}: ends at the door`);
    assert.equal(entry.spaceId, 'interior:' + b.instanceId);
    assert.equal(S.bySpace(lesson, entry.spaceId)?.asset.id, b.instanceId);
  }
});

test('eduworld spaces: a lesson with a wrong access path or binding is refused, each with its own reason', () => {
  const lesson = pilotLesson();
  const withBindings = (change) => { const next = L.clone(lesson); change(next.interiors.bindings, next); return next; };
  const refused = (next) => { try { L.validateDraft(next); return 'accepted'; } catch (error) { return error.message; } };
  assert.equal(refused(L.clone(lesson)), 'accepted');
  assert.equal(refused({ ...L.clone(lesson), interiorsVersion: 2 }), 'INTERIORS_VERSION_INVALID');
  assert.equal(refused(withBindings((b) => b.push(L.clone(b[0])))), 'INTERIORS_INVALID', 'one building joined twice');
  assert.equal(refused(withBindings((b) => { b[0].approach = b[0].approach.slice(-1); })), 'INTERIORS_INVALID', 'a path of one point');
  assert.equal(refused(withBindings((b) => { b[0].approach.at(-1).x += 2; })), 'INTERIOR_ACCESS_INVALID', 'a path that misses the door');
  assert.equal(refused(withBindings((b) => { b[0].profileId = 'pilot-home'; })), 'INTERIOR_ASSET_MISMATCH', "another building's room");
  assert.equal(refused(withBindings((b) => { b[0].approach[0] = { x: 70, z: 70 }; })), 'INTERIOR_ACCESS_INVALID', 'a path that starts off the roads');
});

test('eduworld spaces (server): entering takes a door-side prepare and a commit with the same token and epoch', () => {
  const { run, cmd, actor, students, room } = exploreRun();
  const entry = S.resolve(run.lesson, S.bindingList(run.lesson)[0].instanceId);
  assert.equal(cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id }).error, 'ENTRANCE_TOO_FAR', 'from the start point');
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  const prepared = cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id });
  assert.equal(prepared.ok, true);
  assert.equal(prepared.profileId, entry.profile.id);
  assert.equal(cmd(0, { action: 'enter_commit', token: prepared.token, spaceEpoch: 7 }).error, 'SPACE_STALE');
  assert.equal(cmd(0, { action: 'enter_commit', token: 'not-the-token' }).error, 'ENTRY_EXPIRED');
  const inside = cmd(0, { action: 'enter_commit', token: prepared.token });
  assert.deepEqual(inside, { ok: true, spaceId: entry.spaceId, spaceEpoch: 1 });
  assert.deepEqual({ x: actor(0).x, z: actor(0).z, floor: actor(0).floorId }, { x: S.spawn(entry.profile).x, z: S.spawn(entry.profile).z, floor: 'floor-01' });
  assert.match(Runtime.location(run, actor(0)).locationName, / · 1층$/);
  assert.equal(cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id }).error, 'ALREADY_INSIDE');
  // the other student sees where the first one is
  const seen = room.snapshot(students[1], 'c1').run.players.find((p) => p.id === students[0].id);
  assert.equal(seen.spaceId, entry.spaceId);
});

test('eduworld spaces (server): an entry runs out after 12 s, after a step, or when cancelled', () => {
  const { run, cmd, actor, clock } = exploreRun();
  const entry = S.resolve(run.lesson, S.bindingList(run.lesson)[0].instanceId);
  const atDoor = () => Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  atDoor();
  let prepared = cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id });
  clock.t += 12001;
  assert.equal(cmd(0, { action: 'enter_commit', token: prepared.token }).error, 'ENTRY_EXPIRED');
  prepared = cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id });
  clock.t += 100;
  cmd(0, { action: 'move', x: 0, z: 0, seq: (actor(0).lastSeq || 0) + 1 });
  assert.equal(cmd(0, { action: 'enter_commit', token: prepared.token }).error, 'ENTRY_EXPIRED', 'a move drops the entry');
  atDoor();
  prepared = cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id });
  assert.deepEqual(cmd(0, { action: 'enter_cancel', token: prepared.token }), { ok: true });
  assert.equal(cmd(0, { action: 'enter_commit', token: prepared.token }).error, 'ENTRY_EXPIRED');
  assert.equal(actor(0).spaceId, 'outdoor');
});

test('eduworld spaces (server): inside, the walls hold; the way out is the exit, back to the door, or rescue', () => {
  const { run, cmd, actor, walk } = exploreRun();
  const entry = S.resolve(run.lesson, S.bindingList(run.lesson)[0].instanceId), world = L.worldFor(run.lesson);
  const enter = (i) => { Object.assign(actor(i), { x: entry.outside.x, z: entry.outside.z }); const p = cmd(i, { action: 'enter_prepare', instanceId: entry.asset.id }); return cmd(i, { action: 'enter_commit', token: p.token }); };
  assert.equal(enter(0).ok, true);
  // three seconds against each wall: never through it
  for (const [x, z] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
    walk(0, x, z, 3);
    assert.ok(S.interiorWalkable(entry.profile, actor(0).x, actor(0).z), `walking ${x},${z}`);
  }
  walk(0, 0, -1, 4); // (to the back of the room, far from the exit)
  assert.equal(cmd(0, { action: 'exit' }).error, 'EXIT_TOO_FAR');
  const epoch = actor(0).spaceEpoch;
  assert.equal(cmd(0, { action: 'return_to_entry' }).ok, true);
  assert.deepEqual([actor(0).x, actor(0).z, actor(0).spaceEpoch], [S.spawn(entry.profile).x, S.spawn(entry.profile).z, epoch + 1]);
  // out through the exit: outdoors near the door, on walkable ground, a new epoch
  const out = cmd(0, { action: 'exit' });
  assert.deepEqual(out, { ok: true, spaceId: 'outdoor', spaceEpoch: epoch + 2 });
  assert.ok(S.outdoorWalkable(run.lesson, world, actor(0).x, actor(0).z));
  assert.ok(Math.hypot(actor(0).x - entry.outside.x, actor(0).z - entry.outside.z) < 3, 'next to the door');
  assert.equal(cmd(0, { action: 'exit' }).error, 'NOT_INSIDE');
  // rescue works from anywhere inside (a room that would not load)
  enter(0);
  walk(0, 0, -1, 4);
  assert.deepEqual(cmd(0, { action: 'space_rescue' }).spaceId, 'outdoor');
});

test('eduworld spaces (server): two students entering one room do not stand on each other', () => {
  const { run, cmd, actor } = exploreRun();
  const entry = S.resolve(run.lesson, S.bindingList(run.lesson)[0].instanceId);
  for (const i of [0, 1]) {
    Object.assign(actor(i), { x: entry.outside.x, z: entry.outside.z });
    const p = cmd(i, { action: 'enter_prepare', instanceId: entry.asset.id });
    assert.equal(cmd(i, { action: 'enter_commit', token: p.token }).ok, true);
  }
  assert.equal(actor(1).spaceId, actor(0).spaceId);
  assert.ok(Math.hypot(actor(0).x - actor(1).x, actor(0).z - actor(1).z) > 0.7);
  for (const i of [0, 1]) assert.ok(S.interiorWalkable(entry.profile, actor(i).x, actor(i).z));
});
