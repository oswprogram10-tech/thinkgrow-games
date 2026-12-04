import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture } from '../../style.mjs';

// Geometry is measured from this bundle's originals. In particular, the forward
// entrance landings/canopies are part of catalog depth, not part of roof depth.
const M = { wall: 0, cream: 1, roof: 2, glass: 3, door: 4, canopy: 5, stone: 6,
  metal: 7, brass: 8, leaf: 9, pot: 10, wood: 11, label: 12, light: 13, accent: 14, seam: 15 };
const rgba = c => [...c, 1];
const linear = c => c.map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });

let sharedTextures;
async function textures() {
  // The same atlas and oak finish are reused by all four buildings.
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <g font-family="Noto Sans CJK KR,NanumGothic,WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
        <rect x="2" y="2" width="252" height="60" rx="3" fill="#305c53"/>
        <rect x="6" y="6" width="244" height="52" rx="2" fill="none" stroke="#dfd5a8" stroke-width="2"/>
        <text x="128" y="40" font-size="29" font-weight="bold" fill="#fff4d6">예선 승무원동</text>
        <rect x="2" y="66" width="252" height="60" rx="3" fill="#315766"/>
        <rect x="6" y="70" width="244" height="52" rx="2" fill="none" stroke="#e9d9ad" stroke-width="2"/>
        <text x="128" y="103" font-size="27" font-weight="bold" fill="#fff4d6">선박 수리작업동</text>
        <text x="64" y="152" font-size="22" fill="#315766">13-04</text>
        <text x="192" y="152" font-size="22" fill="#315766">13-05</text>
        <g font-size="25" font-weight="bold" fill="#f7edd2">
          <rect x="0" y="160" width="256" height="32" fill="#355d64"/>
          <text x="43" y="185">01</text><text x="128" y="185">02</text><text x="213" y="185">03</text>
        </g>
        <text x="128" y="214" font-size="19" fill="#315b50">승무원 휴게실 · 당직실</text>
        <rect y="224" width="256" height="32" fill="#ead49c"/>
        <text x="128" y="247" font-size="20" font-weight="bold" fill="#4d5755">정비 작업 · 안전 제일</text>
      </g></svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 187, marks: false }),
  ]);
  return sharedTextures;
}

function materials(isB, crew) {
  const cream = [0.973, 0.899, 0.744];
  return [
    { name: 'Flat clear render', color: rgba(isB ? linear(crew ? PALETTE.peach : PALETTE.blush) : cream) },
    { name: 'Cream frames parapets and rooftop equipment', color: rgba(cream) },
    { name: 'Original dark slate roof', color: rgba([0.133, 0.192, 0.214]) },
    { name: 'Original clean flat green glass', color: rgba([0.3467, 0.624, 0.5583]) },
    { name: 'Saturated entrance leaf', color: rgba(isB ? [0.035, 0.105, 0.173] : [0.038, 0.166, 0.121]) },
    { name: 'Original olive green entrance canopy', color: rgba([0.2831, 0.3663, 0.1812]) },
    { name: 'Original stone plinth and door landings', color: rgba([0.59, 0.535, 0.431]) },
    { name: 'Matte service metal', color: rgba([0.226, 0.296, 0.301]) },
    { name: 'Brass door furniture', color: rgba([0.6584, 0.4397, 0.147]) },
    { name: 'Living plants', color: rgba([0.126, 0.319, 0.145]) },
    { name: 'Terracotta planters', color: rgba(linear(PALETTE.clay)) },
    { name: 'Shared oak bench slats', texture: 1 },
    { name: 'Shared Korean signs and number plates', texture: 0 },
    { name: 'Warm lamp glass', color: rgba([1, 0.853, 0.519]) },
    { name: 'Variant service paint', color: rgba(linear(isB ? PALETTE.clay : PALETTE.teal)) },
    { name: 'Slate standing seams', color: rgba([0.158, 0.218, 0.236]) },
  ];
}

