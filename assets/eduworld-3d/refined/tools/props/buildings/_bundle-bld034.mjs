// Four Korean food-processing factories. The compact pair keeps its roof,
// rooftop housing, exhaust stack and silo; the two long sheds remain open
// at the cutaway front and retain their original packing and processing lines.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, concreteTexture, woodTexture, drawing } from '../../style.mjs';

const M = { wall: 0, inside: 1, roof: 2, trim: 3, frame: 4, glass: 5, floor: 6,
  steel: 7, dark: 8, door: 9, accent: 10, carton: 11, tape: 12, wood: 13,
  leaf: 14, pot: 15, lamp: 16, sign: 17, ui: 18, white: 19, blue: 20, silo: 21 };
const BUILDINGS = {
  61: { wall: [226, 207, 155], accent: [83, 150, 155], glass: [119, 177, 176], door: [44, 91, 91], sign: 0 },
  62: { wall: [225, 190, 145], accent: [78, 145, 165], glass: [113, 174, 190], door: [43, 83, 99], sign: 1 },
  63: { wall: [218, 206, 169], accent: [85, 151, 139], glass: [121, 179, 170], door: [43, 88, 77], sign: 2 },
  64: { wall: [222, 207, 165], accent: [89, 147, 160], glass: [115, 176, 187], door: [45, 86, 91], sign: 3 },
};
const TINT = c => [...c.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const B = (m, x, y, z, w, h, d, opts) => box(m, x, y, z, w, h, d, opts);
const C = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
const soft = (m, x, y, z, w, h, d, r = .022) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

async function sharedTextures() {
  const names = [
    ['곡물 제분 공장', '지역 곡물 가공 · 1998'],
    ['사료 배합 공장', '안전한 배합 · HACCP 관리'],
    ['도축·육가공장', '냉장 가공 · 위생 관리'],
    ['수산물 통조림 공장', '동해안 수산 · HACCP 관리'],
  ];
  const signRows = names.map(([title, sub], i) => `<g transform="translate(0 ${i * 64})">
    <rect x="3" y="3" width="506" height="58" rx="7" fill="#f8f4e8" stroke="#568c91" stroke-width="4"/>
    <path d="M17 12v42M495 12v42" stroke="#ce9678" stroke-width="3"/>
    <text x="256" y="30" text-anchor="middle" font-size="25" font-weight="bold" fill="#405566">${title}</text>
    <text x="256" y="50" text-anchor="middle" font-size="13" fill="#617889">${sub}</text></g>`).join('');
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei,sans-serif">${signRows}</svg>`, 512, 256);
  const ui = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <g><rect x="3" y="3" width="122" height="58" rx="5" fill="#405566"/><text x="64" y="28" font-size="22" fill="#f8f4e8">12-6</text><text x="64" y="48" font-size="12" fill="#b2decd">산업로</text></g>
    <g><rect x="131" y="3" width="122" height="58" rx="5" fill="#405566"/><text x="192" y="28" font-size="22" fill="#f8f4e8">12-7</text><text x="192" y="48" font-size="12" fill="#b2decd">산업로</text></g>
    <g><rect x="3" y="67" width="122" height="58" rx="5" fill="#405566"/><text x="64" y="92" font-size="22" fill="#f8f4e8">12-8</text><text x="64" y="112" font-size="12" fill="#b2decd">산업로</text></g>
    <g><rect x="131" y="67" width="122" height="58" rx="5" fill="#405566"/><text x="192" y="92" font-size="22" fill="#f8f4e8">12-9</text><text x="192" y="112" font-size="12" fill="#b2decd">산업로</text></g>
    <g><rect x="3" y="132" width="122" height="56" rx="4" fill="#f0dea0" stroke="#617889" stroke-width="3"/><text x="64" y="167" font-size="21" fill="#405566">안전제일</text></g>
    <g><rect x="131" y="132" width="122" height="56" rx="4" fill="#b2decd" stroke="#617889" stroke-width="3"/><text x="192" y="167" font-size="21" fill="#405566">가동중</text></g>
    <g><rect x="3" y="194" width="122" height="58" rx="4" fill="#f8f4e8" stroke="#78b2b0" stroke-width="3"/><text x="64" y="220" font-size="15" fill="#405566">검사 완료</text><path d="M28 235h72" stroke="#568c91" stroke-width="4"/></g>
    <g><rect x="131" y="194" width="122" height="58" rx="4" fill="#f8f4e8" stroke="#ce9678" stroke-width="3"/><text x="192" y="220" font-size="15" fill="#405566">냉장 보관</text><path d="M158 235h68" stroke="#ce9678" stroke-width="4"/></g>
  </svg>`, 256, 256);
  return [
    await concreteTexture(P.sand, { size: 128, joint: .8, seed: 3401 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 3402 }),
    signs, ui,
  ];
}

function atlasDecal(material, region, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u0, v0, u1, v1] = region;
  p.uvs = p.uvs.map((v, i) => i % 2 ? v0 + v * (v1 - v0) : u0 + v * (u1 - u0));
  return p;
}
const sign = (kind, x, y, z, w, h, facing = '+z') => atlasDecal(M.sign,
  [0, kind / 4, 1, (kind + 1) / 4], x, y, z, w, h, facing);
function plate(kind, x, y, z, w = .42, h = .20, facing = '+z') {
  const col = kind % 2, row = Math.floor(kind / 2);
  return atlasDecal(M.ui, [col * .5 + .008, row * .25 + .008, (col + 1) * .5 - .008, (row + 1) * .25 - .008], x, y, z, w, h, facing);
}
function notice(type, x, y, z, w = .46, h = .22, facing = '+z') {
  const cells = [[0, .5, .5, .75], [.5, .5, 1, .75], [0, .75, .5, 1], [.5, .75, 1, 1]];
  return atlasDecal(M.ui, cells[type], x, y, z, w, h, facing);
}

// A low-polygon frustum keeps the source silos' distinct tapered cap.
function cone(material, cx, baseY, cz, radius, height, segments = 12) {
  const P = [], N = [], U = [], I = [];
  const tipY = baseY + height;
  for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments, b = (i + 1) * Math.PI * 2 / segments;
    const p0 = [cx + radius * Math.cos(a), baseY, cz + radius * Math.sin(a)];
    const p1 = [cx + radius * Math.cos(b), baseY, cz + radius * Math.sin(b)];
    const p2 = [cx, tipY, cz];
    const ux = p1.map((v, k) => v - p0[k]), vx = p2.map((v, k) => v - p0[k]);
    let n = [ux[1] * vx[2] - ux[2] * vx[1], ux[2] * vx[0] - ux[0] * vx[2], ux[0] * vx[1] - ux[1] * vx[0]];
    const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
    if (n[1] < 0) n = n.map(v => -v);
    P.push(...p0, ...p2, ...p1); N.push(...n, ...n, ...n);
    U.push(i / segments, 1, (i + .5) / segments, 0, (i + 1) / segments, 1);
    const k = i * 3; I.push(k, k + 1, k + 2);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - radius, baseY, cz - radius], max: [cx + radius, tipY, cz + radius] } };
  allParts().push(part);
  return part;
}

// A four-corner shed roof keeps its exact high and low eave heights.
function slopePanel(material, x0, x1, zBack, zFront, yBack, yFront, thickness = .13) {
  const v = [
    [x0, yBack, zBack], [x1, yBack, zBack], [x1, yFront, zFront], [x0, yFront, zFront],
    [x0, yBack - thickness, zBack], [x1, yBack - thickness, zBack],
    [x1, yFront - thickness, zFront], [x0, yFront - thickness, zFront],
  ];
  const faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const f of faces) {
    const a = v[f[0]], b = v[f[1]], c = v[f[2]];
    const u = b.map((q, k) => q - a[k]), w = c.map((q, k) => q - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(...n) || 1, base = positions.length / 3;
    for (let i = 0; i < 4; i++) {
      const p = v[f[i]]; positions.push(...p); normals.push(...n.map(q => q / len));
      uvs.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [x0, Math.min(yBack, yFront) - thickness, zBack], max: [x1, Math.max(yBack, yFront), zFront] } };
  allParts().push(part);
  return part;
}

function backWall(row, x0, x1, rear, top, wallZ, winY, windowXs, windowW = .76, windowH = .66) {
  const bot = .16, wallT = .18, lowTop = winY - windowH / 2 - .05, highBottom = winY + windowH / 2 + .05;
  B(M.wall, (x0 + x1) / 2, (bot + lowTop) / 2, wallZ, x1 - x0, lowTop - bot, wallT);
  if (top > highBottom) B(M.wall, (x0 + x1) / 2, (highBottom + top) / 2, wallZ, x1 - x0, top - highBottom, wallT);
  let edge = x0;
  for (const wx of windowXs) {
    const a = wx - windowW / 2, b = wx + windowW / 2;
    if (a > edge) B(M.wall, (edge + a) / 2, winY, wallZ, a - edge, windowH, wallT);
    edge = b;
  }
  if (edge < x1) B(M.wall, (edge + x1) / 2, winY, wallZ, x1 - edge, windowH, wallT);
  for (let i = 0; i < windowXs.length; i++) {
    const x = windowXs[i], paneZ = rear + .055, frameZ = rear - .018;
    // Opaque flat panes stay in their original cool green family; the open
    // cutaway rooms show the same stock and work surfaces from the front.
    B(M.glass, x, winY, paneZ, windowW - .035, windowH - .035, .022);
    for (const dx of [-1, 1]) B(M.trim, x + dx * (windowW / 2), winY, frameZ, .055, windowH + .11, .05);
    for (const dy of [-1, 1]) B(M.trim, x, winY + dy * (windowH / 2), frameZ, windowW + .055, .055, .05);
    B(M.frame, x, winY, frameZ - .032, .028, windowH - .02, .022);
    B(M.frame, x, winY - .03, frameZ - .034, windowW - .02, .028, .022);
    B(M.trim, x, winY - windowH / 2 - .10, rear + .03, windowW + .14, .10, .22);
    B(M.trim, x, winY + windowH / 2 + .095, rear + .03, windowW + .11, .07, .18);
    // Shelf-edge tins and cartons sit just inside the glazed opening.
    for (let j = 0; j < 3; j++) {
      const px = x + (j - 1) * .20;
      B([M.blue, M.accent, M.carton][j], px, winY - .19, rear + .12, .14, .21, .11);
      B(M.white, px, winY - .12, rear + .179, .075, .025, .008);
    }
  }
}

function frontWindow(x, y, wallZ, w = .66, h = .56) {
  const paneZ = wallZ + .105, frameZ = wallZ + .145;
  B(M.glass, x, y, paneZ, w - .055, h - .055, .018);
  for (const dx of [-1, 1]) B(M.trim, x + dx * w / 2, y, frameZ, .055, h + .10, .045);
  for (const dy of [-1, 1]) B(M.trim, x, y + dy * h / 2, frameZ, w + .05, .055, .045);
  B(M.frame, x, y, frameZ + .029, .025, h - .025, .022);
  B(M.frame, x, y - .025, frameZ + .031, w - .02, .024, .022);
  B(M.trim, x, y - h / 2 - .095, wallZ + .14, w + .15, .09, .20);
  B(M.trim, x, y + h / 2 + .085, wallZ + .12, w + .11, .055, .14);
}

function rearServices(row, c, type) {
  const { back, right, left, roofY } = c;
  // Downpipe, swan neck, clips and a wall-hung compressor all touch the shell.
  for (const x of [left + .15, right - .15]) {
    C(M.accent, x, (roofY + .34) / 2, back - .145, .033, roofY - .34, 'y', 8);
    for (const y of [.46, roofY - .25]) B(M.trim, x, y, back - .15, .075, .045, .055);
    B(M.accent, x, roofY - .10, back - .075, .065, .06, .15);
  }
  const ax = right - .62, ay = .92, az = back - .07;
  soft(M.trim, ax, ay, az, .72, .46, .20, .025);
  C(M.dark, ax - .13, ay, az - .112, .145, .018, 'z', 10);
  C(M.steel, ax - .13, ay, az - .128, .11, .012, 'z', 10);
  for (let i = 0; i < 4; i++) B(M.steel, ax - .13 + (i - 1.5) * .052, ay, az - .139, .012, .20, .012);
  for (const dx of [-.22, .22]) B(M.steel, ax + dx, ay - .27, az, .055, .06, .20);
  B(M.trim, ax + .23, ay, az - .12, .13, .30, .026);
  notice(0, ax + .23, ay, az - .137, .11, .24, '-z');
}

function planter(x, z, scale = 1) {
  const s = scale;
  B(M.pot, x, .14 * s + .12, z, .34 * s, .24 * s, .34 * s);
  B(M.trim, x, .14 * s + .245, z, .37 * s, .035 * s, .37 * s);
  B(M.dark, x, .14 * s + .268, z, .29 * s, .012 * s, .29 * s);
  for (const [dx, dz, w, h] of [[-.08, .02, .15, .32], [.07, .00, .16, .42], [0, -.06, .13, .35]]) {
    B(M.leaf, x + dx * s, .14 * s + .28 * s + h * s / 2, z + dz * s, w * s, h * s, .12 * s);
    B(M.leaf, x + dx * s + .045 * s, .14 * s + .36 * s, z + dz * s + .04 * s, .16 * s, .07 * s, .10 * s);
  }
}

function bin(x, z, color = M.accent) {
  soft(color, x, .40, z, .36, .52, .35, .025);
  B(M.trim, x, .675, z, .39, .055, .38);
  B(M.dark, x, .69, z + .012, .20, .015, .13);
  notice(1, x, .40, z + .181, .22, .23);
}

function bench(x, z, width = 1.20) {
  for (const dx of [-width * .36, width * .36]) {
    B(M.steel, x + dx, .31, z, .065, .38, .34);
    B(M.steel, x + dx, .59, z - .14, .045, .60, .045);
  }
  for (let i = 0; i < 3; i++) B(M.wood, x, .53, z - .13 + i * .12, width, .055, .105);
  B(M.wood, x, .76, z - .16, width, .09, .045);
}

function carton(x, y, z, w = .48, h = .40, d = .42, front = '+z') {
  B(M.carton, x, y, z, w, h, d);
  B(M.tape, x, y + h / 2 + .004, z, .05, .009, d - .02);
  if (front === '+z') {
    B(M.tape, x, y, z + d / 2 + .004, .045, h - .025, .009);
    B(M.white, x + w * .17, y + .015, z + d / 2 + .010, w * .42, h * .31, .008);
    notice(3, x + w * .17, y + .015, z + d / 2 + .016, w * .37, h * .24);
  }
}

function rack(x, z, width, rows = 3, front = '+z', cartonMat = true) {
  const depth = .76, y0 = .42, rowH = .63;
  for (const dx of [-width / 2, width / 2]) {
    B(M.frame, x + dx, y0 + rows * rowH / 2, z, .075, rows * rowH + .10, depth);
    B(M.steel, x + dx, .20, z, .14, .06, depth + .06);
  }
  for (let j = 0; j <= rows; j++) {
    const sy = y0 + j * rowH;
    B(M.trim, x, sy, z, width, .065, depth);
    if (front === '+z') B(M.frame, x, sy - .015, z + depth / 2 + .026, width - .05, .055, .035);
    if (j === rows) continue;
    const count = width > 1.8 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const px = x + (i - (count - 1) / 2) * Math.min(.57, width / count * .82);
      const pz = z + (front === '+z' ? .015 : -.015);
      const py = sy + .29;
      if (cartonMat) carton(px, py, pz, .45, .45, .48, front);
      else {
        B(M.blue, px, py, pz, .47, .48, .45);
        B(M.white, px, py, pz + .232, .35, .10, .012);
        B(M.accent, px, py + .18, pz + .238, .15, .035, .014);
      }
    }
  }
}

function door(row, type, frontWallZ, awning = true) {
  const x = row.entrance.x, wallFront = frontWallZ + .09;
  const face = wallFront + .025, width = .86, h = 2.06;
  // Dark teal leaf, clean upper glass, kick plate, push bar and metal pull.
  B(M.door, x, .16 + h / 2, face - .035, width, h, .055);
  B(M.glass, x, 1.53, face + .004, .67, .73, .014);
  B(M.frame, x - .43, 1.19, face + .017, .05, 1.98, .055);
  B(M.frame, x + .43, 1.19, face + .017, .05, 1.98, .055);
  B(M.frame, x, 2.18, face + .017, .91, .06, .055);
  B(M.trim, x, .55, face + .017, .80, .56, .026);
  B(M.steel, x + .25, 1.06, face + .044, .045, .31, .045);
  B(M.steel, x + .20, 1.07, face + .061, .14, .032, .022);
  B(M.steel, x + .25, .89, face + .043, .035, .035, .042);
  // The modest door light and address plate are both attached to the entry jamb.
  B(M.dark, x - .60, 2.18, wallFront + .035, .16, .20, .10);
  soft(M.lamp, x - .60, 2.18, wallFront + .094, .09, .13, .035, .012);
  B(M.trim, x + .58, 1.98, wallFront + .035, .48, .26, .08);
  plate(type - 61, x + .58, 1.98, wallFront + .079, .42, .20);
  // Entrance point is a short step beyond the door; keep the landing in the footprint.
  const edge = Math.min(row.d / 2 - .035, row.entrance.z + .015);
  B(M.floor, x, .155, (wallFront + edge) / 2, 1.18, .07, Math.max(.15, edge - wallFront));
  B(M.trim, x, .22, Math.min(edge - .11, wallFront + .24), 1.05, .10, .27);
  if (awning) {
    const az = Math.min(row.d / 2 - .20, wallFront + .19);
    B(M.roof, x, 2.36, az, 1.32, .10, .38);
    for (let i = 0; i < 6; i++) B(i % 2 ? M.trim : M.white, x - .55 + i * .22, 2.295, az + .13, .20, .04, .035);
    for (const dx of [-.49, .49]) B(M.steel, x + dx, 2.18, az - .08, .035, .28, .04);
  }
}

function frontSign(kind, x, y, wallFace, width, height = .44, hanging = false) {
  const z = wallFace + (hanging ? .06 : .055);
  B(M.frame, x, y, z - .044, width + .12, height + .10, .08);
  B(M.white, x, y, z, width + .04, height + .035, .025);
  sign(kind, x, y, z + .018, width, height, '+z');
  if (hanging) for (const dx of [-width * .36, width * .36]) B(M.steel, x + dx, y + height / 2 + .11, wallFace - .005, .035, .24, .05);
}

function entryVestibule(row, bodyFront, entryWallZ) {
  const x = row.entrance.x, from = bodyFront + .09, to = entryWallZ + .09, length = to - from;
  if (length <= .12) return;
  const z = (from + to) / 2, width = 1.08;
  // A short walled entry run places the threshold at the catalog approach point
  // while joining the recessed silo-plant facade to the street canopy.
  for (const side of [-1, 1]) {
    B(M.wall, x + side * (width / 2), 1.11, z, .12, 1.90, length);
    B(M.inside, x + side * (width / 2 - .059), 1.11, z, .012, 1.80, length - .04);
  }
  B(M.floor, x, .18, z, width - .12, .06, length);
  const canopyLength = Math.min(length + .28, 2 * (row.d / 2 - .035 - z));
  B(M.roof, x, 2.36, z, 1.32, .10, canopyLength);
  const canopyFront = z + canopyLength / 2 - .015;
  for (let i = 0; i < 6; i++) B(i % 2 ? M.trim : M.white, x - .55 + i * .22, 2.295, canopyFront, .20, .04, .035);
  for (const side of [-1, 1]) B(M.steel, x + side * .49, 2.18, z, .035, .28, length + .10);
}

function entryStreet(row, type, frontZ, options = {}) {
  const doorX = row.entrance.x, outsideZ = Math.min(row.d / 2 - .43, Math.max(frontZ + .55, row.entrance.z - .30));
  const plantX = Math.max(-row.w / 2 + .36, Math.min(row.w / 2 - .36, doorX - 1.10));
  planter(plantX, outsideZ, .82);
  const binX = Math.min(row.w / 2 - .28, doorX + 1.65);
  bin(binX, Math.min(row.d / 2 - .28, outsideZ + .12));
  if (options.bench !== false) {
    const bx = Math.max(-row.w / 2 + .75, Math.min(row.w / 2 - .75, doorX + 2.55));
    bench(bx, Math.min(row.d / 2 - .37, outsideZ - .43), 1.12);
  }
  if (options.extraPlant) planter(Math.min(row.w / 2 - .30, doorX + 3.30), Math.min(row.d / 2 - .40, outsideZ + .55), .68);
}

function addMaterials(config) {
  const wall = config.wall;
  return [
    { name: 'Warm matte factory render', color: TINT(wall) },
    { name: 'Pale interior lining', color: TINT(mix(wall, P.ivory, .43)) },
    { name: 'Blue-green standing seam roof', color: TINT(config.accent) },
    { name: 'Warm ivory trim', color: TINT(P.ivory) },
    { name: 'Factory teal frames', color: TINT(mix(config.accent, P.navy, .20)) },
    { name: 'Clean flat original-colour glass', color: [...TINT(config.glass).slice(0, 3), .84], alpha: 'blend' },
    { name: 'Paved apron and interior floor', texture: 0 },
    { name: 'Matte utility steel', color: TINT([132, 143, 145]) },
    { name: 'Dark rubber and machinery gaps', color: TINT([77, 86, 83]) },
    { name: 'Deep teal glazed doors', color: TINT(config.door) },
    { name: 'Pastel process enamel', color: TINT(mix(config.accent, P.mint, .28)) },
    { name: 'Kraft packing cartons', color: TINT([190, 139, 81]) },
    { name: 'Pale packing tape', color: TINT([241, 218, 153]) },
    { name: 'Oak benches and pallets', texture: 1 },
    { name: 'Sage leaves', color: TINT([116, 157, 105]) },
    { name: 'Terracotta planters', color: TINT([184, 116, 87]) },
    { name: 'Warm light glass', color: TINT(P.butter) },
    { name: 'Korean factory signboards', texture: 2 },
    { name: 'Korean address and safety labels', texture: 3 },
    { name: 'Milk-white enamel', color: TINT([242, 238, 216]) },
    { name: 'Sea-blue equipment', color: TINT([93, 138, 157]) },
    { name: 'Silo cream enamel', color: TINT(mix(wall, P.ivory, .30)) },
  ];
}

async function siloPlant(row, type, config) {
  const w = row.w - .60, d = row.d - (type === 61 ? 1.78 : 1.70), left = -w / 2, right = w / 2;
  const rear = -d / 2, front = d / 2, bodyTop = 3.55, wallZ = front;
  B(M.floor, 0, .08, 0, row.w, .16, row.d);
  B(M.floor, 0, .174, 0, row.w - .24, .025, row.d - .24);
  // Three back windows are real openings with glass set inside their frames.
  backWall(row, left, right, rear, bodyTop, rear + .09, 1.72, [-1.38, 0, 1.38], .82, .68);
  for (const x of [left + .09, right - .09]) {
    B(M.wall, x, (.16 + bodyTop) / 2, 0, .18, bodyTop - .16, d);
    B(M.inside, x + (x < 0 ? .095 : -.095), (bodyTop + .16) / 2, 0, .012, bodyTop - .24, d - .28);
  }
  const dx = row.entrance.x, doorW = .88, doorTop = 2.22;
  B(M.wall, (left + dx - doorW / 2 - .10) / 2, (bodyTop + .16) / 2, wallZ, dx - doorW / 2 - .10 - left, bodyTop - .16, .18);
  B(M.wall, (dx + doorW / 2 + .10 + right) / 2, (bodyTop + .16) / 2, wallZ, right - dx - doorW / 2 - .10, bodyTop - .16, .18);
  B(M.wall, dx, (bodyTop + doorTop) / 2, wallZ, doorW + .20, bodyTop - doorTop, .18);
  B(M.inside, 0, .23, 0, w - .30, .07, d - .30);
  B(M.roof, 0, bodyTop + .09, 0, w + .18, .18, d + .18);
  B(M.roof, 0, bodyTop - .025, rear + .04, w + .18, .055, .14);
  // A small continuous gutter and downspouts follow the original flat roof edge.
  B(M.trim, 0, bodyTop - .005, front + .08, w - .12, .07, .06);

  // The tall front silo and its cone are the recognisable landmark on both plants.
  const sx = dx + (type === 61 ? 1.12 : 1.08), sz = front + .43;
  const siloBase = .38, siloTop = type === 61 ? 3.55 : 3.38, siloH = siloTop - siloBase;
  C(M.silo, sx, (siloTop + siloBase) / 2, sz, .40, siloH, 'y', 12);
  for (const y of [siloBase + .12, siloBase + .95, siloBase + 1.82, siloTop - .13]) {
    C(M.accent, sx, y, sz, .416, .055, 'y', 12);
  }
  cone(M.roof, sx, siloTop, sz, .42, type === 61 ? .43 : .38, 12);
  C(M.frame, sx + .34, 1.98, sz + .035, .024, 2.56, 'y', 8);
  for (let i = 0; i < 10; i++) B(M.steel, sx + .38, .75 + i * .25, sz + .035, .25, .026, .034);
  for (const y of [.62, 1.84, 3.05]) B(M.trim, sx + .34, y, sz + .035, .11, .035, .11);
  // A lower outlet and a short transfer pipe make the grain/feed use legible.
  B(M.trim, sx, .62, sz + .32, .25, .32, .17);
  B(M.dark, sx, .48, sz + .32, .20, .05, .15);
  B(M.steel, sx + .49, 3.14, sz, .16, .19, .16);
  B(M.accent, sx + .49, 3.10, sz + .03, .06, .08, .22);
  if (type === 61) {
    // Grain delivery pipe and a small turquoise inspection hatch.
    C(M.steel, sx - .30, 3.37, sz - .08, .065, 1.48, 'y', 8);
    B(M.trim, sx - .30, 2.64, sz - .08, .19, .05, .19);
    B(M.white, sx + .53, 2.22, sz + .10, .25, .31, .04);
  } else {
    // A branch chute and two compact feed-specification boards distinguish the mixer.
    C(M.steel, sx - .30, 3.10, sz - .08, .065, 1.04, 'y', 8);
    B(M.steel, sx - .12, 2.62, sz - .08, .40, .08, .08);
    B(M.trim, sx + .53, 2.20, sz + .10, .28, .34, .05);
    notice(2, sx + .53, 2.20, sz + .128, .23, .22);
  }

  const entryWallZ = Math.min(front - .03, row.d / 2 - .22);
  const entryDoorWallZ = row.d / 2 - .22;
  // The plant facade remains recessed around its exposed silo, while a short
  // enclosed run carries the door and approach to the prescribed entrance.
  entryVestibule(row, front, entryDoorWallZ);
  door(row, type, entryDoorWallZ, false);
  const frontFace = entryWallZ + .09;
  frontSign(config.sign, 0, bodyTop - .38, frontFace, 3.05, .46, false);
  // Raised panel bands, two clean windows, corner trim and a safety notice break up the broad shell.
  B(M.accent, 0, .35, frontFace + .018, w - .30, .23, .035);
  B(M.trim, 0, .49, frontFace + .034, w - .40, .045, .025);
  for (const x of [left + .12, right - .12]) B(M.trim, x, 1.91, frontFace + .031, .12, 2.72, .06);
  for (const x of [dx + 2.03, dx + 3.03]) frontWindow(x, 1.77, entryWallZ, .62, .55);
  B(M.frame, right - .37, 1.48, frontFace + .035, .46, .39, .07);
  notice(0, right - .37, 1.48, frontFace + .076, .39, .31);
  C(M.accent, right - .12, (bodyTop + .35) / 2, frontFace + .08, .027, bodyTop - .35, 'y', 8);
  for (const y of [.55, bodyTop - .23]) B(M.trim, right - .12, y, frontFace + .10, .08, .04, .05);
  rearServices(row, { back: rear, right, left, roofY: bodyTop }, type);
  // A service cabinet, product samples and a short interior conveyor sit behind the windows.
  B(M.trim, .52, .72, rear + .44, 1.18, .92, .62);
  B(M.steel, .52, 1.21, rear + .43, 1.22, .055, .64);
  for (let i = 0; i < 4; i++) B([M.blue, M.accent, M.carton, M.white][i], .12 + i * .27, 1.36, rear + .43, .19, .22, .24);
  for (let i = 0; i < 3; i++) B(M.inside, -1.55 + i * .22, 1.38, rear + .10, .12, .25, .08);
  entryStreet(row, type, front, { extraPlant: true });

  // Original square roof housing and vertical exhaust stack, with a restrained vent cluster.
  const hx = .82, hz = rear + .90;
  if (type === 61) {
    B(M.silo, hx, 4.31, hz, 1.16, .76, .98);
    B(M.trim, hx, 4.70, hz, 1.24, .06, 1.06);
    C(M.accent, hx, 4.89, hz, .145, .22, 'y', 10); // top exactly 5 m
    C(M.dark, hx, 5.0 - .025, hz, .105, .025, 'y', 10);
  } else {
    B(M.silo, hx, 4.02, hz, 1.10, .54, .92);
    B(M.trim, hx, 4.30, hz, 1.18, .05, .99);
    C(M.accent, hx, 4.405, hz, .14, .19, 'y', 10); // top exactly 4.5 m
  }
  for (let i = 0; i < 4; i++) B(M.steel, hx - .22 + i * .145, type === 61 ? 3.92 : 3.82, hz + .50, .06, .13, .05);
  C(M.steel, right - .50, bodyTop + .15, rear + .65, .10, .30, 'y', 8);

  // A freestanding loading pallet and bags recall the plant's original front details.
  const px = Math.min(right - .75, dx + 2.52), pz = Math.min(front + .56, row.d / 2 - .35);
  B(M.wood, px, .24, pz, 1.05, .12, .62);
  for (let i = 0; i < 3; i++) {
    soft(M.carton, px - .30 + i * .30, .57, pz, .27, .52, .50, .025);
    B(M.white, px - .30 + i * .30, .58, pz + .257, .12, .20, .012);
  }
  return { materials: addMaterials(config), textures: await sharedTextures(), bake: { strength: .15 } };
}

function shedWallShell(row, type, config, c) {
  const { left, right, rear, front, bodyTop, wallZ } = c;
  B(M.floor, 0, .08, 0, row.w, .16, row.d);
  B(M.floor, 0, .174, 0, row.w - .24, .025, row.d - .24);
  backWall(row, left, right, rear, bodyTop, rear + .09, type === 63 ? 1.78 : 1.57, [-2.55, 0, 2.55], .84, .68);
  // The cutaway keeps its open front, and the original open side return stays short.
  B(M.wall, left + .09, bodyTop / 2 + .08, (rear + front) / 2, .18, bodyTop - .16, front - rear);
  if (type === 63) {
    B(M.wall, right - .09, bodyTop / 2 + .08, (rear + .95) / 2, .18, bodyTop - .16, .95 - rear);
    B(M.inside, left + .19, bodyTop / 2 + .10, 0, .012, bodyTop - .32, front - rear - .22);
    B(M.inside, right - .20, 1.24, (rear + .88) / 2, .012, 2.12, .88 - rear);
  } else {
    B(M.wall, right - .09, bodyTop / 2 + .08, (rear + front) / 2, .18, bodyTop - .16, front - rear);
    B(M.inside, left + .19, bodyTop / 2 + .10, 0, .012, bodyTop - .32, front - rear - .22);
    B(M.inside, right - .20, bodyTop / 2 + .10, 0, .012, bodyTop - .32, front - rear - .22);
  }
  // A door-sized entry return is the only front wall; the processing bays stay visible.
  const x = row.entrance.x, opening = .88, stubL = Math.max(left + .30, x - 1.30), stubR = Math.min(x + 1.24, right - .30);
  B(M.wall, (stubL + x - opening / 2 - .08) / 2, (bodyTop + .16) / 2,
    wallZ, x - opening / 2 - .08 - stubL, bodyTop - .16, .18);
  B(M.wall, (x + opening / 2 + .08 + stubR) / 2, (bodyTop + .16) / 2,
    wallZ, stubR - x - opening / 2 - .08, bodyTop - .16, .18);
  B(M.wall, x, (bodyTop + 2.22) / 2, wallZ, opening + .16, bodyTop - 2.22, .18);
}

async function openShed(row, type, config) {
  const isMeat = type === 63;
  const bodyW = row.w - .72, bodyD = row.d - (isMeat ? .66 : .46);
  const left = -bodyW / 2, right = bodyW / 2, rear = -bodyD / 2, front = bodyD / 2;
  const bodyTop = isMeat ? 2.88 : 2.77;
  const wallZ = Math.min(row.entrance.z - .14, row.d / 2 - .22);
  const c = { left, right, rear, front, bodyTop, wallZ };
  shedWallShell(row, type, config, c);
  let roofFrontZ;
  if (isMeat) {
    // The low mono-pitch canopy is the source roof form. The high back eave
    // and low open-front eave retain its long, shallow processing-shed profile.
    const rb = -row.d / 2 + .20, rf = 1.00;
    const yb = row.h, yf = 2.96;
    slopePanel(M.roof, left - .02, right + .02, rb, rf, yb, yf, .14);
    B(M.trim, 0, yf - .035, rf - .015, bodyW + .05, .07, .08);
    for (const x of [left + .14, right - .14]) B(M.trim, x, 2.74, rf - .12, .09, .20, .10);
    roofFrontZ = rf;
  } else {
    // The original flat roof is a rear roof deck; the open packing bay stays uncovered.
    roofFrontZ = .55;
    const roofDepth = roofFrontZ - rear;
    B(M.roof, 0, 2.89, (rear + roofFrontZ) / 2, bodyW + .20, .16, roofDepth);
    B(M.trim, 0, 2.80, roofFrontZ - .015, bodyW + .18, .05, .12);
    B(M.trim, 0, 2.80, rear + .08, bodyW + .18, .05, .13);
    // Raised cream canopy and its thin teal front lip preserve the roof landmark.
    B(M.trim, .30, 3.13, -.28, 4.95, .18, 1.53);
    for (const x of [-1.92, 2.52]) for (const z of [-.90, .31]) B(M.steel, x, 3.035, z, .07, .13, .07);
    B(M.accent, .30, 3.225, -.28, 4.82, .045, 1.43);
    B(M.accent, .30, 3.13, .505, 4.95, .14, .045);
    for (const x of [-1.45, .30, 2.05]) B(M.white, x, 3.255, -.28, .045, .04, 1.34);
  }

  door(row, type, wallZ, true);
  const signZ = roofFrontZ - .055;
  const signY = isMeat ? 2.68 : 2.53;
  // Fascia board hangs from the canopy front beam without closing the room.
  B(M.frame, 0, signY, signZ - .065, Math.min(bodyW - .15, 4.9), .17, .13);
  frontSign(config.sign, 0, signY, signZ, Math.min(bodyW - .28, 4.72), .42, true);
  // Front cut edge is lined in a light finish; compact lights touch the roof underside.
  for (const x of [-bodyW * .30, bodyW * .18]) {
    B(M.steel, x, isMeat ? 2.96 : 2.78, rear + .85, .78, .06, .18);
    B(M.lamp, x, isMeat ? 2.92 : 2.74, rear + .85, .68, .018, .12);
  }
  rearServices(row, { back: rear, right, left, roofY: bodyTop }, type);
  openEquipment(row, type, c);
  entryStreet(row, type, front, { extraPlant: true, bench: true });
  if (!isMeat) {
    // A vent stack on the canopy's open end reaches the source's exact height.
    B(M.trim, -1.75, 3.12, -1.20, .44, .20, .42);
    C(M.accent, -1.75, row.h - .105, -1.20, .135, .21, 'y', 10);
    B(M.trim, -1.75, row.h - .012, -1.20, .34, .024, .34);
    C(M.steel, 3.35, 2.97, -1.55, .12, .25, 'y', 8);
  }
  return { materials: addMaterials(config), textures: await sharedTextures(), bake: { strength: .15 } };
}

function meatLine(x, z) {
  // Stainless meat-prep bench with a mint splashback and clean instrument tubs.
  for (const dx of [-.78, .78]) for (const dz of [-.32, .32]) B(M.steel, x + dx, .56, z + dz, .055, .78, .055);
  B(M.white, x, .97, z, 1.82, .12, .82);
  B(M.steel, x, 1.045, z, 1.76, .035, .76);
  B(M.accent, x, 1.40, z - .34, 1.72, .55, .065);
  for (let i = 0; i < 5; i++) B(M.trim, x - .65 + i * .325, 1.40, z - .298, .025, .48, .025);
  for (let i = 0; i < 3; i++) {
    B([M.blue, M.white, M.accent][i], x - .53 + i * .52, 1.12, z + .13, .38, .11, .32);
    B(M.trim, x - .53 + i * .52, 1.20, z + .13, .40, .04, .33);
  }
  B(M.dark, x + .92, 1.42, z - .24, .20, .34, .08);
  B(M.white, x + .92, 1.42, z - .19, .15, .24, .02);
}

function openEquipment(row, type, c) {
  if (type === 63) {
    // Original open room: left packing rack, centre weighing station, and the right wash/cut line.
    B(M.wood, -2.04, .22, .62, 2.70, .12, .78);
    rack(-2.00, .48, 2.24, 3, '+z', true);
    B(M.white, -3.30, 1.18, 1.48, .88, .10, .60);
    B(M.blue, -3.50, 1.57, 1.52, .45, .62, .08);
    B(M.dark, -3.50, 1.58, 1.568, .35, .43, .016);
    notice(2, -3.50, 1.58, 1.582, .29, .28);
    B(M.steel, -3.50, 1.10, 1.56, .07, .60, .07);
    meatLine(1.73, .36);
    rack(3.43, -.66, 1.30, 2, '+z', false);
    B(M.floor, .45, .155, 2.12, 1.35, .035, .18);
    for (let i = 0; i < 4; i++) C(M.white, 2.05 + i * .31, 1.66, .22, .09, .28, 'y', 8);
    // A hand trolley and a low wash basin remain in the open floor, clear of the door.
    B(M.steel, .28, .45, 1.55, .85, .08, .58);
    for (const x of [-.03, .59]) C(M.dark, x, .24, 1.55, .10, .09, 'x', 8);
    B(M.white, .28, .87, 1.55, .65, .18, .44);
  } else {
    // Original cannery cutaway: the left cold-room block and right packing rack survive.
    B(M.inside, -3.48, 1.37, -.34, 1.54, 2.34, 1.40);
    B(M.white, -3.48, 2.58, -.34, 1.58, .10, 1.44);
    B(M.accent, -3.48, .34, .39, 1.30, .16, .025);
    for (const y of [.74, 1.48, 2.20]) {
      B(M.trim, -2.69, y, -.33, .08, .075, 1.38);
      B(M.frame, -2.63, y + .21, -.33, .07, .43, 1.35);
    }
    // The actual open bays carry a three-tier carton rack and a sorting table.
    B(M.wood, 2.74, .22, .68, 2.52, .12, .85);
    rack(2.72, .53, 2.18, 3, '+z', true);
    B(M.white, .07, .91, .62, 1.60, .12, .75);
    for (const dx of [-.66, .66]) B(M.steel, .07 + dx, .56, .62, .055, .64, .055);
    B(M.blue, .08, 1.20, .47, .39, .42, .38);
    B(M.dark, .08, 1.22, .67, .29, .27, .018);
    notice(3, .08, 1.22, .684, .24, .20);
    for (const x of [-.62, -.20, .22, .64]) {
      C(M.accent, x, 1.38, 1.49, .13, .34, 'y', 10);
      B(M.white, x, 1.58, 1.49, .17, .055, .17);
    }
    B(M.steel, .28, .34, -1.38, 1.10, .34, .48);
    for (let i = 0; i < 4; i++) B(M.carton, -.05 + i * .23, .58, -1.38, .18, .18, .32);
  }
}

function verifyEnvelope(row) {
  const ps = allParts().filter(p => !p.decal);
  const lo = [0, 1, 2].map(k => Math.min(...ps.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...ps.map(p => p.box.max[k])));
  const want = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const got = hi[k] - lo[k];
    if (Math.abs(got - want[k]) > .002 || (k === 1 && Math.abs(lo[k]) > .002))
      throw new Error(`bld034 envelope mismatch: got ${got.toFixed(4)} on axis ${k}, expected ${want[k]}; min=${lo[k]} max=${hi[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 9500) throw new Error(`bld034 town point budget nearly exceeded: ${points}`);
}

export default async function makeIndustry(row) {
  const type = Number(row.short.match(/mf-(\d+)/)?.[1]);
  const config = BUILDINGS[type];
  if (!config) throw new Error(`Not in bundle bld034: ${row.short}`);
  const result = type < 63 ? await siloPlant(row, type, config) : await openShed(row, type, config);
  verifyEnvelope(row);
  return result;
}
