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
import { pilotLesson, generatedLesson, withPlaceInside } from './eduworld-lessons.js';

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

// the pilot map's world fingerprint before version 2 rooms existed (the commit before step 1)
const PILOT_FINGERPRINT = 'd9cc5375';
/** A class with a teacher and two students in a free-exploration run of the pilot map, on a test clock. */
function exploreRun(lessonValue = pilotLesson()) {
  const clock = { t: 1e6 };
  const data = empty();
  data.classes.c1 = { id: 'c1', ownerId: null, title: '우리 반', code: null, students: [], currentRun: null };
  const room = new Classroom(new MemoryStore(data), { classId: 'c1', packVersion: '1', now: () => clock.t });
  const who = (role, n) => ({ actor_id: `${role}-c1-${n}`, role, game_id: 'tg-eduworld-3d', class_id: 'c1', room_code: 'room', run_id: 'r1', version: '1.0.0', display_name: role === 'teacher' ? '선생님' : `학생${n}` });
  const teacher = room.contextActor(who('teacher', 1));
  const students = [1, 2].map((n) => room.contextActor(who('student', n)));
  const rec = room.createLesson(teacher, lessonValue);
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
  return { room, run, clock, teacher, students, cmd, actor, walk };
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
  assert.equal(refused({ ...L.clone(lesson), interiorsVersion: 3 }), 'INTERIORS_VERSION_INVALID');
  assert.equal(refused({ ...L.clone(lesson), interiorsVersion: 2 }), 'INTERIORS_INVALID', 'version 1 bindings (with a profile id) under version 2');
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

test('eduworld spaces (server): an entry runs out after 12 s, when the student walks away, or when cancelled', () => {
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
  assert.equal(cmd(0, { action: 'enter_commit', token: prepared.token }).ok, true, 'a move that goes nowhere (walking into the door) keeps the entry');
  cmd(0, { action: 'exit' });
  atDoor();
  prepared = cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id });
  for (let k = 0; k < 3; k++) { clock.t += 100; cmd(0, { action: 'move', x: entry.outward.x, z: entry.outward.z, seq: (actor(0).lastSeq || 0) + 1 }); }
  assert.equal(cmd(0, { action: 'enter_commit', token: prepared.token }).error, 'ENTRY_EXPIRED', 'walking away drops the entry');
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

// ---- Step 1: rooms made for each building (interiorsVersion 2) ----
/** Every free spot of a room (0.25 grid) can be walked to from where a student comes in. */
function allReachable(p) {
  const step = 0.25, free = new Map(), key = (x, z) => Math.round(x / step) + ',' + Math.round(z / step);
  for (let z = -p.depth / 2; z <= p.depth / 2; z += step) for (let x = -p.width / 2; x <= p.width / 2; x += step) if (S.interiorWalkable(p, x, z)) free.set(key(x, z), { x, z });
  const start = [...free.values()].sort((a, b) => Math.hypot(a.x - p.spawn.x, a.z - p.spawn.z) - Math.hypot(b.x - p.spawn.x, b.z - p.spawn.z))[0];
  const seen = new Set([key(start.x, start.z)]), queue = [start];
  for (let i = 0; i < queue.length; i++) for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
    const k = key(queue[i].x + dx, queue[i].z + dz);
    if (free.has(k) && !seen.has(k)) { seen.add(k); queue.push(free.get(k)); }
  }
  return { free: free.size, reached: seen.size };
}

test('eduworld spaces (rooms): a new lesson joins its buildings as version 2, each with a room made for it', () => {
  const lesson = generatedLesson();
  assert.equal(lesson.interiorsVersion, 2);
  const bindings = S.bindingList(lesson);
  assert.ok(bindings.length >= 9, `${bindings.length} buildings joined`);
  const uses = new Set();
  for (const b of bindings) {
    assert.equal(b.profileId, undefined, 'no shared room id');
    const entry = S.resolve(lesson, b.instanceId), p = entry.profile, spec = entry.spec;
    uses.add(p.templateType);
    assert.equal(p.generated, true);
    // the room follows the building: 1.4 x its size, 6..18, the door wall along the building's front
    for (const [room, outside] of [[p.width, spec.collision.width], [p.depth, spec.collision.depth]]) assert.equal(room, Math.max(6, Math.min(18, Math.round(outside * 1.4 * 2) / 2)));
    // the door: where the outside door is along the front (seen from outside, left to right)
    assert.ok(Math.abs(p.spawn.x - Math.max(-(p.width / 2 - 1.1), Math.min(p.width / 2 - 1.1, entry.entrance.x / (spec.collision.width / 2) * (p.width / 2)))) < 0.06, `${b.instanceId}: door at ${p.spawn.x}`);
    // furnished, everything inside the walls, nothing cut off, the way in and out free
    const pieces = p.boxes.filter((x) => x.solid && !/^wall-/.test(x.name));
    assert.ok(pieces.length >= 3, `${b.instanceId} (${p.templateType}): ${pieces.length} solid pieces`);
    for (const x of p.boxes) assert.ok(Math.abs(x.x) + x.width / 2 <= p.width / 2 + 0.08 && Math.abs(x.z) + x.depth / 2 <= p.depth / 2 + 0.08, `${x.name} inside`);
    assert.ok(S.interiorWalkable(p, p.spawn.x, p.spawn.z) && S.interiorWalkable(p, p.exit.x, p.exit.z));
    const reach = allReachable(p);
    assert.equal(reach.reached, reach.free, `${b.instanceId}: every free spot can be walked to`);
  }
  assert.ok(uses.size >= 9, `rooms of ${uses.size} uses`);
});

test('eduworld spaces (rooms): the same building gives the same room, in another process too; a bigger one a bigger room', async () => {
  const lesson = generatedLesson(['library', 'shop', 'home']);
  const rooms = S.bindingList(lesson).map((b) => S.resolve(lesson, b.instanceId).profile);
  const { spawnSync } = await import('node:child_process');
  const script = `globalThis.window=globalThis;const L=require(${JSON.stringify(join(GAME, 'public', 'src', 'lessons.js'))}),S=require(${JSON.stringify(join(GAME, 'public', 'src', 'spaces.js'))});const lesson=JSON.parse(require('fs').readFileSync(0,'utf8'));process.stdout.write(JSON.stringify(S.bindingList(lesson).map(b=>S.resolve(lesson,b.instanceId).profile)));`;
  const other = spawnSync(process.execPath, ['-e', script], { input: JSON.stringify(lesson), encoding: 'utf8' });
  assert.equal(other.status, 0, other.stderr);
  assert.deepEqual(JSON.parse(other.stdout), JSON.parse(JSON.stringify(rooms)));
  // moving or turning the building keeps its room; scaling it up gives a bigger one
  const b = S.bindingList(lesson)[0], asset = lesson.assets.find((a) => a.id === b.instanceId), spec = A.get(asset.assetId);
  const room = (change) => S.generatedProfile(lesson, { ...asset, ...change }, spec, b);
  assert.equal(room({ x: asset.x + 5, rotation: 90 }).id, room({}).id);
  assert.ok(room({ scale: 1.6 }).width > room({}).width && room({ scale: 1.6 }).depth > room({}).depth);
  // another lesson (map number) may furnish it differently, but the room keeps its size and door
  const other2 = S.generatedProfile({ ...lesson, seed: 99 }, asset, spec, b);
  assert.deepEqual([other2.width, other2.depth, other2.spawn], [room({}).width, room({}).depth, room({}).spawn]);
});

test('eduworld spaces (rooms): a lesson that has version 1 rooms keeps them, and its fingerprint', () => {
  const lesson = pilotLesson();
  assert.equal(lesson.interiorsVersion, 1);
  assert.equal(S.versionFor(lesson), 1, 'joining one more building keeps version 1');
  for (const b of S.bindingList(lesson)) assert.equal(S.resolve(lesson, b.instanceId).profile, S.PROFILES[b.profileId]);
  // (the pilot map's fingerprint as computed before version 2 existed)
  assert.equal(L.worldFor(lesson).fingerprint, PILOT_FINGERPRINT);
  assert.equal(S.versionFor(L.defaultLesson('english')), 2, 'a lesson with no building joined yet starts at version 2');
});

test('eduworld spaces (rooms, server): a student goes into a made room, the walls and furniture hold, and out again', () => {
  const lesson = generatedLesson(['library', 'cafe']);
  const { run, cmd, actor, walk } = exploreRun(lesson);
  const entry = S.resolve(run.lesson, S.bindingList(run.lesson)[0].instanceId);
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  const prepared = cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id });
  assert.equal(prepared.profileId, entry.profile.id);
  assert.equal(cmd(0, { action: 'enter_commit', token: prepared.token }).spaceId, entry.spaceId);
  for (const [x, z] of [[0, -1], [1, 0], [-1, 0], [0, -1], [-1, 0], [0, 1]]) {
    walk(0, x, z, 2.5);
    assert.ok(S.interiorWalkable(entry.profile, actor(0).x, actor(0).z), `walking ${x},${z}`);
  }
  assert.equal(cmd(0, { action: 'return_to_entry' }).ok, true);
  assert.equal(cmd(0, { action: 'exit' }).spaceId, 'outdoor');
});

