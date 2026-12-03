import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];

function ellipsoid(material, cx, cy, cz, rx, ry, rz, lat = 8, lon = 12) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= lat; j++) {
    const phi = Math.PI * j / lat;
    for (let i = 0; i <= lon; i++) {
      const theta = 2 * Math.PI * i / lon;
      const nx = Math.sin(phi) * Math.cos(theta), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(theta);
      const n = [nx / rx, ny / ry, nz / rz], nl = Math.hypot(...n);
      P.push(cx + rx * nx, cy + ry * ny, cz + rz * nz);
      N.push(n[0] / nl, n[1] / nl, n[2] / nl);
      U.push(i / lon, j / lat);
    }
  }
  for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
    const a = j * (lon + 1) + i, b = a + lon + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - rx, cy - ry, cz - rz], max: [cx + rx, cy + ry, cz + rz] } };
  return part;
}

function addSphere(material, x, y, z, rx, ry, rz, lat = 8, lon = 12) {
  const part = ellipsoid(material, x, y, z, rx, ry, rz, lat, lon);
  allParts().push(part);
  return part;
}

function wave(material, cx, cy, cz, halfWidth, amplitude, ry, rz, count = 7) {
  const sides = 8, P = [], N = [], U = [], I = [], path = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    path.push([cx - halfWidth + ry + (2 * halfWidth - 2 * ry) * t, cy + amplitude * Math.sin(Math.PI * t), cz]);
  }
  for (let j = 0; j < count; j++) {
    const prev = path[Math.max(0, j - 1)], next = path[Math.min(count - 1, j + 1)];
    const dx = next[0] - prev[0], dy = next[1] - prev[1], dl = Math.hypot(dx, dy) || 1;
    const px = -dy / dl, py = dx / dl;
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides, ca = Math.cos(a), sa = Math.sin(a);
      const ox = px * ry * ca, oy = py * ry * ca, oz = rz * sa;
      P.push(path[j][0] + ox, path[j][1] + oy, path[j][2] + oz);
      const nn = [px * ca / ry, py * ca / ry, sa / rz], nl = Math.hypot(...nn);
      N.push(nn[0] / nl, nn[1] / nl, nn[2] / nl);
      U.push(j / (count - 1), i / sides);
    }
  }
  for (let j = 0; j < count - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, an = j * sides + (i + 1) % sides, b = a + sides, bn = an + sides;
    I.push(a, an, bn, a, bn, b);
  }
  const positions = P;
  const part = { material, positions, normals: N, uvs: U, indices: I,
    box: bounds(P) };
  allParts().push(part);
  addSphere(material, path[0][0], path[0][1], cz, ry, ry, rz, 5, 8);
  addSphere(material, path[count - 1][0], path[count - 1][1], cz, ry, ry, rz, 5, 8);
  return part;
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function beamXZ(material, a, b, thick) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  const p = roundedBox(material, 0, 0, 0, len, thick, thick, thick * 0.42, { seg: 1, res: 1 });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, move: [(a[0] + b[0]) / 2, a[2], (a[1] + b[1]) / 2] });
}

function bolt(material, x, y, z, r = 0.006, height = 0.003) {
  cylinder(material, x, y, z, r, height, { seg: 8, bevel: 0.0007, res: 1 });
}

