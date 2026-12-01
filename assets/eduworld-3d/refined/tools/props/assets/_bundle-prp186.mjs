// Accessibility and care mobility props: three four-wheel mobility scooters and three manual wheelchairs.
// Each swatch below was independently read from its own original material's COLOR_0 accessor.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, fabricTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { rod, wheelLoop, tyre, fitExact, pointCount } from './_bundle-prp186-geometry.mjs';

const SCOOTER = {
  'v96-fourwheel-mobility-scooter-001-v1': { paint: [0.4507857859, 0.5972017646, 0.6444796920], kind: 'basic' },
  'v96-fourwheel-mobility-scooter-002-v1': { paint: [0.5457244515, 0.6172065735, 0.3967552185], kind: 'reinforced' },
  'v96-fourwheel-mobility-scooter-003-v1': { paint: [0.6866853237, 0.5028864741, 0.5775804520], kind: 'canopy' },
};
const CHAIR = {
  'v96-manual-wheelchair-001-v1': { paint: [0.4507857859, 0.5972017646, 0.6444796920], kind: 'basic' },
  'v96-manual-wheelchair-002-v1': { paint: [0.5457244515, 0.6172065735, 0.3967552185], kind: 'tall' },
  'v96-manual-wheelchair-003-v1': { paint: [0.6866853237, 0.5028864741, 0.5775804520], kind: 'transport' },
};

// The three source GLBs use these neutral swatches repeatedly. Keep them separate so a source ivory
// fitting never becomes painted and a source dark rubber never becomes steel.
const SOURCE = {
  dark: [0.1247718185, 0.1651321948, 0.1946178377],
  frame: [0.1169706658, 0.1844749898, 0.2269658744],
  steel: [0.3324515224, 0.4072402119, 0.4396571815],
  ivory: [0.8549926281, 0.8069522381, 0.6866853237],
  wood: [0.6038273573, 0.4507857859, 0.2874408364],
  tyre: [0.0395462364, 0.0544802771, 0.0684781671],
  wheelSteel: [0.3324515224, 0.4072402119, 0.4735314846],
};
const M = { paint: 0, dark: 1, frame: 2, steel: 3, ivory: 4, wood: 5, label: 6, tyre: 7, wheelSteel: 8, seam: 9, fabric: 10, navyFabric: 11, tread: 12 };
const rb = (m, x, y, z, w, h, d, r = 0.008, opts = {}) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.34, uv: 0.45, ...opts });
const bx = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.5 });
const cy = (m, x, y, z, radius, length, axis = 'y', opts = {}) => cylinder(m, x, y, z, radius, length, { axis, seg: 10, bevel: 0.003, res: 0.16, ...opts });
const rgba = (c) => [...c, 1];

function sticker(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (p.uvs[i] + col) / 2;
    p.uvs[i + 1] = (p.uvs[i + 1] + row) / 2;
  }
  return p;
}

function scooterWheel(y, z, side) {
  tyre(M.dark, [side * 0.345, y, z], y, 0.16, 0.13, 16);
  cy(M.ivory, side * 0.418, y, z, 0.096, 0.018, 'x', { seg: 12, bevel: 0.002 });
  cy(M.steel, side * 0.432, y, z, 0.036, 0.018, 'x', { seg: 8, bevel: 0.002 });
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    rod(M.frame, [side * 0.436, y + Math.cos(a) * 0.041, z + Math.sin(a) * 0.041],
      [side * 0.436, y + Math.cos(a) * 0.073, z + Math.sin(a) * 0.073], 0.009, 4);
  }
}

