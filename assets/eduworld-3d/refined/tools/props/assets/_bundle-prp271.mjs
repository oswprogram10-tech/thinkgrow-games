import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const M = { body: 0, second: 1, base: 2, steel: 3, brass: 4, gasket: 5, paper: 6, label: 7, shadow: 8 };
const mat = (material, x, y, z, w, h, d, r = 0.003) => roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 0.012, uv: 0.6 });
const cyl = (material, x, y, z, radius, length, axis = 'y', seg = 12) =>
  cylinder(material, x, y, z, radius, length, { axis, seg, bevel: Math.min(0.0025, length * 0.12, radius * 0.12), res: 0.025 });
const hex = (material, x, y, z, radius, length, axis = 'y') => cyl(material, x, y, z, radius, length, axis, 6);
const linear = (color) => [...color.slice(0, 3).map((v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}), 1];

function readOriginalColors(short) {
  const data = readFileSync(ORIGINALS + short + '.glb');
  let offset = 12, json, bin;
  while (offset < data.length) {
    const length = data.readUInt32LE(offset), type = data.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) {
      json = JSON.parse(data.toString('utf8', offset + 8, offset + 8 + length));
      bin = offset + 16 + length;
      break;
    }
    offset += 8 + length;
  }
  if (!json || !bin) throw Error(`Could not read original GLB colours for ${short}`);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { VEC3: 3, VEC4: 4 }[a.type], bytes = { 5121: 1, 5123: 2, 5126: 4 }[a.componentType];
    const stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = bin + (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes;
      const raw = a.componentType === 5126 ? data.readFloatLE(at) : a.componentType === 5123 ? data.readUInt16LE(at) : data.readUInt8(at);
      return a.normalized && a.componentType === 5123 ? raw / 65535 : a.normalized && a.componentType === 5121 ? raw / 255 : raw;
    }));
  };
  return json.meshes[0].primitives.map((primitive) => {
    const colors = accessor(primitive.attributes.COLOR_0), factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const groups = new Map();
    for (const raw of colors) {
      const color = raw.map((v, k) => v * (factor[k] ?? 1)), key = color.slice(0, 3).map((v) => v.toFixed(4)).join(',');
      if (!groups.has(key)) groups.set(key, { color, count: 0 });
      groups.get(key).count++;
    }
    return [...groups.values()].sort((a, b) => b.count - a.count);
  });
}

function sourceMaterials(short) {
  const source = readOriginalColors(short), take = (primitive, predicate, fallback) => {
    const match = (source[primitive] || []).find((entry) => predicate(entry.color));
    return match?.color || fallback;
  };
  const fallbackDark = [0.06, 0.035, 0.03, 1], paper = linear(PALETTE.ivory);
  let body, second, base, steel, brass, gasket, white;
  if (short.endsWith('002')) {
    body = take(0, (c) => c[1] > 0.1 && c[2] < 0.1, fallbackDark);
    second = take(0, (c) => c[1] < 0.1 && c[0] > 0.5, body);
    steel = take(1, (c) => c[0] > 0.5, body);
    const darks = (source[1] || []).filter(({ color }) => color[0] < 0.1);
    base = darks.find(({ color }) => color[0] > 0.018)?.color || darks[0]?.color || body;
    gasket = darks.find(({ color }) => color[0] < 0.018)?.color || base;
    brass = take(2, () => true, steel); white = paper;
  } else if (short.endsWith('001')) {
    body = take(0, (c) => c[1] < 0.1 && c[0] > 0.5, fallbackDark);
    second = take(0, (c) => c[1] > 0.1 && c[2] < 0.1, body);
    const darks = (source[1] || []).filter(({ color }) => color[0] < 0.1);
    base = darks.find(({ color }) => color[0] > 0.018)?.color || darks[0]?.color || body;
    gasket = darks.find(({ color }) => color[0] < 0.018)?.color || base;
    steel = take(2, (c) => c[0] > 0.5 && c[2] > 0.5, body);
    brass = take(2, (c) => c[0] > c[1] && c[2] < 0.1, steel); white = paper;
  } else if (short.endsWith('004')) {
    body = take(0, () => true, fallbackDark); second = body;
    steel = take(1, (c) => c[0] > 0.5 && c[2] > 0.5, body);
    base = take(1, (c) => c[0] < 0.1, body); gasket = base;
    brass = steel; white = take(1, (c) => c[0] > 0.95 && c[1] > 0.95 && c[2] > 0.95, paper);
  } else {
    body = take(0, () => true, fallbackDark); second = body;
    base = body; gasket = fallbackDark; brass = take(1, () => true, body);
    steel = brass; white = paper;
  }
  // The kit renders every material non-metallic, so the original's metallic grey steel (0.45) would read white;
  // darken it to the grey the original shows.
  if (steel && steel !== body && steel[0] > 0.5 && steel[2] > 0.5) steel = [steel[0] * 0.5, steel[1] * 0.5, steel[2] * 0.5, steel[3] ?? 1];
  if (short.endsWith('004')) brass = steel;
  return { body, second, base, steel, brass, gasket, white, paper };
}