async function pedestal(row) {
  const W = row.w, D = row.d, H = row.h;
  const BASE = 0, DISC = 1, METAL = 2, CLOUD = 3, LABEL = 4;
  const baseH = 0.0777, discR = 0.1443, discH = 0.0222;
  const boards = [[0.2664, 0], [-0.1332, 0.2307], [-0.1332, -0.2307]];
  roundedBox(BASE, 0, baseH / 2, 0, W, baseH, 0.7214, 0.012, { seg: 2, res: 0.22 });

  const poleR = 0.0388, poleY = (baseH + H) / 2;
  cylinder(METAL, 0, poleY, 0, poleR, H - baseH, { seg: 16, bevel: 0.003, res: 0.09 });
  cylinder(METAL, 0, baseH + 0.010, 0, 0.047, 0.016, { seg: 16, bevel: 0.002, res: 0.1 });
  cylinder(METAL, 0, 0.802, 0, 0.044, 0.016, { seg: 16, bevel: 0.002, res: 0.1 });
  cylinder(METAL, 0, H - 0.008, 0, 0.0384, 0.016, { seg: 16, bevel: 0.002, res: 0.1 });

  for (const [x, z] of boards) {
    cylinder(DISC, x, 0.8214, z, discR, discH, { seg: 20, bevel: 0.004, res: 0.3 });
    beamXZ(METAL, [0, 0, 0.8325], [x, z, 0.8325], 0.02);
    // Four tiny flush fasteners add a finished edge to each revolving sample plate.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bolt(DISC, x + sx * 0.080, 0.833, z + sz * 0.080, 0.0035, 0.002);
    }
  }

  // Thin cirrus wisps, the broad low cloud grouping, and the taller puff grouping stay on their original plates.
  const arcX = -0.1332;
  for (let i = 0; i < 3; i++) wave(CLOUD, arcX, 0.9038 + i * 0.0277, -0.2301 + i * 0.0388, 0.1142, 0.0105, 0.0105, 0.0116);
  addSphere(CLOUD, -0.1332, 0.884, 0.2307, 0.1665, 0.020, 0.072, 7, 10);
  addSphere(CLOUD, -0.220, 0.896, 0.2307, 0.060, 0.028, 0.053, 7, 10);
  addSphere(CLOUD, -0.121, 0.902, 0.231, 0.071, 0.032, 0.060, 7, 10);
  addSphere(CLOUD, -0.034, 0.895, 0.231, 0.050, 0.026, 0.049, 7, 10);
  addSphere(CLOUD, 0.19425, 0.89355, 0, 0.05805, 0.04885, 0.0442, 7, 10);
  addSphere(CLOUD, 0.2664, 0.9157, 0, 0.0792, 0.0666, 0.0602, 7, 10);
  addSphere(CLOUD, 0.33855, 0.89355, 0, 0.05805, 0.04885, 0.0442, 7, 10);
  addSphere(CLOUD, 0.27195, 0.8769, 0.0333, 0.05275, 0.0444, 0.0402, 7, 10);

  for (const x of [-0.34, 0.34]) for (const z of [-0.29, 0.29]) bolt(METAL, x, baseH + 0.0015, z, 0.008, 0.003);
  decal(LABEL, 0, 0.041, 0.3615, 0.18, 0.044, '+z');
  return {
    materials: [
      { name: 'Deep green pedestal', color: rgb(55, 121, 80) },
      { name: 'Ice-blue rotating plates', color: rgb(188, 208, 208) },
      { name: 'Blue-grey steel', color: rgb(44, 54, 63) },
      { name: 'Warm cloud cream', color: rgb(231, 220, 194) },
      { name: 'Korean display label', texture: 0 },
    ],
    textures: [await labelTexture([{ text: '구름 관찰', size: 42 }], { width: 320, height: 120, out: [256, 96], border: '#b8c4b8' })],
    bake: { strength: 0.12 },
  };
}

