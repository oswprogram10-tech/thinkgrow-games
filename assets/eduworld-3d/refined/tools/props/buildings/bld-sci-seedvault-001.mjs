// 식물 종자 보존소 & 크라이오 뱅크: preserve the squat main hall, low gabled
// cold-room wing, rooftop cryogenic tower and paired street-side dewars.
import { box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, sidingTexture, roofTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgba = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 2 };
const small = { seg: 1, res: 6 };

function taper(material, x, y, z, bottom, top, h, seg = 10) {
  const part = cylinder(material, x, y, z, bottom, h, { seg, res: 8 });
  const slope = (bottom - top) / h;
  for (let i = 0; i < part.positions.length; i += 3) {
    const t = (part.positions[i + 1] - y + h / 2) / h;
    const k = 1 + (top / bottom - 1) * t;
    part.positions[i] = x + (part.positions[i] - x) * k;
    part.positions[i + 2] = z + (part.positions[i + 2] - z) * k;
    if (Math.abs(part.normals[i + 1]) < 0.01) {
      const n = Math.hypot(1, slope);
      part.normals[i] /= n;
      part.normals[i + 1] = slope / n;
      part.normals[i + 2] /= n;
    }
  }
  return part;
}

function signAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const font = 'WenQuanYi Zen Hei';
  const text = (x, y, value, size, color = 'charcoal', extra = '') =>
    `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${c[color]}" ${extra}>${value}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c.cream}"/>`;
  // Main Korean sign [0,0,512,120].
  svg += `<rect x="3" y="3" width="506" height="114" rx="12" fill="${c.navy}"/><rect x="10" y="10" width="492" height="100" rx="8" fill="none" stroke="${c.brass}" stroke-width="4"/>`;
  svg += `<ellipse cx="49" cy="58" rx="14" ry="23" fill="${c.butter}"/><path d="M48 35l-3-18m12 22 12-11M39 51 25 43m16 19-18 8m28 1 8 15" fill="none" stroke="${c.mint}" stroke-width="5" stroke-linecap="round"/>`;
  svg += text(286, 54, '식물 종자 보존소', 37, 'ivory', 'text-anchor="middle" font-weight="bold"');
  svg += text(286, 91, '&amp; 크라이오 뱅크 · ARGON v2', 25, 'butter', 'text-anchor="middle"');
  // Opaque seed-room window illustration [0,128,256,200].
  svg += `<rect x="0" y="128" width="256" height="200" fill="${c.sky}"/><rect x="13" y="145" width="230" height="167" fill="${c.navy}"/>`;
  svg += `<path d="M18 198H238M18 260H238" stroke="${c.brass}" stroke-width="8"/>`;
  for (let shelf = 0; shelf < 2; shelf++) for (let i = 0; i < 6; i++) {
    const x = 27 + i * 35, y = 169 + shelf * 63 + (i % 2) * 4;
    svg += `<rect x="${x}" y="${y}" width="23" height="27" rx="4" fill="${i % 3 === 0 ? c.mint : c.ivory}" stroke="${c.steel}" stroke-width="2"/><rect x="${x + 4}" y="${y - 6}" width="15" height="7" rx="2" fill="${c.brass}"/><path d="M${x + 6} ${y + 14}h11" stroke="${c.teal}" stroke-width="3"/>`;
  }
  svg += `<path d="M6 130h33L5 304v-50l28-124h22L8 316Z" fill="${c.white}" opacity=".20"/>`;
  // Cold-room racks and seed canisters [256,128,256,200].
  svg += `<rect x="256" y="128" width="256" height="200" fill="${c.sky}"/><rect x="269" y="145" width="230" height="167" fill="${c.charcoal}"/>`;
  for (let i = 0; i < 4; i++) {
    const x = 281 + i * 52;
    svg += `<rect x="${x}" y="163" width="40" height="133" rx="4" fill="${i % 2 ? c.navy : c.teal}" stroke="${c.steel}" stroke-width="3"/><path d="M${x + 4} 190h32M${x + 4} 220h32M${x + 4} 250h32M${x + 4} 280h32" stroke="${c.ivory}" stroke-width="4"/>`;
    for (let j = 0; j < 4; j++) svg += `<circle cx="${x + 12 + (j % 2) * 15}" cy="${181 + j * 30}" r="5" fill="${j % 2 ? c.butter : c.mint}"/>`;
  }
  svg += `<path d="M262 130h30L260 311v-52l26-129h18L263 316Z" fill="${c.white}" opacity=".20"/>`;
  // Number plate [0,344,128,64], room plaque [136,344,184,64], open [328,344,184,64].
  svg += `<rect x="0" y="344" width="128" height="64" rx="7" fill="${c.navy}"/>` + text(64, 388, '12-3', 34, 'ivory', 'text-anchor="middle" font-weight="bold"');
  svg += `<rect x="136" y="344" width="184" height="64" rx="7" fill="${c.teal}"/>` + text(228, 385, '저온 보존실', 25, 'ivory', 'text-anchor="middle"');
  svg += `<rect x="328" y="344" width="184" height="64" rx="7" fill="${c.ivory}" stroke="${c.brass}" stroke-width="3"/>` + text(420, 385, '영업중 · 견학 안내', 20, 'navy', 'text-anchor="middle"');
  // Small illustrated seed packet and a service label.
  svg += `<rect x="0" y="416" width="256" height="96" rx="8" fill="${c.mint}"/><path d="M27 434h51l-5 62H32Z" fill="${c.cream}" stroke="${c.brass}" stroke-width="3"/><path d="M40 478q7-31 23-25q-2 19-23 25m3 0q-3-17-14-18q1 15 14 18" fill="${c.sage}"/>`;
  svg += text(166, 456, '토종씨앗 보존', 22, 'navy', 'text-anchor="middle"') + text(166, 484, '씨앗을 미래로', 18, 'navy', 'text-anchor="middle"');
  svg += `<rect x="264" y="416" width="248" height="96" rx="8" fill="${c.navy}"/><path d="M281 438h210M281 487h210" stroke="${c.teal}" stroke-width="4"/>`;
  svg += text(388, 466, 'ARGON · －196°C', 23, 'ivory', 'text-anchor="middle" font-weight="bold"');
  return svg + '</svg>';
}

