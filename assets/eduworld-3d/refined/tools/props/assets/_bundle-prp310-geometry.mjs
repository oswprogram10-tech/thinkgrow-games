import { readFileSync } from 'node:fs';
import { allParts, decal } from '../../kit.mjs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [size, method, divisor] = {
      5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
      5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
    }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * width) + k * size;
      return binary[method](offset) / (a.normalized ? divisor : 1);
    }));
  }
  return { bytes, json, binary, accessor };
}

export function bounds(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], points[i + k]); max[k] = Math.max(max[k], points[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

// Weld only for identifying the original components. The two telescoping support sections
// share their cap centre, and therefore appear as one component with two measured radii.
export function readOriginal(short) {
  const glb = readGlb(`${ORIGINALS}/${short}.glb`), pieces = [];
  for (const primitive of glb.json.meshes[0].primitives) {
    const positions = glb.accessor(primitive.attributes.POSITION);
    const colors = glb.accessor(primitive.attributes.COLOR_0), indices = glb.accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), welded = new Map();
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = [...p, ...colors[i]].map(v => v.toFixed(6)).join(',');
      if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    positions.forEach((_, i) => {
      const key = root(i);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    });
    const pbr = glb.json.materials[primitive.material].pbrMetallicRoughness;
    for (const ids of groups.values()) {
      const points = ids.flatMap(i => positions[i]);
      const color = colors[ids[0]].map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1));
      pieces.push({ ...bounds(points), points, color, metallic: pbr.metallicFactor ?? 1, source: primitive.material });
    }
  }
  return { ...glb, pieces };
}

export function fit(part, center, size) {
  const before = bounds(part.positions), scale = size.map((v, k) => v / (before.size[k] || 1));
  for (let i = 0; i < part.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = center[k] + (part.positions[i + k] - before.center[k]) * scale[k];
      part.normals[i + k] /= scale[k];
    }
    const length = Math.hypot(...part.normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
  }
  part.box = bounds(part.positions);
  return part;
}

export function barrel(material, center, size, axis, bevel = 0.0025, seg = 24, inset = 0) {
  const along = { x: 0, y: 1, z: 2 }[axis];
  const radius = Math.max(...size.filter((_, k) => k !== along)) / 2;
  const half = size[along] / 2, b = Math.min(bevel, radius * 0.8, half * 0.8), q = Math.SQRT1_2;
  const profile = b ? [
    [radius - b, -half, 0, -1], [radius - b + q * b, -half + b - q * b, q, -q],
    [radius, -half + b, 1, 0], [radius, half - b, 1, 0],
    [radius - b + q * b, half - b + q * b, q, q], [radius - b, half, 0, 1],
  ] : [[radius, -half, 0, -1], [radius, -half, 1, 0], [radius, half, 1, 0], [radius, half, 0, 1]];
  if (inset) {
    profile.unshift([radius * 0.8, -half + inset, 0, -1], [radius * 0.8, -half + inset, -1, 0], [radius * 0.8, -half, -1, 0]);
    profile.push([radius * 0.8, half, -1, 0], [radius * 0.8, half - inset, -1, 0], [radius * 0.8, half - inset, 0, 1]);
  }
  const place = (x, y, z) => axis === 'y' ? [x, y, z] : axis === 'x' ? [y, x, z] : [x, z, y];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [r, y, nr, ny] of profile) for (let i = 0; i <= seg; i++) {
    const angle = i / seg * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
    positions.push(...place(r * c, y, r * s)); normals.push(...place(nr * c, ny, nr * s));
    uvs.push(nr === 0 ? (c * r / radius + 1) / 2 : i / seg * radius * Math.PI * 2 / 0.3,
      nr === 0 ? (s * r / radius + 1) / 2 : y / 0.3);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, c = a + seg + 1;
    indices.push(...(axis === 'y' ? [a, c + 1, a + 1, a, c, c + 1] : [a, a + 1, c + 1, a, c + 1, c]));
  }
  const bottom = positions.length / 3, top = bottom + 1, last = (profile.length - 1) * (seg + 1);
  positions.push(...place(0, -half + inset, 0), ...place(0, half - inset, 0));
  normals.push(...place(0, -1, 0), ...place(0, 1, 0)); uvs.push(0.5, 0.5, 0.5, 0.5);
  for (let i = 0; i < seg; i++) {
    indices.push(...(axis === 'y' ? [bottom, i, i + 1, top, last + i + 1, last + i] : [bottom, i + 1, i, top, last + i, last + i + 1]));
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return fit(part, center, size);
}

export function uvTile(part, [x, y, width, height]) {
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + part.uvs[i] * width) / 512;
    part.uvs[i + 1] = (y + part.uvs[i + 1] * height) / 512;
  }
  return part;
}

const frames = {
  '+z': { right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1] },
  '-z': { right: [-1, 0, 0], up: [0, 1, 0], normal: [0, 0, -1] },
  '+x': { right: [0, 0, -1], up: [0, 1, 0], normal: [1, 0, 0] },
  '-x': { right: [0, 0, 1], up: [0, 1, 0], normal: [-1, 0, 0] },
  up: { right: [1, 0, 0], up: [0, 0, -1], normal: [0, 1, 0] },
};

