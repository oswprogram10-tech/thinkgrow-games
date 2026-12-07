// Healthcare room vignettes: preserve the original open +z frontage and equipment coordinates.
// All six share exactly the same six small textures, including a Korean print atlas.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, paintTexture, fabricTexture, tileTexture, metalTexture, drawing } from '../../style.mjs';

const M = { ivory: 0, teal: 1, mint: 2, navy: 3, cloth: 4, steel: 5, floor: 6, print: 7,
  rubber: 8, butter: 9, peach: 10, glass: 11, sand: 12, wall: 13, paper: 14, blush: 15 };
const names = ['고압산소 치료실', '골밀도 검사실', '권역 응급의료센터', '근접방사선 치료실', '난임 시술센터', '내시경 검사부'];
const codes = ['188', '445', '181', '433', '215', '199'];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const linear = v => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const tint = c => c.map((v, i) => Math.min(1, linear(v) / linear(P.ivory[i]))).concat(1);
const solid = c => c.map(v => v / 255).concat(1);
const rb = (m, x, y, z, w, h, d, r = 0.012) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 9, uv: 0.65 });
const bx = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.65 });
const cy = (m, x, y, z, r, len, axis = 'y', seg = 12) => cylinder(m, x, y, z, r, len, { axis, seg, res: 9, uv: 0.5 });

function print(tile, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing);
  const col = tile % 2, row = Math.floor(tile / 2);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + 0.018 + part.uvs[i] * 0.964) / 2;
    part.uvs[i + 1] = (row + 0.055 + part.uvs[i + 1] * 0.89) / 8;
  }
  return part;
}

function rod(m, a, b, radius = 0.012, seg = 8) {
  const d = b.map((v, k) => v - a[k]), len = Math.hypot(...d), mid = a.map((v, k) => (v + b[k]) / 2);
  const part = cy(m, 0, 0, 0, radius, len, 'y', seg);
  const n = d.map(v => v / len), helper = Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
  const u0 = [helper[1] * n[2] - helper[2] * n[1], helper[2] * n[0] - helper[0] * n[2], helper[0] * n[1] - helper[1] * n[0]];
  const ul = Math.hypot(...u0), u = u0.map(v => v / ul);
  const v = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  for (let i = 0; i < part.positions.length; i += 3) {
    const q = part.positions.slice(i, i + 3), no = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = mid[k] + q[0] * u[k] + q[1] * n[k] + q[2] * v[k];
      part.normals[i + k] = no[0] * u[k] + no[1] * n[k] + no[2] * v[k];
    }
  }
  part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  return part;
}

