// Shared refinement for the six teaching boards and counters in PRP110.
// The original set is intentionally kept recognizable: the same silhouettes,
// front-facing surfaces and colour families are given rounded edges and useful
// everyday details.
import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';

const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const box = (m, x, y, z, w, h, d, r = 0.006, opts = {}) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.12, ...opts });
const nail = (m, x, y, z, r = 0.009) => cylinder(m, x, y, z, r, 0.008, { axis: 'z', seg: 8, bevel: 0.001, res: 0.08 });

const chalkWriting = () => drawing(
  '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="120">' +
  '<rect width="520" height="120" rx="12" fill="#719b78"/>' +
  '<text x="260" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" fill="#fff2cc">오늘의 생각</text>' +
  '<path d="M48 88 Q130 76 212 88 T376 88 T480 84" fill="none" stroke="#f6d789" stroke-width="5" stroke-linecap="round"/>' +
  '</svg>', 260, 60);

async function teachingboard001({ w: W, d: D, h: H }) {
  const FRAME = 0, BOARD = 1, WOOD_EDGE = 2, METAL = 3, CHALK = 4, LABEL = 5;
  // The original is a wall-mounted green board: a deep frame, inset writing face,
  // and the low tray are kept in their original vertical arrangement.
  box(FRAME, 0, 0.03, 0, W, 0.06, D, 0.012, { res: 0.12 });
  box(FRAME, 0, H - 0.03, 0, W, 0.06, D, 0.012, { res: 0.12 });
  for (const sx of [-1, 1]) box(FRAME, sx * (W / 2 - 0.03), H / 2, 0, 0.06, H - 0.12, D, 0.012, { res: 0.12 });
  // The back is the same warm timber as the frame; only the original front face is green.
  box(FRAME, 0, H / 2, -0.008, W - 0.12, H - 0.14, 0.096, 0.008, { uv: 0.8, res: 0.14 });
  box(BOARD, 0, H / 2, 0.055, W - 0.12, H - 0.14, 0.03, 0.008, { uv: 0.8, res: 0.14 });
  // A thick lower lip reads as the original chalk ledge and gives the small loose items a home.
  box(WOOD_EDGE, 0, 0.075, 0.073, W - 0.18, 0.03, 0.05, 0.006, { uv: 0.35, res: 0.08 });
  for (const x of [-0.48, -0.32, -0.16]) cylinder(CHALK, x, 0.096, 0.086, 0.007, 0.105, { axis: 'x', seg: 8, bevel: 0.002, res: 0.08 });
  box(CHALK, 0.52, 0.096, 0.081, 0.12, 0.025, 0.032, 0.006, { res: 0.06 });
  // Four recessed-looking fasteners and a friendly Korean lesson note make the broad face read at a glance.
  for (const x of [-0.84, 0.84]) for (const y of [0.10, 1.00]) nail(METAL, x, y, 0.096, 0.008);
  decal(5, 0, 0.77, 0.0735, 0.64, 0.15, '+z');
  decal(5, 0, 0.16, 0.099, 0.22, 0.032, '+z');
  return {
    materials: [
      { name: 'Warm oak frame', texture: 0 }, { name: 'Green chalk face', texture: 1 },
      { name: 'Tray oak edge', texture: 0 }, { name: 'Small fasteners', texture: 2 },
      { name: 'Chalk and eraser', color: [0.96, 0.85, 0.57, 1] }, { name: 'Chalk writing', texture: 3 },
    ],
    textures: [await woodTexture({ base: [199, 151, 99], grain: 0.045 }, { seed: 110, size: 256 }), await paintTexture([112, 165, 124], { seed: 111, size: 256, chips: 0.985 }), await metalTexture(PALETTE.brass, { seed: 112, size: 96 }), await chalkWriting()],
  };
}

