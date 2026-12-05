import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld245-art.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];

const styles = {
  ice: { wall: [211, 173, 101], door: [24, 78, 82], machine: [49, 122, 132], accent: [76, 167, 174], sign: 0 },
  water: { wall: [216, 180, 105], door: [25, 67, 86], machine: [37, 113, 137], accent: [98, 180, 190], sign: 1 },
  net: { wall: [203, 164, 99], door: [85, 48, 37], machine: [151, 96, 52], accent: [52, 132, 150], sign: 2 },
  shell: { wall: [211, 174, 103], door: [22, 76, 70], machine: [37, 125, 126], accent: [83, 179, 169], sign: 3 },
};

function atlasLabel(material, cx, cy, cz, w, h, facing, index, { columns, rows, width, height }) {
  const part = decal(material, cx, cy, cz, w, h, facing);
  const cellW = width / columns, cellH = height / rows, u = (index % columns) * cellW, v = Math.floor(index / columns) * cellH;
  part.uvs = [u / width, (v + cellH) / height, (u + cellW) / width, (v + cellH) / height,
    (u + cellW) / width, v / height, u / width, v / height];
  return part;
}

function addSign(M, kind, back, row) {
  // A standing sign is fastened against the back wall and reads through the original open front.
  const z = back + 0.245;
  box(M.signBoard, 0, 2.59, z - 0.025, 2.92, 0.58, 0.09);
  for (const x of [-1.34, 1.34]) {
    box(M.metal, x, 2.265, back + 0.205, 0.045, 0.12, 0.07);
    box(M.metal, x, 2.90, back + 0.205, 0.045, 0.10, 0.07);
  }
  const sign = atlasLabel(M.signInk, 0, 2.59, z + 0.024, 2.80, 0.50, '+z', styles[kind].sign,
    { columns: 1, rows: 4, width: 512, height: 256 });
  // Keep the label just proud of its backing so the two faces cannot z-fight.
  if (row.w < 7) transform(sign, { move: [0, 0, 0.001] });
}

function windowUnit(M, x, y, z, facing) {
  const s = facing === '-z' ? -1 : 1;
  // Glass stays a single clean flat pane; the frame sits a few millimetres toward the viewer.
  box(M.glass, x, y, z, 0.59, 0.43, 0.012);
  const front = z + s * 0.036;
  for (const dx of [-0.35, 0.35]) box(M.trim, x + dx, y, front, 0.055, 0.60, 0.07);
  for (const dy of [-0.275, 0.275]) box(M.trim, x, y + dy, front, 0.75, 0.055, 0.07);
  box(M.trim, x, y, front + s * 0.018, 0.035, 0.43, 0.026);
  box(M.trim, x, y - 0.02, front + s * 0.018, 0.59, 0.032, 0.026);
  box(M.trim, x, y - 0.335, front + s * 0.025, 0.84, 0.075, 0.16);
}

