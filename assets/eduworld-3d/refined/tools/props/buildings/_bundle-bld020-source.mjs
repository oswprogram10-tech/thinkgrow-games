// Retain the catalog shells and equipment exactly, including the open fronts,
// individual members, flat panes, partial roofs and the compressed-air cutaway.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

async function source(row) {
  const candidates = [ORIGINALS + row.short + '.glb'];
  if (row.path) candidates.push(fileURLToPath(new URL('../../../../../../' + row.path, import.meta.url)));
  for (const path of candidates) {
    try { return await readFile(path); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  throw new Error('Missing untouched catalog source for ' + row.short);
}

function connected(P, start, end) {
  const parent = new Map(), owner = new Map();
  const root = (v) => { let r = v; while (parent.get(r) !== r) r = parent.get(r); while (v !== r) { const n = parent.get(v); parent.set(v, r); v = n; } return r; };
  for (let i = start; i < end; i += 3) {
    parent.set(i, i);
    for (let j = i; j < i + 3; j++) {
      const key = P.slice(j * 3, j * 3 + 3).map(v => v.toFixed(5)).join(',');
      if (owner.has(key)) parent.set(root(i), root(owner.get(key)));
      else owner.set(key, i);
    }
  }
  const groups = new Map();
  for (let i = start; i < end; i += 3) {
    const r = root(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(i, i + 1, i + 2);
  }
  return [...groups.values()];
}

export async function retainOriginal(row, chooseMaterial) {
  const bytes = await source(row), length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = 28 + length;
  const floats = (id) => {
    const a = gltf.accessors[id], v = gltf.bufferViews[a.bufferView];
    if (a.componentType !== 5126 || v.byteStride) throw new Error('Unexpected original layout');
    const width = { VEC3: 3, VEC4: 4 }[a.type];
    return Array.from(new Float32Array(bytes.buffer, bytes.byteOffset + bin + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * width));
  };
  const descriptions = [];
  for (const [pi, primitive] of gltf.meshes[0].primitives.entries()) {
    const P = floats(primitive.attributes.POSITION), N = floats(primitive.attributes.NORMAL), C = floats(primitive.attributes.COLOR_0);
    const count = P.length / 3;
    // The original meshes are triangle soups. Deduplicate only equal position
    // AND normal, preserving every hard edge and each separate source piece.
    for (let first = 0; first < count;) {
      const color = C.slice(first * 4, first * 4 + 4);
      let end = first + 3;
      const fixedBox = pi === 0 && first < 360 || pi === 1 && first < 144 || pi === 2;
      if (fixedBox) end = Math.min(count, first + 36);
      else while (end < count && color.every((v, k) => Math.abs(v - C[end * 4 + k]) < 1e-5)) end += 3;
      const groups = fixedBox ? [Array.from({ length: end - first }, (_, j) => first + j)] : connected(P, first, end);
      for (const vertices of groups) {
        const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (const v of vertices) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[v * 3 + k]); max[k] = Math.max(max[k], P[v * 3 + k]); }
        const info = { primitive: pi, first, color, min, max, center: min.map((v, k) => (v + max[k]) / 2) };
        const material = chooseMaterial(info), seen = new Map(), positions = [], normals = [], uvs = [], indices = [];
        for (const v of vertices) {
          const p = P.slice(v * 3, v * 3 + 3), n = N.slice(v * 3, v * 3 + 3), key = [...p, ...n].map(x => x.toFixed(6)).join(',');
          if (!seen.has(key)) {
            seen.set(key, positions.length / 3); positions.push(...p); normals.push(...n);
            const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
            uvs.push(p[axis === 0 ? 2 : 0], p[axis === 1 ? 2 : 1]);
          }
          indices.push(seen.get(key));
        }
        allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
        descriptions.push({ ...info, points: positions.length / 3 });
      }
      first = end;
    }
  }
  return descriptions;
}
