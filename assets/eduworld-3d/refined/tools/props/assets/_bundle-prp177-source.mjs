// Preserve each vehicle's own vertex palette, wheel geometry, cab slope and end identity.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const r5 = n => Math.round(n * 1e5) / 1e5;
export const bounds = P => ({
  min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))),
});

// A compact softly shaded bevel: 24 shared points, six inset faces, twelve edge
// chamfers and eight corner triangles. Suitable for very small library vehicles.
export function softBox(material, x, y, z, w, h, d, radius = 0.006) {
  const half = [w / 2, h / 2, d / 2], center = [x, y, z];
  const r = Math.max(0.00005, Math.min(radius, ...half.map(v => v * 0.8)));
  const positions = [], normals = [], uvs = [], indices = [], ids = new Map();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz];
    for (let axis = 0; axis < 3; axis++) {
      ids.set([...s, axis].join(','), positions.length / 3);
      const p = half.map((v, k) => center[k] + s[k] * (v - (k === axis ? 0 : r)));
      const n = [0, 0, 0]; n[axis] = s[axis];
      positions.push(...p); normals.push(...n);
      uvs.push(...(axis === 0 ? [p[2], p[1]] : axis === 1 ? [p[0], p[2]] : [p[0], p[1]]));
    }
  }
  const id = (s, axis) => ids.get([...s, axis].join(','));
  function polygon(poly, outward, faceCenter = false) {
    const a = positions.slice(poly[0] * 3, poly[0] * 3 + 3);
    const u = positions.slice(poly[1] * 3, poly[1] * 3 + 3).map((v, k) => v - a[k]);
    const v = positions.slice(poly[2] * 3, poly[2] * 3 + 3).map((n, k) => n - a[k]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (cross.reduce((sum, n, k) => sum + n * outward[k], 0) < 0) poly.reverse();
    if (faceCenter) {
      const at = [0, 1, 2].map(k => poly.reduce((sum, i) => sum + positions[i * 3 + k], 0) / poly.length);
      const index = positions.length / 3;
      positions.push(...at); normals.push(...outward);
      uvs.push(...[0, 1].map(k => poly.reduce((sum, i) => sum + uvs[i * 2 + k], 0) / poly.length));
      for (let i = 0; i < poly.length; i++) indices.push(index, poly[i], poly[(i + 1) % poly.length]);
      return;
    }
    for (let i = 1; i < poly.length - 1; i++) indices.push(poly[0], poly[i], poly[i + 1]);
  }
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const other = [0, 1, 2].filter(k => k !== axis), normal = [0, 0, 0]; normal[axis] = sign;
    const poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(pair => {
      const s = [0, 0, 0]; s[axis] = sign; other.forEach((k, i) => { s[k] = pair[i]; }); return id(s, axis);
    });
    polygon(poly, normal, w > 0.8 && h > 0.8 && d > 1.4);
  }
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
    const t = 3 - a - b;
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const low = [0, 0, 0], high = [0, 0, 0], outward = [0, 0, 0];
      low[a] = high[a] = sa; low[b] = high[b] = sb; low[t] = -1; high[t] = 1;
      outward[a] = sa; outward[b] = sb;
      polygon([id(low, a), id(high, a), id(high, b), id(low, b)], outward);
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz]; polygon([id(s, 0), id(s, 1), id(s, 2)], s);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

export function readOriginal(short) {
  const data = readFileSync(ORIGINALS + short + '.glb');
  const length = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + length).toString());
  const binary = data.subarray(28 + length);
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5126: 4, 5123: 2, 5121: 1 }[a.componentType];
    const read = { 5126: 'readFloatLE', 5123: 'readUInt16LE', 5121: 'readUInt8' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || bytes * width) + bytes * k) /
      (a.normalized ? (a.componentType === 5121 ? 255 : 65535) : 1)));
  }
  const colors = [], components = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = P.map((_, i) => i), seen = new Map();
    function root(x) {
      while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; }
      return x;
    }
    const join = (a, b) => { parent[root(a)] = root(b); };
    for (let i = 0; i < P.length; i++) {
      const key = P[i].map(r5).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const key = root(I[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...I.slice(i, i + 3));
    }
    for (const indices of groups.values()) {
      const materials = new Map();
      for (let i = 0; i < indices.length; i += 3) {
        const color = C[indices[i]].slice(0, 3).map(r5);
        let material = colors.findIndex(c => c.every((v, k) => Math.abs(v - color[k]) < 1e-5));
        if (material < 0) { material = colors.length; colors.push(color); }
        if (!materials.has(material)) materials.set(material, []);
        materials.get(material).push(...indices.slice(i, i + 3));
      }
      const box = bounds(indices.flatMap(i => P[i]));
      const center = box.min.map((v, k) => (v + box.max[k]) / 2);
      const size = box.min.map((v, k) => box.max[k] - v);
      const axisBox = materials.size === 1 && new Set(indices.map(i => P[i].map(r5).join(','))).size === 8 &&
        indices.every(i => P[i].every((v, k) => Math.abs(v - box.min[k]) < 1e-5 || Math.abs(v - box.max[k]) < 1e-5));
      components.push({ P, N, materials, box, center, size, axisBox });
    }
  }
  return { short, colors, components, nodes: gltf.nodes };
}

