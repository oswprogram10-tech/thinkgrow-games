// L04 transport museums. Keep the source roofs, entrance canopies, and the
// aviation B's round domed vestibule; add Korean museum frontage and service detail.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';
import { pieces, readGlb, ORIGINALS } from './_bundle-bld110-source.mjs';

const close = (a, b, e = 0.025) => Math.abs(a - b) < e;
const rgba = (c) => [...c.map((v) => v / 255), 1];
const dims = (p) => p.box.max.map((v, k) => v - p.box.min[k]);
const mid = (p) => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);

function signSheet() {
  const cards = [
    { title: '자동차 박물관', line: '달리는 꿈 · 자동차의 역사', color: '#4d827d', edge: '#f1cf83', code: '12-3' },
    { title: '자동차 박물관', line: '옛 자동차와 오늘의 기술', color: '#9b6658', edge: '#f0d59a', code: '12-5' },
    { title: '항공 박물관', line: '하늘을 향한 사람들의 기록', color: '#457d9b', edge: '#f1d28e', code: '18-4' },
    { title: '항공 박물관', line: '비행의 꿈 · 우리 동네 전시관', color: '#756693', edge: '#f5ce9e', code: '18-6' },
  ];
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fffaf0"/>';
  cards.forEach((c, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 256;
    svg += `<rect x="${x + 4}" y="${y + 5}" width="248" height="77" rx="8" fill="${c.color}" stroke="${c.edge}" stroke-width="5"/>`;
    svg += `<text x="${x + 128}" y="${y + 39}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" font-weight="bold" fill="#fffaf0">${c.title}</text>`;
    svg += `<text x="${x + 128}" y="${y + 67}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff1d3">${c.line}</text>`;
    svg += `<rect x="${x + 12}" y="${y + 94}" width="86" height="35" rx="5" fill="#fffaf0" stroke="${c.color}" stroke-width="3"/>`;
    svg += `<text x="${x + 55}" y="${y + 118}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" font-weight="bold" fill="${c.color}">${c.code}</text>`;
    svg += `<rect x="${x + 116}" y="${y + 94}" width="126" height="35" rx="5" fill="${c.edge}"/>`;
    svg += `<text x="${x + 179}" y="${y + 117}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#493f39">관람 안내 · 09—18</text>`;
  });
  return drawing(svg + '</svg>', 512, 512);
}

function atlasCell(part, rect) {
  const [x, y, w, h] = rect;
  part.uvs = part.uvs.map((v, i) => i % 2 ? (y + v * h) / 512 : (x + v * w) / 512);
  return part;
}

function makeMaterials(aerial, big, texture) {
  const wallColor = aerial ? (big ? [188, 162, 222] : [148, 194, 224]) : (big ? P.peach : P.butter);
  const doorColor = aerial ? (big ? P.teal : P.navy) : (big ? P.navy : P.teal);
  const materials = [
    { name: 'clear pastel museum render', color: rgba(wallColor) },
    { name: 'warm cream window and roof trim', color: rgba(P.ivory) },
    { name: 'warm sandstone foundation and sills', color: rgba(P.sand) },
    { name: 'original silhouette slate roof', color: [0.122, 0.178, 0.202, 1] },
    { name: 'soft slate roof edging', color: [0.118, 0.172, 0.195, 1] },
    { name: 'dark saturated museum doors', color: rgba(doorColor) },
    { name: 'painted canopy and sign backing', color: rgba(aerial ? (big ? P.clay : P.teal) : (big ? P.clay : P.mint)) },
    { name: 'oak and brass fittings', color: rgba(P.brass) },
    { name: 'clean original jade glass', color: [0.3467, 0.6240, 0.5583, 1] },
    { name: 'brushed grey service metal', color: [0.48, 0.50, 0.48, 1] },
    { name: 'deep green garden foliage', color: rgba(P.sage) },
    { name: 'terracotta and coral details', color: rgba(aerial ? P.blush : P.clay) },
    { name: 'museum miniature exhibits', color: rgba(aerial ? P.sky : P.teal) },
    { name: 'shared Korean museum signs', texture: 0 },
    { name: 'clear cream drum, rooftop block and entablature', color: rgba([236, 216, 170]) },
  ];
  return { materials, M: { wall: 0, trim: 1, stone: 2, roof: 3, roofEdge: 4, door: 5, accent: 6, brass: 7, glass: 8, metal: 9, leaf: 10, pot: 11, exhibit: 12, sign: 13, body: 14 } };
}

