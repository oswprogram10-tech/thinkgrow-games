import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { REGIONS, bundleTextures } from './_bundle-bld199-textures.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const srgb = (c) => [...c.map((v) => { const t = v / 255; return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const soft = { seg: 1, res: 8 };

function label(mat, key, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = REGIONS[key];
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / 256 : (u + value * rw) / 512);
  return p;
}

function localParts(x, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, 0, z] });
}

function roofHip(m, w, d, eave, ridge, cz) {
  const x = w / 2, z = d / 2, rx = w / 4;
  const a = [-x, eave, cz + z], b = [x, eave, cz + z], c = [x, eave, cz - z], e = [-x, eave, cz - z];
  const r0 = [-rx, ridge, cz], r1 = [rx, ridge, cz];
  const P = [], N = [], U = [], I = [];
  for (const face of [[a, b, r1, r0], [c, e, r0, r1], [e, a, r0], [b, c, r1]]) {
    const u = face[1].map((v, i) => v - face[0][i]), v = face[2].map((v, i) => v - face[0][i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n), start = P.length / 3;
    for (const p of face) { P.push(...p); N.push(...n.map((v) => v / length)); U.push(p[0] / 1.8, (p[2] + p[1]) / 1.8); }
    I.push(start, start + 1, start + 2);
    if (face.length === 4) I.push(start, start + 2, start + 3);
  }
  allParts().push({ material: m.roof, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [-x, eave, cz - z], max: [x, ridge, cz + z] } });
}

function window(m, x, z, angle, y, w, h, display = -1) {
  localParts(x, z, angle, () => {
    const t = 0.065, iw = w - 2 * t, ih = h - 2 * t;
    box(m.glass, 0, y, 0.092, iw, ih, 0.026);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - t / 2), y, 0.095, t, h, 0.075);
      box(m.trim, 0, y + s * (h / 2 - t / 2), 0.095, iw, t, 0.075);
    }
    box(m.trim, 0, y, 0.138, 0.035, ih, 0.024);
    box(m.trim, 0, y - h * 0.04, 0.138, iw, 0.035, 0.024);
    box(m.trim, 0, y - h / 2 - 0.005, 0.095, w + 0.09, 0.07, 0.19);
    if (display >= 0) {
      const pane = decal(m.display, 0, y, 0.109, iw, ih, '+z');
      pane.uvs = pane.uvs.map((v, i) => i % 2 ? v : (v + display) / 2);
    } else {
      // Narrow curtain edges, behind the projecting mullions.
      for (const s of [-1, 1]) box(m.curtain, s * (iw / 2 - 0.045), y, 0.11, 0.045, ih, 0.006);
    }
  });
}

function entrance(m, ex, ez, wallZ, top, isTall) {
  const bottom = 0.18, height = top - bottom, width = 0.9;
  // Returned jambs tie the catalog-positioned leaf into the original front wall.
  for (const s of [-1, 1]) {
    box(m.wall, ex + s * 0.415, bottom + height / 2, (wallZ + ez) / 2, 0.07, height, ez - wallZ);
    box(m.trim, ex + s * 0.415, bottom + height / 2, ez - 0.018, 0.07, height, 0.085);
  }
  box(m.trim, ex, top - 0.04, (wallZ + ez) / 2, width, 0.08, ez - wallZ + 0.04);
  box(m.door, ex, bottom + (height - 0.1) / 2, ez - 0.03, 0.76, height - 0.1, 0.06);
  for (const s of [-1, 0, 1]) box(m.brass, ex + s * 0.23, bottom + height / 2, ez + 0.009, 0.013, height - 0.25, 0.013);
  box(m.brass, ex + 0.23, 0.98, ez + 0.042, 0.035, 0.15, 0.034);
  box(m.stone, ex, 0.04, ez - 0.015, 1.02, 0.08, 0.43);
  box(m.trim, ex, 0.115, ez - 0.075, 0.94, 0.07, 0.3);
  box(m.mat, ex, 0.156, ez - 0.06, 0.63, 0.012, 0.23);
  label(m.sign, 'open', ex, isTall ? 1.53 : 1.42, ez + 0.014, 0.35, 0.132);
}

