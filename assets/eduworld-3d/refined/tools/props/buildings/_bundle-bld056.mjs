// Four open healthcare dioramas. The shell, partial roofs and principal equipment
// follow the source measurements; the missing front walls deliberately stay missing.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, tileTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const LOOKS = {
  'fac-mf-237-v1': {
    kind: 'workshop', bw: 5.6, bd: 4.2, cx: 0.11392, top: 2.62,
    roofW: 5.78, roofD: 2.016, roofZ: -1.237, hip: false,
    wall: P.cream, accent: P.teal, roof: mix(P.teal, P.navy, 0.30),
    subtitle: '배우고 만들며 함께 자라는 일터', number: 0,
  },
  'fac-mf-238-v1': {
    kind: 'training', bw: 4.8, bd: 5.8, cx: 0, top: 2.32,
    roofW: 4.98, roofD: 2.784, roofZ: -1.653, hip: true,
    wall: mix(P.butter, P.cream, 0.36), accent: P.teal, roof: P.teal,
    subtitle: '흰지팡이 · 보행 · 생활훈련', number: 1,
  },
  'fac-mf-239-v1': {
    kind: 'communication', bw: 4.8, bd: 5.8, cx: 0, top: 2.32,
    roofW: 4.98, roofD: 2.784, roofZ: -1.653, hip: false,
    wall: mix(P.peach, P.cream, 0.46), accent: P.sky, roof: mix(P.teal, P.navy, 0.65),
    subtitle: '수어 · 문자 · 영상으로 함께해요', number: 2,
  },
  'fac-mf-240-v1': {
    kind: 'shelter', bw: 8, bd: 3.7, cx: 0, top: 2.62,
    roofW: 8.18, roofD: 1.776, roofZ: -1.107, hip: true,
    wall: mix(P.blush, P.cream, 0.42), accent: P.peach, roof: mix(P.teal, P.navy, 0.4),
    subtitle: '오늘 밤도 따뜻하게 · 24시간 돌봄', number: 3,
  },
};