async function teachingboard002({ w: W, d: D, h: H }) {
  const WHITEBOARD = 0, GREEN = 1, NAVY = 2, STEEL = 3, MARKER = 4, LABEL = 5;
  // Mobile whiteboard: the slab, lower green spreader, twin navy uprights and broad feet
  // retain the simple original profile.
  box(WHITEBOARD, 0, 1.08, 0, W, 0.88, 0.06, 0.012, { uv: 0.8, res: 0.14 });
  box(STEEL, 0, 0.64, 0.025, W - 0.10, 0.04, 0.12, 0.006, { res: 0.08 });
  box(GREEN, 0, 0.15, 0, 1.23, 0.04, 0.30, 0.006, { res: 0.1 });
  for (const sx of [-1, 1]) {
    box(NAVY, sx * 0.54, 0.39, 0, 0.035, 0.46, 0.04, 0.007, { res: 0.08 });
    box(GREEN, sx * 0.54, 0.018, 0, 0.25, 0.036, D, 0.008, { res: 0.12 });
  }
  // Marker rail, markers, cap marks and the two small corner screws.
  box(STEEL, 0, 0.615, 0.085, 1.38, 0.035, 0.10, 0.006, { res: 0.08 });
  for (const [x, m] of [[-0.42, MARKER], [-0.19, MARKER], [0.04, MARKER]]) box(m, x, 0.646, 0.132, 0.15, 0.018, 0.018, 0.006, { res: 0.05 });
  for (const x of [-0.67, 0.67]) nail(STEEL, x, 0.665, 0.035, 0.008);
  decal(LABEL, 0, 1.12, 0.0315, 0.68, 0.15, '+z');
  decal(LABEL, -0.33, 0.73, 0.0315, 0.12, 0.045, '+z');
  return {
    materials: [
      { name: 'Ivory writing board', color: [0.973, 0.957, 0.90, 1] }, { name: 'Mint lower frame', texture: 0 },
      { name: 'Navy uprights', texture: 1 }, { name: 'Brushed marker rail', texture: 2 },
      { name: 'Marker caps', color: [0.89, 0.42, 0.30, 1] }, { name: 'Board note', texture: 3 },
    ],
    textures: [await paintTexture(shade(PALETTE.mint, 0.78), { seed: 120, size: 192, chips: 0.988 }), await paintTexture(shade(PALETTE.navy, 0.82), { seed: 121, size: 128, chips: 0.99 }), await metalTexture(PALETTE.steel, { seed: 122, size: 96 }), await labelTexture([{ text: '함께 생각해요', size: 38 }, { text: '오늘의 수업', size: 25, color: '#4b7288' }], { border: '#9bc8bc', out: [256, 112] })],
  };
}

async function teachingboard003({ w: W, d: D, h: H }) {
  const FRAME = 0, FEET = 1, LEGS = 2, CORK = 3, PAPER = 4, YELLOW = 5, BLUE = 6, PIN = 7, LABEL = 8;
  // The cork board stays on two slender rear legs with two broad floor plates.
  box(FRAME, 0, 0.54, 0, W, 0.06, 0.22, 0.012, { uv: 0.45, res: 0.10 });
  box(FRAME, 0, H - 0.03, 0, W, 0.06, 0.22, 0.012, { uv: 0.45, res: 0.10 });
  for (const sx of [-1, 1]) box(FRAME, sx * (W / 2 - 0.03), 0.95, 0, 0.06, 0.82, 0.22, 0.012, { uv: 0.45, res: 0.10 });
  box(CORK, 0, 0.95, 0.057, W - 0.12, 0.76, 0.045, 0.008, { uv: 0.55, res: 0.12 });
  for (const sx of [-1, 1]) {
    box(LEGS, sx * 0.52, 0.26, -0.035, 0.035, 0.50, 0.04, 0.006, { res: 0.08 });
    box(FEET, sx * 0.52, 0.02, 0, 0.24, 0.04, D, 0.008, { res: 0.12 });
  }
  // Three pinned notes mirror the original notice layout while adding tiny brass pins and varied paper stock.
  decal(PAPER, -0.40, 1.08, 0.081, 0.28, 0.22, '+z');
  decal(YELLOW, 0.02, 1.11, 0.081, 0.24, 0.25, '+z');
  decal(BLUE, 0.35, 0.78, 0.081, 0.26, 0.20, '+z');
  for (const [x, y] of [[-0.40, 1.17], [0.02, 1.21], [0.35, 0.86]]) nail(PIN, x, y, 0.089, 0.012);
  decal(LABEL, -0.08, 0.64, 0.081, 0.40, 0.08, '+z');
  return {
    materials: [
      { name: 'Oak noticeboard frame', texture: 0 }, { name: 'Mint foot plates', texture: 1 },
      { name: 'Navy legs', texture: 2 }, { name: 'Warm cork', texture: 3 },
      { name: 'Cream notice paper', color: [0.98, 0.95, 0.82, 1] }, { name: 'Golden notice', color: [0.92, 0.68, 0.25, 1] },
      { name: 'Blue notice', color: [0.67, 0.82, 0.86, 1] }, { name: 'Brass pins', texture: 4 },
      { name: 'Korean notice title', texture: 5 },
    ],
    textures: [await woodTexture({ base: [199, 151, 99], grain: 0.045 }, { seed: 130, size: 256 }), await paintTexture([84, 159, 207], { seed: 131, size: 128, chips: 0.987 }), await paintTexture(shade(PALETTE.navy, 0.82), { seed: 132, size: 128, chips: 0.99 }), await paintTexture(PALETTE.clay, { seed: 133, size: 256, chips: 0.99 }), await metalTexture(PALETTE.brass, { seed: 134, size: 96 }), await labelTexture([{ text: '알림', size: 40 }], { width: 360, height: 90, border: '#e3c28e', out: [256, 64] })],
  };
}