function makeDoor(M, row, front) {
  const { x, z: entranceZ } = row.entrance;
  const doorZ = entranceZ - 0.49;
  const leafY = 0.80;
  // Open-front portal, with the threshold positioned just behind the catalog approach point.
  for (const side of [-1, 1]) {
    box(M.trim, x + side * 0.49, 0.82, doorZ, 0.075, 1.64, 0.11);
    box(M.door, x + side * 0.445, 0.82, doorZ + 0.018, 0.028, 1.46, 0.035);
  }
  box(M.trim, x, 1.625, doorZ, 1.05, 0.085, 0.12);
  box(M.door, x, leafY, doorZ + 0.047, 0.86, 1.40, 0.055);
  box(M.doorPanel, x, 0.83, doorZ + 0.079, 0.60, 0.88, 0.014);
  for (const yy of [0.36, 1.28]) box(M.doorTrim, x, yy, doorZ + 0.089, 0.66, 0.035, 0.014);
  box(M.doorTrim, x + 0.28, 0.82, doorZ + 0.103, 0.025, 0.22, 0.024);
  cylinder(M.brass, x + 0.30, 0.87, doorZ + 0.12, 0.035, 0.026, { axis: 'z', seg: 10, res: 4 });

  // Two shallow steps rise to the door; their front edge marks the approach point without exceeding the footprint.
  const stepFront = entranceZ - 0.075;
  box(M.step, x, 0.03, (entranceZ - 0.60 + stepFront) / 2, 1.28, 0.06, stepFront - (entranceZ - 0.60));
  box(M.step, x, 0.06, (front + 0.04 + entranceZ - 0.36) / 2, 1.42, 0.12, entranceZ - 0.36 - (front + 0.04));
  box(M.doorTrim, x, 0.125, entranceZ - 0.44, 1.04, 0.025, 0.19);

  // Preserve the original small, solid teal door canopy rather than adding a full-width facade awning.
  const canopyZ = entranceZ - 0.40;
  box(M.roof, x, 1.76, canopyZ, 1.42, 0.12, 0.50);
  box(M.roofEdge, x, 1.69, canopyZ + 0.205, 1.42, 0.035, 0.045);
  for (const side of [-1, 1]) {
    box(M.metal, x + side * 0.47, 1.62, doorZ - 0.005, 0.045, 0.20, 0.055);
    box(M.metal, x + side * 0.47, 1.73, doorZ + 0.12, 0.045, 0.055, 0.30);
  }

  const plateZ = doorZ + 0.12;
  box(M.signBoard, x, 1.98, plateZ, 0.62, 0.27, 0.055);
  atlasLabel(M.plateInk, x, 1.98, plateZ + 0.032, 0.56, 0.23, '+z', styles[row.short.endsWith('141-v1') ? 'ice' : row.short.endsWith('142-v1') ? 'water' : row.short.endsWith('143-v1') ? 'net' : 'shell'].sign,
    { columns: 1, rows: 4, width: 256, height: 128 });
  // Warm wall lamp beside the frame.
  box(M.dark, x + 0.63, 1.59, doorZ + 0.01, 0.17, 0.22, 0.10);
  roundedBox(M.lamp, x + 0.63, 1.57, doorZ + 0.075, 0.11, 0.15, 0.045, 0.018, { seg: 1, res: 5 });
  for (const dy of [-0.065, 0.065]) box(M.metal, x + 0.63, 1.57 + dy, doorZ + 0.103, 0.15, 0.018, 0.018);
}

function airConditioner(M, bodyHalf, back) {
  const x = bodyHalf - 0.52, z = back + 0.18;
  // Compact interior-wall AC: its back touches the wall; the grille faces the open room.
  box(M.metal, x, 1.43, z + 0.13, 0.68, 0.40, 0.27);
  box(M.trim, x, 1.66, z + 0.13, 0.72, 0.055, 0.31);
  cylinder(M.dark, x, 1.43, z + 0.285, 0.145, 0.022, { axis: 'z', seg: 12, res: 4 });
  cylinder(M.machine, x, 1.43, z + 0.30, 0.09, 0.018, { axis: 'z', seg: 10, res: 4 });
  for (let i = 0; i < 5; i++) box(M.trim, x + 0.24, 1.31 + i * 0.052, z + 0.29, 0.15, 0.018, 0.016);
  for (const side of [-1, 1]) box(M.metal, x + side * 0.24, 1.18, z + 0.12, 0.18, 0.035, 0.22);
  box(M.pipe, x + 0.36, 1.06, z + 0.10, 0.035, 0.22, 0.035);
}

