// Preserves the originals' three-door attached benches and one/three/two-door coat cupboards.
// All six variants share this geometry and the same texture recipes. Front is always +z.
import { roundedBox, cylinder, decal, allParts, transform } from '../../kit.mjs';
import { M, materialsFor } from './_bundle-prp041-materials.mjs';

const small = { seg: 1, res: 2, uv: 0.4 };
const panel = { seg: 1, res: 0.5, uv: 1.1 };
const rb = (m, x, y, z, w, h, d, r = 0.005, options = small) => roundedBox(m, x, y, z, w, h, d, r, options);

function print(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, uw, vh] = rect;
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * vh : u + n * uw) / 512);
  return p;
}

// A small rounded recess with only twelve points; avoids costly hidden boxes for each vent.
function slot(x, y, z, width, height, mat = M.dark) {
  const r = height / 2, straight = width / 2 - r, P = [], N = [], U = [], I = [];
  for (const side of [1, -1]) for (let j = 0; j <= 5; j++) {
    const a = (side === 1 ? -Math.PI / 2 : Math.PI / 2) + Math.PI * j / 5;
    P.push(x + side * straight + Math.cos(a) * r, y + Math.sin(a) * r, z);
    N.push(0, 0, 1); U.push((Math.cos(a) + 1) / 2, (Math.sin(a) + 1) / 2);
  }
  for (let i = 1; i < 11; i++) I.push(0, i, i + 1);
  allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, decal: true,
    box: { min: [x - width / 2, y - height / 2, z - 0.001], max: [x + width / 2, y + height / 2, z + 0.001] } });
}

function screw(x, y, z, facing = '+z') {
  cylinder(M.metal, x, y, z, 0.004, 0.002, { axis: facing === '+z' || facing === '-z' ? 'z' : 'x', seg: 6, res: 1 });
  decal(M.dark, x + (facing === '+x' ? 0.0012 : facing === '-x' ? -0.0012 : 0), y,
    z + (facing === '+z' ? 0.0012 : facing === '-z' ? -0.0012 : 0), 0.004, 0.0008, facing);
}

function hinge(x, y, face) {
  cylinder(M.metal, x, y, face + 0.003, 0.006, 0.055, { seg: 8, res: 1 });
  for (const dy of [-0.017, 0.017]) cylinder(M.dark, x, y + dy, face + 0.003, 0.0062, 0.0015, { seg: 6, caps: false, res: 1 });
}

function smoothDoorFront(p, width, bottom, top, face) {
  // Subdivide only the broad, visible front: smooth local AO without paying for a hidden back grid.
  const oldIndices = p.indices, indices = [];
  for (let i = 0; i < oldIndices.length; i += 3) {
    const tri = oldIndices.slice(i, i + 3);
    if (!tri.every(k => p.normals[k * 3 + 2] > 0.99999)) indices.push(...tri);
  }
  const r = 0.008, left = p.box.min[0] + r, right = p.box.max[0] - r;
  const low = bottom + r, high = top - r, nx = Math.ceil((width - 2 * r) / 0.10), ny = Math.ceil((high - low) / 0.10);
  const base = p.positions.length / 3;
  for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
    const px = left + (right - left) * x / nx, py = low + (high - low) * y / ny;
    p.positions.push(px, py, face); p.normals.push(0, 0, 1); p.uvs.push(px / 1.1, py / 1.1);
  }
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const i = base + y * (nx + 1) + x;
    indices.push(i, i + 1, i + nx + 2, i, i + nx + 2, i + nx + 1);
  }
  const used = [...new Set(indices)], remap = new Map(used.map((i, k) => [i, k]));
  p.positions = used.flatMap(i => p.positions.slice(i * 3, i * 3 + 3));
  p.normals = used.flatMap(i => p.normals.slice(i * 3, i * 3 + 3));
  p.uvs = used.flatMap(i => p.uvs.slice(i * 2, i * 2 + 2));
  p.indices = indices.map(i => remap.get(i));
}