async function tabletop(row) {
  const W = row.w, D = row.d, H = row.h;
  const FOOT = 0, BLUE = 1, TOP = 2, BOARD = 3, POST = 4, CLOUD = 5, LABEL = 6;
  const frame = rgb(9, 18, 32), panel = rgb(23, 88, 161), cream = rgb(255, 239, 188);
  const turquoise = rgb(42, 154, 159), steel = rgb(44, 54, 63), cloud = rgb(231, 220, 194);
  const apronY = 0.25, apronH = 0.065, topY = 0.289, topH = 0.012;
  roundedBox(BLUE, 0, apronY, 0, W, apronH, D - 0.002, 0.014, { seg: 2, res: 0.24 });
  // Tiny end returns preserve the exact catalog depth and finish the apron corners.
  for (const sx of [-1, 1]) roundedBox(BLUE, sx * (W / 2 - 0.006), apronY, 0, 0.012, apronH, D, 0.0004, { seg: 1, res: 0.2 });
  roundedBox(TOP, 0, topY, 0, W - 0.025, topH, D - 0.025, 0.008, { seg: 2, res: 0.24 });

  const legX = W / 2 - 0.055, legZ = D / 2 - 0.055;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(10, sx * legX, 0.13, sz * legZ, 0.045, 0.18, 0.045, 0.007, { seg: 1, res: 0.2 });
    roundedBox(FOOT, sx * legX, 0.0275, sz * legZ, 0.085, 0.055, 0.085, 0.012, { seg: 1, res: 0.18 });
  }

  const xs = [-0.33, 0, 0.33], ys = [0.455, 0.615, 0.775];
  for (let i = 0; i < 3; i++) {
    const x = xs[i], y = ys[i], bottom = y - 0.0075, postH = bottom - 0.295;
    roundedBox(POST, x, (0.295 + bottom) / 2, 0, 0.024, postH, 0.024, 0.005, { seg: 1, res: 0.2 });
    cylinder(POST, x, 0.301, 0, 0.019, 0.010, { seg: 12, bevel: 0.001, res: 1 });
    cylinder(POST, x, bottom - 0.009, 0, 0.018, 0.009, { seg: 12, bevel: 0.001, res: 1 });
    roundedBox(BOARD, x, y, 0, 0.27, 0.015, 0.20, 0.005, { seg: 2, res: 0.16 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bolt(POST, x + sx * 0.122, y + 0.008, sz * 0.084, 0.004, 0.002);
  }

  // Keep the three lesson motifs and their measured bounds: puffy cumulus, a flat stratus, and layered cirrus.
  addSphere(CLOUD, -0.395, 0.500, 0, 0.0523, 0.044, 0.0398, 7, 10);
  addSphere(CLOUD, -0.330, 0.520, 0, 0.0713, 0.060, 0.0543, 7, 10);
  addSphere(CLOUD, -0.265, 0.500, 0, 0.0523, 0.044, 0.0398, 7, 10);
  addSphere(CLOUD, -0.325, 0.485, 0.015, 0.150, 0.028, 0.065, 7, 10);
  addSphere(CLOUD, 0, 0.660, 0, 0.150, 0.028, 0.065, 7, 10);
  for (let i = 0; i < 3; i++) wave(CLOUD, 0.33, 0.8292 + i * 0.025, 0.0006 + i * 0.035, 0.1029, 0.0100, 0.0095, 0.0105);

  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bolt(4, sx * (W / 2 - 0.06), topY + topH / 2 + 0.0015, sz * (D / 2 - 0.06), 0.007, 0.003);
  decal(LABEL, 0, apronY, D / 2, 0.23, 0.028, '+z');
  // Small names sit in the clear rear edge of each sample board, away from the cloud diagrams.
  for (let i = 0; i < 3; i++) decal(7 + i, xs[i], ys[i] + 0.008, -0.075, 0.11, 0.045, 'up');

  return {
    materials: [
      { name: 'Near-black feet', color: rgb(10, 14, 17) },
      { name: 'Cobalt blue table frame', color: panel },
      { name: 'Warm cream tabletop', color: cream },
      { name: 'Turquoise cloud boards', color: turquoise },
      { name: 'Graphite and blue-grey hardware', color: steel },
      { name: 'Warm cloud cream', color: cloud },
      { name: 'Korean cloud label', texture: 0 },
      { name: 'Cumulus label', texture: 1 },
      { name: 'Stratus label', texture: 2 },
      { name: 'Cirrus label', texture: 3 },
      { name: 'Near-black metal table legs', color: rgb(5, 9, 17) },
    ],
    textures: [
      await labelTexture([{ text: '구름 관찰', size: 40 }], { width: 360, height: 100, out: [256, 80], border: '#d8c58e' }),
      await labelTexture([{ text: '적운', size: 52 }], { width: 240, height: 100, out: [192, 80], border: '#d8c58e' }),
      await labelTexture([{ text: '층운', size: 52 }], { width: 240, height: 100, out: [192, 80], border: '#d8c58e' }),
      await labelTexture([{ text: '권운', size: 52 }], { width: 240, height: 100, out: [192, 80], border: '#d8c58e' }),
    ],
    bake: { strength: 0.12 },
  };
}

export default async function make(row) {
  return row.short.endsWith('-002') ? pedestal(row) : tabletop(row);
}
