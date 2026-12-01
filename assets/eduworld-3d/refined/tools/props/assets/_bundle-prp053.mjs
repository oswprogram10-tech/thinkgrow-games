// 유아·놀이 가구 bundle: low play tables and small nursery cribs.
// The silhouettes stay faithful to the catalogue originals; the small hardware, labels,
// padded pieces and edge details make them read as cared-for classroom furniture.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, fabricTexture, labelTexture } from '../../style.mjs';
import { originalColors } from './_bundle-prp053-materials.mjs';

const M = { wood: 0, frame: 1, accent: 2, metal: 3, rubber: 4, fabric: 5, label: 6 };

const rgba = (c) => [...c.map((v) => v / 255), 1];

// Low-resolution rounded geometry is deliberate: the game's baked vertex shade does the soft work.
function b(mat, x, y, z, w, h, d, r = 0.012, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.10, uv: 0.8, ...options });
}
function c(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 8, bevel: Math.min(radius * 0.2, length * 0.12), caps: true, uv: 0.35, res: 0.08, ...options });
}
function screw(x, y, z, facing = 'up', size = 0.018) {
  c(M.metal, x, y, z, size, 0.006, facing === 'up' ? 'y' : facing === '+z' || facing === '-z' ? 'z' : 'x', { seg: 8, bevel: 0 });
}
function tag(x, y, z, w, h, facing = '+z') {
  decal(M.label, x, y, z, w, h, facing);
}

function ovalTop(mat, W, H, D, thickness, radius = 0.035) {
  const bottom = H - thickness, bevel = Math.min(radius, thickness / 2, D / 2 - 0.01);
  const profile = [];
  for (let i = 0; i <= 4; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * i / 4;
    profile.push([W / 2 - bevel + bevel * Math.cos(a), D / 2 - bevel + bevel * Math.cos(a), bottom + bevel + bevel * Math.sin(a), Math.cos(a), Math.sin(a)]);
  }
  profile.push([W / 2, D / 2, H - bevel, 1, 0]);
  for (let i = 1; i <= 4; i++) {
    const a = Math.PI / 2 * i / 4;
    profile.push([W / 2 - bevel + bevel * Math.cos(a), D / 2 - bevel + bevel * Math.cos(a), H - bevel + bevel * Math.sin(a), Math.cos(a), Math.sin(a)]);
  }
  const positions = [], normals = [], uvs = [], indices = [], n = 40;
  for (const [rx, rz, y, radialNormal, verticalNormal] of profile) for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, x = rx * Math.cos(a), z = rz * Math.sin(a);
    positions.push(x, y, z);
    const nx = Math.cos(a) / Math.max(rx, 1e-4), nz = Math.sin(a) / Math.max(rz, 1e-4);
    const nl = Math.hypot(nx * radialNormal, nz * radialNormal, verticalNormal) || 1;
    normals.push(nx * radialNormal / nl, verticalNormal / nl, nz * radialNormal / nl);
    uvs.push((a * (W + D) / 2) / 1.1, y / 1.1);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < n; i++) {
    const k = j * (n + 1) + i, next = k + n + 1;
    indices.push(k, next, next + 1, k, next + 1, k + 1);
  }
  const cap = (rx, rz, y, top) => {
    const center = positions.length / 3;
    positions.push(0, y, 0); normals.push(0, top ? 1 : -1, 0); uvs.push(0.5, 0.5);
    const source = (top ? profile.length - 1 : 0) * (n + 1), base = positions.length / 3;
    for (let i = 0; i < n; i++) {
      const x = positions[source * 3 + i * 3], z = positions[source * 3 + i * 3 + 2];
      positions.push(x, y, z); normals.push(0, top ? 1 : -1, 0); uvs.push(x / 1.1, z / 1.1);
    }
    for (let i = 0; i < n; i++) {
      const a = base + i, b = base + (i + 1) % n;
      indices.push(center, ...(top ? [b, a] : [a, b]));
    }
  };
  cap(profile[0][0], profile[0][1], bottom, false);
  cap(profile.at(-1)[0], profile.at(-1)[1], H, true);
  const part = { material: mat, positions, normals, uvs, indices, box: { min: [-W / 2, bottom, -D / 2], max: [W / 2, H, D / 2] } };
  allParts().push(part);
}

