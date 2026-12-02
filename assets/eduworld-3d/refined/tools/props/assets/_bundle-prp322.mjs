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

// A softly tapered, gently bending root, from its narrow tip up to the gumline.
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

function toothCrown(material, x, cy, z, rx, ry, rz, rotY = 0) {
  const p = [
    [x, cy - ry, z, rx * 0.30, rz * 0.34],
    [x, cy - ry + 0.014, z, rx * 0.64, rz * 0.66],
    [x, cy - ry + 0.041, z, rx * 0.92, rz * 0.92],
    [x, cy - 0.004, z, rx, rz],
    [x, cy + ry - 0.045, z, rx * 0.98, rz * 0.98],
    [x, cy + ry - 0.015, z, rx * 0.78, rz * 0.82],
    [x, cy + ry - 0.004, z, rx * 0.52, rz * 0.54],
    [x, cy + ry, z, rx * 0.30, rz * 0.32],
  ];
  const part = root(material, p, { seg: 12 });
  const yaw = (rotY * Math.PI) / 180, c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i < part.positions.length; i += 3) {
    const dx = part.positions[i] - x, dz = part.positions[i + 2] - z;
    part.positions[i] = x + dx * c + dz * s;
    part.positions[i + 2] = z - dx * s + dz * c;
    const nx = part.normals[i], nz = part.normals[i + 2];
    part.normals[i] = nx * c + nz * s;
    part.normals[i + 2] = -nx * s + nz * c;
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
  return part;
}

function nerveSegment(material, start, end, radius = 0.006, sides = 7) {
  const axis = normalize(end.map((v, i) => v - start[i]));
  let u = normalize(Math.abs(axis[1]) < 0.9 ? [axis[2], 0, -axis[0]] : [1, 0, 0]);
  let v = normalize([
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

function gumArch(material, { rx, rz, z0, cy, ry, tubeRadius, arcs = 64, sides = 12 }) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= arcs; j++) {
    const theta = -Math.PI / 2 + (Math.PI * j) / arcs, st = Math.sin(theta), ct = Math.cos(theta);
    for (let i = 0; i <= sides; i++) {
      const phi = (Math.PI * 2 * i) / sides, cp = Math.cos(phi), sp = Math.sin(phi);
      const radial = tubeRadius * cp;
      P.push((rx + radial) * st, cy + ry * sp, z0 + (rz + radial) * ct);
      N.push(...normalize([cp * st / rx, sp / ry, cp * ct / rz]));
      U.push(j / arcs, i / sides);
    }
  }
  const stride = sides + 1;
  for (let j = 0; j < arcs; j++) for (let i = 0; i < sides; i++) {
    const a = j * stride + i, b = a + 1, d = a + stride, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return addMesh(material, P, N, U, I);
}

function baseAndLabel(row, mats, labelTextureIndex) {
  const { w: W, d: D } = row, baseH = 0.08021;
  roundedBox(mats.base, 0, baseH / 2, 0, W, baseH, D, 0.012, { seg: 2, res: 0.075 });
  // Four small countersunk display-plinth fasteners.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    cylinder(mats.metal, x * (W / 2 - 0.034), baseH + 0.00045, z * (D / 2 - 0.034), 0.0075, 0.0015,
      { axis: 'y', seg: 10, bevel: 0.0005, res: 0.1 });
  }
  // A little Korean title plate on the front edge keeps the teaching aid identifiable.
  roundedBox(mats.plate, 0, 0.040, D / 2 - 0.004, 0.245, 0.042, 0.006, 0.008, { seg: 2, res: 0.05 });
  decal(labelTextureIndex, 0, 0.040, D / 2 + 0.0002, 0.224, 0.030, '+z');
}

