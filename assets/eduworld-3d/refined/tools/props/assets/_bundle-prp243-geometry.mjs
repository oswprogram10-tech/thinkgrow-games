// This bundle keeps the original animal parts and their individual colour regions.
// Weld the triangle soup, round its tangent patches, and retain every part's bounds.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
export const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
export const colourKey = c => c.slice(0, 3).map(v => v.toFixed(6)).join(',');

export function bounds(vertices) {
  const min = [Infinity, Infinity, Infinity], max = min.map(v => -v);
  for (const p of vertices) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
  }
  return { min, max, centre: mix(min, max, 0.5), size: sub(max, min) };
}

export function loadOriginal(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : 65535) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) =>
      bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * size) + k * size) / divisor));
  }
  const components = [], eyes = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION), colours = accessor(primitive.attributes.COLOR_0);
    const indices = accessor(primitive.indices).flat(), vertices = [], parents = [], keys = new Map();
    const welded = positions.map(p => {
      const key = p.map(v => Math.round(v * 1e6)).join(',');
      if (!keys.has(key)) { keys.set(key, vertices.length); parents.push(vertices.length); vertices.push(p); }
      return keys.get(key);
    });
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const faces = [];
    for (let i = 0; i < indices.length; i += 3) {
      const original = indices.slice(i, i + 3), tri = original.map(v => welded[v]);
      const r = root(tri[0]); parents[root(tri[1])] = r; parents[root(tri[2])] = r;
      // Original flat face colours are deliberately not interpolated over markings.
      const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
      const colour = colours[original[0]].slice(0, 3).map((v, k) => v * factor[k]);
      faces.push({ tri, colour });
    }
    const groups = new Map();
    for (let i = 0; i < vertices.length; i++) {
      const r = root(i); if (!groups.has(r)) groups.set(r, { vertices: [], faces: [], remap: new Map() });
      const g = groups.get(r); g.remap.set(i, g.vertices.length); g.vertices.push(vertices[i]);
    }
    for (const f of faces) {
      const g = groups.get(root(f.tri[0])); g.faces.push({ tri: f.tri.map(i => g.remap.get(i)), colour: f.colour });
    }
    for (const g of groups.values()) {
      delete g.remap;
      g.box = bounds(g.vertices);
      const frequencies = new Map();
      for (const f of g.faces) {
        const key = colourKey(f.colour), old = frequencies.get(key);
        frequencies.set(key, { colour: f.colour, count: (old?.count || 0) + 1 });
      }
      g.colours = [...frequencies.values()].sort((a, b) => b.count - a.count).map(v => v.colour);
      (primitive.material === 2 ? eyes : components).push(g);
    }
  }
  return { components, eyes, nodes: json.nodes, box: bounds(components.flatMap(c => c.vertices)) };
}

function normalsOf(vertices, faces) {
  const normals = vertices.map(() => [0, 0, 0]);
  for (const { tri } of faces) {
    const [a, b, c] = tri.map(i => vertices[i]);
    const normal = unit(cross(sub(b, a), sub(c, a)));
    for (let k = 0; k < 3; k++) {
      const at = vertices[tri[k]], u = unit(sub(vertices[tri[(k + 1) % 3]], at)), v = unit(sub(vertices[tri[(k + 2) % 3]], at));
      const angle = Math.acos(Math.max(-1, Math.min(1, dot(u, v))));
      normals[tri[k]] = add(normals[tri[k]], mul(normal, angle));
    }
  }
  return normals.map(unit);
}

function roundEdges(component, amount) {
  const vertices = component.vertices.map(v => [...v]), faces = [], normals = normalsOf(vertices, component.faces), edges = new Map();
  function midpoint(a, b) {
    const key = a < b ? a + ':' + b : b + ':' + a;
    if (edges.has(key)) return edges.get(key);
    const p = mix(vertices[a], vertices[b], 0.5);
    const pa = sub(p, mul(normals[a], dot(sub(p, vertices[a]), normals[a])));
    const pb = sub(p, mul(normals[b], dot(sub(p, vertices[b]), normals[b])));
    const rounded = mix(p, mix(pa, pb, 0.5), amount).map((v, k) => Math.max(component.box.min[k], Math.min(component.box.max[k], v)));
    const index = vertices.length; vertices.push(rounded); edges.set(key, index); return index;
  }
  for (const { tri: [a, b, c], colour } of component.faces) {
    const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
    for (const tri of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) faces.push({ tri, colour });
  }
  return { vertices, faces };
}

