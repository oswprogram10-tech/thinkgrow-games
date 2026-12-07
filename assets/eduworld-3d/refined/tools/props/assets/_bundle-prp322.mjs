import { allParts, cylinder, decal, roundedBox } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const normalize = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};

function addMesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, cx, cy, cz, rx, ry, rz, { seg = 16, rings = 10, rotY = 0 } = {}) {
  const P = [], N = [], U = [], I = [], yaw = (rotY * Math.PI) / 180;
  const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
  for (let j = 0; j <= rings; j++) {
    const phi = (Math.PI * j) / rings, sp = Math.sin(phi), cp = Math.cos(phi);
    for (let i = 0; i <= seg; i++) {
      const theta = (Math.PI * 2 * i) / seg, ct = Math.cos(theta), st = Math.sin(theta);
      const x = rx * sp * ct, y = ry * cp, z = rz * sp * st;
      P.push(cx + x * cyaw + z * syaw, cy + y, cz - x * syaw + z * cyaw);
      const n = normalize([sp * ct / rx, cp / ry, sp * st / rz]);
      N.push(n[0] * cyaw + n[2] * syaw, n[1], -n[0] * syaw + n[2] * cyaw);
      U.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, d = a + seg + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return addMesh(material, P, N, U, I);
}

// A gently bent anatomical root, broad at the crown and narrowed at its free end.
function root(material, profiles, { seg = 10 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profiles.length; j++) {
    const [cx, y, cz, rx, rz] = profiles[j];
    for (let i = 0; i <= seg; i++) {
      const a = (Math.PI * 2 * i) / seg, c = Math.cos(a), s = Math.sin(a);
      P.push(cx + rx * c, y, cz + rz * s);
      N.push(...normalize([c / Math.max(rx, 0.002), 0.12, s / Math.max(rz, 0.002)]));
      U.push(i / seg, j / (profiles.length - 1));
    }
  }
  const stride = seg + 1;
  for (let j = 0; j < profiles.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * stride + i, b = a + 1, d = a + stride, c = d + 1;
    I.push(a, d, b, b, d, c);
  }
  const bottom = P.length / 3, top = bottom + 1;
  P.push(profiles[0][0], profiles[0][1], profiles[0][2], profiles.at(-1)[0], profiles.at(-1)[1], profiles.at(-1)[2]);
  N.push(0, -1, 0, 0, 1, 0); U.push(0.5, 0.5, 0.5, 0.5);
  for (let i = 0; i < seg; i++) {
    I.push(bottom, i, i + 1);
    const k = (profiles.length - 1) * stride + i;
    I.push(top, k + 1, k);
  }
  return addMesh(material, P, N, U, I);
}

// Rounded, low-poly superellipse crown; horizontal rings keep the tooth broad and softly faceted.
function crownBlock(material, cx, cz, ymin, ymax, rx, rz, rings, seg = 12, exponent = 0.72) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < rings.length; j++) {
    const [t, sx, sz] = rings[j], y = ymin + (ymax - ymin) * t;
    for (let i = 0; i <= seg; i++) {
      const a = (2 * Math.PI * i) / seg, c = Math.cos(a), s = Math.sin(a);
      const xx = Math.sign(c) * Math.pow(Math.abs(c), exponent) * rx * sx;
      const zz = Math.sign(s) * Math.pow(Math.abs(s), exponent) * rz * sz;
      P.push(cx + xx, y, cz + zz);
      N.push(...normalize([xx / (rx * rx), (t - 0.5) * 0.16, zz / (rz * rz)]));
      U.push(i / seg, t);
    }
  }
  const stride = seg + 1;
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * stride + i, b = a + 1, d = a + stride, c = d + 1;
    I.push(a, d, c, a, c, b);
  }
  const bottom = P.length / 3, top = bottom + 1;
  P.push(cx, ymin, cz, cx, ymax, cz);
  N.push(0, -1, 0, 0, 1, 0); U.push(0.5, 0.5, 0.5, 0.5);
  for (let i = 0; i < seg; i++) {
    I.push(bottom, i, i + 1);
    const k = (rings.length - 1) * stride + i;
    I.push(top, k + 1, k);
  }
  return addMesh(material, P, N, U, I);
}