function interiorLife(M, bodyHalf, front, back) {
  // Narrow service aisle, waste sorting, a waiting bench and a hardy potted plant.
  box(M.floorAccent, 0.08, 0.126, 0.45, Math.min(1.55, bodyHalf * 0.63), 0.012, 1.10);
  for (let i = 0; i < 3; i++) {
    const x = bodyHalf - 1.18 + i * 0.31;
    box(i === 1 ? M.blue : M.machine, x, 0.31, front - 0.44, 0.26, 0.50, 0.30);
    box(M.dark, x, 0.57, front - 0.44, 0.28, 0.045, 0.32);
    box(M.trim, x, 0.34, front - 0.602, 0.12, 0.12, 0.02);
    box(M.doorTrim, x, 0.18, front - 0.60, 0.18, 0.018, 0.014);
  }
  const bx = Math.max(-0.55, bodyHalf - 2.05), bz = front - 0.74;
  for (const side of [-1, 1]) {
    box(M.dark, bx + side * 0.40, 0.21, bz, 0.07, 0.40, 0.30);
    box(M.dark, bx + side * 0.40, 0.53, bz - 0.12, 0.045, 0.42, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, 0.42, bz - 0.10 + i * 0.10, 0.94, 0.055, 0.075);
  box(M.wood, bx, 0.62, bz - 0.13, 0.94, 0.065, 0.035);

  const px = bodyHalf - 0.55, pz = front - 0.55;
  cylinder(M.pot, px, 0.16, pz, 0.14, 0.28, { seg: 8, res: 4 });
  cylinder(M.doorTrim, px, 0.305, pz, 0.15, 0.035, { seg: 8, res: 4 });
  box(M.wood, px, 0.51, pz, 0.035, 0.40, 0.035);
  for (const [dx, dy, dz, rot] of [[-0.10, 0.58, 0.0, -22], [0.10, 0.66, 0.02, 28], [-0.08, 0.78, -0.02, 18], [0.09, 0.86, 0.0, -26]]) {
    const leaf = roundedBox(M.leaf, px + dx, dy, pz + dz, 0.19, 0.14, 0.08, 0.025, { seg: 1, res: 0.12 });
    transform(leaf, { rotZ: rot, about: [px + dx, dy, pz + dz] });
  }

  // Downpipes run along the two inside wall corners and finish at the floor drain.
  for (const side of [-1, 1]) {
    const x = side * (bodyHalf - 0.13), z = back + 0.38;
    cylinder(M.pipe, x, 1.44, z, 0.032, 2.72, { seg: 8, res: 4 });
    for (const y of [0.45, 1.48, 2.46]) box(M.metal, x, y, back + 0.205, 0.08, 0.035, 0.055);
    cylinder(M.pipe, x, 0.15, z + 0.14, 0.032, 0.28, { axis: 'z', seg: 8, res: 4 });
  }
  airConditioner(M, bodyHalf, back);
}

function cone(M, x, y, z, radius, height, material, segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    positions.push(x + Math.cos(a) * radius, y, z + Math.sin(a) * radius);
    positions.push(x, y + height, z);
    const n = [Math.cos(a), radius / height, Math.sin(a)], len = Math.hypot(...n);
    normals.push(n[0] / len, n[1] / len, n[2] / len, n[0] / len, n[1] / len, n[2] / len);
    uvs.push(i / segments, 0, i / segments, 1);
  }
  for (let i = 0; i < segments; i++) {
    const k = i * 2;
    indices.push(k, k + 2, k + 3, k, k + 3, k + 1);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [x - radius, y, z - radius], max: [x + radius, y + height, z + radius] } };
  const { allParts } = globalThis.__marineKit ?? {};
  if (allParts) allParts().push(part);
  else throw new Error('marine shape registration unavailable');
}

function icePlant(M, row, front) {
  const sx = -2.20, sz = 0.80;
  cylinder(M.ice, sx, 1.18, sz, 0.46, 1.76, { seg: 12, res: 0.16 });
  cylinder(M.trim, sx, 0.35, sz, 0.49, 0.09, { seg: 12, res: 0.08 });
  for (const y of [0.52, 1.27, 1.86]) cylinder(M.metal, sx, y, sz, 0.475, 0.045, { seg: 12, res: 0.06 });
  cone(M, sx, 2.06, sz, 0.48, 0.36, M.roof, 12);
  cylinder(M.metal, sx, 2.44, sz, 0.055, 0.09, { seg: 8, res: 0.04 });
  // Insulated ice chute and loading hopper, separate from the silo as in the source.
  box(M.machine, -1.20, 1.31, 1.23, 0.76, 0.48, 0.58);
  box(M.roofEdge, -1.20, 1.57, 1.23, 0.83, 0.055, 0.63);
  box(M.ice, -1.20, 1.84, 1.23, 0.65, 0.47, 0.52);
  box(M.trim, -1.20, 2.09, 1.23, 0.76, 0.045, 0.60);
  for (let i = 0; i < 4; i++) box(M.metal, -1.47 + i * 0.18, 1.85, 1.505, 0.025, 0.34, 0.025);
  box(M.doorTrim, -1.20, 0.30, 1.23, 0.38, 0.18, 0.04);
  // Clear ice blocks stacked in a shallow insulated crate.
  for (let i = 0; i < 4; i++) box(M.ice, -0.88 + (i % 2) * 0.20, 0.24 + Math.floor(i / 2) * 0.17, 1.70, 0.16, 0.14, 0.16);
  box(M.wood, -0.78, 0.10, 1.70, 0.56, 0.18, 0.54);
  for (const x of [-1.04, -0.52]) box(M.roofEdge, x, 0.20, 1.70, 0.035, 0.20, 0.56);
  cylinder(M.blue, -1.18, 0.60, 1.83, 0.17, 0.045, { axis: 'z', seg: 10, res: 4 });
}

