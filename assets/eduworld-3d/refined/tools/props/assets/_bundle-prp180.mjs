import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { SOURCE } from './_bundle-prp180-source.mjs';

const B = 0, I = 1, M = 2, T = 3, C = 4, K = 5, H = 6, F = 7, R = 8, G = 9, A = 10;
const OPT = { seg: 1, res: 10, uv: 0.42 };
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const srgb = (v) => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
const hex = (rgb) => '#' + rgb.map((v) => Math.round(srgb(v) * 255).toString(16).padStart(2, '0')).join('');
const tint = (name, c, texture, neutral) => ({ name, color: [...c.map((v, k) => neutral ? v / linear(neutral[k] / 255) : v), 1], ...(texture === undefined ? {} : { texture }) });
const soft = (m, x, y, z, w, h, d, r = 0.009) => roundedBox(m, x, y, z, w, h, d, r, OPT);
const tube = (m, x, y, z, r, len, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, len, { axis, seg, res: 10 });

function push(material, positions, normals, uvs, indices, isDecal = false) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, n) => n % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, n) => n % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max }, ...(isDecal ? { decal: true } : {}) };
  allParts().push(part);
  return part;
}

function pane(vertices, normal) {
  return push(G, vertices.flat(), Array(4).fill(normal).flat(), [0, 1, 1, 1, 1, 0, 0, 0], [0, 1, 2, 0, 2, 3], true);
}

// The same small atlas is embedded byte-for-byte in every member of the bundle.
// All lettering is short Korean text; remaining cells are mechanical details.
async function atlas() {
  const cream = '#eee8d8', ink = '#657983', light = '#d6d1bc';
  const text = (x, y, t, size = 25, fill = ink) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="${size}" fill="${fill}">${t}</text>`;
  const tile = (x, y, contents, bg = cream) => `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/>${contents}</g>`;
  const screws = [[10, 10], [246, 10], [10, 118], [246, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${ink}"/><path d="M${x - 2} ${y + 1}l4-2" stroke="${cream}" stroke-width="1"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    ${tile(0, 0, `<rect x="5" y="5" width="246" height="118" rx="13" fill="none" stroke="${light}" stroke-width="3"/><path d="M32 44v40m-10-32a20 20 0 010 24m34-43a35 35 0 010 62" fill="none" stroke="${ink}" stroke-width="5"/>${text(160, 57, '우리동네', 28)}${text(160, 94, '방송 중계', 28)}`)}
    ${tile(256, 0, `<rect x="5" y="5" width="246" height="118" rx="13" fill="none" stroke="${light}" stroke-width="3"/><path d="M23 92l36-36m-21-26a22 22 0 0028 28l-8-16 13-13a22 22 0 00-33 1z" fill="none" stroke="${ink}" stroke-width="6"/>${text(164, 57, '우리동네', 28)}${text(164, 94, '시설 정비', 28)}`)}
    ${tile(0, 128, `<rect x="7" y="24" width="242" height="80" rx="8" fill="none" stroke="${ink}" stroke-width="4"/>${text(128, 79, '서울 80가 1024', 28)}`)}
    ${tile(256, 128, `${screws}<path d="M27 27h202M27 40h202M27 53h202M27 66h202M27 79h202" stroke="${ink}" stroke-width="7"/>${text(128, 112, '장비 점검', 20)}`)}
    ${tile(0, 256, `${text(128, 50, '장비 적재', 30)}${text(128, 91, '천천히 출발', 26)}<path d="M12 116h232" stroke="#c6a567" stroke-width="7"/>`)}
    ${tile(256, 256, `${screws}<rect x="14" y="15" width="228" height="98" rx="7" fill="none" stroke="${ink}" stroke-width="3"/><circle cx="51" cy="48" r="13" fill="${ink}"/><circle cx="102" cy="48" r="13" fill="${ink}"/><circle cx="153" cy="48" r="13" fill="${ink}"/><circle cx="204" cy="48" r="13" fill="${ink}"/>${text(128, 96, '영상  음향  전원', 24)}`)}
    ${tile(0, 384, `<rect x="15" y="17" width="226" height="94" rx="12" fill="#d9d4c6"/><path d="M22 30h212M22 44h212M22 58h212M22 72h212M22 86h212M22 100h212" stroke="${ink}" stroke-width="5"/><path d="M43 23v82m43-82v82m43-82v82m43-82v82m43-82v82" stroke="#a4ada8" stroke-width="2"/>`)}
    ${tile(256, 384, `${text(128, 48, '안전 점검 완료', 28)}${text(128, 91, '01 · 02 · 03', 26)}`)}
  </svg>`, 512, 512);
}

