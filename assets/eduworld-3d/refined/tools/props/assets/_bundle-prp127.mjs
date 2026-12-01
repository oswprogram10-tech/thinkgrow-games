// prp127: preserve the six individually audited originals, including their front (+z),
// 60 mm ivory tops, blue-grey supports, back-only bracing and full-depth oak shelves.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, paintTexture, woodTexture, labelTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

const SOURCE = {
  'interior-200-floor-table-001-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: null },
  'interior-200-floor-table-002-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 0.9792 },
  'interior-200-floor-table-003-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 1.0812, panelD: 0.6014 },
  'interior-200-side-table-001-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: null },
  'interior-200-side-table-002-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 0.39168 },
  'interior-200-side-table-003-v1': { ivory: [0.8387989998, 0.7835378051, 0.6653872728], frame: [0.3613067865, 0.4620769918, 0.4851499498], wood: [0.6307571530, 0.4564110339, 0.2746773064], shelfW: 0.43248, panelD: 0.3589 },
};

const M = { ivory: 0, frame: 1, wood: 2, print: 3, metal: 4, ink: 5, rubber: 6, edge: 7, mint: 8, blush: 9, paper: 10, book: 11, pencil: 12 };
const rgba = c => [...c.map(v => v / 255), 1];
// The originals store LINEAR vertex colours. Base-colour images are sRGB, and the
// game's loader decodes them. Encoding first is essential to preserve their colours.
const sourceRgb = c => c.map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

async function quietPaint(base, seed) {
  const tex = await paintTexture(base, { seed, size: 128, chips: 0.995, under: base });
  // A laminated reading surface has a fine, quiet finish rather than marble-like clouds.
  return { mime: 'image/jpeg', data: await sharp(tex.data).linear([0.23, 0.23, 0.23], base.map(n => n * 0.77)).jpeg({ quality: 92 }).toBuffer() };
}

function soft(mat, x, y, z, w, h, d, r = 0.009, fine = false) {
  w = Math.max(w, 0.0008); h = Math.max(h, 0.0008); d = Math.max(d, 0.0008);
  r = clamp(r, 0.00015, Math.min(w, h, d) / 2 - 0.0001);
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: fine ? 2 : 1, res: fine ? 0.38 : 1.5, uv: 0.60 });
}

function screw(x, y, z, face = '+z', radius = 0.008) {
  const axis = face.endsWith('x') ? 'x' : face.endsWith('y') || face === 'up' ? 'y' : 'z';
  const head = cylinder(M.metal, x, y, z, radius, 0.0024, { axis, seg: 8, res: 1, bevel: 0 });
  // The kit's z-axis placement reflects its basis; repair only our own screw heads.
  if (axis === 'z') for (let i = 0; i < head.indices.length; i += 3) [head.indices[i + 1], head.indices[i + 2]] = [head.indices[i + 2], head.indices[i + 1]];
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
  for (const sz of [-1, 1]) decal(M.ink, x, 0.006, z + sz * depth / 2, width * 0.62, 0.0010, sz > 0 ? '+z' : '-z');
}

