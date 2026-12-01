// Refined healthcare room cutaways for prp009. The open +z shells and the original
// equipment groupings are retained, with rounded pastel surfaces and small clinical details.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, tileTexture, fabricTexture, drawing } from '../../style.mjs';

const M = {
  WALL: 0, IVORY: 1, TEAL: 2, MINT: 3, SKY: 4, NAVY: 5, STEEL: 6, RUBBER: 7,
  FLOOR: 8, FABRIC: 9, BUTTER: 10, PEACH: 11, PRINT: 12, SAGE: 13, BRASS: 14,
};

const rgb = c => [...c.map(v => v / 255), 1];
const r = (m, x, y, z, w, h, d, radius = 0.012, opts = {}) => roundedBox(m, x, y, z, w, h, d, radius,
  { seg: 1, res: 0.24, uv: 0.75, ...opts });
const b = (m, x, y, z, w, h, d, opts = {}) => box(m, x, y, z, w, h, d, { uv: 0.75, ...opts });
const cy = (m, x, y, z, radius, length, axis = 'y', seg = 10, opts = {}) => cylinder(m, x, y, z, radius, length,
  { axis, seg, res: 0.22, uv: 0.55, ...opts });

// One shared print atlas keeps the labels readable while staying within the texture budget.
async function atlas() {
  const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const cells = [
    ['운전 평가', '준비 완료', 'steer'], ['유방 촬영', '검사 안내', 'cross'], ['응급 수술', '멸균 준비', 'cross'], ['어린이 쉼터', '편안히 쉬어요', 'star'],
    ['의료폐기물', '밀폐 용기', 'bio'], ['의지 제작', '제작실', 'brace'], ['READY', '사용 전 확인', 'ready'], ['검사', '환자 안내', 'info'],
    ['멸균', 'STERILE', 'stripe'], ['주의', '보호구 착용', 'warn'], ['정리', '사용 후 정리', 'check'], ['CARE', '점검 완료', 'grid'],
    ['의료', '안전하게', 'plus'], ['손 씻기', '깨끗하게', 'drop'], ['조용히', '천천히', 'heart'], ['BIO', '분리 배출', 'bio'],
  ];
  const text = (s, x, y, size, fill = C.navy, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
  const icon = kind => {
    if (kind === 'cross') return `<path d="M64 22v42M43 43h42" stroke="${C.teal}" stroke-width="8" stroke-linecap="round"/>`;
    if (kind === 'plus') return `<circle cx="28" cy="32" r="18" fill="${C.mint}"/><path d="M28 20v24M16 32h24" stroke="${C.ivory}" stroke-width="6"/>`;
    if (kind === 'steer') return `<circle cx="27" cy="34" r="19" fill="none" stroke="${C.teal}" stroke-width="5"/><path d="M10 30q17-12 34 0M27 34v17" fill="none" stroke="${C.navy}" stroke-width="4"/>`;
    if (kind === 'bio') return `<path d="M27 12l18 35H9z" fill="${C.butter}" stroke="${C.navy}" stroke-width="3"/><path d="M27 23v12m0 6v3" stroke="${C.navy}" stroke-width="4"/>`;
    if (kind === 'star') return `<path d="M27 10l6 13 14 2-10 10 3 14-13-7-13 7 3-14L7 25l14-2z" fill="${C.peach}" stroke="${C.teal}" stroke-width="3"/>`;
    if (kind === 'brace') return `<path d="M12 17h15v30H12M27 22h18v20H27M45 27h9v12h-9" fill="none" stroke="${C.teal}" stroke-width="5"/>`;
    if (kind === 'ready') return `<circle cx="27" cy="34" r="17" fill="${C.mint}"/><path d="M18 34l7 7 13-15" fill="none" stroke="${C.ivory}" stroke-width="5"/>`;
    if (kind === 'info') return `<circle cx="27" cy="34" r="18" fill="${C.sky}"/><text x="27" y="43" font-size="27" fill="${C.navy}" text-anchor="middle">i</text>`;
    if (kind === 'stripe') return `<path d="M9 49h45M9 40h45M9 31h45M9 22h45" stroke="${C.navy}" stroke-width="4"/>`;
    if (kind === 'warn') return `<path d="M27 10L7 49h40z" fill="${C.butter}" stroke="${C.navy}" stroke-width="3"/><path d="M27 22v13m0 6v3" stroke="${C.navy}" stroke-width="4"/>`;
    if (kind === 'check') return `<circle cx="27" cy="34" r="18" fill="${C.mint}"/><path d="M16 34l7 7 16-17" fill="none" stroke="${C.ivory}" stroke-width="5"/>`;
    if (kind === 'grid') return `<path d="M10 20h44M10 31h44M10 42h44M23 15v33M38 15v33" stroke="${C.teal}" stroke-width="3"/>`;
    if (kind === 'drop') return `<path d="M27 10c-8 13-15 20-15 28a15 15 0 0030 0c0-8-7-15-15-28z" fill="${C.sky}" stroke="${C.teal}" stroke-width="3"/>`;
    if (kind === 'heart') return `<path d="M27 49S9 38 9 25c0-9 12-13 18-4 6-9 18-5 18 4 0 13-18 24-18 24z" fill="${C.peach}" stroke="${C.teal}" stroke-width="3"/>`;
    return '';
  };
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">`;
  cells.forEach(([title, sub, kind], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    svg += `<g transform="translate(${x} ${y})"><rect width="128" height="128" rx="8" fill="${C.ivory}"/><rect x="4" y="4" width="120" height="120" rx="8" fill="none" stroke="${C.teal}" stroke-width="3"/>`;
    svg += icon(kind) + text(title, 80, 54, title.length > 5 ? 16 : 20, C.navy) + text(sub, 80, 83, sub.length > 7 ? 12 : 15, C.navy);
    svg += `<path d="M70 101h44" stroke="${C.mint}" stroke-width="4"/>`;
    svg += '</g>';
  });
  svg += '</svg>';
  return drawing(svg, 512, 512);
}

function label(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing), col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col * 128 + 2 + p.uvs[i] * 124) / 512;
    p.uvs[i + 1] = (row * 128 + 2 + p.uvs[i + 1] * 124) / 512;
  }
  return p;
}