function sourceMat(p, M, canopy) {
  const c = p.sourceColor, s = dims(p), at = mid(p);
  if (close(c[0], 0.347, 0.03)) return M.glass;
  if (close(c[0], 0.122, 0.035) || close(c[0], 0.118, 0.035)) return s[1] < 0.16 ? M.roofEdge : M.roof;
  if (close(c[0], 0.658, 0.03)) return M.brass;
  if (close(c[0], 0.617, 0.03)) return M.accent;
  if (close(c[0], 0.578, 0.04)) return M.stone;
  if (close(c[0], 0.138, 0.035)) return s[1] > 1.15 && at[1] < 1.7 ? M.door : M.accent;
  if (close(c[0], 0.863, 0.04)) {
    if (canopy && p === canopy) return M.accent;
    if (s[1] > 2.5) return M.wall;
    return s[1] > 0.5 && Math.max(s[0], s[2]) > 1.0 ? M.body : M.trim;
  }
  if (close(c[0], 0.947, 0.04)) return s[0] > 2.5 && s[1] > 2 ? M.landmark : M.trim;
  return M.trim;
}

function frontWindow(M, x, y, z, width, height, aerial) {
  // Glass remains a single clean, flat pane; the trim sits a little in front.
  box(M.glass, x, y, z + 0.043, width, height, 0.024);
  const fz = z + 0.10;
  for (const xx of [x - width / 2 - 0.037, x + width / 2 + 0.037]) box(M.trim, xx, y, fz, 0.075, height + 0.15, 0.07);
  for (const yy of [y - height / 2 - 0.037, y + height / 2 + 0.037]) box(M.trim, x, yy, fz, width + 0.15, 0.075, 0.07);
  box(M.trim, x, y, fz + 0.012, 0.035, height, 0.04);
  box(M.stone, x, y - height / 2 - 0.11, fz, width + 0.24, 0.09, 0.20);
  // Shallow exhibit silhouettes are between the solid wall and the pane.
  const shelfY = y - height / 2 + 0.16;
  box(M.stone, x, shelfY, z + 0.008, width * 0.70, 0.055, 0.025);
  const modelY = shelfY + 0.16;
  if (aerial) {
    box(M.exhibit, x, modelY, z + 0.016, 0.10, 0.10, 0.018);
    box(M.accent, x, modelY + 0.008, z + 0.016, width * 0.56, 0.045, 0.018);
    box(M.exhibit, x, modelY + 0.074, z + 0.016, width * 0.24, 0.035, 0.018);
    for (const side of [-1, 1]) box(M.trim, x + side * width * 0.24, modelY + 0.008, z + 0.016, width * 0.12, 0.02, 0.018);
  } else {
    box(M.accent, x, modelY, z + 0.016, width * 0.42, 0.12, 0.018);
    box(M.exhibit, x, modelY + 0.09, z + 0.016, width * 0.23, 0.10, 0.018);
    for (const side of [-1, 1]) cylinder(M.roofEdge, x + side * width * 0.16, modelY - 0.045, z + 0.015, 0.055, 0.018, { axis: 'z', seg: 8, res: 2 });
  }
}

