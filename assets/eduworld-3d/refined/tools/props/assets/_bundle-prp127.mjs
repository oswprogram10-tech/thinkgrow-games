// prp127: preserve the six individually audited originals, including their front (+z),
// 60 mm ivory tops, blue-grey supports, back-only bracing and full-depth oak shelves.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, paintTexture, woodTexture, labelTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'interior-200-floor-table-001-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: null },
  'interior-200-floor-table-002-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 0.9792 },
  'interior-200-floor-table-003-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 1.0812, panelD: 0.6014 },
  'interior-200-side-table-001-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: null },
  'interior-200-side-table-002-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 0.39168 },
  'interior-200-side-table-003-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 0.43248, panelD: 0.3589 },
};

const M = { ivory: 0, frame: 1, wood: 2, print: 3, metal: 4, ink: 5, rubber: 6, edge: 7, mint: 8, blush: 9, paper: 10, book: 11 };
const rgba = c => [...c.map(v => v / 255), 1];
// The originals store LINEAR vertex colours. Base-colour images are sRGB, and the
// game's loader decodes them. Encoding first is essential to preserve their colours.
const sourceRgb = c => c.map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function soft(mat, x, y, z, w, h, d, r = 0.009, fine = false) {
  w = Math.max(w, 0.0008); h = Math.max(h, 0.0008); d = Math.max(d, 0.0008);
  r = clamp(r, 0.00015, Math.min(w, h, d) / 2 - 0.0001);
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: fine ? 2 : 1, res: fine ? 0.38 : 1.5, uv: 0.60 });
}

function screw(x, y, z, face = '+z', radius = 0.008) {
  const axis = face.endsWith('x') ? 'x' : face.endsWith('y') || face === 'up' ? 'y' : 'z';
  const head = cylinder(M.metal, x, y, z, radius, 0.0024, { axis, seg: 8, res: 1, bevel: 0 });
  const sign = face.startsWith('-') ? -1 : 1, gap = 0.00125;
  if (axis === 'z') decal(M.ink, x, y, z + sign * gap, radius * 1.05, 0.0011, face);
  else if (axis === 'x') decal(M.ink, x + sign * gap, y, z, radius * 1.05, 0.0011, face);
  else decal(M.ink, x, y + gap, z, radius * 1.05, 0.0011, 'up');
  return head;
}

function frontFastener(x, y, outerZ, radius = 0.008) {
  screw(x, y, outerZ + 0.0015, '+z', radius);
}

function sideFastener(outerX, y, z, sign, radius = 0.008) {
  screw(outerX + sign * 0.0015, y, z, sign > 0 ? '+x' : '-x', radius);
}

function glide(x, z, width, depth) {
  const h = 0.012;
  soft(M.rubber, x, h / 2, z, width, h, depth, Math.min(0.006, width / 4, depth / 4));
  // A fine blue-grey collar at the foot makes the contact pad read as a fitted part.
  soft(M.frame, x, h + 0.002, z, width * 0.94, 0.004, depth * 0.94, 0.0015);
}

function topBox(row, thickness) {
  const y = row.h - thickness / 2;
  soft(M.ivory, 0, y, 0, row.w, thickness, row.d, Math.min(0.024, thickness * 0.36, row.d * 0.045), true);
  // Same ivory on the same faces; only the fine edge-band joint is slightly shaded.
  for (const sz of [-1, 1]) decal(M.edge, 0, row.h - thickness + 0.014, sz * (row.d / 2 + 0.00015), row.w - 0.058, 0.0018, sz > 0 ? '+z' : '-z');
  for (const sx of [-1, 1]) decal(M.edge, sx * (row.w / 2 + 0.00015), row.h - thickness + 0.014, 0, row.d - 0.058, 0.0018, sx > 0 ? '+x' : '-x');
}

