import { allParts, roundedBox, cylinder, transform } from '../../kit.mjs';
import organic from './_bundle-prp235-organic.mjs';

// Retain the accepted sheep and duck exactly. The four repaired animals use
// their own original GLB anatomy and colours through the organic helper.
const materials = [
  { name: 'Warm ivory coat', color: [206 / 255, 194 / 255, 166 / 255, 1] },
  { name: 'Charcoal hooves', color: [24 / 255, 32 / 255, 37 / 255, 1] },
  { name: 'Cream highlights', color: [235 / 255, 214 / 255, 183 / 255, 1] },
  { name: 'Cow brown markings', color: [101 / 255, 87 / 255, 72 / 255, 1] },
  { name: 'Goat warm coat', color: [146 / 255, 121 / 255, 87 / 255, 1] },
  { name: 'Goat muzzle', color: [171 / 255, 112 / 255, 104 / 255, 1] },
  { name: 'Golden bill and feet', color: [156 / 255, 121 / 255, 59 / 255, 1] },
  { name: 'Heron blue-grey plumage', color: [107 / 255, 128 / 255, 136 / 255, 1] },
  { name: 'Turtle deep green', color: [81 / 255, 118 / 255, 74 / 255, 1] },
  { name: 'Turtle body green', color: [107 / 255, 125 / 255, 86 / 255, 1] },
  { name: 'Turtle underside', color: [168 / 255, 149 / 255, 91 / 255, 1] },
  { name: 'Turtle shell', color: [151 / 255, 161 / 255, 107 / 255, 1] },
  { name: 'Deep eyes', color: [16 / 255, 22 / 255, 27 / 255, 1] },
];

const rbox = (mat, x, y, z, w, h, d, r = 0.04, res = 0.18) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: Math.max(res, 0.26) });
function ellip(mat, x, y, z, rx, ry, rz, segments = 12, rings = 8) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= rings; i++) {
    const phi = (Math.PI * i) / rings;
    for (let j = 0; j <= segments; j++) {
      const theta = (2 * Math.PI * j) / segments;
      const nx = Math.sin(phi) * Math.cos(theta), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(theta);
      const normal = [nx / rx, ny / ry, nz / rz], length = Math.hypot(...normal);
      positions.push(x + rx * nx, y + ry * ny, z + rz * nz);
      normals.push(normal[0] / length, normal[1] / length, normal[2] / length);
      uvs.push(j / segments, i / rings);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segments; j++) {
    const a = i * (segments + 1) + j, b = (i + 1) * (segments + 1) + j;
    const c = b + 1, d = a + 1;
    indices.push(a, d, b, d, c, b);
  }
  const part = { material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } };
  allParts().push(part);
  return part;
}
const disk = (mat, x, y, z, radius, depth = 0.018) =>
  cylinder(mat, x, y, z, radius, depth, { axis: 'z', seg: 8, bevel: 0.004, res: 0.1 });
const leg = (mat, x, z, yTop, width, height, depth = width) =>
  rbox(mat, x, yTop - height / 2, z, width, height, depth, Math.min(width, depth) * 0.28, 0.16);