const TABLE_LOOKS = [
  { frame: P.teal, accent: P.peach, wood: 'birch', label: ['놀이 테이블', '함께 만들어요'], seed: 41 },
  { frame: P.sky, accent: P.butter, wood: 'oak', label: ['놀이 테이블', '차곡차곡'], seed: 47 },
  { frame: P.mint, accent: P.blush, wood: 'pine', label: ['놀이 테이블', '나눠 써요'], seed: 53 },
];
const CRIB_LOOKS = [
  { frame: P.sage, accent: P.sky, wood: 'oak', mattress: P.sky, label: ['꿈나라', '안전하게'], seed: 61 },
  { frame: P.peach, accent: P.lilac, wood: 'oak', mattress: P.blush, label: ['포근한 낮잠', '잘 자요'], seed: 67 },
  { frame: P.mint, accent: P.butter, wood: 'pine', mattress: P.sage, label: ['아기 침대', '토닥토닥'], seed: 73 },
];

function tableBasic(row, look) {
  const { w: W, d: D, h: H } = row, top = 0.040, legTop = H - top;
  // The original is a simple four-legged low square table: retain that open underside.
  b(M.wood, 0, H - top / 2, 0, W, top, D, 0.026, { seg: 2, res: 0.12, uv: 1.2 });
  b(M.accent, 0, legTop - 0.018, D / 2 - 0.025, W - 0.14, 0.026, 0.032, 0.008, { res: 0.20 });
  b(M.accent, 0, legTop - 0.018, -D / 2 + 0.025, W - 0.14, 0.026, 0.032, 0.008, { res: 0.20 });
  const lx = W / 2 - 0.080, lz = D / 2 - 0.080, tube = 0.045, foot = 0.022;
  for (const x of [-lx, lx]) for (const z of [-lz, lz]) {
    b(M.frame, x, (foot + legTop) / 2, z, tube, legTop - foot, tube, 0.010, { res: 0.16 });
    b(M.rubber, x, foot / 2, z, tube + 0.010, foot, tube + 0.010, 0.006, { res: 0.20 });
    screw(x, legTop - 0.012, z, 'up', 0.012);
  }
  // low side stretchers make the little table feel stable without changing its airy original layout
  for (const z of [-lz, lz]) b(M.frame, 0, 0.115, z, W - 0.18, 0.026, 0.026, 0.007, { res: 0.18 });
  for (const x of [-lx, lx]) b(M.frame, x, 0.145, 0, 0.026, 0.026, D - 0.18, 0.007, { res: 0.18 });
  // child-sized rounded corner bumpers and a friendly identification card
  for (const x of [-1, 1]) for (const z of [-1, 1]) c(M.accent, x * (W / 2 - 0.038), H - 0.006, z * (D / 2 - 0.038), 0.012, 0.008, 'y', { seg: 8, bevel: 0 });
  tag(W * 0.18, H, D / 2 - 0.055, Math.min(0.28, W * 0.30), 0.075, 'up');
  tag(0, legTop - 0.018, D / 2 - 0.043, Math.min(0.29, W * 0.30), 0.050, '+z');
}

function tableModule(row, look) {
  const { w: W, d: D, h: H } = row, top = 0.042, lower = 0.025;
  b(M.wood, 0, H - top / 2, 0, W, top, D, 0.028, { seg: 2, res: 0.12, uv: 1.3 });
  // The original's two solid side cheeks and low rear shelf remain the dominant silhouette.
  const panelW = 0.125, panelH = H - top - lower, px = W / 2 - panelW / 2 - 0.065;
  for (const x of [-px, px]) {
    b(M.frame, x, lower + panelH / 2, 0, panelW, panelH, D - 0.105, 0.018, { res: 0.12 });
    b(M.accent, x, lower + 0.055, D / 2 - 0.082, panelW + 0.010, 0.030, 0.030, 0.008, { res: 0.16 });
    for (const z of [-D / 2 + 0.11, D / 2 - 0.11]) b(M.rubber, x, 0.012, z, 0.070, 0.024, 0.070, 0.010, { res: 0.14 });
    for (const z of [-D / 2 + 0.105, D / 2 - 0.105]) screw(x, H - 0.064, z, 'up', 0.013);
  }
  b(M.frame, 0, 0.145, -D / 2 + 0.080, W - 0.21, 0.070, 0.035, 0.010, { res: 0.14 });
  b(M.accent, 0, 0.225, -D / 2 + 0.080, W - 0.25, 0.022, 0.020, 0.006, { res: 0.18 });
  // a second, inset module rail is visible beneath the open front
  b(M.frame, 0, 0.285, 0, W - 0.30, 0.024, 0.025, 0.006, { res: 0.18 });
  tag(0, H, D / 2 - 0.060, Math.min(0.31, W * 0.29), 0.075, 'up');
  tag(0, 0.183, D / 2 - 0.047, Math.min(0.34, W * 0.31), 0.052, '+z');
  // visible panel fasteners and a small coloured divider stripe
  for (const x of [-px, px]) for (const z of [-D / 2 + 0.060, D / 2 - 0.060]) screw(x, 0.31, z, z > 0 ? '+z' : '-z', 0.011);
}