function lathe(material, cx, cz, profile, seg = 18) {
  const positions = [], normals = [], uvs = [], indices = [];
  const slope = profile.map((p, i) => {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)];
    return (b[1] - a[1]) / Math.max(0.0001, b[0] - a[0]);
  });
  profile.forEach(([y, radius], ring) => {
    for (let s = 0; s <= seg; s++) {
      const angle = (s / seg) * Math.PI * 2, x = Math.cos(angle), z = Math.sin(angle), inv = 1 / Math.hypot(1, slope[ring]);
      positions.push(cx + radius * x, y, cz + radius * z);
      normals.push(x * inv, -slope[ring] * inv, z * inv);
      uvs.push(s / seg, y);
    }
  });
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < seg; s++) {
    const a = j * (seg + 1) + s, b = (j + 1) * (seg + 1) + s;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  for (const [ring, top] of [[0, false], [profile.length - 1, true]]) {
    const [y, radius] = profile[ring], center = positions.length / 3;
    positions.push(cx, y, cz); normals.push(0, top ? 1 : -1, 0); uvs.push(0.5, 0.5);
    for (let s = 0; s <= seg; s++) {
      const angle = (s / seg) * Math.PI * 2;
      positions.push(cx + radius * Math.cos(angle), y, cz + radius * Math.sin(angle));
      normals.push(0, top ? 1 : -1, 0); uvs.push(0.5 + Math.cos(angle) * 0.5, 0.5 + Math.sin(angle) * 0.5);
    }
    for (let s = 0; s < seg; s++) {
      const i = center + 1 + s, j = i + 1;
      indices.push(...(top ? [center, i, j] : [center, j, i]));
    }
  }
  const part = { material, positions, normals, uvs, indices };
  setBounds(part); allParts().push(part); return part;
}

function annulus(axis, material, cx, cy, cz, outer, inner, thick, seg = 18) {
  const basis = axis === 'y' ? [[0, 0, 1], [1, 0, 0], [0, 1, 0]]
    : axis === 'x' ? [[0, 1, 0], [0, 0, 1], [1, 0, 0]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const [u, v, n] = basis, positions = [], normals = [], uvs = [], indices = [], half = thick / 2;
  const ring = (radius, t, normal) => {
    const first = positions.length / 3;
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
      positions.push(cx + u[0] * co * radius + v[0] * si * radius + n[0] * t,
        cy + u[1] * co * radius + v[1] * si * radius + n[1] * t,
        cz + u[2] * co * radius + v[2] * si * radius + n[2] * t);
      normals.push(...normal(co, si)); uvs.push(s / seg, t / thick + 0.5);
    }
    return first;
  };
  const outerBottom = ring(outer, -half, (a, b) => [u[0] * a + v[0] * b, u[1] * a + v[1] * b, u[2] * a + v[2] * b]);
  const outerTop = ring(outer, half, (a, b) => [u[0] * a + v[0] * b, u[1] * a + v[1] * b, u[2] * a + v[2] * b]);
  const innerBottom = ring(inner, -half, (a, b) => [-(u[0] * a + v[0] * b), -(u[1] * a + v[1] * b), -(u[2] * a + v[2] * b)]);
  const innerTop = ring(inner, half, (a, b) => [-(u[0] * a + v[0] * b), -(u[1] * a + v[1] * b), -(u[2] * a + v[2] * b)]);
  const push = (a, b, c, d, flip = false) => indices.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
  for (let s = 0; s < seg; s++) {
    const ob = outerBottom + s, ot = outerTop + s, ib = innerBottom + s, it = innerTop + s;
    push(ob, ob + 1, ot + 1, ot); push(ib, ib + 1, it + 1, it, true);
    push(ot, ot + 1, it + 1, it); push(ob, ib, ib + 1, ob + 1, true);
  }
  const part = { material, positions, normals, uvs, indices };
  setBounds(part); allParts().push(part); return part;
}

