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
