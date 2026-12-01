// Shared construction helpers for the compact ironing-board and wall-bench bundle.
// The original silhouettes stay recognizable: oval folding boards and a wall-mounted
// timber back with a forward-folding upholstered seat.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, fabricTexture, paintTexture, metalTexture, labelTexture } from '../../style.mjs';
import { ORIGINAL_COLORS } from './_bundle-prp057-materials.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;

function b(mat, x, y, z, w, h, d, r = 0.01, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 1, uv: 0.45, ...options });
}

function c(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 8, res: 1, ...options });
}

// A low-cost rounded tube between arbitrary points. The kit's cylinder is vertical;
// rotating it keeps the diagonal legs and folding brackets genuinely connected.
function link(mat, a, end, radius = 0.012, seg = 8) {
  const v = end.map((n, i) => n - a[i]), length = Math.hypot(...v) || 1;
  const p = c(mat, 0, 0, 0, radius, length, 'y', { seg });
  return transform(p, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + end[i]) / 2),
  });
}

// Rounded oval slab with outer side walls at the exact requested rx/rz.
function ovalPad(mat, cx, bottom, top, rx, rz, bevel = 0.008, segments = 32) {
  const rings = [
    [bevel, bottom], [0, bottom + bevel], [0, top - bevel], [bevel, top],
  ];
  const P3 = [], N = [], U = [], I = [];
  for (const [inset, y] of rings) for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
    const nx = co / rx, nz = si / rz, nl = Math.hypot(nx, nz);
    P3.push(cx + (rx - inset) * co, y, (rz - inset) * si);
    const radial = inset === 0 ? 1 : (y === bottom || y === top ? 0.707 : 0.707);
    N.push((nx / nl) * radial, y === bottom ? -radial : y === top ? radial : 0, (nz / nl) * radial);
    U.push((co + 1) * 0.5, (si + 1) * 0.5);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < segments; i++) {
    const a = r * (segments + 1) + i, d = a + segments + 1;
    I.push(a, d, a + 1, a + 1, d, d + 1);
  }
  const topCenter = P3.length / 3; P3.push(cx, top, 0); N.push(0, 1, 0); U.push(0.5, 0.5);
  const bottomCenter = P3.length / 3; P3.push(cx, bottom, 0); N.push(0, -1, 0); U.push(0.5, 0.5);
  const last = (rings.length - 1) * (segments + 1);
  for (let i = 0; i < segments; i++) {
    I.push(last + i, topCenter, last + i + 1);
    I.push(i + 1, bottomCenter, i);
  }
  const min = [0, 1, 2].map((k) => Math.min(...P3.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...P3.filter((_, i) => i % 3 === k)));
  const part = { material: mat, positions: P3, normals: N, uvs: U, indices: I, box: { min, max } };
  allParts().push(part); return part;
}

function ovalPiping(mat, cx, y, rx, rz, radius, segments = 32) {
  const sides = 5, P3 = [], N = [], U = [], I = [];
  for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
    const nx = co / rx, nz = si / rz, nl = Math.hypot(nx, nz);
    for (let j = 0; j <= sides; j++) {
      const q = j / sides * Math.PI * 2, radial = Math.cos(q), up = Math.sin(q);
      P3.push(cx + rx * co + (nx / nl) * radial * radius, y + up * radius, rz * si + (nz / nl) * radial * radius);
      N.push((nx / nl) * radial, up, (nz / nl) * radial); U.push(i / segments * 4, j / sides);
    }
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, d = a + sides + 1;
    I.push(a, a + 1, d, a + 1, d + 1, d);
  }
  const min = [0, 1, 2].map((k) => Math.min(...P3.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...P3.filter((_, i) => i % 3 === k)));
  const part = { material: mat, positions: P3, normals: N, uvs: U, indices: I, box: { min, max } };
  allParts().push(part); return part;
}

function careLabel(mat, x, y, z, w, h, text, facing = 'up') {
  return decal(mat, x, y, z, w, h, facing);
}

function ironingVariant(row) {
  if (/-003-v1$/.test(row.short) || String(row.name).includes('다단')) return 2;
  if (/-002-v1$/.test(row.short) || String(row.name).includes('보강')) return 1;
  return 0;
}