function rearDoor(m, x, back, maxBack) {
  localParts(x, back, 180, () => {
    box(m.door, 0, 0.905, 0.042, 0.65, 1.45, 0.07);
    for (const s of [-1, 1]) box(m.trim, s * 0.37, 0.965, 0.05, 0.08, 1.57, 0.08);
    box(m.trim, 0, 1.71, 0.05, 0.81, 0.08, 0.08);
    for (const s of [-1, 0, 1]) box(m.brass, s * 0.2, 0.905, 0.089, 0.012, 1.23, 0.012);
    box(m.brass, 0.23, 0.93, 0.113, 0.035, 0.12, 0.04);
    const stepDepth = Math.min(0.22, back - maxBack - 0.008);
    box(m.stone, 0, 0.05, stepDepth / 2, 0.86, 0.1, stepDepth);
    label(m.sign, 'delivery', 0.76, 1.24, 0.012, 0.42, 0.21);
    box(m.metal, 0, 1.84, 0.048, 0.27, 0.11, 0.075);
    box(m.light, 0, 1.825, 0.091, 0.19, 0.045, 0.014);
  });
}

function standingSign(m, cx, z, bottom, key, wallZ) {
  const w = 1.65, h = 0.75;
  box(m.signEdge, cx, bottom + h / 2, z, w, h, 0.09);
  label(m.sign, key, cx, bottom + h / 2, z + 0.05, w - 0.065, h - 0.06);
  for (const s of [-1, 1]) {
    box(m.metal, cx + s * 0.55, bottom + 0.11, (wallZ + z) / 2, 0.04, 0.045, z - wallZ);
    box(m.metal, cx + s * 0.55, bottom - 0.07, z - 0.018, 0.04, 0.15, 0.04);
  }
}

function bookCart(m, x, z, stationery) {
  const w = 1.1, d = 0.3;
  box(m.wood, x, 0.5, z - 0.115, w, 0.8, 0.07);
  for (const s of [-1, 1]) box(m.wood, x + s * 0.525, 0.5, z, 0.05, 0.8, d);
  for (const y of [0.16, 0.52]) box(m.wood, x, y, z, w, 0.065, d);
  for (const y of [0.16, 0.52]) for (let i = 0; i < 7; i++) {
    const h = 0.21 + (i % 3) * 0.025, bx = x - 0.43 + i * 0.135;
    const p = box(m.books[i % m.books.length], bx, y + 0.04 + h / 2, z + 0.04, 0.085, h, 0.17);
    if (i === 5) transform(p, { rotZ: -8, about: [bx, y + 0.04, z] });
    box(m.paper, bx, y + h - 0.005, z + 0.13, 0.052, 0.017, 0.008);
  }
  box(m.wood, x, 0.93, z, 1.1, 0.06, d);
  if (stationery) {
    cylinder(m.canopy, x - 0.3, 1.05, z, 0.075, 0.18, { seg: 8, res: 2 });
    for (let i = 0; i < 5; i++) {
      const bx = x - 0.34 + (i % 3) * 0.038, bz = z - 0.025 + Math.floor(i / 3) * 0.045;
      box(m.books[i], bx, 1.16 + (i % 2) * 0.025, bz, 0.018, 0.3, 0.018);
      box(m.paper, bx, 1.318 + (i % 2) * 0.025, bz, 0.013, 0.016, 0.013);
    }
    box(m.books[3], x + 0.2, 0.983, z, 0.35, 0.045, 0.24);
    box(m.paper, x + 0.2, 1.01, z + 0.01, 0.31, 0.01, 0.21);
  } else {
    for (let i = 0; i < 3; i++) {
      box(m.books[i + 2], x + 0.17 + i * 0.012, 0.982 + i * 0.044, z, 0.34, 0.044, 0.24);
      box(m.paper, x + 0.17 + i * 0.012, 0.982 + i * 0.044, z + 0.122, 0.29, 0.024, 0.008);
    }
  }
  label(m.sign, stationery ? 'stationeryCart' : 'bookCart', x, 0.49, z + 0.155, 0.8, 0.24);
  for (const s of [-1, 1]) cylinder(m.metal, x + s * 0.4, 0.075, z + 0.01, 0.075, 0.045, { axis: 'z', seg: 8, res: 4 });
}

function planter(m, x, z, size = 0.23) {
  cylinder(m.pot, x, 0.15, z, size, 0.3, { seg: 8, res: 2 });
  cylinder(m.pot, x, 0.3, z, size + 0.018, 0.045, { seg: 8, res: 2 });
  cylinder(m.soil, x, 0.325, z, size - 0.025, 0.012, { seg: 8, res: 2 });
  cylinder(m.wood, x, 0.48, z, 0.022, 0.31, { seg: 6, res: 2 });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    roundedBox(m.leaves, x + Math.cos(a) * size * 0.45, 0.53 + i * 0.07, z + Math.sin(a) * size * 0.45,
      size * 1.25, 0.23, size * 1.15, 0.06, soft);
  }
}

