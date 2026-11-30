// Open circular checkpoint, with the original separate arrow pointing toward +z.
import { allParts, cylinder, roundedBox, box } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

const TEAL = 0, MINT = 1, BUTTER = 2, RUBBER = 3, LABEL = 4, STEEL = 5;
const TAU = Math.PI * 2;
const rgb = (c) => `rgb(${c.join(',')})`;

function mesh(material, positions, normals, uvs, indices, printed = false) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  if (printed) part.decal = true;
  allParts().push(part);
  return part;
}

// Short arc patches keep the baked shade out of the ring's empty middle.
function ringPatch(material, shape, a0, a1, p0, p1, na, np, lift = 0, printed = false) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= np; j++) for (let i = 0; i <= na; i++) {
    const a = a0 + (a1 - a0) * i / na, p = p0 + (p1 - p0) * j / np;
    const sn = Math.sin(a), cs = Math.cos(a), cp = Math.cos(p), sp = Math.sin(p);
    const nx = cp * sn / shape.r, ny = sp / shape.ry, nz = cp * cs / shape.r;
    const nl = Math.hypot(nx, ny, nz), n = [nx / nl, ny / nl, nz / nl];
    P.push((shape.rx + shape.r * cp) * sn + lift * n[0], shape.cy + shape.ry * sp + lift * n[1], (shape.rz + shape.r * cp) * cs + lift * n[2]);
    N.push(...n);
    U.push(i / na, 1 - j / np);
  }
  for (let j = 0; j < np; j++) for (let i = 0; i < na; i++) {
    const k = j * (na + 1) + i;
    I.push(k, k + 1, k + na + 2, k, k + na + 2, k + na + 1);
  }
  return mesh(material, P, N, U, I, printed);
}

