// A neighbourhood rail/bus interchange. Retain the original one-storey hall, low hip roof,
// full-width sage forecourt awning and, especially, its raised off-centre roof ribbon.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, metalTexture, glassTexture,
  woodTexture, drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const M = { wall: 0, brick: 1, roof: 2, glass: 3, wood: 4, print: 5,
  ivory: 6, teal: 7, sage: 8, navy: 9, steel: 10, dark: 11,
  butter: 12, clay: 13, mint: 14, peach: 15, sand: 16 };
const SOFT = { seg: 1, res: 20, uv: 1 };

// One signboard drawing also supplies the smaller wayfinding and waiting-room pictures.
const RECT = {
  name: [0, 0, 512, 66], timetable: [0, 76, 130, 172], map: [140, 76, 148, 128],
  room: [298, 76, 214, 124], entry: [298, 210, 126, 38], number: [434, 210, 78, 38],
  rail: [140, 210, 71, 38], bus: [217, 210, 71, 38],
};
function printed(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, rw, rh] = RECT[rect];
  p.uvs = p.uvs.map((a, i) => i % 2 ? (v + a * rh) / 256 : (u + a * rw) / 512);
  return p;
}

function signDrawing() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const text = (x, y, s, str, fill = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" ${extra}>${str}</text>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
  <rect width="512" height="256" fill="${c.ivory}"/>
  <g font-family="WenQuanYi Zen Hei, sans-serif">
  <rect x="0" y="0" width="512" height="66" rx="6" fill="${c.teal}"/>
  <rect x="5" y="5" width="502" height="56" rx="4" fill="none" stroke="${c.ivory}" stroke-width="2"/>
  <g fill="none" stroke="${c.ivory}" stroke-width="2.2">
  <rect x="16" y="17" width="24" height="29" rx="5"/><path d="M20 22h16v12H20z M20 40h3m10 0h3 M22 48l-4 5m16-5 4 5"/>
  <rect x="48" y="20" width="28" height="25" rx="4"/><path d="M52 24h20v11H52z M52 40h3m10 0h3"/>
  </g><circle cx="54" cy="47" r="3" fill="${c.ivory}"/><circle cx="70" cy="47" r="3" fill="${c.ivory}"/>`;
  s += text(291, 43, 30, '철도·버스 복합환승센터', c.ivory,
    'text-anchor="middle" textLength="407" lengthAdjust="spacingAndGlyphs"');
  // Public transport departure board, with a clearly readable title and route numbers.
  s += `<rect x="0" y="76" width="130" height="172" rx="4" fill="${c.navy}"/>`;
  s += text(65, 97, 16, '출발 안내', c.ivory, 'text-anchor="middle"');
  s += text(10, 115, 9, '철도 · 시내버스', c.mint);
  for (const [i, line] of ['01   동네순환   3분', '12   중앙역행   7분', '26   시장방면  12분', '철도  10:20 출발'].entries()) {
    const y = 126 + i * 27;
    s += `<rect x="7" y="${y - 2}" width="116" height="23" rx="2" fill="${i % 2 ? c.teal : c.charcoal}"/>`;
    s += text(12, y + 13, 11, line, c.ivory);
  }
  s += text(65, 242, 8, '안전하게 환승하세요', c.butter, 'text-anchor="middle"');
  // An illustrated local connection map.
  s += `<rect x="140" y="76" width="148" height="128" rx="4" fill="${c.cream}"/>
  <rect x="140" y="76" width="148" height="28" fill="${c.teal}"/>`;
  s += text(214, 96, 16, '환승 안내', c.ivory, 'text-anchor="middle"');
  s += `<path d="M155 145H272 M180 115v78 M152 187h113" fill="none" stroke="${c.sand}" stroke-width="8"/>
  <path d="M153 137h42l32 32h45 M166 191v-13l30-41v-23" fill="none" stroke="${c.navy}" stroke-width="5"/>
  <path d="M154 148h42l31 32h45" fill="none" stroke="${c.teal}" stroke-width="4"/>`;
  for (const [x, y] of [[159, 137], [196, 137], [228, 169], [267, 169], [166, 187]])
    s += `<circle cx="${x}" cy="${y}" r="5" fill="${c.ivory}" stroke="${c.navy}" stroke-width="2"/>`;
  s += text(153, 125, 10, '철도');
  s += text(228, 156, 10, '버스');
  s += text(187, 199, 10, '현위치', c.teal);
  s += `<rect x="140" y="210" width="71" height="38" rx="3" fill="${c.navy}"/>
  <rect x="217" y="210" width="71" height="38" rx="3" fill="${c.teal}"/>`;
  s += text(175.5, 236, 19, '← 철도', c.ivory, 'text-anchor="middle"');
  s += text(252.5, 236, 19, '버스 →', c.ivory, 'text-anchor="middle"');
  // Opaque waiting-room illustration, placed inside the actual opaque glass panes.
  s += `<rect x="298" y="76" width="214" height="124" fill="${c.sky}"/>
  <rect x="304" y="83" width="202" height="78" fill="${c.cream}"/>
  <path d="M304 161h202v33H304z" fill="${c.sand}"/>
  <rect x="316" y="91" width="92" height="14" fill="${c.teal}"/>`;
  s += text(362, 102, 9, '대합실 · 매표', c.ivory, 'text-anchor="middle"');
  s += `<rect x="421" y="104" width="29" height="60" rx="3" fill="${c.navy}"/>
  <rect x="425" y="110" width="21" height="20" fill="${c.mint}"/>
  <rect x="426" y="138" width="17" height="4" fill="${c.butter}"/>
  <rect x="456" y="104" width="29" height="60" rx="3" fill="${c.teal}"/>
  <rect x="460" y="110" width="21" height="20" fill="${c.sky}"/>
  <rect x="461" y="138" width="17" height="4" fill="${c.butter}"/>
  <rect x="316" y="145" width="91" height="19" rx="3" fill="${c.peach}"/>
  <rect x="315" y="165" width="94" height="7" fill="${c.navy}"/>
  <path d="M326 171v12m70-12v12" stroke="${c.navy}" stroke-width="4"/>
  <path d="M339 145v19m23-19v19m23-19v19" stroke="${c.sand}" stroke-width="2"/>
  <rect x="491" y="149" width="10" height="18" fill="${c.clay}"/>
  <path d="M496 150v-24m0 15-8-9m8 2 7-9" fill="none" stroke="${c.sage}" stroke-width="5"/>
  <path d="M305 84h8v76h-8m185-76h8v76h-8" fill="${c.ivory}"/>
  <path d="M369 78l-48 115h11l48-115zM482 78l-48 115h5l48-115z" fill="${c.white}" opacity=".24"/>
  <rect x="298" y="210" width="126" height="38" rx="3" fill="${c.navy}"/>`;
  s += text(361, 236, 21, '1 출입구', c.ivory, 'text-anchor="middle"');
  s += `<rect x="434" y="210" width="78" height="38" rx="3" fill="${c.teal}"/>`;
  s += text(473, 237, 24, '16-1', c.ivory, 'text-anchor="middle"');
  return s + '</g></svg>';
}

// The kit's roof primitive is a gable; this four-sided hip keeps the original roof form.
function hipRoof(cx, cz, w, d, eave, rise) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const r = (w - d) / 2, a = [cx - r, eave + rise, cz], b = [cx + r, eave + rise, cz];
  const polygons = [
    [[x0, eave, z1], [x1, eave, z1], b, a],
    [[x1, eave, z0], [x0, eave, z0], a, b],
    [[x0, eave, z0], [x0, eave, z1], a],
    [[x1, eave, z1], [x1, eave, z0], b],
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const q of polygons) {
    const u = q[1].map((v, k) => v - q[0][k]), v = q[2].map((v, k) => v - q[0][k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n); n = n.map(v => v / length);
    const start = positions.length / 3;
    for (const p of q) { positions.push(...p); normals.push(...n); uvs.push(p[0] / 2.5, p[2] / 2.5); }
    for (let i = 1; i < q.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  allParts().push({ material: M.roof, positions, normals, uvs, indices,
    box: { min: [x0, eave - 0.02, z0], max: [x1, eave + rise, z1] } });
  for (const z of [z0, z1]) box(M.navy, cx, eave - 0.025, z, w, 0.10, 0.10);
  for (const x of [x0, x1]) box(M.navy, x, eave - 0.025, cz, 0.10, 0.10, d);
  box(M.teal, cx, eave + rise + 0.012, cz, 2 * r, 0.035, 0.12);
  // Widely spaced standing seams are legible from a street, without a busy tiled pattern.
  const pitch = Math.atan2(rise, d / 2) * 180 / Math.PI;
  for (let x = x0 + 0.48; x < x1 - 0.25; x += 0.73) {
    const t = Math.min(1, (w / 2 - Math.abs(x - cx)) / (d / 2));
    const length = Math.hypot(d / 2, rise) * t;
    for (const side of [-1, 1]) {
      const y = eave + rise * t / 2 + 0.012, z = cz + side * d / 2 * (1 - t / 2);
      const seam = box(M.teal, x, y, z, 0.018, 0.014, length);
      transform(seam, { rotX: side * pitch, about: [x, y, z] });
    }
  }
}

function orientedBox(m, x, y, z, w, h, d, facing) {
  const p = box(m, x, y, z, w, h, d);
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  if (angle) transform(p, { rotY: angle, about: [x, y, z] });
  return p;
}
function frameWindow(x, y, z, w, h, facing, room = true) {
  const [nx, nz] = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[facing];
  const at = (u, v, depth) => [x + nz * u + nx * depth, y + v, z - nx * u + nz * depth];
  const block = (m, u, v, depth, bw, bh, bd) => orientedBox(m, ...at(u, v, depth), bw, bh, bd, facing);
  block(M.ivory, 0, 0, 0, w + 0.14, h + 0.14, 0.09);
  decal(M.glass, ...at(0, 0, 0.052), w, h, facing);
  if (room) printed('room', ...at(0, -h * 0.14, 0.055), w - 0.10, h * 0.65, facing);
  for (const u of [-w / 2, w / 2]) block(M.teal, u, 0, 0.07, 0.055, h + 0.05, 0.065);
  for (const v of [-h / 2, h / 2]) block(M.teal, 0, v, 0.07, w + 0.055, 0.055, 0.065);
  block(M.teal, 0, 0, 0.078, 0.035, h, 0.04);
  block(M.sand, 0, -h / 2 - 0.065, 0.08, w + 0.24, 0.10, 0.22);
}

function bench(x, z, w = 1.65) {
  for (let i = 0; i < 4; i++) box(M.wood, x, 0.50, z - 0.18 + i * 0.12, w, 0.065, 0.10, { uv: 1.5 });
  for (const dx of [-w * 0.36, w * 0.36]) {
    for (const dz of [-0.15, 0.17]) box(M.navy, x + dx, 0.245, z + dz, 0.055, 0.49, 0.055);
    box(M.navy, x + dx, 0.72, z - 0.20, 0.055, 0.49, 0.055);
    box(M.navy, x + dx, 0.70, z + 0.015, 0.045, 0.045, 0.42);
  }
  for (const y of [0.76, 0.91]) box(M.wood, x, y, z - 0.20, w, 0.12, 0.055, { uv: 1.5 });
}

function planter(x, z) {
  cylinder(M.clay, x, 0.21, z, 0.23, 0.42, { seg: 8, res: 2 });
  cylinder(M.sand, x, 0.425, z, 0.25, 0.065, { seg: 8, res: 2 });
  cylinder(M.dark, x, 0.46, z, 0.205, 0.015, { seg: 8, res: 2 });
  for (const [dx, dz, h] of [[0, 0, 0.48], [-0.12, 0.03, 0.32], [0.11, -0.05, 0.36]]) {
    box(M.wood, x + dx, 0.47 + h / 3, z + dz, 0.025, h * 0.65, 0.025);
    roundedBox(M.sage, x + dx, 0.48 + h * 0.67, z + dz, 0.25, h, 0.24, 0.10, SOFT);
  }
}

function clock(x, y, z) {
  cylinder(M.navy, x, y, z, 0.285, 0.095, { axis: 'z', seg: 16, res: 2 });
  cylinder(M.ivory, x, y, z + 0.053, 0.249, 0.018, { axis: 'z', seg: 16, res: 2 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const p = box(M.navy, x + Math.sin(a) * 0.208, y + Math.cos(a) * 0.208, z + 0.065, 0.018, 0.038, 0.008);
    transform(p, { rotZ: -i * 30, about: [x + Math.sin(a) * 0.208, y + Math.cos(a) * 0.208, z + 0.065] });
  }
  const h = box(M.navy, x - 0.035, y + 0.055, z + 0.075, 0.022, 0.15, 0.01);
  transform(h, { rotZ: 34, about: [x, y, z + 0.075] });
  const m = box(M.navy, x + 0.066, y + 0.045, z + 0.081, 0.17, 0.018, 0.01);
  transform(m, { rotZ: 24, about: [x, y, z + 0.081] });
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, front = D / 2;
  // entrance.z is an interaction point 0.15 m beyond the physical footprint.
  // The entrance and its threshold are on that same x axis, facing +z.
  const ex = row.entrance?.x ?? 0;
  box(M.sand, 0, 0.09, -0.525, 9.33, 0.18, 5.51, { uv: 1.5 });
  box(M.wall, 0, 1.48, -0.525, 9.18, 2.60, 5.36, { uv: 2, res: 1.2 });
  box(M.brick, 0, 0.40, -0.525, 9.23, 0.44, 5.41, { uv: 1.8 });
  box(M.ivory, 0, 0.65, -0.525, 9.27, 0.065, 5.45);
  // The original's broad, shallow hip and its narrow raised ribbon stay in their original places.
  hipRoof(0, -0.525, 9.68, 5.86, 2.78, 0.45);
  box(M.sage, 0, 2.445, 3.205, W, 0.13, 2.0, { uv: 1.5, res: 1.5 });
  box(M.wood, 0, 2.405, front - 0.065, W, 0.11, 0.105, { uv: 1.5 });
  box(M.ivory, 0, 2.335, front - 0.075, W - 0.08, 0.035, 0.08);
  for (const x of [-4.99, 4.99]) {
    box(M.wood, x, 1.19, front - 0.10, 0.10, 2.38, 0.10, { uv: 1.5 });
    box(M.navy, x, 0.08, front - 0.10, 0.16, 0.16, 0.16);
    box(M.wood, x, 2.29, 3.20, 0.085, 0.11, 1.90, { uv: 1.5 });
  }
  for (const x of [-3.9, -2.6, -1.3, 0, 1.3, 2.6, 3.9])
    box(M.mint, x, 2.516, 3.20, 0.026, 0.012, 1.94);
  const ribbonX = 2.0195, ribbonW = 2.937, ribbonZ = -0.525, ribbonD = 7.36;
  box(M.roof, ribbonX, H - 0.065, ribbonZ, ribbonW, 0.13, ribbonD, { uv: 2.5, res: 1.5 });
  box(M.wood, ribbonX, 3.485, ribbonZ, ribbonW - 0.08, 0.035, ribbonD - 0.05, { uv: 2 });
  for (const x of [0.651, 3.388]) for (const z of [-4.055, 3.055]) {
    box(M.wood, x, 1.75, z, 0.10, 3.50, 0.10, { uv: 1.5 });
    box(M.navy, x, 0.09, z, 0.15, 0.18, 0.15);
  }
  for (const z of [-4.055, 3.055]) box(M.wood, ribbonX, 3.43, z, ribbonW - 0.10, 0.12, 0.10, { uv: 1.5 });
  // Seam ridges stay below H, so the original height is exact.
  for (let i = 0; i < 7; i++) box(M.teal, 0.63 + i * 0.46, H - 0.008, ribbonZ, 0.025, 0.016, ribbonD - 0.04);

  // Four familiar front windows, plus waiting-room glazing on both side walls.
  for (const x of [-3.55, -1.95, 1.95, 3.55]) frameWindow(x, 1.51, 2.18, 1.16, 1.29, '+z');
  for (const z of [-2.13, -0.53, 1.07]) frameWindow(4.61, 1.55, z, 1.14, 1.18, '+x');
  for (const z of [-1.95, 0.1]) frameWindow(-4.61, 1.55, z, 1.38, 1.18, '-x');
  for (const x of [-3.3, -1.55]) frameWindow(x, 1.66, -3.225, 1.25, 1.02, '-z', false);

  // A shallow glazed vestibule brings the usable door forward to the front of the covered apron.
  const doorZ = front - 0.085;
  box(M.wall, ex, 1.24, 3.16, 2.42, 2.28, 1.88, { uv: 1.7 });
  box(M.sand, ex, 0.06, 3.88, 2.52, 0.12, 0.49);
  box(M.sand, ex, 0.03, front - 0.075, 2.64, 0.06, 0.15);
  for (const side of [-1, 1]) frameWindow(ex + side * 1.225, 1.36, 3.17, 1.45, 1.66, side > 0 ? '+x' : '-x');
  box(M.navy, ex, 1.17, doorZ - 0.02, 1.83, 2.14, 0.08);
  decal(M.glass, ex, 1.17, doorZ + 0.025, 1.68, 1.99, '+z');
  for (const x of [ex - 0.875, ex, ex + 0.875]) box(M.ivory, x, 1.17, doorZ + 0.045, 0.055, 2.14, 0.055);
  for (const y of [0.13, 2.21]) box(M.ivory, ex, y, doorZ + 0.045, 1.83, 0.065, 0.055);
  for (const x of [ex - 0.43, ex + 0.43]) {
    box(M.steel, x, 1.02, doorZ + 0.065, 0.53, 0.035, 0.035);
    for (const dx of [-0.23, 0.23]) box(M.steel, x + dx, 1.02, doorZ + 0.045, 0.03, 0.035, 0.055);
  }
  box(M.navy, ex, 2.295, doorZ - 0.02, 1.16, 0.17, 0.08);
  printed('entry', ex, 2.295, doorZ + 0.025, 0.88, 0.15);
  for (const x of [-1.045, 1.045]) {
    box(M.navy, x, 2.0, doorZ + 0.01, 0.15, 0.25, 0.08);
    roundedBox(M.butter, x, 2.0, doorZ + 0.055, 0.11, 0.18, 0.035, 0.015, SOFT);
  }
  printed('number', 1.055, 1.67, doorZ + 0.025, 0.26, 0.125);
  box(M.navy, 0, 0.126, front - 0.21, 1.78, 0.012, 0.22);
  for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) box(M.butter, x, 0.066, front - 0.05, 0.23, 0.012, 0.08);

  // The main nameboard is supported by the original forecourt beam, visible from the street.
  roundedBox(M.ivory, 0, 2.71, front - 0.10, 6.44, 0.64, 0.12, 0.045, SOFT);
  printed('name', 0, 2.71, front - 0.035, 6.28, 0.55);
  for (const x of [-2.7, 2.7]) box(M.navy, x, 2.49, front - 0.125, 0.055, 0.35, 0.055);
  box(M.navy, -4.03, 2.55, front - 0.14, 0.07, 0.37, 0.07);
  clock(-4.03, 2.79, front - 0.14);
  for (const [x, kind] of [[-4.11, 'rail'], [4.11, 'bus']]) {
    for (const dx of [-0.36, 0.36]) box(M.navy, x + dx, 2.33, 3.90, 0.025, 0.15, 0.025);
    roundedBox(M.ivory, x, 2.15, 3.91, 1.08, 0.35, 0.07, 0.025, SOFT);
    printed(kind, x, 2.15, 3.95, 0.97, 0.28);
  }

  // Information boards, proper slatted bench, two sorting bins and planted pots.
  for (const x of [-3.72 - 0.25, -3.72 + 0.25]) box(M.navy, x, 0.79, 3.66, 0.055, 1.58, 0.055);
  roundedBox(M.teal, -3.72, 1.39, 3.69, 0.84, 1.22, 0.10, 0.025, SOFT);
  printed('timetable', -3.72, 1.39, 3.745, 0.74, 1.10);
  bench(2.9, 3.55, 1.60);
  for (const [x, m] of [[4.14, M.teal], [4.58, M.sage]]) {
    roundedBox(m, x, 0.375, 3.65, 0.34, 0.75, 0.34, 0.035, SOFT);
    box(M.ivory, x, 0.77, 3.65, 0.38, 0.07, 0.38);
    box(M.dark, x, 0.68, 3.828, 0.20, 0.09, 0.015);
    box(M.ivory, x, 0.39, 3.829, 0.13, 0.13, 0.012);
  }
  planter(-1.62, 3.72); planter(1.62, 3.72);
  // A compact cycle rack to the left of the covered doorway.
  for (const x of [-2.83, -2.48]) {
    for (const z of [3.40, 3.83]) box(M.steel, x, 0.30, z, 0.04, 0.60, 0.04);
    box(M.steel, x, 0.59, 3.615, 0.04, 0.04, 0.47);
  }

  // Rear passenger information under the raised roof, a service door and grounded HVAC.
  box(M.teal, 0.15, 1.53, -3.27, 1.23, 1.42, 0.10);
  printed('map', 0.15, 1.53, -3.326, 1.10, 1.30, '-z');
  box(M.navy, 3.86, 1.15, -3.24, 1.0, 1.98, 0.08);
  box(M.sage, 3.86, 1.15, -3.29, 0.88, 1.86, 0.035);
  box(M.steel, 3.55, 1.08, -3.326, 0.035, 0.16, 0.035);
  for (let i = 0; i < 5; i++) box(M.navy, 3.86, 0.45 + i * 0.07, -3.315, 0.63, 0.028, 0.02);
  box(M.ivory, -3.32, 0.69, -3.56, 1.12, 0.66, 0.44);
  for (const x of [-3.74, -2.90]) {
    box(M.navy, x, 0.19, -3.55, 0.07, 0.38, 0.34);
    box(M.steel, x, 0.38, -3.55, 0.10, 0.04, 0.52);
  }
  cylinder(M.dark, -3.50, 0.71, -3.79, 0.235, 0.025, { axis: 'z', seg: 12, res: 2 });
  cylinder(M.steel, -3.50, 0.71, -3.809, 0.19, 0.015, { axis: 'z', seg: 12, res: 2 });
  for (let i = 0; i < 5; i++) box(M.navy, -3.50, 0.57 + i * 0.07, -3.822, 0.38, 0.018, 0.014);
  for (let i = 0; i < 6; i++) box(M.steel, -3.00, 0.49 + i * 0.075, -3.79, 0.24, 0.022, 0.015);
  const benchStart = allParts().length;
  bench(-0.95, -3.73, 1.40);
  for (const p of allParts().slice(benchStart)) transform(p, { rotY: 180, about: [-0.95, 0, -3.73] });
  // Drainpipes are tied to gutters, with clamps and a short ground outlet.
  for (const [x, z] of [[-4.65, -3.26], [4.65, 2.18]]) {
    cylinder(M.teal, x, 1.40, z, 0.038, 2.56, { seg: 8, res: 3 });
    box(M.teal, x, 2.72, z, 0.08, 0.12, 0.14);
    for (const y of [0.4, 1.45, 2.45]) box(M.navy, x, y, z, 0.10, 0.035, 0.10);
    box(M.teal, x, 0.13, z + (z > 0 ? 0.08 : -0.08), 0.08, 0.08, 0.19);
  }
  // Modest roof ventilation, firmly intersecting the existing roof surface.
  box(M.steel, -3.45, 3.16, -0.7, 0.43, 0.52, 0.44);
  box(M.navy, -3.45, 3.46, -0.7, 0.61, 0.10, 0.60);
  for (const x of [-3.60, -3.45, -3.30]) box(M.navy, x, 3.27, -0.929, 0.08, 0.19, 0.012);
  cylinder(M.steel, -1.2, 3.22, -2.00, 0.11, 0.42, { seg: 8, res: 2 });
  cylinder(M.navy, -1.2, 3.45, -2.00, 0.19, 0.06, { seg: 8, res: 2 });

  return {
    materials: [
      { name: 'Warm plaster', texture: 0 }, { name: 'Sand brick plinth', texture: 1 },
      { name: 'Muted slate roof', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Oak canopy and seating', texture: 4 }, { name: 'Korean transit signboard', texture: 5 },
      ...['ivory', 'teal', 'sage', 'navy', 'steel', 'charcoal', 'butter', 'clay', 'mint', 'peach', 'sand']
        .map(name => ({ name, color: rgb(P[name]) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128 }),
      await brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream }),
      await metalTexture(P.teal, { size: 128 }),
      await glassTexture({ tint: P.sky, size: 128 }),
      await woodTexture(WOODS.oak, { size: 128, marks: false }),
      await drawing(signDrawing(), 512, 256),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.44 },
  };
}
