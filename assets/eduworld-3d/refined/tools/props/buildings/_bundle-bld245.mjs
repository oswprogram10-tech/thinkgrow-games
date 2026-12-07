import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { bundleTextures } from './_bundle-bld245-art.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];

const styles = {
  ice: { wall: [238, 228, 200], door: [24, 78, 82], machine: [49, 122, 132], accent: [76, 167, 174], sign: 0 },
  water: { wall: [238, 228, 200], door: [25, 67, 86], machine: [37, 113, 137], accent: [98, 180, 190], sign: 1 },
  net: { wall: [238, 228, 200], door: [85, 48, 37], machine: [151, 96, 52], accent: [52, 132, 150], sign: 2 },
  shell: { wall: [238, 228, 200], door: [22, 76, 70], machine: [37, 125, 126], accent: [83, 179, 169], sign: 3 },
};

function form(row, kind) {
  // The catalog envelope includes the side equipment, not just the masonry room.
  // These plans are measured from the source meshes; the entrance locates the room within that envelope.
  const w = kind === 'net' ? 8.8 : 6.4, x = row.entrance.x + w * 0.34;
  const back = -row.d / 2 + 0.225, front = row.entrance.z - 0.59;
  return { w, x, left: x - w / 2, right: x + w / 2, back, front, z: (back + front) / 2,
    depth: front - back, roofFront: kind === 'net' ? -0.223 : -0.233 };
}

function insideFace(part, material, normal) {
  const start = part.normals.findIndex((_, i) => i % 3 === 0 && normal.every((v, k) => part.normals[i + k] === v)) / 3;
  if (start < 0) throw Error('Interior wall face not found');
  const indices = part.indices.filter(i => i >= start && i < start + 4).map(i => i - start);
  part.indices = part.indices.filter(i => i < start || i >= start + 4);
  const positions = part.positions.slice(start * 3, (start + 4) * 3);
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions, normals: part.normals.slice(start * 3, (start + 4) * 3),
    uvs: part.uvs.slice(start * 2, (start + 4) * 2), indices, box: { min, max } });
}

function sideWalls(M, f, kind) {
  const wall = (x, start, end, low = 0.12, high = 2.92) => {
    if (end > start) insideFace(box(M.wall, x, (low + high) / 2, (start + end) / 2, 0.18, high - low, end - start),
      M.insidePlaster, [x < f.x ? 1 : -1, 0, 0]);
  };
  wall(f.right - 0.09, f.back, f.front);
  const x = f.left + 0.09;
  // The right-hand end in the rear view is the -x end. Keep the reviewed side bays open.
  if (kind === 'ice') wall(x, f.back, -0.86);
  if (kind === 'water') {
    wall(x, f.back, -0.59);
    wall(x, 1.04, f.front);
    wall(x, -0.59, 1.04, 2.04);
  }
  if (kind === 'net') {
    wall(x, f.back, -1.01);
    wall(x, 1.01, f.front);
    wall(x, -1.01, 1.01, 2.08);
  }
  if (kind === 'shell') wall(x, 1.20, f.front);
}

function sideRungs(M, f, kind) {
  if (kind !== 'water' && kind !== 'shell') return;
  const left = kind === 'water' ? f.left - 0.4208 : f.x + 0.9424;
  const right = left + 2.015, back = kind === 'water' ? -0.445 : -0.104, front = back + 1.395;
  const postX = kind === 'water' ? f.x - 2.3808 : f.x + 2.1824;
  box(M.machine, postX, 0.99, kind === 'water' ? 0.02 : 0.361, 0.186, 1.74, 0.186);
  for (const y of [0.6975, 1.1625, 1.6275]) {
    cylinder(M.trim, (left + right) / 2, y, back, 0.06975, right - left, { axis: 'x', seg: 8, res: 4 });
    cylinder(M.trim, right, y, (back + front) / 2, 0.06975, front - back, { axis: 'z', seg: 8, res: 4 });
    box(M.metal, postX, y, back + 0.08, 0.26, 0.055, 0.18);
  }
  for (const z of [back, front - 0.12]) box(M.metal, right, 0.99, z, 0.055, 1.74, 0.055);
}

