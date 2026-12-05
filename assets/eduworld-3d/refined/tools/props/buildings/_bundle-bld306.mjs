import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld306-art.mjs';

const rgba = (c, k = 1) => [...c.map((v) => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices, repeat = 1.6) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((p, i) => p - a[i]);
  const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n0) || 1, n = n0.map((v) => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const part = {
    material,
    positions: vertices.flat(),
    normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((p) => [p[axes[0]] / repeat, p[axes[1]] / repeat]),
    indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function label(material, x, y, z, w, h, facing = '+z') {
  return decal(material, x, y, z, w, h, facing);
}

function form(row) {
  const B = row.short.includes('-b-');
  const edge = row.d / 2;
  const cx = B ? 0.075 : 0;
  const bodyW = row.w - 1;
  const bodyBack = -edge + (B ? 0.425 : 0.3);
  const bodyFront = edge - 2.05;
  const bodyTop = B ? 3.13 : 2.78;
  const bodyD = bodyFront - bodyBack;
  const roofW = B ? row.w - 0.65 : row.w - 0.5;
  const roofBack = B ? -edge + 0.25 : -edge;
  const roofFront = edge - 2.0;
  return { B, edge, cx, bodyW, bodyBack, bodyFront, bodyTop, bodyD, roofW: row.w, roofBack, roofFront,
    roofCenterZ: B ? -0.775 : -0.875, roofEave: B ? 3.14 : 2.84, roofPeak: B ? row.h : 3.23,
    left: cx - bodyW / 2, right: cx + bodyW / 2,
    wx: [-0.38, -0.21, 0.21, 0.38].map((t) => cx + t * bodyW),
    ww: Math.min(1.42, bodyW * 0.125),
    entranceZ: row.entrance.z,
  };
}

function hipRoof(M, f, row) {
  const x = 0, ridgeX = f.B ? 0.075 : 0, back = f.roofBack, front = f.roofFront, hx = f.roofW / 2, ridge = f.B ? (f.roofW - 0.65) / 2 : f.roofW * 0.24;
  const fl = [x - hx, f.roofEave, front], fr = [x + hx, f.roofEave, front];
  const bl = [x - hx, f.roofEave, back], br = [x + hx, f.roofEave, back];
  const rl = [ridgeX - ridge, f.roofPeak, f.roofCenterZ], rr = [ridgeX + ridge, f.roofPeak, f.roofCenterZ];
  face(M.roof, [fl, fr, rr, rl], 1.5);
  face(M.roof, [br, bl, rl, rr], 1.5);
  face(M.roof, [bl, fl, rl], 1.5);
  face(M.roof, [fr, br, rr], 1.5);
  // Slim slate edge boards sit just inside the measured eaves.
  for (const z of [back + 0.045, front - 0.045]) box(M.roofEdge, x, f.roofEave - 0.045, z, f.roofW - 0.08, 0.09, 0.09);
  for (const side of [-1, 1]) box(M.roofEdge, x + side * (hx - 0.045), f.roofEave - 0.045, f.roofCenterZ, 0.09, 0.09, front - back - 0.08);
  box(M.roofEdge, ridgeX, f.roofPeak - 0.035, f.roofCenterZ, ridge * 2, 0.07, 0.08);
}

function gableRoof(M, f, row) {
  const x0 = f.cx - f.roofW / 2, x1 = f.cx + f.roofW / 2, z0 = f.roofBack, z1 = f.roofFront;
  const ridgeZ = f.roofCenterZ, e = f.roofEave;
  // B keeps the original long low gable: a ridge along x, two slopes, and triangular end walls.
  face(M.roof, [[x0, e, z0], [x1, e, z0], [x1, row.h, ridgeZ], [x0, row.h, ridgeZ]], 1.5);
  face(M.roof, [[x1, e, z1], [x0, e, z1], [x0, row.h, ridgeZ], [x1, row.h, ridgeZ]], 1.5);
  face(M.gable, [[x0, e, z0], [x0, e, z1], [x0, row.h, ridgeZ]], 1.5);
  face(M.gable, [[x1, e, z1], [x1, e, z0], [x1, row.h, ridgeZ]], 1.5);
  box(M.roofEdge, f.cx, row.h - 0.035, ridgeZ, f.roofW - 0.06, 0.07, 0.08);
  for (const z of [z0 + 0.045, z1 - 0.045]) box(M.roofEdge, f.cx, e - 0.045, z, f.roofW - 0.08, 0.09, 0.09);
}

function canopy(M, f, row) {
  const z = f.edge - 1;
  box(M.canopy, 0, 2.445, z, row.w, 0.13, 2);
  const postX = f.B ? [-row.w / 2 + 0.1, -row.w * 0.25, row.w * 0.25, row.w / 2 - 0.1] : [-row.w / 2 + 0.1, row.w / 2 - 0.1];
  for (const x of postX) {
    box(M.post, x, 1.19, f.edge - 0.14, 0.10, 2.38, 0.10);
    box(M.brass, x, 0.065, f.edge - 0.14, 0.13, 0.13, 0.13);
    box(M.post, x, 2.35, f.edge - 0.22, 0.11, 0.08, 0.25);
  }
  if (f.B) {
    // The extension variant retains the original wraparound green side canopy to the back edge.
    box(M.canopy, -row.w / 2 + 0.55, 2.445, 0, 1.1, 0.13, row.d);
    for (const zc of [f.edge - 0.18, 0, -f.edge + 0.18]) box(M.post, -row.w / 2 + 0.12, 1.19, zc, 0.10, 2.38, 0.10);
  }
  // Standing name board above the canopy, with a separate face so it never streaks against the slab.
  box(M.sign, 0, 2.69, f.edge - 0.07, 3.35, 0.42, 0.08);
  label(M.signArt, 0, 2.69, f.edge - 0.022, 3.14, 0.32);
  box(M.trim, -1.57, 2.69, f.edge - 0.12, 0.055, 0.12, 0.12);
  box(M.trim, 1.57, 2.69, f.edge - 0.12, 0.055, 0.12, 0.12);
  for (let i = 0; i < 12; i += 2) box(M.trim, -row.w / 2 + (i + 0.5) * row.w / 12, 2.38, f.edge - 0.025, row.w / 12 * 0.55, 0.065, 0.012);
}

function window(M, f, x, index) {
  const y = 1.47, h = 1.48, z = f.bodyFront;
  box(M.glass, x, y, z + 0.052, f.ww - 0.14, h - 0.14, 0.035);
  for (const side of [-1, 1]) box(M.trim, x + side * (f.ww / 2 - 0.035), y, z + 0.10, 0.07, h, 0.11);
  for (const side of [-1, 1]) box(M.trim, x, y + side * (h / 2 - 0.035), z + 0.10, f.ww - 0.14, 0.07, 0.11);
  box(M.trim, x, y, z + 0.13, 0.035, h - 0.14, 0.03);
  box(M.trim, x, 0.71, z + 0.115, f.ww + 0.10, 0.07, 0.20);
  box(M.wood, x, 1.04, z + 0.14, f.ww - 0.22, 0.04, 0.04);
  if (index % 2 === 0) {
    box(M.dark, x + 0.15, 1.25, z + 0.15, 0.26, 0.22, 0.02);
    box(M.sky, x + 0.15, 1.27, z + 0.165, 0.21, 0.14, 0.01);
    box(M.paper, x - 0.18, 1.18, z + 0.15, 0.13, 0.18, 0.022);
  } else {
    for (let i = 0; i < 3; i++) box([M.clay, M.mint, M.butter][i], x - 0.19 + i * 0.17, 1.20 + (i % 2) * 0.03, z + 0.15, 0.11, 0.22, 0.02);
  }
  for (const side of [-1, 1]) box(M.curtain, x + side * (f.ww / 2 - 0.11), y, z + 0.14, 0.045, h - 0.20, 0.014);
}

function sideWindow(M, f, side, zc) {
  const x = f.cx + side * (f.bodyW / 2 + 0.045), y = 1.46, w = 0.78, h = 1.02;
  box(M.glass, x, y, zc, 0.035, h - 0.14, w - 0.14);
  for (const s of [-1, 1]) box(M.trim, x, y + s * (h / 2 - 0.035), zc, 0.11, 0.07, w - 0.14);
  for (const s of [-1, 1]) box(M.trim, x, y, zc + s * (w / 2 - 0.035), 0.11, h, 0.07);
  box(M.trim, x + side * 0.08, y, zc, 0.035, h - 0.14, 0.035);
}

function entry(M, f, row) {
  const x = row.entrance.x, doorZ = f.bodyFront + 0.06, bottom = 0.18, h = f.B ? 1.98 : 1.88;
  box(M.door, x, bottom + h / 2, doorZ, 0.92, h, 0.08);
  for (const side of [-1, 1]) box(M.trim, x + side * 0.505, bottom + h / 2, doorZ + 0.02, 0.075, h + 0.12, 0.12);
  box(M.trim, x, bottom + h + 0.06, doorZ + 0.02, 1.12, 0.08, 0.12);
  for (const side of [-1, 1]) box(M.glass, x + side * 0.22, 1.55, doorZ + 0.052, 0.31, 0.48, 0.025);
  box(M.brass, x + 0.31, 1.13, doorZ + 0.10, 0.025, 0.27, 0.028);
  for (const yy of [1.03, 1.23]) box(M.brass, x + 0.31, yy, doorZ + 0.10, 0.025, 0.026, 0.06);
  // The catalogue marker is the outer approach point; the real leaf remains at the terminal wall under its deep canopy.
  const approachDepth = Math.max(0.12, Math.min(row.d / 2, f.entranceZ) - doorZ);
  box(M.stone, x, 0.045, doorZ + approachDepth / 2, 1.08, 0.09, approachDepth);
  box(M.trim, x, 0.105, doorZ + approachDepth - 0.12, 0.94, 0.05, 0.22);
  box(M.dark, x, 0.14, doorZ + approachDepth - 0.12, 0.68, 0.014, 0.14);
  label(M.detailArt, x - 0.01, 0.70, doorZ + 0.11, 0.50, 0.10);
  box(M.dark, x + 0.64, 1.70, f.bodyFront + 0.08, 0.15, 0.20, 0.12);
  box(M.lamp, x + 0.64, 1.69, f.bodyFront + 0.15, 0.10, 0.12, 0.02);
  box(M.dark, x + 0.64, 1.82, f.bodyFront + 0.09, 0.20, 0.03, 0.16);
  box(M.sign, x - 0.62, 1.72, f.bodyFront + 0.08, 0.50, 0.16, 0.05);
  label(M.detailArt, x - 0.62, 1.72, f.bodyFront + 0.112, 0.42, 0.11);
}

function rearDoor(M, f) {
  const x = f.cx - f.bodyW * 0.26, z = f.bodyBack + 0.055;
  box(M.door, x, 0.94, z, 0.76, 1.52, 0.08);
  for (const side of [-1, 1]) box(M.trim, x + side * 0.42, 0.96, z - 0.02, 0.07, 1.64, 0.11);
  box(M.trim, x, 1.78, z - 0.02, 0.92, 0.08, 0.11);
  for (const dx of [-0.22, 0, 0.22]) box(M.brass, x + dx, 0.96, z - 0.07, 0.018, 1.28, 0.02);
  box(M.brass, x + 0.25, 1.02, z - 0.08, 0.028, 0.18, 0.04);
  box(M.stone, x, 0.045, z - 0.12, 0.92, 0.09, 0.24);
  label(M.detailArt, x, 1.98, z - 0.065, 0.50, 0.12, '-z');
}

function acUnit(M, f) {
  const side = 1, x = f.cx + f.bodyW / 2 + 0.12, y = f.B ? 2.15 : 1.92, z = f.bodyBack + 1.25;
  // The condenser is bracketed to the wall; its outer edge remains inside the roof envelope.
  for (const s of [-1, 1]) box(M.dark, x - side * 0.25, y - 0.28, z + s * 0.22, 0.24, 0.04, 0.05);
  roundedBox(M.steel, x, y, z, 0.28, 0.48, 0.72, 0.025, soft);
  cylinder(M.dark, x + 0.15, y, z - 0.14, 0.15, 0.025, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.metal, x + 0.18, y, z - 0.16, 0.055, 0.02, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.metal, x + 0.18, y + i * 0.05, z + 0.23, 0.02, 0.012, 0.26);
  box(M.pipe, x - 0.02, y - 0.42, z + 0.29, 0.05, 0.42, 0.035);
}

function utilities(M, f, row) {
  const top = f.bodyTop;
  for (const x of [f.left + 0.12, f.right - 0.12]) {
    cylinder(M.pipe, x, top / 2, f.bodyBack + 0.02, 0.035, top, { seg: 8, res: 7 });
    for (const y of [0.42, 1.48, top - 0.18]) box(M.dark, x, y, f.bodyBack + 0.07, 0.08, 0.035, 0.075);
    box(M.pipe, x, 0.045, f.bodyBack + 0.08, 0.065, 0.09, 0.14);
  }
  // Low, wide roof equipment never reads as a chimney or changes the original roof silhouette.
  if (f.B) {
    const x = f.cx + f.bodyW * 0.22, z = f.roofCenterZ - 1.35;
    box(M.steel, x, 3.52, z, 0.72, 0.22, 0.46);
    box(M.roofEdge, x, 3.64, z, 0.80, 0.04, 0.52);
    for (let i = 0; i < 5; i++) box(M.dark, x - 0.24 + i * 0.12, 3.52, z + 0.235, 0.03, 0.14, 0.018);
  } else {
    const x = f.cx + f.bodyW * 0.20, z = f.roofCenterZ - 1.25;
    box(M.steel, x, 3.08, z, 0.52, 0.20, 0.38);
    box(M.roofEdge, x, 3.19, z, 0.60, 0.04, 0.44);
    for (let i = 0; i < 4; i++) box(M.dark, x - 0.16 + i * 0.11, 3.08, z + 0.20, 0.025, 0.12, 0.016);
  }
  void row;
}

function roofFin(M, f, row) {
  const x = f.cx + f.bodyW * 0.33, start = f.bodyBack + (f.B ? 0.24 : 0.17), end = f.bodyFront - (f.B ? 2.80 : 2.90);
  const top = Math.min(3.6, row.h), h = top - 1.1;
  box(M.fin, x, 1.1 + h / 2, (start + end) / 2, 0.30, h, end - start);
  box(M.fin, x, top - 0.06, f.bodyFront + 0.08, 0.34, 0.12, 0.10);
  cylinder(M.brass, x, 2.15, f.bodyFront + 0.14, 0.18, 0.025, { axis: 'z', seg: 12, res: 8 });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, 0.13 * scale, z, 0.14 * scale, 0.26 * scale, { seg: 8, res: 8 });
  cylinder(M.brass, x, 0.27 * scale, z, 0.15 * scale, 0.04 * scale, { seg: 8, res: 8 });
  box(M.wood, x, 0.40 * scale, z, 0.025, 0.27 * scale, 0.025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, y = (0.43 + (i % 2) * 0.10) * scale;
    roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * 0.07 * scale, y, z + Math.sin(a) * 0.07 * scale,
      0.20 * scale, 0.16 * scale, 0.14 * scale, 0.04 * scale, soft);
  }
}

