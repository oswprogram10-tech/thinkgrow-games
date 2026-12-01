// Bundle-local source inspection and strict final asset audit. No shared files change.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/prp112`, VIEW = `${SCRATCH}/refine`;
const TOOLS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const rows = fs.readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});

export function readGlb(file) {
  const data = fs.readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length));
  const binary = data.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || bytes * n;
    const divisor = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] || 1 : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => binary[read](start + i * stride + k * bytes) / divisor));
  }
  return { data, json, accessor };
}

export function sourceColours(row) {
  const glb = readGlb(`${VIEW}/orig-bld/${row.short}.glb`), groups = new Map();
  for (const mesh of glb.json.meshes) for (const primitive of mesh.primitives) {
    const positions = glb.accessor(primitive.attributes.POSITION);
    const base = glb.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => base) : glb.accessor(primitive.attributes.COLOR_0);
    for (let i = 0; i < positions.length; i++) {
      const color = colors[i].slice(0, 3).map((c, k) => Math.round(c * base[k] * 255));
      const key = color.join(','), group = groups.get(key) || { rgb: color, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      group.count++;
      for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], positions[i][k]); group.max[k] = Math.max(group.max[k], positions[i][k]); }
      groups.set(key, group);
    }
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).map((g) => ({ ...g, min: g.min.map((v) => +v.toFixed(4)), max: g.max.map((v) => +v.toFixed(4)) }));
}

function audit(row) {
  const file = path.resolve(TOOLS, '..', path.basename(row.library)), { data, json, accessor } = readGlb(file);
  const ids = new Set(json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
  const points = [...ids].reduce((n, i) => n + json.accessors[i].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const i of ids) for (const p of accessor(i)) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [row.w, row.d, row.h];
  const textures = json.textures?.length || 0;
  const ok = points <= 6000 && data.length <= 300000 && textures <= 6 && size.every((v, i) => Math.abs(v - target[i]) < 1e-6) &&
    Math.abs(min[1]) < 1e-7 && Math.abs(min[0] + max[0]) < 1e-7 && Math.abs(min[2] + max[2]) < 1e-7;
  console.log(JSON.stringify({ short: row.short, bytes: data.length, KB: +(data.length / 1024).toFixed(1), points, textures,
    size: size.map((v) => +v.toFixed(7)), floor: min[1], centered: [min[0] + max[0], min[2] + max[2]], ok }));
  return ok;
}

const mode = process.argv[2];
if (mode === 'source') {
  for (const row of rows) console.log(row.short, JSON.stringify(sourceColours(row)));
} else if (mode === 'build') {
  for (const row of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (mode === 'render') {
  const back = process.argv[3] === 'back';
  const args = rows.flatMap((row) => [
    `${row.name} 원본@2.4@0.38=orig-bld/${row.short}.glb`,
    `${row.name} 개선@2.4@0.38=${path.resolve(TOOLS, '..', path.basename(row.library))}`,
  ]);
  const result = spawnSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], {
    cwd: VIEW, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + 0.7 : 0.55]]) },
  });
  process.exit(result.status || 0);
} else if (mode === 'audit') {
  const result = rows.map(audit);
  if (result.some((ok) => !ok)) process.exit(1);
}