function topBox(row, thickness) {
  const y = row.h - thickness / 2;
  soft(M.ivory, 0, y, 0, row.w, thickness, row.d, 0.012, true);
  // Same ivory on the same faces; only the fine edge-band joint is slightly shaded.
  for (const sz of [-1, 1]) decal(M.edge, 0, row.h - thickness + 0.014, sz * row.d / 2, row.w - 0.058, 0.0018, sz > 0 ? '+z' : '-z');
  for (const sx of [-1, 1]) decal(M.edge, sx * row.w / 2, row.h - thickness + 0.014, 0, row.d - 0.058, 0.0018, sx > 0 ? '+x' : '-x');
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

function makerMark(row, x) {
  // A small maker's badge on the front edge leaves the work surface clear.
  decal(M.print, x, row.h - 0.030, row.d / 2, 0.066, 0.024, '+z');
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
  // Two discreet under-top clips keep a shared pencil in reach of the sitter.
  const px = row.w * 0.16, pz = row.d / 2 - 0.043, py = legTop - 0.012;
  cylinder(M.pencil, px, py, pz, 0.0035, 0.126, { axis: 'x', seg: 6, res: 1 });
  cylinder(M.ink, px + 0.067, py, pz, 0.002, 0.008, { axis: 'x', seg: 6, res: 1 });
  for (const sx of [-1, 1]) {
    soft(M.metal, px + sx * 0.038, legTop - 0.008, pz, 0.007, 0.016, 0.014, 0.002);
    frontFastener(px + sx * 0.038, legTop - 0.007, pz + 0.007, 0.0025);
  }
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
  decal(M.print, 0, row.h, row.d * 0.27, 0.066, 0.024, 'up');
}

function shelfBooks(row, shelfW, floorY) {
  const side = row.short.includes('-side-'), x = -shelfW * 0.24;
  const w = side ? 0.145 : 0.205, d = side ? 0.110 : 0.150;
  const z = row.d * 0.40 - d / 2 - 0.014;
  for (let i = 0; i < 2; i++) {
    const xx = x + i * 0.012, zz = z - i * 0.006, y = floorY + 0.012 + i * 0.024, bw = w + i * 0.012;
    const mat = i ? M.blush : M.mint;
    soft(M.paper, xx, y, zz - 0.002, bw - 0.006, 0.018, d - 0.006, 0.002);
    for (const sy of [-1, 1]) soft(mat, xx, y + sy * 0.0105, zz, bw, 0.003, d, 0.001);
    soft(mat, xx, y, zz + d / 2 - 0.003, bw, 0.021, 0.006, 0.002);
    const cover = decal(M.book, xx, y + 0.01205, zz, bw - 0.004, d - 0.004, 'up');
    cover.uvs = [i / 2, 0.75, (i + 1) / 2, 0.75, (i + 1) / 2, 0, i / 2, 0];
    const spine = decal(M.book, xx, y, zz + d / 2 + 0.00005, bw - 0.007, 0.018, '+z');
    spine.uvs = [i / 2, 1, (i + 1) / 2, 1, (i + 1) / 2, 0.75, i / 2, 0.75];
    // Faint page divisions are on the exposed cut edges, with a soft ribbon marker.
    for (const sy of [-1, 1]) decal(M.edge, xx + bw / 2 - 0.003, y + sy * 0.003, zz - 0.002, d - 0.016, 0.00045, '+x');
  }
  soft(M.ink, x + 0.035, floorY + 0.025, z + d / 2 + 0.007, 0.007, 0.001, 0.023, 0.0003);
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
      { name: 'Original warm ivory laminate', texture: 0 },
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
      { name: 'Pencil lacquer', color: rgba(P.butter) },
    ],
    textures: [
      await quietPaint(ivory, 1271),
      await quietPaint(frame, 1272),
      await woodTexture({ ...WOODS.oak, base: wood }, { seed: 1273, size: 128, marks: true }),
      await labelTexture([
        { text: '온결 · 가구', size: 37, color: '#5c708c' },
      ], { width: 240, height: 88, out: [192, 72], paper: '#f2ead6', border: '#deccac', radius: 10 }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="256" height="256" fill="#b2decd"/><rect x="256" width="256" height="256" fill="#ecbec4"/><g fill="none" stroke="#5c708c" stroke-width="2"><rect x="12" y="12" width="232" height="168" rx="8"/><rect x="268" y="12" width="232" height="168" rx="8"/><path d="M0 192 H512 M0 250 H512"/></g><path d="M128 150 V109 M128 132 Q90 132 96 111 Q126 106 128 132 M128 120 Q163 120 157 99 Q131 96 128 120" fill="#bacca8" stroke="#5c708c" stroke-width="3"/><path d="M350 150 V113 L384 98 L418 113 V150 Z M375 150 V128 H392 V150" fill="#f2ead6" stroke="#5c708c" stroke-width="3"/><g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#5c708c"><text x="128" y="55" font-size="28">책과 쉼</text><text x="384" y="55" font-size="28">우리 동네</text><text x="128" y="82" font-size="13">함께 읽어요</text><text x="384" y="82" font-size="13">작은 이야기</text><text x="128" y="229" font-size="25">책과 쉼 · 01</text><text x="384" y="229" font-size="25">우리 동네 · 02</text></g><g stroke="#f2ead6" stroke-width="5"><path d="M19 200 V242 M237 200 V242 M275 200 V242 M493 200 V242"/></g></svg>`, 512, 256),
    ],
    bake: { strength: 0.37, far: 0.18 },
  };
}
