import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, MAIN_LABELS, SMALL_LABELS } from './_bundle-bld240-art.mjs';

const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n0) || 1, n = n0.map((q) => q / length);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const positions = vertices.flat(), part = {
    material, positions, normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((p) => [p[axes[0]], p[axes[1]]]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function roof(material, w, d, eave, ridge, zc = 0) {
  const x = w / 2, z = d / 2, rx = w * 0.29;
  const fl = [-x, eave, zc + z], fr = [x, eave, zc + z], bl = [-x, eave, zc - z], br = [x, eave, zc - z];
  const rl = [-rx, ridge, zc], rr = [rx, ridge, zc];
  face(material, [fl, fr, rr, rl]);
  face(material, [br, bl, rl, rr]);
  face(material, [bl, fl, rl]);
  face(material, [fr, br, rr]);
  // Slim eave boards preserve the roof's original edge without turning it into a bulky plate.
  for (const s of [-1, 1]) box(material, 0, eave - 0.025, zc + s * z, w, 0.11, 0.09);
  for (const s of [-1, 1]) box(material, s * (x - 0.045), eave - 0.025, zc, 0.09, 0.11, d);
  box(material, 0, ridge - 0.018, zc, rx * 2, 0.036, 0.07);
}

function atlasDecal(material, x, y, z, w, h, facing, rect, atlasW, atlasH) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / atlasW, (v + rh) / atlasH, (u + rw) / atlasW, (v + rh) / atlasH,
    (u + rw) / atlasW, v / atlasH, u / atlasW, v / atlasH];
  return p;
}

function label(m, atlas, key, x, y, z, w, h, facing = '+z') {
  return atlasDecal(m, x, y, z, w, h, facing, atlas[key], 512, atlas === MAIN_LABELS ? 256 : 192);
}

function frontOpeningWall(m, x0, x1, front, bottom, top, openings) {
  const t = 0.24, depthCenter = front - t / 2;
  const list = [...openings].sort((a, b) => a.x - b.x);
  let edge = x0;
  for (const opening of list) {
    const left = Math.max(x0, opening.x - opening.w / 2), right = Math.min(x1, opening.x + opening.w / 2);
    if (left > edge + 0.015) box(m.wall, (edge + left) / 2, (bottom + top) / 2, depthCenter, left - edge, top - bottom, t);
    if (opening.type === 'window') {
      const sill = 1.12, head = 2.67;
      if (sill > bottom) box(m.wall, opening.x, (bottom + sill) / 2, depthCenter, right - left, sill - bottom, t);
      if (top > head) box(m.wall, opening.x, (head + top) / 2, depthCenter, right - left, top - head, t);
    }
    edge = Math.max(edge, right);
  }
  if (edge < x1 - 0.015) box(m.wall, (edge + x1) / 2, (bottom + top) / 2, depthCenter, x1 - edge, top - bottom, t);
}

function sideWindowWall(m, side, bodyW, bodyZ, back, front, top) {
  const t = 0.24, x = side * (bodyW / 2 - t / 2), center = bodyZ + 0.18, winW = 1.48;
  const left = center - winW / 2, right = center + winW / 2, sill = 1.22, head = 2.64;
  box(m.wall, x, (0.24 + top) / 2, (back + left) / 2, t, top - 0.24, left - back);
  box(m.wall, x, (0.24 + top) / 2, (right + front) / 2, t, top - 0.24, front - right);
  box(m.wall, x, (0.24 + sill) / 2, center, t, sill - 0.24, winW);
  box(m.wall, x, (head + top) / 2, center, t, top - head, winW);
  const glassX = side * (bodyW / 2 + 0.034), frameX = side * (bodyW / 2 + 0.085);
  box(m.glass, glassX, (sill + head) / 2, center, 0.025, head - sill - 0.08, winW - 0.14);
  for (const s of [-1, 1]) box(m.trim, frameX, (sill + head) / 2, center + s * (winW / 2 - 0.04), 0.11, head - sill, 0.10);
  for (const s of [-1, 1]) box(m.trim, frameX, sill + s * ((head - sill) / 2 - 0.04), center, 0.11, 0.10, winW - 0.14);
  box(m.metal, side * (bodyW / 2 + 0.14), (sill + head) / 2, center, 0.045, head - sill - 0.12, 0.035);
}

