// 냄비 걸이 랙 · 기본 균형형. Preserve the original low rectangle, four suspension
// rods and four upward hooks in the x/y plane, with the label facing +z.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

const FRAME = 0, STEEL = 1, IVORY = 2, GRIP = 3, INK = 4, PRINT = 5;
const small = { seg: 1, res: 2, uv: 0.16 };
const rgb = (c) => `rgb(${c.join(',')})`;
const rgba = (c) => [...c.map((v) => v / 255), 1];

// A swept, eight-sided wire follows each original hook's upward turn. Sharing
// vertices along the bend makes it considerably cheaper than joined cylinders.
function wire(material, points, radius, sides = 8) {
  const P = [], N = [], U = [], I = [];
  let distance = 0;
  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
    const dx = after[0] - before[0], dy = after[1] - before[1], length = Math.hypot(dx, dy);
    const nx = -dy / length, ny = dx / length;
    if (i) distance += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    for (let j = 0; j <= sides; j++) {
      const angle = j / sides * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      P.push(points[i][0] + nx * c * radius, points[i][1] + ny * c * radius, s * radius);
      N.push(nx * c, ny * c, s);
      U.push(distance / 0.16, j / sides);
    }
  }
  for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // Independent disk normals leave a clean, flat seam beneath the safety caps.
  for (const end of [0, points.length - 1]) {
    const other = end ? end - 1 : 1, sign = end ? 1 : -1;
    const dx = points[end][0] - points[other][0], dy = points[end][1] - points[other][1];
    const length = Math.hypot(dx, dy), nx = dx / length, ny = dy / length;
    const base = P.length / 3;
    P.push(...points[end]); N.push(nx, ny, 0); U.push(0.5, 0.5);
    for (let j = 0; j <= sides; j++) {
      const source = (end * (sides + 1) + j) * 3;
      P.push(...P.slice(source, source + 3)); N.push(nx, ny, 0);
      U.push(0.5 + Math.cos(j / sides * Math.PI * 2) * 0.5, 0.5 + Math.sin(j / sides * Math.PI * 2) * 0.5);
      if (j < sides) I.push(...(sign > 0 ? [base, base + j + 1, base + j + 2] : [base, base + j + 2, base + j + 1]));
    }
  }
  const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } };
  allParts().push(part);
  return part;
}

function screw(x, y, z, facing = 'up', radius = 0.0045) {
  const axis = facing === 'up' ? 'y' : 'z';
  cylinder(STEEL, x, y, z, radius, 0.0024, { axis, seg: 6, res: 1, uv: 0.05 });
  if (axis === 'y') box(INK, x, y + 0.00125, z, radius * 1.25, 0.0005, 0.0014);
  else box(INK, x, y, z + (facing === '+z' ? 0.00125 : -0.00125), radius * 1.25, 0.0014, 0.0005);
}

function print(x, y, z, w, h, facing, rect) {
  const part = decal(PRINT, x, y, z, w, h, facing);
  part.uvs = part.uvs.map((v, i) => rect[i % 2] + v * rect[2 + i % 2]);
}

function tip(material, a, b, radius) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const part = cylinder(material, 0, 0, 0, radius, Math.hypot(dx, dy), { seg: 8, res: 1, uv: 0.08 });
  transform(part, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0] });
}

