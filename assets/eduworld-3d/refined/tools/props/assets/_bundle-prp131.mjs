// prp131: science-room open lab benches and tool drawer cabinets. Original
// COLOR_0 values were sampled from each listed source GLB; fronts and frames
// retain their own source colors, while the cabinet sides retain the source oak.
import { roundedBox, box, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, woodTexture, labelTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'interior-200-open-lab-bench-003-v1': {
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
  },
  'interior-200-open-lab-bench-002-v1': {
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
  },
  'interior-200-tool-cabinet-001-v1': {
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    drawer: [0.47353148460388184, 0.5972017645835876, 0.637596845626831, 1],
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1], cols: 2, rows: 4,
  },
  'interior-200-tool-cabinet-003-v1': {
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    drawer: [0.672443151473999, 0.5028864741325378, 0.5711248517036438, 1],
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1], cols: 4, rows: 6,
  },
  'interior-200-tool-cabinet-002-v1': {
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    drawer: [0.533276379108429, 0.5972017645835876, 0.3915724754333496, 1],
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1], cols: 3, rows: 5,
  },
};

const white = [255, 255, 255];
const sourceSrgb = (c) => c.slice(0, 3).map((v) => Math.round((v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255));
const rgba = (c, k = 1) => c.map((v, i) => i === 3 ? v : v * k);
const finish = { seg: 1, res: 0.65, uv: 0.35 };
const tiny = { seg: 1, res: 2, uv: 0.25 };

async function neutralPaint(seed) {
  return paintTexture(white, { size: 128, seed, chips: 1, under: white });
}

async function benchGraphic(source) {
  const paper = '#' + sourceSrgb(source.ivory).map((v) => v.toString(16).padStart(2, '0')).join('');
  const ink = '#' + sourceSrgb(source.frame).map((v) => v.toString(16).padStart(2, '0')).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
    <rect width="512" height="192" rx="18" fill="${paper}" stroke="${ink}" stroke-width="7"/>
    <g fill="none" stroke="#607d83" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M54 34h34m-27 0v52L39 137q-7 15 10 15h47q17 0 10-15L83 86V34m-39 82h56" stroke="${ink}"/>
      <path d="M149 53h47v94h-47zM156 77h33m-33 23h33m-33 23h23" stroke="${ink}"/>
      <path d="M131 152h120" stroke="${ink}" stroke-width="5"/>
    </g>
    <g fill="#495f66" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
      <text x="372" y="78" font-size="42" fill="${ink}">안전 실험</text>
      <text x="372" y="127" font-size="29" fill="${ink}">보호안경 · 정리</text>
    </g>
  </svg>`, 256, 96);
}

async function rulerGraphic(source) {
  const paper = '#' + sourceSrgb(source.ivory).map((v) => v.toString(16).padStart(2, '0')).join('');
  const ink = '#' + sourceSrgb(source.frame).map((v) => v.toString(16).padStart(2, '0')).join('');
  const marks = Array.from({ length: 21 }, (_, i) => {
    const x = 8 + i * 24, major = i % 5 === 0;
    return `<path d="M${x} 4v${major ? 22 : i % 2 ? 12 : 17}" stroke="${ink}" stroke-width="${major ? 2.6 : 1.5}"/>` +
      (major ? `<text x="${x}" y="41" text-anchor="middle" font-size="12" fill="${ink}">${i / 2}</text>` : '');
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="48"><rect width="512" height="48" fill="${paper}"/>${marks}</svg>`, 256, 24);
}

async function benchTextures(row, source) {
  const id = row.short.endsWith('003-v1') ? '03' : '02';
  const frameHex = '#' + sourceSrgb(source.frame).map((v) => v.toString(16).padStart(2, '0')).join('');
  const paper = '#' + sourceSrgb(source.ivory).map((v) => v.toString(16).padStart(2, '0')).join('');
  return [
    await neutralPaint(131),
    await neutralPaint(132),
    await labelTexture([{ text: `실험대 ${id}`, size: 39, color: frameHex }, { text: '안전 먼저', size: 27, color: '#65767a' }],
      { width: 256, height: 100, paper, border: frameHex, radius: 10, out: [192, 72] }),
    await benchGraphic(source),
    await rulerGraphic(source),
  ];
}