function windowAssembly(m, cx, front, w, y = 1.92, h = 1.44, display = 0) {
  const z = front + 0.095, border = 0.075, glassW = w - 2 * border, glassH = h - 2 * border;
  // The clear jade pane is set behind the projecting frame and interior shelves.
  box(m.glass, cx, y, front + 0.036, glassW, glassH, 0.025);
  for (const s of [-1, 1]) box(m.trim, cx + s * (w / 2 - border / 2), y, z, border, h, 0.12);
  for (const s of [-1, 1]) box(m.trim, cx, y + s * (h / 2 - border / 2), z, w, border, 0.12);
  box(m.metal, cx, y, z + 0.064, 0.035, glassH, 0.045);
  box(m.metal, cx, y - 0.07, z + 0.064, glassW, 0.035, 0.045);
  box(m.stone, cx, y - h / 2 - 0.055, front + 0.105, w + 0.12, 0.095, 0.24);
  // A shallow shelf, sign of a working station room, with ticket cases behind the opaque glazing.
  const shelfY = y - 0.18;
  box(m.wood, cx, shelfY, front - 0.105, w - 0.20, 0.055, 0.26);
  const pieces = display ? 4 : 3;
  for (let i = 0; i < pieces; i++) {
    const px = cx - (pieces - 1) * 0.18 / 2 + i * 0.18;
    box(i % 2 ? m.ticket : m.gold, px, shelfY + 0.16, front - 0.08, 0.12, 0.27 + (i % 2) * 0.06, 0.17);
    box(m.cream, px, shelfY + 0.31, front + 0.016, 0.05, 0.012, 0.012);
  }
  box(m.curtain, cx - w * 0.39, y, front + 0.016, 0.05, h - 0.20, 0.02);
  box(m.curtain, cx + w * 0.39, y, front + 0.016, 0.05, h - 0.20, 0.02);
}

function portal(m, row, wallFront, frontEdge, canopyY) {
  const ex = row.entrance.x, doorZ = frontEdge - 0.05, backZ = wallFront + 0.04;
  const portalW = 1.72, portalH = 2.54, bottom = 0.16, midZ = (doorZ + backZ) / 2;
  // A shallow glazed entry vestibule reaches the catalog entrance beneath the station's original deep canopy.
  for (const s of [-1, 1]) {
    box(m.wall, ex + s * (portalW / 2 - 0.07), (bottom + portalH) / 2, midZ,
      0.14, portalH - bottom, Math.max(0.12, doorZ - backZ));
    box(m.trim, ex + s * (portalW / 2 - 0.07), portalH / 2, doorZ - 0.055, 0.18, portalH, 0.12);
  }
  box(m.trim, ex, portalH - 0.04, doorZ - 0.055, portalW, 0.16, 0.12);
  // Deeply saturated paired door leaves; small clean upper glass lights sit proud of the leaf colour.
  const leafW = 0.66, leafH = 2.25, leafY = bottom + leafH / 2;
  for (const s of [-1, 1]) {
    const dx = ex + s * (leafW / 2 + 0.025);
    box(m.door, dx, leafY, doorZ - 0.045, leafW, leafH, 0.09);
    box(m.glass, dx, 1.82, doorZ + 0.012, 0.40, 0.58, 0.024);
    box(m.brass, dx - s * 0.20, 1.12, doorZ + 0.012, 0.026, 0.26, 0.025);
    box(m.brass, dx - s * 0.20, 1.23, doorZ + 0.027, 0.085, 0.025, 0.025);
  }
  box(m.stone, ex, 0.06, frontEdge - 0.12, 1.9, 0.12, 0.24);
  box(m.cream, ex, 0.135, frontEdge - 0.32, 1.8, 0.035, 0.38);
  box(m.dark, ex, 0.159, frontEdge - 0.29, 0.85, 0.014, 0.24);
  // Access steps remain inside the footprint and connect the door threshold to the pavement.
  box(m.stone, ex, 0.045, frontEdge - 0.46, 1.95, 0.09, 0.24);
  box(m.stone, ex, 0.025, frontEdge - 0.66, 2.08, 0.05, 0.16);
  box(m.gold, ex + 0.97, 2.46, wallFront + 0.13, 0.11, 0.17, 0.13);
  box(m.lamp, ex + 0.97, 2.46, wallFront + 0.205, 0.085, 0.105, 0.025);
  label(m.smallSign, SMALL_LABELS, 'exit', ex - 0.62, 2.58, doorZ + 0.025, 0.35, 0.18);
  void canopyY;
}