function sideGlassDoor(M, row, f) {
  // A complete opaque mint pane, with its original broad proportions, remains visible from the side.
  const outside = -row.w / 2, x = outside + 0.044, z = 0.00125;
  box(M.glass, x, 1.054, z, 0.012, 1.74, 1.74);
  for (const zz of [z - 0.90, z + 0.90]) box(M.trim, outside + 0.012, 1.054, zz, 0.024, 1.86, 0.06);
  for (const yy of [0.154, 1.954]) box(M.trim, outside + 0.012, yy, z, 0.024, 0.06, 1.86);
  box(M.doorTrim, outside + 0.012, 0.96, z - 0.62, 0.024, 0.27, 0.035);
  for (const yy of [0.85, 1.07]) box(M.brass, outside + 0.032, yy, z - 0.62, 0.04, 0.035, 0.035);
  box(M.step, (outside + f.left + 0.12) / 2, 0.065, z, f.left + 0.12 - outside, 0.130, 1.96);
}

function atlasLabel(material, cx, cy, cz, w, h, facing, index, { columns, rows, width, height }) {
  const part = decal(material, cx, cy, cz, w, h, facing);
  const cellW = width / columns, cellH = height / rows, u = (index % columns) * cellW, v = Math.floor(index / columns) * cellH;
  part.uvs = [u / width, (v + cellH) / height, (u + cellW) / width, (v + cellH) / height,
    (u + cellW) / width, v / height, u / width, v / height];
  return part;
}

function addSign(M, kind) {
  // Hang the nameboard from the open edge of the original rear roof strip, in view from the cut-away front.
  const z = -0.16, y = 2.48;
  box(M.signBoard, 0, y, z, 2.92, 0.58, 0.09);
  for (const x of [-1.34, 1.34]) {
    box(M.metal, x, 2.845, -0.225, 0.045, 0.15, 0.10);
  }
  const sign = atlasLabel(M.signInk, 0, y, z + 0.051, 2.80, 0.50, '+z', styles[kind].sign,
    { columns: 1, rows: 4, width: 512, height: 256 });
  // Keep the label a few millimetres proud of its backing so the two faces cannot z-fight.
  transform(sign, { move: [0, 0, 0.006] });
}

function windowUnit(M, x, y, wallFace, facing) {
  const s = facing === '-z' ? -1 : 1;
  // Glass stays a single clean flat pane; the frame sits a few millimetres toward the viewer.
  box(M.glass, x, y, wallFace + s * 0.117, 0.70, 0.60, 0.016);
  for (const dx of [-0.3825, 0.3825]) box(M.trim, x + dx, y, wallFace + s * 0.08, 0.065, 0.73, 0.16);
  for (const dy of [-0.3325, 0.3325]) box(M.trim, x, y + dy, wallFace + s * 0.08, 0.83, 0.065, 0.16);
  box(M.trim, x, y, wallFace + s * 0.165, 0.035, 0.60, 0.024);
  box(M.trim, x, y - 0.0475, wallFace + s * 0.165, 0.70, 0.035, 0.024);
  box(M.trim, x, y - 0.370, wallFace + s * 0.1125, 0.92, 0.07, 0.225);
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
  for (const dx of [-0.23, 0.23]) box(M.metal, x + dx, 1.87, plateZ - 0.012, 0.025, 0.16, 0.04);
  box(M.signBoard, x, 1.98, plateZ, 0.62, 0.27, 0.055);
  atlasLabel(M.plateInk, x, 1.98, plateZ + 0.032, 0.56, 0.23, '+z', styles[row.short.endsWith('141-v1') ? 'ice' : row.short.endsWith('142-v1') ? 'water' : row.short.endsWith('143-v1') ? 'net' : 'shell'].sign,
    { columns: 2, rows: 2, width: 256, height: 128 });
  // Warm wall lamp beside the frame.
  box(M.dark, x + 0.55, 1.59, doorZ + 0.01, 0.19, 0.055, 0.07);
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
  for (const side of [-1, 1]) box(M.metal, x + side * 0.24, 1.215, z + 0.12, 0.18, 0.04, 0.27);
  box(M.pipe, x + 0.345, 1.15, z + 0.10, 0.035, 0.22, 0.035);
  // A low, broad extractor on the wall keeps ventilation below the catalog roof height.
  box(M.machine, x, 2.42, back + 0.24, 0.56, 0.28, 0.12);
  for (let i = 0; i < 4; i++) box(M.trim, x, 2.325 + i * 0.062, back + 0.311, 0.46, 0.025, 0.018);
}

