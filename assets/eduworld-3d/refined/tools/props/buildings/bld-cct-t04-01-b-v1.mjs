import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, metalTexture, glassTexture,
  woodTexture, drawing,
} from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const M = { wall: 0, brick: 1, roof: 2, glass: 3, wood: 4, print: 5,
  ivory: 6, teal: 7, sage: 8, navy: 9, steel: 10, dark: 11,
  butter: 12, clay: 13, mint: 14, sand: 15 };
const SOFT = { seg: 1, res: 0.6, uv: 1 };
const RECT = {
  name: [0, 0, 512, 76], timetable: [0, 84, 146, 164],
  map: [154, 84, 152, 164], room: [314, 84, 198, 164],
};

function printed(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, rw, rh] = RECT[rect];
  p.uvs = p.uvs.map((a, i) => i % 2 ? (v + a * rh) / 256 : (u + a * rw) / 512);
  return p;
}

function signDrawing() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const txt = (x, y, size, s, fill = c.navy, more = '') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${s}</text>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">
    <rect width="512" height="76" rx="8" fill="${c.teal}"/>
    <rect x="5" y="5" width="502" height="66" rx="5" fill="none" stroke="${c.ivory}" stroke-width="2"/>
    <circle cx="42" cy="38" r="23" fill="${c.ivory}"/><circle cx="42" cy="38" r="17" fill="${c.teal}"/>
    <path d="M33 45V30h18v15M36 45h12M37 30v8m10-8v8" fill="none" stroke="${c.ivory}" stroke-width="3"/>
    ${txt(278, 48, 40, '솔빛역', c.ivory, 'text-anchor="middle" textLength="244" lengthAdjust="spacingAndGlyphs"')}
    ${txt(457, 32, 14, '지상역', c.ivory, 'text-anchor="middle"')}
    ${txt(457, 52, 13, '1번 출입구', c.ivory, 'text-anchor="middle"')}
    <rect x="0" y="84" width="146" height="164" rx="4" fill="${c.navy}"/>
    <rect x="0" y="84" width="146" height="29" fill="${c.teal}"/>
    ${txt(73, 105, 15, '열차 도착 안내', c.ivory, 'text-anchor="middle"')}
    ${['시청 방면   3분', '중앙시장   7분', '한강공원  12분', '평일 운행 중'].map((t, i) => `<rect x="7" y="${120 + i * 28}" width="132" height="23" rx="3" fill="${i % 2 ? c.teal : c.charcoal}"/>${txt(13, 137 + i * 28, 11, t, c.ivory)}`).join('')}
    <rect x="154" y="84" width="152" height="164" rx="4" fill="${c.cream}"/>
    <rect x="154" y="84" width="152" height="29" fill="${c.sage}"/>
    ${txt(230, 105, 15, '노선 안내', c.navy, 'text-anchor="middle"')}
    <path d="M174 139h111M186 124v104M174 219h111" fill="none" stroke="${c.sand}" stroke-width="8"/>
    <path d="M174 139h50l28 31h32M186 220v-25l36-42v-29" fill="none" stroke="${c.teal}" stroke-width="5"/>
    ${[[174,139],[224,139],[252,170],[284,170],[186,219],[222,153]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c.ivory}" stroke="${c.navy}" stroke-width="2"/>`).join('')}
    ${txt(182, 132, 9, '솔빛')}${txt(252, 163, 9, '시장')}${txt(194, 212, 9, '공원')}
    <rect x="314" y="84" width="198" height="164" fill="${c.sky}"/>
    <rect x="320" y="91" width="186" height="94" fill="${c.cream}"/>
    <path d="M320 164h186v21H320z" fill="${c.sand}"/>
    <rect x="329" y="101" width="86" height="14" fill="${c.teal}"/>
    ${txt(372, 112, 9, '대합실 · 개찰구', c.ivory, 'text-anchor="middle"')}
    <rect x="428" y="116" width="28" height="49" rx="3" fill="${c.navy}"/>
    <rect x="432" y="121" width="20" height="19" fill="${c.mint}"/><rect x="432" y="146" width="20" height="4" fill="${c.butter}"/>
    <rect x="464" y="116" width="28" height="49" rx="3" fill="${c.teal}"/>
    <rect x="468" y="121" width="20" height="19" fill="${c.sky}"/><rect x="468" y="146" width="20" height="4" fill="${c.butter}"/>
    <rect x="330" y="145" width="82" height="18" rx="4" fill="${c.peach}"/>
    <rect x="328" y="166" width="86" height="5" fill="${c.navy}"/>
    <path d="M340 170v10m60-10v10" stroke="${c.navy}" stroke-width="3"/>
    <rect x="432" y="201" width="78" height="39" rx="4" fill="${c.navy}"/>
    ${txt(471, 228, 22, '1', c.ivory, 'text-anchor="middle"')}
    <path d="M420 91l-45 89h7l44-89m65 0-40 89h5l43-89" fill="${c.white}" opacity=".24"/>
    </g></svg>`;
  return s;
}

function roofFace(points, material) {
  const u = points[1].map((v, k) => v - points[0][k]);
  const v = points[2].map((v, k) => v - points[0][k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n); n = n.map(v => v / len);
  const positions = [], normals = [], uvs = [], indices = [];
  for (const p of points) { positions.push(...p); normals.push(...n); uvs.push(p[0] / 2, p[2] / 2); }
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } });
}

function hipRoof(cx, cz, w, d, eave, rise, material = M.roof) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const r = Math.max(0, (w - d) / 2), ridgeL = cx - r, ridgeR = cx + r, peak = eave + rise;
  roofFace([[x0,eave,z1],[x1,eave,z1],[ridgeR,peak,cz],[ridgeL,peak,cz]], material);
  roofFace([[x1,eave,z0],[x0,eave,z0],[ridgeL,peak,cz],[ridgeR,peak,cz]], material);
  roofFace([[x0,eave,z0],[x0,eave,z1],[ridgeL,peak,cz]], material);
  roofFace([[x1,eave,z1],[x1,eave,z0],[ridgeR,peak,cz]], material);
  for (const z of [z0, z1]) box(M.navy, cx, eave - 0.035, z, w, 0.10, 0.09);
  for (const x of [x0, x1]) box(M.navy, x, eave - 0.035, cz, 0.09, 0.10, d);
  box(M.dark, cx, peak + 0.012, cz, Math.max(0.05, 2 * r), 0.035, 0.12);
  if (w > d + 0.8) {
    const pitch = Math.atan2(rise, d / 2) * 180 / Math.PI;
    for (let x = x0 + 0.55; x < x1 - 0.35; x += 0.9) {
      const t = Math.min(1, (w / 2 - Math.abs(x - cx)) / (d / 2));
      const length = Math.hypot(d / 2, rise) * t;
      for (const side of [-1, 1]) {
        const y = eave + rise * t / 2 + 0.012, z = cz + side * d / 2 * (1 - t / 2);
        const seam = box(M.dark, x, y, z, 0.018, 0.014, length);
        transform(seam, { rotX: side * pitch, about: [x, y, z] });
      }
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
  block(M.ivory, 0, 0, 0, w + 0.12, h + 0.12, 0.10);
  decal(M.glass, ...at(0, 0, 0.058), w - 0.02, h - 0.02, facing);
  if (room) printed('room', ...at(0, -h * 0.11, 0.063), w - 0.09, h * 0.76, facing);
  for (const u of [-w / 2, w / 2]) block(M.teal, u, 0, 0.074, 0.055, h + 0.04, 0.05);
  for (const v of [-h / 2, h / 2]) block(M.teal, 0, v, 0.074, w + 0.04, 0.055, 0.05);
  block(M.teal, 0, 0, 0.078, 0.035, h, 0.035);
  block(M.sand, 0, -h / 2 - 0.075, 0.078, w + 0.20, 0.11, 0.22);
}

function bench(x, z, w = 1.55) {
  for (let i = 0; i < 4; i++) box(M.wood, x, 0.49, z - 0.18 + i * 0.12, w, 0.065, 0.09, { uv: 1.5 });
  for (const dx of [-w * 0.36, w * 0.36]) {
    for (const dz of [-0.15, 0.17]) box(M.navy, x + dx, 0.25, z + dz, 0.055, 0.50, 0.055);
    box(M.navy, x + dx, 0.70, z - 0.19, 0.045, 0.44, 0.045);
    box(M.navy, x + dx, 0.70, z + 0.01, 0.045, 0.04, 0.40);
  }
  for (const y of [0.77, 0.91]) box(M.wood, x, y, z - 0.19, w, 0.10, 0.055, { uv: 1.5 });
}

function planter(x, z) {
  cylinder(M.clay, x, 0.20, z, 0.22, 0.40, { seg: 8, res: 2 });
  cylinder(M.sand, x, 0.415, z, 0.24, 0.06, { seg: 8, res: 2 });
  cylinder(M.dark, x, 0.45, z, 0.19, 0.014, { seg: 8, res: 2 });
  for (const [dx, dz, h] of [[0,0,0.48],[-0.12,0.025,0.34],[0.12,-0.04,0.38]]) {
    box(M.wood, x + dx, 0.48 + h * 0.28, z + dz, 0.025, h * 0.56, 0.025);
    roundedBox(M.sage, x + dx, 0.48 + h * 0.66, z + dz, 0.24, h * 0.62, 0.23, 0.045, SOFT);
  }
}

function clock(x, y, z, facing = '+z') {
  const sign = facing === '+z' ? 1 : -1, faceZ = z + sign * 0.586;
  cylinder(M.navy, x, y, z + sign * 0.54, 0.29, 0.09, { axis: 'z', seg: 16, res: 2 });
  cylinder(M.ivory, x, y, faceZ, 0.255, 0.018, { axis: 'z', seg: 16, res: 2 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const p = box(M.navy, x + Math.sin(a) * 0.21, y + Math.cos(a) * 0.21, faceZ + sign * 0.014, 0.018, 0.038, 0.01);
    transform(p, { rotZ: -i * 30, about: [x + Math.sin(a) * 0.21, y + Math.cos(a) * 0.21, faceZ + sign * 0.014] });
  }
  const h = box(M.navy, x - 0.03, y + 0.055, faceZ + sign * 0.025, 0.022, 0.14, 0.01);
  transform(h, { rotZ: 30, about: [x, y, faceZ + sign * 0.025] });
  const m = box(M.navy, x + 0.06, y + 0.045, faceZ + sign * 0.027, 0.16, 0.018, 0.01);
  transform(m, { rotZ: 22, about: [x, y, faceZ + sign * 0.027] });
}

function clockTurret(x, z, facing) {
  // The compact cream cupola and slate cap echo the two clock towers in the original station.
  box(M.sand, x, 4.28, z, 1.06, 1.62, 1.06, { uv: 1.4 });
  box(M.ivory, x, 3.52, z, 1.16, 0.12, 1.16);
  clock(x, 4.38, z, facing);
  hipRoof(x, z, 1.42, 1.34, 5.09, 0.8305);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, ex = row.entrance?.x ?? 0;
  const front = D / 2;
  // A low plinth, warm masonry base and long cream hall keep the original station's broad massing.
  box(M.sand, 0, 0.08, 0, W, 0.16, D, { uv: 1.5 });
  box(M.brick, 0, 0.40, -0.62, W - 0.38, 0.46, 5.72, { uv: 1.8 });
  box(M.wall, 0, 1.57, -0.62, W - 0.46, 2.30, 5.66, { uv: 2.3, res: 1.25 });
  box(M.ivory, 0, 0.68, -0.62, W - 0.40, 0.07, 5.74);

  // Low, wide hipped roof and full-width sage entrance canopy.
  hipRoof(0, -0.43, W - 0.24, 6.72, 3.02, 0.50);
  box(M.sage, 0, 2.91, 3.10, W - 0.12, 0.16, 1.50, { uv: 1.5 });
  box(M.wood, 0, 2.77, front - 0.12, W - 0.17, 0.12, 0.13, { uv: 1.5 });
  box(M.ivory, 0, 2.69, front - 0.17, W - 0.27, 0.035, 0.09);
  for (const x of [-5.04, 5.04]) {
    box(M.wood, x, 1.38, 3.29, 0.12, 2.62, 0.12, { uv: 1.5 });
    box(M.navy, x, 0.12, 3.29, 0.18, 0.20, 0.18);
    box(M.wood, x, 2.78, 3.06, 0.10, 0.12, 1.44, { uv: 1.5 });
  }
  for (const x of [-4.5, -3.0, -1.5, 1.5, 3.0, 4.5]) box(M.mint, x, 2.999, 3.10, 0.025, 0.012, 1.43);

  // Paired roof cupolas, one facing the street and its companion facing the rear platform.
  clockTurret(-4.08, 0.40, '+z');
  clockTurret(4.08, -0.58, '-z');

  // Deeply framed public-facing windows with an opaque glimpse of a warm, lit waiting room.
  for (const x of [-4.18, -2.45, 2.55, 4.25]) frameWindow(x, 1.54, 2.218, 1.22, 1.30, '+z');
  for (const z of [-2.55, -0.88, 0.78]) frameWindow(5.04, 1.56, z, 1.25, 1.24, '+x');
  for (const z of [-2.70, -0.82, 1.05]) frameWindow(-5.04, 1.56, z, 1.22, 1.24, '-x');
  for (const x of [-3.50, -1.85, 1.90, 3.52]) frameWindow(x, 1.48, -3.46, 1.26, 1.16, '-z');

  // A shallow glass vestibule places the doors on the catalog entrance axis at the front.
  box(M.wall, ex, 1.27, 3.02, 2.38, 2.20, 1.48, { uv: 1.5 });
  box(M.sand, ex, 0.18, 3.50, 2.52, 0.12, 0.62);
  box(M.sand, ex, 0.105, 3.72, 2.66, 0.07, 0.24);
  for (const side of [-1, 1]) frameWindow(ex + side * 1.19, 1.36, 3.02, 1.32, 1.62, side > 0 ? '+x' : '-x');
  const doorZ = front - 0.035;
  box(M.navy, ex, 1.19, doorZ - 0.025, 1.84, 2.08, 0.09);
  decal(M.glass, ex, 1.19, doorZ + 0.025, 1.72, 1.94, '+z');
  printed('room', ex, 1.13, doorZ + 0.03, 1.62, 1.52);
  for (const x of [ex - 0.875, ex, ex + 0.875]) box(M.ivory, x, 1.19, doorZ + 0.015, 0.055, 2.08, 0.025);
  for (const y of [0.17, 2.22]) box(M.ivory, ex, y, doorZ + 0.015, 1.84, 0.055, 0.025);
  for (const x of [ex - 0.40, ex + 0.40]) {
    box(M.steel, x, 1.05, doorZ + 0.02, 0.42, 0.035, 0.025);
    for (const dx of [-0.18, 0.18]) box(M.steel, x + dx, 1.05, doorZ + 0.005, 0.025, 0.035, 0.045);
  }
  // Tactile threshold stripe and a pair of sheltered warm entrance lights.
  box(M.navy, ex, 0.23, 3.66, 1.80, 0.016, 0.12);
  for (let i = 0; i < 6; i++) box(M.butter, ex - 0.75 + i * 0.30, 0.17, 3.76, 0.14, 0.014, 0.055);
  for (const x of [ex - 1.35, ex + 1.35]) {
    box(M.navy, x, 2.48, 3.29, 0.15, 0.28, 0.13);
    roundedBox(M.butter, x, 2.48, 3.365, 0.105, 0.18, 0.025, 0.012, SOFT);
  }

  // A legible station-name board integrated into the fascia, plus a small entry-number plate.
  roundedBox(M.ivory, 0, 2.91, front - 0.09, 5.10, 0.64, 0.12, 0.035, SOFT);
  printed('name', 0, 2.91, front - 0.022, 4.92, 0.56);
  box(M.navy, ex + 1.13, 1.83, doorZ + 0.015, 0.32, 0.20, 0.025);
  decal(M.print, ex + 1.13, 1.83, doorZ + 0.032, 0.28, 0.15, '+z').uvs = [0.84,0.78,0.99,0.78,0.99,0.92,0.84,0.92];

  // A timetable/map stand, bench, bicycle hoops, sorting bins and leafy planters under the canopy.
  for (const x of [-3.75 - 0.25, -3.75 + 0.25]) box(M.navy, x, 0.79, 3.56, 0.05, 1.56, 0.05);
  roundedBox(M.teal, -3.75, 1.38, 3.59, 0.82, 1.18, 0.10, 0.025, SOFT);
  printed('timetable', -3.75, 1.38, 3.645, 0.72, 1.06);
  bench(3.23, 3.04, 1.58);
  for (const [x, m] of [[4.46,M.teal],[4.86,M.sage]]) {
    roundedBox(m, x, 0.38, 3.52, 0.32, 0.74, 0.32, 0.035, SOFT);
    box(M.ivory, x, 0.77, 3.52, 0.36, 0.07, 0.36);
    box(M.dark, x, 0.68, 3.687, 0.19, 0.085, 0.018);
    box(M.ivory, x, 0.39, 3.688, 0.12, 0.12, 0.014);
  }
  planter(-1.85, 3.34); planter(1.82, 3.34);
  for (const x of [-2.85, -2.48]) {
    for (const z of [3.17, 3.55]) box(M.steel, x, 0.30, z, 0.04, 0.60, 0.04);
    box(M.steel, x, 0.58, 3.36, 0.04, 0.04, 0.42);
  }
  // A little wall-mounted route map and a clearly marked rear service door.
  box(M.navy, 0.05, 1.55, -3.505, 1.12, 1.42, 0.08);
  printed('map', 0.05, 1.55, -3.552, 1.00, 1.30, '-z');
  box(M.navy, 3.92, 1.13, -3.54, 0.92, 1.92, 0.08);
  box(M.sage, 3.92, 1.13, -3.59, 0.80, 1.80, 0.035);
  box(M.steel, 3.64, 1.08, -3.62, 0.035, 0.14, 0.035);
  for (let i = 0; i < 5; i++) box(M.navy, 3.92, 0.43 + i * 0.07, -3.615, 0.58, 0.025, 0.02);

  // Grounded HVAC, rainwater pipes and modest roof ventilation complete the station back and sides.
  box(M.ivory, 4.58, 0.66, -2.87, 0.92, 0.66, 0.62);
  for (const x of [4.18, 4.98]) {
    box(M.navy, x, 0.18, -2.87, 0.07, 0.36, 0.26);
    box(M.steel, x, 0.37, -2.87, 0.10, 0.035, 0.38);
  }
  cylinder(M.dark, 4.34, 0.68, -3.19, 0.20, 0.025, { axis: 'z', seg: 12, res: 2 });
  cylinder(M.steel, 4.34, 0.68, -3.209, 0.16, 0.015, { axis: 'z', seg: 12, res: 2 });
  for (let i = 0; i < 5; i++) box(M.navy, 4.34, 0.56 + i * 0.06, -3.221, 0.32, 0.016, 0.012);
  for (const [x, z, face] of [[-5.12,-3.35,'-x'],[5.12,2.05,'+x']]) {
    cylinder(M.teal, x, 1.47, z, 0.038, 2.62, { seg: 8, res: 3 });
    box(M.teal, x, 2.80, z, 0.08, 0.12, 0.14);
    for (const y of [0.42,1.48,2.48]) box(M.navy, x, y, z, 0.10, 0.035, 0.10);
    box(M.teal, x + (face === '+x' ? -0.08 : 0.08), 0.13, z, 0.18, 0.08, 0.08);
  }
  box(M.steel, -3.15, 3.18, -0.65, 0.42, 0.48, 0.42);
  box(M.navy, -3.15, 3.44, -0.65, 0.58, 0.09, 0.58);
  for (const x of [-3.30,-3.15,-3.00]) box(M.navy, x, 3.25, -0.87, 0.07, 0.17, 0.012);
  cylinder(M.steel, -1.38, 3.20, -1.80, 0.10, 0.38, { seg: 8, res: 2 });
  cylinder(M.navy, -1.38, 3.41, -1.80, 0.17, 0.05, { seg: 8, res: 2 });

  return {
    materials: [
      { name: 'Warm station plaster', texture: 0 }, { name: 'Sand brick plinth', texture: 1 },
      { name: 'Slate station roof', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Oak canopy and benches', texture: 4 }, { name: 'Korean station signs', texture: 5 },
      ...['ivory','teal','sage','navy','steel','charcoal','butter','clay','mint','sand'].map(name => ({ name, color: rgb(P[name]) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128 }),
      await brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream }),
      await metalTexture([116, 137, 144], { size: 128 }),
      await glassTexture({ tint: P.sky, size: 128 }),
      await woodTexture(WOODS.oak, { size: 128, marks: false }),
      await drawing(signDrawing(), 512, 256),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.44 },
  };
}