function standingSign(m, key, x, y, z, w, h, backing, faceZ = z + 0.065) {
  box(backing, x, y, z, w, h, 0.12);
  label(m.sign, MAIN_LABELS, key, x, y, faceZ, w - 0.09, h - 0.065);
  for (const s of [-1, 1]) box(m.gold, x + s * (w / 2 - 0.12), y, z - 0.13, 0.045, 0.10, 0.25);
}

// The original's landmark: a full square masonry clock tower rising from the ridge, with its own hipped slate cap.
function clockTower(m, row) {
  const x = -row.w * 0.262, z = -0.575, w = 1.3, d = 1.31, base = 3.55, top = 5.25;
  box(m.wall2, x, (base + top) / 2, z, w, top - base, d);
  box(m.trim, x, 5.15, z, w + 0.08, 0.12, d + 0.08);
  box(m.trim, x, 3.86, z, w + 0.06, 0.1, d + 0.06);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(m.trim, x + sx * (w / 2 - 0.04), 4.5, z + sz * (d / 2 - 0.04), 0.1, 1.2, 0.1);
  const e = 5.25, hx = 0.825, hz = 0.825;
  const corners = [[x - hx, e, z + hz], [x + hx, e, z + hz], [x + hx, e, z - hz], [x - hx, e, z - hz]], peak = [x, row.h, z];
  for (let i = 0; i < 4; i++) face(m.roof, [corners[i], corners[(i + 1) % 4], peak]);
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    box(m.roofEdge, (a[0] + b[0]) / 2, e - 0.03, (a[2] + b[2]) / 2, i % 2 ? 0.08 : hx * 2, 0.1, i % 2 ? hz * 2 : 0.08);
  }
  const faceZ = z + d / 2 + 0.03;
  cylinder(m.clockEdge, x, 4.6, faceZ, 0.37, 0.05, { axis: 'z', seg: 20, res: 4 });
  cylinder(m.clockFace, x, 4.6, faceZ + 0.035, 0.31, 0.02, { axis: 'z', seg: 20, res: 4 });
  box(m.clockHand, x, 4.67, faceZ + 0.05, 0.026, 0.19, 0.012);
  box(m.clockHand, x + 0.06, 4.59, faceZ + 0.051, 0.14, 0.024, 0.012);
  cylinder(m.gold, x, 4.6, faceZ + 0.058, 0.03, 0.012, { axis: 'z', seg: 8, res: 3 });
  // Narrow louvred openings on the tower's other faces.
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) box(m.roofEdge, x + side * (w / 2 + 0.012), 4.4 + i * 0.12, z, 0.02, 0.04, 0.5);
}

// Variant A's low, wide rooftop ventilation unit stands on the ridge, as in the original.
function roofUnit(m, ridge, z) {
  box(m.trim, 0, (ridge - 0.1 + 3.5) / 2, z, 0.8, 3.5 - ridge + 0.1, 0.5);
  box(m.wall2, 0, 3.725, z, 0.9, 0.45, 0.59);
  box(m.trim, 0, 3.975, z, 0.96, 0.05, 0.65);
  for (let i = 0; i < 5; i++) box(m.roofEdge, 0, 3.6 + i * 0.075, z + 0.3, 0.72, 0.035, 0.02);
}