function interiorLife(M, f) {
  const bodyHalf = f.right, { front, back } = f;
  // Narrow service aisle, waste sorting, a waiting bench and a hardy potted plant.
  box(M.floorAccent, 0.08, 0.126, 0.45, Math.min(1.55, bodyHalf * 0.63), 0.012, 1.10);
  for (let i = 0; i < 3; i++) {
    const x = bodyHalf - 1.18 + i * 0.31;
    box(i === 1 ? M.blue : M.machine, x, 0.37, front - 0.44, 0.26, 0.50, 0.30);
    box(M.dark, x, 0.63, front - 0.44, 0.28, 0.045, 0.32);
    box(M.trim, x, 0.40, front - 0.602, 0.12, 0.12, 0.02);
    box(M.doorTrim, x, 0.24, front - 0.60, 0.18, 0.018, 0.014);
  }
  const bx = Math.max(-0.55, bodyHalf - 2.05), bz = front - 0.24;
  for (const side of [-1, 1]) {
    box(M.dark, bx + side * 0.40, 0.32, bz, 0.07, 0.40, 0.30);
    box(M.dark, bx + side * 0.40, 0.64, bz - 0.12, 0.045, 0.42, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, 0.53, bz - 0.10 + i * 0.10, 0.94, 0.055, 0.075);
  box(M.wood, bx, 0.73, bz - 0.13, 0.94, 0.065, 0.035);

  const px = bodyHalf - 0.55, pz = front - 0.95;
  cylinder(M.pot, px, 0.26, pz, 0.14, 0.28, { seg: 8, res: 4 });
  cylinder(M.doorTrim, px, 0.405, pz, 0.15, 0.035, { seg: 8, res: 4 });
  box(M.wood, px, 0.70, pz, 0.035, 0.65, 0.035);
  for (const [dx, dy, dz, rot] of [[-0.10, 0.58, 0.0, -22], [0.10, 0.66, 0.02, 28], [-0.08, 0.78, -0.02, 18], [0.09, 0.86, 0.0, -26]]) {
    const leaf = roundedBox(M.leaf, px + dx, dy + 0.10, pz + dz, 0.19, 0.14, 0.08, 0.025, { seg: 1, res: 0.12 });
    transform(leaf, { rotZ: rot, about: [px + dx, dy + 0.10, pz + dz] });
  }

  // Downpipes run along the two inside wall corners and finish at the floor drain.
  for (const x of [f.left + 0.13, f.right - 0.13]) {
    const z = back + 0.215;
    cylinder(M.pipe, x, 1.44, z, 0.032, 2.64, { seg: 8, res: 4 });
    for (const y of [0.45, 1.48, 2.46]) box(M.metal, x, y, back + 0.205, 0.08, 0.035, 0.10);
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
    indices.push(k, k + 3, k + 2, k, k + 1, k + 3);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [x - radius, y, z - radius], max: [x + radius, y + height, z + radius] } };
  allParts().push(part);
}