function benchVariant(row) {
  if (/-003-v1$/.test(row.short) || String(row.name).includes('다단')) return 2;
  if (/-002-v1$/.test(row.short) || String(row.name).includes('보강')) return 1;
  return 0;
}

export async function makeIroning(row) {
  const { w: W, d: D, h: H } = row, variant = ironingVariant(row);
  const COVER = 0, FRAME = 1, BINDING = 2, STEEL = 3, RUBBER = 4, LABEL = 5;
  const frames = [P.teal, P.sky, P.mint];
  const cover = ORIGINAL_COLORS[row.short]?.cover ?? P.ivory, frame = frames[variant];
  const cx = -W * 0.10, rx = W * 0.40, rz = D / 2;
  const small = { seg: 1, res: 1, uv: 0.24 };

  // Upholstered oval, welted edge, and a second raised seam make the working surface read at once.
  ovalPad(FRAME, cx, H - 0.058, H - 0.038, rx - 0.004, rz - 0.004, 0.005, 28);
  ovalPad(COVER, cx, H - 0.044, H, rx, rz, 0.009, 32);
  ovalPiping(BINDING, cx, H - 0.008, rx - 0.006, rz - 0.006, 0.0035, 28);
  if (variant === 1) {
    // Reinforced split cover: two short stitched bars on the underside and a visible centre seam.
    b(BINDING, cx, H - 0.001, 0, 0.006, 0.002, D * 0.56, 0.001, small);
  } else if (variant === 2) {
    b(BINDING, cx - W * 0.055, H - 0.001, 0, 0.004, 0.002, D * 0.50, 0.001, small);
    b(BINDING, cx + W * 0.055, H - 0.001, 0, 0.004, 0.002, D * 0.50, 0.001, small);
  }

  // Paired X frames retain the original folding mechanism and leave generous open space underneath.
  const legY = 0.028, topY = H - 0.057, footA = cx - W * 0.27, footB = cx + W * 0.25;
  for (const side of [-1, 1]) {
    const zz = side * D * 0.25;
    link(FRAME, [footA, legY, zz], [footB, topY, zz], 0.014);
    link(FRAME, [footB, legY, zz * 0.72], [footA, topY, zz * 0.72], 0.014);
    for (const fx of [footA, footB]) {
      b(RUBBER, fx, 0.018, side * D * 0.25, W * 0.065, 0.036, D * 0.19, 0.007, small);
      box(RUBBER, fx, 0.004, side * D * 0.25, W * 0.052, 0.008, D * 0.14);
    }
    c(STEEL, cx, H * 0.46, side * D * 0.385, 0.022, 0.018, 'z', { seg: 8, res: 1 });
    c(RUBBER, cx, H * 0.46, side * D * 0.398, 0.012, 0.006, 'z', { seg: 8, res: 1 });
  }
  for (const x of [footA, footB]) b(FRAME, x, topY - 0.012, 0, W * 0.035, 0.025, D * 0.72, 0.004, small);
  // Height selector rail, release paddle, and small adjustment marks beneath the board.
  b(STEEL, cx + W * 0.16, H - 0.073, 0, W * 0.22, 0.012, D * 0.13, 0.003, small);
  for (let i = 0; i < 5; i++) b(STEEL, cx + W * (0.085 + i * 0.035), H - 0.084, 0, 0.008, 0.022, D * 0.15, 0.002, small);
  b(FRAME, cx + W * 0.25, H - 0.102, D * 0.12, W * 0.07, 0.018, D * 0.11, 0.005, small);
  if (variant === 1) {
    b(STEEL, cx - W * 0.20, H - 0.067, 0, W * 0.24, 0.014, D * 0.12, 0.003, small);
    for (const x of [cx - W * 0.27, cx - W * 0.13]) c(STEEL, x, H - 0.076, D * 0.09, 0.009, 0.018, 'z', { seg: 8, res: 1 });
  }

  // The original (+x) iron rest remains outside the oval, with two rails, crossbar, and heat-safe pads.
  const rackStart = W * 0.30, rackEnd = W / 2, rackY = H - 0.052;
  for (const zz of [-D * 0.25, D * 0.25]) c(FRAME, (rackStart + rackEnd) / 2, rackY, zz, 0.010, rackEnd - rackStart, 'x', { seg: 8, res: 1, uv: 0.2 });
  b(FRAME, rackEnd - 0.011, rackY, 0, 0.022, 0.018, D * 0.56, 0.004, small);
  for (const x of [rackStart + (rackEnd - rackStart) * 0.30, rackStart + (rackEnd - rackStart) * 0.70]) {
    c(STEEL, x, rackY + 0.007, 0, 0.0045, D * 0.44, 'z', { seg: 8, res: 1 });
    b(RUBBER, x, rackY + 0.015, 0, W * 0.035, 0.009, D * 0.16, 0.003, small);
  }
  if (variant === 2) {
    // Modular version adds a short second crossbar and two positive locking tabs.
    b(FRAME, rackEnd - 0.023, rackY - 0.024, 0, 0.016, 0.012, D * 0.42, 0.003, small);
    for (const zz of [-D * 0.25, D * 0.25]) c(STEEL, rackStart + 0.035, rackY - 0.012, zz, 0.006, 0.035, 'x', { seg: 8, res: 1 });
  }

  careLabel(LABEL, cx + W * 0.15, H + 0.0003, D * 0.10, W * 0.17, D * 0.27, '다림질', 'up');
  return {
    materials: [
      { name: 'Woven ironing cover', texture: 0 },
      { name: 'Pastel folding frame', texture: 1 },
      { name: 'Sewn piping', texture: 2 },
      { name: 'Brushed steel hardware', texture: 3 },
      { name: 'Rubber feet and heat pads', color: rgba(P.charcoal) },
      { name: 'Korean care label', texture: 4 },
    ],
    textures: [
      await fabricTexture(cover, { size: 128, seed: 570 }),
      await paintTexture(frame, { size: 128, seed: 580 + variant, chips: 0.995, under: P.steel }),
      await fabricTexture(cover, { size: 96, seed: 590 }),
      await metalTexture(P.steel, { size: 96, seed: 600 + variant }),
      await labelTexture([{ text: '다림질', size: 50, color: ink(P.navy) }], { width: 220, height: 100, out: [192, 88], paper: ink(P.ivory), border: ink(frame), radius: 10 }),
    ],
  };
}