function tableReinforced(row, look) {
  const { w: W, d: D, h: H } = row, top = 0.046, railY = 0.125;
  // Keep the original's low, oval play surface and its two end-frame supports.
  ovalTop(M.wood, W, H, D, top, 0.035);
  const lx = W / 2 - 0.080, lz = D / 2 - 0.085, tube = 0.044;
  for (const x of [-lx, lx]) for (const z of [-lz, lz]) {
    b(M.frame, x, (0.025 + H - top) / 2, z, tube, H - top - 0.025, tube, 0.010, { res: 0.15 });
    b(M.rubber, x, 0.0125, z, tube + 0.012, 0.025, tube + 0.012, 0.006, { res: 0.18 });
    c(M.metal, x, H - 0.083, z, 0.012, 0.010, 'y', { seg: 8, bevel: 0 });
  }
  for (const z of [-lz, lz]) {
    b(M.frame, 0, railY, z, W - 0.18, 0.032, 0.030, 0.007, { res: 0.16 });
    b(M.accent, 0, railY + 0.030, z, W - 0.28, 0.018, 0.024, 0.006, { res: 0.18 });
  }
  for (const x of [-lx, lx]) b(M.frame, x, railY + 0.01, 0, 0.030, 0.032, D - 0.20, 0.007, { res: 0.16 });
  // split line, two little inspection marks, and a front rail badge
  decal(M.accent, 0, H, 0, 0.008, D * 0.56, 'up');
  for (const x of [-W * 0.25, W * 0.25]) screw(x, H - 0.003, -D * 0.22, 'up', 0.012);
  tag(0, railY + 0.055, D / 2 - 0.046, Math.min(0.32, W * 0.32), 0.050, '+z');
  tag(0, H, D * 0.22, Math.min(0.26, W * 0.25), 0.060, 'up');
}

function playTable(row, look, kind) {
  if (kind === 1) tableModule(row, look);
  else if (kind === 2) tableReinforced(row, look);
  else tableBasic(row, look);
}

