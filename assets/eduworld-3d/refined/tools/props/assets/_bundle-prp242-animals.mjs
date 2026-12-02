import { readFileSync } from 'node:fs';
import { allParts, roundedBox } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const COMPONENT_BYTES = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const COMPONENT_READERS = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const COMPONENT_WIDTHS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COLOR_NAMES = {
  '118,108,92': 'Original goral coat',
  '131,118,97': 'Original reindeer coat',
  '24,32,37': 'Original charcoal details and hooves',
  '16,22,27': 'Original dark eyes',
  '235,214,183': 'Original warm eye glints',
  '206,194,166': 'Original ivory horns and antlers',
  '171,112,104': 'Original rose inner ears',
};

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

function findComponents(positions, colors, indices) {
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
    if (!groups.has(root)) groups.set(root, { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], colors: new Map() });
    const group = groups.get(root), point = positions[i];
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
  for (const primitive of json.meshes[0].primitives) {
    const positions = readAccessor(json, binary, primitive.attributes.POSITION);
    const vertexColors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : readAccessor(json, binary, primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const rgb = vertexColors.map((color) => color.slice(0, 3).map((v, k) => Math.round(v * factor[k] * 255)));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : readAccessor(json, binary, primitive.indices).map((v) => v[0]);
    for (const component of findComponents(positions, rgb, indices)) {
      const [r, g, b] = component.color.split(',').map(Number), key = component.color;
      if (!colors.has(key)) colors.set(key, { name: COLOR_NAMES[key] || `Original source color ${key}`, color: [r / 255, g / 255, b / 255, 1] });
      regions.push({ min: component.min, max: component.max, color: key });
    }
  }
  const materials = [...colors.values()], materialByColor = new Map([...colors.keys()].map((key, index) => [key, index]));
  return { regions, materials, materialByColor };
}

function region(source, short, bounds) {
  const tolerance = 0.0008;
  const found = source.regions.find((candidate) => [candidate.min, candidate.max].every((edge, side) =>
    edge.every((value, axis) => Math.abs(value - bounds[side][axis]) <= tolerance)));
  if (!found) throw new Error(`${short}: original GLB part bounds were not found (${bounds.flat().join(',')})`);
  return found;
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

function tubePath(material, controls, radii, sides = 7, steps = 3) {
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

function palmatePlate(material, bounds, side) {
  const outlineControls = [
    [0.18, 0.00], [0.43, 0.10], [0.72, 0.20], [0.92, 0.31], [1.00, 0.45], [0.92, 0.58],
    [0.72, 0.60], [0.77, 0.79], [0.66, 0.93], [0.47, 1.00], [0.29, 0.90], [0.22, 0.70],
    [0.07, 0.80], [0.00, 0.66], [0.12, 0.50], [0.03, 0.33], [0.16, 0.19],
  ];
  const outline = [];
  for (let span = 0; span < outlineControls.length; span++) {
    const p0 = outlineControls[(span + outlineControls.length - 1) % outlineControls.length];
    const p1 = outlineControls[span], p2 = outlineControls[(span + 1) % outlineControls.length], p3 = outlineControls[(span + 2) % outlineControls.length];
    for (let step = 0; step < 4; step++) {
      const t = step / 4, t2 = t * t, t3 = t2 * t;
      const catmull = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      outline.push([0, 1].map((k) => Math.max(0, Math.min(1, catmull(p0[k], p1[k], p2[k], p3[k])))));
    }
  }
  const min = bounds.min, max = bounds.max, width = max[0] - min[0], height = max[1] - min[1], depth = max[2] - min[2];
  const thickness = Math.min(0.025, depth * 0.22), bevel = thickness * 0.22, count = outline.length;
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
  const frontNormal = normalize([0, -(depth - thickness) / height, 1]), backNormal = frontNormal.map((v) => -v);
  const coordinate = ([u, v], layer, inner = false) => {
    const s = inner ? 0.955 : 1, x = center[0] + (side > 0 ? 1 : -1) * (u - 0.5) * width * s;
    const y = center[1] + (v - 0.5) * height * s;
    const zCenter = min[2] + thickness / 2 + v * (depth - thickness);
    return [x, y, zCenter + layer];
  };
  const positions = [], normals = [], indices = [];
  const appendRing = (layer, inset, normal) => {
    const start = positions.length / 3;
    for (const point of outline) {
      positions.push(...coordinate(point, layer, inset));
      normals.push(...normal);
    }
    return start;
  };
  const frontOuter = appendRing(thickness / 2, false, frontNormal), frontInner = appendRing(thickness / 2 - bevel, true, frontNormal);
  const frontCenter = positions.length / 3;
  positions.push(...coordinate([0.5, 0.5], thickness / 2 - bevel, false)); normals.push(...frontNormal);
  const backOuter = appendRing(-thickness / 2, false, backNormal), backInner = appendRing(-thickness / 2 + bevel, true, backNormal);
  const backCenter = positions.length / 3;
  positions.push(...coordinate([0.5, 0.5], -thickness / 2 + bevel, false)); normals.push(...backNormal);
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    indices.push(frontOuter + i, frontInner + i, frontInner + next, frontOuter + i, frontInner + next, frontOuter + next);
    indices.push(frontCenter, frontInner + i, frontInner + next);
    indices.push(backOuter + i, backOuter + next, backInner + next, backOuter + i, backInner + next, backInner + i);
    indices.push(backCenter, backInner + next, backInner + i);
    indices.push(frontOuter + i, frontOuter + next, backOuter + next, frontOuter + i, backOuter + next, backOuter + i);
  }
  return addMesh(material, positions, normals, indices);
}

function fitToSource(part, bounds) {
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
    const n = normalize(part.normals.slice(i, i + 3));
    n.forEach((v, k) => { part.normals[i + k] = v; });
  }
}

