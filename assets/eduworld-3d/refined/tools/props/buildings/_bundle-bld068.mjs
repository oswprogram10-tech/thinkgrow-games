// Two repair-shop types, each sharing source-preserving A/B construction.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld068-source.mjs';
import { textures as sharedTextures, CELLS } from './_bundle-bld068-art.mjs';

const color = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const near = (a, b) => Math.abs(a - b) < 0.002;
const dimensions = p => p.box.max.map((v, k) => v - p.box.min[k]);
const center = p => p.box.max.map((v, k) => (v + p.box.min[k]) / 2);
const cheap = { seg: 1, res: 10 };

function atlas(mat, x, y, z, w, h, facing, rect) {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, sw, sh] = rect;
  part.uvs = [u / 256, (v + sh) / 256, (u + sw) / 256, (v + sh) / 256,
    (u + sw) / 256, v / 256, u / 256, v / 256];
  return part;
}

function plant(M, x, floor, z, scale = 1, flowers = false) {
  const r = 0.13 * scale, h = 0.23 * scale;
  cylinder(M.clay, x, floor + h / 2, z, r, h, { seg: 8, res: 10 });
  cylinder(M.ivory, x, floor + h - 0.025 * scale, z, r + 0.012 * scale, 0.045 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, floor + h + 0.002, z, r * 0.84, 0.014, { seg: 8, res: 10 });
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * 0.065 * scale, py = floor + h + (0.11 + (i % 2) * 0.07) * scale;
    box(M.leaf, px, py - 0.05 * scale, z, 0.022 * scale, 0.17 * scale, 0.022 * scale);
    const leaf = roundedBox(M.leaf, px, py, z, 0.10 * scale, 0.16 * scale, 0.085 * scale, 0.035 * scale, cheap);
    transform(leaf, { rotZ: (i - 1) * -28, about: [px, py - 0.07 * scale, z] });
    if (flowers) roundedBox(M.butter, px, py + 0.08 * scale, z + 0.015, 0.075 * scale, 0.07 * scale, 0.07 * scale, 0.025 * scale, cheap);
  }
}

function bench(M, x, z, floor = 0) {
  for (const sx of [-0.44, 0.44]) {
    box(M.dark, x + sx, floor + 0.18, z, 0.045, 0.36, 0.23);
    box(M.dark, x + sx, floor + 0.43, z - 0.10, 0.045, 0.43, 0.035);
  }
  for (const dz of [-0.075, 0.035]) box(M.wood, x, floor + 0.365, z + dz, 1.05, 0.055, 0.095);
  for (const y of [0.50, 0.61]) roundedBox(M.wood, x, floor + y, z - 0.105, 1.05, 0.085, 0.04, 0.012, cheap);
}

