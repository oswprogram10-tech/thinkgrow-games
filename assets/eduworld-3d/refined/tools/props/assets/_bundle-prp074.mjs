import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { makeMaterials, M } from './_bundle-prp074-materials.mjs';

// The original bed footprint is offset to the left on bunk beds, leaving the
// ladder at +x, near the +z foot. Pillows remain at the -z head in every variant.
const coarse = { seg: 1, res: 10, uv: 0.7 };
const soft = { seg: 2, res: 0.65, uv: 0.55 };
const rb = (m, x, y, z, w, h, d, r = 0.006, opt = coarse) =>
  roundedBox(m, x, y, z, w, h, d, r, opt);

function verticalGrain(part) {
  for (let i = 0; i < part.uvs.length; i += 2) {
    [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  }
  return part;
}

function label(cell, x, y, z, w, h, facing = '+z', material = M.LABEL) {
  const p = decal(material, x, y, z, w, h, facing);
  const col = cell % 2, row = Math.floor(cell / 2);
  // Half-texel inset prevents adjacent atlas cells from bleeding at distance.
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col * 256 + 1 + p.uvs[i] * 254) / 512;
    p.uvs[i + 1] = (row * 128 + 1 + p.uvs[i + 1] * 126) / 512;
  }
  return p;
}

function topLine(material, x0, z0, x1, z1, y, thickness = 0.0014) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  return transform(decal(material, x, y, z, Math.hypot(x1 - x0, z1 - z0), thickness, 'up'), {
    rotY: -Math.atan2(z1 - z0, x1 - x0) * 180 / Math.PI, about: [x, y, z],
  });
}