async function labelAtlas() {
  const ivory = rgb(PALETTE.ivory), mint = rgb(PALETTE.mint), navy = rgb(PALETTE.navy), teal = rgb(PALETTE.teal);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="${ivory}"/>
    <rect x="3" y="3" width="250" height="58" rx="10" fill="none" stroke="${mint}" stroke-width="4"/>
    <g stroke="${teal}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M17 26h32v20H17z M14 23h38 M27 18h12 M12 30h5 M49 30h5"/>
    </g>
    <text x="151" y="44" font-family="WenQuanYi Zen Hei" font-size="35" font-weight="bold" fill="${navy}" text-anchor="middle">냄비 걸이</text>
    ${[1, 2, 3, 4].map((n, i) => `<rect x="${i * 64 + 5}" y="69" width="54" height="54" rx="9" fill="${mint}"/><text x="${i * 64 + 32}" y="109" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="bold" fill="${navy}">${n}</text>`).join('')}
  </svg>`, 256, 128);
}

export default async function make({ w: W, d: D, h: H }) {
  const xCorner = W / 2 - 0.018, zCorner = D / 2 - 0.018;

  // Original rectangular frame at y=0; bevels soften its square-tube outline.
  for (const side of [-1, 1]) {
    roundedBox(FRAME, 0, 0.016, side * zCorner, W - 0.036, 0.032, 0.036, 0.005, { ...small, res: 0.32 });
    roundedBox(FRAME, side * xCorner, 0.016, 0, 0.036, 0.032, D - 0.036, 0.005, { ...small, res: 0.28 });
  }

  // Four slender ceiling rods retain their original corner positions and height.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * xCorner, z = sz * zCorner;
    cylinder(FRAME, x, (0.029 + H - 0.009) / 2, z, 0.0087, H - 0.038, { seg: 8, res: 0.24, uv: 0.16 });
    roundedBox(STEEL, x, 0.039, z, 0.029, 0.031, 0.029, 0.004, small);
    cylinder(IVORY, x, H - 0.014, z, 0.014, 0.020, { seg: 8, res: 1, uv: 0.08 });
    cylinder(STEEL, x, H - 0.027, z, 0.0115, 0.008, { seg: 8, res: 1, uv: 0.08 });
    // Flush mounting flanges finish at the original top plane, rather than
    // increasing the rod height or spreading beyond the original footprint.
    cylinder(STEEL, x, H - 0.002, z, 0.017, 0.004, { seg: 8, res: 1, uv: 0.08 });
    screw(x, 0.04, z + sz * 0.0151, sz > 0 ? '+z' : '-z');
    screw(x - sx * 0.031, 0.0322, z);
  }

  // A narrow bridge grounds the formerly disconnected hook roots, keeping the
  // open rectangle and the original four-hook spacing easy to recognise.
  roundedBox(FRAME, 0, 0.017, 0, W - 0.036, 0.024, 0.025, 0.004, { ...small, res: 0.3 });
  for (const side of [-1, 1]) {
    roundedBox(STEEL, side * (xCorner - 0.005), 0.024, 0, 0.038, 0.027, 0.044, 0.004, small);
    screw(side * (xCorner - 0.005), 0.0387, 0);
  }

  for (let i = 0; i < 4; i++) {
    const root = -0.42 + i * 0.28;
    roundedBox(IVORY, root + 0.005, 0.033, 0, 0.052, 0.040, 0.056, 0.005, small);
    screw(root + 0.005, 0.0545, -0.017);
    const points = [[root, 0.028, 0], [root + 0.042, 0.045, 0], [root + 0.092, 0.067, 0],
      [root + 0.112, 0.082, 0], [root + 0.122, 0.103, 0], [root + 0.130, 0.128, 0]];
    wire(STEEL, points, 0.0105);
    // The removable sleeve covers the pot-handle contact area; metal remains
    // visible at the root and at the upward bend, like the original wire hooks.
    wire(GRIP, [[root + 0.034, 0.0418, 0], [root + 0.065, 0.0551, 0], [root + 0.095, 0.0693, 0]], 0.014);
    tip(GRIP, [root + 0.038, 0.0435], [root + 0.042, 0.0452], 0.0152);
    tip(GRIP, [root + 0.087, 0.0655], [root + 0.091, 0.0674], 0.0152);
    tip(IVORY, [root + 0.120, 0.098], [root + 0.131, 0.132], 0.013);
    print(root + 0.005, 0.033, 0.0287, 0.030, 0.030, '+z', [i / 4, 0.5, 0.25, 0.5]);
    print(root + 0.005, 0.033, -0.0287, 0.030, 0.030, '-z', [i / 4, 0.5, 0.25, 0.5]);
    print(root + 0.005, 0.0535, 0.010, 0.026, 0.026, 'up', [i / 4, 0.5, 0.25, 0.5]);
  }

  // A small enamel identity plate fits inside the original +z rail envelope.
  roundedBox(IVORY, 0, 0.040, D / 2 - 0.014, 0.250, 0.070, 0.024, 0.006, small);
  print(0, 0.040, D / 2 - 0.0017, 0.240, 0.062, '+z', [0, 0, 1, 0.5]);
  print(0, 0.040, D / 2 - 0.0263, 0.240, 0.062, '-z', [0, 0, 1, 0.5]);
  for (const side of [-1, 1]) screw(side * 0.116, 0.040, D / 2 - 0.002, '+z', 0.0028);

  return {
    materials: [
      { name: 'Mint powder-coated square frame and suspension rods', texture: 0 },
      { name: 'Brushed steel hooks, collars and slotted fasteners', texture: 1 },
      { name: 'Ivory enamel saddles and protective rod caps', texture: 2 },
      { name: 'Soft teal non-slip hook sleeves', texture: 3 },
      { name: 'Recessed fastener slots', color: rgba(PALETTE.charcoal) },
      { name: 'Korean enamel plaque and numbered hook labels', texture: 4 },
    ],
    textures: [
      await paintTexture(PALETTE.mint, { size: 256, seed: 150, chips: 0.997, under: PALETTE.steel }),
      await metalTexture(PALETTE.steel, { size: 128, seed: 151 }),
      await paintTexture(PALETTE.ivory, { size: 128, seed: 152, chips: 1 }),
      await paintTexture(PALETTE.teal, { size: 128, seed: 153, chips: 1 }),
      await labelAtlas(),
    ],
  };
}