function beam(m, a, c, radius = 0.014, seg = 8) {
  const d = c.map((v, k) => v - a[k]), len = Math.hypot(...d);
  if (len < 1e-5) return null;
  const p = cy(m, 0, 0, 0, radius, len, 'y', seg);
  transform(p, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: a.map((v, k) => (v + c[k]) / 2) });
  return p;
}

function screw(x, y, z, facing = '+z', size = 0.016) {
  const axis = facing.endsWith('x') ? 'x' : 'z';
  cy(M.STEEL, x, y, z, size / 2, 0.008, axis, 6);
  if (axis === 'z') b(M.NAVY, x, y, z + (facing === '+z' ? 0.0045 : -0.0045), size, 0.002, 0.002);
  else b(M.NAVY, x + (facing === '+x' ? 0.0045 : -0.0045), y, z, 0.002, 0.002, size);
}

function pull(x, y, z, width = 0.18, facing = '+z') {
  const dz = facing === '+z' ? 0.022 : -0.022;
  for (const side of [-1, 1]) r(M.STEEL, x + side * (width / 2 - 0.014), y, z + dz / 2, 0.024, 0.038, 0.04, 0.007);
  r(M.STEEL, x, y, z + dz, width, 0.024, 0.024, 0.008);
}

function caster(x, y, z) {
  r(M.STEEL, x, y + 0.025, z, 0.035, 0.05, 0.035, 0.007);
  cy(M.RUBBER, x, y, z, 0.045, 0.035, 'x', 8);
  cy(M.STEEL, x + 0.022, y, z, 0.018, 0.006, 'x', 6);
}

function plaque(tile, x, y, z, w, h) {
  r(M.TEAL, x, y, z, w + 0.045, h + 0.04, 0.026, 0.012, { res: 0.4 });
  label(tile, x, y, z + 0.014, w, h);
}