function waterStation(M) {
  const x = -0.96, z = 1.54;
  box(M.machine, x, 0.86, z, 0.19, 1.48, 0.20);
  box(M.metal, x, 1.61, z, 0.30, 0.10, 0.28);
  // Three independent delivery runs on a service bracket; the bright pipes stay distinct and exposed.
  for (const y of [0.77, 1.09, 1.40]) {
    cylinder(M.trim, x + 0.56, y, z, 0.044, 1.12, { axis: 'x', seg: 8, res: 4 });
    for (const t of [0.08, 0.38, 0.72, 1.02]) cylinder(M.metal, x + t, y, z, 0.068, 0.028, { axis: 'x', seg: 8, res: 4 });
    box(M.machine, x + 1.12, y - 0.09, z, 0.12, 0.18, 0.10);
    cylinder(M.brass, x + 1.13, y + 0.015, z + 0.045, 0.045, 0.026, { axis: 'z', seg: 8, res: 4 });
  }
  for (const dx of [0.12, 0.94]) box(M.metal, x + dx, 1.08, z - 0.12, 0.055, 0.95, 0.045);
  box(M.dark, x + 0.44, 1.70, z + 0.05, 0.42, 0.38, 0.20);
  cylinder(M.white, x + 0.44, 1.72, z + 0.16, 0.11, 0.026, { axis: 'z', seg: 10, res: 4 });
  cylinder(M.brass, x + 0.44, 1.72, z + 0.18, 0.012, 0.035, { axis: 'z', seg: 8, res: 4 });
  box(M.machine, x + 0.56, 0.36, z + 0.28, 0.84, 0.58, 0.30);
  box(M.roofEdge, x + 0.56, 0.67, z + 0.28, 0.88, 0.06, 0.34);
  cylinder(M.dark, x + 0.56, 0.37, z + 0.45, 0.17, 0.028, { axis: 'z', seg: 10, res: 4 });
  for (let i = 0; i < 3; i++) box(M.trim, x + 0.56, 0.27 + i * 0.09, z + 0.472, 0.24, 0.025, 0.015);
  // Coiled hose and a short fill spout beside the manifold.
  cylinder(M.blue, 0.12, 0.75, 1.84, 0.23, 0.065, { axis: 'z', seg: 12, res: 4 });
  cylinder(M.dark, 0.12, 0.75, 1.88, 0.14, 0.025, { axis: 'z', seg: 10, res: 4 });
  for (const y of [0.54, 0.95]) cylinder(M.trim, 0.12, y, 1.86, 0.035, 0.40, { axis: 'y', seg: 8, res: 4 });
}

