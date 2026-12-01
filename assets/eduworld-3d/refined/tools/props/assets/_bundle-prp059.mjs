// Original layouts: open 3 / closed 5 / open 4 laundry bays; 3 / 5 / 4 shoe cubbies.
// All variants share the same joinery, palette, textiles, six textures, and hardware.
import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { makeMaterials, stamp } from './_bundle-prp059-materials.mjs';

const rb = (m, x, y, z, w, h, d, r = 0.005, options = {}) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1, uv: 0.55, ...options });
const thin = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.5 });

function towelRoll(mat, x, y, z, radius, length) {
  const p = cylinder(mat, x, y, z, radius, length, { axis: 'z', seg: 10, bevel: 0.002, res: 1 });
  // The kit's z-axis placement reflects y; reverse its triangles so the outer textile is visible.
  for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function carcass(row, M, bays, bench, closed) {
  const { w: W, d: D, h: H } = row;
  const front = D / 2 - (closed ? 0.050 : 0), rear = -D / 2;
  const depth = front - rear, z = (front + rear) / 2;
  const top = bench ? H - 0.072 : H, cap = bench ? 0.023 : 0.032, base = 0.050;
  rb(M.edge, 0, top - cap / 2, z, W, cap, depth, 0.008, { res: 0.42, seg: 2, uv: 0.8 });
  rb(M.wood, 0, 0.033, z, W - 0.010, 0.034, depth - 0.006, 0.006, { res: 0.6, uv: 0.8 });
  rb(M.wood, 0, (base + top - cap) / 2, rear + 0.010, W - 0.052, top - cap - base, 0.020, 0.004, { res: 0.42, uv: 0.8 });
  for (const s of [-1, 1]) {
    rb(M.wood, s * (W / 2 - 0.0145), (0.016 + top - cap) / 2, z, 0.028, top - cap - 0.016, depth, 0.006, { res: 0.44, uv: 0.8 });
    rb(M.edge, s * (W / 2 - 0.0145), (base + top - cap) / 2, front - 0.002, 0.028, top - cap - base, 0.008, 0.003);
    for (const zz of [rear + 0.045, front - 0.045]) cylinder(M.rubber, s * (W / 2 - 0.043), 0.008, zz, 0.026, 0.016, { seg: 6, res: 1 });
    for (const yy of [0.095, top - 0.062]) stamp(M.print, 12, s * (W / 2 - 0.0002), yy, front - 0.058, 0.012, 0.012, s > 0 ? '+x' : '-x');
  }
  const inner = W - 0.056, step = inner / bays;
  for (let i = 1; i < bays; i++) {
    const x = -inner / 2 + i * step;
    rb(M.wood, x, (base + top - cap) / 2, z, 0.023, top - cap - base, depth - 0.008, 0.004, { res: 0.46, uv: 0.8 });
    rb(M.edge, x, (base + top - cap) / 2, front - 0.001, 0.024, top - cap - base, 0.008, 0.003);
    if (!bench) {
      thin(M.wood, x, top - 0.0006, z, 0.002, 0.001, depth - 0.028);
      thin(M.wood, x, (base + top - cap) / 2, rear - 0.0004, 0.002, top - cap - base - 0.045, 0.001);
    }
  }
  rb(M.edge, 0, 0.044, front - 0.003, W - 0.052, 0.014, 0.010, 0.003);
  // A centered care card and flush corner screw caps finish the utility-facing back.
  stamp(M.print, 7, 0, bench ? 0.245 : 0.285, rear - 0.0005, Math.min(0.205, W * 0.19), bench ? 0.075 : 0.090, '-z');
  for (const x of [-W / 2 + 0.060, W / 2 - 0.060]) for (const y of [0.078, top - 0.060]) stamp(M.print, 12, x, y, rear - 0.0004, 0.011, 0.011, '-z');
  return { front, rear, top, step, base, centers: Array.from({ length: bays }, (_, i) => -inner / 2 + (i + 0.5) * step) };
}

function laundryBag(M, x, width, front, i) {
  const colors = [M.sky, M.peach, M.mint, M.butter], mat = colors[i % colors.length];
  const mesh = [M.skyMesh, M.peachMesh, M.mintMesh, M.butterMesh][i % colors.length];
  const w = width - 0.045, d = 0.32, z = front - d / 2 - 0.030;
  const bottom = 0.054, h = 0.43 + (i % 2) * 0.035, top = bottom + h;
  rb(mat, x, bottom + h / 2, z + d / 2 - 0.008, w, h, 0.016, 0.007);
  for (const s of [-1, 1]) rb(mat, x + s * (w / 2 - 0.007), bottom + h / 2, z, 0.014, h, d, 0.006);
  thin(mat, x, bottom + h / 2, z - d / 2 + 0.006, w, h, 0.012);
  thin(mat, x, bottom + 0.006, z, w, 0.012, d);
  rb(M.cream, x, top - 0.012, z + d / 2 + 0.002, w + 0.006, 0.026, 0.020, 0.006);
  stamp(mesh, 13, x, bottom + h / 2 - 0.010, z + d / 2 + 0.0005, w - 0.030, h - 0.065);
  rb(M.navy, x, top - 0.062, z + d / 2 + 0.002, Math.min(0.094, w * 0.48), 0.023, 0.006, 0.010);
  const labelW = Math.min(0.125, w * 0.62);
  rb(M.cream, x, bottom + 0.155, z + d / 2 + 0.003, labelW + 0.008, 0.120, 0.004, 0.0015);
  stamp(M.print, i, x, bottom + 0.155, z + d / 2 + 0.0053, labelW, 0.112);
  for (const s of [-1, 1]) decal(M.stitch, x + s * (w / 2 - 0.010), bottom + h / 2, z + d / 2 + 0.0008, 0.002, h - 0.040, '+z');
  const towel = [M.cream, M.blush, M.sky, M.sage][i % 4];
  rb(towel, x - 0.010, top - 0.015, z - 0.015, w * 0.75, 0.064, d * 0.72, 0.018);
  decal(M.stitch, x - 0.010, top + 0.0172, z + 0.015, w * 0.60, 0.003, 'up');
  // Folded hem visible over the soft bag lip.
  thin(towel, x - 0.010, top - 0.012, z + d * 0.29, w * 0.70, 0.003, 0.004);
  const rollX = x + w * 0.20, rollZ = z - 0.015;
  towelRoll(M.cream, rollX, top + 0.053, rollZ, 0.036, 0.150);
  stamp(M.print, 15, rollX, top + 0.053, rollZ + 0.0752, 0.046, 0.046);
}

function laundry(row, M, bays, closed) {
  const { w: W, d: D, h: H } = row, c = carcass(row, M, bays, false, closed);
  c.centers.forEach((x, i) => {
    if (!closed) {
      laundryBag(M, x, c.step - 0.023, c.front, i);
      stamp(M.print, i, x, H - 0.016, c.front + 0.0005, 0.032, 0.023, '+z', [10, 10, 34, 30]);
      return;
    }
    const dw = c.step - 0.012, dh = H - 0.067, face = c.front + 0.018;
    rb(M.door, x, 0.024 + dh / 2, c.front + 0.008, dw, dh, 0.020, 0.008, { res: 0.45 });
    const labelW = Math.min(0.128, dw * 0.68);
    rb(M.metal, x, H - 0.155, face + 0.0015, labelW + 0.008, 0.116, 0.003, 0.001);
    stamp(M.print, i, x, H - 0.155, face + 0.0032, labelW, 0.108);
    stamp(M.print, 8, x, 0.155, face + 0.0003, dw * 0.70, 0.090);
    const hy = H * 0.50, hw = Math.min(0.108, dw * 0.52), hz = D / 2 - 0.006;
    for (const s of [-1, 1]) rb(M.handle, x + s * hw / 2, hy, (face + hz) / 2, 0.012, 0.014, hz - face, 0.004);
    rb(M.handle, x, hy, hz, hw + 0.012, 0.014, 0.012, 0.005);
    for (const s of [-1, 1]) stamp(M.print, 12, x + s * hw / 2, hy + 0.014, face + 0.0004, 0.010, 0.010);
    for (const yy of [0.18, H - 0.22]) {
      cylinder(M.metal, x - dw / 2 + 0.008, yy, face + 0.001, 0.007, 0.033, { axis: 'y', seg: 6, res: 1 });
      stamp(M.print, 12, x - dw / 2 + 0.019, yy, face + 0.0005, 0.009, 0.009);
    }
  });
  if (closed) stamp(M.print, 14, W / 2 - 0.0002, H - 0.19, -0.060, 0.088, 0.088, '+x');
}

function sneaker(M, x, z, scale = 1, color = M.sky) {
  const w = 0.071 * scale, d = 0.205 * scale, y = 0.051;
  rb(M.ivory, x, y + 0.008, z, w + 0.006, 0.016, d, 0.007);
  rb(color, x, y + 0.038, z - 0.003, w, 0.054, d - 0.012, 0.022);
  rb(color, x, y + 0.066, z - d * 0.28, w * 0.93, 0.035, d * 0.35, 0.014);
  stamp(M.print, 10, x, y + 0.0836, z - d * 0.28, w * 0.71, d * 0.27, 'up');
  stamp(M.print, 9, x, y + 0.0653, z + d * 0.10, w * 0.60, d * 0.33, 'up');
  stamp(M.print, 11, x + w / 2 + 0.0001, y + 0.038, z + 0.005, d * 0.24, 0.025, '+x');
  thin(M.navy, x, y + 0.007, z + d / 2 - 0.002, w * 0.72, 0.003, 0.003);
}

function slipper(M, x, z, scale = 1, color = M.peach) {
  const w = 0.066 * scale, d = 0.182 * scale, y = 0.052;
  rb(M.cream, x, y + 0.008, z, w, 0.016, d, 0.007);
  rb(color, x, y + 0.028, z + d * 0.18, w + 0.003, 0.033, d * 0.50, 0.013);
  for (const s of [-1, 1]) decal(M.stitch, x + s * w * 0.34, y + 0.045, z + d * 0.18, 0.002, d * 0.32, 'up');
}

function shoeBasket(M, x, step, front) {
  const w = Math.min(0.23, step - 0.052), d = 0.225, z = front - d / 2 - 0.038, h = 0.13, y = 0.051;
  rb(M.sage, x, y + h / 2, z + d / 2 - 0.007, w, h, 0.014, 0.006);
  stamp(M.basket, 13, x, y + h / 2, z + d / 2 + 0.0002, w - 0.016, h - 0.020);
  for (const s of [-1, 1]) rb(M.sage, x + s * (w / 2 - 0.006), y + h / 2, z, 0.012, h, d, 0.005);
  thin(M.sage, x, y + h / 2, z - d / 2, w, h, 0.012);
  thin(M.sage, x, y + 0.007, z, w, 0.014, d);
  rb(M.cream, x, y + h, z + d / 2, w, 0.016, 0.016, 0.005);
  rb(M.navy, x, y + h - 0.035, z + d / 2 + 0.002, w * 0.37, 0.016, 0.004, 0.006);
  rb(M.cream, x, y + h - 0.004, z - 0.005, w * 0.78, 0.045, d * 0.70, 0.012);
  stamp(M.print, 6, x, y + h / 2 - 0.014, z + d / 2 + 0.004, 0.060, 0.044);
}

function bench(row, M, bays) {
  const { w: W, d: D, h: H } = row, c = carcass(row, M, bays, true, false);
  rb(M.piping, 0, H - 0.070, 0, W - 0.009, 0.006, D - 0.009, 0.002, { res: 0.6 });
  rb(M.seat, 0, H - 0.034, 0, W, 0.068, D, 0.018, { seg: 2, res: 0.5, uv: 0.25 });
  // Piping and fine dashed upholstery stitches follow the long front seam.
  for (let x = -W / 2 + 0.040; x < W / 2 - 0.035; x += 0.037) {
    decal(M.stitch, x, H - 0.046, D / 2 + 0.0003, 0.016, 0.0017, '+z');
    for (const s of [-1, 1]) decal(M.stitch, x, H + 0.0001, s * (D / 2 - 0.034), 0.016, 0.0015, 'up');
  }
  stamp(M.print, 5, W / 2 - 0.115, H - 0.033, D / 2 + 0.0005, 0.055, 0.041);
  stamp(M.print, 5, W / 2 - 0.0002, 0.255, 0.030, 0.094, 0.078, '+x');
  c.centers.forEach((x, i) => {
    stamp(M.print, i, x, c.top - 0.0115, c.front + 0.0004, 0.030, 0.020, '+z', [10, 10, 34, 30]);
    const z = c.front - 0.165, scale = Math.min(1, (c.step - 0.035) / 0.185);
    if (i === 1) {
      for (const s of [-1, 1]) slipper(M, x + s * 0.044 * scale, z + 0.018, scale, M.peach);
    } else if ((bays === 3 && i === 2) || (bays === 4 && i === 2) || (bays === 5 && i === 3)) {
      shoeBasket(M, x, c.step, c.front);
    } else {
      const color = i % 2 ? M.sage : M.sky;
      for (const s of [-1, 1]) sneaker(M, x + s * 0.046 * scale, z + s * 0.012, scale, color);
    }
  });
}

// Fit the complete visible geometry (including paper-thin labels) to the exact catalog envelope.
function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3, v = (p.positions[i] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      p.positions[i] = v; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
    p.box = { min: lo, max: hi };
  }
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v\d+$/)?.[1] || 1), bays = variant === 1 ? 3 : variant === 2 ? 4 : 5;
  const isBench = row.short.includes('shoe-storage-bench');
  const cushion = variant === 1 ? P.sky : variant === 2 ? P.sage : P.blush;
  const result = await makeMaterials(cushion);
  if (isBench) bench(row, result.M, bays); else laundry(row, result.M, bays, variant === 3);
  fit(row);
  return { materials: result.materials, textures: result.textures };
}