function scooter(row, look) {
  const { h: H } = row, offset = look.kind === 'reinforced' ? 0.0583 : 0, z = (v) => v + offset;
  const Y = 0.15599;
  // Source deck: 63 cm wide, 14 cm thick, from y=.20599. Only a thin chassis seam shows below it.
  rb(M.frame, 0, 0.20399, offset, 0.51, 0.020, 0.94, 0.006, { res: 0.5 });
  rb(M.paint, 0, 0.27599, offset, 0.63, 0.14, 0.96, 0.018, { res: 0.36, seg: 2 });
  for (const wheelZ of [-0.3584, 0.3584]) {
    rod(M.frame, [-0.35, Y, z(wheelZ)], [0.35, Y, z(wheelZ)], 0.022, 8);
    for (const side of [-1, 1]) scooterWheel(Y, z(wheelZ), side);
  }

  // Driver faces -z in these originals: seat/back at +z, silver steering column at -z.
  cy(M.steel, 0, 0.357, z(0.22), 0.09, 0.030, 'y', { seg: 10, bevel: 0.002 });
  rb(M.paint, 0, 0.48599, z(0.22), 0.48, 0.25, 0.40, 0.014, { res: 0.28 });
  rb(M.navyFabric, 0, 0.65599, z(0.27), 0.48, 0.09, 0.42, 0.019, { res: 0.25, seg: 2 });
  const backTop = look.kind === 'canopy' ? 1.046 : H;
  rb(M.navyFabric, 0, (0.64599 + backTop) / 2, z(0.45), 0.48, backTop - 0.64599, 0.07, 0.017, { res: 0.25, seg: 2 });
  for (const side of [-1, 1]) {
    rod(M.frame, [side * 0.217, 0.686, z(0.088)], [side * 0.217, 0.686, z(0.411)], 0.0035, 4);
    rod(M.frame, [side * 0.217, 0.69, z(0.412)], [side * 0.217, backTop - 0.026, z(0.412)], 0.0035, 4);
    cy(M.steel, side * 0.244, 0.435, z(0.335), 0.009, 0.005, 'x', { seg: 6, bevel: 0 });
  }
  rod(M.frame, [-0.216, backTop - 0.027, z(0.412)], [0.216, backTop - 0.027, z(0.412)], 0.0035, 4);
  sticker(1, 0, 0.789, z(0.486), 0.145, 0.048, '+z');
  sticker(2, 0.242, 0.484, z(0.22), 0.14, 0.050, '+x');
  // Small battery service hatch retains the body's colour.
  rb(M.paint, 0, 0.479, z(0.423), 0.36, 0.17, 0.009, 0.006);
  rb(M.steel, 0, 0.542, z(0.43), 0.082, 0.012, 0.010, 0.004);

  rod(M.steel, [0, 0.31, z(-0.38)], [0, 0.896, z(-0.43)], 0.040, 10);
  rod(M.frame, [-0.24, 0.89599, z(-0.43)], [0.24, 0.89599, z(-0.43)], 0.023, 10);
  rb(M.steel, 0, 0.873, z(-0.423), 0.12, 0.025, 0.08, 0.008);
  sticker(0, 0, 0.887, z(-0.408), 0.095, 0.054, 'up');
  // Two tactile controls and a brake cable make the tiller read as a usable mobility aid.
  for (const side of [-1, 1]) {
    cy(M.ivory, side * 0.165, 0.914, z(-0.43), 0.014, 0.014, 'x', { seg: 8, bevel: 0.002 });
    cy(M.frame, side * 0.19, 0.904, z(-0.431), 0.009, 0.012, 'x', { seg: 6, bevel: 0 });
  }
  rod(M.frame, [0.19, 0.89, z(-0.43)], [0.19, 0.63, z(-0.40)], 0.004, 4);
  for (const side of [-1, 1]) {
    rod(M.steel, [side * 0.105, 0.871, z(-0.405)], [side * 0.205, 0.871, z(-0.405)], 0.007, 6);
    // Moulded non-slip ribs are body-coloured, so the deck stays visibly pastel.
    for (let i = 0; i < 3; i++) bx(M.paint, side * 0.19, 0.348, z(-0.12 + i * 0.036), 0.12, 0.004, 0.008);
  }
  const cases = look.kind === 'canopy' ? [0.18, 0.02, -0.14] : look.kind === 'reinforced' ? [0.18, 0.02] : [0.18];
  for (const x of cases) {
    rb(M.ivory, x, 0.39599, z(-0.41), 0.12, 0.12, 0.10, 0.007);
    rb(M.ivory, x, 0.45199, z(-0.41), 0.124, 0.012, 0.104, 0.003);
    rod(M.steel, [x - 0.022, 0.463, z(-0.41)], [x + 0.022, 0.463, z(-0.41)], 0.004, 4);
    bx(M.steel, x, 0.435, z(-0.465), 0.016, 0.022, 0.005);
    sticker(2, x, 0.393, z(-0.461), 0.082, 0.037, '-z');
  }

  if (look.kind === 'canopy') {
    rb(M.paint, 0, H - 0.02, 0, 0.65, 0.04, 0.90, 0.010, { res: 0.38, seg: 2 });
    for (const side of [-1, 1]) for (const postZ of [-0.35, 0.39]) {
      rod(M.steel, [side * 0.28, 0.316, postZ], [side * 0.28, H - 0.04, postZ], 0.014, 8);
      cy(M.steel, side * 0.28, 0.36, postZ, 0.021, 0.025, 'y', { seg: 6, bevel: 0 });
    }
    sticker(3, 0, H - 0.019, 0.451, 0.22, 0.025, '+z');
  }
  if (look.kind === 'reinforced') {
    // Open green basket: the source wood is its floor; ivory strips stay on its forward face.
    rod(M.steel, [0, 0.54, z(-0.29)], [0, 0.64, z(-0.41)], 0.022, 8);
    rb(M.wood, 0, 0.66099, z(-0.50), 0.33, 0.05, 0.25, 0.006);
    for (const side of [-1, 1]) rb(M.paint, side * 0.156, 0.73599, z(-0.50), 0.018, 0.20, 0.25, 0.005);
    for (const face of [-1, 1]) rb(M.paint, 0, 0.73599, z(-0.50 + face * 0.116), 0.33, 0.20, 0.018, 0.005);
    for (const x of [0, 0.099]) rb(M.ivory, x, 0.73599, -row.d / 2 + 0.006, 0.030, 0.16, 0.012, 0.003);
    sticker(3, 0.075, 0.737, z(-0.374), 0.12, 0.045, '+z');
  }
}