function stationUtilities(m, row, bounds, tall) {
  const { x0, x1, front, back, eave } = bounds;
  // Downpipes hug the rear corners, with discreet brackets and proper elbows.
  for (const x of [x0 + 0.10, x1 - 0.10]) {
    cylinder(m.pipe, x, eave / 2, back - 0.035, 0.045, eave, { seg: 8, res: 6 });
    for (const y of [0.42, eave * 0.48, eave - 0.25]) box(m.trim, x, y, back + 0.025, 0.12, 0.045, 0.075);
    box(m.pipe, x, 0.055, back + 0.045, 0.05, 0.08, 0.19);
  }
  // A real outdoor condenser, with fan, louvers, wall brackets, and its wall-side drain.
  const acx = x1 - 0.78, acy = tall ? 2.0 : 1.84, acz = back - 0.10;
  for (const s of [-1, 1]) box(m.metal, acx + s * 0.35, acy - 0.29, acz + 0.12, 0.34, 0.045, 0.05);
  roundedBox(m.steel, acx, acy, acz, 0.78, 0.50, 0.25, 0.035, soft);
  cylinder(m.metal, acx - 0.16, acy, acz - 0.139, 0.165, 0.025, { axis: 'z', seg: 12, res: 4 });
  cylinder(m.trim, acx - 0.16, acy, acz - 0.16, 0.055, 0.018, { axis: 'z', seg: 8, res: 3 });
  for (let i = 0; i < 5; i++) box(m.dark, acx + 0.25, acy - 0.15 + i * 0.075, acz - 0.145, 0.18, 0.018, 0.02);
  cylinder(m.pipe, acx + 0.33, 1.02, acz + 0.14, 0.022, Math.max(0.6, acy - 0.75), { seg: 6, res: 5 });
  // A compact rooftop water tank and broad low vents enrich the station roof without raising its silhouette.
  if (tall) {
    const tx = row.w * 0.23, tz = bounds.roofZ - 0.35, by = 4.60;
    box(m.dark, tx, by + 0.045, tz, 0.82, 0.09, 0.70);
    cylinder(m.tank, tx, by + 0.34, tz, 0.30, 0.52, { seg: 10, res: 5 });
    for (const yy of [by + 0.11, by + 0.56]) cylinder(m.trim, tx, yy, tz, 0.31, 0.045, { seg: 10, res: 4 });
    box(m.pipe, tx + 0.34, by + 0.39, tz, 0.07, 0.04, 0.04);
    box(m.pipe, tx + 0.38, by + 0.27, tz, 0.04, 0.25, 0.04);
  } else {
    const vx = row.w * 0.24, vz = bounds.roofZ - 0.48;
    box(m.steel, vx, row.h - 0.15, vz, 0.72, 0.22, 0.48);
    box(m.roofEdge, vx, row.h - 0.035, vz, 0.80, 0.05, 0.54);
    for (let i = 0; i < 5; i++) box(m.dark, vx - 0.25 + i * 0.125, row.h - 0.15, vz + 0.246, 0.035, 0.15, 0.018);
  }
  // Small service hatch on the rear wall, with an honest frame and step.
  const dx = x0 + 1.15, doorY = 1.12;
  box(m.door, dx, doorY, back - 0.04, 0.78, 1.82, 0.075);
  for (const s of [-1, 1]) box(m.trim, dx + s * 0.43, doorY, back - 0.035, 0.08, 1.98, 0.11);
  box(m.trim, dx, 2.10, back - 0.035, 0.94, 0.08, 0.11);
  for (const s of [-1, 0, 1]) box(m.brass, dx + s * 0.22, doorY, back - 0.085, 0.014, 1.55, 0.018);
  box(m.stone, dx, 0.07, back - 0.20, 0.94, 0.14, 0.32);
  label(m.smallSign, SMALL_LABELS, 'station', dx, 2.22, back - 0.065, 0.32, 0.19, '-z');
}

