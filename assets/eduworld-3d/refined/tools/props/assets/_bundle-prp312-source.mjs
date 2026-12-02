// Preserve the lesson itself: every terrain triangle, river segment and tree is read
// from the matching original, including its own vertex colours and part dimensions.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allParts } from '../../kit.mjs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const ROLE_NAMES = [['base', 'earthBrown', 'earthTan', 'trunks', 'dam'], ['terrain', 'water', 'foliage']];
const key = (v) => v.map((n) => Math.round(n * 1e6)).join(',');

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function loadOriginal(row) {
  const scratch = `${ORIGINALS}/${row.short}.glb`;
  const library = fileURLToPath(new URL(`../../../../../../server-games/tg-eduworld-3d/public/${row.path}`, import.meta.url));
  const body = readFileSync(existsSync(scratch) ? scratch : library);
  const length = body.readUInt32LE(12), json = JSON.parse(body.subarray(20, 20 + length));
  const bin = body.subarray(28 + length);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
      const value = a.componentType === 5126 ? bin.readFloatLE(at) : a.componentType === 5121 ? bin.readUInt8(at) : a.componentType === 5123 ? bin.readUInt16LE(at) : bin.readUInt32LE(at);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295) : value;
    }));
  };
  const roles = {}, all = [];
  for (const [pi, primitive] of json.meshes[0].primitives.entries()) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), I = accessor(primitive.indices).flat();
    const material = json.materials[primitive.material].pbrMetallicRoughness;
    const groups = new Map();
    for (let t = 0; t < I.length; t += 3) {
      const ids = I.slice(t, t + 3), colorKey = key(C[ids[0]]);
      if (!groups.has(colorKey)) {
        const name = ROLE_NAMES[pi][groups.size];
        groups.set(colorKey, { name, color: C[ids[0]].slice(0, 3).map((v, k) => v * (material.baseColorFactor?.[k] ?? 1)), metallic: material.metallicFactor ?? 0, triangles: [] });
      }
      groups.get(colorKey).triangles.push(ids.map((i) => ({ p: P[i], n: N[i] })));
    }
    for (const group of groups.values()) {
      group.box = bounds(group.triangles.flatMap((tri) => tri.flatMap((v) => v.p)));
      roles[group.name] = group;
      all.push(...group.box.min, ...group.box.max);
    }
  }
  return { roles, box: bounds(all) };
}

// Share coincident points while retaining the exact original triangle positions.
// The terrain has small face-to-face normal changes; averaging those gives the
// soft moulded surface without redrawing its watershed or river network.
export function emitOriginal(group, material, { crease = 0.7, uv = 0.35 } = {}) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], box: group.box, sourceRole: group.name };
  const points = new Map(), references = [];
  for (const triangle of group.triangles) for (const { p, n } of triangle) {
    const pk = key(p), candidates = points.get(pk) || [];
    let index = candidates.find((i) => references[i].reduce((s, v, k) => s + v * n[k], 0) >= crease);
    if (index === undefined) {
      index = part.positions.length / 3;
      candidates.push(index); points.set(pk, candidates); references.push(n);
      part.positions.push(...p); part.normals.push(0, 0, 0);
      const axis = Math.abs(n[1]) > 0.65 ? 1 : Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2;
      part.uvs.push((axis === 0 ? p[2] : p[0]) / uv, (axis === 1 ? p[2] : p[1]) / uv);
    }
    for (let k = 0; k < 3; k++) part.normals[index * 3 + k] += n[k];
    part.indices.push(index);
  }
  for (let i = 0; i < part.normals.length; i += 3) {
    const length = Math.hypot(...part.normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
  }
  allParts().push(part);
  return part;
}

// Trim only the vertical case walls for real shallow handholds and label seats.
// The topographic surface and every part of the water lesson remain untouched.
export function wallCutout(group, axis, plane, u, y, width, height) {
  const across = axis === 0 ? 2 : 0, triangles = [];
  const clip = (polygon, coordinate, edge, sign) => {
    const output = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      const da = (a.p[coordinate] - edge) * sign, db = (b.p[coordinate] - edge) * sign;
      if (da >= -1e-10) output.push(a);
      if ((da > 1e-10 && db < -1e-10) || (da < -1e-10 && db > 1e-10)) {
        const t = da / (da - db);
        output.push({ p: a.p.map((v, k) => v + (b.p[k] - v) * t), n: a.n });
      }
    }
    return output;
  };
  const add = (polygon) => { for (let i = 1; i < polygon.length - 1; i++) triangles.push([polygon[0], polygon[i], polygon[i + 1]]); };
  for (const triangle of group.triangles) {
    if (!triangle.every((v) => Math.abs(v.p[axis] - plane) < 1e-6)) { triangles.push(triangle); continue; }
    let remaining = triangle;
    for (const [coordinate, edge, sign] of [[across, u - width / 2, 1], [across, u + width / 2, -1], [1, y - height / 2, 1], [1, y + height / 2, -1]]) {
      if (remaining.length < 3) break;
      add(clip(remaining, coordinate, edge, -sign));
      remaining = clip(remaining, coordinate, edge, sign);
    }
  }
  return { ...group, triangles };
}

export function components(group) {
  const parents = group.triangles.map((_, i) => i), seen = new Map();
  const root = (i) => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
  group.triangles.forEach((triangle, i) => {
    for (const { p } of triangle) {
      const pk = key(p);
      if (seen.has(pk)) parents[root(i)] = root(seen.get(pk));
      else seen.set(pk, i);
    }
  });
  const groups = new Map();
  group.triangles.forEach((triangle, i) => {
    const r = root(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(triangle);
  });
  return [...groups.values()].map((triangles) => ({ ...group, triangles, box: bounds(triangles.flatMap((tri) => tri.flatMap((v) => v.p))) }));
}

export function surfaceAt(group, x, z) {
  for (const triangle of group.triangles) {
    const [a, b, c] = triangle.map((v) => v.p);
    const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) return u * a[1] + v * b[1] + (1 - u - v) * c[1];
  }
  throw Error(`No terrain at ${x}, ${z}`);
}

// The source catalog rounds the third variant's bounds. Correct only those tiny
// rounding differences, keeping the lesson and all part widths in registration.
export function fitCatalog(row) {
  const parts = allParts(), b = bounds(parts.flatMap((p) => p.positions));
  const target = [row.w, row.h, row.d], center = b.min.map((v, k) => (v + b.max[k]) / 2);
  const scale = target.map((v, k) => v / (b.max[k] - b.min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - (k === 1 ? b.min[k] : center[k])) * scale[k];
        part.normals[i + k] /= scale[k];
      }
      const length = Math.hypot(...part.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) part.normals[i + k] /= length || 1;
    }
    part.box = bounds(part.positions);
  }
}
