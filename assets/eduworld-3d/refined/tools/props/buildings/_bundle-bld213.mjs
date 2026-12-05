// T08 tire service and automobile showroom pair.  The open garage faces are
// deliberately assembled from posts and a fascia instead of being filled with
// a wall: the original models are small open-front dioramas.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, plasterTexture, sidingTexture, roofTexture, glassTexture, labelTexture, drawing } from '../../style.mjs';

const linear = (v) => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const rgba = (c, k = 1) => [...c.map((v) => linear(v * k)), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function face(material, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1; n = n.map((v) => v / len);
  const indices = points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  if (n[1] < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const part = { material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap((p) => [p[0] / 2, (p[1] + p[2]) / 2]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) } };
  allParts().push(part); return part;
}

function label(material, x, y, z, w, h, facing = '+z') {
  return decal(material, x, y, z, w, h, facing);
}

function hipRoof(roof, edge, w, front, back, eave, ridge) {
  const x = w / 2, zf = front, zb = back, rx = w * 0.26, zc = (front + back) / 2;
  const fl = [-x, eave, zf], fr = [x, eave, zf], bl = [-x, eave, zb], br = [x, eave, zb];
  const rl = [-rx, ridge, zc], rr = [rx, ridge, zc];
  for (const f of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) face(roof, f);
  // Fascia is inset by half its depth, so the roof remains exactly within the
  // catalog footprint while still reading as a separate, thick edge.
  box(edge, 0, eave, front - 0.045, w, 0.10, 0.09);
  box(edge, 0, eave, back + 0.045, w, 0.10, 0.09);
  box(edge, -x + 0.045, eave, zc, 0.09, 0.10, back - front + 0.18);
  box(edge, x - 0.045, eave, zc, 0.09, 0.10, back - front + 0.18);
}

// A low-poly barrel roof for tire-service B.  It is a real curved surface,
// not a flattened gable: the front and rear edges follow the same arch.
function barrelRoof(material, x0, x1, z0, z1, eave, top) {
  const n = 8, mid = (x0 + x1) / 2, half = (x1 - x0) / 2, thick = 0.10;
  const y = (x) => eave + (top - eave) * (1 - ((x - mid) / half) ** 2);
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n;
    const ya = y(a), yb = y(b);
    face(material, [[a, ya, z0], [b, yb, z0], [b, yb, z1], [a, ya, z1]]);
    face(material, [[a, ya - thick, z1], [b, yb - thick, z1], [b, yb - thick, z0], [a, ya - thick, z0]]);
    face(material, [[a, ya, z0], [a, ya - thick, z0], [b, yb - thick, z0], [b, yb, z0]]);
    face(material, [[b, yb, z1], [b, yb - thick, z1], [a, ya - thick, z1], [a, ya, z1]]);
  }
}

function barrelGable(material, x0, x1, z, eave, top) {
  const n = 8, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
  const y = (x) => eave + (top - eave) * (1 - ((x - mid) / half) ** 2);
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n;
    face(material, [[a, eave, z], [b, eave, z], [b, y(b), z], [a, y(a), z]]);
  }
}

function frontWindow(m, x, y, z, w, h, { side = false, display = false } = {}) {
  const t = 0.065;
  if (!side) {
    box(display ? m.display : m.glass, x, y, z - 0.012, w - 0.12, h - 0.12, 0.025);
    for (const s of [-1, 1]) box(m.trim, x + s * (w / 2 - t / 2), y, z + 0.025, t, h, 0.075);
    for (const s of [-1, 1]) box(m.trim, x, y + s * (h / 2 - t / 2), z + 0.025, w, t, 0.075);
    box(m.trim, x, y, z + 0.072, 0.035, h - 0.12, 0.025);
    box(m.trim, x, y - h / 2 - 0.045, z + 0.018, w + 0.16, 0.07, 0.17);
  } else {
    box(m.glass, z - 0.012, y, x, 0.025, h - 0.12, w - 0.12);
    for (const s of [-1, 1]) box(m.trim, z + 0.025, y, x + s * (w / 2 - t / 2), 0.075, h, t);
    for (const s of [-1, 1]) box(m.trim, z + 0.025, y + s * (h / 2 - t / 2), x, 0.075, t, w);
    box(m.trim, z + 0.072, y, x, 0.025, h - 0.12, 0.035);
  }
}