async function counter001({ w: W, d: D, h: H }) {
  const BODY = 0, TOP = 1, SCREEN = 2, SCREEN_FACE = 3, METAL = 4, LABEL = 5, BODY_DARK = 6;
  box(BODY, 0, 0.42, 0, W - 0.08, 0.84, 0.60, 0.035, { uv: 0.7, res: 0.13, seg: 2 });
  box(TOP, 0, 0.88, 0, W, 0.08, D, 0.018, { res: 0.12, seg: 2 });
  // A compact angled-looking POS unit occupies the same left-top position as the original blue screen.
  box(SCREEN, -0.45, 1.04, 0.07, 0.30, 0.25, 0.08, 0.012, { res: 0.08 });
  decal(SCREEN_FACE, -0.45, 1.047, 0.111, 0.22, 0.15, '+z');
  box(METAL, -0.45, 0.953, 0.118, 0.12, 0.018, 0.055, 0.005, { res: 0.05 });
  cylinder(METAL, -0.45, 0.967, 0.145, 0.008, 0.018, { axis: 'y', seg: 8, bevel: 0.002, res: 0.06 });
  // Front kick plate, service seam, a card reader and a small 안내 label add working-counter cues.
  box(BODY_DARK, 0, 0.075, 0.302, 1.30, 0.05, 0.018, 0.005, { res: 0.08 });
  box(BODY_DARK, 0, 0.31, 0.302, 1.32, 0.012, 0.016, 0.003, { res: 0.08 });
  box(METAL, 0.02, 0.932, 0.15, 0.14, 0.018, 0.10, 0.005, { res: 0.06 });
  decal(LABEL, 0.40, 0.36, 0.303, 0.34, 0.09, '+z');
  return {
    materials: [
      { name: 'Teal counter body', texture: 0 }, { name: 'Ivory counter top', color: [0.973, 0.957, 0.90, 1] },
      { name: 'Navy POS housing', texture: 1 }, { name: 'Aqua POS screen', color: [0.25, 0.73, 0.76, 1] },
      { name: 'Card reader metal', texture: 2 }, { name: ' 안내 label', texture: 3 }, { name: 'Teal kick plate', color: [0.10, 0.34, 0.38, 1] },
    ],
    textures: [await paintTexture([112, 204, 207], { seed: 140, size: 256, chips: 0.988 }), await paintTexture(shade(PALETTE.navy, 0.80), { seed: 141, size: 128, chips: 0.99 }), await metalTexture(PALETTE.steel, { seed: 142, size: 96 }), await labelTexture([{ text: '안내', size: 43 }, { text: '도움 데스크', size: 23, color: '#3c7d83' }], { border: '#8bc5bd', out: [256, 112] })],
  };
}

async function counter002({ w: W, d: D, h: H }) {
  const BODY = 0, TOP = 1, SHELF = 2, PRODUCT = 3, PAPER = 4, METAL = 5;
  box(BODY, 0, 0.42, -0.035, W - 0.08, 0.84, 0.60, 0.035, { uv: 0.7, res: 0.13, seg: 2 });
  box(TOP, 0, 0.88, -0.035, W, 0.08, D, 0.018, { res: 0.12, seg: 2 });
  for (const y of [0.22, 0.53]) box(SHELF, 0, y, 0.29, W - 0.20, 0.05, 0.12, 0.008, { uv: 0.38, res: 0.08 });
  // Two rows of friendly yellow stock are the defining feature of the original display counter.
  const rows = [[-0.58, -0.20, 0.28], [-0.51, -0.08, 0.43]];
  for (let r = 0; r < rows.length; r++) for (let i = 0; i < rows[r].length; i++) {
    const x = rows[r][i], y = r ? 0.615 : 0.305;
    box(PRODUCT, x, y, 0.30, 0.16, 0.12 + (i === 1 ? 0.02 : 0), 0.10, 0.008, { res: 0.06 });
    decal(PAPER, x, y + 0.005, 0.351, 0.075, 0.025, '+z');
  }
  // Small wood uprights, shelf-edge category tags and one metal price clip make the open rack believable.
  for (const x of [-0.82, 0.82]) box(SHELF, x, 0.40, 0.27, 0.035, 0.44, 0.075, 0.005, { res: 0.08 });
  decal(PAPER, -0.50, 0.22, 0.352, 0.24, 0.045, '+z');
  decal(PAPER, 0.46, 0.53, 0.352, 0.24, 0.045, '+z');
  cylinder(METAL, 0.68, 0.907, 0.12, 0.018, 0.025, { axis: 'y', seg: 10, bevel: 0.003, res: 0.06 });
  return {
    materials: [
      { name: 'Sage display body', texture: 0 }, { name: 'Ivory display top', color: [0.973, 0.957, 0.90, 1] },
      { name: 'Oak shelves', texture: 1 }, { name: 'Butter products', texture: 2 },
      { name: 'Tiny product labels', color: [0.98, 0.94, 0.78, 1] }, { name: 'Price clip', texture: 3 },
    ],
    textures: [await paintTexture([127, 183, 151], { seed: 150, size: 256, chips: 0.988 }), await woodTexture({ base: [199, 151, 99], grain: 0.045 }, { seed: 151, size: 256 }), await paintTexture([242, 201, 93], { seed: 152, size: 128, chips: 0.99 }), await metalTexture(PALETTE.brass, { seed: 153, size: 96 })],
  };
}

