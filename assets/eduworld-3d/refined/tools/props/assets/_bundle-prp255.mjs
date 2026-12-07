import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const COMPONENT_BYTES = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const COMPONENT_READERS = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const COMPONENT_WIDTHS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

const normalize = (v) => {
  const length = Math.hypot(...v) || 1;
  return v.map((n) => n / length);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function readAccessor(json, binary, index) {
  const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
  const width = COMPONENT_WIDTHS[accessor.type], size = COMPONENT_BYTES[accessor.componentType], reader = COMPONENT_READERS[accessor.componentType];
  const divisor = accessor.normalized ? (accessor.componentType === 5121 ? 255 : accessor.componentType === 5123 ? 65535 : 4294967295) : 1;
  return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: width }, (_, k) =>
    binary[reader]((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || width * size) + k * size) / divisor));
}

function components(positions, colors, indices) {
  const parent = positions.map((_, i) => i);
  const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const join = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };
  const atPosition = new Map();
  for (let i = 0; i < positions.length; i++) {
    const key = positions[i].map((v) => Math.round(v * 100000)).join(',');
    if (atPosition.has(key)) join(i, atPosition.get(key)); else atPosition.set(key, i);
  }
  for (let i = 0; i < indices.length; i += 3) {
    join(indices[i], indices[i + 1]);
    join(indices[i], indices[i + 2]);
  }
  const groups = new Map();
  for (let i = 0; i < positions.length; i++) {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], colors: new Map(), points: 0 });
    const group = groups.get(root), point = positions[i];
    group.points++;
    for (let k = 0; k < 3; k++) {
      group.min[k] = Math.min(group.min[k], point[k]);
      group.max[k] = Math.max(group.max[k], point[k]);
    }
    const color = colors[i].join(',');
    group.colors.set(color, (group.colors.get(color) || 0) + 1);
  }
  return [...groups.values()].map((group) => ({ ...group, color: [...group.colors].sort((a, b) => b[1] - a[1])[0][0] }));
}

function readSource(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength)), binary = bytes.subarray(28 + jsonLength);
  const regions = [], colors = new Map();
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = readAccessor(json, binary, primitive.attributes.POSITION);
    const vertexColors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : readAccessor(json, binary, primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const rgb = vertexColors.map((color) => color.slice(0, 3).map((v, k) => Math.round(v * factor[k] * 255)));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : readAccessor(json, binary, primitive.indices).map((v) => v[0]);
    for (const component of components(positions, rgb, indices)) {
      const [r, g, b] = component.color.split(',').map(Number);
      if (!colors.has(component.color)) colors.set(component.color, { name: `Original ${short} color ${component.color}`, color: [r / 255, g / 255, b / 255, 1] });
      regions.push({ min: component.min, max: component.max, color: component.color, points: component.points });
    }
  }
  const materials = [...colors.values()], materialByColor = new Map([...colors.keys()].map((key, index) => [key, index]));
  return { regions, materials, materialByColor };
}

function addMesh(material, positions, normals, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const count = positions.length / 3;
  const part = { material, positions, normals, uvs: Array(count * 2).fill(0), indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, bounds, longitude = 10, latitude = 6) {
  longitude = Math.ceil(longitude / 4) * 4;
  if (latitude % 2) latitude++;
  const center = bounds.min.map((v, k) => (v + bounds.max[k]) / 2);
  const radius = bounds.min.map((v, k) => (bounds.max[k] - v) / 2);
  const positions = [], normals = [], indices = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      positions.push(center[0] + radius[0] * cp * ct, center[1] + radius[1] * sp, center[2] + radius[2] * cp * st);
      normals.push(...normalize([cp * ct / radius[0], sp / radius[1], cp * st / radius[2]]));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return addMesh(material, positions, normals, indices);
}

function fitPart(part, bounds) {
  const oldMin = [Infinity, Infinity, Infinity], oldMax = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    oldMin[k] = Math.min(oldMin[k], part.positions[i + k]);
    oldMax[k] = Math.max(oldMax[k], part.positions[i + k]);
  }
  const scale = oldMin.map((v, k) => (bounds.max[k] - bounds.min[k]) / (oldMax[k] - v));
  part.box = { min: [...bounds.min], max: [...bounds.max] };
  for (let i = 0; i < part.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = bounds.min[k] + (part.positions[i + k] - oldMin[k]) * scale[k];
      part.normals[i + k] /= scale[k];
    }
    const normal = normalize(part.normals.slice(i, i + 3));
    normal.forEach((v, k) => { part.normals[i + k] = v; });
  }
}

