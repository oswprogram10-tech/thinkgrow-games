// 우체국 영업소 · B · 확장·구조변형.
// Retain the original low, broad shop, flat parapet, two large front windows,
// green central awning and single offset rooftop room with its shallow hip roof.
// The supplied entrance is 0.20 m beyond the nominal centered depth. Honor its
// explicit coordinate and the exact W/D/H by shifting the envelope +0.20 m in Z.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const text = (x, y, value, size, color = P.charcoal, extra = '') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${ink(color)}" ${extra}>${value}</text>`;
const rect = (x, y, w, h, color, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${ink(color)}"/>`;
const soft = { seg: 1, res: 10 };

const CELLS = {
  counter: [0, 0, 128, 112], parcels: [128, 0, 128, 112],
  glass: [0, 112, 64, 80], hours: [64, 112, 96, 80],
  fan: [160, 112, 96, 64], parcel: [192, 176, 64, 48],
  open: [0, 192, 64, 32], number: [64, 192, 64, 32], mail: [128, 192, 64, 32],
  service: [0, 224, 96, 32], paper: [96, 224, 64, 32], recycle: [160, 224, 96, 32],
};

async function postOfficeAtlas() {
  // Opaque glassTexture supplies sky reflection, streaks and curtain edges.
  // The counter and parcel cubbies are drawn into the same opaque surface.
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 2401, size: 128 });
  const image = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const pane = (x, y, w, h) => `<image href="${image}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  const parcel = (x, y, w, h, color) => rect(x, y, w, h, color, 1) +
    rect(x + w * 0.43, y, w * 0.14, h, P.ivory) + rect(x + 3, y + h * 0.53, w * 0.35, h * 0.27, P.white);
  let svg = rect(0, 0, 256, 256, P.ivory);
  svg += pane(0, 0, 128, 112) + pane(128, 0, 128, 112) + pane(0, 112, 64, 80);
  // Left window: numbered cubbies, sorting trays, monitor and an oak counter.
  svg += rect(9, 30, 110, 53, WOODS.oak.base, 2) + rect(13, 34, 102, 45, P.navy);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    const x = 17 + col * 25, y = 37 + row * 22;
    svg += parcel(x, y + (col % 2) * 2, 19, 16 - (col % 2) * 2, [P.sand, P.peach, P.cream, P.butter][col]);
  }
  svg += rect(11, 55, 106, 3, WOODS.oak.base) + rect(12, 81, 104, 5, WOODS.oak.base);
  svg += rect(9, 91, 110, 16, P.cream) + rect(6, 86, 116, 7, WOODS.oak.base);
  svg += rect(67, 70, 25, 17, P.charcoal, 2) + rect(70, 73, 19, 10, P.sky);
  svg += rect(77, 87, 5, 3, P.charcoal) + rect(31, 79, 23, 6, P.ivory);
  svg += text(64, 21, '우편 접수', 15, P.navy, 'font-weight="bold"');
  // Right window: parcel shelf, wrapping rolls and a small weighing scale.
  svg += rect(138, 33, 108, 50, WOODS.oak.base, 2) + rect(142, 37, 100, 42, P.teal);
  svg += parcel(147, 51, 27, 24, P.sand) + parcel(178, 43, 25, 32, P.peach) + parcel(207, 55, 30, 20, P.butter);
  svg += rect(138, 80, 108, 5, WOODS.oak.base) + rect(137, 94, 110, 13, P.cream);
  svg += rect(134, 88, 116, 7, WOODS.oak.base) + rect(152, 80, 26, 8, P.steel, 2);
  svg += rect(158, 73, 15, 8, P.charcoal) + rect(160, 75, 11, 4, P.mint);
  for (let i = 0; i < 3; i++) svg += rect(207 + i * 9, 73 - i * 4, 7, 15 + i * 4, [P.ivory, P.sand, P.peach][i], 2);
  svg += text(192, 21, '택배 · 소포', 15, P.navy, 'font-weight="bold"');
  for (const x of [0, 128]) svg += `<path d="M${x + 15} 5L${x + 94} 108M${x + 37} 3L${x + 119} 95" stroke="${ink(P.white)}" stroke-width="6" opacity=".20"/>`;
  // Street labels, opening hours and a condenser fan share the remaining atlas.
  svg += rect(64, 112, 96, 80, P.navy, 3) + rect(68, 116, 88, 72, P.ivory, 2);
  svg += text(112, 132, '우편 업무', 14, P.navy) + text(112, 151, '09:00~18:00', 12);
  svg += text(112, 170, '토·일·공휴일 휴무', 10) + text(112, 184, '정성껏 전해요', 11, P.teal);
  svg += rect(160, 112, 96, 64, P.ivory, 3) + `<circle cx="190" cy="144" r="26" fill="${ink(P.steel)}"/><circle cx="190" cy="144" r="22" fill="${ink(P.charcoal)}"/>`;
  for (let i = 0; i < 5; i++) svg += `<ellipse cx="190" cy="134" rx="5" ry="12" transform="rotate(${i * 72} 190 144)" fill="${ink(P.warmGrey)}"/>`;
  for (const r of [11, 17, 23]) svg += `<circle cx="190" cy="144" r="${r}" fill="none" stroke="${ink(P.steel)}" stroke-width="1.5"/>`;
  svg += `<circle cx="190" cy="144" r="4" fill="${ink(P.steel)}"/>`;
  for (let i = 0; i < 7; i++) svg += rect(224, 124 + i * 6, 23, 2, P.warmGrey);
  svg += rect(192, 176, 64, 48, P.sand, 2) + text(224, 196, '소포', 17, P.navy) + text(224, 213, '조심조심', 10);
  svg += rect(0, 192, 64, 32, P.ivory, 3) + text(32, 215, '영업중', 20, P.navy);
  svg += rect(64, 192, 64, 32, P.navy, 3) + text(96, 215, '24-1', 22, P.ivory);
  svg += rect(128, 192, 64, 32, P.clay, 2) + text(160, 215, '우편', 22, P.ivory);
  svg += rect(0, 224, 96, 32, P.teal, 2) + text(48, 248, '집배실', 23, P.ivory);
  svg += rect(96, 224, 64, 32, P.ivory, 2) + text(128, 247, '종이', 21, P.navy);
  svg += rect(160, 224, 96, 32, P.ivory, 2) + text(208, 247, '재활용', 21, P.teal);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${svg}</svg>`, 256, 256);
}

