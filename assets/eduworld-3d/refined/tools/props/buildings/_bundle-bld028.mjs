// The four factories retain every source part: open fronts, partial roofs and full-size sections.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, brickTexture, concreteTexture } from '../../style.mjs';
import { sourceParts } from './_bundle-bld028-source.mjs';

const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const linear = c => [...c.map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }), 1];
const M = { wall: 0, inner: 1, ivory: 2, roof: 3, accent: 4, glass: 5, floor: 6, wood: 7,
  steel: 8, brass: 9, dark: 10, leaf: 11, pot: 12, sign: 13, ui: 14, brick: 15,
  mint: 16, butter: 17, peach: 18, door: 19, stone: 20 };
const LOOKS = {
  27: { name: '유리병 제조 공장', sub: '성형 · 냉각 · 품질 검사', wall: P.cream, accent: P.teal, roof: mix(P.teal, P.navy, 0.22),
    roofY: 3.32, sign: [0.37, 2.80, -2.445, 3.10, 0.52] },
  28: { name: '석회 소성 공장', sub: '소성 · 원료 관리', wall: mix(P.cream, P.butter, 0.20), accent: mix(P.sky, P.teal, 0.45), roof: mix(P.teal, P.navy, 0.20),
    roofY: 2.28, sign: [1.1974, 3.235, 1.395, 1.94, 0.33] },
  29: { name: '석고보드 제조 공장', sub: '성형 · 건조 · 출하', wall: mix(P.cream, P.peach, 0.13), accent: P.teal, roof: mix(P.teal, P.navy, 0.22),
    roofY: 2.38, sign: [0, 2.295, -0.179, 3.10, 0.38] },
  30: { name: '석재 절단 가공장', sub: '절단 · 연마 · 품질 검사', wall: mix(P.cream, P.butter, 0.10), accent: P.teal, roof: mix(P.teal, P.navy, 0.22),
    roofY: 2.98, sign: [0.10, 2.725, -0.213, 2.85, 0.40] },
};
const UI = { number: n => [((n - 27) % 4) / 4, 0, ((n - 27) % 4 + 1) / 4, 0.25],
  safe: [0, 0.25, 0.5, 0.5], recycle: [0.5, 0.25, 1, 0.5], screen: [0, 0.5, 0.5, 0.75], hot: [0.5, 0.5, 1, 0.75],
  gauge: [0, 0.75, 0.25, 1], open: [0.25, 0.75, 0.5, 1], stock: [0.5, 0.75, 0.75, 1], board: [0.75, 0.75, 1, 1] };