function flowerBox(m, x, z, stationery) {
  box(m.pot, x, 3.035, z + 0.1, 0.68, 0.15, 0.2);
  box(m.soil, x, 3.114, z + 0.1, 0.61, 0.012, 0.15);
  for (const s of [-1, 1]) box(m.metal, x + s * 0.24, 2.96, z + 0.07, 0.035, 0.035, 0.14);
  for (let i = 0; i < 5; i++) {
    const bx = x - 0.25 + i * 0.125;
    box(m.leaves, bx, 3.17 + (i % 2) * 0.01, z + 0.1, 0.09, 0.1 + (i % 2) * 0.02, 0.095);
    box(m.books[stationery ? 2 : 0], bx, 3.232 + (i % 2) * 0.02, z + 0.1, 0.07, 0.055, 0.07);
  }
}

function bench(m, x, z, angle = 0) {
  localParts(x, z, angle, () => {
    for (const dx of [-0.39, 0.39]) {
      box(m.metal, dx, 0.215, 0, 0.045, 0.43, 0.24);
      box(m.metal, dx, 0.55, -0.1, 0.045, 0.35, 0.045);
    }
    for (const dz of [-0.08, 0, 0.08]) box(m.wood, 0, 0.45, dz, 1.06, 0.055, 0.075);
    for (const y of [0.58, 0.73]) box(m.wood, 0, y, -0.1, 1.06, 0.11, 0.045);
  });
}

function acUnit(m, x, back, y) {
  localParts(x, back, 180, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * 0.29, y - 0.28, 0.1, 0.035, 0.035, 0.23);
      box(m.metal, s * 0.29, y - 0.16, 0.025, 0.035, 0.25, 0.035);
    }
    roundedBox(m.trim, 0, y, 0.11, 0.83, 0.5, 0.18, 0.035, soft);
    cylinder(m.metal, -0.17, y, 0.207, 0.18, 0.016, { axis: 'z', seg: 12, res: 2 });
    cylinder(m.steel, -0.17, y, 0.22, 0.05, 0.016, { axis: 'z', seg: 8, res: 2 });
    for (let i = -2; i <= 2; i++) box(m.steel, -0.17, y + i * 0.055, 0.231, 0.3, 0.011, 0.012);
    for (let i = 0; i < 5; i++) box(m.metal, 0.23, y - 0.14 + i * 0.07, 0.207, 0.2, 0.014, 0.012);
    box(m.trim, 0.46, y - 0.33, 0.05, 0.03, 0.6, 0.035);
  });
}

function downpipe(m, x, back, top) {
  cylinder(m.metal, x, top / 2, back - 0.065, 0.034, top, { seg: 8, res: 8 });
  for (const y of [0.38, top - 0.3]) box(m.steel, x, y, back - 0.035, 0.085, 0.035, 0.075);
  box(m.metal, x, 0.06, back - 0.098, 0.068, 0.07, 0.13);
}

function bin(m, x, z) {
  roundedBox(m.door, x, 0.25, z, 0.31, 0.5, 0.29, 0.035, soft);
  box(m.metal, x, 0.51, z, 0.33, 0.055, 0.31);
  box(m.mat, x, 0.44, z + 0.151, 0.16, 0.055, 0.014);
  label(m.sign, 'paperBin', x, 0.27, z + 0.151, 0.24, 0.09);
}

