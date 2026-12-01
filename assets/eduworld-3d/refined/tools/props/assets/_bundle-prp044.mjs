// prp044: retain the catalog silhouettes, +z fronts, mounting-rail counts, and tray layouts.
// All variants share this geometry and a deterministic label/material texture set.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, woodTexture, fabricTexture, drawing } from '../../style.mjs';

const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, `#${v.map(n => n.toString(16).padStart(2, '0')).join('')}`]));
const rgb = name => [...P[name].map(n => n / 255), 1];
const FRAME = 0, METAL = 1, RUBBER = 2, WOOD = 3, FACE = 4, INK = 5, PAPER = 6, ACCENT = 7, ATLAS = 8;
const small = { seg: 1, res: 4, uv: 0.28 };
const body = { seg: 2, res: 0.28, uv: 0.65 };
function rb(m, x, y, z, w, h, d, r = 0.004, options = small) {
  return roundedBox(m, x, y, z, w, h, d, r, options);
}
function cyl(m, x, y, z, r, len, axis = 'y', seg = 8) {
  return cylinder(m, x, y, z, r, len, { axis, seg, res: 4, uv: 0.18 });
}
function print(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(ATLAS, x, y, z, w, h, facing);
  const [a, b, c, d] = rect.map(n => n / 512);
  p.uvs = [a, b + d, a + c, b + d, a + c, b, a, b];
  return p;
}
function screw(x, y, z, facing = '+z', radius = 0.005) {
  const side = facing === '+z' ? 1 : -1;
  cyl(METAL, x, y, z, radius, 0.003, 'z', 8);
  decal(INK, x, y, z + side * 0.0017, radius * 1.15, 0.0012, facing);
}
function castor(x, z, radius, brake = false) {
  // Separate tyre, axle hub, fork, swivel and foot-operated brake.
  cyl(RUBBER, x, radius, z, radius, 0.028, 'x', 12);
  for (const s of [-1, 1]) cyl(METAL, x + s * 0.0146, radius, z, radius * 0.46, 0.002, 'x');
  rb(FRAME, x, radius * 1.65, z, 0.043, 0.022, radius * 1.23, 0.006);
  cyl(METAL, x, radius * 2 + 0.009, z, 0.012, 0.024);
  if (brake) {
    rb(ACCENT, x, radius * 1.65 + 0.008, z + radius * 0.65, 0.028, 0.01, 0.029, 0.003);
    for (const dz of [0, 0.008]) decal(INK, x, radius * 1.65 + 0.0132, z + radius * 0.65 + dz, 0.019, 0.002, 'up');
  }
}