function frontDoor(m, x, z, { width = 0.78, height = 1.72 } = {}) {
  const bottom = 0.16, top = bottom + height;
  // The two showroom entrance coordinates are 25 cm beyond their centered
  // catalog bounds (the source uses them as the canopy target).  Keep the
  // physical leaf on the catalog face while retaining that target in the
  // caller's placement; tire doors already lie on the source face.
  const faceZ = z;
  box(m.door, x, bottom + height / 2, faceZ - 0.035, width, height, 0.07);
  for (const s of [-1, 1]) box(m.trim, x + s * (width / 2 + 0.045), (bottom + top) / 2, faceZ - 0.055, 0.08, height + 0.10, 0.10);
  box(m.trim, x, top + 0.045, faceZ - 0.055, width + 0.17, 0.09, 0.10);
  box(m.brass, x + width * 0.27, 0.90, faceZ - 0.015, 0.018, 0.18, 0.018);
  box(m.brass, x, 0.48, faceZ - 0.015, width * 0.68, 0.06, 0.018);
  box(m.stone, x, 0.045, faceZ - 0.09, width + 0.22, 0.09, 0.18);
  box(m.light, x, top + 0.19, faceZ - 0.04, 0.14, 0.075, 0.035);
}

function rearDoor(m, x, z) {
  const bottom = 0.16, height = 1.48;
  box(m.door, x, bottom + height / 2, z + 0.04, 0.68, height, 0.08);
  for (const s of [-1, 1]) box(m.trim, x + s * 0.38, 0.94, z + 0.080, 0.08, 1.60, 0.11);
  box(m.trim, x, 1.76, z + 0.080, 0.84, 0.09, 0.11);
  box(m.brass, x + 0.23, 0.90, z + 0.020, 0.04, 0.19, 0.025);
  box(m.stone, x, 0.05, z + 0.13, 0.90, 0.10, 0.25);
  box(m.light, x, 1.85, z + 0.08, 0.16, 0.07, 0.035);
}

function downpipe(m, x, back, top) {
  cylinder(m.metal, x, top / 2, back + 0.06, 0.028, top, { seg: 8, res: 10 });
  for (const y of [0.36, top - 0.34]) box(m.steel, x, y, back + 0.085, 0.07, 0.04, 0.07);
  box(m.metal, x, 0.05, back + 0.11, 0.06, 0.08, 0.10);
}

function acUnit(m, x, y, z, side = false) {
  if (!side) {
    roundedBox(m.metal, x, y, z, 0.72, 0.40, 0.18, 0.035, { seg: 1, res: 10 });
    cylinder(m.steel, x - 0.12, y, z - 0.105, 0.13, 0.02, { axis: 'z', seg: 10, res: 2 });
    for (let i = -2; i <= 2; i++) box(m.steel, x - 0.12, y + i * 0.045, z - 0.12, 0.22, 0.012, 0.012);
  } else {
    roundedBox(m.metal, x, y, z, 0.18, 0.40, 0.72, 0.035, { seg: 1, res: 10 });
    cylinder(m.steel, x + 0.105, y, z - 0.12, 0.13, 0.02, { axis: 'x', seg: 10, res: 2 });
    for (let i = -2; i <= 2; i++) box(m.steel, x + 0.12, y + i * 0.045, z - 0.12, 0.012, 0.012, 0.22);
  }
}