test('eduworld spaces (rooms): a scaled building keeps its door where it is outside; the room is made only when asked for', () => {
  // a building with its door off the middle (x 3.25 of a 10.3 wide front)
  const spec = A.get('model:ew3d-landmark-sky-23-v1'), binding = { instanceId: 'x' };
  assert.ok(spec && Math.abs(spec.entrance.x) > 2, 'the test building');
  for (const scale of [0.6, 1, 2]) {
    const p = S.generatedProfile({ seed: 1 }, { id: 'x', assetId: spec.id, scale }, spec, binding);
    const want = Math.max(-(p.width / 2 - 1.1), Math.min(p.width / 2 - 1.1, spec.entrance.x / (spec.collision.width / 2) * (p.width / 2)));
    assert.ok(Math.abs(p.spawn.x - want) < 0.06, `scale ${scale}: door at ${p.spawn.x}, outside it is at ${want.toFixed(2)}`);
  }
  // finding the nearest door does not build the rooms
  const lesson = generatedLesson(['library', 'shop']);
  let built = 0;
  for (const b of S.bindingList(lesson)) {
    const entry = S.resolve(lesson, b.instanceId);
    const descriptor = Object.getOwnPropertyDescriptor(entry, 'profile');
    assert.equal(typeof descriptor.get, 'function', 'the room is a getter');
    built += entry.profile ? 1 : 0;
  }
  assert.equal(built, S.bindingList(lesson).length);
});

test('eduworld spaces (rooms): a lesson of made rooms refuses a shared room, and its fingerprint names the room maker', () => {
  const lesson = generatedLesson(['library', 'shop']);
  const b = S.bindingList(lesson)[0];
  assert.throws(() => S.connect(lesson, L.worldFor(lesson), b.instanceId, 'shared-library'), /INTERIORS_INVALID/);
  const plain = L.worldFor(lesson).fingerprint;
  const asVersion1 = L.worldFor({ ...lesson, interiorsVersion: 1 }).fingerprint;
  assert.notEqual(plain, asVersion1, 'the version is part of the fingerprint');
});

// ---- Step 3: lesson places inside buildings ----
/** The generated town with its library place inside the library building and its museum place inside the museum. */
const placesInside = () => withPlaceInside(withPlaceInside(generatedLesson(['library', 'culture', 'shop']), 'library', 'b-library'), 'museum', 'b-culture');

test('eduworld spaces (places): a lesson place can be inside a building, on its floor, reached through its door', () => {
  const lesson = placesInside();
  const library = lesson.landmarks.find((p) => p.id === 'library');
  assert.equal(library.space, 'interior:b-library');
  assert.equal(L.checkReadiness(lesson).ready, true, L.checkReadiness(lesson).reasons.join(', '));
  // outdoors it is found at its building's door; no road is drawn to its room coordinates
  const door = S.placePoint(lesson, library), entry = S.resolve(lesson, 'b-library');
  assert.deepEqual([door.x, door.z], [entry.outside.x, entry.outside.z]);
  assert.ok(!M.anchorsFor(lesson).some((a) => a.x === library.x && a.z === library.z));
  // refused: an unknown building, a spot in the furniture or outside the room, a malformed space
  const withLibrary = (change) => ({ ...lesson, landmarks: lesson.landmarks.map((p) => (p.id === 'library' ? { ...p, ...change } : p)) });
  const refused = (value) => { try { L.validateDraft(value); return 'accepted'; } catch (error) { return error.message; } };
  assert.equal(refused(withLibrary({ space: 'interior:no-such-building' })), 'LANDMARK_INSIDE_INVALID');
  const solid = entry.profile.boxes.find((b) => b.solid && !/^wall-/.test(b.name));
  assert.equal(refused(withLibrary({ x: solid.x, z: solid.z })), 'LANDMARK_INSIDE_INVALID', 'in the furniture');
  assert.equal(refused(withLibrary({ x: entry.profile.width, z: 0 })), 'LANDMARK_INSIDE_INVALID', 'beyond the walls');
  assert.equal(refused(withLibrary({ space: 'library' })), 'LANDMARK_INVALID');
});

test('eduworld spaces (places, server): in a lesson run, the walking student takes the task into the building and arrives only there', () => {
  const lesson = placesInside();
  const clock = { t: 1e6 };
  const data = empty();
  data.classes.c1 = { id: 'c1', ownerId: null, title: '우리 반', code: null, students: [], currentRun: null };
  const room = new Classroom(new MemoryStore(data), { classId: 'c1', packVersion: '1', now: () => clock.t, randomInt: () => 0 });
  const who = (role, n) => ({ actor_id: `${role}-c1-${n}`, role, game_id: 'tg-eduworld-3d', class_id: 'c1', room_code: 'room', run_id: 'r1', version: '1.0.0', display_name: role === 'teacher' ? '선생님' : `학생${n}` });
  const teacher = room.contextActor(who('teacher', 1)), students = [1, 2].map((n) => room.contextActor(who('student', n)));
  const rec = room.createLesson(teacher, lesson), pub = room.publish(teacher, rec.id, rec.version);
  const runId = room.start(teacher, { classId: 'c1', lessonId: rec.id, revisionId: pub.revisions[0].id }).run.id;
  students.forEach((s, i) => room.connect(s, `tab-student-${i + 1}`));
  const run = room.data.runs[runId], pair = run.pairs[0];
  assert.equal(run.mode, undefined, 'a lesson run (not exploration)');
  assert.ok(Object.values(run.actors).every((a) => a.spaceId === 'outdoor'), 'its students have spaces: the map has buildings to enter');
  const runnerId = pair.members[(pair.round + 1) % 2], runner = students.find((s) => s.id === runnerId), a = run.actors[runnerId], tab = `tab-student-${students.indexOf(runner) + 1}`;
  let request = 0;
  const cmd = (input) => { try { return room.command(runner, { classId: 'c1', runId, round: pair.round, requestId: `req-${String(++request).padStart(6, '0')}`, spaceEpoch: a.spaceEpoch, ...input }, tab); } catch (error) { return { error: error.message }; } };
  const task = room.task(run, pair);
  assert.equal(task.target.space?.startsWith('interior:'), true, `the task's place (${task.target.id}) is inside`);
  pair.phase = 'travel'; // (the guide has been given)
  // at the same coordinates outdoors: not there
  Object.assign(a, { x: task.target.x, z: task.target.z });
  clock.t += 100; cmd({ action: 'move', x: 0, z: 0, seq: a.lastSeq + 1 });
  assert.equal(pair.round, 0, 'not arrived outdoors');
  // the access path can be walked in a lesson run too: from its start on the road to the door
  const entry = S.bySpace(run.lesson, task.target.space);
  Object.assign(a, { x: entry.binding.approach[0].x, z: entry.binding.approach[0].z });
  for (let k = 0; k < 60 && Math.hypot(a.x - entry.outside.x, a.z - entry.outside.z) > 0.6; k++) { clock.t += 100; const dx = entry.outside.x - a.x, dz = entry.outside.z - a.z, n = Math.hypot(dx, dz); cmd({ action: 'move', x: dx / n, z: dz / n, seq: a.lastSeq + 1 }); }
  assert.ok(Math.hypot(a.x - entry.outside.x, a.z - entry.outside.z) <= 0.6, `walked to the door (${a.x.toFixed(2)}, ${a.z.toFixed(2)})`);
  // in, then to the place: arrived
  const prepared = cmd({ action: 'enter_prepare', instanceId: entry.asset.id });
  assert.equal(cmd({ action: 'enter_commit', token: prepared.token }).spaceId, task.target.space);
  Object.assign(a, { x: task.target.x, z: task.target.z + 0.5 });
  clock.t += 100; cmd({ action: 'move', x: 0, z: -1, seq: a.lastSeq + 1 });
  assert.equal(pair.round, 1, 'arrived inside: the pair goes on to its next round');
  assert.equal(a.spaceId, 'outdoor', 'the new round starts everyone outdoors at the start');
  // the navigator (roles swap each round) cannot use the doors
  const navigator = students.find((s) => s.id === pair.members[pair.round % 2]);
  assert.throws(() => room.command(navigator, { classId: 'c1', runId, round: pair.round, requestId: 'req-nav-000001', action: 'enter_prepare', instanceId: entry.asset.id, spaceEpoch: 0 }, `tab-student-${students.indexOf(navigator) + 1}`), /RUNNER_REQUIRED/);
});

// ---- Step 4: the teacher's changes to a made room (binding.layout) ----
/** The lesson with the given binding's layout set (or removed with undefined). */
const withLayout = (lesson, instanceId, layout) => ({ ...lesson, interiors: { ...lesson.interiors, bindings: S.bindingList(lesson).map((b) => (b.instanceId === instanceId ? { ...b, layout } : b)) } });
const outcome = (value) => { try { L.validateDraft(value); return 'accepted'; } catch (error) { return error.message; } };
/** The first floor spot (a 0.5 grid, nearest the middle first) where `added` fits in the room. */
function freeSpot(lesson, instanceId, added, before = []) {
  const room = S.resolve(lesson, instanceId).profile, spots = [];
  for (let z = -room.depth / 2 + 1; z <= room.depth / 2 - 1; z += 0.5) for (let x = -room.width / 2 + 1; x <= room.width / 2 - 1; x += 0.5) spots.push({ x, z });
  spots.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  for (const spot of spots) { const layout = { added: [...before, { ...added, ...spot }] }; if (outcome(withLayout(lesson, instanceId, layout)) === 'accepted') return spot; }
  return null;
}

