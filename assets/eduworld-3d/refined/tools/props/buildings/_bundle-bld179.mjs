// Shared indoor multipurpose auditorium family. The A variant keeps the shallow
// left-to-right gable; the wider B variant keeps its front-to-back barrel roof.
import { allParts, box, cylinder, decal, prism, transform } from '../../kit.mjs';
import { brickTexture, labelTexture, roofTexture } from '../../style.mjs';

const linear = (rgb, a = 1) => [...rgb.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), a];
const close = (a, b) => Math.abs(a - b) < 1e-5;
const tube = { seg: 8, res: 10 };
const shared = {};

async function textures() {
  if (!shared.value) shared.value = Promise.all([
    roofTexture([76, 95, 103], { rows: 8, seed: 179, size: 256 }),
    brickTexture([165, 77, 57], { rows: 14, mortar: [197, 132, 109], seed: 179, size: 256 }),
    labelTexture([
      { text: '다목적 공연장', size: 58, color: '#fff6dc' },
      { text: '공연 · 문화', size: 24, color: '#e9d69e' },
    ], { width: 512, height: 160, paper: '#285448', border: '#f0dca8', radius: 12, out: [512, 160] }),
    labelTexture([{ text: '12-3', size: 48, color: '#36525b' }], {
      width: 160, height: 88, paper: '#f5e8c8', border: '#b97855', radius: 12, out: [160, 88],
    }),
  ]);
  return shared.value;
}

const material = (materials, name, color, extra = {}) => {
  materials.push({ name, color: Array.isArray(color) && color.length === 3 ? linear(color) : color, ...extra });
  return materials.length - 1;
};

function addMesh(materialIndex, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  allParts().push({ material: materialIndex, positions, normals, uvs, indices, box: { min, max } });
}

function archY(x, half, eave, rise) {
  return eave + rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2));
}

