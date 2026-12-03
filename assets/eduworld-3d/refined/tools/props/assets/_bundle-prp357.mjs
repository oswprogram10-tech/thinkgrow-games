import { box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const RGB = {
  ivory: [1, 0.94, 0.74, 1],
  mint: [0.22, 0.47, 0.31, 1],
  blue: [0.09, 0.35, 0.63, 1],
  foot: [0.04, 0.05, 0.07, 1],
  leg: [0.03, 0.07, 0.12, 1],
  pot: [0.58, 0.31, 0.12, 1],
  soil: [0.29, 0.17, 0.075, 1],
  leaf: [0.22, 0.47, 0.31, 1],
  stem: [0.13, 0.36, 0.20, 1],
  orange: [0.83, 0.38, 0.14, 1],
  pink: [0.81, 0.35, 0.41, 1],
  pollen: [0.9, 0.58, 0.11, 1],
  steel: [0.33, 0.41, 0.47, 1],
  wing: [0.74, 0.81, 0.81, 1],
};

const M = { top: 0, frame: 1, foot: 2, leg: 3, pot: 4, soil: 5, leaf: 6, stem: 7, petal: 8, pollen: 9, steel: 10, wing: 11, bee: 12, label: 13 };

function ellipsoid(material, cx, cy, cz, rx, ry, rz, { rings = 5, sides = 9 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const theta = Math.PI * j / rings;
    for (let k = 0; k <= sides; k++) {
      const phi = 2 * Math.PI * k / sides;
      const x = Math.sin(theta) * Math.cos(phi), y = Math.cos(theta), z = Math.sin(theta) * Math.sin(phi);
      positions.push(cx + rx * x, cy + ry * y, cz + rz * z);
      const n = [x / rx, y / ry, z / rz], len = Math.hypot(...n) || 1;
      normals.push(n[0] / len, n[1] / len, n[2] / len);
      uvs.push(k / sides, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let k = 0; k < sides; k++) {
    const a = j * (sides + 1) + k, b = a + 1, d = a + sides + 1, c = d + 1;
    indices.push(a, b, c, a, c, d);
  }
  return pushMesh(material, positions, normals, uvs, indices);
}

function pushMesh(material, positions, normals, uvs, indices) {
  const xs = [], ys = [], zs = [];
  for (let i = 0; i < positions.length; i += 3) { xs.push(positions[i]); ys.push(positions[i + 1]); zs.push(positions[i + 2]); }
  const min = [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function scalePartXZ(part, cx, cz, sx, sz) {
  for (let i = 0; i < part.positions.length; i += 3) {
    part.positions[i] = cx + (part.positions[i] - cx) * sx;
    part.positions[i + 2] = cz + (part.positions[i + 2] - cz) * sz;
    let nx = part.normals[i] / sx, ny = part.normals[i + 1], nz = part.normals[i + 2] / sz;
    const len = Math.hypot(nx, ny, nz) || 1;
    part.normals[i] = nx / len; part.normals[i + 1] = ny / len; part.normals[i + 2] = nz / len;
  }
  const P = part.positions, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  part.box = { min, max };
  return part;
}

// build.mjs shares the kit's part list, so use the public reference rather than a second geometry store.
import { allParts } from '../../kit.mjs';

function taperedPot(material, cx, baseY, cz, bottomR, topR, height, sides = 10) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= 1; j++) {
    const t = j, radius = bottomR + (topR - bottomR) * t, y = baseY + height * t;
    for (let k = 0; k <= sides; k++) {
      const a = 2 * Math.PI * k / sides, x = Math.cos(a), z = Math.sin(a);
      positions.push(cx + radius * x, y, cz + radius * z);
      const n = [x, -(topR - bottomR) / height, z], len = Math.hypot(...n);
      normals.push(n[0] / len, n[1] / len, n[2] / len); uvs.push(k / sides, t);
    }
  }
  const row = sides + 1;
  for (let k = 0; k < sides; k++) {
    const lo = k, ln = k + 1, up = row + k, un = row + k + 1;
    indices.push(lo, up, un, lo, un, ln);
  }
  const center = positions.length / 3;
  positions.push(cx, baseY, cz); normals.push(0, -1, 0); uvs.push(0.5, 0.5);
  for (let k = 0; k < sides; k++) indices.push(center, k + 1, k);
  pushMesh(material, positions, normals, uvs, indices);
}

function rodBetween(material, a, b, radius, seg = 7) {
  const v = b.map((x, i) => x - a[i]), length = Math.hypot(...v), mid = a.map((x, i) => (x + b[i]) / 2);
  const p = cylinder(material, ...mid, radius, length, { axis: 'y', seg, res: 0.08 });
  transform(p, {
    about: mid,
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
  });
}

function pot(cx, cz) {
  const base = 0.295, bodyH = 0.123;
  taperedPot(M.pot, cx, base, cz, 0.052, 0.075, bodyH, 10);
  cylinder(M.pot, cx, base + bodyH + 0.0055, cz, 0.082, 0.011, { seg: 12, bevel: 0.002, res: 0.1 });
  cylinder(M.soil, cx, base + bodyH + 0.001, cz, 0.067, 0.004, { seg: 10, res: 0.1 });
  cylinder(M.pot, cx, 0.386, cz, 0.073, 0.006, { seg: 10, bevel: 0.0015, res: 0.1 });
  // Three small seed-like soil flecks, tucked inside the rim.
  ellipsoid(M.soil, cx - 0.027, 0.420, cz + 0.018, 0.006, 0.002, 0.004, { rings: 3, sides: 6 });
  ellipsoid(M.soil, cx + 0.025, 0.420, cz - 0.019, 0.005, 0.002, 0.004, { rings: 3, sides: 6 });
  ellipsoid(M.soil, cx + 0.006, 0.420, cz + 0.035, 0.004, 0.002, 0.004, { rings: 3, sides: 6 });
}

function leafPair(x, y, z, side, tilt = 0) {
  const lx = x + side * 0.046, lz = z + side * 0.006;
  const p = ellipsoid(M.leaf, lx, y, lz, 0.048, 0.009, 0.018, { rings: 3, sides: 7 });
  transform(p, { rotY: side * -tilt, about: [lx, y, lz] });
  cylinder(M.leaf, lx - side * 0.026, y, lz, 0.0014, 0.052, { axis: 'x', seg: 5, res: 0.1 });
}

function bloom(cx, cz, petalMat, topY, { sx = 1, sz = 1, pollenDx = 0, pollenDz = 0, pollenRx = 0.07, pollenRz = 0.07 } = {}) {
  const petalY = 0.745, petalCount = 12;
  for (let i = 0; i < petalCount; i++) {
    const a = 2 * Math.PI * i / petalCount, px = cx + Math.cos(a) * 0.101, pz = cz + Math.sin(a) * 0.101;
    const p = ellipsoid(petalMat, px, petalY, pz, 0.096, 0.028, 0.036, { rings: 3, sides: 7 });
    transform(p, { rotY: -a * 180 / Math.PI, about: [px, petalY, pz] });
    scalePartXZ(p, cx, cz, sx, sz);
  }
  // A smaller overlapping inner corolla keeps the original full, rounded bloom rather than a bare star outline.
  for (let i = 0; i < 3; i++) {
    const a = 2 * Math.PI * i / 3, px = cx + Math.cos(a) * 0.033, pz = cz + Math.sin(a) * 0.033;
    const p = ellipsoid(petalMat, px, 0.75, pz, 0.083, 0.023, 0.063, { rings: 3, sides: 7 });
    transform(p, { rotY: -a * 180 / Math.PI, about: [px, 0.75, pz] });
    scalePartXZ(p, cx, cz, sx, sz);
  }
  scalePartXZ(ellipsoid(petalMat, cx, petalY + 0.006, cz, 0.073, 0.018, 0.073, { rings: 3, sides: 7 }), cx, cz, sx, sz);

  // Green sepals sit directly beneath the petals and meet the central stalk.
  for (let i = 0; i < 5; i++) {
    const a = 2 * Math.PI * i / 5, sx = cx + Math.cos(a) * 0.029, sz = cz + Math.sin(a) * 0.029;
    const s = ellipsoid(M.leaf, sx, 0.716, sz, 0.035, 0.008, 0.012, { rings: 3, sides: 7 });
    transform(s, { rotY: -a * 180 / Math.PI, about: [sx, 0.716, sz] });
  }

  const filaments = 6;
  for (let i = 0; i < filaments; i++) {
    const a = 2 * Math.PI * i / filaments + 0.28;
    const x = cx + pollenDx + Math.cos(a) * pollenRx, z = cz + pollenDz + Math.sin(a) * pollenRz;
    const capY = topY - (i % 5) * 0.0085;
    const capR = 0.0075;
    cylinder(M.top, x, (0.774 + capY - capR) / 2, z, 0.0025, capY - capR - 0.774, { seg: 6, res: 0.08 });
    ellipsoid(M.pollen, x, capY - capR, z, capR, capR, capR, { rings: 4, sides: 7 });
  }
}

function plant(cx, cz, flowerX, flowerZ, petalMat, topY, bloomOptions = {}) {
  const stemBottom = 0.421, stemTop = 0.718;
  cylinder(M.stem, cx, (stemBottom + stemTop) / 2, cz, 0.0042, stemTop - stemBottom, { seg: 7, res: 0.12 });
  for (const [y, side] of [[0.49, 1], [0.56, -1], [0.63, 1]]) leafPair(cx, y, cz, side, 10);
  if (Math.hypot(flowerX - cx, flowerZ - cz) > 0.001) rodBetween(M.stem, [cx, stemTop, cz], [flowerX, stemTop, flowerZ], 0.0042, 7);
  bloom(flowerX, flowerZ, petalMat, topY, bloomOptions);
}

function table(frameMat, labelTextureIndex) {
  const W = 1, D = 0.7;
  // Original thin ivory top and coloured perimeter apron.
  for (const sz of [-1, 1]) roundedBox(frameMat, 0, 0.25, sz * (D / 2 - 0.0225), W, 0.064, 0.045, 0.004, { seg: 1, res: 0.5 });
  for (const sx of [-1, 1]) roundedBox(frameMat, sx * (W / 2 - 0.0225), 0.25, 0, 0.045, 0.064, D - 0.045, 0.004, { seg: 1, res: 0.5 });
  roundedBox(M.top, 0, 0.289, 0, W, 0.012, D, 0.004, { seg: 2, res: 0.14 });

  const lx = W / 2 - 0.055, lz = D / 2 - 0.055;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(M.foot, sx * lx, 0.0275, sz * lz, 0.085, 0.055, 0.085, 0.009, { seg: 1, res: 0.5 });
    roundedBox(M.leg, sx * lx, 0.13, sz * lz, 0.045, 0.18, 0.045, 0.007, { seg: 1, res: 0.5 });
  }
  // A small front-facing Korean science plaque on the original apron.
  decal(M.label, 0, 0.251, 0.3503, 0.225, 0.031, '+z');
}

function bee() {
  // The original grey support remains on the same end; the small pollinator sits at its tip.
  cylinder(M.steel, 0, (0.295 + 0.825) / 2, 0.1, 0.006, 0.53, { seg: 8, res: 0.12 });
  cylinder(M.pollen, 0, 0.833, 0.1, 0.004, 0.016, { seg: 6, res: 0.08 });
  // The dark oval body and pale double wings follow the original insect's bounding boxes.
  ellipsoid(M.leg, -0.0075, 0.8255, 0.1, 0.0235, 0.0325, 0.033, { rings: 5, sides: 9 });
  ellipsoid(M.pollen, -0.006, 0.827, 0.1, 0.018, 0.026, 0.027, { rings: 4, sides: 8 });
  ellipsoid(M.leg, -0.006, 0.818, 0.1, 0.019, 0.003, 0.024, { rings: 3, sides: 7 });
  ellipsoid(M.leg, -0.006, 0.836, 0.1, 0.019, 0.003, 0.024, { rings: 3, sides: 7 });
  ellipsoid(M.bee, 0.013, 0.842, 0.1, 0.012, 0.012, 0.013, { rings: 4, sides: 7 });
  ellipsoid(M.wing, -0.01, 0.86, 0.069, 0.035, 0.01, 0.031, { rings: 4, sides: 8 });
  ellipsoid(M.wing, 0.01, 0.86, 0.131, 0.035, 0.01, 0.031, { rings: 4, sides: 8 });
  rodBetween(M.leg, [0.009, 0.85, 0.092], [0.015, 0.857, 0.086], 0.0015, 5);
  rodBetween(M.leg, [0.009, 0.85, 0.108], [0.015, 0.857, 0.114], 0.0015, 5);
  rodBetween(M.leg, [-0.013, 0.802, 0.081], [-0.018, 0.795, 0.078], 0.0016, 5);
  rodBetween(M.leg, [-0.001, 0.802, 0.092], [-0.002, 0.795, 0.088], 0.0016, 5);
  rodBetween(M.leg, [0.004, 0.802, 0.108], [0.01, 0.795, 0.111], 0.0016, 5);
}

export default async function make(row) {
  const isPinkBee = row.short.endsWith('003');
  const frame = isPinkBee ? RGB.blue : RGB.mint;
  const petal = isPinkBee ? RGB.pink : RGB.orange;
  const plaque = await labelTexture([
    { text: '꽃가루받이', size: 38, color: '#33483d' },
  ], { width: 300, height: 96, paper: '#fff4d6', border: '#d9bd83', radius: 12, out: [256, 96] });

  table(M.frame, 0);

  if (isPinkBee) {
    for (const [x, z] of [[-0.245, -0.05], [0.245, 0]]) {
      pot(x, z);
      plant(x, z, x, z, M.petal, 0.86, { sx: 1.045, sz: 0.84, pollenDz: 0.043, pollenRx: 0.075, pollenRz: 0.085 });
    }
    bee();
  } else {
    pot(0, -0.03);
    plant(0, -0.03, 0.006, 0.0025, M.petal, 0.832, { sx: 1.035, sz: 0.76, pollenDx: -0.006, pollenDz: -0.0325, pollenRx: 0.0695, pollenRz: 0.0615 });
    // The three pale pollen grains on the separate green ovary are a key part of this lesson model.
    const podX = 0.177, podY = 0.492, podZ = 0.115;
    rodBetween(M.stem, [0.018, 0.568, -0.012], [0.112, 0.535, 0.082], 0.0042, 7);
    const pod = ellipsoid(M.leaf, podX, podY, podZ, 0.066, 0.105, 0.043, { rings: 5, sides: 9 });
    transform(pod, { rotZ: -7, about: [podX, podY, podZ] });
    for (const y of [0.455, 0.492, 0.529]) ellipsoid(M.top, 0.181, y, 0.154, 0.011, 0.011, 0.008, { rings: 4, sides: 7 });
  }

  return {
    materials: [
      { name: 'Warm ivory tabletop', color: RGB.ivory },
      { name: isPinkBee ? 'Original clear blue table apron' : 'Original leafy green table apron', color: frame },
      { name: 'Original charcoal table feet', color: RGB.foot },
      { name: 'Original navy table legs', color: RGB.leg },
      { name: 'Original terracotta planter', color: RGB.pot },
      { name: 'Potting earth', color: RGB.soil },
      { name: 'Original green leaves', color: RGB.leaf },
      { name: 'Original green stems', color: RGB.stem },
      { name: isPinkBee ? 'Original pink flower' : 'Original orange flower', color: petal },
      { name: 'Original golden pollen', color: RGB.pollen },
      { name: 'Original grey bee support', color: RGB.steel },
      { name: 'Pale bee wings', color: RGB.wing },
      { name: 'Bee body', color: RGB.ivory },
      { name: 'Korean lesson plaque', texture: 0 },
    ],
    textures: [plaque],
    bake: { strength: 0.12 },
  };
}