test('eduworld spaces (layout): a made room lists its pieces; a teacher takes one out, moves one, adds one', () => {
  const lesson = generatedLesson(['library', 'shop']);
  const room = S.resolve(lesson, 'b-shop').profile;
  const ids = room.pieces.map((p) => p.id);
  assert.ok(ids.length >= 4 && new Set(ids).size === ids.length, 'pieces with their own ids: ' + ids);
  assert.ok(ids.every((id) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(id)));
  // taken out: the piece and its boxes are gone; nothing else changes
  const gone = ids.find((id) => id.startsWith('aisle'));
  const without = L.validateDraft(withLayout(lesson, 'b-shop', { removed: [gone] }));
  const emptier = S.resolve(without, 'b-shop').profile;
  assert.ok(!emptier.pieces.some((p) => p.id === gone) && !emptier.boxes.some((b) => b.name.startsWith(gone + '-') || b.name === gone));
  assert.equal(emptier.pieces.length, ids.length - 1);
  assert.notEqual(emptier.id, room.id, 'a changed room is another room');
  assert.equal(S.resolve(lesson, 'b-shop').profile.id, room.id, 'and the one with no changes is the one it was');
  // moved and turned, into the space the aisle left
  const plant = room.pieces.find((p) => p.id === 'corner-plant');
  const moved = L.validateDraft(withLayout(lesson, 'b-shop', { removed: [gone], moved: [{ id: 'corner-plant', x: 0, z: -0.5, rotation: 90 }] }));
  const there = S.resolve(moved, 'b-shop').profile.pieces.find((p) => p.id === 'corner-plant');
  assert.deepEqual([there.x, there.z, there.rotation], [0, -0.5, 90]);
  assert.deepEqual([there.width, there.depth], [plant.depth, plant.width]);
  // added: a made-room piece and a catalog prop (its collision box holds; its model is listed to draw)
  const table = freeSpot(lesson, 'b-shop', { id: 'extra-table', piece: 'table' });
  assert.ok(table, 'a table fits somewhere');
  const prop = A.list().find((s) => s.category === 'prop' && s.glb && s.collision.width < 1);
  const bin = freeSpot(lesson, 'b-shop', { id: 'bin', piece: 'model', assetId: prop.id }, [{ id: 'extra-table', piece: 'table', ...table }]);
  const added = L.validateDraft(withLayout(lesson, 'b-shop', { added: [{ id: 'extra-table', piece: 'table', ...table }, { id: 'bin', piece: 'model', assetId: prop.id, ...bin }] }));
  const furnished = S.resolve(added, 'b-shop').profile;
  assert.deepEqual(furnished.pieces.filter((p) => p.source === 'added').map((p) => p.id), ['extra-table', 'bin']);
  assert.deepEqual(furnished.models.map((m) => [m.id, m.assetId]), [['bin', prop.id]]);
  const stand = furnished.boxes.find((b) => b.name === 'model-bin');
  assert.ok(stand.hidden && stand.solid === (prop.collision.blocking !== false));
  assert.equal(S.interiorWalkable(furnished, bin.x, bin.z), false, 'the prop holds');
  // the layout is part of what the lesson is (its fingerprint), and a re-join keeps it
  assert.notEqual(L.worldFor(added).fingerprint, L.worldFor(lesson).fingerprint);
  const rejoined = S.connect(added, L.worldFor(added), 'b-shop');
  assert.deepEqual(rejoined.bindings.find((b) => b.instanceId === 'b-shop').layout, S.bindingList(added).find((b) => b.instanceId === 'b-shop').layout);
});

test('eduworld spaces (layout): a change that does not fit, or a malformed one, is refused, not dropped', () => {
  const lesson = generatedLesson(['library', 'shop']);
  const room = S.resolve(lesson, 'b-shop').profile, ids = room.pieces.map((p) => p.id);
  const blocked = (layout) => outcome(withLayout(lesson, 'b-shop', layout));
  assert.equal(blocked({ moved: [{ id: ids[0], x: room.exit.x, z: room.exit.z }] }), 'INTERIOR_LAYOUT_BLOCKED', 'in the doorway');
  assert.equal(blocked({ moved: [{ id: 'corner-plant', x: room.width / 2, z: 0 }] }), 'INTERIOR_LAYOUT_BLOCKED', 'through the wall');
  const other = room.pieces.find((p) => p.id === 'back-stock');
  assert.equal(blocked({ added: [{ id: 'crate-x', piece: 'crate', x: other.x, z: other.z }] }), 'INTERIOR_LAYOUT_BLOCKED', 'on another piece');
  assert.equal(blocked({ added: [{ id: 'wall-a', piece: 'counter', x: 0, z: 1.2, rotation: 0 }, { id: 'wall-b', piece: 'counter', x: -2.2, z: 1.2 }, { id: 'wall-c', piece: 'counter', x: 2.2, z: 1.2 }] }), 'INTERIOR_LAYOUT_BLOCKED', 'a row across the room that cuts the back off');
  for (const bad of [[], { variant: 100 }, { variant: 1.5 }, { removed: ['Bad Id'] }, { removed: ['a', 'a'] }, { moved: [{ id: 'desk', x: 0, z: 0, rotation: 45 }] }, { moved: [{ id: 'desk', x: 20, z: 0 }] },
    { added: [{ id: 'x', piece: 'throne', x: 0, z: 0 }] }, { added: [{ id: 'x', piece: 'model', assetId: 'builtin:building', x: 0, z: 0 }] }, { added: [{ id: 'x', piece: 'table', x: 0, z: 0 }, { id: 'x', piece: 'stool', x: 1, z: 0 }] }])
    assert.equal(blocked(bad), 'INTERIOR_LAYOUT_INVALID', JSON.stringify(bad));
  // an added piece named as a made one (the editor names its own 'my-...') is refused, not mixed up with it
  assert.equal(blocked({ added: [{ id: other.id, piece: 'stool', x: 0, z: 0 }] }), 'INTERIOR_LAYOUT_INVALID');
  // the made pieces leave the floor open around an added one too: a spot is refused for cutting off floor only
  // if it is refused with no made pieces at all
  const sofa = (x, z, removed) => S.resolve(withLayout(lesson, 'b-shop', { ...(removed ? { removed: ids } : {}), added: [{ id: 'my-sofa-1', piece: 'sofa', x, z }] }), 'b-shop').profile.blockedBy?.why;
  for (let z = -2.5; z <= 2.5; z += 0.5) for (let x = -2.5; x <= 2.5; x += 0.5) if (sofa(x, z) === 'reach') assert.equal(sofa(x, z, true), 'reach', `sofa at ${x}, ${z}`);
  // a version 1 room (a shared one) has no layout
  const pilot = pilotLesson(), first = S.bindingList(pilot)[0];
  assert.equal(outcome(withLayout(pilot, first.instanceId, { removed: ['x'] })), 'INTERIORS_INVALID');
  // a place inside where the teacher then puts a piece: the place is refused, as one in the furniture is
  const placeAt = (spot) => ({ ...lesson, landmarks: lesson.landmarks.map((p) => (p.id === 'library' ? { ...p, ...spot, space: 'interior:b-shop' } : p)) });
  const onStool = (spot) => withLayout(placeAt(spot), 'b-shop', { added: [{ id: 'on-place', piece: 'stool', ...spot }] });
  let spot = null;
  for (let z = -2; z <= 2 && !spot; z += 0.5) for (let x = -2; x <= 2 && !spot; x += 0.5) if (outcome(placeAt({ x, z })) === 'accepted' && outcome(withLayout(lesson, 'b-shop', { added: [{ id: 'on-place', piece: 'stool', x, z }] })) === 'accepted') spot = { x, z };
  assert.ok(spot, 'a spot where the place and a stool each fit');
  assert.equal(outcome(onStool(spot)), 'LANDMARK_INSIDE_INVALID');
});

test('eduworld spaces (layout): another arrangement (variant) furnishes the room again, the same each time', () => {
  const lesson = generatedLesson(['library']);
  const plain = S.resolve(lesson, 'b-library').profile;
  const again = (variant) => S.resolve(L.validateDraft(withLayout(lesson, 'b-library', { variant })), 'b-library').profile;
  const one = again(1);
  assert.notDeepEqual(one.pieces.map((p) => [p.id, p.x, p.z]), plain.pieces.map((p) => [p.id, p.x, p.z]));
  assert.deepEqual(again(1).boxes, one.boxes);
  assert.equal(L.validateDraft(withLayout(lesson, 'b-library', { variant: 0 })).interiors.bindings.find((b) => b.instanceId === 'b-library').layout, undefined, 'variant 0 with no changes is no layout');
  // what the teacher added stays where it is in every arrangement: the made pieces leave room for it
  const spot = freeSpot(lesson, 'b-library', { id: 'mine', piece: 'crate' });
  for (let variant = 0; variant < 6; variant++) {
    const room = S.resolve(L.validateDraft(withLayout(lesson, 'b-library', { variant, added: [{ id: 'mine', piece: 'crate', ...spot }] })), 'b-library').profile;
    assert.deepEqual(room.pieces.filter((p) => p.source === 'added').map((p) => [p.x, p.z]), [[spot.x, spot.z]]);
  }
});