function icePlant(M, f) {
  const sx = f.x - 2.3808, sz = 0.02;
  cylinder(M.floor, sx, 0.093, sz, 0.8215, 0.186, { seg: 12, res: 4 });
  cylinder(M.cream, sx, 1.271, sz, 0.6975, 2.17, { seg: 12, res: 0.30 });
  for (const y of [0.6975, 1.705]) cylinder(M.roof, sx, y, sz, 0.7254, 0.062, { seg: 12, res: 4 });
  cone(M, sx, 2.356, sz, 0.6975, 0.651, M.roof, 12);
  // The low, wide roller machine remains separate from the original full-height silo.
  const mx = f.x - 1.1408;
  for (const dx of [-0.558, 0.558]) box(M.machine, mx + dx, 0.568, sz, 0.1395, 0.896, 0.992);
  box(M.machine, mx, 1.10, sz, 1.395, 0.186, 0.992);
  box(M.roofEdge, mx, 1.1935, sz, 1.395, 0.062, 0.961);
  for (let i = 0; i < 6; i++) box(M.trim, mx - 0.57735 + i * 0.19995, 1.23225, sz, 0.155, 0.0465, 0.93);
  box(M.wood, mx, 0.39125, sz, 0.465, 0.5425, 0.5425);
  box(M.machine, mx + 0.32, 0.64, sz + 0.47, 0.30, 0.35, 0.22);
  // Clear ice blocks stacked in a shallow insulated crate.
  for (let i = 0; i < 4; i++) box(M.ice, -0.88 + (i % 2) * 0.20, 0.37 + Math.floor(i / 2) * 0.14, 1.70, 0.16, 0.14, 0.16);
  box(M.wood, -0.78, 0.21, 1.70, 0.56, 0.18, 0.54);
  for (const x of [-1.04, -0.52]) box(M.roofEdge, x, 0.31, 1.70, 0.035, 0.20, 0.56);
  cylinder(M.blue, mx + 0.32, 0.64, sz + 0.595, 0.13, 0.03, { axis: 'z', seg: 10, res: 4 });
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
  box(M.metal, x + 0.22, 1.58, z - 0.04, 0.60, 0.06, 0.12);
  box(M.dark, x + 0.44, 1.70, z + 0.05, 0.42, 0.38, 0.20);
  cylinder(M.white, x + 0.44, 1.72, z + 0.16, 0.11, 0.026, { axis: 'z', seg: 10, res: 4 });
  cylinder(M.brass, x + 0.44, 1.72, z + 0.18, 0.012, 0.035, { axis: 'z', seg: 8, res: 4 });
  box(M.machine, x + 0.56, 0.41, z + 0.28, 0.84, 0.58, 0.30);
  box(M.roofEdge, x + 0.56, 0.72, z + 0.28, 0.88, 0.06, 0.34);
  cylinder(M.dark, x + 0.56, 0.42, z + 0.45, 0.17, 0.028, { axis: 'z', seg: 10, res: 4 });
  for (let i = 0; i < 3; i++) box(M.trim, x + 0.56, 0.32 + i * 0.09, z + 0.472, 0.24, 0.025, 0.015);
  // Coiled hose and a short fill spout beside the manifold.
  cylinder(M.blue, 0.12, 0.75, 1.84, 0.23, 0.065, { axis: 'z', seg: 12, res: 4 });
  cylinder(M.dark, 0.12, 0.75, 1.88, 0.14, 0.025, { axis: 'z', seg: 10, res: 4 });
  for (const y of [0.54, 0.95]) cylinder(M.trim, 0.12, y, 1.86, 0.035, 0.40, { axis: 'y', seg: 8, res: 4 });
}

function netWorkshop(M, f) {
  // Original computer-controlled repair bench, in the glazed end bay.
  const deskX = f.x - 3.2736, deskZ = 0.00125;
  box(M.roof, deskX, 0.062, deskZ, 2.325, 0.124, 1.86);
  box(M.insidePlaster, deskX, 1.054, deskZ - 0.93, 2.325, 1.86, 0.124);
  box(M.trim, deskX, 1.18575, deskZ, 1.395, 0.1395, 1.054);
  for (const dx of [-0.558, 0.558]) box(M.machine, deskX + dx, 0.62, deskZ, 0.1085, 1.00, 0.837);
  box(M.machine, deskX, 1.61975, deskZ - 0.279, 1.1625, 0.6975, 0.124);
  box(M.glass, deskX, 1.581, deskZ - 0.204, 0.93, 0.465, 0.018);
  box(M.dark, deskX, 1.269, deskZ - 0.279, 0.10, 0.04, 0.10);
  box(M.doorTrim, deskX, 1.273, deskZ + 0.20, 0.62, 0.035, 0.17);
  const x = -1.34, z = 1.35;
  box(M.wood, x, 0.95, z, 1.70, 0.10, 0.12);
  box(M.wood, x, 1.54, z, 1.70, 0.10, 0.12);
  for (const dx of [-0.78, 0.78]) {
    box(M.metal, x + dx, 0.855, z, 0.055, 1.47, 0.08);
    box(M.metal, x + dx, 0.145, z, 0.24, 0.05, 0.36);
  }
  for (const dx of [-0.78, 0, 0.78]) box(M.metal, x + dx, 1.24, z, 0.055, 0.62, 0.08);
  // Open hanging net: fine rails and individual cords, not a solid panel over the cut-away.
  for (let i = 0; i < 9; i++) {
    const xx = x - 0.70 + i * 0.175;
    box(M.accent, xx, 1.24, z + 0.065, 0.018, 0.53, 0.018);
  }
  for (let i = 0; i < 6; i++) {
    const yy = 1.00 + i * 0.095;
    box(M.accent, x, yy, z + 0.075, 1.57, 0.018, 0.018);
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
    cylinder(M.rope, xx, 0.97, 1.04, 0.10, 0.16, { seg: 8, res: 4 });
    cylinder(M.doorTrim, xx, 1.0675, 1.04, 0.026, 0.035, { seg: 8, res: 4 });
  }
  box(M.machine, 0.24, 1.075, 0.67, 0.50, 0.37, 0.10);
  box(M.blue, 0.24, 1.095, 0.73, 0.37, 0.25, 0.018);
  for (let i = 0; i < 3; i++) cylinder(M.rope, 0.78 + i * 0.18, 0.35, 1.40, 0.075, 0.14, { seg: 8, res: 4 });
  box(M.wood, 0.96, 0.20, 1.40, 0.72, 0.16, 0.42);
}

