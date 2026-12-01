// Dressing tables: preserve the original cupboard / six-drawer / four-drawer layouts.
// Each look was sampled independently from that original GLB's COLOR_0 data.
// The source materials themselves are white; these linear vertex colours supply its paint.
// Neutral material textures retain those exact colour factors in the game's sRGB renderer.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

const LOOKS = {
  '001': { drawers: 1, accent: [0.473531, 0.597202, 0.637597], frame: [0.361307, 0.462077, 0.485150], wood: [0.630757, 0.456411, 0.274677], ivory: [0.838799, 0.783538, 0.665387], mirror: [0.610496, 0.737910, 0.715693], leg: 'posts' },
  '003': { drawers: 3, accent: [0.672443, 0.502886, 0.571125], frame: [0.361307, 0.462077, 0.485150], wood: [0.630757, 0.456411, 0.274677], ivory: [0.838799, 0.783538, 0.665387], mirror: [0.610496, 0.737910, 0.715693], leg: 'panels' },
  '002': { drawers: 2, accent: [0.533276, 0.597202, 0.391572], frame: [0.361307, 0.462077, 0.485150], wood: [0.630757, 0.456411, 0.274677], ivory: [0.838799, 0.783538, 0.665387], mirror: [0.610496, 0.737910, 0.715693], leg: 'braced' },
};
const M = { wood: 0, ivory: 1, frame: 2, accent: 3, mirror: 4, handle: 5, rubber: 6, brass: 7, print: 8, linen: 9, cream: 10 };
const color = (rgb) => [...rgb.map((v) => v / 255), 1];
const originalColor = (linear) => [...linear, 1];
const tiny = { seg: 1, res: 2, uv: 0.35 };
const rb = (mat, x, y, z, w, h, d, r = 0.004, opts = tiny) => roundedBox(mat, x, y, z, w, h, d, r, opts);