function planter(m, x, z, leafMat = 'plant') {
  cylinder(m.clay, x, 0.14, z, 0.15, 0.28, { seg: 8, res: 2 });
  cylinder(m.soil, x, 0.285, z, 0.12, 0.012, { seg: 8, res: 2 });
  for (let i = 0; i < 3; i++) roundedBox(m[leafMat], x + (i - 1) * 0.08, 0.42 + (i % 2) * 0.06, z + (i % 2 ? 0.035 : -0.02), 0.16, 0.08, 0.08, 0.025, { seg: 1, res: 10 });
}

function bin(m, x, z, color = 'metal') {
  roundedBox(m[color], x, 0.24, z, 0.30, 0.48, 0.27, 0.03, { seg: 1, res: 10 });
  box(m.trim, x, 0.50, z, 0.33, 0.05, 0.30);
  label(m.sign, x, 0.27, z + 0.14, 0.20, 0.09);
}

function tireStack(m, x, y, z, count = 3) {
  for (let i = 0; i < count; i++) {
    const p = cylinder(m.rubber, x, y + 0.30 * i, z, 0.27, 0.16, { axis: 'x', seg: 12, res: 2 });
    cylinder(m.tireHub, x - 0.085, y + 0.30 * i, z, 0.09, 0.018, { axis: 'x', seg: 10, res: 2 });
    if (i === count - 1) box(m.yellow, x + 0.085, y + 0.30 * i, z, 0.015, 0.24, 0.035);
    void p;
  }
}

function garageInterior(m, g, big) {
  // Yellow service lanes and a pair of lifts make the preserved open face read
  // as a working tire bay rather than an empty shell.
  const z = g.front - 0.82;
  for (const x of (big ? [-2.7, -0.55, 1.25] : [-2.0, 0, 2.0])) {
    box(m.yellow, x, 0.172, g.front - 0.72, 0.055, 0.012, 1.40);
    box(m.lift, x - 0.38, 0.55, z, 0.075, 1.05, 0.075);
    box(m.lift, x + 0.38, 0.55, z, 0.075, 1.05, 0.075);
    box(m.steel, x, 1.04, z, 0.84, 0.07, 0.08);
  }
  tireStack(m, g.left + 0.56, 0.36, g.front - 1.25, big ? 4 : 3);
  tireStack(m, big ? 1.25 : 2.35, 0.36, g.front - 1.58, 3);
  box(m.wood, g.left + 0.68, 1.05, g.front - 2.05, 1.05, 0.08, 0.40);
  for (let i = 0; i < 4; i++) box([m.orange, m.yellow, m.blue, m.trim][i], g.left + 0.28 + i * 0.22, 1.18 + (i % 2) * 0.06, g.front - 2.05, 0.14, 0.22, 0.28);
  box(m.steel, big ? 1.15 : 2.25, 1.42, g.front - 1.05, 0.72, 0.07, 0.50);
  box(m.dark, big ? 1.15 : 2.25, 1.72, g.front - 1.05, 0.52, 0.40, 0.045);
  box(m.light, big ? 1.15 : 2.25, 1.88, g.front - 1.018, 0.22, 0.025, 0.012);
}