test('eduworld spaces (layout): the door handle moves a made room\'s door along its wall, and the path follows', () => {
  const lesson = generatedLesson(['library', 'shop']);
  for (const id of ['b-library', 'b-shop']) {
    const room = S.resolve(lesson, id).profile, target = room.exit.x > 0 ? -1 : 1;
    const entrance = S.doorEntrance(lesson, id, target);
    let moved;
    try { moved = L.validateDraft({ ...lesson, interiors: S.connect(lesson, L.worldFor(lesson), id, null, entrance) }); } catch (error) { assert.match(error.message, /INTERIOR_ACCESS_BLOCKED|INTERIOR_FOOTPRINT/); continue; }
    const after = S.resolve(moved, id);
    assert.ok(Math.abs(after.profile.exit.x - target) <= 0.1, id + ': the door is where the handle left it (' + after.profile.exit.x + ')');
    assert.equal(after.profile.width, room.width);
    assert.deepEqual(after.binding.entrance, entrance);
  }
  // past the corner it stops 1.1 from it
  const room = S.resolve(lesson, 'b-shop').profile, far = S.doorEntrance(lesson, 'b-shop', 99);
  const asset = lesson.assets.find((a) => a.id === 'b-shop');
  assert.ok(Math.abs(far.x) * (asset.scale || 1) <= A.get(asset.assetId).collision.width / 2, 'still on the wall');
  assert.equal(S.generatedProfile(lesson, asset, A.get(asset.assetId), { instanceId: 'b-shop', entrance: far }).exit.x, room.width / 2 - 1.1);
});


// ---- Step 5: objects to look at in rooms, and process steps done in front of one ----
const WORDS = { title: '옛 저울', text: '쌀의 무게를 재던 저울입니다. 추를 옮겨 수평을 맞춥니다.', question: '추를 어느 쪽으로 옮기면 더 무거운 것을 잴 수 있을까요?' };
/** The shop with a display the teacher made an object (and, with `at`, a process step answered in front of it). */
function withObject({ at = false } = {}) {
  const lesson = generatedLesson(['shop']);
  const spot = freeSpot(lesson, 'b-shop', { id: 'my-display-1', piece: 'display' });
  let next = withLayout(lesson, 'b-shop', { added: [{ id: 'my-display-1', piece: 'display', ...spot, info: WORDS }] });
  if (at) next = { ...next, processLessons: next.processLessons.map((p, i) => (i ? p : { ...p, steps: p.steps.map((st, k) => (k === 1 ? { ...st, at: { space: 'interior:b-shop', objectId: 'my-display-1' } } : st)) })) };
  return L.validateDraft(next);
}

test('eduworld spaces (objects): a piece the teacher put in a room can be an object to look at, with a title, a text and a question', () => {
  const lesson = withObject();
  const room = S.resolve(lesson, 'b-shop').profile;
  assert.deepEqual(room.objects.map((o) => o.id), ['my-display-1']);
  const object = S.objectIn(lesson, 'interior:b-shop', 'my-display-1');
  assert.equal(object.text, WORDS.text);
  assert.equal(object.question, WORDS.question);
  // its words are not part of the room's shape: the room is the same with them taken out (a student's copy)
  const titleOnly = withLayout(lesson, 'b-shop', { added: [{ ...S.bindingList(lesson)[0].layout.added[0], info: { title: WORDS.title } }] });
  assert.equal(S.resolve(titleOnly, 'b-shop').profile.id, room.id);
  // (and a new title is read from the lesson, not from the room kept for its shape)
  const renamed = withLayout(lesson, 'b-shop', { added: [{ ...S.bindingList(lesson)[0].layout.added[0], info: { title: '새 저울' } }] });
  const near = { spaceId: 'interior:b-shop', x: object.x, z: object.z + object.depth / 2 + 0.5 };
  assert.equal(S.nearObject(renamed, near).title, '새 저울');
  assert.equal(S.nearObject(lesson, near).title, WORDS.title);
  // near it: within 1.5 of its edge
  assert.equal(S.nearObject(lesson, { spaceId: 'interior:b-shop', x: object.x, z: object.z + object.depth / 2 + 1.4 })?.id, 'my-display-1');
  assert.equal(S.nearObject(lesson, { spaceId: 'interior:b-shop', x: object.x, z: object.z + object.depth / 2 + 1.6 }), null);
  assert.equal(S.nearObject(lesson, { spaceId: 'outdoor', x: object.x, z: object.z }), null);
  // refused: no title, too long, a 13th object in a room, a step at an object that is not there
  const words = (info) => outcome(withLayout(lesson, 'b-shop', { added: [{ id: 'my-display-1', piece: 'display', x: object.x, z: object.z, info }] }));
  assert.equal(words({ title: ' ' }), 'INTERIOR_OBJECT_INVALID');
  assert.equal(words({ title: 'x'.repeat(41) }), 'INTERIOR_OBJECT_INVALID');
  assert.equal(words({ title: 'x', text: 'x'.repeat(301) }), 'INTERIOR_OBJECT_INVALID');
  assert.equal(words({ title: 'x', question: 7 }), 'INTERIOR_OBJECT_INVALID');
  const many = Array.from({ length: 13 }, (_, i) => ({ id: 'my-rug-' + i, piece: 'rug', x: 0, z: 0, info: { title: 'x' } }));
  assert.equal(outcome(withLayout(lesson, 'b-shop', { added: many })), 'INTERIOR_LAYOUT_INVALID');
  const stepAt = (at) => outcome({ ...lesson, processLessons: lesson.processLessons.map((p, i) => (i ? p : { ...p, steps: p.steps.map((st, k) => (k ? { ...st, at } : st)) })) });
  assert.equal(stepAt({ space: 'interior:b-shop', objectId: 'my-display-1' }), 'accepted');
  assert.equal(stepAt({ space: 'interior:b-shop', objectId: 'my-nothing' }), 'STEP_AT_INVALID');
  assert.equal(stepAt({ space: 'interior:b-nowhere', objectId: 'my-display-1' }), 'STEP_AT_INVALID');
  assert.equal(stepAt({ space: 'b-shop' }), 'STEP_AT_INVALID');
});

test('eduworld spaces (objects, server): a student looks at an object near it only, its words go to that student, the answer to the teacher', () => {
  const { room, run, teacher, students, cmd, actor } = exploreRun(withObject());
  const entry = S.resolve(run.lesson, 'b-shop'), object = S.objectIn(run.lesson, 'interior:b-shop', 'my-display-1');
  // a student's copy of the lesson has the objects' titles only
  const own = room.snapshot(students[0], 'c1').run.lesson;
  assert.deepEqual(S.bindingList(own)[0].layout.added[0].info, { title: WORDS.title });
  assert.equal(S.resolve(own, 'b-shop').profile.id, entry.profile.id, 'the student draws the same room');
  assert.equal(S.bindingList(room.snapshot(teacher, 'c1').run.lesson)[0].layout.added[0].info.text, WORDS.text);
  // outside, or inside but far: refused
  assert.equal(cmd(0, { action: 'inspect', objectId: 'my-display-1' }).error, 'NOT_INSIDE');
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  const prepared = cmd(0, { action: 'enter_prepare', instanceId: 'b-shop' });
  cmd(0, { action: 'enter_commit', token: prepared.token });
  Object.assign(actor(0), { x: entry.profile.exit.x, z: entry.profile.exit.z });
  if (S.objectDistance(object, actor(0)) > S.REACH) assert.equal(cmd(0, { action: 'inspect', objectId: 'my-display-1' }).error, 'OBJECT_TOO_FAR');
  assert.equal(cmd(0, { action: 'inspect', objectId: 'my-nothing' }).error, 'OBJECT_NOT_FOUND');
  // near: the words, and an answer kept for the teacher (the last one counts)
  let spot = null;
  for (let dz = 0.4; dz < 1.5 && !spot; dz += 0.1) for (const sign of [1, -1]) { const p = { x: object.x, z: object.z + sign * (object.depth / 2 + dz) }; if (!spot && S.interiorWalkable(entry.profile, p.x, p.z)) spot = p; }
  for (let dx = 0.4; dx < 1.5 && !spot; dx += 0.1) for (const sign of [1, -1]) { const p = { x: object.x + sign * (object.width / 2 + dx), z: object.z }; if (!spot && S.interiorWalkable(entry.profile, p.x, p.z)) spot = p; }
  Object.assign(actor(0), spot);
  const seen = cmd(0, { action: 'inspect', objectId: 'my-display-1' });
  assert.deepEqual(seen.object, { id: 'my-display-1', space: 'interior:b-shop', ...WORDS });
  assert.equal(seen.answer, null);
  assert.equal(cmd(0, { action: 'inspect', objectId: 'my-display-1', answer: '  ' }).error, 'ANSWER_INVALID');
  cmd(0, { action: 'inspect', objectId: 'my-display-1', answer: '왼쪽' });
  assert.equal(cmd(0, { action: 'inspect', objectId: 'my-display-1', answer: '오른쪽으로 옮겨요' }).answer, '오른쪽으로 옮겨요');
  const answers = room.snapshot(teacher, 'c1').run.objectResponses;
  assert.deepEqual(answers.map((r) => [r.studentName, r.title, r.answer]), [['학생1', WORDS.title, '오른쪽으로 옮겨요']]);
  assert.equal(room.snapshot(students[1], 'c1').run.objectResponses, undefined, 'students do not see the answers');
});