function chairWheel(wheelZ, side) {
  const centre = [side * 0.32, 0.2894, wheelZ];
  wheelLoop(M.tyre, centre, 0.266, 0.0234, 32, 6, 1);
  wheelLoop(M.wheelSteel, [side * 0.352, 0.2894, wheelZ], 0.241, 0.007, 28, 6, 1);
  cy(M.wheelSteel, side * 0.32, 0.2894, wheelZ, 0.045, 0.10, 'x', { seg: 10, bevel: 0.003 });
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    rod(M.wheelSteel, [side * 0.32, 0.2894, wheelZ], [side * 0.32, 0.2894 + Math.cos(a) * 0.264, wheelZ + Math.sin(a) * 0.264], 0.004, 4, false);
  }
  cy(M.steel, side * 0.367, 0.2894, wheelZ, 0.018, 0.006, 'x', { seg: 6, bevel: 0 });
}

function smallCaster(x, z, rear = false) {
  const side = Math.sign(x), y = rear ? 0.0594 : 0.0894, r = rear ? 0.060 : 0.090;
  tyre(M.dark, [x, y, z], y - 0.001, r, 0.13, 12);
  cy(M.ivory, x + side * 0.073, y, z, r * 0.6, 0.018, 'x', { seg: 10, bevel: 0.002 });
  cy(M.steel, x + side * 0.087, y, z, r * 0.22, 0.018, 'x', { seg: 6, bevel: 0 });
  rod(M.steel, [x, y, z], [x, rear ? 0.32 : 0.37, z + (rear ? -0.22 : 0.055)], 0.012, 6);
}