function benchMaterials(source) {
  return [
    { name: 'Original ivory laboratory worktop', color: source.ivory, texture: 0 },
    { name: 'Original blue-grey coated supports', color: source.frame, texture: 1 },
    { name: 'Flush Korean lab station label', texture: 2 },
    { name: 'Inlaid laboratory safety diagram', texture: 3 },
    { name: 'Fine inlaid measurement rule', texture: 4 },
    { name: 'Soft non-marking floor pads', color: [0.28, 0.31, 0.31, 1] },
    { name: 'Recessed fastener heads', color: rgba(source.frame, 0.8), texture: 1 },
  ];
}

function addBenchDecals(W, D, H, source, id) {
  // Both print areas sit flush on the ivory skin; they do not change the catalog silhouette.
  decal(3, -W * 0.20, H, -D * 0.17, Math.min(0.50, W * 0.27), 0.18, 'up');
  decal(4, 0, H, D / 2 - 0.025, Math.min(0.64, W * 0.36), 0.043, 'up');
  // Station cards lie flat on the worktop, clear of the rounded front edge.
  decal(2, W * 0.31, H, D / 2 - 0.115, 0.30, 0.074, 'up');
  decal(2, -W * 0.31, H, -D / 2 + 0.105, 0.24, 0.060, 'up');
}

function addBenchHardware(W, D, H, frameMat, rubberMat, xOffset = null, zOffset = null) {
  // Four short under-top fixing plates, each with a pair of flush screw heads.
  const x = xOffset ?? W / 2 - 0.09, z = zOffset ?? D / 2 - 0.09;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(frameMat, sx * x, H - 0.064, sz * z, 0.070, 0.012, 0.052);
    for (const dx of [-1, 1]) box(6, sx * x + dx * 0.020, H - 0.056, sz * z, 0.006, 0.002, 0.006);
    box(rubberMat, sx * x, 0.009, sz * z, 0.054, 0.018, 0.054);
  }
}

async function makePanelBench(row, source) {
  const { w: W, d: D, h: H } = row;
  const IVORY = 0, FRAME = 1, FEET = 5, FASTENER = 6;
  roundedBox(IVORY, 0, H - 0.0231, 0, W, 0.0458, D, 0.018, { ...finish, seg: 2, res: 0.42, uv: 0.45 });

  // Original two deep end panels stay in place; the back stretcher follows the source layout.
  const panelX = W / 2 - 0.043, panelW = 0.036, panelH = H - 0.046, panelD = D - 0.105;
  for (const sx of [-1, 1]) {
    roundedBox(FRAME, sx * panelX, panelH / 2, 0, panelW, panelH, panelD, 0.006, { ...finish, res: 0.5 });
    // Two top fixing plates and recessed fasteners on the working face.
    for (const sz of [-1, 1]) {
      box(FRAME, sx * panelX, H - 0.066, sz * (D / 2 - 0.091), 0.052, 0.014, 0.066);
      box(FASTENER, sx * panelX, H - 0.057, sz * (D / 2 - 0.091), 0.007, 0.002, 0.007);
    }
  }
  roundedBox(FRAME, 0, 0.205, -D / 2 + 0.104, W - 0.12, 0.034, 0.026, 0.006, tiny);
  // A tiny rear cable clip and low edge seam provide useful lab detail without filling the open bay.
  box(FRAME, 0, H - 0.073, -D / 2 + 0.026, 0.09, 0.018, 0.018);
  box(FASTENER, 0, H - 0.061, -D / 2 + 0.026, 0.008, 0.002, 0.006);
  addBenchHardware(W, D, H, FRAME, FEET, panelX, D / 2 - 0.087);
  addBenchDecals(W, D, H, source, '03');
  return { materials: benchMaterials(source), textures: await benchTextures(row, source) };
}