export default async function make(row) {
  const stationery = row.name.includes('문구'), tall = row.h > 4;
  const W = row.w, D = row.d, H = row.h, cx = tall ? -0.1375 : 0, cz = tall ? -0.5375 : -0.315;
  const bw = tall ? W - 0.775 : W - 0.5, bd = tall ? D - 1.575 : D - 1.13;
  const wallFront = cz + bd / 2, back = cz - bd / 2, left = cx - bw / 2, right = cx + bw / 2;
  const wallTop = tall ? 4.13 : 2.63;
  const materials = [], m = {};
  const mat = (name, color, extra = {}) => { const i = materials.length; materials.push({ name, color, ...extra }); return i; };
  m.wall = mat('Clear warm shop render', rgba(tall && !stationery ? mix(PALETTE.peach, PALETTE.sand, 0.22) : mix(PALETTE.butter, PALETTE.cream, 0.18)));
  m.trim = mat('Cream painted joinery', [0.9473, 0.8714, 0.7084, 1]);
  m.stone = mat('Golden stone plinth and steps', [0.5776, 0.521, 0.4125, 1]);
  m.roof = mat('Original slate roof with fine courses', [1, 1, 1, 1], { texture: 2 });
  m.roofEdge = mat('Original dark slate fascia', [0.1221, 0.1779, 0.2016, 1]);
  m.canopy = mat('Original coloured full-width canopy', tall ? [0.4851, 0.159, 0.0887, 1] : [0.2831, 0.3663, 0.1812, 1]);
  m.door = mat('Saturated entrance paint', tall && !stationery ? srgb(mix(PALETTE.navy, PALETTE.charcoal, 0.2)) : [0.1384, 0.2623, 0.227, 1]);
  m.glass = mat('Original clean opaque jade glazing', [0.3467, 0.624, 0.5583, 1]);
  m.curtain = mat('Curtain edges behind the frames', rgba(PALETTE.butter));
  m.wood = mat('Oiled oak shelving and canopy posts', [1, 1, 1, 1], { texture: 1 });
  m.metal = mat('Dark painted brackets and drainpipes', srgb(PALETTE.charcoal));
  m.steel = mat('Dull steel', srgb(PALETTE.steel));
  m.brass = mat('Warm brass handles and inlays', srgb(PALETTE.brass));
  m.paper = mat('Cream book paper', rgba(WOODS.birch.base));
  m.sign = mat('Shared Korean signboard atlas', [1, 1, 1, 1], { texture: 0 });
  m.signEdge = mat('Dark signboard casing', tall && !stationery ? srgb(PALETTE.navy) : [0.1384, 0.2623, 0.227, 1]);
  m.display = mat('Books and stationery visible behind jade glazing', [1, 1, 1, 1], { texture: 3 });
  m.mat = mat('Woven entrance mat and dark openings', srgb(mix(PALETTE.charcoal, PALETTE.sand, 0.3)));
  m.pot = mat('Terracotta flower pots', srgb(PALETTE.clay));
  m.soil = mat('Potting soil', srgb(WOODS.walnut.base.map((v) => v * 0.45)));
  m.leaves = mat('Full green shrub leaves', srgb(mix(PALETTE.sage, PALETTE.teal, 0.45)));
  m.light = mat('Warm porch lamp', rgba(PALETTE.butter));
  m.books = [PALETTE.peach, PALETTE.mint, PALETTE.butter, PALETTE.sky, PALETTE.lilac, PALETTE.clay].map((c, i) => mat(`Book cover ${i}`, srgb(c)));

  box(m.stone, cx, 0.1, cz, bw + 0.15, 0.16, bd + 0.15);
  box(m.wall, cx, (0.18 + wallTop) / 2, cz, bw, wallTop - 0.18, bd);
  // Short, separate corner quoins preserve a flat, clean wall colour.
  for (const x of [left + 0.045, right - 0.045]) box(m.trim, x, 1.15, wallFront + 0.015, 0.09, 1.94, 0.035);

  const shopXs = tall ? [cx - bw * 0.31, cx + bw * 0.3] : [-1.581, 1.53];
  const shopW = tall ? bw * 0.24 + 0.13 : 1.354;
  shopXs.forEach((x) => window(m, x, wallFront, 0, 1.155, shopW, 1.21, stationery ? 1 : 0));
  for (const x of shopXs) {
    box(m.trim, x, 1.855, wallFront + 0.06, shopW + 0.055, 0.12, 0.12);
    box(m.stone, x, 1.805, wallFront + 0.124, shopW - 0.04, 0.014, 0.008);
  }
  const sideZs = tall ? [cz - bd * 0.27, cz + bd * 0.22] : [-1.1979, 0.4044];
  sideZs.forEach((z) => window(m, right, z, 90, 1.14, 0.78, 0.98, stationery ? 1 : 0));

  if (tall) {
    for (const x of [shopXs[0], cx, shopXs[1]]) window(m, x, wallFront, 0, 3.555, bw * 0.2 + 0.13, 0.75);
    shopXs.forEach((x) => flowerBox(m, x, wallFront, stationery));
    // Original parapet, roof deck, and the full-sized rear-left rooftop gable.
    box(m.roofEdge, cx, 4.195, cz, bw + 0.4, 0.13, bd + 0.4);
    for (const s of [-1, 1]) {
      box(m.wall, cx + s * (bw / 2 + 0.2), 4.27, cz, 0.1, 0.28, bd + 0.4);
      box(m.wall, cx, 4.27, cz + s * (bd / 2 + 0.2), bw + 0.4, 0.28, 0.1);
    }
    const rw = bw * 0.36, rd = bd * 0.55, rx = cx - bw * 0.25, rz = cz - bd * 0.2;
    box(m.stone, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
    box(m.wall, rx, 4.625, rz, rw, 0.65, rd);
    box(m.metal, rx, 4.61, rz + rd / 2 + 0.012, 0.52, 0.23, 0.024);
    for (let i = 0; i < 4; i++) box(m.steel, rx, 4.53 + i * 0.05, rz + rd / 2 + 0.03, 0.45, 0.014, 0.012);
    prism(m.roof, m.roofEdge, rx, 4.95, rz, rw + 0.4, rd + 0.4, 0.7, { ridge: 'x', slab: 0.11, uv: 1.8, res: 0 });
    for (const s of [-1, 1]) box(m.roofEdge, rx, 4.895, rz + s * (rd / 2 + 0.2), rw + 0.4, 0.11, 0.09);
    cylinder(m.roofEdge, rx, 5.65, rz, H - 5.65, rw + 0.4, { axis: 'x', seg: 8, res: 8 });
    // A low, wide roof ventilator, below the original rooftop landmark.
    box(m.steel, cx + bw * 0.29, 4.36, cz - 0.24, 0.62, 0.2, 0.5);
    box(m.metal, cx + bw * 0.29, 4.48, cz - 0.24, 0.7, 0.045, 0.57);
    for (let i = 0; i < 4; i++) box(m.metal, cx + bw * 0.29, 4.33 + i * 0.035, cz + 0.015, 0.48, 0.012, 0.012);

    const canopyW = W - 0.325, canopyZ = D / 2 - 0.675;
    box(m.canopy, cx, 2.215, canopyZ, canopyW, 0.13, 1.35);
    for (const s of [-1, 1]) box(m.wood, cx + s * (canopyW / 2 - 0.1), 1.075, D / 2 - 0.1, 0.1, 2.15, 0.1);
    box(m.canopy, right + 0.2, 2.215, cz, 0.65, 0.13, bd + 0.25);
    standingSign(m, cx, wallFront + 0.395, 2.33, stationery ? 'stationery' : 'bookB', wallFront);
  } else {
    roofHip(m, W - 0.1, D - 0.73, 2.63, H, cz);
    for (const s of [-1, 1]) {
      box(m.roofEdge, 0, 2.63, cz + s * (D - 0.73) / 2, W - 0.1, 0.12, 0.1);
      box(m.roofEdge, s * (W / 2 - 0.05), 2.63, cz, 0.1, 0.12, D - 0.73);
    }
    box(m.canopy, 0, 2.015, 1.75, 5.3, 0.13, 0.9);
    standingSign(m, 0, 1.715, 2.17, 'bookA', wallFront);
    box(m.metal, -0.7, 2.78, -1.9, 0.18, 0.25, 0.18);
    box(m.steel, -0.7, 2.93, -1.9, 0.25, 0.045, 0.25);
  }

  entrance(m, row.entrance.x, row.entrance.z, wallFront, tall ? 2.09 : 1.94, tall);
  const rearX = tall ? cx - bw * 0.29 : -1.479;
  rearDoor(m, rearX, back, -D / 2);
  acUnit(m, cx + bw * 0.23, back, tall ? 2.55 : 1.9);
  downpipe(m, left + 0.15, back, wallTop - 0.04);
  downpipe(m, right - 0.15, back, wallTop - 0.04);
  box(m.metal, cx, wallTop - 0.06, back - 0.045, bw, 0.065, 0.075);

  const cartX = tall ? cx - bw * 0.32 : -1.632;
  const cartZ = tall ? wallFront + 0.58 : 1.9;
  bookCart(m, cartX, cartZ, stationery);
  planter(m, right - 0.36, wallFront + 0.48, 0.19);
  // Bench sits against the blank left wall within the inherited roof overhang.
  bench(m, left - 0.11, cz + 0.2, -90);
  bin(m, row.entrance.x + 0.75, wallFront + 0.27);
  label(m.sign, tall ? 'addressB' : 'addressA', row.entrance.x + 0.58, 1.79, wallFront + 0.022, 0.24, 0.09);
  label(m.sign, 'hours', row.entrance.x - 0.64, 1.86, wallFront + 0.023, 0.29, 0.145);
  box(m.metal, row.entrance.x + 0.59, 1.62, wallFront + 0.07, 0.16, 0.2, 0.12);
  box(m.metal, row.entrance.x + 0.59, 1.62, wallFront + 0.009, 0.1, 0.14, 0.018);
  box(m.light, row.entrance.x + 0.59, 1.61, wallFront + 0.137, 0.1, 0.115, 0.018);

  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
