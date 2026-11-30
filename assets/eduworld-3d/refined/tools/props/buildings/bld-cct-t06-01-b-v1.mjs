// 자주식 주차빌딩 B: retain the original three open decks, pale columns, teal rails and flat roof.
// The small front-left stair / attendant bay gives the catalog entrance an actual door.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, brickTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 20 };
const paint = (mat, x, y, z, w, d) => decal(mat, x, y, z, w, d, 'up');

function hub(mat, x, y, z, r, sign) {
  const positions = [x, y, z], normals = [sign, 0, 0], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i <= 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    positions.push(x, y + r * c, z + r * s);
    normals.push(sign, 0, 0); uvs.push(0.5 + c / 2, 0.5 + s / 2);
    if (i < 8) indices.push(...(sign > 0 ? [0, i + 1, i + 2] : [0, i + 2, i + 1]));
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - 0.001, y - r, z - r], max: [x + 0.001, y + r, z + r] } });
}

// An opaque atlas face, kept within a half-pixel gutter to avoid adjacent signs bleeding.
function face(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [a, b, c, d] = rect.map((v, i) => (v + (i < 2 ? 0.5 : -0.5)) / 256);
  p.uvs = [a, d, c, d, c, b, a, b];
  return p;
}

// Low-cost tapered glazing, with normals recalculated after the top is pulled in.
function cabin(mat, x, y, z, w, h, d) {
  const p = box(mat, x, y, z, w, h, d);
  for (let i = 0; i < p.positions.length; i += 3) {
    if (p.positions[i + 1] > y) {
      p.positions[i] = x + (p.positions[i] - x) * 0.82;
      p.positions[i + 2] = z + (p.positions[i + 2] - z) * 0.68;
    }
  }
  for (let i = 0; i < 6; i++) {
    const base = i * 12, ids = p.indices.slice(i * 6, i * 6 + 3).map(v => v * 3);
    const a = [0, 1, 2].map(k => p.positions[ids[1] + k] - p.positions[ids[0] + k]);
    const b = [0, 1, 2].map(k => p.positions[ids[2] + k] - p.positions[ids[0] + k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n);
    for (let v = 0; v < 4; v++) {
      p.normals.splice(base + v * 3, 3, ...n.map(c => c / len));
      p.uvs.splice(i * 8 + v * 2, 2, ...[[0, 0], [1, 0], [0, 1], [1, 1]][v]);
    }
  }
  return p;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const EX = row.entrance.x, F = D / 2, B = -D / 2;
  const materials = [], textures = [];
  const color = (name, c, k) => materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, t) => {
    const texture = textures.length;
    textures.push(await t);
    return materials.push({ name, texture }) - 1;
  };

  const WALL = await tex('Warm cream rendered structure', plasterTexture(P.cream, { size: 128, seed: 106 }));
  const DECK = await tex('Fine concrete parking decks', concreteTexture(P.warmGrey, { size: 128, seed: 206 }));
  const BRICK = await tex('Sand brick service-core plinth', brickTexture(P.sand, { size: 128, rows: 10, mortar: P.cream, seed: 306 }));
  const GLASS = await tex('Opaque sky glazing', glassTexture({ size: 128, tint: P.sky, curtain: P.navy, seed: 406 }));
  const SIGN = await tex('자주식 주차빌딩 Korean fascia', drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">` +
    `<rect width="512" height="128" rx="10" fill="${ink(P.teal)}"/>` +
    `<rect x="7" y="7" width="498" height="114" rx="7" fill="none" stroke="${ink(P.cream)}" stroke-width="3"/>` +
    `<text x="256" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="51" fill="${ink(P.ivory)}">자주식 주차빌딩</text>` +
    `<text x="256" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${ink(P.cream)}">우리동네 · B동  /  24시간</text></svg>`, 512, 128));

  const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
  let atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${ink(P.ivory)}"/>`;
  const tile = (x, y, text, bg, fg, size) => `<rect x="${x + 1}" y="${y + 1}" width="62" height="62" rx="5" fill="${ink(bg)}"/>` +
    `<text x="${x + 32}" y="${y + 33 + size * 0.31}" ${font} font-size="${size}" fill="${ink(fg)}">${text}</text>`;
  atlas += tile(0, 0, 'P', P.teal, P.ivory, 54);
  for (let n = 1; n <= 3; n++) atlas += tile(n * 64, 0, n + 'F', P.cream, P.navy, 37);
  atlas += tile(0, 64, '입구', P.teal, P.ivory, 27);
  atlas += tile(64, 64, '출구', P.cream, P.navy, 27);
  atlas += tile(128, 64, '12-3', P.navy, P.ivory, 22);
  atlas += tile(192, 64, '관리실', P.cream, P.navy, 20);
  // A little occupied attendant room is drawn behind the opaque blue reflection.
  atlas += `<rect x="0" y="128" width="128" height="128" fill="${ink(P.sky)}"/>` +
    `<rect x="9" y="140" width="110" height="99" fill="${ink(P.cream)}"/>` +
    `<rect x="15" y="147" width="29" height="58" fill="${ink(P.sand)}"/>` +
    `<path d="M15 167H44 M15 187H44" stroke="${ink(P.navy)}" stroke-width="3"/>` +
    `<path d="M21 164V152 M28 164V151 M35 164V154 M22 184V173 M30 184V172" stroke="${ink(P.teal)}" stroke-width="4"/>` +
    `<rect x="46" y="204" width="69" height="8" fill="${ink(WOODS.oak.base)}"/>` +
    `<rect x="51" y="212" width="6" height="25" fill="${ink(P.navy)}"/>` +
    `<rect x="102" y="212" width="6" height="25" fill="${ink(P.navy)}"/>` +
    `<rect x="60" y="181" width="33" height="21" rx="3" fill="${ink(P.navy)}"/>` +
    `<rect x="64" y="185" width="25" height="12" fill="${ink(P.mint)}"/>` +
    `<rect x="75" y="199" width="4" height="6" fill="${ink(P.navy)}"/>` +
    `<rect x="100" y="192" width="10" height="11" fill="${ink(P.clay)}"/>` +
    `<path d="M105 193V177 M105 185L98 179 M105 184L112 176" stroke="${ink(P.sage)}" stroke-width="5"/>` +
    `<path d="M3 174L54 130H70L3 192 M75 253L127 209V221L91 253" fill="${ink(P.white)}" opacity=".22"/>` +
    `<rect x="129" y="129" width="126" height="126" rx="7" fill="${ink(P.cream)}" stroke="${ink(P.teal)}" stroke-width="3"/>` +
    `<rect x="133" y="134" width="118" height="29" rx="3" fill="${ink(P.teal)}"/>` +
    `<text x="192" y="156" ${font} font-size="21" fill="${ink(P.ivory)}">주차안내</text>` +
    `<text x="192" y="184" ${font} font-size="16" fill="${ink(P.navy)}">30분 500원</text>` +
    `<path d="M144 195H240" stroke="${ink(P.sand)}" stroke-width="2"/>` +
    `<text x="192" y="218" ${font} font-size="21" fill="${ink(P.teal)}">천천히</text>` +
    `<text x="192" y="243" ${font} font-size="13" fill="${ink(P.navy)}">CCTV · 안전주차</text></svg>`;
  const ATLAS = await tex('Parking wayfinding and occupied control room', drawing(atlas, 256, 256));

  const IVORY = color('Ivory slab nosings and window frames', P.ivory);
  const TEAL = color('Muted teal powder-coated rails', P.teal);
  const NAVY = color('Navy door and equipment trim', P.navy);
  const DARK = color('Charcoal rubber and vent recesses', P.charcoal, 0.82);
  const STEEL = color('Galvanised rain pipes and brackets', P.steel);
  const BUTTER = color('Warm safety yellow and door light', P.butter);
  const MINT = color('Mint compact car and recycling bin', P.mint);
  const PEACH = color('Peach compact car', P.peach);
  const LILAC = color('Lilac compact car', P.lilac);
  const CLAY = color('Terracotta pots', P.clay);
  const LEAF = color('Sage planting', P.sage);
  const WOOD = color('Oak bench slats', WOODS.oak.base);
  const CAR_GLASS = materials.push({ name: 'Deep blue opaque car windscreens', texture: 3, color: rgb(P.navy) }) - 1;

  const slabW = W - 0.15, slabD = D - 0.26;
  const frontRail = F - 0.27, rearRail = B + 0.22;
  const coreW = 1.85, coreD = 1.46, coreZ = F - 0.88, coreFront = coreZ + coreD / 2;
  const coreR = EX + coreW / 2;
  const levels = [0.2, 1.91, 3.46];

  roundedBox(DECK, 0, 0.1, 0, slabW, 0.2, slabD, 0.035, soft);
  // A small opening above the tall entrance prevents a parking slab cutting through the door.
  const rightEdge = slabW / 2, leftEdge = -slabW / 2, cutX = coreR + 0.06, cutZ = coreZ - coreD / 2 - 0.06;
  box(DECK, (cutX + rightEdge) / 2, 1.83, 0, rightEdge - cutX, 0.16, slabD, { res: 1.4 });
  box(DECK, (leftEdge + cutX) / 2, 1.83, (-slabD / 2 + cutZ) / 2, cutX - leftEdge, 0.16, cutZ + slabD / 2);
  box(DECK, 0, 3.38, 0, slabW, 0.16, slabD, { res: 1.4 });
  // The low mechanical roof has the same flat silhouette and exact overall extents as the original.
  roundedBox(WALL, 0, H - 0.23, 0, W, 0.16, D, 0.035, soft);
  for (const s of [-1, 1]) {
    box(IVORY, 0, H - 0.075, s * (F - 0.055), W, 0.15, 0.11);
    box(IVORY, s * (W / 2 - 0.055), H - 0.075, 0, 0.11, 0.15, D - 0.22);
  }

  // Original 4 x 2 column grid, with cream nosings on each projecting slab.
  const xs = [-3.18, -1.06, 1.06, 3.18], zs = [B + 0.39, F - 0.44];
  for (let f = 0; f < 3; f++) {
    const bottom = levels[f], top = f < 2 ? [1.75, 3.3][f] : H - 0.31;
    for (const x of xs) for (const z of zs) box(WALL, x, (bottom + top) / 2, z, 0.18, top - bottom, 0.18);
    for (const z of [-slabD / 2, slabD / 2]) {
      if (f === 1 && z > 0) box(IVORY, (cutX + rightEdge) / 2, bottom - 0.045, z, rightEdge - cutX, 0.065, 0.055);
      else box(IVORY, 0, bottom - 0.045, z, slabW, 0.065, 0.055);
    }
    for (const s of [-1, 1]) box(IVORY, s * (slabW / 2 - 0.025), bottom - 0.045, 0, 0.05, 0.065, slabD);

    const railY = bottom + 0.79;
    const start = f ? coreR + 0.03 : 2.84, end = slabW / 2 - 0.02;
    box(TEAL, (start + end) / 2, railY, frontRail, end - start, 0.13, 0.085);
    if (f) box(IVORY, (start + end) / 2, bottom + 0.34, frontRail, end - start, 0.055, 0.06);
    box(TEAL, 0, railY, rearRail, slabW - 0.04, 0.13, 0.085);
    box(IVORY, 0, bottom + 0.34, rearRail, slabW - 0.08, 0.055, 0.06);
    for (const x of [-3.17, -2.11, -1.05, 0, 1.05, 2.11, 3.17]) {
      box(STEEL, x, bottom + 0.53, rearRail, 0.035, 0.52, 0.035);
      if (f && x > coreR + 0.1) box(STEEL, x, bottom + 0.53, frontRail, 0.035, 0.52, 0.035);
    }
    for (const s of [-1, 1]) {
      box(TEAL, s * (W / 2 - 0.2), railY, 0, 0.07, 0.11, D - 0.53);
      box(IVORY, s * (W / 2 - 0.2), bottom + 0.34, 0, 0.05, 0.05, D - 0.53);
      for (const z of [-1.45, 0, 1.45]) box(STEEL, s * (W / 2 - 0.2), bottom + 0.53, z, 0.035, 0.52, 0.035);
    }
    // Floor number plaques are fastened to the end columns, on both street elevations.
    for (const s of [-1, 1]) {
      box(NAVY, 3.18, bottom + 1.12, s > 0 ? zs[1] + 0.105 : zs[0] - 0.105, 0.37, 0.34, 0.045);
      face(ATLAS, 3.18, bottom + 1.12, s > 0 ? zs[1] + 0.13 : zs[0] - 0.13, 0.35, 0.32, s > 0 ? '+z' : '-z', [(f + 1) * 64, 0, (f + 2) * 64, 64]);
    }
  }

  // Modest rendered stair core, sand-brick plinth and a readable front door.
  box(WALL, EX, 2.45, coreZ, coreW, 4.50, coreD, { res: 0.75 });
  box(BRICK, EX, 0.42, coreZ, coreW + 0.018, 0.44, coreD + 0.018, { uv: 1.3 });
  const doorZ = coreFront + 0.031, doorBottom = 0.22, doorH = 1.87;
  roundedBox(NAVY, EX, doorBottom + doorH / 2, doorZ, 0.91, doorH, 0.065, 0.025, soft);
  box(TEAL, EX, 0.48, doorZ + 0.04, 0.79, 0.44, 0.025);
  face(ATLAS, EX, 1.32, doorZ + 0.046, 0.77, 1.12, '+z', [0, 128, 128, 256]);
  box(IVORY, EX, 0.75, doorZ + 0.058, 0.79, 0.045, 0.03);
  box(IVORY, EX, 1.91, doorZ + 0.058, 0.79, 0.065, 0.03);
  for (const s of [-1, 1]) box(IVORY, EX + s * 0.405, 1.15, doorZ + 0.058, 0.035, 1.72, 0.03);
  box(BUTTER, EX + 0.27, 1.05, doorZ + 0.094, 0.035, 0.27, 0.04);
  for (const y of [0.95, 1.15]) box(STEEL, EX + 0.27, y, doorZ + 0.074, 0.035, 0.025, 0.045);
  face(ATLAS, EX, 1.75, doorZ + 0.068, 0.44, 0.145, '+z', [192, 64, 256, 128]);
  // Catalog entrance marker is 5 cm outside the nominal footprint; the threshold reaches that footprint edge.
  box(DECK, EX, 0.05, F - 0.10, 1.13, 0.10, 0.20);
  box(DECK, EX, 0.15, F - 0.235, 1.00, 0.10, 0.19);
  box(BUTTER, EX, 0.103, F - 0.025, 1.07, 0.006, 0.035);
  box(BUTTER, EX, 0.203, F - 0.16, 0.95, 0.006, 0.035);

  // Mint canopy with a cream edge, two supported brackets and a warm porch lamp.
  roundedBox(TEAL, EX, 2.19, F - 0.215, 1.39, 0.11, 0.40, 0.025, soft);
  box(IVORY, EX, 2.145, F - 0.03, 1.32, 0.055, 0.035);
  for (const s of [-1, 1]) {
    const p = box(STEEL, EX + s * 0.52, 2.035, coreFront + 0.03, 0.035, 0.28, 0.035);
    transform(p, { rotX: -36, about: [EX + s * 0.52, 2.035, coreFront + 0.03] });
  }
  box(NAVY, EX + 0.65, 1.96, coreFront + 0.055, 0.17, 0.24, 0.10);
  box(BUTTER, EX + 0.65, 1.96, coreFront + 0.112, 0.125, 0.16, 0.025);
  box(IVORY, EX + 0.65, 2.105, coreFront + 0.06, 0.22, 0.055, 0.16);

  function frontWindow(x, y, w, h) {
    box(NAVY, x, y, coreFront + 0.018, w + 0.09, h + 0.09, 0.045);
    decal(GLASS, x, y, coreFront + 0.043, w, h, '+z');
    for (const s of [-1, 1]) box(IVORY, x + s * (w / 2 + 0.005), y, coreFront + 0.061, 0.045, h + 0.07, 0.045);
    for (const s of [-1, 1]) box(IVORY, x, y + s * (h / 2 + 0.005), coreFront + 0.061, w + 0.08, 0.045, 0.045);
    box(IVORY, x, y, coreFront + 0.064, 0.035, h, 0.045);
    box(IVORY, x, y - h / 2 - 0.05, coreFront + 0.065, w + 0.19, 0.065, 0.15);
  }
  frontWindow(EX, 3.82, 1.12, 0.62);
  frontWindow(EX - 0.67, 1.26, 0.27, 0.58);
  // An office side window shows a desk, monitor, files and potted plant behind its reflection.
  box(NAVY, coreR + 0.025, 1.40, coreZ - 0.08, 0.045, 0.77, 0.91);
  face(ATLAS, coreR + 0.051, 1.40, coreZ - 0.08, 0.81, 0.67, '+x', [0, 128, 128, 256]);
  box(IVORY, coreR + 0.08, 1.01, coreZ - 0.08, 0.15, 0.065, 1.00);
  box(IVORY, coreR + 0.066, 1.40, coreZ - 0.08, 0.035, 0.72, 0.035);

  roundedBox(TEAL, EX, 2.74, coreFront + 0.04, 0.67, 0.66, 0.08, 0.03, soft);
  face(ATLAS, EX, 2.74, coreFront + 0.083, 0.61, 0.60, '+z', [0, 0, 64, 64]);
  face(ATLAS, EX - 0.67, 1.88, coreFront + 0.028, 0.29, 0.20, '+z', [128, 64, 192, 128]);
  box(NAVY, EX + 0.67, 1.18, coreFront + 0.038, 0.35, 0.50, 0.06);
  face(ATLAS, EX + 0.67, 1.18, coreFront + 0.071, 0.32, 0.46, '+z', [128, 128, 256, 256]);
  for (const x of [-0.95, 2.10]) box(STEEL, x, 4.66, F - 0.12, 0.055, 0.23, 0.07);
  roundedBox(IVORY, 0.58, 4.43, F - 0.055, 4.33, 0.47, 0.095, 0.035, soft);
  decal(SIGN, 0.58, 4.43, F - 0.005, 4.19, 0.41, '+z');
  // A parking pictogram at the rear makes both views legible.
  box(TEAL, -2.12, 4.47, B + 0.18, 0.59, 0.56, 0.06);
  face(ATLAS, -2.12, 4.47, B + 0.148, 0.55, 0.52, '-z', [0, 0, 64, 64]);
  box(STEEL, 0, 1.64, B + 0.16, 0.045, 0.24, 0.045);
  roundedBox(TEAL, 0, 1.38, B + 0.14, 0.91, 0.33, 0.06, 0.025, soft);
  face(ATLAS, 0, 1.38, B + 0.108, 0.84, 0.27, '-z', [64, 64, 128, 128]);

  // Rubber column guards and broad painted warnings remain visible at street distance.
  for (const x of [1.06, 3.18]) {
    box(DARK, x, 0.45, zs[1], 0.195, 0.50, 0.195);
    for (const y of [0.30, 0.44, 0.58]) {
      const p = decal(BUTTER, x, y, zs[1] + 0.099, 0.16, 0.055, '+z');
      transform(p, { rotZ: -32, about: [x, y, zs[1] + 0.099] });
    }
  }

  // Parking bay lines, concrete wheel stops, and four small unbranded cars.
  for (let f = 0; f < 3; f++) {
    const y = levels[f];
    for (const x of [-2.12, 0, 2.12]) {
      for (const s of [-1, 1]) paint(IVORY, x + s * 0.76, y + 0.006, -1.30, 0.045, 2.07);
      paint(IVORY, x, y + 0.006, -2.32, 1.54, 0.045);
      box(DARK, x, y + 0.065, -2.17, 0.81, 0.13, 0.13);
      paint(BUTTER, x, y + 0.134, -2.17, 0.65, 0.10);
    }
    for (const x of [0, 2.12]) for (const s of [-1, 1]) paint(IVORY, x + s * 0.76, y + 0.006, 1.17, 0.045, 1.78);
  }
  function car(x, floor, z, body) {
    roundedBox(body, x, floor + 0.37, z, 1.12, 0.35, 2.04, 0.085, soft);
    cabin(CAR_GLASS, x, floor + 0.70, z - 0.09, 1.00, 0.40, 1.13);
    box(body, x, floor + 0.92, z - 0.09, 0.86, 0.065, 0.79);
    for (const s of [-1, 1]) {
      for (const dz of [-0.64, 0.64]) {
        cylinder(DARK, x + s * 0.54, floor + 0.19, z + dz, 0.19, 0.14, { ...tube, axis: 'x' });
        hub(STEEL, x + s * 0.617, floor + 0.19, z + dz, 0.085, s);
      }
      box(body, x + s * 0.47, floor + 0.72, z - 0.09, 0.045, 0.32, 0.065);
      box(STEEL, x + s * 0.568, floor + 0.49, z - 0.05, 0.018, 0.035, 0.19);
      decal(BUTTER, x + s * 0.365, floor + 0.41, z + 1.027, 0.19, 0.10, '+z');
      decal(CLAY, x + s * 0.365, floor + 0.41, z - 1.027, 0.17, 0.075, '-z');
    }
    decal(NAVY, x, floor + 0.29, z + 1.028, 0.44, 0.09, '+z');
    decal(IVORY, x, floor + 0.30, z + 1.031, 0.24, 0.065, '+z');
    decal(IVORY, x, floor + 0.31, z - 1.028, 0.24, 0.065, '-z');
  }
  car(1.98, 0.2, 0.60, PEACH);
  car(0.03, 1.91, 1.12, MINT);
  car(1.99, 3.46, 1.06, BUTTER);
  car(-2.04, 3.46, -1.20, LILAC);

  // Barrier, ticket pedestal, lane arrow and protective yellow bollards.
  roundedBox(TEAL, -0.81, 0.65, F - 0.66, 0.28, 0.90, 0.28, 0.035, soft);
  box(NAVY, -0.81, 0.87, F - 0.511, 0.17, 0.19, 0.02);
  face(ATLAS, -0.81, 0.88, F - 0.498, 0.16, 0.17, '+z', [0, 64, 64, 128]);
  box(IVORY, 0.31, 0.99, F - 0.67, 2.21, 0.08, 0.065);
  for (let x = -0.62; x < 1.38; x += 0.39) decal(BUTTER, x, 0.99, F - 0.632, 0.16, 0.075, '+z');
  for (const x of [-1.12, 1.63]) {
    cylinder(BUTTER, x, 0.45, F - 0.49, 0.065, 0.50, tube);
    cylinder(NAVY, x, 0.57, F - 0.49, 0.069, 0.085, tube);
  }
  box(BUTTER, 0.36, 0.207, 0.11, 0.10, 0.014, 0.60);
  for (const s of [-1, 1]) {
    const p = box(BUTTER, 0.36 + s * 0.105, 0.208, -0.18, 0.07, 0.016, 0.32);
    transform(p, { rotY: s * 45, about: [0.36 + s * 0.105, 0.208, -0.18] });
  }

  // Wall-mounted AC is carried by two L brackets, with a low-segment fan grille.
  const acX = coreR + 0.18, acY = 2.55, acZ = coreZ - 0.10;
  box(IVORY, acX, acY, acZ, 0.32, 0.44, 0.64);
  for (const s of [-1, 1]) {
    box(STEEL, coreR + 0.18, acY - 0.25, acZ + s * 0.24, 0.39, 0.035, 0.045);
    box(STEEL, coreR + 0.025, acY - 0.18, acZ + s * 0.24, 0.035, 0.20, 0.045);
  }
  cylinder(NAVY, acX + 0.166, acY, acZ - 0.10, 0.153, 0.025, { ...tube, axis: 'x' });
  cylinder(STEEL, acX + 0.182, acY, acZ - 0.10, 0.11, 0.015, { ...tube, axis: 'x' });
  for (const z of [-0.15, -0.075, 0, 0.075, 0.15]) box(IVORY, acX + 0.195, acY, acZ - 0.10 + z, 0.018, 0.27, 0.018);
  for (let i = 0; i < 4; i++) box(NAVY, acX + 0.166, acY - 0.10 + i * 0.066, acZ + 0.21, 0.018, 0.018, 0.12);

  // Rainwater pipes touch the rear gutter and discharge just above the slab.
  box(STEEL, 0, H - 0.32, B + 0.14, W - 0.22, 0.08, 0.11);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.22), z = B + 0.20;
    cylinder(STEEL, x, 2.45, z, 0.045, 4.50, { ...tube, caps: false });
    cylinder(STEEL, x, 4.71, z - 0.035, 0.045, 0.16, { ...tube, axis: 'z', caps: false });
    for (const y of [0.56, 2.35, 4.20]) box(NAVY, x, y, z, 0.12, 0.045, 0.10);
    cylinder(STEEL, x, 0.25, z - 0.06, 0.045, 0.18, { ...tube, axis: 'z', caps: false });
  }
  for (const x of [-1.8, 1.4]) {
    box(DARK, x, H - 0.11, -0.50, 0.57, 0.08, 0.48);
    roundedBox(STEEL, x, H - 0.035, -0.50, 0.73, 0.07, 0.65, 0.025, soft);
    for (const z of [-0.64, -0.45]) box(IVORY, x, H - 0.105, z, 0.59, 0.025, 0.025);
  }

  // A small street-facing bench, planter, terracotta pot and paired sorting bins.
  for (const x of [2.10, 2.79]) for (const z of [2.24, 2.48]) box(NAVY, x, 0.32, z, 0.045, 0.24, 0.045);
  for (const z of [2.22, 2.34, 2.46]) box(WOOD, 2.445, 0.46, z, 0.92, 0.055, 0.095);
  for (const y of [0.65, 0.78]) box(WOOD, 2.445, y, 2.19, 0.92, 0.095, 0.035);
  for (const x of [2.10, 2.79]) box(NAVY, x, 0.60, 2.19, 0.04, 0.40, 0.04);
  roundedBox(CLAY, 3.27, 0.37, 1.77, 0.43, 0.34, 0.52, 0.025, soft);
  box(DARK, 3.27, 0.545, 1.77, 0.36, 0.016, 0.45);
  for (const [z, r, h] of [[1.65, 0.17, 0.34], [1.85, 0.15, 0.26]]) {
    roundedBox(z < 1.8 ? LEAF : TEAL, 3.27, 0.54 + h / 2, z, r * 2, h, r * 2, 0.115, soft);
  }
  cylinder(CLAY, -3.31, 0.35, 2.11, 0.16, 0.30, tube);
  roundedBox(LEAF, -3.31, 0.68, 2.11, 0.38, 0.37, 0.38, 0.13, soft);
  for (const [z, m] of [[-0.20, MINT], [-0.66, NAVY]]) {
    box(m, -3.20, 0.45, z, 0.35, 0.50, 0.33);
    box(IVORY, -3.20, 0.72, z, 0.39, 0.055, 0.37);
    box(DARK, -3.20, 0.64, z + 0.174, 0.18, 0.075, 0.018);
  }
  return { materials, textures, bake: { rays: 48, far: 1.05, strength: 0.47 } };
}