function bounds(P) {
  return { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
}

function polygon(material, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, k) => v - a[k]), v = c.map((x, k) => x - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross) || 1, normal = cross.map(x => x / length);
  const P = points.flat(), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: P, normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0], p[2]]), indices, box: bounds(P) });
}

function faceBox(material, x, y, z, w, h, d, facing = '+z', offset = 0) {
  if (facing === '+z' || facing === '-z') return box(material, x, y, z + (facing === '+z' ? offset : -offset), w, h, d);
  return box(material, x + (facing === '+x' ? offset : -offset), y, z, d, h, w);
}

function local(x, y, z, u, v, n, facing) {
  if (facing === '+z') return [x + u, y + v, z + n];
  if (facing === '-z') return [x - u, y + v, z - n];
  if (facing === '+x') return [x + n, y + v, z - u];
  return [x - n, y + v, z + u];
}

function partOnFace(material, x, y, z, u, v, n, w, h, d, facing) {
  return faceBox(material, ...local(x, y, z, u, v, n, facing), w, h, d, facing);
}

function label(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing);
  const [left, top, width, height] = rect;
  p.uvs = [left / 256, (top + height) / 256, (left + width) / 256, (top + height) / 256,
    (left + width) / 256, top / 256, left / 256, top / 256];
  return p;
}

function mountedLabel(x, y, z, w, h, rect, facing = '+z', material = M.door) {
  faceBox(material, x, y, z, w, h, 0.045, facing, 0.0225);
  label(...local(x, y, z, 0, 0, 0.048, facing), w - 0.025, h - 0.018, rect, facing);
}

function window(x, y, z, w, h, facing = '+z', life = false) {
  // Separate glass and frame depths prevent coplanar streaks. Frames retain the
  // original 65 mm borders and 35 mm cross bars, rather than chunky new trim.
  const bar = 0.065, paneW = w - bar * 2, paneH = h - bar * 2;
  const add = (mat, u, v, n, ww, hh, dd) => partOnFace(mat, x, y, z, u, v, n, ww, hh, dd, facing);
  add(M.glass, 0, 0, 0.017, paneW, paneH, 0.012);
  for (const s of [-1, 1]) {
    add(M.cream, s * (w - bar) / 2, 0, 0.026, bar, h, 0.038);
    add(M.cream, 0, s * (h - bar) / 2, 0.026, w - bar * 2, bar, 0.038);
  }
  add(M.cream, 0, 0, 0.038, 0.035, paneH, 0.028);
  add(M.cream, 0, -0.0475, 0.038, paneW, 0.035, 0.028);
  add(M.cream, 0, -h / 2 - 0.005, 0.025, w + 0.09, 0.07, 0.10);
  if (life) {
    // Small curtain folds and an inside shelf leave most of each pane flat.
    add(M.cream, -paneW / 2 + 0.035, 0.018, 0.025, 0.045, paneH - 0.06, 0.003);
    add(M.wood, paneW * 0.26, -paneH * 0.34, 0.025, paneW * 0.34, 0.025, 0.003);
    add(M.pot, paneW * 0.25, -paneH * 0.26, 0.027, 0.065, 0.08, 0.004);
    add(M.leaf, paneW * 0.25, -paneH * 0.14, 0.027, 0.09, 0.11, 0.004);
  }
}

function door(x, z, w = 0.72, h = 1.4, wallZ = z - 0.14, bottom = 0.18, steps = true) {
  // Actual front of leaf is the catalog entrance, not a panel behind a wall.
  box(M.door, x, bottom + h / 2, z - 0.027, w, h, 0.054);
  const casingDepth = z - wallZ + 0.025;
  for (const s of [-1, 1]) box(M.cream, x + s * (w / 2 + 0.04), bottom + h / 2, wallZ + casingDepth / 2, 0.08, h + 0.12, casingDepth);
  box(M.cream, x, bottom + h + 0.06, wallZ + casingDepth / 2, w, 0.12, casingDepth);
  for (const dx of [-w * 0.3, 0, w * 0.3]) box(M.brass, x + dx, bottom + h / 2, z + 0.008, 0.018, h - 0.2, 0.012);
  box(M.brass, x + w * 0.29, bottom + h * 0.52, z + 0.035, 0.035, 0.17, 0.055);
  if (steps) {
    box(M.stone, x, 0.045, z + 0.16, w + 0.18, 0.09, 0.32);
    box(M.stone, x, 0.13, z + 0.075, w + 0.18, 0.08, 0.15);
  }
}