function nerveSegment(material, start, end, radius = 0.006, sides = 7) {
  const axis = normalize(end.map((v, i) => v - start[i]));
  const u = normalize(Math.abs(axis[1]) < 0.9 ? [axis[2], 0, -axis[0]] : [1, 0, 0]);
  const v = normalize([
    axis[1] * u[2] - axis[2] * u[1],
    axis[2] * u[0] - axis[0] * u[2],
    axis[0] * u[1] - axis[1] * u[0],
  ]);
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= 2; j++) {
    const t = j / 2;
    for (let i = 0; i <= sides; i++) {
      const a = (Math.PI * 2 * i) / sides, c = Math.cos(a), s = Math.sin(a);
      const n = u.map((x, k) => x * c + v[k] * s);
      P.push(...start.map((x, k) => x + (end[k] - x) * t + n[k] * radius));
      N.push(...n); U.push(i / sides, t);
    }
  }
  const stride = sides + 1;
  for (let j = 0; j < 2; j++) for (let i = 0; i < sides; i++) {
    const a = j * stride + i, b = a + 1, d = a + stride, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return addMesh(material, P, N, U, I);
}

// One continuous swept horseshoe, with sealed integrated terminal caps rather than detached end pieces.
function gumArch(material, { rx, rz, z0, cy, verticalRadius, tubeRadius, arcs = 56, sides = 10, roundedEnds = false }) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= arcs; j++) {
    const capSweep = roundedEnds ? 0.15 : 0;
    const theta = -Math.PI / 2 - capSweep + ((Math.PI + 2 * capSweep) * j) / arcs;
    const st = Math.sin(theta), ct = Math.cos(theta);
    const capT = theta < -Math.PI / 2 ? (-Math.PI / 2 - theta) / capSweep
      : theta > Math.PI / 2 ? (theta - Math.PI / 2) / capSweep : 0;
    const radiusScale = roundedEnds ? Math.cos((Math.min(1, capT) * Math.PI) / 2) : 1;
    for (let i = 0; i <= sides; i++) {
      const phi = (Math.PI * 2 * i) / sides, cp = Math.cos(phi), sp = Math.sin(phi);
      P.push(rx * st + tubeRadius * radiusScale * cp * st, cy + verticalRadius * radiusScale * sp,
        z0 + rz * ct + tubeRadius * radiusScale * cp * ct);
      N.push(...normalize([cp * st / rx, sp / verticalRadius, cp * ct / rz]));
      U.push(j / arcs, i / sides);
    }
  }
  const stride = sides + 1;
  for (let j = 0; j < arcs; j++) for (let i = 0; i < sides; i++) {
    const a = j * stride + i, b = a + 1, d = a + stride, c = d + 1;
    I.push(a, d, c, a, c, b);
  }
  if (!roundedEnds) {
    for (const [row, theta] of [[0, -Math.PI / 2], [arcs, Math.PI / 2]]) {
      const cap = P.length / 3, st = Math.sin(theta), ct = Math.cos(theta);
      P.push(rx * st, cy, z0 + rz * ct);
      N.push(st, 0, 0); U.push(row === 0 ? 0 : 1, 0.5);
      for (let i = 0; i < sides; i++) {
        const a = row * stride + i, b = a + 1;
        if (row === 0) I.push(cap, b, a);
        else I.push(cap, a, b);
      }
    }
  }
  return addMesh(material, P, N, U, I);
}

function baseAndLabel(row, mats) {
  const { w: W, d: D } = row, baseH = 0.08021;
  roundedBox(mats.base, 0, baseH / 2, 0, W, baseH, D, 0.012, { seg: 2, res: 0.075 });
  // Four flush display-plinth screws and a small Korean title plate on the front edge.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    cylinder(mats.metal, x * (W / 2 - 0.034), baseH + 0.00045, z * (D / 2 - 0.034), 0.0075, 0.0015,
      { axis: 'y', seg: 10, bevel: 0.0005, res: 0.1 });
  }
  roundedBox(mats.plate, 0, 0.040, D / 2 - 0.004, 0.245, 0.042, 0.006, 0.008, { seg: 2, res: 0.05 });
  decal(mats.label, 0, 0.040, D / 2 + 0.0002, 0.224, 0.030, '+z');
}

