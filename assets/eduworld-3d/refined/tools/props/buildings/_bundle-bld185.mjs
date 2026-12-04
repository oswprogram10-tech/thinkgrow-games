import { allParts, box, cylinder, decal, prism, roundedBox, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld185-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map((v) => linear(v * k / 255)), 1];
const SLATE = [0.1221388, 0.1778884, 0.2015563, 1];
const GLASS = [0.3467041, 0.6239604, 0.5583404, 1];

function roofFace(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const flip = n[1] < 0, length = Math.hypot(...n);
  n = n.map((value) => value / length * (flip ? -1 : 1));
  const indices = vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const part = {
    material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((p) => [p[0] / 1.8, p[2] / 1.8]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) },
  };
  allParts().push(part);
}

// Preserve A's half-width ridge, four hip slopes, and original 10 cm perimeter edges.
function hipRoof(roof, edge, row, cz, depth) {
  const x = row.w / 2 - 0.05, z = depth / 2;
  const fl = [-x, 2.63, cz + z], fr = [x, 2.63, cz + z];
  const bl = [-x, 2.63, cz - z], br = [x, 2.63, cz - z];
  const rl = [-x / 2, row.h, cz], rr = [x / 2, row.h, cz];
  for (const face of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) roofFace(roof, face);
  for (const s of [-1, 1]) {
    box(edge, 0, 2.63, cz + s * z, row.w - 0.10, 0.12, 0.10);
    box(edge, s * x, 2.63, cz, 0.10, 0.12, depth);
  }
}

// Horizontal wall strips avoid hidden solid boxes behind window panes and avoid excess subdivisions.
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

