import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const BYTE_SIZE = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const BYTE_READ = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

const COLOR_NAMES = {
  '118,108,92': 'Original goral warm brown coat',
  '131,118,97': 'Original reindeer warm brown coat',
  '24,32,37': 'Original charcoal nose and hooves',
  '16,22,27': 'Original dark eyes',
  '235,214,183': 'Original warm eye glints',
  '206,194,166': 'Original warm ivory horns and antlers',
  '171,112,104': 'Original rose inner ears',
};

const unit = (v) => {
  const length = Math.hypot(...v) || 1;
  return v.map((n) => n / length);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function readAccessor(json, binary, index) {
  const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
  const width = COMPONENTS[accessor.type], size = BYTE_SIZE[accessor.componentType], read = BYTE_READ[accessor.componentType];
  const divisor = accessor.normalized ? (accessor.componentType === 5121 ? 255 : accessor.componentType === 5123 ? 65535 : 4294967295) : 1;
  return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: width }, (_, k) =>
    binary[read]((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || width * size) + k * size) / divisor));
}

// Each color and the overall bounds are read from this particular source GLB. Anatomy positions below follow its
// visible source components; the generated surfaces keep those centers and extents while smoothing the low-poly mesh.
function readSource(short) {
  const bytes = readFileSync(`${SOURCE}${short}.glb`), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength)), binary = bytes.subarray(28 + jsonLength);
  const colors = new Map(), bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const primitive of json.meshes[0].primitives) {
    const positions = readAccessor(json, binary, primitive.attributes.POSITION);
    const vertexColors = primitive.attributes.COLOR_0 === undefined
      ? positions.map(() => [1, 1, 1])
      : readAccessor(json, binary, primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (let i = 0; i < positions.length; i++) {
      const point = positions[i];
      for (let k = 0; k < 3; k++) {
        bounds.min[k] = Math.min(bounds.min[k], point[k]);
        bounds.max[k] = Math.max(bounds.max[k], point[k]);
      }
      const key = vertexColors[i].slice(0, 3).map((v, k) => Math.round(v * factor[k] * 255)).join(',');
      if (!colors.has(key)) colors.set(key, key.split(',').map(Number));
    }
  }
  const materials = [...colors].map(([key, rgb]) => ({ name: COLOR_NAMES[key] || `Original source color ${key}`, color: [...rgb.map((v) => v / 255), 1] }));
  const materialByColor = new Map([...colors.keys()].map((key, index) => [key, index]));
  return { bounds, materialByColor, materials };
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

function ellipsoid(material, cx, cy, cz, rx, ry, rz, longitude = 14, latitude = 9) {
  const positions = [], normals = [], indices = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      positions.push(cx + rx * cp * ct, cy + ry * sp, cz + rz * cp * st);
      normals.push(...unit([cp * ct / rx, sp / ry, cp * st / rz]));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return addMesh(material, positions, normals, indices);
}

function orientedEllipsoid(material, center, axis, lengthRadius, widthRadius, depthRadius, longitude = 12, latitude = 8) {
  const along = unit(axis), across = unit([along[1], -along[0], 0]), positions = [], normals = [], indices = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      const lateral = cp * ct * widthRadius, longitudinal = sp * lengthRadius, depth = cp * st * depthRadius;
      positions.push(...center.map((v, k) => v + across[k] * lateral + along[k] * longitudinal + (k === 2 ? depth : 0)));
      normals.push(...unit(along.map((v, k) =>
        across[k] * (cp * ct / widthRadius) + v * (sp / lengthRadius) + (k === 2 ? cp * st / depthRadius : 0))));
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
  const positions = [], normals = [], indices = [], samples = [];
  for (let span = 0; span < controls.length - 1; span++) {
    const p0 = controls[Math.max(0, span - 1)], p1 = controls[span];
    const p2 = controls[span + 1], p3 = controls[Math.min(controls.length - 1, span + 2)];
    const r0 = radii[Math.max(0, span - 1)], r1 = radii[span], r2 = radii[span + 1], r3 = radii[Math.min(radii.length - 1, span + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps, t2 = t * t, t3 = t2 * t;
      const catmull = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      samples.push({ point: [0, 1, 2].map((k) => catmull(p0[k], p1[k], p2[k], p3[k])), radius: catmull(r0, r1, r2, r3) });
    }
  }
  samples.push({ point: [...controls.at(-1)], radius: radii.at(-1) });
  for (let j = 0; j < samples.length; j++) {
    const tangent = unit(samples[Math.min(j + 1, samples.length - 1)].point.map((v, k) => v - samples[Math.max(j - 1, 0)].point[k]));
    const ref = Math.abs(tangent[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1];
    const u = unit(cross(tangent, ref)), v = unit(cross(tangent, u));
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

function ridgeRing(material, center, axis, radius, tubeRadius, around = 12, across = 5) {
  const tangent = unit(axis), ref = Math.abs(tangent[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1];
  const u = unit(cross(tangent, ref)), v = unit(cross(tangent, u)), positions = [], normals = [], indices = [];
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

function materialIndex(source, key, short) {
  const index = source.materialByColor.get(key);
  if (index === undefined) throw new Error(`${short}: original GLB is missing required color ${key}`);
  return index;
}

function fitCatalog(row, source) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], part.positions[i + k]);
    hi[k] = Math.max(hi[k], part.positions[i + k]);
  }
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  const shift = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const part of parts) {
    part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < part.positions.length; i += 3) {
      const old = part.positions.slice(i, i + 3);
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (old[k] + shift[k]) * scale[k];
        part.normals[i + k] /= scale[k];
        part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]);
        part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
      }
      const n = unit(part.normals.slice(i, i + 3));
      n.forEach((v, k) => { part.normals[i + k] = v; });
    }
  }
  if (Math.abs(source.bounds.min[1]) > 0.0001) throw new Error(`${row.short}: source GLB does not stand on y=0`);
}