function netWorkshop(M) {
  const x = -1.34, z = 1.35;
  box(M.wood, x, 0.95, z, 1.70, 0.10, 0.12);
  box(M.wood, x, 1.54, z, 1.70, 0.10, 0.12);
  for (const dx of [-0.78, 0, 0.78]) box(M.metal, x + dx, 1.24, z, 0.055, 0.62, 0.08);
  // Open hanging net: fine rails and individual cords, not a solid panel over the cut-away.
  for (let i = 0; i < 9; i++) {
    const xx = x - 0.70 + i * 0.175;
    box(M.accent, xx, 1.24, z + 0.08, 0.018, 0.53, 0.018);
  }
  for (let i = 0; i < 6; i++) {
    const yy = 1.00 + i * 0.095;
    box(M.accent, x, yy, z + 0.09, 1.57, 0.018, 0.018);
  }
  // Floats and lead weights along the bottom edge of the net.
  for (let i = 0; i < 6; i++) {
    const xx = x - 0.68 + i * 0.27;
    cylinder(i % 2 ? M.cream : M.red, xx, 0.94, z + 0.11, 0.065, 0.12, { axis: 'x', seg: 8, res: 4 });
    cylinder(M.dark, xx, 0.87, z + 0.11, 0.035, 0.075, { seg: 8, res: 4 });
  }
  // Long patching table, rope spools and a sorting tray remain low in the room.
  box(M.wood, 0.26, 0.83, 1.00, 1.48, 0.12, 0.72);
  for (const dx of [-0.60, 0.60]) for (const dz of [-0.25, 0.25]) box(M.metal, 0.26 + dx, 0.43, 1.00 + dz, 0.055, 0.72, 0.055);
  for (let i = 0; i < 4; i++) {
    const xx = -0.22 + i * 0.30;
    cylinder(M.rope, xx, 1.01, 1.04, 0.10, 0.16, { seg: 8, res: 4 });
    cylinder(M.doorTrim, xx, 1.10, 1.04, 0.026, 0.035, { seg: 8, res: 4 });
  }
  box(M.machine, 0.24, 1.10, 0.67, 0.50, 0.37, 0.10);
  box(M.blue, 0.24, 1.12, 0.73, 0.37, 0.25, 0.018);
  for (let i = 0; i < 3; i++) cylinder(M.rope, 0.78 + i * 0.18, 0.24, 1.40, 0.075, 0.14, { seg: 8, res: 4 });
  box(M.wood, 0.96, 0.10, 1.40, 0.72, 0.16, 0.42);
}

function shellPlant(M, bodyHalf) {
  // Main wash trough, open top with visible water and oyster baskets.
  const x = -0.56, z = 1.27;
  box(M.machine, x, 0.43, z, 1.48, 0.70, 1.02);
  box(M.trim, x, 0.80, z, 1.56, 0.08, 1.10);
  box(M.water, x, 0.76, z, 1.33, 0.018, 0.88);
  for (const side of [-1, 1]) box(M.trim, x + side * 0.61, 0.54, z, 0.055, 0.42, 0.94);
  for (let i = 0; i < 4; i++) {
    const xx = x - 0.42 + i * 0.28;
    box(i % 2 ? M.cream : M.sand, xx, 0.83, z, 0.19, 0.12, 0.48);
    for (let j = 0; j < 2; j++) box(M.doorTrim, xx, 0.90, z - 0.12 + j * 0.23, 0.14, 0.025, 0.03);
  }
  // Return channel, raised filter drum and an exterior-facing handwheel motif inside the open room.
  box(M.pipe, 1.08, 0.55, 1.17, 0.58, 0.12, 0.14);
  box(M.machine, 1.47, 0.81, 1.17, 0.54, 0.55, 0.55);
  cylinder(M.dark, 1.47, 0.81, 1.47, 0.18, 0.035, { axis: 'z', seg: 10, res: 4 });
  cylinder(M.brass, 1.47, 0.81, 1.50, 0.11, 0.035, { axis: 'z', seg: 8, res: 4 });
  cylinder(M.metal, 1.47, 1.10, 1.17, 0.22, 0.08, { seg: 10, res: 4 });
  cylinder(M.trim, 1.47, 1.16, 1.17, 0.25, 0.035, { seg: 10, res: 4 });
  box(M.machine, 2.03, 0.70, 1.00, 0.40, 0.85, 0.42);
  box(M.roofEdge, 2.03, 1.14, 1.00, 0.44, 0.07, 0.46);
  for (let i = 0; i < 4; i++) box(M.metal, 1.88 + i * 0.10, 0.69, 1.22, 0.025, 0.48, 0.025);
  // A narrow return trough on the right side echoes the original small external tank without leaving the footprint.
  box(M.sand, bodyHalf - 0.54, 0.26, -0.05, 0.86, 0.46, 0.58);
  box(M.trim, bodyHalf - 0.54, 0.51, -0.05, 0.94, 0.06, 0.66);
  box(M.water, bodyHalf - 0.54, 0.53, -0.05, 0.72, 0.015, 0.44);
  box(M.machine, bodyHalf - 0.54, 0.68, 0.31, 0.50, 0.08, 0.18);
}