function backWindowTrim(M, pane) {
  const s = dims(pane), c = mid(pane), face = pane.box.min[2] - 0.035;
  const fw = s[0] + 0.14, fh = s[1] + 0.14;
  for (const x of [c[0] - fw / 2, c[0] + fw / 2]) box(M.trim, x, c[1], face, 0.07, fh, 0.06);
  for (const y of [c[1] - fh / 2, c[1] + fh / 2]) box(M.trim, c[0], y, face, fw, 0.07, 0.06);
  box(M.stone, c[0], c[1] - s[1] / 2 - 0.105, face - 0.012, s[0] + 0.24, 0.09, 0.15);
  box(M.accent, c[0], c[1] - s[1] / 2 - 0.24, face - 0.075, s[0] * 0.68, 0.16, 0.035);
}

function sideWindow(M, wall, side, y, z, width, height) {
  const x = side > 0 ? wall.box.max[0] : wall.box.min[0];
  const gx = x + side * 0.044;
  box(M.glass, gx, y, z, 0.024, height, width);
  const fx = x + side * 0.10;
  for (const zz of [z - width / 2 - 0.04, z + width / 2 + 0.04]) box(M.trim, fx, y, zz, 0.07, height + 0.15, 0.08);
  for (const yy of [y - height / 2 - 0.04, y + height / 2 + 0.04]) box(M.trim, fx, yy, z, 0.07, 0.08, width + 0.16);
  box(M.trim, fx + side * 0.01, y, z, 0.035, height, 0.035);
  box(M.stone, x + side * 0.07, y - height / 2 - 0.11, z, 0.19, 0.09, width + 0.24);
}

function lamp(M, x, y, z) {
  box(M.metal, x, y + 0.10, z + 0.015, 0.16, 0.25, 0.07);
  box(M.brass, x, y + 0.23, z + 0.045, 0.23, 0.045, 0.16);
  roundedBox(M.bulb, x, y, z + 0.08, 0.12, 0.18, 0.09, 0.018, { seg: 1, res: 2 });
}

function planter(M, x, z, flower = false) {
  roundedBox(M.pot, x, 0.22, z, 0.40, 0.42, 0.40, 0.035, { seg: 1, res: 2 });
  box(M.stone, x, 0.435, z, 0.43, 0.035, 0.43);
  cylinder(M.leaf, x, 0.67, z, 0.018, 0.42, { seg: 7, res: 2 });
  for (const [dx, y, dz] of [[-0.11, 0.71, 0.02], [0.10, 0.76, -0.04], [0.02, 0.91, 0]]) {
    roundedBox(M.leaf, x + dx, y, z + dz, 0.23, 0.28, 0.23, 0.055, { seg: 1, res: 2 });
    if (flower) box(M.accent, x + dx, y + 0.13, z + dz + 0.045, 0.07, 0.05, 0.07);
  }
}

function bench(M, x, z) {
  for (const side of [-1, 1]) {
    box(M.metal, x + side * 0.45, 0.23, z, 0.055, 0.46, 0.28);
    box(M.metal, x + side * 0.45, 0.57, z - 0.11, 0.045, 0.55, 0.045);
  }
  for (const dz of [-0.10, 0, 0.10]) box(M.accent, x, 0.46, z + dz, 1.18, 0.055, 0.075);
  for (const y of [0.64, 0.77]) box(M.accent, x, y, z - 0.12, 1.18, 0.09, 0.04);
}

function serviceDoor(M, back, D) {
  const x = 0, face = back - 0.045;
  box(M.trim, x, 1.02, face, 1.04, 2.04, 0.085);
  box(M.door, x, 0.99, face - 0.055, 0.87, 1.83, 0.05);
  box(M.glass, x, 1.52, face - 0.087, 0.59, 0.45, 0.018);
  box(M.trim, x, 1.52, face - 0.10, 0.035, 0.45, 0.025);
  box(M.brass, x + 0.29, 0.97, face - 0.103, 0.035, 0.24, 0.035);
  box(M.stone, x, 0.075, Math.max(-D / 2 + 0.18, back - 0.16), 1.12, 0.15, 0.30);
  // A shallow rear rain hood and brackets meet the wall without changing the
  // main roof silhouette or pushing beyond the original back edge.
  box(M.accent, x, 2.14, back - 0.10, 1.24, 0.12, 0.20);
  for (const xx of [-0.53, 0.53]) box(M.metal, xx, 2.045, back - 0.05, 0.035, 0.17, 0.10);
  for (let i = 0; i < 7; i++) box(i % 2 ? M.trim : M.pot, -0.48 + i * 0.16, 2.14, back - 0.197, 0.035, 0.09, 0.006);
  box(M.accent, x, 2.33, face - 0.045, 0.40, 0.16, 0.045);
  // A small flat service label, offset from its plaque.
  const plate = decal(M.sign, x, 2.33, face - 0.072, 0.35, 0.11, '-z');
  atlasCell(plate, [cellXService(), 94, 86, 35]);
  for (const xx of [-0.70, 0.70]) {
    box(M.metal, xx, 1.86, back - 0.075, 0.14, 0.24, 0.08);
    box(M.bulb, xx, 1.85, back - 0.14, 0.085, 0.12, 0.04);
  }
}