export async function makeBench(row) {
  const { w: W, d: D, h: H } = row, variant = benchVariant(row);
  const WOOD = 0, CUSHION = 1, METAL = 2, RUBBER = 3, LABEL = 4, ACCENT = 5;
  const original = ORIGINAL_COLORS[row.short];
  // The blue bench was approved as-is. Correct the other two from their own
  // sampled materials, including the timber, rather than tinting a sibling.
  const cushion = variant === 0 ? P.sky : original.seat;
  const wood = variant === 0 ? 'oak' : { base: original.wood, grain: WOODS.oak.grain };
  const metal = variant === 0 ? P.teal : original.frame;
  const seam = variant === 0 ? P.mint : cushion.map((v) => v * 0.94);
  const backD = Math.min(0.062, D * 0.16), frontZ = D / 2;
  const startZ = -D / 2 + backD + 0.004, seatD = frontZ - startZ, seatTop = H * 0.74, seatT = H * 0.19;
  const seatW = W - 0.018;
  const compact = { seg: 1, res: 1, uv: 0.5 };

  // Full-height rear board is the original wall mounting panel; the forward cushion folds over it.
  b(WOOD, 0, H / 2, -D / 2 + backD / 2, W, H, backD, 0.012, compact);
  b(WOOD, 0, H - 0.017, -D / 2 + backD + 0.009, W - 0.024, 0.034, 0.026, 0.006, compact);
  b(WOOD, 0, seatTop - seatT / 2 - 0.014, startZ + seatD / 2, seatW, 0.028, seatD, 0.009, compact);

  const gap = variant === 1 ? 0.014 : variant === 2 ? 0.010 : 0;
  if (gap) {
    const cw = (seatW - gap) / 2;
    for (const sx of [-1, 1]) b(CUSHION, sx * (cw + gap) / 2, seatTop - seatT / 2, startZ + seatD / 2, cw, seatT, seatD, 0.022, compact);
    b(ACCENT, 0, seatTop - 0.003, startZ + seatD / 2, 0.006, 0.006, seatD * 0.88, 0.002, compact);
  } else {
    b(CUSHION, 0, seatTop - seatT / 2, startZ + seatD / 2, seatW, seatT, seatD, 0.022, compact);
    // A subtle front piping strip and a centre stitch keep the single pad from reading as a plain box.
    b(ACCENT, 0, seatTop - 0.003, frontZ - 0.022, seatW * 0.80, 0.006, 0.004, 0.002, compact);
  }
  if (variant === 2) {
    // Reinforced/divided variant: a visible underside spine and end brackets.
    b(METAL, 0, seatTop - seatT - 0.012, startZ + seatD * 0.48, 0.035, 0.020, seatD * 0.88, 0.005, compact);
    for (const sx of [-1, 1]) b(METAL, sx * (W * 0.37), seatTop - seatT - 0.015, startZ + seatD * 0.48, 0.040, 0.026, seatD * 0.72, 0.006, compact);
  }

  // Two folding triangular brackets, hinges, wall plates, and capped contact points.
  const bracketXs = [-W * 0.31, W * 0.31], wallZ = -D / 2 + backD + 0.006, underY = seatTop - seatT - 0.02;
  for (const x of bracketXs) {
    link(METAL, [x, 0.075, wallZ], [x, underY, frontZ - 0.035], 0.012);
    link(METAL, [x, underY, frontZ - 0.035], [x, underY - 0.005, wallZ + 0.035], 0.010);
    b(METAL, x, 0.105, wallZ + 0.012, 0.13, 0.16, 0.024, 0.006, compact);
    c(METAL, x, seatTop - seatT - 0.005, wallZ + 0.017, 0.018, 0.11, 'x', { seg: 8, res: 1 });
    b(RUBBER, x, underY - 0.012, frontZ - 0.040, 0.056, 0.018, 0.046, 0.008, compact);
    for (const y of [0.095, 0.145]) c(METAL, x, y, -D / 2 + backD + 0.002, 0.010, 0.006, 'z', { seg: 8, res: 1 });
  }
  // Small service screws on the panel and two seat-edge retainers are visible from both viewpoints.
  for (const x of [-W * 0.41, W * 0.41]) {
    c(METAL, x, H * 0.22, -D / 2 + backD + 0.002, 0.010, 0.006, 'z', { seg: 8, res: 1 });
    c(METAL, x, H * 0.78, -D / 2 + backD + 0.002, 0.010, 0.006, 'z', { seg: 8, res: 1 });
  }
  // Back face wall-mount straps and countersunk fasteners make the reverse finished too.
  for (const x of [-W * 0.36, W * 0.36]) {
    b(METAL, x, H * 0.45, -D / 2 + 0.008, 0.050, H * 0.60, 0.016, 0.007, compact);
    for (const y of [H * 0.16, H * 0.45, H * 0.74]) c(METAL, x, y, -D / 2 + 0.0025, 0.009, 0.005, 'z', { seg: 8, res: 1 });
  }
  if (variant === 1) {
    b(ACCENT, 0, H * 0.42, -D / 2 + backD + 0.013, W * 0.60, 0.016, 0.006, 0.002, compact);
  }
  careLabel(LABEL, 0, H * 0.88, -D / 2 + backD + 0.002, Math.min(0.34, W * 0.34), 0.062, '접이 벤치', '+z');
  careLabel(LABEL, 0, H * 0.88, -D / 2 + 0.001, Math.min(0.30, W * 0.30), 0.050, '벽 부착', '-z');
  return {
    materials: [
      { name: 'Warm wooden wall board', texture: 0 },
      { name: 'Pastel upholstered seat', texture: 1 },
      { name: 'Folding bracket metal', texture: 2 },
      { name: 'Rubber contact caps', color: rgba(P.charcoal) },
      { name: 'Korean safety label', texture: 3 },
      { name: 'Seat seam accent', texture: 4 },
    ],
    textures: [
      await woodTexture(wood, { size: 128, seed: 620, marks: true }),
      await fabricTexture(cushion, { size: 128, seed: 630 + variant }),
      await metalTexture(metal, { size: 96, seed: 640 }),
      await labelTexture([{ text: '접이 벤치', size: 38, color: ink(P.navy) }], { width: 260, height: 92, out: [192, 68], paper: ink(P.ivory), border: ink(cushion), radius: 9 }),
      await paintTexture(seam, { size: 96, seed: 650 + variant, chips: 0.997, under: P.ivory }),
    ],
  };
}

export default makeIroning;