function tube(material, controls, radii, sides = 8, steps = 3) {
  const samples = [];
  for (let span = 0; span < controls.length - 1; span++) {
    const p0 = controls[Math.max(0, span - 1)], p1 = controls[span], p2 = controls[span + 1], p3 = controls[Math.min(controls.length - 1, span + 2)];
    const r0 = radii[Math.max(0, span - 1)], r1 = radii[span], r2 = radii[span + 1], r3 = radii[Math.min(radii.length - 1, span + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps, t2 = t * t, t3 = t2 * t;
      const catmull = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      samples.push({ point: [0, 1, 2].map((k) => catmull(p0[k], p1[k], p2[k], p3[k])), radius: catmull(r0, r1, r2, r3) });
    }
  }
  samples.push({ point: [...controls.at(-1)], radius: radii.at(-1) });
  const positions = [], normals = [], indices = [];
  for (let j = 0; j < samples.length; j++) {
    const tangent = normalize(samples[Math.min(j + 1, samples.length - 1)].point.map((v, k) => v - samples[Math.max(j - 1, 0)].point[k]));
    const reference = Math.abs(tangent[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1];
    const u = normalize(cross(tangent, reference)), v = normalize(cross(tangent, u));
    for (let i = 0; i < sides; i++) {
      const angle = 2 * Math.PI * i / sides, radial = u.map((q, k) => q * Math.cos(angle) + v[k] * Math.sin(angle));
      positions.push(...samples[j].point.map((q, k) => q + radial[k] * Math.max(0.0005, samples[j].radius)));
      normals.push(...radial);
    }
  }
  for (let j = 0; j < samples.length - 1; j++) for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides, a = j * sides + i, b = j * sides + next, c = (j + 1) * sides + next, d = (j + 1) * sides + i;
    indices.push(a, b, c, a, c, d);
  }
  return addMesh(material, positions, normals, indices);
}

function legShape(material, region) {
  const b = region, x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2;
  const dx = (b.max[0] - b.min[0]) * 0.22, dz = (b.max[2] - b.min[2]) * 0.15;
  const part = tube(material, [
    [x - dx, b.max[1], z - dz], [x + dx, b.min[1] + (b.max[1] - b.min[1]) * 0.70, z + dz],
    [x - dx * 0.6, b.min[1] + (b.max[1] - b.min[1]) * 0.32, z - dz], [x, b.min[1], z + dz * 0.2],
  ], [0.030, 0.026, 0.020, 0.012], 8, 3);
  fitPart(part, b);
}

function webbedFoot(material, b) {
  const width = b.max[0] - b.min[0], height = b.max[1] - b.min[1], depth = b.max[2] - b.min[2];
  const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2, radius = Math.max(0.001, height * 0.22);
  ellipsoid(material, {
    min: [cx - width * 0.16, b.min[1], b.min[2]],
    max: [cx + width * 0.16, b.max[1], b.min[2] + depth * 0.34],
  }, 8, 4);
  const toeStarts = [-0.12, 0, 0.12], toeEnds = [-0.5, 0, 0.5];
  for (let i = 0; i < toeStarts.length; i++) {
    const x0 = cx + width * toeStarts[i], x1 = cx + width * toeEnds[i];
    const z0 = b.min[2] + depth * 0.24, z1 = b.max[2] - radius;
    const toe = tube(material, [
      [x0, cy, z0], [x0 + (x1 - x0) * 0.40, cy + height * 0.06, z0 + depth * 0.28],
      [x0 + (x1 - x0) * 0.78, cy + height * 0.03, z0 + depth * 0.68], [x1, cy, z1],
    ], [radius * 0.82, radius * 0.72, radius * 0.53, radius * 0.12], 6, 2);
    for (let p = 0; p < toe.positions.length; p += 3) {
      toe.positions[p] = Math.max(b.min[0], Math.min(b.max[0], toe.positions[p]));
      toe.positions[p + 1] = Math.max(b.min[1], Math.min(b.max[1], toe.positions[p + 1]));
      toe.positions[p + 2] = Math.max(b.min[2], Math.min(b.max[2], toe.positions[p + 2]));
    }
  }
}

function tailShape(material, region) {
  const b = region, x = (b.min[0] + b.max[0]) / 2, y = (b.min[1] + b.max[1]) / 2;
  const part = tube(material, [
    [x, y, b.max[2]], [x, y + (b.max[1] - b.min[1]) * 0.12, b.min[2] + (b.max[2] - b.min[2]) * 0.70],
    [x, y - (b.max[1] - b.min[1]) * 0.10, b.min[2] + (b.max[2] - b.min[2]) * 0.32], [x, y, b.min[2]],
  ], [0.040, 0.034, 0.022, 0.001], 8, 3);
  fitPart(part, b);
}

function peacockFeather(material, region) {
  const b = region, positive = (b.min[0] + b.max[0]) >= 0;
  const rootX = positive ? b.min[0] : b.max[0], tipX = positive ? b.max[0] : b.min[0];
  const rootY = b.min[1], tipY = b.max[1], rootZ = b.max[2], tipZ = b.min[2];
  const positions = [], normals = [], indices = [], stations = 8;
  const axis = [tipX - rootX, tipY - rootY, tipZ - rootZ];
  const across = [-axis[1], axis[0], 0];
  const frontNormal = normalize(cross(axis, across)), backNormal = frontNormal.map((v) => -v);
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, centerX = rootX + (tipX - rootX) * t, centerY = rootY + (tipY - rootY) * t;
    const centerZ = rootZ + (tipZ - rootZ) * t;
    const width = Math.sin(Math.PI * t) * Math.min(0.032, (b.max[0] - b.min[0]) * 0.14, (b.max[1] - b.min[1]) * 0.06);
    const dx = tipX - rootX, dy = tipY - rootY, length = Math.hypot(dx, dy) || 1;
    const ox = -dy / length * width, oy = dx / length * width;
    const loX = Math.max(b.min[0], Math.min(b.max[0], centerX - ox)), hiX = Math.max(b.min[0], Math.min(b.max[0], centerX + ox));
    const loY = Math.max(b.min[1], Math.min(b.max[1], centerY - oy)), hiY = Math.max(b.min[1], Math.min(b.max[1], centerY + oy));
    const thickness = Math.min(0.0015, (b.max[2] - b.min[2]) * 0.02) * Math.sin(Math.PI * t);
    const lowZ = Math.max(b.min[2], centerZ - thickness), highZ = Math.min(b.max[2], centerZ + thickness);
    positions.push(loX, loY, lowZ, hiX, hiY, lowZ, loX, loY, highZ, hiX, hiY, highZ);
    normals.push(...backNormal, ...backNormal, ...frontNormal, ...frontNormal);
    if (i < stations) {
      const a = i * 4, c = a + 4;
      indices.push(a, a + 1, c + 1, a, c + 1, c, a + 2, c + 2, c + 3, a + 2, c + 3, a + 3,
        a, c, c + 2, a, c + 2, a + 2, a + 1, a + 3, c + 3, a + 1, c + 3, c + 1);
    }
  }
  return addMesh(material, positions, normals, indices);
}

