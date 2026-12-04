import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = readFileSync(`${ROOT}/oc/runs/bld102/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const bytes = readFileSync(path);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  return { bytes, json };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const c = Math.floor(i / 4), r = i % 4;
    return a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1], [tx, ty, tz] = node.translation || [0, 0, 0];
  return [(1 - 2 * (y*y+z*z))*sx, 2*(x*y+z*w)*sx, 2*(x*z-y*w)*sx, 0,
    2*(x*y-z*w)*sy, (1-2*(x*x+z*z))*sy, 2*(y*z+x*w)*sy, 0,
    2*(x*z+y*w)*sz, 2*(y*z-x*w)*sz, (1-2*(x*x+y*y))*sz, 0, tx, ty, tz, 1];
}
const point = (m, p) => [0, 1, 2].map(k => m[k]*p[0]+m[4+k]*p[1]+m[8+k]*p[2]+m[12+k]);
const rounded = a => a.map(v => +v.toFixed(5));
export function inspect(path, detailed = false) {
  const { bytes, json: g } = readGlb(path), parts = [];
  function visit(index, parent) {
    const n = g.nodes[index], world = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const a = g.accessors[p.attributes.POSITION];
      const corners = Array.from({ length: 8 }, (_, i) => point(world, [0,1,2].map(k => (i & (1 << k)) ? a.max[k] : a.min[k])));
      const min = [0,1,2].map(k => Math.min(...corners.map(c => c[k])));
      const max = [0,1,2].map(k => Math.max(...corners.map(c => c[k])));
      parts.push({ name: n.name || g.meshes[n.mesh].name || index, material: p.material, points: a.count, min, max });
    }
    for (const child of n.children || []) visit(child, world);
  }
  for (const n of g.scenes[g.scene || 0].nodes) visit(n, identity());
  const min = [0,1,2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0,1,2].map(k => Math.max(...parts.map(p => p.max[k])));
  const result = {
    file: path.split('/').pop(), KB: +(bytes.length / 1024).toFixed(2),
    points: g.meshes.flatMap(m => m.primitives).reduce((sum,p) => sum + g.accessors[p.attributes.POSITION].count, 0),
    textures: g.textures?.length || 0, min: rounded(min), max: rounded(max),
    size: rounded([max[0]-min[0],max[2]-min[2],max[1]-min[1]]),
    materials: g.materials.map((m,i) => ({i,name:m.name,color:m.pbrMetallicRoughness?.baseColorFactor,metallic:m.pbrMetallicRoughness?.metallicFactor,alpha:m.alphaMode})),
  };
  if (detailed) result.parts = parts.map(p => ({ ...p, min: rounded(p.min), max: rounded(p.max) }));
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original');
  for (const row of rows) {
    const path = original ? `${ROOT}/refine/orig-bld/${row.short}.glb` : `${REFINED}/${row.path.split('/').pop()}`;
    console.log(JSON.stringify(inspect(path, process.argv.includes('--detail'))));
  }
}
