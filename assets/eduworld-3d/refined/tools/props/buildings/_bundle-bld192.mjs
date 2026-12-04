import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { sourceParts } from './_bundle-bld192-source.mjs';
import { bundleTextures, atlas } from './_bundle-bld192-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const colour = (rgb, factor = 1) => [...rgb.map(v => v / 255 * factor), 1];
const low = { seg: 8, res: 10 };
const soft = { seg: 1, res: 10 };
const dimensions = p => p.box.max.map((v, k) => v - p.box.min[k]);
const centre = p => p.box.max.map((v, k) => (v + p.box.min[k]) / 2);

function pendant(material, x, y, z) {
  // Eight sides, with a solid warm underside; the top touches its suspension.
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= 8; i++) {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const n = Math.hypot(0.15, 0.075);
    positions.push(x + c * 0.14, y - 0.075, z + s * 0.14, x + c * 0.065, y + 0.075, z + s * 0.065);
    normals.push(c * 0.15 / n, 0.075 / n, s * 0.15 / n, c * 0.15 / n, 0.075 / n, s * 0.15 / n);
    uvs.push(i / 8, 1, i / 8, 0);
    if (i < 8) { const k = i * 2; indices.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - 0.14, y - 0.075, z - 0.14], max: [x + 0.14, y + 0.075, z + 0.14] } });
}

function roofCurb(material, x, z, w, d, roofY, top) {
  // The underside follows the existing rear roof plane; the level top carries
  // the low exhaust without a floating rear edge or a buried front edge.
  const corners = [-1, 1].flatMap(level => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const pz = z + sz * d / 2;
    return [x + sx * w / 2, level < 0 ? roofY(pz) : top, pz];
  }));
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2]]) {
    const a = corners[face[0]], b = corners[face[1]], c = corners[face[2]];
    const u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n), start = positions.length / 3;
    for (const i of face) { positions.push(...corners[i]); normals.push(...n.map(k => k / len)); uvs.push(0, 0); }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - w / 2, roofY(z - d / 2), z - d / 2], max: [x + w / 2, top, z + d / 2] } });
}

