// Expanded neighbourhood rail/bus interchange: preserve its broad slate roof,
// sage forecourt canopy and off-centre raised roof ribbon while adding a busy,
// welcoming transfer hall with Korean wayfinding.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, metalTexture, glassTexture,
  woodTexture, drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const M = { wall: 0, brick: 1, roof: 2, glass: 3, wood: 4, print: 5,
  ivory: 6, teal: 7, sage: 8, navy: 9, steel: 10, dark: 11,
  butter: 12, clay: 13, mint: 14, sand: 15, leaves: 16, white: 17 };
const SOFT = { seg: 1, res: 0.55, uv: 1 };
const ATLAS = {
  title: [0, 0, 512, 66], timetable: [0, 76, 130, 172], map: [140, 76, 148, 128],
  room: [298, 76, 214, 124], entry: [298, 210, 126, 38], number: [434, 210, 78, 38],
  rail: [140, 210, 71, 38], bus: [217, 210, 71, 38],
};

function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, rw, rh] = ATLAS[key];
  p.uvs = p.uvs.map((a, i) => i % 2 ? (v + a * rh) / 256 : (u + a * rw) / 512);
  return p;
}

function signAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const t = (x, y, size, text, fill = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${text}</text>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/><g font-family="WenQuanYi Zen Hei, sans-serif">
    <rect width="512" height="66" rx="6" fill="${c.teal}"/><rect x="5" y="5" width="502" height="56" rx="4" fill="none" stroke="${c.ivory}" stroke-width="2"/>
    <g fill="none" stroke="${c.ivory}" stroke-width="2.5"><rect x="16" y="17" width="24" height="29" rx="5"/><path d="M20 22h16v12H20z M20 40h3m10 0h3m-11 8-4 5m16-5 4 5"/>
    <rect x="48" y="20" width="28" height="25" rx="4"/><path d="M52 24h20v11H52z M54 40h3m10 0h3"/></g>
    ${t(291, 43, 30, '철도·버스 복합환승센터', c.ivory, 'text-anchor="middle" textLength="407" lengthAdjust="spacingAndGlyphs"')}
    <rect x="0" y="76" width="130" height="172" rx="4" fill="${c.navy}"/>${t(65, 97, 16, '출발 안내', c.ivory, 'text-anchor="middle"')}
    ${t(10, 115, 9, '철도 · 시내버스', c.mint)}`;
  for (const [i, line] of ['01 동네순환 3분', '12 중앙역행 7분', '26 시장방면 12분', '철도 10:20 출발'].entries()) {
    const y = 126 + i * 27;
    s += `<rect x="7" y="${y - 2}" width="116" height="23" rx="2" fill="${i % 2 ? c.teal : c.charcoal}"/>`;
    s += t(12, y + 13, 10, line, c.ivory);
  }
  s += `${t(65, 242, 8, '안전하게 환승하세요', c.butter, 'text-anchor="middle"')}
    <rect x="140" y="76" width="148" height="128" rx="4" fill="${c.cream}"/><rect x="140" y="76" width="148" height="28" fill="${c.teal}"/>
    ${t(214, 96, 16, '환승 안내', c.ivory, 'text-anchor="middle"')}
    <path d="M155 145H272 M180 115v78 M152 187h113" fill="none" stroke="${c.sand}" stroke-width="8"/>
    <path d="M153 137h42l32 32h45 M166 191v-13l30-41v-23" fill="none" stroke="${c.navy}" stroke-width="5"/>
    <path d="M153 148h43l31 32h45" fill="none" stroke="${c.teal}" stroke-width="4"/>`;
  for (const [x, y] of [[159, 137], [196, 137], [228, 169], [267, 169], [166, 187]])
    s += `<circle cx="${x}" cy="${y}" r="5" fill="${c.ivory}" stroke="${c.navy}" stroke-width="2"/>`;
  s += `${t(153, 125, 10, '철도')}${t(228, 156, 10, '버스')}${t(187, 199, 10, '현위치', c.teal)}
    <rect x="140" y="210" width="71" height="38" rx="3" fill="${c.navy}"/><rect x="217" y="210" width="71" height="38" rx="3" fill="${c.teal}"/>
    ${t(175.5, 236, 19, '← 철도', c.ivory, 'text-anchor="middle"')}${t(252.5, 236, 19, '버스 →', c.ivory, 'text-anchor="middle"')}
    <rect x="298" y="76" width="214" height="124" fill="${c.sky}"/><rect x="304" y="83" width="202" height="78" fill="${c.cream}"/>
    <path d="M304 161h202v33H304z" fill="${c.sand}"/><rect x="316" y="91" width="92" height="14" fill="${c.teal}"/>
    ${t(362, 102, 9, '대합실 · 매표', c.ivory, 'text-anchor="middle"')}
    <rect x="421" y="104" width="29" height="60" rx="3" fill="${c.navy}"/><rect x="425" y="110" width="21" height="20" fill="${c.mint}"/>
    <rect x="426" y="138" width="17" height="4" fill="${c.butter}"/><rect x="456" y="104" width="29" height="60" rx="3" fill="${c.teal}"/>
    <rect x="460" y="110" width="21" height="20" fill="${c.sky}"/><rect x="461" y="138" width="17" height="4" fill="${c.butter}"/>
    <rect x="316" y="145" width="91" height="19" rx="3" fill="${c.peach}"/><rect x="315" y="165" width="94" height="7" fill="${c.navy}"/>
    <path d="M326 171v12m70-12v12m-57-38v19m23-19v19m23-19v19" stroke="${c.navy}" stroke-width="3"/>
    <rect x="298" y="210" width="126" height="38" rx="3" fill="${c.navy}"/>${t(361, 236, 21, '1 출입구', c.ivory, 'text-anchor="middle"')}
    <rect x="434" y="210" width="78" height="38" rx="3" fill="${c.teal}"/>${t(473, 237, 24, '16-1', c.ivory, 'text-anchor="middle"')}
    </g></svg>`;
  return drawing(s, 512, 256);
}

function hipRoof(cx, cz, w, d, eave, rise) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const r = (w - d) / 2, a = [cx - r, eave + rise, cz], b = [cx + r, eave + rise, cz];
  const faces = [
    [[x0, eave, z1], [x1, eave, z1], b, a],
    [[x1, eave, z0], [x0, eave, z0], a, b],
    [[x0, eave, z0], [x0, eave, z1], a],
    [[x1, eave, z1], [x1, eave, z0], b],
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const q of faces) {
    const u = q[1].map((v, k) => v - q[0][k]), v = q[2].map((v, k) => v - q[0][k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n); n = n.map(v => v / length);
    const start = positions.length / 3;
    for (const p of q) { positions.push(...p); normals.push(...n); uvs.push(p[0] / 2.5, p[2] / 2.5); }
    for (let i = 1; i < q.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  allParts().push({ material: M.roof, positions, normals, uvs, indices,
    box: { min: [x0, eave - 0.02, z0], max: [x1, eave + rise, z1] } });
  for (const z of [z0 + 0.0375, z1 - 0.0375]) box(M.navy, cx, eave - 0.035, z, w, 0.10, 0.075);
  for (const x of [x0 + 0.0375, x1 - 0.0375]) box(M.navy, x, eave - 0.035, cz, 0.075, 0.10, d - 0.08);
  box(M.teal, cx, eave + rise + 0.012, cz, 2 * r, 0.035, 0.13);
  // Restrained standing seams show the shallow hip roof from a street view.
  const pitch = Math.atan2(rise, d / 2) * 180 / Math.PI;
  for (let x = x0 + 0.70; x < x1 - 0.45; x += 1.36) {
    const f = Math.min(1, (w / 2 - Math.abs(x - cx)) / (d / 2));
    const length = Math.max(0.2, Math.hypot(d / 2, rise) * f - 0.055);
    for (const side of [-1, 1]) {
      const y = eave + rise * f / 2 + 0.014, z = cz + side * d / 2 * (1 - f / 2);
      const seam = box(M.navy, x, y, z, 0.018, 0.014, length);
      transform(seam, { rotX: side * pitch, about: [x, y, z] });
    }
  }
}

function orientedBox(m, x, y, z, w, h, d, facing) {
  const p = box(m, x, y, z, w, h, d), angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  if (angle) transform(p, { rotY: angle, about: [x, y, z] });
  return p;
}

function frameWindow(x, y, z, w, h, facing, room = true) {
  const [nx, nz] = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[facing];
  const at = (u, v, depth) => [x + nz * u + nx * depth, y + v, z - nx * u + nz * depth];
  const block = (m, u, v, depth, bw, bh, bd) => orientedBox(m, ...at(u, v, depth), bw, bh, bd, facing);
  block(M.ivory, 0, 0, 0, w + 0.14, h + 0.14, 0.09);
  decal(M.glass, ...at(0, 0, 0.052), w, h, facing);
  if (room) print('room', ...at(0, -h * 0.14, 0.058), w - 0.10, h * 0.65, facing);
  for (const u of [-w / 2, w / 2]) block(M.teal, u, 0, 0.07, 0.055, h + 0.05, 0.065);
  for (const v of [-h / 2, h / 2]) block(M.teal, 0, v, 0.07, w + 0.055, 0.055, 0.065);
  block(M.teal, 0, 0, 0.078, 0.035, h, 0.04);
  block(M.sand, 0, -h / 2 - 0.065, 0.08, w + 0.24, 0.10, 0.22);
}

function bench(x, z, width = 1.6) {
  for (let i = 0; i < 4; i++) box(M.wood, x, 0.50, z - 0.18 + i * 0.12, width, 0.065, 0.10, { uv: 1.5 });
  for (const dx of [-width * 0.36, width * 0.36]) {
    for (const dz of [-0.15, 0.17]) box(M.navy, x + dx, 0.245, z + dz, 0.055, 0.49, 0.055);
    box(M.navy, x + dx, 0.72, z - 0.20, 0.055, 0.49, 0.055);
    box(M.navy, x + dx, 0.70, z + 0.015, 0.045, 0.045, 0.42);
  }
  for (const y of [0.76, 0.91]) box(M.wood, x, y, z - 0.20, width, 0.12, 0.055, { uv: 1.5 });
}

function planter(x, z) {
  cylinder(M.clay, x, 0.21, z, 0.22, 0.42, { seg: 8, res: 2 });
  cylinder(M.sand, x, 0.425, z, 0.24, 0.065, { seg: 8, res: 2 });
  cylinder(M.dark, x, 0.46, z, 0.195, 0.015, { seg: 8, res: 2 });
  for (const [dx, dz, h] of [[0, 0, 0.46], [-0.12, 0.03, 0.32], [0.11, -0.05, 0.36]]) {
    box(M.wood, x + dx, 0.47 + h / 3, z + dz, 0.025, h * 0.65, 0.025);
    roundedBox(M.leaves, x + dx, 0.48 + h * 0.67, z + dz, 0.25, h, 0.24, 0.10, SOFT);
  }
}

function clock(x, y, z) {
  cylinder(M.navy, x, y, z, 0.26, 0.09, { axis: 'z', seg: 12, res: 2 });
  cylinder(M.ivory, x, y, z + 0.05, 0.225, 0.018, { axis: 'z', seg: 12, res: 2 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, p = box(M.navy, x + Math.sin(a) * 0.188, y + Math.cos(a) * 0.188, z + 0.062, 0.016, 0.034, 0.008);
    transform(p, { rotZ: -i * 30, about: [x + Math.sin(a) * 0.188, y + Math.cos(a) * 0.188, z + 0.062] });
  }
  const hand = box(M.navy, x - 0.03, y + 0.05, z + 0.072, 0.02, 0.13, 0.01);
  transform(hand, { rotZ: 32, about: [x, y, z + 0.072] });
  box(M.navy, x + 0.052, y + 0.035, z + 0.076, 0.13, 0.016, 0.01);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, front = D / 2, ex = row.entrance?.x ?? 0;
  const materials = [
    { name: 'Warm ivory plaster', texture: 0 }, { name: 'Sand brick base', texture: 1 },
    { name: 'Slate-blue standing-seam roof', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Oak canopy and benches', texture: 4 }, { name: 'Korean interchange wayfinding', texture: 5 },
    ...['ivory', 'teal', 'sage', 'navy', 'steel', 'charcoal', 'butter', 'clay', 'mint', 'sand', 'sage', 'white']
      .map((name, i) => ({ name, color: rgb([P.ivory, P.teal, P.sage, P.navy, P.steel, P.charcoal, P.butter, P.clay, P.mint, P.sand, P.sage, P.white][i]) })),
  ];
  const textures = [
    await plasterTexture(P.cream, { size: 128, seed: 251 }),
    await brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream, seed: 253 }),
    await metalTexture(P.navy, { size: 128, seed: 257 }),
    await glassTexture({ tint: P.sky, size: 128, seed: 259 }),
    await woodTexture(WOODS.oak, { size: 128, seed: 263, marks: false }),
    await signAtlas(),
  ];

  // Low, broad single-storey hall and its full-width hipped roof keep the original
  // interchange massing. The oversized front eave reads as a sheltered bus concourse.
  box(M.sand, 0, 0.10, 0, W - 0.10, 0.20, D - 0.10, { uv: 1.5 });
  box(M.wall, 0, 1.47, -0.10, W - 0.42, 2.54, D - 0.46, { uv: 2, res: 1.25 });
  box(M.brick, 0, 0.40, -0.10, W - 0.38, 0.44, D - 0.42, { uv: 1.8 });
  box(M.ivory, 0, 0.65, -0.10, W - 0.34, 0.065, D - 0.40);
  for (const x of [-(W / 2 - 0.62), W / 2 - 0.62]) box(M.ivory, x, 1.52, -0.10, 0.12, 2.04, D - 0.72);
  hipRoof(0, 0, W, D, 2.93, H - 3.51);

  // Broad sage front canopy and its slim timber supports, tucked inside the original roof edge.
  box(M.sage, 0, 2.82, front - 0.89, W - 0.28, 0.14, 1.72, { uv: 1.5, res: 1.4 });
  box(M.wood, 0, 2.73, front - 0.10, W - 0.34, 0.10, 0.10, { uv: 1.5 });
  box(M.ivory, 0, 2.67, front - 0.10, W - 0.38, 0.035, 0.075);
  for (const x of [-W / 2 + 0.40, W / 2 - 0.40]) {
    box(M.wood, x, 1.34, front - 0.40, 0.10, 2.68, 0.10, { uv: 1.5 });
    box(M.navy, x, 0.08, front - 0.40, 0.16, 0.16, 0.16);
    box(M.wood, x, 2.71, front - 0.90, 0.085, 0.11, 1.62);
  }
  for (let i = 0; i < 9; i++) box(M.mint, -4.35 + i * 1.09, 2.899, front - 0.89, 0.024, 0.012, 1.64);

  // Signature raised off-centre roof ribbon and its expanded four-post concourse frame.
  const ribbonX = 1.70, ribbonW = 2.98, ribbonD = D - 0.32;
  box(M.roof, ribbonX, H - 0.065, 0, ribbonW, 0.13, ribbonD, { uv: 2.5, res: 1.5 });
  box(M.wood, ribbonX, H - 0.142, 0, ribbonW - 0.08, 0.035, ribbonD - 0.06, { uv: 2 });
  for (const x of [ribbonX - ribbonW / 2 + 0.09, ribbonX + ribbonW / 2 - 0.09]) {
    for (const z of [-ribbonD / 2 + 0.11, ribbonD / 2 - 0.11]) {
      box(M.wood, x, (H - 0.20) / 2, z, 0.10, H - 0.20, 0.10, { uv: 1.5 });
      box(M.navy, x, 0.09, z, 0.15, 0.18, 0.15);
    }
  }
  for (const z of [-ribbonD / 2 + 0.10, ribbonD / 2 - 0.10]) box(M.wood, ribbonX, H - 0.22, z, ribbonW - 0.08, 0.12, 0.10);
  for (let i = 0; i < 6; i++) box(M.teal, 0.50 + i * 0.47, H - 0.008, 0, 0.024, 0.016, ribbonD - 0.12);

  // Bright main entrance sits at the catalog x coordinate; the threshold leads to the +z approach.
  const doorZ = 3.78;
  box(M.navy, ex, 1.20, doorZ, 1.90, 2.15, 0.11);
  box(M.teal, ex, 1.20, doorZ + 0.055, 1.78, 2.02, 0.045);
  decal(M.glass, ex, 1.31, doorZ + 0.085, 1.70, 1.72, '+z');
  print('room', ex, 1.27, doorZ + 0.091, 1.60, 1.08, '+z');
  for (const x of [ex - 0.88, ex, ex + 0.88]) box(M.ivory, x, 1.20, doorZ + 0.10, 0.055, 2.14, 0.055);
  for (const y of [0.14, 2.26]) box(M.ivory, ex, y, doorZ + 0.10, 1.90, 0.065, 0.055);
  for (const x of [ex - 0.43, ex + 0.43]) {
    box(M.steel, x, 1.02, doorZ + 0.125, 0.48, 0.035, 0.035);
    for (const dx of [-0.21, 0.21]) box(M.steel, x + dx, 1.02, doorZ + 0.105, 0.025, 0.035, 0.055);
  }
  box(M.navy, ex, 2.34, doorZ, 1.28, 0.17, 0.11);
  print('entry', ex, 2.34, doorZ + 0.06, 1.02, 0.15);
  box(M.sand, ex, 0.08, 3.91, 2.12, 0.16, 0.28);
  box(M.ivory, ex, 0.18, 3.92, 1.90, 0.08, 0.22);
  box(M.navy, ex, 0.025, 3.92, 0.98, 0.025, 0.20);
  for (const x of [ex - 0.40, ex - 0.20, ex, ex + 0.20, ex + 0.40]) box(M.steel, x, 0.04, 3.92, 0.024, 0.008, 0.14);
  box(M.ivory, ex - 1.10, 2.02, doorZ + 0.12, 0.13, 0.22, 0.07);
  roundedBox(M.butter, ex - 1.10, 2.02, doorZ + 0.16, 0.085, 0.15, 0.028, 0.012, SOFT);
  print('number', ex + 1.08, 1.70, doorZ + 0.085, 0.30, 0.15);

  // Bold station name, platform clock and rail/bus direction signs under the eave.
  roundedBox(M.ivory, 0, 2.47, front - 0.07, 6.48, 0.46, 0.12, 0.035, SOFT);
  print('title', 0, 2.47, front - 0.002, 6.32, 0.38);
  for (const x of [-2.75, 2.75]) box(M.navy, x, 2.40, front - 0.09, 0.055, 0.37, 0.055);
  box(M.navy, -4.36, 2.20, front - 0.12, 0.07, 0.42, 0.07);
  clock(-4.36, 2.49, front - 0.12);
  for (const [x, key] of [[-4.14, 'rail'], [4.14, 'bus']]) {
    for (const dx of [-0.34, 0.34]) box(M.navy, x + dx, 2.21, front - 0.20, 0.025, 0.15, 0.025);
    roundedBox(M.ivory, x, 2.04, front - 0.20, 1.05, 0.34, 0.07, 0.025, SOFT);
    print(key, x, 2.04, front - 0.16, 0.95, 0.27);
  }

  // Passenger windows in the main hall, with frames, sills and printed waiting-room scenes behind opaque glass.
  for (const x of [-3.47, 3.47]) frameWindow(x, 1.48, 3.69, 1.48, 1.18, '+z');
  for (const z of [-2.20, -0.45, 1.30]) frameWindow(5.27, 1.55, z, 1.28, 1.16, '+x');
  for (const z of [-1.80, 0.30]) frameWindow(-5.27, 1.54, z, 1.40, 1.14, '-x');
  for (const x of [-3.35, -1.50, 1.48]) frameWindow(x, 1.57, -3.86, 1.42, 1.08, '-z');

  // Expanded side-concourse information board, platform map, waiting bench and service door at the rear.
  box(M.teal, 0.05, 1.56, -3.94, 1.30, 1.44, 0.10);
  print('map', 0.05, 1.56, -4.00, 1.16, 1.28, '-z');
  box(M.navy, 3.86, 1.14, -3.94, 1.0, 1.96, 0.10);
  box(M.sage, 3.86, 1.14, -4.00, 0.88, 1.84, 0.035);
  box(M.steel, 3.55, 1.08, -4.025, 0.035, 0.16, 0.025);
  for (let i = 0; i < 5; i++) box(M.navy, 3.86, 0.45 + i * 0.07, -4.024, 0.63, 0.028, 0.018);
  bench(-0.95, -3.68, 1.42);

  // Timetable pylon and covered seating on the front forecourt; recycling and plants soften the long facade.
  for (const x of [-3.98, -3.48]) box(M.navy, x, 0.81, 3.54, 0.055, 1.62, 0.055);
  roundedBox(M.teal, -3.73, 1.40, 3.57, 0.88, 1.18, 0.10, 0.025, SOFT);
  print('timetable', -3.73, 1.40, 3.625, 0.78, 1.06);
  bench(2.90, 3.48, 1.55);
  for (const [x, m] of [[4.20, M.teal], [4.62, M.sage]]) {
    roundedBox(m, x, 0.37, 3.56, 0.34, 0.72, 0.34, 0.035, SOFT);
    box(M.ivory, x, 0.75, 3.56, 0.38, 0.07, 0.38);
    box(M.dark, x, 0.66, 3.735, 0.20, 0.09, 0.015);
    box(M.ivory, x, 0.39, 3.737, 0.13, 0.13, 0.012);
  }
  planter(-1.85, 3.57); planter(1.78, 3.57);
  // A simple steel cycle rack is set left of the approach, away from the door swing.
  for (const x of [-2.92, -2.55]) {
    for (const z of [3.24, 3.67]) box(M.steel, x, 0.30, z, 0.04, 0.60, 0.04);
    box(M.steel, x, 0.59, 3.455, 0.04, 0.04, 0.47);
  }

  // Drainpipes follow the roof edge down to the paving; small wall brackets and ground outlets anchor them.
  for (const [x, z] of [[-5.19, -3.34], [5.19, 2.18]]) {
    cylinder(M.teal, x, 1.42, z, 0.038, 2.58, { seg: 8, res: 3 });
    box(M.teal, x, 2.76, z, 0.08, 0.12, 0.14);
    for (const y of [0.40, 1.45, 2.44]) box(M.navy, x, y, z, 0.10, 0.035, 0.10);
    box(M.teal, x, 0.14, z + (z > 0 ? 0.08 : -0.08), 0.08, 0.08, 0.18);
  }

  // Grounded wall condenser and a low roof ventilator, placed under the raised ribbon's skyline.
  for (const z of [-2.18, -1.62]) {
    box(M.steel, 4.98, 0.57, z, 0.055, 0.055, 0.42);
    box(M.steel, 4.98, 0.77, z, 0.055, 0.34, 0.055);
  }
  roundedBox(M.ivory, 5.15, 1.08, -1.90, 0.42, 0.62, 0.78, 0.04, SOFT);
  cylinder(M.navy, 5.37, 1.08, -1.90, 0.21, 0.026, { axis: 'x', seg: 10, res: 1 });
  cylinder(M.steel, 5.39, 1.08, -1.90, 0.06, 0.03, { axis: 'x', seg: 8, res: 1 });
  for (const z of [-2.03, -1.90, -1.77]) box(M.steel, 5.40, 1.08, z, 0.018, 0.38, 0.02);
  box(M.steel, -4.05, 3.15, -0.92, 0.42, 0.34, 0.44);
  box(M.navy, -4.05, 3.34, -0.92, 0.58, 0.08, 0.58);
  for (const x of [-4.20, -4.05, -3.90]) box(M.navy, x, 3.20, -1.15, 0.07, 0.16, 0.018);

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.44 } };
}