export default async function make(row) {
  const big = row.short?.includes('-b-') || row.name.includes('B ·');
  const textures = await bundleTextures(), materials = [];
  const mat = (name, color, texture) => {
    materials.push({ name, color, ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const exterior = mat('Flat warm cream render, same colour on both storeys', rgba(mix(PALETTE.cream, big ? PALETTE.peach : PALETTE.butter, big ? 0.26 : 0.18)));
  const trim = mat('Warm cream painted window and doorway frames', rgba(mix(PALETTE.ivory, PALETTE.butter, 0.23)));
  const stone = mat('Sandstone plinth and real entrance steps', rgba(PALETTE.sand));
  const door = mat('Dark saturated shop and service doors', big ? rgba(mix(PALETTE.teal, PALETTE.navy, 0.53), 0.66) : [0.1384, 0.2623, 0.227, 1]);
  const canopy = mat(big ? 'Solid terracotta canopy, original corner wrap' : 'Solid sage canopy, original full width', big ? [0.48515, 0.15896, 0.08866, 1] : [0.28315, 0.36625, 0.18116, 1]);
  const roof = mat('Dark slate roof tiles', [1, 1, 1, 1], 3);
  const slate = mat('Original dark slate flat roof and fascias', SLATE);
  const timber = mat('Oiled oak shop joinery and counter', [1, 1, 1, 1], 2);
  const metal = mat('Matte charcoal fixtures and rainwater pipes', rgba(PALETTE.charcoal, 0.83));
  const brass = mat('Warm brass handles, lids and fittings', rgba(PALETTE.brass));
  const leaf = mat('Sage herb leaves', rgba(PALETTE.sage, 0.68));
  const leafLight = mat('Mint herb tips', rgba(PALETTE.mint, 0.85));
  const clay = mat('Terracotta pots', rgba(PALETTE.clay, 0.91));
  const grain = mat('Golden refill grains', rgba(PALETTE.butter, 0.89));
  const beans = mat('Dry beans and loose tea', rgba(mix(PALETTE.brass, PALETTE.clay, 0.45), 0.72));
  const glass = mat('Original clean flat opaque mint glazing', GLASS);
  const inner = mat('Warm display reveals', rgba(PALETTE.butter));
  const light = mat('Warm ivory lamp diffusers', rgba(PALETTE.ivory));
  const signBase = mat('Forest green sign panel with original cup emblem', [0.1384, 0.2623, 0.227, 1]);
  const sign = mat('Korean refill grocery shop name and cup emblem', [1, 1, 1, 1], 0);
  const labels = mat('Shared Korean neighbourhood label atlas', [1, 1, 1, 1], 1);
  const shopGlass = mat('Flat mint shop window with goods behind the glass', [1, 1, 1, 1], 4);
  const curtainGlass = mat('Flat mint window with cream curtain edges', [1, 1, 1, 1], 5);
  const soil = mat('Potting soil and deep grille', rgba(PALETTE.charcoal, 0.59));

  const rects = {
    open: [0, 0, 128, 64], number: [big ? 192 : 128, 0, 64, 64],
    returns: [0, 64, 128, 64], weight: [128, 64, 64, 32], recycle: [192, 64, 64, 64],
    menu: [big ? 128 : 0, 128, 128, 128],
  };
  const label = (key, x, y, z, w, h, face = '+z') => {
    const r = rects[key], p = decal(labels, x, y, z, w, h, face);
    p.uvs = [r[0] / 256, (r[1] + r[3]) / 256, (r[0] + r[2]) / 256, (r[1] + r[3]) / 256,
      (r[0] + r[2]) / 256, r[1] / 256, r[0] / 256, r[1] / 256];
  };

  // These dimensions reconstruct the original masonry, rather than filling the entire canopy footprint.
  const cx = big ? -0.1375 : 0, cz = big ? -0.5375 : -0.315;
  const bw = row.w - (big ? 0.775 : 0.50), bd = row.d - (big ? 1.575 : 1.13);
  const left = cx - bw / 2, right = cx + bw / 2, front = cz + bd / 2, back = cz - bd / 2;
  const top = big ? 4.13 : 2.63, canopyY = big ? 2.15 : 1.95;
  const ex = row.entrance.x, ez = row.entrance.z, rearX = cx - bw * 0.29;
  const lowWindows = [{ x: cx - bw * 0.31, y: 1.155, w: bw * 0.24, h: 1.08 }, { x: cx + bw * 0.30, y: 1.155, w: bw * 0.24, h: 1.08 }];
  const upperWindows = big ? [-0.31, 0, 0.30].map((x) => ({ x: cx + bw * x, y: 3.555, w: bw * 0.20, h: 0.62 })) : [];
  const sideWindows = [{ x: cz - bd * 0.27, y: 1.14, w: 0.65, h: 0.85 }, { x: cz + bd * 0.22, y: 1.14, w: 0.65, h: 0.85 }];

  box(stone, cx, 0.10, cz, bw + 0.15, 0.16, bd + 0.15);
  box(inner, cx, 0.19, cz, bw - 0.24, 0.04, bd - 0.24);
  wall(exterior, [cx, front - 0.09], bw, 0.18, top, 0.18, [...lowWindows, ...upperWindows, { x: ex, y: 1.0, w: 0.76, h: 1.64 }]);
  wall(exterior, [cx, back + 0.09], bw, 0.18, top, 0.18, [{ x: rearX, y: 0.965, w: 0.67, h: 1.57 }]);
  wall(exterior, [cz, right - 0.09], bd - 0.18, 0.18, top, 0.18, sideWindows, 'x');
  box(exterior, left + 0.09, (top + 0.18) / 2, cz, 0.18, top - 0.18, bd - 0.18);
  box(exterior, cx, top - 0.045, cz, bw - 0.36, 0.09, bd - 0.36);

  function window(o, side = false, shop = false) {
    const plane = side ? right : front;
    const b = (m, x, y, z, w, h, d) => side ? box(m, z, y, x, d, h, w) : box(m, x, y, z, w, h, d);
    const art = side ? '+x' : '+z';
    b(inner, o.x, o.y, plane - 0.14, o.w, o.h, 0.025);
    b(glass, o.x, o.y, plane + 0.102, o.w, o.h, 0.016);
    // All artwork is offset from the pane; the cream mullions sit another 15 mm forward.
    if (side) decal(curtainGlass, plane + 0.116, o.y, o.x, o.w, o.h, art);
    else decal(shop ? shopGlass : curtainGlass, o.x, o.y, plane + 0.116, o.w, o.h, art);
    for (const s of [-1, 1]) {
      b(trim, o.x + s * (o.w / 2 + 0.0325), o.y, plane + 0.065, 0.065, o.h + 0.13, 0.075);
      b(trim, o.x, o.y + s * (o.h / 2 + 0.0325), plane + 0.065, o.w, 0.065, 0.075);
    }
    b(trim, o.x, o.y, plane + 0.143, 0.035, o.h, 0.024);
    for (const s of [-1, 1]) b(trim, o.x + s * (o.w + 0.035) / 4, o.y - 0.0475, plane + 0.143, (o.w - 0.035) / 2, 0.035, 0.024);
    b(trim, o.x, o.y - o.h / 2 - 0.075, plane + 0.10, o.w + 0.22, 0.07, 0.19);
  }
  lowWindows.forEach((o) => window(o, false, true));
  sideWindows.forEach((o) => window(o, true));
  upperWindows.forEach((o) => window(o));

  // The small reveals meet the original wall; the leaf's outward face is exactly the catalog entrance.
  const reveal = ez - front;
  for (const s of [-1, 1]) box(exterior, ex + s * 0.415, 1.0, front + reveal / 2, 0.07, 1.64, reveal);
  box(trim, ex, 1.80, front + reveal / 2, 0.90, 0.08, reveal);
  box(door, ex, 0.98, ez - 0.03, 0.76, 1.60, 0.06);
  for (const s of [-1, 1]) box(trim, ex + s * 0.42, 1.0, ez - 0.025, 0.08, 1.64, 0.09);
  box(trim, ex, 1.80, ez - 0.025, 0.92, 0.08, 0.09);
  for (const x of [-0.23, 0, 0.23]) box(brass, ex + x, 0.98, ez + 0.012, 0.018, 1.36, 0.016);
  box(brass, ex, 0.30, ez + 0.013, 0.64, 0.075, 0.018);
  for (const y of [0.84, 1.03]) box(brass, ex + 0.26, y, ez + 0.035, 0.045, 0.035, 0.07);
  box(brass, ex + 0.26, 0.935, ez + 0.070, 0.028, 0.24, 0.035);
  label('open', ex - 0.025, 1.43, ez + 0.027, 0.40, 0.20);
  box(stone, ex, 0.04, ez + 0.08, 0.98, 0.08, 0.25);
  box(stone, ex, 0.115, ez - 0.055, 0.92, 0.07, 0.25);
  box(stone, ex, 0.165, ez - reveal / 2, 0.83, 0.03, reveal);
  box(metal, ex, 1.90, ez - 0.10, 0.20, 0.10, 0.20);
  box(light, ex, 1.847, ez - 0.045, 0.15, 0.018, 0.17);
  box(signBase, ex + 0.65, 1.57, front + 0.035, 0.29, 0.24, 0.07);
  label('number', ex + 0.65, 1.57, front + 0.077, 0.265, 0.21);

  // Real service entrance, including the separate leaf, frame, handle and threshold.
  box(door, rearX, 0.905, back - 0.105, 0.65, 1.45, 0.06);
  for (const s of [-1, 1]) box(trim, rearX + s * 0.365, 0.965, back - 0.045, 0.08, 1.57, 0.08);
  box(trim, rearX, 1.71, back - 0.045, 0.81, 0.08, 0.08);
  for (const x of [-0.195, 0, 0.195]) box(brass, rearX + x, 0.90, back - 0.145, 0.018, 1.20, 0.014);
  box(brass, rearX - 0.21, 0.92, back - 0.17, 0.025, 0.20, 0.06);
  box(stone, rearX, 0.06, back - 0.10, 0.87, 0.12, 0.22);
  box(metal, rearX + 0.55, 1.78, back - 0.065, 0.17, 0.18, 0.13);
  box(light, rearX + 0.55, 1.78, back - 0.14, 0.12, 0.12, 0.02);

  // The original solid canopy is preserved at its original elevation, depth and width.
  if (big) {
    // Partition the unchanged solid L-shaped outline so no horizontal faces overlap at the corner.
    box(canopy, cx, 2.215, front + 0.725, bw + 0.45, 0.13, 1.20);
    box(canopy, cx - 0.175, 2.215, front + 0.05, bw + 0.10, 0.13, 0.15);
  } else box(canopy, cx, canopyY + 0.065, front + 0.43, bw + 0.20, 0.13, 0.90);
  if (big) {
    box(canopy, right + 0.20, 2.215, cz, 0.65, 0.13, bd + 0.25);
    for (const x of [left - 0.125, right + 0.125]) box(timber, x, 1.075, front + 1.225, 0.10, 2.15, 0.10);
    box(slate, cx, 4.195, cz, bw + 0.40, 0.13, bd + 0.40);
    for (const s of [-1, 1]) {
      box(exterior, cx + s * (bw / 2 + 0.20), 4.27, cz, 0.10, 0.28, bd + 0.40);
      box(exterior, cx, 4.27, cz + s * (bd / 2 + 0.20), bw + 0.40, 0.28, 0.10);
    }
    const hw = bw * 0.36, hd = bd * 0.55, hx = cx - bw * 0.25, hz = cz - bd * 0.20;
    box(stone, hx, 4.28, hz, hw + 0.15, 0.04, hd + 0.15);
    box(exterior, hx, 4.625, hz, hw, 0.65, hd);
    prism(roof, slate, hx, 4.95, hz, hw + 0.40, hd + 0.40, 0.70, { ridge: 'x', slab: 0.08, res: 0, uv: 1.8 });
    for (const s of [-1, 1]) box(slate, hx, 4.90, hz + s * (hd / 2 + 0.20), hw + 0.40, 0.12, 0.09);
    roundedBox(slate, hx, row.h - 0.0433, hz, hw + 0.40, 0.0866, 0.10, 0.016, { seg: 1, res: 10 });
    box(door, hx + 0.25, 4.59, hz + hd / 2 + 0.018, 0.42, 0.55, 0.036);
    box(brass, hx + 0.39, 4.59, hz + hd / 2 + 0.05, 0.02, 0.08, 0.028);
    for (let i = 0; i < 4; i++) box(metal, hx - 0.43, 4.47 + i * 0.08, hz + hd / 2 + 0.022, 0.32, 0.026, 0.044);
    const tx = cx + bw * 0.27, tz = cz - bd * 0.18;
    box(metal, tx, 4.30, tz, 0.57, 0.08, 0.52);
    cylinder(stone, tx, 4.50, tz, 0.23, 0.32, { seg: 10, res: 2 });
    for (const y of [4.40, 4.58]) cylinder(metal, tx, y, tz, 0.235, 0.025, { seg: 10, caps: false, res: 2 });
    cylinder(metal, tx, 4.68, tz, 0.25, 0.04, { seg: 10, res: 2 });
    box(metal, tx + 0.24, 4.40, tz, 0.045, 0.20, 0.045);
  } else {
    hipRoof(roof, slate, row, cz, bd + 0.40);
    const vx = 1.75, surface = row.h - (vx - (row.w / 2 - 0.05) / 2) * 0.70 / ((row.w / 2 - 0.05) / 2);
    box(metal, vx, surface + 0.025, cz, 0.24, 0.13, 0.22);
    box(slate, vx, surface + 0.105, cz, 0.31, 0.05, 0.28);
  }

  const sy = big ? 2.705 : 2.545, sz = front + 0.395;
  box(signBase, cx, sy, sz, 1.65, 0.75, 0.09);
  decal(sign, cx, sy, sz + 0.052, 1.62, 0.72, '+z');
  for (const s of [-1, 1]) {
    const bottom = canopyY + 0.13, upper = sy - 0.375;
    box(metal, cx + s * 0.57, (bottom + upper) / 2, sz - 0.02, 0.045, upper - bottom, 0.055);
  }

  // Refine the original four-container street counter in the same place and at the same size.
  const counterX = cx - bw * 0.32, counterZ = front + 0.58;
  roundedBox(timber, counterX, 0.375, counterZ, 1.05, 0.55, 0.45, 0.022, { seg: 1, res: 10 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(timber, counterX + sx * 0.42, 0.05, counterZ + sz * 0.145, 0.075, 0.10, 0.075);
  box(timber, counterX, 0.675, counterZ, 1.09, 0.05, 0.49);
  label('returns', counterX, 0.40, counterZ + 0.232, 0.79, 0.30);
  for (let i = 0; i < 4; i++) {
    const x = counterX + (i - 1.5) * 0.25;
    cylinder(i % 2 ? signBase : brass, x, 0.78, counterZ, 0.08, 0.16, { seg: 8, res: 2 });
    cylinder(i % 2 ? beans : grain, x, 0.858, counterZ, 0.068, 0.012, { seg: 8, res: 2 });
    box(trim, x, 0.78, counterZ + 0.082, 0.095, 0.06, 0.012);
    box(brass, x + 0.026, 0.89, counterZ, 0.024, 0.06, 0.018);
  }
  box(metal, counterX, 0.7225, counterZ + 0.15, 0.27, 0.045, 0.16);
  box(trim, counterX, 0.755, counterZ + 0.15, 0.29, 0.02, 0.17);
  box(metal, counterX, 0.835, counterZ + 0.19, 0.025, 0.14, 0.025);
  roundedBox(metal, counterX, 0.92, counterZ + 0.19, 0.20, 0.10, 0.035, 0.008, { seg: 1, res: 10 });
  label('weight', counterX, 0.923, counterZ + 0.2145, 0.17, 0.07);

  function plant(x, z, radius = 0.14) {
    cylinder(clay, x, 0.13, z, radius, 0.26, { seg: 8, res: 2 });
    cylinder(stone, x, 0.265, z, radius * 1.06, 0.035, { seg: 8, res: 2 });
    cylinder(soil, x, 0.285, z, radius * 0.88, 0.012, { seg: 8, res: 2 });
    box(leaf, x, 0.39, z, 0.025, 0.21, 0.025);
    for (const [dx, y, dz, angle] of [[-0.07, 0.40, 0, -32], [0.07, 0.44, 0.025, 30], [0.0, 0.53, -0.025, -12]]) {
      const center = [x + dx, y, z + dz];
      transform(box(y > 0.5 ? leafLight : leaf, ...center, 0.19, 0.07, 0.12), { rotZ: angle, about: center });
    }
  }
  plant(right - 0.13, front + 0.60);
  if (big) plant(left + 0.25, front + 0.80, 0.15);

  const menuX = cx + bw * 0.31, menuZ = front + 0.33;
  box(timber, menuX, 0.43, menuZ, 0.48, 0.68, 0.075);
  label('menu', menuX, 0.44, menuZ + 0.044, 0.43, 0.60);
  for (const s of [-1, 1]) {
    const leg = box(timber, menuX + s * 0.17, 0.20, menuZ - 0.10, 0.045, 0.40, 0.045);
    transform(leg, { rotX: 18, about: [menuX + s * 0.17, 0.40, menuZ - 0.035] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
    box(timber, menuX + s * 0.17, 0.115, menuZ + 0.02, 0.045, 0.23, 0.045);
  }

  // A narrow bench fits against the original blind side without widening the catalog bounds.
  const benchX = left - 0.115, benchZ = cz + 0.35;
  for (const dx of [-0.055, 0.055]) box(timber, benchX + dx, 0.36, benchZ, 0.095, 0.06, 1.03);
  for (const y of [0.55, 0.66]) box(timber, left - 0.026, y, benchZ, 0.05, 0.075, 1.03);
  for (const s of [-1, 1]) {
    box(metal, benchX, 0.165, benchZ + s * 0.37, 0.16, 0.33, 0.06);
    box(metal, left - 0.025, 0.48, benchZ + s * 0.37, 0.04, 0.40, 0.045);
  }

  // Wall-mounted AC brackets, fan grille, insulated conduit and gutter-connected downpipes.
  const acX = right + 0.09, acZ = cz - bd * 0.05, acY = big ? 2.95 : 2.12;
  box(stone, acX, acY, acZ, 0.22, 0.40, 0.66);
  cylinder(soil, acX + 0.12, acY, acZ, 0.137, 0.02, { axis: 'x', seg: 10, res: 2 });
  cylinder(metal, acX + 0.136, acY, acZ, 0.108, 0.015, { axis: 'x', seg: 10, res: 2 });
  for (const dz of [-0.085, 0, 0.085]) box(stone, acX + 0.15, acY, acZ + dz, 0.012, 0.26, 0.014);
  for (const s of [-1, 1]) box(metal, right + 0.09, acY - 0.225, acZ + s * 0.24, 0.25, 0.055, 0.055);
  box(trim, right + 0.018, acY - 0.43, acZ - 0.25, 0.036, 0.55, 0.036);
  for (const x of [left + 0.08, right - 0.08]) {
    const ytop = big ? 4.20 : 2.60, z = back - 0.037;
    cylinder(metal, x, (ytop + 0.15) / 2, z, 0.025, ytop - 0.15, { seg: 8, res: 5 });
    box(metal, x, 0.15, z - 0.035, 0.05, 0.07, 0.12);
    box(metal, x, ytop - 0.035, back - 0.10, 0.05, 0.07, big ? 0.28 : 0.25);
    for (const y of [0.50, 1.65, ...(big ? [3.1] : [])]) box(stone, x, y, back - 0.035, 0.08, 0.045, 0.07);
  }

  for (let i = 0; i < 2; i++) {
    const x = cx + 0.72 + i * 0.42, z = back - 0.08;
    box(i ? clay : signBase, x, 0.26, z, 0.32, 0.52, 0.18);
    box(metal, x, 0.54, z, 0.35, 0.04, 0.20);
    box(soil, x, 0.48, z - 0.097, 0.17, 0.045, 0.012);
    label('recycle', x, 0.28, z - 0.097, 0.22, 0.24, '-z');
  }

  if (big) {
    const x = upperWindows[2].x;
    box(clay, x, 3.045, front + 0.115, 0.70, 0.14, 0.23);
    box(soil, x, 3.12, front + 0.115, 0.65, 0.012, 0.19);
    for (const dx of [-0.23, 0, 0.23]) box(dx ? leaf : leafLight, x + dx, 3.18, front + 0.16, 0.17, 0.14, 0.13);
  } else {
    const z = sideWindows[1].x;
    box(clay, right + 0.10, 0.49, z, 0.20, 0.14, 0.60);
    box(soil, right + 0.10, 0.565, z, 0.17, 0.012, 0.55);
    for (const dz of [-0.18, 0, 0.18]) box(dz ? leaf : leafLight, right + 0.16, 0.62, z + dz, 0.11, 0.13, 0.15);
  }

  return { materials, textures, bake: { strength: 0.15 } };
}
