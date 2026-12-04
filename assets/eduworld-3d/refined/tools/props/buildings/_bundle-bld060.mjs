// Preserve the source tower shells, tiers, crowns, spires, entrances and frame
// thicknesses. Smooth coincident vertices on curved pieces to fit the GPU budget.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { source, bounds } from './_bundle-bld060-source.mjs';
import { makeTextures } from './_bundle-bld060-art.mjs';

const CONFIG = [
  { housing: 335, pane: 336, move: [68, 69, 337, 338, 339, 340, 341], body: null, accent: 'butter', signY: 3.04 },
  { housing: 9, pane: 10, move: [3, 4, 5, 6, 11, 12, 13, 14, 15], body: [7], accent: 'mint', signY: 2.98 },
  { housing: 149, pane: 150, move: [69, 70, 71, 72, 73, 74, 75, 151, 152, 153, 154], body: [1, 35, 116, 118, 120, 122, 124, 126, 128, 130], accent: 'brass', signY: 3.16 },
  { housing: 50, pane: 51, move: [44, 45, 46, 47, 52, 53, 54, 55, 56], body: [48], accent: 'lilac', signY: 3.20 },
];
const linear = values => [...values.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const rgb = name => linear(PALETTE[name]);
const soft = (m, x, y, z, w, h, d, r = .02) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 100 });
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };

function beam(mat, a, b, t = .03, depth = t) {
  const delta = b.map((v, k) => v - a[k]), center = a.map((v, k) => (v + b[k]) / 2), length = Math.hypot(...delta);
  const y = unit(delta), x = unit(cross(y, Math.abs(y[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), z = cross(x, y);
  const p = box(mat, ...center, t, length, depth);
  for (let i = 0; i < p.positions.length; i += 3) {
    const v = p.positions.slice(i, i + 3).map((v, k) => v - center[k]), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = center[k] + v[0] * x[k] + v[1] * y[k] + v[2] * z[k]; p.normals[i + k] = n[0] * x[k] + n[1] * y[k] + n[2] * z[k]; }
  }
  p.box = bounds(p.positions); return p;
}

function atlas(mat, tile, cols, rows, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), u = tile % cols / cols, v = Math.floor(tile / cols) / rows, inset = .0015;
  p.uvs = [u + inset, v + 1 / rows - inset, u + 1 / cols - inset, v + 1 / rows - inset, u + 1 / cols - inset, v + inset, u + inset, v + inset];
  return p;
}

function weld(part, normalPrecision = null) {
  // Keep the 24 vertices of boxes: their faces retain flat normals. Curves and
  // tiny swept trims share their original positions and average their normals.
  if (part.positions.length / 3 <= 26) return part;
  const positions = [], normals = [], uvs = [], indices = [], map = new Map(), remap = [];
  for (let i = 0; i < part.positions.length; i += 3) {
    const key = [...part.positions.slice(i, i + 3).map(v => v.toFixed(5)), ...(normalPrecision === null ? [] : part.normals.slice(i, i + 3).map(v => v.toFixed(normalPrecision)))].join(',');
    if (!map.has(key)) {
      map.set(key, positions.length / 3); positions.push(...part.positions.slice(i, i + 3)); normals.push(0, 0, 0); uvs.push(...part.uvs.slice(i / 3 * 2, i / 3 * 2 + 2));
    }
    const j = map.get(key); remap.push(j);
    for (let k = 0; k < 3; k++) normals[j * 3 + k] += part.normals[i + k];
  }
  for (let i = 0; i < normals.length; i += 3) { const n = unit(normals.slice(i, i + 3)); for (let k = 0; k < 3; k++) normals[i + k] = n[k]; }
  for (const i of part.indices) indices.push(remap[i]);
  return { ...part, positions, normals, uvs, indices };
}

function shell(row, index, materials) {
  const { glb, parts } = source(row.short), C = CONFIG[index];
  const all = bounds(parts.flatMap(p => p.positions)), scale = [row.w / (all.max[0] - all.min[0]), row.h / (all.max[1] - all.min[1]), row.d / (all.max[2] - all.min[2])];
  const center = [(all.min[0] + all.max[0]) / 2, all.min[1], (all.min[2] + all.max[2]) / 2], cache = new Map();
  const pane = parts[C.pane], doorShift = row.entrance.z / scale[2] + center[2] - pane.max[2];
  parts.forEach((part, i) => {
    const definition = glb.json.materials[part.material], pbr = definition?.pbrMetallicRoughness || {}, factor = pbr.baseColorFactor || [1, 1, 1, 1];
    const color = (part.color.length ? part.color : [1, 1, 1, 1]).map((v, k) => v * factor[k]);
    if (color.length === 3) color.push(factor[3]);
    const metallic = pbr.metallicFactor || 0;
    if (metallic > .3) for (let k = 0; k < 3; k++) color[k] *= 1 - metallic;
    const blend = definition?.alphaMode === 'BLEND' && color[3] < 1;
    const key = color.join(',') + blend;
    if (!cache.has(key)) { cache.set(key, materials.length); materials.push({ name: `Source ${i}: clean flat ${part.material === 2 ? 'glass / enamel' : 'surface'}`, color, ...(blend ? { alpha: 'blend' } : {}) }); }
    if (i === C.pane || C.move.includes(i)) for (let k = 2; k < part.positions.length; k += 3) part.positions[k] += doorShift;
    if (i === C.housing) for (let k = 2; k < part.positions.length; k += 3) if (part.positions[k] > part.center[2]) part.positions[k] += doorShift;
    for (let k = 0; k < part.positions.length; k++) part.positions[k] = (part.positions[k] - center[k % 3]) * scale[k % 3];
    // Shanghai's original shallow threshold must end inside the same footprint
    // after moving its door from the old setback to the catalog entrance.
    if (index === 1 && i === 14) for (let k = 2; k < part.positions.length; k += 3) part.positions[k] = Math.min(row.d / 2, part.positions[k]);
    part.material = cache.get(key); part.box = bounds(part.positions);
    // Keep the glass facets that reveal the Shanghai twist and Lotte crown.
    const compact = weld(part, index === 1 && i === 7 ? 1 : index === 3 && (i === 48 || i === 49) ? 5 : null); compact.box = bounds(compact.positions);
    allParts().push(compact);
    parts[i] = compact;
  });
  const body = C.body ? C.body.map(i => parts[i]) : parts.filter((p, i) => i > 0 && i < C.housing && p.size[1] > 1 && p.color[0] < .45);
  function wall(x, y, back = false) {
    let value = back ? Infinity : -Infinity;
    for (const p of body) for (let i = 0; i < p.indices.length; i += 3) {
      const a = p.positions.slice(p.indices[i] * 3, p.indices[i] * 3 + 3), b = p.positions.slice(p.indices[i + 1] * 3, p.indices[i + 1] * 3 + 3), c = p.positions.slice(p.indices[i + 2] * 3, p.indices[i + 2] * 3 + 3);
      const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(det) < 1e-10) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
      if (u < -.00001 || v < -.00001 || u + v > 1.00001) continue;
      const z = a[2] * u + b[2] * v + c[2] * (1 - u - v);
      value = back ? Math.min(value, z) : Math.max(value, z);
    }
    if (!Number.isFinite(value)) throw Error(`bld060 missing wall at ${x}, ${y}`);
    return value;
  }
  return { parts, wall };
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.clay, x, floor + .14 * scale, z, .16 * scale, .28 * scale, { seg: 8, res: 100 });
  cylinder(M.ivory, x, floor + .28 * scale, z, .174 * scale, .035 * scale, { seg: 8, res: 100 });
  cylinder(M.soil, x, floor + .302 * scale, z, .15 * scale, .012 * scale, { seg: 8, res: 100 });
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * .10 * scale, dy = (.48 + i * .05) * scale;
    beam(M.teal, [x, floor + .3 * scale, z], [x + dx, floor + dy, z + dx * .35], .018 * scale);
    soft(i === 1 ? M.sage : M.mint, x + dx, floor + dy, z + dx * .35, .23 * scale, .16 * scale, .18 * scale, .035 * scale);
  }
}