function wheelchair(row, look) {
  const { d: D, h: H } = row, transport = look.kind === 'transport', shift = transport ? -0.0453 : 0;
  const z = (v) => v + shift, wheelZ = z(0.2003), seatW = transport ? 0.54 : look.kind === 'tall' ? 0.515 : 0.49;
  for (const side of [-1, 1]) chairWheel(wheelZ, side);
  const panelBottom = 0.4594, panelTop = transport ? 0.8194 : look.kind === 'tall' ? 1.0594 : 0.9594;
  // Full, uninterrupted source-coloured cushions, including the lower pink transport back.
  rb(M.fabric, 0, 0.4594, z(0.0403), seatW, 0.10, 0.51, 0.016, { seg: 2, res: 0.26 });
  rb(M.fabric, 0, (panelBottom + panelTop) / 2, z(0.2803), seatW, panelTop - panelBottom, 0.065, 0.015, { seg: 2, res: 0.26 });
  // Fitted-cover piping follows the edges; it never replaces the coloured panels.
  for (const face of [-1, 1]) {
    for (const side of [-1, 1]) rod(M.paint, [side * (seatW / 2 - 0.022), 0.49, z(0.2803) + face * 0.033],
      [side * (seatW / 2 - 0.022), panelTop - 0.023, z(0.2803) + face * 0.033], 0.0025, 4);
    rod(M.paint, [-seatW / 2 + 0.023, panelTop - 0.022, z(0.2803) + face * 0.033],
      [seatW / 2 - 0.023, panelTop - 0.022, z(0.2803) + face * 0.033], 0.0025, 4);
  }
  rod(M.paint, [-seatW / 2 + 0.018, 0.488, z(-0.215)], [seatW / 2 - 0.018, 0.488, z(-0.215)], 0.003, 4);
  rb(M.fabric, 0, 0.595, z(0.316), seatW * 0.63, 0.112, 0.008, 0.007);
  sticker(0, 0, 0.594, z(0.321), 0.145, 0.047, '+z');

  // Short source handles stay at x=+/-.23, even on the headrest variant.
  for (const side of [-1, 1]) {
    rod(M.steel, [side * 0.23, 0.4294, z(0.2803)], [side * 0.23, 0.9494, z(0.2803)], 0.018, 8);
    rod(M.frame, [side * 0.23, 0.9494, z(0.2803)], [side * 0.23, 0.9294, z(0.4403)], 0.018, 8);
    rod(M.steel, [side * 0.22, 0.4294, z(-0.1397)], [side * 0.22, 0.6494, z(-0.1397)], 0.017, 8);
    rod(M.steel, [side * 0.22, 0.6494, z(-0.1797)], [side * 0.22, 0.6494, z(0.1903)], 0.023, 10);
    cy(M.steel, side * 0.242, 0.617, z(-0.14), 0.010, 0.008, 'x', { seg: 6, bevel: 0 });
    rod(M.steel, [side * 0.20, 0.4194, z(-0.1597)], [side * 0.20, 0.1794, z(-0.3597)], 0.018, 8);
    rb(M.steel, side * 0.15, 0.1794, -D / 2 + 0.11, 0.24, 0.035, 0.22, 0.008);
    smallCaster(side * 0.24, z(-0.2597));
    // Wheel lock, folding hinge and small parking lever.
    rb(M.steel, side * 0.279, 0.434, z(-0.005), 0.022, 0.026, 0.065, 0.005);
    rod(M.frame, [side * 0.279, 0.441, z(-0.008)], [side * 0.279, 0.491, z(-0.055)], 0.006, 6);
    cy(M.steel, side * 0.252, 0.397, z(0.07), 0.017, 0.015, 'x', { seg: 6, bevel: 0 });
    cy(M.ivory, side * 0.252, 0.456, z(-0.14), 0.008, 0.006, 'x', { seg: 6, bevel: 0 });
  }
  rod(M.steel, [-0.22, 0.39, z(-0.11)], [0.22, 0.28, z(0.16)], 0.012, 6);
  rod(M.steel, [0.22, 0.39, z(-0.11)], [-0.22, 0.28, z(0.16)], 0.012, 6);
  if (look.kind === 'tall') {
    for (const side of [-1, 1]) rod(M.steel, [side * 0.10, 0.9994, z(0.2803)], [side * 0.10, H - 0.07, z(0.2803)], 0.014, 8);
    rb(M.fabric, 0, H - 0.08, z(0.2803), 0.29, 0.16, 0.08, 0.018, { seg: 2 });
    sticker(2, 0, H - 0.08, z(0.322), 0.12, 0.040, '+z');
  }
  if (transport) {
    for (const side of [-1, 1]) smallCaster(side * 0.19, D / 2 - 0.06, true);
  }
}

function textureAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f7f0df"/>
    <g font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="#304956">
      <rect x="5" y="5" width="246" height="118" rx="14" fill="#f7f0df" stroke="#91a7aa" stroke-width="5"/>
      <text x="128" y="58" font-size="32">이동 보조</text><text x="128" y="94" font-size="20">안전 운행</text>
      <rect x="261" y="5" width="246" height="118" rx="14" fill="#f7f0df" stroke="#91a7aa" stroke-width="5"/>
      <text x="384" y="58" font-size="32">천천히</text><text x="384" y="94" font-size="20">함께 이동</text>
      <rect x="5" y="133" width="246" height="118" rx="14" fill="#f7f0df" stroke="#91a7aa" stroke-width="5"/>
      <text x="128" y="186" font-size="32">정기 점검</text><text x="128" y="222" font-size="20">브레이크 확인</text>
      <rect x="261" y="133" width="246" height="118" rx="14" fill="#f7f0df" stroke="#91a7aa" stroke-width="5"/>
      <text x="384" y="186" font-size="32">접근성</text><text x="384" y="222" font-size="20">모두의 길</text>
    </g>
  </svg>`, 256, 128);
}

export default async function make(row) {
  const look = SCOOTER[row.short] || CHAIR[row.short];
  if (!look) throw new Error(`Unknown PRP186 model ${row.short}`);
  if (SCOOTER[row.short]) scooter(row, look); else wheelchair(row, look);
  fitExact(row);
  const points = pointCount();
  if (points > 6000) throw new Error(`${row.short}: ${points} position points exceeds 6000`);

  const labels = await textureAtlas();
  const textures = [
    await paintTexture(PALETTE.white, { seed: 186, size: 128, chips: 1 }),
    await metalTexture(PALETTE.white, { seed: 187, size: 128 }),
    await woodTexture({ base: PALETTE.white, grain: 0.028 }, { seed: 188, size: 128, marks: false }),
    labels,
    await fabricTexture(PALETTE.white, { seed: 189, size: 128 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><rect width="128" height="64" fill="#f6f6f2"/><path d="M-16 0L0 32L-16 64M16 0L32 32L16 64M48 0L64 32L48 64M80 0L96 32L80 64M112 0L128 32L112 64" fill="none" stroke="#c6c6c2" stroke-width="3"/></svg>`, 128, 64),
  ];
  const paint = rgba(look.paint);
  return {
    materials: [
      { name: 'Original pastel body panels', color: paint, texture: 0 },
      { name: 'Original dark scooter and caster rubber', color: rgba(SOURCE.dark), texture: 5 },
      { name: 'Original blue-black tiller and fittings', color: rgba(SOURCE.frame), texture: 0 },
      { name: 'Original muted steel fittings and wheelchair frame', color: rgba(SOURCE.steel), texture: 1 },
      { name: 'Original warm ivory wheel hubs and equipment', color: rgba(SOURCE.ivory), texture: 0 },
      { name: 'Original warm tan wood insert', color: rgba(SOURCE.wood), texture: 2 },
      { name: 'Korean accessibility and service labels', texture: 3 },
      { name: 'Original near-black wheelchair tyres', color: rgba(SOURCE.tyre), texture: 0 },
      { name: 'Original pale wheel steel and spokes', color: rgba(SOURCE.wheelSteel), texture: 1 },
      { name: 'Fine source-colour seams', color: rgba(SOURCE.frame), texture: 0 },
      { name: 'Original pastel solid wheelchair upholstery', color: paint, texture: 4 },
      { name: 'Original navy scooter upholstery', color: rgba(SOURCE.frame), texture: 4 },
      { name: 'Original scooter tyre shoulders', color: rgba(SOURCE.dark), texture: 0 },
    ],
    textures,
    bake: { rays: 36, far: 0.10, strength: 0.16 },
  };
}
