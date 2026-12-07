// Harbour offices and pilot waiting rooms: original two/three-storey envelopes,
// original hip/flat roofs, window spacing, canopy dimensions and entrance planes.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, brickTexture, roofTexture } from '../../style.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const blend = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const SLATE = [0.1221, 0.1779, 0.2016, 1];
const GREEN_GLASS = [0.3467, 0.624, 0.5583, 1];
const SAGE_CANOPY = [0.2831, 0.3663, 0.1812, 1];

async function sharedAtlas() {
  const navy = hex(P.navy), ivory = hex(P.ivory), teal = hex(P.teal), butter = hex(P.butter), peach = hex(P.peach);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="512" height="64" fill="${navy}"/><rect y="64" width="512" height="64" fill="${navy}"/>
      <g fill="none" stroke="${ivory}" stroke-width="3"><circle cx="31" cy="31" r="22"/><path d="M31 15v30m-11-19h22M17 36q14 20 28 0M18 35v7m26-7v7"/>
      <circle cx="31" cy="95" r="22"/><path d="M31 77v32m-12-22h24M17 100q14 16 28 0"/></g>
      <text x="284" y="43" font-size="38" fill="${ivory}">항만운영사무동</text>
      <text x="284" y="107" font-size="38" fill="${ivory}">도선사 대기동</text>
      <rect x="4" y="132" width="248" height="88" rx="3" fill="${navy}"/>
      <text x="128" y="151" font-size="17" fill="${ivory}">항만 운영 안내</text>
      <path d="M18 162h86v12h47v27H18z" fill="${teal}"/><path d="M28 171h61m-61 12h100m-100 12h100" stroke="${ivory}" stroke-width="3"/>
      <path d="M161 162h72v42h-72z" fill="${butter}"/><path d="M174 171h45m-45 11h45m-45 11h24" stroke="${navy}" stroke-width="3"/>
      <rect x="260" y="132" width="248" height="88" rx="3" fill="${navy}"/>
      <text x="384" y="151" font-size="17" fill="${ivory}">도선 안내 · 출항 대기</text>
      <circle cx="291" cy="183" r="20" fill="${ivory}"/><path d="M291 168v16l11 6" stroke="${navy}" stroke-width="3" fill="none"/>
      <path d="M327 166h163m-163 13h163m-163 13h163m-163 13h163" stroke="${teal}" stroke-width="3"/>
      <path d="M335 166h22m-22 13h22m-22 13h22m-22 13h22" stroke="${peach}" stroke-width="5"/>
      ${['02-1', '02-2', '03-1', '03-2'].map((s, i) => `<rect x="${i * 96 + 2}" y="225" width="92" height="29" rx="3" fill="${navy}"/><text x="${i * 96 + 48}" y="248" font-size="22" fill="${ivory}">${s}</text>`).join('')}
      <rect x="386" y="225" width="124" height="29" rx="3" fill="${teal}"/><text x="448" y="246" font-size="19" fill="${ivory}">업무중</text>
    </g></svg>`, 512, 256);
}

function atlasFace(mat, x, y, z, w, h, face, rect) {
  const p = decal(mat, x, y, z, w, h, face);
  const [left, top, width, height] = rect;
  p.uvs = p.uvs.flatMap((_, i) => i % 2 ? [] : [
    (left + p.uvs[i] * width) / 512,
    (top + p.uvs[i + 1] * height) / 256,
  ]);
  return p;
}

function hipRoof(material, w, d, eave, rise, cz) {
  const x = w / 2, z = d / 2, r = Math.max(0.2, x - z);
  const faces = [
    [[-x, eave, cz + z], [x, eave, cz + z], [r, eave + rise, cz], [-r, eave + rise, cz]],
    [[x, eave, cz - z], [-x, eave, cz - z], [-r, eave + rise, cz], [r, eave + rise, cz]],
    [[x, eave, cz + z], [x, eave, cz - z], [r, eave + rise, cz]],
    [[-x, eave, cz - z], [-x, eave, cz + z], [-r, eave + rise, cz]],
  ];
  for (const vertices of faces) {
    const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n); n = n.map(v => v / len);
    const positions = vertices.flat(), min = [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k])));
    allParts().push({ material, positions, normals: vertices.flatMap(() => n),
      uvs: vertices.flatMap(p => Math.abs(n[0]) > Math.abs(n[2])
        ? [p[2] / 1.4, (x - Math.abs(p[0])) / 1.4]
        : [p[0] / 1.4, (z - Math.abs(p[2] - cz)) / 1.4]),
      indices: vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2], box: { min, max } });
  }
}

function beam(mat, a, b, thickness, depth = thickness) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const part = box(mat, 0, 0, 0, thickness, Math.hypot(dx, dy, dz), depth);
  transform(part, { rotX: Math.atan2(dz, dy) * 180 / Math.PI, rotZ: -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const pilot = row.short.includes('-03-'), expanded = row.short.includes('-b-');
  const floors = expanded ? 3 : 2, wallTop = expanded ? H - 0.72 : H - 0.70;
  const BW = W - 0.5, front = row.entrance.z - 0.14, back = -D / 2 + 0.25, BD = front - back, CZ = (front + back) / 2;
  const M = { WALL: 0, TRIM: 1, BASE: 2, ROOF: 3, SLATE: 4, CANOPY: 5, GLASS: 6, DOOR: 7, BRASS: 8, WOOD: 9, ATLAS: 10, GREEN: 11, POT: 12, LIGHT: 13, DARK: 14, ACCENT: 15, STEEL: 16, COPING: 17 };
  // Clear cream and peach, as clear as the original cream (the palette blends rendered khaki and mauve).
  const wallColor = pilot
    ? (expanded ? [248, 214, 176] : [248, 232, 184])
    : (expanded ? [246, 206, 190] : [250, 228, 168]);
  const accent = pilot ? (expanded ? P.navy : P.teal) : (expanded ? P.teal : P.navy);
  const materials = [
    { name: 'Clear warm rendered walls', color: rgba(wallColor) },
    { name: 'Cream window frames and coping', color: rgba(P.cream) },
    { name: 'Warm brick foundation', texture: 2 },
    { name: 'Original slate hip shingles', texture: 3, color: SLATE },
    { name: 'Original dark slate roof metal', color: SLATE },
    { name: 'Original sage full-width canopy', color: SAGE_CANOPY },
    { name: 'Original clean flat opaque green glass', color: GREEN_GLASS },
    { name: 'Saturated harbour green entrance', color: [0.1384, 0.2623, 0.2270, 1] },
    { name: 'Warm brass ironmongery', color: rgba(P.brass) },
    { name: 'Oak bench slats', texture: 1 },
    { name: 'Shared Korean harbour signage atlas', texture: 0 },
    { name: 'Leafy shrubs', color: rgba(blend(P.sage, P.teal, 0.25).map(v => v * 0.65)) },
    { name: 'Terracotta planters', color: rgba(P.clay) },
    { name: 'Warm porch light', color: rgba(P.butter) },
    { name: 'Window interior objects and grille openings', color: rgba(P.charcoal.map(v => v * 0.65)) },
    { name: 'Variant painted trim', color: rgba(accent.map(v => v * 0.75)) },
    { name: 'Matte utility metal', color: rgba(P.steel.map(v => v * 0.68)) },
    { name: 'Warm cream parapet coping', color: rgba(P.butter) },
  ];

  // Exactly the original footprint: the roof back edge and canopy front edge
  // define the catalog depth, rather than an added surrounding pavement slab.
  box(M.TRIM, 0, 0.09, CZ, BW + 0.15, 0.18, BD + 0.15);
  box(M.WALL, 0, (0.18 + wallTop) / 2, CZ, BW, wallTop - 0.18, BD);
  box(M.BASE, 0, 0.34, CZ, BW + 0.016, 0.32, BD + 0.016, { uv: 1.7 });
  box(M.TRIM, 0, 0.515, CZ, BW + 0.035, 0.03, BD + 0.035);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.TRIM, sx * (BW / 2 - 0.06), (wallTop + 0.18) / 2, CZ + sz * (BD / 2 - 0.025), 0.12, wallTop - 0.18, 0.075);
  }
  for (let f = 1; f < floors; f++) {
    const y = 0.18 + (wallTop - 0.18) * f / floors;
    box(M.TRIM, 0, y, CZ, BW + 0.025, 0.045, BD + 0.025);
  }

  // Original opening and frame sizes. A pane and its frame have distinct
  // depths; no coplanar backing plates or opaque glass edge substitutions.
  function windowAt(face, t, y, width, height, life = 0) {
    const nx = face === '+x' ? 1 : face === '-x' ? -1 : 0;
    const nz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
    const plane = nx ? BW / 2 : face === '+z' ? front : -back;
    function local(mat, u, v, n, w, h, depth) {
      if (nx) return box(mat, nx * (plane + n), y + v, t - nx * u, depth, h, w);
      return box(mat, t + nz * u, y + v, nz * (plane + n), w, h, depth);
    }
    const edge = 0.065;
    local(M.ACCENT, 0, 0, 0.023, width + 0.15, height + 0.15, 0.047);
    const cx = nx ? nx * (plane + 0.066) : t;
    const cz = nz ? nz * (plane + 0.066) : t;
    decal(M.GLASS, cx, y, cz, width, height, face);
    for (const s of [-1, 1]) {
      local(M.TRIM, s * (width / 2 + edge / 2), 0, 0.055, edge, height + 2 * edge, 0.11);
      local(M.TRIM, 0, s * (height / 2 + edge / 2), 0.055, width, edge, 0.11);
    }
    local(M.TRIM, 0, 0, 0.086, 0.035, height, 0.035);
    local(M.TRIM, 0, -height * 0.07, 0.086, width, 0.035, 0.035);
    local(M.TRIM, 0, -height / 2 - 0.075, 0.09, width + 0.22, 0.07, 0.19);
    // Quiet interior silhouettes behind the flat glass: blind hems, books,
    // a desk screen or a windowsill plant, kept below the crossbars.
    local(M.TRIM, -width * 0.40, 0, 0.069, 0.06, height, 0.004);
    if (life % 3 === 0) {
      local(M.DARK, width * 0.20, -height * 0.24, 0.071, 0.19, 0.12, 0.004);
      local(M.BRASS, width * 0.20, -height * 0.36, 0.071, 0.10, 0.025, 0.004);
    } else if (life % 3 === 1) {
      for (let b = 0; b < 3; b++) local(b % 2 ? M.BRASS : M.ACCENT, width * 0.12 + b * 0.045, -height * 0.31, 0.071, 0.032, 0.16 - b * 0.025, 0.004);
    } else {
      local(M.POT, width * 0.24, -height * 0.35, 0.071, 0.12, 0.10, 0.004);
      local(M.GREEN, width * 0.24, -height * 0.22, 0.072, 0.16, 0.15, 0.004);
    }
  }
  for (let f = 0; f < floors; f++) {
    const spacing = (wallTop - 0.18) / floors;
    for (const s of [-1, 1]) windowAt('+z', s * BW * 0.28, 1.145 + f * spacing + (expanded ? 0.00833 : 0), 0.64, expanded ? 0.71667 : 0.70, f + (s > 0 ? 1 : 0));
    for (const s of [-1, 1]) for (const t of [-1, 1]) windowAt(s > 0 ? '+x' : '-x', CZ + t * BD * 0.27, 1.145 + f * spacing, 0.60, 0.70, f + (t > 0 ? 2 : 0));
  }
  for (const s of [-1, 1]) windowAt('-z', s * BW * 0.25, 1.22, 0.60, 0.65, s > 0 ? 0 : 1);

  if (expanded) {
    // The expanded forms have planted upper window boxes, rather than extra
    // architecture that would change the original three-storey silhouette.
    const wy = 1.145 + 2 * (wallTop - 0.18) / floors + 0.00833 - 0.71667 / 2 - 0.18;
    for (const s of [-1, 1]) {
      const wx = s * BW * 0.28;
      box(M.ACCENT, wx, wy, front + 0.13, 0.72, 0.12, 0.17);
      box(M.DARK, wx, wy + 0.063, front + 0.13, 0.65, 0.01, 0.13);
      for (const t of [-1, 1]) {
        box(M.STEEL, wx + t * 0.24, wy - 0.045, front + 0.07, 0.035, 0.04, 0.14);
        roundedBox(M.GREEN, wx + t * 0.18, wy + 0.11, front + 0.15, 0.31, 0.14, 0.16, 0.04, { seg: 1, res: 1 });
        cylinder(M.POT, wx + t * 0.19, wy + 0.197, front + 0.16, 0.04, 0.035, { seg: 6, res: 1 });
      }
    }
  }

  if (!expanded) {
    hipRoof(M.ROOF, W - 0.1, D - 0.85, wallTop, 0.70, CZ);
    for (const s of [-1, 1]) {
      box(M.SLATE, 0, wallTop, CZ + s * (D - 0.85) / 2, W - 0.1, 0.12, 0.10);
      box(M.SLATE, s * (W - 0.1) / 2, wallTop, CZ, 0.10, 0.12, D - 0.85);
    }
    // A small supported rear-slope vent stays below the original ridge.
    const vz = CZ - 0.85, roofY = wallTop + 0.70 * (1 - 0.85 / ((D - 0.85) / 2));
    box(M.SLATE, -BW * 0.24, roofY + 0.015, vz, 0.34, 0.13, 0.32);
    box(M.STEEL, -BW * 0.24, roofY + 0.085, vz, 0.38, 0.035, 0.35);
  } else {
    box(M.SLATE, 0, wallTop + 0.065, CZ, W - 0.1, 0.13, D - 0.85);
    for (const s of [-1, 1]) {
      box(M.COPING, s * (W / 2 - 0.05), wallTop + 0.14, CZ, 0.10, 0.28, D - 0.85);
      box(M.COPING, 0, wallTop + 0.14, CZ + s * (D - 0.85) / 2, W - 0.1, 0.28, 0.10);
    }
    // Original low, wide rooftop unit at full size; feet touch the deck.
    const ux = BW * 0.30, uz = CZ - BD * 0.20;
    for (const s of [-1, 1]) box(M.SLATE, ux + s * 0.32, wallTop + 0.175, uz, 0.09, 0.09, 0.52);
    box(M.TRIM, ux, H - 0.25, uz, 0.90, 0.50, 0.585);
    for (let i = 0; i < 4; i++) box(M.SLATE, ux, H - 0.40 + i * 0.106667, uz + 0.307, 0.72, 0.04, 0.03);
  }

  const cw = BW * 0.60, ez = row.entrance.z;
  box(M.CANOPY, 0, 2.165, front + 0.50, cw, 0.13, 1.00);
  box(M.CANOPY, 0, 2.10, front + 0.97, cw, 0.10, 0.06);
  for (const s of [-1, 1]) {
    beam(M.CANOPY, [s * cw * 0.39, 1.86, front + 0.025], [s * cw * 0.39, 2.105, front + 0.58], 0.045);
  }
  // The sign remains a standing panel above the original canopy, fixed to wall.
  box(M.DOOR, 0, 2.42, front + 0.075, 1.84, 0.36, 0.15);
  atlasFace(M.ATLAS, 0, 2.42, front + 0.154, 1.78, 0.30, '+z', [0, pilot ? 64 : 0, 512, 64]);
  // A clock identifies the pilot waiting rooms from the street.
  if (pilot) {
    const cy = expanded ? 3.32 : 2.80;
    cylinder(M.ACCENT, 0, cy, front + 0.040, 0.14, 0.08, { axis: 'z', seg: 12, res: 1 });
    cylinder(M.TRIM, 0, cy, front + 0.085, 0.118, 0.012, { axis: 'z', seg: 12, res: 1 });
    box(M.DOOR, 0, cy + 0.035, front + 0.098, 0.012, 0.083, 0.008);
    box(M.DOOR, 0.030, cy - 0.008, front + 0.100, 0.070, 0.012, 0.008);
    for (const s of [-1, 1]) box(M.BRASS, s * 0.093, cy, front + 0.100, 0.013, 0.023, 0.008);
  }

  // Door leaf's front is the catalog entrance plane, facing +z.
  for (const s of [-1, 1]) box(M.TRIM, s * 0.40, 0.94, front + 0.075, 0.08, 1.52, 0.15);
  box(M.TRIM, 0, 1.66, front + 0.075, 0.80, 0.08, 0.15);
  box(M.DOOR, 0, 0.88, ez - 0.025, 0.72, 1.40, 0.05);
  for (const x of [-0.216, 0, 0.216]) box(M.BRASS, x, 0.88, ez + 0.008, 0.018, 1.20, 0.012);
  box(M.BRASS, 0.23, 0.89, ez + 0.037, 0.025, 0.16, 0.034);
  box(M.TRIM, 0, 0.07, ez + 0.16, 0.94, 0.14, 0.42);
  box(M.TRIM, 0, 0.035, ez + 0.29, 1.03, 0.07, 0.43);
  box(M.DOOR, 0, 1.81, front + 0.045, 0.23, 0.13, 0.09);
  box(M.LIGHT, 0, 1.81, front + 0.097, 0.17, 0.08, 0.022);
  const numberIndex = (pilot ? 2 : 0) + (expanded ? 1 : 0);
  box(M.TRIM, 0.64, 1.51, front + 0.045, 0.35, 0.17, 0.09);
  atlasFace(M.ATLAS, 0.64, 1.51, front + 0.094, 0.31, 0.115, '+z', [numberIndex * 96 + 2, 225, 92, 29]);
  atlasFace(M.ATLAS, -0.80, 1.38, front + 0.019, 0.31, 0.075, '+z', [386, 225, 124, 29]);
  // Building-specific public information board is attached beside the entrance.
  box(M.ACCENT, -0.81, 1.13, front + 0.035, 0.58, 0.30, 0.07);
  atlasFace(M.ATLAS, -0.81, 1.13, front + 0.074, 0.54, 0.24, '+z', pilot ? [260, 132, 248, 88] : [4, 132, 248, 88]);

  // Bench on the existing narrow frontage, planted pots and a lidded bin.
  const benchX = -BW * 0.34, benchZ = front + 0.47;
  for (const s of [-1, 1]) {
    box(M.SLATE, benchX + s * 0.36, 0.18, benchZ, 0.055, 0.36, 0.28);
    box(M.SLATE, benchX + s * 0.36, 0.39, benchZ - 0.14, 0.045, 0.46, 0.045);
  }
  for (let s = 0; s < 3; s++) box(M.WOOD, benchX, 0.37, benchZ - 0.10 + s * 0.10, 0.96, 0.045, 0.08, { uv: 0.65 });
  for (let s = 0; s < 2; s++) box(M.WOOD, benchX, 0.48 + s * 0.10, benchZ - 0.15, 0.96, 0.075, 0.03, { uv: 0.65 });
  function planter(x, z, tall = false) {
    cylinder(M.POT, x, 0.13, z, 0.15, 0.26, { seg: 8, res: 1 });
    cylinder(M.TRIM, x, 0.255, z, 0.16, 0.045, { seg: 8, res: 1 });
    cylinder(M.DARK, x, 0.28, z, 0.133, 0.015, { seg: 8, res: 1 });
    for (const [dx, dy, dz] of [[0, 0.39, 0], [-0.08, 0.35, 0.035], [0.075, 0.36, -0.025]]) {
      roundedBox(M.GREEN, x + dx, dy + (tall ? 0.10 : 0), z + dz, 0.20, tall ? 0.33 : 0.22, 0.20, 0.065, { seg: 1, res: 1 });
    }
  }
  planter(BW * 0.36, front + 0.44, expanded);
  planter(-BW * 0.46, front + 0.37);
  const binX = BW * 0.44;
  box(M.ACCENT, binX, 0.23, front + 0.37, 0.28, 0.46, 0.28);
  roundedBox(M.ACCENT, binX, 0.48, front + 0.37, 0.31, 0.06, 0.31, 0.025, { seg: 1, res: 1 });
  box(M.DARK, binX, 0.36, front + 0.516, 0.17, 0.045, 0.012);

  // Rear service door is a framed leaf with handle, light and a real step.
  for (const s of [-1, 1]) box(M.TRIM, s * 0.34, 0.83, back - 0.05, 0.065, 1.30, 0.10);
  box(M.TRIM, 0, 1.465, back - 0.05, 0.745, 0.07, 0.10);
  box(M.ACCENT, 0, 0.81, back - 0.065, 0.61, 1.26, 0.045);
  box(M.BRASS, -0.20, 0.82, back - 0.105, 0.025, 0.12, 0.035);
  box(M.TRIM, 0, 0.07, back - 0.11, 0.84, 0.14, 0.26);
  box(M.DOOR, 0, 1.63, back - 0.035, 0.20, 0.12, 0.07);
  box(M.LIGHT, 0, 1.63, back - 0.078, 0.14, 0.075, 0.016);

  // Rainwater pipes run from gutters to ground, within the roof footprint.
  for (const s of [-1, 1]) {
    const x = s * (BW / 2 - 0.17), z = back - 0.065;
    cylinder(M.ACCENT, x, (wallTop + 0.12) / 2, z, 0.027, wallTop - 0.12, { seg: 6, res: 4 });
    beam(M.ACCENT, [x, wallTop - 0.015, z], [x, wallTop + 0.005, back - 0.21], 0.045);
    for (const y of [0.40, 1.65, wallTop - 0.22]) box(M.STEEL, x, y, back - 0.039, 0.08, 0.035, 0.08);
  }
  // Bracketed outdoor AC on the quiet rear wall; no floating nested boxes.
  const acx = BW * 0.33, acy = expanded ? 2.70 : 2.24;
  for (const s of [-1, 1]) {
    box(M.STEEL, acx + s * 0.23, acy - 0.235, back - 0.11, 0.045, 0.045, 0.22);
    box(M.STEEL, acx + s * 0.23, acy - 0.13, back - 0.025, 0.045, 0.24, 0.05);
  }
  box(M.TRIM, acx, acy, back - 0.115, 0.69, 0.44, 0.20);
  cylinder(M.DARK, acx - 0.10, acy, back - 0.226, 0.155, 0.018, { axis: 'z', seg: 12, res: 1 });
  for (let i = 0; i < 5; i++) box(M.STEEL, acx - 0.10, acy - 0.12 + i * 0.06, back - 0.241, 0.27, 0.016, 0.012);
  for (let i = 0; i < 4; i++) box(M.SLATE, acx + 0.21, acy - 0.105 + i * 0.07, back - 0.222, 0.11, 0.018, 0.014);
  beam(M.TRIM, [acx + 0.35, acy - 0.06, back - 0.10], [acx + 0.40, 0.30, back - 0.06], 0.035);

  return { materials, textures: [await sharedAtlas(), await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream }),
    await roofTexture(P.white, { size: 128, rows: 5 })], bake: { strength: 0.05 } };
}