function sheep(row) {
  const d = row.d, h = row.h, end = d / 2;
  ellip(0, 0, 0.675, -0.07, 0.225, 0.215, 0.39);
  // Compact, overlapping curls retain the source's pillowy fleece silhouette.
  for (const z of [-0.34, -0.13, 0.08, 0.27]) {
    for (const x of [-0.145, 0, 0.145]) {
      rbox(0, x, 0.86, z, 0.17, 0.17, 0.19, 0.075, 0.13);
    }
  }
  for (const x of [-0.19, 0.19]) {
    rbox(0, x, 0.68, -0.13, 0.14, 0.19, 0.20, 0.065, 0.13);
    rbox(0, x, 0.78, 0.13, 0.12, 0.17, 0.18, 0.055, 0.13);
  }
  // Crown curls and a soft, forward-facing face.
  for (const x of [-0.09, 0, 0.09]) rbox(0, x, 1.008, 0.41, 0.105, 0.13, 0.12, 0.052, 0.09);
  ellip(0, 0, 0.91, 0.47, 0.125, 0.145, 0.155);
  ellip(0, 0, 0.80, 0.63, 0.10, 0.085, 0.08);
  for (const s of [-1, 1]) {
    rbox(0, s * 0.2207, 0.91, 0.41, 0.12, 0.10, 0.22, 0.04, 0.1);
    disk(12, s * 0.105, 0.925, 0.615, 0.024, 0.015);
    disk(2, s * 0.101, 0.935, 0.628, 0.008, 0.006);
  }
  disk(1, -0.035, 0.80, 0.71565, 0.012, 0.008);
  disk(1, 0.035, 0.80, 0.71565, 0.012, 0.008);
  for (const x of [-0.15, 0.15]) {
    leg(0, x, -0.35, 0.49, 0.075, 0.47, 0.09);
    leg(0, x, 0.25, 0.49, 0.075, 0.47, 0.09);
    rbox(1, x, 0.045, -0.35, 0.105, 0.09, 0.12, 0.028, 0.08);
    rbox(1, x, 0.045, 0.25, 0.105, 0.09, 0.12, 0.028, 0.08);
  }
  rbox(0, 0, 0.72, -0.50, 0.10, 0.12, 0.24, 0.05, 0.1);
  rbox(0, 0, 0.71, -end + 0.05, 0.12, 0.13, 0.10, 0.05, 0.08);
  // A few raised crown curls reach the exact woolly top while remaining rounded.
  rbox(0, 0, h - 0.055, 0.02, 0.14, 0.11, 0.15, 0.05, 0.08);
  return { materials, textures: [] };
}

function duck(row) {
  const d = row.d, h = row.h, end = d / 2;
  ellip(0, 0, 0.275, -0.045, 0.1075, 0.11, 0.20);
  ellip(0, 0, 0.383, 0.14, 0.08, 0.08, 0.085);
  rbox(0, 0, 0.324, 0.102, 0.13, 0.16, 0.17, 0.06, 0.09);
  // Folded wings and two small tail feathers stay in the original ivory coat.
  for (const s of [-1, 1]) {
    rbox(0, s * 0.091, 0.292, -0.10, 0.065, 0.105, 0.24, 0.03, 0.08);
    rbox(0, s * 0.045, 0.307, -0.27, 0.055, 0.07, 0.16, 0.025, 0.08);
    rbox(0, s * 0.12035, 0.292, -0.10, 0.045, 0.085, 0.15, 0.025, 0.07);
    disk(12, s * 0.058, 0.402, 0.218, 0.019, 0.012);
    disk(2, s * 0.055, 0.41, 0.229, 0.006, 0.005);
  }
  // Broad golden bill at the front; tiny nostril marks are set just behind its tip.
  rbox(6, 0, 0.341, 0.28, 0.12, 0.068, 0.14, 0.025, 0.08);
  disk(1, -0.027, 0.361, 0.312, 0.006, 0.004);
  disk(1, 0.027, 0.361, 0.312, 0.006, 0.004);
  for (const s of [-1, 1]) {
    leg(6, s * 0.07, -0.005, 0.20, 0.025, 0.19, 0.028);
    rbox(6, s * 0.07, 0.034, -0.035, 0.10, 0.045, 0.105, 0.018, 0.06);
    // Three short webbed toes per foot.
    for (const t of [-1, 0, 1]) {
      const toe = rbox(6, s * 0.07 + t * 0.035, 0.015, 0.01 + Math.abs(t) * 0.012, 0.028, 0.03, 0.115, 0.012, 0.05);
      transform(toe, { rotY: -t * 17, about: [s * 0.07 + t * 0.035, 0.015, 0.01 + Math.abs(t) * 0.012] });
    }
  }
  // Crown reaches exact catalog height; beak and tail establish front/back extents.
  rbox(0, 0, h - 0.055, 0.14, 0.13, 0.11, 0.13, 0.05, 0.08);
  // A little rump feather sits at the rear edge.
  rbox(0, 0, 0.29, -end + 0.055, 0.105, 0.08, 0.11, 0.035, 0.06);
  return { materials, textures: [] };
}

export default async function make(row) {
  switch (row.short) {
    case 'animals-farmanimal-001': return sheep(row);
    case 'animals-bird-002': return duck(row);
    case 'animals-farmanimal-003':
    case 'animals-farmanimal-002':
    case 'animals-bird-003':
    case 'animals-aquaticlife-002': return organic(row);
    default: throw new Error(`Unsupported prop in prp235: ${row.short}`);
  }
}