function art(material, region, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, uw, vh] = region.map((n) => n / 512);
  p.uvs = [u, v + vh, u + uw, v + vh, u + uw, v, u, v];
  return p;
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.ivory, { size: 128, seed: 612 }),
    await sidingTexture(P.sky, { size: 128, boards: 9, seed: 614 }),
    await roofTexture(P.navy, { size: 128, rows: 9, seed: 616 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 618 }),
    await concreteTexture(P.warmGrey, { size: 128, joint: 0.55, seed: 620 }),
    await drawing(signAtlas(), 512, 512),
  ];
  const materials = [];
  const tex = (name, texture) => materials.push({ name, texture }) - 1;
  const solid = (name, color) => materials.push({ name, color: rgba(color) }) - 1;
  const WALL = tex('Warm ivory rendered walls', 0);
  const WING = tex('Cold-room blue lap siding', 1);
  const ROOF = tex('Slate blue roof tiles', 2);
  const GLASS = tex('Opaque reflected glass', 3);
  const PAVE = tex('Concrete forecourt and sills', 4);
  const ATLAS = tex('Korean signs and seed-bank window displays', 5);
  const IVORY = solid('Ivory trim', P.ivory);
  const CREAM = solid('Warm cream', P.cream);
  const SKY = solid('Powder blue', P.sky);
  const MINT = solid('Mint enamel', P.mint);
  const TEAL = solid('Cryogenic teal', P.teal);
  const NAVY = solid('Deep blue metal', P.navy);
  const CHARCOAL = solid('Charcoal steel', P.charcoal);
  const STEEL = solid('Galvanized steel', P.steel);
  const BRASS = solid('Warm brass', P.brass);
  const BUTTER = solid('Warm entry light', P.butter);
  const SAGE = solid('Sage green', P.sage);
  const CLAY = solid('Terracotta', P.clay);
  const DARK = solid('Dark seals', P.charcoal);
  const B = (m, ...args) => box(m, ...args);
  const R = (m, x, y, z, w, h, d, r = 0.035) => roundedBox(m, x, y, z, w, h, d, r, small);
  const C = (m, x, y, z, radius, length, options = {}) => cylinder(m, x, y, z, radius, length, { seg: 10, res: 8, ...options });

  // Full catalog footprint: the raised stone pad remains exactly 5.3 x 4.9 m.
  B(PAVE, 0, 0.075, 0, row.w, 0.15, row.d, { uv: 1.6 });
  B(IVORY, 0, 0.158, 0, row.w - 0.12, 0.025, row.d - 0.12);
  B(PAVE, 0, 0.179, 0, row.w - 0.25, 0.018, row.d - 0.25);
  // Main hall and its original flat dark roof cap.
  B(PAVE, -0.82, 0.31, -0.32, 3.64, 0.27, 3.88, { uv: 1.3 });
  B(WALL, -0.82, 1.77, -0.32, 3.42, 2.70, 3.62, { uv: 1.7, res: 1.35 });
  B(IVORY, -0.82, 0.55, -0.32, 3.48, 0.10, 3.68);
  B(TEAL, -0.82, 1.89, -0.32, 3.48, 0.11, 3.68);
  B(BRASS, -0.82, 1.965, -0.32, 3.50, 0.035, 3.70);
  R(CHARCOAL, -0.82, 3.19, -0.32, 3.62, 0.25, 3.90, 0.045);
  B(NAVY, -0.82, 3.33, -0.32, 3.50, 0.055, 3.78);

  // Original low blue cold-room wing with its compact front gable.
  B(PAVE, 1.60, 0.28, -0.34, 1.97, 0.20, 3.55);
  B(WING, 1.60, 1.00, -0.34, 1.89, 1.48, 3.47, { uv: 1.3, res: 1.35 });
  B(SAGE, 1.60, 0.48, -0.34, 1.92, 0.09, 3.50);
  B(TEAL, 1.60, 1.73, -0.34, 1.96, 0.10, 3.56);
  prism(ROOF, WING, 1.60, 1.77, -0.34, 1.82, 3.43, 0.72, { ridge: 'z', slab: 0.10, uv: 1.1, res: 0.7 });
  B(NAVY, 1.60, 1.80, -0.34, 1.83, 0.06, 3.42);

  // A compact, street-readable atlas sign sits above the front windows.
  R(TEAL, -0.91, 2.67, 1.535, 2.91, 0.70, 0.12, 0.04);
  art(ATLAS, [0, 0, 512, 120], -0.91, 2.67, 1.603, 2.77, 0.61);
  for (const x of [-2.16, 0.34]) {
    B(STEEL, x, 3.025, 1.49, 0.055, 0.20, 0.16);
    B(BUTTER, x, 2.935, 1.59, 0.10, 0.025, 0.08);
  }

  // Framed windows: seed shelves at the left, cryogenic racks in the low wing.
  function window(face, x, y, z, w, h, region = null, mullion = true) {
    const side = face === '+x' || face === '-x';
    const s = face === '+x' || face === '+z' ? 1 : -1;
    const borderDepth = 0.085;
    B(NAVY, x, y, z, side ? borderDepth : w + 0.12, h + 0.12, side ? w + 0.12 : borderDepth);
    const px = x + (side ? s * 0.047 : 0), pz = z + (side ? 0 : s * 0.047);
    if (region) art(ATLAS, region, px, y, pz, w, h, face);
    else decal(GLASS, px, y, pz, w, h, face);
    const frame = IVORY, railDepth = 0.075;
    for (const a of [-1, 1]) {
      B(frame, x + (side ? s * 0.06 : a * (w / 2 + 0.025)), y, z + (side ? a * (w / 2 + 0.025) : s * 0.06), side ? railDepth : 0.045, h + 0.07, side ? 0.045 : railDepth);
      B(frame, x + (side ? s * 0.06 : 0), y + a * (h / 2 + 0.025), z + (side ? 0 : s * 0.06), side ? railDepth : w + 0.07, 0.045, side ? w + 0.07 : railDepth);
    }
    if (mullion) B(TEAL, x + (side ? s * 0.068 : 0), y, z + (side ? 0 : s * 0.068), side ? 0.045 : 0.035, h, 0.035);
    B(PAVE, x + (side ? s * 0.02 : 0), y - h / 2 - 0.075, z + (side ? 0 : s * 0.035), side ? 0.16 : w + 0.20, 0.08, side ? w + 0.20 : 0.18);
  }
  window('+z', -1.66, 1.22, 1.505, 1.30, 1.18, [0, 128, 256, 200], false);
  window('+z', 1.60, 1.01, 1.438, 1.42, 0.91, [256, 128, 256, 200], false);
  // Secondary side and rear windows imply the seed-cleaning and archive rooms.
  window('-x', -2.535, 1.32, -0.65, 0.86, 1.04, null, true);
  window('+x', 0.905, 1.28, -0.73, 0.78, 1.05, null, true);
  for (const x of [-1.75, -0.63]) window('-z', x, 1.55, -2.145, 0.78, 1.10, null, true);
  window('-z', 1.57, 1.00, -2.085, 1.08, 0.84, [256, 128, 256, 200], false);

  // A real service door on the rear archive wall makes the blank elevation functional.
  B(CHARCOAL, 0.39, 1.12, -2.168, 0.94, 1.78, 0.08);
  B(TEAL, 0.39, 1.12, -2.215, 0.82, 1.66, 0.035);
  decal(GLASS, 0.39, 1.34, -2.237, 0.65, 0.92, '-z');
  B(BRASS, 0.65, 1.07, -2.256, 0.30, 0.035, 0.02);
  B(CHARCOAL, 0.65, 1.07, -2.237, 0.035, 0.08, 0.025);
  B(PAVE, 0.39, 0.215, -2.285, 1.16, 0.08, 0.27);
  art(ATLAS, [136, 344, 184, 64], 0.39, 1.86, -2.227, 0.48, 0.18, '-z');

  // Porch enclosure reaches the specified centered front entrance at (0, 2.45).
  B(PAVE, 0, 0.245, 1.80, 1.48, 0.13, 1.10);
  B(IVORY, 0, 0.325, 1.80, 1.34, 0.045, 1.02);
  for (const x of [-0.65, 0.65]) {
    B(TEAL, x, 1.25, 1.80, 0.075, 1.88, 1.02);
    decal(GLASS, x + Math.sign(x) * 0.043, 1.25, 1.80, 0.70, 1.57, x > 0 ? '+x' : '-x');
    B(IVORY, x, 1.25, 1.80, 0.035, 1.72, 1.02);
    B(IVORY, x, 2.20, 1.80, 0.075, 0.07, 1.02);
  }
  // Door frame, opaque glass leaf and brass push bar.
  B(CHARCOAL, 0, 1.24, 2.365, 1.18, 2.02, 0.08);
  B(TEAL, 0, 1.25, 2.414, 1.06, 1.91, 0.035);
  decal(GLASS, 0, 1.30, 2.435, 0.91, 1.73, '+z');
  B(IVORY, 0, 0.43, 2.432, 0.99, 0.15, 0.025);
  B(BRASS, 0.32, 1.14, 2.435, 0.46, 0.035, 0.02);
  B(CHARCOAL, 0.32, 1.14, 2.421, 0.035, 0.08, 0.03);
  // Entry step and accessible low landing, both inside the catalog footprint.
  B(PAVE, 0, 0.205, 2.22, 1.62, 0.08, 0.34);
  B(IVORY, 0, 0.257, 2.31, 1.38, 0.035, 0.20);
  B(PAVE, 0, 0.275, 2.39, 1.22, 0.05, 0.10);
  // Shallow striped canopy, door lamp, number plate, and welcome decal.
  R(NAVY, 0, 2.34, 1.91, 1.65, 0.13, 0.93, 0.03);
  for (let i = 0; i < 9; i++) B(i % 2 ? IVORY : TEAL, -0.72 + i * 0.18, 2.405, 2.365, 0.18, 0.10, 0.045);
  for (const x of [-0.55, 0.55]) {
    const brace = B(STEEL, x, 2.16, 1.95, 0.035, 0.035, 0.68);
    transform(brace, { rotX: -19, about: [x, 2.16, 1.95] });
  }
  B(NAVY, -0.72, 2.01, 2.30, 0.16, 0.30, 0.12);
  R(BUTTER, -0.72, 2.01, 2.37, 0.11, 0.19, 0.045, 0.02);
  B(NAVY, 0.70, 1.98, 2.37, 0.32, 0.22, 0.045);
  art(ATLAS, [0, 344, 128, 64], 0.70, 1.98, 2.397, 0.29, 0.19);
  art(ATLAS, [328, 344, 184, 64], 0, 1.70, 2.439, 0.65, 0.22);

  // Paired Dewar vessels: a signature street prop from the original.
  for (const [i, x] of [1.12, 2.05].entries()) {
    B(PAVE, x, 0.245, 1.92, 0.61, 0.12, 0.61);
    C(CHARCOAL, x, 0.345, 1.92, 0.255, 0.10);
    C(IVORY, x, 0.87, 1.92, 0.235, 1.02, { seg: 12, res: 0.11 });
    C(TEAL, x, 0.60, 1.92, 0.252, 0.105, { seg: 12, res: 0.1 });
    C(TEAL, x, 1.12, 1.92, 0.252, 0.09, { seg: 12, res: 0.1 });
    C(CHARCOAL, x, 1.41, 1.92, 0.24, 0.10, { seg: 12, res: 0.1 });
    taper(CHARCOAL, x, 1.53, 1.92, 0.22, 0.035, 0.18, 12);
    C(i ? BRASS : MINT, x, 1.665, 1.92, 0.045, 0.12, { seg: 8, res: 0.06 });
    B(IVORY, x, 0.87, 2.165, 0.13, 0.22, 0.012);
  }

  // Tower plinth and stacked thermal-shell silhouette preserved from the original.
  const qx = -0.82, qz = -0.32;
  C(CHARCOAL, qx, 3.37, qz, 0.93, 0.17, { seg: 12, res: 0.1 });
  C(TEAL, qx, 3.49, qz, 0.82, 0.09, { seg: 12, res: 0.1 });
  C(IVORY, qx, 3.55, qz, 0.72, 0.045, { seg: 12, res: 0.1 });
  // Four dark corner struts rise past the insulated chamber with bright ferrules.
  for (const dx of [-0.70, 0.70]) for (const dz of [-0.70, 0.70]) {
    B(CHARCOAL, qx + dx, 4.43, qz + dz, 0.13, 1.82, 0.13);
    C(TEAL, qx + dx, 5.20, qz + dz, 0.095, 0.22, { seg: 8, res: 0.08 });
    taper(BRASS, qx + dx, 5.39, qz + dz, 0.09, 0.018, 0.18, 8);
    C(BUTTER, qx + dx, 5.49, qz + dz, 0.035, 0.05, { seg: 8, res: 0.04 });
  }
  C(NAVY, qx, 3.64, qz, 0.66, 0.15, { seg: 12, res: 0.1 });
  C(TEAL, qx, 4.03, qz, 0.61, 0.69, { seg: 16, res: 0.1 });
  for (const y of [3.77, 4.27]) C(MINT, qx, y, qz, 0.657, 0.09, { seg: 16, res: 0.08 });
  C(CHARCOAL, qx, 4.40, qz, 0.69, 0.13, { seg: 12, res: 0.1 });
  taper(BRASS, qx, 4.88, qz, 0.67, 0.42, 0.88, 16);
  C(BUTTER, qx, 4.58, qz, 0.69, 0.10, { seg: 16, res: 0.08 });
  C(CLAY, qx, 5.22, qz, 0.44, 0.11, { seg: 12, res: 0.08 });
  taper(BRASS, qx, 5.50, qz, 0.42, 0.035, 0.56, 16);
  B(MINT, qx, 5.62, qz, 0.72, 0.14, 0.24);
  C(MINT, qx, 5.77, qz, 0.11, 0.08, { seg: 10, res: 0.04 });
  taper(BUTTER, qx, 5.84, qz, 0.055, 0.006, 0.08, 10);

  // Roof accessories: a small cold-store water tank, insulated vents, and cable loops.
  B(CHARCOAL, -2.08, 3.39, -1.18, 0.62, 0.12, 0.70);
  C(STEEL, -2.08, 3.69, -1.18, 0.27, 0.48, { seg: 10, res: 0.08 });
  C(IVORY, -2.08, 3.94, -1.18, 0.30, 0.045, { seg: 10, res: 0.05 });
  C(TEAL, -2.08, 3.45, -1.18, 0.28, 0.06, { seg: 10, res: 0.05 });
  for (const [x, z, r, h] of [[0.44, -1.72, 0.13, 0.48], [0.52, -0.78, 0.09, 0.34]]) {
    C(STEEL, x, 3.36 + h / 2, z, r, h, { seg: 8, res: 0.08 });
    C(IVORY, x, 3.36 + h, z, r * 1.30, 0.06, { seg: 8, res: 0.04 });
  }

  // Side AC unit, fan grille, rain gutter and downpipe, fixed to the right wall.
  B(IVORY, 2.43, 1.02, -1.20, 0.33, 0.74, 0.86);
  B(STEEL, 2.612, 1.02, -1.20, 0.035, 0.58, 0.69);
  C(CHARCOAL, 2.635, 1.02, -1.20, 0.22, 0.028, { axis: 'x', seg: 12, res: 0.06 });
  C(IVORY, 2.635, 1.02, -1.20, 0.045, 0.018, { axis: 'x', seg: 8, res: 0.04 });
  for (let i = 0; i < 5; i++) B(NAVY, 2.625, 0.78 + i * 0.12, -1.20, 0.012, 0.025, 0.60);
  B(TEAL, 2.45, 1.43, -1.20, 0.34, 0.045, 0.88);
  C(TEAL, 2.59, 1.02, -1.93, 0.035, 1.52, { seg: 8, res: 0.12 });
  for (const y of [0.37, 1.02, 1.66]) B(STEEL, 2.60, y, -1.93, 0.07, 0.045, 0.10);
  B(TEAL, 2.56, 1.75, -1.96, 0.10, 0.07, 0.15);
  // The small rear plaque labels the low-temperature archive rooms.
  B(TEAL, 1.60, 1.62, -2.11, 0.82, 0.29, 0.05);
  art(ATLAS, [136, 344, 184, 64], 1.60, 1.62, -2.14, 0.74, 0.23, '-z');

  // Street-side bench, two planters and one discreet seed-exchange bin.
  for (const x of [-2.14, -1.45]) for (const z of [1.77, 2.05]) B(NAVY, x, 0.40, z, 0.055, 0.38, 0.055);
  for (let i = 0; i < 3; i++) R(BRASS, -1.795, 0.60, 1.77 + i * 0.12, 0.84, 0.065, 0.09, 0.018);
  for (const x of [-2.14, -1.45]) B(NAVY, x, 0.78, 1.77, 0.05, 0.42, 0.05);
  for (const y of [0.77, 0.92]) B(BRASS, -1.795, y, 1.77, 0.84, 0.10, 0.045);
  function plant(x, z, potMat = CLAY, leafMat = SAGE) {
    C(potMat, x, 0.31, z, 0.18, 0.28, { seg: 8, res: 0.08 });
    C(CHARCOAL, x, 0.455, z, 0.15, 0.02, { seg: 8, res: 0.04 });
    B(leafMat, x, 0.73, z, 0.045, 0.52, 0.045);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const leaf = R(i % 2 ? MINT : SAGE, x + Math.cos(a) * 0.12, 0.72 + (i % 2) * 0.07, z + Math.sin(a) * 0.12, 0.22, 0.085, 0.12, 0.03);
      transform(leaf, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 20 : -20, about: [x, 0.72, z] });
    }
  }
  plant(-2.32, 1.43);
  plant(2.32, 1.43, TEAL, MINT);
  R(MINT, 2.29, 0.49, -2.04, 0.40, 0.55, 0.38, 0.035);
  B(TEAL, 2.29, 0.79, -2.04, 0.43, 0.07, 0.41);
  art(ATLAS, [136, 344, 184, 64], 2.29, 0.52, -2.237, 0.32, 0.16, '-z');

  return { materials, textures, bake: { rays: 48, far: 1.05, strength: 0.46 } };
}
