import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createRooms } = require('../../server-kit/rooms.js');

const ctx = (class_id, run_id) => ({ class_id, run_id });

test('rooms: one room per class, the same room for the same run', () => {
  const rooms = createRooms({ create: (c) => ({ made: c.class_id, items: [] }) });
  const a = rooms.for(ctx('c1', 'r1'));
  const b = rooms.for(ctx('c2', 'r1'));
  assert.notEqual(a, b);
  assert.equal(rooms.for(ctx('c1', 'r1')), a);
  a.items.push('x');
  assert.deepEqual(rooms.for(ctx('c2', 'r1')).items, [], 'classes do not mix');
});

test('rooms: a new run id starts that class again and disposes the old room', () => {
  const disposed = [];
  const rooms = createRooms({ create: (c) => ({ run: c.run_id, dispose() { disposed.push(this.run); } }) });
  const first = rooms.for(ctx('c1', 'r1'));
  const other = rooms.for(ctx('c2', 'r1'));
  const second = rooms.for(ctx('c1', 'r2'));
  assert.notEqual(first, second);
  assert.deepEqual(disposed, ['r1']);
  assert.equal(rooms.for(ctx('c2', 'r1')), other, 'other classes keep their room');
  assert.equal(rooms.get('c1').run_id, 'r2');
});

test('rooms: all, get and restore', () => {
  const disposed = [];
  const rooms = createRooms({ create: () => ({ dispose() { disposed.push('d'); } }) });
  assert.equal(rooms.get('c1'), null);
  rooms.for(ctx('c1', 'r1'));
  rooms.for(ctx('c2', 'r5'));
  assert.deepEqual(rooms.all().map((e) => [e.class_id, e.run_id]), [['c1', 'r1'], ['c2', 'r5']]);
  const restored = { restored: true };
  rooms.restore('c1', 'r9', restored);
  assert.equal(disposed.length, 1);
  assert.equal(rooms.for(ctx('c1', 'r9')), restored);
});

test('rooms: a room without dispose() and a throwing dispose() do not break a reset', () => {
  const rooms = createRooms({ create: (c) => (c.run_id === 'r1' ? {} : { dispose() { throw new Error('boom'); } }) });
  rooms.for(ctx('c1', 'r1'));
  rooms.for(ctx('c1', 'r2'));
  const original = console.error;
  console.error = () => {};
  try { rooms.for(ctx('c1', 'r3')); } finally { console.error = original; }
  assert.equal(rooms.get('c1').run_id, 'r3');
  assert.throws(() => createRooms({}), TypeError);
});