async function makeTire(row, big) {
  const W = row.w, D = row.d, H = row.h, front = D / 2, back = -D / 2;
  const eave = big ? 2.93 : 2.72;
  const wingLeft = W / 2 - 2.52, wingFront = 2.54;
  const textures = await awaitTextures('tire', big);
  const materials = [], mat = (name, color, texture) => { materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); return materials.length - 1; };
  const m = {};
  m.wall = mat(big ? 'Warm ochre service render B' : 'Warm cream service render A', [1, 1, 1, 1], 0);
  m.floor = mat('Concrete workshop floor', rgba([172, 157, 126]));
  m.trim = mat('Cream structural trim', rgba(big ? [236, 211, 167] : [243, 231, 198]));
  m.roof = mat('Dark slate roof tiles', [1, 1, 1, 1], 1);
  m.roofEdge = mat('Slate fascia', rgba([72, 91, 95]));
  m.canopy = mat(big ? 'Deep teal B canopy' : 'Sage A canopy', rgba(big ? [42, 126, 119] : [79, 132, 84]));
  m.door = mat(big ? 'Navy office doors B' : 'Deep teal doors A', rgba(big ? [31, 56, 94] : [22, 67, 64]));
  m.glass = mat('Clean flat shop glass', [1, 1, 1, 1], 2);
  m.sign = mat('Korean tire service sign', [1, 1, 1, 1], 3);
  m.metal = mat('Charcoal rainwater and fixtures', rgba([63, 70, 72]));
  m.steel = mat('Dull steel workshop fittings', rgba(PALETTE.steel));
  m.brass = mat('Warm brass handles', rgba(PALETTE.brass));
  m.light = mat('Warm entrance lights', rgba(PALETTE.butter, 1.05));
  m.inside = mat('Light interior reveal', rgba(big ? [226, 202, 161] : [244, 225, 180]));
  m.rubber = mat('Black rubber tires', rgba([48, 52, 51]));
  m.tireHub = mat('Wheel hubs', rgba([123, 128, 127]));
  m.lift = mat('Service lift yellow and steel', rgba([190, 153, 48]));
  m.yellow = mat('Safety lane yellow', rgba([224, 173, 45]));
  m.wood = mat('Oiled workbench wood', [1, 1, 1, 1], 4);
  m.orange = mat('Tool orange', rgba([210, 105, 44]));
  m.blue = mat('Tool blue', rgba([75, 127, 173]));
  m.dark = mat('Dark monitor face', rgba([36, 48, 51]));
  m.clay = mat('Terracotta planter', rgba(PALETTE.clay));
  m.soil = mat('Potting soil', rgba([73, 55, 42]));
  m.plant = mat('Neighbourhood plants', rgba(mix(PALETTE.sage, PALETTE.teal, 0.35)));

  box(m.floor, 0, 0.08, 0, W, 0.16, D);
  if (!big) {
    box(m.wall, -W / 2 + 0.09, (0.18 + eave) / 2, 0, 0.18, eave - 0.18, D - 0.18);
    box(m.wall, W / 2 - 0.09, (0.18 + eave) / 2, 0, 0.18, eave - 0.18, D - 0.18);
    box(m.wall, 0, (0.18 + eave) / 2, back + 0.09, W - 0.18, eave - 0.18, 0.18);
    box(m.inside, 0, 0.19, 0, W - 0.35, 0.035, D - 0.35);
    hipRoof(m.roof, m.roofEdge, W - 0.04, front, back, eave, H);
    for (const x of [-W / 2 + 0.13, -1.80, 0.05, W / 2 - 0.13]) {
      box(m.trim, x, (0.18 + eave) / 2, front - 0.10, 0.11, eave - 0.18, 0.11);
      box(m.steel, x, eave - 0.10, front - 0.13, 0.15, 0.08, 0.24);
    }
    box(m.canopy, 0, eave + 0.02, front - 0.22, W - 0.28, 0.13, 0.40);
    box(m.canopy, 0, eave - 0.06, front - 0.025, W - 0.28, 0.06, 0.035);
    box(m.roofEdge, 0, eave + 0.18, front - 0.045, 1.48, 0.62, 0.09);
    label(m.sign, 0, eave + 0.18, front + 0.006, 1.36, 0.50);
    garageInterior(m, { front, left: -W / 2, right: W / 2 }, false);
    const ez = clamp(row.entrance.z, back + 0.2, front);
    frontDoor(m, row.entrance.x, ez, { width: 0.70, height: 1.66 });
    rearDoor(m, 1.50, back);
    // A glazed side office window and the source's wall-mounted AC remain on
    // the right-hand service wall.
    frontWindow(m, 0.58, 1.55, W / 2 - 0.10, 1.00, 1.02, { side: true });
    acUnit(m, W / 2 - 0.14, 2.20, -0.8, true);
    downpipe(m, -W / 2 + 0.16, back, eave - 0.05);
    downpipe(m, W / 2 - 0.16, back, eave - 0.05);
    planter(m, W / 2 - 0.42, front - 0.46);
    bin(m, row.entrance.x + 0.75, front - 0.34);
    box(m.metal, row.entrance.x + 0.63, 1.60, front - 0.09, 0.17, 0.28, 0.10);
    label(m.sign, row.entrance.x + 0.63, 1.60, front + 0.001, 0.18, 0.08);
  } else {
    // Main barrel workshop: the right-side office wing is intentionally lower
    // and set back, exactly as in the B source silhouette.
    box(m.wall, -W / 2 + 0.09, (0.18 + eave) / 2, 0, 0.18, eave - 0.18, D - 0.18);
    box(m.wall, 0, (0.18 + eave) / 2, back + 0.09, W - 0.18, eave - 0.18, 0.18);
    box(m.wall, W / 2 - 0.09, (0.18 + 3.08) / 2, (back + wingFront) / 2, 0.18, 2.90, wingFront - back - 0.18);
    box(m.wall, wingLeft + 0.09, (0.18 + 3.08) / 2, (back + wingFront) / 2, 0.18, 2.90, wingFront - back - 0.18);
    const doorX = row.entrance.x;
    const segL = doorX - 0.50, segR = doorX + 0.50;
    box(m.wall, (wingLeft + segL) / 2, 1.58, wingFront - 0.09, segL - wingLeft, 2.80, 0.18);
    box(m.wall, (segR + W / 2) / 2, 1.58, wingFront - 0.09, W / 2 - segR, 2.80, 0.18);
    box(m.wall, doorX, 2.72, wingFront - 0.09, 1.0, 0.72, 0.18);
    box(m.inside, 0, 0.19, 0, W - 0.35, 0.035, D - 0.35);
    barrelRoof(m.roof, -W / 2 + 0.02, wingLeft, back, front, eave, H);
    barrelGable(m.wall, -W / 2 + 0.10, wingLeft - 0.10, back + 0.101, eave, H);
    box(m.roofEdge, wingLeft + (W / 2 - wingLeft) / 2, 3.16, (back + wingFront) / 2, W / 2 - wingLeft, 0.12, wingFront - back);
    box(m.roofEdge, W / 2 - 0.045, 3.12, (back + wingFront) / 2, 0.09, 0.20, wingFront - back);
    for (const x of [-W / 2 + 0.13, -2.55, -0.90, wingLeft - 0.13]) {
      box(m.trim, x, 1.52, front - 0.10, 0.11, 2.68, 0.11);
      box(m.steel, x, eave - 0.10, front - 0.13, 0.15, 0.08, 0.24);
    }
    const mainW = wingLeft + W / 2;
    box(m.canopy, (-W / 2 + wingLeft) / 2, eave + 0.02, front - 0.22, mainW - 0.28, 0.13, 0.40);
    box(m.canopy, (-W / 2 + wingLeft) / 2, eave - 0.06, front - 0.025, mainW - 0.28, 0.06, 0.035);
    box(m.roofEdge, -1.05, eave + 0.17, front - 0.045, 1.62, 0.64, 0.09);
    label(m.sign, -1.05, eave + 0.17, front + 0.006, 1.50, 0.52);
    garageInterior(m, { front, left: -W / 2, right: wingLeft }, true);
    frontDoor(m, doorX, row.entrance.z, { width: 0.78, height: 1.70 });
    frontWindow(m, -0.02, 1.60, W / 2 - 0.10, 1.10, 1.02, { side: true });
    frontWindow(m, 1.72, 1.60, W / 2 - 0.10, 0.85, 1.02, { side: true });
    acUnit(m, W / 2 - 0.14, 2.14, -0.55, true);
    rearDoor(m, 2.75, back);
    downpipe(m, -W / 2 + 0.16, back, eave - 0.05);
    downpipe(m, W / 2 - 0.16, back, 3.03);
    planter(m, W / 2 - 0.42, wingFront - 0.46);
    bin(m, doorX - 0.74, wingFront - 0.32, 'canopy');
    box(m.metal, doorX - 0.55, 1.60, wingFront - 0.09, 0.17, 0.28, 0.10);
    label(m.sign, doorX - 0.55, 1.60, wingFront + 0.001, 0.18, 0.08);
    // Roof vents are low, wide boxes, never tall chimneys.
    box(m.steel, 0.85, 3.18, -0.45, 0.62, 0.20, 0.46);
    box(m.metal, 0.85, 3.30, -0.45, 0.70, 0.04, 0.52);
  }
  return { materials, textures, bake: { strength: 0.15 } };
}

