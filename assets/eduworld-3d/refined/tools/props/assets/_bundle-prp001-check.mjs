import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp001';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function inspect(file, components = false) {
  const bytes = readFileSync(file);
  const jsonSize = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize).toString('utf8'));
  const binStart = 28 + jsonSize;
  const summary = { bytes: statSync(file).size, KB: +(bytes.length / 1024).toFixed(2), points: 0, textures: gltf.textures?.length || 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const meshes = [];
  for (const [meshIndex, mesh] of (gltf.meshes || []).entries()) {
    const node = gltf.nodes?.find(n => n.mesh === meshIndex) || {};
    const translate = node.translation || [0, 0, 0];
    const scale = node.scale || [1, 1, 1];
    for (const p of mesh.primitives) {
      const a = gltf.accessors[p.attributes.POSITION];
      summary.points += a.count;
      const view = gltf.bufferViews[a.bufferView];
      const offset = binStart + (view.byteOffset || 0) + (a.byteOffset || 0);
      const stride = view.byteStride || 12;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bytes.readFloatLE(offset + i * stride + k * 4) * scale[k] + translate[k];
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
        summary.min[k] = Math.min(summary.min[k], v); summary.max[k] = Math.max(summary.max[k], v);
      }
      if (components) {
        const parent = Array.from({ length: a.count }, (_, i) => i), byPosition = new Map();
        const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
        const join = (i, j) => { parent[root(i)] = root(j); };
        for (let i = 0; i < a.count; i++) {
          const key = [0, 1, 2].map(k => bytes.readFloatLE(offset + i * stride + k * 4).toFixed(5)).join(',');
          if (byPosition.has(key)) join(i, byPosition.get(key)); else byPosition.set(key, i);
        }
        const ia = gltf.accessors[p.indices], iv = gltf.bufferViews[ia.bufferView];
        const io = binStart + (iv.byteOffset || 0) + (ia.byteOffset || 0), is = ia.componentType === 5125 ? 4 : 2;
        const ix = i => is === 4 ? bytes.readUInt32LE(io + i * is) : bytes.readUInt16LE(io + i * is);
        for (let i = 0; i < ia.count; i += 3) { join(ix(i), ix(i + 1)); join(ix(i), ix(i + 2)); }
        const groups = new Map();
        for (let i = 0; i < a.count; i++) {
          const key = root(i);
          if (!groups.has(key)) groups.set(key, { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], points: 0 });
          const g = groups.get(key); g.points++;
          for (let k = 0; k < 3; k++) { const v = bytes.readFloatLE(offset + i * stride + k * 4); g.min[k] = Math.min(g.min[k], v); g.max[k] = Math.max(g.max[k], v); }
        }
        const blocks = [];
        if (meshIndex === 0 && p === mesh.primitives[0]) for (let start = 0; start < 144; start += 36) {
          const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
          for (let i = start; i < start + 36; i++) for (let k = 0; k < 3; k++) { const v = bytes.readFloatLE(offset + i * stride + k * 4); mn[k] = Math.min(mn[k], v); mx[k] = Math.max(mx[k], v); }
          blocks.push({ min: mn.map(v => +v.toFixed(3)), max: mx.map(v => +v.toFixed(3)) });
        }
        meshes.push({ name: mesh.name || node.name || meshIndex, mat: gltf.materials?.[p.material]?.name, min: min.map(v => +v.toFixed(3)), max: max.map(v => +v.toFixed(3)), points: a.count, blocks, pieces: [...groups.values()].map(g => ({ min: g.min.map(v => +v.toFixed(3)), max: g.max.map(v => +v.toFixed(3)), points: g.points })) });
      }
    }
  }
  summary.size = [0, 2, 1].map(k => +(summary.max[k] - summary.min[k]).toFixed(5));
  summary.min = summary.min.map(v => +v.toFixed(5)); summary.max = summary.max.map(v => +v.toFixed(5));
  if (components) summary.components = meshes;
  return summary;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original');
  let failed = false;
  for (const row of rows) {
    const file = original ? `${ORIGINAL}/${row.short}.glb` : `${REFINED}/${row.path.split('/').pop()}`;
    const data = inspect(file, original);
    const expected = [row.w, row.d, row.h];
    const valid = data.points <= 6000 && data.bytes <= 300000 && data.textures <= 6 && data.size.every((n, i) => Math.abs(n - expected[i]) < 0.00002) && Math.abs(data.min[1]) < 0.00001 && Math.abs(data.min[0] + data.max[0]) < 0.00002 && Math.abs(data.min[2] + data.max[2]) < 0.00002;
    failed ||= !valid;
    console.log(JSON.stringify({ name: row.name, short: row.short, ...data, valid }));
  }
  if (!original && failed) process.exitCode = 1;
}