function streetFurniture(m, row, frontEdge, frontWall, tall) {
  const ex = row.entrance.x, sideX = row.w * 0.34, z = frontEdge - 0.89;
  // Two short timber-and-steel benches leave the central accessible approach clear.
  for (const side of [-1, 1]) {
    const x = ex + side * sideX;
    for (const s of [-1, 1]) {
      box(m.metal, x + s * 0.37, 0.23, z, 0.055, 0.46, 0.28);
      box(m.metal, x + s * 0.37, 0.53, z - 0.09, 0.05, 0.37, 0.045);
    }
    for (let i = 0; i < 3; i++) box(m.wood, x, 0.43, z - 0.09 + i * 0.09, 0.94, 0.055, 0.075);
    for (let i = 0; i < 2; i++) box(m.wood, x, 0.60 + i * 0.12, z - 0.10, 0.94, 0.075, 0.04);
  }
  // Planters in glazed green and terracotta soften the long frontage.
  for (const side of [-1, 1]) {
    const x = ex + side * (row.w * 0.42), pz = frontEdge - 0.63;
    cylinder(m.pot, x, 0.18, pz, 0.22, 0.34, { seg: 8, res: 4 });
    cylinder(m.gold, x, 0.355, pz, 0.235, 0.045, { seg: 8, res: 4 });
    cylinder(m.dark, x, 0.382, pz, 0.18, 0.02, { seg: 8, res: 4 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      roundedBox(m.leaf, x + Math.cos(a) * 0.10, 0.57 + (i % 2) * 0.08, pz + Math.sin(a) * 0.08, 0.20, 0.23, 0.16, 0.045, soft);
    }
  }
  // A recycling bin and simple bicycle stand sit beside, not in, the entry path.
  const bx = ex + row.w * 0.43;
  roundedBox(m.ticket, bx, 0.32, frontEdge - 1.15, 0.36, 0.60, 0.34, 0.04, soft);
  box(m.dark, bx, 0.64, frontEdge - 1.15, 0.38, 0.06, 0.36);
  label(m.smallSign, SMALL_LABELS, 'notice', bx, 0.34, frontEdge - 0.975, 0.30, 0.18);
  const rackX = ex - row.w * 0.43, rackZ = frontEdge - 0.91;
  box(m.metal, rackX, 0.035, rackZ, 1.00, 0.07, 0.18);
  for (const s of [-1, 1]) {
    const x = rackX + s * 0.34;
    box(m.metal, x, 0.24, rackZ - 0.02, 0.045, 0.40, 0.045);
    box(m.metal, x, 0.43, rackZ - 0.02, 0.045, 0.055, 0.20);
  }
  // Address and platform plates, with a warm wall lamp beneath the fascia sign.
  label(m.smallSign, SMALL_LABELS, 'station', row.w * 0.40, 2.74, frontWall + 0.018, 0.46, 0.28);
  label(m.smallSign, SMALL_LABELS, tall ? 'platform' : 'transfer', -row.w * 0.39, 2.72, frontWall + 0.018, 0.72, 0.32);
}

export async function makeStation(row) {
  const short = row.short;
  const tall = row.h > 5;
  const category = short.includes('02-') ? 'city' : short.includes('03-') ? 'high' : 'transfer';
  const variantA = short.includes('04-a-');
  const materials = [], m = {};
  const add = (key, name, color) => { m[key] = materials.push({ name, color }) - 1; };
  const palettes = {
    city: { wall: [232, 214, 168], upper: [240, 226, 186], canopy: [83, 112, 51], accent: [31, 89, 87], door: [26, 63, 58], trim: [244, 222, 174] },
    high: { wall: [234, 210, 166], upper: [242, 224, 188], canopy: [90, 112, 52], accent: [116, 52, 42], door: [72, 37, 40], trim: [243, 220, 185] },
    transferA: { wall: [232, 214, 168], upper: [240, 226, 186], canopy: [95, 125, 59], accent: [41, 94, 80], door: [27, 75, 67], trim: [245, 224, 177] },
    transferB: { wall: [228, 206, 160], upper: [238, 220, 180], canopy: [61, 105, 65], accent: [35, 86, 109], door: [26, 53, 77], trim: [238, 219, 171] },
  };
  const c = category === 'transfer' ? (variantA ? palettes.transferA : palettes.transferB) : palettes[category];
  add('wall', 'Station ochre mineral render', rgba(c.wall));
  add('wall2', 'Warm lighter gable and clock-tower plaster', rgba(c.upper));
  add('trim', 'Clear cream painted stone trim', rgba(c.trim));
  add('cream', 'Ivory entrance tile', rgba(P.ivory));
  add('stone', 'Warm granite plinth and steps', rgba([183, 163, 126]));
  add('roof', 'Original dark slate hipped roof', [0.13, 0.205, 0.225, 1]);
  add('roofEdge', 'Slate roof edge', [0.105, 0.17, 0.185, 1]);
  add('canopy', 'Station canopy in original green family', rgba(c.canopy));
  add('post', 'Warm timber canopy supports', rgba([150, 105, 51]));
  add('glass', 'Clean opaque jade station glazing', [0.30, 0.59, 0.53, 1]);
  add('curtain', 'Warm interior curtain edges', rgba([231, 210, 157]));
  add('door', 'Deep saturated station door enamel', rgba(c.door));
  add('metal', 'Dark painted steel frames', rgba([73, 84, 78]));
  add('dark', 'Deep shadowed metal details', rgba([48, 58, 54]));
  add('brass', 'Warm brass door handles', rgba([184, 135, 55]));
  add('gold', 'Warm golden sign trim and lamps', rgba([202, 151, 58]));
  add('lamp', 'Warm ivory station lighting', rgba([248, 226, 152]));
  add('wood', 'Oiled wood benches and shelves', rgba([166, 121, 65]));
  add('steel', 'Muted blue-grey service equipment', rgba([116, 137, 138]));
  add('pipe', 'Painted green-grey rainwater pipes', rgba([98, 124, 110]));
  add('pot', 'Neighbourhood terracotta planters', rgba([166, 91, 61]));
  add('leaf', 'Lively leafy green planting', rgba([104, 158, 79]));
  add('ticket', 'Ticketing cases and recycling bin', rgba(category === 'high' ? [179, 83, 52] : [57, 119, 103]));
  add('clockEdge', 'Clock bezel', rgba(c.accent));
  add('clockFace', 'Warm clock dial', rgba([242, 225, 173]));
  add('clockHand', 'Dark clock hands', rgba([50, 63, 59]));
  add('tank', 'Rooftop water tank', rgba(category === 'high' ? [89, 119, 133] : [126, 151, 128]));
  m.sign = materials.push({ name: 'Korean station name atlas', color: [1, 1, 1, 1], texture: 0 }) - 1;
  m.smallSign = materials.push({ name: 'Shared platform and service atlas', color: [1, 1, 1, 1], texture: 1 }) - 1;
  add('signBack', 'Painted signboard casing', rgba(c.accent));

  const W = row.w, D = row.d, H = row.h;
  const frontEdge = D / 2, backEdge = -D / 2;
  const front = frontEdge - 1.60, back = backEdge + 0.42;
  const bodyW = W - 0.92, x0 = -bodyW / 2, x1 = bodyW / 2, bodyD = front - back, bodyZ = (front + back) / 2;
  const wallTop = tall ? 3.13 : 2.8, roofEave = tall ? 3.16 : 2.84, roofRidge = tall ? 4.1 : 3.25;
  const roofD = Math.min(D - 0.42, bodyD + 0.60), roofZ = bodyZ;
  const canopyY = 2.6, canopyDepth = frontEdge - front, canopyZ = (front + frontEdge) / 2;

  // Narrow foundation band only; no plaza plate.
  box(m.stone, 0, 0.12, bodyZ, bodyW + 0.10, 0.24, bodyD + 0.10);
  // End walls are genuinely divided around tall glazed openings.
  for (const side of [-1, 1]) sideWindowWall(m, side, bodyW, bodyZ, back, front, wallTop);
  // The rear wall is cut around its service door; the door leaf and return trim remain separate.
  const rearDoorX = x0 + 1.15, rearDoorW = 0.86, rearDoorTop = 2.10;
  const rearLeft = rearDoorX - rearDoorW / 2, rearRight = rearDoorX + rearDoorW / 2;
  box(m.wall, (x0 + rearLeft) / 2, (0.24 + wallTop) / 2, back + 0.12, rearLeft - x0, wallTop - 0.24, 0.24);
  box(m.wall, (rearRight + x1) / 2, (0.24 + wallTop) / 2, back + 0.12, x1 - rearRight, wallTop - 0.24, 0.24);
  box(m.wall, rearDoorX, (rearDoorTop + wallTop) / 2, back + 0.12, rearDoorW, wallTop - rearDoorTop, 0.24);
  // The front is rebuilt as wall piers with actual window and entrance apertures.
  const centers = [-W * 0.34, -W * 0.17, W * 0.17, W * 0.34];
  const openings = centers.map((x) => ({ x, w: 1.22, type: 'window' }));
  openings.push({ x: row.entrance.x, w: 1.78, type: 'door' });
  frontOpeningWall(m, x0, x1, front, 0.24, wallTop, openings);
  // Gently projecting light stone belt, separate from the painted wall.
  const entryLeft = row.entrance.x - 0.89, entryRight = row.entrance.x + 0.89;
  box(m.trim, (x0 + entryLeft) / 2, 0.38, front + 0.055, entryLeft - x0, 0.12, 0.13);
  box(m.trim, (entryRight + x1) / 2, 0.38, front + 0.055, x1 - entryRight, 0.12, 0.13);
  for (const x of centers) windowAssembly(m, x, front, 1.22, 1.90, 1.48, category === 'high' ? 1 : 0);

  // Main roof silhouette: the existing long, shallow hip roof and short ridge remain dominant.
  roof(m.roof, W - 0.05, roofD, roofEave, roofRidge, roofZ);
  // Front full-width solid awning canopy, on original slender timber posts, with a short rear platform canopy.
  box(m.canopy, 0, canopyY, canopyZ, W, 0.20, canopyDepth);
  box(m.trim, 0, canopyY - 0.14, frontEdge - 0.08, W - 0.12, 0.13, 0.10);
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 0.09 + i * (W - 0.18) / 5;
    box(m.post, x, canopyY / 2 - 0.10, frontEdge - 0.19, 0.15, canopyY - 0.20, 0.15);
    box(m.gold, x, canopyY - 0.18, frontEdge - 0.19, 0.16, 0.09, 0.21);
  }
  box(m.canopy, 0, canopyY - 0.06, (back + backEdge) / 2, W - 0.08, 0.15, back - backEdge);
  for (const x of [-W / 2 + 0.12, W / 2 - 0.12]) box(m.post, x, (canopyY - 0.09) / 2, backEdge + 0.10, 0.14, canopyY - 0.09, 0.14);

  portal(m, row, front, frontEdge, canopyY);
  const mainKey = category === 'city' ? 'city' : category === 'high' ? 'high' : variantA ? 'transfer' : 'transferB';
  const signY = canopyY + (tall ? 0.41 : 0.35), signZ = front + 0.16;
  standingSign(m, mainKey, 0, signY, signZ, category === 'high' ? 2.55 : 2.70, tall ? 0.62 : 0.5, m.signBack, signZ + 0.067);
  for (const s of [-1, 1]) {
    box(m.gold, s * 1.63, signY, front + 0.12, 0.075, 0.14, 0.15);
    box(m.lamp, s * 1.63, signY - 0.18, front + 0.17, 0.17, 0.07, 0.13);
  }
  stationUtilities(m, row, { x0, x1, front, back, eave: wallTop, roofZ }, tall);
  streetFurniture(m, row, frontEdge, front, tall);

  // A low continuous gutter lip, a few ridge brackets, and modest roof vents add finish without altering the roof form.
  for (const x of [-W * 0.42, W * 0.42]) {
    box(m.roofEdge, x, roofEave + 0.08, roofZ + roofD / 2 - 0.08, 0.12, 0.12, 0.12);
    box(m.pipe, x, 0.04, roofZ + roofD / 2 - 0.08, 0.055, 0.08, 0.16);
  }
  if (tall) clockTower(m, row); else roofUnit(m, roofRidge, roofZ);

  // Korean information panels, station number plates, and a timetable touch the wall on millimetre-offset faces.
  label(m.smallSign, SMALL_LABELS, 'timetable', -W * 0.38, 2.16, front + 0.025, 0.75, 0.34);
  label(m.smallSign, SMALL_LABELS, category === 'high' ? 'tickets' : 'info', W * 0.38, 2.16, front + 0.025, 0.72, 0.34);
  const noticeX = x0 + 0.55;
  box(m.signBack, noticeX, 2.47, front + 0.10, 0.82, 0.44, 0.10);
  label(m.smallSign, SMALL_LABELS, 'notice', noticeX, 2.47, front + 0.158, 0.75, 0.35);
  const textures = await bundleTextures();
  return { materials, textures, bake: { strength: 0.15 } };
}

export default makeStation;