function sticker(cell, x, y, z, w, h, facing) {
  const part = decal(A, x, y, z, w, h, facing);
  const col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + 0.015 + part.uvs[i] * 0.97) / 2;
    part.uvs[i + 1] = (row + 0.025 + part.uvs[i + 1] * 0.95) / 4;
  }
  return part;
}

function wheel(sx, z, cy, level) {
  const x = sx * 0.53, P = [], N = [], U = [], IX = [], seg = 14;
  // The original uses 14 segments in this phase: radius .245, centre y .2388573.
  // Retain both its .49 depth and its exact ground contact.
  const profile = [[-0.065, 0.135], [-0.065, 0.215], [-0.049, 0.245], [0.049, 0.245], [0.065, 0.215], [0.065, 0.135]];
  for (let ring = 0; ring < profile.length; ring++) for (let k = 0; k <= seg; k++) {
    const a = k / seg * Math.PI * 2, [dx, r] = profile[ring];
    P.push(x + dx, cy + Math.sin(a) * r, z + Math.cos(a) * r);
    const axial = ring < 2 ? -1 : ring > 3 ? 1 : ring === 2 ? -0.35 : 0.35;
    const radial = ring < 2 || ring > 3 ? 0 : Math.sqrt(1 - axial * axial);
    N.push(axial, Math.sin(a) * radial, Math.cos(a) * radial);
    U.push(k / seg, ring / 5);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < seg; k++) {
    const a = j * (seg + 1) + k, b = a + seg + 1;
    IX.push(a, b + 1, a + 1, a, b, b + 1);
  }
  push(T, P, N, U, IX);
  tube(I, sx * 0.603, cy, z, 0.147, 0.018, 'x', 14);
  tube(C, sx * 0.618, cy, z, 0.043, 0.014, 'x', 14);
  tube(M, sx * 0.628, cy, z, 0.037, 0.004, 'x', 10);
  for (let i = 0; i < 3 + level; i++) {
    const angle = i / (3 + level) * Math.PI * 2;
    const p = box(C, sx * 0.626, cy + Math.sin(angle) * 0.067, z + Math.cos(angle) * 0.067, 0.007, 0.02, 0.075);
    transform(p, { rotX: -angle * 180 / Math.PI, about: [sx * 0.626, cy + Math.sin(angle) * 0.067, z + Math.cos(angle) * 0.067] });
  }
}