export function emitComponent(component, materialFor, { subdivide = false, amount = 0.65 } = {}) {
  const { vertices, faces } = subdivide ? roundEdges(component, amount) : component;
  const normals = normalsOf(vertices, faces), batches = new Map();
  for (const face of faces) {
    const material = materialFor(face.colour);
    if (!batches.has(material)) batches.set(material, { material, positions: [], normals: [], uvs: [], indices: [], remap: new Map() });
    const p = batches.get(material);
    for (const index of face.tri) {
      if (!p.remap.has(index)) {
        p.remap.set(index, p.positions.length / 3); p.positions.push(...vertices[index]); p.normals.push(...normals[index]);
        const n = normals[index], v = vertices[index];
        // Fine fur flows vertically on flanks, and along the back on upward faces.
        p.uvs.push((Math.abs(n[1]) > 0.72 ? v[0] : v[2]) / 0.48, v[1] / 0.48);
      }
      p.indices.push(p.remap.get(index));
    }
  }
  for (const p of batches.values()) { delete p.remap; p.box = bounds(toVectors(p.positions)); allParts().push(p); }
  component.refined = { vertices, faces, normals };
  return component;
}

function toVectors(values) { return Array.from({ length: values.length / 3 }, (_, i) => values.slice(i * 3, i * 3 + 3)); }

// Ray onto the actual rounded mesh: etched lines and folds are half embedded.
export function surface(component, axis, sign, u, v, lift = 0) {
  const axes = [0, 1, 2].filter(k => k !== axis), { box } = component;
  const x = box.min[axes[0]] + box.size[axes[0]] * u, y = box.min[axes[1]] + box.size[axes[1]] * v;
  const mesh = component.refined || component;
  const normals = mesh.normals || normalsOf(mesh.vertices, mesh.faces);
  let found = null;
  for (const { tri } of mesh.faces) {
    const [a, b, c] = tri.map(i => mesh.vertices[i]);
    const ax = a[axes[0]], ay = a[axes[1]], bx = b[axes[0]], by = b[axes[1]], cx = c[axes[0]], cy = c[axes[1]];
    const denominator = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(denominator) < 1e-14) continue;
    const wa = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / denominator;
    const wb = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / denominator, wc = 1 - wa - wb;
    if (Math.min(wa, wb, wc) < -1e-6) continue;
    const p = add(add(mul(a, wa), mul(b, wb)), mul(c, wc));
    if (found && sign * p[axis] <= sign * found.p[axis]) continue;
    const n = unit(add(add(mul(normals[tri[0]], wa), mul(normals[tri[1]], wb)), mul(normals[tri[2]], wc)));
    found = { p, n };
  }
  return found ? add(found.p, mul(found.n, lift)) : null;
}

export function tube(material, path, radius, sides = 6) {
  if (path.length < 2) return;
  const positions = [], normals = [], uvs = [], indices = [];
  let distance = 0;
  for (let i = 0; i < path.length; i++) {
    const tangent = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
    const x = unit(cross(tangent, Math.abs(tangent[0]) < 0.85 ? [1, 0, 0] : [0, 0, 1])), y = cross(tangent, x);
    const taper = Math.min(1, 0.45 + i * 0.6, 0.45 + (path.length - i - 1) * 0.6);
    if (i) distance += Math.hypot(...sub(path[i], path[i - 1]));
    for (let j = 0; j < sides; j++) {
      const a = j * 2 * Math.PI / sides, n = add(mul(x, Math.cos(a)), mul(y, Math.sin(a)));
      positions.push(...add(path[i], mul(n, radius * taper))); normals.push(...n); uvs.push(j / sides, distance / 0.1);
      if (i) {
        const a0 = (i - 1) * sides + j, b = (i - 1) * sides + (j + 1) % sides, c = i * sides + j, d = i * sides + (j + 1) % sides;
        indices.push(a0, b, c, b, d, c);
      }
    }
  }
  for (const end of [0, 1]) {
    const offset = end ? (path.length - 1) * sides : 0;
    for (let j = 1; j < sides - 1; j++) indices.push(...(end ? [offset, offset + j, offset + j + 1] : [offset, offset + j + 1, offset + j]));
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(toVectors(positions)) }; allParts().push(part); return part;
}

export function curve(material, component, axis, sign, coords, radius, steps = 10) {
  const path = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let uv;
    if (coords.length === 3) uv = coords[0].map((v, k) => (1 - t) ** 2 * v + 2 * (1 - t) * t * coords[1][k] + t * t * coords[2][k]);
    else { const at = t * (coords.length - 1), j = Math.min(coords.length - 2, Math.floor(at)); uv = mix(coords[j], coords[j + 1], at - j); }
    const p = surface(component, axis, sign, ...uv, radius * 0.15);
    if (p) path.push(p);
  }
  return tube(material, path, radius);
}

export function fitCatalog(row) {
  const parts = allParts(), box = bounds(parts.flatMap(p => toVectors(p.positions))), wanted = [row.w, row.h, row.d];
  const scale = wanted.map((v, k) => v / box.size[k]);
  if (Math.max(...scale.map(v => Math.abs(v - 1))) > 0.025) throw Error('Animal envelope moved by more than 2.5%');
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - box.min[k]) * scale[k] - (k === 1 ? 0 : wanted[k] / 2);
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(toVectors(p.positions));
  }
  const points = parts.reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 10000) throw Error('Bundle vertex budget exceeded: ' + points);
  return { points, scale };
}