function room(row, title, accent = M.MINT) {
  const { w: W, d: D, h: H } = row, floor = 0.08, wall = 0.08, wallH = H - floor;
  r(M.FLOOR, 0, floor / 2, 0, W, floor, D, 0.018, { res: 0.55, uv: 1.35 });
  r(M.WALL, 0, floor + wallH / 2, -D / 2 + wall / 2, W, wallH, wall, 0.014, { res: 0.58, uv: 0.85 });
  r(M.WALL, -W / 2 + wall / 2, floor + wallH / 2, 0, wall, wallH, D, 0.014, { res: 0.58, uv: 0.85 });
  r(M.WALL, W / 2 - wall / 2, floor + wallH / 2, -D / 4, wall, wallH, D / 2, 0.014, { res: 0.58, uv: 0.85 });
  // Wipe-clean lower panels and slim rails make the three-sided clinic shell read from both views.
  r(accent, 0, 0.35, -D / 2 + wall + 0.009, W - 0.2, 0.44, 0.014, 0.006, { res: 0.7 });
  r(accent, -W / 2 + wall + 0.009, 0.35, 0, 0.014, 0.44, D - 0.2, 0.006, { res: 0.7 });
  r(accent, W / 2 - wall - 0.009, 0.35, -D / 4, 0.014, 0.44, D / 2 - 0.2, 0.006, { res: 0.7 });
  for (const [x, z, w, h, d] of [[0, -D / 2 + wall + 0.024, W - 0.22, 0.035, 0.026],
    [-W / 2 + wall + 0.024, 0, 0.026, 0.035, D - 0.22], [W / 2 - wall - 0.024, -D / 4, 0.026, 0.035, D / 2 - 0.22]]) {
    r(M.TEAL, x, 0.64, z, w, h, d, 0.007, { res: 0.6 });
  }
  // The rear plaque is on the inside of the back wall; the tiny pump and outlet add scale.
  plaque(title, 0, Math.min(H - 0.23, 1.37), -D / 2 + wall + 0.015, W > 4 ? 1.36 : 1.08, 0.19);
  const ox = W / 2 - 0.46, back = -D / 2 + wall + 0.018;
  r(M.IVORY, ox, 0.46, back, 0.17, 0.09, 0.025, 0.008, { res: 0.7 });
  for (const x of [ox - 0.035, ox + 0.035]) b(M.NAVY, x, 0.46, back + 0.014, 0.012, 0.027, 0.003);
  const sx = -W / 2 + wall + 0.08;
  r(M.TEAL, sx, 0.91, 0.42, 0.08, 0.25, 0.15, 0.018, { res: 0.7 });
  r(M.IVORY, sx + 0.045, 0.92, 0.42, 0.07, 0.18, 0.105, 0.012, { res: 0.7 });
  r(M.STEEL, sx + 0.07, 1.055, 0.42, 0.025, 0.035, 0.05, 0.006, { res: 0.7 });
  label(13, sx + 0.083, 0.92, 0.42, 0.09, 0.06, '+x');
  // Four restrained floor joints keep the large floor from looking like a single blank plane.
  for (let i = 1; i < 4; i++) b(M.IVORY, -W / 2 + W * i / 4, 0.081, 0, 0.006, 0.001, D - 0.13);
  for (let i = 1; i < 3; i++) b(M.IVORY, 0, 0.081, -D / 2 + D * i / 3, W - 0.13, 0.001, 0.006);
}

function screen(x, y, z, w = 0.72, h = 0.42) {
  r(M.NAVY, x, y, z, w + 0.08, h + 0.07, 0.07, 0.018, { res: 0.3 });
  r(M.SKY, x, y, z + 0.039, w, h, 0.012, 0.008, { res: 0.5 });
  label(7, x, y, z + 0.047, w * 0.82, h * 0.54);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(x + sx * (w / 2 + 0.015), y + sy * (h / 2 + 0.015), z + 0.045, '+z', 0.014);
}

