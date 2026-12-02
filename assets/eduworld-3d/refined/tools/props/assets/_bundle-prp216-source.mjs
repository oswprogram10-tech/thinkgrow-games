// Each figure is measured from its own original. Source colours are linear
// COLOR_0 multiplied by material factors; the material slots alone are white.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allParts, roundedBox } from '../../kit.mjs';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const RUN = `${ROOT}/oc/runs/prp216`;
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}
export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max, centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}
const key = p => p.map(v => v.toFixed(6)).join(',');
const normalize = p => { const l = Math.hypot(...p) || 1; return p.map(v => v / l); };
export function readGlb(path) {
  const buffer = readFileSync(path), length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length)), bin = 28 + length;
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [bytes, method, divisor] = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] }[a.componentType];
    const offset = bin + (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || bytes * width;
    return Array.from({ length: a.count * width }, (_, i) => buffer[method](offset + Math.floor(i / width) * stride + (i % width) * bytes) / (a.normalized ? divisor : 1));
  };
  return { buffer, json, accessor };
}

export function loadSource(row) {
  const { json, accessor } = readGlb(`${ROOT}/refine/orig-bld/${row.short}.glb`);
  const shells = [];
  for (const [primitive, p] of json.meshes[0].primitives.entries()) {
    const P = accessor(p.attributes.POSITION), N = accessor(p.attributes.NORMAL), C = accessor(p.attributes.COLOR_0), I = accessor(p.indices);
    const cw = json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const factor = json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    const count = P.length / 3, parent = Array.from({ length: count }, (_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const union = (a, b) => { parent[root(a)] = root(b); };
    for (let i = 0; i < count; i++) {
      const k = key(P.slice(i * 3, i * 3 + 3)) + '/' + key(C.slice(i * cw, i * cw + 3));
      if (seen.has(k)) union(i, seen.get(k)); else seen.set(k, i);
    }
    for (let i = 0; i < I.length; i += 3) { union(I[i], I[i + 1]); union(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < count; i++) {
      const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i);
    }
    let number = 0;
    for (const ids of groups.values()) {
      const local = new Map(ids.map((v, i) => [v, i])), positions = ids.flatMap(i => P.slice(i * 3, i * 3 + 3));
      shells.push({ id: `${primitive}:${number++}`, primitive, positions, normals: ids.flatMap(i => N.slice(i * 3, i * 3 + 3)),
        indices: I.filter(i => local.has(i)).map(i => local.get(i)), color: C.slice(ids[0] * cw, ids[0] * cw + 3).map((v, k) => v * factor[k]), ...bounds(positions) });
    }
  }
  const whole = bounds(shells.flatMap(p => p.positions));
  // Only resolve the catalog's four-decimal rounding (less than 0.02%).
  const scale = [row.w / whole.size[0], row.h / whole.size[1], row.d / whole.size[2]];
  const map = p => p.map((v, k) => (v - (k === 1 ? whole.min[k] : whole.centre[k])) * scale[k]);
  for (const shell of shells) {
    shell.positions = shell.positions.map((v, i) => (v - (i % 3 === 1 ? whole.min[1] : whole.centre[i % 3])) * scale[i % 3]);
    Object.assign(shell, bounds(shell.positions));
  }
  return { shells, get: id => shells.find(p => p.id === id), nodes: Object.fromEntries(json.nodes.filter(n => n.translation).map(n => [n.name, map(n.translation)])) };
}

export function rebuild(shell, material, { round = true, uv = 0.15 } = {}) {
  const [w, h, d] = shell.size, [x, y, z] = shell.centre;
  // Original boxes are axis-aligned; soften their edges inside the same bounds.
  const isBox = shell.indices.length === 36 && shell.positions.every((v, i) => Math.min(Math.abs(v - shell.min[i % 3]), Math.abs(v - shell.max[i % 3])) < 1e-5);
  if (round && isBox) {
    const part = roundedBox(material, x, y, z, w, h, d, Math.min(w, h, d) * 0.22, { seg: 1, res: 10, uv });
    part.sourcePart = shell.id; return part;
  }
  const at = new Map();
  for (let i = 0; i < shell.positions.length; i += 3) {
    const k = key(shell.positions.slice(i, i + 3)), n = shell.normals.slice(i, i + 3);
    if (!at.has(k)) at.set(k, new Map()); at.get(k).set(key(n), n);
  }
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
  for (const index of shell.indices) {
    const p = shell.positions.slice(index * 3, index * 3 + 3), n = shell.normals.slice(index * 3, index * 3 + 3);
    const neighbours = [...at.get(key(p)).values()].filter(q => q.reduce((sum, v, k) => sum + v * n[k], 0) > 0.42);
    const smooth = normalize([0, 1, 2].map(k => neighbours.reduce((sum, q) => sum + q[k], 0))), k = key(p) + '/' + key(smooth);
    if (!seen.has(k)) {
      seen.set(k, positions.length / 3); positions.push(...p); normals.push(...smooth); uvs.push((p[0] + p[2] * 0.27) / uv, p[1] / uv);
    }
    indices.push(seen.get(k));
  }
  const part = { material, positions, normals, uvs, indices, box: { min: [...shell.min], max: [...shell.max] }, sourcePart: shell.id };
  allParts().push(part); return part;
}

// Find the actual tapered or curved surface for cloth printing and stitching.
export function surfaceZ(shell, x, y, front = true) {
  const hits = [];
  for (let i = 0; i < shell.indices.length; i += 3) {
    const [a, b, c] = shell.indices.slice(i, i + 3).map(j => shell.positions.slice(j * 3, j * 3 + 3));
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-11) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) hits.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return hits.length ? (front ? Math.max(...hits) : Math.min(...hits)) : (front ? shell.max[2] : shell.min[2]);
}

export function compact() {
  for (const p of allParts()) {
    const P = [], N = [], U = [], seen = new Map(), remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const k = key([...p.positions.slice(i * 3, i * 3 + 3), ...p.normals.slice(i * 3, i * 3 + 3), ...p.uvs.slice(i * 2, i * 2 + 2)]);
      if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(...p.positions.slice(i * 3, i * 3 + 3)); N.push(...p.normals.slice(i * 3, i * 3 + 3)); U.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
      remap.push(seen.get(k));
    }
    p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const source = loadSource(row);
    console.log(row.short);
    for (const shell of source.shells) console.log(`${shell.id.padEnd(5)} ${String(shell.indices.length / 3).padStart(3)}t  c=${shell.centre.map(v => v.toFixed(4)).join(',')}  s=${shell.size.map(v => v.toFixed(4)).join(',')}  rgb=${shell.color.map(v => v.toFixed(4)).join(',')}`);
  }
}