function shellPlant(M, f) {
  // Main wash trough, open top with visible water and oyster baskets.
  const x = f.x - 2.3808, z = 0.02;
  box(M.floor, x, 0.1085, z, 2.914, 0.217, 2.294);
  box(M.water, x, 0.279, z, 2.635, 0.018, 2.015);
  for (const side of [-1, 1]) {
    box(M.trim, x + side * 1.3175, 0.48825, z, 0.186, 0.5425, 2.015);
    box(M.trim, x, 0.48825, z + side * 1.0075, 2.635, 0.5425, 0.186);
  }
  for (const side of [-1, 1]) box(M.machine, x + side * 1.22, 0.56, z, 0.055, 0.79, 0.07);
  box(M.roof, x, 0.9145, z, 2.79, 0.124, 0.2635);
  for (let i = 0; i < 4; i++) {
    const xx = x - 0.84 + i * 0.56;
    box(M.machine, xx, 0.36, z + 0.40, 0.43, 0.16, 0.55);
    for (let j = 0; j < 3; j++) box(i % 2 ? M.cream : M.sand, xx - 0.12 + j * 0.12, 0.46, z + 0.40, 0.08, 0.055, 0.30);
  }
  // Return channel, raised filter drum and an exterior-facing handwheel motif inside the open room.
  box(M.pipe, 1.08, 0.55, 1.17, 0.58, 0.12, 0.14);
  for (const dx of [-0.20, 0.20]) for (const dz of [-0.20, 0.20]) box(M.metal, 1.47 + dx, 0.3275, 1.17 + dz, 0.055, 0.415, 0.055);
  box(M.machine, 1.47, 0.81, 1.17, 0.54, 0.55, 0.55);
  cylinder(M.dark, 1.47, 0.81, 1.47, 0.18, 0.035, { axis: 'z', seg: 10, res: 4 });
  cylinder(M.brass, 1.47, 0.81, 1.50, 0.11, 0.035, { axis: 'z', seg: 8, res: 4 });
  cylinder(M.metal, 1.47, 1.10, 1.17, 0.22, 0.08, { seg: 10, res: 4 });
  cylinder(M.trim, 1.47, 1.1575, 1.17, 0.25, 0.035, { seg: 10, res: 4 });
  for (const dx of [-0.12, 0.12]) for (const dz of [-0.14, 0.14]) box(M.metal, 2.03 + dx, 0.1975, 1.00 + dz, 0.055, 0.155, 0.055);
  box(M.machine, 2.03, 0.70, 1.00, 0.40, 0.85, 0.42);
  box(M.roofEdge, 2.03, 1.14, 1.00, 0.44, 0.07, 0.46);
  for (let i = 0; i < 4; i++) box(M.metal, 1.88 + i * 0.10, 0.69, 1.22, 0.025, 0.48, 0.025);
}

