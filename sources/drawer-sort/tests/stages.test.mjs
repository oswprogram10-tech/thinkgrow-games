// Stage data checks: every stage can be cleared, no layout coordinates, and names do not give the answer away.
// stages.ts is TypeScript; Node's own type stripping turns it into plain JS (no build, no dependency).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { accepts, requiredItems } from '../src/board.js';

const strip = module.stripTypeScriptTypes;
const skip = typeof strip === 'function' ? false : 'this Node has no module.stripTypeScriptTypes (Node 22.13+)';

async function loadStages() {
  const src = readFileSync(fileURLToPath(new URL('../src/data/stages.ts', import.meta.url)), 'utf8');
  const js = strip(src); // `import type` lines and annotations disappear
  const dir = mkdtempSync(join(tmpdir(), 'ds-stages-'));
  try {
    const file = join(dir, 'stages.mjs');
    writeFileSync(file, js);
    return (await import(pathToFileURL(file).href)).STAGES_DATA;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const HINT_MOTIONS = new Set(['rigid_knock', 'liquid_slosh', 'gas_float', 'paper_flutter', 'metal_clink']);

test('stage data: ids unique, every stage clearable, room for exactly the items that belong', { skip }, async () => {
  const stages = await loadStages();
  assert.equal(stages.length, 10);
  assert.equal(new Set(stages.map((s) => s.stage_id)).size, stages.length);
  for (const s of stages) {
    const where = s.stage_id;
    assert.ok(requiredItems(s).length > 0, `${where}: nothing to sort`);
    assert.equal(new Set(s.items.map((i) => i.item_id)).size, s.items.length, `${where}: item ids`);
    assert.equal(new Set(s.containers.map((c) => c.slot_id)).size, s.containers.length, `${where}: drawer ids`);
    for (const item of s.items) {
      const takers = s.containers.filter((c) => accepts(c, item));
      assert.ok(takers.length <= 1, `${where}: ${item.name} fits ${takers.length} drawers`);
      assert.ok(HINT_MOTIONS.has(item.hint_motion), `${where}: ${item.name} hint_motion`);
    }
    for (const c of s.containers) {
      const fits = s.items.filter((i) => accepts(c, i)).length;
      assert.equal(fits, c.capacity, `${where}: ${c.label} holds ${c.capacity} but ${fits} items belong`);
    }
    assert.equal(s.hidden_rule, undefined, `${where}: hidden_rule is no longer used (★2 = no wrong drop)`);
  }
});

test('stage data: layout is CSS only (no board coordinates left in the data)', { skip }, async () => {
  for (const s of await loadStages()) {
    for (const c of s.containers) for (const key of ['pos', 'width', 'height']) assert.equal(c[key], undefined, `${s.stage_id}: ${c.label}.${key}`);
    for (const item of s.items) assert.equal(item.init_pos, undefined, `${s.stage_id}: ${item.name}.init_pos`);
  }
});

test('stage data: names and labels do not give the answer away', { skip }, async () => {
  for (const s of await loadStages()) {
    for (const item of s.items) {
      assert.doesNotMatch(item.name, /[①-⑳]/, `${s.stage_id}: ${item.name} has an order number`);
      assert.doesNotMatch(item.name, /\d+\s*cm/, `${s.stage_id}: ${item.name} has its length`);
      assert.doesNotMatch(item.name, /함정/, `${s.stage_id}: ${item.name} says it is a trap`);
    }
    for (const c of s.containers) {
      assert.doesNotMatch(c.label, /\([ㄱ-ㅎ]\)/, `${s.stage_id}: ${c.label} names the first consonant`);
    }
  }
});