// Softly turned conical arrowhead, matching the original's cone rather than a flat symbol.
function arrowhead(material, y, radius) {
  const profile = [[0, 0.182], [radius - 0.003, 0.182], [radius, 0.185], [radius, 0.188], [0.002, 0.248], [0, 0.25]];
  const P = [], N = [], U = [], I = [], seg = 12;
  for (let j = 0; j < profile.length; j++) {
    const [r, z] = profile[j], before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const dr = after[0] - before[0], dz = after[1] - before[1], len = Math.hypot(dr, dz);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, c = Math.cos(a), s = Math.sin(a);
      P.push(r * c, y + r * s, z);
      N.push(dz * c / len, dz * s / len, -dr / len);
      U.push(i / seg, z * 2);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  return mesh(material, P, N, U, I);
}

// The kit swaps y/z for this axis; reverse the triangles to keep their outer faces.
function zCylinder(material, x, y, z, radius, length, options = {}) {
  const part = cylinder(material, x, y, z, radius, length, { ...options, axis: 'z' });
  for (let i = 0; i < part.indices.length; i += 3) [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  return part;
}

export default async function make({ w: W, d: D, h: H }) {
  const shape = { rx: W / 2 - 0.032, rz: D / 2 - 0.032, r: 0.032, ry: 0.0282, cy: 0.0282 };
  // Teal moulded bumper with a separate darker, non-slip underside.
  for (let n = 0; n < 16; n++) {
    const a0 = n * TAU / 16, a1 = (n + 1) * TAU / 16;
    ringPatch(TEAL, shape, a0, a1, -Math.PI / 6, 7 * Math.PI / 6, 4, 8);
    ringPatch(RUBBER, shape, a0, a1, 7 * Math.PI / 6, 11 * Math.PI / 6, 4, 4);
    // Fine moulded inner shoulder: continuous, flush, and visibly separate from the grip ribs.
    ringPatch(MINT, shape, a0, a1, 2.38, 2.49, 4, 1, 0.0008, true);
  }

  // Repeated inset grip bars follow the curved top instead of floating above it.
  for (let n = 0; n < 32; n++) {
    const a = n * TAU / 32;
    if (n < 2 || n > 30 || n === 16 || n % 8 === 4) continue;
    ringPatch(MINT, shape, a - 0.009, a + 0.009, 0.65, Math.PI - 0.65, 1, 4, 0.0007, true);
  }
  for (let n = 0; n < 4; n++) {
    const a = Math.PI / 4 + n * Math.PI / 2;
    ringPatch(BUTTER, shape, a - 0.019, a + 0.019, 0.5, Math.PI - 0.5, 2, 4, 0.0009, true);
  }

  // Printed front badge wraps around the rim; its reading direction is +z.
  ringPatch(LABEL, shape, -0.22, 0.22, 0.64, Math.PI - 0.64, 8, 8, 0.0011, true);
  // Opposite the badge, a short coupling sleeve has two flush fasteners.
  for (const side of [-1, 1]) {
    const a0 = Math.PI + (side < 0 ? -0.07 : 0.007);
    const a1 = Math.PI + (side < 0 ? -0.007 : 0.07);
    ringPatch(MINT, shape, a0, a1, 0.35, Math.PI - 0.35, 2, 6, 0.0012, true);
  }
  ringPatch(RUBBER, shape, Math.PI - 0.005, Math.PI + 0.005, 0.45, Math.PI - 0.45, 1, 6, 0.0008, true);
  for (const x of [-0.019, 0.019]) {
    cylinder(STEEL, x, 0.0571, -0.48, 0.0042, 0.002, { seg: 8, res: 1 });
    box(RUBBER, x, 0.0582, -0.48, 0.005, 0.0007, 0.0011);
  }

  // Butter-coloured direction rod, end ferrule, and two discreet floor saddles.
  const arrowY = H / 2;
  zCylinder(BUTTER, 0, arrowY, -0.0225, 0.012, 0.455, { seg: 10, bevel: 0.002, res: 1, uv: 0.14 });
  arrowhead(BUTTER, arrowY, H / 2);
  zCylinder(MINT, 0, arrowY, 0.167, 0.0131, 0.009, { seg: 10, bevel: 0.001, res: 1, uv: 0.1 });
  zCylinder(TEAL, 0, arrowY, -0.243, 0.0134, 0.014, { seg: 10, bevel: 0.0015, res: 1, uv: 0.1 });
  for (const z of [-0.19, 0.12]) {
    roundedBox(BUTTER, 0, 0.0112, z, 0.026, 0.0224, 0.026, 0.004, { seg: 1, res: 1, uv: 0.12 });
  }
  // A pale centre stripe makes the narrow rod legible without enlarging it.
  roundedBox(MINT, 0, arrowY + 0.0116, -0.032, 0.005, 0.0015, 0.304, 0.0006, { seg: 1, res: 1, uv: 0.12 });

  const badge = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="${rgb(PALETTE.teal)}"/>
    <rect x="5" y="8" width="246" height="112" rx="26" fill="${rgb(PALETTE.ivory)}"/>
    <text x="85" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="62" font-weight="bold" fill="${rgb(PALETTE.navy)}">집결</text>
    <rect x="167" y="26" width="69" height="76" rx="18" fill="${rgb(PALETTE.mint)}"/>
    <text x="202" y="82" text-anchor="middle" font-family="sans-serif" font-size="50" font-weight="bold" fill="${rgb(PALETTE.navy)}">01</text>
  </svg>`;
  return {
    materials: [
      { name: 'Matte teal moulded ring', texture: 0 },
      { name: 'Mint grip and coupling', texture: 1 },
      { name: 'Butter direction arrow', texture: 2 },
      { name: 'Non-slip navy rubber', texture: 3 },
      { name: 'Checkpoint Korean badge', texture: 4 },
      { name: 'Recessed coupling fasteners', texture: 5 },
    ],
    textures: [
      await paintTexture(PALETTE.teal, { size: 256, chips: 1, seed: 81 }),
      await paintTexture(PALETTE.mint, { size: 128, chips: 1, seed: 82 }),
      await paintTexture(PALETTE.butter, { size: 128, chips: 1, seed: 83 }),
      await paintTexture(PALETTE.navy, { size: 128, chips: 1, seed: 84 }),
      await drawing(badge, 256, 128),
      await metalTexture(PALETTE.steel, { size: 128 }),
    ],
  };
}