async function mainSign() {
  // An original, simple envelope icon; no real postal brand or logo.
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96">
    ${rect(0, 0, 512, 96, P.navy, 7)}
    <rect x="5" y="5" width="502" height="86" rx="5" fill="none" stroke="${ink(P.ivory)}" stroke-width="3"/>
    ${rect(18, 17, 77, 62, P.clay, 7)}
    <rect x="29" y="31" width="55" height="35" rx="3" fill="none" stroke="${ink(P.ivory)}" stroke-width="4"/>
    <path d="M30 33L56.5 53L83 33M31 65L47 48M82 65L66 48" fill="none" stroke="${ink(P.ivory)}" stroke-width="3" stroke-linejoin="round"/>
    ${text(302, 57, '우체국 영업소', 48, P.ivory, 'font-weight="bold"')}
    ${text(302, 81, '우편 · 택배 · 마음을 전해요', 16, P.butter)}
  </svg>`, 512, 96);
}

function hipRoof(material, cx, cz, w, d, eave, ridge, ridgeHalf) {
  const a = [cx - w / 2, eave, cz + d / 2], b = [cx + w / 2, eave, cz + d / 2];
  const c = [cx + w / 2, eave, cz - d / 2], d0 = [cx - w / 2, eave, cz - d / 2];
  const l = [cx - ridgeHalf, ridge, cz], r = [cx + ridgeHalf, ridge, cz];
  const faces = [[a, b, r, l], [b, c, r], [c, d0, l, r], [d0, a, l]];
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi], base = p.positions.length / 3;
    const u = f[1].map((v, k) => v - f[0][k]), v = f[2].map((q, k) => q - f[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n);
    for (const q of f) {
      p.positions.push(...q); p.normals.push(...n.map((q) => q / len));
      p.uvs.push((fi % 2 ? q[2] : q[0]) / 1.4, (ridge - q[1]) / 0.36);
    }
    for (let i = 1; i < f.length - 1; i++) p.indices.push(base, base + i, base + i + 1);
  }
  p.box = { min: [cx - w / 2, eave, cz - d / 2], max: [cx + w / 2, ridge, cz + d / 2] };
  allParts().push(p);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, ex = row.entrance.x, ez = row.entrance.z;
  const materials = [], textures = [], M = {};
  const tex = async (key, value) => { M[key] = materials.push({ name: key, texture: textures.length }) - 1; textures.push(await value); };
  const solid = (key, c) => { M[key] = materials.push({ name: key, color: rgb(c) }) - 1; };
  await tex('cream lime render', plasterTexture(P.cream, { seed: 2401, size: 256 }));
  await tex('warm brick foundation', brickTexture(P.clay, { mortar: P.cream, rows: 8, seed: 2402, size: 256 }));
  await tex('slate blue roof tiles', roofTexture(P.navy, { rows: 6, seed: 2403, size: 256 }));
  await tex('oak grain', woodTexture('oak', { seed: 2404, marks: false, size: 128 }));
  await tex('opaque postal rooms and neighbourhood labels', postOfficeAtlas());
  await tex('Korean post office sign', mainSign());
  for (const key of ['ivory', 'sage', 'mint', 'teal', 'navy', 'charcoal', 'steel', 'warmGrey', 'sand', 'clay', 'peach', 'butter', 'blush', 'brass']) solid(key, P[key]);
  solid('soil', WOODS.walnut.base);
  M.wall = M['cream lime render']; M.brick = M['warm brick foundation']; M.roof = M['slate blue roof tiles'];
  M.wood = M['oak grain']; M.atlas = M['opaque postal rooms and neighbourhood labels']; M.sign = M['Korean post office sign'];
  const B = (m, x, y, z, w, h, d, opt) => box(M[m], x, y, z, w, h, d, opt);
  const R = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(M[m], x, y, z, w, h, d, r, soft);
  const C = (m, x, y, z, r, h, opt = {}) => cylinder(M[m], x, y, z, r, h, { seg: 8, res: 10, ...opt });
  const A = (key, x, y, z, w, h, facing = '+z') => {
    const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, sw, sh] = CELLS[key];
    p.uvs = p.uvs.map((q, i) => (i % 2 ? v + q * sh : u + q * sw) / 256);
    return p;
  };

  const shiftZ = ez - D / 2, cz = -0.35 + shiftZ, zf = 2.00075 + shiftZ, zb = -2.70075 + shiftZ;
  const side = W / 2 - 0.25, roofBack = ez - D, roofFront = zf + 0.25, roofD = roofFront - roofBack;
  // Broad, one-storey original mass. Plinth and pale render meet, rather than float.
  B('warmGrey', 0, 0.09, cz, W - 0.35, 0.18, zb * -1 + zf + 0.15, { uv: 1.5 });
  B('brick', 0, 0.365, cz, side * 2 + 0.03, 0.37, zf - zb + 0.03, { uv: 1.5 });
  B('wall', 0, 1.815, cz, side * 2, 2.53, zf - zb, { uv: 2, res: 0.92 });
  B('ivory', 0, 0.565, cz, side * 2 + 0.09, 0.06, zf - zb + 0.09);
  for (const x of [-side + 0.05, side - 0.05]) for (const z of [zb - 0.013, zf + 0.013]) B('ivory', x, 1.83, z, 0.10, 2.47, 0.065);
  B('navy', 0, 3.145, cz, W - 0.10, 0.13, roofD - 0.10, { uv: 1.5 });
  for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) {
    B('wall', x, 3.235, cz, 0.10, 0.25, roofD - 0.12, { uv: 1.5 });
    B('ivory', x, 3.36, cz, 0.12, 0.06, roofD);
  }
  for (const z of [roofBack + 0.06, roofFront - 0.06]) {
    B('wall', 0, 3.235, z, W - 0.12, 0.25, 0.10, { uv: 1.5 });
    B('ivory', 0, 3.36, z, W - 0.12, 0.06, 0.12);
  }

  // One large offset rooftop room and the same four-slope roof as the source.
  const rx = -1.61405, rz = -1.05525 + shiftZ, rw = 4.4387, rd = 2.8209;
  B('ivory', rx, 3.22, rz, rw + 0.15, 0.12, rd + 0.15);
  B('wall', rx, 3.845, rz, rw, 1.25, rd, { uv: 1.6, res: 0.83 });
  B('navy', rx, 4.47, rz, rw + 0.40, 0.08, rd + 0.40);
  hipRoof(M.roof, rx, rz, rw + 0.40, rd + 0.40, 4.51, H - 0.035, 0.81);
  R('navy', rx, H - 0.03, rz, 1.75, 0.06, 0.115, 0.024);

  // Facade coordinates keep frames and their sills on the correct side of a wall.
  const turns = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 };
  function face(x, y, z, facing = '+z') {
    const put = (p) => transform(p, { rotY: turns[facing], move: [x, y, z] });
    return {
      b: (m, u, v, q, w, h, d) => put(B(m, u, v, q, w, h, d)),
      a: (key, u, v, q, w, h) => put(A(key, u, v, q, w, h)),
    };
  }
  function windowAt(x, y, z, w, h, facing = '+z', key = 'glass', shutter = false) {
    const f = face(x, y, z, facing);
    f.b('navy', 0, 0, 0.020, w + 0.12, h + 0.12, 0.045);
    f.a(key, 0, 0, 0.046, w, h);
    for (const s of [-1, 1]) {
      f.b('ivory', s * (w / 2 + 0.018), 0, 0.075, 0.06, h + 0.12, 0.10);
      f.b('ivory', 0, s * (h / 2 + 0.018), 0.075, w + 0.10, 0.06, 0.10);
    }
    f.b('ivory', 0, 0, 0.092, 0.043, h, 0.045);
    f.b('ivory', 0, key === 'glass' ? 0.015 : -0.10, 0.094, w, 0.038, 0.045);
    f.b('sand', 0, -h / 2 - 0.068, 0.09, w + 0.22, 0.085, 0.23);
    if (shutter) {
      f.b('steel', 0, h / 2 + 0.12, 0.055, w + 0.15, 0.12, 0.14);
      f.b('warmGrey', 0, h / 2 + 0.09, 0.13, w + 0.10, 0.018, 0.015);
    }
  }
  windowAt(-2.4211, 1.445, zf, 2.0176, 1.65, '+z', 'counter', true);
  windowAt(2.4211, 1.445, zf, 2.0176, 1.65, '+z', 'parcels', true);
  windowAt(side, 1.56, -0.72 + shiftZ, 1.10, 1.12, '+x');
  windowAt(side, 1.56, 0.82 + shiftZ, 0.93, 1.12, '+x');
  windowAt(-side, 1.62, -0.48 + shiftZ, 1.22, 1.05, '-x');
  windowAt(rx - 0.12, 3.86, rz + rd / 2, 1.47, 0.58);
  // Flush louver on the rear of the rooftop service room.
  B('ivory', rx, 3.94, rz - rd / 2 - 0.025, 1.17, 0.52, 0.055);
  B('navy', rx, 3.94, rz - rd / 2 - 0.058, 1.04, 0.40, 0.020);
  for (let i = 0; i < 5; i++) B('sage', rx, 3.79 + i * 0.075, rz - rd / 2 - 0.076, 1.02, 0.035, 0.03);

  // A short glazed entrance vestibule reaches the explicit catalog entrance.
  const vd = ez - zf, vz = (ez + zf) / 2;
  B('warmGrey', ex, 0.08, vz, 1.24, 0.16, vd);
  B('wall', ex, 1.20, vz - 0.04, 1.16, 2.08, vd - 0.08);
  for (const s of [-1, 1]) {
    const f = face(ex + s * 0.582, 1.35, vz - 0.055, s > 0 ? '+x' : '-x');
    f.a('glass', 0, 0, 0.004, vd - 0.23, 1.43);
    for (const v of [-0.735, 0.735]) f.b('teal', 0, v, 0.02, vd - 0.16, 0.045, 0.04);
    for (const u of [-(vd - 0.20) / 2, (vd - 0.20) / 2]) f.b('teal', u, 0, 0.02, 0.045, 1.51, 0.04);
  }
  for (const s of [-1, 1]) B('ivory', ex + s * 0.535, 1.18, ez - 0.08, 0.085, 2.12, 0.16);
  B('ivory', ex, 2.23, ez - 0.08, 1.16, 0.10, 0.16);
  B('teal', ex, 1.17, ez - 0.095, 0.96, 2.04, 0.05);
  A('glass', ex, 1.39, ez - 0.068, 0.77, 1.42);
  for (const s of [-1, 1]) B('ivory', ex + s * 0.40, 1.39, ez - 0.050, 0.035, 1.49, 0.035);
  for (const y of [0.665, 1.78, 2.117]) B('ivory', ex, y, ez - 0.05, 0.83, 0.035, 0.035);
  B('steel', ex, 0.38, ez - 0.060, 0.82, 0.30, 0.018);
  for (const x of [ex - 0.23, ex + 0.23]) B('brass', x, 1.06, ez - 0.043, 0.032, 0.065, 0.055);
  B('brass', ex, 1.06, ez - 0.016, 0.58, 0.032, 0.032);
  A('open', ex, 1.72, ez - 0.039, 0.39, 0.195);
  R('sand', ex, 0.045, ez - 0.25, 1.40, 0.09, 0.50, 0.018);
  B('ivory', ex, 0.12, ez - 0.16, 1.18, 0.06, 0.32);
  B('charcoal', ex, 0.154, ez - 0.14, 0.82, 0.008, 0.24);
  B('navy', ex, 2.225, ez - 0.035, 0.28, 0.075, 0.045);
  A('number', ex, 2.225, ez - 0.010, 0.25, 0.066);
  B('brass', ex, 2.30, vz, 0.28, 0.035, 0.14);
  B('butter', ex, 2.276, vz + 0.015, 0.23, 0.02, 0.11);
  // The short stem meets the canopy underside; the fixture is not suspended
  // in empty space between the vestibule and the fabric.
  B('navy', ex, 2.411, vz, 0.035, 0.19, 0.035);

  // Keep the source's green central canopy; add subdued ivory stripes and a hem.
  const aw = 4.53, ang = 7 * Math.PI / 180, thick = 0.045, awBack = zf - 0.045, awFront = ez - 0.02;
  const ad = (awFront - awBack - thick * Math.sin(ang)) / Math.cos(ang), az = (awBack + awFront) / 2, ay = 2.53;
  const edgeY = ay - ad / 2 * Math.sin(ang);
  for (let i = 0; i < 12; i++) {
    const x = -aw / 2 + (i + 0.5) * aw / 12, mat = i % 3 === 2 ? 'ivory' : 'sage';
    transform(B(mat, x, ay, az, aw / 12, thick, ad), { rotX: 7, about: [x, ay, az] });
    B(mat, x, edgeY - 0.055, ez - 0.02, aw / 12, 0.13, 0.04);
  }
  B('teal', 0, 2.58, zf + 0.025, aw + 0.08, 0.10, 0.10);
  for (const x of [-2.08, 2.08]) {
    B('teal', x, 2.39, zf + 0.055, 0.04, 0.34, 0.055);
    const rise = 0.24, run = 0.66, center = [x, 2.35, zf + 0.39];
    transform(B('teal', ...center, 0.035, 0.035, Math.hypot(rise, run)), {
      rotX: -Math.atan2(rise, run) * 180 / Math.PI, about: center,
    });
    B('teal', x, 2.474, zf + 0.72, 0.08, 0.035, 0.11);
  }
  R('ivory', 0, 2.91, zf + 0.095, 4.40, 0.64, 0.15, 0.03);
  decal(M.sign, 0, 2.91, zf + 0.173, 4.26, 0.56, '+z');
  for (const x of [-1.77, 1.77]) B('navy', x, 2.91, zf + 0.025, 0.06, 0.30, 0.08);
  // A small hours plaque sits where a visitor can read it without blocking glass.
  B('ivory', -0.92, 1.60, zf + 0.045, 0.44, 0.47, 0.08);
  A('hours', -0.92, 1.60, zf + 0.089, 0.39, 0.42);

  // A generic terracotta letter box, an oak waiting bench and two healthy plants.
  const mailX = -3.23, mailZ = ez - 0.25;
  B('warmGrey', mailX, 0.04, mailZ, 0.44, 0.08, 0.37);
  B('navy', mailX, 0.29, mailZ, 0.18, 0.50, 0.20);
  R('clay', mailX, 0.86, mailZ, 0.56, 0.84, 0.37, 0.045);
  R('clay', mailX, 1.30, mailZ, 0.64, 0.09, 0.43, 0.03);
  B('charcoal', mailX, 1.16, mailZ + 0.190, 0.39, 0.048, 0.015);
  B('ivory', mailX, 1.20, mailZ + 0.205, 0.44, 0.035, 0.055);
  A('mail', mailX, 0.91, mailZ + 0.188, 0.40, 0.20);
  B('navy', mailX, 0.59, mailZ + 0.191, 0.38, 0.028, 0.012);
  B('ivory', mailX, 1.045, mailZ + 0.214, 0.25, 0.032, 0.018);
  B('charcoal', mailX, 1.06, mailZ + 0.227, 0.13, 0.012, 0.012);
  const benchX = 2.35, benchZ = ez - 0.29;
  for (const x of [benchX - 0.58, benchX + 0.58]) for (const z of [benchZ - 0.12, benchZ + 0.12]) B('navy', x, 0.21, z, 0.045, 0.42, 0.045);
  for (let i = 0; i < 3; i++) B('wood', benchX, 0.45, benchZ - 0.14 + i * 0.12, 1.48, 0.06, 0.10);
  for (const x of [benchX - 0.58, benchX + 0.58]) B('navy', x, 0.61, benchZ - 0.15, 0.04, 0.40, 0.04);
  for (const y of [0.64, 0.79]) B('wood', benchX, y, benchZ - 0.13, 1.48, 0.10, 0.045);
  // A low rolling parcel cart sits clear of the door, bench and plant pots.
  const cartX = -1.65, cartZ = ez - 0.28;
  B('navy', cartX, 0.19, cartZ, 0.72, 0.05, 0.38);
  B('steel', cartX, 0.155, cartZ, 0.59, 0.03, 0.29);
  B('steel', cartX - 0.31, 0.615, cartZ, 0.045, 0.85, 0.045);
  B('steel', cartX + 0.31, 0.615, cartZ, 0.045, 0.85, 0.045);
  B('steel', cartX, 1.02, cartZ, 0.67, 0.045, 0.045);
  for (const x of [cartX - 0.25, cartX + 0.25]) for (const z of [cartZ - 0.13, cartZ + 0.13]) C('charcoal', x, 0.075, z, 0.075, 0.045, { axis: 'x' });
  R('sand', cartX, 0.455, cartZ + 0.02, 0.56, 0.48, 0.30, 0.025);
  A('parcel', cartX, 0.475, cartZ + 0.178, 0.46, 0.28);
  B('ivory', cartX, 0.700, cartZ + 0.02, 0.055, 0.01, 0.30);
  B('brass', cartX, 1.02, cartZ, 0.24, 0.055, 0.055);
  // A matching handout notice on the right pane balances the opening-hours tile.
  B('ivory', 0.95, 1.60, zf + 0.045, 0.48, 0.47, 0.08);
  A('parcel', 0.95, 1.60, zf + 0.089, 0.42, 0.31);
  function plant(x, z, r = 0.17, h = 0.68, flowers = false) {
    C('clay', x, 0.17, z, r, 0.34);
    C('sand', x, 0.335, z, r + 0.014, 0.045, { caps: false });
    C('soil', x, 0.35, z, r - 0.02, 0.012);
    B('teal', x, 0.49, z, 0.025, 0.29, 0.025);
    for (let i = 0; i < 4; i++) {
      const y = 0.47 + i * (h - 0.40) / 4;
      transform(B(i % 2 ? 'sage' : 'mint', x, y, z, r * 1.85, 0.07, r * 1.25), { rotY: i * 67, rotZ: i % 2 ? -23 : 23, about: [x, y, z] });
    }
    if (flowers) for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, fx = x + Math.cos(a) * r * 0.43, fz = z + Math.sin(a) * r * 0.43;
      const y = h - 0.06 + (i % 2) * 0.045;
      B('teal', fx, (0.47 + y) / 2, fz, 0.014, y - 0.47, 0.014);
      C(i % 2 ? 'blush' : 'butter', fx, y, fz, 0.045, 0.035, { seg: 6 });
      C('brass', fx, y + 0.022, fz, 0.016, 0.012, { seg: 6 });
    }
  }
  plant(-3.91, ez - 0.26, 0.15, 0.70, true);
  plant(3.57, ez - 0.24, 0.18, 0.78, true);

  // Quiet rear elevation: service entrance, high office windows and clean bins.
  windowAt(-2.48, 1.82, zb, 1.36, 0.85, '-z');
  windowAt(-0.57, 1.82, zb, 0.92, 0.85, '-z');
  const rear = face(1.08, 1.15, zb, '-z');
  rear.b('ivory', 0, 0, 0.025, 1.04, 2.04, 0.075);
  rear.b('teal', 0, -0.015, 0.075, 0.86, 1.91, 0.035);
  rear.a('glass', 0, 0.39, 0.096, 0.66, 0.66);
  rear.b('ivory', 0, 0.39, 0.112, 0.035, 0.66, 0.03);
  rear.b('steel', 0, -0.68, 0.105, 0.73, 0.25, 0.02);
  rear.b('brass', 0.28, -0.10, 0.127, 0.032, 0.22, 0.04);
  rear.a('service', 0, 0.80, 0.098, 0.55, 0.18);
  B('warmGrey', 1.08, 0.065, zb - 0.13, 1.15, 0.13, 0.24);
  B('sage', 1.08, 2.25, zb - 0.10, 1.19, 0.07, 0.18);
  B('navy', 1.81, 2.12, zb - 0.05, 0.16, 0.19, 0.10);
  B('butter', 1.81, 2.12, zb - 0.108, 0.10, 0.12, 0.03);
  for (const [x, mat, key] of [[2.72, 'navy', 'paper'], [3.30, 'teal', 'recycle']]) {
    R(mat, x, 0.31, zb - 0.105, 0.43, 0.62, 0.27, 0.03);
    B('ivory', x, 0.645, zb - 0.105, 0.47, 0.055, 0.285);
    B('charcoal', x, 0.68, zb - 0.13, 0.14, 0.025, 0.05);
    A(key, x, 0.35, zb - 0.244, 0.31, 0.15, '-z');
  }
  // A mounted condenser with real support brackets, cable cover and fan grille.
  R('ivory', 2.95, 2.16, zb - 0.11, 1.08, 0.61, 0.22, 0.035);
  A('fan', 2.95, 2.16, zb - 0.223, 0.99, 0.54, '-z');
  for (const x of [2.55, 3.35]) {
    B('steel', x, 1.82, zb - 0.11, 0.05, 0.055, 0.24);
    B('steel', x, 1.72, zb - 0.015, 0.05, 0.20, 0.055);
  }
  B('ivory', 3.66, 2.45, zb - 0.035, 0.065, 0.92, 0.065);
  B('ivory', 3.46, 2.06, zb - 0.035, 0.40, 0.065, 0.065);
  B('steel', -1.43, 1.01, zb - 0.05, 0.29, 0.39, 0.10);
  C('ivory', -1.43, 1.08, zb - 0.107, 0.075, 0.018, { axis: 'z' });
  B('steel', -1.43, 2.04, zb - 0.025, 0.028, 1.63, 0.04);

  // Rainwater pipes meet the rear gutter and end at the pavement with short shoes.
  B('navy', 0, 3.155, roofBack + 0.10, W - 0.18, 0.065, 0.075);
  for (const x of [-3.94, 3.94]) {
    C('steel', x, 1.65, zb - 0.12, 0.034, 3.10);
    C('steel', x, 3.18, zb - 0.17, 0.034, 0.14, { axis: 'z' });
    C('steel', x, 0.10, zb - 0.16, 0.034, 0.12, { axis: 'z' });
    for (const y of [0.43, 1.57, 2.85]) B('warmGrey', x, y, zb - 0.072, 0.095, 0.035, 0.105);
  }
  // A compact ribbed roof tank and capped vent sit on the original flat roof.
  const tx = 2.35, tz = -0.94 + shiftZ;
  for (const x of [tx - 0.28, tx + 0.28]) B('steel', x, 3.28, tz, 0.11, 0.14, 0.54);
  B('steel', tx, 3.365, tz, 0.74, 0.03, 0.65);
  C('steel', tx, 3.73, tz, 0.355, 0.70, { seg: 12 });
  for (const y of [3.42, 3.73, 4.04]) C('ivory', tx, y, tz, 0.36, 0.025, { seg: 12, caps: false });
  C('warmGrey', tx, 4.10, tz, 0.30, 0.05, { seg: 12 });
  C('steel', tx, 4.17, tz, 0.06, 0.09);
  C('steel', tx + 0.33, 3.38, tz, 0.027, 0.23, { axis: 'x' });
  C('steel', tx + 0.43, 3.29, tz, 0.027, 0.18);
  B('warmGrey', 1.25, 3.225, 1.03, 0.31, 0.03, 0.31);
  C('steel', 1.25, 3.40, 1.03, 0.078, 0.32);
  C('charcoal', 1.25, 3.56, 1.03, 0.10, 0.045);
  C('steel', 1.25, 3.61, 1.03, 0.145, 0.055);

  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.44 } };
}