function addWingFeathers(source, wings, mainColor) {
  const mat = source.materialByColor.get(mainColor);
  for (const wing of wings) {
    const b = wing, width = b.max[0] - b.min[0], height = b.max[1] - b.min[1], depth = b.max[2] - b.min[2];
    const featherDepth = depth * 0.24;
    for (const t of [0.22, 0.36, 0.50, 0.64, 0.78]) {
      const cy = b.min[1] + height * t, cx = (b.min[0] + b.max[0]) / 2 + (t - 0.5) * width * 0.22;
      const cz = b.max[2] - featherDepth / 2 - depth * 0.012;
      const w = Math.max(0.007, width * 0.52), h = Math.max(0.008, height * 0.085), d = Math.max(0.006, featherDepth * 0.72);
      ellipsoid(mat, { min: [cx - w / 2, cy - h / 2, cz - d / 2], max: [cx + w / 2, cy + h / 2, cz + d / 2] }, 8, 4);
    }
  }
}

function fitCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  for (const part of parts) {
    part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const value = (part.positions[i + k] - min[k]) * scale[k] + (k === 0 ? -row.w / 2 : k === 1 ? 0 : -row.d / 2);
        part.positions[i + k] = value;
        part.normals[i + k] /= scale[k];
        part.box.min[k] = Math.min(part.box.min[k], value);
        part.box.max[k] = Math.max(part.box.max[k], value);
      }
      const normal = normalize(part.normals.slice(i, i + 3));
      normal.forEach((v, k) => { part.normals[i + k] = v; });
    }
  }
}

