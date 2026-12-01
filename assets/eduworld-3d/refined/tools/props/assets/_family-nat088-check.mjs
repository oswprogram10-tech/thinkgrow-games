// Family-local build, comparison and binary-budget checks; never touches another family.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat088`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB ${file}`);
  const len = buffer.readUInt32LE(12);
  return { buffer, json: JSON.parse(buffer.toString('utf8', 20, 20 + len)), binary: 28 + len };
}

function execute(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.error || result.status !== 0) throw result.error || Error(`${command} exited ${result.status}`);
}

const command = process.argv[2] || 'verify';
if (command === 'inspect') {
  for (const row of rows.filter((_, i) => i % 3 === 0)) {
    const { json, buffer } = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, kb: +(buffer.length / 1024).toFixed(1),
      materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })),
      points: json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0),
    }));
  }
} else if (command === 'build') {
  const selected = process.argv.slice(3);
  for (const [index, row] of rows.entries()) {
    if (selected.length && !selected.includes(String(index + 1))) continue;
    execute(process.execPath, ['build.mjs', '--asset', row.id], tools);
  }
} else if (command === 'render') {
  const indices = [0, 4, 8, 9, 13];
  const args = [`${scratch}/refine/ev.cjs`, `${run}/cmp.png`];
  for (const index of indices) {
    const row = rows[index], distance = (Math.max(row.w, row.d, row.h) * 2.25).toFixed(2);
    const look = (row.h * 0.53).toFixed(2);
    args.push(`${row.name} 원본@${distance}@${look}=${scratch}/refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${distance}@${look}=${refined}/${basename(row.path)}`);
  }
  execute(process.execPath, args, `${scratch}/refine`, {
    ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]),
  });
  console.log(`${run}/cmp.png`);
} else if (command === 'verify') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  for (const row of rows) {
    const { buffer, json, binary } = glb(`${refined}/${basename(row.path)}`);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const primitive of primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION];
      const view = json.bufferViews[accessor.bufferView];
      const start = binary + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let axis = 0; axis < 3; axis++) {
        const value = buffer.readFloatLE(start + i * (view.byteStride || 12) + axis * 4);
        if (!Number.isFinite(value)) throw Error(`${row.short}: non-finite vertex`);
        min[axis] = Math.min(min[axis], value); max[axis] = Math.max(max[axis], value);
      }
    }
    const target = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(max[k] - min[k] - target[k]) > 0.00001) throw Error(`${row.short}: size ${k}`);
      if (Math.abs(k === 1 ? min[k] : (max[k] + min[k]) / 2) > 0.00001) throw Error(`${row.short}: origin ${k}`);
    }
    if (points > 6000 || buffer.length > 300 * 1024) throw Error(`${row.short}: budget exceeded`);
    if ((json.images?.length || 0) > 4) throw Error(`${row.short}: texture count`);
    for (const image of json.images || []) {
      const v = json.bufferViews[image.bufferView];
      const data = buffer.subarray(binary + v.byteOffset, binary + v.byteOffset + v.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) {
        throw Error(`${row.short}: texture size or opacity`);
      }
    }
    if (json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) {
      throw Error(`${row.short}: transparency`);
    }
    const wrapper = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat088.mjs';\n") throw Error(`${row.short}: wrapper`);
    const kb = buffer.length / 1024;
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    console.log(`${row.short}: ${kb.toFixed(1)} KB; ${points} points; ${json.images.length} opaque textures; exact ${row.w} x ${row.d} x ${row.h}`);
  }
  console.log(`PASS: 15 models, ${minKB.toFixed(1)}–${maxKB.toFixed(1)} KB, ${minPoints}–${maxPoints} points; centered, floor y=0.`);
} else {
  throw Error(`Unknown mode ${command}`);
}
