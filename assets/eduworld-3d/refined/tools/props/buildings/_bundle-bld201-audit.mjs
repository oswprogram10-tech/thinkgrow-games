import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld201';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export const rows = () => readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const data = readFileSync(path);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString('utf8'));
  return { json, data };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const m = Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return m;
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * z * w) * s[0], (2 * x * z - 2 * y * w) * s[0], 0,
    (2 * x * y - 2 * z * w) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * x * w) * s[1], 0,
    (2 * x * z + 2 * y * w) * s[2], (2 * y * z - 2 * x * w) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0, ...t, 1];
}
const point = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
const f = a => a.map(v => +v.toFixed(5));

function geometry(json) {
  const parts = [];
  const visit = (index, parent) => {
    const node = json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of json.meshes[node.mesh].primitives) {
      const a = json.accessors[p.attributes.POSITION], corners = [];
      for (const x of [a.min[0], a.max[0]]) for (const y of [a.min[1], a.max[1]]) for (const z of [a.min[2], a.max[2]]) corners.push(point(world, [x, y, z]));
      const min = [0, 1, 2].map(k => Math.min(...corners.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...corners.map(p => p[k])));
      parts.push({ name: node.name || json.meshes[node.mesh].name || index, material: p.material, points: a.count, min, max });
    }
    (node.children || []).forEach(c => visit(c, world));
  };
  (json.scenes[json.scene || 0].nodes || []).forEach(n => visit(n, identity()));
  return parts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original');
  for (const row of rows()) {
    const path = original ? join(ORIGINAL, row.short + '.glb') : join(REFINED, basename(row.path));
    const { json, data } = readGlb(path), parts = geometry(json);
    const points = (json.meshes || []).reduce((n, mesh) => n + mesh.primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0), 0);
    const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.max[k])));
    console.log(JSON.stringify({ short: row.short, KB: +(data.length / 1024).toFixed(2), bytes: data.length, points, textures: json.textures?.length || 0, min: f(min), max: f(max), size: f([max[0] - min[0], max[2] - min[2], max[1] - min[1]]), entrance: row.entrance }));
    if (original) {
      console.log('MATERIALS', JSON.stringify(json.materials));
      for (const p of parts) console.log(JSON.stringify({ ...p, min: f(p.min), max: f(p.max) }));
    } else {
      if (points > 10000 || data.length > 450 * 1024 || (json.textures?.length || 0) > 6) throw Error(`Budget exceeded: ${row.short}`);
      const measured = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      if (measured.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 0.00002) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error(`Exact bounds failed: ${row.short}`);
    }
  }
}