test('eduworld spaces (objects, server): a process step done in front of an object: students walk there and answer there', () => {
  const { room, run, teacher, cmd, actor, walk } = exploreRun(withObject({ at: true }));
  const entry = S.resolve(run.lesson, 'b-shop'), object = S.objectIn(run.lesson, 'interior:b-shop', 'my-display-1');
  const process = run.lesson.processLessons[0];
  room.control(teacher, { classId: 'c1', runId: run.id, action: 'process_start', processId: process.id });
  // the first step holds everyone where they are
  assert.equal(cmd(0, { action: 'move', x: 1, z: 0, seq: 1 }).error, 'PROCESS_ACTIVE');
  room.control(teacher, { classId: 'c1', runId: run.id, action: 'process_step', stepIndex: 1 });
  assert.deepEqual(run.process.step.at, { space: 'interior:b-shop', objectId: 'my-display-1' });
  // the step at the object: walking, going in and answering there work; answering from elsewhere does not
  const answer = (i) => cmd(i, { action: 'process_answer', processId: process.id, stepId: process.steps[1].id, answer: '보였어요' });
  assert.equal(answer(0).error, 'OBJECT_TOO_FAR');
  const before = { x: actor(0).x, z: actor(0).z };
  walk(0, 1, 0, 0.5);
  assert.notDeepEqual({ x: actor(0).x, z: actor(0).z }, before, 'the student moved');
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  cmd(0, { action: 'enter_commit', token: cmd(0, { action: 'enter_prepare', instanceId: 'b-shop' }).token });
  assert.equal(actor(0).spaceId, 'interior:b-shop');
  for (const sign of [1, -1]) { const p = { x: object.x, z: object.z + sign * (object.depth / 2 + 0.5) }; if (S.interiorWalkable(entry.profile, p.x, p.z)) { Object.assign(actor(0), p); break; } }
  assert.equal(answer(0).submitted, true);
  assert.equal(room.snapshot(teacher, 'c1').run.processResponses[0].answer, '보였어요');
});

test('eduworld spaces (objects, server): in a pair lesson, the guide (who does not walk) answers a step at an object from anywhere', () => {
  const lesson = withObject({ at: true });
  const clock = { t: 1e6 }, data = empty();
  data.classes.c1 = { id: 'c1', ownerId: null, title: '우리 반', code: null, students: [], currentRun: null };
  const room = new Classroom(new MemoryStore(data), { classId: 'c1', packVersion: '1', now: () => clock.t });
  const who = (role, n) => ({ actor_id: `${role}-c1-${n}`, role, game_id: 'tg-eduworld-3d', class_id: 'c1', room_code: 'room', run_id: 'r1', version: '1.0.0', display_name: role === 'teacher' ? '선생님' : `학생${n}` });
  const teacher = room.contextActor(who('teacher', 1)), students = [1, 2].map((n) => room.contextActor(who('student', n)));
  const rec = room.createLesson(teacher, lesson), pub = room.publish(teacher, rec.id, rec.version);
  students.forEach((st, i) => room.connect(st, `tab-student-${i + 1}`));
  const run = room.data.runs[room.start(teacher, { classId: 'c1', lessonId: rec.id, revisionId: pub.revisions[0].id, mode: 'lesson' }).run.id];
  const process = run.lesson.processLessons[0];
  room.control(teacher, { classId: 'c1', runId: run.id, action: 'process_start', processId: process.id });
  room.control(teacher, { classId: 'c1', runId: run.id, action: 'process_step', stepIndex: 1 });
  let n = 0;
  const answer = (st, i) => { try { return room.command(st, { classId: 'c1', runId: run.id, requestId: 'req-pair-' + String(++n).padStart(4, '0'), round: 0, action: 'process_answer', processId: process.id, stepId: process.steps[1].id, answer: '봤어요' }, `tab-student-${i + 1}`); } catch (error) { return { error: error.message }; } };
  const pair = run.pairs.find((p) => p.members.includes(students[0].id)), roles = Object.fromEntries(pair.members.map((id) => [id, room.role(pair, id)]));
  const guide = students.findIndex((st) => roles[st.id] === 'navigator'), walker = 1 - guide;
  assert.equal(answer(students[guide], guide).submitted, true, 'the guide answers from where they are');
  assert.equal(answer(students[walker], walker).error, 'OBJECT_TOO_FAR', 'the walker answers in front of the object');
});

test('eduworld spaces (objects): a made piece becomes one the teacher put there, the same shape at the same place, and then stays', () => {
  const types = ['library', 'shop', 'cafe', 'learning', 'clinic', 'culture', 'home', 'office', 'workshop', 'transport'];
  const lesson = generatedLesson(types);
  // (a piece's boxes: its name and what follows, not another piece's whose name starts the same, as reading-0-0-seat-a)
  const shape = (room, prefix) => room.boxes.filter((b) => (b.name === prefix || b.name.startsWith(prefix + '-')) && !room.pieces.some((p) => p.id !== prefix && p.id.startsWith(prefix + '-') && (b.name === p.id || b.name.startsWith(p.id + '-')))).map((b) => [b.width, b.depth, b.height, b.y, b.color, b.solid].join()).sort();
  let count = 0;
  for (const b of S.bindingList(lesson)) {
    const room = S.resolve(lesson, b.instanceId).profile;
    for (const piece of room.pieces) {
      assert.ok(piece.recipe, `${b.instanceId} ${piece.id} has a recipe`);
      const id = 'my-' + piece.recipe.piece + '-1';
      const next = L.validateDraft(withLayout(lesson, b.instanceId, S.adopt(undefined, piece, id, { info: { title: piece.id } })));
      const after = S.resolve(next, b.instanceId).profile, mine = after.pieces.find((p) => p.id === id);
      assert.ok(!after.pieces.some((p) => p.id === piece.id), 'the made piece is gone');
      assert.ok(Math.abs(mine.x - piece.x) <= 0.03 && Math.abs(mine.z - piece.z) <= 0.03, `${piece.id} stays where it was`);
      assert.deepEqual(shape(after, 'added-' + id), shape(room, piece.id), `${piece.id} keeps its shape`);
      assert.deepEqual(after.objects.map((o) => o.id), [id]);
      count++;
    }
  }
  assert.ok(count > 40, count + ' pieces');
  // it stays where it is in another arrangement; a moved and turned made piece keeps its move and turn
  const library = generatedLesson(['library']), room = S.resolve(library, 'b-library').profile;
  const desk = room.pieces.find((p) => p.id === 'desk');
  const adopted = S.adopt({ variant: 0 }, desk, 'my-counter-1', { info: { title: '안내 데스크' } });
  for (const variant of [0, 1, 2]) {
    const next = S.resolve(L.validateDraft(withLayout(library, 'b-library', { ...adopted, variant })), 'b-library').profile;
    assert.deepEqual(next.pieces.filter((p) => p.source === 'added').map((p) => [p.id, p.x, p.z]), [['my-counter-1', desk.x, desk.z]]);
  }
  const turned = S.resolve(L.validateDraft(withLayout(library, 'b-library', { removed: room.pieces.filter((p) => p.id.startsWith('reading')).map((p) => p.id), moved: [{ id: 'desk', x: 0, z: 0, rotation: 90 }] })), 'b-library');
  const movedDesk = turned.profile.pieces.find((p) => p.id === 'desk');
  const again = S.resolve(L.validateDraft(withLayout(library, 'b-library', S.adopt(turned.binding.layout, movedDesk, 'my-counter-1'))), 'b-library').profile;
  const mine = again.pieces.find((p) => p.id === 'my-counter-1');
  assert.deepEqual([mine.x, mine.z, mine.width, mine.depth, mine.rotation], [0, 0, movedDesk.width, movedDesk.depth, 90]);
  assert.equal(S.bindingList(L.validateDraft(withLayout(library, 'b-library', S.adopt(turned.binding.layout, movedDesk, 'my-counter-1')))).find((x) => x.instanceId === 'b-library').layout.moved, undefined, 'its move went with it');
  // args are checked: sizes, which way, colours
  const bad = (args) => outcome(withLayout(library, 'b-library', { added: [{ id: 'my-shelf-1', piece: 'shelf', x: 0, z: 0, args }] }));
  for (const args of [[0.1], [20], ['up'], [2, '+z', 'red'], [2, '+z', '#AABBCC', 2, 5], 'x']) assert.equal(bad(args), 'INTERIOR_LAYOUT_INVALID', JSON.stringify(args));
  assert.equal(outcome(withLayout(library, 'b-library', { added: [{ id: 'my-x-1', piece: 'model', assetId: 'model:ew3d-prop-street-trashbin-002', x: 0, z: 0, args: [] }] })), 'INTERIOR_LAYOUT_INVALID');
});

// ---- Step 6: people to talk with ----
const PERSON = 'model:ew3d-c132-family-outing-visitor-001-v1';
const TALK = { name: '안내원', start: 'n1', nodes: [
  { id: 'n1', text: 'Hello! Can I help you?', choices: [{ text: 'Where is the library?', next: 'n2', mark: 'good' }, { text: 'Library where?', next: 'n3', mark: 'retry' }] },
  { id: 'n2', text: 'Go straight and turn left.', write: { prompt: 'Say thank you.', next: 'n4' } },
  { id: 'n3', text: 'Sorry? Ask me in a full sentence.', choices: [{ text: 'Where is the library?', next: 'n2' }] },
  { id: 'n4', text: 'You are welcome!', choices: [{ text: 'Bye!' }] }] };
