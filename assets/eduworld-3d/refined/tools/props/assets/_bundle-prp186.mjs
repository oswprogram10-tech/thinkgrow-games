// Accessibility and care mobility props: three four-wheel mobility scooters and three manual wheelchairs.
// Source vertex colours were sampled from each original GLB and remain on their original semantic parts.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { rod, wheelLoop, fitExact, pointCount } from './_bundle-prp186-geometry.mjs';

const rgb = (r, g, b) => [r, g, b, 1];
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
  tyre: [0.039546, 0.054480, 0.068478],
  wheelSteel: [0.3324515224, 0.4072402119, 0.473531],
};
const M = { paint: 0, dark: 1, frame: 2, steel: 3, ivory: 4, wood: 5, label: 6, tyre: 7, wheelSteel: 8, seam: 9 };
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

function scooterWheel(W, y, z, side) {
  const tireX = side * (W / 2 - 0.055);
  cy(M.frame, tireX, y, z, 0.13, 0.11, 'x', { seg: 10, bevel: 0.006 });
  cy(M.ivory, side * (W / 2 - 0.018), y, z, 0.076, 0.024, 'x', { seg: 10, bevel: 0.003 });
  cy(M.steel, side * (W / 2 - 0.008), y, z, 0.026, 0.012, 'x', { seg: 8 });
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    rod(M.steel,
      [side * (W / 2 - 0.014), y, z],
      [side * (W / 2 - 0.014), y + Math.cos(a) * 0.058, z + Math.sin(a) * 0.058], 0.005, 4, false);
  }
}