export function addOriginal(source) {
  for (const c of source.components) {
    // Round solid slabs and substantial boxes. Thin trim, rods, mixed-colour crates and
    // the sloping windshield retain their exact original topology and colour boundaries.
    if (c.axisBox && Math.min(...c.size) > 0.035) {
      const m = [...c.materials.keys()][0];
      const rad = Math.min(0.032, Math.min(...c.size) * 0.20);
      // Resolve source coplanarity while following the actual original renders:
      // ambulance roofs have ivory caps; rescue roofs have coloured centres and
      // ivory perimeter trim. Separate the hidden face by only 1.5 mm.
      const rescueRoof = source.short.includes('mountain-rescue');
      const cap = c.size[1] > 0.8 && source.components.some(other => other !== c && other.axisBox &&
        other.size[1] < 0.08 && other.size[0] > c.size[0] && Math.abs(other.center[2] - c.center[2]) < 0.0001 &&
        Math.abs(other.box.max[1] - c.box.max[1]) < 0.0001);
      const underlay = rescueRoof && c.size[1] < 0.08 && c.size[0] > 1 && source.components.some(other =>
        other.axisBox && other.size[1] > 0.8 && other.size[0] < c.size[0] &&
        Math.abs(other.center[2] - c.center[2]) < 0.0001 && Math.abs(other.box.max[1] - c.box.max[1]) < 0.0001);
      const inset = ((!rescueRoof && cap) || underlay) ? 0.0015 : 0;
      softBox(m, c.center[0], c.center[1] - inset / 2, c.center[2], c.size[0], c.size[1] - inset, c.size[2], rad);
    } else {
      for (const [material, indices] of c.materials) {
        const positions = indices.flatMap(i => c.P[i]);
        const normals = indices.flatMap(i => c.N[i]);
        const uvs = indices.flatMap(i => {
          const n = c.N[i].map(Math.abs), p = c.P[i];
          const axis = n.indexOf(Math.max(...n));
          return axis === 0 ? [p[2] / 0.6, p[1] / 0.6] : axis === 1 ? [p[0] / 0.6, p[2] / 0.6] : [p[0] / 0.6, p[1] / 0.6];
        });
        allParts().push({ material, positions, normals, uvs, indices: indices.map((_, i) => i),
          box: bounds(positions), ...(indices.length > 600 ? { decal: true } : {}) });
      }
    }
  }
}

// Weld coincident vertices within each part; preserve normals and UV seams.
export function finishGeometry(row, materials) {
  const parts = allParts();
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => bounds(p.positions).min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => bounds(p.positions).max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  if (scale.some(v => Math.abs(v - 1) > 0.00002)) throw new Error('Detail exceeded original bounds: ' + scale.join(', '));
  for (const p of parts) {
    const positions = [], normals = [], uvs = [], indices = [], lookup = new Map();
    for (const old of p.indices) {
      const pp = p.positions.slice(old * 3, old * 3 + 3).map((v, k) =>
        (v - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k]);
      const nn = p.normals.slice(old * 3, old * 3 + 3);
      const uv = materials[p.material].texture === undefined ? [0, 0] : p.uvs.slice(old * 2, old * 2 + 2);
      const key = [...pp, ...nn, ...uv].map(v => Math.round(v * 1e7)).join(',');
      if (!lookup.has(key)) {
        lookup.set(key, positions.length / 3); positions.push(...pp); normals.push(...nn); uvs.push(...uv);
      }
      indices.push(lookup.get(key));
    }
    Object.assign(p, { positions, normals, uvs, indices, box: bounds(positions) });
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error('Hard point budget exceeded: ' + points);
  return points;
}