function bench(M, x, z, width = 1.05, floor = 0) {
  for (const dx of [-width * .35, width * .35]) for (const dz of [-.11, .11]) box(M.navy, x + dx, floor + .205, z + dz, .045, .41, .045);
  for (const dz of [-.115, 0, .115]) box(M.wood, x, floor + .44, z + dz, width, .055, .09, { uv: .7 });
  for (const dx of [-width * .35, width * .35]) box(M.navy, x + dx, floor + .635, z - .14, .04, .43, .04);
  for (const y of [.64, .77]) box(M.wood, x, floor + y, z - .145, width, .09, .03, { uv: .7 });
}

function entrance(row, index, M, wall) {
  const z = row.entrance.z, x = row.entrance.x, short = index === 3;
  // The pane's actual front surface is at the catalog trigger; each old jamb,
  // push bar, threshold and vestibule return is kept and fitted to that pane.
  box(M.sand, x, .04, z - .165, short ? 1.65 : 1.95, .08, .48);
  box(M.ivory, x, .125, z - .125, short ? 1.46 : 1.76, .09, .30);
  for (const dx of [-.45, .45]) box(M.brass, x + dx, .174, z - .12, .38, .008, .065);
  // A name sign fixed to the retained tower wall, above its original canopy.
  const sy = CONFIG[index].signY, sz = wall(0, sy), sw = index === 2 ? 2.32 : 1.94;
  for (const dx of [-.36, .36]) {
    const at = wall(dx, sy);
    box(M.navy, dx, sy, (at + sz + .10) / 2, .055, .14, Math.abs(sz + .10 - at) + .05);
  }
  soft(M.navy, 0, sy, sz + .095, sw + .075, .405, .10, .018);
  atlas(M.sign, index, 1, 4, 0, sy, sz + .149, sw, .34);
  // Door sconces and a retained-jamb number plate.
  for (const side of [-1, 1]) {
    const lx = x + side * (short ? .70 : .78), ly = short ? 2.10 : 1.98;
    box(M.navy, lx, ly, z + .041, .11, .19, .048);
    box(M.light, lx, ly, z + .074, .075, .13, .018);
  }
  box(M.navy, x + (short ? .70 : .78), 1.65, z + .056, .22, .17, .015);
  atlas(M.info, index, 4, 4, x + (short ? .70 : .78), 1.65, z + .066, .20, .15);
  for (const dx of [-.16, .16]) for (const y of [.99, 1.33]) box(M.steel, dx, y + (short ? .08 : index === 0 ? .02 : 0), z + .020, .025, .025, .046);
  // Low-information notices remain at the entrance, clear of the glass pane.
  atlas(M.info, 14, 4, 4, -.34, 1.84, z + .004, .15, .12);
  const px = -Math.min(row.w * .29, 1.95), bz = Math.min(row.d / 2 - .205, z - .035), floor = index === 0 ? 0 : index === 3 ? .14 : .16;
  plant(M, px, bz, .93, floor);
  bench(M, Math.min(row.w * .29, 1.95), bz, short ? .85 : 1.04, floor);
  const bx = -Math.min(row.w / 2 - .25, 2.63);
  soft(M.accent, bx, floor + .26, bz - .07, .28, .52, .26);
  box(M.navy, bx, floor + .53, bz - .07, .30, .04, .28);
  atlas(M.info, 6, 4, 4, bx, floor + .28, bz + .064, .19, .20);
  // A wall-hung visitor map near the door, with a proper back and lower shelf.
  if (index === 0) {
    // The thin front wing hides a front-facing board behind the vestibule.
    // Put the visitor map on that wing's existing right-hand wall instead.
    box(M.navy, .665, 1.42, 2.08, .13, .53, .40);
    atlas(M.info, 8, 4, 4, .734, 1.52, 2.08, .34, .23, '+x');
    atlas(M.info, 5, 4, 4, .734, 1.28, 2.08, .34, .21, '+x');
  } else {
    const nx = -1.05, ny = 1.42, nz = wall(nx, ny);
    box(M.navy, nx, ny, nz + .055, .40, .53, .13);
    atlas(M.info, 8, 4, 4, nx, ny + .10, nz + .124, .34, .23);
    atlas(M.info, 5, 4, 4, nx, ny - .14, nz + .124, .34, .21);
  }
}