function verticalGrain(p) {
  for (let i = 0; i < p.positions.length / 3; i++) {
    if (Math.abs(p.normals[i * 3 + 1]) < 0.5) {
      const u = p.uvs[i * 2]; p.uvs[i * 2] = p.uvs[i * 2 + 1]; p.uvs[i * 2 + 1] = u;
    }
  }
  return p;
}

function door(x, width, H, face, index, isBench) {
  const top = H - 0.027, bottom = 0.035, height = top - bottom;
  const slab = rb(M.door, x, bottom + height / 2, face - 0.012, width, height, 0.024, 0.008, panel);
  smoothDoorFront(slab, width, bottom, top, face);
  // Label in a raised brass holder; paper inset uses the common opaque atlas.
  const labelY = H - 0.205, labelW = Math.min(0.175, width * 0.52), labelH = isBench ? 0.099 : 0.104;
  rb(M.brass, x, labelY, face + 0.002, labelW + 0.008, labelH + 0.008, 0.005, 0.004);
  print([index * 168 + 2, isBench ? 2 : 102, 164, 90], x, labelY, face + 0.005, labelW, labelH);
  const ventW = Math.min(0.22, width * 0.57);
  for (let j = 0; j < 3; j++) {
    slot(x, H - 0.34 - j * 0.022, face + 0.0008, ventW, 0.006);
    slot(x, isBench ? 0.18 + j * 0.022 : 0.19 + j * 0.022, face + 0.0008, ventW, 0.005);
  }
  const hx = x + width * 0.28, hy = H / 2;
  // Two square standoffs and a softened steel pull; coat handles define the exact +z bound.
  const depth = isBench ? 0.030 : 0.043;
  for (const dy of [-0.061, 0.061]) rb(M.metal, hx, hy + dy, face + depth / 2, 0.019, 0.019, depth - 0.006, 0.004);
  rb(M.frame, hx, hy, face + depth - 0.008, 0.019, 0.146, 0.016, 0.007);
  cylinder(M.brass, hx, hy + 0.121, face + 0.004, 0.012, 0.008, { axis: 'z', seg: 10, res: 1 });
  slot(hx, hy + 0.121, face + 0.0082, 0.009, 0.0025);
  for (const y of [0.29, H - 0.48]) hinge(x - width / 2 + 0.008, y, face);
}

function carcass(W, D, H, face, count, isBench) {
  const bodyW = isBench ? W * (13 / 15) : W;
  const back = -D / 2, front = face - 0.012, depth = front - back, mid = (front + back) / 2, t = 0.025;
  // Separate panels and recessed plinth expose real joints and softly baked contact shade.
  rb(M.wood, 0, H - t / 2, mid, bodyW, t, depth, 0.008, panel);
  rb(M.wood, 0, 0.019, mid - 0.01, bodyW - 0.03, 0.038, depth - 0.02, 0.006, panel);
  for (const s of [-1, 1]) verticalGrain(rb(M.wood, s * (bodyW / 2 - t / 2), H / 2, mid, t, H - 0.025, depth, 0.006, panel));
  verticalGrain(rb(M.wood, 0, H / 2, back + 0.013, bodyW - 0.035, H - 0.04, 0.022, 0.003, panel));
  // The original bench variants have a full-height wooden division between each door.
  const step = (bodyW - 0.035) / count;
  for (let i = 1; i < count; i++) {
    const x = (i - count / 2) * step;
    verticalGrain(rb(M.wood, x, H / 2, mid, 0.018, H - 0.05, depth - 0.024, 0.004, panel));
    decal(M.seat, x, H / 2, back + 0.001, 0.002, H - 0.09, '-z');
  }
  // Small screws and a maker's care sticker on the back are useful from either room view.
  for (const s of [-1, 1]) for (const y of [0.085, H - 0.085]) screw(s * (bodyW / 2 - 0.045), y, back + 0.0015, '-z');
  print([347, 204, 158, 86], bodyW / 2 - 0.16, 0.20, back + 0.0012, 0.145, 0.079, '-z');
  for (const s of [-1, 1]) for (const y of [0.12, H - 0.11]) screw(s * (bodyW / 2 - 0.0015), y, mid + depth * 0.22, s > 0 ? '+x' : '-x');
  for (let i = 0; i < count; i++) door((i - (count - 1) / 2) * step, step - 0.012, H, face, i, isBench);
  const noticeX = count === 2 ? -step / 2 : 0;
  print([4, 204, 328, 86], noticeX, H - 0.55, face + 0.0011, isBench ? 0.215 : 0.25, isBench ? 0.056 : 0.065);
  return { bodyW, front };
}

