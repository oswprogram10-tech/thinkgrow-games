// Stage data checks: every stage can be cleared, drawers fit the board, and names do not give the answer away.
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

test('stage data: drawers inside the board and apart; items start on the workbench', { skip }, async () => {
  for (const s of await loadStages()) {
    const cs = [...s.containers].sort((a, b) => a.pos[0] - b.pos[0]);
    for (const c of cs) {
      assert.ok(c.pos[0] - c.width / 2 >= 0 && c.pos[0] + c.width / 2 <= 1920, `${s.stage_id}: ${c.label} x`);
      assert.ok(c.pos[1] - c.height / 2 >= 580 && c.pos[1] + c.height / 2 <= 1080, `${s.stage_id}: ${c.label} y`);
    }
    for (let i = 1; i < cs.length; i += 1) {
      const gap = cs[i].pos[0] - cs[i].width / 2 - (cs[i - 1].pos[0] + cs[i - 1].width / 2);
      assert.ok(gap >= 40, `${s.stage_id}: drawers ${cs[i - 1].label} and ${cs[i].label} are ${gap}px apart`);
    }
    for (const item of s.items) {
      const [x, y] = item.init_pos;
      assert.ok(x >= 120 && x <= 1800 && y >= 200 && y <= 520, `${s.stage_id}: ${item.name} starts at ${x},${y}`);
    }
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