function makeUpright(row, mats) {
  const { w: W, d: D, h: H, short } = row;
  const isSecond = short.endsWith('002');
  baseAndLabel(row, mats);

  // The original plinth's round boss and its narrow dark rear support stay in their source positions.
  const baseTop = 0.08021, collarTop = 0.1375, postTop = 0.73333;
  cylinder(mats.metal, 0, (baseTop + collarTop) / 2, 0, 0.0401, collarTop - baseTop,
    { axis: 'y', seg: 14, bevel: 0.005, res: 0.08 });
  cylinder(mats.metal, 0, (baseTop + postTop) / 2, -0.0745, 0.0135, postTop - baseTop,
    { axis: 'y', seg: 12, bevel: 0.001, res: 0.12 });

  // Source crown bounds: x ±0.21771, y 0.55–0.93958, z −0.1375–0.115.
  const crownTop = isSecond ? 0.93958 : H, crownZ = -0.01125;
  crownBlock(mats.ivory, 0, crownZ, 0.55, 0.925, 0.21771, 0.1265,
    [[0, 0.58, 0.60], [0.05, 0.80, 0.82], [0.18, 0.96, 0.94], [0.55, 1, 1],
      [0.76, 0.99, 0.98], [0.90, 0.94, 0.93], [1, 0.88, 0.86]], 12, 0.76);
  // Low joined-looking enamel cusps keep the broad crown's three soft lobes, not a ball or tall knobs.
  for (const x of [-0.105, 0, 0.105]) {
    ellipsoid(mats.ivory, x, 0.888, crownZ, 0.071, 0.051, 0.060, { seg: 10, rings: 6 });
  }

  // Three broad curved root prongs keep the source's separated root silhouettes and thickness.
  for (const side of [-1, 0, 1]) {
    const x = side * 0.108, center = side === 0;
    root(mats.ivory, [
      [x, 0.228, -0.002, 0.004, 0.005],
      [x + side * 0.004, 0.270, -0.002, center ? 0.020 : 0.023, 0.026],
      [x + side * 0.008, 0.360, 0.000, center ? 0.029 : 0.034, 0.043],
      [x + side * 0.011, 0.475, 0.003, center ? 0.036 : 0.043, 0.057],
      [x + side * 0.006, 0.565, 0.004, center ? 0.042 : 0.049, 0.067],
      [x, 0.636, 0.004, center ? 0.044 : 0.051, 0.070],
    ], { seg: 12 });
  }

  // Preserve the orange enamel cut-away, pink pulp and branching red canal on the +z teaching face.
  ellipsoid(mats.cut, 0, 0.7445, 0.100, 0.160, 0.1375, 0.028, { seg: 14, rings: 9 });
  ellipsoid(mats.pulp, 0, 0.722, 0.129, 0.074, 0.086, 0.013, { seg: 12, rings: 8 });
  const mainNerve = [
    [-0.058, 0.398, 0.067], [-0.052, 0.474, 0.101], [-0.038, 0.548, 0.128],
    [-0.022, 0.625, 0.142], [-0.008, 0.693, 0.147],
  ];
  for (let i = 0; i < mainNerve.length - 1; i++) nerveSegment(mats.nerve, mainNerve[i], mainNerve[i + 1], 0.0065, 6);
  const branch = [[-0.058, 0.398, 0.067], [-0.074, 0.465, 0.089], [-0.069, 0.516, 0.110], [-0.050, 0.570, 0.132]];
  for (let i = 0; i < branch.length - 1; i++) nerveSegment(mats.nerve, branch[i], branch[i + 1], 0.0055, 6);

  if (isSecond) {
    // Three compact rounded back molars retain the source boxes and remain visibly nested into the crown.
    const molarMinY = 0.808, molarMaxY = H;
    for (const x of [-0.1375, 0, 0.1375]) {
      crownBlock(mats.ivory, x, -0.0175, molarMinY, molarMaxY, 0.0705, 0.0675,
        [[0, 0.54, 0.56], [0.08, 0.82, 0.84], [0.22, 0.98, 0.98], [0.78, 1, 1], [0.92, 0.96, 0.96], [1, 0.82, 0.83]], 10, 0.72);
    }
  } else {
    // Let the crown itself finish this variant at the catalog top, within source bounds.
    ellipsoid(mats.ivory, 0, crownTop - 0.045, crownZ, 0.073, 0.045, 0.061, { seg: 10, rings: 6 });
  }
}