async function makeBracedBench(row, source) {
  const { w: W, d: D, h: H } = row;
  const IVORY = 0, FRAME = 1, FEET = 5, FASTENER = 6;
  roundedBox(IVORY, 0, H - 0.0231, 0, W, 0.0458, D, 0.018, { ...finish, seg: 2, res: 0.42, uv: 0.45 });

  const lx = W / 2 - 0.06, lz = D / 2 - 0.057, tube = 0.028, bottom = 0.018, top = H - 0.047;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(FRAME, sx * lx, (top + bottom) / 2, sz * lz, tube, top - bottom, tube, 0.006, { ...finish, res: 0.45 });
    roundedBox(FEET, sx * lx, bottom / 2, sz * lz, tube + 0.012, bottom, tube + 0.012, 0.005, tiny);
    // Corner collars and visible screw heads sit just below the tabletop.
    box(FRAME, sx * lx, H - 0.073, sz * lz, 0.045, 0.016, 0.045);
    box(FASTENER, sx * lx, H - 0.063, sz * lz + Math.sign(sz) * 0.024, 0.008, 0.002, 0.002);
  }
  // Original divided steel-frame supports: side rails and the rear cross brace.
  for (const sx of [-1, 1]) roundedBox(FRAME, sx * lx, 0.235, 0,
    0.022, 0.026, 2 * lz - 0.035, 0.005, tiny);
  roundedBox(FRAME, 0, 0.285, -lz, 2 * lx - 0.03, 0.028, 0.022, 0.005, tiny);
  // Small matching gusset plates on the visible end frames, with flush fasteners.
  for (const sx of [-1, 1]) {
    box(FRAME, sx * lx, 0.235, lz - 0.018, 0.052, 0.052, 0.012);
    box(FASTENER, sx * lx, 0.235, lz - 0.010, 0.007, 0.002, 0.002);
  }
  addBenchHardware(W, D, H, FRAME, FEET, lx, lz);
  addBenchDecals(W, D, H, source, '02');
  return { materials: benchMaterials(source), textures: await benchTextures(row, source) };
}

export async function makeOpenLabBench(row) {
  const source = SOURCE[row.short];
  if (!source || !row.short.startsWith('interior-200-open-lab-bench-')) throw new Error(`Not a prp131 lab bench: ${row.short}`);
  return row.short.endsWith('003-v1') ? makePanelBench(row, source) : makeBracedBench(row, source);
}

async function cabinetTextures(row, source) {
  const drawerHex = '#' + sourceSrgb(source.drawer).map((v) => v.toString(16).padStart(2, '0')).join('');
  const frameHex = '#' + sourceSrgb(source.frame).map((v) => v.toString(16).padStart(2, '0')).join('');
  const paper = '#' + sourceSrgb(source.ivory).map((v) => v.toString(16).padStart(2, '0')).join('');
  return [
    await neutralPaint(131),
    // Encode the source tan directly, with very quiet grain. A white grain map
    // clips its light half, which otherwise biases the original color darker.
    await woodTexture({ base: sourceSrgb(source.wood), grain: 0.012 }, { size: 128, seed: 141, marks: false }),
    await labelTexture([{ text: '공구', size: 44, color: frameHex }],
      { width: 256, height: 92, paper, border: drawerHex, radius: 9, out: [160, 56] }),
  ];
}