export default async function make(row) {
  const source = readSource(row.short), primary = source.regions
    .filter((region) => region.points > 200)
    .sort((a, b) => b.points - a.points)[0];
  if (!primary) throw new Error(`${row.short}: no source body component found`);
  const regions = source.regions;
  const wings = regions.filter((region) => {
    const w = region.max[0] - region.min[0], h = region.max[1] - region.min[1], d = region.max[2] - region.min[2];
    return region.color === primary.color && region.points >= 240 && region.points <= 400 && w < 0.13 && h > 0.10 && d > 0.14 && Math.abs((region.min[0] + region.max[0]) / 2) > 0.025;
  });

  for (const region of regions) {
    const material = source.materialByColor.get(region.color);
    const bounds = { min: region.min, max: region.max };
    const w = region.max[0] - region.min[0], h = region.max[1] - region.min[1], d = region.max[2] - region.min[2];
    const centerZ = (region.min[2] + region.max[2]) / 2;
    if (row.short === 'a160-peafowl-001-v1' && region.color === '92,128,107' && w > 0.15 && centerZ < -0.1) {
      peacockFeather(material, bounds);
    } else if (region.color === '156,121,59' && h < 0.035 && w > 0.07 && d > 0.06 && centerZ < 0.28) {
      webbedFoot(material, bounds);
    } else if (region.color === '156,121,59' && h > 0.12 && region.min[1] < 0.03 && h > Math.max(w, d) * 1.35) {
      legShape(material, bounds);
    } else if (h > Math.max(w, d) * 1.8 && centerZ > 0.08 && region.min[1] > 0.38 && h > 0.22) {
      const x = (region.min[0] + region.max[0]) / 2, z = centerZ;
      const part = tube(material, [[x, region.min[1], z], [x + w * 0.06, region.min[1] + h * 0.32, z + d * 0.08],
        [x - w * 0.04, region.min[1] + h * 0.70, z - d * 0.05], [x, region.max[1], z]], [0.055, 0.065, 0.060, 0.035], 10, 3);
      fitPart(part, bounds);
    } else if (centerZ < -0.12 && d > Math.max(w, h) * 1.65 && d > 0.10) {
      tailShape(material, bounds);
    } else {
      ellipsoid(material, bounds, region.points < 80 ? 8 : 10, region.points < 80 ? 4 : 6);
    }
  }

  addWingFeathers(source, wings, primary.color);
  fitCatalog(row);
  // Overlapping ellipsoids over-occlude with the default bake, so keep it light to preserve the original colours.
  return { materials: source.materials, textures: [], bake: { strength: row.short === 'a160-peafowl-001-v1' ? 0.05 : 0.12 } };
}