function lamp(x, y, z) {
  box(M.metal, x, y, z + 0.023, 0.13, 0.21, 0.046);
  box(M.metal, x, y + 0.10, z + 0.10, 0.22, 0.05, 0.20);
  roundedBox(M.light, x, y + 0.02, z + 0.13, 0.15, 0.12, 0.10, 0.015, { seg: 1, res: 1 });
}

function downpipe(x, z, top, facing = '+x') {
  const p = local(x, 0, z, 0, 0, 0.043, facing);
  cylinder(M.metal, p[0], top / 2, p[2], 0.025, top, { seg: 8, res: 5 });
  for (const y of [0.45, top * 0.55, top - 0.12]) faceBox(M.metal, x, y, z, 0.085, 0.035, 0.08, facing, 0.034);
  faceBox(M.metal, x, top - 0.02, z, 0.06, 0.06, 0.08, facing, 0.030);
}

function acUnit(x, bottom, z, w = 0.9, h = 0.5, d = 0.585) {
  box(M.cream, x, bottom + h / 2, z, w, h, d);
  box(M.cream, x, bottom + h - 0.025, z, w + 0.018, 0.05, d + 0.012);
  for (let i = 0; i < 4; i++) box(M.roof, x, bottom + h * (0.19 + i * 0.19), z + d / 2 + 0.006, w * 0.80, Math.min(0.025, h * 0.09), 0.012);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) box(M.metal, x + side * (w / 2 + 0.004), bottom + h * (0.25 + i * 0.23), z, 0.008, Math.min(0.02, h * 0.07), d * 0.68);
}

function planter(x, z, bigger = false) {
  const r = bigger ? 0.17 : 0.12, h = bigger ? 0.28 : 0.23;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 8, res: 1 });
  cylinder(M.pot, x, h - 0.025, z, r + 0.02, 0.05, { seg: 8, res: 1 });
  for (const [dx, dy, dz] of [[-0.065, 0.12, 0], [0.06, 0.14, 0.025], [0, 0.25, -0.025]]) {
    cylinder(M.leaf, x + dx, h + dy / 2, z + dz, 0.022, dy, { seg: 6, res: 1 });
    roundedBox(M.leaf, x + dx, h + dy, z + dz, r * 1.2, 0.14, r * 0.9, 0.055, { seg: 1, res: 1 });
  }
}

function bin(x, z, isB = false) {
  roundedBox(isB ? M.accent : M.canopy, x, 0.245, z, 0.31, 0.47, 0.31, 0.025, { seg: 1, res: 1 });
  box(M.metal, x, 0.49, z, 0.34, 0.05, 0.34);
  box(M.cream, x, 0.31, z + 0.158, 0.11, 0.095, 0.006);
  box(M.metal, x, 0.51, z, 0.10, 0.035, 0.04);
}

function bench(x, z, w = 0.92) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * 0.35, 0.18, z, 0.045, 0.36, 0.28);
    box(M.metal, x + s * w * 0.35, 0.46, z - 0.13, 0.04, 0.47, 0.04);
  }
  for (const dz of [-0.10, 0, 0.10]) box(M.wood, x, 0.38, z + dz, w, 0.045, 0.085, { uv: 1 });
  for (const y of [0.54, 0.65]) box(M.wood, x, y, z - 0.13, w, 0.085, 0.045, { uv: 1 });
}