function cellXService() { return 12; }

function airConditioner(M, wall, atX, atY) {
  const back = wall.box.min[2];
  for (const x of [atX - 0.28, atX + 0.28]) box(M.metal, x, atY - 0.29, back - 0.075, 0.05, 0.14, 0.17);
  roundedBox(M.trim, atX, atY, back - 0.13, 0.78, 0.45, 0.17, 0.022, { seg: 1, res: 2 });
  cylinder(M.roofEdge, atX - 0.16, atY, back - 0.222, 0.13, 0.016, { axis: 'z', seg: 10, res: 2 });
  for (let i = 0; i < 4; i++) box(M.metal, atX + 0.21, atY - 0.12 + i * 0.075, back - 0.224, 0.20, 0.016, 0.012);
  box(M.metal, atX + 0.33, atY - 0.29, back - 0.16, 0.035, 0.34, 0.05);
}

function downpipe(M, x, z, top) {
  cylinder(M.roofEdge, x, (top + 0.16) / 2, z, 0.032, top - 0.16, { seg: 8, res: 2 });
  for (const y of [0.45, top * 0.55, top - 0.12]) box(M.metal, x, y, z, 0.09, 0.035, 0.075);
  cylinder(M.roofEdge, x, 0.12, z + 0.05, 0.032, 0.12, { axis: 'z', seg: 8, res: 2 });
}

function roofTank(M, row, wall, aerial) {
  const roofY = 3.82;
  const x = row.w / 2 - 1.05, z = Math.max(-row.d / 2 + 0.82, wall.box.min[2] + 0.8);
  box(M.metal, x, roofY + 0.045, z, 0.56, 0.09, 0.58);
  cylinder(M.trim, x, roofY + 0.37, z, 0.24, 0.56, { seg: 10, res: 2 });
  for (const y of [roofY + 0.14, roofY + 0.58]) cylinder(M.metal, x, y, z, 0.255, 0.035, { seg: 10, res: 2 });
  cylinder(M.trim, x, roofY + 0.64, z, 0.10, 0.08, { seg: 8, res: 2 });
  // A pair of squat exhaust caps shares the B roof deck without changing its silhouette.
  for (const dx of [-0.72, -0.30]) {
    box(M.metal, x + dx, roofY + 0.12, z + 0.62, 0.24, 0.20, 0.24);
    box(M.roofEdge, x + dx, roofY + 0.23, z + 0.62, 0.31, 0.035, 0.31);
    for (let i = 0; i < 3; i++) box(M.trim, x + dx, roofY + 0.08 + i * 0.045, z + 0.75, 0.17, 0.014, 0.012);
  }
}

function normalizeBounds(row) {
  const parts = allParts(), solids = parts.filter((p) => !p.decal);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of solids) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]);
    max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      if (p.normals?.length) {
        const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]], length = Math.hypot(...n) || 1;
        p.normals[i] = n[0] / length; p.normals[i + 1] = n[1] / length; p.normals[i + 2] = n[2] / length;
      }
    }
    const pmin = [Infinity, Infinity, Infinity], pmax = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      pmin[k] = Math.min(pmin[k], p.positions[i + k]); pmax[k] = Math.max(pmax[k], p.positions[i + k]);
    }
    p.box = { min: pmin, max: pmax };
  }
}