// The same six procedural textures are reused, unchanged, across the whole bundle.
let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: 0.026 }, { seed: 76, size: 128, marks: false }),
    paintTexture([255, 255, 255], { size: 128, seed: 76, chips: 1 }),
    metalTexture([255, 255, 255], { size: 64, seed: 76 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f8f4e8"/>
      <g stroke="#ceB070" fill="none" stroke-width="3">
        <rect x="5" y="5" width="118" height="118" rx="10"/>
        <rect x="133" y="5" width="118" height="118" rx="10"/>
        <rect x="261" y="5" width="118" height="118" rx="7"/>
        <rect x="389" y="5" width="118" height="118" rx="7"/>
      </g>
      <g font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="#56585c">
        <text x="64" y="67" font-size="27">로션</text><text x="64" y="92" font-size="12">DAILY CARE</text>
        <text x="192" y="67" font-size="25">보습</text><text x="192" y="92" font-size="12">SOFT</text>
        <text x="320" y="51" font-size="21">안전 고정</text><text x="320" y="79" font-size="14">거울 받침 확인</text>
        <text x="448" y="49" font-size="22">오늘도</text><text x="448" y="83" font-size="24">반짝!</text>
        <text x="64" y="204" font-size="30">소품</text><text x="192" y="204" font-size="30">정리</text>
      </g>
      <g stroke="#baccA8" stroke-width="4" fill="none"><path d="M57 37q2-17 20-15q-1 19-20 15m3 0l-8 9"/><path d="M185 37q2-17 20-15q-1 19-20 15m3 0l-8 9"/></g>
      <rect x="278" y="144" width="84" height="94" rx="22" fill="#56585c"/>
      <g stroke="#b0aaa2" stroke-width="3"><path d="M292 154v74m12-78v82m12-84v85m12-85v85m12-82v79m12-73v67"/><path d="M286 166h69m-69 15h69m-69 15h69m-69 15h69m-69 15h69"/></g>
      <circle cx="448" cy="192" r="42" fill="#bec2c6"/><circle cx="448" cy="192" r="33" fill="#b0aaa2"/>
      <path d="M429 192h38m-19-19v38" stroke="#56585c" stroke-width="7" stroke-linecap="round"/>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="256"><rect width="128" height="256" fill="#fbfcfb"/><path d="M-45 178L147-14M-31 219L170 18" stroke="#fff" stroke-width="13"/><path d="M8 6h112v244H8Z" fill="none" stroke="#f2f5f4" stroke-width="2"/></svg>`, 128, 256),
    fabricTexture([255, 255, 255], { size: 128, seed: 76 }),
  ]);
  return sharedTextures;
}

function printed(tile, x, y, z, w, h, facing = '+z', rotation = 0) {
  const p = decal(M.print, x, y, z, w, h, facing);
  const col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + 0.012 + p.uvs[i] * 0.976) / 4;
    p.uvs[i + 1] = (row + 0.012 + p.uvs[i + 1] * 0.976) / 2;
  }
  if (rotation) transform(p, { rotY: rotation, about: [x, y, z] });
  return p;
}

function screw(x, y, z, facing = '+z', size = 0.009) {
  return printed(7, x, y, z, size, size, facing);
}

function pull(x, y, z, width) {
  // A bowed-looking square U pull, with separate feet and visible mounting rosettes.
  const span = width * 0.42;
  for (const sign of [-1, 1]) {
    cylinder(M.handle, x + sign * span / 2, y, z + 0.012, 0.007, 0.025, { axis: 'z', seg: 6, res: 2 });
  }
  rb(M.handle, x, y - 0.002, z + 0.032, span + 0.012, 0.012, 0.013, 0.004);
}

function accessories(W, D, variant) {
  const sx = W / 1.1, sz = D / 0.55;
  const x = -0.396 * sx, z = 0.048 * sz;
  // Shallow wooden catchall tray; its four raised rims are deliberately slender.
  rb(M.wood, x, 0.737, z, 0.224 * sx, 0.014, 0.143 * sz, 0.006);
  for (const s of [-1, 1]) {
    box(M.wood, x + s * 0.107 * sx, 0.747, z, 0.01, 0.014, 0.138 * sz);
    box(M.wood, x, 0.747, z + s * 0.067 * sz, 0.212 * sx, 0.014, 0.009);
  }
  // Labelled lotion pump, smaller capped moisturiser, and an enamel compact.
  rb(M.cream, x - 0.052 * sx, 0.792, z - 0.019, 0.049, 0.096, 0.039, 0.008);
  cylinder(M.brass, x - 0.052 * sx, 0.847, z - 0.019, 0.009, 0.018, { seg: 8, res: 2 });
  rb(M.accent, x - 0.043 * sx, 0.859, z - 0.019, 0.035, 0.009, 0.018, 0.003);
  printed(0, x - 0.052 * sx, 0.792, z + 0.001, 0.036, 0.043);
  rb(M.accent, x + 0.018 * sx, 0.772, z - 0.02, 0.043, 0.056, 0.036, 0.007);
  cylinder(M.brass, x + 0.018 * sx, 0.808, z - 0.02, 0.014, 0.018, { seg: 10, res: 2 });
  printed(1, x + 0.018 * sx, 0.772, z - 0.001, 0.029, 0.033);
  cylinder(M.brass, x + 0.064 * sx, 0.751, z + 0.035, 0.028, 0.014, { seg: 12, res: 2 });
  cylinder(M.accent, x + 0.064 * sx, 0.761, z + 0.035, 0.026, 0.008, { seg: 12, res: 2 });
  // A folded washcloth, with a separate hem and two fine woven edge stitches.
  const tx = 0.362 * sx, tz = 0.111 * sz;
  rb(M.linen, tx, 0.744, tz, 0.17 * sx, 0.028, 0.114 * sz, 0.011);
  box(M.linen, tx, 0.755, tz + 0.035 * sz, 0.153 * sx, 0.006, 0.006);
  for (const dx of [-0.069, 0.069]) box(M.ivory, tx + dx * sx, 0.7585, tz, 0.0015, 0.001, 0.09 * sz);
  // Wooden hairbrush with a printed, densely bristled inset pad.
  const by = 0.767, bx = tx - 0.005, bz = tz + 0.004;
  const handle = rb(M.wood, bx - 0.053, by - 0.003, bz, 0.081, 0.012, 0.019, 0.005);
  const head = rb(M.wood, bx + 0.011, by, bz, 0.067, 0.018, 0.053, 0.01);
  const pad = printed(6, bx + 0.011, by + 0.0095, bz, 0.052, 0.039, 'up');
  for (const p of [handle, head, pad]) transform(p, { rotY: -17 + variant * 6, about: [bx, by, bz] });
}

export default async function make(row) {
  const key = row.short.match(/-(00[123])-v1$/)?.[1];
  const look = LOOKS[key];
  if (!look) throw new Error(`Unknown dressing table: ${row.short}`);
  const W = row.w, D = row.d, H = row.h, sx = W / 1.1, sz = D / 0.55;
  const n = look.drawers, legTop = 0.67, cabinetWidth = 0.25 * sx;
  const cabinetDepth = 0.4 * sz, cabinetX = 0.39 * sx;
  const mirrorZ = -0.2 * sz, mirrorY = H - 0.365;

  // Full catalog footprint; the source has an ivory top, never a wooden top.
  rb(M.ivory, 0, 0.7, 0, W, 0.06, D, 0.017, { seg: 2, res: 2, uv: 0.65 });
  if (look.leg === 'panels') {
    for (const s of [-1, 1]) {
      rb(M.frame, s * 0.46 * sx, 0.344, 0, 0.055 * sx, 0.652, 0.47 * sz, 0.005);
      rb(M.rubber, s * 0.46 * sx, 0.009, 0, 0.055 * sx, 0.018, 0.47 * sz, 0.003);
    }
    rb(M.frame, 0, 0.4556, -0.209 * sz, 0.94 * sx, 0.065, 0.04 * sz);
  } else {
    const legX = (look.leg === 'braced' ? 0.47 : 0.48) * sx;
    const legZ = (look.leg === 'braced' ? 0.195 : 0.205) * sz;
    for (const s of [-1, 1]) for (const front of [-1, 1]) {
      rb(M.frame, s * legX, (legTop + 0.022) / 2, front * legZ, 0.045 * sx, legTop - 0.022, 0.045 * sz, 0.004);
      rb(M.rubber, s * legX, 0.011, front * legZ, 0.045 * sx, 0.022, 0.045 * sz, 0.004);
    }
    if (look.leg === 'braced') {
      for (const s of [-1, 1]) rb(M.frame, s * legX, 0.13, 0, 0.045 * sx, 0.035, 0.45 * sz);
      rb(M.frame, 0, 0.4556, -0.1815 * sz, 0.94 * sx, 0.055, 0.04 * sz);
    }
  }

  // Wooden cabinet sides and backs; ivory horizontal divisions remain ivory.
  const wall = cabinetWidth * 0.18, frontZ = 0.212 * sz, frontDepth = 0.035 * sz;
  for (const side of [-1, 1]) {
    const x = side * cabinetX;
    for (const edge of [-1, 1]) {
      // Recess the wood 0.8 mm: overlapping coplanar faces must not hide ivory shelf edges.
      rb(M.wood, x + edge * (cabinetWidth - wall) / 2, 0.475, 0, wall - 0.0016, 0.35, cabinetDepth - 0.0016, 0.004);
    }
    rb(M.wood, x, 0.475, -cabinetDepth / 2 + 0.0225 * sz, cabinetWidth - 0.0016, 0.35, 0.045 * sz - 0.0016, 0.003);
    for (let i = 0; i <= n; i++) {
      // Source shelf edges are 45 mm thick, at these exact evenly spaced levels.
      rb(M.ivory, x, 0.3225 + (0.305 / n) * i, 0, cabinetWidth, 0.045, cabinetDepth, 0.005);
    }
    for (let i = 0; i < n; i++) {
      const y = 0.3 + (i + 0.5) * 0.35 / n, fw = cabinetWidth * 0.9, fh = 0.35 / n - 0.025;
      rb(M.accent, x, y, frontZ, fw, fh, frontDepth, 0.006);
      pull(x, y, frontZ + frontDepth / 2, fw);
      if (i === n - 1) printed(side < 0 ? 4 : 5, x, y + (n === 1 ? 0.078 : 0.023), frontZ + frontDepth / 2 + 0.0006, 0.047, 0.019);
      if (n === 1) {
        // Hinged blue doors, rather than drawer seams invented for this variant.
        for (const offset of [-0.104, 0.104]) {
          const hx = x + side * (fw / 2 - 0.004);
          cylinder(M.handle, hx, y + offset, frontZ + frontDepth / 2 + 0.003, 0.004, 0.027, { seg: 6, res: 2 });
        }
      }
    }
    // Rear joinery fixings and the visible side-panel seam.
    for (const y of [0.336, 0.614]) screw(x, y, -cabinetDepth / 2 + 0.0002, '-z');
    for (const y of [0.369, 0.582]) for (const end of [-1, 1]) {
      printed(7, x + side * (cabinetWidth / 2 - 0.0005), y, end * (cabinetDepth / 2 - 0.043), 0.008, 0.008, side > 0 ? '+x' : '-x');
    }
  }

  // Original tall rectangular mirror, warm wooden frame, ledge, and two rear supports.
  rb(M.wood, 0, mirrorY, mirrorZ, 0.7 * sx, 0.73, 0.055 * sz, 0.009, { seg: 2, res: 2, uv: 0.7 });
  rb(M.mirror, 0, mirrorY, -0.168 * sz, 0.62 * sx, 0.65, 0.018 * sz, 0.007, { seg: 2, res: 2, uv: 1 });
  // One pane / one UV repeat, so the quiet diagonal reflection is not tiled.
  const glass = allParts().at(-1);
  for (let i = 0; i < glass.positions.length; i += 3) {
    glass.uvs[(i / 3) * 2] = (glass.positions[i] + 0.31 * sx) / (0.62 * sx);
    glass.uvs[(i / 3) * 2 + 1] = 1 - (glass.positions[i + 1] - (mirrorY - 0.325)) / 0.65;
  }
  rb(M.wood, 0, 0.75, -0.135 * sz, 0.62 * sx, 0.035, 0.14 * sz, 0.007);
  for (const side of [-1, 1]) {
    box(M.wood, side * 0.28 * sx, 0.89, -0.22 * sz, 0.035 * sx, 0.35, 0.035 * sz);
    rb(M.handle, side * 0.28 * sx, 1.025, -0.2395 * sz, 0.046 * sx, 0.035, 0.004 * sz, 0.0015);
    screw(side * 0.28 * sx, 0.782, -0.238 * sz, '-z', 0.011);
    screw(side * 0.28 * sx, 1.025, -0.242 * sz, '-z', 0.011);
  }
  // Keep the original coloured retaining tabs, but let their bottoms meet the ledge.
  for (let i = 0; i < n; i++) rb(M.accent, (-0.217 + i * 0.07) * sx, 0.78325, -0.14 * sz, 0.045 * sx, 0.0315, 0.012 * sz, 0.002);
  printed(2, 0, 0.882, mirrorZ - 0.055 * sz / 2 - 0.0006, 0.105, 0.069, '-z');
  printed(3, -0.243 * sx, 1.348, -0.158 * sz, 0.078, 0.077);
  accessories(W, D, n - 1);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return {
    materials: [
      { name: 'Original warm wood · fine grain', color: originalColor(look.wood), texture: 0 },
      { name: 'Original ivory top and dividers', color: originalColor(look.ivory), texture: 1 },
      { name: 'Original blue-grey frame', color: originalColor(look.frame), texture: 1 },
      { name: `Original ${key} door and drawer paint`, color: originalColor(look.accent), texture: 1 },
      { name: 'Original mirror tint · opaque reflection', color: originalColor(look.mirror), texture: 4 },
      { name: 'Original blue-grey pulls and hinge barrels', color: originalColor(look.frame), texture: 2 },
      { name: 'Soft protective feet', color: color(PALETTE.charcoal) },
      { name: 'Brushed brass accessory trim', color: color(PALETTE.brass), texture: 2 },
      { name: 'Shared Korean product and joinery details', texture: 3 },
      { name: 'Woven folded washcloth', color: color(PALETTE.cream), texture: 5 },
      { name: 'Ivory lotion bottle', color: originalColor(look.ivory), texture: 1 },
    ],
    textures: await textures(),
    bake: { strength: 0.34, far: 0.22 },
  };
}
