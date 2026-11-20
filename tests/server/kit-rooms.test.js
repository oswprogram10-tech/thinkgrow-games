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

test('rooms: create receives the replaced room so class-level data can be carried over', () => {
  const order = [];
  const rooms = createRooms({
    create: (c, previous) => {
      order.push('create:' + c.run_id + ':' + (previous ? previous.run : 'null'));
      return { run: c.run_id, lessons: previous ? previous.lessons : [], score: 0, dispose() { order.push('dispose:' + this.run); } };
    },
  });
  const first = rooms.for(ctx('c1', 'r1'));
  first.lessons.push('map-a');
  first.score = 7;
  const second = rooms.for(ctx('c1', 'r2'));
  assert.deepEqual(second.lessons, ['map-a'], 'class-level data survives a reopened room');
  assert.equal(second.score, 0, 'run-level data starts again');
  assert.deepEqual(order, ['create:r1:null', 'create:r2:r1', 'dispose:r1'], 'old room is disposed after create');
  rooms.restore('c2', 'r5', { run: 'r5', lessons: ['saved'], score: 3 });
  assert.deepEqual(rooms.for(ctx('c2', 'r6')).lessons, ['saved'], 'a restored room is passed on too');
});