function crib(row, look, kind) {
  const { w: W, d: D, h: H } = row;
  const footH = 0.080, baseY = 0.145, mattressBottom = 0.235, mattressH = 0.075;
  const postX = W / 2 - 0.040, postZ = D / 2 - 0.040, railTop = H;
  const sideRailZ = D / 2 - 0.030, sideRailW = W - 0.075;
  const cb = (mat, x, y, z, w, h, d, r = 0.012, options = {}) =>
    b(mat, x, y, z, w, h, d, r, { ...options, res: Math.max(options.res ?? 0.10, 0.60) });
  // Four short feet, a substantial lower frame, and the two solid end panels are the original crib's structure.
  for (const x of [-postX, postX]) for (const z of [-postZ, postZ]) {
    cb(M.wood, x, footH / 2, z, 0.052, footH, 0.052, 0.010, { res: 0.14 });
    cb(M.accent, x, footH + 0.018, z, 0.062, 0.024, 0.062, 0.008, { res: 0.16 });
  }
  for (const z of [-sideRailZ, sideRailZ]) cb(M.wood, 0, baseY, z, sideRailW, 0.105, 0.060, 0.012, { res: 0.12 });
  for (const x of [-postX, postX]) cb(M.wood, x, baseY, 0, 0.060, 0.105, D - 0.075, 0.012, { res: 0.12 });
  const endLower = 0.18, endUpper = railTop - 0.020;
  for (const x of [-W / 2 + 0.028, W / 2 - 0.028]) {
    cb(M.wood, x, (endLower + endUpper) / 2, 0, 0.056, endUpper - endLower, D - 0.105, 0.014, { seg: 1, res: 0.13, uv: 3.0 });
    // recessed panel line on each head/foot board
    cb(M.accent, x + (x < 0 ? 0.029 : -0.029), 0.49, 0, 0.004, 0.36, D - 0.28, 0.002, { res: 0.20 });
  }
  // padded mattress, pillow and a folded blanket give the otherwise open crib a believable use.
  cb(M.fabric, 0, mattressBottom + mattressH / 2, 0, W - 0.125, mattressH, D - 0.145, 0.022, { seg: 2, res: 0.11, uv: 0.65 });
  cb(M.fabric, 0, mattressBottom + mattressH + 0.020, -D / 2 + 0.155, W - 0.24, 0.038, 0.19, 0.018, { seg: 2, res: 0.08, uv: 0.45 });
  const quiltY = mattressBottom + mattressH + 0.018, quiltX = W * 0.19, quiltZ = D * 0.20, quiltW = W * 0.34, quiltD = D * 0.24;
  cb(M.accent, quiltX, quiltY, quiltZ, quiltW, 0.033, quiltD, 0.016, { seg: 2, res: 0.09, uv: 0.5 });
  // Fine raised piping and two quilting lines make the folded cover feel padded rather than blocky.
  for (const sx of [-1, 1]) cb(M.accent, quiltX + sx * (quiltW / 2 - 0.012), quiltY + 0.0185, quiltZ, 0.006, 0.004, quiltD * 0.88, 0.002, { res: 0.12 });
  for (const sz of [-1, 1]) cb(M.accent, quiltX, quiltY + 0.0185, quiltZ + sz * quiltD * 0.22, quiltW * 0.88, 0.004, 0.006, 0.002, { res: 0.12 });
  // Front and back long rails: eight safe rounded slats each, with the familiar high top rail.
  for (const z of [-sideRailZ, sideRailZ]) {
    cb(M.wood, 0, railTop - 0.022, z, sideRailW, 0.044, 0.060, 0.014, { res: 0.12 });
    cb(M.wood, 0, 0.205, z, sideRailW, 0.055, 0.060, 0.010, { res: 0.12 });
    const count = kind === 1 ? 7 : 8;
    for (let i = 0; i < count; i++) {
      const x = -sideRailW / 2 + 0.065 + (sideRailW - 0.13) * i / (count - 1);
      cb(M.frame, x, (0.285 + railTop - 0.044) / 2, z, 0.024, railTop - 0.044 - 0.285, 0.030, 0.009, { res: 0.13 });
      if ((i + kind) % 2 === 0) screw(x, railTop - 0.038, z + (z > 0 ? -0.018 : 0.018), z > 0 ? '+z' : '-z', 0.009);
    }
  }
  // End-post caps and two small safety plates are visible from the catalogue's front three-quarter view.
  for (const x of [-postX, postX]) for (const z of [-postZ, postZ]) {
    c(M.accent, x, railTop - 0.010, z, 0.022, 0.014, 'y', { seg: 8, bevel: 0 });
    screw(x, 0.255, z + (z > 0 ? -0.018 : 0.018), z > 0 ? '+z' : '-z', 0.010);
  }
  tag(0, railTop - 0.11, sideRailZ - 0.032, 0.22, 0.075, '+z');
  tag(0, railTop - 0.11, -sideRailZ + 0.032, 0.22, 0.075, '-z');
}

export default async function make(row) {
  const isCrib = row.short.includes('crib');
  const kind = row.short.includes('-003-') ? 1 : row.short.includes('-002-') ? 2 : 0;
  const look = (isCrib ? CRIB_LOOKS : TABLE_LOOKS)[kind];
  const source = originalColors(row.short);
  if (isCrib) crib(row, look, kind);
  else playTable(row, look, kind);
  const textures = [
    isCrib
      ? await woodTexture({ ...WOODS.oak, base: source.wood }, { seed: 461, size: 256 })
      : await paintTexture(source.top, { seed: 401, size: 256, chips: 1 }),
    isCrib
      ? await woodTexture({ ...WOODS.oak, base: source.wood }, { seed: 461, size: 256 })
      : await paintTexture(source.frame, { seed: 402, size: 128, chips: 1 }),
    await paintTexture(look.accent, { seed: look.seed + 2, size: 128, chips: 0.99 }),
    await metalTexture(P.steel, { seed: look.seed + 3, size: 128 }),
    await fabricTexture(isCrib ? source.bedding : P.cream, { seed: look.seed + 4, size: 128 }),
    await labelTexture([
      { text: look.label[0], size: 34, color: '#5d5144' },
      { text: look.label[1], size: 27, color: '#b86d67' },
    ], { out: [256, 112], border: '#e7a3a3' }),
  ];
  return {
    materials: [
      { name: isCrib ? 'Original natural wood' : 'Original ivory tabletop', texture: 0 },
      { name: isCrib ? 'Original wooden bars' : 'Original light-blue frame', texture: 1 },
      { name: 'Play accent', texture: 2 },
      { name: 'Brushed hardware', texture: 3 },
      { name: 'Rubber feet', color: rgba([92, 88, 84]) },
      { name: 'Soft fabric', texture: 4 },
      { name: 'Korean label', texture: 5 },
    ],
    textures,
  };
}