export function sticker(material, center, width, height, facing, tile) {
  return uvTile(decal(material, ...center, width, height, facing), tile);
}

export function disk(material, center, width, height, facing, tile, seg = 24) {
  const frame = frames[facing], positions = [...center], normals = [...frame.normal], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i <= seg; i++) {
    const angle = i / seg * 2 * Math.PI, x = Math.cos(angle), y = Math.sin(angle);
    positions.push(...center.map((v, k) => v + frame.right[k] * x * width / 2 + frame.up[k] * y * height / 2));
    normals.push(...frame.normal); uvs.push((x + 1) / 2, (1 - y) / 2);
    if (i < seg) indices.push(0, i + 1, i + 2);
  }
  const part = { material, positions, normals, uvs, indices, decal: true, box: bounds(positions) };
  allParts().push(part);
  return uvTile(part, tile);
}

export function screw(material, print, center, facing, radius = 0.0045) {
  const frame = frames[facing], axis = facing === 'up' ? 'y' : facing.slice(-1);
  const depth = 0.0018, along = { x: 0, y: 1, z: 2 }[axis];
  const size = [radius * 2, radius * 2, radius * 2]; size[along] = depth;
  barrel(material, center, size, axis, 0, 6);
  disk(print, center.map((v, k) => v + frame.normal[k] * (depth / 2 + 0.00008)), radius * 1.5, radius * 1.5, facing, [384, 128, 64, 64], 8);
}

export function ellipsoid(material, center, size, seg = 24, rings = 12) {
  const positions = [], normals = [], uvs = [], indices = [], radii = size.map(v => v / 2);
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const latitude = j / rings * Math.PI, longitude = i / seg * Math.PI * 2;
    const p = [Math.sin(latitude) * Math.cos(longitude), Math.cos(latitude), Math.sin(latitude) * Math.sin(longitude)];
    positions.push(...p.map((v, k) => center[k] + v * radii[k]));
    const n = p.map((v, k) => v / radii[k]), length = Math.hypot(...n);
    normals.push(...n.map(v => v / length)); uvs.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

// Narrow ink seam on the cylinder; it follows the curved shell instead of bridging it.
export function shellSeam(material, center, size, axis, offset, width = 0.0012) {
  const positions = [], normals = [], uvs = [], indices = [], a = { x: 0, y: 1, z: 2 }[axis];
  const radial = [0, 1, 2].filter(k => k !== a), seg = 24;
  for (let i = 0; i <= seg; i++) for (const side of [-1, 1]) {
    const angle = i / seg * Math.PI * 2, n = [0, 0, 0], p = [...center];
    p[a] += offset + side * width / 2;
    p[radial[0]] += Math.cos(angle) * (size[radial[0]] / 2 + 0.00018);
    p[radial[1]] += Math.sin(angle) * (size[radial[1]] / 2 + 0.00018);
    n[radial[0]] = Math.cos(angle); n[radial[1]] = Math.sin(angle);
    positions.push(...p); normals.push(...n); uvs.push(i / seg, (side + 1) / 2);
    if (i < seg && side === -1) {
      const k = i * 2;
      indices.push(...(axis === 'y' ? [k, k + 3, k + 2, k, k + 1, k + 3] : [k, k + 2, k + 3, k, k + 3, k + 1]));
    }
  }
  const part = { material, positions, normals, uvs, indices, decal: true, box: bounds(positions) };
  allParts().push(part); return part;
}

// A print following an elliptical hull. theta=0 is the top, +pi/2 faces +z.
// This keeps the edges of service labels and thermal-cover seams against the shell.
export function hullPatch(material, center, size, x, theta, width, height, tile = null, steps = 6) {
  const positions = [], normals = [], uvs = [], indices = [];
  const ry = size[1] / 2, rz = size[2] / 2, halfAngle = height / (ry + rz);
  for (let j = 0; j <= steps; j++) for (const side of [-1, 1]) {
    const angle = theta + (j / steps * 2 - 1) * halfAngle;
    const c = Math.cos(angle), s = Math.sin(angle), n = [0, c / ry, s / rz], length = Math.hypot(...n);
    normals.push(...n.map(v => v / length));
    positions.push(x + side * width / 2, center[1] + c * (ry + 0.00025), center[2] + s * (rz + 0.00025));
    uvs.push(theta < -0.1 ? (1 - side) / 2 : (side + 1) / 2, theta < -0.1 ? 1 - j / steps : j / steps);
    if (j < steps && side === -1) {
      const a = j * 2;
      indices.push(a, a + 2, a + 3, a, a + 3, a + 1);
    }
  }
  const part = { material, positions, normals, uvs, indices, decal: true, box: bounds(positions) };
  allParts().push(part); return tile ? uvTile(part, tile) : part;
}

export function finishSize(row) {
  const parts = allParts(), total = bounds(parts.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / total.size[k]);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - (k === 1 ? total.min[k] : total.center[k])) * scale[k];
        part.normals[i + k] /= scale[k];
      }
      const length = Math.hypot(...part.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
    }
    part.box = bounds(part.positions);
  }
  const points = parts.reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
}