function scooter(row, look) {
  const { w: W, d: D, h: H } = row, front = -D / 2, rear = D / 2;
  // Low dark chassis and the painted deck reproduce the original open four-wheel platform.
  rb(M.dark, 0, 0.09, 0, W - 0.07, 0.18, D - 0.10, 0.024, { res: 0.45 });
  rb(M.paint, 0, 0.285, 0, W - 0.14, 0.16, D - 0.17, 0.025, { res: 0.42 });
  rb(M.frame, 0, 0.225, front + 0.035, W - 0.11, 0.11, 0.07, 0.014, { res: 0.3 });
  rb(M.frame, 0, 0.225, rear - 0.035, W - 0.11, 0.11, 0.07, 0.014, { res: 0.3 });
  for (const side of [-1, 1]) for (const z of [front + 0.13, rear - 0.13]) scooterWheel(W, 0.13, z, side);

  // The rear seat and high back are deliberately kept at +z; the tiller remains at -z as in the source.
  const seatZ = rear - 0.27, backZ = rear - 0.115;
  rb(M.paint, 0, 0.465, seatZ, 0.54, 0.27, 0.38, 0.028, { res: 0.3 });
  rb(M.dark, 0, 0.62, seatZ - 0.04, 0.54, 0.075, 0.31, 0.018, { res: 0.26 });
  const backBottom = look.kind === 'canopy' ? 0.60 : 0.62, backTop = look.kind === 'canopy' ? 0.98 : H - 0.09;
  rb(M.frame, 0, (backBottom + backTop) / 2, backZ, 0.54, backTop - backBottom, 0.065, 0.018, { res: 0.28 });
  for (const side of [-1, 1]) {
    rod(M.frame, [side * 0.265, 0.60, seatZ - 0.09], [side * 0.265, 0.76, backZ - 0.015], 0.016, 6);
    rod(M.steel, [side * 0.265, 0.72, seatZ - 0.10], [side * 0.265, 0.72, front + 0.25], 0.013, 6);
  }

  // Steering column, console and soft-edged horizontal tiller at the driver end.
  const tillerBase = front + 0.20, tillerTop = Math.min(H - 0.10, 0.91);
  rod(M.frame, [0, 0.31, tillerBase], [0, tillerTop - 0.03, tillerBase + 0.06], 0.023, 8);
  rb(M.steel, 0, tillerTop, tillerBase + 0.06, 0.47, 0.028, 0.035, 0.012, { res: 0.2 });
  rb(M.ivory, 0, tillerTop - 0.005, tillerBase + 0.025, 0.16, 0.045, 0.075, 0.012, { res: 0.2 });
  cy(M.steel, 0, tillerTop - 0.026, tillerBase + 0.085, 0.010, 0.010, 'z', { seg: 6 });
  sticker(0, 0, tillerTop + 0.016, tillerBase + 0.025, 0.12, 0.038, 'up');
  rb(M.ivory, 0, 0.33, front + 0.145, 0.19, 0.06, 0.18, 0.010, { res: 0.25 });
  sticker(1, 0, 0.366, front + 0.145, 0.13, 0.035, 'up');

  if (look.kind === 'canopy') {
    // The tall third variant's defining part is the four-post equipment canopy.
    rb(M.paint, 0, H - 0.03, 0, W - 0.06, 0.06, D - 0.12, 0.018, { res: 0.42 });
    for (const side of [-1, 1]) for (const z of [front + 0.10, rear - 0.10]) {
      rod(M.frame, [side * (W / 2 - 0.10), 0.38, z], [side * (W / 2 - 0.10), H - 0.055, z], 0.014, 6);
      cy(M.steel, side * (W / 2 - 0.10), H - 0.06, z, 0.022, 0.018, 'y', { seg: 8 });
    }
    sticker(2, 0, H - 0.024, rear - 0.25, 0.25, 0.045, 'up');
    for (const side of [-1, 1]) rb(M.steel, side * 0.30, 0.42, front + 0.16, 0.025, 0.025, 0.28, 0.008, { res: 0.2 });
  }
  if (look.kind === 'reinforced') {
    // The green extended trim keeps its longer platform and adds the original front carry bin.
    const binZ = front + 0.235, binBottom = 0.53, binTop = 0.83, t = 0.018, bw = 0.42, bd = 0.31;
    rb(M.paint, 0, binBottom + (binTop - binBottom) / 2, binZ - bd / 2 + t / 2, bw, binTop - binBottom, t, 0.006, { res: 0.18 });
    for (const side of [-1, 1]) rb(M.paint, side * (bw / 2 - t / 2), binBottom + (binTop - binBottom) / 2, binZ, t, binTop - binBottom, bd, 0.006, { res: 0.18 });
    rb(M.paint, 0, binTop - t / 2, binZ, bw, t, bd, 0.005, { res: 0.18 });
    rb(M.wood, 0, 0.65, binZ + bd / 2 + 0.004, bw - 0.08, 0.13, 0.008, 0.003, { res: 0.14 });
    for (const side of [-1, 1]) {
      rod(M.frame, [side * 0.25, 0.31, front + 0.08], [side * 0.25, 0.86, binZ - 0.12], 0.014, 6);
      cy(M.steel, side * 0.18, binTop + 0.008, binZ, 0.010, 0.008, 'y', { seg: 6 });
    }
    sticker(3, 0, 0.78, binZ - bd / 2 - 0.001, 0.18, 0.05, '-z');
  }
  // A few functional seams, fasteners and service labels finish the platform without changing its silhouette.
  for (const side of [-1, 1]) {
    cy(M.steel, side * (W / 2 - 0.09), 0.38, seatZ - 0.15, 0.009, 0.008, 'x', { seg: 6 });
    cy(M.ivory, side * (W / 2 - 0.08), 0.23, 0, 0.011, 0.006, 'x', { seg: 6 });
  }
  sticker(1, 0, 0.376, rear - 0.005, 0.16, 0.045, '+z');
}

function chairWheel(W, wheelZ, side) {
  const x = side * (W / 2 - 0.05), centre = [x, 0.29, wheelZ];
  wheelLoop(M.tyre, centre, 0.265, 0.025, 24, 6, 0.82);
  wheelLoop(M.wheelSteel, centre, 0.185, 0.009, 20, 5, 0.72);
  cy(M.steel, side * (W / 2 - 0.009), 0.29, wheelZ, 0.036, 0.014, 'x', { seg: 8 });
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    rod(M.wheelSteel, [side * (W / 2 - 0.014), 0.29, wheelZ], [side * (W / 2 - 0.014), 0.29 + Math.cos(a) * 0.19, wheelZ + Math.sin(a) * 0.19], 0.004, 4, false);
  }
  cy(M.ivory, side * (W / 2 - 0.002), 0.29, wheelZ, 0.019, 0.012, 'x', { seg: 8 });
}