function driving(row) {
  room(row, 0, M.SKY);
  const D = row.d, back = -D / 2 + 0.11;
  screen(0, 1.18, back, 0.82, 0.30);
  r(M.IVORY, 0, 0.77, -0.47, 1.04, 0.11, 0.48, 0.018, { res: 0.3 });
  r(M.TEAL, 0, 0.69, -0.47, 0.83, 0.06, 0.38, 0.012, { res: 0.3 });
  // Steering wheel, instrument strip, indicator lamps and a tidy cable retain the small original console.
  cy(M.NAVY, 0, 0.91, -0.19, 0.145, 0.04, 'z', 14, { bevel: 0.006 });
  cy(M.IVORY, 0, 0.91, -0.214, 0.095, 0.014, 'z', 12);
  cy(M.TEAL, 0, 0.91, -0.226, 0.035, 0.018, 'z', 10);
  for (const end of [[0.09, 0.91, -0.226], [-0.09, 0.91, -0.226], [0, 0.82, -0.226]]) beam(M.IVORY, [0, 0.91, -0.226], end, 0.009, 6);
  for (const x of [-0.28, -0.18, 0.28, 0.38]) cy(x < 0 ? M.MINT : M.PEACH, x, 0.825, -0.21, 0.018, 0.014, 'y', 8);
  label(6, 0, 0.825, -0.205, 0.17, 0.06);
  beam(M.NAVY, [0.4, 0.73, -0.44], [0.47, 0.35, -0.2], 0.009, 6);
  // Simple driver seat on a four-legged teal frame.
  r(M.TEAL, 0, 0.39, 0.43, 0.70, 0.12, 0.62, 0.025, { res: 0.32 });
  r(M.FABRIC, 0, 0.47, 0.43, 0.61, 0.08, 0.53, 0.028, { res: 0.4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    r(M.TEAL, sx * 0.27, 0.20, 0.43 + sz * 0.22, 0.045, 0.30, 0.045, 0.008, { res: 0.7 });
    caster(sx * 0.27, 0.08, 0.43 + sz * 0.22);
  }
  r(M.IVORY, 0, 0.65, 0.43, 0.61, 0.09, 0.07, 0.018, { res: 0.4 });
  label(12, 0, 0.65, 0.468, 0.22, 0.07);
  for (const x of [-0.14, 0.14]) r(M.RUBBER, x, 0.105, -0.01, 0.12, 0.035, 0.20, 0.012, { res: 0.7 });
  label(14, 0, 0.14, -0.49, 0.42, 0.12, '-z');
}

function mammography(row) {
  room(row, 1, M.MINT);
  const z = -0.30;
  r(M.TEAL, 0, 0.14, z, 0.76, 0.12, 0.58, 0.018, { res: 0.3 });
  for (const x of [-0.28, 0.28]) caster(x, 0.09, z + 0.18);
  r(M.IVORY, 0, 0.75, z, 0.34, 1.10, 0.38, 0.026, { res: 0.32 });
  r(M.TEAL, 0, 1.30, z + 0.06, 0.48, 0.14, 0.50, 0.018, { res: 0.3 });
  r(M.IVORY, 0, 1.17, z + 0.24, 0.46, 0.12, 0.40, 0.018, { res: 0.3 });
  r(M.SKY, 0, 1.055, z + 0.36, 0.48, 0.055, 0.48, 0.012, { res: 0.3 });
  r(M.IVORY, 0, 0.955, z + 0.48, 0.38, 0.035, 0.33, 0.008, { res: 0.5 });
  label(1, 0, 0.83, z + 0.196, 0.22, 0.13);
  label(8, 0, 1.055, z + 0.389, 0.22, 0.055);
  cy(M.STEEL, 0.22, 1.23, z + 0.24, 0.037, 0.04, 'x', 10);
  cy(M.BRASS, -0.22, 1.23, z + 0.24, 0.028, 0.045, 'x', 8);
  pull(0, 0.63, z + 0.198, 0.15);
  for (const x of [-0.11, 0.11]) screw(x, 0.92, z + 0.199);
  r(M.NAVY, 0.64, 0.12, 0.60, 0.24, 0.035, 0.30, 0.010, { res: 0.7 });
  b(M.MINT, 0.64, 0.142, 0.60, 0.18, 0.005, 0.19);
  beam(M.RUBBER, [0.65, 0.14, 0.48], [0.52, 0.36, 0.12], 0.008, 6);
  label(10, -0.92, 0.44, row.d / 2 - 0.10, 0.35, 0.14, '+z');
}

function surgicalBed(x, z) {
  r(M.TEAL, x, 0.39, z, 2.45, 0.18, 0.84, 0.028, { res: 0.32 });
  r(M.IVORY, x, 0.52, z, 2.28, 0.12, 0.72, 0.035, { res: 0.35 });
  r(M.FABRIC, x, 0.59, z + 0.03, 2.12, 0.07, 0.65, 0.028, { res: 0.42 });
  r(M.FABRIC, x - 0.84, 0.69, z + 0.04, 0.42, 0.09, 0.52, 0.04, { res: 0.42 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) caster(x + sx * 0.96, 0.17, z + sz * 0.29);
  for (const sx of [-1, 1]) {
    r(M.STEEL, x + sx * 1.14, 0.75, z, 0.026, 0.30, 0.026, 0.008, { res: 0.7 });
    r(M.TEAL, x + sx * 1.14, 0.88, z + 0.22, 0.04, 0.04, 0.16, 0.008, { res: 0.7 });
  }
  r(M.TEAL, x - 1.16, 0.72, z + 0.36, 0.18, 0.33, 0.05, 0.018, { res: 0.35 });
  r(M.IVORY, x - 1.16, 0.73, z + 0.391, 0.13, 0.22, 0.012, 0.006, { res: 0.5 });
  label(12, x - 1.16, 0.74, z + 0.399, 0.10, 0.12);
  for (const sx of [-1, 1]) screw(x + sx * 1.08, 0.66, z + 0.43);
}

function instrumentTable(x, z, color = M.MINT) {
  r(color, x, 0.43, z, 0.58, 0.10, 0.48, 0.018, { res: 0.35 });
  for (const sx of [-1, 1]) {
    r(M.STEEL, x + sx * 0.22, 0.25, z, 0.035, 0.30, 0.38, 0.008, { res: 0.7 });
    caster(x + sx * 0.22, 0.08, z + 0.13);
    caster(x + sx * 0.22, 0.08, z - 0.13);
  }
  r(M.IVORY, x, 0.505, z, 0.45, 0.025, 0.36, 0.006, { res: 0.5 });
  label(10, x, 0.522, z + 0.185, 0.25, 0.07);
  for (const px of [-0.13, 0.03, 0.18]) r(M.STEEL, x + px, 0.57, z + 0.05, 0.035, 0.08, 0.035, 0.008, { res: 0.7 });
}

function surgery(row) {
  room(row, 2, M.SAGE);
  surgicalBed(-0.08, -0.04);
  instrumentTable(-1.70, 0.32, M.MINT);
  instrumentTable(1.70, -0.28, M.SKY);
  // Monitor and articulated lamp keep the original rear-right clinical cluster.
  r(M.TEAL, 1.22, 0.34, -0.78, 0.16, 0.52, 0.16, 0.018, { res: 0.3 });
  r(M.NAVY, 1.22, 1.01, -0.78, 0.72, 0.48, 0.08, 0.022, { res: 0.3 });
  screen(1.22, 1.01, -0.735, 0.56, 0.31);
  beam(M.METAL, [1.22, 0.60, -0.78], [1.22, 0.88, -0.78], 0.018, 8);
  r(M.TEAL, 0.15, 1.30, -0.72, 0.62, 0.09, 0.62, 0.025, { res: 0.35 });
  r(M.IVORY, 0.15, 1.36, -0.72, 0.48, 0.035, 0.48, 0.015, { res: 0.35 });
  for (const x of [-0.02, 0.32]) cy(M.MINT, x, 1.39, -0.72, 0.06, 0.025, 'y', 10);
  // IV pole, hanging line and foot control.
  cy(M.STEEL, -1.12, 0.78, 0.78, 0.018, 1.25, 'y', 8);
  cy(M.TEAL, -1.12, 0.15, 0.78, 0.16, 0.045, 'y', 10);
  beam(M.STEEL, [-1.12, 1.34, 0.78], [-0.82, 1.43, 0.78], 0.012, 8);
  cy(M.PEACH, -0.82, 1.40, 0.78, 0.045, 0.09, 'y', 10);
  r(M.NAVY, 0.98, 0.15, 0.91, 0.25, 0.04, 0.32, 0.012, { res: 0.7 });
  label(6, 0.98, 0.18, 0.91, 0.18, 0.11, 'up');
  label(9, -1.08, 1.20, -1.89, 0.45, 0.15);
}

function childBed(x, z) {
  r(M.TEAL, x, 0.40, z, 1.15, 0.16, 1.52, 0.028, { res: 0.34 });
  r(M.IVORY, x, 0.54, z, 1.02, 0.14, 1.38, 0.04, { res: 0.4 });
  r(M.FABRIC, x, 0.64, z - 0.43, 0.80, 0.09, 0.27, 0.04, { res: 0.45 });
  r(M.PEACH, x, 0.64, z + 0.28, 0.92, 0.055, 0.42, 0.018, { res: 0.45 });
  for (const sx of [-1, 1]) {
    r(M.STEEL, x + sx * 0.53, 0.77, z, 0.025, 0.30, 0.025, 0.007, { res: 0.7 });
    r(M.TEAL, x + sx * 0.53, 0.78, z + 0.32, 0.038, 0.04, 0.16, 0.008, { res: 0.7 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) caster(x + sx * 0.43, 0.14, z + sz * 0.58);
  r(M.TEAL, x, 0.68, z - 0.70, 1.04, 0.34, 0.06, 0.02, { res: 0.4 });
  label(14, x, 0.70, z - 0.669, 0.47, 0.13);
  label(3, x, 0.57, z + 0.70, 0.26, 0.12);
}

function linenRack() {
  const x = -0.78, z = -0.58;
  for (const sx of [-1, 1]) r(M.TEAL, x + sx * 0.47, 0.84, z, 0.075, 1.54, 0.62, 0.018, { res: 0.42 });
  for (const y of [0.39, 0.83, 1.27, 1.55]) r(M.IVORY, x, y, z, 0.92, 0.07, 0.56, 0.012, { res: 0.42 });
  for (const [y, color] of [[0.50, M.SKY], [0.94, M.PEACH], [1.38, M.BUTTER]]) {
    cy(color, x - 0.29, y, z, 0.095, 0.22, 'x', 12, { bevel: 0.012 });
    cy(M.IVORY, x - 0.29, y, z, 0.048, 0.225, 'x', 8);
    cy(M.BRASS, x - 0.29, y, z + 0.002, 0.104, 0.025, 'x', 10);
    cy(color, x + 0.02, y, z, 0.095, 0.22, 'x', 12, { bevel: 0.012 });
    cy(M.BRASS, x + 0.02, y, z + 0.002, 0.104, 0.025, 'x', 10);
  }
  label(10, x + 0.29, 1.38, z + 0.285, 0.26, 0.10);
}

function careCabinet() {
  const x = -0.78, z = 0.30;
  r(M.IVORY, x, 0.43, z, 0.78, 0.62, 0.42, 0.024, { res: 0.34 });
  r(M.TEAL, x, 0.45, z + 0.225, 0.65, 0.48, 0.025, 0.012, { res: 0.4 });
  cy(M.NAVY, x, 0.45, z + 0.245, 0.16, 0.028, 'z', 16);
  cy(M.MINT, x, 0.45, z + 0.263, 0.105, 0.012, 'z', 12);
  label(12, x, 0.45, z + 0.272, 0.19, 0.08);
  pull(x, 0.68, z + 0.247, 0.14);
  for (const sx of [-1, 1]) screw(x + sx * 0.28, 0.67, z + 0.244);
  r(M.SKY, x + 0.25, 0.20, z - 0.03, 0.18, 0.10, 0.20, 0.025, { res: 0.7 });
}

function childShelter(row) {
  room(row, 3, M.PEACH);
  childBed(0.64, -0.12);
  linenRack();
  careCabinet();
  r(M.TEAL, 0.25, 0.14, 0.84, 0.24, 0.04, 0.30, 0.012, { res: 0.7 });
  label(14, 0.25, 0.17, 0.84, 0.17, 0.09, 'up');
  label(13, -1.63, 1.08, -1.38, 0.32, 0.14, '-z');
}

function wasteBin(x, z, index) {
  const body = [M.IVORY, M.IVORY, M.IVORY][index];
  r(body, x, 0.66, z, 0.58, 1.00, 0.70, 0.024, { res: 0.34 });
  r(M.TEAL, x, 1.19, z, 0.64, 0.11, 0.76, 0.022, { res: 0.34 });
  r(index === 1 ? M.SKY : M.MINT, x, 1.255, z, 0.49, 0.022, 0.60, 0.006, { res: 0.5 });
  r(M.TEAL, x, 0.69, z + 0.356, 0.39, 0.42, 0.018, 0.009, { res: 0.45 });
  label(4, x, 0.78, z + 0.369, 0.23, 0.20);
  pull(x, 1.02, z + 0.366, 0.16);
  for (const sx of [-1, 1]) screw(x + sx * 0.23, 1.12, z + 0.365);
  for (const sx of [-1, 1]) {
    r(M.STEEL, x + sx * 0.20, 0.19, z + 0.29, 0.038, 0.07, 0.038, 0.007, { res: 0.7 });
    cy(M.RUBBER, x + sx * 0.20, 0.13, z + 0.29, 0.045, 0.045, 'x', 8);
  }
  r(M.BRASS, x, 0.23, z + 0.37, 0.22, 0.035, 0.045, 0.007, { res: 0.7 });
  label(10 + index, x, 0.25, z + 0.395, 0.12, 0.05);
  b(M.NAVY, x, 0.95, z - 0.356, 0.34, 0.009, 0.004);
}

function waste(row) {
  room(row, 4, M.SKY);
  for (const [x, index] of [[-0.72, 0], [0, 1], [0.72, 2]]) wasteBin(x, -0.18, index);
  label(15, 1.33, 1.09, -1.38, 0.30, 0.13, '-z');
}

function workbench() {
  const x = -0.72, z = 0.28, W = 1.34, D = 0.74;
  r(M.IVORY, x, 0.77, z, W, 0.10, D, 0.022, { res: 0.35 });
  b(M.BUTTER, x, 0.825, z + D / 2 - 0.015, W - 0.08, 0.025, 0.025);
  for (const sx of [-1, 1]) {
    r(M.TEAL, x + sx * 0.53, 0.42, z, 0.075, 0.62, 0.56, 0.014, { res: 0.45 });
    r(M.RUBBER, x + sx * 0.53, 0.12, z, 0.10, 0.045, 0.58, 0.009, { res: 0.7 });
  }
  r(M.TEAL, x, 0.52, z, 0.94, 0.08, 0.42, 0.014, { res: 0.45 });
  pull(x - 0.23, 0.56, z + 0.22, 0.18);
  label(11, x + 0.34, 0.56, z + 0.221, 0.25, 0.08);
  // Bench-top vise, toolbox, pencil and a warm orthotic mold.
  r(M.NAVY, x + 0.37, 0.89, z + 0.23, 0.28, 0.13, 0.24, 0.016, { res: 0.35 });
  r(M.STEEL, x + 0.37, 0.96, z + 0.37, 0.20, 0.035, 0.045, 0.006, { res: 0.7 });
  beam(M.STEEL, [x + 0.29, 0.98, z + 0.39], [x + 0.45, 0.98, z + 0.39], 0.009, 6);
  r(M.SKY, x - 0.43, 0.91, z + 0.17, 0.27, 0.20, 0.24, 0.018, { res: 0.35 });
  label(5, x - 0.43, 0.91, z + 0.294, 0.20, 0.11);
  cy(M.BUTTER, x + 0.04, 0.91, z - 0.12, 0.12, 0.055, 'y', 12, { bevel: 0.01 });
  cy(M.PEACH, x + 0.04, 0.94, z - 0.12, 0.07, 0.012, 'y', 10);
  beam(M.NAVY, [x - 0.10, 0.91, z + 0.05], [x - 0.10, 0.91, z + 0.28], 0.008, 6);
  label(14, x - 0.10, 0.95, z + 0.06, 0.10, 0.045, 'up');
}

function toolShelf() {
  const x = 0.76, z = -0.43;
  for (const sx of [-1, 1]) r(M.TEAL, x + sx * 0.48, 0.84, z, 0.075, 1.54, 0.62, 0.018, { res: 0.4 });
  for (const y of [0.35, 0.77, 1.19, 1.56]) r(M.IVORY, x, y, z, 0.96, 0.07, 0.56, 0.012, { res: 0.4 });
  // Three shelf levels retain the original rack while the objects explain the workshop use.
  r(M.SKY, x - 0.23, 0.50, z, 0.28, 0.23, 0.32, 0.025, { res: 0.35 });
  label(5, x - 0.23, 0.50, z + 0.166, 0.18, 0.09);
  r(M.PEACH, x + 0.20, 0.50, z, 0.24, 0.25, 0.30, 0.035, { res: 0.35 });
  cy(M.BRASS, x + 0.20, 0.66, z, 0.07, 0.035, 'y', 10);
  r(M.MINT, x - 0.20, 0.92, z, 0.42, 0.08, 0.28, 0.022, { res: 0.35 });
  for (const side of [-1, 1]) r(M.STEEL, x - 0.20 + side * 0.15, 1.10, z, 0.025, 0.30, 0.025, 0.007, { res: 0.7 });
  r(M.BUTTER, x + 0.24, 0.94, z, 0.23, 0.18, 0.26, 0.025, { res: 0.35 });
  label(6, x + 0.24, 1.00, z + 0.14, 0.17, 0.07);
  r(M.SKY, x - 0.22, 1.34, z, 0.24, 0.20, 0.27, 0.035, { res: 0.35 });
  r(M.PEACH, x + 0.18, 1.34, z, 0.17, 0.27, 0.22, 0.025, { res: 0.35 });
  label(5, x, 1.57, z + 0.285, 0.32, 0.09);
  for (const y of [0.55, 0.97, 1.39]) screw(x - 0.48, y, z + 0.32);
}

function workshop(row) {
  room(row, 5, M.MINT);
  workbench();
  toolShelf();
  label(8, -1.58, 1.08, -1.38, 0.28, 0.13, '-z');
}

const BUILDERS = {
  'fac-mf-250-v1': driving,
  'fac-mf-446-v1': mammography,
  'fac-mf-187-v1': surgery,
  'fac-mf-220-v1': childShelter,
  'fac-mf-457-v1': waste,
  'fac-mf-248-v1': workshop,
};

export default async function make(row) {
  const build = BUILDERS[row.short];
  if (!build) throw new Error(`Unknown prp009 asset: ${row.short}`);
  build(row);
  return {
    materials: [
      { name: 'Warm cream clinic walls', texture: 0 },
      { name: 'Ivory enamel', texture: 0 },
      { name: 'Teal powder coat', texture: 1 },
      { name: 'Mint plastic', color: rgb(P.mint) },
      { name: 'Sky blue plastic', color: rgb(P.sky) },
      { name: 'Navy controls', color: rgb(P.navy) },
      { name: 'Brushed medical steel', texture: 2 },
      { name: 'Charcoal rubber', color: rgb(P.charcoal) },
      { name: 'Warm tiled floor', texture: 3 },
      { name: 'Soft woven fabric', texture: 4 },
      { name: 'Butter details', color: rgb(P.butter) },
      { name: 'Peach details', color: rgb(P.peach) },
      { name: 'Korean labels and signs', texture: 5 },
      { name: 'Sage safety panels', color: rgb(P.sage) },
      { name: 'Brass hardware', color: rgb(P.brass) },
    ],
    textures: [
      await paintTexture(P.cream, { size: 128, chips: 0.998, seed: 901 }),
      await paintTexture(P.teal, { size: 128, chips: 0.994, under: P.mint, seed: 902 }),
      await metalTexture(P.steel, { size: 128, seed: 903 }),
      await tileTexture(P.sand, { size: 128, count: 2, grout: P.cream, seed: 904 }),
      await fabricTexture(P.mint, { size: 128, seed: 905 }),
      await atlas(),
    ],
    bake: { rays: 40, far: 0.32, strength: 0.44 },
  };
}
