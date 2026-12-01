// Shared marine finishes and economical fittings. Coordinates remain in the catalog's metres.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, concreteTexture, drawing } from '../../style.mjs';

export const M = { concrete: 0, cream: 1, teal: 2, navy: 3, mint: 4, print: 5, steel: 6, rubber: 7, butter: 8, brass: 9, clay: 10, joint: 11 };
const color = name => [...PALETTE[name].map(v => v / 255), 1];
const hex = name => '#' + PALETTE[name].map(v => v.toString(16).padStart(2, '0')).join('');
export const rb = (m, x, y, z, w, h, d, r = 0.008, opt = {}) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 8, uv: 0.65, ...opt });
export const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.65 });
export function cyl(m, x, y, z, r, length, axis = 'y', seg = 10, bevel = 0) {
  const part = cylinder(m, x, y, z, r, length, { axis, seg, bevel, res: 8, uv: 0.35 });
  // The kit's z-axis placement reflects the mesh; repair its winding only inside this bundle.
  if (axis === 'z') for (let i = 0; i < part.indices.length; i += 3) [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  return part;
}

// A true open ring, for handwheels, lifting eyes and rope, rather than a solid disk.
export function ring(m, x, y, z, radius, tube, axis = 'z', segments = 18, sides = 5) {
  const positions = [], normals = [], uvs = [], indices = [];
  const place = (a, b, c) => axis === 'y' ? [a, c, b] : axis === 'x' ? [c, a, b] : [a, b, c];
  for (let i = 0; i <= segments; i++) for (let j = 0; j <= sides; j++) {
    const u = i / segments * Math.PI * 2, v = j / sides * Math.PI * 2;
    const p = place((radius + tube * Math.cos(v)) * Math.cos(u), (radius + tube * Math.cos(v)) * Math.sin(u), tube * Math.sin(v));
    const n = place(Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v));
    positions.push(x + p[0], y + p[1], z + p[2]); normals.push(...n); uvs.push(i / segments, j / sides);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    indices.push(...(axis === 'y' ? [a, a + 1, b + 1, a, b + 1, b] : [a, b + 1, a + 1, a, b, b + 1]));
  }
  const part = { material: m, positions, normals, uvs, indices, box: {
    min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
  } };
  allParts().push(part); return part;
}

// One identical opaque 512px atlas is embedded by all six assets. UV gutters avoid label bleed.
export function sticker(tile, x, y, z, w, h, face = '+z') {
  const part = decal(M.print, x, y, z, w, h, face), col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col * 128 + 1.5 + part.uvs[i] * 125) / 512;
    part.uvs[i + 1] = (row * 64 + 1.5 + part.uvs[i + 1] * 61) / 512;
  }
  return part;
}
export function plate(tile, x, y, z, w, h, face = '+z') {
  if (face === 'up') rb(M.navy, x, y, z, w + 0.014, 0.012, h + 0.014, 0.004);
  else if (face === '+x' || face === '-x') rb(M.navy, x, y, z, 0.012, h + 0.014, w + 0.014, 0.004);
  else rb(M.navy, x, y, z, w + 0.014, h + 0.014, 0.012, 0.004);
  const dir = face === '-z' || face === '-x' ? -0.007 : 0.007;
  return sticker(tile, x + (face.endsWith('x') ? dir : 0), y + (face === 'up' ? dir : 0), z + (face.endsWith('z') ? dir : 0), w, h, face);
}
export function bolt(x, y, z, axis = 'y', r = 0.013) { return cyl(M.steel, x, y, z, r, 0.009, axis, 6); }
export function feetBolts(x, z, dx, dz, y, r = 0.013) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(x + a * dx, y, z + b * dz, 'y', r);
}
export function handle(x, y, z, h = 0.10) {
  for (const dy of [-h / 2, h / 2]) flat(M.steel, x, y + dy, z + 0.008, 0.022, 0.018, 0.027);
  rb(M.navy, x, y, z + 0.024, 0.018, h + 0.025, 0.022, 0.007);
}
export function pipe(m, points, radius = 0.012, seg = 8) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = b.map((v, k) => v - a[k]);
    const length = Math.hypot(...d), middle = a.map((v, k) => (v + b[k]) / 2);
    const p = cyl(m, 0, 0, 0, radius, length, 'y', seg);
    transform(p, { rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI, rotX: Math.asin(d[2] / length) * 180 / Math.PI });
    transform(p, { move: middle });
  }
}