function makeJaw(row, mats) {
  const { w: W, d: D } = row;
  baseAndLabel(row, mats);
  cylinder(mats.metal, 0, (0.08021 + 0.1375) / 2, 0, 0.0401, 0.05729,
    { axis: 'y', seg: 14, bevel: 0.005, res: 0.08 });

  // The original has a low ivory horseshoe under the pink gingiva; keep its footprint and 10 cm depth.
  gumArch(mats.ivory, { rx: 0.310, rz: 0.272, z0: -0.061, cy: 0.195,
    verticalRadius: 0.050, tubeRadius: 0.034, arcs: 48, sides: 8 });
  // Thick, unbroken gingiva follows the full open-back U, with rounded ends formed by the same swept mesh.
  gumArch(mats.pulp, { rx: 0.33025, rz: 0.2794, z0: -0.05586, cy: 0.252,
    verticalRadius: 0.080, tubeRadius: 0.040, arcs: 56, sides: 10, roundedEnds: true });

  // Individual rounded-block teeth copied from the eleven original crown centres, dimensions 0.089×0.172×0.092 m.
  const teeth = [
    [-0.296, -0.027], [-0.273, 0.043], [-0.228, 0.105], [-0.163, 0.154], [-0.085, 0.184],
    [0, 0.195], [0.085, 0.184], [0.163, 0.154], [0.228, 0.105], [0.273, 0.043], [0.296, -0.027],
  ];
  for (const [x, z] of teeth) {
    crownBlock(mats.ivory, x, z, 0.269, row.h, 0.0445, 0.046,
      [[0, 0.67, 0.70], [0.10, 0.84, 0.86], [0.25, 0.96, 0.97],
        [0.64, 1, 1], [0.79, 0.98, 0.98], [0.91, 0.88, 0.90], [1, 0.63, 0.66]], 10, 0.82);
  }
}

export default async function make(row) {
  const short = row.short || '';
  const isJaw = short.endsWith('003');
  const baseColor = short.endsWith('001') ? [42, 154, 159]
    : short.endsWith('002') ? [55, 121, 80]
      : [23, 88, 161];
  const materials = [
    { name: 'Original display-plinth colour', color: rgb(...baseColor) },
    // Source EduMetal is metallic 0.48; the darkened base colour preserves its blue-grey steel appearance.
    { name: 'Darkened original stand steel', color: rgb(44, 54, 63) },
    { name: 'Original warm ivory enamel', color: rgb(231, 206, 151) },
    { name: 'Original cut enamel', color: rgb(229, 149, 28) },
    { name: 'Original gum and pulp pink', color: rgb(208, 90, 104) },
    { name: 'Original root-canal red', color: rgb(204, 39, 30) },
    { name: 'Ivory title-plate enamel', color: rgb(248, 244, 232) },
    { name: 'Korean teaching label', texture: 0 },
  ];
  const textures = [await labelTexture([
    { text: isJaw ? '치열 모형' : '치아 단면', size: 32, color: '#5d5144' },
  ], { width: 240, height: 96, paper: '#fffaf0', border: '#d9c9aa', radius: 12, out: [192, 64] })];
  const mats = { base: 0, metal: 1, ivory: 2, cut: 3, pulp: 4, nerve: 5, plate: 6, label: 7 };
  if (isJaw) makeJaw(row, mats);
  else makeUpright(row, mats);
  return { materials, textures, bake: { strength: 0.12 } };
}
