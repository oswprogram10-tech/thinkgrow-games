// Preserve the six figures' source proportions, poses, equipment and per-face colours.
// Original GLBs use unshared triangle vertices and linear COLOR_0, rather than coloured materials.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, transform } from '../../kit.mjs';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const bounds = positions => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};

export function original(short) {
  const bytes = readFileSync(SOURCE + short + '.glb'), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [size, method] = { 5126: [4, 'readFloatLE'], 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'] }[a.componentType];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], stride = view.byteStride || size * width;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  };
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL), C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).map(v => v[0]);
    const keys = P.map((p, i) => [...p, ...C[i]].map(v => v.toFixed(5)).join(',')), parent = new Map();
    const find = key => {
      if (!parent.has(key)) parent.set(key, key);
      let root = key;
      while (parent.get(root) !== root) root = parent.get(root);
      while (parent.get(key) !== key) { const next = parent.get(key); parent.set(key, root); key = next; }
      return root;
    };
    for (let i = 0; i < I.length; i += 3) for (let k = 1; k < 3; k++) parent.set(find(keys[I[i + k]]), find(keys[I[i]]));
    const groups = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const key = find(keys[I[i]]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...I.slice(i, i + 3));
    }
    for (const ids of groups.values()) {
      const positions = ids.flatMap(i => P[i]), box = bounds(positions);
      components.push({ P: ids.map(i => P[i]), N: ids.map(i => N[i]), color: C[ids[0]], count: ids.length,
        min: box.min, max: box.max, center: box.min.map((v, k) => (v + box.max[k]) / 2), size: box.min.map((v, k) => box.max[k] - v) });
    }
  }
  const refs = Object.fromEntries(json.nodes.filter(n => n.translation && n.mesh === undefined).map(n => [n.name, n.translation]));
  return { components, refs, bytes: bytes.length };
}

export function preserve(component, material, { crease = 60, uv = 0.3 } = {}) {
  // Weld positions and nearly parallel normals; only soften edges below the crease angle.
  const P = [], N = [], U = [], I = [], buckets = new Map(), threshold = Math.cos(crease * Math.PI / 180);
  for (let i = 0; i < component.P.length; i++) {
    const p = component.P[i], n = component.N[i], key = p.map(v => v.toFixed(5)).join(',');
    const bucket = buckets.get(key) || [];
    let vertex = bucket.find(v => dot(v.reference, n) >= threshold);
    if (!vertex) {
      vertex = { index: P.length / 3, reference: n, normal: [0, 0, 0] }; bucket.push(vertex); buckets.set(key, bucket);
      P.push(...p); N.push(0, 0, 0);
      const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      U.push(p[axis === 0 ? 2 : 0] / uv, p[axis === 1 ? 2 : 1] / uv);
    }
    n.forEach((v, k) => { vertex.normal[k] += v; }); I.push(vertex.index);
  }
  for (const bucket of buckets.values()) for (const v of bucket) N.splice(v.index * 3, 3, ...unit(v.normal));
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

export function softenBox(component, material) {
  const f = face(component), axes = [f.u, f.v, f.normal];
  const sizes = axes.map(a => {
    const projections = component.P.map(p => dot(p, a)); return Math.max(...projections) - Math.min(...projections);
  });
  const part = roundedBox(material, 0, 0, 0, ...sizes, Math.min(0.005, Math.min(...sizes) * 0.2), { seg: 1, res: 2, uv: 0.25 });
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = component.center[k] + axes.reduce((sum, a, j) => sum + a[k] * p[j], 0);
      part.normals[i + k] = axes.reduce((sum, a, j) => sum + a[k] * n[j], 0);
    }
  }
  part.box = bounds(part.positions); return part;
}

export function ring(material, center, radius, tube, segments = 12, sides = 5) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= segments; i++) for (let j = 0; j <= sides; j++) {
    const a = i / segments * Math.PI * 2, b = j / sides * Math.PI * 2;
    P.push(center[0] + Math.sin(a) * (radius + Math.cos(b) * tube), center[1] + Math.sin(b) * tube, center[2] + Math.cos(a) * (radius + Math.cos(b) * tube));
    N.push(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); U.push(i / segments, j / sides);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) }; allParts().push(p); return p;
}

export function bucketLabel(component, material, index) {
  // Label the front-right facets, keeping the sticker inside the catalog depth envelope.
  const radius = component.size[0] / 2, height = component.size[1] * 0.32;
  const angles = [...new Set([0.12, 0.31, 0.5, Math.PI / 6, 0.69, 0.88])].sort((a, b) => a - b);
  const P = [], N = [], U = [], I = [], cy = component.center[1] + 0.012;
  for (let row = 0; row < 2; row++) for (let i = 0; i < angles.length; i++) {
    const a = angles[i], f = ((a % (Math.PI / 6)) + Math.PI / 6) % (Math.PI / 6) - Math.PI / 12;
    const r = radius * Math.cos(Math.PI / 12) / Math.cos(f) + 0.0008;
    P.push(component.center[0] + Math.sin(a) * r, cy + (row ? -1 : 1) * height / 2, component.center[2] + Math.cos(a) * r);
    N.push(Math.sin(a), 0, Math.cos(a)); U.push((a - angles[0]) / (angles.at(-1) - angles[0]), row);
  }
  for (let i = 0; i < angles.length - 1; i++) I.push(i, i + angles.length, i + angles.length + 1, i, i + angles.length + 1, i + 1);
  const p = { material, positions: P, normals: N, uvs: U, indices: I, decal: true, box: bounds(P) }; tile(p, index); allParts().push(p); return p;
}

