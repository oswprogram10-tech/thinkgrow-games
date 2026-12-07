// Preserve the source characters' exact poses, silhouettes and per-face colours.
// Their triangle soups are welded at smooth bevels before adding fine details.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const dims = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const unit = a => { const d = Math.hypot(...a) || 1; return a.map(v => v / d); };
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const keyOf = a => a.map(v => v.toFixed(5)).join(',');

export function sourceOf(short) {
  const bytes = readFileSync(SOURCE + short + '.glb');
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(28 + length);
  const read = index => {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const n = dims[a.type], size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * size) + k * size;
      if (a.componentType === 5126) return bin.readFloatLE(offset);
      const x = a.componentType === 5121 ? bin.readUInt8(offset) : a.componentType === 5123 ? bin.readUInt16LE(offset) : bin.readUInt32LE(offset);
      return x / (a.normalized ? (size === 1 ? 255 : 65535) : 1);
    }));
  };
  const components = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const P = read(primitive.attributes.POSITION), N = read(primitive.attributes.NORMAL);
    const C = read(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : read(primitive.indices).flat();
    const vertices = new Map(), verts = [], triangles = [];
    for (let i = 0; i < I.length; i += 3) {
      const tri = I.slice(i, i + 3).map(j => {
        const key = keyOf([...P[j], ...C[j]]);
        let index = vertices.get(key);
        if (index === undefined) { index = verts.length; vertices.set(key, index); verts.push({ p: P[j], c: C[j], normals: [] }); }
        if (!verts[index].normals.some(n => dot(n, N[j]) > 0.99999)) verts[index].normals.push(N[j]);
        return { index, normal: N[j] };
      });
      triangles.push(tri);
    }
    const parents = verts.map((_, i) => i);
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    for (const t of triangles) for (let k = 1; k < 3; k++) parents[root(t[k].index)] = root(t[0].index);
    const groups = new Map();
    for (const tri of triangles) { const r = root(tri[0].index); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(tri); }
    for (const tris of groups.values()) {
      const part = { positions: [], normals: [], uvs: [], indices: [], color: verts[tris[0][0].index].c.slice(0, 3), sourceMaterial: primitive.material };
      const welded = new Map();
      for (const tri of tris) for (const corner of tri) {
        const v = verts[corner.index], ns = v.normals;
        const included = new Set(ns.flatMap((n, i) => dot(n, corner.normal) > 0.58 ? [i] : []));
        // Transitive smoothing joins the two edges of a bevel but keeps 90-degree bare edges crisp.
        let changed = true;
        while (changed) { changed = false; for (let i = 0; i < ns.length; i++) if (!included.has(i) && [...included].some(j => dot(ns[i], ns[j]) > 0.58)) { included.add(i); changed = true; } }
        const normal = unit([...included].reduce((sum, i) => sum.map((x, k) => x + ns[i][k]), [0, 0, 0]));
        const key = corner.index + ':' + keyOf(normal);
        let index = welded.get(key);
        if (index === undefined) {
          index = part.positions.length / 3; welded.set(key, index);
          part.positions.push(...v.p); part.normals.push(...normal);
          // Triplanar projection on the dominant surface, in metres.
          const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
          const axes = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1];
          part.uvs.push(v.p[axes[0]] * 5, v.p[axes[1]] * 5);
        }
        part.indices.push(index);
      }
      updateBox(part);
      components.push(part);
    }
  }
  return { components, nodes: gltf.nodes, colours: [...new Map(components.map(p => [keyOf(p.color), p.color])).values()] };
}

export function updateBox(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
  return part;
}

export function addSource(source, materialFor) {
  for (const part of source.components) { part.material = materialFor(part); allParts().push(part); }
}

export function fitExactly(row) {
  const parts = allParts();
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  // An exterior label or woven panel can define the physical envelope too.
  // Include just those extremal surfaces in the runner's solid size check.
  for (const p of parts) if (p.decal && [0, 1, 2].some(k => Math.abs(p.box.min[k] - min[k]) < 1e-9 || Math.abs(p.box.max[k] - max[k]) < 1e-9)) p.decal = false;
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    updateBox(p);
  }
}

export function componentSummary(source) {
  return source.components.map((p, index) => ({ index, rgb: p.color.map(v => Math.round(v * 255)), points: p.positions.length / 3,
    min: p.box.min.map(v => +v.toFixed(4)), max: p.box.max.map(v => +v.toFixed(4)) }));
}