async function atlasTexture() {
  const text = (x, y, size, s, color = 'navy', extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${C[color]}" ${extra}>${s}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <rect x="5" y="5" width="246" height="62" rx="9" fill="${C.teal}"/>
    ${text(128, 34, 28, '화면 거치대', 'ivory', 'text-anchor="middle"')}
    ${text(128, 55, 13, '이동 전 잠금 확인', 'ivory', 'text-anchor="middle"')}
    <rect x="5" y="77" width="246" height="62" rx="9" fill="${C.butter}"/>
    ${text(128, 109, 29, '함께 생각해요', 'navy', 'text-anchor="middle"')}
    ${text(128, 130, 13, '우리의 배움 공간', 'navy', 'text-anchor="middle"')}
    ${[1, 2, 3].map((n, i) => `<rect x="${260 + i * 82}" y="5" width="76" height="50" rx="8" fill="${C[['sky', 'sage', 'blush'][i]]}"/>${text(298 + i * 82, 42, 34, `0${n}`, 'navy', 'text-anchor="middle"')}`).join('')}
    ${text(270, 92, 22, '높이 조절')}${text(270, 116, 15, '고정 후 사용해요')}
    ${text(266, 151, 24, '이동식 파티션')}${text(266, 176, 14, '양손으로 천천히 옮겨요')}
    <path d="M18 159h30v26H18z M23 159v-7a10 10 0 0 1 20 0v7" fill="none" stroke="${C.navy}" stroke-width="4"/>
    ${text(65, 177, 25, '바퀴 잠금')}
    ${['teal', 'blush', 'sage'].map((name, i) => `<rect x="${i * 176}" y="192" width="160" height="16" fill="${C[name]}"/><path d="M${i * 176 + 1} 200h158" stroke="${C.ivory}" stroke-width="0.9" stroke-dasharray="0.8 1.8"/>`).join('')}
    <rect x="7" y="211" width="226" height="258" rx="6" fill="${C.cream}" stroke="${C.sand}" stroke-width="3"/>
    <path d="M26 261h187" stroke="${C.teal}" stroke-width="3"/>
    ${text(120, 246, 31, '우리 약속', 'teal', 'text-anchor="middle"')}
    ${[296, 350, 404].map((y, i) => `<rect x="27" y="${y - 18}" width="20" height="20" rx="4" fill="${C.mint}"/><path d="M31 ${y - 8}l5 5 8-11" fill="none" stroke="${C.teal}" stroke-width="3"/>${text(58, y, 19, ['작게 말해요', '함께 써요', '제자리에 쏙'][i])}`).join('')}
    <path d="M28 439h182" stroke="${C.sand}" stroke-width="2"/>
    ${text(120, 456, 13, '모두가 편안한 교실', 'navy', 'text-anchor="middle"')}
    <rect x="260" y="211" width="244" height="258" rx="6" fill="${C.ivory}" stroke="${C.sand}" stroke-width="3"/>
    ${text(382, 247, 27, '오늘의 생각', 'navy', 'text-anchor="middle"')}
    <circle cx="448" cy="281" r="17" fill="${C.butter}"/>
    <path d="M285 330q46-21 97 4v79q-51-25-97-4z" fill="${C.sky}" stroke="${C.navy}" stroke-width="3"/>
    <path d="M382 334q51-25 97-4v79q-46-21-97 4z" fill="${C.mint}" stroke="${C.navy}" stroke-width="3"/>
    <path d="M302 352l58 2m-58 18 58 2m41-20 56-2m-56 22 56-2" stroke="${C.ivory}" stroke-width="6"/>
    <path d="M357 305q25-35 49 0" fill="none" stroke="${C.clay}" stroke-width="5"/>
    ${text(382, 449, 19, '무엇이 궁금한가요?', 'teal', 'text-anchor="middle"')}
    ${text(256, 499, 17, '교실 비품 · 소중히 써요', 'navy', 'text-anchor="middle"')}
  </svg>`, 512, 512);
}

function monitor(variant) {
  const D = 0.57, H = 1.4733, cy = H - 0.23;
  // The original plate is 680 x 420 mm; the mast deliberately stays in front of it.
  rb(FACE, 0, cy, 0, 0.68, 0.42, 0.035, 0.012, body);
  rb(FRAME, 0, cy, -0.02, 0.65, 0.39, 0.012, 0.008, { ...small, res: 0.25 });
  rb(FRAME, 0, 0.7733, 0, 0.06, 1.4, 0.07, 0.008, { ...small, res: 0.25 });
  rb(FRAME, 0, 0.0633, 0, 0.96, 0.05, 0.054, 0.01, { ...small, res: 0.3 });
  rb(FRAME, 0, 0.108, 0, 0.108, 0.036, 0.092, 0.008);
  for (const x of [-0.041, 0.041]) screw(x, 0.108, 0.0475, '+z', 0.0055);
  for (const x of [-0.48, 0.48]) {
    rb(FRAME, x, 0.078, 0, 0.046, 0.043, 0.5, 0.009, { ...small, res: 0.3 });
    for (const s of [-1, 1]) {
      rb(RUBBER, x, 0.078, s * 0.245, 0.046, 0.043, 0.01, 0.004);
      castor(x, s * (D / 2 - 0.035), 0.035, s > 0);
    }
    screw(x, 0.091, 0.028);
  }
  // Telescoping collar, height detent strip, tightening wheel and height scale.
  rb(METAL, 0, 0.686, 0, 0.066, 0.022, 0.076, 0.004);
  rb(PAPER, 0, 0.712, 0.037, 0.043, 0.033, 0.007, 0.004);
  cyl(METAL, 0.042, 0.709, 0, 0.008, 0.03, 'x');
  cyl(ACCENT, 0.061, 0.709, 0, 0.024, 0.018, 'x', 10);
  cyl(METAL, 0.071, 0.709, 0, 0.008, 0.002, 'x');
  for (const y of [0.694, 0.724]) decal(INK, 0.0703, y, 0, 0.015, 0.0018, '+x');
  for (let i = 0; i < 6; i++) decal(PAPER, 0.011, 0.79 + i * 0.034, 0.0357, i % 2 ? 0.014 : 0.023, 0.0024, '+z');
  print([256, 64, 256, 64], 0, 0.62, 0.0359, 0.051, 0.014);
  print([0, 0, 256, 72], 0.17, cy - 0.153, 0.0182, 0.215, 0.06);
  print([260 + variant * 82, 5, 76, 50], -0.272, cy + 0.151, 0.0182, 0.047, 0.031);
  print([0, 144, 256, 48], 0.22, 0.089, 0.028, 0.145, 0.027);
  // Four pairs of adjustment slots on the original plate, not a replacement display.
  for (const x of [-0.157, 0.157]) for (const y of [cy - 0.077, cy + 0.093]) {
    rb(INK, x, y, 0.0182, 0.012, 0.044, 0.0018, 0.0008);
    screw(x, y + 0.009, 0.0202, '+z', 0.006);
  }
  for (const x of [-0.311, 0.311]) for (const y of [cy - 0.18, cy + 0.18]) screw(x, y, 0.0185);
  // Preserve the one / three / two rear rails and their fixing heads.
  const rails = variant === 0 ? [-0.2] : variant === 1 ? [-0.2, -0.02, 0.16] : [-0.2, -0.02];
  for (const x of rails) {
    rb(METAL, x, cy, -0.04, 0.021, 0.2, 0.024, 0.004);
    for (const dy of [-0.073, 0.073]) screw(x, cy + dy, -0.054, '-z', 0.0045);
  }
  rb(RUBBER, -0.008, 0.741, -0.041, 0.009, 0.69, 0.009, 0.004);
  for (const y of [0.46, 0.9]) rb(PAPER, -0.008, y, -0.043, 0.071, 0.014, 0.017, 0.004);
  rb(RUBBER, -0.049, 0.401, -0.041, 0.09, 0.009, 0.009, 0.004);
  rb(RUBBER, -0.09, 0.419, -0.041, 0.016, 0.034, 0.015, 0.005);
  rb(METAL, -0.09, 0.441, -0.041, 0.01, 0.012, 0.011, 0.002);
  print([0, 480, 512, 32], 0, cy - 0.16, -0.027, 0.205, 0.013, '-z');
}

function partition(variant) {
  const D = 0.65;
  // Original full oak backing and inset coloured board; keep the large working surface quiet.
  rb(WOOD, 0, 1, 0, 1.28, 1.73, 0.055, 0.009, body);
  rb(FACE, 0, 1, 0.032, 1.2, 1.65, 0.018, 0.006, { ...body, seg: 1, uv: 0.21 });
  for (const x of [-0.68, 0.68]) {
    rb(FRAME, x, 0.9575, 0, 0.04, 1.735, 0.04, 0.006, { ...small, res: 0.29 });
    rb(FRAME, x, 0.1, 0, 0.06, 0.045, D, 0.008, { ...small, res: 0.3 });
    for (const z of [-0.25, 0.25]) castor(x, z, 0.04, z > 0);
    for (const z of [-D / 2 + 0.008, D / 2 - 0.008]) rb(RUBBER, x, 0.1, z, 0.06, 0.043, 0.016, 0.004);
    for (const y of [0.48, 1.48]) {
      cyl(METAL, Math.sign(x) * 0.651, y, 0, 0.015, 0.04, 'x');
      screw(x, y, 0.022, '+z', 0.005);
    }
  }
  // Original bottom catch tray, with its one / three / two small accessories.
  rb(WOOD, 0, 0.15, 0.065, 1.2, 0.023, 0.14, 0.007, { ...small, res: 0.3 });
  rb(WOOD, 0, 0.169, 0.131, 1.2, 0.028, 0.013, 0.004, { ...small, res: 0.3 });
  for (const x of [-0.594, 0.594]) rb(WOOD, x, 0.169, 0.065, 0.012, 0.028, 0.14, 0.003);
  const count = variant === 0 ? 1 : variant === 1 ? 3 : 2;
  for (let i = 0; i < count; i++) {
    rb(i % 2 ? PAPER : ACCENT, -0.42 + i * 0.07, 0.188, 0.077, 0.045, 0.026, 0.036, 0.005);
    rb(RUBBER, -0.42 + i * 0.07, 0.177, 0.077, 0.041, 0.005, 0.034, 0.002);
  }
  // A restrained paper pair pinned to the upper left; most of the board remains usable.
  for (const [x, y, w, h, rect, angle] of [
    [-0.294, 1.352, 0.286, 0.326, [7, 211, 226, 258], -3],
    [0.065, 1.293, 0.27, 0.287, [260, 211, 244, 258], 4],
  ]) {
    const start = allParts().length;
    rb(PAPER, x, y, 0.0436, w, h, 0.003, 0.0013);
    print(rect, x, y, 0.0454, w - 0.006, h - 0.007);
    cyl(ACCENT, x, y + h / 2 - 0.017, 0.05, 0.01, 0.009, 'z', 10);
    for (const p of allParts().slice(start)) transform(p, { rotZ: angle, about: [x, y, 0.0436] });
  }
  print([0, 72, 256, 72], 0, 1.728, 0.0418, 0.36, 0.101);
  print([260 + variant * 82, 5, 76, 50], 0.534, 1.74, 0.042, 0.065, 0.043);
  // Small grab handle, stitching around the felt, exposed frame fixings and rear identity tag.
  for (const y of [0.858, 1.022]) rb(METAL, 0.615, y, 0.051, 0.02, 0.018, 0.035, 0.004);
  rb(FRAME, 0.615, 0.94, 0.068, 0.017, 0.18, 0.018, 0.006);
  for (const x of [-0.62, 0.62]) for (const y of [0.197, 1.803]) {
    screw(x, y, 0.0295);
    screw(x, y, -0.0295, '-z');
  }
  const seam = [variant * 176, 192, 160, 16];
  for (const s of [-1, 1]) {
    const vertical = print(seam, s * 0.583, 1, 0.0416, 0.005, 1.595);
    const [a, b, c, d] = seam.map(n => n / 512);
    vertical.uvs = [a, b + d, a, b, a + c, b, a + c, b + d];
    print(seam, 0, 1 + s * 0.809, 0.0416, 1.16, 0.005);
  }
  print([256, 128, 256, 64], 0, 1.72, -0.0285, 0.34, 0.085, '-z');
  print([0, 144, 256, 48], 0.37, 0.105, 0.024, 0.16, 0.03);
}

function fitCatalog(row) {
  const parts = allParts(), solid = parts.filter(p => !p.decal);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of solid) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const center = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...normal);
      for (let k = 0; k < 3; k++) {
        const n = (p.positions[i + k] - center[k]) * scale[k];
        p.positions[i + k] = n; p.normals[i + k] = normal[k] / length;
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    p.box = { min, max };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp044 point budget exceeded: ${points}`);
}