// A beveled, filled oval tabletop. Its side profile is softly eased while its full plan footprint stays exact.
function ovalTop(row, thickness) {
  const rx = row.w / 2, rz = row.d / 2, yTop = row.h, bevel = 0.008;
  const profile = [
    [bevel, yTop - thickness, -1, 0], [0, yTop - thickness + bevel, 0, 1],
    [0, yTop - bevel, 0, 1], [bevel, yTop, 1, 0],
  ];
  const positions = [], normals = [], uvs = [], indices = [], seg = 48;
  for (let j = 0; j < profile.length; j++) {
    const [inset, y, vertical, radial] = profile[j];
    for (let i = 0; i < seg; i++) {
      const a = i * Math.PI * 2 / seg, ca = Math.cos(a), sa = Math.sin(a);
      const rn = Math.hypot(ca / rx, sa / rz) || 1;
      positions.push((rx - inset) * ca, y, (rz - inset) * sa);
      normals.push(radial * ca / rx / rn, vertical, radial * sa / rz / rn);
      uvs.push(0.5 + (rx - inset) * ca / 0.60, 0.5 + (rz - inset) * sa / 0.60);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = (j + 1) * seg + (i + 1) % seg, d = (j + 1) * seg + i;
    indices.push(a, c, b, a, d, c);
  }
  const bottom = positions.length / 3;
  positions.push(0, yTop - thickness, 0); normals.push(0, -1, 0); uvs.push(0.5, 0.5);
  const top = positions.length / 3;
  positions.push(0, yTop, 0); normals.push(0, 1, 0); uvs.push(0.5, 0.5);
  const bottomRing = 0, topRing = (profile.length - 1) * seg;
  for (let i = 0; i < seg; i++) {
    const n = (i + 1) % seg;
    indices.push(bottom, bottomRing + i, bottomRing + n);
    indices.push(top, topRing + n, topRing + i);
  }
  const box = { min: [-rx, yTop - thickness, -rz], max: [rx, yTop, rz] };
  allParts().push({ material: M.ivory, positions, normals, uvs, indices, box });
}

function makerMark(row, x, z) {
  // A small maker's badge on the front edge leaves the work surface clear.
  decal(M.print, x, row.h - 0.030, row.d / 2 + 0.0003, 0.066, 0.024, '+z');
}

function basic(row) {
  const topT = 0.060, legW = 0.045;
  topBox(row, topT);
  const xOff = row.w / 2 - 0.070, zOff = row.d / 2 - 0.070;
  const bottom = 0.012, legTop = row.h - topT;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * xOff, z = sz * zOff;
    soft(M.frame, x, (bottom + legTop) / 2, z, legW, legTop - bottom, legW, 0.008, true);
    glide(x, z, legW * 1.04, legW * 1.04);
    soft(M.metal, x, legTop - 0.004, z, legW * 1.45, 0.008, legW * 1.45, 0.003);
    soft(M.frame, x, legTop - 0.018, z, legW + 0.006, 0.025, legW + 0.006, 0.004);
    screw(x, legTop - 0.018, z + sz * (legW / 2 + 0.0042), sz > 0 ? '+z' : '-z', 0.006);
    screw(x + sx * (legW / 2 + 0.0042), legTop - 0.018, z, sx > 0 ? '+x' : '-x', 0.006);
  }
  makerMark(row, row.w * 0.23);
}

function tiered(row) {
  const source = SOURCE[row.short], topT = 0.060;
  topBox(row, topT);
  const panelT = 0.0583, panelX = row.w / 2 - 0.0954, legTop = row.h - topT;
  const panelDepth = source.panelD, panelHeight = legTop - 0.012, shelfY = row.h * 0.35;
  for (const sx of [-1, 1]) {
    const x = sx * panelX;
    soft(M.frame, x, 0.012 + panelHeight / 2, 0, panelT, panelHeight, panelDepth, 0.010, true);
    for (const sz of [-1, 1]) glide(x, sz * (panelDepth / 2 - 0.035), panelT * 1.04, 0.052);
    for (const y of [shelfY, legTop - 0.035]) for (const sz of [-1, 1]) {
      sideFastener(x + sx * panelT / 2, y, sz * (panelDepth / 2 - 0.034), sx, 0.006);
    }
    soft(M.metal, x, legTop - 0.004, 0, panelT + 0.012, 0.008, panelDepth - 0.045, 0.003);
    // Oak board rests on actual cleats, bridging the small source-model joinery gap.
    soft(M.frame, sx * (source.shelfW / 2 + (panelX - source.shelfW / 2) / 2), shelfY - 0.025, 0, panelX - source.shelfW / 2 + 0.026, 0.017, row.d * 0.66, 0.004);
  }
  soft(M.frame, 0, legTop * 0.68, -row.d * 0.38, row.w - 0.1696, 0.065, 0.0388, 0.008);
  soft(M.wood, 0, shelfY, 0, source.shelfW, 0.035, row.d * 0.8, 0.009, true);
  shelfBooks(row, source.shelfW, shelfY + 0.0175);
  makerMark(row, row.w * 0.23);
}