function crewRoof(W, D, top, H, isB) {
  const width = W - 0.1, depth = D - 0.85, z = -0.375;
  if (isB) {
    box(M.roof, 0, top + 0.065, z, width, 0.13, depth);
    for (const s of [-1, 1]) {
      box(M.cream, s * (W / 2 - 0.05), top + 0.14, z, 0.10, 0.28, depth);
      box(M.cream, 0, top + 0.14, z + s * depth / 2, width, 0.28, 0.10);
    }
    const x = (W - 0.5) * 0.3, zz = z - (D - 1.25) * 0.2;
    for (const s of [-1, 1]) box(M.metal, x + s * 0.29, top + 0.175, zz, 0.065, 0.09, 0.49);
    acUnit(x, H - 0.5, zz);
    return;
  }
  const a = width / 2, b = depth / 2, ridge = width / 4;
  polygon(M.roof, [[-a, top, z + b], [a, top, z + b], [ridge, H, z], [-ridge, H, z]]);
  polygon(M.roof, [[a, top, z - b], [-a, top, z - b], [-ridge, H, z], [ridge, H, z]]);
  polygon(M.roof, [[-a, top, z - b], [-a, top, z + b], [-ridge, H, z]]);
  polygon(M.roof, [[a, top, z + b], [a, top, z - b], [ridge, H, z]]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, top, z + s * b, width, 0.12, 0.10);
    box(M.roof, s * a, top, z, 0.10, 0.12, depth);
  }
}