function existingAwnings(parts, index, M) {
  if (index === 2) {
    // A printed valance on the lower source canopy leaves all three green
    // stepped caps intact. The four millimetre offset prevents coplanar marks.
    atlas(M.awning, index, 1, 4, 0, 2.3775, 3.214, 2.07, .058);
    return;
  }
  const part = parts[[70, 16, -1, 57][index]], b = bounds(part.positions);
  part.material = M.awning;
  for (let i = 0; i < part.positions.length / 3; i++) {
    part.uvs[i * 2] = (part.positions[i * 3] - b.min[0]) / (b.max[0] - b.min[0]);
    part.uvs[i * 2 + 1] = (index + .5) / 4;
  }
}

function shanghaiBelts(frame, M) {
  const levels = [8.66, 17.16, 25.66], groups = [[], [], [], []];
  for (let i = 0; i < frame.indices.length; i += 3) {
    const tri = frame.indices.slice(i, i + 3), y = tri.reduce((s, j) => s + frame.positions[j * 3 + 1], 0) / 3;
    const level = levels.findIndex(v => Math.abs(v - y) < .027);
    groups[level + 1].push(...tri);
  }
  const at = allParts().indexOf(frame); allParts().splice(at, 1);
  groups.forEach((indices, group) => {
    if (!indices.length) return;
    const positions = [], normals = [], uvs = [], compact = [], seen = new Map();
    for (const i of indices) {
      if (!seen.has(i)) { seen.set(i, positions.length / 3); positions.push(...frame.positions.slice(i * 3, i * 3 + 3)); normals.push(...frame.normals.slice(i * 3, i * 3 + 3)); uvs.push(...frame.uvs.slice(i * 2, i * 2 + 2)); }
      compact.push(seen.get(i));
    }
    allParts().push({ material: group ? M.brass : frame.material, positions, normals, uvs, indices: compact, box: bounds(positions) });
  });
}

function services(row, index, M, wall) {
  const ax = index === 3 ? -.47 : -.66, ay = .94, az = wall(ax, ay, true), depth = .24;
  // Brackets meet the real, curved source facade rather than its bounding box.
  soft(M.ivory, ax, ay, az - depth / 2 - .012, .68, .43, depth);
  for (const dx of [-.24, .24]) {
    const wz = wall(ax + dx, ay - .255, true);
    box(M.navy, ax + dx, ay - .245, (wz + az - depth) / 2, .035, .055, Math.abs(az - depth - wz) + .09);
  }
  cylinder(M.navy, ax - .11, ay, az - depth - .025, .146, .018, { axis: 'z', seg: 12, res: 100 });
  cylinder(M.steel, ax - .11, ay, az - depth - .038, .118, .012, { axis: 'z', seg: 12, res: 100 });
  for (const angle of [0, 60, 120]) {
    const p = box(M.navy, ax - .11, ay, az - depth - .05, .235, .017, .012);
    transform(p, { rotZ: angle, about: [ax - .11, ay, az - depth - .05] });
  }
  for (let i = 0; i < 4; i++) box(M.steel, ax + .225, ay - .105 + i * .065, az - depth - .018, .13, .018, .015);
  const px = index === 3 ? .83 : 1.12;
  let prev;
  for (const y of [.22, .75, 1.4, 2.05, 2.62]) {
    const wz = wall(px, y, true), p = [px, y, wz - .035];
    if (prev) beam(M.steel, prev, p, .045);
    box(M.ivory, px, y, wz - .014, .105, .035, .09);
    prev = p;
  }
  const vy = 2.80, vx = index === 0 ? 0 : -.35, vz = wall(vx, vy, true);
  box(M.navy, vx, vy, vz - .055, .65, .29, .15);
  for (let i = 0; i < 5; i++) box(M.steel, vx, vy - .105 + i * .052, vz - .137, .57, .025, .025);
  atlas(M.info, 10, 4, 4, vx, 2.41, wall(vx, 2.41, true) - .025, .27, .23, '-z');
  // A compact service box and hydrant, both fastened to the lower rear wall.
  const mx = index === 3 ? -.95 : -1.28, my = .46, mz = wall(mx, my, true);
  box(M.accent, mx, my, mz - .055, .28, .38, .13);
  atlas(M.info, 11, 4, 4, mx, my, mz - .126, .23, .30, '-z');
}