function cabin(source, floorY) {
  const { cabZ: z, cabDepth: depth, level } = source, height = 0.78 + level * 0.04, bottom = floorY + 0.525;
  const cab = soft(B, 0, bottom + height / 2, z, 0.9646, height, depth, 0.023);
  for (let i = 0; i < cab.positions.length; i += 3) {
    const u = (cab.positions[i + 1] - bottom) / height, t = (cab.positions[i + 2] - z + depth / 2) / depth;
    cab.positions[i + 2] += u * (0.19 - 0.27 * t);
    const scale = 1 - u * 0.27 / depth, slope = (0.19 - 0.27 * t) / height;
    const nz = cab.normals[i + 2] / scale, ny = cab.normals[i + 1] - slope * nz;
    const length = Math.hypot(cab.normals[i], ny, nz);
    cab.normals[i] /= length; cab.normals[i + 1] = ny / length; cab.normals[i + 2] = nz / length;
  }
  cab.box.min = [-0.4823, bottom, z - depth / 2]; cab.box.max = [0.4823, bottom + height, z + depth / 2];
  const y0 = bottom + 0.07, y1 = bottom + height - 0.06;
  const front0 = z - depth / 2 + 0.055, front1 = front0 + 0.16;
  const rear0 = z + depth / 2 - 0.055, rear1 = rear0 - 0.05;
  for (const sx of [-1, 1]) {
    const x = sx * 0.4883;
    const window = (z0, z1, z2, z3) => {
      const points = [[x, y0, z0], [x, y0, z1], [x, y1, z2], [x, y1, z3]];
      pane(sx > 0 ? points.reverse() : points, [sx, 0, 0]);
    };
    if (level === 1) {
      window(front0, z + 0.03, z + 0.03, front1);
      window(z + 0.08, rear0, rear1, z + 0.08);
    } else window(front0, rear0, rear1, front1);
  }
  const frontZ = (y) => z - depth / 2 + 0.19 * (y - bottom) / height - 0.008;
  const rearZ = (y) => z + depth / 2 - 0.08 * (y - bottom) / height + 0.008;
  pane([[0.414778, y0, frontZ(y0)], [-0.414778, y0, frontZ(y0)], [-0.414778, y1, frontZ(y1)], [0.414778, y1, frontZ(y1)]], [0, 0.19 / height, -1]);
  pane([[-0.414778, y0, rearZ(y0)], [0.414778, y0, rearZ(y0)], [0.414778, y1, rearZ(y1)], [-0.414778, y1, rearZ(y1)]], [0, 0.08 / height, 1]);
  // Wipers follow the inclined windshield; hinges and mirror arms keep their source locations.
  for (const sx of [-1, 1]) {
    const p = soft(K, sx * 0.21, y0 + 0.064, frontZ(y0 + 0.064) - 0.004, 0.25, 0.016, 0.011, 0.004);
    transform(p, { rotZ: sx * 9, about: [sx * 0.21, y0 + 0.064, frontZ(y0 + 0.064)] });
    soft(K, sx * 0.5373, floorY + 0.605, z - depth / 2 + 0.17, 0.11, 0.024, 0.024, 0.006);
    soft(B, sx * 0.6023, floorY + 0.625, z - depth / 2 + 0.17, 0.11, 0.08, 0.1, 0.016);
    soft(G, sx * 0.603, floorY + 0.625, z - depth / 2 + 0.222, 0.074, 0.048, 0.006, 0.008);
    soft(I, sx * 0.4876, floorY + 0.565, z, 0.035, 0.025, 0.16, 0.008);
    const handleZ = level === 1 ? z + depth * 0.29 : z + depth * 0.08;
    soft(K, sx * 0.498, floorY + 0.435, handleZ, 0.014, 0.032, 0.145, 0.009);
    soft(H, sx * 0.509, floorY + 0.435, handleZ, 0.013, 0.022, 0.118, 0.008);
    // Fine seams define the cab's lower door without turning it into another panel colour.
    box(M, sx * 0.531, floorY + 0.345, z + depth / 2 - 0.04, 0.003, 0.22, 0.008);
  }
}

function satellite(roofY, height, level) {
  tube(M, 0, roofY + 0.21, 0.48, 0.035, 0.42);
  soft(I, 0, roofY + 0.012, 0.48, 0.18, 0.024, 0.18, 0.018);
  for (let i = 0; i <= level; i++) {
    const x = 0.3 - i * 0.2;
    tube(M, x, roofY + 0.18, -0.15, 0.014, 0.36, 'y', 6);
    tube(K, x, roofY + 0.018, -0.15, 0.026, 0.036, 'y', 8);
  }
  const P = [], N = [], U = [], IX = [], seg = 24;
  const profile = [[0, -0.14], [0.35, -0.12], [0.72, -0.075], [1, -0.018], [1, 0], [0.65, -0.04], [0, -0.055]];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, [r, dy] = profile[j];
    P.push(Math.cos(a) * 0.39 * r, height + dy, 0.48 + Math.sin(a) * 0.28273 * r);
    const up = j >= 4 ? 1 : -1;
    N.push(Math.cos(a) * 0.25, up, Math.sin(a) * 0.25);
    U.push(i / seg, j / (profile.length - 1));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    IX.push(a, b + 1, a + 1, a, b, b + 1);
  }
  push(I, P, N, U, IX);
  // A small feed arm and its receiver sit within the original dish's outline.
  const arm = tube(M, -0.13, height - 0.122, 0.39, 0.009, 0.24, 'z', 6);
  transform(arm, { rotX: -26, about: [-0.13, height - 0.122, 0.39] });
  tube(H, -0.13, height - 0.071, 0.29, 0.025, 0.045, 'z', 8);
  // Two short, secured cable runs descend beside the mast rather than floating.
  tube(K, 0.044, roofY + 0.155, 0.48, 0.006, 0.29, 'y', 6);
  tube(K, 0.15, roofY + 0.012, 0.48, 0.006, 0.21, 'x', 6);
}