// Shared texture bytes and UV regions are identical across the four GLBs.
let commonTextures;
async function sharedTextures() {
  commonTextures ??= Promise.all([
    woodTexture('birch', { size: 128, marks: false, seed: 56 }),
    tileTexture(P.cream, { size: 256, count: 4, grout: P.sand, seed: 56 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="${hex(P.ivory)}"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${hex(P.navy)}">
        ${[0, 1, 2, 3].map((i) => `<rect x="${i * 64 + 3}" y="3" width="58" height="58" rx="5" fill="${hex(P.sky)}"/>
          <text x="${i * 64 + 32}" y="23" font-size="10">우리동네</text>
          <text x="${i * 64 + 32}" y="47" font-size="21">56-${i + 1}</text>`).join('')}
        <rect x="3" y="67" width="58" height="58" rx="5" fill="${hex(P.mint)}"/>
        <text x="32" y="91" font-size="15">운영중</text><text x="32" y="112" font-size="9">어서오세요</text>
        <text x="96" y="88" font-size="13">이용 안내</text><text x="96" y="106" font-size="10">도움 요청</text>
        <text x="96" y="119" font-size="9">벨을 눌러요</text>
        <rect x="131" y="67" width="58" height="58" rx="4" fill="${hex(P.sage)}"/>
        <text x="160" y="92" font-size="13">분리수거</text><text x="160" y="113" font-size="20">♻</text>
        <rect x="195" y="67" width="58" height="58" rx="4" fill="${hex(P.peach)}"/>
        <text x="224" y="90" font-size="13">응급 안내</text><text x="224" y="113" font-size="20">119</text>
        <rect x="5" y="134" width="118" height="116" rx="5" fill="${hex(P.mint)}"/>
        <text x="64" y="158" font-size="16">함께하는 동네</text>
        <path d="M43 182 Q53 165 64 179 Q76 165 85 182 Q89 193 64 208 Q39 193 43 182" fill="${hex(P.teal)}"/>
        <text x="64" y="229" font-size="12">안전 · 배려 · 존중</text>
        <rect x="133" y="134" width="118" height="116" rx="5" fill="${hex(P.butter)}"/>
        <text x="192" y="158" font-size="16">천천히 함께해요</text>
        <circle cx="192" cy="180" r="7" fill="${hex(P.navy)}"/>
        <path d="M192 190 v18 m-13 -12 h26 m-13 12 l-13 19 m13 -19 l14 19" fill="none" stroke="${hex(P.navy)}" stroke-width="5"/>
        <text x="192" y="243" font-size="10">편안하게 이용하세요</text>
      </g></svg>`, 256, 256),
  ]);
  return commonTextures;
}

function bounds(positions) {
  return {
    min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))),
  };
}

// A material change on an existing face, without stacking a second wall on it.
function innerFace(part, axis, sign, material) {
  const start = part.normals.findIndex((v, i) => i % 3 === axis && v === sign);
  const vertex = Math.floor(start / 3 / 4) * 4;
  const indices = part.indices.filter((i) => i >= vertex && i < vertex + 4).map((i) => i - vertex);
  part.indices = part.indices.filter((i) => i < vertex || i >= vertex + 4);
  const positions = part.positions.slice(vertex * 3, (vertex + 4) * 3);
  allParts().push({
    material, positions, normals: part.normals.slice(vertex * 3, (vertex + 4) * 3),
    uvs: part.uvs.slice(vertex * 2, (vertex + 4) * 2), indices,
    box: bounds(positions), decal: true,
  });
}

function triangle(material, vertices) {
  const [a, b, c] = vertices, ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const length = Math.hypot(...cross), n = cross.map((v) => v / length), positions = vertices.flat();
  const p = { material, positions, normals: [...n, ...n, ...n], uvs: vertices.flatMap((p) => [p[0], p[2]]), indices: [0, 1, 2], box: bounds(positions) };
  allParts().push(p);
  return p;
}

function hipRoof(M, look) {
  // Same shallow hips, half-width ridge, 0.10-wide eaves and narrow back strip as the originals.
  const { roofW: w, roofD: d, roofZ: z, top: y, cx: x } = look;
  const corners = [[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2],
    [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]];
  const left = [x - w / 4, y + 0.45, z], right = [x + w / 4, y + 0.45, z];
  for (const v of [[corners[0], corners[1], right], [corners[0], right, left],
    [corners[1], corners[2], right], [corners[2], corners[3], left],
    [corners[2], left, right], [corners[3], corners[0], left]]) triangle(M.roof, v);
  for (const s of [-1, 1]) {
    box(M.roof, x, y, z + s * d / 2, w, 0.12, 0.10);
    box(M.roof, x + s * w / 2, y, z, 0.10, 0.12, d);
  }
}

const cheapCylinder = (m, x, y, z, r, h, options = {}) => cylinder(m, x, y, z, r, h, { seg: 8, res: 10, ...options });
const softBox = (m, x, y, z, w, h, d, radius = 0.025) => roundedBox(m, x, y, z, w, h, d, radius, { seg: 1, res: 20 });

function atlas(M, cell, x, y, z, w, h, facing = '+z') {
  const regions = {
    address0: [0, 0, 64, 64], address1: [64, 0, 64, 64],
    address2: [128, 0, 64, 64], address3: [192, 0, 64, 64],
    open: [0, 64, 64, 64], info: [64, 64, 64, 64], recycle: [128, 64, 64, 64], emergency: [192, 64, 64, 64],
    welcome: [0, 128, 128, 128], training: [128, 128, 128, 128],
  };
  const [u, v, rw, rh] = regions[cell], p = decal(M.atlas, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((c, i) => ((i % 2 ? v : u) + c * (i % 2 ? rh : rw)) / 256);
  return p;
}

function leaf(M, x, y, z, w, h, angle) {
  const vertices = [[0, 0, 0], [-w / 2, h * 0.45, 0], [0, h, 0], [w / 2, h * 0.45, 0],
    [0, h * 0.45, w * 0.23], [0, h * 0.45, -w * 0.23]];
  for (const [a, b, c] of [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0],
    [0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]]) {
    transform(triangle(M, [vertices[a], vertices[b], vertices[c]]), { rotY: angle, rotZ: angle * 0.18, move: [x, y, z] });
  }
}

function plant(M, x, floor, z, scale = 1, flowering = false) {
  cheapCylinder(M.pot, x, floor + 0.105 * scale, z, 0.13 * scale, 0.21 * scale);
  cheapCylinder(M.pot, x, floor + 0.21 * scale, z, 0.145 * scale, 0.045 * scale);
  cheapCylinder(M.soil, x, floor + 0.235 * scale, z, 0.119 * scale, 0.012 * scale);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    leaf(i % 2 ? M.green : M.leaf, x + Math.sin(a) * 0.04 * scale, floor + 0.24 * scale,
      z + Math.cos(a) * 0.04 * scale, 0.18 * scale, (0.27 + (i % 3) * 0.055) * scale, i * 72);
  }
  if (flowering) {
    for (const a of [-1, 0, 1]) {
      box(M.green, x + a * 0.065 * scale, floor + 0.48 * scale, z, 0.012, 0.30 * scale, 0.012);
      cheapCylinder(M.flower, x + a * 0.065 * scale, floor + (0.62 - Math.abs(a) * 0.045) * scale,
        z, 0.055 * scale, 0.025 * scale, { seg: 6 });
    }
  }
}

function bench(M, x, z, w = 1.15, floor = 0.12) {
  for (const dx of [-w * 0.38, w * 0.38]) {
    box(M.frame, x + dx, floor + 0.18, z, 0.055, 0.36, 0.36);
    box(M.frame, x + dx, floor + 0.53, z - 0.16, 0.04, 0.52, 0.04);
  }
  for (const dz of [-0.14, 0, 0.14]) box(M.wood, x, floor + 0.38, z + dz, w, 0.055, 0.11);
  for (const dy of [0.56, 0.71]) box(M.wood, x, floor + dy, z - 0.16, w, 0.10, 0.045);
}

function windows(M, look) {
  const { bw, bd, cx, top } = look;
  const bz = -0.145 - bd / 2, wy = top === 2.62 ? 1.74 : 1.575;
  const centres = [-bw * 0.23 + cx, cx, bw * 0.23 + cx];
  const bottom = wy - 0.30, upper = wy + 0.30;
  const wallPiece = (x, y, w, h) => {
    if (w < 0.001 || h < 0.001) return;
    innerFace(box(M.wall, x, y, bz + 0.09, w, h, 0.18), 2, 1, M.inside);
  };
  wallPiece(cx, (0.12 + bottom) / 2, bw, bottom - 0.12);
  wallPiece(cx, (upper + top) / 2, bw, top - upper);
  let left = cx - bw / 2;
  for (const x of centres) {
    wallPiece((left + x - 0.35) / 2, wy, x - 0.35 - left, 0.60);
    left = x + 0.35;
  }
  wallPiece((left + cx + bw / 2) / 2, wy, cx + bw / 2 - left, 0.60);
  for (let i = 0; i < centres.length; i++) {
    const x = centres[i], gz = bz - 0.117;
    // Flat source-colour panes. Frames occupy only their perimeter and have separate depths.
    box(M.glass, x, wy, gz, 0.70, 0.60, 0.036);
    for (const sx of [-1, 1]) box(M.trim, x + sx * 0.3825, wy, bz - 0.08, 0.065, 0.73, 0.16);
    for (const sy of [-1, 1]) box(M.trim, x, wy + sy * 0.3325, bz - 0.08, 0.70, 0.065, 0.16);
    box(M.trim, x, wy, gz - 0.032, 0.035, 0.60, 0.024);
    box(M.trim, x, wy - 0.0475, gz - 0.032, 0.70, 0.035, 0.024);
    box(M.trim, x, wy - 0.37, bz - 0.13, 0.92, 0.07, 0.19);
    box(M.wood, x, wy - 0.33, bz + 0.13, 0.82, 0.04, 0.32);
    if (i === 1) plant(M, x + 0.18, wy - 0.31, bz + 0.19, 0.48);
    else for (let b = 0; b < 3; b++) box([M.accent, M.butter, M.peach][b], x - 0.23 + b * 0.095,
      wy - 0.205 + b * 0.015, bz + 0.17, 0.07, 0.21 + b * 0.03, 0.14);
  }
}

function entrance(M, row, look) {
  const x = row.entrance.x, front = row.d / 2;
  // The navigation anchor is 75 mm beyond the bound. Its threshold reaches the bound,
  // while the forward-facing leaf and canopy remain inside the exact catalog box.
  box(M.stone, x, 0.0225, front - 0.275, 1.50, 0.045, 0.55);
  box(M.trim, x, 0.067, front - 0.31, 1.08, 0.044, 0.38);
  const doorZ = front - 0.19;
  for (const sx of [-1, 1]) box(M.trim, x + sx * 0.465, 0.845, doorZ - 0.045, 0.08, 1.60, 0.12);
  box(M.trim, x, 1.61, doorZ - 0.045, 1.01, 0.10, 0.12);
  box(M.door, x, 0.83, doorZ, 0.85, 1.50, 0.06);
  for (const dx of [-0.255, 0, 0.255]) box(M.brass, x + dx, 0.83, doorZ + 0.039, 0.018, 1.30, 0.012);
  box(M.brass, x + 0.28, 0.81, doorZ + 0.074, 0.025, 0.26, 0.025);
  for (const dy of [0.71, 0.91]) box(M.brass, x + 0.28, dy, doorZ + 0.057, 0.025, 0.018, 0.035);
  box(M.roof, x, 1.75, front - 0.25, 1.35, 0.10, 0.50);
  for (const sx of [-1, 1]) box(M.frame, x + sx * 0.45, 1.665, front - 0.32, 0.035, 0.12, 0.24);
  for (let i = 0; i < 5; i++) box(i % 2 ? M.trim : M.accent, x - 0.54 + i * 0.27, 1.687,
    front - 0.025, 0.27, 0.035, 0.045);
  box(M.frame, x + 0.55, 1.38, doorZ - 0.02, 0.11, 0.20, 0.085);
  box(M.lamp, x + 0.55, 1.38, doorZ + 0.027, 0.075, 0.14, 0.018);
  box(M.frame, x - 0.57, 1.25, doorZ - 0.018, 0.16, 0.18, 0.08);
  atlas(M, 'address' + look.number, x - 0.57, 1.25, doorZ + 0.026, 0.145, 0.16);
  box(M.trim, x - 0.06, 1.23, doorZ + 0.046, 0.31, 0.25, 0.028);
  atlas(M, 'open', x - 0.06, 1.23, doorZ + 0.064, 0.29, 0.23);
  box(M.trim, x + 0.54, 0.92, doorZ - 0.01, 0.10, 0.15, 0.07);
  cheapCylinder(M.brass, x + 0.54, 0.94, doorZ + 0.0325, 0.026, 0.015, { axis: 'z' });
}

function nameBoard(M, look) {
  const front = look.roofZ + look.roofD / 2;
  const width = look.kind === 'workshop' ? 3.46 : Math.min(3.68, look.bw - 0.6);
  const x = look.kind === 'workshop' ? 0.95 : look.cx;
  box(M.wood, x, look.top - 0.065, front + 0.035, width + 0.08, 0.46, 0.07);
  decal(M.name, x, look.top - 0.065, front + 0.074, width, 0.40, '+z');
  const back = -0.145 - look.bd / 2;
  box(M.accent, look.cx, look.top - 0.14, back - 0.032, Math.min(3.1, look.bw - 1), 0.24, 0.064);
  decal(M.name, look.cx, look.top - 0.14, back - 0.069, Math.min(3.0, look.bw - 1.1), 0.21, '-z');
}

function services(M, row, look) {
  const { cx, bw, bd, top } = look, back = -0.145 - bd / 2;
  // Gutters and attached downpipes; original wall thickness is unchanged.
  for (const s of [-1, 1]) {
    const x = cx + s * (bw / 2 - 0.075), z = back - 0.035;
    cheapCylinder(M.pipe, x, top / 2, z, 0.025, top - 0.24);
    for (const y of [0.35, top - 0.35]) box(M.frame, x, y, z + 0.02, 0.085, 0.035, 0.045);
    cheapCylinder(M.pipe, x, 0.13, z - 0.055, 0.027, 0.12, { axis: 'z' });
  }
  // A slim outdoor AC cassette on the side, with brackets touching its wall.
  const room = row.w / 2 - (cx + bw / 2), depth = Math.min(0.12, room - 0.025);
  const ax = cx + bw / 2 + depth / 2, az = -0.55;
  if (depth > 0.035) {
    softBox(M.trim, ax, 1.08, az, depth, 0.48, 0.67, 0.018);
    cheapCylinder(M.frame, ax + depth / 2 + 0.003, 1.08, az - 0.10, 0.155, 0.008, { axis: 'x', seg: 10 });
    for (let i = -2; i <= 2; i++) box(M.trim, ax + depth / 2 + 0.010, 1.08 + i * 0.049,
      az - 0.10, 0.010, 0.012, 0.27);
    for (const dz of [-0.24, 0.24]) box(M.frame, ax, 0.81, az + dz, depth + 0.012, 0.045, 0.07);
    box(M.pipe, cx + bw / 2 + 0.014, 0.61, az + 0.29, 0.025, 0.94, 0.025);
  }
  if (look.kind === 'workshop') {
    // This replaces the source shelf's accidental penetration through the side wall,
    // and supplies the measured leftmost extent with a properly attached AC housing.
    const left = cx - bw / 2, outside = -row.w / 2;
    box(M.trim, (outside + left) / 2, 1.12, -0.85, left - outside, 0.51, 0.76);
    for (const z of [-1.10, -0.60]) box(M.frame, (outside + left) / 2, 0.83, z, left - outside, 0.07, 0.08);
    for (let i = 0; i < 6; i++) box(M.frame, outside + 0.001, 0.96 + i * 0.056, -0.85, 0.002, 0.018, 0.59);
  }
  // Low roof vents fit under the original maximum height, on the existing strip.
  const vz = look.roofZ + look.roofD / 2 - 0.28;
  const surfaceY = look.hip ? top + 0.45 * 0.28 / (look.roofD / 2) : top + 0.16;
  if (row.h - surfaceY > 0.17) {
    box(M.frame, cx + bw * 0.32, surfaceY + 0.015, vz, 0.28, 0.035, 0.25);
    cheapCylinder(M.pipe, cx + bw * 0.32, surfaceY + 0.075, vz, 0.085, 0.12);
    box(M.trim, cx + bw * 0.32, surfaceY + 0.145, vz, 0.27, 0.035, 0.24);
  } else {
    for (let i = 0; i < 4; i++) box(M.pipe, cx + bw * 0.34 + i * 0.06, top + 0.045,
      look.roofZ + look.roofD / 2 + 0.006, 0.024, 0.045, 0.012);
  }
  // A light on the underside of the retained partial roof.
  box(M.frame, cx, top - 0.058, look.roofZ + 0.12, 0.67, 0.055, 0.22);
  box(M.lamp, cx, top - 0.092, look.roofZ + 0.12, 0.60, 0.018, 0.17);
}

function bin(M, x, z, floor = 0.12) {
  softBox(M.accent, x, floor + 0.25, z, 0.31, 0.50, 0.30, 0.025);
  box(M.frame, x, floor + 0.52, z, 0.34, 0.04, 0.32);
  box(M.dark, x, floor + 0.477, z + 0.154, 0.19, 0.06, 0.012);
  atlas(M, 'recycle', x, floor + 0.26, z + 0.157, 0.22, 0.20);
}

function notice(M, x, y, z, cell = 'welcome', facing = '+z') {
  const depth = 0.045;
  if (facing === '+z') {
    box(M.wood, x, y, z, 0.56, 0.65, depth);
    atlas(M, cell, x, y, z + depth / 2 + 0.004, 0.49, 0.58, facing);
  } else {
    box(M.wood, x, y, z, depth, 0.65, 0.56);
    atlas(M, cell, x + (facing === '+x' ? 1 : -1) * (depth / 2 + 0.004), y, z, 0.49, 0.58, facing);
  }
}

function roomDetails(M, look) {
  const back = -0.145 - look.bd / 2, x = look.cx - look.bw * 0.36, y = look.top - 0.35;
  // A plain, readable clock mounted on the rear wall, away from the window openings.
  cheapCylinder(M.frame, x, y, back + 0.20, 0.145, 0.04, { axis: 'z', seg: 12 });
  cheapCylinder(M.trim, x, y, back + 0.226, 0.121, 0.012, { axis: 'z', seg: 12 });
  box(M.frame, x, y + 0.037, back + 0.239, 0.012, 0.080, 0.008);
  box(M.frame, x + 0.025, y, back + 0.239, 0.060, 0.012, 0.008);
  for (const s of [-1, 1]) {
    box(M.brass, x + s * 0.096, y, back + 0.239, 0.020, 0.011, 0.008);
    box(M.brass, x, y + s * 0.096, back + 0.239, 0.011, 0.020, 0.008);
  }
  // A wall bracket carries the small extinguisher; the hose and handle stay attached.
  const left = look.cx - look.bw / 2 + 0.18, z = look.bd / 2 - 1.095;
  box(M.frame, left + 0.045, 0.36, z, 0.09, 0.24, 0.12);
  cheapCylinder(M.pot, left + 0.11, 0.37, z, 0.055, 0.32);
  box(M.brass, left + 0.11, 0.55, z, 0.11, 0.035, 0.035);
  box(M.dark, left + 0.17, 0.43, z, 0.016, 0.22, 0.025);
  box(M.trim, left + 0.11, 0.38, z + 0.056, 0.055, 0.10, 0.012);
}

function workshop(M, row, look) {
  // Three source shelf levels and all nine stock boxes. Original post and shelf thicknesses.
  const x = -1.53, z = 0.0125, w = 2.05;
  for (const sx of [-1, 1]) box(M.frame, x + sx * (w / 2 + 0.05425), 1.455, z, 0.1085, 2.67, 0.93);
  for (const y of [0.28675, 1.21675, 2.14675]) {
    box(M.wood, x, y, z, w, 0.1085, 0.93);
    for (let i = 0; i < 3; i++) {
      const bx = x + (i - 1) * 0.65, by = y + 0.31775;
      box(i % 2 ? M.cardboard : M.butter, bx, by, z, 0.5425, 0.527, 0.651);
      box(M.wood, bx, by + 0.27, z, 0.56, 0.035, 0.67);
      box(M.tape, bx, by, z + 0.332, 0.07, 0.52, 0.008);
      box(M.trim, bx + 0.12, by - 0.09, z + 0.338, 0.16, 0.10, 0.012);
      for (let j = 0; j < 3; j++) box(M.frame, bx + 0.08 + j * 0.025, by - 0.09,
        z + 0.346, 0.008, 0.055, 0.004);
    }
  }
  // Workbench and three original mint work pieces, now with tool and packing details.
  const tx = 1.49, tz = 0.338, tw = 2.16;
  box(M.wood, tx, 1.18575, tz, tw, 0.1395, 1.054);
  for (const sx of [-1, 1]) box(M.frame, tx + sx * 0.91, 0.618, tz, 0.1085, 0.996, 0.837);
  box(M.frame, tx, 1.7205, -0.0495, 1.085, 0.93, 0.093);
  box(M.trim, tx, 1.7205, 0.001, 0.97, 0.82, 0.008);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    box(M.frame, tx - 0.39 + i * 0.19, 1.44 + j * 0.18, 0.008, 0.025, 0.025, 0.008);
  }
  for (const dx of [-0.65, 0.03, 0.65]) {
    cheapCylinder(M.glass, tx + dx, 1.4415, tz, 0.1395, 0.372, { seg: 10 });
    cheapCylinder(M.trim, tx + dx, 1.64, tz, 0.145, 0.025, { seg: 10 });
    box(M.butter, tx + dx, 1.44, tz + 0.137, 0.12, 0.15, 0.01);
  }
  box(M.peach, tx - 0.28, 1.281, tz + 0.28, 0.28, 0.05, 0.22);
  box(M.frame, tx + 0.30, 1.29, tz + 0.27, 0.20, 0.035, 0.045);
  box(M.wood, tx + 0.39, 1.29, tz + 0.27, 0.13, 0.04, 0.07);
  bench(M, 0.18, 1.58, 0.95);
  plant(M, 2.49, 0.12, 1.45, 0.93, true);
  bin(M, -2.35, 1.46);
  notice(M, 2.710, 1.73, 1.05, 'welcome', '-x');
  // The rightmost source worktop used to pass through a wall. A compact wall planter
  // now reaches the same catalog extent, without burying the interior equipment.
  const edge = row.w / 2;
  box(M.pot, edge - 0.135, 0.54, 1.08, 0.27, 0.24, 0.56);
  box(M.frame, edge - 0.145, 0.405, 1.08, 0.29, 0.03, 0.60);
  plant(M, edge - 0.14, 0.66, 1.08, 0.70);
}

function training(M) {
  // Original 11 x 3 raised tactile dots, in their original lane; a thin tile
  // underneath joins the original 155 mm dot height to the 120 mm finished floor.
  box(M.butter, 0, 0.1375, 1.421, 0.80, 0.035, 3.5185);
  box(M.stone, 0, 0.06, 2.967625, 0.80, 0.12, 0.42525);
  for (let i = 0; i < 11; i++) for (const x of [-0.279, 0, 0.279]) {
    cheapCylinder(M.brass, x, 0.17825, -0.284 + i * 0.341, 0.05425, 0.0465, { seg: 6 });
  }
  // The source's substantial 124 mm training rail stays substantial.
  for (const z of [-0.129, 2.91]) cheapCylinder(M.frame, -1.085, 0.744, z, 0.062, 1.24);
  cheapCylinder(M.frame, -1.085, 1.395, 1.421, 0.062, 3.10, { axis: 'z' });
  for (const z of [-0.129, 2.91]) box(M.stone, -1.085, 0.136, z, 0.23, 0.032, 0.23);
  // The original upright practice board and a white cane resting in its bracket.
  box(M.frame, 1.55, 1.085, 0.646, 1.085, 1.86, 0.155);
  for (const x of [1.20, 1.90]) box(M.frame, x, 0.1375, 0.646, 0.12, 0.035, 0.30);
  box(M.butter, 1.55, 1.085, 0.731, 0.96, 1.72, 0.012);
  atlas(M, 'training', 1.55, 1.47, 0.742, 0.66, 0.68);
  for (let i = 0; i < 4; i++) cheapCylinder(M.brass, 1.25 + i * 0.18, 0.71, 0.754, 0.055, 0.035, { axis: 'z' });
  box(M.trim, 1.72, 0.86, 0.86, 0.026, 1.30, 0.026);
  box(M.peach, 1.72, 0.26, 0.86, 0.032, 0.13, 0.032);
  box(M.frame, 1.72, 1.48, 0.80, 0.10, 0.07, 0.155);
  bench(M, 1.40, 2.44, 1.22);
  plant(M, 1.94, 0.12, 1.55, 0.93);
  bin(M, -1.88, 1.80);
  notice(M, -2.197, 1.70, 0.75, 'training', '+x');
  // A tactile map shelf, boxes and a clock under the retained back roof.
  box(M.wood, -1.65, 0.8375, -1.32, 0.78, 0.075, 0.45);
  for (const x of [-1.95, -1.35]) box(M.frame, x, 0.46, -1.32, 0.045, 0.68, 0.35);
  box(M.mint, -1.65, 0.8875, -1.32, 0.53, 0.025, 0.31);
  for (const dx of [-0.16, 0, 0.16]) box(M.brass, -1.65 + dx, 0.9125, -1.32, 0.06, 0.025, 0.24);
}

function communication(M, row) {
  // Original desk, two wide chairs, display and tall mint side partition.
  box(M.wood, 0, 1.18575, 1.421, 2.79, 0.1395, 1.054);
  for (const x of [-1.116, 1.116]) box(M.frame, x, 0.618, 1.421, 0.1085, 0.996, 0.837);
  box(M.frame, 0, 1.284, 1.154, 0.38, 0.057, 0.22);
  box(M.frame, 0, 1.61975, 1.154, 1.1625, 0.6975, 0.124);
  box(M.glass, 0, 1.581, 1.235, 0.93, 0.465, 0.03875);
  // Text and call controls sit in the bezel, leaving the original flat screen clean.
  box(M.mint, 0.40, 1.31, 1.214, 0.065, 0.025, 0.016);
  box(M.trim, 0, 1.273, 1.69, 0.80, 0.035, 0.19);
  for (let i = 0; i < 7; i++) box(M.frame, -0.30 + i * 0.10, 1.2955, 1.69, 0.065, 0.010, 0.11);
  for (const x of [-1.085, 1.085]) {
    softBox(M.frame, x, 0.7905, 2.661, 0.93, 0.186, 0.93, 0.035);
    box(M.trim, x, 1.4105, 2.258, 0.93, 1.085, 0.155);
    softBox(M.accent, x, 1.39, 2.348, 0.78, 0.80, 0.025, 0.01);
    for (const dx of [-0.372, 0.372]) box(M.frame, x + dx, 0.42425, 2.661, 0.06975, 0.6085, 0.775);
  }
  box(M.mint, 1.86, 1.395, 0.646, 0.155, 2.48, 1.705);
  for (const z of [-0.2065, 1.4985]) box(M.trim, 1.86, 1.395, z, 0.17, 2.48, 0.045);
  box(M.trim, 1.86, 0.14, 0.646, 0.20, 0.04, 1.80);
  notice(M, 1.766, 1.55, 0.65, 'welcome', '-x');
  // Original overhead visual notification bar at exactly its original maximum height.
  box(M.brass, 0, row.h - 0.11625, 0.336, 1.085, 0.2325, 0.186);
  for (const x of [-0.42, 0.42]) {
    box(M.frame, x, 1.455, 0.336, 0.035, 2.67, 0.045);
    box(M.frame, x, 0.1375, 0.336, 0.16, 0.035, 0.18);
  }
  for (let i = 0; i < 5; i++) box(i === 0 ? M.peach : M.lamp, -0.40 + i * 0.20,
    row.h - 0.11625, 0.435, 0.14, 0.11, 0.012);
  box(M.peach, -0.96, 1.279, 1.71, 0.35, 0.045, 0.24);
  box(M.trim, -0.96, 1.305, 1.71, 0.31, 0.009, 0.22);
  plant(M, 1.15, 1.2555, 1.17, 0.46);
  plant(M, -1.90, 0.12, 0.12, 0.88, true);
  bench(M, -1.62, -0.92, 0.85);
  bin(M, 2.05, 2.42);
}

function shelter(M) {
  // Keep the original single bed, its position, pillow, four legs and frame thickness.
  const x = -2.976, z = -0.00625;
  box(M.frame, x, 0.6975, z, 1.1625, 0.279, 2.2475);
  box(M.wood, x, 0.8525, z, 1.08, 0.031, 2.10);
  softBox(M.trim, x, 0.95325, z, 1.054, 0.1705, 2.046, 0.04);
  softBox(M.butter, x, 1.12375, -0.67275, 0.868, 0.1705, 0.496, 0.035);
  for (const dx of [-0.465, 0.465]) for (const dz of [-0.93, 0.93]) {
    box(M.frame, x + dx, 0.36225, z + dz, 0.0775, 0.4845, 0.0775);
  }
  box(M.blush, x, 1.047, 0.21, 1.04, 0.022, 1.30);
  for (const dx of [-0.38, 0.38]) box(M.peach, x + dx, 1.062, 0.21, 0.055, 0.008, 1.30);
  box(M.wood, x, 1.08, -1.105, 1.17, 0.39, 0.065);
  // Warm bedside cabinet and a supported reading lamp.
  box(M.wood, -1.92, 0.43, -0.65, 0.55, 0.62, 0.52);
  box(M.trim, -1.92, 0.75, -0.65, 0.60, 0.045, 0.56);
  box(M.brass, -1.92, 0.55, -0.38, 0.14, 0.025, 0.025);
  cheapCylinder(M.frame, -1.92, 0.785, -0.65, 0.10, 0.025);
  box(M.frame, -1.92, 0.945, -0.65, 0.025, 0.30, 0.025);
  cheapCylinder(M.lamp, -1.92, 1.12, -0.65, 0.16, 0.16);
  // The remaining open room holds a small care desk, folded blankets and waiting bench.
  box(M.wood, 1.09, 0.93, -0.45, 1.52, 0.09, 0.65);
  for (const dx of [-0.62, 0.62]) box(M.frame, 1.09 + dx, 0.52, -0.45, 0.055, 0.80, 0.51);
  box(M.frame, 1.09, 1.23, -0.56, 0.57, 0.39, 0.055);
  box(M.glass, 1.09, 1.23, -0.525, 0.48, 0.30, 0.012);
  box(M.frame, 1.09, 1.02, -0.56, 0.10, 0.12, 0.08);
  box(M.trim, 1.09, 0.992, -0.23, 0.52, 0.028, 0.13);
  for (let i = 0; i < 3; i++) softBox([M.mint, M.peach, M.butter][i], 2.68, 0.2375 + i * 0.115,
    -0.95, 0.73, 0.115, 0.56, 0.02);
  box(M.wood, 2.68, 0.15, -0.95, 0.80, 0.06, 0.60);
  bench(M, 2.51, 1.27, 1.55);
  plant(M, 3.53, 0.12, 1.19, 1.06, true);
  bin(M, 3.54, -0.13);
  notice(M, 3.797, 1.70, 0.70, 'welcome', '-x');
  box(M.trim, -0.72, 1.45, -1.790, 0.43, 0.48, 0.05);
  atlas(M, 'emergency', -0.72, 1.45, -1.759, 0.34, 0.40);
  plant(M, 0.04, 0.12, -1.33, 0.93);
}

export default async function make(row) {
  const look = LOOKS[row.short || row.id?.replace('model:ew3d-', '')];
  if (!look) throw new Error('Unknown bld056 building: ' + row.id);
  const materials = [], M = {};
  const material = (key, color, extra = {}) => {
    M[key] = materials.length;
    materials.push({ name: `bld056 ${key}`, color: linear(color), ...extra });
  };
  material('wall', look.wall);
  material('inside', P.ivory);
  material('roof', look.roof);
  material('accent', look.accent);
  material('trim', P.cream);
  material('frame', mix(P.teal, P.navy, 0.50));
  material('door', mix(P.teal, P.navy, 0.53));
  material('brass', P.brass);
  material('stone', P.sand);
  material('pipe', mix(P.steel, P.navy, 0.25));
  material('lamp', P.butter);
  material('mint', P.mint);
  material('peach', P.peach);
  material('butter', P.butter);
  material('blush', P.blush);
  material('cardboard', mix(P.clay, P.butter, 0.42));
  material('tape', P.sand);
  material('pot', P.clay);
  material('soil', P.charcoal);
  material('green', mix(P.teal, P.sage, 0.50));
  material('leaf', P.sage);
  material('flower', P.blush);
  material('dark', P.navy);
  material('glass', P.mint, { color: [0.347, 0.624, 0.558, 1] });
  material('wood', P.white, { color: [1, 1, 1, 1], texture: 0 });
  material('floor', P.white, { color: [1, 1, 1, 1], texture: 1 });
  material('atlas', P.white, { color: [1, 1, 1, 1], texture: 2 });
  material('name', P.white, { color: [1, 1, 1, 1], texture: 3 });
  const { bw, bd, cx, top } = look;
  box(M.stone, cx, 0.06, -0.145, bw, 0.12, bd);
  // UV floor finish is a single surface 3 mm above its original supporting slab.
  decal(M.floor, cx, 0.123, -0.145, bw - 0.36, bd - 0.21, 'up');
  for (const s of [-1, 1]) {
    innerFace(box(M.wall, cx + s * (bw / 2 - 0.09), (top + 0.12) / 2,
      -0.145, 0.18, top - 0.12, bd), 0, -s, M.inside);
    box(M.accent, cx + s * (bw / 2 + 0.008), 0.22, -0.145, 0.016, 0.20, bd);
    box(M.trim, cx + s * (bw / 2 - 0.09), top - 0.015, -0.145, 0.18, 0.03, bd);
  }
  windows(M, look);
  if (look.hip) hipRoof(M, look);
  else {
    box(M.roof, cx, top + 0.08, look.roofZ, look.roofW, 0.16, look.roofD);
    // Fine seams preserve the flat original silhouette and fit below the old maximum.
    for (let x = cx - look.roofW / 2 + 0.30; x < cx + look.roofW / 2; x += 0.60) {
      box(M.roof, x, top + 0.163, look.roofZ, 0.012, 0.006, look.roofD - 0.06);
    }
  }
  entrance(M, row, look);
  nameBoard(M, look);
  services(M, row, look);
  if (look.kind === 'workshop') workshop(M, row, look);
  if (look.kind === 'training') training(M);
  if (look.kind === 'communication') communication(M, row);
  if (look.kind === 'shelter') shelter(M);
  roomDetails(M, look);
  const textures = [...await sharedTextures(), await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="6" fill="${hex(P.ivory)}"/>
    <rect x="4" y="4" width="504" height="120" rx="5" fill="none" stroke="${hex(look.accent)}" stroke-width="8"/>
    <path d="M21 21 h34 m-17 -8 v16" stroke="${hex(look.roof)}" stroke-width="5"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${hex(look.roof)}">
      <text x="256" y="66" font-size="44">${row.name}</text>
      <text x="256" y="103" font-size="18">${look.subtitle}</text>
    </g></svg>`, 512, 128)];
  return { materials, textures, bake: { strength: 0.15 } };
}
