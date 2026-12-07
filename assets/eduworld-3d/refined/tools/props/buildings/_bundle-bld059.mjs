import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, tileTexture, drawing } from '../../style.mjs';

// Both source buildings are open dioramas. The measurements below retain their
// rear roof strips, wall thicknesses, three windows and distinctive equipment.
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgba = (rgb) => [...rgb.map((v) => linear(v / 255)), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cheapRound = { seg: 1, res: 10 };
const lowCylinder = { seg: 8, res: 10 };

// An identical atlas and the same two surface textures are embedded in both GLBs.
// Only this sign drawing uses 512 pixels; all surface textures use 256 or less.
async function sharedTextures() {
  const cells = [
    ['마음 돌봄', '가족 상담 · 휴식'], ['방문간호', '접수 · 건강 상담'],
    ['운영 안내', '09:00 — 18:00'], ['12-3', '가족 돌봄 쉼터'],
    ['24-1', '방문간호 지원'], ['의료 소모품', '방문 가방 · 위생용품'],
    ['손 위생', '소독 완료'], ['함께 쉬어요', '따뜻한 마음 돌봄'],
  ];
  const labels = cells.map(([title, detail], i) => {
    const x = (i % 4) * 128, y = 136 + Math.floor(i / 4) * 60;
    return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="56" rx="5" fill="#f8f4e8" stroke="#78b2b0" stroke-width="2"/><text x="64" y="27" font-size="${i === 3 || i === 4 ? 25 : 19}" fill="#5c708c" text-anchor="middle">${title}</text><text x="64" y="46" font-size="10" fill="#56645d" text-anchor="middle">${detail}</text></g>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei"><rect width="512" height="256" fill="#f8f4e8"/><rect x="3" y="3" width="506" height="62" rx="9" fill="#5c708c"/><path d="M24 28h10v-10h10v10h10v10H44v10H34V38H24z" fill="#ecd0de"/><text x="280" y="43" font-size="34" fill="#f8f4e8" text-anchor="middle">임종가족 돌봄 쉼터</text><rect x="3" y="71" width="506" height="62" rx="9" fill="#78b2b0"/><path d="M24 96h10V86h10v10h10v10H44v10H34v-10H24z" fill="#f8f4e8"/><text x="280" y="111" font-size="36" fill="#f8f4e8" text-anchor="middle">방문간호 지원센터</text>${labels}</g></svg>`;
  return [
    await woodTexture('birch', { size: 256, marks: false }),
    await tileTexture(PALETTE.ivory, { size: 128, count: 2, grout: PALETTE.sand }),
    await drawing(svg, 512, 256),
  ];
}

function atlas(mat, x, y, z, w, h, cell, facing = '+z') {
  const r = cell === 'shelter' ? [0, 0, 512, 68] : cell === 'nurse' ? [0, 68, 512, 68]
    : [(cell % 4) * 128, 136 + Math.floor(cell / 4) * 60, 128, 60];
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => i % 2 ? (r[1] + v * r[3]) / 256 : (r[0] + v * r[2]) / 512);
  return p;
}

function hipRoof(material) {
  const a = [-2.89, 2.62, -0.229], b = [2.89, 2.62, -0.229];
  const c = [2.89, 2.62, -2.245], d = [-2.89, 2.62, -2.245];
  const l = [-1.445, 3.07, -1.237], r = [1.445, 3.07, -1.237];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const tri of [[a, b, r], [a, r, l], [b, c, r], [c, d, l], [c, l, r], [d, a, l]]) {
    const ab = tri[1].map((v, k) => v - tri[0][k]), ac = tri[2].map((v, k) => v - tri[0][k]);
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    if (n[1] < 0) { [tri[1], tri[2]] = [tri[2], tri[1]]; n = n.map((v) => -v); }
    const len = Math.hypot(...n), start = positions.length / 3;
    for (const p of tri) { positions.push(...p); normals.push(...n.map((v) => v / len)); uvs.push(p[0], p[2]); }
    indices.push(start, start + 1, start + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [-2.89, 2.62, -2.245], max: [2.89, 3.07, -0.229] } });
}