function makeUpright(row, mats) {
  const { w: W, d: D, h: H, short } = row;
  const isSecond = short.endsWith('002');
  baseAndLabel(row, mats, 7);

  // Original pedestal hardware: a low round foot and a narrow rear post.
  const baseTop = 0.08021, collarTop = 0.1375, postTop = 0.73333;
  cylinder(mats.metal, 0, (baseTop + collarTop) / 2, 0, 0.0401, collarTop - baseTop,
    { axis: 'y', seg: 14, bevel: 0.005, res: 0.08 });
  cylinder(mats.metal, 0, (baseTop + postTop) / 2, -0.0745, 0.0135, postTop - baseTop,
    { axis: 'y', seg: 12, bevel: 0.001, res: 0.12 });

  const crownTop = H - (isSecond ? 0.032 : 0);
  const crownCy = crownTop - 0.19;
  // Rounded enamel crown with three separate curved roots (the tooth silhouette stays recognizable from both sides).
  ellipsoid(mats.ivory, 0, crownCy, -0.0115, 0.2177, 0.19, 0.1265, { seg: 20, rings: 14 });
  const rootDefs = [
    [-0.112, -0.010, -0.016],
    [0.000, -0.022, 0.010],
    [0.112, -0.010, -0.016],
  ];
  for (const [x, z, bend] of rootDefs) {
    root(mats.ivory, [
      [x + bend, 0.228, z, 0.004, 0.006],
      [x + bend * 0.8, 0.270, z + 0.002, 0.018, 0.020],
      [x + bend * 0.5, 0.355, z + 0.003, 0.031, 0.034],
      [x + bend * 0.25, 0.465, z + 0.004, 0.044, 0.045],
      [x, 0.565, z + 0.003, 0.060, 0.053],
      [x, 0.650, z, 0.066, 0.058],
    ], { seg: 12 });
  }

  // The cross-section is the lesson: amber enamel, pink pulp and a branching red root canal on the +z face.
  ellipsoid(mats.cut, 0, 0.7445, 0.100, 0.160, 0.1375, 0.028, { seg: 18, rings: 12 });
  ellipsoid(mats.pulp, 0, 0.722, 0.129, 0.074, 0.086, 0.013, { seg: 16, rings: 10 });
  const mainNerve = [
    [-0.058, 0.398, 0.067], [-0.052, 0.474, 0.101], [-0.038, 0.548, 0.128],
    [-0.022, 0.625, 0.142], [-0.008, 0.693, 0.147],
  ];
  for (let i = 0; i < mainNerve.length - 1; i++) nerveSegment(mats.nerve, mainNerve[i], mainNerve[i + 1], 0.0065, 7);
  const branch = [[-0.058, 0.398, 0.067], [-0.074, 0.465, 0.089], [-0.069, 0.516, 0.110], [-0.050, 0.570, 0.132]];
  for (let i = 0; i < branch.length - 1; i++) nerveSegment(mats.nerve, branch[i], branch[i + 1], 0.0055, 7);

  if (isSecond) {
    // Three smaller rear molars are present only on catalogue variant 002.
    for (const x of [-0.148, 0, 0.148]) {
      ellipsoid(mats.ivory, x, H - 0.056, -0.088, 0.045, 0.056, 0.044, { seg: 12, rings: 8 });
      ellipsoid(mats.ivory, x, H - 0.088, -0.088, 0.032, 0.030, 0.034, { seg: 10, rings: 6 });
    }
  }

}