function taipeiFrames(parts, M) {
  for (let tier = 0; tier < 8; tier++) {
    const p = parts[116 + tier * 2], { min, max } = bounds(p.positions), low = min[1], high = max[1];
    const half = y => {
      let a = 0;
      for (let i = 0; i < p.positions.length; i += 3) if (Math.abs(p.positions[i + 1] - y) < 1e-4) a = Math.max(a, Math.abs(p.positions[i]));
      return a;
    };
    const bottom = half(low), top = half(high);
    for (const side of [-1, 1]) for (const f of [-.70, -.35, 0, .35, .70]) {
      beam(M.steel, [f * bottom, low + .035, side * (bottom + .012)], [f * top, high - .035, side * (top + .012)], .026);
      beam(M.steel, [side * (bottom + .012), low + .035, f * bottom], [side * (top + .012), high - .035, f * top], .026);
    }
    // Small brass medallions sit directly on the original corner ornaments.
    const corner = 2.448 - tier * .0312, ornamentY = 6.85 + tier * 2.85;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(M.brass, sx * corner, ornamentY, sz * (corner + .126), .087, .012, { axis: 'z', seg: 8, res: 100 });
  }
  // The source has a low flat podium, not another pagoda roof.
  for (const x of [-1.77, 1.77]) {
    box(M.glass, x, 1.72, 2.956, .77, 1.36, .025);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .402, 1.72, 2.98, .04, 1.46, .06);
      box(M.ivory, x, 1.72 + s * .707, 2.98, .77, .05, .06);
    }
    box(M.ivory, x, 1.04, 3.015, .88, .065, .16);
    // Office furniture remains behind the clean original opaque pane.
    box(M.wood, x, 1.46, 2.81, .58, .045, .25, { uv: .7 });
    box(M.navy, x, 1.64, 2.76, .23, .25, .055);
  }
  box(M.navy, 0, 28.1, 1.185, .55, .55, .035);
  atlas(M.info, 12, 4, 4, 0, 28.1, 1.207, .49, .49);
}

export default async function make(row) {
  const index = Number(row.short.match(/sky-(\d+)/)[1]) - 1, materials = [], M = {};
  const add = (name, material) => { M[name] = materials.length; materials.push(material); };
  for (const name of ['ivory', 'navy', 'steel', 'brass', 'clay', 'sand', 'teal', 'sage', 'mint']) add(name, { name: `Matte ${name}`, color: rgb(name) });
  add('accent', { name: `Entrance ${CONFIG[index].accent}`, color: rgb(CONFIG[index].accent) });
  add('soil', { name: 'Dark potting soil', color: rgb('charcoal') });
  add('light', { name: 'Warm door lamp diffuser', color: rgb('white') });
  add('glass', { name: 'Original clean aqua glazing', color: [.37626, .59720, .63076, 1] });
  add('sign', { name: 'Shared Korean landmark names', texture: 0 });
  add('info', { name: 'Shared neighborhood notices', texture: 1 });
  add('wood', { name: 'Oak benches and furniture', texture: 2 });
  add('awning', { name: 'Shared pastel striped canopy fabric', texture: 3 });
  const { parts, wall } = shell(row, index, materials);
  existingAwnings(parts, index, M);
  if (index === 1) shanghaiBelts(parts[2], M);
  entrance(row, index, M, wall);
  services(row, index, M, wall);
  if (index === 2) taipeiFrames(parts, M);
  return { materials, textures: await makeTextures(), bake: { strength: .15 } };
}
