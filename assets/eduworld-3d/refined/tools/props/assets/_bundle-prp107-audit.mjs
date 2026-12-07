import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp107';
const originals = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file, name, w: +w, d: +d, h: +h };
});
const original = process.argv[2] === 'original';
let failed = false;
let sharedTextureHashes;
for (const row of rows) {
  const file = original ? join(originals, row.short + '.glb') : join(refined, basename(row.file));
  const buffer = readFileSync(file);
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString());
  const binStart = 20 + buffer.readUInt32LE(12) + 8;
  const decode = (index, sourceJson = json, sourceBuffer = buffer) => {
    const sourceBinStart = 20 + sourceBuffer.readUInt32LE(12) + 8;
    const a = sourceJson.accessors[index], v = sourceJson.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const val = sourceBuffer[read](sourceBinStart + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes);
      return a.normalized ? val / (a.componentType === 5121 ? 255 : 65535) : val;
    }));
  };
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const positions = [...new Set(primitives.map(p => p.attributes.POSITION))].map(i => json.accessors[i]);
  const points = positions.reduce((sum, accessor) => sum + accessor.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const textures = json.textures?.length || 0;
  let originalPigmentsMatched = true, sharedTexturesIdentical = true;
  if (!original) {
    const sourceBuffer = readFileSync(join(originals, row.short + '.glb'));
    const sourceJson = JSON.parse(sourceBuffer.subarray(20, 20 + sourceBuffer.readUInt32LE(12)).toString());
    const originalColors = sourceJson.meshes.flatMap(m => m.primitives).flatMap(p => decode(p.attributes.COLOR_0, sourceJson, sourceBuffer));
    const check = [0, 1, ...(row.short.includes('cabinet') || row.short.endsWith('003') ? [2] : [4]), ...(row.short === 'interior-cabinet-003' ? [7] : [])];
    originalPigmentsMatched = check.every(index => {
      const color = json.materials[index].pbrMetallicRoughness.baseColorFactor;
      return originalColors.some(c => color.slice(0, 3).every((v, k) => Math.abs(v - c[k]) < 1e-8));
    });
    const hashes = json.images.map(image => {
      const view = json.bufferViews[image.bufferView];
      return createHash('sha256').update(buffer.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength)).digest('hex');
    });
    if (!sharedTextureHashes) sharedTextureHashes = hashes;
    sharedTexturesIdentical = hashes.every((hash, i) => hash === sharedTextureHashes[i]);
  }
  const ok = original || (points <= 6000 && buffer.length <= 300000 && textures <= 6 && originalPigmentsMatched && sharedTexturesIdentical &&
    size.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.00001) &&
    Math.abs(min[1]) < 0.00001 && Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001);
  if (!ok) failed = true;
  console.log(JSON.stringify({ short: row.short, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), points, textures, min, max, size, catalog: [row.w, row.d, row.h], ok,
    ...(!original ? { originalPigmentsMatched, sharedTexturesIdentical } : {}),
    ...(original ? {
      materials: json.materials.map((m, i) => ({ i, name: m.name, pbr: m.pbrMetallicRoughness })),
      nodes: json.nodes,
      parts: primitives.map(p => {
        const points = decode(p.attributes.POSITION);
        const colors = p.attributes.COLOR_0 === undefined ? points.map(() => [1, 1, 1, 1]) : decode(p.attributes.COLOR_0);
        const groups = new Map();
        points.forEach((point, i) => {
          const key = colors[i].map(v => +v.toFixed(5)).join(',');
          if (!groups.has(key)) groups.set(key, { color: colors[i], count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
          const group = groups.get(key); group.count++;
          point.forEach((v, k) => { group.min[k] = Math.min(group.min[k], v); group.max[k] = Math.max(group.max[k], v); });
        });
        const parent = points.map((_, i) => i), seen = new Map();
        const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
        const connect = (a, b) => { parent[root(a)] = root(b); };
        points.forEach((point, i) => {
          const key = point.map(v => v.toFixed(6)).join(',');
          if (seen.has(key)) connect(i, seen.get(key)); else seen.set(key, i);
        });
        const indices = p.indices === undefined ? points.map((_, i) => i) : decode(p.indices).flat();
        for (let i = 0; i < indices.length; i += 3) { connect(indices[i], indices[i + 1]); connect(indices[i], indices[i + 2]); }
        const components = new Map();
        points.forEach((point, i) => {
          const key = root(i);
          if (!components.has(key)) components.set(key, { color: colors[i].slice(0, 3).map(v => +v.toFixed(5)), count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
          const c = components.get(key); c.count++;
          point.forEach((v, k) => { c.min[k] = Math.min(c.min[k], +v.toFixed(5)); c.max[k] = Math.max(c.max[k], +v.toFixed(5)); });
        });
        return { material: p.material, colors: [...groups.values()], components: [...components.values()] };
      })
    } : {})
  }));
}
if (failed) process.exitCode = 1;