export default async function make(row) {
  const variant = row.short.includes('-003-') ? 1 : row.short.includes('-002-') ? 2 : 0;
  const isPartition = row.short.includes('mobile-partition');
  if (isPartition) partition(variant); else monitor(variant);
  fitCatalog(row);
  const textures = [
    await paintTexture(P.teal, { size: 128, seed: 441, chips: 0.999 }),
    await metalTexture(P.steel, { size: 64, seed: 442 }),
    await woodTexture('oak', { size: 128, seed: 443 }),
    await atlasTexture(),
    isPartition ? await fabricTexture([P.teal, P.blush, P.sage][variant], { size: 256, seed: 444 }) : await paintTexture([P.sky, P.mint, P.lilac][variant], { size: 128, seed: 445, chips: 0.999 }),
  ];
  return {
    materials: [
      { name: 'Teal powder-coated frame', texture: 0 },
      { name: 'Brushed steel fittings', texture: 1 },
      { name: 'Navy rubber tyres and end plugs', color: rgb('navy') },
      { name: 'Warm oak frame and tray', texture: 2 },
      { name: isPartition ? 'Woven coloured pinboard' : 'Powder-coated mounting plate', texture: 4 },
      { name: 'Recesses and fine seams', color: rgb('charcoal') },
      { name: 'Ivory paper and nylon bushings', color: rgb('ivory') },
      { name: 'Warm clay adjustment and brake controls', color: rgb(variant === 1 ? 'butter' : 'clay') },
      { name: 'Shared Korean classroom labels and notices', texture: 3 },
    ],
    textures,
  };
}