async function buildToolCabinet(row, source) {
  const { w: W, d: D, h: H } = row, { cols, rows } = source;
  const IVORY = 0, WOOD = 1, LABEL = 2, DRAWER = 3, FRAME = 4, FEET = 5, LOCK = 6;
  const faceZ = D / 2 - 0.027;
  const sideT = Math.min(0.034, W * 0.04), topT = 0.046;

  // Warm original wood remains on the cabinet sides and back; the cap and front rails stay ivory.
  roundedBox(IVORY, 0, H - topT / 2, 0, W, topT, D, 0.012, { ...finish, seg: 2, res: 0.45 });
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * (W / 2 - sideT / 2), H / 2,
    0, sideT, H - 0.052, D - 0.022, 0.006, { ...finish, res: 0.22 });
  // Interior points keep the contact shadows at the panel edges rather than
  // interpolating four dark corners across the entire warm tan back.
  box(WOOD, 0, H / 2, -D / 2 + 0.032, W - sideT * 2, H - 0.068, 0.045, { res: 0.18 });

  // Four flush floor glides, a low plinth and one ivory fascia visible below the drawer bank.
  const fx = W / 2 - 0.075, fz = D / 2 - 0.075;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(FEET, sx * fx, 0.010, sz * fz, 0.075, 0.020, 0.075, 0.006, tiny);
  }
  box(IVORY, 0, 0.044, faceZ - 0.015, W - 0.065, 0.048, 0.018);
  // A quiet ivory backing is visible only in the carefully spaced drawer seams.
  box(IVORY, 0, H / 2, faceZ - 0.025, W - sideT * 2 - 0.008, H - 0.11, 0.018);

  const xMargin = Math.min(0.035, W * 0.034), yBottom = 0.065, yTop = H - 0.058;
  const gapX = cols === 4 ? 0.010 : 0.013, gapY = rows >= 6 ? 0.010 : 0.013;
  const cellW = (W - xMargin * 2 - gapX * (cols - 1)) / cols;
  const cellH = (yTop - yBottom - gapY * (rows - 1)) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = -W / 2 + xMargin + cellW / 2 + c * (cellW + gapX);
    const cy = yBottom + cellH / 2 + r * (cellH + gapY);
    roundedBox(DRAWER, cx, cy, faceZ - 0.011, cellW, cellH, 0.022,
      Math.min(0.008, cellH * 0.055, cellW * 0.025), { ...finish, res: 0.55, uv: 0.28 });

    // Recessed Korean card and a compact horizontal pull, centered consistently on each original drawer.
    const tagW = Math.min(0.14, cellW * 0.52), tagH = Math.min(0.039, cellH * 0.27);
    const tagY = cy + cellH * 0.22;
    decal(LABEL, cx, tagY, faceZ + 0.001, tagW, tagH, '+z');
    const handleY = cy - cellH * 0.20, barW = Math.min(0.105, cellW * 0.43);
    box(FRAME, cx, handleY, faceZ + 0.014, barW, 0.010, 0.008);
    for (const side of [-1, 1]) {
      box(FRAME, cx + side * barW * 0.36, handleY, faceZ + 0.009, 0.010, 0.018, 0.009);
    }
  }

  // Flush joints mirror the modular drawer rows without casting dark bands
  // across the light original wood. The physical backing stays continuous.
  for (let r = 1; r < rows; r++) {
    const y = yBottom + r * cellH + (r - 0.5) * gapY;
    decal(IVORY, 0, y, -D / 2 + 0.0092, W - 0.07, 0.0024, '-z');
  }
  for (const sx of [-1, 1]) {
    for (const sy of [0.10, 0.90]) {
      // Narrow metal ventilation slots are surface details, not recolored wood panels.
      for (let i = 0; i < 4; i++) decal(FRAME, sx * W / 2, sy * H + i * 0.012, -D * 0.15, 0.075, 0.004, sx > 0 ? '+x' : '-x');
      box(FRAME, sx * (W / 2 - sideT / 2), sy * H, D / 2 - 0.083, sideT, 0.010, 0.010);
    }
  }
  // A small front key plate and its key slot sit above the first drawer row.
  const lockY = 0.044;
  box(FRAME, 0, lockY, faceZ + 0.002, 0.062, 0.026, 0.006);
  box(LOCK, 0, lockY, faceZ + 0.006, 0.004, 0.012, 0.002);
  for (const sx of [-1, 1]) box(LOCK, sx * 0.023, lockY, faceZ + 0.006, 0.003, 0.003, 0.002);

  const textures = await cabinetTextures(row, source);
  return {
    materials: [
      { name: 'Original ivory cabinet top and reveal', color: source.ivory, texture: 0 },
      { name: 'Original warm tan oak side and back', texture: 1 },
      { name: 'Short Korean tool drawer label', texture: 2 },
      { name: 'Original variant drawer front', color: source.drawer, texture: 0 },
      { name: 'Original blue-grey pulls and fittings', color: source.frame, texture: 0 },
      { name: 'Quiet floor glides', color: [0.28, 0.31, 0.31, 1] },
      { name: 'Key slot and small fasteners', color: rgba(source.frame, 0.78) },
    ],
    textures,
  };
}

export async function makeToolCabinet(row) {
  const source = SOURCE[row.short];
  if (!source?.drawer || !row.short.startsWith('interior-200-tool-cabinet-')) throw new Error(`Not a prp131 tool cabinet: ${row.short}`);
  return buildToolCabinet(row, source);
}