/** The shop with a person who talks (TALK) where one fits. */
function withPerson(talk = TALK) {
  const lesson = generatedLesson(['shop']);
  const spot = freeSpot(lesson, 'b-shop', { id: 'my-person-1', piece: 'model', assetId: PERSON });
  return L.validateDraft(withLayout(lesson, 'b-shop', { added: [{ id: 'my-person-1', piece: 'model', assetId: PERSON, ...spot, talk }] }));
}

test('eduworld spaces (people): a person model can hold a conversation; it is checked node by node', () => {
  const lesson = withPerson(), room = S.resolve(lesson, 'b-shop').profile;
  assert.deepEqual(room.objects.map((o) => [o.id, o.kind]), [['my-person-1', 'talk']]);
  const person = S.objectIn(lesson, 'interior:b-shop', 'my-person-1');
  assert.equal(person.name, '안내원');
  assert.equal(person.talk.nodes.length, 4);
  assert.equal(S.nearObject(lesson, { spaceId: 'interior:b-shop', x: person.x, z: person.z + person.depth / 2 + 0.5 }).title, '안내원');
  // the words are not part of the room's shape
  const nameOnly = withLayout(lesson, 'b-shop', { added: [{ ...S.bindingList(lesson)[0].layout.added[0], talk: { name: '안내원' } }] });
  assert.equal(S.resolve(nameOnly, 'b-shop').profile.id, room.id);
  // refused
  const base = S.bindingList(lesson)[0].layout.added[0];
  const talkAs = (change, talk = TALK) => outcome(withLayout(lesson, 'b-shop', { added: [{ ...base, talk, ...change }] }));
  const nodes = (f) => ({ ...TALK, nodes: f(JSON.parse(JSON.stringify(TALK.nodes))) });
  assert.equal(talkAs({ assetId: 'model:ew3d-prop-street-trashbin-002' }), 'INTERIOR_TALK_INVALID', 'not a person');
  assert.equal(talkAs({ info: { title: 'x' } }), 'INTERIOR_TALK_INVALID', 'both words and talk');
  assert.equal(talkAs({}, { ...TALK, start: 'n9' }), 'INTERIOR_TALK_INVALID', 'no start');
  assert.equal(talkAs({}, nodes((n) => { n[0].choices[0].next = 'n9'; return n; })), 'INTERIOR_TALK_INVALID', 'next to nowhere');
  assert.equal(talkAs({}, nodes((n) => { n[0].choices = [n[0].choices[0]]; n[2].choices[0].next = undefined; return n; })), 'INTERIOR_TALK_INVALID', 'n3 cannot be reached');
  assert.equal(talkAs({}, nodes((n) => { n[1].choices = [{ text: 'x' }]; return n; })), 'INTERIOR_TALK_INVALID', 'choices and a line to write');
  assert.equal(talkAs({}, nodes((n) => { n[0].choices.push({ text: 'a' }, { text: 'b' }); return n; })), 'INTERIOR_TALK_INVALID', '4 answers');
  assert.equal(talkAs({}, nodes((n) => { n[0].text = 'x'.repeat(161); return n; })), 'INTERIOR_TALK_INVALID', 'too long');
  assert.equal(talkAs({}, { ...TALK, nodes: [...TALK.nodes, ...Array.from({ length: 5 }, (_, i) => ({ id: 'm' + i, text: 'x', choices: [{ text: 'y' }] }))] }), 'INTERIOR_TALK_INVALID', '9 nodes');
  assert.equal(talkAs({}, { ...TALK, name: '' }), 'INTERIOR_TALK_INVALID', 'no name');
  const four = Array.from({ length: 4 }, (_, i) => ({ id: 'my-person-' + (i + 1), piece: 'model', assetId: PERSON, x: -2 + i * 1.3, z: 0.5, talk: TALK }));
  assert.equal(outcome(withLayout(lesson, 'b-shop', { removed: room.pieces.filter((p) => p.source === 'generated').map((p) => p.id), added: four })), 'INTERIOR_LAYOUT_INVALID', '4 people in a room');
  // a step can be answered in front of a person
  const at = outcome({ ...lesson, processLessons: lesson.processLessons.map((p, i) => (i ? p : { ...p, steps: p.steps.map((st, k) => (k ? { ...st, at: { space: 'interior:b-shop', objectId: 'my-person-1' } } : st)) })) });
  assert.equal(at, 'accepted');
});

test('eduworld spaces (people): the people made to move (npc:*) talk in a room, and only in a room', () => {
  const lesson = generatedLesson(['shop']);
  const spot = freeSpot(lesson, 'b-shop', { id: 'my-person-1', piece: 'model', assetId: 'npc:doctor' });
  const inRoom = L.validateDraft(withLayout(lesson, 'b-shop', { added: [{ id: 'my-person-1', piece: 'model', assetId: 'npc:doctor', ...spot, talk: TALK }] }));
  assert.deepEqual(S.resolve(inRoom, 'b-shop').profile.objects.map((o) => [o.id, o.kind]), [['my-person-1', 'talk']]);
  assert.equal(S.resolve(inRoom, 'b-shop').profile.models[0].assetId, 'npc:doctor');
  // in the town they would stand as still copies (arms out): refused there
  assert.throws(() => L.validateDraft({ ...lesson, assets: [{ id: 'p1', assetId: 'npc:doctor', x: 3, z: 3 }] }), /ASSET_INDOOR_ONLY/);
});