export default async function make(row) {
  const nurse = row.short === 'fac-mf-260-v1';
  const textures = await sharedTextures(), materials = [];
  const mat = (name, color, extra = {}) => {
    materials.push({ name, ...(color ? { color: rgba(color) } : {}), ...extra });
    return materials.length - 1;
  };
  const m = {
    wall: mat('Flat warm exterior render', PALETTE.cream),
    inside: mat('Light clean interior render', PALETTE.ivory),
    trim: mat('Ivory window and cut wall edges', PALETTE.ivory),
    roof: mat('Original rear roof form', nurse ? PALETTE.teal : mix(PALETTE.teal, PALETTE.navy, 0.3)),
    seam: mat('Folded roof seams and gutters', nurse ? mix(PALETTE.teal, PALETTE.mint, 0.18) : PALETTE.teal),
    accent: mat('Distinctive room upholstery', nurse ? PALETTE.sage : PALETTE.lilac),
    dark: mat('Painted structural frames', PALETTE.navy),
    wood: mat('Birch timber', null, { texture: 0 }),
    floor: mat('Interior ceramic floor', null, { texture: 1 }),
    signs: mat('Shared Korean sign atlas', null, { texture: 2 }),
    stone: mat('Warm stone plinths', PALETTE.sand),
    metal: mat('Matte equipment metal', PALETTE.steel),
    charcoal: mat('Ventilation grilles', PALETTE.charcoal),
    brass: mat('Warm brass door hardware', PALETTE.brass),
    peach: mat('Planters and cushions', PALETTE.peach),
    rose: mat('Healthcare marker', PALETTE.blush),
    leaf: mat('Plant foliage', PALETTE.sage),
    mint: mat('Clinical accessories', PALETTE.mint),
    white: mat('Clean paper and linen', PALETTE.white),
  };
  // The originals use opaque, uniform green panes. Keep the exact glass colour.
  materials.push({ name: 'Original clean green glazing', color: [0.347, 0.624, 0.558, 1] });
  m.glass = materials.length - 1;
  materials.push({ name: 'Original deep green entrance', color: [0.138, 0.262, 0.227, 1] });
  m.door = materials.length - 1;

  const cx = nurse ? 0.1519 : 0, shellW = nurse ? 4.8 : 5.6;
  const rear = nurse ? -3.045 : -2.245, front = nurse ? 2.755 : 1.955;
  const wallTop = nurse ? 2.32 : 2.62, windowY = nurse ? 1.575 : 1.74;
  const xs = nurse ? [-0.9521, 0.1519, 1.2559] : [-1.288, 0, 1.288];
  const left = cx - shellW / 2, right = cx + shellW / 2;

  // Original floor, with two small matching chair pads where the chairs project.
  box(m.stone, cx, 0.06, -0.145, shellW, 0.12, front - rear);
  box(m.floor, cx, 0.125, -0.145, shellW - 0.36, 0.01, front - rear - 0.19, { uv: 1 });
  if (!nurse) for (const x of [-1.55, 1.55]) {
    box(m.stone, x, 0.06, 2.115, 1.02, 0.12, 0.47);
    box(m.floor, x, 0.125, 2.105, 0.96, 0.01, 0.44);
  }

  // Rear window openings instead of a solid plate behind the glass.
  const bottom = windowY - 0.3, top = windowY + 0.3, backZ = rear + 0.09;
  box(m.wall, cx, (0.12 + bottom) / 2, backZ, shellW, bottom - 0.12, 0.18);
  box(m.wall, cx, (top + wallTop) / 2, backZ, shellW, wallTop - top, 0.18);
  let start = left;
  for (const x of xs) {
    box(m.wall, (start + x - 0.35) / 2, windowY, backZ, x - 0.35 - start, 0.6, 0.18);
    start = x + 0.35;
  }
  box(m.wall, (start + right) / 2, windowY, backZ, right - start, 0.6, 0.18);

  function sideWall(x, za, zb) {
    box(m.wall, x, (0.12 + wallTop - 0.056) / 2, (za + zb) / 2, 0.18, wallTop - 0.176, zb - za);
    box(m.inside, x + (x < cx ? 0.093 : -0.093), (0.19 + wallTop - 0.03) / 2, (za + zb) / 2,
      0.006, wallTop - 0.22, zb - za - 0.02);
    box(m.stone, x, 0.2, (za + zb) / 2, 0.19, 0.16, zb - za);
    box(m.trim, x, wallTop - 0.028, (za + zb) / 2, 0.19, 0.056, zb - za);
  }
  if (nurse) {
    // The source care station and shelving cross the side wall planes. Leave
    // working openings around those separate parts so they are not buried.
    sideWall(left + 0.09, rear + 0.18, -1.04);
    sideWall(left + 0.09, 1.19, front);
    sideWall(right - 0.09, rear + 0.18, -0.51);
    sideWall(right - 0.09, 0.47, front);
  } else {
    sideWall(left + 0.09, rear + 0.18, front);
    sideWall(right - 0.09, rear + 0.18, front);
  }
  // Keep the entire front open: no facade, lintel or new roof over the cutaway.
  for (const x of xs) {
    const frameZ = rear - 0.05, glassZ = rear - 0.117;
    box(m.glass, x, windowY, glassZ, 0.7, 0.6, 0.036);
    for (const s of [-1, 1]) {
      box(m.trim, x + s * 0.3825, windowY, frameZ, 0.065, 0.73, 0.16);
      box(m.trim, x, windowY + s * 0.3325, frameZ, 0.7, 0.065, 0.16);
    }
    box(m.trim, x, windowY, rear - 0.143, 0.035, 0.6, 0.024);
    for (const s of [-1, 1]) box(m.trim, x + s * 0.18375, windowY - 0.0475, rear - 0.143, 0.3325, 0.035, 0.024);
    box(m.trim, x, windowY - 0.37, rear - 0.13, 0.92, 0.07, 0.19);
    // Curtains and a book on the room side, visible through the open front.
    for (const s of [-1, 1]) box(m.accent, x + s * 0.278, windowY, rear + 0.204, 0.1, 0.57, 0.035);
    box(m.brass, x, windowY + 0.285, rear + 0.204, 0.83, 0.025, 0.055);
    box(m.wood, x, windowY - 0.335, rear + 0.225, 0.77, 0.04, 0.14);
    box(m.peach, x + 0.15, windowY - 0.245, rear + 0.225, 0.16, 0.14, 0.055);
  }

  if (nurse) {
    box(m.roof, cx, 2.4, -1.653, 4.98, 0.16, 2.784);
    for (let x = -1.7; x < 2.5; x += 0.7) box(m.seam, x, 2.485, -1.653, 0.018, 0.01, 2.70);
  } else {
    hipRoof(m.roof);
    box(m.roof, 0, 2.62, -2.245, 5.78, 0.12, 0.1);
    box(m.roof, 0, 2.62, -0.229, 5.78, 0.12, 0.1);
    for (const x of [-2.89, 2.89]) box(m.roof, x, 2.62, -1.237, 0.1, 0.12, 2.016);
    box(m.inside, 0, 2.59, -1.237, 5.42, 0.06, 1.86);
    const angle = Math.atan2(0.45, 1.008), seamLength = Math.hypot(0.81, 0.81 * 0.45 / 1.008);
    for (const x of [-1.28, -0.64, 0, 0.64, 1.28]) for (const side of [-1, 1]) {
      const y = 3.07 - 0.525 * 0.45 / 1.008 + 0.006 * Math.cos(angle);
      const z = -1.237 + side * (0.525 + 0.006 * Math.sin(angle));
      const p = box(m.seam, x, y, z, 0.013, 0.012, seamLength);
      transform(p, { rotX: side * angle * 180 / Math.PI, about: [x, y, z] });
    }
  }

  // A small sign is fixed directly to the existing front edge of the rear roof.
  const roofFront = nurse ? -0.261 : -0.179;
  const signY = nurse ? 2.255 : 2.48;
  box(m.dark, cx + 0.12, signY, roofFront + 0.035, 2.96, 0.39, 0.08);
  atlas(m.signs, cx + 0.12, signY, roofFront + 0.079, 2.84, 0.355, nurse ? 'nurse' : 'shelter');
  const ceiling = nurse ? wallTop : wallTop - 0.06;
  box(m.dark, cx, ceiling - 0.035, -1.32, 0.68, 0.07, 0.22);
  box(m.white, cx, ceiling - 0.076, -1.32, 0.59, 0.012, 0.17);

  function plant(x, z, scale = 1, base = 0.13) {
    cylinder(m.peach, x, base + 0.14 * scale, z, 0.14 * scale, 0.28 * scale, lowCylinder);
    cylinder(m.stone, x, base + 0.275 * scale, z, 0.15 * scale, 0.04 * scale, lowCylinder);
    box(m.wood, x, base + 0.44 * scale, z, 0.025 * scale, 0.35 * scale, 0.025 * scale);
    for (const [dx, dy, dz] of [[-0.09, 0.4, 0], [0.08, 0.52, -0.02], [0, 0.64, 0.04]]) {
      const p = box(m.leaf, x + dx * scale, base + dy * scale, z + dz * scale, 0.20 * scale, 0.13 * scale, 0.11 * scale);
      transform(p, { rotZ: dx < 0 ? -25 : 24, about: [x + dx * scale, base + dy * scale, z + dz * scale] });
    }
  }

  function entry() {
    const x = row.entrance.x, edge = row.d / 2, z = edge - 0.30;
    // The catalog's navigation point is 0.075 m outside its own size. The
    // threshold remains within the exact footprint and faces that point (+z).
    box(m.stone, x, 0.0225, edge - 0.275, 1.5, 0.045, 0.55);
    box(m.stone, x, 0.075, z, 1.13, 0.06, 0.25);
    for (const s of [-1, 1]) box(m.trim, x + s * 0.465, 0.84, z - 0.058, 0.08, 1.56, 0.1);
    box(m.trim, x, 1.62, z - 0.058, 1.01, 0.08, 0.1);
    box(m.door, x, 0.84, z, 0.85, 1.44, 0.06);
    box(m.glass, x, 1.055, z + 0.035, 0.66, 0.86, 0.018);
    for (const dx of [-0.255, 0, 0.255]) box(m.brass, x + dx, 0.84, z + 0.049, 0.018, 1.3, 0.012);
    box(m.brass, x + 0.2465, 0.78, z + 0.085, 0.035, 0.25, 0.035);
    box(m.roof, x, 1.75, edge - 0.25, 1.35, 0.1, 0.5);
    for (const dx of [-0.48, -0.24, 0, 0.24, 0.48]) {
      box(m.trim, x + dx, 1.804, edge - 0.25, 0.12, 0.008, 0.43);
    }
    box(m.trim, x, 1.69, edge - 0.22, 1.22, 0.018, 0.38);
    for (const dx of [-0.49, 0.49]) box(m.dark, x + dx, 1.585, z - 0.02, 0.06, 0.22, 0.09);
    box(m.dark, x + 0.64, 1.42, z - 0.09, 0.22, 0.15, 0.13);
    box(m.dark, x + 0.57, 1.42, z - 0.09, 0.18, 0.06, 0.10);
    box(m.brass, x + 0.64, 1.41, z - 0.016, 0.15, 0.085, 0.028);
    box(m.dark, x - 0.57, 1.38, z - 0.025, 0.22, 0.19, 0.06);
    atlas(m.signs, x - 0.57, 1.38, z + 0.009, 0.205, 0.17, nurse ? 4 : 3);
    atlas(m.signs, x, 1.02, z + 0.049, 0.28, 0.132, 2);
  }
  entry();

  if (nurse) {
    // The original left care/dispatch desk, divider panels and instrument.
    box(m.accent, -1.6337, 0.093, 0.0725, 2.79, 0.186, 2.17);
    box(m.floor, -1.6337, 0.19, 0.0725, 2.68, 0.008, 2.06, { uv: 1 });
    roundedBox(m.wood, -1.6337, 1.18575, 0.0725, 1.395, 0.1395, 1.054, 0.035, cheapRound);
    for (const x of [-2.1917, -1.0757]) box(m.roof, x, 0.655, 0.0725, 0.1085, 0.922, 0.837);
    for (const x of [-2.7187, -0.5487]) {
      box(m.trim, x, 0.651, 0.0725, 0.279, 0.93, 1.705);
      box(m.accent, x, 1.125, 0.0725, 0.30, 0.018, 1.73);
    }
    box(m.dark, -2.1762, 1.581, 0.0725, 0.465, 0.62, 0.465);
    box(m.dark, -2.1762, 1.26325, 0.0725, 0.36, 0.02, 0.36);
    box(m.glass, -2.1762, 1.61, 0.311, 0.36, 0.34, 0.012);
    atlas(m.signs, -2.1762, 1.61, 0.32, 0.30, 0.14, 1);
    cylinder(m.brass, -1.1687, 1.395, 0.0725, 0.31, 0.248, { ...lowCylinder, seg: 12 });
    cylinder(m.brass, -1.1687, 1.2635, 0.0725, 0.24, 0.017, { ...lowCylinder, seg: 12 });
    cylinder(m.white, -1.1687, 1.525, 0.0725, 0.24, 0.012, { ...lowCylinder, seg: 12 });
    box(m.white, -1.65, 1.267, 0.32, 0.28, 0.023, 0.31);
    box(m.mint, -1.65, 1.285, 0.32, 0.22, 0.012, 0.15);
    for (const x of [-1.7837, -1.4837]) for (const z of [0.64, 0.94]) {
      box(m.dark, x, 0.352, z, 0.045, 0.316, 0.045);
    }
    roundedBox(m.mint, -1.6337, 0.545, 0.78, 0.42, 0.07, 0.42, 0.018, cheapRound);
    for (const x of [-1.7837, -1.4837]) box(m.dark, x, 0.70, 0.98, 0.035, 0.25, 0.04);
    roundedBox(m.mint, -1.6337, 0.82, 1.00, 0.42, 0.40, 0.04, 0.015, cheapRound);
    // Shelving remains the full original height: the top boxes set catalog h.
    box(m.stone, 1.7887, 0.11625, -0.0205, 2.48, 0.2325, 0.93);
    box(m.stone, 1.7887, 0.19375, 0.987, 2.48, 0.3875, 1.085);
    for (const x of [0.7037, 2.8737]) box(m.roof, x, 1.395, -0.0205, 0.1085, 2.325, 0.93);
    for (const y of [0.28675, 1.21675, 2.14675]) {
      box(m.trim, 1.7887, y, -0.0205, 2.17, 0.1085, 0.93);
      box(m.wood, 1.7887, y + 0.062, -0.0205, 2.16, 0.0155, 0.92);
    }
    for (let level = 0; level < 3; level++) for (let col = 0; col < 3; col++) {
      const x = 1.1811 + col * 0.6076, y = 0.62 + level * 0.93;
      box(m.brass, x, y, -0.0205, 0.5425, 0.527, 0.651);
      box(m.stone, x, y + 0.2575, -0.0205, 0.55, 0.01, 0.66);
      box(m.white, x, y, 0.308, 0.10, 0.50, 0.012);
      atlas(m.signs, x + 0.055, y + 0.03, 0.317, 0.29, 0.136, 5);
    }
    roundedBox(m.roof, 1.7887, 0.50375, 1.452, 1.705, 0.2325, 0.62, 0.04, cheapRound);
    box(m.metal, 1.7887, 0.627, 1.452, 1.50, 0.014, 0.48);
    for (const x of [1.24, 2.34]) box(m.brass, x, 0.73, 1.452, 0.1, 0.22, 0.09);
    box(m.brass, 1.7887, 0.84, 1.452, 1.2, 0.045, 0.08);
    atlas(m.signs, 1.7887, 0.49, 1.769, 0.7, 0.17, 5);
    plant(0.10, 2.18, 0.9);
    plant(-1.64, -1.4, 0.8);
    // A compact timber waiting bench fits beside the left entrance wall.
    for (const x of [-2.70, -2.31]) for (const z of [1.57, 2.29]) {
      box(m.dark, x, 0.22, z, 0.055, 0.44, 0.055);
    }
    for (const x of [-2.68, -2.51, -2.34]) box(m.wood, x, 0.47, 1.93, 0.15, 0.06, 0.95);
    for (const z of [1.57, 2.29]) box(m.dark, -2.31, 0.62, z, 0.055, 0.36, 0.055);
    for (const y of [0.67, 0.81]) box(m.wood, -2.31, y, 1.93, 0.055, 0.10, 0.95);
  } else {
    // Original consultation table, upright display and two large lounge chairs.
    roundedBox(m.wood, 0, 1.18575, 0.989, 1.705, 0.1395, 1.054, 0.035, cheapRound);
    for (const x of [-0.682, 0.682]) box(m.roof, x, 0.623, 0.989, 0.1085, 0.986, 0.837);
    box(m.dark, 0, 1.61975, 0.71, 1.1625, 0.6975, 0.124);
    box(m.glass, 0, 1.581, 0.803, 0.93, 0.465, 0.0387);
    atlas(m.signs, 0, 1.59, 0.827, 0.84, 0.394, 7);
    box(m.dark, 0, 1.262, 0.71, 0.14, 0.04, 0.10);
    for (const x of [-1.55, 1.55]) {
      roundedBox(m.accent, x, 0.7905, 1.919, 0.93, 0.186, 0.93, 0.045, cheapRound);
      roundedBox(m.trim, x, 1.4105, 1.516, 0.93, 1.085, 0.155, 0.035, cheapRound);
      box(m.accent, x, 1.43, 1.603, 0.80, 0.86, 0.035);
      for (const dx of [-0.372, 0.372]) box(m.roof, x + dx, 0.41375, 1.919, 0.0697, 0.5675, 0.775);
      roundedBox(m.peach, x + 0.18, 1.02, 1.68, 0.32, 0.28, 0.15, 0.025, cheapRound);
    }
    // The rear green bench remains, now with feet and a timber backrest.
    box(m.accent, 0, 0.34875, -0.561, 3.1, 0.3875, 0.62);
    for (const x of [-1.30, 1.30]) box(m.wood, x, 0.15, -0.561, 0.12, 0.04, 0.47);
    box(m.wood, 0, 0.72, -0.81, 3.0, 0.32, 0.055);
    for (const x of [-1.32, 1.32]) box(m.wood, x, 0.62, -0.81, 0.06, 0.28, 0.08);
    box(m.white, 0.39, 1.276, 1.16, 0.22, 0.04, 0.15);
    box(m.peach, 0.39, 1.301, 1.16, 0.09, 0.012, 0.04);
    plant(2.30, 1.72, 1.0);
    plant(-2.20, -1.3, 0.85);
  }

  // A wall-mounted notice, shelf and sanitiser provide small readable room life.
  const noticeX = right - 0.187;
  box(m.dark, noticeX, 1.64, 0.85, 0.028, 0.47, 0.66);
  atlas(m.signs, noticeX - 0.018, 1.64, 0.85, 0.61, 0.42, 2, '-x');
  box(m.wood, noticeX - 0.08, 1.10, 1.15, 0.19, 0.06, 0.35);
  box(m.mint, noticeX - 0.08, 1.225, 1.15, 0.10, 0.19, 0.11);
  box(m.white, noticeX - 0.08, 1.33, 1.15, 0.04, 0.035, 0.08);

  // Street-facing plaques are mounted onto the existing side wall.
  if (nurse) {
    box(m.trim, right + 0.020, 1.68, 1.72, 0.04, 0.52, 0.52);
    box(m.rose, right + 0.047, 1.68, 1.72, 0.018, 0.33, 0.11);
    // Split the crossbar at the upright, avoiding coplanar overlapping faces.
    for (const side of [-1, 1]) box(m.rose, right + 0.047, 1.68, 1.72 + side * 0.11, 0.018, 0.11, 0.11);
  } else {
    box(m.dark, right + 0.020, 1.57, 1.42, 0.04, 0.34, 0.62);
    atlas(m.signs, right + 0.044, 1.57, 1.42, 0.58, 0.28, 3, '+x');
  }

  // AC unit, brackets and drain line all touch the right wall. Keep within w.
  const acDepth = nurse ? 0.30 : 0.10;
  const acX = right + acDepth / 2 + 0.006, acZ = nurse ? -1.65 : -1.22;
  box(m.metal, acX, 0.91, acZ, acDepth, 0.52, 0.72);
  box(m.trim, right + 0.005, 0.91, acZ, 0.025, 0.40, 0.60);
  for (const z of [acZ - 0.23, acZ + 0.23]) box(m.dark, right + acDepth / 2, 0.625, z, acDepth + 0.015, 0.05, 0.055);
  cylinder(m.charcoal, acX + acDepth / 2 + 0.005, 0.92, acZ, 0.188, 0.015, { ...lowCylinder, axis: 'x', seg: 12 });
  for (const dz of [-0.12, -0.04, 0.04, 0.12]) box(m.metal, acX + acDepth / 2 + 0.018, 0.92, acZ + dz, 0.013, 0.34, 0.014);
  cylinder(m.trim, right + 0.025, 0.365, acZ - 0.30, 0.015, 0.52, lowCylinder);

  // Narrow roof gutters and downpipes; none project past the catalog bounds.
  const pipeX = left - 0.045;
  box(m.seam, pipeX, wallTop - 0.03, (rear + roofFront) / 2, 0.07, 0.09, roofFront - rear);
  cylinder(m.seam, pipeX, wallTop / 2, rear + 0.30, 0.035, wallTop - 0.10, lowCylinder);
  for (const y of [0.45, 1.25, 2.12]) box(m.dark, left - 0.015, y, rear + 0.30, 0.10, 0.035, 0.09);
  const ventY = nurse ? 2.48 : 2.845;
  cylinder(m.metal, nurse ? -0.55 : 2.10, ventY + 0.085, nurse ? -2.20 : -1.237, 0.10, 0.17, lowCylinder);
  box(m.seam, nurse ? -0.55 : 2.10, ventY + 0.18, nurse ? -2.20 : -1.237, 0.27, 0.03, 0.27);

  // Compact waste bin by the cut edge; no surrounding pavement or plaza.
  const binX = nurse ? 2.75 : 2.33, binZ = nurse ? 0.90 : 1.03;
  const binBase = nurse ? 0.3875 : 0.13;
  roundedBox(m.mint, binX, binBase + 0.25, binZ, 0.30, 0.50, 0.30, 0.025, cheapRound);
  box(m.dark, binX, binBase + 0.51, binZ, 0.32, 0.035, 0.32);
  box(m.charcoal, binX, binBase + 0.532, binZ, 0.18, 0.012, 0.12);
  atlas(m.signs, binX, binBase + 0.28, binZ + 0.156, 0.24, 0.112, 6);

  return { materials, textures, bake: { strength: 0.15 } };
}
