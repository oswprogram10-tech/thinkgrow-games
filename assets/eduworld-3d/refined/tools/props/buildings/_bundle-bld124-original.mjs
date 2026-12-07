import { readFile } from 'node:fs/promises';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// Keep the authored roof surfaces, canopy slabs, individual posts, rotunda and
// raised roof pavilion. The source GLBs are triangle soups with linear colours.
export async function original(row) {
  const bytes = await readFile(`${ORIGINALS}${row.short}.glb`);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const stride = view.byteStride || components * size;
    const read = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5125 ? 'readUInt32LE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt8';
    return Array.from({ length: a.count * components }, (_, i) => binary[read](offset + Math.floor(i / components) * stride + (i % components) * size));
  }
  const meshes = json.meshes[0].primitives.map(p => ({
    positions: accessor(p.attributes.POSITION), normals: accessor(p.attributes.NORMAL),
    indices: accessor(p.indices),
  }));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) for (let i = 0; i < m.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], m.positions[i]); max[k] = Math.max(max[k], m.positions[i]);
  }
  const scales = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const m of meshes) m.positions = m.positions.map((v, i) => (v - center[i % 3]) * scales[i % 3]);

  function bounds(primitive, from, to) {
    const p = meshes[primitive].positions, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p[i * 3 + k]); hi[k] = Math.max(hi[k], p[i * 3 + k]);
    }
    return { min: lo, max: hi };
  }
  const roofs = [];
  function carry(primitive, from, to, material, { chunk = 36, roof = false, uv = 2 } = {}) {
    const source = meshes[primitive], made = [];
    for (let start = from; start < to; start += chunk) {
      const end = Math.min(to, start + chunk), positions = [], normals = [], uvs = [], indices = [], lookup = new Map();
      for (let i = 0; i < source.indices.length; i += 3) {
        const tri = source.indices.slice(i, i + 3);
        if (!tri.every(v => v >= start && v < end)) continue;
        for (const v of tri) {
          const p = source.positions.slice(v * 3, v * 3 + 3), n = source.normals.slice(v * 3, v * 3 + 3);
          const key = [...p, ...n].map(x => x.toFixed(6)).join(',');
          if (!lookup.has(key)) {
            lookup.set(key, positions.length / 3); positions.push(...p); normals.push(...n);
            const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
            uvs.push((axis === 0 ? p[2] : p[0]) / uv, (axis === 1 ? p[2] : p[1]) / uv);
          }
          indices.push(lookup.get(key));
        }
      }
      if (!positions.length) continue;
      const part = { material, positions, normals, uvs, indices, box: bounds(primitive, start, end) };
      allParts().push(part); made.push(part); if (roof) roofs.push(part);
    }
    return made;
  }
  function roofY(x, z) {
    let highest = -Infinity;
    for (const part of roofs) for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = part.indices.slice(i, i + 3).map(v => part.positions.slice(v * 3, v * 3 + 3));
      const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(den) < 1e-8) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
      if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) highest = Math.max(highest, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
    }
    return highest;
  }
  return { carry, bounds, roofY };
}
