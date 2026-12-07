// Measured source geometry and colours; each variant reads its own original GLB.
import { readFile } from 'node:fs/promises';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const bounds = (positions) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
};
const unit = (p) => { const d = Math.hypot(...p); return p.map((v) => v / d); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export async function readOriginal(short) {
  const buffer = await readFile(ORIGINALS + short + '.glb');
  const length = buffer.readUInt32LE(12), gltf = JSON.parse(buffer.subarray(20, 20 + length)), bin = buffer.subarray(28 + length);
  function accessor(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const data = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      let value = bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes);
      if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] || 1;
      data.push(value);
    }
    return { data, width };
  }
  const groups = [[], [], []];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const mi = primitive.material, P = accessor(primitive.attributes.POSITION).data, C = accessor(primitive.attributes.COLOR_0);
    const index = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(primitive.indices).data;
    const parents = Array.from({ length: P.length / 3 }, (_, i) => i), vertices = new Map();
    const find = (i) => parents[i] === i ? i : (parents[i] = find(parents[i]));
    const join = (a, b) => { parents[find(a)] = find(b); };
    for (let i = 0; i < parents.length; i++) {
      // Metal-colour boundaries separate the horizontal orbit from its touching steel posts.
      const key = P.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(5)).join(',') +
        (mi === 1 ? ':' + C.data.slice(i * C.width, i * C.width + 3).join(',') : '');
      if (vertices.has(key)) join(i, vertices.get(key)); else vertices.set(key, i);
    }
    for (let i = 0; i < index.length; i += 3) { join(index[i], index[i + 1]); join(index[i], index[i + 2]); }
    const components = new Map(), pbr = gltf.materials[mi].pbrMetallicRoughness;
    for (let i = 0; i < parents.length; i++) {
      const key = find(i);
      if (!components.has(key)) components.set(key, { positions: [], colours: [], material: mi, metallic: pbr.metallicFactor || 0 });
      const part = components.get(key);
      part.positions.push(...P.slice(i * 3, i * 3 + 3));
      part.colours.push(C.data.slice(i * C.width, i * C.width + 3).map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1)));
    }
    for (const p of components.values()) {
      Object.assign(p, bounds(p.positions));
      p.color = p.colours[0];
      groups[mi].push(p);
    }
  }
  const extent = bounds(groups.flat().flatMap((p) => p.positions));
  return { paint: groups[0], metal: groups[1], learning: groups[2], extent };
}

export function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Smooth, separately coloured lunar hemispheres: the source determines which side is lit.
export function moon(source, litMaterial, darkMaterial) {
  const light = [0, 0, 0];
  for (let i = 0; i < source.colours.length; i++) if (source.colours[i][0] > 0.9) {
    for (let k = 0; k < 3; k++) light[k] += source.positions[i * 3 + k] - source.center[k];
  }
  light[1] = 0;
  const axis = unit(light), b = unit(cross(axis, [0, 1, 0])), c = cross(axis, b), made = [];
  const segments = 20, rings = 5;
  for (const sign of [1, -1]) {
    const P = [], N = [], U = [], I = [];
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= segments; i++) {
      const t = (j / rings) * Math.PI / 2, a = (i / segments) * Math.PI * 2;
      const n = axis.map((v, k) => sign * v * Math.cos(t) + (b[k] * Math.cos(a) + c[k] * Math.sin(a)) * Math.sin(t));
      P.push(...n.map((v, k) => source.center[k] + v * source.size[k] / 2)); N.push(...n);
      U.push(i / segments, sign > 0 ? j / (2 * rings) : 1 - j / (2 * rings));
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
      const a = j * (segments + 1) + i, d = a + segments + 1;
      I.push(...(sign > 0 ? [a, d + 1, a + 1, a, d, d + 1] : [a, a + 1, d + 1, a, d + 1, d]));
    }
    made.push(mesh(sign > 0 ? litMaterial : darkMaterial, P, N, U, I));
  }
  fit(made, source);
  return made;
}

export function globe(source, material, segments = 20, rings = 10) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= segments; i++) {
    const lat = Math.PI * j / rings, lon = 2 * Math.PI * i / segments;
    const n = [Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon)];
    P.push(...n.map((v, k) => source.center[k] + v * source.size[k] / 2)); N.push(...n); U.push(i / segments, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return mesh(material, P, N, U, I);
}

// Keep each original land patch a distinct part, flush against the same globe face.
export function land(source, earth, material, index) {
  const P = [], N = [], U = [], I = [], count = 20;
  const place = (x, y) => {
    const nx = (x - earth.center[0]) / (earth.size[0] / 2), ny = (y - earth.center[1]) / (earth.size[1] / 2);
    const nz = Math.sqrt(Math.max(0.015, 1 - nx * nx - ny * ny));
    P.push(x, y, earth.center[2] + nz * earth.size[2] / 2 + 0.00018);
    N.push(...unit([nx, ny, nz])); U.push(nx * 0.5 + 0.5, ny * 0.5 + 0.5);
  };
  place(source.center[0], source.center[1]);
  for (let i = 0; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = 0.83 + Math.sin(a * 3 + index) * 0.1 + Math.sin(a * 7 + 0.8) * 0.06;
    place(source.center[0] + Math.cos(a) * source.size[0] * r / 2, source.center[1] + Math.sin(a) * source.size[1] * r / 2);
    if (i < count) I.push(0, i + 1, i + 2);
  }
  return mesh(material, P, N, U, I);
}

export function orbit(source, material, vertical) {
  const P = [], N = [], U = [], I = [], segments = 48, sides = 6;
  const thin = vertical ? 2 : 1, tube = source.size[thin] / 2;
  const ra = source.size[0] / 2 - tube, rb = source.size[vertical ? 1 : 2] / 2 - tube;
  for (let j = 0; j <= segments; j++) for (let i = 0; i <= sides; i++) {
    const a = j / segments * Math.PI * 2, t = i / sides * Math.PI * 2;
    const p = [(ra + Math.cos(t) * tube) * Math.cos(a), (rb + Math.cos(t) * tube) * Math.sin(a), Math.sin(t) * tube];
    const n = [Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)];
    if (!vertical) { [p[1], p[2]] = [p[2], p[1]]; [n[1], n[2]] = [n[2], n[1]]; }
    P.push(...p.map((v, k) => v + source.center[k])); N.push(...n); U.push(j / segments * 4, i / sides);
  }
  for (let j = 0; j < segments; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    I.push(...(vertical ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b]));
  }
  const part = mesh(material, P, N, U, I);
  fit([part], source);
  return part;
}

function fit(parts, target) {
  const extent = bounds(parts.flatMap((p) => p.positions));
  const scale = target.size.map((v, k) => v / extent.size[k]);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = target.center[k] + (p.positions[i + k] - extent.center[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}

export function catalogSize(source, row) {
  // Include the thin applied graphics in the final centred catalog envelope.
  const extent = bounds(allParts().flatMap((p) => p.positions));
  const scale = [row.w / extent.size[0], row.h / extent.size[1], row.d / extent.size[2]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - extent.center[0]) * scale[0];
      p.positions[i + 1] = (p.positions[i + 1] - extent.min[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - extent.center[2]) * scale[2];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}