function bench(M, x, z, width = 1.15) {
  for (const side of [-1, 1]) {
    box(M.dark, x + side * width * 0.36, 0.20, z, 0.055, 0.40, 0.28);
    box(M.dark, x + side * width * 0.36, 0.55, z - 0.12, 0.04, 0.42, 0.04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.42, z - 0.10 + i * 0.10, width, 0.055, 0.08);
  for (let i = 0; i < 2; i++) box(M.wood, x, 0.61 + i * 0.11, z - 0.12, width, 0.075, 0.035);
}

function rack(M, x, z) {
  box(M.metal, x, 0.04, z, 0.95, 0.08, 0.16);
  for (const side of [-1, 1]) {
    const xx = x + side * 0.34;
    box(M.metal, xx, 0.23, z, 0.045, 0.38, 0.045);
    box(M.metal, xx, 0.42, z, 0.045, 0.05, 0.18);
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const business = row.short.includes('-05-');
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name, color, ...extra }) - 1; };
  const wall = f.B ? [0.96, 0.885, 0.70, 1] : [0.94, 0.86, 0.68, 1];
  const canopyColor = f.B ? [0.18, 0.38, 0.35, 1] : [0.31, 0.47, 0.21, 1];
  const accent = f.B ? [0.16, 0.34, 0.42, 1] : [0.14, 0.31, 0.28, 1];
  const door = f.B ? [0.07, 0.14, 0.25, 1] : [0.08, 0.22, 0.21, 1];
  add('wall', 'Warm terminal plaster', wall); add('gable', 'Clear cream gable ends', f.B ? [0.94, 0.87, 0.72, 1] : wall);
  add('plinth', 'Warm stone foundation', [0.58, 0.52, 0.41, 1]); add('trim', 'Cream painted window trim', [0.95, 0.87, 0.71, 1]);
  add('roof', 'Original dark slate roof', [0.12, 0.18, 0.20, 1]); add('roofEdge', 'Slate roof edge', [0.09, 0.14, 0.16, 1]);
  add('canopy', f.B ? 'Deep teal extension canopy' : 'Olive green boarding canopy', canopyColor); add('post', 'Warm timber canopy posts', [0.62, 0.40, 0.17, 1]);
  add('glass', 'Clean jade terminal glazing', [0.35, 0.62, 0.56, 1]); add('door', 'Saturated terminal entrance', door);
  add('brass', 'Warm brass handles and lamps', [0.67, 0.44, 0.15, 1]); add('wood', 'Oiled interior timber', rgba([166, 121, 65]));
  add('dark', 'Deep detail shadow metal', rgba(P.charcoal, 0.42)); add('metal', 'Muted blue grey equipment', rgba(P.steel, 0.5)); add('steel', 'Roof service equipment', rgba(P.navy, 0.72));
  add('pipe', 'Painted rainwater pipes', rgba(P.teal, 0.56)); add('paper', 'Ticket papers', rgba(P.cream)); add('curtain', 'Warm curtain edges', rgba(f.B ? P.lilac : P.sand));
  add('sky', 'Display screens', rgba(P.sky, 0.86)); add('clay', 'Display luggage', rgba(P.clay, 0.88)); add('mint', 'Display luggage mint', rgba(P.mint, 0.88)); add('butter', 'Display luggage gold', rgba(P.butter, 0.88));
  add('pot', 'Terracotta planters', rgba(f.B ? P.clay : P.teal, 0.82)); add('leaf', 'Leafy plants', rgba(P.sage, 0.44)); add('leafLight', 'Light plant leaves', rgba(P.mint, 0.58)); add('lamp', 'Warm entrance lights', rgba(P.butter));
  add('fin', 'Mint rooftop service fin', accent); add('sign', 'Signboard backing', accent); add('signArt', 'Korean terminal name sign', [1, 1, 1, 1], { texture: 0 }); add('detailArt', 'Korean information labels', [1, 1, 1, 1], { texture: 1 });

  // The narrow foundation follows the original envelope; the roof and canopies provide the exact footprint limits.
  box(M.plinth, f.cx, 0.10, (f.bodyBack + f.bodyFront) / 2, f.bodyW + 0.15, 0.16, f.bodyD + 0.15);
  box(M.wall, f.cx, (0.18 + f.bodyTop) / 2, (f.bodyBack + f.bodyFront) / 2, f.bodyW, f.bodyTop - 0.18, f.bodyD);
  hipRoof(M, f, row);
  canopy(M, f, row);
  for (let i = 0; i < f.wx.length; i++) window(M, f, f.wx[i], i);
  for (const z of [f.bodyBack + f.bodyD * 0.35, f.bodyBack + f.bodyD * 0.62]) sideWindow(M, f, 1, z);
  entry(M, f, row); rearDoor(M, f); acUnit(M, f); utilities(M, f, row); roofFin(M, f, row);
  bench(M, f.cx - f.bodyW * 0.29, f.edge - 0.72, f.B ? 1.25 : 1.15);
  bench(M, f.cx + f.bodyW * 0.29, f.edge - 0.72, f.B ? 1.25 : 1.15);
  plant(M, -row.w / 2 + 0.43, f.edge - 0.48, f.B ? 1.0 : 0.88);
  plant(M, row.w / 2 - 0.43, f.edge - 0.48, f.B ? 0.92 : 0.80);
  rack(M, -row.w * 0.28, f.edge - 0.78);
  // A/B use different information colours and a second side marker, while the terminal remains legible as one family.
  label(M.detailArt, f.cx + f.bodyW * 0.38, 2.15, f.bodyFront + 0.08, 0.46, 0.22);
  if (business) label(M.detailArt, f.cx - f.bodyW * 0.38, 2.15, f.bodyFront + 0.08, 0.46, 0.22);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