export async function makeCrew(row) {
  const isB = row.h > 4.5, { w: W, d: D, h: H, entrance: e } = row;
  const bodyW = W - 0.5, bodyD = D - 1.25, z = -0.375, front = e.z - 0.14;
  const back = z - bodyD / 2, top = isB ? 4.48 : 2.98;
  // Only the original low plinth under the walls. No perimeter frame or paving.
  box(M.stone, 0, 0.10, z, bodyW + 0.15, 0.16, bodyD + 0.15);
  box(M.wall, 0, (top + 0.18) / 2, z, bodyW, top - 0.18, bodyD);
  crewRoof(W, D, top, H, isB);

  const floors = isB ? 3 : 2, step = (top - 0.18) / floors;
  for (let floor = 0; floor < floors; floor++) {
    const y = 0.18 + step * floor + (isB ? 0.9733333333 : 0.965);
    for (const side of [-1, 1]) {
      window(side * bodyW * 0.28, y, front, 0.77, isB ? 0.8466666667 : 0.83, '+z', true);
      for (const zz of [z - bodyD * 0.27, z + bodyD * 0.27]) {
        window(side * bodyW / 2, 1.145 + floor * step, zz, 0.73, 0.83, side > 0 ? '+x' : '-x', (floor + (side > 0 ? 1 : 0)) % 2 === 0);
      }
    }
  }
  for (const side of [-1, 1]) window(side * bodyW / 4, 1.22, back, 0.73, 0.78, '-z', true);
  door(e.x, e.z, 0.72, 1.4, front);

  // Original green slab, full depth and width, with the original standing panel
  // at the wall. Small brackets attach the slab securely to the facade.
  const canopyW = bodyW * 0.6;
  box(M.canopy, 0, 2.165, front + 0.50, canopyW, 0.13, 1.0);
  box(M.light, 0, 2.085, front + 0.60, 0.43, 0.03, 0.15);
  for (const s of [-1, 1]) {
    box(M.metal, s * canopyW * 0.39, 2.055, front + 0.17, 0.04, 0.09, 0.34);
    box(M.metal, s * canopyW * 0.39, 1.965, front + 0.035, 0.04, 0.15, 0.07);
  }
  box(M.door, 0, 2.225, front + 0.10, 1.80, 0.75, 0.09);
  label(0, 2.425, front + 0.148, 1.72, 0.30, [0, 0, 256, 64]);
  label(0, 1.98, front + 0.148, 1.63, 0.15, [0, 192, 256, 32]);
  lamp(-0.66, 1.78, front);
  mountedLabel(0.66, 1.40, front, 0.43, 0.12, [0, 128, 128, 32], '+z', M.cream);
  box(M.accent, -0.65, 0.82, front + 0.06, 0.22, 0.30, 0.12);
  box(M.metal, -0.65, 0.89, front + 0.123, 0.15, 0.025, 0.012);

  for (const side of [-1, 1]) {
    const x = side * bodyW * 0.28;
    box(M.accent, x, 0.61, front + 0.08, 0.58, 0.14, 0.16);
    box(M.stone, x, 0.684, front + 0.08, 0.51, 0.008, 0.12);
    for (const dx of [-0.18, 0, 0.18]) roundedBox(M.leaf, x + dx, 0.72, front + 0.08, 0.15, 0.10, 0.12, 0.04, { seg: 1, res: 1 });
    for (const dx of [-0.21, 0.21]) box(M.metal, x + dx, 0.54, front + 0.055, 0.025, 0.11, 0.11);
  }

  for (const s of [-1, 1]) {
    downpipe(s * bodyW / 2, back + 0.22, top, s > 0 ? '+x' : '-x');
    box(M.metal, s * (bodyW / 2 + 0.105), top - 0.025, back + 0.22, 0.21, 0.05, 0.05);
  }
  // Rear-wall condenser and supports stay inside the original roof overhang.
  box(M.metal, 0, 1.78, back - 0.085, 0.72, 0.055, 0.17);
  faceBox(M.cream, 0, 2.02, back, 0.67, 0.44, 0.17, '-z', 0.10);
  for (const yy of [1.91, 2.00, 2.09]) faceBox(M.metal, 0, yy, back, 0.52, 0.025, 0.012, '-z', 0.191);
  for (const dx of [-0.22, 0.22]) faceBox(M.metal, dx, 1.87, back, 0.035, 0.20, 0.14, '-z', 0.065);

  planter(-bodyW / 2 + 0.27, front + 0.35, true);
  bin(-bodyW / 2 + 0.68, front + 0.36, isB);
  bench(bodyW / 2 - 0.63, front + 0.46, 0.88);
  planter(bodyW / 2 - 0.21, front + 0.78);
  if (isB) {
    // Expanded dormitory's small drying rail is attached to the rear facade.
    for (const x of [-0.45, 0.45]) box(M.metal, x, 3.53, back - 0.07, 0.035, 0.035, 0.14);
    box(M.metal, 0, 3.53, back - 0.14, 0.94, 0.025, 0.025);
    for (const [x, mat] of [[-0.23, M.cream], [0.12, M.accent]]) box(mat, x, 3.36, back - 0.14, 0.23, 0.34, 0.012);
  } else {
    const yy = top + (H - top) * (1 - 1.12 / ((D - 0.85) / 2));
    cylinder(M.metal, 0.64, yy + 0.09, z - 1.12, 0.065, 0.18, { seg: 8, res: 1 });
    box(M.cream, 0.64, yy + 0.20, z - 1.12, 0.20, 0.04, 0.20);
  }
  return { materials: materials(isB, true), textures: await textures(), bake: { strength: 0.15 } };
}

function gableRoof(W, D, front, top) {
  const x = W / 2, back = -D / 2 + 0.045, f = front + 0.15, z = (back + f) / 2, ridge = top + 0.5;
  polygon(M.roof, [[-x, top, f], [x, top, f], [x, ridge, z], [-x, ridge, z]]);
  polygon(M.roof, [[x, top, back], [-x, top, back], [-x, ridge, z], [x, ridge, z]]);
  polygon(M.wall, [[-x + 0.015, top, back], [-x + 0.015, top, f], [-x + 0.015, ridge, z]]);
  polygon(M.wall, [[x - 0.015, top, f], [x - 0.015, top, back], [x - 0.015, ridge, z]]);
  for (const zz of [back, f]) box(M.roof, 0, top - 0.05, zz, W, 0.12, 0.09);
  box(M.roof, 0, ridge + 0.025, z, W, 0.05, 0.08);
  return { at: (xx, zz) => ridge - 0.5 * Math.abs(zz - z) / ((f - back) / 2), z };
}