export async function makeMarine(row, kind) {
  const style = styles[kind];
  if (!style) throw new Error(`Unknown marine building kind: ${kind}`);
  const materials = [], M = {};
  const add = (key, color, extra = {}) => { M[key] = materials.push({ name: key, color: rgba(color), ...extra }) - 1; };
  add('wall', style.wall);
  add('insidePlaster', [244, 232, 208]);
  add('floor', [188, 177, 149]);
  add('floorAccent', [111, 150, 143]);
  add('roof', [43, 88, 98]);
  add('roofEdge', [31, 66, 75]);
  add('trim', [246, 238, 216]);
  add('door', style.door);
  add('doorPanel', style.machine.map((v) => Math.max(20, Math.round(v * 0.74))));
  add('doorTrim', [221, 175, 97]);
  add('machine', style.machine);
  add('accent', style.accent);
  add('metal', [125, 139, 139]);
  add('dark', [52, 62, 65]);
  add('brass', [196, 143, 58]);
  add('glass', [88, 159, 142]);
  add('water', [59, 168, 179]);
  add('ice', [165, 220, 219]);
  add('blue', [56, 123, 159]);
  add('red', [178, 67, 47]);
  add('cream', [244, 228, 187]);
  add('white', [247, 242, 219]);
  add('sand', [222, 187, 119]);
  add('wood', [145, 96, 54]);
  add('rope', [197, 140, 74]);
  add('pipe', [56, 148, 151]);
  add('pot', [180, 107, 69]);
  add('leaf', [74, 150, 86]);
  add('lamp', [255, 211, 116]);
  add('signBoard', [224, 185, 101]);
  add('signInk', [255, 255, 255], { texture: 0 });
  add('plateInk', [255, 255, 255], { texture: 1 });
  add('step', [193, 180, 150]);

  const f = form(row, kind), { front, back } = f;
  // The facade and reviewed side cut-aways remain open; the original 18 cm masonry thickness is retained.
  box(M.floor, f.x, 0.06, f.z, f.w, 0.12, f.depth);
  // Assign the existing wall's inner face a warmer plaster material, without adding an overlay.
  insideFace(box(M.wall, f.x, 1.52, back + 0.09, f.w, 2.80, 0.18), M.insidePlaster, [0, 0, 1]);
  sideWalls(M, f, kind);
  // The distinctive teal flat roof remains a narrow rear strip, not a new full-depth roof.
  const roofFront = f.roofFront, roofBack = back, roofW = f.w + 0.18;
  box(M.roof, f.x, row.h - 0.08, (roofBack + roofFront) / 2, roofW, 0.16, roofFront - roofBack);
  for (const side of [-1, 1]) box(M.roofEdge, f.x + side * (roofW / 2 - 0.035), row.h - 0.07, (roofBack + roofFront) / 2, 0.07, 0.14, roofFront - roofBack);
  box(M.roofEdge, f.x, row.h - 0.07, roofFront - 0.025, roofW, 0.14, 0.05);

  const winXs = [-0.23, 0, 0.23].map(k => f.x + k * f.w);
  for (const x of winXs) {
    windowUnit(M, x, 1.905, back, '-z');
    windowUnit(M, x, 1.905, back + 0.18, '+z');
  }
  addSign(M, kind);
  makeDoor(M, row, front);
  interiorLife(M, f);

  if (kind === 'ice') icePlant(M, f);
  if (kind === 'water') waterStation(M);
  if (kind === 'net') netWorkshop(M, f);
  if (kind === 'net') sideGlassDoor(M, row, f);
  if (kind === 'shell') shellPlant(M, f);
  sideRungs(M, f, kind);

  // Low interior ceiling light and a drain grate complete the open working room.
  for (const x of [0.15, 0.65]) box(M.metal, x, 2.86, -0.78, 0.025, 0.15, 0.025);
  box(M.dark, 0.40, 2.76, -0.78, 0.72, 0.06, 0.20);
  box(M.lamp, 0.40, 2.72, -0.78, 0.54, 0.025, 0.12);
  for (let i = 0; i < 4; i++) box(M.metal, 2.45 + i * 0.055, 0.127, front - 0.88, 0.018, 0.014, 0.42);

  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