async function counter003({ w: W, d: D, h: H }) {
  const BODY = 0, TOP = 1, WOOD = 2, LABEL = 3, BUTTER = 4, PEACH = 5, MINT = 6, METAL = 7, BODY_DARK = 8, CANOPY = 9;
  box(BODY, 0, 0.42, 0, W - 0.15, 0.84, 0.60, 0.035, { uv: 0.7, res: 0.13, seg: 2 });
  box(TOP, 0, 0.88, 0, W - 0.07, 0.08, D - 0.13, 0.018, { res: 0.12, seg: 2 });
  // The tall sales stand keeps the original rear posts and deep orange canopy exactly at the catalogue envelope.
  for (const x of [-0.675, 0.675]) box(WOOD, x, 1.33, -0.20, 0.05, 0.90, 0.05, 0.008, { uv: 0.35, res: 0.10 });
  box(CANOPY, 0, H - 0.04, 0, W, 0.08, D, 0.015, { uv: 0.55, res: 0.12, seg: 2 });
  // Countertop display: three compact packages, a little bell and a front kick plate.
  box(BUTTER, -0.43, 0.98, 0.10, 0.16, 0.12, 0.14, 0.008, { res: 0.06 });
  box(PEACH, 0.00, 0.975, 0.10, 0.19, 0.11, 0.14, 0.008, { res: 0.06 });
  box(MINT, 0.42, 0.98, 0.10, 0.15, 0.12, 0.14, 0.008, { res: 0.06 });
  cylinder(METAL, 0.58, 0.955, 0.22, 0.018, 0.028, { axis: 'y', seg: 10, bevel: 0.003, res: 0.06 });
  box(BODY_DARK, 0, 0.075, 0.302, 1.22, 0.05, 0.018, 0.005, { res: 0.08 });
  decal(LABEL, 0, 0.44, 0.303, 0.48, 0.12, '+z');
  // A hanging menu on the customer side of the canopy is kept inside the stand's original depth.
  box(WOOD, 0, 1.56, 0.04, 0.56, 0.24, 0.035, 0.008, { uv: 0.30, res: 0.08 });
  decal(LABEL, 0, 1.56, 0.059, 0.45, 0.15, '+z');
  return {
    materials: [
      { name: 'Blue sales body', texture: 0 }, { name: 'Ivory counter top', color: [0.973, 0.957, 0.90, 1] },
      { name: 'Oak canopy and posts', texture: 1 }, { name: 'Korean menu labels', texture: 2 },
      { name: 'Butter package', color: [0.93, 0.71, 0.25, 1] }, { name: 'Peach package', color: [0.88, 0.48, 0.36, 1] },
      { name: 'Mint package', color: [0.42, 0.72, 0.56, 1] }, { name: 'Bell metal', texture: 3 }, { name: 'Blue kick plate', color: [0.07, 0.27, 0.47, 1] },
      { name: 'Warm orange canopy', texture: 4 },
    ],
    textures: [await paintTexture([84, 159, 207], { seed: 160, size: 256, chips: 0.988 }), await woodTexture({ base: [199, 151, 99], grain: 0.045 }, { seed: 161, size: 256 }), await labelTexture([{ text: '판매대', size: 42 }, { text: '어서 오세요', size: 24, color: '#5f7b8b' }], { border: '#e2b071', out: [256, 112] }), await metalTexture(PALETTE.brass, { seed: 162, size: 96 }), await paintTexture([236, 165, 103], { seed: 163, size: 192, chips: 0.995 })],
  };
}

export default async function make(row) {
  switch (row.short) {
    case 'interior-teachingboard-001': return teachingboard001(row);
    case 'interior-teachingboard-002': return teachingboard002(row);
    case 'interior-teachingboard-003': return teachingboard003(row);
    case 'interior-counter-001': return counter001(row);
    case 'interior-counter-002': return counter002(row);
    case 'interior-counter-003': return counter003(row);
    default: throw new Error(`PRP110 has no builder for ${row.short}`);
  }
}