function barrelRoof(W, D, front, top, H) {
  const half = W / 2, back = -D / 2, f = front + 0.15, n = 16, rise = H - top;
  const profile = Array.from({ length: n + 1 }, (_, i) => {
    const angle = Math.PI * i / n;
    return [half * Math.cos(angle), top + rise * Math.sin(angle)];
  });
  for (let i = 0; i < n; i++) {
    const [a, ya] = profile[i], [b, yb] = profile[i + 1];
    polygon(M.roof, [[b, yb, back], [b, yb, f], [a, ya, f], [a, ya, back]]);
    polygon(M.roof, [[a, ya, f], [b, yb, f], [b, yb - 0.055, f], [a, ya - 0.055, f]]);
    polygon(M.roof, [[b, yb, back], [a, ya, back], [a, ya - 0.055, back], [b, yb - 0.055, back]]);
    polygon(M.wall, [[0, top, f - 0.008], [a, ya - 0.057, f - 0.008], [b, yb - 0.057, f - 0.008]]);
    polygon(M.wall, [[0, top, back + 0.008], [b, yb - 0.057, back + 0.008], [a, ya - 0.057, back + 0.008]]);
  }
  return { at: (xx) => {
    for (let i = 0; i < n; i++) if (xx <= profile[i][0] && xx >= profile[i + 1][0]) {
      const [a, ya] = profile[i], [b, yb] = profile[i + 1];
      return ya + (yb - ya) * (xx - a) / (b - a);
    }
    return top;
  } };
}

function rollerDoor(x, front, index, D) {
  const z = front + 0.12;
  box(M.roof, x, 1.45, z - 0.04, 1.40, 1.80, 0.08);
  for (const side of [-1, 1]) box(M.cream, x + side * 0.735, 1.45, z + 0.018, 0.07, 1.88, 0.055);
  box(M.cream, x, 2.39, z + 0.018, 1.54, 0.08, 0.055);
  for (let i = 0; i < 5; i++) box(M.cream, x, 0.7175 + i * 0.3625, z + 0.020, 1.30, 0.035, 0.025);
  box(M.metal, x, 2.49, z + 0.03, 1.54, 0.12, 0.13);
  box(M.brass, x + 0.47, 0.88, z + 0.043, 0.13, 0.035, 0.025);
  // Restore concrete loading platforms, with supporting masonry to the ground.
  box(M.stone, x, 0.315, D / 2 - 0.68, 1.65, 0.63, 0.44);
  box(M.stone, x, 0.21, D / 2 - 0.345, 1.65, 0.42, 0.23);
  box(M.stone, x, 0.105, D / 2 - 0.115, 1.65, 0.21, 0.23);
  for (const [y, zz] of [[0.634, D / 2 - 0.475], [0.424, D / 2 - 0.245], [0.214, D / 2 - 0.015]]) box(M.cream, x, y, zz, 1.49, 0.008, 0.025);
  mountedLabel(x, 2.80, front, 0.43, 0.23, [index * 85.3333, 160, 85.3333, 32], '+z', M.cream);
}

