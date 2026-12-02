// Six workers, three shared roles. Anatomy, pose, skin, hair, uniform and
// equipment colours come from EACH figure's own GLB at build time.
import { allParts, roundedBox, cylinder, transform, decal } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { loadSource, copyShell, bounds, surfaceZ } from './_bundle-prp214-source.mjs';
import { bundleTextures, REGION } from './_bundle-prp214-textures.mjs';

const O = { seg: 1, res: 10, uv: 0.18 };
const srgb = value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const WHITE = PALETTE.white.map(v => srgb(v / 255));
const round = (mat, x, y, z, w, h, d, r = 0.002) => roundedBox(mat, x, y, z, w, h, d, Math.min(r, w / 3, h / 3, d / 3), O);

function atlas(mat, region, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = REGION[region];
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? v : u) + n * (i % 2 ? b : a)) / 512);
  return p;
}

function fittedAtlas(mat, region, shell, x, y, w, h, front = true, offset = 0.0007) {
  const p = atlas(mat, region, x, y, shell.centre[2], w, h, front ? '+z' : '-z');
  for (let i = 0; i < p.positions.length; i += 3) p.positions[i + 2] = surfaceZ(shell, p.positions[i], p.positions[i + 1], front) + (front ? offset : -offset);
  p.box = bounds(p.positions); return p;
}

function ribbon(mat, shell, from, to, width, front = true) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy);
  const nx = -dy / length * width / 2, ny = dx / length * width / 2;
  const points = [[from[0] - nx, from[1] - ny], [to[0] - nx, to[1] - ny], [to[0] + nx, to[1] + ny], [from[0] + nx, from[1] + ny]];
  const positions = points.flatMap(([x, y]) => [x, y, surfaceZ(shell, x, y, front) + (front ? 0.0008 : -0.0008)]);
  const normal = [0, 0, front ? 1 : -1];
  const p = { material: mat, positions, normals: [...normal, ...normal, ...normal, ...normal], uvs: [0, 1, 1, 1, 1, 0, 0, 0],
    indices: front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], decal: true, box: bounds(positions) };
  allParts().push(p); return p;
}

function connection(mat, a, b, width, depth) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), p = round(mat, 0, 0, 0, width, length, depth, Math.min(width, depth) / 3);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI, rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function pin(mat, x, y, z, radius = 0.0035) {
  return cylinder(mat, x, y, z, radius, 0.0015, { axis: 'z', seg: 8, res: 10 });
}

function finishSize(row) {
  const full = bounds(allParts().flatMap(p => p.positions));
  const ratios = [row.w / full.size[0], row.h / full.size[1], row.d / full.size[2]];
  for (const p of allParts()) {
    p.positions = p.positions.map((v, i) => (v - (i % 3 === 1 ? full.min[1] : full.centre[i % 3])) * ratios[i % 3]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / ratios[k]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    const b = bounds(p.positions); p.box = { min: b.min, max: b.max };
    // These conforming fabric and paper surfaces are part of the figure's
    // actual extent; count their exact planes in the runner's size check too.
    if (p.decal) { p.printedSurface = true; p.decal = false; }
  }
}

function compactPoints() {
  // The kit repeats bevel boundary vertices on neighbouring box faces. Weld
  // identical position/normal pairs; these neutral tile maps need no UV seam.
  // Printed quads have distinct corners, so their atlas coordinates stay intact.
  for (const p of allParts()) {
    const oldP = p.positions, oldN = p.normals, oldU = p.uvs;
    const P = [], N = [], U = [], remap = [], seen = new Map();
    for (let i = 0; i < oldP.length / 3; i++) {
      const key = [...oldP.slice(i * 3, i * 3 + 3), ...oldN.slice(i * 3, i * 3 + 3)].map(v => v.toFixed(6)).join(',');
      if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...oldP.slice(i * 3, i * 3 + 3)); N.push(...oldN.slice(i * 3, i * 3 + 3)); U.push(...oldU.slice(i * 2, i * 2 + 2)); }
      remap.push(seen.get(key));
    }
    p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
  }
}