async function atlas() {
  const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, hex(c)]));
  const text = (x, y, t, size = 15, color = C.navy) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${t}</text>`;
  const cells = names.map((name, i) => `<rect width="256" height="64" rx="8" fill="${C.teal}"/><path d="M22 13v23M11 24h23" stroke="${C.ivory}" stroke-width="7"/>${text(45, 29, name, i === 2 ? 17 : 19, C.ivory)}${text(46, 50, '진료 안내 · ' + (i + 1).toString().padStart(2, '0'), 12, C.ivory)}`);
  cells.push(`<rect width="256" height="64" fill="${C.navy}"/><path d="M8 28h22l7-13 8 32 7-22h28l6-9 7 26 6-14h45" fill="none" stroke="${C.mint}" stroke-width="2"/>${text(162, 28, '72', 25, C.mint)}${text(165, 51, '98%', 18, C.butter)}<path d="M9 52h130" stroke="${C.teal}"/>`);
  cells.push(`<rect width="256" height="64" fill="${C.navy}"/>${text(12, 18, '골밀도 · SCAN', 12, C.ivory)}<path d="M50 28l18 8-18 10 18 8M67 26l-17 8 17 10-17 9" fill="none" stroke="${C.sky}" stroke-width="5"/><rect x="106" y="25" width="124" height="7" fill="${C.mint}"/><rect x="106" y="39" width="85" height="6" fill="${C.butter}"/>${text(109, 58, '검사 준비', 10, C.ivory)}`);
  cells.push(`<rect width="256" height="64" rx="6" fill="${C.ivory}"/><circle cx="38" cy="31" r="23" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/><path d="M38 31l12-12M19 31h5M38 11v5M57 31h-5" stroke="${C.navy}" stroke-width="2"/>${text(72, 25, '산소 · O₂', 17)}${text(73, 47, '준비 완료', 16, C.teal)}<circle cx="227" cy="32" r="8" fill="${C.teal}"/>`);
  cells.push(`<rect width="256" height="64" rx="7" fill="${C.steel}"/>${Array.from({ length: 4 }, (_, row) => Array.from({ length: 13 }, (_, col) => `<rect x="${8 + col * 18.5}" y="${6 + row * 11}" width="15" height="8" rx="2" fill="${C.ivory}"/>`).join('')).join('')}<rect x="67" y="52" width="114" height="7" rx="2" fill="${C.ivory}"/>`);
  cells.push(`<rect width="256" height="64" rx="5" fill="${C.mint}"/>${text(15, 27, '손 씻기', 22)}${text(15, 49, '깨끗한 손 · 건강한 하루', 12)}<path d="M207 11c-18 22-24 30-24 36a18 18 0 0036 0c0-6-5-14-12-36" fill="${C.sky}" stroke="${C.ivory}" stroke-width="3"/>`);
  cells.push(`<rect width="256" height="64" rx="5" fill="${C.ivory}"/><rect x="12" y="12" width="40" height="40" rx="5" fill="${C.teal}"/><path d="M32 19v26M19 32h26" stroke="${C.ivory}" stroke-width="8"/>${text(66, 26, '응급 물품', 20)}${text(67, 49, '멸균 · 사용 전 확인', 12)}<path d="M213 16v34m4-34v34m7-34v34m6-34v34m5-34v34m7-34v34" stroke="${C.navy}" stroke-width="2"/>`);
  cells.push(`<rect width="256" height="64" rx="5" fill="${C.butter}"/><path d="M36 9L9 54h54z" fill="${C.navy}"/><path d="M36 22v16m0 6v3" stroke="${C.butter}" stroke-width="5"/>${text(78, 27, '치료 중 · 확인', 19)}${text(79, 49, '담당 선생님과 함께', 12)}`);
  cells.push(`<rect width="256" height="64" fill="${C.ivory}"/>${text(12, 20, '진료 기록', 16)}${text(15, 43, '✓', 21, C.teal)}${text(112, 43, '✓', 21, C.teal)}<path d="M43 34h53M43 45h53M139 34h97M139 45h97M12 56h225" stroke="${C.steel}" stroke-width="2"/>`);
  cells.push(`<rect width="256" height="64" rx="6" fill="${C.sky}"/><rect x="6" y="6" width="244" height="52" rx="4" fill="none" stroke="${C.ivory}" stroke-dasharray="5 3"/><path d="M35 15v33M19 31h33" stroke="${C.ivory}" stroke-width="9"/>${text(72, 29, '멸균 도구', 19)}${text(73, 49, 'STERILE · 01', 13)}`);
  cells.push(`<rect width="256" height="64" fill="${C.ivory}"/>${Array.from({ length: 6 }, (_, i) => `<path d="M15 ${9 + i * 9}h144" stroke="${C.navy}" stroke-width="3"/>`).join('')}${text(178, 23, '점검', 15)}${text(178, 44, '완료', 15, C.teal)}<circle cx="235" cy="48" r="4" fill="${C.teal}"/>`);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.map((s, i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 64})">${s}</g>`).join('')}</svg>`, 512, 512);
}

function room(index) {
  const ox = index === 2 ? -0.064 : 0;
  // The emergency room's original floor is deliberately offset: its bed makes the overall width 3.728 m.
  const surface = (m, x, y, z, w, h, d) => roundedBox(m, x, y, z, w, h, d, 0.014, { seg: 1, res: 0.48, uv: 0.65 });
  surface(M.floor, ox, 0.05, 0, 3.6, 0.1, 3);
  surface(M.wall, ox, 0.875, -1.449, 3.6, 1.55, 0.098);
  surface(M.wall, ox - 1.75, 0.875, 0, 0.1, 1.55, 3);
  surface(M.wall, ox + 1.75, 0.875, -0.75, 0.1, 1.55, 1.5);
  bx(M.sand, ox, 0.158, -1.389, 3.39, 0.105, 0.018);
  bx(M.sand, ox - 1.69, 0.158, 0.02, 0.018, 0.105, 2.78);
  bx(M.sand, ox + 1.69, 0.158, -0.75, 0.018, 0.105, 1.28);
  bx(M.mint, ox, 0.99, -1.392, 3.39, 0.035, 0.014);
  bx(M.mint, ox - 1.693, 0.99, 0.02, 0.014, 0.035, 2.78);
  bx(M.mint, ox + 1.693, 0.99, -0.75, 0.014, 0.035, 1.28);
  print(index, ox + 0.89, 1.4, -1.392, 1.17, 0.26);
  print(index, ox + 0.89, 1.4, -1.499, 1.17, 0.26, '-z');
  print(10, ox - 1.693, 1.31, 0.87, 0.42, 0.20, '+x');
  // Wall-mounted pump dispenser, with its drip tray and small inspection sticker.
  rb(M.ivory, ox - 1.65, 0.81, 0.87, 0.085, 0.23, 0.16, 0.025);
  bx(M.teal, ox - 1.602, 0.85, 0.87, 0.012, 0.055, 0.11);
  bx(M.steel, ox - 1.60, 0.68, 0.87, 0.15, 0.02, 0.19);
}

function handle(x, y, z, w = 0.15, mat = M.steel) {
  bx(mat, x - w / 2, y, z - 0.014, 0.02, 0.025, 0.04);
  bx(mat, x + w / 2, y, z - 0.014, 0.02, 0.025, 0.04);
  rb(mat, x, y, z + 0.009, w + 0.02, 0.022, 0.023, 0.008);
}

function desk(x, z, index) {
  rb(M.navy, x, 0.115, z, 1.5, 0.03, 1.2, 0.012);
  rb(M.mint, x - 0.75, 0.695, z, 0.08, 1.17, 1.2, 0.014);
  rb(M.ivory, x, 0.695, z - 0.6, 1.5, 1.17, 0.08, 0.012);
  rb(M.ivory, x, 0.765, z, 0.9, 0.09, 0.68, 0.025);
  for (const sx of [-1, 1]) {
    rb(M.teal, x + sx * 0.36, 0.425, z, 0.07, 0.59, 0.54, 0.012);
    bx(M.rubber, x + sx * 0.36, 0.14, z, 0.08, 0.025, 0.56);
  }
  rb(M.navy, x, 1.045, z - 0.18, 0.75, 0.45, 0.08, 0.022);
  print(index === 1 ? 7 : 6, x, 1.04, z - 0.138, 0.65, 0.32);
  print(15, x, 1.04, z - 0.222, 0.49, 0.19, '-z');
  rb(M.steel, x, 0.831, z - 0.18, 0.28, 0.042, 0.16, 0.01);
  rb(M.ivory, x - 0.06, 0.823, z + 0.16, 0.49, 0.025, 0.16, 0.012);
  print(9, x - 0.06, 0.837, z + 0.16, 0.46, 0.14, 'up');
  rb(M.peach, x + 0.30, 0.826, z + 0.13, 0.075, 0.032, 0.11, 0.025);
  print(13, x + 0.27, 0.812, z - 0.03, 0.19, 0.14, 'up');
  print(index, x + 0.27, 1.15, z - 0.557, 0.36, 0.085);
  handle(x - 0.70, 0.77, z + 0.15, 0.16);
  for (const sx of [-1, 1]) for (const y of [0.24, 1.20]) {
    cy(M.steel, x + sx * 0.66, y, z - 0.557, 0.012, 0.009, 'z', 6);
  }
}

function bed(z = 0.1, blanket = M.cloth) {
  rb(M.teal, 0, 0.45, z, 0.75, 0.18, 1.45, 0.025);
  rb(M.ivory, 0, 0.615, z, 0.68, 0.11, 1.32, 0.035);
  rb(M.ivory, 0, 0.725, z - 0.43, 0.56, 0.11, 0.32, 0.045);
  rb(blanket, 0, 0.684, z + 0.35, 0.67, 0.035, 0.47, 0.012);
  bx(M.ivory, 0, 0.704, z + 0.17, 0.60, 0.004, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(M.teal, sx * 0.30, 0.255, z + sz * 0.60, 0.05, 0.29, 0.05, 0.01);
    bx(M.rubber, sx * 0.30, 0.118, z + sz * 0.60, 0.062, 0.036, 0.062);
  }
  print(13, 0, 0.45, z + 0.727, 0.31, 0.10);
  for (const sx of [-1, 1]) {
    bx(M.steel, sx * 0.379, 0.435, z, 0.012, 0.035, 0.41);
    cy(M.steel, sx * 0.33, 0.51, z + 0.59, 0.015, 0.014, 'z', 8);
  }
}

function processingUnit() {
  rb(M.teal, 0.828, 0.25, -0.54, 1.4, 0.3, 1.1, 0.022);
  rb(M.ivory, 0.378, 0.95, -0.54, 0.3, 1.1, 0.8, 0.022);
  rb(M.ivory, 1.128, 0.725, -0.54, 0.7, 0.65, 0.65, 0.032);
  cy(M.teal, 1.128, 0.8, -0.19, 0.22, 0.06, 'z', 24);
  cy(M.glass, 1.128, 0.8, -0.154, 0.165, 0.015, 'z', 24);
  transform(bx(M.ivory, 1.08, 0.84, -0.144, 0.021, 0.15, 0.004), { rotZ: -30, about: [1.08, 0.84, -0.144] });
  handle(1.34, 0.8, -0.141, 0.08);
  print(8, 0.378, 1.15, -0.137, 0.245, 0.17);
  print(15, 1.128, 0.51, -0.211, 0.46, 0.13);
  bx(M.navy, 0.378, 0.77, -0.133, 0.23, 0.012, 0.008);
  handle(0.378, 0.71, -0.113, 0.13);
  rb(M.navy, 1.296, 0.115, 0.3, 0.55, 0.03, 0.65, 0.012);
  print(14, 1.296, 0.132, 0.3, 0.43, 0.44, 'up');
  rb(M.mint, 0.72, 0.825, -0.69, 0.09, 1.45, 1.35, 0.015);
  bx(M.steel, 0.72, 1.535, -0.69, 0.105, 0.025, 1.37);
}

function chamber() {
  rb(M.sand, -0.72, 0.175, -0.48, 1.4, 0.15, 1.3, 0.025);
  cylinder(M.ivory, -0.72, 1, -0.48, 0.8, 1.2, { axis: 'z', seg: 32, bevel: 0.025, res: 0.22, uv: 0.65 });
  cylinder(M.teal, -0.72, 1, -0.91, 0.805, 0.035, { axis: 'z', seg: 32, caps: false, res: 9, uv: 0.65 });
  cy(M.teal, -0.72, 1, 0.12, 0.83, 0.1, 'z', 32);
  cy(M.ivory, -0.72, 1, 0.174, 0.751, 0.014, 'z', 32);
  cy(M.navy, -0.72, 1.08, 0.19, 0.36, 0.026, 'z', 24);
  cy(M.glass, -0.72, 1.08, 0.208, 0.303, 0.015, 'z', 24);
  transform(bx(M.ivory, -0.79, 1.15, 0.219, 0.035, 0.32, 0.005), { rotZ: -31, about: [-0.79, 1.15, 0.219] });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    cy(M.steel, -0.72 + Math.cos(a) * 0.79, 1 + Math.sin(a) * 0.79, 0.174, 0.018, 0.012, 'z', 8);
  }
  handle(-0.13, 1.02, 0.208, 0.11);
  print(8, -0.72, 1.60, 0.184, 0.45, 0.13);
}

function densityScanner() {
  bed(0.1);
  // C-arm: the original broad overhead crosspiece and two uprights, open toward +z.
  for (const x of [-0.70, 0.70]) {
    rb(M.ivory, x, 0.84, 0, 0.12, 0.90, 0.18, 0.025);
    rb(M.teal, x, 0.42, 0, 0.18, 0.055, 0.29, 0.015);
    cy(M.steel, x, 1.21, 0.105, 0.038, 0.025, 'z', 12);
  }
  rb(M.ivory, 0, 1.33, 0, 1.58, 0.12, 0.18, 0.025);
  bx(M.teal, 0, 1.265, 0.014, 1.13, 0.016, 0.13);
  rb(M.teal, 0, 1.20, 0, 0.32, 0.12, 0.24, 0.028);
  print(7, 0, 1.328, 0.093, 0.52, 0.095);
  rb(M.navy, 0.98, 0.985, -1.32, 0.45, 0.30, 0.08, 0.015);
  print(7, 0.98, 0.985, -1.278, 0.40, 0.23);
  print(13, -0.99, 1.32, -1.392, 0.42, 0.28);
  // Examination paper roll and its metal spindle, behind the original pillow.
  cy(M.paper, 0, 0.726, -0.574, 0.055, 0.46, 'x', 16);
  for (const x of [-0.25, 0.25]) cy(M.steel, x, 0.726, -0.574, 0.02, 0.045, 'x', 8);
  rb(M.navy, 0.65, 0.12, 0.82, 0.22, 0.04, 0.28, 0.014);
  bx(M.teal, 0.65, 0.143, 0.82, 0.17, 0.008, 0.16);
  rod(M.rubber, [0.65, 0.12, 0.69], [0.72, 0.125, 0.33], 0.009);
  rod(M.rubber, [0.72, 0.125, 0.33], [0.70, 0.40, 0], 0.009);
}

function brachytherapy() {
  bed(0.2, M.blush);
  rb(M.teal, 1, 0.425, -0.60, 0.55, 0.65, 0.55, 0.03);
  rb(M.ivory, 1, 0.765, -0.60, 0.53, 0.035, 0.52, 0.012);
  print(12, 1, 0.59, -0.323, 0.42, 0.15);
  print(15, 1, 0.32, -0.323, 0.43, 0.13);
  handle(1, 0.46, -0.304, 0.20);
  print(8, 1, 0.785, -0.6, 0.41, 0.28, 'up');
  cy(M.peach, 1.18, 0.791, -0.43, 0.026, 0.025, 'y', 12);
  cy(M.navy, 0.84, 0.787, -0.43, 0.022, 0.017, 'y', 12);
  for (const x of [0.78, 1.22]) cy(M.steel, x, 0.67, -0.321, 0.011, 0.008, 'z', 6);
  rb(M.navy, 0.63, 0.12, 0.88, 0.23, 0.04, 0.25, 0.015);
  bx(M.blush, 0.63, 0.144, 0.88, 0.18, 0.008, 0.16);
  rod(M.rubber, [0.65, 0.12, 0.75], [1.02, 0.13, 0.15], 0.009);
  rod(M.rubber, [1.02, 0.13, 0.15], [1.05, 0.20, -0.32], 0.009);
  // Preserve the two original bent treatment lines from the unit toward the pillow end.
  for (const dz of [-0.035, 0.035]) {
    rod(M.ivory, [0.99, 0.78, -0.60 + dz], [0.58, 0.997, -0.43 + dz], 0.014);
    rod(M.steel, [0.58, 0.997, -0.43 + dz], [0.01, 0.74, -0.02 + dz], 0.011);
  }
  print(12, -0.87, 1.29, -1.392, 0.69, 0.26);
}

function endoscopy() {
  processingUnit();
  desk(0, 0.66, 5);
  rb(M.ivory, -0.72, 0.765, -0.48, 1.5, 0.09, 0.68, 0.023);
  for (const x of [-1.32, -0.12]) rb(M.teal, x, 0.43, -0.48, 0.07, 0.58, 0.54, 0.012);
  rb(M.navy, -0.72, 1.12, -0.73, 0.7, 0.6, 0.06, 0.018);
  print(6, -0.72, 1.12, -0.698, 0.61, 0.45);
  print(15, -0.72, 1.12, -0.762, 0.49, 0.21, '-z');
  for (const x of [-1.17, -0.72, -0.27]) {
    cy(M.mint, x, 0.93, -0.48, 0.09, 0.22, 'y', 12);
    cy(M.ivory, x, 1.048, -0.48, 0.097, 0.025, 'y', 12);
    print(14, x, 0.935, -0.388, 0.12, 0.085);
  }
  // Removable tray on the original processing machine, with sealed tool pouches.
  rb(M.steel, 1.128, 1.067, -0.54, 0.46, 0.025, 0.40, 0.012);
  for (const x of [0.91, 1.346]) bx(M.steel, x, 1.087, -0.54, 0.018, 0.035, 0.40);
  for (const z of [-0.73, -0.35]) bx(M.steel, 1.128, 1.087, z, 0.45, 0.035, 0.018);
  rb(M.ivory, 1.128, 1.097, -0.54, 0.34, 0.03, 0.27, 0.008);
  print(14, 1.128, 1.114, -0.54, 0.33, 0.25, 'up');
  bx(M.teal, -0.72, 0.34, -0.48, 1.15, 0.035, 0.04);
}

function emergency() {
  const x = -0.064;
  for (const px of [-1.734, 0.166]) rb(M.ivory, px, 1.15, -0.48, 0.18, 2.10, 0.30, 0.023);
  rb(M.teal, -0.784, 2.30, -0.48, 2.1, 0.20, 0.35, 0.022);
  print(2, -0.784, 2.30, -0.303, 1.75, 0.16);
  rb(M.mint, -0.784, 1, -0.48, 1.6, 1.3, 0.10, 0.018);
  rb(M.teal, 0.316, 0.30, -0.48, 0.30, 0.40, 0.30, 0.018);
  // Original bed runs along x. Its right end sets the catalog's 3.728 m width.
  rb(M.ivory, 0.764, 0.41, -0.54, 2.2, 0.22, 1.2, 0.03);
  for (const px of [-0.136, 1.664]) rb(M.teal, px, 0.20, -0.54, 0.15, 0.20, 0.90, 0.015);
  rb(M.cloth, 0.94, 0.53, -0.54, 1.12, 0.04, 1.12, 0.015);
  rb(M.ivory, -0.05, 0.56, -0.54, 0.41, 0.08, 0.79, 0.032);
  for (const z of [-1.09, 0.01]) {
    cy(M.teal, 0.764, 1.1, z, 0.035, 1.8, 'x', 12);
    for (const px of [0.0, 1.52]) rod(M.steel, [px, 0.52, z], [px, 1.08, z], 0.018);
  }
  rb(M.navy, 1.45, 0.69, 0.08, 0.27, 0.25, 0.025, 0.01);
  print(13, 1.45, 0.69, 0.094, 0.235, 0.20);
  bx(M.steel, 1.45, 0.807, 0.099, 0.085, 0.025, 0.015);
  rb(M.sand, x, 0.175, 0.66, 1.6, 0.15, 1.3, 0.02);
  for (const px of [-0.764, 0.636]) rb(M.teal, px, 0.875, 0.31, 0.07, 1.55, 0.6, 0.012);
  for (let row = 0; row < 3; row++) {
    const y = 0.185 + row * 0.6;
    rb(M.ivory, x, y, 0.31, 1.4, 0.07, 0.60, 0.012);
    for (const px of [-0.764, 0.636]) cy(M.steel, px, y + 0.015, 0.617, 0.016, 0.012, 'z', 6);
    for (let col = 0; col < 3; col++) {
      const px = x + (col - 1) * 0.392;
      rb([M.butter, M.peach, M.sand][row], px, y + 0.215, 0.31, 0.35, 0.34, 0.42, 0.015);
      print(11, px, y + 0.22, 0.523, 0.29, 0.13);
      bx(M.ivory, px, y + 0.389, 0.31, 0.045, 0.005, 0.39);
      bx(M.navy, px, y + 0.27, 0.524, 0.10, 0.014, 0.006);
    }
  }
  rb(M.teal, x, 0.325, 1.26, 1.1, 0.15, 0.4, 0.025);
  bx(M.mint, x, 0.404, 1.26, 1.0, 0.008, 0.32);
}

export default async function make(row) {
  const index = codes.findIndex(s => row.short === `fac-mf-${s}-v1`);
  if (index < 0) throw new Error('Unexpected prp002 asset: ' + row.short);
  room(index);
  if (index === 0) { chamber(); processingUnit(); desk(0, 0.66, index); }
  else if (index === 1) densityScanner();
  else if (index === 2) emergency();
  else if (index === 3) brachytherapy();
  else if (index === 4) {
    desk(-0.72, -0.48, index);
    cy(M.steel, -0.32, 0.865, -0.22, 0.036, 0.11, 'y', 12);
    rod(M.teal, [-0.334, 0.86, -0.224], [-0.35, 1.00, -0.23], 0.006, 6);
    rod(M.navy, [-0.305, 0.86, -0.22], [-0.29, 0.975, -0.215], 0.006, 6);
    rb(M.navy, 0.23, 1.05, -1.378, 0.48, 0.33, 0.025, 0.012);
    print(13, 0.23, 1.04, -1.364, 0.43, 0.26);
    bx(M.steel, 0.23, 1.209, -1.356, 0.105, 0.027, 0.018);
  } else endoscopy();
  const points = allParts().reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  // Check actual exported coordinates, including decals, rather than only the kit's solid-part boxes.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of allParts()) for (let i = 0; i < part.positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], part.positions[i]);
    max[i % 3] = Math.max(max[i % 3], part.positions[i]);
  }
  const expected = [row.w, row.h, row.d];
  if (expected.some((v, k) => Math.abs(max[k] - min[k] - v) > 1e-7)
    || Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-7 || Math.abs(min[2] + max[2]) > 1e-7) {
    throw new Error(`${row.short}: exact centered catalog bounds failed: ${JSON.stringify({ min, max })}`);
  }
  console.log(`${row.short}: ${points} points, 6 shared textures`);
  return {
    materials: [
      { name: 'Ivory enamel', texture: 0 }, { name: 'Teal powder coat', texture: 1 },
      { name: 'Teal privacy panels', texture: 1 },
      { name: 'Deep blue equipment trim', texture: 0, color: tint(P.navy) },
      { name: 'Mint woven blanket', texture: 2, color: tint(P.mint) }, { name: 'Brushed hardware', texture: 4 },
      { name: 'Warm clean floor tiles', texture: 3 }, { name: 'Shared Korean labels and instrument faces', texture: 5 },
      { name: 'Rubber feet', color: solid(P.charcoal) }, { name: 'Golden kraft supplies', texture: 0, color: tint(P.brass) },
      { name: 'Clay supplies', texture: 0, color: tint(P.clay) }, { name: 'Opaque blue glazing', color: solid(P.sky) },
      { name: 'Sand protective base', texture: 0, color: tint(P.sand) },
      { name: 'Cream walls', texture: 0, color: tint(P.cream) }, { name: 'Paper', color: solid(P.white) },
      { name: 'Blush folded blanket', texture: 2, color: tint(P.blush) },
    ],
    textures: [await paintTexture(P.ivory, { size: 128, chips: 0.997 }),
      await paintTexture(P.teal, { size: 128, chips: 0.995, under: P.mint }),
      await fabricTexture(P.ivory, { size: 128 }),
      await tileTexture(P.sand, { size: 128, count: 1, grout: P.cream }),
      await metalTexture(P.steel, { size: 64 }), await atlas()],
    bake: { far: 0.27, strength: 0.34 },
  };
}