export async function makeShop(row, kind) {
  const bedding = kind === 'bedding', expanded = /-b-v1$/.test(row.short || row.id);
  const original = sourceParts(row.short || row.id.replace('model:ew3d-', ''));
  const mainWall = original.find(p => p.sourceMaterial === 0 && p.originalColor[0] > 0.8
    && p.originalColor[0] < 0.9 && dimensions(p)[1] > 2);
  if (!mainWall) throw new Error('Missing shop shell');
  const [ww, , wd] = dimensions(mainWall), [wx, , wz] = centre(mainWall);
  const left = mainWall.box.min[0], right = mainWall.box.max[0];
  const front = mainWall.box.max[2], back = mainWall.box.min[2], top = mainWall.box.max[1];
  const ex = row.entrance.x, ez = row.entrance.z;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw new Error('Unexpected shop entrance normal');

  const materials = [], M = {};
  const mat = (key, def) => { M[key] = materials.length; materials.push({ name: key, ...def }); };
  mat('render', { color: colour(expanded ? (bedding ? mix(P.peach, P.blush, 0.38) : mix(P.butter, P.peach, 0.55))
    : mix(P.butter, P.cream, bedding ? 0.25 : 0.6)) });
  mat('trim', { color: colour(mix(P.butter, P.cream, 0.72)) });
  mat('stone', { color: colour(P.sand, 0.74) });
  mat('door', { color: bedding && expanded ? [0.255, 0.14, 0.22, 1] : [0.138, 0.262, 0.227, 1] });
  mat('signBase', { color: bedding ? [0.12, 0.115, 0.19, 1] : [0.138, 0.262, 0.227, 1] });
  mat('canopy', { color: expanded ? [0.485, 0.159, 0.089, 1] : [0.283, 0.366, 0.181, 1] });
  // Match the source slate's linear colour after the shared tile texture's
  // average tint and the light 0.15 shade bake have both been applied.
  mat('roof', { texture: 3, color: [0.309, 0.434, 0.463, 1] });
  mat('roofEdge', { color: [0.122, 0.178, 0.202, 1] });
  mat('glass', { color: [0.347, 0.624, 0.558, 1] });
  mat('wood', { texture: 4, color: [0.87, 0.86, 0.75, 1] });
  mat('brass', { color: colour(P.brass, 0.7) });
  mat('metal', { color: colour(P.charcoal, 0.7) });
  mat('steel', { color: colour(P.steel, 0.7) });
  mat('sage', { color: colour(P.sage, 0.66) });
  mat('leaf', { color: colour(P.teal, 0.44) });
  mat('pot', { color: colour(P.clay, 0.8) });
  mat('soil', { color: colour(P.charcoal, 0.3) });
  mat('fabric', { color: colour(bedding ? (expanded ? P.blush : P.lilac) : (expanded ? P.peach : P.butter)) });
  mat('linen', { color: colour(P.ivory) });
  mat('brick', { texture: 5 });
  mat('sign', { texture: 0 });
  mat('display', { texture: 1 });
  mat('notice', { texture: 2 });

  const panes = [], retained = [];
  let sign, bench;
  for (const p of original) {
    const [w, h, d] = dimensions(p), [x, y, z] = centre(p), c = p.originalColor;
    let material;
    if (p.sourceMaterial === 2) {
      if (c[0] > 0.6) continue; // replace the old floating generic icon with a framed Korean sign
      material = M.glass; panes.push(p);
    } else if (p.sourceMaterial === 0) {
      if (c[0] < 0.7) {
        if (w < 1.1) continue; // replace the steps at the catalog entrance; omit buried stock blocks
        material = M.stone;
      } else if (c[0] < 0.9) {
        material = M.render;
        if (z > front && w < 1.1 && y < 1) { material = M.wood; bench = p; }
      } else {
        if (z > front && w < 1 && h > 1.4 && y < 1.1) continue; // front door surround
        material = M.trim;
      }
    } else if (c[0] < 0.2 && c[1] > 0.2) {
      if (z > front && y < 1.3) continue;
      material = y > 2 && y < 3.2 ? M.signBase : M.door;
      if (material === M.signBase) sign = p;
    } else if (c[0] < 0.2) {
      material = h <= 0.14 && (w < 0.15 || d < 0.15) ? M.roofEdge : M.roof;
    } else if (c[0] > 0.6 && c[2] < 0.2) {
      if (z > front && x > ex - 0.5 && x < ex + 0.5 && y < 1.6) continue;
      material = c[0] > 0.64 ? M.brass : M.wood;
    } else {
      material = M.canopy;
    }
    p.material = material;
    allParts().push(p); retained.push(p);
  }
  if (!sign || !bench) throw new Error('Missing original sign or bench');

  // A low brick dado reads as a finish, while the large walls remain flat colour.
  box(M.brick, wx, 0.32, front + 0.006, ww - 0.12, 0.26, 0.018, { uv: 1.5 });
  box(M.brick, wx, 0.32, back - 0.006, ww - 0.12, 0.26, 0.018, { uv: 1.5 });
  for (const side of [-1, 1]) box(M.brick, wx + side * (ww / 2 + 0.006), 0.32, wz, 0.018, 0.26, wd, { uv: 1.5 });

  // Short enclosed entry returns meet the original wall beneath its unchanged
  // canopy. The dark door's outer face is exactly at row.entrance, facing +z.
  const depth = ez - front;
  for (const side of [-1, 1]) {
    box(M.render, ex + side * 0.422, 0.91, front + depth / 2, 0.056, 1.5, depth);
    box(M.trim, ex + side * 0.407, 0.91, ez - 0.01, 0.065, 1.5, 0.07);
  }
  box(M.render, ex, 1.69, front + depth / 2, 0.9, 0.09, depth + 0.02);
  box(M.trim, ex, 1.665, ez - 0.01, 0.88, 0.075, 0.07);
  box(M.door, ex, 0.895, ez - 0.025, 0.748, 1.43, 0.05);
  for (const sx of [-1, 1]) box(M.brass, ex + sx * 0.253, 0.88, ez + 0.003, 0.018, 1.19, 0.012);
  box(M.brass, ex + 0.26, 0.9, ez + 0.028, 0.027, 0.28, 0.042);
  box(M.stone, ex, 0.04, ez + 0.05, 0.98, 0.08, 0.3);
  box(M.trim, ex, 0.13, ez - 0.015, 0.9, 0.1, 0.23);
  box(M.metal, ex, 0.1845, ez - 0.015, 0.66, 0.009, 0.18);
  const notice = (cell, x, y, z, w, h, facing = '+z') => atlas(decal(M.notice, x, y, z, w, h, facing), cell % 2 * 128, Math.floor(cell / 2) * 64, 128, 64);
  notice(0, ex, 1.23, ez + 0.009, 0.36, 0.18);
  notice(1, ex, 0.57, ez + 0.009, 0.36, 0.18);
  box(M.brass, ex - 0.57, 1.47, front + 0.055, 0.26, 0.15, 0.1);
  notice(bedding ? 3 : 2, ex - 0.57, 1.47, front + 0.108, 0.24, 0.12);
  box(M.metal, ex, 1.81, ez - 0.045, 0.22, 0.13, 0.15);
  box(M.metal, ex, 1.76, ez - 0.08, 0.08, 0.12, 0.04);
  box(M.linen, ex, 1.79, ez + 0.033, 0.15, 0.075, 0.012);

  // Signboard: keep the original position and dimensions; add touching brackets,
  // a narrow brass frame, a Korean name and a small shop-specific illustration.
  const [sx, sy, sz] = centre(sign), [sw, sh] = dimensions(sign), signFace = sign.box.max[2];
  const canopyTop = expanded ? 2.28 : 2.08;
  for (const side of [-1, 1]) box(M.metal, sx + side * 0.48, (sign.box.min[1] + canopyTop) / 2,
    sz, 0.035, sign.box.min[1] - canopyTop + 0.04, 0.06);
  for (const side of [-1, 1]) box(M.metal, sx + side * 0.48, canopyTop - 0.024,
    (front + sz) / 2, 0.035, 0.035, sz - front + 0.04);
  for (const side of [-1, 1]) {
    box(M.brass, sx + side * (sw / 2 - 0.016), sy, signFace + 0.012, 0.025, sh, 0.018);
    box(M.brass, sx, sy + side * (sh / 2 - 0.016), signFace + 0.012, sw, 0.025, 0.018);
  }
  atlas(decal(M.sign, sx, sy, signFace + 0.008, sw - 0.045, sh - 0.045, '+z'), 0, bedding ? 128 : 0, 256, 128);

  // Put goods behind the surviving original 35 mm mullions. Upper windows retain
  // clean flat panes with small inset curtain edges and linen behind the glass.
  for (let i = 0; i < panes.length; i++) {
    const pane = panes[i], [pw, ph, pd] = dimensions(pane), [px, py, pz] = centre(pane);
    if (pw > pd && py < 2) {
      atlas(decal(M.display, px, py, pane.box.max[2] + 0.004, pw - 0.006, ph - 0.006, '+z'), i % 2 * 128, bedding ? 128 : 0, 128, 128);
      box(M.metal, px, pane.box.max[1] + 0.09, front + 0.045, pw + 0.12, 0.09, 0.09);
      for (const side of [-1, 1]) box(M.trim, px + side * (pw / 2 + 0.03), py, pz + 0.011, 0.035, ph + 0.08, 0.055);
    } else if (pw > pd) {
      for (const side of [-1, 1]) box(M.fabric, px + side * (pw / 2 - 0.075), py, pane.box.max[2] + 0.004, 0.13, ph, 0.006);
      box(M.linen, px, pane.box.min[1] + 0.07, pane.box.max[2] + 0.004, pw * 0.52, 0.12, 0.006);
    } else {
      atlas(decal(M.display, pane.box.max[0] + 0.004, py, pz, pd - 0.006, ph - 0.006, '+x'), (i % 2) * 128, bedding ? 128 : 0, 128, 128);
    }
  }

  // Thin stripes sit a few millimetres above the old canopy, whose depth,
  // thickness, colour, height and posts remain the originals'.
  const canopy = retained.find(p => p.material === M.canopy && dimensions(p)[0] > ww);
  const [cw, , cd] = dimensions(canopy), [cx, , cz] = centre(canopy);
  const canopyFront = canopy.box.max[2];
  const stripes = Math.floor(cw / 0.46);
  for (let i = 0; i < stripes; i++) {
    const x = cx - cw / 2 + 0.23 + i * (cw - 0.46) / Math.max(1, stripes - 1);
    box(M.trim, x, canopy.box.max[1] + 0.003, cz, 0.095, 0.006, cd - 0.02);
  }
  box(M.canopy, cx, canopy.box.min[1] - 0.045, canopyFront - 0.025, cw, 0.09, 0.03);
  for (let i = 0; i < stripes; i++) {
    const x = cx - cw / 2 + 0.23 + i * (cw - 0.46) / Math.max(1, stripes - 1);
    box(M.trim, x, canopy.box.min[1] - 0.045, canopyFront - 0.006, 0.095, 0.085, 0.006);
  }
  if (!bedding) {
    for (const pane of panes.filter(p => dimensions(p)[0] > dimensions(p)[2] && centre(p)[1] < 2)) {
      const x = centre(pane)[0], z = front + 0.3, ceiling = canopy.box.min[1];
      cylinder(M.metal, x, ceiling - 0.06, z, 0.012, 0.12, low);
      pendant(M.fabric, x, ceiling - 0.195, z);
      cylinder(M.linen, x, ceiling - 0.274, z, 0.12, 0.008, low);
    }
  }

  // Add feet to the old bench, wood slats to its seat and a folded cushion in
  // the bedding shops. All street objects fit inside the catalog roof outline.
  const [bx, , bz] = centre(bench);
  for (const side of [-1, 1]) box(M.metal, bx + side * 0.35, 0.065, bz + 0.11, 0.05, 0.13, 0.27);
  for (let i = 0; i < 3; i++) box(M.wood, bx, 0.449, bz + 0.04 + i * 0.12, 0.76, 0.018, 0.095);
  if (bedding) {
    roundedBox(M.fabric, bx, 0.49, bz + 0.15, 0.58, 0.065, 0.24, 0.022, soft);
    box(M.linen, bx, 0.526, bz + 0.15, 0.035, 0.007, 0.23);
    roundedBox(M.linen, bx - 0.1, 0.559, bz + 0.13, 0.34, 0.075, 0.21, 0.025, soft);
    box(M.fabric, bx - 0.1, 0.6, bz + 0.13, 0.045, 0.007, 0.2);
  }

  function plant(x, z, scale = 1) {
    cylinder(M.pot, x, 0.13 * scale, z, 0.145 * scale, 0.26 * scale, low);
    cylinder(M.soil, x, 0.265 * scale, z, 0.125 * scale, 0.018 * scale, low);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.4, dx = Math.sin(a) * 0.07 * scale, dz = Math.cos(a) * 0.07 * scale;
      box(M.leaf, x + dx / 2, 0.4 * scale, z + dz / 2, 0.02, 0.29 * scale, 0.02);
      transform(roundedBox(k % 2 ? M.sage : M.leaf, x + dx, (0.45 + k * 0.05) * scale,
        z + dz, 0.16 * scale, 0.2 * scale, 0.11 * scale, 0.04 * scale, soft),
      { rotZ: Math.sin(a) * 22, about: [x + dx, (0.45 + k * 0.05) * scale, z + dz] });
    }
  }
  plant(right - 0.17, canopyFront - 0.23, 0.9);
  plant(left + 0.08, front + 0.3, expanded ? 0.85 : 0.72);

  const boardX = Math.min(right - 0.61, ex + 1.12), boardZ = Math.min(ez + 0.015, row.d / 2 - 0.32);
  for (const side of [-1, 1]) {
    transform(box(M.wood, boardX + side * 0.205, 0.39, boardZ, 0.035, 0.78, 0.07),
      { rotX: -11, about: [boardX + side * 0.205, 0.39, boardZ] });
    box(M.wood, boardX + side * 0.205, 0.31, boardZ - 0.2, 0.035, 0.62, 0.045);
    box(M.wood, boardX + side * 0.205, 0.61, boardZ - 0.1, 0.035, 0.035, 0.23);
  }
  box(M.signBase, boardX, 0.48, boardZ + 0.035, 0.43, 0.51, 0.04);
  notice(bedding ? 5 : 4, boardX, 0.5, boardZ + 0.06, 0.39, 0.195);
  notice(1, boardX, 0.31, boardZ + 0.06, 0.38, 0.16);

  // Back door remains a real leaf with a sill, frame, notice and a wall light.
  const rear = retained.find(p => p.material === M.door && p.box.max[2] < back && dimensions(p)[1] > 1);
  if (rear) {
    const [rx] = centre(rear);
    box(M.stone, rx, 0.09, back - 0.12, 0.89, 0.18, 0.24);
    notice(7, rx, 1.31, rear.box.min[2] - 0.005, 0.34, 0.17, '-z');
    box(M.metal, rx, 1.91, back - 0.06, 0.19, 0.18, 0.12);
    box(M.linen, rx, 1.91, back - 0.124, 0.13, 0.11, 0.012);
    box(M.canopy, rx, 1.78, back - 0.11, 0.94, 0.06, 0.26);
    box(M.metal, rx + 0.49, 1.39, back - 0.035, 0.18, 0.28, 0.07);
    box(M.brass, rx + 0.49, 1.42, back - 0.076, 0.12, 0.018, 0.012);
  }

  // AC housing on two brackets, with a separated circular fan and grille bars.
  const acX = right - 0.68, acY = expanded ? 2.96 : 2.04, acZ = back - 0.11;
  box(M.trim, acX, acY, acZ, 0.76, 0.42, 0.2);
  cylinder(M.metal, acX + 0.16, acY, acZ - 0.108, 0.145, 0.015, { ...low, axis: 'z', seg: 12 });
  cylinder(M.steel, acX + 0.16, acY, acZ - 0.12, 0.045, 0.015, { ...low, axis: 'z' });
  for (let i = 0; i < 5; i++) box(M.steel, acX - 0.19, acY - 0.12 + i * 0.06, acZ - 0.108, 0.21, 0.014, 0.014);
  for (const side of [-1, 1]) {
    box(M.metal, acX + side * 0.25, acY - 0.24, back - 0.09, 0.035, 0.045, 0.27);
    box(M.metal, acX + side * 0.25, acY - 0.18, back - 0.025, 0.035, 0.15, 0.035);
  }
  box(M.trim, acX - 0.48, acY - 0.15, back - 0.055, 0.045, 0.63, 0.045);
  box(M.trim, acX - 0.43, acY + 0.145, back - 0.055, 0.1, 0.045, 0.045);

  // Gutters and downpipes touch the wall; they sit inside the old eaves.
  for (const side of [-1, 1]) {
    const px = side < 0 ? left + 0.05 : right - 0.05, pz = back - 0.056;
    cylinder(M.roofEdge, px, top / 2 + 0.02, pz, 0.033, top - 0.08, low);
    for (const y of [0.42, top - 0.4]) box(M.steel, px, y, back - 0.025, 0.095, 0.04, 0.065);
  }
  box(M.roofEdge, wx, top - 0.04, back - 0.095, ww + 0.15, 0.075, 0.09);

  // Two small refuse bins tucked along the back, inside the old overhang.
  for (let i = 0; i < 2; i++) {
    const x = wx + 0.1 + i * 0.38, z = back - 0.08;
    box(i ? M.sage : M.door, x, 0.22, z, 0.3, 0.44, 0.22);
    box(M.metal, x, 0.455, z, 0.33, 0.035, 0.24);
    notice(6, x, 0.27, z - 0.114, 0.26, 0.13, '-z');
  }

  if (expanded) {
    // Keep the entire gabled roof room above the parapet. The water tank is a
    // small additional fitting on the free half of the existing flat roof.
    const tx = right - 0.7, tz = wz - 0.55;
    box(M.metal, tx, 4.32, tz, 0.56, 0.12, 0.58);
    cylinder(M.steel, tx, 4.58, tz, 0.26, 0.4, { ...low, seg: 12 });
    for (const y of [4.42, 4.61, 4.79]) cylinder(M.roofEdge, tx, y, tz, 0.27, 0.025, { ...low, seg: 12 });
    cylinder(M.steel, tx, 4.82, tz, 0.275, 0.04, { ...low, seg: 12 });
    box(M.roofEdge, tx + 0.38, 4.46, tz - 0.03, 0.13, 0.42, 0.15);
    box(M.steel, tx + 0.38, 4.69, tz - 0.03, 0.23, 0.055, 0.24);
  } else {
    // Low exhaust boxes rest on the rear roof slope and stay below its ridge.
    const vx = left + 0.8, vz = back + 0.28;
    const roof = retained.find(p => p.material === M.roof && p.box.max[1] > 3.3);
    const ridgeZ = (roof.box.min[2] + roof.box.max[2]) / 2;
    const slope = (roof.box.max[1] - roof.box.min[1]) / (ridgeZ - roof.box.min[2]);
    const roofY = z => roof.box.min[1] + (z - roof.box.min[2]) * slope;
    const curbTop = roofY(vz + 0.14) + 0.03;
    roofCurb(M.roofEdge, vx, vz, 0.54, 0.28, roofY, curbTop);
    box(M.roofEdge, vx, curbTop + 0.09, vz, 0.54, 0.18, 0.28);
    box(M.steel, vx, curbTop + 0.195, vz, 0.59, 0.03, 0.32);
  }

  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