function reinforced(row) {
  const source = SOURCE[row.short], topT = 0.060;
  ovalTop(row, topT);
  const post = 0.0432, postD = 0.04725, xOff = row.w / 2 - 0.0768, zOff = row.d / 2 - 0.084;
  const legTop = row.h - topT;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * xOff, z = sz * zOff;
    soft(M.frame, x, 0.012 + (legTop - 0.012) / 2, z, post, legTop - 0.012, postD, 0.007, true);
    glide(x, z, post * 1.04, postD * 1.04);
    soft(M.frame, x, legTop - 0.008, z, post + 0.006, 0.016, postD + 0.006, 0.004);
    screw(x, legTop - 0.025, z + sz * (postD / 2 + 0.0015), sz > 0 ? '+z' : '-z', 0.006);
    screw(x + sx * (post / 2 + 0.0015), 0.13, z, sx > 0 ? '+x' : '-x', 0.006);
  }
  // The source has low rails running front-to-back and one higher BACK rail.
  // Keep the +z opening clear and retain the original shelf elevation.
  for (const sx of [-1, 1]) {
    soft(M.frame, sx * xOff, 0.13, 0, post, 0.035, row.d - 0.105, 0.007);
    frontFastener(sx * xOff, 0.13, (row.d - 0.105) / 2, 0.006);
    soft(M.frame, sx * (source.shelfW / 2 + 0.010), row.h * 0.35 - 0.023, 0, 0.038, 0.015, row.d * 0.70, 0.004);
  }
  soft(M.frame, 0, legTop * 0.68, -row.d * 0.33, row.w - 0.1536, 0.055, 0.042, 0.007);
  const shelfY = row.h * 0.35;
  soft(M.wood, 0, shelfY, 0, source.shelfW, 0.035, row.d * 0.8, 0.009, true);
  shelfBooks(row, source.shelfW, shelfY + 0.0175);
  // The badge is printed on the oval itself, well inside its eased rim.
  decal(M.print, 0, row.h + 0.00015, row.d * 0.27, 0.066, 0.024, 'up');
}

function shelfBooks(row, shelfW, floorY) {
  const side = row.short.includes('-side-'), x = -shelfW * 0.24, z = row.d * 0.16;
  const w = side ? 0.145 : 0.205, d = side ? 0.110 : 0.150;
  for (let i = 0; i < 2; i++) {
    const xx = x + i * 0.012, zz = z - i * 0.006, y = floorY + 0.012 + i * 0.028;
    soft(i ? M.blush : M.mint, xx, y, zz, w + i * 0.012, 0.024, d, 0.003);
    soft(M.paper, xx, y + 0.001, zz + 0.003, w - 0.008 + i * 0.012, 0.014, d - 0.010, 0.002);
    decal(M.book, xx, y + 0.0122, zz, w + i * 0.012 - 0.006, d - 0.006, 'up');
  }
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw new Error(`Unknown prp127 table: ${row.short}`);
  if (row.short.endsWith('-001-v1')) basic(row);
  else if (row.short.endsWith('-003-v1')) tiered(row);
  else if (row.short.endsWith('-002-v1')) reinforced(row);
  else throw new Error(`Unknown prp127 table variant: ${row.short}`);

  const ivory = sourceRgb(source.ivory), frame = sourceRgb(source.frame);
  const wood = source.wood ? sourceRgb(source.wood) : WOODS.oak.base;
  return {
    materials: [
      { name: 'Original warm ivory enamel', texture: 0 },
      { name: 'Original blue-grey painted frame', texture: 1 },
      { name: 'Original warm oak board', texture: 2 },
      { name: 'Korean maker mark', texture: 3 },
      { name: 'Small brushed steel fasteners', color: rgba(P.steel) },
      { name: 'Fastener slots', color: rgba(P.navy) },
      { name: 'Soft floor glides', color: rgba(P.charcoal) },
      { name: 'Ivory edge-band joint', color: [...source.ivory.map(n => n * 0.91), 1] },
      { name: 'Mint book binding', color: rgba(P.mint) },
      { name: 'Blush book binding', color: rgba(P.blush) },
      { name: 'Book page edges', color: rgba(P.ivory) },
      { name: 'Korean illustrated reading book', texture: 4 },
    ],
    textures: [
      await paintTexture(ivory, { seed: 1271, size: 128, chips: 0.995, under: ivory }),
      await paintTexture(frame, { seed: 1272, size: 128, chips: 0.995, under: frame }),
      await woodTexture({ ...WOODS.oak, base: wood }, { seed: 1273, size: 128, marks: true }),
      await labelTexture([
        { text: '온결 · 가구', size: 37, color: '#5c708c' },
      ], { width: 240, height: 88, out: [192, 72], paper: '#f2ead6', border: '#deccac', radius: 10 }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192"><rect width="256" height="192" fill="#b2decd"/><rect x="12" y="12" width="232" height="168" rx="8" fill="none" stroke="#5c708c" stroke-width="2"/><path d="M128 150 V109 M128 132 Q90 132 96 111 Q126 106 128 132 M128 120 Q163 120 157 99 Q131 96 128 120" fill="#bacca8" stroke="#5c708c" stroke-width="3"/><text x="128" y="55" font-family="WenQuanYi Zen Hei" font-size="28" text-anchor="middle" fill="#5c708c">책과 쉼</text><text x="128" y="82" font-family="WenQuanYi Zen Hei" font-size="13" text-anchor="middle" fill="#5c708c">함께 읽어요</text></svg>`, 256, 192),
    ],
    bake: { strength: 0.37, far: 0.18 },
  };
}