// Both atlases and the three surface textures are byte-identical across the bundle.
async function makeTextures() {
  const signs = Object.values(LOOKS).map((look, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" rx="5" fill="#f8f4e8"/>
    <rect x="5" y="5" width="502" height="54" rx="3" fill="none" stroke="#78b2b0" stroke-width="3"/>
    <text x="256" y="33" text-anchor="middle" font-size="30" font-weight="bold" fill="#5c708c">${look.name}</text>
    <text x="256" y="52" text-anchor="middle" font-size="13" fill="#5c708c">${look.sub}</text></g>`).join('');
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei,sans-serif">${signs}</g></svg>`, 512, 256);
  const ui = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
    <rect width="256" height="256" fill="#f8f4e8"/>
    ${[27, 28, 29, 30].map((n, i) => `<g transform="translate(${i * 64} 0)"><rect x="2" y="2" width="60" height="60" rx="5" fill="#5c708c"/><text x="32" y="34" font-size="27" fill="#f8f4e8">${n}-1</text><text x="32" y="53" font-size="12" fill="#b2decd">산업로</text></g>`).join('')}
    <rect x="2" y="66" width="124" height="60" rx="4" fill="#f0dea0"/><text x="64" y="94" font-size="23" font-weight="bold" fill="#5c708c">안전제일</text><text x="64" y="115" font-size="14" fill="#5c708c">보호구 착용</text>
    <rect x="130" y="66" width="124" height="60" rx="4" fill="#b2decd"/><text x="192" y="92" font-size="23" fill="#5c708c">♻</text><text x="192" y="115" font-size="18" fill="#5c708c">분리수거</text>
    <rect x="2" y="130" width="124" height="60" rx="3" fill="#5c708c"/><path d="M12 180H116 M12 180V140 M16 170L33 161L49 169L70 149L91 155L113 140" fill="none" stroke="#b2decd" stroke-width="3"/><rect x="18" y="140" width="31" height="5" fill="#f0dea0"/>
    <path d="M192 134L218 173H166Z" fill="#f0dea0" stroke="#5c708c" stroke-width="2"/><text x="192" y="167" font-size="25" fill="#5c708c">!</text><text x="192" y="188" font-size="13" fill="#5c708c">고온 주의</text>
    <circle cx="32" cy="224" r="28" fill="#f8f4e8" stroke="#5c708c" stroke-width="3"/><path d="M12 230A22 22 0 0 1 51 211" fill="none" stroke="#78b2b0" stroke-width="4"/><path d="M32 224L44 207" stroke="#ce9678" stroke-width="3"/><circle cx="32" cy="224" r="3" fill="#5c708c"/>
    <rect x="66" y="194" width="60" height="60" rx="3" fill="#b2decd"/><text x="96" y="218" font-size="16" fill="#5c708c">가동중</text><text x="96" y="239" font-size="12" fill="#5c708c">사무실</text>
    <rect x="130" y="194" width="60" height="60" fill="#f8f4e8"/><text x="160" y="215" font-size="14" fill="#5c708c">검사완료</text><path d="M138 226H182M138 231H182M138 236H182M138 241H182" stroke="#5c708c" stroke-width="2"/>
    <rect x="194" y="194" width="60" height="60" fill="#f8f4e8"/><text x="224" y="218" font-size="13" fill="#5c708c">석고보드</text><text x="224" y="238" font-size="12" fill="#78b2b0">12.5 mm</text>
    </svg>`, 256, 256);
  return [sign, ui, await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.clay, { size: 128, rows: 6, mortar: P.cream }),
    await concreteTexture(P.sand, { size: 128, joint: 0.5 })];
}

function soft(mat, x, y, z, w, h, d, r = 0.018) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 20 });
}
function cyl(mat, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, res: 20 });
}
function label(mat, region, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u0, v0, u1, v1] = region;
  p.uvs = p.uvs.map((v, i) => i % 2 ? v0 + 0.003 + v * (v1 - v0 - 0.006) : u0 + 0.003 + v * (u1 - u0 - 0.006));
  return p;
}
function bar(mat, a, b, thickness = 0.035) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(mat, 0, 0, 0, thickness, Math.hypot(dx, dy, dz), thickness);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}
function lathe(mat, x, y, z, profile, seg = 10) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j], before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const dr = after[0] - before[0], dh = after[1] - before[1], l = Math.hypot(dr, dh) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + r * c, y + h, z + r * s); normals.push(c * dh / l, -dr / l, s * dh / l); uvs.push(i / seg, h);
      if (j < profile.length - 1 && i < seg) { const k = j * (seg + 1) + i; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    }
  }
  const q = { material: mat, positions, normals, uvs, indices,
    box: { min: [x - Math.max(...profile.map(p => p[0])), y + Math.min(...profile.map(p => p[1])), z - Math.max(...profile.map(p => p[0]))],
      max: [x + Math.max(...profile.map(p => p[0])), y + Math.max(...profile.map(p => p[1])), z + Math.max(...profile.map(p => p[0]))] } };
  allParts().push(q); return q;
}
function plant(x, z, floor = 0.12, scale = 1) {
  lathe(M.pot, x, floor, z, [[0, 0], [0.11 * scale, 0], [0.15 * scale, 0.26 * scale], [0.12 * scale, 0.26 * scale], [0.12 * scale, 0.24 * scale]], 8);
  cyl(M.dark, x, floor + 0.242 * scale, z, 0.12 * scale, 0.012, 'y', 8);
  for (const [dx, dz, h] of [[-0.07, 0, 0.26], [0.06, 0.03, 0.34], [0, -0.065, 0.40]]) {
    lathe(M.leaf, x + dx * scale, floor + 0.25 * scale, z + dz * scale, [[0, 0], [0.085 * scale, h * scale * 0.45], [0, h * scale]], 5);
  }
}
function bench(x, z, floor = 0.12, w = 1.12) {
  for (const dx of [-w * 0.35, w * 0.35]) {
    box(M.roof, x + dx, floor + 0.205, z, 0.055, 0.41, 0.32);
    box(M.roof, x + dx, floor + 0.60, z - 0.15, 0.045, 0.46, 0.045);
  }
  for (const dz of [-0.12, 0, 0.12]) box(M.wood, x, floor + 0.43, z + dz, w, 0.055, 0.10, { uv: 0.8 });
  for (const yy of [0.64, 0.78]) box(M.wood, x, floor + yy, z - 0.17, w, 0.11, 0.05, { uv: 0.8 });
}
function bin(x, z) {
  soft(M.mint, x, 0.38, z, 0.32, 0.52, 0.32);
  soft(M.roof, x, 0.655, z, 0.35, 0.045, 0.35);
  box(M.dark, x, 0.56, z + 0.166, 0.16, 0.045, 0.014);
  label(M.ui, UI.recycle, x, 0.40, z + 0.167, 0.25, 0.13);
}
function gauge(x, y, z, size = 0.20) {
  cyl(M.roof, x, y, z, size / 2 + 0.015, 0.04, 'z', 12);
  label(M.ui, UI.gauge, x, y, z + 0.024, size, size);
}

function retainSource(row) {
  const originals = sourceParts(row.short);
  for (const p of originals) {
    const [r, g] = p.color;
    if (p.sourceMaterial === 2 || (r > 0.346 && r < 0.348)) p.material = M.glass;
    else if (r > 0.85 && r < 0.88) p.material = M.wall;
    else if (r > 0.94) p.material = M.ivory;
    else if (r > 0.57 && r < 0.59) p.material = M.floor;
    else if (r > 0.61 && r < 0.64) p.material = p.sourceMaterial === 1 ? M.brass : M.wood;
    else if (r > 0.65 && r < 0.67) p.material = M.brass;
    else if (r > 0.13 && r < 0.14 && g < 0.27) p.material = M.door;
    else p.material = M.roof;
    allParts().push(p);
  }
  const floor = originals.find(p => p.sourceMaterial === 0 && p.sourceStart === 0);
  const b = floor.box;
  for (const p of originals.filter(p => p.sourceMaterial === 0 && p.sourceStart >= 36 && p.sourceStart < 144)) {
    const q = p.box, dx = q.max[0] - q.min[0], dz = q.max[2] - q.min[2], h = q.max[1] - q.min[1];
    if (dx > dz) box(M.inner, (q.min[0] + q.max[0]) / 2, (q.min[1] + q.max[1]) / 2, q.max[2] + 0.004, dx - 0.36, h - 0.04, 0.006);
    else {
      const x = q.max[0] < 0 ? q.max[0] + 0.004 : q.min[0] - 0.004;
      box(M.inner, x, (q.min[1] + q.max[1]) / 2, (q.min[2] + q.max[2]) / 2, 0.006, h - 0.04, dz - 0.20);
    }
  }
  return { originals, floor, body: b };
}

function entry(row, n, data) {
  const x = row.entrance.x, front = data.body.max[2];
  const door = data.originals.find(p => p.sourceMaterial === 1 && p.material === M.door);
  const dz = door.box.max[2];
  // The catalog entrance is the approach point 75 mm beyond d/2. Retain its original door/porch axis.
  for (const dx of [-0.44, 0.44]) box(M.ivory, x + dx, 0.79, dz + 0.015, 0.045, 1.58, 0.055);
  box(M.ivory, x, 1.57, dz + 0.015, 0.93, 0.05, 0.055);
  for (const dx of [-0.128, 0.128]) {
    box(M.glass, x + dx, 1.17, dz + 0.009, 0.205, 0.44, 0.014);
    for (const yy of [0.943, 1.397]) box(M.brass, x + dx, yy, dz + 0.020, 0.216, 0.025, 0.015);
  }
  box(M.brass, x, 0.75, dz + 0.035, 0.62, 0.025, 0.028);
  label(M.ui, UI.open, x - 0.12, 0.55, dz + 0.010, 0.23, 0.21);
  box(M.ivory, x, 0.073, dz + 0.13, 1.05, 0.056, 0.24);
  box(M.roof, x, 0.047, row.d / 2 - 0.13, 0.72, 0.006, 0.21);
  // Refine the source awning, preserving its full width, height and projection.
  for (let i = 0; i < 7; i++) box(i % 2 ? M.ivory : M.accent, x - 0.57 + i * 0.19, 1.805, front + 0.19, 0.19, 0.009, 0.48);
  box(M.accent, x, 1.705, front + 0.443, 1.35, 0.11, 0.018);
  for (const dx of [-0.47, 0.47]) bar(M.roof, [x + dx, 1.56, front + 0.025], [x + dx, 1.69, front + 0.38], 0.035);
  // Lamp and number plate touch the existing door backing, away from the open bay.
  box(M.roof, x + 0.47, 1.48, front + 0.11, 0.10, 0.17, 0.07);
  soft(M.butter, x + 0.47, 1.48, front + 0.166, 0.085, 0.13, 0.052, 0.012);
  box(M.roof, x - 0.38, 1.54, front + 0.10, 0.20, 0.15, 0.035);
  label(M.ui, UI.number(n), x - 0.38, 1.54, front + 0.121, 0.18, 0.135);
  plant(x + 0.93, front - 0.25, 0.12, n === 28 ? 0.78 : 1);
}

function services(row, n, look, data) {
  const b = data.body, back = b.min[2], front = b.max[2], right = b.max[0], left = b.min[0];
  const h = n === 27 ? 3.32 : look.roofY - 0.16;
  // Shallow rear services fit within the existing 225 mm window-sill allowance.
  const acX = right - 0.58, acY = 0.65;
  for (const dx of [-0.22, 0.22]) box(M.roof, acX + dx, acY - 0.245, back - 0.08, 0.045, 0.05, 0.19);
  soft(M.ivory, acX, acY, back - 0.09, 0.66, 0.44, 0.18);
  cyl(M.roof, acX - 0.13, acY, back - 0.188, 0.16, 0.018, 'z', 12);
  cyl(M.steel, acX - 0.13, acY, back - 0.200, 0.123, 0.012, 'z', 12);
  for (let i = -2; i <= 2; i++) box(M.roof, acX - 0.13 + i * 0.046, acY, back - 0.211, 0.012, 0.24, 0.012);
  for (let i = 0; i < 4; i++) box(M.accent, acX + 0.22, acY - 0.12 + i * 0.075, back - 0.188, 0.13, 0.020, 0.018);
  cyl(M.ivory, acX - 0.39, acY / 2 + 0.07, back - 0.045, 0.023, acY - 0.05, 'y', 8);
  const px = left + 0.18;
  cyl(M.accent, px, (h + 0.12) / 2, back - 0.055, 0.034, h - 0.12, 'y', 8);
  for (const y of [0.45, h - 0.35]) box(M.brass, px, y, back - 0.027, 0.10, 0.04, 0.085);
  box(M.accent, px, h - 0.04, back + 0.015, 0.07, 0.07, 0.19);
  box(M.brick, (left + right) / 2, 0.255, back - 0.020, right - left, 0.23, 0.035, { uv: 1.2 });
  // The original clean, flat panes retain their exact vertex colour; frames get physical reveals.
  for (const p of data.originals.filter(p => p.sourceMaterial === 2)) {
    const q = p.box, x = (q.min[0] + q.max[0]) / 2, y = (q.min[1] + q.max[1]) / 2;
    for (const dx of [-0.386, 0.386]) box(M.ivory, x + dx, y, (back + q.max[2]) / 2, 0.055, 0.69, back - q.max[2] + 0.008);
    for (const yy of [q.min[1] - 0.035, q.max[1] + 0.035]) box(M.ivory, x, yy, (back + q.max[2]) / 2, 0.80, 0.055, back - q.max[2] + 0.008);
    // Shelves and folders behind the glazing can also be seen through the open front.
    box(M.wood, x, q.min[1] - 0.025, back + 0.30, 0.78, 0.05, 0.22, { uv: 0.8 });
    for (const dx of [-0.28, 0.28]) box(M.roof, x + dx, q.min[1] - 0.125, back + 0.24, 0.035, 0.20, 0.10);
    for (let i = 0; i < 3; i++) box(i === 1 ? M.mint : M.butter, x - 0.21 + i * 0.065, q.min[1] + 0.105, back + 0.30, 0.045, 0.21, 0.13);
    plant(x + 0.19, back + 0.30, q.min[1] + 0.003, 0.43);
  }
  bench(n === 28 ? 0.43 : 0.10, front - 0.23, 0.12, n === 28 ? 0.82 : 1.12);
  bin(right - 0.34, front - 0.24);
  // A pair of ceiling fittings is attached to the original partial roof.
  const roofUnder = n === 27 ? 3.36 : look.roofY - 0.16;
  for (const lx of n === 28 ? [0.45] : [-0.60, 0.85]) {
    box(M.roof, lx, roofUnder - 0.035, back + 0.65, 0.90, 0.07, 0.18);
    box(M.butter, lx, roofUnder - 0.076, back + 0.65, 0.80, 0.014, 0.12);
  }
  const [sx, sy, sz, sw, sh] = look.sign;
  soft(M.roof, sx, sy, sz, sw + 0.08, sh + 0.06, 0.07);
  label(M.sign, [0, (n - 27) / 4, 1, (n - 26) / 4], sx, sy, sz + 0.040, sw, sh);
  if (n !== 27) for (const dx of [-sw * 0.38, sw * 0.38]) box(M.roof, sx + dx, sy + sh * 0.23, sz - 0.055, 0.04, 0.14, 0.12);
  // Small safety notice is mounted on the inner back wall.
  const safeX = n === 29 ? 1.65 : 0.10;
  box(M.ivory, safeX, 1.05, back + 0.196, 0.64, 0.34, 0.028);
  label(M.ui, UI.safe, safeX, 1.05, back + 0.214, 0.60, 0.30);
}

function bottle(x, floor, z, mat = M.glass) {
  lathe(mat, x, floor, z, [[0, 0], [0.09, 0], [0.09, 0.23], [0.042, 0.29], [0.039, 0.38], [0, 0.38]], 10);
  cyl(M.ivory, x, floor + 0.38, z, 0.044, 0.024, 'y', 8);
}
function bottles(data) {
  // Bottles sit on the seven retained rollers; conveyor legs and original roller thickness stay intact.
  for (const x of [-3.72, -3.21, -2.70, -2.19, -1.68, -1.17]) bottle(x, 1.2555, 0.06);
  label(M.ui, UI.hot, 2.2602, 1.94, 1.055, 0.29, 0.20);
  gauge(2.2602, 1.54, 1.080, 0.19);
  soft(M.ivory, 2.83, 0.37, 1.30, 0.64, 0.32, 0.045);
  label(M.ui, UI.screen, 2.76, 0.40, 1.328, 0.40, 0.19);
  for (const [x, mat] of [[3.17, M.mint], [3.39, M.peach], [3.61, M.butter]]) cyl(mat, x, 0.37, 1.302, 0.050, 0.025, 'z', 8);
  // A low open packing crate in the clear aisle, with finished stock inside.
  const x = 0.25, z = -0.30;
  for (const dx of [-0.32, 0.32]) box(M.wood, x + dx, 0.18, z, 0.10, 0.12, 0.66, { uv: 0.8 });
  box(M.wood, x, 0.26, z, 0.82, 0.05, 0.68, { uv: 0.8 });
  for (const side of [-1, 1]) for (const yy of [0.35, 0.48]) {
    box(M.wood, x, yy, z + side * 0.35, 0.86, 0.075, 0.045, { uv: 0.8 });
    box(M.wood, x + side * 0.41, yy, z, 0.045, 0.075, 0.66, { uv: 0.8 });
  }
  for (const dx of [-0.22, 0, 0.22]) bottle(x + dx, 0.285, z, M.mint);
  label(M.ui, UI.stock, x, 0.43, z + 0.377, 0.28, 0.18);
}

function lime() {
  const tx = -1.6546, tz = 0.005, front = tz + 0.6975;
  for (const dx of [-0.17, 0.17]) box(M.steel, tx + dx, 1.90, front + 0.095, 0.034, 3.18, 0.040);
  for (let y = 0.40; y < 3.49; y += 0.255) box(M.steel, tx, y, front + 0.103, 0.34, 0.03, 0.04);
  for (const yy of [0.45, 3.35]) for (const dx of [-0.17, 0.17]) box(M.roof, tx + dx, yy, front + 0.04, 0.045, 0.05, 0.15);
  gauge(tx + 0.34, 1.32, tz + 0.622, 0.19);
  box(M.ivory, tx + 0.32, 2.26, tz + 0.629, 0.28, 0.26, 0.04);
  label(M.ui, UI.hot, tx + 0.32, 2.26, tz + 0.654, 0.25, 0.22);
  // Support and instrument the existing control bench beneath the raised canopy.
  for (const x of [0.64, 1.76]) box(M.roof, x, 0.525, 0.30, 0.065, 0.81, 0.56);
  label(M.ui, UI.screen, 1.05, 1.30, 0.786, 0.64, 0.32);
  gauge(1.62, 1.29, 0.805, 0.18);
  for (const x of [0.75, 1.0, 1.25, 1.5]) cyl(x === 1.5 ? M.peach : M.mint, x, 1.04, 0.796, 0.035, 0.022, 'z', 8);
  box(M.butter, 1.20, 0.934, 0.91, 1.28, 0.025, 0.22);
  for (const x of [-1.3666, 0.7134]) cyl(M.steel, x, 3.58, -1.265, 0.19, 0.05);
}

function stockLabels(data, n) {
  // Individual source boxes remain separate, with paper labels and packing straps.
  for (const p of data.originals.filter(p => p.sourceMaterial === 0 && p.material === M.wood)) {
    const q = p.box, x = (q.min[0] + q.max[0]) / 2, y = (q.min[1] + q.max[1]) / 2, z = q.max[2];
    label(M.ui, UI.stock, x, y + 0.08, z + 0.006, 0.23, 0.15);
    for (const dx of [-0.18, 0.18]) box(M.brass, x + dx, y, z + 0.009, 0.021, q.max[1] - q.min[1] - 0.035, 0.014);
  }
  if (n === 29) {
    // Only the exposed leading sheet of each bundle gets a paper core/identification label.
    for (const p of data.originals.filter(p => p.sourceMaterial === 0 && p.material === M.glass && p.box.min[2] > 0.18)) {
      const q = p.box, x = (q.min[0] + q.max[0]) / 2;
      label(M.ui, UI.board, x, q.min[1] + 0.29, q.max[2] + 0.006, 0.39, 0.25);
    }
  }
}

function worktable(x, z, w, d, top = 0.91) {
  for (const dx of [-w / 2 + 0.12, w / 2 - 0.12]) for (const dz of [-d / 2 + 0.10, d / 2 - 0.10]) box(M.roof, x + dx, (top - 0.05 + 0.12) / 2, z + dz, 0.065, top - 0.17, 0.065);
  box(M.roof, x, 0.29, z - d / 2 + 0.10, w - 0.16, 0.055, 0.055);
  soft(M.ivory, x, top, z, w, 0.10, d, 0.02);
}
function gypsum() {
  worktable(-0.1, -0.35, 2.65, 1.02, 0.89);
  for (let i = 0; i < 4; i++) box(i % 2 ? M.ivory : M.mint, -0.10, 0.967 + i * 0.035, -0.35, 2.10, 0.032, 0.78);
  box(M.brass, -0.10, 1.116, -0.35, 2.08, 0.010, 0.035);
  soft(M.butter, 0.60, 1.158, -0.15, 0.20, 0.08, 0.15, 0.015);
  label(M.ui, UI.board, -0.10, 1.00, 0.049, 0.46, 0.19);
  // The original loading bench keeps its position and gains legs down to its existing plinth.
  for (const x of [3.40, 4.78]) box(M.roof, x, 0.34375, 1.38, 0.06, 0.0875, 0.12);
}
function stone() {
  // The original transparent-looking partition, desk and screen remain in their original places.
  label(M.ui, UI.screen, 2.6409, 1.581, 0.327, 0.83, 0.39);
  box(M.dark, 2.6409, 1.262, 0.67, 0.65, 0.012, 0.19);
  for (let i = 0; i < 6; i++) box(M.ivory, 2.39 + i * 0.10, 1.272, 0.65, 0.065, 0.006, 0.12);
  box(M.accent, 2.64, 0.56, 1.15, 0.42, 0.07, 0.40);
  for (const dx of [-0.14, 0.14]) for (const dz of [-0.13, 0.13]) box(M.roof, 2.64 + dx, 0.3225, 1.15 + dz, 0.035, 0.405, 0.035);
  for (const dx of [-0.14, 0.14]) box(M.roof, 2.64 + dx, 0.79, 1.32, 0.035, 0.43, 0.035);
  soft(M.accent, 2.64, 0.86, 1.34, 0.42, 0.32, 0.055);
  worktable(-0.10, -0.52, 1.65, 1.22, 0.84);
  for (let i = 0; i < 3; i++) box(M.stone, -0.10, 0.925 + i * 0.055, -0.52, 1.37, 0.045, 1.01);
  box(M.brass, -0.10, 1.067, -0.52, 1.31, 0.012, 0.025);
  plant(3.53, 1.02, 0.124, 0.66);
}

export default async function make(row) {
  const n = Number(row.short.match(/mf-(\d+)/)[1]), look = LOOKS[n];
  if (!look) throw Error('Unknown bld028 model: ' + row.short);
  const data = retainSource(row);
  entry(row, n, data);
  services(row, n, look, data);
  if (n === 27) bottles(data);
  if (n === 28) lime();
  if (n === 29 || n === 30) stockLabels(data, n);
  if (n === 29) gypsum();
  if (n === 30) stone();
  return {
    materials: [
      { name: 'Flat warm masonry', color: linear(look.wall) },
      { name: 'Light interior render', color: linear(P.ivory) },
      { name: 'Ivory frames and machinery', color: linear(P.ivory) },
      { name: 'Teal factory roof and original structural steel', color: linear(look.roof) },
      { name: 'Painted accent', color: linear(look.accent) },
      { name: 'Original clean flat glazing', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] },
      { name: 'Jointed concrete slab', texture: 4 },
      { name: 'Oak stock crates and bench', texture: 2 },
      { name: 'Matte metal hardware', color: linear(P.steel) },
      { name: 'Warm brass fittings', color: linear(P.brass) },
      { name: 'Soil and equipment keys', color: linear(P.charcoal) },
      { name: 'Sage planting', color: linear(mix(P.sage, P.teal, 0.45)) },
      { name: 'Clay plant pots', color: linear(P.clay) },
      { name: 'Shared Korean factory sign atlas', texture: 0 },
      { name: 'Shared safety and controls atlas', texture: 1 },
      { name: 'Low brick plinth', texture: 3 },
      { name: 'Mint bottle and board stock', color: linear(P.mint) },
      { name: 'Butter lights and safety marks', color: linear(P.butter) },
      { name: 'Peach stop buttons', color: linear(P.peach) },
      { name: 'Original green entrance door', color: [0.1384316087, 0.2622506618, 0.2269658744, 1] },
      { name: 'Warm stone samples', color: linear(mix(P.sand, P.ivory, 0.48)) },
    ],
    textures: await makeTextures(),
    // The retained curved shell and nested industrial equipment need a light AO bake.
    bake: { strength: 0.15, rays: 48, far: 1.2 },
  };
}