function smallCaster(x, z) {
  cy(M.tyre, x, 0.05, z, 0.05, 0.035, 'x', { seg: 8, bevel: 0.004 });
  cy(M.ivory, x + Math.sign(x) * 0.019, 0.05, z, 0.018, 0.009, 'x', { seg: 6 });
  rod(M.frame, [x, 0.09, z], [x, 0.22, z + 0.04], 0.012, 6);
}

function wheelchair(row, look) {
  const { w: W, d: D, h: H } = row, front = -D / 2, rear = D / 2;
  const wheelZ = look.kind === 'transport' ? 0.155 : 0.20;
  // The source has two large open-spoked drive wheels and small front casters.
  for (const side of [-1, 1]) chairWheel(W, wheelZ, side);
  const frameY = 0.44, seatZ = 0.11;
  rb(M.steel, 0, frameY, seatZ, 0.55, 0.08, 0.40, 0.016, { res: 0.26 });
  rb(M.paint, 0, 0.52, seatZ + 0.01, 0.55, 0.10, 0.36, 0.022, { res: 0.25 });
  rb(M.frame, 0, 0.40, rear - 0.15, 0.54, 0.08, 0.34, 0.014, { res: 0.25 });
  for (const side of [-1, 1]) {
    rod(M.frame, [side * 0.27, 0.38, front + 0.22], [side * 0.29, 0.52, rear - 0.18], 0.017, 6);
    rod(M.steel, [side * 0.30, 0.31, wheelZ], [side * 0.30, 0.56, seatZ], 0.014, 6);
    rod(M.frame, [side * 0.28, 0.63, front + 0.07], [side * 0.28, 0.63, rear - 0.12], 0.014, 6);
    rod(M.steel, [side * 0.28, 0.69, front + 0.07], [side * 0.28, 0.69, rear - 0.12], 0.018, 6);
    cy(M.ivory, side * 0.28, 0.69, rear - 0.12, 0.010, 0.009, 'x', { seg: 6 });
  }

  // Backrest sits at +z so the source's rear push handles remain on the same end.
  const panelBottom = 0.56, panelTop = look.kind === 'tall' ? H - 0.18 : H - 0.13;
  rb(M.paint, 0, (panelBottom + panelTop) / 2, rear - 0.13, 0.55, panelTop - panelBottom, 0.065, 0.018, { res: 0.28 });
  // Upholstery seams sit just proud of both faces, giving the plain source panel a believable fitted cover.
  for (const face of [-1, 1]) {
    const panelFace = rear - 0.13 + face * 0.034;
    rb(M.seam, 0, panelBottom + 0.11, panelFace, 0.36, 0.008, 0.004, 0.0015, { res: 0.12 });
    rb(M.seam, 0, panelTop - 0.09, panelFace, 0.36, 0.008, 0.004, 0.0015, { res: 0.12 });
  }
  rb(M.seam, 0, 0.575, seatZ - 0.185, 0.38, 0.008, 0.005, 0.0015, { res: 0.12 });
  if (look.kind === 'tall') {
    rb(M.paint, 0, H - 0.10, rear - 0.13, 0.30, 0.16, 0.075, 0.018, { res: 0.2 });
    sticker(2, 0, H - 0.035, rear - 0.13, 0.16, 0.04, 'up');
  }
  for (const side of [-1, 1]) {
    rod(M.frame, [side * (W / 2 - 0.018), panelTop - 0.09, rear - 0.14], [side * (W / 2 - 0.018), H - 0.035, rear - 0.14], 0.018, 6);
    rod(M.steel, [side * (W / 2 - 0.018), H - 0.035, rear - 0.14], [side * (W / 2 - 0.018), H - 0.035, rear - 0.01], 0.018, 6);
    cy(M.ivory, side * (W / 2 - 0.018), H - 0.035, rear - 0.01, 0.022, 0.018, 'y', { seg: 8 });
  }

  // Split foot plates, angled supports and a pair of swivelling front casters.
  const footZ = front + 0.16;
  for (const side of [-1, 1]) {
    rb(M.ivory, side * 0.16, 0.085, footZ, 0.22, 0.045, 0.19, 0.008, { res: 0.2 });
    rod(M.frame, [side * 0.16, 0.12, footZ - 0.07], [side * 0.20, 0.45, front + 0.28], 0.014, 6);
    rod(M.steel, [side * 0.20, 0.45, front + 0.28], [side * 0.16, 0.12, footZ + 0.07], 0.010, 6);
    smallCaster(side * 0.17, front + 0.05);
  }
  // Source-specific functional additions.
  if (look.kind === 'tall') {
    for (const side of [-1, 1]) rod(M.frame, [side * 0.23, 0.55, rear - 0.08], [side * 0.23, H - 0.19, rear - 0.08], 0.013, 6);
    rb(M.ivory, 0, 0.69, rear - 0.165, 0.14, 0.15, 0.012, 0.003, { res: 0.12 });
    sticker(3, 0, 0.69, rear - 0.173, 0.10, 0.07, '-z');
  }
  if (look.kind === 'transport') {
    // Longer transport trim: a rear cross rail and a second pair of tidy cargo tie points.
    rod(M.frame, [-0.27, 0.48, rear - 0.04], [-0.27, H - 0.05, rear - 0.04], 0.014, 6);
    rod(M.frame, [0.27, 0.48, rear - 0.04], [0.27, H - 0.05, rear - 0.04], 0.014, 6);
    rod(M.steel, [-0.29, H - 0.05, rear - 0.04], [0.29, H - 0.05, rear - 0.04], 0.015, 6);
    for (const side of [-1, 1]) for (const z of [rear - 0.10, rear - 0.02]) cy(M.ivory, side * 0.29, 0.49, z, 0.009, 0.009, 'x', { seg: 6 });
    sticker(0, 0, 0.60, rear + 0.001, 0.20, 0.05, '+z');
  }
  sticker(1, 0, 0.575, rear - 0.001, 0.18, 0.045, '+z');
  sticker(2, 0, 0.395, front + 0.001, 0.16, 0.04, '-z');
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
    await paintTexture([255, 255, 255], { seed: 186, size: 128, chips: 1, under: [246, 246, 242] }),
    await metalTexture([255, 255, 255], { seed: 187, size: 128 }),
    await woodTexture({ base: [255, 255, 255], grain: 0.028 }, { seed: 188, size: 128, marks: false }),
    labels,
  ];
  const paint = rgba(look.paint);
  return {
    materials: [
      { name: 'Original pastel body and upholstery', color: paint, texture: 0 },
      { name: 'Original dark navy body and chair frame', color: rgba(SOURCE.dark), texture: 0 },
      { name: 'Original blue-black tubes and scooter tyres', color: rgba(SOURCE.frame), texture: 1 },
      { name: 'Original muted steel fittings and wheelchair frame', color: rgba(SOURCE.steel), texture: 1 },
      { name: 'Original warm ivory details and foot plates', color: rgba(SOURCE.ivory), texture: 0 },
      { name: 'Original warm tan wood insert', color: rgba(SOURCE.wood), texture: 2 },
      { name: 'Korean accessibility and service labels', texture: 3 },
      { name: 'Original near-black wheelchair tyres', color: rgba(SOURCE.tyre), texture: 0 },
      { name: 'Original pale wheel steel and spokes', color: rgba(SOURCE.wheelSteel), texture: 1 },
      { name: 'Fine source-colour seams', color: [0.075, 0.104, 0.118, 1], texture: 0 },
    ],
    textures,
    bake: { rays: 36, far: 0.12, strength: 0.24 },
  };
}