function hangerBar(x0, y0, x1, y1, z, radius = 0.003) {
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  const p = cylinder(M.metal, x, y, z, radius, Math.hypot(x1 - x0, y1 - y0), { seg: 6, caps: false, res: 1 });
  transform(p, { rotZ: -Math.atan2(x1 - x0, y1 - y0) * 180 / Math.PI, about: [x, y, z] });
}

function coatInterior(W, D, H, variant) {
  // Original closed cupboards contain a rail and two shallow rows of 3/4/5 wire hangers.
  const n = variant === 1 ? 3 : variant === 2 ? 4 : 5, railY = H * (1.48 / 1.8), railZ = -D * (0.034 / 0.588);
  cylinder(M.metal, 0, railY, railZ, 0.010, W * 0.84, { axis: 'x', seg: 8, res: 2 });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * W * 0.5 / (n - 1), y = H * (1.39 / 1.8);
    const width = variant === 1 ? 0.202 : variant === 2 ? 0.194 : 0.215;
    hangerBar(x - width / 2, y - 0.041, x, y + 0.041, railZ);
    hangerBar(x, y + 0.041, x + width / 2, y - 0.041, railZ);
    hangerBar(x - width / 2, y - 0.041, x + width / 2, y - 0.041, railZ);
    hangerBar(x, y + 0.041, x, railY - 0.009, railZ);
    // A second row matches the original small forward hangers and their offset arrangement.
    const fx = (i - (n - 1) / 2) * W * 0.6 / (n - 1) + 0.073, fz = D * (0.066 / 0.588);
    const fy = H * (1.35 / 1.8), fw = variant === 2 ? 0.143 : variant === 3 ? 0.159 : 0.149;
    hangerBar(fx - fw / 2, fy - 0.054, fx, fy + 0.054, fz);
    hangerBar(fx, fy + 0.054, fx + fw / 2, fy - 0.054, fz);
    hangerBar(fx - fw / 2, fy - 0.054, fx + fw / 2, fy - 0.054, fz);
    hangerBar(fx, fy + 0.054, fx, railY - 0.009, fz);
    cylinder(M.metal, fx, railY - 0.011, (railZ + fz) / 2, 0.003, fz - railZ, { axis: 'z', seg: 6, caps: false, res: 1 });
  }
}