function setBounds(part) {
  const p = part.positions, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  part.box = { min, max };
}

function screw(x, y, z, material = M.steel, size = 0.006, direction = 1) {
  cyl(material, x, y, z + direction * 0.0015, size, 0.003, 'z', 8);
  mat(M.shadow, x, y, z + direction * 0.0031, size * 1.05, 0.0012, 0.0007, 0.0003);
}

function badge(x, y, z, width = 0.104, height = 0.048) {
  mat(M.paper, x, y, z, width, height, 0.006, 0.005);
  const print = decal(M.label, x, y, z + 0.0033, width - 0.009, height - 0.008, '+z');
  print.uvs = print.uvs.map((v, i) => i % 2 ? v * 0.5 : v);
  for (const sx of [-1, 1]) for (const sy of [-1, 1])
    screw(x + sx * (width / 2 - 0.008), y + sy * (height / 2 - 0.008), z + 0.004, M.brass, 0.0028);
}

function serviceSticker(x, y, z, width, height) {
  const print = decal(M.label, x, y, z, width, height, '-z');
  print.uvs = print.uvs.map((v, i) => i % 2 ? 0.5 + v * 0.5 : v);
}

function baseDetails(radius, y, steel = false) {
  const fastener = steel ? M.steel : M.brass;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    cyl(fastener, x * radius * 0.48, y, z * radius * 0.48, 0.008, 0.006, 'y', 8);
  }
  for (const x of [-0.045, 0, 0.045]) mat(M.gasket, x, 0.064, radius * 0.985, 0.008, 0.018, 0.002, 0.001);
}

function sideOutlets({ half, y, z, sourceMaterial = M.body, collarMaterial = M.steel, endMaterial = M.steel, radius = 0.043, endRadius = 0.057, brassFace = false }) {
  cyl(sourceMaterial, 0, y, z, radius, half * 1.66, 'x', 14);
  for (const s of [-1, 1]) {
    cyl(collarMaterial, s * (half - 0.057), y, z, endRadius, 0.076, 'x', 12);
    annulus('x', M.gasket, s * (half - 0.017), y, z, endRadius * 0.86, endRadius * 0.69, 0.003, 12);
    cyl(endMaterial, s * (half - 0.009), y, z, endRadius * 0.76, 0.018, 'x', 10);
    hex(brassFace ? M.brass : M.shadow, s * (half - 0.001), y, z, endRadius * 0.31, 0.004, 'x');
    annulus('x', brassFace ? M.brass : M.steel, s * (half - 0.013), y, z, endRadius * 0.45, endRadius * 0.34, 0.003, 10);
  }
}

