import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { loadSource, rebuild, bounds, surfaceZ, compact } from './_bundle-prp216-source.mjs';
import { REGION, bundleTextures } from './_bundle-prp216-textures.mjs';

const O = { seg: 1, res: 10, uv: 0.15 };
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const WHITE = PALETTE.white.map(v => linear(v / 255));
const round = (m, x, y, z, w, h, d, r = 0.002) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w / 3, h / 3, d / 3), O);
const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-5);

function atlas(mat, region, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = REGION[region];
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? v : u) + n * (i % 2 ? b : a)) / 512);
  return p;
}
function fitted(mat, region, shell, x, y, w, h, front = true) {
  const p = atlas(mat, region, x, y, shell.centre[2], w, h, front ? '+z' : '-z');
  for (let i = 0; i < p.positions.length; i += 3) p.positions[i + 2] = surfaceZ(shell, p.positions[i], p.positions[i + 1], front) + (front ? 0.00065 : -0.00065);
  p.box = bounds(p.positions); return p;
}
function seam(mat, shell, a, b, width = 0.002, front = true) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ox = -dy / len * width / 2, oy = dx / len * width / 2;
  const points = [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]];
  const P = points.flatMap(([x, y]) => [x, y, surfaceZ(shell, x, y, front) + (front ? 0.0008 : -0.0008)]), n = [0, 0, front ? 1 : -1];
  const p = { material: mat, positions: P, normals: [...n, ...n, ...n, ...n], uvs: [0, 1, 1, 1, 1, 0, 0, 0],
    indices: front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], decal: true, box: bounds(P) };
  allParts().push(p); return p;
}
function pin(mat, x, y, z, radius = 0.003) {
  return cylinder(mat, x, y, z, radius, 0.0015, { seg: 6, axis: 'z', res: 10 });
}
function cable(mat, a, b, radius = 0.0026) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), dir = d.map(v => v / length);
  const p = cylinder(mat, 0, 0, 0, radius, length, { seg: 6, res: 10 });
  // Rotate y onto the source segment. Rodrigues avoids order-dependent joints.
  const axis = [dir[2], 0, -dir[0]], sn = Math.hypot(...axis), cs = dir[1];
  const rot = v => {
    if (sn < 1e-8) return cs < 0 ? [v[0], -v[1], -v[2]] : v;
    const n = axis.map(x => x / sn), dot = n.reduce((s, x, k) => s + x * v[k], 0), cross = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
    return v.map((x, k) => x * cs + cross[k] * sn + n[k] * dot * (1 - cs));
  };
  const mid = a.map((v, k) => (v + b[k]) / 2);
  for (let i = 0; i < p.positions.length; i += 3) {
    const q = rot(p.positions.slice(i, i + 3)), n = rot(p.normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) { p.positions[i + k] = q[k] + mid[k]; p.normals[i + k] = n[k]; }
  }
  p.box = bounds(p.positions); return p;
}

function finish(row, src) {
  // Added detail stays inside the original catalog envelope. Never resize limbs
  // or enlarge heads/feet to make room for accessories.
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (const p of allParts()) {
    if (!p.sourcePart) p.positions = p.positions.map((v, i) => Math.max(lo[i % 3], Math.min(hi[i % 3], v)));
    const b = bounds(p.positions); p.box = { min: b.min, max: b.max };
    if (p.sourcePart === '2:8' && p.decal) { p.decal = false; p.printedSurface = true; }
  }
  compact();
  let maxDeviation = 0;
  for (const original of src.shells) {
    const b = bounds(allParts().filter(p => p.sourcePart === original.id).flatMap(p => p.positions));
    for (let k = 0; k < 3; k++) maxDeviation = Math.max(maxDeviation, Math.abs(b.min[k] - original.min[k]), Math.abs(b.max[k] - original.max[k]));
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0), b = bounds(allParts().flatMap(p => p.positions));
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  if (maxDeviation > 0.00001) throw Error(`${row.short}: source part bounds changed ${maxDeviation}`);
  for (let k = 0; k < 3; k++) if (Math.abs(b.min[k] - lo[k]) > 1e-6 || Math.abs(b.max[k] - hi[k]) > 1e-6) throw Error('Catalog envelope changed');
  console.log(`  ${src.shells.length} original parts preserved; ${points} points; four shared textures; maximum body-part bound deviation ${maxDeviation.toFixed(7)}m`);
}