// Shallow elliptical roof shell, closed at the eaves, with its ends exactly
// flush to the two solid arched auditorium end walls.
function barrelRoof(mat, row, eave, rise) {
  const half = row.w / 2, nx = 40, nz = 2, thickness = 0.105;
  const positions = [], normals = [], uvs = [], indices = [];
  const xs = Array.from({ length: nx + 1 }, (_, i) => -half + (2 * half * i) / nx);
  const zs = [-row.d / 2, row.d / 2];
  for (const lower of [false, true]) {
    for (const z of zs) for (const x of xs) {
      const y = archY(x, half, eave, rise) - (lower ? thickness : 0);
      const root = Math.sqrt(Math.max(0.025, 1 - (x / half) ** 2));
      const dy = -rise * x / (half * half * root);
      const n = [-dy, 1, 0], len = Math.hypot(...n), sign = lower ? -1 : 1;
      positions.push(x, y, z); normals.push(sign * n[0] / len, sign * n[1] / len, 0);
      uvs.push(x / 0.8, z / 0.8);
    }
  }
  const surfaceSize = (nx + 1) * 2;
  for (let layer = 0; layer < 2; layer++) {
    const base = layer * surfaceSize;
    for (let i = 0; i < nx; i++) {
      const a = base + i, b = base + i + 1, c = base + nx + 1 + i + 1, d = base + nx + 1 + i;
      indices.push(...(layer === 0 ? [a, d, c, a, c, b] : [a, b, c, a, c, d]));
    }
  }
  // Fascia along the two long eaves gives the shell its original shallow depth.
  for (const side of [-1, 1]) {
    const x = side * half, y = eave - thickness / 2, z0 = -row.d / 2, z1 = row.d / 2;
    const base = positions.length / 3, normal = [side, 0, 0];
    positions.push(x, eave, z0, x, eave, z1, x, eave - thickness, z1, x, eave - thickness, z0);
    for (let i = 0; i < 4; i++) normals.push(...normal);
    uvs.push(z0, eave, z1, eave, z1, y, z0, y);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  addMesh(mat, positions, normals, uvs, indices);
}

function archedEndWall(mat, row, z, facing, eave, rise, baseY = 0.02, entryCut = null) {
  const half = row.w / 2, slices = 40, positions = [], normals = [], uvs = [], indices = [];
  // Stop at the final valid interval; an extra loop created an out-of-bounds
  // end wall and widened the B variant beyond its catalog footprint.
  for (let i = 0; i < slices; i++) {
    const x0 = -half + (2 * half * i) / slices, x1 = -half + (2 * half * (i + 1)) / slices;
    const y0 = archY(x0, half, eave, rise), y1 = archY(x1, half, eave, rise);
    const low0 = entryCut && x1 > entryCut.minX && x0 < entryCut.maxX ? Math.min(y0, entryCut.top) : baseY;
    const low1 = entryCut && x1 > entryCut.minX && x0 < entryCut.maxX ? Math.min(y1, entryCut.top) : baseY;
    const base = positions.length / 3;
    positions.push(x0, low0, z, x1, low1, z, x1, y1, z, x0, y0, z);
    for (let n = 0; n < 4; n++) normals.push(0, 0, facing);
    uvs.push(x0, baseY, x1, baseY, x1, y1, x0, y0);
    indices.push(...(facing > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  addMesh(mat, positions, normals, uvs, indices);
}

function directedBox(mat, facing, u, y, plane, w, h, depth, outward = 0) {
  if (facing === '+z') box(mat, u, y, plane + outward + depth / 2, w, h, depth);
  else if (facing === '-z') box(mat, u, y, plane - outward - depth / 2, w, h, depth);
  else if (facing === '+x') box(mat, plane + outward + depth / 2, y, u, depth, h, w);
  else box(mat, plane - outward - depth / 2, y, u, depth, h, w);
}

function windowUnit(m, facing, u, y, plane, w, h, variant = false) {
  // The single clean pane sits just outside the wall; the cream frame is a
  // separate, slightly more forward plane, so the two never share a surface.
  directedBox(m.glass, facing, u, y, plane, w - 0.13, h - 0.13, 0.024, 0.008);
  const fw = variant ? 0.075 : 0.065;
  for (const du of [-w / 2 + fw / 2, w / 2 - fw / 2])
    directedBox(m.trim, facing, u + du, y, plane, fw, h, 0.065, 0.025);
  for (const dy of [-h / 2 + fw / 2, h / 2 - fw / 2])
    directedBox(m.trim, facing, u, y + dy, plane, w - fw * 2, fw, 0.065, 0.025);
  directedBox(m.trim, facing, u, y, plane, variant ? 0.045 : 0.035, h - 0.10, 0.045, 0.038);
  directedBox(m.trim, facing, u, y - 0.08, plane, w - 0.12, 0.035, 0.035, 0.041);
  directedBox(m.stone, facing, u, y - h / 2 - 0.085, plane, w + 0.14, 0.075, 0.15, 0.02);
}

function signFace(m, textureIndex, x, y, z, w, h, backColor) {
  box(backColor, x, y, z - 0.02, w + 0.08, h + 0.08, 0.07);
  decal(textureIndex, x, y, z + 0.02, w, h, '+z');
}

function entrance(m, row, variant, mats) {
  const { x, z } = row.entrance, canopyW = variant ? 5.777 : 4.12;
  const entryW = canopyW + 0.18, front = z - 0.03, back = z - 0.91;
  const entryD = front - back, entryZ = (front + back) / 2;
  box(m.wall, x, 1.34, entryZ, entryW, 2.68, entryD);
  // Shallow flat roof and the cream parapet of the projecting entrance block.
  box(m.trim, x, 2.76, entryZ - 0.015, entryW + 0.12, 0.14, entryD + 0.12);
  for (const side of [-1, 1]) box(m.trim, x + side * (entryW / 2 + 0.015), 2.89, entryZ - 0.02, 0.09, 0.18, entryD + 0.13);
  box(m.trim, x, 2.89, back - 0.04, entryW, 0.18, 0.09);

  // Keep the original full-width green canopy and its shallow projection.
  box(m.canopy, x, 2.115, z + 0.10, canopyW, 0.13, 0.70);
  box(m.canopyDark, x, 2.105, z + 0.425, canopyW, 0.15, 0.045);
  for (let i = -3; i <= 3; i++) {
    if (Math.abs(i) * canopyW / 8 > canopyW / 2 - 0.12) continue;
    box(m.canopyStripe, x + i * canopyW / 8, 2.116, z + 0.103, 0.025, 0.137, 0.66);
  }

  // The main signboard is on the front face above the canopy.
  const signW = variant ? 3.35 : 2.85, faceZ = front + 0.01;
  // Project the signboard clear of the parapet roof edge so it reads from the
  // street. Short ivory arms tie it back to the entrance block above the awning.
  const signZ = faceZ + 0.29;
  for (const side of [-1, 1]) box(m.trim, x + side * (signW / 2 - 0.16), 2.45, faceZ + 0.15, 0.075, 0.055, 0.28);
  signFace(m, mats.sign, x, 2.45, signZ, signW, 0.34, m.signBack);

  // Double-leaf dark, saturated doors at the catalog entrance coordinate.
  const doorY = 1.08, doorH = 1.88, doorW = 0.98, doorFace = front + 0.035;
  directedBox(m.trim, '+z', x, doorY, faceZ, doorW + 0.17, doorH + 0.13, 0.075, 0.045);
  for (const side of [-1, 1]) {
    const leafX = x + side * (doorW * 0.245);
    directedBox(m.door, '+z', leafX, doorY, faceZ, doorW * 0.48, doorH, 0.06, 0.06);
    directedBox(m.glass, '+z', leafX, 1.61, faceZ, doorW * 0.35, 0.40, 0.026, 0.101);
    directedBox(m.brass, '+z', x + side * 0.055, 1.11, faceZ, 0.028, 0.24, 0.035, 0.11);
    directedBox(m.brass, '+z', leafX, 0.73, faceZ, doorW * 0.38, 0.035, 0.035, 0.105);
  }
  // Two framed panes flank the double doors on the projecting block.
  const offset = variant ? 2.03 : 1.34, paneW = variant ? 1.16 : 0.91, paneH = variant ? 1.17 : 1.12;
  for (const side of [-1, 1]) windowUnit(m, '+z', x + side * offset, 1.48, faceZ, paneW, paneH, variant);
  // A small number plaque and warm entrance sconces touch the block face.
  signFace(m, mats.number, x + entryW * 0.36, 2.42, signZ, 0.40, 0.20, m.trim);
  for (const side of [-1, 1]) {
    const lx = x + side * (entryW / 2 - 0.16);
    directedBox(m.trim, '+z', lx, 1.91, faceZ, 0.12, 0.20, 0.08, 0.04);
    directedBox(m.light, '+z', lx, 1.91, faceZ, 0.075, 0.14, 0.045, 0.085);
  }

  // Door sill and two shallow steps; both remain inside the original footprint.
  box(m.stone, x, 0.07, z + 0.015, 1.35, 0.14, 0.32);
  box(m.trim, x, 0.035, z + 0.22, 1.68, 0.07, 0.22);
}

function tower(m, row, variant) {
  const x = variant ? -0.02 : -0.06, z = variant ? -2.53 : -2.44;
  const tw = row.w * (variant ? 0.628 : 0.63), td = row.d * (variant ? 0.30 : 0.31);
  const base = variant ? 4.05 : 3.60, top = row.h - 0.28;
  box(m.brick, x, (base + top) / 2, z, tw, top - base, td);
  // Cream parapet cap and the inset flat slate top stay the fly tower's landmark.
  const capW = tw + 0.20, capD = td + 0.20, capY = row.h - 0.14;
  box(m.trim, x, capY, z, capW, 0.28, capD);
  box(m.roof, x, row.h - 0.105, z, capW - 0.26, 0.07, capD - 0.26);
  // Fine cream coping lines on the outside rim.
  for (const sx of [-1, 1]) box(m.ivory, x + sx * (capW / 2 - 0.05), row.h - 0.055, z, 0.025, 0.035, capD - 0.16);
}

function roofVents(m, row, variant) {
  if (!variant) {
    const eave = 2.30, rise = 1.30, run = row.d / 2, angle = Math.atan2(rise, run) * 180 / Math.PI;
    for (const x of [-row.w * 0.34, row.w * 0.34]) {
      const z = 1.05, y = eave + rise * (1 - z / run);
      const vent = box(m.vent, x, y + 0.075, z, 0.62, 0.15, 0.34);
      transform(vent, { rotX: angle, about: [x, y + 0.075, z] });
      box(m.ventDark, x, y + 0.12, z + 0.015, 0.42, 0.035, 0.06);
    }
  } else {
    for (const x of [-2.15, 2.15]) {
      const y = archY(x, row.w / 2, 2.30, 1.75);
      box(m.vent, x, y + 0.075, 2.65, 0.65, 0.15, 0.42);
      box(m.ventDark, x, y + 0.12, 2.67, 0.44, 0.035, 0.06);
    }
  }
}

function streetDetails(m, row, variant) {
  const { x, z } = row.entrance;
  // Terracotta pots and modest green plant crowns at either end of the entrance.
  for (const side of [-1, 1]) {
    const px = side * (row.w / 2 - 0.29), pz = z + 0.17;
    cylinder(m.pot, px, 0.15, pz, 0.16, 0.30, tube);
    cylinder(m.soil, px, 0.302, pz, 0.125, 0.018, tube);
    for (const [dx, dz, hh] of [[-0.055, 0, 0.34], [0.035, 0.035, 0.42], [0.07, -0.045, 0.30]]) {
      cylinder(m.leafStem, px + dx, 0.31 + hh / 2, pz + dz, 0.018, hh, tube);
      box(m.leaf, px + dx, 0.31 + hh, pz + dz, 0.15, 0.12, 0.13);
    }
  }
  // A compact timber bench on the right-hand side of the entrance.
  const bx = row.w / 2 - 1.05, bz = z + 0.11;
  for (const dx of [-0.48, 0.48]) {
    box(m.metal, bx + dx, 0.22, bz, 0.055, 0.42, 0.32);
    box(m.metal, bx + dx, 0.52, bz - 0.12, 0.045, 0.48, 0.05);
  }
  for (const dz of [-0.105, 0, 0.105]) box(m.wood, bx, 0.44, bz + dz, 1.18, 0.055, 0.09);
  for (const dy of [0.44, 0.59, 0.74]) box(m.wood, bx, dy, bz - 0.15, 1.18, 0.075, 0.04);
}

function rainAndCooling(m, row) {
  const rear = -row.d / 2 + 0.06, sideFace = row.w / 2 - 0.08;
  // Downpipes stay tucked under the roof edge; the air conditioner is a real box on the rear wall.
  for (const x of [-row.w / 2 + 0.42, row.w / 2 - 0.42]) {
    cylinder(m.metal, x, 1.13, rear + 0.04, 0.027, 2.25, tube);
    for (const y of [0.40, 1.30, 2.18]) box(m.trim, x, y, rear + 0.04, 0.10, 0.035, 0.06);
  }
  box(m.trim, -1.25, 1.67, rear + 0.07, 0.82, 0.47, 0.12);
  box(m.dark, -1.25, 1.67, rear + 0.14, 0.34, 0.29, 0.025);
  cylinder(m.metal, -1.25, 1.67, rear + 0.16, 0.12, 0.025, { ...tube, axis: 'z', seg: 10 });
  for (const y of [1.53, 1.60, 1.67, 1.74, 1.81]) box(m.metal, -0.93, y, rear + 0.155, 0.20, 0.018, 0.018);
  // Small wall-mounted nameplate on the right side, under the roof eave.
  box(m.signBack, sideFace - 0.02, 1.90, -0.65, 0.045, 0.34, 0.80);
  box(m.brass, sideFace + 0.003, 1.90, -0.65, 0.025, 0.22, 0.56);
}

function mainBody(m, row, variant) {
  const eave = 2.30, back = -row.d / 2 + 0.11, front = row.entrance.z - 0.84;
  const wallTop = eave, wallH = wallTop;
  // Four clean, flat wall planes and a narrow foundation course (no plaza base).
  for (const side of [-1, 1]) {
    const wallX = side * (row.w / 2 - 0.18), wallThickness = 0.22;
    box(m.wall, wallX, wallH / 2, (back + front) / 2, wallThickness, wallH, front - back);
    box(m.base, wallX, 0.13, (back + front) / 2, wallThickness + 0.02, 0.26, front - back);
  }
  box(m.wall, 0, wallH / 2, front, row.w - 0.38, wallH, 0.22);
  box(m.wall, 0, wallH / 2, back, row.w - 0.38, wallH, 0.22);
  box(m.base, 0, 0.13, front, row.w - 0.34, 0.26, 0.30);
  // Keep the rear foundation within the catalog depth.
  box(m.base, 0, 0.13, back, row.w - 0.34, 0.26, 0.22);

  if (!variant) {
    // Ridge runs left-right parallel to the front; the gable triangles remain on both sides.
    // The sloped slab projects slightly past its centreline; inset the run so
    // the finished roof remains exactly inside the catalog depth.
    prism(m.roof, m.wall, 0, eave, 0, row.w - 0.002, row.d - 0.034, 1.30, { ridge: 'x', slab: 0.12, uv: 1.3, res: 1.4 });
  } else {
    // The B end walls fill the original arch at both ends, while the barrel stays flush.
    const entryWidth = (variant ? 5.777 : 4.12) + 0.18;
    archedEndWall(m.wall, row, row.d / 2, 1, eave, 1.75, 0.02, {
      minX: row.entrance.x - entryWidth / 2, maxX: row.entrance.x + entryWidth / 2, top: 3.05,
    });
    archedEndWall(m.wall, row, -row.d / 2, -1, eave, 1.75);
    barrelRoof(m.roof, row, eave, 1.75);
  }

  // Three framed jade windows continue along the visible right-hand elevation.
  // directedBox treats plane as the inner edge of its extrusion. The window
  // sill is 0.15 m deep, so place that edge far enough inboard for its outer
  // face to finish at the catalog side plane.
  const sideWindowPlane = row.w / 2 - 0.17;
  const sidePlantPlane = row.w / 2 - 0.15;
  for (const [i, z] of [2.12, -0.25, -2.58].entries()) {
    windowUnit(m, '+x', z, 1.42, sideWindowPlane, variant ? 1.02 : 0.92, variant ? 0.94 : 1.00, variant);
    if (i === 0) {
      // One small flower trough adds colour without changing the auditorium massing.
      directedBox(m.pot, '+x', z, 0.82, sidePlantPlane, 0.82, 0.14, 0.13, 0.015);
      for (const dz of [-0.25, 0, 0.25]) directedBox(m.leaf, '+x', z + dz, 0.96, sidePlantPlane, 0.18, 0.17, 0.13, 0.02);
    }
  }

  // A and B use different low roof vent layouts, kept well below the fly tower.
  roofVents(m, row, variant);
}

export async function makeAuditorium(row) {
  const variant = /-b-v1$/.test(row.short);
  if (!row.entrance || !close(row.entrance.nx, 0) || !close(row.entrance.nz, 1))
    throw new Error(`Unexpected auditorium entrance: ${JSON.stringify(row.entrance)}`);

  const texturesData = await textures(), materials = [];
  const m = {};
  const add = (key, name, color, extra = {}) => { m[key] = material(materials, name, color, extra); };
  const roofTint = variant ? [0.92, 0.78, 1.02, 1] : [0.98, 1.03, 1.08, 1];
  add('wall', variant ? 'Clear sage auditorium render' : 'Warm butter-cream auditorium render', variant ? [222, 232, 194] : [242, 222, 181]);
  add('base', variant ? 'Mint stone foundation course' : 'Sandstone foundation course', variant ? [179, 198, 159] : [211, 188, 143]);
  add('trim', variant ? 'Ivory architectural trim' : 'Warm ivory architectural trim', [248, 241, 216]);
  add('ivory', 'Fly tower coping', [255, 246, 220]);
  m.roof = materials.push({ name: variant ? 'Blue-violet slate barrel roof' : 'Blue-grey slate gable roof', texture: 0, color: roofTint }) - 1;
  m.brick = materials.push({ name: 'Clear brick-red fly tower', texture: 1 }) - 1;
  add('canopy', variant ? 'Deep teal entrance canopy' : 'Leaf-green entrance canopy', variant ? [57, 126, 127] : [115, 151, 82]);
  add('canopyDark', variant ? 'Teal canopy fascia' : 'Green canopy fascia', variant ? [40, 96, 101] : [82, 119, 62]);
  add('canopyStripe', variant ? 'Pale canopy pinstripes' : 'Ivory canopy pinstripes', [238, 231, 201]);
  add('glass', 'Clean original jade glazing', [0.346704, 0.623960, 0.558340, 1]);
  add('door', variant ? 'Saturated indigo double doors' : 'Saturated deep-jade double doors', variant ? [47, 65, 118] : [22, 82, 67]);
  add('stone', 'Light sandstone sills and steps', [225, 211, 177]);
  add('brass', 'Warm brass door hardware', [201, 160, 84]);
  add('light', 'Warm entrance lamps', [255, 222, 139]);
  add('signBack', variant ? 'Indigo signboard edging' : 'Deep-green signboard edging', variant ? [43, 66, 104] : [37, 77, 61]);
  m.sign = materials.push({ name: 'Korean auditorium sign', texture: 2 }) - 1;
  m.number = materials.push({ name: 'Korean neighbourhood number plate', texture: 3 }) - 1;
  add('vent', variant ? 'Blue-green roof ventilation boxes' : 'Slate roof ventilation boxes', variant ? [96, 132, 144] : [109, 126, 130]);
  add('ventDark', 'Ventilation slots', [48, 60, 65]);
  add('metal', 'Matte steel and rainwater goods', [143, 157, 158]);
  add('dark', 'AC fan recess', [49, 59, 61]);
  add('pot', 'Terracotta planters', variant ? [182, 116, 89] : [200, 126, 91]);
  add('soil', 'Planter soil', [97, 73, 53]);
  add('leafStem', 'Plant stems', [85, 119, 69]);
  add('leaf', 'Sage leaves', variant ? [119, 159, 92] : [126, 168, 90]);
  add('wood', variant ? 'Honey oak visitor bench' : 'Birch visitor bench', variant ? [189, 143, 87] : [226, 198, 142]);

  mainBody(m, row, variant);
  entrance(m, row, variant, { sign: 2, number: 3 });
  tower(m, row, variant);
  rainAndCooling(m, row);
  streetDetails(m, row, variant);
  return { materials, textures: texturesData, bake: { strength: 0.15 } };
}