function frontOutlet({ x, y, z, radius = 0.06, reach = 0.085, collarMaterial = M.steel, centerMaterial = M.shadow, boltMaterial = M.brass }) {
  cyl(M.body, x, y, z - reach * 0.24, radius * 0.68, reach, 'z', 12);
  cyl(collarMaterial, x, y, z + reach * 0.15, radius, reach * 0.72, 'z', 12);
  annulus('z', M.gasket, x, y, z + reach * 0.54, radius * 0.89, radius * 0.72, 0.006, 14);
  hex(collarMaterial, x, y, z + reach * 0.69, radius * 0.75, reach * 0.25, 'z');
  cyl(centerMaterial, x, y, z + reach * 0.84, radius * 0.42, 0.003, 'z', 12);
  cyl(boltMaterial, x, y, z + reach * 0.86, radius * 0.16, 0.003, 'z', 8);
}

function highPressure(short) {
  // Yellow pressure barrel, red bonnet, twin Storz outlets, and the deep black mounting shoe.
  lathe(M.base, 0, 0, [[0, 0.145], [0.014, 0.175], [0.050, 0.195], [0.145, 0.205], [0.190, 0.170], [0.210, 0.148]], 20);
  lathe(M.body, 0, 0, [[0.184, 0.126], [0.205, 0.144], [0.244, 0.146], [0.662, 0.146], [0.699, 0.137]], 20);
  annulus('y', M.gasket, 0, 0.449, 0, 0.153, 0.137, 0.030, 20);
  annulus('y', M.steel, 0, 0.696, 0, 0.153, 0.133, 0.014, 20);
  lathe(M.second, 0, 0, [[0.683, 0.128], [0.708, 0.157], [0.735, 0.162], [0.798, 0.124], [0.847, 0.087]], 20);
  cyl(M.brass, 0, 0.858, 0, 0.045, 0.022, 'y', 8);
  mat(M.brass, 0, 0.891, 0, 0.073, 0.058, 0.073, 0.008);
  sideOutlets({ half: 0.290, y: 0.579, z: 0, radius: 0.041, endRadius: 0.060, sourceMaterial: M.body, collarMaterial: M.steel, endMaterial: M.steel, brassFace: true });
  // Raised inventory plate, four fasteners, body seams and a service-drain cover on the rear.
  badge(0, 0.354, 0.143, 0.124, 0.058);
  serviceSticker(0, 0.365, -0.148, 0.092, 0.044);
  baseDetails(0.185, 0.169);
  annulus('y', M.steel, 0, 0.221, 0, 0.151, 0.137, 0.009, 18);
  cyl(M.steel, 0, 0.323, -0.147, 0.027, 0.009, 'z', 10);
  cyl(M.gasket, 0, 0.323, -0.153, 0.014, 0.003, 'z', 10);
}

function lowProfile(short) {
  // The low-set cast foot and squat signal-red barrel retain its slim silhouette and silver bands.
  lathe(M.base, 0, 0, [[0, 0.125], [0.012, 0.157], [0.055, 0.174], [0.124, 0.172], [0.158, 0.145]], 20);
  lathe(M.body, 0, 0, [[0.143, 0.103], [0.165, 0.119], [0.225, 0.121], [0.648, 0.121], [0.701, 0.124], [0.745, 0.102]], 20);
  annulus('y', M.steel, 0, 0.246, 0, 0.131, 0.116, 0.017, 18);
  annulus('y', M.steel, 0, 0.681, 0, 0.134, 0.116, 0.018, 18);
  lathe(M.body, 0, 0, [[0.724, 0.102], [0.761, 0.115], [0.796, 0.090], [0.823, 0.055]], 18);
  cyl(M.steel, 0, 0.836, 0, 0.035, 0.028, 'y', 8);
  // Side couplings plus the prominent front-facing main outlet from the original.
  sideOutlets({ half: 0.280, y: 0.490, z: 0.025, radius: 0.035, endRadius: 0.049, sourceMaterial: M.body, collarMaterial: M.steel, endMaterial: M.steel, brassFace: false });
  frontOutlet({ x: -0.028, y: 0.451, z: 0.108, radius: 0.064, reach: 0.092, collarMaterial: M.steel, centerMaterial: M.white, boltMaterial: M.steel });
  badge(0.060, 0.326, 0.109, 0.101, 0.052);
  serviceSticker(0, 0.500, -0.123, 0.081, 0.041);
  baseDetails(0.155, 0.127, true);
  for (const x of [-0.078, 0, 0.078]) mat(M.gasket, x, 0.052, 0.169, 0.009, 0.015, 0.002, 0.001);
  cyl(M.steel, 0, 0.199, -0.117, 0.021, 0.008, 'z', 10);
}