export async function makeMarine(row, kind) {
  const style = styles[kind];
  if (!style) throw new Error(`Unknown marine building kind: ${kind}`);
  const materials = [], M = {};
  const add = (key, color, extra = {}) => { M[key] = materials.push({ name: key, color: rgba(color), ...extra }) - 1; };
  add('wall', style.wall);
  add('inside plaster', [220, 191, 129]);
  add('floor', [175, 145, 94]);
  add('floor finish', [111, 150, 143]);
  add('roof slate', [75, 130, 141]);
  add('roof fascia', [51, 101, 112]);
  add('cream trim', [244, 222, 168]);
  add('dark door', style.door);
  add('door inset', style.machine.map((v) => Math.max(20, Math.round(v * 0.74))));
  add('door trim', [221, 175, 97]);
  add('machine enamel', style.machine);
  add('accent enamel', style.accent);
  add('metal', [125, 139, 139]);
  add('dark hardware', [52, 62, 65]);
  add('brass', [196, 143, 58]);
  add('glass', [100, 181, 184]);
  add('water', [59, 168, 179]);
  add('ice', [165, 220, 219]);
  add('blue parts', [56, 123, 159]);
  add('red parts', [178, 67, 47]);
  add('cream', [244, 228, 187]);
  add('sand', [222, 187, 119]);
  add('wood', [145, 96, 54]);
  add('rope', [197, 140, 74]);
  add('pipe', [56, 148, 151]);
  add('plant pot', [180, 107, 69]);
  add('leaf', [74, 150, 86]);
  add('warm lamp', [255, 211, 116]);
  add('sign backing', [47, 83, 77]);
  add('sign print', [1, 1, 1], { texture: 0 });
  add('plate print', [1, 1, 1], { texture: 1 });

  const front = row.entrance.z - 0.59;
  const back = -row.d / 2 + 0.225;
  const bodyW = row.w - 0.18, bodyHalf = bodyW / 2, bodyDepth = front - back, bodyZ = (front + back) / 2;
  const roofTop = row.h - 0.06;
  // Shallow industrial room: floor, continuous rear wall, two side returns, and no wall across the open front.
  box(M.floor, 0, 0.06, bodyZ, bodyW, 0.12, bodyDepth);
  box(M.wall, 0, 1.52, back + 0.09, bodyW, 2.80, 0.18);
  for (const side of [-1, 1]) box(M.wall, side * (bodyHalf - 0.09), 1.52, bodyZ, 0.18, 2.80, bodyDepth);
  // The distinctive teal flat roof remains a narrow rear strip, not a new full-depth roof.
  const roofFront = -0.233, roofBack = -row.d / 2;
  box(M.roof, 0, (row.h + roofTop - 0.16) / 2, (roofBack + roofFront) / 2, row.w, 0.16, roofFront - roofBack);
  for (const side of [-1, 1]) box(M.roofEdge, side * (row.w / 2 - 0.07), roofTop - 0.055, (roofBack + roofFront) / 2, 0.14, 0.13, roofFront - roofBack);
  box(M.roofEdge, 0, roofTop - 0.055, roofFront - 0.025, row.w, 0.13, 0.10);

  const winXs = [-Math.min(1.45, bodyHalf * 0.48), 0, Math.min(1.45, bodyHalf * 0.48)];
  for (const x of winXs) {
    windowUnit(M, x, 1.88, back - 0.012, '-z');
    windowUnit(M, x, 1.88, back + 0.192, '+z');
  }
  addSign(M, kind, back, row);
  makeDoor(M, row, front);
  interiorLife(M, bodyHalf, front, back);

  if (kind === 'ice') icePlant(M, row, front);
  if (kind === 'water') waterStation(M);
  if (kind === 'net') netWorkshop(M);
  if (kind === 'shell') shellPlant(M, bodyHalf);

  // Low interior ceiling light and a drain grate complete the open working room.
  box(M.dark, 0.40, 2.76, -0.78, 0.72, 0.06, 0.20);
  box(M.lamp, 0.40, 2.72, -0.78, 0.54, 0.025, 0.12);
  for (let i = 0; i < 4; i++) box(M.metal, 2.45 + i * 0.055, 0.135, front - 0.88, 0.018, 0.014, 0.42);

  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