function regionShape(source, short, bounds, detail = [10, 6]) {
  const original = region(source, short, bounds);
  const part = ellipsoid(source.materialByColor.get(original.color), original, ...detail);
  return { original, part };
}

function regionTube(source, short, bounds, controls, radii, sides = 7, steps = 3) {
  const original = region(source, short, bounds);
  const part = tubePath(source.materialByColor.get(original.color), controls, radii, sides, steps);
  fitToSource(part, original);
  return { original, part };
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

function ridgeRing(material, center, axis, radius, tubeRadius, around = 9, across = 3) {
  const tangent = normalize(axis), reference = Math.abs(tangent[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1];
  const u = normalize(cross(tangent, reference)), v = normalize(cross(tangent, u)), positions = [], normals = [], indices = [];
  for (let j = 0; j <= across; j++) for (let i = 0; i <= around; i++) {
    const a = 2 * Math.PI * i / around, b = 2 * Math.PI * j / across;
    const outward = u.map((q, k) => q * Math.cos(a) + v[k] * Math.sin(a));
    const radial = outward.map((q, k) => q * Math.cos(b) + tangent[k] * Math.sin(b));
    positions.push(...center.map((q, k) => q + outward[k] * radius + radial[k] * tubeRadius));
    normals.push(...radial);
  }
  for (let j = 0; j < across; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + around + 1;
    indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return addMesh(material, positions, normals, indices);
}

function sourceMaterial(source, short, color) {
  const index = source.materialByColor.get(color);
  if (index === undefined) throw new Error(`${short}: original GLB does not contain required color ${color}`);
  return index;
}

const GORAL = {
  body: [[-0.1773, 0.4080, -0.5013], [0.1773, 0.8330, 0.3828]],
  leg: [
    [[-0.1502, 0.0336, -0.3743], [-0.0298, 0.6445, -0.2475]], [[-0.1502, 0.0361, 0.1295], [-0.0298, 0.6409, 0.2562]],
    [[0.0298, 0.0336, -0.3743], [0.1502, 0.6445, -0.2475]], [[0.0298, 0.0361, 0.1295], [0.1502, 0.6409, 0.2562]],
  ],
  thigh: [
    [[-0.1745, 0.4215, -0.3733], [-0.0159, 0.6375, -0.2333]], [[-0.1581, 0.4215, 0.1355], [-0.0323, 0.6375, 0.2454]],
    [[0.0159, 0.4215, -0.3733], [0.1745, 0.6375, -0.2333]], [[0.0323, 0.4215, 0.1355], [0.1581, 0.6375, 0.2454]],
  ],
  hoof: [
    [[-0.1681, 0.0000, -0.3646], [-0.0695, 0.0449, -0.2407]], [[-0.1681, 0.0000, 0.1396], [-0.0695, 0.0449, 0.2634]],
    [[0.0695, 0.0000, -0.3646], [0.1681, 0.0449, -0.2407]], [[0.0695, 0.0000, 0.1396], [0.1681, 0.0449, 0.2634]],
  ],
  tail: [[-0.0297, 0.3885, -0.6804], [0.1092, 0.6794, -0.4780]],
  neck: [[-0.0753, 0.6545, 0.2329], [0.0753, 0.9860, 0.4835]],
  head: [[-0.1080, 0.8288, 0.2880], [0.1080, 1.1432, 0.6272]],
  muzzle: [[-0.0832, 0.8508, 0.5063], [0.0832, 1.0017, 0.6804]],
  beard: [[-0.0324, 0.7137, 0.5610], [0.0324, 0.8531, 0.6256]],
  ears: [
    [[-0.1350, 1.0759, 0.4373], [-0.0486, 1.1845, 0.4646]], [[0.0486, 1.0759, 0.4373], [0.1350, 1.1845, 0.4646]],
  ],
  innerEars: [
    [[-0.1143, 1.0878, 0.4603], [-0.0693, 1.1549, 0.4636]], [[0.0693, 1.0878, 0.4603], [0.1143, 1.1549, 0.4636]],
  ],
  horns: [
    [[-0.0855, 1.1027, 0.2369], [-0.0371, 1.3385, 0.4492]], [[0.0371, 1.1027, 0.2369], [0.0855, 1.3385, 0.4492]],
  ],
  nostrils: [
    [[-0.0532, 0.9338, 0.6580], [-0.0367, 0.9534, 0.6697]], [[0.0372, 0.9338, 0.6580], [0.0538, 0.9534, 0.6697]],
  ],
  mouthCorners: [
    [[-0.0592, 0.8984, 0.6449], [-0.0389, 0.9080, 0.6699]], [[0.0389, 0.8984, 0.6449], [0.0592, 0.9080, 0.6699]],
  ],
  eyes: [
    [[-0.0974, 0.9973, 0.5485], [-0.0778, 1.0190, 0.5714]], [[0.0778, 0.9973, 0.5485], [0.0974, 1.0190, 0.5714]],
  ],
  glints: [
    [[-0.0959, 1.0102, 0.5584], [-0.0922, 1.0143, 0.5626]], [[0.0881, 1.0102, 0.5638], [0.0918, 1.0143, 0.5681]],
  ],
};

function makeGoral(row, source) {
  const short = row.short;
  const coat = sourceMaterial(source, short, '118,108,92'), dark = sourceMaterial(source, short, '24,32,37');
  const horn = sourceMaterial(source, short, '206,194,166');

  regionShape(source, short, GORAL.body, [16, 10]);
  for (const bounds of GORAL.thigh) regionShape(source, short, bounds, [10, 6]);
  for (const bounds of GORAL.leg) {
    const x = (bounds[0][0] + bounds[1][0]) / 2, z = (bounds[0][2] + bounds[1][2]) / 2, front = z > 0;
    regionTube(source, short, bounds,
      [[x, bounds[1][1] - 0.015, z + (front ? -0.012 : 0.010)], [x * 1.02, 0.45, z], [x * 0.96, 0.23, z + (front ? 0.006 : -0.006)], [x, bounds[0][1] + 0.012, z]],
      [0.044, 0.034, 0.023, 0.014], 7, 2);
  }
  for (const bounds of GORAL.hoof) {
    const { original } = regionShape(source, short, bounds, [10, 6]);
    const x = (bounds[0][0] + bounds[1][0]) / 2, y = 0.022, z = (bounds[0][2] + bounds[1][2]) / 2;
    tubePath(dark, [[x, y, bounds[1][2] - 0.012], [x, y - 0.003, z + 0.012], [x, y, z - 0.012]], [0.0018, 0.0015, 0.0007], 5, 2);
    void original;
  }

  regionTube(source, short, GORAL.tail,
    [[0.005, 0.63, -0.485], [0.022, 0.59, -0.545], [0.074, 0.49, -0.620], [0.104, 0.40, -0.670]],
    [0.035, 0.024, 0.011, 0.001], 7, 3);
  regionTube(source, short, GORAL.neck,
    [[0, 0.67, 0.265], [0, 0.76, 0.325], [0, 0.87, 0.410], [0, 0.97, 0.470]],
    [0.065, 0.080, 0.070, 0.035], 9, 3);
  regionShape(source, short, GORAL.head, [14, 8]);
  regionShape(source, short, GORAL.muzzle, [12, 7]);
  regionTube(source, short, GORAL.beard,
    [[0, 0.850, 0.592], [0, 0.815, 0.594], [0, 0.755, 0.594], [0, 0.716, 0.592]],
    [0.022, 0.021, 0.013, 0.001], 7, 3);
  for (const bounds of GORAL.ears) regionShape(source, short, bounds, [10, 6]);
  for (const bounds of GORAL.innerEars) regionShape(source, short, bounds, [9, 5]);
  for (const bounds of GORAL.horns) {
    const side = (bounds[0][0] + bounds[1][0]) / 2 < 0 ? -1 : 1;
    regionTube(source, short, bounds,
      [[side * 0.050, 1.110, 0.438], [side * 0.058, 1.172, 0.407], [side * 0.069, 1.245, 0.342], [side * 0.080, 1.334, 0.245]],
      [0.018, 0.014, 0.008, 0.0008], 7, 4);
    ridgeRing(horn, [side * 0.061, 1.180, 0.400], [side * 0.010, 0.070, -0.065], 0.0115, 0.0012, 8, 3);
  }
  for (const bounds of GORAL.nostrils) regionShape(source, short, bounds, [8, 5]);
  for (const bounds of GORAL.mouthCorners) regionShape(source, short, bounds, [8, 5]);
  for (const bounds of GORAL.eyes) regionShape(source, short, bounds, [9, 5]);
  for (const bounds of GORAL.glints) regionShape(source, short, bounds, [7, 4]);

  fitCatalog(row);
  return { materials: source.materials, textures: [] };
}

const REINDEER = {
  body: [[-0.2757, 0.5952, -0.7803], [0.2757, 1.2152, 0.5959]],
  leg: [
    [[-0.2336, 0.0523, -0.5826], [-0.0464, 0.9411, -0.3866]], [[-0.2336, 0.0561, 0.2016], [-0.0464, 0.9356, 0.3987]],
    [[0.0464, 0.0523, -0.5826], [0.2336, 0.9411, -0.3866]], [[0.0464, 0.0561, 0.2016], [0.2336, 0.9356, 0.3987]],
  ],
  thigh: [
    [[-0.2714, 0.6162, -0.5816], [-0.0247, 0.9300, -0.3643]], [[-0.2459, 0.6162, 0.2113], [-0.0503, 0.9300, 0.3820]],
    [[0.0247, 0.6162, -0.5816], [0.2714, 0.9300, -0.3643]], [[0.0503, 0.6162, 0.2113], [0.2459, 0.9300, 0.3820]],
  ],
  hoof: [
    [[-0.2615, 0.0000, -0.5674], [-0.1081, 0.0699, -0.3749]], [[-0.2615, 0.0000, 0.2173], [-0.1081, 0.0699, 0.4099]],
    [[0.1081, 0.0000, -0.5674], [0.2615, 0.0699, -0.3749]], [[0.1081, 0.0000, 0.2173], [0.2615, 0.0699, 0.4099]],
  ],
  tail: [[-0.0462, 0.5664, -1.0590], [0.1700, 0.9937, -0.7449]],
  lowerNeck: [[-0.1172, 0.9548, 0.3638], [0.1172, 1.4384, 0.7513]],
  upperNeck: [[-0.1680, 1.2090, 0.4483], [0.1680, 1.6678, 0.9763]],
  head: [[-0.1294, 1.2411, 0.7880], [0.1294, 1.4613, 1.0590]],
  ears: [
    [[-0.2100, 1.5694, 0.6806], [-0.0756, 1.7281, 0.7231]], [[0.0756, 1.5694, 0.6806], [0.2100, 1.7281, 0.7231]],
  ],
  innerEars: [
    [[-0.1777, 1.5869, 0.7165], [-0.1079, 1.6847, 0.7217]], [[0.1079, 1.5869, 0.7165], [0.1777, 1.6847, 0.7217]],
  ],
  nostrils: [
    [[-0.0828, 1.3622, 1.0242], [-0.0571, 1.3909, 1.0424]], [[0.0579, 1.3622, 1.0242], [0.0836, 1.3909, 1.0424]],
  ],
  mouthCorners: [
    [[-0.0921, 1.3104, 1.0039], [-0.0606, 1.3248, 1.0427]], [[0.0606, 1.3104, 1.0039], [0.0921, 1.3248, 1.0427]],
  ],
  eyes: [
    [[-0.1515, 1.4539, 0.8537], [-0.1210, 1.4876, 0.8894]], [[0.1210, 1.4539, 0.8537], [0.1515, 1.4876, 0.8894]],
  ],
  glints: [
    [[-0.1492, 1.4739, 0.8691], [-0.1434, 1.4803, 0.8758]], [[0.1370, 1.4739, 0.8776], [0.1428, 1.4803, 0.8842]],
  ],
  antlerBeams: [
    [[-0.3059, 1.6121, 0.5748], [-0.0484, 2.3699, 0.7082]], [[0.0484, 1.6121, 0.5748], [0.3059, 2.3699, 0.7082]],
  ],
  antlerTines: [
    [[-0.2482, 1.8020, 0.6263], [-0.1116, 2.0319, 0.8107]], [[-0.2739, 1.9132, 0.6092], [-0.1374, 2.1431, 0.7936]], [[-0.2997, 2.0245, 0.5921], [-0.1632, 2.2543, 0.7765]],
    [[0.1116, 1.8020, 0.6263], [0.2482, 2.0319, 0.8107]], [[0.1374, 1.9132, 0.6092], [0.2739, 2.1431, 0.7936]], [[0.1632, 2.0245, 0.5921], [0.2997, 2.2543, 0.7765]],
  ],
  palms: [
    [[-0.4907, 2.1269, 0.5504], [-0.2373, 2.4995, 0.7006]], [[0.2373, 2.1269, 0.5504], [0.4907, 2.4995, 0.7006]],
  ],
};

function makeReindeer(row, source) {
  const short = row.short;
  const dark = sourceMaterial(source, short, '24,32,37'), antler = sourceMaterial(source, short, '206,194,166');
  regionShape(source, short, REINDEER.body, [16, 10]);
  for (const bounds of REINDEER.thigh) regionShape(source, short, bounds, [10, 6]);
  for (const bounds of REINDEER.leg) {
    const x = (bounds[0][0] + bounds[1][0]) / 2, z = (bounds[0][2] + bounds[1][2]) / 2, front = z > 0;
    regionTube(source, short, bounds,
      [[x, bounds[1][1] - 0.02, z + (front ? -0.015 : 0.020)], [x * 1.02, 0.65, z], [x * 0.98, 0.34, z + (front ? 0.015 : 0.025)], [x, bounds[0][1] + 0.018, z + (front ? 0.015 : 0.035)]],
      [0.059, 0.047, 0.035, 0.026], 7, 2);
  }
  for (const bounds of REINDEER.hoof) {
    regionShape(source, short, bounds, [10, 6]);
    const x = (bounds[0][0] + bounds[1][0]) / 2, y = 0.034, z = (bounds[0][2] + bounds[1][2]) / 2;
    tubePath(dark, [[x, y, bounds[1][2] - 0.017], [x, y - 0.004, z + 0.018], [x, y, z - 0.017]], [0.0020, 0.0016, 0.0007], 5, 2);
  }

  regionTube(source, short, REINDEER.tail,
    [[0.005, 0.84, -0.765], [0.055, 0.77, -0.850], [0.120, 0.65, -0.980], [0.163, 0.58, -1.050]],
    [0.052, 0.039, 0.018, 0.001], 7, 3);
  regionTube(source, short, REINDEER.lowerNeck,
    [[0, 0.97, 0.390], [0, 1.10, 0.490], [0, 1.26, 0.625], [0, 1.43, 0.740]],
    [0.105, 0.132, 0.122, 0.072], 9, 3);
  regionTube(source, short, REINDEER.upperNeck,
    [[0, 1.22, 0.475], [0, 1.34, 0.590], [0, 1.49, 0.790], [0, 1.65, 0.950]],
    [0.100, 0.145, 0.132, 0.064], 9, 3);

  const head = region(source, short, REINDEER.head), coat = source.materialByColor.get(head.color);
  const headCenterY = (head.min[1] + head.max[1]) / 2, headCenterZ = (head.min[2] + head.max[2]) / 2;
  // A longer skull flows into a broad, forward boxy muzzle; both remain rounded and inside the source head envelope.
  ellipsoid(coat, { min: [head.min[0], head.min[1], head.min[2]], max: [head.max[0], head.max[1], headCenterZ + 0.030] }, 14, 8);
  const muzzleBounds = { min: [-0.091, headCenterY - 0.066, headCenterZ + 0.022], max: [0.091, headCenterY + 0.066, head.max[2]] };
  roundedBox(coat,
    (muzzleBounds.min[0] + muzzleBounds.max[0]) / 2,
    (muzzleBounds.min[1] + muzzleBounds.max[1]) / 2,
    (muzzleBounds.min[2] + muzzleBounds.max[2]) / 2,
    muzzleBounds.max[0] - muzzleBounds.min[0], muzzleBounds.max[1] - muzzleBounds.min[1], muzzleBounds.max[2] - muzzleBounds.min[2],
    0.034, { seg: 2, res: 0.045 });
  for (const bounds of REINDEER.ears) regionShape(source, short, bounds, [10, 6]);
  for (const bounds of REINDEER.innerEars) regionShape(source, short, bounds, [9, 5]);
  for (const bounds of REINDEER.nostrils) regionShape(source, short, bounds, [8, 5]);
  for (const bounds of REINDEER.mouthCorners) regionShape(source, short, bounds, [8, 5]);
  for (const bounds of REINDEER.eyes) regionShape(source, short, bounds, [9, 5]);
  for (const bounds of REINDEER.glints) regionShape(source, short, bounds, [7, 4]);

  for (const bounds of REINDEER.antlerBeams) {
    const side = (bounds[0][0] + bounds[1][0]) / 2 < 0 ? -1 : 1;
    regionTube(source, short, bounds,
      [[side * 0.085, 1.650, 0.635], [side * 0.125, 1.850, 0.655], [side * 0.220, 2.120, 0.665], [side * 0.300, 2.355, 0.665]],
      [0.040, 0.034, 0.025, 0.010], 7, 3);
    ridgeRing(antler, [side * 0.132, 1.866, 0.654], [side * 0.050, 0.210, 0.010], 0.027, 0.0014, 8, 3);
  }
  for (let i = 0; i < REINDEER.antlerTines.length; i++) {
    const bounds = REINDEER.antlerTines[i], side = (bounds[0][0] + bounds[1][0]) / 2 < 0 ? -1 : 1;
    const level = i % 3;
    const y0 = 1.825 + level * 0.108, x0 = side * (0.135 + level * 0.026);
    regionTube(source, short, bounds,
      [[x0, y0, 0.650], [side * (0.165 + level * 0.026), y0 + 0.055, 0.700], [side * (0.190 + level * 0.026), y0 + 0.125, 0.765], [side * (0.220 + level * 0.026), y0 + 0.205, 0.805]],
      [0.022, 0.018, 0.011, 0.001], 7, 3);
  }
  for (const bounds of REINDEER.palms) {
    const side = (bounds[0][0] + bounds[1][0]) / 2 < 0 ? -1 : 1;
    const original = region(source, short, bounds);
    // A thin, softly beveled fan with lobed tines restores the source's broad palm rather than a round knob.
    palmatePlate(antler, original, side);
  }

  fitCatalog(row);
  return { materials: source.materials, textures: [] };
}

export default async function make(row) {
  const source = readSource(row.short);
  if (row.short === 'a160-goral-001-v1') return makeGoral(row, source);
  if (row.short === 'a160-reindeer-001-v1') return makeReindeer(row, source);
  throw new Error(`Unsupported animal in bundle prp242: ${row.short}`);
}