function bench(W, D, face, variant) {
  const top = 0.424, thickness = 0.048, front = D / 2, rear = D * 0.023, depth = front - rear, mid = (rear + front) / 2;
  // Same full-width projecting seat as the original, with a fine two-board joint.
  const gap = 0.004;
  for (const s of [-1, 1]) rb(M.seat, 0, top - thickness / 2, mid + s * (depth + gap) / 4,
    W, thickness, (depth - gap) / 2, 0.012, { seg: 2, res: 0.5, uv: 1 });
  const lx = W / 2 - 0.055, z0 = rear + 0.043, z1 = front - 0.048, legH = top - thickness;
  if (variant === 3) {
    // The pink original has broad end-panel supports instead of four tube legs.
    for (const s of [-1, 1]) {
      rb(M.frame, s * lx, legH / 2, (z0 + z1) / 2, 0.038, legH, z1 - z0 + 0.035, 0.008);
      rb(M.dark, s * lx, 0.009, (z0 + z1) / 2, 0.043, 0.018, z1 - z0 + 0.039, 0.005);
    }
  } else {
    for (const s of [-1, 1]) for (const z of [z0, z1]) {
      rb(M.frame, s * lx, legH / 2 + 0.006, z, 0.034, legH - 0.012, 0.034, 0.006);
      rb(M.dark, s * lx, 0.009, z, 0.042, 0.018, 0.042, 0.006);
    }
    if (variant === 2) {
      for (const s of [-1, 1]) rb(M.frame, s * lx, 0.135, (z0 + z1) / 2, 0.025, 0.025, z1 - z0, 0.006);
      rb(M.frame, 0, 0.135, z0, 2 * lx, 0.025, 0.025, 0.006);
    }
  }
  rb(M.frame, 0, legH - 0.02, z1, 2 * lx, 0.034, 0.025, 0.005, panel);
  for (const s of [-1, 1]) screw(s * lx, legH - 0.02, z1 + 0.013);
  // A folded woven towel stays against the left edge, leaving the seat usable.
  const tx = -W * 0.29, tz = mid + 0.013;
  rb(M.cloth, tx, top + 0.014, tz, 0.27, 0.028, depth * 0.67, 0.011);
  rb(M.cloth, tx + 0.004, top + 0.035, tz - 0.008, 0.26, 0.018, depth * 0.62, 0.008);
  print([9, 414, 318, 82], tx + 0.004, top + 0.0442, tz - 0.008, 0.245, depth * 0.57, 'up');
  rb(M.cloth, tx, top + 0.014, tz + depth * 0.335 - 0.003, 0.245, 0.004, 0.008, 0.0018);
  for (let i = 0; i < 12; i++) slot(tx - 0.11 + i * 0.02, top + 0.016,
    tz + depth * 0.335 + 0.0012, 0.009, 0.0014, M.frame);
  // A tidy pair of slippers is within the original footprint, under the open seat.
  for (const dx of [-0.052, 0.052]) {
    const sx = W * 0.20 + dx;
    rb(M.ivory, sx, 0.009, mid + 0.012, 0.085, 0.018, 0.215, 0.02);
    rb(M.accent, sx, 0.029, mid + 0.047, 0.083, 0.038, 0.095, 0.018);
  }
}

function compactHardware() {
  // Coincident bevel vertices can share one sample on uniformly mottled hardware.
  // Keep the planar wood grain, fabric, large painted doors, and label UVs untouched.
  for (const p of allParts()) {
    if ([M.wood, M.seat, M.door, M.cloth, M.print].includes(p.material)) continue;
    const found = new Map(), positions = [], normals = [], uvs = [], remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const key = [...p.positions.slice(i * 3, i * 3 + 3), ...p.normals.slice(i * 3, i * 3 + 3)]
        .map(n => Math.round(n * 1e8)).join(',');
      if (!found.has(key)) {
        found.set(key, positions.length / 3);
        positions.push(...p.positions.slice(i * 3, i * 3 + 3));
        normals.push(...p.normals.slice(i * 3, i * 3 + 3));
        uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
      }
      remap.push(found.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs;
    p.indices = p.indices.map(i => remap[i]);
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const variant = Number(row.short.match(/-(00[123])-v1$/)?.[1]);
  if (![1, 2, 3].includes(variant)) throw Error(`Unexpected prp041 variant: ${row.short}`);
  const isBench = row.short.includes('bench-lockers');
  const count = isBench ? 3 : variant === 1 ? 1 : variant === 3 ? 3 : 2;
  const face = isBench ? D * 0.11 : D / 2 - 0.043;
  carcass(W, D, H, face, count, isBench);
  if (isBench) bench(W, D, face, variant);
  else coatInterior(W, D, H, variant);
  compactHardware();
  return { ...await materialsFor(variant), bake: { rays: 80, far: 0.075, strength: 0.25 } };
}