function makeGoral(row, source, mat) {
  const coat = materialIndex(source, '118,108,92', row.short), dark = materialIndex(source, '24,32,37', row.short);
  const eye = materialIndex(source, '16,22,27', row.short), glint = materialIndex(source, '235,214,183', row.short);
  const horn = materialIndex(source, '206,194,166', row.short), ear = materialIndex(source, '171,112,104', row.short);

  // Body source envelope: x ±.177, y .408–.833, z -.501–.383.
  ellipsoid(coat, 0, 0.6205, -0.059, 0.177, 0.2125, 0.442, 18, 12);
  ellipsoid(coat, 0, 0.635, 0.205, 0.133, 0.174, 0.198, 15, 10); // shoulder/chest blends into the trunk

  // The small, rising neck, head and muzzle follow the three warm-coat source islands at the front.
  ellipsoid(coat, 0, 0.8205, 0.3585, 0.075, 0.1655, 0.1255, 14, 10);
  ellipsoid(coat, 0, 0.986, 0.4575, 0.108, 0.157, 0.1695, 16, 11);
  ellipsoid(coat, 0, 0.9265, 0.593, 0.083, 0.0755, 0.087, 16, 10);
  ellipsoid(coat, 0, 0.785, 0.613, 0.052, 0.057, 0.055, 13, 8);

  // Four long, fine legs remain visibly separate below the low barrel body.
  for (const side of [-1, 1]) for (const z of [-0.303, 0.202]) {
    const x = side * 0.12, front = z > 0;
    tubePath(coat,
      [[side * 0.112, 0.64, z - (front ? 0.025 : -0.015)], [side * 0.123, 0.45, z], [x, 0.235, z + (front ? 0.008 : -0.010)], [x, 0.068, z]],
      [0.045, 0.035, 0.026, 0.022], 8, 2);
    ellipsoid(coat, x, 0.12, z, 0.030, 0.070, 0.034, 9, 6); // rounded fetlock transition
    ellipsoid(dark, x, 0.0225, z, 0.0485, 0.0225, 0.0615, 11, 7);
    for (const toe of [-1, 1]) ellipsoid(dark, x + toe * 0.022, 0.020, z + 0.018, 0.029, 0.020, 0.043, 9, 6);
  }

  // Fine, rear-swept tail and a soft terminal tuft reach the original rear limit.
  tubePath(coat, [[0, 0.63, -0.47], [0, 0.59, -0.54], [0, 0.49, -0.62], [0, 0.435, -0.68]], [0.041, 0.031, 0.016, 0.001], 7, 3);
  ellipsoid(coat, 0, 0.477, -0.614, 0.027, 0.035, 0.052, 10, 7);

  // Compact cheek tufts and a low shoulder ridge give the coat a groomed, softly layered surface.
  for (const side of [-1, 1]) {
    ellipsoid(coat, side * 0.065, 0.885, 0.566, 0.029, 0.045, 0.050, 10, 7);
    ellipsoid(coat, side * 0.078, 0.720, 0.222, 0.027, 0.047, 0.055, 10, 7);
  }
  for (const [x, y, z, sx, sy, sz] of [
    [-0.09, 0.817, 0.00, 0.027, 0.010, 0.070], [-0.03, 0.821, 0.045, 0.024, 0.009, 0.064],
    [0.04, 0.820, 0.09, 0.024, 0.009, 0.062], [0.10, 0.807, 0.13, 0.022, 0.010, 0.054],
  ]) ellipsoid(coat, x, y, z, sx, sy, sz, 9, 6);

  // The source's rose inner ears, charcoal eyes and nose marks, and warm eye catches stay on the face.
  for (const side of [-1, 1]) {
    ellipsoid(coat, side * 0.085, 1.105, 0.432, 0.025, 0.044, 0.032, 10, 7);
    ellipsoid(ear, side * 0.102, 1.113, 0.448, 0.010, 0.029, 0.019, 9, 6);
    ellipsoid(eye, side * 0.083, 1.008, 0.560, 0.010, 0.011, 0.012, 9, 6);
    ellipsoid(glint, side * 0.081, 1.011, 0.570, 0.0033, 0.0040, 0.0025, 7, 5);
    ellipsoid(dark, side * 0.027, 0.899, 0.665, 0.008, 0.0065, 0.008, 8, 5);
  }
  tubePath(dark, [[-0.031, 0.863, 0.656], [0, 0.855, 0.662], [0.031, 0.863, 0.656]], [0.003, 0.002, 0.003], 6, 3);

  // Each narrow warm-ivory horn grows from the source crown position and sweeps gently back.
  for (const side of [-1, 1]) {
    const controls = [[side * 0.047, 1.095, 0.438], [side * 0.060, 1.157, 0.421], [side * 0.071, 1.235, 0.355], [side * 0.079, 1.337, 0.247]];
    tubePath(horn, controls, [0.018, 0.014, 0.008, 0.0006], 7, 4);
    ridgeRing(horn, [side * 0.060, 1.157, 0.421], [side * 0.014, 0.078, -0.066], 0.0137, 0.0015, 9, 4);
    ridgeRing(horn, [side * 0.071, 1.235, 0.355], [side * 0.008, 0.102, -0.108], 0.0078, 0.0010, 9, 4);
  }
  fitCatalog(row, source);
  return { materials: source.materials, textures: [] };
}