export default async function make(row) {
  const aerial = row.short.includes('-03-'), big = row.short.includes('-b-v1');
  const { w: W, d: D, h: H } = row;
  const texture = await signSheet();
  const { materials, M } = makeMaterials(aerial, big, texture);
  M.landmark = materials.length;
  materials.push({ name: 'warm cream landmark entrance', color: rgba([236, 216, 170]) });
  M.bulb = materials.length;
  materials.push({ name: 'warm entry lamp glass', color: rgba(P.butter) });
  const source = pieces(readGlb(`${ORIGINALS}/${row.short}.glb`));
  const canopy = source.filter((p) => close(p.sourceColor[0], 0.863, 0.06) && dims(p)[0] > W * 0.66 && dims(p)[1] < 0.25 && dims(p)[2] > 0.70 && mid(p)[1] < 3.3)
    .sort((a, b) => dims(b)[0] - dims(a)[0])[0];
  const geometry = [];
  for (const p of source) {
    p.material = sourceMat(p, M, canopy);
    allParts().push(p); geometry.push(p);
  }
  const wall = geometry.filter((p) => close(p.sourceColor[0], 0.863, 0.06) && dims(p)[0] > W * 0.8 && dims(p)[1] > 2.5)
    .sort((a, b) => dims(b)[1] - dims(a)[1])[0];
  const frontDoor = geometry.filter((p) => close(p.sourceColor[0], 0.138, 0.05) && dims(p)[1] > 1.2 && dims(p)[1] < 1.8 && mid(p)[1] < 1.4)
    .sort((a, b) => dims(b)[1] - dims(a)[1])[0];
  if (!wall || !frontDoor) throw new Error(`Missing original museum wall or entrance in ${row.short}`);
  const signIndex = (aerial ? 2 : 0) + (big ? 1 : 0), cellX = (signIndex % 2) * 256, cellY = Math.floor(signIndex / 2) * 256;
  const boardZ = canopy ? canopy.box.max[2] - 0.004 : Math.min(frontDoor.box.max[2] + 0.025, D / 2 - 0.045);
  const boardY = canopy ? mid(canopy)[1] : Math.min(frontDoor.box.max[1] + 0.45, H - 0.75);
  const boardW = canopy ? Math.min(3.05, dims(canopy)[0] * 0.56) : 2.35;
  const boardH = canopy ? 0.43 : 0.37;
  box(M.accent, 0, boardY, boardZ - 0.035, boardW + 0.12, boardH + 0.08, 0.07);
  atlasCell(decal(M.sign, 0, boardY, boardZ + 0.004, boardW, boardH, '+z'), [cellX + 4, cellY + 5, 248, 77]);

  // Original front entrance leaf, frame, and approach remain in their measured positions.
  const doorX = mid(frontDoor)[0], doorZ = mid(frontDoor)[2], doorFront = frontDoor.box.max[2];
  box(M.brass, doorX + 0.22, 0.90, doorFront + 0.025, 0.035, 0.23, 0.035);
  box(M.brass, doorX + 0.22, 1.02, doorFront + 0.023, 0.07, 0.025, 0.035);
  box(M.brass, doorX + 0.22, 0.78, doorFront + 0.023, 0.07, 0.025, 0.035);
  const plateZ = Math.min(doorFront + 0.035, D / 2 - 0.025);
  box(M.trim, doorX + 0.69, 1.91, plateZ - 0.025, 0.40, 0.27, 0.05);
  atlasCell(decal(M.sign, doorX + 0.69, 1.91, plateZ + 0.004, 0.35, 0.20, '+z'), [cellX + 12, cellY + 94, 86, 35]);
  const lampZ = Math.min(doorFront + 0.05, D / 2 - 0.15);
  lamp(M, doorX + 0.82, 2.11, lampZ - 0.10);

  // Two front exhibition panes echo the museum's collection; miniature vehicles
  // sit between the solid wall and glazing so they read as objects behind glass.
  const faceZ = wall.box.max[2];
  const sideX = Math.min(W / 2 - 0.88, Math.max(2.75, dims(wall)[0] / 2 - 0.74));
  for (const x of [-sideX, sideX]) frontWindow(M, x, 1.67, faceZ + 0.018, 1.02, 1.12, aerial);
  // The factory rear panes stay clean jade and receive separated casings and flower ledges.
  for (const pane of geometry.filter((p) => p.material === M.glass && dims(p)[0] > 0.6 && dims(p)[1] > 0.8 && mid(p)[2] < wall.box.min[2] + 0.4)) backWindowTrim(M, pane);
  const bodyMidZ = (wall.box.min[2] + wall.box.max[2]) / 2;
  sideWindow(M, wall, 1, 2.14, bodyMidZ, 0.94, 1.12);
  sideWindow(M, wall, -1, 2.14, bodyMidZ, 0.94, 1.12);

  // A real framed rear staff door, threshold, and wall-mounted condenser.
  serviceDoor(M, wall.box.min[2], D);
  airConditioner(M, wall, Math.min(1.55, W / 2 - 1.35), 2.02);
  for (const x of [-W / 2 + 0.36, W / 2 - 0.36]) downpipe(M, x, wall.box.min[2] - 0.055, Math.min(3.15, wall.box.max[1] - 0.22));

  // Retain the source canopy width and depth; the fine stripes only dress its fascia.
  if (canopy) {
    const cc = mid(canopy), sz = canopy.box.max[2] - 0.009, aw = dims(canopy)[0];
    for (let i = 0; i < 11; i++) {
      const x = cc[0] - aw * 0.43 + i * aw * 0.086;
      box(i % 2 ? M.trim : M.pot, x, cc[1], sz, 0.075, Math.min(0.14, dims(canopy)[1] * 0.72), 0.018);
    }
  }

  const porchFront = canopy ? canopy.box.max[2] : frontDoor.box.max[2];
  const gardenZ = Math.min(porchFront - 0.28, D / 2 - 0.40);
  const gardenX = Math.min(W / 2 - 0.39, aerial && big ? 2.42 : 3.42);
  planter(M, -gardenX, gardenZ, true);
  planter(M, gardenX, gardenZ, false);
  const benchX = -Math.min(3.08, W / 2 - 0.72);
  const benchZ = Math.max(-D / 2 + 0.75, Math.min(porchFront - 0.53, D / 2 - 0.72));
  bench(M, benchX, benchZ);
  // Recycling bin at the opposite jamb, with a contrasting lid and label.
  const binX = Math.min(W / 2 - 0.34, Math.max(doorX + 1.10, 2.48));
  const binZ = Math.min(porchFront - 0.22, D / 2 - 0.39);
  roundedBox(M.accent, binX, 0.28, binZ, 0.34, 0.56, 0.34, 0.025, { seg: 1, res: 2 });
  box(M.roofEdge, binX, 0.57, binZ, 0.37, 0.045, 0.37);
  box(M.metal, binX, 0.49, binZ + 0.174, 0.18, 0.055, 0.012);

  if (big) {
    roofTank(M, row, wall, aerial);
  } else {
    // Low roof exhaust stays below the original hipped roof's existing top.
    const vX = Math.min(W / 2 - 0.50, 3.45), vZ = Math.max(-D / 2 + 0.42, wall.box.min[2] + 0.47);
    box(M.metal, vX, 3.47, vZ, 0.34, 0.14, 0.36);
    box(M.roofEdge, vX, 3.56, vZ, 0.42, 0.045, 0.42);
    for (let i = 0; i < 3; i++) box(M.trim, vX, 3.43 + i * 0.035, vZ + 0.19, 0.25, 0.012, 0.012);
  }

  normalizeBounds(row);
  return { materials, textures: [texture], bake: { strength: 0.15 } };
}