export function platform(row, title) {
  rb(M.concrete, 0, 0.04, 0, row.w, 0.08, row.d, 0.018, { seg: 2, res: 0.8, uv: 2 });
  for (const x of [-1.25, 0, 1.25]) flat(M.joint, x, 0.0803, 0, 0.006, 0.001, 2.94);
  for (const z of [-0.75, 0.75]) flat(M.joint, 0, 0.0803, z, 4.94, 0.001, 0.006);
  flat(M.teal, 0, 0.081, 1.41, 4.72, 0.002, 0.027);
  // Flush maintenance hatch and a separate drain, kept in the original open apron.
  rb(M.navy, 1.92, 0.083, -0.93, 0.40, 0.006, 0.30, 0.025);
  sticker(11, 1.92, 0.087, -0.93, 0.37, 0.27, 'up');
  sticker(title, 0, 0.083, 1.12, 1.00, 0.25, 'up');
  for (const x of [-2.32, 2.32]) for (const z of [-1.31, 1.31]) flat(M.cream, x, 0.081, z, 0.12, 0.002, 0.025);
}

export function cabinet(x, z, w, h, d, floor = 0.10, label = 7) {
  const y = floor + h / 2, front = z + d / 2;
  rb(M.navy, x, (0.08 + floor) / 2, z, w * 0.9, floor - 0.08, d * 0.88, 0.005);
  rb(M.teal, x, y, z, w, h, d, 0.018, { seg: 2, res: 0.4 });
  rb(M.navy, x, y, front + 0.002, w - 0.052, h - 0.065, 0.008, 0.012);
  rb(M.teal, x, y, front + 0.009, w - 0.069, h - 0.083, 0.010, 0.010);
  rb(M.navy, x, floor + h - 0.012, z, w + 0.025, 0.025, d + 0.025, 0.008);
  plate(label, x, floor + h * 0.72, front + 0.019, w * 0.62, h * 0.22);
  handle(x + w * 0.29, floor + h * 0.43, front + 0.019, h * 0.20);
  cyl(M.brass, x + w * 0.29, floor + h * 0.28, front + 0.029, 0.014, 0.009, 'z', 8);
  for (const yy of [floor + h * 0.27, floor + h * 0.72]) rb(M.steel, x - w / 2 + 0.024, yy, front + 0.017, 0.026, 0.055, 0.020, 0.004);
  sticker(10, x + w / 2 + 0.001, floor + h * 0.35, z, d * 0.66, h * 0.30, '+x');
  sticker(14, x - w * 0.08, floor + h * 0.22, front + 0.016, w * 0.39, h * 0.10);
  // Weather-sealed rear access panel: vents, four captive screws and a cable gland.
  const rear = z - d / 2;
  rb(M.navy, x, y, rear - 0.002, w * 0.78, h * 0.75, 0.008, 0.012);
  rb(M.teal, x, y, rear - 0.008, w * 0.73, h * 0.70, 0.008, 0.009);
  sticker(10, x, floor + h * 0.57, rear - 0.013, w * 0.55, h * 0.26, '-z');
  sticker(18, x, floor + h * 0.28, rear - 0.013, w * 0.48, h * 0.15, '-z');
  for (const xx of [-1, 1]) for (const yy of [-1, 1]) bolt(x + xx * w * 0.30, y + yy * h * 0.28, rear - 0.016, 'z', 0.008);
  cyl(M.rubber, x + w * 0.20, floor + 0.025, rear - 0.022, 0.021, 0.025, 'z', 8);
}