function showroomDisplay(m, front, big) {
  const z = front - 1.00;
  const x = big ? 1.55 : -1.45;
  box(m.displayBody, x, 0.62, z, 1.42, 0.34, 0.62);
  box(m.displayTrim, x, 0.83, z, 0.72, 0.16, 0.40);
  for (const dx of [-0.48, 0.48]) cylinder(m.displayWheel, x + dx, 0.40, z + 0.29, 0.18, 0.12, { axis: 'z', seg: 10, res: 2 });
  box(m.displayTrim, x, 1.06, z, 0.48, 0.06, 0.28);
  box(m.counter, big ? -1.80 : 1.40, 0.72, front - 1.75, 0.85, 0.82, 0.38);
  box(m.counterTop, big ? -1.80 : 1.40, 1.16, front - 1.75, 0.96, 0.08, 0.44);
  box(m.displayTrim, big ? -1.80 : 1.40, 0.86, front - 1.52, 0.55, 0.25, 0.025);
}

async function showroom(row, big) {
  const W = row.w, D = row.d, H = row.h;
  const front = D / 2, back = -D / 2;
  const eave = big ? 3.33 : 2.95;
  const textures = await awaitTextures('showroom', big);
  const materials = [], mat = (name, color, texture) => { materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); return materials.length - 1; };
  const m = {};
  m.wall = mat(big ? 'Clear jade showroom siding B' : 'Clear jade showroom siding A', [1, 1, 1, 1], 0);
  m.floor = mat('Warm showroom floor', rgba([203, 187, 151]));
  m.trim = mat('Ivory storefront frames', rgba([244, 232, 195]));
  m.roof = mat('Original dark slate roof', [1, 1, 1, 1], 1);
  m.roofEdge = mat('Slate and cream roof edging', big ? rgba([241, 226, 190]) : rgba([72, 91, 95]));
  m.canopy = mat(big ? 'Deep olive B canopy' : 'Sage green A canopy', rgba(big ? [66, 113, 78] : [106, 146, 79]));
  m.door = mat('Saturated showroom entrance door', rgba(big ? [29, 59, 72] : [27, 74, 72]));
  m.glass = mat('Flat clean showroom glazing', [1, 1, 1, 1], 2);
  m.display = mat('Display scenes behind front glass', [1, 1, 1, 1], 3);
  m.sign = mat('Korean automobile showroom sign', [1, 1, 1, 1], 4);
  m.metal = mat('Charcoal AC and drain metal', rgba([63, 70, 72]));
  m.steel = mat('Brushed steel roof fittings', rgba(PALETTE.steel));
  m.brass = mat('Warm brass door details', rgba(PALETTE.brass));
  m.light = mat('Warm canopy and door lights', rgba(PALETTE.butter, 1.05));
  m.inside = mat('Bright interior wall reveals', rgba([229, 240, 218]));
  m.displayBody = mat('Display car paint', rgba(big ? [209, 105, 83] : [72, 130, 172]));
  m.displayTrim = mat('Display car highlights', rgba(big ? [245, 205, 145] : [242, 221, 157]));
  m.displayWheel = mat('Display car wheels', rgba([52, 60, 62]));
  m.counter = mat('Sales desk wood', [1, 1, 1, 1], 5);
  m.counterTop = mat('Sales desk top', rgba([230, 215, 181]));
  m.clay = mat('Terracotta entrance planter', rgba(PALETTE.clay));
  m.soil = mat('Planter soil', rgba([73, 55, 42]));
  m.plant = mat('Green showroom plants', rgba(mix(PALETTE.sage, PALETTE.mint, 0.35)));

  box(m.floor, 0, 0.08, 0, W, 0.16, D);
  box(m.wall, -W / 2 + 0.09, (0.18 + eave) / 2, 0, 0.18, eave - 0.18, D - 0.18);
  box(m.wall, W / 2 - 0.09, (0.18 + eave) / 2, 0, 0.18, eave - 0.18, D - 0.18);
  box(m.wall, 0, (0.18 + eave) / 2, back + 0.09, W - 0.18, eave - 0.18, 0.18);
  box(m.inside, 0, 0.19, 0, W - 0.35, 0.035, D - 0.35);
  if (!big) hipRoof(m.roof, m.roofEdge, W - 0.04, front, back, eave, H);
  else {
    box(m.roof, 0, eave + 0.05, 0, W - 0.16, 0.10, D - 0.16);
    box(m.roofEdge, 0, H - 0.055, front - 0.055, W, 0.11, 0.11);
    box(m.roofEdge, 0, H - 0.055, back + 0.055, W, 0.11, 0.11);
    box(m.roofEdge, -W / 2 + 0.055, H - 0.055, 0, 0.11, 0.11, D - 0.11);
    box(m.roofEdge, W / 2 - 0.055, H - 0.055, 0, 0.11, 0.11, D - 0.11);
    box(m.steel, 1.72, 3.58, back + 1.08, 0.74, 0.22, 0.48);
    box(m.metal, 1.72, 3.72, back + 1.08, 0.82, 0.04, 0.54);
  }
  if (!big) {
    box(m.steel, 1.58, 3.35, back + 1.02, 0.62, 0.18, 0.42);
    box(m.metal, 1.58, 3.46, back + 1.02, 0.70, 0.04, 0.48);
  }
  const paneZ = front - 0.10, paneY = big ? 1.42 : 1.30, paneH = big ? 2.25 : 2.10;
  for (const x of [-W * 0.31, W * 0.31]) frontWindow(m, x, paneY, paneZ, W * 0.30, paneH, { display: true });
  box(m.wall, 0, 0.28, paneZ, W - 0.26, 0.20, 0.18);
  box(m.wall, 0, eave - 0.22, paneZ, W - 0.26, 0.42, 0.18);
  // A center transom and mullions make the original's full-width storefront
  // legible from the street, while the panes themselves remain flat opaque
  // glass as required by the loader.
  for (const x of [-W / 2 + 0.14, -W * 0.155, W * 0.155, W / 2 - 0.14]) box(m.trim, x, paneY, paneZ + 0.04, 0.075, paneH + 0.12, 0.11);
  box(m.trim, 0, paneY + paneH / 2 - 0.01, paneZ + 0.04, W - 0.25, 0.075, 0.11);
  frontDoor(m, 0, Math.min(row.entrance.z, front), { width: 0.82, height: 1.76 });
  label(m.sign, 0, big ? 3.02 : 2.68, front + 0.002, big ? 1.65 : 1.42, 0.42);
  const canopyY = big ? 2.57 : 2.34, canopyD = big ? 0.64 : 0.56, canopyW = W - (big ? 0.38 : 0.56);
  box(m.canopy, 0, canopyY, front - canopyD / 2, canopyW, 0.13, canopyD);
  box(m.canopy, 0, canopyY - 0.08, front - 0.025, canopyW, 0.06, 0.035);
  for (const x of [-canopyW / 2 + 0.12, canopyW / 2 - 0.12]) box(m.trim, x, canopyY / 2, front - canopyD + 0.08, 0.09, canopyY - 0.16, 0.09);
  box(m.metal, 0, canopyY + 0.16, front - 0.045, big ? 1.75 : 1.55, 0.52, 0.09);
  label(m.sign, 0, canopyY + 0.16, front + 0.006, big ? 1.64 : 1.44, 0.42);
  showroomDisplay(m, front, big);
  frontWindow(m, 0.62, 1.45, W / 2 - 0.10, 1.00, 1.08, { side: true });
  acUnit(m, W / 2 - 0.14, 2.10, -0.74, true);
  rearDoor(m, -1.65, back);
  downpipe(m, -W / 2 + 0.16, back, eave - 0.04);
  downpipe(m, W / 2 - 0.16, back, eave - 0.04);
  planter(m, W / 2 - 0.42, front - 0.52);
  planter(m, -W / 2 + 0.42, front - 0.52);
  box(m.metal, 1.30, 0.34, front - 0.31, 0.28, 0.54, 0.24);
  box(m.steel, 1.30, 0.64, front - 0.31, 0.30, 0.045, 0.26);
  return { materials, textures, bake: { strength: 0.15 } };
}