export default async function make(row) {
  const src = loadSource(row), get = src.get, active = row.short.includes('-002-');
  const photo = row.short.includes('photographer'), sound = row.short.includes('sound-technician');
  const role = photo ? 'photo' : sound ? 'sound' : 'video', s = row.h / 1.78;
  const torso = get('0:13'), head = src.shells.find(p => p.primitive === 0 && p.indices.length === 360);
  const dark = get('0:0').color, uniform = torso.color, pale = get('2:0').color;
  const steel = get(photo ? '1:1' : '1:3').color;
  const materials = [], cache = new Map();
  const material = (name, color, texture) => {
    const key = color.join(',') + '/' + texture; if (cache.has(key)) return cache.get(key);
    const index = materials.length;
    materials.push({ name, color: [...color.map((v, k) => texture === undefined || texture === 3 ? v : Math.min(1, v / WHITE[k])), 1], ...(texture === undefined ? {} : { texture }) });
    cache.set(key, index); return index;
  };
  const cloth = c => material('Own-original woven uniform', c, 0), paint = c => material('Own-original matte coated equipment', c, 1);
  const metal = c => material('Own-original brushed metal', c, 2), solid = c => material('Own-original skin, hair and eyes', c);
  const ink = c => material('Shared media-worker print atlas in own-original colour', c, 3);
  const navy = paint(dark), hardware = metal(steel), thread = solid(uniform.map(v => v * 0.77));
  const stitches = solid(uniform.map(v => Math.min(1, v * 1.06))), paleMat = paint(pale);
  const trouserStitch = solid(dark.map(v => v * 1.17));
  let panels, cap, brim, camera, bag, belt;
  if (photo) {
    panels = active ? [46, 47] : [51, 52]; cap = active ? 50 : 55; brim = cap + 1; camera = active ? 52 : 57;
  } else if (sound) {
    panels = active ? [44, 45] : [47, 48]; bag = active ? 48 : 51;
  } else {
    panels = active ? [45, 46] : [42, 43]; belt = active ? 49 : 46; bag = belt + 1; camera = belt + 2;
  }
  const base = new Map();
  for (const shell of src.shells) {
    const number = +shell.id.split(':')[1], isUniform = same(shell.color, uniform), isDark = same(shell.color, dark), isSteel = same(shell.color, steel);
    const m = isUniform || (shell.primitive === 0 && number <= 13) || (photo && shell.id === '1:0') || number === bag && shell.primitive === 0 ? cloth(shell.color) :
      isSteel ? metal(shell.color) : isDark ? paint(shell.color) : same(shell.color, pale) ? paint(shell.color) : solid(shell.color);
    const part = rebuild(shell, m); base.set(shell.id, part);
  }

  // Vest structure, reflective ivory strips and badge retain their source faces.
  // The two shallow source panels are backed with matching cloth so they touch
  // the tapered torso rather than hover in front of it.
  for (const n of panels) {
    const panel = get(`0:${n}`), depth = panel.max[2] - torso.max[2] + 0.004;
    round(cloth(uniform), panel.centre[0], panel.centre[1], panel.max[2] - depth / 2 - 0.001, panel.size[0] * 0.98, panel.size[1] * 0.98, depth, 0.002);
    fitted(ink(uniform), 'pocket', panel, panel.centre[0], panel.centre[1], panel.size[0] * 0.94, panel.size[1] * 0.92);
  }
  const [cx] = torso.centre, top = torso.max[1], bottom = torso.min[1];
  seam(thread, torso, [cx, bottom + 0.027 * s], [cx, top - 0.035 * s], 0.004 * s);
  for (let i = 0; i < 5; i++) {
    const y = top - (0.075 + i * 0.068) * s;
    pin(hardware, cx, y, surfaceZ(torso, cx, y) + 0.0012, 0.0025 * s);
  }
  const badge = get('2:7');
  atlas(ink(pale), role, badge.centre[0], badge.centre[1], badge.max[2] + 0.00065, badge.size[0] * 0.95, badge.size[1] * 0.76);
  for (const side of [-1, 1]) {
    const x = cx + side * 0.046 * s, y = top - 0.031 * s, z = surfaceZ(torso, x, y) + 0.001;
    const leaf = round(cloth(uniform), x, y, z, 0.061 * s, 0.032 * s, 0.007 * s, 0.004);
    transform(leaf, { rotZ: side * 23, about: [x, y, z] });
    seam(stitches, torso, [cx + side * 0.055 * s, top - 0.045 * s], [cx + side * 0.161 * s, top - 0.061 * s], 0.0016 * s);
  }
  const backY = top - 0.102 * s;
  seam(thread, torso, [cx - torso.size[0] * 0.38, backY], [cx + torso.size[0] * 0.38, backY], 0.0024 * s, false);
  seam(thread, torso, [cx, bottom + 0.035 * s], [cx, backY], 0.0019 * s, false);
  fitted(ink(uniform), role === 'photo' ? 'backPhoto' : role === 'video' ? 'backVideo' : 'backSound', torso, cx, backY - 0.058 * s, torso.size[0] * 0.57, 0.064 * s, false);
  const pelvis = get('0:12');
  for (const side of [-1, 1]) {
    const x = cx + side * 0.087 * s, y = pelvis.centre[1];
    for (const [a, b] of [[[x - 0.032 * s, y + 0.024 * s], [x + 0.032 * s, y + 0.024 * s]], [[x - 0.032 * s, y + 0.024 * s], [x - 0.029 * s, y - 0.027 * s]], [[x + 0.032 * s, y + 0.024 * s], [x + 0.029 * s, y - 0.027 * s]], [[x - 0.029 * s, y - 0.027 * s], [x + 0.029 * s, y - 0.027 * s]]]) seam(trouserStitch, pelvis, a, b, 0.0018 * s, false);
  }
  // Fine shoe welts and three lace rows, all conforming to the original shoes.
  for (const n of [0, 6]) {
    const shoe = get(`0:${n}`), x = shoe.centre[0];
    seam(trouserStitch, shoe, [x - shoe.size[0] * 0.34, shoe.max[1] * 0.23], [x + shoe.size[0] * 0.34, shoe.max[1] * 0.23], 0.0023 * s);
    for (let i = 0; i < 3; i++) {
      const y = shoe.max[1] * 0.57 + i * 0.009 * s;
      seam(trouserStitch, shoe, [x - 0.023 * s, y], [x + 0.023 * s, y], 0.0022 * s);
    }
  }

  if (photo) {
    const crown = get(`0:${cap}`), bill = get(`0:${brim}`), capThread = solid(crown.color.map(v => v * 0.80));
    const cy = crown.min[1] + crown.size[1] * 0.52;
    fitted(ink(crown.color), 'cap', crown, crown.centre[0], cy, 0.065 * s, 0.031 * s);
    for (const side of [-1, 1]) for (const front of [true, false]) seam(capThread, crown, [cx + side * 0.102 * s, cy - 0.01 * s], [cx + side * 0.018 * s, crown.max[1] - 0.01 * s], 0.0017 * s, front);
    seam(capThread, bill, [bill.centre[0] - bill.size[0] * 0.39, bill.centre[1]], [bill.centre[0] + bill.size[0] * 0.39, bill.centre[1]], 0.0018 * s);
  } else {
    // Keep the original headphone shells/headband; add fitted pad layers, L/R
    // identification, socket and a cable running down to the existing collar.
    for (const n of [0, 1]) {
      const cup = get(`1:${n}`), z = cup.max[2] + 0.0007;
      round(hardware, cup.centre[0], cup.centre[1], z, cup.size[0] * 0.63, cup.size[1] * 0.67, 0.003 * s, 0.005);
      atlas(ink(dark), n ? 'right' : 'left', cup.centre[0], cup.centre[1], z + 0.0018, cup.size[0] * 0.43, cup.size[0] * 0.43);
    }
    const cup = get('1:1'), a = [cup.centre[0], cup.min[1] + 0.013 * s, cup.centre[2] + 0.025 * s];
    const b = [head.centre[0] + 0.123 * s, top + 0.031 * s, head.centre[2] + 0.022 * s];
    const c = [cx + 0.114 * s, top - 0.027 * s, surfaceZ(torso, cx + 0.114 * s, top - 0.027 * s) + 0.002];
    cable(navy, a, b, 0.002 * s); cable(navy, b, c, 0.002 * s);
  }

  if (!sound) {
    const body = get(`0:${camera}`), lens = get(photo ? '1:1' : '1:3'), glass = get('2:8');
    const [x, y] = body.centre, faceZ = body.max[2];
    // Rear LCD and small controls; the photographer retains the offset lens.
    atlas(ink(dark.map(v => Math.min(1, v * 2.2))), 'screen', x, y + body.size[1] * 0.03, body.min[2] - 0.0007, body.size[0] * 0.48, body.size[1] * 0.58, '-z');
    for (const side of [-1, 1]) for (const sy of [-1, 1]) pin(hardware, x + side * body.size[0] * 0.42, y + sy * body.size[1] * 0.37, faceZ + 0.0008, 0.0022 * s);
    const dialX = x + body.size[0] * 0.31;
    cylinder(navy, dialX, body.max[1] - 0.001 * s, body.centre[2], 0.023 * s, 0.012 * s, { seg: 10, res: 10 });
    cylinder(hardware, dialX, body.max[1] + 0.005 * s, body.centre[2], 0.013 * s, 0.002 * s, { seg: 8, res: 10 });
    const shutterX = body.min[0] + body.size[0] * 0.19;
    cylinder(hardware, shutterX, body.max[1] + 0.002 * s, body.centre[2] + body.size[2] * 0.20, 0.009 * s, 0.007 * s, { seg: 8, res: 10 });
    const tick = decal(paleMat, dialX, body.max[1] + 0.0062 * s, body.centre[2] + 0.006 * s, 0.002 * s, 0.009 * s, 'up');
    tick.box = bounds(tick.positions);
    if (!photo) {
      const record = paint(PALETTE.clay.map(v => linear(v / 255)));
      pin(record, body.max[0] - 0.023 * s, body.max[1] - 0.025 * s, faceZ + 0.001, 0.0037 * s);
      const grip = get(`0:${camera + 1}`);
      seam(solid(grip.color.map(v => v * 0.75)), grip, [grip.min[0] + grip.size[0] * 0.12, grip.centre[1]], [grip.max[0] - grip.size[0] * 0.12, grip.centre[1]], 0.002 * s);
    }
    // Subtle ribbed grip on the original camera's left front, no extra handle.
    atlas(ink(dark), 'grille', body.min[0] + body.size[0] * 0.16, y, faceZ + 0.0008, body.size[0] * 0.17, body.size[1] * 0.69);
    atlas(ink(pale), 'camera', body.min[0] + body.size[0] * 0.21, body.max[1] - body.size[1] * 0.12, faceZ + 0.0009, body.size[0] * 0.23, body.size[1] * 0.17);
    // Two focus bands in the lens barrel's OWN blue-grey; the pale-blue front
    // keeps its original plane and colour. The engraving sits within that face.
    for (const fraction of [0.20, 0.72]) {
      const radius = Math.min(lens.size[0], lens.size[1]) / 2;
      cylinder(hardware, lens.centre[0], lens.centre[1], lens.min[2] + lens.size[2] * fraction, radius * 1.006, 0.005 * s, { seg: 12, axis: 'z', res: 10 });
    }
    const originalGlass = base.get('2:8');
    for (let i = 2; i < originalGlass.positions.length; i += 3) if (originalGlass.positions[i] > glass.max[2] - 0.0007) originalGlass.positions[i] -= 0.0007;
    // A circular print mesh avoids square corners over the circular lens face.
    const radiusX = glass.size[0] * 0.49, radiusY = glass.size[1] * 0.49, segments = 20;
    const P = [glass.centre[0], glass.centre[1], glass.max[2]], U = [0.5, 0.5], N = [0, 0, 1], I = [];
    for (let i = 0; i <= segments; i++) { const a = i / segments * Math.PI * 2; P.push(glass.centre[0] + Math.cos(a) * radiusX, glass.centre[1] + Math.sin(a) * radiusY, glass.max[2]); N.push(0, 0, 1); U.push(0.5 + Math.cos(a) * 0.5, 0.5 - Math.sin(a) * 0.5); if (i < segments) I.push(0, i + 1, i + 2); }
    const [u, v, w, h] = REGION.lens;
    allParts().push({ material: ink(glass.color), positions: P, normals: N, uvs: U.map((n, i) => ((i % 2 ? v : u) + n * (i % 2 ? h : w)) / 512), indices: I, decal: true, box: bounds(P), sourcePart: '2:8' });
    // The source's thin continuous strap already has its original pose and
    // outline. Its woven material supplies detail without bridging open space.
  }

  if (bag !== undefined) {
    const pouch = get(`0:${bag}`), [x, y] = pouch.centre, z = pouch.max[2] + 0.0007;
    fitted(ink(pouch.color), 'bag', pouch, x, y, pouch.size[0] * 0.94, pouch.size[1] * 0.93);
    pin(hardware, x, y + pouch.size[1] * 0.04, z + 0.001, 0.004 * s);
    const bagThread = solid(pouch.color.map(v => v * 0.78));
    const bx = pouch.size[0] * 0.39, by = pouch.size[1] * 0.38;
    for (const side of [-1, 1]) {
      seam(bagThread, pouch, [x - bx, y + side * by], [x + bx, y + side * by], 0.0018 * s, false);
      seam(bagThread, pouch, [x + side * bx, y - by], [x + side * bx, y + by], 0.0018 * s, false);
      // Small metal strap rivets are seated on the bag's actual rear face.
      pin(hardware, x + side * pouch.size[0] * 0.32, pouch.max[1] - 0.022 * s, pouch.min[2] - 0.0007, 0.0022 * s);
    }
    if (sound) {
      // A compact recorder fits inside the existing tan bag's opening, with its
      // display, two gain knobs and cable sockets below the source bag rim.
      round(navy, x, pouch.max[1] - 0.035 * s, pouch.centre[2], pouch.size[0] * 0.79, 0.069 * s, pouch.size[2] * 0.74, 0.007);
      atlas(ink(pale), 'recorder', x, pouch.max[1] - 0.027 * s, pouch.centre[2] + pouch.size[2] * 0.38, pouch.size[0] * 0.68, 0.034 * s);
      for (const side of [-1, 1]) cylinder(hardware, x + side * 0.041 * s, pouch.max[1] + 0.005 * s, pouch.centre[2] - 0.005 * s, 0.008 * s, 0.012 * s, { seg: 8, res: 10 });
      const mic = get('1:5');
      // Grille dots are tone-on-tone and preserve the original dark windscreen.
      fitted(ink(mic.color), 'grille', mic, mic.centre[0], mic.centre[1], mic.size[0] * 0.77, mic.size[1] * 0.68);
      const stem = get('1:4');
      const low = [];
      for (let i = 0; i < stem.positions.length; i += 3) if (stem.positions[i + 1] < stem.min[1] + stem.size[1] * 0.055) low.push(stem.positions.slice(i, i + 3));
      const end = [0, 1, 2].map(k => low.reduce((sum, p) => sum + p[k], 0) / low.length);
      const a = [end[0] - 0.025 * s, end[1] - 0.023 * s, end[2] + 0.009 * s];
      const b = [cx - 0.025 * s, pouch.min[1] - 0.018 * s, pouch.max[2] + 0.002];
      const c = [x + pouch.size[0] * 0.35, pouch.max[1] - 0.025 * s, pouch.max[2] + 0.001];
      cable(navy, end, a, 0.0023 * s); cable(navy, a, b, 0.0023 * s); cable(navy, b, c, 0.0023 * s);
      pin(hardware, c[0], c[1], c[2], 0.004 * s);
    }
  }

  finish(row, src);
  return { materials, textures: await bundleTextures(), bake: { rays: 32, far: 0.045, strength: 0.16 } };
}