function ladder(roofY, height, level) {
  for (const x of [-0.36, 0.36]) {
    tube(M, x, roofY + 0.12, 0.15, 0.017, 1.45, 'z', 8);
    for (const z of [-0.575, 0.875]) {
      tube(M, x, roofY + 0.06, z, 0.012, 0.12, 'y', 6);
      soft(M, x, roofY + 0.007, z, 0.075, 0.014, 0.07, 0.006);
    }
  }
  for (let i = 0; i < 2 + level; i++) tube(M, 0, roofY + 0.12, -0.575 + (i + 1) * 1.45 / (3 + level), 0.012, 0.72, 'x', 6);
  const y = height - 0.018;
  for (const x of [-0.06, 0.3]) tube(M, x, y, 0.13, 0.018, 1.564, 'z', 8);
  for (let i = 0; i < 6 + 2 * level; i++) tube(M, 0.12, y, 0.76 - i * 1.26 / (5 + 2 * level), 0.012, 0.36, 'x', 6);
  // Two straps and little cam buckles explain how the ladder stays on its rack.
  for (const z of [-0.34, 0.63]) {
    soft(K, 0.12, y + 0.009, z, 0.386, 0.011, 0.032, 0.004);
    soft(H, 0.26, y + 0.008, z, 0.042, 0.019, 0.048, 0.005);
  }
}

