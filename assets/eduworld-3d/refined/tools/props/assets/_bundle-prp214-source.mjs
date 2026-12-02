// Read the actual source of each figure: its colours are in COLOR_0, rather
// than the three white material factors. Connected shells retain each original
// body part's centre, size, pose and carried equipment without guessed anatomy.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox } from '../../kit.mjs';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const TYPES = {
  5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
  5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
};
export const bounds = (P) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max, centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
};
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
const pointKey = (p) => p.map(v => v.toFixed(5)).join(',');

export function loadSource(short, row) {
  const file = readFileSync(SOURCE + short + '.glb');
  const length = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + length));
  const bin = 28 + length;
  const read = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [bytes, method, denominator] = TYPES[a.componentType], width = WIDTH[a.type];
    const start = bin + (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count * width }, (_, i) => file[method](start + Math.floor(i / width) * stride + i % width * bytes) / (a.normalized ? denominator : 1));
  };
  const shells = [];
  for (const [primitive, p] of json.meshes[0].primitives.entries()) {
    const positions = read(p.attributes.POSITION), normals = read(p.attributes.NORMAL), colours = read(p.attributes.COLOR_0), indices = read(p.indices);
    const count = positions.length / 3, roots = Array.from({ length: count }, (_, i) => i), seen = new Map();
    const find = (a) => roots[a] === a ? a : roots[a] = find(roots[a]);
    const union = (a, b) => { roots[find(a)] = find(b); };
    for (let i = 0; i < count; i++) {
      const key = pointKey(positions.slice(i * 3, i * 3 + 3)) + '/' + pointKey(colours.slice(i * 4, i * 4 + 3));
      if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < count; i++) { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    let number = 0;
    for (const ids of groups.values()) {
      const local = new Map(ids.map((v, i) => [v, i])), P = ids.flatMap(i => positions.slice(i * 3, i * 3 + 3));
      const I = indices.filter(i => local.has(i)).map(i => local.get(i));
      shells.push({ id: `${primitive}:${number++}`, primitive, positions: P, normals: ids.flatMap(i => normals.slice(i * 3, i * 3 + 3)), indices: I,
        color: colours.slice(ids[0] * 4, ids[0] * 4 + 3).map((v, k) => v * (json.materials[p.material].pbrMetallicRoughness.baseColorFactor[k] ?? 1)), ...bounds(P) });
    }
  }
  // Catalog values are rounded to four decimals. Resolve that rounding only;
  // relative part dimensions, offsets and arm poses remain exactly the source's.
  const whole = bounds(shells.flatMap(p => p.positions));
  const scale = [row.w / whole.size[0], row.h / whole.size[1], row.d / whole.size[2]];
  const mapPoint = (p) => p.map((v, k) => (v - (k === 1 ? whole.min[k] : whole.centre[k])) * scale[k]);
  for (const shell of shells) {
    shell.positions = shell.positions.map((v, i) => (v - (i % 3 === 1 ? whole.min[1] : whole.centre[i % 3])) * scale[i % 3]);
    Object.assign(shell, bounds(shell.positions));
  }
  return { shells, get: id => shells.find(p => p.id === id), nodes: Object.fromEntries(json.nodes.filter(n => n.translation).map(n => [n.name, mapPoint(n.translation)])) };
}

export function copyShell(shell, material, { rounded = true, uv = 0.18 } = {}) {
  const [w, h, d] = shell.size, [x, y, z] = shell.centre;
  // All 12-triangle source boxes are axis aligned. Softening them keeps their
  // six extremal planes and original size, including tape, belts and case faces.
  if (rounded && shell.indices.length === 36) {
    const r = Math.min(w, h, d) * 0.21;
    const p = roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 10, uv });
    p.sourcePart = shell.id; return p;
  }
  const atPoint = new Map();
  for (let i = 0; i < shell.positions.length; i += 3) {
    const key = pointKey(shell.positions.slice(i, i + 3)), n = shell.normals.slice(i, i + 3);
    if (!atPoint.has(key)) atPoint.set(key, new Map());
    atPoint.get(key).set(pointKey(n), n);
  }
  const P = [], N = [], U = [], I = [], welded = new Map();
  for (const original of shell.indices) {
    const pos = shell.positions.slice(original * 3, original * 3 + 3), normal = shell.normals.slice(original * 3, original * 3 + 3);
    const neighbours = [...atPoint.get(pointKey(pos)).values()].filter(n => n.reduce((sum, v, k) => sum + v * normal[k], 0) > 0.4);
    const smooth = norm([0, 1, 2].map(k => neighbours.reduce((sum, n) => sum + n[k], 0)));
    const key = pointKey(pos) + '/' + pointKey(smooth);
    if (!welded.has(key)) {
      welded.set(key, P.length / 3); P.push(...pos); N.push(...smooth);
      U.push(pos[0] / uv + pos[2] / uv * 0.3, pos[1] / uv);
    }
    I.push(welded.get(key));
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min: [...shell.min], max: [...shell.max] }, sourcePart: shell.id };
  allParts().push(part); return part;
}

// Find the source surface for stitched decals and patches without a floating
// rectangle across a tapered torso or a curved cap.
export function surfaceZ(shell, x, y, front = true) {
  const hits = [];
  for (let t = 0; t < shell.indices.length; t += 3) {
    const [a, b, c] = shell.indices.slice(t, t + 3).map(i => shell.positions.slice(i * 3, i * 3 + 3));
    const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(denominator) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / denominator;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / denominator;
    if (u >= -0.0001 && v >= -0.0001 && u + v <= 1.0001) hits.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return hits.length ? (front ? Math.max(...hits) : Math.min(...hits)) : (front ? shell.max[2] : shell.min[2]);
}