export default async function make(row) {
  const src = loadSource(row.short, row), get = src.get;
  const mechanic = row.short.includes('vehicle-mechanic'), warehouse = row.short.includes('warehouse-controller');
  const role = mechanic ? 'mechanic' : warehouse ? 'warehouse' : 'courier';
  const active = row.short.includes('-002-'), H = row.h, s = H / 1.78;
  const materials = [], materialCache = new Map();
  const material = (name, color, texture) => {
    const key = color.join(',') + '/' + texture;
    if (materialCache.has(key)) return materialCache.get(key);
    const id = materials.length;
    materials.push({ name, color: [...color.map((v, k) => texture === undefined || texture === 3 ? v : Math.min(1, v / WHITE[k])), 1], ...(texture === undefined ? {} : { texture }) });
    materialCache.set(key, id); return id;
  };
  const fabric = color => material('Original-colour woven workwear', color, 0);
  const paint = color => material('Original-colour soft coated equipment', color, 1);
  const metal = color => material('Original-colour brushed hardware', color, 2);
  const solid = color => material('Original skin / hair / eye colour', color);
  const torso = get('0:13'), head = src.shells.find(p => p.primitive === 0 && p.positions.length / 3 === 360);
  const skin = head.color, uniform = torso.color, dark = get('0:0').color;
  const pale = get('2:0').color, steel = get('1:0').color;
  const navy = solid(dark), ivory = paint(pale), hardware = metal(steel), thread = fabric(uniform.map(v => v * 0.79));
  const trouserThread = fabric(dark.map(v => v * 1.12));
  const print = material('Ivory Korean labels · shared print atlas', pale, 3);
  const tonePrint = material('Tone-on-tone stitched workwear · shared atlas', uniform, 3);

  const clothIds = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  let smallSkip = new Set(), capId, brimId, frontStraps, stripes, bagId, equipmentId;
  if (mechanic) {
    for (const n of [14, 15, 16, 17, 18, 25, 26, 27, 28, 29]) clothIds.add(n);
    const shift = active ? 3 : 0;
    capId = 47 + shift; brimId = 48 + shift; frontStraps = [42 + shift, 43 + shift]; stripes = [44 + shift, 45 + shift];
    bagId = 50 + shift; equipmentId = 49 + shift;
  } else {
    for (const n of [14, 15, 16, 26, 27, 28]) clothIds.add(n);
    if (warehouse) {
      const shift = active ? 3 : 0;
      capId = 48 + shift; brimId = 49 + shift; frontStraps = [44 + shift, 45 + shift]; stripes = [46 + shift, 47 + shift];
      equipmentId = 54 + shift; bagId = 50 + shift;
      smallSkip = new Set(active ? [59, 60, 61] : [56, 57]);
    } else {
      const shift = active ? -5 : 0;
      capId = 55 + shift; brimId = 56 + shift; frontStraps = [51 + shift, 52 + shift]; stripes = [53 + shift, 54 + shift];
      equipmentId = 58 + shift; bagId = 57 + shift;
    }
  }
  [...frontStraps, capId, brimId].forEach(n => clothIds.add(n));
  const baseParts = new Map();
  for (const shell of src.shells) {
    const n = Number(shell.id.split(':')[1]);
    if (shell.primitive === 0 && smallSkip.has(n)) continue;
    const isCloth = shell.primitive === 0 && clothIds.has(n);
    const isPale = shell.color.every((v, k) => Math.abs(v - pale[k]) < 0.0001);
    const mat = isCloth ? fabric(shell.color) : shell.primitive === 1 ? metal(shell.color) : isPale ? paint(shell.color) :
      shell.primitive === 0 && (n === bagId || n === equipmentId || stripes.includes(n)) ? paint(shell.color) : solid(shell.color);
    const part = copyShell(shell, mat);
    if (mechanic && shell.id === `0:${bagId + 1}`) {
      // Recess only the printed face so the label can remain within the exact
      // original frontmost plane without coplanar texture flicker.
      for (let i = 2; i < part.positions.length; i += 3) if (part.positions[i] > shell.max[2] - 0.0009) part.positions[i] -= 0.0009;
      part.box = bounds(part.positions);
    }
    baseParts.set(shell.id, part);
  }

  // Original vertical vest panels, ivory reflective tapes and name badge remain
  // in their exact source locations. Add fine topstitching and a central closure.
  const frontZ = Math.max(...frontStraps.map(n => get(`0:${n}`).max[2]));
  for (const n of frontStraps) {
    const panel = get(`0:${n}`), [cx, cy] = panel.centre;
    fittedAtlas(tonePrint, 'cloth', panel, cx, cy, panel.size[0] * 0.89, panel.size[1] * 0.94);
  }
  const chestX = torso.centre[0], top = torso.max[1], bottom = torso.min[1];
  // The source panel sits slightly ahead of the tapered coat. A tiny matching
  // fill below it joins the coat at its source depth without changing outline.
  for (const n of frontStraps) {
    const panel = get(`0:${n}`), d = panel.max[2] - torso.max[2] + 0.002;
    round(fabric(uniform), panel.centre[0], panel.centre[1], panel.max[2] - d / 2, panel.size[0] * 0.95, panel.size[1] * 0.96, d, 0.002);
  }
  const zipBottom = bottom + torso.size[1] * 0.16, zipTop = top - torso.size[1] * 0.12;
  round(thread, chestX, (zipBottom + zipTop) / 2, frontZ - 0.001, 0.006 * s, zipTop - zipBottom, 0.0024 * s);
  for (let y = zipBottom + 0.012 * s; y < zipTop - 0.008; y += 0.023 * s) round(hardware, chestX, y, frontZ + 0.0006, 0.0048 * s, 0.002 * s, 0.0014 * s, 0.0005);
  round(hardware, chestX, zipTop - 0.013 * s, frontZ + 0.001, 0.007 * s, 0.018 * s, 0.003 * s, 0.001);
  const badge = get('2:7');
  atlas(print, role, ...[badge.centre[0], badge.centre[1], badge.max[2] + 0.0005], badge.size[0] * 0.94, badge.size[1] * 0.85);
  // Angled collar leaves, buttons and an understated shoulder seam.
  for (const sign of [-1, 1]) {
    const leaf = round(fabric(uniform), chestX + sign * 0.047 * s, top - 0.025 * s, torso.max[2] + 0.001, 0.062 * s, 0.036 * s, 0.009 * s, 0.006);
    transform(leaf, { rotZ: sign * 22, about: [chestX + sign * 0.047 * s, top - 0.025 * s, torso.max[2] + 0.001] });
    pin(hardware, chestX + sign * 0.038 * s, top - 0.036 * s, torso.max[2] + 0.009, 0.0026 * s);
  }
  // Back yoke, centre seam, rear trouser pockets and source-sized shoe welts.
  const backY = bottom + torso.size[1] * 0.74;
  ribbon(thread, torso, [chestX - torso.size[0] * 0.39, backY], [chestX + torso.size[0] * 0.39, backY], 0.0026 * s, false);
  ribbon(thread, torso, [chestX, bottom + 0.04], [chestX, backY], 0.0022 * s, false);
  fittedAtlas(tonePrint, mechanic ? 'backMechanic' : warehouse ? 'backWarehouse' : 'backCourier', torso, chestX, backY - 0.055 * s, torso.size[0] * 0.59, 0.077 * s, false);
  const trouser = get('0:12');
  for (const sign of [-1, 1]) {
    const x = chestX + sign * 0.083 * s, y = trouser.centre[1] + 0.01 * s;
    const half = 0.041 * s, h = 0.058 * s;
    ribbon(trouserThread, trouser, [x - half, y + h / 2], [x + half, y + h / 2], 0.002, false);
    ribbon(trouserThread, trouser, [x - half, y + h / 2], [x - half * 0.86, y - h / 2], 0.002, false);
    ribbon(trouserThread, trouser, [x + half, y + h / 2], [x + half * 0.86, y - h / 2], 0.002, false);
    ribbon(trouserThread, trouser, [x - half * 0.86, y - h / 2], [x + half * 0.86, y - h / 2], 0.002, false);
  }
  for (const n of [0, 6]) {
    const shoe = get(`0:${n}`);
    ribbon(trouserThread, shoe, [shoe.centre[0] - shoe.size[0] * 0.30, shoe.max[1] * 0.24], [shoe.centre[0] + shoe.size[0] * 0.30, shoe.max[1] * 0.24], 0.0022 * s);
    for (let k = 0; k < 3; k++) {
      const y = shoe.max[1] * 0.62 + k * 0.009 * s;
      ribbon(hardware, shoe, [shoe.centre[0] - 0.025 * s, y], [shoe.centre[0] + 0.025 * s, y], 0.0018 * s);
    }
  }
  // A cap panel seam and small embroidered emblem stay inside its silhouette.
  const cap = get(`0:${capId}`);
  const capY = cap.min[1] + cap.size[1] * 0.66;
  fittedAtlas(material('Cap embroidery in its own source colour', cap.color, 3), role, cap, cap.centre[0], capY, 0.061 * s, 0.029 * s);
  const capThread = fabric(cap.color.map(v => v * 0.82));
  ribbon(capThread, cap, [cap.centre[0], capY + 0.02 * s], [cap.centre[0], cap.max[1] - 0.006 * s], 0.002 * s);
  for (const side of [-1, 1]) for (const front of [true, false]) {
    ribbon(capThread, cap, [cap.centre[0] + side * 0.098 * s, capY - 0.006 * s], [cap.centre[0] + side * 0.025 * s, cap.max[1] - 0.022 * s], 0.0018 * s, front);
  }
  const brim = get(`0:${brimId}`);
  ribbon(capThread, brim, [brim.centre[0] - brim.size[0] * 0.39, brim.centre[1]], [brim.centre[0] + brim.size[0] * 0.39, brim.centre[1]], 0.0015 * s);

  if (mechanic) {
    const bag = get(`0:${bagId}`), nameplate = get(`0:${bagId + 1}`), [bx, by, bz] = bag.centre;
    const bagMat = paint(bag.color);
    // A rolled lid seam, four corner rivets, dual latches, moulded case handle,
    // original side pouch, and the original open carrying strap.
    round(bagMat, bx, bag.max[1] - 0.023 * s, bz, bag.size[0] * 0.985, 0.008 * s, bag.size[2] * 0.98, 0.003);
    const seamMat = paint(bag.color.map(v => v * 0.79));
    round(seamMat, bx, bag.max[1] - 0.045 * s, bag.max[2] + 0.0003, bag.size[0] * 0.94, 0.0035 * s, 0.0018 * s);
    for (const sign of [-1, 1]) {
      const x = bx + sign * bag.size[0] * 0.33;
      round(hardware, x, bag.max[1] - 0.042 * s, bag.max[2] + 0.001, 0.021 * s, 0.028 * s, 0.007 * s, 0.003);
      for (const y of [bag.min[1] + 0.021 * s, bag.max[1] - 0.022 * s]) pin(hardware, bx + sign * (bag.size[0] / 2 - 0.021 * s), y, bag.max[2] + 0.001, 0.0032 * s);
    }
    atlas(print, 'tool', nameplate.centre[0], nameplate.centre[1], nameplate.max[2] - 0.0002, nameplate.size[0] * 0.96, nameplate.size[1] * 0.91);
    const frameX = bag.size[0] * 0.39, frameY = bag.size[1] * 0.34;
    for (const sign of [-1, 1]) {
      ribbon(seamMat, bag, [bx - frameX, by + sign * frameY], [bx + frameX, by + sign * frameY], 0.0023 * s, false);
      ribbon(seamMat, bag, [bx + sign * frameX, by - frameY], [bx + sign * frameX, by + frameY], 0.0023 * s, false);
      round(hardware, bx + sign * bag.size[0] * 0.28, bag.max[1] - 0.025 * s, bag.min[2] - 0.0007, 0.037 * s, 0.014 * s, 0.004 * s, 0.002);
    }
    // Visible screwdriver and pen are seated in the source's tan belt pouch.
    const pouch = get(`0:${equipmentId}`);
    fittedAtlas(material('Tan tool pouch stitching', pouch.color, 3), 'bag', pouch, pouch.centre[0], pouch.centre[1] - 0.014 * s, pouch.size[0] * 0.88, pouch.size[1] * 0.72);
    for (let i = 0; i < 2; i++) {
      const x = pouch.centre[0] + (i - 0.5) * 0.031 * s;
      round(hardware, x, pouch.max[1] - 0.011 * s, pouch.max[2] - 0.007, 0.005 * s, 0.064 * s, 0.005 * s);
      round(i ? navy : bagMat, x, pouch.max[1] + 0.014 * s, pouch.max[2] - 0.007, 0.015 * s, 0.033 * s, 0.015 * s, 0.004);
    }
  } else if (warehouse) {
    const board = get(`0:${equipmentId}`), clip = get(`0:${equipmentId + 1}`);
    atlas(print, 'inventory', board.centre[0], board.centre[1], board.max[2] + 0.0006, board.size[0] * 0.92, board.size[1] * 0.93);
    pin(hardware, clip.centre[0], clip.centre[1], clip.max[2] + 0.0004, 0.006 * s);
    for (const sign of [-1, 1]) pin(hardware, clip.centre[0] + sign * clip.size[0] * 0.36, clip.centre[1], clip.max[2] + 0.0004, 0.0028 * s);
    // Pencil clipped along the existing board margin; it never exceeds its edge.
    round(paint(uniform), board.max[0] - 0.013 * s, board.centre[1] - 0.016 * s, board.max[2] + 0.003, 0.006 * s, board.size[1] * 0.61, 0.006 * s);
    const pouch = get(`0:${bagId}`);
    fittedAtlas(material('Tan warehouse key pouch stitching', pouch.color, 3), 'bag', pouch, pouch.centre[0], pouch.centre[1], pouch.size[0] * 0.87, pouch.size[1] * 0.87);
    // Keep the original key ring and its three hanging keys; add small key cuts.
    for (const n of [bagId + 1, bagId + 2, bagId + 3]) {
      const key = get(`0:${n}`);
      round(hardware, key.centre[0] + key.size[0] * 0.28, key.min[1] + 0.009 * s, key.centre[2], key.size[0] * 0.62, 0.006 * s, key.size[2] * 0.8);
    }
  } else {
    const parcel = get(`0:${equipmentId}`), tape = get(`0:${equipmentId + 1}`), carton = paint(parcel.color);
    // Keep the original warm brown carton and ivory front tape on the same
    // faces. Add a top flap seam, tape continuation, delivery slip and arrows.
    round(material('Kraft folded edge', parcel.color.map(v => v * 0.78)), parcel.centre[0], parcel.max[1] + 0.0005, parcel.centre[2], 0.0025 * s, 0.0015 * s, parcel.size[2] * 0.94);
    round(ivory, tape.centre[0], parcel.max[1] + 0.001, parcel.centre[2], tape.size[0], 0.002 * s, parcel.size[2] * 0.97, 0.0006);
    const labelW = parcel.size[0] * 0.35, labelH = parcel.size[1] * 0.31;
    atlas(print, 'parcel', parcel.max[0] - labelW / 2 - 0.014 * s, parcel.max[1] - labelH / 2 - 0.023 * s, parcel.max[2] + 0.0006, labelW, labelH);
    atlas(material('Kraft parcel handling marks', parcel.color, 3), 'fragile', parcel.min[0] + parcel.size[0] * 0.19, parcel.centre[1] - 0.027 * s, parcel.max[2] + 0.0006, parcel.size[0] * 0.19, parcel.size[1] * 0.42);
    // Creased side flap and seam on the carton face visible in the front view.
    round(carton, parcel.max[0] + 0.0003, parcel.centre[1], parcel.centre[2], 0.0014 * s, parcel.size[1] * 0.94, 0.002 * s);
    const sideLabel = atlas(print, 'parcel', parcel.max[0] + 0.001, parcel.centre[1] + 0.035 * s, parcel.centre[2] + 0.026 * s, parcel.size[2] * 0.59, parcel.size[1] * 0.26, '+x');
    sideLabel.box = bounds(sideLabel.positions);
    const fold = material('Kraft carton folded seam', parcel.color.map(v => v * 0.88));
    for (const side of [-1, 1]) {
      const z = parcel.centre[2] + side * parcel.size[2] * 0.37;
      const p = round(fold, parcel.max[0] + 0.0004, parcel.min[1] + 0.027 * s, z, 0.0012 * s, 0.0022 * s, 0.041 * s, 0.0004);
      transform(p, { rotX: side * 27, about: [parcel.max[0] + 0.0004, parcel.min[1] + 0.027 * s, z] });
    }
    const bag = get(`0:${bagId}`);
    fittedAtlas(material('Tan courier satchel stitched flap', bag.color, 3), 'bag', bag, bag.centre[0], bag.centre[1], bag.size[0] * 0.86, bag.size[1] * 0.87);
    const claspX = bag.centre[0];
    pin(hardware, claspX, bag.centre[1] + bag.size[1] * 0.15, bag.max[2] + 0.001, 0.005 * s);
  }

  finishSize(row);
  compactPoints();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the strict 6000-point budget`);
  console.log(`  source-preserved ${role}: ${src.shells.length} parts; ${points} points; four shared textures`);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.25, far: 0.065, rays: 32 } };
}