async function atlas() {
  const c = Object.fromEntries(Object.keys(PALETTE).map(k => [k, hex(k)]));
  const text = (str, x, y, size = 17, fill = c.navy, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="WenQuanYi Zen Hei" text-anchor="middle" ${extra}>${str}</text>`;
  const titles = ['해류 관측', '장력 계측', '조석 수문', '케이슨 제작', '파랑 관측', '준설토 처리'];
  const ids = ['HF RADAR · 01', 'LOAD CELL · 02', 'TIDE GATE · 03', 'CAISSON · 04', 'WAVE WALL · 05', 'SETTLING · 06'];
  const cells = [];
  for (let i = 0; i < 32; i++) {
    let s = `<rect width="128" height="64" fill="${c.cream}"/>`;
    if (i < 6) s += `<rect x="3" y="3" width="122" height="58" rx="5" fill="${c.cream}" stroke="${c.teal}" stroke-width="3"/><path d="M9 45 Q16 38 23 45 T37 45" stroke="${c.teal}" stroke-width="3" fill="none"/>` + text(titles[i], 64, 27, 19) + text(ids[i], 77, 48, 9);
    if (i === 6 || i === 16) {
      s = `<rect width="128" height="64" fill="${c.butter}"/>`;
      for (let k = -2; k < 7; k++) s += `<path d="M${k * 28} 64 l32 -64 h15 l-32 64z" fill="${c.navy}"/>`;
      if (i === 6) s += `<rect x="18" y="13" width="92" height="38" rx="4" fill="${c.butter}"/>` + text('안전 거리', 64, 38, 19);
    }
    if (i === 7) s = `<rect width="128" height="64" fill="${c.navy}"/><rect x="5" y="5" width="118" height="54" rx="4" fill="${c.mint}"/>` + text('정상  024.8', 64, 29, 19) + text('AUTO    kN', 64, 50, 11);
    if (i === 8 || i === 13) {
      s = `<rect width="128" height="64" fill="${c.navy}"/>`;
      for (const yy of [14, 28, 42, 56]) s += `<path d="M3 ${yy} H125" stroke="${c.teal}" stroke-width="0.8"/>`;
      for (const xx of [16, 40, 64, 88, 112]) s += `<path d="M${xx} 3 V61" stroke="${c.teal}" stroke-width="0.8"/>`;
      s += `<path d="M5 42 L14 37 23 43 32 28 41 37 50 19 59 42 68 32 77 37 86 21 95 35 104 30 113 40 124 32" stroke="${c.mint}" stroke-width="2.2" fill="none"/>` + text(i === 8 ? 'HF  수신 중' : '파랑 관측  정상', 66, 13, 9, c.cream);
    }
    if (i === 9) s = `<rect width="128" height="64" fill="${c.cream}"/><circle cx="64" cy="34" r="28" fill="${c.ivory}" stroke="${c.navy}" stroke-width="3"/><path d="M42 42 A24 24 0 0 1 86 42" fill="none" stroke="${c.teal}" stroke-width="6"/><path d="M64 38 L78 19" stroke="${c.clay}" stroke-width="3"/><circle cx="64" cy="38" r="4" fill="${c.navy}"/>` + text('kN', 64, 55, 9);
    if (i === 10 || i === 11) {
      s = `<rect width="128" height="64" fill="${c.steel}"/><rect x="3" y="3" width="122" height="58" rx="3" fill="${c.navy}"/>`;
      for (let k = 0; k < (i === 10 ? 7 : 12); k++) s += `<rect x="${8 + k * (i === 10 ? 16 : 10)}" y="7" width="${i === 10 ? 8 : 5}" height="50" rx="2" fill="${c.steel}"/>`;
      if (i === 11) for (const yy of [21, 43]) s += `<path d="M5 ${yy} H123" stroke="${c.steel}" stroke-width="3"/>`;
    }
    if (i === 12) {
      s += `<path d="M16 10 H112" stroke="${c.navy}"/>`;
      for (let k = 0; k < 11; k++) s += `<path d="M${14 + k * 10} 10 v${k % 5 === 0 ? 28 : 16}" stroke="${c.navy}" stroke-width="2"/>`;
      s += text('0      50     100', 64, 53, 12);
    }
    if (i === 14) s += `<rect x="5" y="6" width="118" height="52" rx="5" fill="${c.mint}"/>` + text('✓ 점검 완료', 64, 39, 20);
    if (i === 15) s += text('유입 → 침전 → 배출', 64, 29, 13) + `<path d="M12 46 Q22 38 32 46 T52 46 T72 46 T92 46 T112 46" fill="none" stroke="${c.teal}" stroke-width="3"/>`;
    if (i === 17) s += text('작업 구역', 64, 30, 22) + text('KEEP CLEAR', 64, 49, 10);
    if (i === 18) s += `<path d="M12 46 L32 11 52 46z" fill="${c.butter}" stroke="${c.navy}" stroke-width="2"/>` + text('!', 32, 39, 24) + text('손 조심', 87, 36, 18);
    if (i === 19) {
      s = `<rect width="128" height="64" fill="${c.teal}"/>`;
      for (let k = 0; k < 6; k++) s += `<path d="M${5 + k % 2 * 14} ${8 + k * 10} q9 -3 18 0 t18 0 m15 0 q9 -3 18 0 t18 0" stroke="${c.mint}" stroke-width="1.2" fill="none"/>`;
    }
    if (i === 20) s += text('HF · 01   02   03', 64, 29, 16) + text('연안 해류 관측소', 64, 50, 12);
    if (i === 21) {
      s = `<rect width="128" height="64" rx="4" fill="${c.steel}"/>`;
      for (let yy = 9; yy < 46; yy += 11) for (let xx = 7; xx < 120; xx += 11) s += `<rect x="${xx}" y="${yy}" width="8" height="7" rx="1" fill="${c.navy}"/>`;
      s += `<rect x="32" y="53" width="64" height="5" rx="2" fill="${c.navy}"/>`;
    }
    if (i === 22) s += text('01   02   03', 64, 30, 22) + text('해양 관측 장비', 64, 50, 12);
    if (i >= 23 && i <= 25) s += text(`0${i - 22}`, 64, 44, 43) + `<rect x="5" y="5" width="118" height="54" rx="6" fill="none" stroke="${c.teal}" stroke-width="4"/>`;
    cells.push(`<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 64})" clip-path="url(#cell)">${s}</g>`);
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><clipPath id="cell"><rect width="128" height="64"/></clipPath></defs>${cells.join('')}</svg>`, 512, 512);
}

export async function finishes() {
  return {
    materials: [
      { name: 'Warm marine apron concrete', texture: 0 }, { name: 'Ivory enamel', texture: 1 },
      { name: 'Ocean teal powder coat', texture: 2 }, { name: 'Navy brushed fittings', texture: 3 },
      { name: 'Mint protective panels', texture: 4 }, { name: 'Marine shared Korean atlas', texture: 5 },
      { name: 'Stainless fasteners', color: color('steel') }, { name: 'Rubber seals', color: color('charcoal') },
      { name: 'Safety butter paint', color: color('butter') }, { name: 'Brass locks', color: color('brass') },
      { name: 'Clean settled clay', color: color('clay') }, { name: 'Paving joints', color: color('warmGrey') },
    ],
    textures: [
      await concreteTexture(PALETTE.sand, { seed: 129, size: 256 }),
      await paintTexture(PALETTE.cream, { seed: 132, size: 128, chips: 0.996, under: PALETTE.steel }),
      await paintTexture(PALETTE.teal, { seed: 133, size: 128, chips: 0.994, under: PALETTE.steel }),
      await metalTexture(PALETTE.navy, { seed: 134, size: 128 }),
      await paintTexture(PALETTE.mint, { seed: 135, size: 128, chips: 0.997, under: PALETTE.teal }),
      await atlas(),
    ],
  };
}