async function awaitTextures(kind, big) {
  const wall = kind === 'tire'
    ? (big ? [210, 170, 113] : [218, 197, 153])
    : (big ? [102, 177, 163] : [116, 190, 174]);
  const roof = [110, 130, 133];
  const glass = kind === 'tire' ? [159, 201, 205] : [157, 211, 204];
  const signLines = kind === 'tire'
    ? (big ? [{ text: '타이어 전문정비점', size: 30 }, { text: '확장 서비스센터', size: 21, color: '#ffe2a4' }] : [{ text: '타이어 전문정비점', size: 30 }, { text: '안전 정비', size: 21, color: '#ffe2a4' }])
    : (big ? [{ text: '자동차 판매전시장', size: 29 }, { text: '신차 · 상담', size: 22, color: '#ffe1a0' }] : [{ text: '자동차 판매전시장', size: 29 }, { text: '시승 상담', size: 22, color: '#ffe1a0' }]);
  const out = [
    kind === 'tire' ? await plasterTexture(wall, { seed: big ? 214 : 213, size: 256 }) : await sidingTexture(wall, { seed: big ? 216 : 215, size: 256 }),
    await roofTexture(roof, { rows: 9, seed: 220, size: 256 }),
    await glassTexture({ tint: glass, curtain: PALETTE.ivory, seed: 221, size: 128 }),
  ];
  if (kind === 'showroom') {
    const bg = big ? '#80b8ac' : '#88c3b3';
    out.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${bg}"/><rect y="176" width="512" height="80" fill="#ead9b0"/><g fill="#d66e57" stroke="#384d55" stroke-width="7"><path d="M70 174l26-48h134l48 48z"/><rect x="104" y="105" width="118" height="62" rx="16"/><circle cx="116" cy="180" r="23" fill="#384d55"/><circle cx="236" cy="180" r="23" fill="#384d55"/></g><g fill="#f4dda0"><rect x="350" y="80" width="90" height="90"/><rect x="366" y="58" width="10" height="36"/><rect x="405" y="58" width="10" height="36"/></g></svg>`, 256, 128));
  }
  out.push(await labelTexture(signLines, { width: 520, height: 180, paper: kind === 'tire' ? '#356f68' : '#4e7e68', border: '#f4d78b', out: [256, 96] }));
  if (kind === 'showroom') out.push(await import('../../style.mjs').then(({ woodTexture }) => woodTexture('oak', { seed: big ? 229 : 228, size: 256 })));
  else out.push(await import('../../style.mjs').then(({ woodTexture }) => woodTexture('oak', { seed: 230, size: 256 })));
  return out;
}

export async function makeBundle(row, kind) {
  return kind === 'tire' ? makeTire(row, row.name.includes('B ·') || row.short.includes('-b-')) : showroom(row, row.name.includes('B ·') || row.short.includes('-b-'));
}