// Uniform material textures can share UVs across curved-face seams. Welding these
// duplicates buys room for actual handles and hinges within the 6,000 point limit.
function weld() {
  for (const p of allParts()) {
    if (p.decal) continue;
    const P = [], N = [], U = [], map = new Map(), remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const position = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3);
      const key = [...position, ...normal].map(v => v.toFixed(7)).join(',');
      if (!map.has(key)) {
        map.set(key, P.length / 3); P.push(...position); N.push(...normal);
        U.push(position[0] * 2 + position[2] * 0.3, position[1] * 2 + position[2] * 0.8);
      }
      remap.push(map.get(key));
    }
    p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
  }
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw new Error('Unknown prp180 asset: ' + row.short);
  const service = row.short.includes('ladderrack'), { level, cargoZ, cargoDepth, wheelZ, cabZ, cabDepth } = source;
  const cy = 0.245 * Math.cos(Math.PI / 14), extra = level * 0.04, roofY = cy + 1.415 + extra;
  const cargoBack = cargoZ + cargoDepth / 2, cargoFront = cargoZ - cargoDepth / 2;
  soft(C, 0, cy + 0.049, 0, 0.7844, 0.12, (row.d - 0.135) * 0.86, 0.025);
  soft(B, 0, cy + 0.285, 0, 1.06, 0.32, row.d - 0.135, 0.035);
  soft(B, 0, cy + 0.385, cabZ, 1.06, 0.3, cabDepth / 0.96, 0.027);
  cabin(source, cy);
  // The source has coplanar paint and ivory roof faces. Tuck paint beneath the
  // original roof slab so its ivory colour stays stable from every direction.
  soft(B, 0, cy + 0.865 + extra / 2 - 0.019, cargoZ, 1.06, 1.1 + extra - 0.038, cargoDepth, 0.025);
  soft(I, 0, cy + 0.35, cargoZ, 1.1, 0.07, cargoDepth + 0.04, 0.011);
  soft(I, 0, roofY - 0.025, cargoZ, 1.085, 0.05, cargoDepth + 0.025, 0.014);
  for (let i = 0; i < 2 + level; i++) {
    const z = cargoBack - cargoDepth * (i + 0.5) / (2 + level);
    for (const sx of [-1, 1]) soft(I, sx * 0.538, cy + 0.81 + extra * 0.45, z, 0.022, (1.1 + extra) * 0.77, 0.025, 0.006);
  }
  // Original rear doors, full-height latch rods and central seam.
  box(M, 0, cy + 0.865 + extra / 2, cargoBack + 0.012, 0.018, (1.1 + extra) * 0.9, 0.016);
  for (const sx of [-1, 1]) {
    tube(M, sx * 0.2332, cy + 0.875 + extra / 2, cargoBack + 0.026, 0.012, 0.84 + extra, 'y', 8);
    for (const y of [cy + 0.55, roofY - 0.19]) {
      soft(M, sx * 0.474, y, cargoBack + 0.018, 0.075, 0.032, 0.025, 0.006);
      tube(H, sx * 0.48, y, cargoBack + 0.032, 0.008, 0.004, 'z', 6);
    }
    soft(K, sx * 0.12, cy + 0.72, cargoBack + 0.015, 0.13, 0.04, 0.012, 0.007);
    soft(H, sx * 0.12, cy + 0.722, cargoBack + 0.027, 0.11, 0.019, 0.021, 0.006);
  }
  sticker(4, 0, roofY - 0.22, cargoBack + 0.03, 0.35, 0.175, '+z');
  for (const end of [-1, 1]) {
    soft(B, 0, cy + 0.28, end * (row.d / 2 - 0.085), 1.06, 0.23, 0.14, 0.025);
    soft(M, 0, cy + 0.175, end * (row.d / 2 - 0.0425), 0.954, 0.08, 0.07, 0.016);
    sticker(2, 0, cy + 0.27, end * (row.d / 2 - 0.012), 0.35, 0.115, end < 0 ? '-z' : '+z');
    for (const sx of [-1, 1]) {
      soft(end < 0 ? F : R, sx * 0.3392, cy + 0.325, end * (row.d / 2 - 0.0125), 0.17, 0.09, 0.025, 0.014);
    }
  }
  sticker(6, 0, cy + 0.47, -row.d / 2 + 0.018, 0.50, 0.12, '-z');
  for (const sx of [-1, 1]) {
    for (const z of [-wheelZ, wheelZ]) wheel(sx, z, cy, level);
    const facing = sx > 0 ? '+x' : '-x';
    const labelZ = level === 1 ? cargoZ - cargoDepth / 6 : cargoZ;
    sticker(service ? 1 : 0, sx * 0.532, roofY - 0.32, labelZ, level === 2 ? 0.39 : 0.53, 0.23, facing);
    // Small lower access panel is painted the same colour as its surrounding body.
    const panelZ = cargoFront + cargoDepth * 0.22;
    soft(M, sx * 0.532, cy + 0.62, panelZ, 0.01, 0.18, 0.28, 0.012);
    soft(B, sx * 0.54, cy + 0.62, panelZ, 0.012, 0.155, 0.253, 0.011);
    sticker(service ? 3 : 5, sx * 0.547, cy + 0.62, panelZ, 0.22, 0.115, facing);
    sticker(7, sx * 0.533, cy + 0.51, cargoBack - 0.18, 0.20, 0.10, facing);
  }
  if (service) ladder(roofY, row.h, level); else satellite(roofY, row.h, level);
  weld();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  const glassColor = hex(source.glass);
  const textures = [
    await paintTexture(PALETTE.white, { size: 64, chips: 1, seed: 180 }),
    await metalTexture(PALETTE.steel, { size: 64, seed: 180 }),
    await atlas(),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${glassColor}"/><path d="M-24 112L76-8h18L-6 112zM48 136L148 16v9L57 136z" fill="${hex(source.glass.map(v => Math.min(1, v * 1.09)))}"/></svg>`, 128, 128),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#ffffff"/><path d="M6 0v64M19 0v64M32 0v64M45 0v64M58 0v64" stroke="#f1f1f1" stroke-width="2"/><path d="M0 13h64M0 51h64" stroke="#fafafa" stroke-width="2"/></svg>', 64, 64),
  ];
  return {
    materials: [
      tint('Original body paint', source.body, 0, PALETTE.white),
      tint('Original ivory roof and mouldings', source.ivory, 0, PALETTE.white),
      tint('Original blue-grey metal', source.frame, 1, PALETTE.steel),
      tint('Original dark rubber', source.tire), tint('Original chassis', source.chassis),
      tint('Original dark mirror arms and seals', source.dark),
      tint('Original ivory handles', source.handle, 0, PALETTE.white),
      tint('Original warm ribbed headlights', source.head, 4), tint('Original red ribbed tail lamps', source.tail, 4),
      { name: 'Opaque original blue glazing', texture: 3 }, { name: 'Shared Korean equipment labels', texture: 2 },
    ],
    textures,
    bake: { far: 0.17, strength: 0.26 },
  };
}