function makeJaw(row, mats) {
  const { d: D, h: H } = row;
  baseAndLabel(row, mats, 7);
  // The source has a short circular mounting boss on the blue plinth.
  cylinder(mats.metal, 0, (0.08021 + 0.1375) / 2, 0, 0.0401, 0.05729,
    { axis: 'y', seg: 14, bevel: 0.005, res: 0.08 });

  // A continuous horseshoe gum follows the source's open-back U: front at +z, open ends toward -z.
  const arch = { rx: 0.33025, rz: 0.2794, z0: -0.05586, cy: 0.252, ry: 0.080, tubeRadius: 0.040 };
  gumArch(mats.pulp, arch);
  ellipsoid(mats.pulp, -arch.rx, arch.cy, arch.z0, arch.tubeRadius, arch.ry, arch.tubeRadius, { seg: 12, rings: 8, rotY: -90 });
  ellipsoid(mats.pulp, arch.rx, arch.cy, arch.z0, arch.tubeRadius, arch.ry, arch.tubeRadius, { seg: 12, rings: 8, rotY: 90 });

  // Fourteen individual crowns and short tapered roots retain the source's tooth-count rhythm and broad gum band.
  const count = 14, end = 1.25;
  for (let i = 0; i < count; i++) {
    const theta = -end + (2 * end * i) / (count - 1), s = Math.sin(theta), c = Math.cos(theta);
    const inset = 0.012, arcX = arch.rx - inset, arcZ = arch.rz - inset;
    const x = arcX * s, z = arch.z0 + arcZ * c;
    const yaw = (theta * 180) / Math.PI;
    const front = Math.abs(theta) < 0.60, tx = front ? 0.033 : 0.030, tz = front ? 0.035 : 0.038;
    toothCrown(mats.ivory, x, H - 0.080, z, tx, 0.080, tz, yaw);
    root(mats.ivory, [
      [x, 0.190, z, 0.004, 0.005],
      [x, 0.212, z, 0.010, 0.012],
      [x, 0.244, z, 0.016, 0.018],
      [x, 0.273, z, 0.018, 0.020],
      [x, 0.292, z, 0.015, 0.018],
    ], { seg: 8 });
  }

  // A pair of tiny lower molar tips preserves the little ivory glints at the back of the original jaw.
  for (const side of [-1, 1]) {
    const theta = side * end, x = (arch.rx - 0.012) * Math.sin(theta), z = arch.z0 + (arch.rz - 0.012) * Math.cos(theta);
    root(mats.ivory, [
      [x, 0.14452, z, 0.0035, 0.004],
      [x, 0.170, z, 0.008, 0.009],
      [x, 0.203, z, 0.012, 0.014],
    ], { seg: 8 });
  }

  // A subtle rear rim is part of the gum itself; small front-facing separator beads clarify the individual teeth.
  for (let i = 1; i < count - 1; i++) {
    const theta = -end + (2 * end * i) / (count - 1), s = Math.sin(theta), c = Math.cos(theta);
    const px = (arch.rx - 0.002) * s, pz = arch.z0 + (arch.rz + 0.010) * c;
    ellipsoid(mats.pulp, px, 0.270, pz, 0.0045, 0.022, 0.0045, { seg: 7, rings: 5, rotY: (theta * 180) / Math.PI });
  }
}

export default async function make(row) {
  const short = row.short || '';
  const isJaw = short.endsWith('003');
  const baseColor = short.endsWith('001') ? [42, 154, 159]
    : short.endsWith('002') ? [55, 121, 80]
      : [23, 88, 161];
  const materials = [
    { name: 'Original plinth colour', color: rgb(...baseColor) },
    // Original EduMetal is metallic 0.48; pre-darkened so the non-metallic output keeps its charcoal steel read.
    { name: 'Darkened original stand steel', color: rgb(44, 54, 63) },
    { name: 'Original warm ivory enamel', color: rgb(231, 206, 151) },
    { name: 'Original cut enamel', color: rgb(229, 149, 28) },
    { name: 'Original gum and pulp pink', color: rgb(208, 90, 104) },
    { name: 'Original root-canal red', color: rgb(204, 39, 30) },
    { name: 'Label plate', color: rgb(248, 244, 232) },
    { name: 'Korean teaching label', texture: 0 },
  ];
  const textures = [await labelTexture([
    { text: isJaw ? '치열 모형' : '치아 단면', size: 32, color: '#5d5144' },
  ], { width: 240, height: 96, paper: '#fffaf0', border: '#d9c9aa', radius: 12, out: [192, 64] })];
  const mats = { base: 0, metal: 1, ivory: 2, cut: 3, pulp: 4, nerve: 5, plate: 6 };
  if (isJaw) makeJaw(row, mats);
  else makeUpright(row, mats);
  return { materials, textures, bake: { strength: 0.12 } };
}