function municipalHydrant(short) {
  // Red barrel, yellow bonnet and the characteristic brass/steel operating caps.
  lathe(M.base, 0, 0, [[0, 0.135], [0.014, 0.166], [0.052, 0.187], [0.146, 0.193], [0.190, 0.159], [0.208, 0.143]], 20);
  lathe(M.body, 0, 0, [[0.182, 0.120], [0.205, 0.139], [0.250, 0.140], [0.687, 0.140], [0.729, 0.128]], 20);
  annulus('y', M.brass, 0, 0.208, 0, 0.151, 0.135, 0.010, 20);
  annulus('y', M.gasket, 0, 0.436, 0, 0.148, 0.132, 0.020, 20);
  lathe(M.second, 0, 0, [[0.702, 0.123], [0.724, 0.149], [0.746, 0.153], [0.798, 0.110], [0.842, 0.075]], 20);
  annulus('y', M.brass, 0, 0.735, 0, 0.155, 0.132, 0.011, 18);
  cyl(M.brass, 0, 0.856, 0, 0.045, 0.025, 'y', 8);
  mat(M.brass, 0, 0.883, 0, 0.070, 0.034, 0.070, 0.007);
  sideOutlets({ half: 0.320, y: 0.635, z: 0.012, radius: 0.041, endRadius: 0.055, sourceMaterial: M.body, collarMaterial: M.steel, endMaterial: M.steel, brassFace: true });
  frontOutlet({ x: 0, y: 0.575, z: 0.124, radius: 0.066, reach: 0.094, collarMaterial: M.steel, centerMaterial: M.gasket, boltMaterial: M.brass });
  badge(0, 0.335, 0.138, 0.124, 0.058);
  serviceSticker(0, 0.535, -0.142, 0.091, 0.044);
  baseDetails(0.174, 0.173);
  for (const x of [-0.083, 0.083]) {
    cyl(M.brass, x, 0.517, 0.133, 0.008, 0.003, 'z', 8);
    mat(M.gasket, x, 0.517, 0.136, 0.006, 0.0012, 0.0008, 0.0003);
  }
  cyl(M.steel, 0, 0.292, -0.139, 0.024, 0.008, 'z', 10);
  cyl(M.gasket, 0, 0.292, -0.145, 0.011, 0.003, 'z', 10);
}

function classicStandpipe(short) {
  // A taller crimson pillar with a bell-shaped foot, traditional cap and two brass-ended arms.
  lathe(M.body, 0, 0, [[0, 0.115], [0.018, 0.136], [0.050, 0.161], [0.102, 0.174], [0.148, 0.163], [0.190, 0.143], [0.222, 0.121], [0.242, 0.116],
    [0.276, 0.138], [0.420, 0.138], [0.440, 0.128], [0.710, 0.128], [0.758, 0.140], [0.798, 0.110], [0.852, 0.084], [0.883, 0.060]], 20);
  annulus('y', M.brass, 0, 0.231, 0, 0.160, 0.140, 0.016, 20);
  annulus('y', M.brass, 0, 0.736, 0, 0.127, 0.108, 0.018, 18);
  lathe(M.brass, 0, 0, [[0.867, 0.055], [0.879, 0.076], [0.900, 0.082], [0.914, 0.064]], 16);
  cyl(M.brass, 0, 0.918, 0, 0.030, 0.030, 'y', 8);
  cyl(M.brass, 0, 0.938, 0, 0.112, 0.024, 'y', 16); // wide operating wheel on top, as in the original
  // The brass ends and stop collars remain on the original cross-arm positions.
  sideOutlets({ half: 0.275, y: 0.615, z: 0, radius: 0.032, endRadius: 0.043, sourceMaterial: M.body, collarMaterial: M.body, endMaterial: M.brass, brassFace: true });
  for (const s of [-1, 1]) {
    annulus('x', M.brass, s * 0.215, 0.615, 0, 0.046, 0.033, 0.012, 12);
    hex(M.brass, s * 0.272, 0.615, 0, 0.010, 0.004, 'x');
  }
  badge(0, 0.421, 0.114, 0.108, 0.051);
  serviceSticker(0, 0.535, -0.118, 0.083, 0.041);
  for (const s of [-1, 1]) {
    cyl(M.brass, s * 0.094, 0.281, 0.091, 0.007, 0.004, 'z', 8);
    mat(M.gasket, s * 0.094, 0.281, 0.094, 0.005, 0.001, 0.0007, 0.0003);
    cyl(M.brass, s * 0.105, 0.145, 0.126, 0.006, 0.004, 'z', 8);
  }
  annulus('y', M.brass, 0, 0.052, 0, 0.177, 0.164, 0.009, 20);
  cyl(M.body, 0, 0.055, -0.177, 0.021, 0.008, 'z', 10);
}

