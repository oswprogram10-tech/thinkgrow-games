import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, roofTexture, brickTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const lin = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map((v) => lin(v / 255) * k), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const soft = { seg: 1, res: 1.0 };
let textureCache;

async function bundleTextures() {
  if (textureCache) return textureCache;
  const panels = [
    { bg: '#286b68', title: '생태환경박물관', sub: '자연과 함께 배우는 작은 박물관', leaf: '#a5d49c' },
    { bg: '#4d697f', title: '생태환경박물관', sub: '숲 · 물 · 생명 생태전시관', leaf: '#f0d87e' },
  ];
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${panels.map((p, i) => {
    const x = i * 256;
    return `<g transform="translate(${x},0)"><rect width="256" height="128" rx="7" fill="${p.bg}"/><rect x="4" y="4" width="248" height="120" rx="6" fill="none" stroke="#f5e5b9" stroke-width="4"/><circle cx="34" cy="62" r="22" fill="#f7f0dc"/><path d="M25 70Q22 50 43 45Q44 64 25 70M28 72L41 53M25 69Q38 78 48 66" fill="none" stroke="${p.leaf}" stroke-width="4" stroke-linecap="round"/><text x="148" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" font-size="27" font-weight="700" fill="#fff8e8">${p.title}</text><text x="148" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" font-size="13" fill="#f6e7bc">${p.sub}</text><path d="M61 105H235" stroke="${p.leaf}" stroke-width="3"/></g>`;
  }).join('')}${[
    ['12-8', '#365c75'], ['전시중', '#497a67'], ['자연관찰', '#98724d'], ['열림', '#4e777d'],
    ['생태전시', '#587b57'], ['물·숲·생명', '#47717f'], ['안내', '#9b6e51'], ['박물관', '#476b63'],
  ].map(([t, bg], i) => {
    const x = (i % 4) * 128, y = 128 + Math.floor(i / 4) * 64;
    return `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${bg}"/><rect x="3" y="3" width="122" height="58" rx="4" fill="none" stroke="#f6e9c9" stroke-width="2"/><text x="64" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" font-size="${t.length > 4 ? 17 : 20}" fill="#fff8e8">${t}</text></g>`;
  }).join('')}</svg>`;
  textureCache = [
    await roofTexture([100, 137, 141], { rows: 4, seed: 125, size: 256 }),
    await brickTexture([184, 126, 100], { rows: 9, mortar: [233, 220, 195], seed: 125, size: 128 }),
    await drawing(signSvg, 512, 256),
  ];
  return textureCache;
}

function quad(material, points) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1;
  n = n.map((v) => v / length);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  const part = { material, positions: points.flat(), normals: points.flatMap(() => n), uvs: points.flatMap((p) => [p[0] / 2.7, (p[2] + p[1] * 0.42) / 2.7]), indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min, max } };
  allParts().push(part);
}

function hipRoof(M, cx, cz, w, d, eaveY, peakY) {
  const x = w / 2, z = d / 2, ridge = Math.max(0.24, (w - d) / 2), top = [
    [-ridge + cx, peakY, cz], [ridge + cx, peakY, cz],
  ];
  quad(M.roof, [[cx - x, eaveY, cz + z], [cx + x, eaveY, cz + z], top[1], top[0]]);
  quad(M.roof, [[cx + x, eaveY, cz - z], [cx - x, eaveY, cz - z], top[0], top[1]]);
  quad(M.roof, [[cx - x, eaveY, cz - z], [cx - x, eaveY, cz + z], top[0]]);
  quad(M.roof, [[cx + x, eaveY, cz + z], [cx + x, eaveY, cz - z], top[1]]);
  // Eaves are capped by slim fascias which stay inside the measured roof envelope.
  box(M.roofEdge, cx, eaveY - 0.015, cz + z - 0.055, w, 0.12, 0.11);
  box(M.roofEdge, cx, eaveY - 0.015, cz - z + 0.055, w, 0.12, 0.11);
  box(M.roofEdge, cx - x + 0.055, eaveY - 0.015, cz, 0.11, 0.12, d - 0.22);
  box(M.roofEdge, cx + x - 0.055, eaveY - 0.015, cz, 0.11, 0.12, d - 0.22);
}

function face(x, z, angle = 0) {
  const place = (p) => transform(p, { rotY: angle, move: [x, 0, z] });
  return {
    box: (m, u, y, n, w, h, d) => place(box(m, u, y, n, w, h, d)),
    round: (m, u, y, n, w, h, d, r = 0.025) => place(roundedBox(m, u, y, n, w, h, d, r, soft)),
    cyl: (m, u, y, n, r, h, axis = 'y', seg = 8) => place(cylinder(m, u, y, n, r, h, { axis, seg, res: 0.3 })),
    decal: (m, u, y, n, w, h, crop, size = [512, 256]) => {
      const p = decal(m, u, y, n, w, h, '+z');
      if (crop) {
        const [x0, y0, rw, rh] = crop, [tw, th] = size;
        p.uvs = p.uvs.map((v, i) => i % 2 ? (y0 + v * rh) / th : (x0 + v * rw) / tw);
      }
      place(p);
      return p;
    },
  };
}

function wallGrid(F, M, width, bottom, top, openings, thickness = 0.22) {
  const ys = [...new Set([bottom, top, ...openings.flatMap((o) => [o.y - o.h / 2, o.y + o.h / 2])])].filter((v) => v >= bottom && v <= top).sort((a, b) => a - b);
  for (let yi = 0; yi < ys.length - 1; yi++) {
    const y0 = ys[yi], y1 = ys[yi + 1], y = (y0 + y1) / 2, h = y1 - y0;
    const blocked = openings.filter((o) => y > o.y - o.h / 2 && y < o.y + o.h / 2)
      .map((o) => [Math.max(-width / 2, o.u - o.w / 2), Math.min(width / 2, o.u + o.w / 2)])
      .sort((a, b) => a[0] - b[0]);
    let cursor = -width / 2;
    for (const [left, right] of blocked) {
      if (left > cursor + 0.015) F.box(M.wall, (cursor + left) / 2, y, -thickness / 2, left - cursor, h, thickness);
      cursor = Math.max(cursor, right);
    }
    if (width / 2 > cursor + 0.015) F.box(M.wall, (cursor + width / 2) / 2, y, -thickness / 2, width / 2 - cursor, h, thickness);
  }
}

function windowUnit(F, M, u, y, w, h, badgeIndex = 2, exhibit = false) {
  // Pane is a clean, solid original-colour glazing; the little exhibit display sits just proud of it.
  F.box(M.glass, u, y, 0.025, w - 0.08, h - 0.08, 0.022);
  const rail = 0.055;
  for (const s of [-1, 1]) F.box(M.trim, u + s * (w / 2 - rail / 2), y, 0.075, rail, h + 0.04, 0.075);
  for (const s of [-1, 1]) F.box(M.trim, u, y + s * (h / 2 - rail / 2), 0.075, w, rail, 0.075);
  F.box(M.frame, u, y, 0.086, 0.035, h - 0.11, 0.035);
  F.box(M.frame, u, y - 0.12, 0.086, w - 0.10, 0.026, 0.035);
  F.box(M.stone, u, y - h / 2 - 0.075, 0.045, w + 0.18, 0.09, 0.10);
  // Two prominent street windows carry layered habitat displays; the other panes stay calm and clear.
  if (exhibit) {
    const baseY = y - h * 0.30;
    F.box(M.wood, u, baseY, 0.067, w * 0.72, 0.055, 0.055);
    F.box(M.leaf, u - w * 0.20, baseY + 0.18, 0.072, 0.16, 0.28, 0.09);
    F.box(M.leafLight, u - w * 0.07, baseY + 0.20, 0.073, 0.12, 0.22, 0.08);
    F.box(M.display, u + w * 0.18, baseY + 0.12, 0.071, w * 0.22, 0.24, 0.04);
    F.box(M.light, u + w * 0.18, baseY + 0.13, 0.096, w * 0.12, 0.10, 0.014);
  }
  if (badgeIndex >= 0) F.decal(M.sign, u + w * 0.26, y + h * 0.27, 0.105, w * 0.28, h * 0.13, [128 * (badgeIndex % 4), 128 + Math.floor(badgeIndex / 4) * 64, 128, 64]);
}

function doorUnit(F, M, width = 1.02, height = 2.18, setback = 0) {
  // A real, inset leaf, glazed upper panel, jambs, push rail and stone step.
  const z = (v) => v + setback;
  F.box(M.trim, -width / 2 - 0.045, height / 2 + 0.05, z(0.055), 0.085, height, 0.12);
  F.box(M.trim, width / 2 + 0.045, height / 2 + 0.05, z(0.055), 0.085, height, 0.12);
  F.box(M.trim, 0, height + 0.05, z(0.055), width + 0.18, 0.10, 0.12);
  F.round(M.door, 0, height / 2, z(-0.015), width, height, 0.085, 0.018);
  F.box(M.glass, 0, height * 0.70, z(0.039), width * 0.68, height * 0.37, 0.015);
  F.box(M.frame, 0, height * 0.70, z(0.052), 0.035, height * 0.36, 0.025);
  F.box(M.brass, width * 0.32, height * 0.43, z(0.044), 0.035, 0.26, 0.035);
  F.box(M.brass, 0, height * 0.34, z(0.047), width * 0.72, 0.045, 0.03);
  F.box(M.stone, 0, 0.075, z(0.02), width + 0.34, 0.15, 0.20);
  F.box(M.dark, width * 0.72, height * 0.86, z(0.06), 0.10, 0.19, 0.07);
  F.round(M.light, width * 0.72, height * 0.86, z(0.085), 0.065, 0.13, 0.045, 0.012);
}

function signboard(F, M, variant, y, w = 2.75) {
  F.round(M.trim, 0, y, 0.105, w + 0.12, 0.52, 0.13, 0.035);
  F.box(M.signBacking, 0, y, 0.18, w, 0.43, 0.022);
  F.decal(M.sign, 0, y, 0.193, w - 0.06, 0.39, [variant * 256, 0, 256, 128]);
}

function numberPlate(F, M, variant, u, y) {
  F.box(M.dark, u, y, 0.085, 0.54, 0.25, 0.065);
  F.decal(M.sign, u, y, 0.121, 0.50, 0.21, [0, 128, 128, 64]);
}

function drainPipe(M, x, z, height, side = 1) {
  cylinder(M.roofEdge, x, (height + 0.1) / 2, z, 0.035, height - 0.1, { seg: 8, res: 0.3 });
  for (const y of [0.45, height * 0.55, height - 0.25]) box(M.metal, x, y, z, 0.09, 0.035, 0.075);
  cylinder(M.roofEdge, x, 0.07, z + 0.045, 0.035, 0.12, { axis: 'z', seg: 8, res: 0.3 });
}

function airConditioner(F, M, u, y) {
  F.box(M.metal, -0.28, y - 0.29, 0.08, 0.06, 0.08, 0.22);
  F.box(M.metal, 0.28, y - 0.29, 0.08, 0.06, 0.08, 0.22);
  F.round(M.trim, 0, y, 0.10, 0.82, 0.48, 0.20, 0.035);
  F.cyl(M.dark, -0.14, y, 0.211, 0.15, 0.02, 'z', 10);
  F.cyl(M.metal, -0.14, y, 0.226, 0.045, 0.015, 'z', 8);
  for (let i = -2; i <= 2; i++) F.box(M.metal, 0.22, y - 0.13 + i * 0.055, 0.208, 0.19, 0.013, 0.015);
}

function planter(M, x, z, scale = 1) {
  const w = 0.52 * scale;
  roundedBox(M.pot, x, 0.21 * scale, z, w, 0.42 * scale, 0.48 * scale, 0.045 * scale, soft);
  box(M.trim, x, 0.42 * scale, z, w + 0.06, 0.07 * scale, 0.53 * scale);
  box(M.soil, x, 0.46 * scale, z, w - 0.10, 0.018, 0.38 * scale);
  for (let i = 0; i < 3; i++) {
    const lx = x + (i - 1) * 0.12 * scale;
    box(i === 1 ? M.leafLight : M.leaf, lx, 0.61 * scale + (i % 2) * 0.06, z, 0.13 * scale, 0.34 * scale, 0.12 * scale);
    if (i < 2) cylinder(M.flower, lx + 0.035, 0.81 * scale, z + 0.035, 0.045 * scale, 0.05 * scale, { seg: 8, res: 0.3 });
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * 0.43, 0.25, z, 0.06, 0.48, 0.28);
    box(M.metal, x + s * 0.43, 0.63, z - 0.11, 0.05, 0.38, 0.05);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.48, z - 0.12 + i * 0.095, 1.04, 0.07, 0.085);
  for (let i = 0; i < 2; i++) box(M.wood, x, 0.66 + i * 0.14, z - 0.14, 1.04, 0.075, 0.05);
}

function bikeRack(M, x, z) {
  for (const dx of [-0.24, 0.24]) {
    cylinder(M.metal, x + dx, 0.18, z, 0.018, 0.36, { seg: 8, res: 0.3 });
    cylinder(M.metal, x + dx, 0.18, z + 0.11, 0.018, 0.36, { axis: 'z', seg: 8, res: 0.3 });
  }
  cylinder(M.metal, x, 0.34, z + 0.11, 0.018, 0.50, { axis: 'x', seg: 8, res: 0.3 });
}

function materialsFor(variant) {
  const walls = variant === 0 ? mix(P.cream, P.butter, 0.22) : mix(P.mint, P.sky, 0.34);
  const door = variant === 0 ? mix(P.teal, P.navy, 0.12) : mix(P.navy, P.teal, 0.18);
  const mats = [
    { name: variant ? 'B pastel blue-green museum render' : 'A warm cream museum render', color: rgba(walls) },
    { name: 'sandstone threshold', color: rgba(P.sand) },
    { name: 'warm ivory trim', color: rgba(P.ivory) },
    { name: 'slate teal roof tile', texture: 0 },
    { name: 'clean flat blue-green glazing', color: rgba([128, 190, 189]) },
    { name: 'jade window frames', color: rgba(P.teal) },
    { name: 'deep sign and recess', color: rgba(P.navy) },
    { name: 'terracotta brick plinth', texture: 1 },
    { name: 'Korean museum sign artwork', texture: 2 },
    { name: 'oak bench and exhibit shelf', color: rgba(P.sand) },
    { name: 'painted steel details', color: rgba(mix(P.warmGrey, P.charcoal, 0.12)) },
    { name: 'mint fascia and green details', color: rgba(variant ? P.peach : P.mint) },
    { name: 'sage leaves', color: rgba(P.sage) },
    { name: 'fresh mint leaves', color: rgba(P.mint) },
    { name: 'warm museum light', color: rgba(P.butter, 1.12) },
    { name: 'dark soil and door seals', color: rgba(P.charcoal) },
    { name: 'display cabinet', color: rgba(variant ? P.clay : P.sky) },
    { name: 'door leaf', color: rgba(door) },
    { name: 'roof and gutter edge', color: rgba(mix(P.navy, P.charcoal, 0.12)) },
    { name: 'signboard backing', color: rgba(variant ? P.clay : P.teal) },
    { name: 'brass push bar', color: rgba(P.brass) },
    { name: 'flower accents', color: rgba(variant ? P.butter : P.blush) },
    { name: 'flat slate roof and pavilion cap', color: rgba([92, 123, 126]) },
  ];
  const M = { wall: 0, stone: 1, trim: 2, roof: 3, glass: 4, frame: 5, dark: 6, brick: 7, sign: 8, wood: 9, metal: 10,
    accent: 11, leaf: 12, leafLight: 13, light: 14, soil: 15, display: 16, door: 17, roofEdge: 18, signBacking: 19, brass: 20,
    flower: 21, pot: 11, roofFlat: 22 };
  return { mats, M };
}

function gardenAndStreet(M, w, d, frontZ, b = false) {
  const edge = w / 2;
  planter(M, -edge + 0.68, Math.min(frontZ + (b ? 2.35 : 0.30), d / 2 - 0.42), 0.9);
  planter(M, edge - 0.68, Math.min(frontZ + (b ? 2.35 : 0.30), d / 2 - 0.42), 0.9);
  bench(M, edge - 1.45, Math.min(frontZ + (b ? 1.95 : 0.15), d / 2 - 0.85));
  bikeRack(M, edge - 0.55, Math.min(frontZ + (b ? 1.55 : 0.10), d / 2 - 0.30));
  // Two colour-coded recycling bins flank the public entry without crowding the leaf.
  for (const [x, col] of [[-edge + 1.05, M.frame], [edge - 1.05, M.leaf]]) {
    roundedBox(col, x, 0.37, Math.min(frontZ + 0.18, d / 2 - 0.38), 0.42, 0.70, 0.44, 0.035, soft);
    box(M.trim, x, 0.74, Math.min(frontZ + 0.18, d / 2 - 0.38), 0.46, 0.08, 0.47);
    box(M.dark, x, 0.47, Math.min(frontZ + 0.18, d / 2 - 0.38) + 0.225, 0.24, 0.26, 0.018);
  }
}

function buildA(row, M) {
  const { w, d, h } = row, wallW = w - 0.78, wallD = d - 1.05;
  const front = 2.58, back = front - wallD, midZ = (front + back) / 2;
  const wallTop = 2.92, roofEave = 3.03, doorZ = Math.min(row.entrance.z, d / 2);
  box(M.stone, 0, 0.09, midZ, wallW + 0.20, 0.18, wallD + 0.20);
  box(M.brick, 0, 0.30, midZ, wallW + 0.13, 0.26, wallD + 0.13);
  box(M.trim, 0, 0.445, midZ, wallW + 0.18, 0.055, wallD + 0.18);

  const frontOpen = [
    { u: 0, y: 1.09, w: 1.14, h: 2.18, kind: 'door' },
    { u: -2.45, y: 1.48, w: 1.12, h: 0.94 }, { u: 2.45, y: 1.48, w: 1.12, h: 0.94 },
  ];
  const rearOpen = [{ u: -2.25, y: 1.48, w: 1.16, h: 0.96 }, { u: 2.25, y: 1.48, w: 1.16, h: 0.96 }];
  const sideOpen = [{ u: -1.45, y: 1.50, w: 1.10, h: 0.94 }, { u: 1.45, y: 1.50, w: 1.10, h: 0.94 }];
  wallGrid(face(0, front), M, wallW, 0.16, wallTop, frontOpen);
  wallGrid(face(0, back, 180), M, wallW, 0.16, wallTop, rearOpen);
  wallGrid(face(wallW / 2, midZ, 90), M, wallD, 0.16, wallTop, sideOpen);
  wallGrid(face(-wallW / 2, midZ, -90), M, wallD, 0.16, wallTop, sideOpen);
  for (const u of [-2.45, 2.45]) windowUnit(face(0, front), M, u, 1.48, 1.12, 0.94, u < 0 ? 2 : 3, true);
  for (const u of [-2.25, 2.25]) windowUnit(face(0, back, 180), M, u, 1.48, 1.16, 0.96, 5);
  for (const u of [-1.45, 1.45]) windowUnit(face(wallW / 2, midZ, 90), M, u, 1.50, 1.10, 0.94, 4);
  for (const u of [-1.45, 1.45]) windowUnit(face(-wallW / 2, midZ, -90), M, u, 1.50, 1.10, 0.94, 4);

  // Deep front porch, full-width original canopy, and its four square support posts.
  const canopyZ = d / 2 - 0.38, canopyY = 2.63;
  box(M.accent, 0, canopyY, canopyZ, w - 0.45, 0.15, 0.76);
  box(M.trim, 0, canopyY - 0.095, canopyZ, w - 0.48, 0.045, 0.76);
  for (let i = -3; i <= 3; i++) box(i % 2 ? M.trim : M.accent, i * (w - 0.8) / 7, canopyY + 0.08, canopyZ, 0.075, 0.012, 0.66);
  for (const x of [-3.48, -1.62, 1.62, 3.48]) {
    box(M.trim, x, 1.34, canopyZ + 0.25, 0.13, 2.58, 0.13);
    box(M.stone, x, 0.12, canopyZ + 0.25, 0.24, 0.24, 0.23);
  }
  // Short side returns make the porch read as the source's sheltered entrance, not a floating door.
  box(M.wall, -0.60, 1.03, (front + doorZ) / 2, 0.16, 1.80, doorZ - front);
  box(M.wall, 0.60, 1.03, (front + doorZ) / 2, 0.16, 1.80, doorZ - front);
  doorUnit(face(0, doorZ), M, 1.02, 2.16, -0.12);
  box(M.stone, 0, 0.07, d / 2 - 0.19, 1.50, 0.14, 0.34);

  // The Korean fascia sign, number plate, open-hours badge and service lamp touch the facade.
  const F = face(0, front);
  signboard(F, M, 0, 2.50, 2.84);
  numberPlate(F, M, 0, 3.12, 2.30);
  F.decal(M.sign, -3.00, 2.24, 0.12, 0.66, 0.26, [128, 128, 128, 64]);
  F.box(M.dark, 3.20, 2.36, 0.07, 0.13, 0.23, 0.10);
  F.round(M.light, 3.20, 2.36, 0.13, 0.08, 0.14, 0.045, 0.012);

  // Rain chain and original low hip silhouette. All roof edges terminate at the catalogue box.
  hipRoof(M, 0, 0, w, d, roofEave, h);
  for (const x of [-wallW / 2 + 0.10, wallW / 2 - 0.10]) drainPipe(M, x, back + 0.10, wallTop, x < 0 ? -1 : 1);
  const ventX = w * 0.31, roofAtVent = roofEave + (h - roofEave) * (1 - (Math.abs(ventX) - (w - d) / 2) / (w / 2 - (w - d) / 2));
  cylinder(M.metal, ventX, roofAtVent - 0.12, -0.25, 0.09, 0.26, { seg: 8, res: 0.25 });
  box(M.metal, ventX, roofAtVent + 0.015, -0.25, 0.25, 0.045, 0.24);
  gardenAndStreet(M, w, d, front, false);
}

function buildB(row, M) {
  const { w, d, h } = row;
  const front = row.entrance.z, back = -d / 2 + 0.48, midZ = (front + back) / 2;
  const wallW = w - 0.74, wallD = front - back, wallTop = 3.76;
  box(M.stone, 0, 0.09, midZ, wallW + 0.18, 0.18, wallD + 0.18);
  box(M.brick, 0, 0.30, midZ, wallW + 0.12, 0.26, wallD + 0.12);
  box(M.trim, 0, 0.445, midZ, wallW + 0.17, 0.055, wallD + 0.17);

  const frontOpen = [
    { u: 0, y: 1.10, w: 1.28, h: 2.20, kind: 'door' },
    { u: -2.55, y: 1.56, w: 1.26, h: 1.10 }, { u: 2.55, y: 1.56, w: 1.26, h: 1.10 },
  ];
  const rearOpen = [{ u: -2.35, y: 1.50, w: 1.24, h: 1.04 }, { u: 2.35, y: 1.50, w: 1.24, h: 1.04 }];
  const sideOpen = [{ u: -1.95, y: 1.52, w: 1.16, h: 1.00 }, { u: 1.55, y: 1.52, w: 1.16, h: 1.00 }];
  wallGrid(face(0, front), M, wallW, 0.16, wallTop, frontOpen);
  wallGrid(face(0, back, 180), M, wallW, 0.16, wallTop, rearOpen);
  wallGrid(face(wallW / 2, midZ, 90), M, wallD, 0.16, wallTop, sideOpen);
  wallGrid(face(-wallW / 2, midZ, -90), M, wallD, 0.16, wallTop, sideOpen);
  for (const u of [-2.55, 2.55]) windowUnit(face(0, front), M, u, 1.56, 1.26, 1.10, u < 0 ? 2 : 3, true);
  for (const u of [-2.35, 2.35]) windowUnit(face(0, back, 180), M, u, 1.50, 1.24, 1.04, 5);
  for (const u of [-1.95, 1.55]) windowUnit(face(wallW / 2, midZ, 90), M, u, 1.52, 1.16, 1.00, 4);
  for (const u of [-1.95, 1.55]) windowUnit(face(-wallW / 2, midZ, -90), M, u, 1.52, 1.16, 1.00, 4);

  // Flat accessible rooftop terrace and parapet retain B's defining silhouette.
  box(M.roofFlat, 0, 3.95, 0, w, 0.14, d);
  const py = 4.20, ph = 0.36, parapet = 0.14;
  box(M.trim, 0, py, d / 2 - parapet / 2, w - 0.12, ph, parapet);
  box(M.trim, 0, py, -d / 2 + parapet / 2, w - 0.12, ph, parapet);
  box(M.trim, w / 2 - parapet / 2, py, 0, parapet, ph, d - 0.20);
  box(M.trim, -w / 2 + parapet / 2, py, 0, parapet, ph, d - 0.20);
  for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) box(M.trim, 0, py + ph / 2 + 0.015, z, w - 0.16, 0.035, 0.17);
  for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) box(M.trim, x, py + ph / 2 + 0.015, 0, 0.17, 0.035, d - 0.28);

  // Raised hipped-roof pavilion remains the high landmark and its windows frame a natural-history display.
  const pavilionW = 4.25, pavilionD = 3.95, pavilionZ = -1.10, pavilionFront = pavilionZ + pavilionD / 2, pavilionBack = pavilionZ - pavilionD / 2;
  box(M.stone, 0, 4.10, pavilionZ, pavilionW + 0.12, 0.14, pavilionD + 0.12);
  const roofOpen = [{ u: -1.30, y: 4.54, w: 1.00, h: 0.55 }, { u: 1.30, y: 4.54, w: 1.00, h: 0.55 }];
  wallGrid(face(0, pavilionFront), M, pavilionW, 4.17, 5.19, roofOpen, 0.18);
  wallGrid(face(0, pavilionBack, 180), M, pavilionW, 4.17, 5.19, roofOpen, 0.18);
  const upperSide = [{ u: 0, y: 4.55, w: 1.34, h: 0.56 }];
  wallGrid(face(pavilionW / 2, pavilionZ, 90), M, pavilionD, 4.17, 5.19, upperSide, 0.18);
  wallGrid(face(-pavilionW / 2, pavilionZ, -90), M, pavilionD, 4.17, 5.19, upperSide, 0.18);
  for (const u of [-1.30, 1.30]) windowUnit(face(0, pavilionFront), M, u, 4.54, 1.00, 0.55, 6, true);
  for (const u of [-1.30, 1.30]) windowUnit(face(0, pavilionBack, 180), M, u, 4.54, 1.00, 0.55, 6);
  for (const u of [-0.45, 0.45]) windowUnit(face(pavilionW / 2, pavilionZ, 90), M, u, 4.55, 0.56, 0.55, 6);
  for (const u of [-0.45, 0.45]) windowUnit(face(-pavilionW / 2, pavilionZ, -90), M, u, 4.55, 0.56, 0.55, 6);
  box(M.roofFlat, 0, 5.27, pavilionZ, pavilionW + 0.16, 0.16, pavilionD + 0.16);
  box(M.roofEdge, 0, 5.18, pavilionZ + pavilionD / 2 + 0.035, pavilionW + 0.16, 0.045, 0.07);
  box(M.roofEdge, 0, 5.18, pavilionZ - pavilionD / 2 - 0.035, pavilionW + 0.16, 0.045, 0.07);
  box(M.roofEdge, pavilionW / 2 + 0.045, 5.18, pavilionZ, 0.07, 0.045, pavilionD + 0.16);
  box(M.roofEdge, -pavilionW / 2 - 0.045, 5.18, pavilionZ, 0.07, 0.045, pavilionD + 0.16);

  // Full-width covered entry apron, striped soft awning fascia, and four posts as in the original.
  const canopyDepth = d / 2 - 0.12 - front, canopyY = 3.20;
  box(M.accent, 0, canopyY, (front + d / 2 - 0.10) / 2, w - 0.55, 0.17, canopyDepth);
  for (let i = -4; i <= 4; i++) box(i % 2 ? M.trim : M.accent, i * (w - 0.9) / 9, canopyY + 0.094, (front + d / 2 - 0.10) / 2, 0.085, 0.014, canopyDepth - 0.08);
  for (const x of [-3.75, -1.30, 1.30, 3.75]) {
    box(M.trim, x, 1.58, d / 2 - 0.66, 0.15, 3.14, 0.15);
    box(M.stone, x, 0.12, d / 2 - 0.66, 0.26, 0.24, 0.25);
  }
  doorUnit(face(0, front), M, 1.15, 2.18);
  const F = face(0, front);
  signboard(F, M, 1, 3.02, 3.05);
  numberPlate(F, M, 1, 3.20, 2.42);
  F.decal(M.sign, -3.12, 2.54, 0.12, 0.72, 0.27, [128, 128, 128, 64]);
  F.box(M.dark, 3.20, 2.57, 0.07, 0.13, 0.23, 0.10);
  F.round(M.light, 3.20, 2.57, 0.13, 0.08, 0.14, 0.045, 0.012);

  // Rear service details: downpipes, wall-mounted AC, exhausts and a water tank on the terrace.
  drainPipe(M, -wallW / 2 + 0.1, back + 0.12, wallTop);
  drainPipe(M, wallW / 2 - 0.1, back + 0.12, wallTop);
  airConditioner(face(0, back, 180), M, 0, 2.45);
  const Fback = face(0, back, 180);
  Fback.decal(M.sign, -2.7, 2.70, 0.12, 0.52, 0.23, [0, 128, 128, 64]);
  for (const x of [-1.5, -0.8]) {
    cylinder(M.metal, x, 4.21, -2.8, 0.07, 0.34, { seg: 8, res: 0.25 });
    box(M.metal, x, 4.39, -2.8, 0.19, 0.045, 0.18);
  }
  const tx = 3.22, tz = -2.75;
  box(M.metal, tx, 4.18, tz, 0.62, 0.12, 0.60);
  cylinder(M.frame, tx, 4.41, tz, 0.28, 0.42, { seg: 12, res: 0.25 });
  for (const y of [4.22, 4.42, 4.61]) cylinder(M.metal, tx, y, tz, 0.286, 0.025, { seg: 12, res: 0.25 });
  cylinder(M.trim, tx, 4.64, tz, 0.12, 0.06, { seg: 8, res: 0.25 });
  gardenAndStreet(M, w, d, front, true);
}

export default async function make(row, variant = 0) {
  const { mats, M } = materialsFor(variant);
  const textures = await bundleTextures();
  if (variant) buildB(row, M); else buildA(row, M);
  // These compact enclosed buildings otherwise acquire overly dark corners from nested trim and glazing.
  return { materials: mats, textures, bake: { strength: 0.15 } };
}

export const makeA = (row) => make(row, 0);
export const makeB = (row) => make(row, 1);