test('eduworld spaces (people, server): a conversation goes node by node, near the person only; the teacher sees each answer', () => {
  const { room, run, teacher, students, cmd, actor } = exploreRun(withPerson());
  const entry = S.resolve(run.lesson, 'b-shop'), person = S.objectIn(run.lesson, 'interior:b-shop', 'my-person-1');
  // students' copies: the name only
  assert.deepEqual(S.bindingList(room.snapshot(students[0], 'c1').run.lesson)[0].layout.added[0].talk, { name: '안내원' });
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  cmd(0, { action: 'enter_commit', token: cmd(0, { action: 'enter_prepare', instanceId: 'b-shop' }).token });
  for (const p of [{ x: person.x, z: person.z + person.depth / 2 + 0.5 }, { x: person.x, z: person.z - person.depth / 2 - 0.5 }, { x: person.x + person.width / 2 + 0.5, z: person.z }, { x: person.x - person.width / 2 - 0.5, z: person.z }]) if (S.interiorWalkable(entry.profile, p.x, p.z)) { Object.assign(actor(0), p); break; }
  assert.ok(S.objectDistance(person, actor(0)) <= S.REACH);
  assert.equal(cmd(0, { action: 'inspect', objectId: 'my-person-1' }).error, 'OBJECT_NOT_FOUND', 'a person is talked with, not inspected');
  let r = cmd(0, { action: 'talk', objectId: 'my-person-1' });
  assert.deepEqual(r.node, { id: 'n1', text: 'Hello! Can I help you?', choices: ['Where is the library?', 'Library where?'] });
  // starting it, the student turns to the person and waves: every screen sees the count go up (answering does not)
  const seen = () => room.snapshot(students[1], 'c1').run.players.find((p) => p.id === actor(0).id);
  assert.equal(seen().waves, 1);
  assert.ok(Math.abs(seen().heading - Math.atan2(person.x - actor(0).x, person.z - actor(0).z)) < 1e-9, 'facing the person');
  assert.equal(room.snapshot(students[0], 'c1').run.players.find((p) => p.id === actor(1).id).waves, undefined, 'no count before a first wave');
  assert.equal(cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n2', choice: 0 }).error, 'TALK_STALE', 'only the node the student is at');
  assert.equal(cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n1', choice: 5 }).error, 'TALK_CHOICE_INVALID');
  r = cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n1', choice: 1 });
  assert.equal(r.node.id, 'n3');
  r = cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n3', choice: 0 });
  assert.deepEqual(r.node, { id: 'n2', text: 'Go straight and turn left.', write: { prompt: 'Say thank you.' } });
  assert.equal(cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n2', answer: ' ' }).error, 'ANSWER_INVALID');
  r = cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n2', answer: 'Thank you!' });
  r = cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n4', choice: 0 });
  assert.equal(r.node, null, 'the end');
  assert.equal(seen().waves, 1, 'answering does not wave');
  assert.equal(cmd(0, { action: 'talk', objectId: 'my-person-1' }).node.id, 'n1', 'and again from the start');
  assert.equal(seen().waves, 2, 'starting again waves again');
  const said = room.snapshot(teacher, 'c1').run.talkResponses;
  assert.deepEqual(said.map((x) => [x.studentName, x.node, x.choice ?? x.answer, x.mark ?? null]), [['학생1', 'n1', 'Library where?', 'retry'], ['학생1', 'n3', 'Where is the library?', null], ['학생1', 'n2', 'Thank you!', null], ['학생1', 'n4', 'Bye!', null]]);
  assert.equal(room.snapshot(students[0], 'c1').run.talkResponses, undefined);
  // talking again keeps one answer per node, the last: a student repeating it cannot crowd out the others
  for (let k = 0; k < 30; k++) { cmd(0, { action: 'talk', objectId: 'my-person-1' }); cmd(0, { action: 'talk', objectId: 'my-person-1', node: 'n1', choice: k % 2 }); }
  const again = room.snapshot(teacher, 'c1').run.talkResponses;
  assert.equal(again.length, 4);
  assert.equal(again.find((x) => x.node === 'n1').choice, 'Library where?');
  // far, or outside: refused
  Object.assign(actor(0), { x: entry.profile.exit.x, z: entry.profile.exit.z });
  if (S.objectDistance(person, actor(0)) > S.REACH) assert.equal(cmd(0, { action: 'talk', objectId: 'my-person-1' }).error, 'OBJECT_TOO_FAR');
  assert.equal(cmd(1, { action: 'talk', objectId: 'my-person-1' }).error, 'NOT_INSIDE');
});

// ---- Step 7: a floor of several rooms (binding.plan) ----
test('eduworld spaces (rooms of a floor): a large new building is split into a front room and rooms behind, each reached through its door', () => {
  const lesson = generatedLesson(['office'], { large: true });
  const b = S.bindingList(lesson)[0], entry = S.resolve(lesson, b.instanceId), p = entry.profile;
  assert.equal(b.plan?.rooms, 'auto', 'joined with a plan that splits');
  assert.ok(p.rooms.length >= 2, 'rooms: ' + p.rooms.map((r) => r.name));
  assert.equal(S.roomAt(p, p.spawn.x, p.spawn.z).id, 'r1', 'the way in is in the front room');
  // every room has floor a student reaches from the door; pieces are named after their room
  for (const room of p.rooms) {
    let reached = false;
    for (let z = room.z - room.depth / 2 + 0.5; z < room.z + room.depth / 2 && !reached; z += 0.5) for (let x = room.x - room.width / 2 + 0.5; x < room.x + room.width / 2 && !reached; x += 0.5) reached = S.roomReach(p, { x, z });
    assert.ok(reached, room.id + ' is reached');
  }
  assert.ok(p.pieces.filter((x) => x.source === 'generated').every((x) => /^r[1-9]-/.test(x.id)), 'r1-..., r2-...');
  // the wall between rooms holds; its door lets through
  const door = p.innerDoors[0];
  assert.equal(S.interiorWalkable(p, door.x + 2, door.z), false, 'the wall');
  assert.equal(S.interiorWalkable(p, door.x, door.z), true, 'the door');
  assert.equal(S.insideName(entry, { x: p.spawn.x, z: p.spawn.z }), entry.spec.name + ' · 1층 · ' + p.rooms[0].name);
  // a small, low building keeps one room and no plan, as before
  const small = generatedLesson(['shop']);
  assert.equal(S.bindingList(small)[0].plan, undefined);
  assert.equal(S.resolve(small, S.bindingList(small)[0].instanceId).profile.rooms.length, 1);
});

test('eduworld spaces (rooms of a floor): names, uses, doors and another split; what is refused', () => {
  const lesson = generatedLesson(['office'], { large: true });
  const id = S.bindingList(lesson)[0].instanceId, p = S.resolve(lesson, id).profile;
  const withPlan = (plan, layout) => ({ ...lesson, interiors: { ...lesson.interiors, bindings: S.bindingList(lesson).map((x) => (x.instanceId === id ? { ...x, plan, ...(layout ? { layout } : {}) } : x)) } });
  const base = S.bindingList(lesson)[0].plan, room = (plan) => S.resolve(L.validateDraft(withPlan({ ...base, ...plan })), id);
  // a name is not part of the room's shape; it is read from the lesson
  const named = room({ version: 1, rooms: 'auto', names: { r2: '교무실' } });
  assert.equal(named.profile.id, p.id);
  assert.equal(S.roomName(named, 'r2'), '교무실');
  // a use furnishes the room again
  const used = room({ version: 1, rooms: 'auto', uses: { r2: 'storage' } });
  assert.equal(used.profile.rooms[1].use, 'storage');
  assert.ok(used.profile.pieces.some((x) => x.id.startsWith('r2-rack') || x.id.startsWith('r2-box')));
  // a door along its wall
  const moved = room({ version: 1, rooms: 'auto', doors: { d1: 0 } });
  assert.equal(moved.profile.innerDoors[0].x, p.innerDoors[0].min);
  // another split
  assert.notDeepEqual(room({ version: 1, rooms: 'auto', variant: 1 }).profile.rooms.map((r) => [r.width, r.depth]), p.rooms.map((r) => [r.width, r.depth]));
  // one room
  assert.equal(room({ version: 1, rooms: 'single' }).profile.rooms.length, 1);
  // refused: the format, a piece through the wall between rooms, one in a door's way
  for (const bad of [{ version: 2, rooms: 'auto' }, { version: 1, rooms: 'many' }, { version: 1, rooms: 'auto', names: { r2: '' } }, { version: 1, rooms: 'auto', names: { x: 'a' } },
    { version: 1, rooms: 'auto', uses: { r2: 'castle' } }, { version: 1, rooms: 'auto', doors: { d1: 2 } }, { version: 1, rooms: 'auto', variant: -1 }])
    assert.equal(outcome(withPlan(bad)), 'INTERIOR_PLAN_INVALID', JSON.stringify(bad));
  const door = p.innerDoors[0];
  const blockedBy = (added) => S.resolve(withPlan(b(lesson).plan, { added: [added] }), id).profile.blockedBy?.why;
  function b(l) { return S.bindingList(l)[0]; }
  assert.equal(blockedBy({ id: 'my-crate-1', piece: 'crate', x: door.x + 2.5, z: door.z }), 'wall');
  assert.equal(blockedBy({ id: 'my-crate-1', piece: 'crate', x: door.x, z: door.z - 1.2 }), 'door');
  const pilot = pilotLesson(), first = S.bindingList(pilot)[0];
  assert.equal(outcome({ ...pilot, interiors: { ...pilot.interiors, bindings: S.bindingList(pilot).map((x) => (x === first ? { ...x, plan: { version: 1, rooms: 'auto' } } : x)) } }), 'INTERIORS_INVALID', 'not for a shared room');
});

test('eduworld spaces (rooms of a floor, server): a student walks from the front room through a door into a room behind', () => {
  const { run, cmd, actor, walk } = exploreRun(generatedLesson(['office'], { large: true }));
  const entry = S.resolve(run.lesson, S.bindingList(run.lesson)[0].instanceId), p = entry.profile, door = p.innerDoors[0];
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  cmd(0, { action: 'enter_commit', token: cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id }).token });
  Object.assign(actor(0), { x: door.x, z: door.z + 1 });
  assert.equal(S.roomAt(p, actor(0).x, actor(0).z).id, 'r1');
  walk(0, 0, -1, 1);
  assert.equal(S.roomAt(p, actor(0).x, actor(0).z).id, door.room, 'through the door');
  // and not through the wall beside it
  Object.assign(actor(0), { x: door.x + 2.5, z: door.z + 1 });
  walk(0, 0, -1, 1);
  assert.equal(S.roomAt(p, actor(0).x, actor(0).z).id, 'r1');
});

// ---- Step 8: floors above ground and below ----
/** The shop with `plan` set (floors, basements, levels). */
const withFloors = (plan, lesson = generatedLesson(['shop'])) => L.validateDraft({ ...lesson, interiors: { ...lesson.interiors, bindings: S.bindingList(lesson).map((b) => (b.instanceId === 'b-shop' ? { ...b, plan: { version: 1, rooms: 'single', ...plan } } : b)) } });

test('eduworld spaces (floors): floors above and below, joined by stairs at the same spot; a basement has no windows', () => {
  const lesson = withFloors({ floors: 2, basements: 1 }), entry = S.resolve(lesson, 'b-shop');
  assert.deepEqual(entry.levels, ['b1', '1', '2']);
  const ground = entry.profile, up = entry.floor('2'), down = entry.floor('b1');
  assert.deepEqual([ground.stairs.up, ground.stairs.down, up.stairs.up, up.stairs.down, down.stairs.up, down.stairs.down], ['2', 'b1', null, '1', '1', null]);
  assert.deepEqual([up.stairs.x, up.stairs.z, down.stairs.x], [ground.stairs.x, ground.stairs.z, ground.stairs.x], 'the same spot');
  assert.ok(ground.exit && !up.exit && !down.exit, 'the way out is on the ground floor only');
  assert.ok(up.boxes.some((b) => b.name === 'wall-south') && !up.boxes.some((b) => b.name === 'door-lintel'), 'no door above');
  assert.ok(down.basement && !down.boxes.some((b) => /window/.test(b.name)), 'no windows below');
  assert.ok(up.boxes.some((b) => /window/.test(b.name)));
  for (const [level, p] of Object.entries({ 1: ground, 2: up, b1: down })) {
    assert.ok(S.interiorWalkable(p, p.stairs.x, p.stairs.z), level + ': the stairs are clear');
    assert.ok(S.roomReach(p, { x: p.stairs.x, z: p.stairs.z }), level + ': reached');
  }
  assert.notEqual(up.id, ground.id);
  assert.ok(up.pieces.every((x) => x.source !== 'generated' || /^l2-/.test(x.id)), 'pieces named after their floor');
  assert.equal(S.insideName(entry, { floorId: 'floor-b1', x: 0, z: 0 }), entry.spec.name + ' · 지하 1층');
  // a building with a plan of one floor is as it was
  const one = withFloors({}), noFloors = S.resolve(one, 'b-shop').profile;
  assert.equal(noFloors.stairs, null);
  // refused: too many, below 1, over 4 in all, settings for a floor that is not there, an id used on two floors
  for (const bad of [{ floors: 4 }, { floors: 0 }, { basements: 3 }, { floors: 3, basements: 2 }, { floors: 2, levels: { 3: { variant: 1 } } }, { floors: 2, levels: { 1: { variant: 1 } } }])
    assert.equal(outcome({ ...one, interiors: { ...one.interiors, bindings: [{ ...S.bindingList(one)[0], plan: { version: 1, rooms: 'single', ...bad } }] } }), 'INTERIOR_PLAN_INVALID', JSON.stringify(bad));
  const spot = (p) => { for (let z = -2; z <= 2; z += 0.5) for (let x = -2; x <= 2; x += 0.5) if (S.interiorWalkable(p, x, z) && Math.abs(x - p.stairs.x) > 2) return { x, z }; return null; };
  const at = spot(up), crate = { id: 'my-crate-1', piece: 'stool', ...at };
  const upLayout = withFloors({ floors: 2, levels: { 2: { layout: { added: [crate] } } } });
  assert.ok(S.resolve(upLayout, 'b-shop').floor('2').pieces.some((x) => x.id === 'my-crate-1'), 'a piece on the floor above');
  assert.ok(!S.resolve(upLayout, 'b-shop').profile.pieces.some((x) => x.id === 'my-crate-1'));
  assert.equal(outcome({ ...upLayout, interiors: { ...upLayout.interiors, bindings: [{ ...S.bindingList(upLayout)[0], layout: { added: [{ ...crate }] } }] } }), 'INTERIOR_LAYOUT_INVALID', 'the same id on two floors');
});

test('eduworld spaces (floors): places and objects on a floor; readiness goes up the stairs', () => {
  const lesson = withFloors({ floors: 2 }), up = S.resolve(lesson, 'b-shop').floor('2');
  let spot = null;
  for (let z = -2; z <= 2 && !spot; z += 0.5) for (let x = -2; x <= 2 && !spot; x += 0.5) if (S.roomReach(up, { x, z }) && Math.abs(x - up.stairs.x) > 2) spot = { x, z };
  const placed = (floor) => ({ ...lesson, landmarks: lesson.landmarks.map((p) => (p.id === 'library' ? { ...p, ...spot, space: 'interior:b-shop', ...(floor !== undefined ? { floor } : {}) } : p)) });
  const ok = L.validateDraft(placed(2));
  assert.equal(ok.landmarks.find((p) => p.id === 'library').floor, 2);
  assert.equal(L.checkReadiness(ok).ready, true, L.checkReadiness(ok).reasons.join(', '));
  assert.equal(outcome(placed(3)), 'LANDMARK_INSIDE_INVALID', 'no 3rd floor');
  assert.equal(outcome(placed(0)), 'LANDMARK_INSIDE_INVALID');
  assert.equal(outcome({ ...lesson, landmarks: lesson.landmarks.map((p) => (p.id === 'library' ? { ...p, floor: 2 } : p)) }), 'LANDMARK_INSIDE_INVALID', 'a floor needs a building');
  // an object on the floor above: found there, with its floor
  const words = withFloors({ floors: 2, levels: { 2: { layout: { added: [{ id: 'my-display-1', piece: 'display', ...spot, info: { title: '2층 전시' } }] } } } });
  const object = S.objectIn(words, 'interior:b-shop', 'my-display-1');
  assert.deepEqual([object.floor, object.title], ['floor-02', '2층 전시']);
  assert.equal(S.nearObject(words, { spaceId: 'interior:b-shop', floorId: 'floor-02', x: object.x, z: object.z + object.depth / 2 + 0.5 })?.id, 'my-display-1');
  assert.equal(S.nearObject(words, { spaceId: 'interior:b-shop', floorId: 'floor-01', x: object.x, z: object.z + object.depth / 2 + 0.5 }), null, 'not from the floor below');
});

test('eduworld spaces (floors, server): up and down the stairs, out only from the ground floor, objects on their floor only', () => {
  const lesson = withFloors({ floors: 2, basements: 1, levels: { 2: { layout: { added: [{ id: 'my-display-1', piece: 'display', x: 0, z: 0.5, info: { title: '위층 전시', text: '2층에만 있어요.' } }] } } } });
  const { run, cmd, actor } = exploreRun(lesson);
  const entry = S.resolve(run.lesson, 'b-shop'), s = entry.profile.stairs;
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  cmd(0, { action: 'enter_commit', token: cmd(0, { action: 'enter_prepare', instanceId: 'b-shop' }).token });
  assert.equal(actor(0).floorId, 'floor-01');
  assert.equal(cmd(0, { action: 'floor_change', to: '2' }).error, 'STAIRS_TOO_FAR');
  Object.assign(actor(0), { x: s.x, z: s.z });
  assert.equal(cmd(0, { action: 'floor_change', to: '3' }).error, 'FLOOR_INVALID');
  const went = cmd(0, { action: 'floor_change', to: '2' });
  assert.equal(went.floorId, 'floor-02');
  assert.deepEqual([actor(0).x, actor(0).z], [entry.floor('2').spawn.x, entry.floor('2').spawn.z]);
  assert.match(S.insideName(entry, actor(0)), / · 2층$/);
  // the object above, from above only
  const object = S.objectIn(run.lesson, 'interior:b-shop', 'my-display-1');
  Object.assign(actor(0), { x: object.x, z: object.z + object.depth / 2 + 0.5 });
  assert.equal(cmd(0, { action: 'inspect', objectId: 'my-display-1' }).object.text, '2층에만 있어요.');
  // no way out here: the exit's spot on this floor is not an exit
  Object.assign(actor(0), { x: entry.profile.exit.x, z: entry.profile.exit.z });
  assert.equal(cmd(0, { action: 'exit' }).error, 'EXIT_TOO_FAR');
  // down twice: the ground floor, then the basement; and the object is not there
  Object.assign(actor(0), { x: s.x, z: s.z });
  assert.equal(cmd(0, { action: 'floor_change', to: '1' }).floorId, 'floor-01');
  Object.assign(actor(0), { x: s.x, z: s.z });
  assert.equal(cmd(0, { action: 'floor_change', to: 'b1' }).floorId, 'floor-b1');
  Object.assign(actor(0), { x: object.x, z: object.z + object.depth / 2 + 0.5 });
  assert.equal(cmd(0, { action: 'inspect', objectId: 'my-display-1' }).error, 'OBJECT_NOT_FOUND');
  // back to the way in: the ground floor
  cmd(0, { action: 'return_to_entry' });
  assert.equal(actor(0).floorId, 'floor-01');
  assert.equal(cmd(0, { action: 'exit' }).spaceId, 'outdoor');
});

test('eduworld spaces (floors): adding floors keeps the ground floor\'s furniture; a floor taken away sends its students to the way in', () => {
  const one = withFloors({}), two = withFloors({ floors: 2, basements: 1 });
  const ground = S.resolve(one, 'b-shop').profile, withStairs = S.resolve(two, 'b-shop').profile;
  const kept = withStairs.pieces.filter((x) => x.source === 'generated').map((x) => [x.id, x.x, x.z]);
  assert.ok(kept.length > 0 && kept.every((k) => ground.pieces.some((x) => x.id === k[0] && x.x === k[1] && x.z === k[2])), 'the same pieces where they were (some leave room for the stairs)');
  // a null floor setting is refused as a plan, not a crash
  assert.equal(outcome({ ...one, interiors: { ...one.interiors, bindings: [{ ...S.bindingList(one)[0], plan: { version: 1, rooms: 'single', floors: 2, levels: { 2: null } } }] } }), 'INTERIOR_PLAN_INVALID');
  // a student upstairs when the lesson loses that floor goes back to the ground floor's way in
  const { run, cmd, actor } = exploreRun(two);
  const entry = S.resolve(run.lesson, 'b-shop');
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  cmd(0, { action: 'enter_commit', token: cmd(0, { action: 'enter_prepare', instanceId: 'b-shop' }).token });
  Object.assign(actor(0), { x: entry.profile.stairs.x, z: entry.profile.stairs.z });
  cmd(0, { action: 'floor_change', to: '2' });
  assert.equal(actor(0).floorId, 'floor-02');
  run.lesson = withFloors({});
  const epoch = actor(0).spaceEpoch;
  cmd(0, { action: 'move', x: 0, z: 1, seq: 99, spaceEpoch: epoch });
  assert.equal(actor(0).floorId, 'floor-01');
  assert.equal(actor(0).spaceEpoch, epoch + 1);
});

test('eduworld spaces (rooms of a floor, server): pushing into the wall beside a door slides the student through it', () => {
  const { run, cmd, actor, walk } = exploreRun(generatedLesson(['office'], { large: true }));
  const entry = S.resolve(run.lesson, S.bindingList(run.lesson)[0].instanceId), door = entry.profile.innerDoors[0];
  Object.assign(actor(0), { x: entry.outside.x, z: entry.outside.z });
  cmd(0, { action: 'enter_commit', token: cmd(0, { action: 'enter_prepare', instanceId: entry.asset.id }).token });
  Object.assign(actor(0), { x: door.x + 0.7, z: door.z + 1 });
  walk(0, 0, -1, 1.5);
  assert.equal(S.roomAt(entry.profile, actor(0).x, actor(0).z)?.id, door.room, 'through the door, 0.7 to its side');
});