function fitCatalog(row) {
  const parts = allParts();
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      part.positions[i] = (part.positions[i] - min[0]) * scale[0] - target[0] / 2;
      part.positions[i + 1] = (part.positions[i + 1] - min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - min[2]) * scale[2] - target[2] / 2;
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    delete part.decal;
    setBounds(part);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
}

export default async function make(row) {
  const colors = sourceMaterials(row.short), paper = colors.white || linear(PALETTE.ivory), textures = [await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#fffaf0"/><rect x="5" y="5" width="310" height="110" rx="12" fill="#fffaf0" stroke="#c7463a" stroke-width="7"/><path d="M17 19v82" stroke="#c7463a" stroke-width="5"/><circle cx="53" cy="60" r="28" fill="#c7463a"/><text x="53" y="69" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fffaf0" text-anchor="middle">119</text><text x="201" y="63" font-family="WenQuanYi Zen Hei,sans-serif" font-size="42" font-weight="bold" fill="#533d35" text-anchor="middle">소화전</text><text x="201" y="91" font-family="WenQuanYi Zen Hei,sans-serif" font-size="16" fill="#5c708c" text-anchor="middle">소방시설 · 안전점검</text><rect x="5" y="125" width="310" height="110" rx="12" fill="#fffaf0" stroke="#5c708c" stroke-width="5"/><rect x="17" y="139" width="48" height="82" rx="7" fill="#c7463a"/><path d="M29 179h24m-12-12v24" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/><text x="194" y="177" font-family="WenQuanYi Zen Hei,sans-serif" font-size="31" font-weight="bold" fill="#533d35" text-anchor="middle">정기 점검</text><text x="194" y="205" font-family="WenQuanYi Zen Hei,sans-serif" font-size="16" fill="#5c708c" text-anchor="middle">배수구 · 개폐 확인</text></svg>', 256, 192,
  )];
  const materials = [
    { name: 'Original hydrant enamel', color: colors.body },
    { name: 'Original bonnet colour', color: colors.second },
    { name: 'Original cast mounting colour', color: colors.base },
    { name: 'Original steel coupling colour', color: colors.steel },
    { name: 'Original brass fittings', color: colors.brass },
    { name: 'Original dark band and gasket colour', color: colors.gasket },
    { name: 'Ivory nameplate ground', color: paper },
    { name: 'Korean fire-service label', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Small recessed detail', color: colors.gasket },
  ];
  if (row.short.endsWith('002')) highPressure(row.short);
  else if (row.short.endsWith('004')) lowProfile(row.short);
  else if (row.short.endsWith('001')) municipalHydrant(row.short);
  else if (row.short.endsWith('003')) classicStandpipe(row.short);
  else throw Error(`Unexpected prop.street hydrant ${row.short}`);
  fitCatalog(row);
  return { materials, textures, bake: { strength: 0.12 } };
}