function acUnit(M, wall, B) {
  const x = wall.box.max[0] - 1.05, z = wall.box.min[2], y = B ? 2.65 : 1.78;
  roundedBox(M.ivory, x, y, z - 0.115, 0.78, 0.49, 0.19, 0.025, cheap);
  cylinder(M.dark, x - 0.12, y, z - 0.218, 0.169, 0.018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - 0.12, y, z - 0.230, 0.128, 0.012, { axis: 'z', seg: 12, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.ivory, x - 0.12, y + i * 0.052, z - 0.24, 0.30, 0.018, 0.014);
  for (let i = 0; i < 4; i++) box(M.steel, x + 0.235, y - 0.11 + i * 0.065, z - 0.216, 0.11, 0.015, 0.018);
  for (const sx of [-0.27, 0.27]) {
    box(M.steel, x + sx, y - 0.28, z - 0.11, 0.045, 0.07, 0.23);
    box(M.steel, x + sx, y - 0.20, z - 0.018, 0.045, 0.22, 0.028);
  }
  box(M.ivory, x + 0.46, y - 0.30, z - 0.045, 0.035, 0.68, 0.06);
  box(M.ivory, x + 0.405, y - 0.03, z - 0.045, 0.10, 0.035, 0.06);
}

function utilities(M, wall, B, phone, row) {
  const [lo, hi] = [wall.box.min, wall.box.max], top = B ? 4.24 : 2.63;
  for (const x of [lo[0] + 0.12, hi[0] - 0.12]) {
    cylinder(M.trim, x, (top + 0.16) / 2, lo[2] - 0.052, 0.032, top - 0.16, { seg: 8, res: 10 });
    for (const y of [0.45, 1.55, ...(B ? [2.75, 3.8] : [])]) box(M.steel, x, y, lo[2] - 0.043, 0.085, 0.04, 0.075);
    cylinder(M.trim, x, 0.16, lo[2] - 0.10, 0.032, 0.10, { axis: 'z', seg: 8, res: 10 });
    box(M.trim, x, top - 0.03, lo[2] - 0.02, 0.065, 0.075, 0.12);
  }
  acUnit(M, wall, B);
  const ex = (lo[0] + hi[0]) / 2 + 0.05;
  roundedBox(M.steel, ex, 0.95, lo[2] - 0.045, 0.36, 0.45, 0.07, 0.018, cheap);
  box(M.dark, ex + 0.105, 0.95, lo[2] - 0.086, 0.018, 0.10, 0.014);
  box(M.steel, ex, 1.30, lo[2] - 0.025, 0.027, 0.30, 0.04);
  for (let i = 0; i < 3; i++) box(M.dark, ex, 1.06 - i * 0.055, lo[2] - 0.084, 0.23, 0.012, 0.008);
  // Bins stand on the ground behind the plinth, clear of the service doorway.
  const bx = hi[0] - 1.15, bz = lo[2] - 0.17;
  for (let i = 0; i < 2; i++) {
    roundedBox(i ? M.sage : M.accent, bx + i * 0.42, 0.27, bz, 0.32, 0.54, 0.14, 0.025, cheap);
    box(M.dark, bx + i * 0.42, 0.55, bz, 0.34, 0.055, 0.15);
    atlas(M.labels, bx + i * 0.42, 0.36, bz - 0.074, 0.24, 0.12, '-z', CELLS.recycle);
  }
  if (B) {
    const x = hi[0] - 1.02, z = (lo[2] + hi[2]) / 2;
    for (const sx of [-0.22, 0.22]) box(M.steel, x + sx, 4.31, z, 0.065, 0.10, 0.44);
    cylinder(M.steel, x, 4.68, z, 0.36, 0.64, { seg: 12, res: 10 });
    for (const y of [4.43, 4.90]) cylinder(M.trim, x, y, z, 0.371, 0.035, { seg: 12, res: 10 });
    cylinder(M.trim, x, 5.015, z, 0.375, 0.045, { seg: 12, res: 10 });
    cylinder(M.steel, x + 0.39, 4.53, z, 0.034, 0.49, { seg: 8, res: 10 });
    cylinder(M.steel, x + 0.28, 4.78, z, 0.034, 0.25, { axis: 'x', seg: 8, res: 10 });
    const room = allParts().find(p => p.sourceMaterial === 0
      && near(p.color[0], 0.863158) && p.box.min[1] > 4.2);
    const rc = center(room), rz = room.box.max[2];
    box(M.ivory, rc[0], 4.61, rz + 0.025, 0.74, 0.34, 0.05);
    box(M.dark, rc[0], 4.61, rz + 0.055, 0.65, 0.26, 0.018);
    for (let i = 0; i < 5; i++) box(M.door, rc[0], 4.51 + i * 0.048, rz + 0.07, 0.64, 0.025, 0.025);
    const roofFront = hi[2] + 0.25;
    atlas(M.labels, hi[0] - 0.70, 4.27, roofFront + 0.004, 0.49, 0.19, '+z', CELLS.workshop);
  } else {
    const x = hi[0] * 0.69, z = -0.64;
    cylinder(M.steel, x, 3.13, z, 0.115, 0.24, { seg: 8, res: 10 });
    cylinder(M.trim, x, 3.265, z, 0.15, 0.035, { seg: 8, res: 10 });
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), phone = row.short.includes('-06-');
  const source = originalParts(row.short), materials = [], M = {};
  const solid = (key, c, k) => M[key] = materials.push({ name: key, color: color(c, k) }) - 1;
  const textured = (key, index, tint) => M[key] = materials.push({ name: key, texture: index, ...(tint ? { color: color(tint) } : {}) }) - 1;
  solid('wall', phone ? P.butter : P.peach);
  solid('upper', phone ? P.peach : P.sky);
  solid('ivory', P.ivory); solid('trim', P.navy, 0.70);
  solid('accent', B ? (phone ? P.clay : P.peach) : (phone ? P.teal : P.sky));
  solid('door', phone ? P.teal : P.navy); solid('brass', P.brass, 0.85);
  solid('dark', P.charcoal, 0.65); solid('steel', P.steel, 0.63);
  solid('clay', P.clay); solid('soil', P.charcoal, 0.35);
  solid('leaf', P.teal, 0.72); solid('sage', P.sage); solid('butter', P.butter);
  textured('brick', 0); textured('roof', 1); textured('wood', 2);
  textured('labels', 3); textured('display', 4);
  const glassSource = source.find(p => p.sourceMaterial === 2 && near(p.color[0], 0.346704));
  M.glass = materials.push({ name: 'original clean seafoam glass', color: glassSource.color,
    ...(glassSource.alpha ? { alpha: glassSource.alpha } : {}) }) - 1;

  const wall = source.find(p => p.sourceMaterial === 0 && dimensions(p)[1] > 2 && near(p.color[0], 0.863158));
  const sign = source.find(p => p.sourceMaterial === 1 && near(p.color[0], 0.138432) && p.box.min[1] > 2);
  const canopies = source.filter(p => p.sourceMaterial === 1 && (near(p.color[0], 0.283149) || near(p.color[0], 0.485150)));
  const crate = source.find(p => near(p.color[0], 0.313989));
  if (!wall || !sign || !canopies.length || !crate) throw Error('Unrecognized repair-shop source');
  const front = wall.box.max[2], doorX = row.entrance.x, doorZ = row.entrance.z;
  const frontDoor = source.find(p => p.sourceMaterial === 1 && near(p.color[0], 0.138432)
    && near(center(p)[0], doorX) && p.box.min[1] < 0.2 && p.box.min[2] > front);
  const doorMove = doorZ - frontDoor.box.max[2];
  const isStep = p => p.sourceMaterial === 0 && near(p.color[0], 0.577580)
    && dimensions(p)[0] < 1 && p.box.max[1] < 0.15 && p.box.min[2] > front;
  const isFrontDoor = p => p.box.min[2] > front && p.box.max[1] <= 1.71
    && p.box.min[0] >= doorX - 0.45 && p.box.max[0] <= doorX + 0.45;
  for (const part of source) {
    const [w, h, d] = dimensions(part), [x, y, z] = center(part), red = part.color[0];
    // Replace the disconnected X placeholders with attached, named signs.
    if (part.sourceMaterial === 2 && d < 0.001) continue;
    if (isStep(part)) continue;
    if (part.sourceMaterial === 2) part.material = M.glass;
    else if (near(red, 0.122139) || near(red, 0.117864)) part.material = M.roof;
    else if (part === sign) part.material = M.door;
    else if (canopies.includes(part)) part.material = M.accent;
    else if (near(red, 0.314)) part.material = M.wood;
    else if (near(red, 0.138432)) part.material = M.door;
    else if (near(red, 0.617207)) part.material = M.wood;
    else if (near(red, 0.658375)) part.material = M.brass;
    else if (near(red, 0.577580)) part.material = M.steel;
    else if (near(red, 0.863158)) part.material = part === wall ? M.wall : M.ivory;
    else part.material = M.ivory;
    if (isFrontDoor(part)) transform(part, { move: [0, 0, doorMove] });
    allParts().push(part);
  }

  // Thin brick skirting follows the original walls, including their small plinth.
  const [lo, hi] = [wall.box.min, wall.box.max], bw = hi[0] - lo[0], bd = hi[2] - lo[2];
  for (const [x0, x1] of [[lo[0], doorX - 0.47], [doorX + 0.47, hi[0]]])
    box(M.brick, (x0 + x1) / 2, 0.34, front + 0.012, x1 - x0, 0.32, 0.022, { uv: 1.45 });
  for (const x of [lo[0] - 0.011, hi[0] + 0.011]) box(M.brick, x, 0.34, (lo[2] + hi[2]) / 2, 0.022, 0.32, bd, { uv: 1.45 });
  box(M.brick, (lo[0] + hi[0]) / 2, 0.34, lo[2] - 0.011, bw, 0.32, 0.022, { uv: 1.45 });
  if (B) {
    const y = (2.30 + 4.13) / 2, h = 4.13 - 2.30;
    for (const z of [lo[2] - 0.004, front + 0.004]) box(M.upper, (lo[0] + hi[0]) / 2, y, z, bw, h, 0.006);
    for (const x of [lo[0] - 0.004, hi[0] + 0.004]) box(M.upper, x, y, (lo[2] + hi[2]) / 2, 0.006, h, bd);
    for (const x of [lo[0] + 0.07, hi[0] - 0.07]) box(M.ivory, x, 3.20, front + 0.018, 0.08, 1.81, 0.027);
    box(M.ivory, (lo[0] + hi[0]) / 2, 4.06, front + 0.016, bw, 0.07, 0.025);
  }

  // The entrance coordinates lie ahead of the old wall: an attached, narrow
  // glazed vestibule puts the original door exactly on the catalog entrance.
  const depth = doorZ - front - 0.055;
  box(M.steel, doorX, 0.09, front + depth / 2, 0.88, 0.18, depth + 0.11);
  for (const sx of [-1, 1]) {
    const x = doorX + sx * 0.40;
    box(M.ivory, x, 0.92, front + depth / 2, 0.08, 1.48, depth);
    box(M.glass, x + sx * 0.043, 0.98, front + depth / 2, 0.008, 1.10, Math.max(0.12, depth - 0.11));
    for (const y of [0.40, 1.55]) box(M.door, x + sx * 0.044, y, front + depth / 2, 0.018, 0.035, depth);
  }
  box(M.ivory, doorX, 1.685, front + depth / 2, 0.88, 0.07, depth);
  const stepFront = B ? Math.min(row.d / 2 - 0.018, doorZ + 0.20) : row.d / 2;
  box(M.steel, doorX, 0.035, (doorZ - 0.10 + stepFront) / 2, 0.94, 0.07, stepFront - doorZ + 0.10);
  box(M.ivory, doorX, 0.105, doorZ + 0.018, 0.90, 0.07, 0.18);
  box(M.brass, doorX + 0.09, 0.94, doorZ + 0.055, 0.30, 0.025, 0.025);
  for (const x of [doorX - 0.05, doorX + 0.23]) box(M.brass, x, 0.94, doorZ + 0.033, 0.018, 0.025, 0.05);
  atlas(M.labels, doorX, 1.34, doorZ + 0.006, 0.28, 0.14, '+z', CELLS.open);
  box(M.ivory, doorX + 0.45, 1.45, doorZ - 0.038, 0.24, 0.14, 0.10);
  atlas(M.labels, doorX + 0.45, 1.45, doorZ + 0.016, 0.21, 0.105, '+z', phone ? CELLS.phoneNumber : CELLS.applianceNumber);
  box(M.dark, doorX - 0.40, 1.48, doorZ - 0.02, 0.13, 0.23, 0.09);
  roundedBox(M.butter, doorX - 0.40, 1.48, doorZ + 0.035, 0.10, 0.16, 0.045, 0.015, cheap);

  // Main sign remains in the original location and is braced back to the wall.
  const sc = center(sign), sd = dimensions(sign);
  atlas(M.labels, sc[0], sc[1], sign.box.max[2] + 0.004, sd[0] - 0.07, sd[1] - 0.07, '+z', phone ? CELLS.phone : CELLS.appliance);
  for (const sx of [-0.62, 0.62]) box(M.door, sc[0] + sx, sc[1] - 0.04,
    (front + sign.box.min[2]) / 2, 0.055, 0.10, sign.box.min[2] - front + 0.02);
  for (const canopy of canopies) {
    const [cw, ch, cd] = dimensions(canopy), [cx, cy, cz] = center(canopy);
    if (cw > 1) {
      const stripe = cw / 16;
      for (let i = 0; i < 8; i++) {
        decal(M.ivory, cx - cw / 2 + stripe * (i * 2 + 0.5), canopy.box.max[1] + 0.003, cz, stripe, cd - 0.018, 'up');
        if (canopy.box.max[2] + 0.003 < row.d / 2)
          decal(M.ivory, cx - cw / 2 + stripe * (i * 2 + 0.5), cy, canopy.box.max[2] + 0.003, stripe, ch - 0.018, '+z');
      }
    }
  }

  const panes = source.filter(p => p.sourceMaterial === 2 && dimensions(p)[2] > 0.001);
  let displayIndex = 0;
  for (const pane of panes) {
    const [pw, ph, pd] = dimensions(pane), [x, y, z] = center(pane), frontPane = pw > pd;
    if (frontPane && y < 2) {
      const index = (phone ? 0 : 2) + displayIndex++ % 2;
      atlas(M.display, x, 0.84, pane.box.max[2] + 0.004, pw - 0.065, 0.41, '+z',
        [(index % 2) * 128, Math.floor(index / 2) * 64, 128, 64]);
      box(M.wood, x, 0.624, pane.box.max[2] + 0.006, pw - 0.06, 0.035, 0.02);
    } else if (frontPane) {
      for (const sx of [-1, 1]) box(M.ivory, x + sx * (pw / 2 - 0.075), y, pane.box.max[2] + 0.004, 0.10, ph - 0.02, 0.008);
      if (Math.abs(x - doorX) > 0.8) {
        box(M.clay, x, pane.box.min[1] - 0.13, front + 0.16, 0.62, 0.16, 0.18);
        for (let i = 0; i < 3; i++) roundedBox(i === 1 ? M.butter : M.leaf, x + (i - 1) * 0.16,
          pane.box.min[1] - 0.005, front + 0.16, 0.15, 0.15, 0.13, 0.04, cheap);
        for (const sx of [-0.23, 0.23]) box(M.steel, x + sx, pane.box.min[1] - 0.21, front + 0.09, 0.035, 0.045, 0.18);
      }
    } else {
      // A tiny curtain edge leaves the original flat side glass readable.
      box(M.ivory, pane.box.max[0] + 0.004, y, z - pd / 2 + 0.06, 0.008, ph - 0.03, 0.08);
    }
  }

  // The source's crate becomes a repair drop-off cabinet with a supported badge.
  const cc = center(crate), cb = crate.box;
  box(M.wood, cc[0], cb.max[1] + 0.028, cc[2], 1.04, 0.055, 0.47);
  for (let i = 0; i < 2; i++) {
    box(M.door, cc[0], 0.26 + i * 0.24, cb.max[2] + 0.008, 0.87, 0.19, 0.018);
    box(M.brass, cc[0] + 0.28, 0.26 + i * 0.24, cb.max[2] + 0.025, 0.12, 0.02, 0.022);
  }
  const badgeZ = B ? cb.max[2] + 0.07 : row.d / 2 - 0.031;
  box(M.door, cc[0], 1.015, badgeZ, 0.51, 0.43, 0.05);
  box(M.wood, cc[0], 0.81, (cc[2] + badgeZ) / 2, 0.055, 0.42, badgeZ - cc[2] + 0.04);
  atlas(M.labels, cc[0], 1.015, badgeZ + 0.028, 0.46, 0.36, '+z', CELLS.reception);
  plant(M, cc[0] - 0.37, cb.max[1] + 0.055, cc[2], 0.55, phone);
  const counterY = cb.max[1] + 0.055, itemX = cc[0] + 0.27;
  if (phone) {
    box(M.dark, itemX, counterY + 0.014, cc[2], 0.20, 0.028, 0.18);
    box(M.steel, itemX, counterY + 0.06, cc[2], 0.035, 0.08, 0.04);
    const about = [itemX, counterY + 0.08, cc[2]];
    const handset = roundedBox(M.dark, itemX, counterY + 0.19, cc[2], 0.135, 0.25, 0.035, 0.013, cheap);
    transform(handset, { rotX: -12, about });
    const screen = decal(M.glass, itemX, counterY + 0.195, cc[2] + 0.022, 0.107, 0.19, '+z');
    transform(screen, { rotX: -12, about });
    box(M.brass, itemX + 0.12, counterY + 0.022, cc[2] + 0.04, 0.08, 0.018, 0.07);
  } else {
    roundedBox(M.ivory, itemX, counterY + 0.115, cc[2], 0.27, 0.23, 0.24, 0.045, cheap);
    box(M.steel, itemX, counterY + 0.23, cc[2], 0.25, 0.025, 0.22);
    for (const sx of [-0.075, 0.075]) box(M.dark, itemX + sx, counterY + 0.263, cc[2], 0.027, 0.05, 0.035);
    roundedBox(M.dark, itemX, counterY + 0.286, cc[2], 0.17, 0.025, 0.045, 0.008, cheap);
    box(M.accent, itemX, counterY + 0.11, cc[2] + 0.124, 0.12, 0.07, 0.012);
  }
  bench(M, doorX + (B ? 1.55 : 1.45), front + (B ? 0.58 : 0.51));
  plant(M, hi[0] - 0.18, 0, front + 0.58, B ? 1.1 : 0.9, !phone);
  utilities(M, wall, B, phone, row);

  // Keep the original footprint and height, including its tiny asymmetry in B.
  // All new geometry is checked against that envelope before the build bakes it.
  for (const p of allParts()) {
    p.box = bounds(p.positions);
    if (p.box.min[0] < -row.w / 2 - 0.001 || p.box.max[0] > row.w / 2 + 0.001
      || p.box.min[2] < -row.d / 2 - 0.001 || p.box.max[2] > row.d / 2 + 0.001
      || p.box.min[1] < -0.001 || p.box.max[1] > row.h + 0.001) {
      throw Error(`Repair-shop detail outside catalog: ${materials[p.material].name} ${JSON.stringify(p.box)}`);
    }
  }
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