export function frontSurface(component, x, y, lift = 0.001, direction = 1) {
  let z = direction === 1 ? -Infinity : Infinity;
  for (let i = 0; i < component.P.length; i += 3) {
    const [a, b, c] = component.P.slice(i, i + 3);
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-12) continue;
    const s = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
    const t = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
    if (s >= -1e-7 && t >= -1e-7 && s + t <= 1.0000001) {
      const hit = s * a[2] + t * b[2] + (1 - s - t) * c[2];
      z = direction === 1 ? Math.max(z, hit) : Math.min(z, hit);
    }
  }
  return Number.isFinite(z) ? [x, y, z + direction * lift] : null;
}

export function collar(component, material, seamMaterial) {
  const x = component.center[0], top = component.max[1] - 0.02, scale = component.size[0] / 0.44;
  for (const sign of [-1, 1]) {
    const xy = [[0.067, 0], [0.014, -0.026], [0.033, -0.068], [0.092, -0.024]];
    const points = xy.map(([dx, dy], i) => frontSurface(component, x + sign * dx * scale, top + dy * scale, i === 2 ? 0.005 : 0.0015));
    if (points.some(p => !p)) continue;
    const order = sign === -1 ? [3, 2, 1, 0] : [0, 1, 2, 3], P = order.flatMap(i => points[i]);
    const n = unit(cross(sub(P.slice(3, 6), P.slice(0, 3)), sub(P.slice(6, 9), P.slice(0, 3))));
    const part = { material, positions: P, normals: Array(4).fill(n).flat(), uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3], box: bounds(P) };
    allParts().push(part);
    rod(seamMaterial, points[1], points[2], 0.0009, 6);
  }
}

export function tile(part, index, cols = 4) {
  const x = index % cols, y = Math.floor(index / cols), inset = 1 / 512;
  part.uvs = part.uvs.map((v, i) => ((i % 2 ? y : x) + inset + v * (1 - 2 * inset)) / cols);
  return part;
}

export function patch(material, center, width, height, index, { u = [1, 0, 0], v = [0, 1, 0] } = {}) {
  const normal = unit(cross(u, v)), P = [];
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(...center.map((c, k) => c + u[k] * x * width / 2 + v[k] * y * height / 2));
  const part = { material, positions: P, normals: Array(4).fill(normal).flat(), uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3], decal: true, box: bounds(P) };
  if (index !== undefined) tile(part, index);
  allParts().push(part); return part;
}

export function face(component, direction = 1) {
  // Use the source's actual broad plane, including rotated badges and tapered clothing panels.
  let best = -Infinity, normal, origin;
  for (let i = 0; i < component.P.length; i += 3) {
    const [a, b, c] = component.P.slice(i, i + 3), area = cross(sub(b, a), sub(c, a)), n = unit(area);
    const score = Math.hypot(...area) * Math.max(0, n[2] * direction) ** 4;
    if (score > best) { best = score; normal = n; origin = a; }
  }
  if (!(best > 0)) return null;
  const u = unit(cross([0, 1, 0], normal)), v = unit(cross(normal, u)), plane = dot(normal, origin);
  const points = component.P.filter(p => Math.abs(dot(normal, p) - plane) < 0.00006);
  const us = points.map(p => dot(p, u)), vs = points.map(p => dot(p, v));
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  return { normal, u, v, width: u1 - u0, height: v1 - v0, center: normal.map((n, k) => n * (plane + 0.0007) + u[k] * (u0 + u1) / 2 + v[k] * (v0 + v1) / 2) };
}

export function onFace(component, material, index, { direction = 1, width = 0.95, height = 0.95, dx = 0, dy = 0 } = {}) {
  const f = face(component, direction); if (!f) return;
  return patch(material, f.center.map((c, k) => c + f.u[k] * dx + f.v[k] * dy), f.width * width, f.height * height, index, f);
}

export function rod(material, a, b, radius, seg = 8) {
  const d = sub(b, a), length = Math.hypot(...d), middle = a.map((v, k) => (v + b[k]) / 2);
  const part = cylinder(material, 0, 0, 0, radius, length, { seg, res: 2 });
  const z = -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI, x = Math.atan2(d[2], d[1]) * 180 / Math.PI;
  return transform(part, { rotX: x, rotZ: z, move: middle });
}

export function fit(row) {
  const parts = allParts(), P = parts.flatMap(p => p.positions), b = bounds(P);
  const wanted = [row.w, row.h, row.d], scale = wanted.map((v, k) => v / (b.max[k] - b.min[k]));
  const origin = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k])); part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}
