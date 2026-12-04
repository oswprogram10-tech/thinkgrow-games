// Convenience stores and specialist grocers. Dimensions reconstruct the original
// shop family; the catalog footprint includes the canopy, not just the masonry.
import { allParts, box, cylinder, decal, prism, roundedBox, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld180-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map((v) => linear(v * k / 255)), 1];
const SLATE = [0.1221388, 0.1778884, 0.2015563, 1];
const GLASS = [0.3467041, 0.6239604, 0.5583404, 1];
const GREEN = [0.13843, 0.26225, 0.22697, 1];

function roofFace(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const flip = n[1] < 0, length = Math.hypot(...n);
  n = n.map((value) => value / length * (flip ? -1 : 1));
  const indices = vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  allParts().push({
    material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((p) => [p[0] / 1.8, p[2] / 1.8]), indices,
    box: {
      min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))),
    },
  });
}

function hipRoof(roof, slate, row, cz, depth) {
  const x = row.w / 2 - 0.05, z = depth / 2;
  const fl = [-x, 2.63, cz + z], fr = [x, 2.63, cz + z];
  const bl = [-x, 2.63, cz - z], br = [x, 2.63, cz - z];
  const rl = [-x / 2, row.h, cz], rr = [x / 2, row.h, cz];
  for (const face of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) roofFace(roof, face);
  // Original 12 cm fascias, with no raised tiles or extra roof volume.
  for (const s of [-1, 1]) {
    box(slate, 0, 2.63, cz + s * z, row.w - 0.10, 0.12, 0.10);
    box(slate, s * x, 2.63, cz, 0.10, 0.12, depth);
  }
}

// Strip walls leave real recesses for panes and doors without any hidden solid
// building box behind them. The original has no open cut-away faces.
function wall(material, center, width, bottom, top, thick, openings, axis = 'z') {
  const lo = center[0] - width / 2, hi = center[0] + width / 2;
  const ys = [...new Set([bottom, top, ...openings.flatMap((o) => [Math.max(bottom, o.y - o.h / 2), Math.min(top, o.y + o.h / 2)])])].sort((a, b) => a - b);
  const panel = (a, b, y0, y1) => {
    if (b - a < 0.001 || y1 - y0 < 0.001) return;
    if (axis === 'z') box(material, (a + b) / 2, (y0 + y1) / 2, center[1], b - a, y1 - y0, thick);
    else box(material, center[1], (y0 + y1) / 2, (a + b) / 2, thick, y1 - y0, b - a);
  };
  for (let i = 0; i < ys.length - 1; i++) {
    const y0 = ys[i], y1 = ys[i + 1], mid = (y0 + y1) / 2;
    const holes = openings.filter((o) => Math.abs(mid - o.y) < o.h / 2)
      .map((o) => [Math.max(lo, o.x - o.w / 2), Math.min(hi, o.x + o.w / 2)]).sort((a, b) => a[0] - b[0]);
    let cursor = lo;
    for (const [a, b] of holes) { panel(cursor, a, y0, y1); cursor = Math.max(cursor, b); }
    panel(cursor, hi, y0, y1);
  }
}

