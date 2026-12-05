import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${scratch}/oc/runs/bld305/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const source = process.argv.includes('--source');
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const row = i % 4, col = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1];
}
const apply = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
const f = a => a.map(v => +v.toFixed(4)).join(',');
let textureHashes;
for (const [id, short, library, name, width, depth, height] of rows) {
  const bytes = readFileSync(source ? `${scratch}/refine/orig-bld/${short}.glb` : resolve(refined, basename(library)));
  const length = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + length).toString()), bin = bytes.subarray(length + 28);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0, finite = true;
  if (source) {
    console.log(`\n${short} ${name}`);
    console.log(gltf.materials.map((m, i) => `${i}: ${m.name} ${JSON.stringify(m.pbrMetallicRoughness)} ${m.alphaMode || ''}`).join('\n'));
  }
  function visit(index, parent) {
    const node = gltf.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of gltf.meshes[node.mesh].primitives) {
      const a = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
      if (!source) for (const attribute of ['POSITION', 'NORMAL', 'TEXCOORD_0']) {
        const accessor = gltf.accessors[primitive.attributes[attribute]], v = gltf.bufferViews[accessor.bufferView];
        const components = accessor.type === 'VEC2' ? 2 : 3;
        for (let i = 0; i < accessor.count; i++) for (let k = 0; k < components; k++) {
          if (!Number.isFinite(bin.readFloatLE((v.byteOffset || 0) + (accessor.byteOffset || 0) +
            i * (v.byteStride || components * 4) + k * 4))) finite = false;
        }
      }
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      points += a.count;
      for (let i = 0; i < a.count; i++) {
        const p = apply(world, [0, 1, 2].map(k => bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4)));
        for (let k = 0; k < 3; k++) {
          lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]);
          min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
        }
      }
      if (source) console.log(`${node.name || index} m${primitive.material} (${a.count}p) [${f(lo)}] [${f(hi)}]`);
      if (source && process.argv.includes('--detail') && short.includes('-02-')) {
        const ca = gltf.accessors[primitive.attributes.COLOR_0], cv = gltf.bufferViews[ca.bufferView];
        const ia = gltf.accessors[primitive.indices], iv = gltf.bufferViews[ia.bufferView];
        const read = (v, a, i, k = 0) => {
          const n = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1;
          const count = a.type === 'VEC4' ? 4 : a.type === 'VEC3' ? 3 : 1;
          const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * count) + k * n;
          return a.componentType === 5126 ? bin.readFloatLE(offset) : a.componentType === 5125 ? bin.readUInt32LE(offset) : a.componentType === 5123 ? bin.readUInt16LE(offset) : bin.readUInt8(offset) / (a.normalized ? 255 : 1);
        };
        const positions = [], colors = [], parents = [], keys = new Map();
        const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
        for (let i = 0; i < a.count; i++) {
          const p = apply(world, [0, 1, 2].map(k => read(view, a, i, k))), c = [0, 1, 2].map(k => read(cv, ca, i, k));
          positions.push(p); colors.push(c); parents.push(i);
          const key = [...p, ...c].map(v => v.toFixed(5)).join(',');
          if (keys.has(key)) parents[i] = root(keys.get(key)); else keys.set(key, i);
        }
        for (let i = 0; i < ia.count; i += 3) {
          const tri = [0, 1, 2].map(k => read(iv, ia, i + k));
          for (const index of tri.slice(1)) parents[root(index)] = root(tri[0]);
        }
        const components = new Map();
        for (let i = 0; i < a.count; i++) {
          const r = root(i); if (!components.has(r)) components.set(r, []); components.get(r).push(i);
        }
        for (const indices of components.values()) {
          const low = [0, 1, 2].map(k => Math.min(...indices.map(i => positions[i][k])));
          const high = [0, 1, 2].map(k => Math.max(...indices.map(i => positions[i][k])));
          console.log(`  ${indices.length}p c[${f(colors[indices[0]])}] [${f(low)}] [${f(high)}]`);
          if (process.argv.includes('--vertices') && (low[1] > 2.7 || (primitive.material === 2 && low[1] > 1))) {
            console.log(`    ${[...new Set(indices.map(i => f(positions[i])))].join(' | ')}`);
          }
        }
      }
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const node of gltf.scenes[gltf.scene || 0].nodes) visit(node, identity);
  const size = max.map((v, k) => v - min[k]);
  const hashes = (gltf.images || []).map(image => {
    const v = gltf.bufferViews[image.bufferView];
    return createHash('sha256').update(bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)).digest('hex');
  });
  const target = [+width, +height, +depth];
  const ok = finite && bytes.length <= 700 * 1024 && points <= 15000 && hashes.length <= 6 &&
    size.every((v, k) => Math.abs(v - target[k]) < 1e-5) && Math.abs(min[1]) < 1e-5 &&
    Math.abs(min[0] + max[0]) < 1e-5 && Math.abs(min[2] + max[2]) < 1e-5 &&
    (!textureHashes || hashes.every((hash, i) => hash === textureHashes[i]));
  if (!source) {
    textureHashes ??= hashes;
    const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', `building-${short}.json`), 'utf8'));
    if (!manifest[id] || manifest[id].file !== basename(library)) throw Error(`Invalid manifest: ${short}`);
    if (!ok) process.exitCode = 1;
  }
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${hashes.length} textures; ${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)} (catalog ${width} x ${depth} x ${height}), floor at ${min[1].toFixed(4)}; bounds [${f(min)}] [${f(max)}]; ${source ? 'SOURCE' : ok ? 'PASS' : 'FAIL'}`);
}
