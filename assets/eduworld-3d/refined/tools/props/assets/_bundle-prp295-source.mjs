// Read this bundle's own originals: colours live in COLOR_0, not just the
// white material factors. Keep each disconnected manufactured part separate.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function source(row) {
  const bytes = readFileSync(ORIGINALS + row.short + '.glb');
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(28 + length);
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * size) + k * size);
      return a.normalized ? value / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : value;
    }));
  }
  const groups = gltf.meshes[0].primitives.map((primitive) => {
    const p = accessor(primitive.attributes.POSITION), n = accessor(primitive.attributes.NORMAL);
    const c = accessor(primitive.attributes.COLOR_0), indices = accessor(primitive.indices).flat();
    const parent = p.map((_, i) => i), welded = new Map();
    function root(i) {
      while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
      return i;
    }
    const join = (a, b) => { parent[root(a)] = root(b); };
    p.forEach((position, i) => {
      const key = position.map((v) => v.toFixed(5)).join(',');
      if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const components = new Map();
    p.forEach((_, i) => {
      const key = root(i);
      if (!components.has(key)) components.set(key, []);
      components.get(key).push(i);
    });
    return [...components.values()].map((ids) => {
      const local = new Map(ids.map((id, i) => [id, i]));
      const positions = ids.flatMap((id) => p[id]);
      const pbr = gltf.materials[primitive.material].pbrMetallicRoughness;
      const factor = pbr.baseColorFactor || [1, 1, 1, 1], metallic = pbr.metallicFactor || 0;
      // The game's matte writer drops metallicFactor. Compensate the source's
      // reflective metal so the grey axle and brass hubs retain their value.
      const shade = metallic > 0.3 ? 1 - metallic : 1;
      const color = c[ids[0]].slice(0, 3).map((v, k) => v * factor[k] * shade);
      return {
        positions, normals: ids.flatMap((id) => n[id]),
        indices: indices.filter((id) => local.has(id)).map((id) => local.get(id)),
        count: ids.length, color: [...color, 1], originalColor: c[ids[0]], metallic,
        ...bounds(positions),
      };
    });
  });
  const overall = bounds(groups.flatMap((group) => group.flatMap((part) => part.positions)));
  const scale = [row.w, row.h, row.d].map((v, k) => v / overall.size[k]);
  for (const group of groups) for (const part of group) {
    part.positions = part.positions.map((v, i) => {
      const k = i % 3;
      return (v - (k === 1 ? overall.min[k] : overall.center[k])) * scale[k];
    });
    Object.assign(part, bounds(part.positions));
  }
  return { groups, gltf };
}

// Cheap, softly bevelled boxes: 24 shared vertices instead of the kit's
// repeated face grids. This leaves room for details under the 6,000-point cap.
export function softBox(material, center, size, radius = 0.002, angle = 0) {
  const half = size.map((v) => v / 2), r = Math.min(radius, ...half.map((v) => v * 0.35));
  const positions = [], normals = [], uvs = [], indices = [], corners = new Map();
  const signs = [-1, 1];
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const rotate = ([x, y, z]) => [ca * x - sa * y, sa * x + ca * y, z];
  for (let axis = 0; axis < 3; axis++) for (const sign of signs) {
    const others = [0, 1, 2].filter((k) => k !== axis), face = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const s = [0, 0, 0]; s[axis] = sign; s[others[0]] = a; s[others[1]] = b;
      const local = s.map((v, k) => v * (half[k] - (k === axis ? 0 : r)));
      const position = rotate(local), normal = rotate(s.map((v, k) => v * (k === axis ? 1 : 0.13)));
      const len = Math.hypot(...normal), id = positions.length / 3;
      positions.push(...position.map((v, k) => v + center[k]));
      normals.push(...normal.map((v) => v / len));
      uvs.push(local[others[0]] / 0.24, local[others[1]] / 0.24);
      corners.set(`${axis}:${s.join(',')}`, id); face.push(id);
    }
    polygon(face);
  }
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
    const other = 3 - a - b;
    for (const sa of signs) for (const sb of signs) {
      const ids = [];
      for (const [axis, so] of [[a, -1], [b, -1], [b, 1], [a, 1]]) {
        const s = [0, 0, 0]; s[a] = sa; s[b] = sb; s[other] = so;
        ids.push(corners.get(`${axis}:${s.join(',')}`));
      }
      polygon(ids);
    }
  }
  for (const x of signs) for (const y of signs) for (const z of signs) {
    polygon([0, 1, 2].map((axis) => corners.get(`${axis}:${[x, y, z].join(',')}`)));
  }
  function polygon(ids) {
    const a = positions.slice(ids[0] * 3, ids[0] * 3 + 3), b = positions.slice(ids[1] * 3, ids[1] * 3 + 3), c = positions.slice(ids[2] * 3, ids[2] * 3 + 3);
    const u = b.map((v, k) => v - a[k]), v = c.map((value, k) => value - a[k]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const outward = a.map((value, k) => value - center[k]);
    if (dot(cross, outward) < 0) ids = [...ids].reverse();
    for (let i = 1; i < ids.length - 1; i++) indices.push(ids[0], ids[i], ids[i + 1]);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

export function fit(part, target) {
  const current = bounds(part.positions);
  const scale = current.size.map((v, k) => target.size[k] / v);
  for (let i = 0; i < part.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (part.positions[i + k] - current.center[k]) * scale[k] + target.center[k];
      part.normals[i + k] /= scale[k];
    }
    const len = Math.hypot(...part.normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) part.normals[i + k] /= len;
  }
  part.box = bounds(part.positions);
  return part;
}

export function roundedSource(material, component, radius = 0.002) {
  const axes = [];
  for (let i = 0; i < component.normals.length; i += 3) {
    const n = component.normals.slice(i, i + 3);
    if (Math.abs(n[2]) > 0.1) continue;
    if (n[0] < -0.00001 || (Math.abs(n[0]) < 0.00001 && n[1] < 0)) for (let k = 0; k < 3; k++) n[k] *= -1;
    if (!axes.some((axis) => Math.abs(dot(axis, n)) > 0.9999)) axes.push(n);
  }
  axes.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
  const x = axes[0], y = [-x[1], x[0], 0];
  const points = Array.from({ length: component.count }, (_, i) => component.positions.slice(i * 3, i * 3 + 3));
  const size = [x, y, [0, 0, 1]].map((axis) => Math.max(...points.map((p) => dot(p, axis))) - Math.min(...points.map((p) => dot(p, axis))));
  return fit(softBox(material, component.center, size, radius, Math.atan2(x[1], x[0])), component);
}

// The organic bulb, small brass fittings and the thin closed belt retain
// their source shapes; weld duplicate triangle vertices without losing normals.
export function copySource(material, component) {
  const positions = [], normals = [], uvs = [], indices = [], map = new Map();
  const remap = [];
  for (let i = 0; i < component.count; i++) {
    const p = component.positions.slice(i * 3, i * 3 + 3), n = component.normals.slice(i * 3, i * 3 + 3);
    const key = [...p, ...n].map((v) => v.toFixed(6)).join(',');
    if (!map.has(key)) {
      map.set(key, positions.length / 3); positions.push(...p); normals.push(...n);
      uvs.push(p[0] / 0.24, p[1] / 0.24);
    }
    remap.push(map.get(key));
  }
  indices.push(...component.indices.map((id) => remap[id]));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

export function ring(material, component) {
  const positions = [], normals = [], uvs = [], indices = [];
  const tube = component.size[2] / 2, radius = component.size[0] / 2 - tube;
  const [cx, cy, cz] = component.center, major = 24, minor = 8;
  for (let a = 0; a < major; a++) for (let b = 0; b < minor; b++) {
    const u = a / major * Math.PI * 2, v = b / minor * Math.PI * 2;
    const c = Math.cos(u), s = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
    positions.push(cx + (radius + tube * cv) * c, cy + (radius + tube * cv) * s, cz + tube * sv);
    normals.push(cv * c, cv * s, sv); uvs.push(a / major, b / minor);
    const p = a * minor + b, q = ((a + 1) % major) * minor + b;
    const r = ((a + 1) % major) * minor + (b + 1) % minor, t = a * minor + (b + 1) % minor;
    indices.push(p, q, r, p, r, t);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return fit(part, component);
}