function atlasDecal(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

export async function makeShop(row, kind) {
  const big = /-b-v1$/.test(row.short), grocery = kind === 'grocery';
  if (!row.entrance || Math.abs(row.entrance.nx) > 1e-6 || Math.abs(row.entrance.nz - 1) > 1e-6)
    throw new Error(`Unexpected shop entrance: ${JSON.stringify(row.entrance)}`);
  const textures = await bundleTextures(), materials = [], m = {};
  const mat = (key, name, color, texture) => {
    m[key] = materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }) - 1;
    return m[key];
  };
  const wallColor = big
    ? (grocery ? mix(PALETTE.peach, PALETTE.butter, 0.55) : mix(PALETTE.mint, PALETTE.sage, 0.10))
    : mix(PALETTE.cream, PALETTE.butter, grocery ? 0.65 : 0.45);
  mat('wall', 'Flat clear shop render', rgba(wallColor));
  mat('trim', 'Warm cream window and doorway frames', [0.94731, 0.87137, 0.70838, 1]);
  mat('parapet', 'Original cream parapet and rooftop room', [0.86316, 0.77582, 0.60383, 1]);
  mat('stone', 'Sandstone foundation and separate entrance steps', rgba(PALETTE.sand));
  mat('door', 'Dark saturated shop and service door enamel', big
    ? rgba(grocery ? [113, 48, 66] : [43, 58, 111])
    : GREEN);
  mat('canopy', big ? 'Solid terracotta canopy with right return' : 'Solid full-width sage green canopy', big
    ? [0.48515, 0.15896, 0.08866, 1] : [0.28315, 0.36625, 0.18116, 1]);
  mat('roof', 'Original smooth dark slate roof slopes', SLATE);
  mat('slate', 'Original dark slate fascias, roof deck and gable ends', SLATE);
  mat('timber', 'Oiled oak shop joinery', [1, 1, 1, 1], 2);
  mat('metal', 'Matte graphite brackets and rainwater fittings', rgba(PALETTE.charcoal, 0.83));
  mat('steel', 'Matte shaded steel fan blades and fixture covers', rgba(mix(PALETTE.steel, PALETTE.charcoal, 0.45)));
  mat('brass', 'Warm brass door and shop hardware', rgba(PALETTE.brass));
  mat('green', 'Leaf green plants and display goods', rgba(PALETTE.sage, 0.70));
  mat('mint', 'Fresh mint tips', rgba(PALETTE.mint, 0.88));
  mat('clay', 'Terracotta pots and produce bowls', rgba(PALETTE.clay, 0.88));
  mat('red', 'Red apples and packages', rgba(mix(PALETTE.clay, PALETTE.blush, 0.35), 0.86));
  mat('gold', 'Golden citrus and coffee containers', rgba(PALETTE.butter, 0.90));
  mat('glass', 'Original clean flat opaque aqua glass', GLASS);
  mat('inside', 'Warm display recesses', rgba(PALETTE.butter));
  mat('light', 'Warm ivory lamp diffuser', rgba(PALETTE.ivory));
  mat('signBase', 'Original green standing sign panel', GREEN);
  mat('sign', 'Shared Korean shop signs with cup emblem', [1, 1, 1, 1], 0);
  mat('labels', 'Shared Korean neighbourhood label atlas', [1, 1, 1, 1], 1);
  mat('shopGlass', 'Flat aqua glazing with stocked display behind it', [1, 1, 1, 1], 3);
  mat('curtainGlass', 'Flat aqua glazing with cream curtain edges', [1, 1, 1, 1], 4);
  mat('soil', 'Potting soil and recessed grilles', rgba(PALETTE.charcoal, 0.58));

  const rects = {
    open: [0, 0, 128, 64], number: [big ? 192 : 128, grocery ? 32 : 0, 64, 32],
    local: [0, 64, 128, 64], price: [128, 64, 64, 32], drinks: [128, 96, 64, 32],
    recycle: [192, 64, 64, 64], menu: [grocery ? 128 : 0, 128, 128, 128],
  };
  const label = (key, x, y, z, w, h, face = '+z') => atlasDecal(m.labels, rects[key], x, y, z, w, h, face);
  const C = (mat, x, y, z, r, h, options = {}) => cylinder(mat, x, y, z, r, h, { seg: 8, res: 10, ...options });

  const cx = big ? -0.1375 : 0, cz = big ? -0.5375 : -0.315;
  const bw = row.w - (big ? 0.775 : 0.50), bd = row.d - (big ? 1.575 : 1.13);
  const left = cx - bw / 2, right = cx + bw / 2, front = cz + bd / 2, back = cz - bd / 2;
  const top = big ? 4.13 : 2.63, canopyY = big ? 2.15 : 1.95;
  const ex = row.entrance.x, ez = row.entrance.z, rearX = cx - bw * 0.29;
  const lowWindows = [
    { x: cx - bw * 0.31, y: 1.155, w: bw * 0.24, h: 1.08 },
    { x: cx + bw * 0.30, y: 1.155, w: bw * 0.24, h: 1.08 },
  ];
  const upperWindows = big ? [-0.31, 0, 0.30].map((x) => ({ x: cx + bw * x, y: 3.555, w: bw * 0.20, h: 0.62 })) : [];
  const sideWindows = [
    { x: cz - bd * 0.27, y: 1.14, w: 0.65, h: 0.85 },
    { x: cz + bd * 0.22, y: 1.14, w: 0.65, h: 0.85 },
  ];

  box(m.stone, cx, 0.10, cz, bw + 0.15, 0.16, bd + 0.15);
  box(m.inside, cx, 0.19, cz, bw - 0.24, 0.04, bd - 0.24);
  wall(m.wall, [cx, front - 0.09], bw, 0.18, top, 0.18,
    [...lowWindows, ...upperWindows, { x: ex, y: 1.0, w: 0.90, h: 1.64 }]);
  wall(m.wall, [cx, back + 0.09], bw, 0.18, top, 0.18, [{ x: rearX, y: 0.965, w: 0.67, h: 1.57 }]);
  wall(m.wall, [cz, right - 0.09], bd - 0.18, 0.18, top, 0.18, sideWindows, 'x');
  box(m.wall, left + 0.09, (top + 0.18) / 2, cz, 0.18, top - 0.18, bd - 0.18);
  box(m.wall, cx, top - 0.045, cz, bw - 0.36, 0.09, bd - 0.36);

  function window(o, side = false, shop = false, index = 0) {
    const plane = side ? right : front;
    const b = (mat, x, y, z, w, h, d) => side ? box(mat, z, y, x, d, h, w) : box(mat, x, y, z, w, h, d);
    b(m.inside, o.x, o.y, plane - 0.14, o.w, o.h, 0.025);
    b(m.glass, o.x, o.y, plane + 0.102, o.w, o.h, 0.016);
    // Artwork and crossbars sit successively forward; no coincident pane faces.
    if (side) decal(m.curtainGlass, plane + 0.116, o.y, o.x, o.w, o.h, '+x');
    else if (shop) atlasDecal(m.shopGlass, [index * 128, grocery ? 128 : 0, 128, 128], o.x, o.y, plane + 0.116, o.w, o.h);
    else decal(m.curtainGlass, o.x, o.y, plane + 0.116, o.w, o.h, '+z');
    for (const s of [-1, 1]) {
      b(m.trim, o.x + s * (o.w / 2 + 0.0325), o.y, plane + 0.045, 0.065, o.h + 0.13, 0.075);
      b(m.trim, o.x, o.y + s * (o.h / 2 + 0.0325), plane + 0.045, o.w, 0.065, 0.075);
    }
    b(m.trim, o.x, o.y, plane + 0.143, 0.035, o.h, 0.024);
    b(m.trim, o.x, o.y - 0.0475, plane + 0.143, o.w, 0.035, 0.024);
    b(m.trim, o.x, o.y - o.h / 2 - 0.075, plane + 0.105, o.w + 0.22, 0.07, 0.19);
  }
  lowWindows.forEach((o, i) => window(o, false, true, i));
  sideWindows.forEach((o) => window(o, true));
  upperWindows.forEach((o) => window(o));

  // A short reveal connects the original wall to the exact catalog entrance.
  const reveal = ez - front;
  for (const s of [-1, 1]) box(m.wall, ex + s * 0.415, 1.0, front + reveal / 2, 0.07, 1.64, reveal);
  box(m.trim, ex, 1.80, front + reveal / 2, 0.90, 0.08, reveal);
  box(m.door, ex, 0.98, ez - 0.03, 0.76, 1.60, 0.06);
  for (const s of [-1, 1]) box(m.trim, ex + s * 0.42, 1.0, ez - 0.025, 0.08, 1.64, 0.09);
  box(m.trim, ex, 1.80, ez - 0.025, 0.92, 0.08, 0.09);
  for (const x of [-0.23, 0, 0.23]) box(m.brass, ex + x, 0.98, ez + 0.012, 0.018, 1.36, 0.016);
  box(m.brass, ex, 0.30, ez + 0.013, 0.64, 0.075, 0.018);
  for (const y of [0.84, 1.03]) box(m.brass, ex + 0.26, y, ez + 0.035, 0.045, 0.035, 0.07);
  box(m.brass, ex + 0.26, 0.935, ez + 0.070, 0.028, 0.24, 0.035);
  label('open', ex - 0.025, 1.43, ez + 0.027, 0.40, 0.20);
  box(m.stone, ex, 0.04, ez + 0.08, 0.98, 0.08, 0.25);
  box(m.stone, ex, 0.115, ez - 0.055, 0.92, 0.07, 0.25);
  box(m.stone, ex, 0.165, front + reveal / 2, 0.83, 0.03, reveal);
  box(m.metal, ex, 1.90, ez - 0.10, 0.20, 0.10, 0.20);
  box(m.light, ex, 1.847, ez - 0.045, 0.15, 0.018, 0.17);
  box(m.metal, ex, (canopyY + 1.94) / 2, ez - 0.13, 0.055, canopyY - 1.94, 0.055);
  box(m.signBase, ex + 0.65, 1.57, front + 0.035, 0.35, 0.24, 0.07);
  label('number', ex + 0.65, 1.57, front + 0.077, 0.32, 0.21);

  // Separate rear service door, frame, leaf, hardware, threshold and wall lamp.
  box(m.door, rearX, 0.905, back - 0.105, 0.65, 1.45, 0.06);
  for (const s of [-1, 1]) box(m.trim, rearX + s * 0.365, 0.965, back - 0.045, 0.08, 1.57, 0.08);
  box(m.trim, rearX, 1.71, back - 0.045, 0.81, 0.08, 0.08);
  for (const x of [-0.195, 0, 0.195]) box(m.brass, rearX + x, 0.90, back - 0.146, 0.018, 1.20, 0.014);
  box(m.brass, rearX - 0.21, 0.92, back - 0.17, 0.025, 0.20, 0.06);
  box(m.stone, rearX, 0.06, back - 0.10, 0.87, 0.12, 0.22);
  box(m.metal, rearX + 0.55, 1.78, back - 0.065, 0.17, 0.18, 0.13);
  box(m.light, rearX + 0.55, 1.78, back - 0.14, 0.12, 0.12, 0.02);

  if (big) {
    // Partition the original L outline so its solid top has no overlapping faces.
    box(m.canopy, cx, 2.215, front + 0.725, bw + 0.45, 0.13, 1.20);
    box(m.canopy, cx - 0.175, 2.215, front + 0.05, bw + 0.10, 0.13, 0.15);
    box(m.canopy, right + 0.20, 2.215, cz, 0.65, 0.13, bd + 0.25);
    for (const x of [left - 0.125, right + 0.125]) box(m.timber, x, 1.075, front + 1.225, 0.10, 2.15, 0.10);
    box(m.slate, cx, 4.195, cz, bw + 0.40, 0.13, bd + 0.40);
    for (const s of [-1, 1]) {
      // The four members meet at their edges; their horizontal tops never overlap.
      box(m.parapet, cx + s * (bw / 2 + 0.20), 4.27, cz, 0.10, 0.28, bd + 0.50);
      box(m.parapet, cx, 4.27, cz + s * (bd / 2 + 0.20), bw + 0.30, 0.28, 0.10);
    }
    // Full-height original rooftop room, on the roof, with a left-right gable.
    const hw = bw * 0.36, hd = bd * 0.55, hx = cx - bw * 0.25, hz = cz - bd * 0.20;
    box(m.stone, hx, 4.28, hz, hw + 0.15, 0.04, hd + 0.15);
    box(m.parapet, hx, 4.625, hz, hw, 0.65, hd);
    prism(m.roof, m.slate, hx, 4.95, hz, hw + 0.40, hd + 0.40, 0.70,
      { ridge: 'x', slab: 0.08, res: 0, uv: 1.8 });
    for (const s of [-1, 1]) box(m.slate, hx, 4.90, hz + s * (hd / 2 + 0.20), hw + 0.40, 0.12, 0.09);
    roundedBox(m.slate, hx, row.h - 0.0433, hz, hw + 0.40, 0.0866, 0.10, 0.016, { seg: 1, res: 10 });
    box(m.door, hx + 0.25, 4.59, hz + hd / 2 + 0.018, 0.42, 0.55, 0.036);
    box(m.brass, hx + 0.39, 4.59, hz + hd / 2 + 0.05, 0.02, 0.08, 0.028);
    for (let i = 0; i < 4; i++) box(m.metal, hx - 0.43, 4.47 + i * 0.08, hz + hd / 2 + 0.022, 0.32, 0.026, 0.044);
    // Compact rooftop water tank with a broad foot and lid, below the gable.
    const tx = cx + bw * 0.27, tz = cz - bd * 0.18;
    box(m.metal, tx, 4.30, tz, 0.57, 0.08, 0.52);
    C(m.stone, tx, 4.50, tz, 0.23, 0.32, { seg: 10 });
    for (const y of [4.40, 4.58]) C(m.metal, tx, y, tz, 0.235, 0.025, { seg: 10, caps: false });
    C(m.metal, tx, 4.68, tz, 0.25, 0.04, { seg: 10 });
    box(m.metal, tx + 0.24, 4.40, tz, 0.045, 0.20, 0.045);
  } else {
    box(m.canopy, cx, 2.015, front + 0.43, bw + 0.20, 0.13, 0.90);
    hipRoof(m.roof, m.slate, row, cz, bd + 0.40);
    // A low wide vent with two feet meeting the rear roof slope.
    const vx = cx + bw * 0.27, vz = cz - bd * 0.34, run = (bd + 0.40) / 2;
    const surface = (z) => 2.63 + 0.70 * (1 - Math.abs(z - cz) / run), vy = surface(vz) + 0.17;
    for (const s of [-1, 1]) {
      const z = vz + s * 0.11, low = surface(z) - 0.008, high = vy - 0.06;
      box(m.metal, vx, (low + high) / 2, z, 0.30, high - low, 0.04);
    }
    box(m.slate, vx, vy, vz, 0.38, 0.12, 0.30);
    box(m.metal, vx, vy + 0.085, vz, 0.43, 0.05, 0.35);
  }

  const sy = big ? 2.705 : 2.545, sz = front + 0.395;
  box(m.signBase, cx, sy, sz, 1.65, 0.75, 0.09);
  atlasDecal(m.sign, [0, grocery ? 128 : 0, 256, 128], cx, sy, sz + 0.052, 1.62, 0.72);
  for (const s of [-1, 1]) {
    const bottom = canopyY + 0.13, upper = sy - 0.375;
    box(m.metal, cx + s * 0.57, (bottom + upper) / 2, sz - 0.02, 0.045, upper - bottom, 0.055);
    // The standing B panel also connects horizontally to the upper wall.
    if (big) box(m.metal, cx + s * 0.57, sy - 0.12, front + 0.175, 0.045, 0.045, 0.35);
  }

  // Original four-container street counter, stocked for the shop's role.
  const counterX = cx - bw * 0.32, counterZ = front + 0.58;
  roundedBox(m.timber, counterX, 0.375, counterZ, 1.05, 0.55, 0.45, 0.022, { seg: 1, res: 10 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(m.timber, counterX + sx * 0.42, 0.05, counterZ + sz * 0.145, 0.075, 0.10, 0.075);
  box(m.timber, counterX, 0.675, counterZ, 1.09, 0.05, 0.49);
  label('local', counterX, 0.40, counterZ + 0.232, 0.79, 0.30);
  for (let i = 0; i < 4; i++) {
    const x = counterX + (i - 1.5) * 0.25;
    C(i % 2 ? m.signBase : m.brass, x, 0.78, counterZ, 0.08, 0.16);
    C(grocery ? (i % 2 ? m.red : m.gold) : m.gold, x, 0.865, counterZ, 0.068, 0.025);
    box(m.trim, x, 0.78, counterZ + 0.082, 0.095, 0.06, 0.012);
    if (!grocery) box(m.brass, x + 0.055, 0.82, counterZ, 0.065, 0.04, 0.025);
  }
  box(m.metal, counterX, 0.7225, counterZ + 0.15, 0.27, 0.045, 0.16);
  box(m.trim, counterX, 0.755, counterZ + 0.15, 0.29, 0.02, 0.17);
  box(m.metal, counterX, 0.835, counterZ + 0.19, 0.025, 0.14, 0.025);
  roundedBox(m.metal, counterX, 0.92, counterZ + 0.19, 0.20, 0.10, 0.035, 0.008, { seg: 1, res: 10 });
  label('price', counterX, 0.923, counterZ + 0.2145, 0.17, 0.07);

  if (grocery) {
    // A separate slatted produce crate distinguishes the grocer's street display.
    const x = counterX + 0.81, z = front + 0.55;
    box(m.timber, x, 0.025, z, 0.40, 0.05, 0.34);
    // Produce underneath supports the six visible pieces at the top of the crate.
    box(m.gold, x, 0.135, z, 0.31, 0.175, 0.25);
    for (const side of [-1, 1]) {
      box(m.timber, x + side * 0.18, 0.15, z, 0.04, 0.25, 0.34);
      for (const y of [0.10, 0.22]) box(m.timber, x, y, z + side * 0.15, 0.32, 0.055, 0.04);
    }
    for (let i = 0; i < 3; i++) for (const dz of [-0.07, 0.07]) {
      C((i + Number(dz > 0)) % 2 ? m.red : m.gold, x + (i - 1) * 0.10, 0.265, z + dz, 0.055, 0.085);
      box(m.green, x + (i - 1) * 0.10, 0.315, z + dz, 0.045, 0.018, 0.025);
    }
  }

  function plant(x, z, radius = 0.14) {
    C(m.clay, x, 0.13, z, radius, 0.26);
    C(m.stone, x, 0.265, z, radius * 1.06, 0.035);
    C(m.soil, x, 0.285, z, radius * 0.88, 0.012);
    box(m.green, x, 0.40, z, 0.025, 0.23, 0.025);
    for (const [dx, y, dz, angle] of [[-0.07, 0.40, 0, -32], [0.07, 0.44, 0.025, 30], [0.0, 0.53, -0.025, -12]]) {
      const center = [x + dx, y, z + dz];
      transform(box(y > 0.5 ? m.mint : m.green, ...center, 0.19, 0.07, 0.12), { rotZ: angle, about: center });
    }
  }
  plant(right - 0.13, front + 0.60);
  if (big) plant(left + 0.25, front + 0.80, 0.15);

  const menuX = cx + bw * 0.31, menuZ = front + 0.33;
  box(m.timber, menuX, 0.43, menuZ, 0.48, 0.68, 0.075);
  label('menu', menuX, 0.44, menuZ + 0.044, 0.43, 0.60);
  for (const s of [-1, 1]) {
    const leg = box(m.timber, menuX + s * 0.17, 0.20, menuZ - 0.10, 0.045, 0.40, 0.045);
    transform(leg, { rotX: 18, about: [menuX + s * 0.17, 0.40, menuZ - 0.035] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
    box(m.timber, menuX + s * 0.17, 0.115, menuZ + 0.02, 0.045, 0.23, 0.045);
  }

  // A small slatted bench fits the original blind left side.
  const benchX = left - 0.115, benchZ = cz + 0.35;
  for (const dx of [-0.055, 0.055]) box(m.timber, benchX + dx, 0.36, benchZ, 0.095, 0.06, 1.03);
  for (const y of [0.55, 0.66]) box(m.timber, left - 0.026, y, benchZ, 0.05, 0.075, 1.03);
  for (const s of [-1, 1]) {
    box(m.metal, benchX, 0.165, benchZ + s * 0.37, 0.16, 0.33, 0.06);
    box(m.metal, left - 0.025, 0.48, benchZ + s * 0.37, 0.04, 0.40, 0.045);
  }

  // AC cabinet and brackets touch the wall. The unit fits between the original
  // side windows; the convenience shop also has a slim drinks cabinet below it.
  const acX = right + 0.09, acZ = cz - bd * 0.05, acY = big ? 2.95 : 2.12;
  box(m.stone, acX, acY, acZ, 0.22, 0.40, 0.66);
  C(m.soil, acX + 0.12, acY, acZ, 0.137, 0.02, { axis: 'x', seg: 10 });
  C(m.metal, acX + 0.136, acY, acZ, 0.108, 0.015, { axis: 'x', seg: 10 });
  const fan = [acX + 0.149, acY, acZ];
  for (const angle of [0, 120, 240]) {
    const blade = box(m.steel, fan[0], fan[1], fan[2] + 0.045, 0.012, 0.025, 0.105);
    transform(blade, { rotX: angle, about: fan });
  }
  C(m.steel, acX + 0.151, acY, acZ, 0.028, 0.014, { axis: 'x' });
  for (const dz of [-0.085, 0, 0.085]) box(m.stone, acX + 0.15, acY, acZ + dz, 0.012, 0.26, 0.014);
  for (const s of [-1, 1]) box(m.metal, right + 0.09, acY - 0.225, acZ + s * 0.24, 0.25, 0.055, 0.055);
  box(m.trim, right + 0.018, acY - 0.43, acZ - 0.25, 0.036, 0.55, 0.036);
  if (!grocery) {
    const z = cz - bd * 0.04, x = right + 0.105;
    box(m.signBase, x, 0.77, z, 0.21, 1.30, 0.64);
    box(m.metal, x, 0.06, z, 0.21, 0.12, 0.58);
    box(m.glass, right + 0.216, 0.84, z, 0.012, 0.80, 0.54);
    label('drinks', right + 0.226, 1.31, z, 0.53, 0.15, '+x');
    for (let level = 0; level < 2; level++) for (let i = 0; i < 3; i++) {
      const zz = z + (i - 1) * 0.15, y = 0.63 + level * 0.32;
      box([m.red, m.gold, m.mint][i], right + 0.228, y, zz, 0.012, 0.18, 0.09);
      box(m.trim, right + 0.237, y + 0.10, zz, 0.010, 0.025, 0.07);
    }
    box(m.metal, right + 0.227, 0.34, z, 0.02, 0.11, 0.38);
  }
  for (const x of [left + 0.08, right - 0.08]) {
    const ytop = big ? 4.20 : 2.60, z = back - 0.037;
    C(m.metal, x, (ytop + 0.15) / 2, z, 0.025, ytop - 0.15);
    box(m.metal, x, 0.15, z - 0.035, 0.05, 0.07, 0.12);
    box(m.metal, x, ytop - 0.035, back - 0.10, 0.05, 0.07, big ? 0.28 : 0.25);
    for (const y of [0.50, 1.65, ...(big ? [3.1] : [])]) box(m.stone, x, y, back - 0.035, 0.08, 0.045, 0.07);
  }
  for (let i = 0; i < 2; i++) {
    const x = cx + 0.72 + i * 0.42, z = back - 0.08;
    box(i ? m.clay : m.signBase, x, 0.26, z, 0.32, 0.52, 0.18);
    box(m.metal, x, 0.54, z, 0.35, 0.04, 0.20);
    box(m.soil, x, 0.48, z - 0.097, 0.17, 0.045, 0.012);
    label('recycle', x, 0.28, z - 0.101, 0.22, 0.24, '-z');
  }
  box(m.stone, cx + bw * 0.20, 1.18, back - 0.045, 0.27, 0.34, 0.08);
  C(m.metal, cx + bw * 0.20, 1.18, back - 0.09, 0.07, 0.02, { axis: 'z' });
  box(m.steel, cx + bw * 0.20, 1.18, back - 0.104, 0.075, 0.035, 0.008);

  if (big) {
    const x = upperWindows[2].x;
    box(m.clay, x, 3.045, front + 0.115, 0.70, 0.14, 0.23);
    box(m.soil, x, 3.12, front + 0.115, 0.65, 0.012, 0.19);
    for (const dx of [-0.23, 0, 0.23]) box(dx ? m.green : m.mint, x + dx, 3.18, front + 0.16, 0.17, 0.14, 0.13);
  } else {
    const z = sideWindows[1].x;
    box(m.clay, right + 0.10, 0.49, z, 0.20, 0.14, 0.60);
    box(m.soil, right + 0.10, 0.565, z, 0.17, 0.012, 0.55);
    for (const dz of [-0.18, 0, 0.18]) box(dz ? m.green : m.mint, right + 0.16, 0.62, z + dz, 0.11, 0.13, 0.15);
  }
  return { materials, textures, bake: { strength: 0.15 } };
}