function seamLoop(material, x, y, z, w, d, r, thickness = 0.0014) {
  const points = [];
  for (let corner = 0; corner < 4; corner++) {
    const sx = [1, -1, -1, 1][corner], sz = [1, 1, -1, -1][corner];
    const cx = x + sx * (w / 2 - r), cz = z + sz * (d / 2 - r);
    for (let i = 0; i <= 3; i++) {
      const a = corner * Math.PI / 2 + i * Math.PI / 6;
      points.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    topLine(material, a[0], a[1], b[0], b[1], y, thickness);
  }
}

function screw(x, y, z, axis = 'z', radius = 0.009, facing = '+z') {
  const sign = facing === '-z' ? -1 : 1;
  if (axis === 'z') z += sign * 0.0014;
  else x += 0.0014;
  cylinder(M.HARDWARE, x, y, z, radius, 0.002, { axis, seg: 8, res: 10 });
  if (axis === 'z') decal(M.WOOD_INSET, x, y, z + sign * 0.0011, radius * 1.1, 0.0018, facing);
  else decal(M.WOOD_INSET, x + 0.0011, y, z, radius * 1.1, 0.0018, '+x');
}

function base({ x, sx, sz, offset = 0, width, depth, variant, bunk = false }) {
  const y = offset;
  // Same lower panels, four legs and extra stretchers as the corresponding
  // original. The small join blocks close the original 2 cm leg/frame gap.
  if (variant === 'panels') {
    for (const sign of [-1, 1]) {
      const px = x + sign * (bunk ? 0.36 : 0.335) * sx;
      rb(M.WOOD, px, y + 0.18, 0, 0.055 * sx, 0.36, 1.87 * sz, 0.008);
      rb(M.FELT, px, 0.005, 0, 0.048 * sx, 0.01, 1.76 * sz, 0.003);
      // Short routed ventilation slots, on both exterior wooden base panels.
      for (let i = 0; i < 3; i++) {
        decal(M.WOOD_INSET, px + sign * (0.0275 * sx + 0.0004), y + 0.23,
          (0.32 + i * 0.085) * sz, 0.052 * sz, 0.006, sign > 0 ? '+x' : '-x');
      }
    }
  } else {
    const lx = (bunk ? variant === 'braced' ? 0.37 : 0.38 : variant === 'braced' ? 0.345 : 0.355) * sx;
    const lz = (variant === 'braced' ? 0.895 : 0.905) * sz;
    for (const sign of [-1, 1]) for (const end of [-1, 1]) {
      verticalGrain(rb(M.WOOD, x + sign * lx, y + 0.19, end * lz, 0.045 * sx, 0.38, 0.045 * sz, 0.006));
      rb(M.FELT, x + sign * lx, 0.006, end * lz, 0.041 * sx, 0.012, 0.041 * sz, 0.004);
    }
    if (variant === 'braced') for (const sign of [-1, 1]) {
      rb(M.WOOD, x + sign * lx, y + 0.13, 0, 0.045 * sx, 0.035, 1.85 * sz, 0.006);
    }
  }
  if (variant !== 'legs') {
    rb(M.WOOD, x, y + 0.2312, (variant === 'panels' ? -0.741 : -0.6435) * sz,
      (bunk ? 0.74 : 0.69) * sx, variant === 'panels' ? 0.065 : 0.055, 0.04 * sz, 0.006);
  }
  rb(M.WOOD, x, y + 0.41, 0, width, 0.1, depth, 0.014,
    { seg: 2, res: 0.65, uv: 0.85 });
  // The foot apron remains wood; two inset fasteners and the small bed label.
  for (const sign of [-1, 1]) screw(x + sign * width * 0.39, y + 0.412, depth / 2 - 0.0012);
  label(0, x, y + 0.411, depth / 2 + 0.0003, 0.135, 0.052);
}

function bedding({ x, y, width, depth, pillowWidth, pillowDepth, pillowZ, colored = true, folded = true }) {
  const height = colored ? 0.13 : 0.14;
  rb(M.SHEET, x, y + height / 2, 0, width, height, depth, 0.028, soft);
  // Welt around the side wall and a finer sewn line on the fitted sheet.
  rb(M.SEAM, x, y + 0.034, 0, width + 0.001, 0.004, depth + 0.001, 0.019);
  seamLoop(M.SEAM, x, y + height + 0.0005, 0, width - 0.065, depth - 0.065, 0.026);

  const pm = colored ? M.PILLOW : M.SHEET, sm = colored ? M.PILLOW_SEAM : M.SEAM;
  const py = y + height + 0.0365;
  rb(pm, x, py, pillowZ, pillowWidth, 0.075, pillowDepth, 0.034,
    { seg: 3, res: 10, uv: 0.3 });
  seamLoop(sm, x, py + 0.0379, pillowZ, pillowWidth - 0.075, pillowDepth - 0.075, 0.026, 0.0013);
  // Pillowcase closure at the same end, rather than a differently colored part.
  topLine(sm, x + pillowWidth * 0.31, pillowZ - pillowDepth * 0.35,
    x + pillowWidth * 0.31, pillowZ + pillowDepth * 0.35, py + 0.0382, 0.0025);
  if (colored) label(7, x - pillowWidth * 0.25, py + 0.0384, pillowZ, 0.088, 0.044, 'up', M.EMBROIDERY);

  if (folded) {
    const fw = width * 0.88, fd = depth * 0.23, fz = depth * 0.285;
    const bottom = y + height + 0.0008;
    // The short folded cover needs no broad flat-face subdivisions. Spend the
    // saved points on a rounded fold and visible back-face fittings instead.
    const quiltOpt = { ...soft, res: 10 };
    rb(M.SHEET, x, bottom + 0.012, fz, fw, 0.024, fd, 0.011, quiltOpt);
    rb(M.SHEET, x, bottom + 0.031, fz - fd * 0.20, fw - 0.01, 0.03, fd * 0.61, 0.014, quiltOpt);
    tubeBetween(M.SHEET, [x - fw / 2 + 0.018, bottom + 0.031, fz - fd * 0.486],
      [x + fw / 2 - 0.018, bottom + 0.031, fz - fd * 0.486], 0.014, 8);
    const top = bottom + 0.0465;
    seamLoop(M.SEAM, x, top, fz - fd * 0.2, fw - 0.046, fd * 0.61 - 0.03, 0.012);
    // Fine channels give the folded ivory quilt visible stitching at room scale.
    for (let i = -2; i <= 2; i++) topLine(M.SEAM, x + i * fw / 6, fz - fd * 0.47,
      x + i * fw / 6, fz + fd * 0.065, top, 0.002);
    for (const z of [fz - fd * 0.3, fz - fd * 0.1]) topLine(M.SEAM,
      x - fw / 2 + 0.024, z, x + fw / 2 - 0.024, z, top + 0.0001, 0.0018);
    label(4, x + fw * 0.34, bottom + 0.0252, fz + fd * 0.32, 0.064, 0.032, 'up');
  }
  label(4, x + width / 2 + 0.0008, y + 0.068, depth * 0.2, 0.072, 0.036, '+x');
}

function single(row, look) {
  const { w: W, d: D, h: H } = row;
  const sx = W / 0.85, sz = D / 1.95;
  base({ x: 0, sx, sz, width: W, depth: D, variant: look.variant });
  // Original full-width wooden headboard at -z, including its original height.
  const hz = -D / 2 + 0.025 * sz;
  rb(M.WOOD, 0, H - 0.275, hz, W, 0.55, 0.05 * sz, 0.012, soft);
  // A same-wood recessed field, rounded cap and mortise seams on the back.
  rb(M.WOOD_INSET, 0, H - 0.18, hz + 0.025 * sz + 0.0007, W - 0.10, 0.25, 0.004, 0.0018);
  rb(M.WOOD, 0, H - 0.179, hz + 0.029 * sz, W - 0.115, 0.232, 0.007, 0.003, soft);
  for (const sign of [-1, 1]) {
    screw(sign * (W / 2 - 0.04), H - 0.055, hz + 0.025 * sz - 0.0008, 'z', 0.007);
    screw(sign * (W / 2 - 0.075), H - 0.42, -D / 2 + 0.0008, 'z', 0.006, '-z');
    decal(M.WOOD_INSET, sign * (W / 2 - 0.053), H - 0.275, -D / 2,
      0.0016, 0.45, '-z');
  }
  bedding({ x: 0, y: 0.44, width: W - 0.04 * sx, depth: D - 0.04 * sz,
    pillowWidth: 0.595 * sx, pillowDepth: 0.35 * sz, pillowZ: -0.6825 * sz });
}

function tubeBetween(material, a, b, radius, seg = 8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const p = cylinder(material, 0, 0, 0, radius, len, { seg, caps: true, res: 10 });
  // The rails and ladder use only y/z or x directions.
  if (Math.abs(dx) > 0.00001) transform(p, { rotZ: -90 });
  else transform(p, { rotX: Math.atan2(dz, dy) * 180 / Math.PI });
  return transform(p, { move: a.map((v, k) => (v + b[k]) / 2) });
}

function bunk(row, look) {
  const { w: W, d: D, h: H } = row;
  const sx = W / 1.25, sz = D / 2.015, offset = H - 2;
  const x = -0.1425 * sx, width = 0.90 * sx, depth = 1.95 * sz;
  const postX = [x - 0.45 * sx, x + 0.45 * sx], postZ = 0.975 * sz;
  for (const px of postX) for (const sign of [-1, 1]) {
    verticalGrain(rb(M.WOOD, px, (H + 0.012) / 2, sign * postZ, 0.065 * sx, H - 0.012, 0.065 * sz, 0.008,
      { seg: 1, res: 0.55, uv: 0.85 }));
    rb(M.FELT, px, 0.006, sign * postZ, 0.060 * sx, 0.012, 0.060 * sz, 0.004);
    decal(M.WOOD_INSET, px, H - 0.045, sign * (postZ + 0.0325 * sz + 0.0002),
      0.049 * sx, 0.0012, sign > 0 ? '+z' : '-z');
    // Post cap joints retain the wood on every face.
    for (const yy of [0.41 + offset, 0.41 + offset + look.upper, H - 0.055]) {
      if (sign > 0) screw(px, yy, sign * (postZ + 0.0325 * sz) - 0.0012, 'z', 0.0105);
    }
    if (sign < 0) screw(px, 0.41 + offset + look.upper,
      -postZ - 0.0325 * sz + 0.0012, 'z', 0.007, '-z');
  }
  base({ x, sx, sz, offset, width, depth, variant: look.variant, bunk: true });
  rb(M.WOOD, x, offset + 0.41 + look.upper, 0, width, 0.1, depth, 0.014, soft);
  for (const sign of [-1, 1]) screw(x + sign * width * 0.38, offset + 0.412 + look.upper, depth / 2 - 0.0012);

  bedding({ x, y: offset + 0.44, width: 0.86 * sx, depth: 1.91 * sz,
    pillowWidth: 0.63 * sx, pillowDepth: 0.35 * sz, pillowZ: -0.6825 * sz });
  // The added upper pillow and folded cover are ivory, preserving the original
  // upper mattress's ivory area and the sole lower pillow's variant color.
  bedding({ x, y: offset + 0.44 + look.upper, width: 0.86 * sx, depth: 1.91 * sz,
    pillowWidth: 0.63 * sx, pillowDepth: 0.35 * sz, pillowZ: -0.6825 * sz, colored: false });

  const gy0 = offset + 0.45 + look.upper, gy1 = gy0 + 0.38, gz = 0.819 * sz;
  for (const side of [-1, 1]) {
    const gx = x + side * 0.432 * sx;
    tubeBetween(M.METAL, [gx, gy1, -gz], [gx, gy1, gz], 0.018 * sx);
    for (let i = 0; i < look.bars + 2; i++) {
      const z = -gz + i * 2 * gz / (look.bars + 1);
      tubeBetween(M.METAL, [gx, gy0, z], [gx, gy1, z], (i === 0 || i === look.bars + 1 ? 0.017 : 0.012) * sx, 6);
    }
    // Flush wood-colored mounting shoes do not change the rail's original tint.
    for (const end of [-1, 1]) rb(M.METAL, gx, gy0 + 0.01, end * gz, 0.037 * sx, 0.043, 0.035 * sz, 0.005);
  }

  // Original ladder: +x, at the +z foot, leaning slightly toward -z.
  const ladderHeight = 1.48469 + look.upper - 0.93;
  const z0 = 0.8825 * sz, z1 = 0.6825 * sz;
  const railX = [0.2075 * sx, 0.6075 * sx];
  const angle = Math.atan2(z1 - z0, ladderHeight - 0.025) * 180 / Math.PI;
  for (const lx of railX) {
    const p = rb(M.METAL, 0, 0, 0, 0.035 * sx, Math.hypot(ladderHeight - 0.025, z1 - z0), 0.035 * sz, 0.007);
    transform(p, { rotX: angle, move: [lx, (ladderHeight + 0.025) / 2, (z0 + z1) / 2] });
    rb(M.FELT, lx, 0.012, z0, 0.033 * sx, 0.024, 0.042 * sz, 0.006);
  }
  for (let i = 1; i <= look.steps; i++) {
    const t = i / (look.steps + 1), yy = 0.0023 + t * (ladderHeight - 0.005);
    const z = z0 + (z1 - z0) * t;
    tubeBetween(M.METAL, [railX[0], yy, z], [railX[1], yy, z], 0.018, 6);
    // Three narrow anti-slip ribs on each round rung.
    for (const dz of [-0.006, 0, 0.006]) decal(M.WOOD_INSET, (railX[0] + railX[1]) / 2,
      yy + 0.0168, z + dz, (railX[1] - railX[0]) * 0.78, 0.0017, 'up');
  }
  for (const lx of railX) {
    const yy = offset + 0.435 + look.upper, z = z0 + (z1 - z0) * yy / ladderHeight;
    rb(M.METAL, lx, yy, z - 0.007, 0.047 * sx, 0.07, 0.045 * sz, 0.006);
    screw(lx, yy, z + 0.016 * sz, 'z', 0.007);
  }
  label(1, postX[0], offset + 0.66, postZ + 0.0325 * sz + 0.0004, 0.050 * sx, 0.031);
  label(2, postX[0], gy0 + 0.16, postZ + 0.0325 * sz + 0.0004, 0.050 * sx, 0.031);
  label(3, x + width * 0.28, offset + 0.412 + look.upper, depth / 2 + 0.0004, 0.135, 0.052);
}

function fitToCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  // The kit generates each rounded face separately. Share coincident edge
  // vertices with the same smooth normal; the neutral tileable maps tolerate
  // choosing one of the two equivalent bevel UVs. This keeps small round parts
  // round within the bundle's stricter 6000-point limit.
  for (const p of parts) {
    if (p.decal) continue;
    const seen = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const key = [...p.positions.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 1e7)),
        ...p.normals.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 1e6))].join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3);
        positions.push(...p.positions.slice(i * 3, i * 3 + 3));
        normals.push(...p.normals.slice(i * 3, i * 3 + 3));
        uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
      }
      remap.push(seen.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs;
    p.indices = p.indices.map(i => remap[i]);
  }
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  // Includes fine labels and screw heads, so the actual exported mesh, rather
  // than only a nominal frame, has the exact catalog bounds and rests on y=0.
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), nl = Math.hypot(...n);
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
        p.normals[i + k] = n[k] / nl;
        lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
      }
    }
    p.box = { min: lo, max: hi };
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw new Error(`${row.short}: ${count} points exceeds the 6000 point budget`);
}

export default async function make(row) {
  const { materials, textures, look } = await makeMaterials(row.short);
  if (row.short.includes('-bunk-bed-')) bunk(row, look);
  else single(row, look);
  fitToCatalog(row);
  return { materials, textures, bake: { strength: 0.24, far: 0.19, rays: 32 } };
}