export async function makeRepair(row) {
  const isB = row.h > 5, { w: W, d: D, h: H, entrance: e } = row;
  const bodyW = W - (isB ? 0.3 : 0.15), bodyD = D - (isB ? 1.1 : 1.145);
  const z = isB ? -0.4 : -0.3775, front = z + bodyD / 2, back = z - bodyD / 2, top = isB ? 4.23 : 3.63;
  box(M.stone, 0, 0.10, z, bodyW + 0.15, 0.16, bodyD + 0.15);
  box(M.wall, 0, (top + 0.18) / 2, z, bodyW, top - 0.18, bodyD);
  const roof = isB ? barrelRoof(W, D, front, top, H) : gableRoof(W, D, front, top);
  for (const side of [-1, 1]) {
    const x = side * W * (isB ? 0.25 : 1 / 6), half = 0.007;
    if (isB) {
      const leftY = roof.at(x - half) + 0.003, rightY = roof.at(x + half) + 0.003;
      polygon(M.seam, [[x - half, leftY, front + 0.12], [x + half, rightY, front + 0.12], [x + half, rightY, -D / 2 + 0.03], [x - half, leftY, -D / 2 + 0.03]]);
    } else {
      for (const zz of [-D / 2 + 0.045, front + 0.15]) {
        const points = [[x - half, top + 0.003, zz], [x + half, top + 0.003, zz], [x + half, top + 0.503, roof.z], [x - half, top + 0.503, roof.z]];
        polygon(M.seam, zz > roof.z ? points : points.reverse());
      }
    }
  }
  for (let i = 0; i < 3; i++) rollerDoor((i - 1) * bodyW * 0.32, front, i, D);
  door(e.x, e.z, 0.65, 1.60, front);
  // Center personnel door is a separate real leaf in the original middle bay.
  door(0, front + 0.155, 0.72, 1.4, front + 0.12, 0.63, false);
  mountedLabel(0, isB ? 3.76 : 3.18, front, 3.15, 0.39, [0, 64, 256, 64]);
  mountedLabel(e.x, 2.12, front, 0.46, 0.12, [128, 128, 128, 32], '+z', M.cream);
  lamp(e.x, 2.40, front);
  for (const side of [-1, 1]) {
    for (const zz of [z - bodyD * 0.29, z, z + bodyD * 0.29]) window(side * bodyW / 2, 2.55, zz, 1.03, 0.66, side > 0 ? '+x' : '-x', true);
    downpipe(side * bodyW / 2, back + 0.32, top - 0.05, side > 0 ? '+x' : '-x');
  }
  // Low wide cream rooftop condensers, at the original x/z positions. Their
  // visible casings stay completely above the roof and below catalog height.
  const acX = bodyW * 0.38, acZ = z - bodyD * 0.15;
  for (const side of [-1, 1]) {
    const x = side * acX, base = isB ? roof.at(side * (acX - 0.459)) + 0.005 : roof.at(x, acZ + 0.2985) + 0.005;
    const height = Math.min(0.5, H - base);
    acUnit(x, base, acZ, 0.9, height, 0.585);
  }
  // Back access has jambs, a dark leaf, handle, light and a proper landing.
  const rearX = bodyW * 0.29;
  faceBox(M.door, rearX, 0.96, back, 0.70, 1.56, 0.05, '-z', 0.028);
  for (const side of [-1, 1]) faceBox(M.cream, rearX + side * 0.39, 0.98, back, 0.08, 1.64, 0.08, '-z', 0.035);
  faceBox(M.cream, rearX, 1.84, back, 0.86, 0.08, 0.08, '-z', 0.035);
  faceBox(M.brass, rearX - 0.22, 0.97, back, 0.035, 0.13, 0.04, '-z', 0.073);
  box(M.stone, rearX, 0.08, back - 0.07, 0.90, 0.16, 0.14);
  faceBox(M.light, rearX, 2.04, back, 0.16, 0.09, 0.08, '-z', 0.04);
  box(M.roof, rearX, 2.15, back - 0.065, 0.96, 0.055, 0.13);
  mountedLabel(-1.0, 1.53, back, 1.44, 0.20, [0, 224, 256, 32], '-z', M.cream);
  const detailX = bodyW * 0.18;
  bin(detailX, front + 0.36, isB);
  planter(detailX + 0.44, front + 0.36, true);
  bench(-detailX, front + 0.38, 0.88);
  return { materials: materials(isB, false), textures: await textures(), bake: { strength: 0.15 } };
}
