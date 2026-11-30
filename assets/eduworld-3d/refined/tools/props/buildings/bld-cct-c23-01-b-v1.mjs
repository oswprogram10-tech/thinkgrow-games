// 공구대여점 · B · 확장·구조변형: preserve the two-storey shop, broad canopy,
// parapet roof, and raised little gable while making the frontage a lived-in tool shop.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  woodTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => (v / 255) * k), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const ink = (c, k = 1) => hex(c.map((v) => v * k));
const soft = { seg: 1, res: 0.65 };

function atlasDecal(material, x, y, z, w, h, facing, rect, size = 512) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / size, (v + rh) / size, (u + rw) / size, (v + rh) / size,
    (u + rw) / size, v / size, u / size, v / size];
  return p;
}

function roofFace(material, vertices, outward) {
  let vs = vertices.slice();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  let n = cross(vs[1].map((v, i) => v - vs[0][i]), vs[2].map((v, i) => v - vs[0][i]));
  if (dot(n, outward) < 0) {
    vs = [vs[0], vs[3], vs[2], vs[1]];
    n = cross(vs[1].map((v, i) => v - vs[0][i]), vs[2].map((v, i) => v - vs[0][i]));
  }
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len);
  const part = {
    material, positions: vs.flat(), normals: vs.flatMap(() => normal),
    uvs: vs.flatMap((p) => [p[0] / 1.2, p[2] / 1.2]), indices: [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...vs.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vs.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function triangle(material, verts, normal) {
  const part = {
    material, positions: verts.flat(), normals: verts.flatMap(() => normal),
    uvs: verts.flatMap((p) => [p[0] / 1.2, p[1] / 1.2]), indices: [0, 1, 2],
    box: { min: [0, 1, 2].map((k) => Math.min(...verts.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...verts.map((p) => p[k]))) },
  };
  allParts().push(part);
}

async function shopAtlas() {
  const t = (x, y, s, text, fill = P.charcoal, weight = 'normal') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${hex(fill)}" font-weight="${weight}">${text}</text>`;
  const panel = (x, y, title, kind) => {
    let svg = `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="#b6d0d9"/><rect y="0" width="128" height="128" fill="#b9d4dc" opacity=".62"/>`;
    svg += `<path d="M8 8L74 76M24 5l83 84" stroke="#fffaf0" stroke-width="5" opacity=".38"/>`;
    svg += `<rect x="8" y="13" width="112" height="13" rx="2" fill="#687b78"/>${t(64, 23, 11, title, P.ivory, 'bold')}`;
    svg += `<rect x="10" y="39" width="108" height="4" fill="#98785b"/><rect x="10" y="78" width="108" height="4" fill="#98785b"/><rect x="10" y="115" width="108" height="4" fill="#98785b"/>`;
    if (kind === 'power') {
      for (let i = 0; i < 3; i++) {
        const xx = 22 + i * 36;
        svg += `<rect x="${xx}" y="49" width="24" height="24" rx="3" fill="${[hex(P.peach), hex(P.sage), hex(P.butter)][i]}"/><path d="M${xx + 12} 49v-6h10v5M${xx + 6} 56h12v9H${xx + 6}z" fill="none" stroke="#5b6665" stroke-width="2"/>`;
      }
      svg += `<path d="M27 91h5v18h-5zM25 89h9v4h-9zM60 91h5v18h-5zM57 89h11v4H57zM94 91h5v18h-5zM91 89h11v4H91z" fill="#8b6749"/>`;
    } else if (kind === 'hand') {
      for (let i = 0; i < 4; i++) {
        const xx = 23 + i * 26;
        svg += `<path d="M${xx} 53l10 18m-12-20 4-3 4 4-4 3zM${xx + 13} 47v25" stroke="${i % 2 ? '#718d87' : '#b97c59'}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      }
      svg += `<rect x="22" y="88" width="84" height="20" rx="3" fill="#e8d59c"/>${t(64, 102, 11, '렌치 · 망치', P.charcoal)}`;
    } else if (kind === 'safety') {
      svg += `<path d="M27 61a20 20 0 0 1 40 0v8H27z" fill="#e1b85f" stroke="#6f7168" stroke-width="3"/><path d="M23 69h48v7H23z" fill="#d39962"/>`;
      svg += `<path d="M81 50h28v22H81zM85 52l20 18m-20 0 20-18" stroke="#748889" stroke-width="4" fill="none"/><rect x="76" y="84" width="40" height="22" rx="4" fill="#e4eee6"/>${t(96, 99, 10, '보호안경', P.teal)}`;
    } else {
      svg += `<rect x="19" y="49" width="36" height="27" rx="4" fill="#7c8d89"/><circle cx="37" cy="62" r="7" fill="#d8dfd1"/><path d="M68 48h12v34H68zM91 48h12v34H91z" fill="#b08a61"/><path d="M64 88h43v18H64z" fill="#d6bd8c"/>${t(85, 101, 10, '대여 공구', P.charcoal)}`;
    }
    svg += `</g>`;
    return svg;
  };
  const top = [
    panel(0, 0, '전동공구', 'power'), panel(128, 0, '수공구', 'hand'),
    panel(256, 0, '안전용품', 'safety'), panel(384, 0, '작업용품', 'stock'),
  ].join('');
  const sign = `<rect x="8" y="264" width="496" height="104" rx="12" fill="#557c79" stroke="#f6ebd2" stroke-width="6"/><path d="M40 335l19-35 18 35h-12v17H51v-17zM31 298l19 15m21-17-13 16" fill="none" stroke="#f3d991" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
    t(300, 316, 45, '공구대여점', P.ivory, 'bold') + t(300, 345, 17, '동네 공구를 빌려드려요', P.butter);
  const number = `<rect x="12" y="391" width="126" height="61" rx="8" fill="#edf1e8" stroke="#7c9b8d" stroke-width="5"/>${t(75, 433, 29, '12-7', P.navy, 'bold')}`;
  const open = `<rect x="154" y="391" width="150" height="61" rx="8" fill="#fff6df" stroke="#d59a7c" stroke-width="5"/>${t(229, 430, 27, '영업중', [178, 91, 77], 'bold')}`;
  const badge = `<rect x="326" y="391" width="176" height="61" rx="8" fill="#e0eae1" stroke="#77938a" stroke-width="5"/>${t(414, 416, 19, '대여 · 수리', P.teal, 'bold')}${t(414, 440, 15, '09:00–19:00', P.charcoal)}`;
  const door = `<rect x="12" y="466" width="126" height="39" rx="5" fill="#f8f0dd" stroke="#b9956e" stroke-width="4"/>${t(75, 492, 19, '당기세요', P.charcoal)}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${top}${sign}${number}${open}${badge}${door}</svg>`, 512, 512);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, entrance = row.entrance;
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => { M[name] = materials.length; materials.push({ name, color: rgb(c, k) }); };
  const textured = (name, tex) => { M[name] = materials.length; materials.push({ name, texture: textures.length }); textures.push(tex); };
  textured('Warm cream render', await plasterTexture([237, 226, 202], { seed: 231, size: 256 })); M.wall = M['Warm cream render'];
  textured('Slate blue-grey roof tiles', await roofTexture([83, 105, 115], { rows: 8, seed: 232, size: 256 })); M.roof = M['Slate blue-grey roof tiles'];
  textured('Warm stone and concrete', await concreteTexture(P.sand, { seed: 233, size: 128 })); M.stone = M['Warm stone and concrete'];
  textured('Oak canopy posts and crates', await woodTexture('oak', { seed: 234, size: 128, marks: false })); M.wood = M['Oak canopy posts and crates'];
  textured('Tool displays, shop sign and plates', await shopAtlas()); M.atlas = M['Tool displays, shop sign and plates'];
  for (const [name, c] of Object.entries({
    ivory: P.ivory, trim: [233, 220, 190], teal: [82, 128, 126], navy: [80, 104, 119],
    coral: [190, 111, 88], coralLight: [215, 143, 117], dark: P.charcoal, steel: P.steel,
    brass: P.brass, glass: P.sky, pale: P.cream, sage: P.sage, mint: P.mint,
    clay: P.clay, leaf: [112, 151, 99], soil: WOODS.walnut.base, yellow: P.butter,
  })) color(name, c);
  const B = (m, x, y, z, w, h, d, opt) => box(M[m], x, y, z, w, h, d, opt);
  const R = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(M[m], x, y, z, w, h, d, r, soft);
  const C = (m, x, y, z, r, h, opt = {}) => cylinder(M[m], x, y, z, r, h, { seg: 8, res: 0.4, ...opt });
  const frontZ = 1.98, backZ = -2.36, sideX = 2.475;

  // Main two-storey shell and its original, prominent flat parapet roof.
  B('stone', 0, 0.09, -0.19, 5.02, 0.18, 4.48, { uv: 0.8 });
  B('wall', 0, 2.24, -0.19, 4.95, 4.12, frontZ - backZ, { uv: 1.2, res: 0.85 });
  B('stone', 0, 0.25, -0.19, 5.00, 0.12, 4.47, { uv: 0.7 });
  // A restrained floor-line cornice makes the expanded second storey readable.
  B('trim', 0, 2.77, -0.19, 5.00, 0.13, 4.48, { uv: 0.8 });
  B('ivory', 0, 4.30, -0.02, W, 0.13, D, { uv: 1.1 });
  const edge = 0.13;
  for (const x of [-1, 1]) B('wall', x * (W / 2 - edge / 2), 4.48, -0.02, edge, 0.30, D, { uv: 0.7 });
  for (const z of [-1, 1]) B('wall', 0, 4.48, z * (D / 2 - edge / 2), W, 0.30, edge, { uv: 0.7 });
  for (const x of [-1, 1]) B('trim', x * (W / 2 - edge / 2), 4.64, -0.02, edge + 0.025, 0.045, D, { uv: 0.7 });
  for (const z of [-1, 1]) B('trim', 0, 4.64, z * (D / 2 - edge / 2), W, 0.045, edge + 0.025, { uv: 0.7 });

  // Raised rooftop room and little slate gable retain the original skyline.
  B('wall', 0, 4.68, -0.12, 2.55, 0.68, 2.13, { uv: 0.8 });
  const rw = 2.72, rd = 2.30, eave = 5.015, peak = H;
  roofFace(M.roof, [[-rw / 2, eave, rd / 2], [rw / 2, eave, rd / 2], [rw / 2, peak, 0], [-rw / 2, peak, 0]], [0, 1, 1]);
  roofFace(M.roof, [[rw / 2, eave, -rd / 2], [-rw / 2, eave, -rd / 2], [-rw / 2, peak, 0], [rw / 2, peak, 0]], [0, 1, -1]);
  roofFace(M.roof, [[-rw / 2, eave, -rd / 2], [-rw / 2, eave, rd / 2], [-rw / 2, peak, 0], [-rw / 2, peak, 0]], [-1, 1, 0]);
  roofFace(M.roof, [[rw / 2, eave, rd / 2], [rw / 2, eave, -rd / 2], [rw / 2, peak, 0], [rw / 2, peak, 0]], [1, 1, 0]);
  // Gable infill on the visible front and back ends, under the matching roof.
  triangle(M.wall, [[-1.275, 5.01, 0.945], [1.275, 5.01, 0.945], [0, peak, -0.12]], [0, 0, 1]);
  triangle(M.wall, [[1.275, 5.01, -1.185], [-1.275, 5.01, -1.185], [0, peak, -0.12]], [0, 0, -1]);
  R('roof', 0, peak - 0.018, -0.12, 1.50, 0.045, 0.10, 0.018);
  // Small louvred gable vents, plus a pair of roof exhausts.
  B('dark', 0, 5.24, 1.005, 0.43, 0.12, 0.025);
  for (let i = 0; i < 3; i++) B('ivory', 0, 5.205 + i * 0.035, 1.025, 0.31, 0.014, 0.018);
  for (const x of [-0.82, 0.82]) {
    B('stone', x, 4.42, -0.66, 0.33, 0.08, 0.34);
    C('steel', x, 4.55, -0.66, 0.065, 0.20);
    C('navy', x, 4.66, -0.66, 0.12, 0.035);
  }

  // Windows: opaque painted glass with a small, legible selection of rentable tools.
  function frontWindow(x, y, w, h, cell, sillY = y - h / 2 - 0.07) {
    const face = frontZ + 0.045, f = 0.055;
    atlasDecal(M.atlas, x, y, face + 0.016, w - 2 * f, h - 2 * f, '+z', [(cell % 4) * 128, Math.floor(cell / 4) * 128, 128, 128]);
    B('teal', x - w / 2 + f / 2, y, face + 0.035, f, h, 0.07);
    B('teal', x + w / 2 - f / 2, y, face + 0.035, f, h, 0.07);
    B('trim', x, y - h / 2 + f / 2, face + 0.035, w, f, 0.07);
    B('trim', x, y + h / 2 - f / 2, face + 0.035, w, f, 0.07);
    B('ivory', x, y, face + 0.062, 0.038, h - 2 * f, 0.028);
    B('ivory', x, y - 0.02, face + 0.063, w - 2 * f, 0.035, 0.028);
    R('stone', x, sillY, frontZ + 0.075, w + 0.16, 0.09, 0.20, 0.018);
  }
  frontWindow(-1.52, 1.42, 1.20, 1.12, 0);
  frontWindow(1.49, 1.42, 1.20, 1.12, 1);
  for (const x of [-1.58, 0, 1.58]) frontWindow(x, 3.82, 0.97, 0.78, x < 0 ? 2 : 3, 3.36);

  function sideWindow(sx, z, y, w, h, cell) {
    const face = sx * (sideX + 0.05), f = 0.05;
    atlasDecal(M.atlas, face + sx * 0.012, y, z, w - 2 * f, h - 2 * f, sx > 0 ? '+x' : '-x', [(cell % 4) * 128, Math.floor(cell / 4) * 128, 128, 128]);
    for (const s of [-1, 1]) B('teal', face + sx * 0.025, y, z + s * (w / 2 - f / 2), 0.07, h, f);
    for (const s of [-1, 1]) B('trim', face + sx * 0.025, y + s * (h / 2 - f / 2), z, 0.07, f, w);
    B('ivory', face + sx * 0.055, y, z, 0.028, h - 2 * f, 0.035);
    R('stone', face + sx * 0.045, y - h / 2 - 0.06, z, 0.18, 0.08, w + 0.14, 0.018);
  }
  for (const sx of [-1, 1]) {
    sideWindow(sx, -1.42, 1.42, 0.92, 1.06, 1);
    sideWindow(sx, 0.38, 1.42, 0.92, 1.06, 0);
    sideWindow(sx, -0.75, 3.76, 0.88, 0.73, 3);
  }

  // Main door aligns to the catalog entrance (+z), with a glazed upper light and two real steps.
  const dx = entrance?.x ?? -0.1375, dz = entrance?.z ?? 2.14345;
  R('trim', dx, 1.10, frontZ + 0.065, 1.08, 2.16, 0.16, 0.035);
  B('navy', dx, 1.08, frontZ + 0.145, 0.86, 2.02, 0.07);
  atlasDecal(M.atlas, dx - 0.12, 1.58, frontZ + 0.187, 0.55, 0.75, '+z', [128, 0, 128, 128]);
  B('ivory', dx - 0.12, 1.58, frontZ + 0.207, 0.035, 0.75, 0.025);
  B('ivory', dx - 0.12, 1.94, frontZ + 0.207, 0.55, 0.035, 0.025);
  B('brass', dx + 0.25, 1.03, frontZ + 0.20, 0.035, 0.26, 0.04);
  B('brass', dx + 0.20, 1.04, frontZ + 0.225, 0.16, 0.03, 0.025);
  B('stone', dx, 0.10, dz + 0.10, 1.22, 0.18, 0.39);
  B('ivory', dx, 0.20, dz + 0.10, 1.12, 0.07, 0.34);
  atlasDecal(M.atlas, dx + 0.48, 1.77, frontZ + 0.205, 0.34, 0.14, '+z', [154, 391, 150, 61]);
  atlasDecal(M.atlas, dx - 0.48, 2.13, frontZ + 0.19, 0.29, 0.16, '+z', [12, 391, 126, 61]);
  R('dark', dx - 0.69, 2.02, frontZ + 0.10, 0.16, 0.18, 0.13, 0.025);
  R('yellow', dx - 0.69, 2.02, frontZ + 0.175, 0.10, 0.10, 0.035, 0.018);
  B('dark', dx - 0.69, 2.13, frontZ + 0.15, 0.21, 0.035, 0.12);

  // The original broad rust-red canopy wraps the front and returns onto both sides.
  const awnZ = 2.26, awnY = 2.72, awnW = 5.18;
  for (let i = 0; i < 13; i++) {
    const x = -awnW / 2 + (i + 0.5) * awnW / 13;
    const p = B(i % 2 ? 'coral' : 'coralLight', x, awnY, awnZ, awnW / 13 + 0.012, 0.085, 0.64);
    transform(p, { rotX: 5, about: [x, awnY, awnZ] });
  }
  B('coral', 0, 2.64, 2.57, awnW, 0.17, 0.075);
  B('trim', 0, 2.53, 2.59, awnW, 0.045, 0.055);
  for (const x of [-2.42, 2.42]) {
    B('wood', x, 1.34, 2.48, 0.12, 2.62, 0.13);
    B('trim', x, 2.62, 2.48, 0.18, 0.11, 0.18);
    B('wood', x, 2.56, 2.50, 0.18, 0.09, 0.17);
  }
  // A visible shop board hangs above the canopy, not over the second-floor windows.
  R('trim', 0, 3.08, frontZ + 0.075, 3.12, 0.55, 0.13, 0.035);
  atlasDecal(M.atlas, 0, 3.08, frontZ + 0.148, 2.98, 0.48, '+z', [0, 264, 512, 104]);
  // Upper façade number plate and small wall sconce.
  R('trim', 2.20, 3.09, frontZ + 0.075, 0.42, 0.26, 0.13, 0.02);
  atlasDecal(M.atlas, 2.20, 3.09, frontZ + 0.148, 0.34, 0.18, '+z', [12, 391, 126, 61]);
  R('dark', 2.23, 2.99, frontZ + 0.18, 0.11, 0.16, 0.08, 0.02);
  R('yellow', 2.23, 2.99, frontZ + 0.23, 0.075, 0.10, 0.03, 0.015);
  B('dark', 2.23, 3.10, frontZ + 0.20, 0.15, 0.03, 0.08);

  // Side returns under the canopy and a side service sign keep the wrap believable.
  for (const sx of [-1, 1]) {
    const x = sx * 2.54;
    B('coral', x, 2.70, 0.72, 0.42, 0.085, 2.55);
    B('coralLight', x, 2.70, -0.58, 0.42, 0.085, 2.55);
  }
  atlasDecal(M.atlas, 2.54, 2.04, 0.18, 0.62, 0.25, '+x', [326, 391, 176, 61]);

  // Rear service door with a small canopy, handle, threshold and stocked windows.
  B('trim', 0.90, 1.05, backZ - 0.035, 1.08, 2.08, 0.10);
  B('navy', 0.90, 1.04, backZ - 0.10, 0.86, 1.94, 0.06);
  B('ivory', 0.69, 1.53, backZ - 0.14, 0.04, 0.70, 0.025);
  B('brass', 0.62, 1.02, backZ - 0.15, 0.035, 0.24, 0.03);
  B('stone', 0.90, 0.10, backZ - 0.16, 1.23, 0.16, 0.31);
  B('coral', 0.90, 2.12, backZ - 0.19, 1.36, 0.08, 0.52);
  for (const x of [-1.56, 1.88]) {
    atlasDecal(M.atlas, x, 1.39, backZ - 0.045, 0.80, 0.90, '-z', [384, 0, 128, 128]);
    B('trim', x, 1.39, backZ - 0.09, 0.92, 0.06, 0.08);
    B('trim', x, 0.93, backZ - 0.09, 0.92, 0.06, 0.08);
  }

  // Gutters, downpipes, AC, meter and wall-mounted rental tools.
  for (const z of [-2.25, 1.78]) {
    C('steel', 2.48, 2.18, z, 0.035, 4.15);
    for (const y of [0.38, 1.65, 2.75, 4.02]) B('trim', 2.44, y, z, 0.10, 0.04, 0.10);
  }
  for (const sx of [-1, 1]) {
    // Downpipes and thin brackets are joined cleanly to the side wall.
    C('steel', sx * 2.48, 2.22, -2.25, 0.033, 4.18);
    for (const y of [0.42, 1.68, 2.80, 4.02]) B('trim', sx * 2.43, y, -2.25, 0.10, 0.04, 0.10);
  }
  const acx = sideX + 0.13, acz = -1.10;
  R('trim', acx, 1.46, acz, 0.30, 0.56, 0.78, 0.045);
  B('steel', acx + 0.16, 1.46, acz, 0.035, 0.45, 0.66);
  C('dark', acx + 0.19, 1.46, acz, 0.19, 0.035, { axis: 'x' });
  C('steel', acx + 0.205, 1.46, acz, 0.105, 0.025, { axis: 'x' });
  for (let i = 0; i < 4; i++) B('dark', acx + 0.205, 1.22 + i * 0.14, acz, 0.018, 0.018, 0.56);
  B('steel', acx, 1.15, acz, 0.29, 0.05, 0.82);
  B('steel', acx, 1.12, acz - 0.35, 0.30, 0.09, 0.06);
  // Utility meter and conduit beside the condenser.
  B('steel', 2.52, 0.78, -0.33, 0.08, 0.38, 0.34);
  C('ivory', 2.57, 0.82, -0.33, 0.085, 0.025, { axis: 'x' });
  C('brass', 2.61, 0.82, -0.33, 0.017, 0.10, { axis: 'x' });
  B('steel', 2.52, 1.15, -0.33, 0.055, 0.36, 0.05);
  // Rental tools hanging from a simple rail on the visible right wall.
  B('wood', 2.515, 2.22, 0.93, 0.07, 0.08, 1.18);
  for (let i = 0; i < 4; i++) {
    const z = 0.48 + i * 0.29, m = i % 2 ? 'steel' : 'brass';
    B('wood', 2.54, 1.83, z, 0.055, 0.75, 0.055);
    B(m, 2.57, 2.18, z, 0.045, 0.28, 0.19);
    B('ivory', 2.57, 2.55, z, 0.05, 0.07, 0.10);
  }

  // Street props: a stocked crate, safety cones, two planters and a neat A-board.
  const propZ = Math.min(2.46, D / 2 - 0.12);
  R('wood', -2.17, 0.23, propZ, 0.46, 0.38, 0.34, 0.035);
  for (const z of [propZ - 0.12, propZ, propZ + 0.12]) B('trim', -2.17, 0.23, z, 0.42, 0.035, 0.025);
  for (let i = 0; i < 3; i++) {
    const x = -2.31 + i * 0.14;
    R(i % 2 ? 'yellow' : 'coral', x, 0.42, propZ, 0.10, 0.38, 0.10, 0.025);
    B('dark', x, 0.24, propZ, 0.115, 0.035, 0.115);
  }
  for (const x of [1.99, 2.40]) {
    R('clay', x, 0.23, propZ - 0.02, 0.29, 0.39, 0.28, 0.04);
    C('soil', x, 0.44, propZ - 0.02, 0.11, 0.035);
    C('leaf', x, 0.60, propZ - 0.02, 0.13, 0.34);
    for (const dx2 of [-0.08, 0, 0.08]) R('leaf', x + dx2, 0.74 + Math.abs(dx2), propZ - 0.02, 0.13, 0.18, 0.11, 0.035);
  }
  // A-board notice is on the far right, with legs grounded on the shop step line.
  for (const x of [1.90, 2.31]) B('wood', x, 0.42, propZ - 0.01, 0.045, 0.78, 0.055);
  R('teal', 2.105, 0.62, propZ + 0.015, 0.46, 0.52, 0.07, 0.02);
  atlasDecal(M.atlas, 2.105, 0.62, propZ + 0.055, 0.38, 0.40, '+z', [326, 391, 176, 61]);

  // A rooftop water tank, resting on the deck behind the parapet, and capped vents.
  R('sage', -1.72, 4.77, -1.72, 0.70, 0.62, 0.67, 0.07);
  B('ivory', -1.72, 5.08, -1.72, 0.67, 0.035, 0.64);
  B('steel', -1.72, 4.42, -1.72, 0.60, 0.08, 0.57);
  for (const x of [-0.35, 0.36]) {
    B('stone', x, 4.40, -1.90, 0.36, 0.09, 0.32);
    C('steel', x, 4.55, -1.90, 0.075, 0.22);
    C('navy', x, 4.68, -1.90, 0.13, 0.04);
  }

  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.48 } };
}
