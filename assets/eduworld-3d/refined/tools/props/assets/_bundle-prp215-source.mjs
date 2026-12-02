// The six prp215 figures use vertex colours multiplied by white material factors.
// Read each file independently: its pose, body-part bounds and palette are the
// authority, including the different skin/hair colours of the two variants.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const colorKey = c => c.map(v => Math.round(v * 255)).join('/');

export function readOriginal(short) {
  const bytes = readFileSync(`${ROOT}${short}.glb`);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [size, read] = types[a.componentType], width = widths[a.type];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * width) + k * size;
      const v = bin[read](offset);
      return a.normalized ? v / (2 ** (size * 8) - 1) : v;
    }));
  };
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const vertexColors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const material = json.materials[primitive.material];
    const factor = material.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const colors = vertexColors.map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = [...p.map(v => v.toFixed(5)), ...colors[i].map(v => v.toFixed(4))].join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)], color = colors[ids[0]];
      if (ids.some(i => colors[i].some((v, k) => Math.abs(v - color[k]) > 0.001))) throw Error(`${short}: multicolour source component`);
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({
        color, materialName: material.name, positions, normals, sourceIndices,
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
      });
    }
  }
  return { components, materials: json.materials, nodes: json.nodes };
}

export function sourcePart(c, material) {
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map(), sums = [];
  for (const old of c.sourceIndices) {
    const p = c.positions[old], n = c.normals[old], key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => {
      const length = Math.hypot(...sums[i]) || 1;
      return n.reduce((s, v, k) => s + v * sums[i][k] / length, 0) > 0.55;
    });
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0);
      const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      uvs.push(p[axis === 0 ? 2 : 0] / 0.085, p[axis === 1 ? 2 : 1] / 0.085);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => { const length = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / length; });
  return { material, positions, normals, uvs, indices, box: { min: [...c.min], max: [...c.max] } };
}

// Intersect an axis-parallel ray with a source body/equipment component. Details
// follow the actual curved surface rather than its enclosing rectangular box.
export function surface(c, a, b, axis = 2, back = false) {
  const axes = [0, 1, 2].filter(k => k !== axis), [u, v] = axes;
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [p, q, r] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (q[v] - r[v]) * (p[u] - r[u]) + (r[u] - q[u]) * (p[v] - r[v]);
    if (Math.abs(det) < 1e-12) continue;
    const s = ((q[v] - r[v]) * (a - r[u]) + (r[u] - q[u]) * (b - r[v])) / det;
    const t = ((r[v] - p[v]) * (a - r[u]) + (p[u] - r[u]) * (b - r[v])) / det;
    if (s < -1e-5 || t < -1e-5 || s + t > 1.00001) continue;
    const h = s * p[axis] + t * q[axis] + (1 - s - t) * r[axis];
    best = back ? Math.min(best, h) : Math.max(best, h);
  }
  return Number.isFinite(best) ? best : back ? c.min[axis] : c.max[axis];
}

export function bounds(parts) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  return { min, max };
}

export function fitCatalog(row, components) {
  const min = [0, 1, 2].map(k => Math.min(...components.map(c => c.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...components.map(c => c.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      // An ink mark on the tip of a microphone must not enlarge the figure.
      const value = p.sourceIndex === undefined ? Math.max(min[k], Math.min(max[k], p.positions[i + k])) : p.positions[i + k];
      p.positions[i + k] = (value - origin[k]) * scale[k];
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = bounds([p]);
    if (p.sourceIndex !== undefined) {
      const c = components[p.sourceIndex];
      for (let k = 0; k < 3; k++) {
        if (Math.abs((p.box.max[k] - p.box.min[k]) / c.size[k] - scale[k]) > 0.001) throw Error(`${row.short}: source part ${p.sourceIndex} changed size`);
        if (Math.abs((p.box.max[k] + p.box.min[k]) / 2 - (c.center[k] - origin[k]) * scale[k]) > 0.0001) throw Error(`${row.short}: source part ${p.sourceIndex} moved`);
      }
    }
  }
  const fitted = bounds(allParts()), expected = [row.w, row.h, row.d];
  if (expected.some((v, k) => Math.abs(v - (fitted.max[k] - fitted.min[k])) > 1e-6) || Math.abs(fitted.min[1]) > 1e-6) throw Error(`${row.short}: catalog bounds failed`);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  return points;
}
