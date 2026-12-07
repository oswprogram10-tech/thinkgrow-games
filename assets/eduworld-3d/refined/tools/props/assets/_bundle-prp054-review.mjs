import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(root, 'oc/runs/prp054');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  return { bytes, json, bin: bytes.subarray(28 + jsonLength) };
}

function components(json, bin, primitive) {
  const a = json.accessors[primitive.attributes.POSITION], v = json.bufferViews[a.bufferView];
  const vertices = Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k =>
    bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4)));
  const parents = vertices.map((_, i) => i), seen = new Map();
  const rootOf = i => parents[i] === i ? i : (parents[i] = rootOf(parents[i]));
  const union = (a, b) => { parents[rootOf(a)] = rootOf(b); };
  vertices.forEach((p, i) => {
    const key = p.map(n => n.toFixed(5)).join(',');
    if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i);
  });
  const ia = json.accessors[primitive.indices], iv = json.bufferViews[ia.bufferView];
  const size = ia.componentType === 5125 ? 4 : 2;
  const index = i => bin[size === 4 ? 'readUInt32LE' : 'readUInt16LE']((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * size);
  for (let i = 0; i < ia.count; i += 3) { union(index(i), index(i + 1)); union(index(i + 1), index(i + 2)); }
  const groups = new Map();
  vertices.forEach((p, i) => {
    const key = rootOf(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  });
  return [...groups.values()].map(points => ({
    min: [0, 1, 2].map(k => +Math.min(...points.map(p => p[k])).toFixed(5)),
    max: [0, 1, 2].map(k => +Math.max(...points.map(p => p[k])).toFixed(5)),
  }));
}

if (process.argv[2] === 'render') {
  const args = rows.flatMap(row => [
    `${row.name} 원본@2.5@0.58=orig-bld/${row.short}.glb`,
    `${row.name} 개선@2.5@0.58=${join(refined, basename(row.path))}`,
  ]);
  const env = process.argv[3] === 'front'
    ? { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } : process.env;
  const result = spawnSync(process.execPath, ['ev.cjs', join(run, 'cmp.png'), ...args], {
    cwd: join(root, 'refine'), stdio: 'inherit', env,
  });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
} else if (process.argv[2] === 'originals') {
  for (const row of rows) {
    const { json, bin } = glb(join(root, 'refine/orig-bld', `${row.short}.glb`));
    console.log(JSON.stringify({ short: row.short,
      meshes: json.meshes.map(mesh => ({ name: mesh.name, parts: mesh.primitives.map(p => {
        const a = json.accessors[p.attributes.POSITION];
        return { material: p.material, count: a.count, min: a.min, max: a.max, components: components(json, bin, p) };
      }) })),
    }));
  }
} else {
  for (const row of rows) {
    const { json, bytes, bin } = glb(join(refined, basename(row.path)));
    const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const a of positions) {
      const view = json.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw Error(`${row.short}: nonfinite position`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    const hashes = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      return createHash('sha256').update(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex').slice(0, 12);
    });
    const valid = points <= 6000 && bytes.length <= 300000 && hashes.length <= 6
      && actual.every((v, i) => Math.abs(v - target[i]) < 0.000002)
      && Math.abs(min[1]) < 0.000002 && Math.abs(min[0] + max[0]) < 0.000002
      && Math.abs(min[2] + max[2]) < 0.000002;
    console.log(JSON.stringify({ short: row.short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2),
      points, textures: hashes.length, size: actual.map(n => +n.toFixed(7)), floor: +min[1].toFixed(7),
      centered: [min[0] + max[0], min[2] + max[2]].map(n => +n.toFixed(7)), textureHashes: hashes, valid }));
    if (!valid) process.exitCode = 1;
  }
}
