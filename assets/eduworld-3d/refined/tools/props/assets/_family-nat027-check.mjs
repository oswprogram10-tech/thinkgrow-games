import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat027`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function readGlb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error(`Not GLB: ${path}`);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of primitives) {
    const a = json.accessors[p.attributes.POSITION];
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], a.min[k]);
      max[k] = Math.max(max[k], a.max[k]);
    }
  }
  return { json, points, kb: data.length / 1024, min, max, size: max.map((v, k) => v - min[k]) };
}

const command = process.argv[2] || 'check';
if (command === 'inspect') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const glb = readGlb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, points: glb.points,
      colours: glb.json.materials.map(m => ({ name: m.name, colour: m.pbrMetallicRoughness?.baseColorFactor })) }));
  }
} else if (command === 'build') {
  const selected = process.argv[3] ? process.argv[3].split(',').map(Number) : rows.map((_, i) => i);
  for (const i of selected) {
    const row = rows[i];
    if (!row) throw Error(`Unknown row ${i}`);
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (result.status !== 0) throw Error(`Build failed for ${row.short}: ${result.status}`);
  }
} else if (command === 'compare') {
  const selected = (process.argv[3] || '0,2,4,10,12,22').split(',').map(Number);
  if (selected.length > 6) throw Error('At most six comparison pairs.');
  const view = process.argv[4] || 'front';
  const args = [`${scratch}/refine/ev.cjs`, `${run}/cmp.png`];
  for (const i of selected) {
    const row = rows[i], label = row.name.replaceAll(' ', '');
    const dist = Math.max(row.h * 2.7, row.w * 2.65, row.d * 2.7);
    const camera = `@${dist}@${row.h * 0.43}`;
    args.push(`${label} 원본${camera}=${scratch}/refine/orig-bld/${row.short}.glb`);
    args.push(`${label} 개선${camera}=${resolve(tools, '..', basename(row.path))}`);
  }
  const VIEWS = view === 'both' ? undefined : JSON.stringify([[view === 'back' ? '뒤' : '앞', view === 'back' ? Math.PI + 0.7 : 0.55]]);
  const result = spawnSync(process.execPath, args, { cwd: `${scratch}/refine`, stdio: 'inherit', env: { ...process.env, ...(VIEWS ? { VIEWS } : {}) } });
  if (result.status !== 0) throw Error(`Render failed: ${result.status}`);
  console.log(`${run}/cmp.png`);
} else if (command === 'check') {
  let minKb = Infinity, maxKb = 0, minPoints = Infinity, maxPoints = 0;
  for (const row of rows) {
    const path = resolve(tools, '..', basename(row.path));
    const glb = readGlb(path);
    const target = [row.w, row.h, row.d];
    const error = Math.max(...glb.size.map((v, k) => Math.abs(v - target[k])), Math.abs(glb.min[1]), Math.abs(glb.min[0] + glb.max[0]), Math.abs(glb.min[2] + glb.max[2]));
    if (error > 2e-6 || glb.points > 2500 || glb.kb > 120) throw Error(`Budget/dimensions: ${row.short}: ${JSON.stringify({ ...glb, json: undefined, error })}`);
    if ((glb.json.images || []).length > 4 || glb.json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Material budget: ${row.short}`);
    const source = readFileSync(resolve(tools, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (source !== "export { default } from './_family-nat027.mjs';\n") throw Error(`Re-export mismatch: ${row.short}`);
    const manifest = JSON.parse(readFileSync(resolve(tools, '../manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Manifest mismatch: ${row.short}`);
    for (const image of glb.json.images || []) {
      if (!glb.json.bufferViews[image.bufferView]?.byteLength) throw Error(`Empty texture: ${row.short}`);
    }
    minKb = Math.min(minKb, glb.kb); maxKb = Math.max(maxKb, glb.kb);
    minPoints = Math.min(minPoints, glb.points); maxPoints = Math.max(maxPoints, glb.points);
    console.log(`${row.name}\t${glb.points} points\t${glb.kb.toFixed(2)} KB\t${glb.size[0].toFixed(4)} x ${glb.size[2].toFixed(4)} x ${glb.size[1].toFixed(4)}\tfloor ${glb.min[1].toFixed(6)}`);
  }
  console.log(JSON.stringify({ models: rows.length, kb: [minKb, maxKb], points: [minPoints, maxPoints], exactDimensions: true, opaque: true, comparison: statSync(`${run}/cmp.png`).size }));
} else throw Error(`Unknown command: ${command}`);
