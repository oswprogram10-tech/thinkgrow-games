// Read-only geometry and budget report for this bundle.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const SHORTS = ['bld-cct-l18-08-a-v1', 'bld-cct-l18-08-b-v1', 'bld-cct-l18-09-a-v1', 'bld-cct-l18-09-b-v1'];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[r + k * 4] * b[k + c * 4], 0);
});
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1];
}
const at = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]);
const f = p => p.map(v => +v.toFixed(5));
export function inspect(path, verbose = false) {
  const data = readFileSync(path), jsonSize = data.readUInt32LE(12);
  const g = JSON.parse(data.subarray(20, 20 + jsonSize).toString());
  const binary = data.subarray(28 + jsonSize);
  const points = g.meshes.reduce((s, m) => s + m.primitives.reduce((t, p) => t + g.accessors[p.attributes.POSITION].count, 0), 0);
  const globalMin = [Infinity, Infinity, Infinity], globalMax = [-Infinity, -Infinity, -Infinity], pieces = [];
  const visit = (index, parent) => {
    const node = g.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of g.meshes[node.mesh].primitives) {
      const a = g.accessors[p.attributes.POSITION], v = g.bufferViews[a.bufferView];
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], vertices = [];
      for (let i = 0; i < a.count; i++) {
        const o = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12);
        const q = at(world, [binary.readFloatLE(o), binary.readFloatLE(o + 4), binary.readFloatLE(o + 8)]);
        vertices.push(q);
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); }
      }
      for (let k = 0; k < 3; k++) { globalMin[k] = Math.min(globalMin[k], lo[k]); globalMax[k] = Math.max(globalMax[k], hi[k]); }
      pieces.push({ name: node.name || g.meshes[node.mesh].name || index, mat: p.material, points: a.count, min: f(lo), max: f(hi) });
      if (verbose && p.attributes.COLOR_0 !== undefined) {
        const ca = g.accessors[p.attributes.COLOR_0], cv = g.bufferViews[ca.bufferView];
        const cs = ca.type === 'VEC4' ? 4 : 3, bytes = ca.componentType === 5126 ? 4 : ca.componentType === 5123 ? 2 : 1;
        const colors = vertices.map((_, i) => [0, 1, 2].map(k => {
          const co = (cv.byteOffset || 0) + (ca.byteOffset || 0) + i * (cv.byteStride || cs * bytes) + k * bytes;
          return bytes === 4 ? binary.readFloatLE(co) : bytes === 2 ? binary.readUInt16LE(co) / 65535 : binary.readUInt8(co) / 255;
        }));
        const parent = vertices.map((_, i) => i), root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
        const join = (a, b) => { parent[root(a)] = root(b); }, keys = new Map();
        for (let i = 0; i < vertices.length; i++) {
          const key = vertices[i].map(v => v.toFixed(4)).join(',') + ':' + colors[i].map(v => v.toFixed(3)).join(',');
          if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
        }
        let indices = vertices.map((_, i) => i);
        if (p.indices !== undefined) {
          const ia = g.accessors[p.indices], iv = g.bufferViews[ia.bufferView], b = ia.componentType === 5125 ? 4 : 2;
          indices = Array.from({ length: ia.count }, (_, i) => b === 4 ? binary.readUInt32LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * b) : binary.readUInt16LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * b));
        }
        for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
        const groups = new Map();
        for (let i = 0; i < vertices.length; i++) {
          const id = root(i); if (!groups.has(id)) groups.set(id, []); groups.get(id).push(i);
        }
        for (const ids of groups.values()) {
          const component = { component: true, mat: p.material, points: ids.length,
            color: f(colors[ids[0]]), min: f([0, 1, 2].map(k => Math.min(...ids.map(i => vertices[i][k])))),
            max: f([0, 1, 2].map(k => Math.max(...ids.map(i => vertices[i][k])))) };
          if (process.argv.includes('--landmarks') && (ids.length === 18 || component.min[1] > 3 && component.max[2] > 4.9)) {
            component.vertices = [...new Set(ids.map(i => JSON.stringify(f(vertices[i]))))].map(s => JSON.parse(s));
          }
          pieces.push(component);
        }
      }
    }
    for (const child of node.children || []) visit(child, world);
  };
  for (const root of g.scenes[g.scene || 0].nodes) visit(root, identity());
  const result = { file: path.split('/').pop(), KB: +(data.length / 1024).toFixed(2), points, textures: g.textures?.length || 0,
    min: f(globalMin), max: f(globalMax), size: f([globalMax[0] - globalMin[0], globalMax[2] - globalMin[2], globalMax[1] - globalMin[1]]) };
  console.log(JSON.stringify(result));
  if (verbose) {
    console.log('MATERIALS', JSON.stringify(g.materials.map((m, i) => ({ index: i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
    for (const piece of pieces) console.log(JSON.stringify(piece));
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original');
  for (const short of SHORTS) inspect(original
    ? `${RUN}/refine/orig-bld/${short}.glb`
    : fileURLToPath(new URL(`../../../ew3d-${short}.glb`, import.meta.url)), original);
}