function makeReindeer(row, source) {
  const coat = materialIndex(source, '131,118,97', row.short), dark = materialIndex(source, '24,32,37', row.short);
  const eye = materialIndex(source, '16,22,27', row.short), glint = materialIndex(source, '235,214,183', row.short);
  const antler = materialIndex(source, '206,194,166', row.short), ear = materialIndex(source, '171,112,104', row.short);

  // The barrel keeps the source body envelope: x ±.276, y .595–1.215, z -.780–.596.
  ellipsoid(coat, 0, 0.905, -0.092, 0.276, 0.310, 0.688, 18, 12);
  ellipsoid(coat, 0, 1.4385, 0.712, 0.168, 0.230, 0.264, 16, 11); // full source neck volume joins the crown and chest
  tubePath(coat,
    [[0, 0.94, 0.390], [0, 1.095, 0.500], [0, 1.275, 0.625], [0, 1.435, 0.735]],
    [0.145, 0.150, 0.128, 0.102], 10, 4); // continuous throat bridges the barrel and head
  ellipsoid(coat, 0, 1.351, 0.9235, 0.129, 0.110, 0.1355, 16, 10); // head source envelope
  ellipsoid(coat, 0, 1.374, 0.999, 0.074, 0.061, 0.060, 13, 8); // rounded muzzle

  // Long slim legs, four separate fetlocks, and broad split hooves reproduce the source stance and clearance.
  for (const side of [-1, 1]) for (const z of [-0.471, 0.314]) {
    const x = side * 0.184, front = z > 0;
    tubePath(coat,
      [[side * 0.160, 0.87, z - (front ? 0.012 : -0.025)], [side * 0.170, 0.63, z],
        [side * 0.183, 0.34, z + (front ? 0.010 : 0.030)], [x, 0.105, z + (front ? 0.015 : 0.035)]],
      [0.060, 0.047, 0.036, 0.030], 8, 2);
    ellipsoid(coat, x, 0.17, z + (front ? 0.015 : 0.035), 0.041, 0.090, 0.048, 10, 7);
    const hoofZ = z + (front ? 0.015 : 0.035);
    ellipsoid(dark, x, 0.035, hoofZ, 0.076, 0.035, 0.096, 11, 7);
    for (const toe of [-1, 1]) ellipsoid(dark, x + toe * 0.035, 0.031, hoofZ + 0.028, 0.043, 0.030, 0.067, 9, 6);
  }

  // A long back-pointing tail with a rounded tuft touches the rump and ends at the source rear bound.
  tubePath(coat, [[0, 0.79, -0.70], [0, 0.70, -0.84], [0, 0.59, -0.98], [0, 0.56, -1.059]], [0.063, 0.048, 0.024, 0.001], 8, 3);
  ellipsoid(coat, 0, 0.588, -0.974, 0.045, 0.047, 0.071, 11, 7);
  for (const side of [-1, 1]) {
    tubePath(coat, [[side * 0.015, 0.606, -0.982], [side * 0.026, 0.559, -1.020], [side * 0.032, 0.535, -1.047]], [0.017, 0.011, 0.001], 6, 3);
  }

  // Source brown ears sit beneath the antler bases; the rose interiors remain in the same place and color.
  for (const side of [-1, 1]) {
    ellipsoid(coat, side * 0.145, 1.635, 0.701, 0.066, 0.080, 0.022, 12, 8);
    ellipsoid(ear, side * 0.174, 1.638, 0.718, 0.030, 0.045, 0.008, 10, 7);
    ellipsoid(coat, side * 0.078, 1.332, 0.910, 0.026, 0.034, 0.029, 10, 7); // integrated cheek volume
    ellipsoid(eye, side * 0.136, 1.471, 0.872, 0.015, 0.017, 0.018, 9, 6);
    ellipsoid(glint, side * 0.134, 1.476, 0.887, 0.0042, 0.0050, 0.0030, 7, 5);
    ellipsoid(dark, side * 0.039, 1.378, 1.048, 0.011, 0.008, 0.010, 8, 5);
  }
  tubePath(dark, [[-0.050, 1.333, 1.045], [0, 1.326, 1.054], [0.050, 1.333, 1.045]], [0.0032, 0.0022, 0.0032], 6, 3);

  // Soft same-coat relief along the withers and neck reads as short fur and muscle without changing its silhouette.
  for (const [x, y, z, rx, ry, rz] of [
    [-0.15, 1.085, 0.03, 0.035, 0.026, 0.105], [-0.09, 1.105, 0.12, 0.030, 0.024, 0.100],
    [0.00, 1.112, 0.17, 0.028, 0.023, 0.100], [0.09, 1.099, 0.15, 0.030, 0.024, 0.100],
    [0.15, 1.071, 0.06, 0.034, 0.025, 0.105], [-0.13, 1.175, 0.43, 0.031, 0.040, 0.060],
    [0.13, 1.175, 0.43, 0.031, 0.040, 0.060],
  ]) ellipsoid(coat, x, y, z, rx, ry, rz, 9, 6);

  // Broad branched antlers retain the original span and high, forked silhouette in warm source ivory.
  for (const side of [-1, 1]) {
    const beam = [
      [side * 0.105, 1.620, 0.642], [side * 0.125, 1.830, 0.653], [side * 0.185, 2.065, 0.658],
      [side * 0.260, 2.265, 0.660], [side * 0.300, 2.370, 0.660],
    ];
    orientedEllipsoid(antler, [side * 0.195, 2.015, 0.655], [side * 0.230, 0.973, 0], 0.370, 0.078, 0.046);
    orientedEllipsoid(antler, [side * 0.375, 2.310, 0.665], [side * 0.480, 0.877, 0], 0.180, 0.046, 0.034);
    tubePath(antler, beam, [0.031, 0.027, 0.023, 0.017, 0.004], 7, 3);
    tubePath(antler,
      [[side * 0.116, 1.690, 0.637], [side * 0.126, 1.910, 0.641], [side * 0.139, 2.205, 0.645], [side * 0.142, 2.498, 0.645]],
      [0.024, 0.020, 0.014, 0.0006], 7, 4);
    tubePath(antler,
      [[side * 0.168, 1.960, 0.660], [side * 0.205, 2.135, 0.665], [side * 0.241, 2.315, 0.668], [side * 0.265, 2.455, 0.668]],
      [0.020, 0.016, 0.010, 0.0008], 7, 3);
    tubePath(antler,
      [[side * 0.232, 2.165, 0.661], [side * 0.309, 2.220, 0.667], [side * 0.369, 2.342, 0.670], [side * 0.397, 2.463, 0.670]],
      [0.018, 0.014, 0.009, 0.0008], 7, 3);
    tubePath(antler,
      [[side * 0.272, 2.285, 0.660], [side * 0.344, 2.298, 0.665], [side * 0.423, 2.354, 0.670], [side * 0.490, 2.498, 0.670]],
      [0.017, 0.013, 0.008, 0.0006], 7, 3);

    // A few tiny raised growth rings follow the antler beam as source-color detail.
    ridgeRing(antler, [side * 0.125, 1.830, 0.653], [side * 0.060, 0.235, 0.005], 0.0255, 0.0016, 10, 4);
    ridgeRing(antler, [side * 0.185, 2.065, 0.658], [side * 0.075, 0.200, 0.002], 0.0215, 0.0014, 10, 4);
    ridgeRing(antler, [side * 0.260, 2.265, 0.660], [side * 0.040, 0.105, 0.001], 0.0155, 0.0012, 10, 4);
  }
  fitCatalog(row, source);
  return { materials: source.materials, textures: [] };
}

export default async function make(row) {
  const source = readSource(row.short);
  if (row.short === 'a160-goral-001-v1') return makeGoral(row, source);
  if (row.short === 'a160-reindeer-001-v1') return makeReindeer(row, source);
  throw new Error(`Unsupported animal in bundle prp242: ${row.short}`);
}
