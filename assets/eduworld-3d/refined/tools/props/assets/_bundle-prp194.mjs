// Travel characters: original geometry, independent original palettes, tailored clothes and equipment.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts } from './_bundle-prp194-source.mjs';
import { bundleTextures, TILES } from './_bundle-prp194-textures.mjs';

const key = a => a.map(v => v.toFixed(6)).join(',');
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const bounds = p => ({ min: [0, 1, 2].map(k => Math.min(...p.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.filter((_, i) => i % 3 === k))) });
const rb = (m, x, y, z, w, h, d, r = 0.004, seg = 1) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w * 0.25, h * 0.25, d * 0.25), { seg, res: 2, uv: 0.16 });

// Weld redundant triangle corners and smooth only adjacent faces within 57 degrees.
// Each colour is sampled from this very original; even the two travellers have different skin/hair.
function preserve(component, getMaterial) {
  const { positions: P, indices: I, colors: C } = component;
  const triangleNormals = [], adjacent = new Map(), keys = [];
  for (let v = 0; v < P.length / 3; v++) keys.push(key([...P.slice(v * 3, v * 3 + 3), ...C.slice(v * 3, v * 3 + 3)]));
  for (let t = 0; t < I.length; t += 3) {
    const vs = I.slice(t, t + 3), [a, b, c] = vs.map(i => P.slice(i * 3, i * 3 + 3));
    const normal = unit(cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])));
    const ti = triangleNormals.length; triangleNormals.push(normal);
    vs.forEach((vi, corner) => {
      const p = [a, b, c][corner], q = [a, b, c][(corner + 1) % 3], r = [a, b, c][(corner + 2) % 3];
      const weight = Math.acos(Math.max(-1, Math.min(1, dot(unit(q.map((v, k) => v - p[k])), unit(r.map((v, k) => v - p[k]))))));
      if (!adjacent.has(keys[vi])) adjacent.set(keys[vi], []);
      adjacent.get(keys[vi]).push({ ti, weight });
    });
  }
  const output = new Map();
  for (let i = 0; i < I.length; i++) {
    const vi = I[i], ti = Math.floor(i / 3), p = P.slice(vi * 3, vi * 3 + 3), colour = C.slice(vi * 3, vi * 3 + 3);
    const material = getMaterial(colour), n = [0, 0, 0];
    for (const a of adjacent.get(keys[vi])) if (dot(triangleNormals[a.ti], triangleNormals[ti]) > 0.54) {
      triangleNormals[a.ti].forEach((v, k) => n[k] += v * a.weight);
    }
    const normal = unit(n), vertexKey = key(p) + '/' + normal.map(v => v.toFixed(3)).join(',');
    if (!output.has(material)) output.set(material, { material, positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
    const part = output.get(material);
    if (!part.vertices.has(vertexKey)) {
      part.vertices.set(vertexKey, part.positions.length / 3); part.positions.push(...p); part.normals.push(...normal);
      part.uvs.push(p[0] / 0.12, p[1] / 0.12);
    }
    part.indices.push(part.vertices.get(vertexKey));
  }
  for (const part of output.values()) { delete part.vertices; part.box = bounds(part.positions); allParts().push(part); }
}

// Ray projection keeps stitching on the original curved fabric and shoes.
function surface(p, a, b, side = 1, up = false) {
  const axes = up ? [0, 2, 1] : [0, 1, 2];
  let best = side > 0 ? -Infinity : Infinity;
  for (let i = 0; i < p.indices.length; i += 3) {
    const [u, v, w] = p.indices.slice(i, i + 3).map(id => axes.map(k => p.positions[id * 3 + k]));
    const den = (v[1] - w[1]) * (u[0] - w[0]) + (w[0] - v[0]) * (u[1] - w[1]);
    if (Math.abs(den) < 1e-12) continue;
    const x = ((v[1] - w[1]) * (a - w[0]) + (w[0] - v[0]) * (b - w[1])) / den;
    const y = ((w[1] - u[1]) * (a - w[0]) + (u[0] - w[0]) * (b - w[1])) / den;
    if (x >= -1e-5 && y >= -1e-5 && x + y <= 1.00001) {
      const z = x * u[2] + y * v[2] + (1 - x - y) * w[2];
      best = side > 0 ? Math.max(best, z) : Math.min(best, z);
    }
  }
  return Number.isFinite(best) ? best : p.centre[axes[2]];
}

function seam(material, component, points, width = 0.002, side = 1, up = false, lift = 0.0014) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  points.forEach(([x, y], i) => {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const l = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const dx = -(next[1] - prev[1]) / l * width / 2, dy = (next[0] - prev[0]) / l * width / 2;
    for (const sign of [-1, 1]) {
      const px = x + sign * dx, py = y + sign * dy, z = surface(component, px, py, side, up) + side * lift;
      p.positions.push(...(up ? [px, z, py] : [px, py, z])); p.normals.push(...(up ? [0, side, 0] : [0, 0, side]));
      p.uvs.push((sign + 1) / 2, i / Math.max(1, points.length - 1));
    }
    if (i) { const a = i * 2 - 2; const flip = (side > 0) !== up; p.indices.push(...(flip ? [a, a + 2, a + 3, a, a + 3, a + 1] : [a, a + 3, a + 2, a, a + 1, a + 3])); }
  });
  p.box = bounds(p.positions); allParts().push(p); return p;
}

function patch(material, component, x, y, w, h, { tile, side = 1, lift = 0.0017, nx = 1, ny = 1 } = {}) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const px = x + (i / nx - 0.5) * w, py = y + (j / ny - 0.5) * h;
    p.positions.push(px, py, surface(component, px, py, side) + side * lift); p.normals.push(0, 0, side);
    p.uvs.push(tile ? (tile[0] + tile[2] * i / nx) / 512 : i / nx, tile ? (tile[1] + tile[3] * (1 - j / ny)) / 512 : 1 - j / ny);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 2, d = a + nx + 1;
    p.indices.push(...(side > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  p.box = bounds(p.positions); allParts().push(p); return p;
}

function stud(material, x, y, z, radius = 0.003, side = 1, seg = 8) {
  const p = { material, positions: [x, y, z + side * radius * 0.18], normals: [0, 0, side], uvs: [0.5, 0.5], indices: [] };
  for (let i = 0; i < seg; i++) {
    const a = i * Math.PI * 2 / seg; p.positions.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius, z);
    p.normals.push(0, 0, side); p.uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    p.indices.push(...(side > 0 ? [0, i + 1, (i + 1) % seg + 1] : [0, (i + 1) % seg + 1, i + 1]));
  }
  p.box = bounds(p.positions); allParts().push(p); return p;
}

function rectangleSeam(mat, p, x, y, w, h, side = 1, width = 0.002) {
  return seam(mat, p, [[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2], [x - w / 2, y + h / 2]], width, side);
}

function fitExactly(row) {
  const ps = allParts(), b = bounds(ps.flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (b.max[k] - b.min[k]));
  const origin = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      n.forEach((v, k) => p.normals[i + k] = v);
    }
    p.box = bounds(p.positions);
  }
  const count = ps.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`${row.short}: ${count} points exceeds the bundle limit`);
}

export default async function make(row) {
  const source = sourceParts(row.short), cs = source.parts;
  const traveller = row.short.includes('traveller'), pilot = row.short.includes('aircraft-pilot');
  const active = row.short.includes('-002-'), s = row.h / 1.75, torso = cs[13];
  const clothColor = torso.colors.slice(0, 3), navyColor = cs[0].colors.slice(0, 3);
  const skinColor = cs[37].colors.slice(0, 3), hairColor = cs[40].colors.slice(0, 3);
  const ivoryPart = cs.find(p => p.palette[0][0] === '218,204,175');
  const ivoryColor = ivoryPart.colors.slice(0, 3), bluePart = cs.find(p => p.palette[0][0] === '85,109,118');
  const blueColor = bluePart.colors.slice(0, 3), whiteLinear = PALETTE.white.map(linear);
  const materials = [], materialMap = new Map();
  function getMaterial(color) {
    const k = key(color); if (materialMap.has(k)) return materialMap.get(k);
    const fabric = k === key(clothColor) || k === key(navyColor), leather = color.map(v => Math.round(v * 255)).join(',') === '154,108,62';
    const name = k === key(clothColor) ? 'Original clothing and matching equipment' : k === key(navyColor) ? 'Original navy trousers and shoes' : k === key(skinColor) ? 'Original skin' : k === key(hairColor) ? 'Original hair' : k === key(ivoryColor) ? 'Original ivory details' : k === key(blueColor) ? 'Original blue-grey fittings' : leather ? 'Original warm tan satchel leather' : 'Original accent ' + color.map(v => Math.round(v * 255)).join('/');
    const i = materials.length;
    materials.push({ name, color: [...color.map((v, j) => fabric || leather ? v / whiteLinear[j] : v), 1], ...(fabric || leather ? { texture: leather ? 1 : 0 } : {}) });
    materialMap.set(k, i); return i;
  }
  const add = m => { materials.push(m); return materials.length - 1; };
  const cloth = getMaterial(clothColor), navy = getMaterial(navyColor), ivory = getMaterial(ivoryColor), blue = getMaterial(blueColor);
  const stitch = add({ name: 'Tailoring thread in original clothing hue', color: [...clothColor.map(v => v * 0.79), 1] });
  const edge = add({ name: 'Raised piping in original clothing hue', color: [...clothColor.map(v => v * 1.065), 1] });
  const navySeam = add({ name: 'Navy trouser stitching', color: [...navyColor.map(v => v * 1.25), 1] });
  const dark = add({ name: 'Dark navy rubber and zipper teeth', color: [...navyColor.map(v => v * 0.7), 1] });
  const brass = add({ name: 'Small matte brass fittings', color: [...PALETTE.brass.map(linear), 1] });
  const steel = add({ name: 'Brushed fittings in original blue-grey', color: [...blueColor.map((v, i) => v / whiteLinear[i]), 1], texture: 1 });
  const print = add({ name: 'Shared Korean labels and travel papers', texture: 2 });
  const hairLine = add({ name: 'Subtle strands in original hair hue', color: [...hairColor.map(v => v * 1.12), 1] });
  const coating = add({ name: 'Hard case and clipboard, exact original clothing colour', color: [...clothColor.map((v, i) => v / whiteLinear[i]), 1], texture: 1 });
  for (const p of cs) {
    const oneColor = p.palette.length === 1, axisBox = p.positions.length / 3 === 24 && p.indices.length === 36;
    if (oneColor && axisBox && Math.min(...p.size) > 0.012) {
      const hardCase = key(p.colors.slice(0, 3)) === key(clothColor) && ((traveller && p.centre[1] < 0.8) || (pilot && p.size[0] > 0.3 && p.centre[2] > 0.2));
      const material = hardCase ? coating : getMaterial(p.colors.slice(0, 3));
      rb(material, ...p.centre, p.size[0], p.size[1], p.size[2], Math.min(0.012, ...p.size.map(v => v * 0.12)), traveller && p.size[1] > 0.28 ? 2 : 1);
    } else preserve(p, getMaterial);
  }
  const [cx, cy] = torso.centre, [tw, th] = torso.size;
  const y0 = torso.min[1], y1 = torso.max[1];
  // Front zip/placket, soft hem, pocket with a pen, back yoke and tailoring.
  seam(stitch, torso, [[cx, y0 + 0.035 * s], [cx, cy], [cx, y1 - 0.022 * s]], 0.0025 * s);
  for (const y of [y0 + 0.077 * s, y0 + 0.132 * s, y0 + 0.187 * s]) stud(traveller ? steel : brass, cx + 0.012 * s, y, surface(torso, cx + 0.012 * s, y) + 0.002, 0.0032 * s);
  for (const side of [-1, 1]) {
    seam(stitch, torso, [-0.36, -0.18, 0, 0.18, 0.36].map(t => [cx + tw * t, y0 + 0.026 * s + Math.abs(t) * 0.012]), 0.002 * s, side);
    seam(stitch, torso, [-0.32, 0, 0.32].map(t => [cx + tw * t, y1 - 0.066 * s - Math.abs(t) * 0.022]), 0.002 * s, side);
  }
  seam(stitch, torso, [[cx, y0 + 0.04 * s], [cx, cy], [cx, y1 - 0.075 * s]], 0.0018 * s, -1);
  const px = cx + tw * 0.245, py = cy + th * 0.12, pw = tw * 0.19, ph = th * 0.17;
  seam(stitch, torso, [[px - pw / 2, py + ph / 2], [px - pw / 2, py - ph / 2], [px, py - ph * 0.61], [px + pw / 2, py - ph / 2], [px + pw / 2, py + ph / 2]], 0.002 * s);
  patch(stitch, torso, px, py + ph * 0.30, pw, 0.003 * s);
  patch(blue, torso, px + pw * 0.21, py + ph * 0.35, 0.005 * s, 0.036 * s);
  stud(steel, px + pw * 0.21, py + ph * 0.53, surface(torso, px + pw * 0.21, py + ph * 0.53) + 0.002, 0.0025 * s);
  const badge = cs.find(p => p.material === 2 && p.positions.length / 3 === 24 && p.size[0] > 0.08 && p.size[0] < 0.10 && p.size[1] < 0.08 && p.centre[1] > 1.1);
  patch(print, badge, badge.centre[0], badge.centre[1], badge.size[0] * 0.93, badge.size[1] * 0.86, { tile: TILES[traveller ? 'traveller' : pilot ? 'pilot' : 'driver'] });
  // Trouser crease and seam, with lace strips projected onto each original shoe.
  for (const i of [1, 7]) {
    const leg = cs[i], foot = cs[i - 1], x = leg.centre[0];
    seam(navySeam, leg, [[x, leg.min[1] + 0.07 * s], [x, leg.centre[1]], [x, leg.max[1] - 0.05 * s]], 0.0015 * s);
    seam(navySeam, leg, [[x, leg.min[1] + 0.07 * s], [x, leg.centre[1]], [x, leg.max[1] - 0.05 * s]], 0.0013 * s, -1);
    for (const z of [foot.centre[2] + 0.018 * s, foot.centre[2] + 0.043 * s, foot.centre[2] + 0.067 * s]) {
      seam(steel, foot, [[foot.centre[0] - 0.024 * s, z], [foot.centre[0] + 0.024 * s, z]], 0.0021 * s, 1, true);
    }
    seam(dark, foot, [-0.33, 0, 0.33].map(t => [foot.centre[0] + foot.size[0] * t, foot.min[1] + 0.026 * s]), 0.0032 * s);
    seam(navySeam, foot, [-0.30, -0.15, 0, 0.15, 0.30].map(t => [foot.centre[0] + foot.size[0] * t, foot.centre[2] + 0.081 * s - Math.abs(t) * 0.020 * s]), 0.0018 * s, 1, true);
  }
  const hips = cs[12], beltY = Math.min(y0 - 0.023 * s, hips.centre[1] + 0.018 * s);
  for (const side of [-1, 1]) {
    seam(navySeam, hips, [-0.35, -0.18, 0, 0.18, 0.35].map(t => [hips.centre[0] + hips.size[0] * t, beltY]), 0.0024 * s, side);
    for (const q of [-0.27, 0.27]) patch(navySeam, hips, hips.centre[0] + hips.size[0] * q, beltY, 0.0055 * s, 0.022 * s, { side, nx: 1, ny: 2 });
  }
  rectangleSeam(brass, hips, hips.centre[0], beltY - 0.0005 * s, 0.018 * s, 0.010 * s, 1, 0.0018 * s);
  for (const q of [-0.23, 0.23]) {
    const x = hips.centre[0] + hips.size[0] * q;
    seam(navySeam, hips, [[x - 0.034 * s, beltY - 0.025 * s], [x + 0.034 * s, beltY - 0.025 * s]], 0.0017 * s, -1);
  }
  // Keep the original face, adding very small eye highlights and hair parting only.
  for (const eye of source.json.nodes.filter(n => n.name?.startsWith('eye.'))) {
    stud(ivory, eye.translation[0] - 0.0024 * s, eye.translation[1] + 0.004 * s, eye.translation[2] + 0.0015 * s, 0.00155 * s, 1, 6);
  }
  const hair = cs[40];
  seam(hairLine, hair, [[hair.centre[0] - 0.027 * s, hair.centre[1] + 0.012 * s], [hair.centre[0] - 0.018 * s, hair.centre[1] + 0.030 * s], [hair.centre[0] - 0.008 * s, hair.max[1] - 0.012 * s]], 0.0018 * s);
  // Cuff stitching follows the same original arm pose in all variants.
  for (const i of [16, 27]) {
    const cuff = cs[i];
    seam(stitch, cuff, [-0.30, 0, 0.30].map(t => [cuff.centre[0] + cuff.size[0] * t, cuff.centre[1] - cuff.size[1] * 0.22]), 0.002 * s);
  }

  if (traveller) {
    seam(stitch, torso, [[cx - 0.074 * s, y1 - 0.026 * s], [cx - 0.040 * s, y1 - 0.041 * s], [cx, y1 - 0.048 * s], [cx + 0.040 * s, y1 - 0.041 * s], [cx + 0.074 * s, y1 - 0.026 * s]], 0.0025 * s);
    patch(steel, torso, cx + 0.003 * s, cy + 0.091 * s, 0.008 * s, 0.017 * s);
    patch(dark, torso, cx + 0.003 * s, cy + 0.090 * s, 0.003 * s, 0.008 * s, { lift: 0.0022 });
    const wrist = cs[18], wx = wrist.centre[0], wy = wrist.centre[1] + 0.020 * s;
    patch(blue, wrist, wx, wy, 0.060 * s, 0.013 * s, { nx: 3, lift: 0.0018 });
    const watchZ = surface(wrist, wx, wy) + 0.003 * s;
    stud(steel, wx, wy, watchZ, 0.011 * s, 1, 12);
    stud(ivory, wx, wy, watchZ + 0.0008 * s, 0.0085 * s, 1, 12);
    patch(dark, wrist, wx, wy + 0.002 * s, 0.0015 * s, 0.008 * s, { lift: 0.0042 * s });
    const backpack = cs.find(p => p.material === 0 && p.positions.length / 3 === 24 && key(p.colors.slice(0, 3)) === key(clothColor) && p.centre[2] < 0);
    const backPocket = cs.find(p => p.material === 0 && p.positions.length / 3 === 24 && key(p.colors.slice(0, 3)) === key(ivoryColor) && p.centre[2] < 0);
    const suitcase = cs.find(p => p.material === 0 && p.positions.length / 3 === 24 && key(p.colors.slice(0, 3)) === key(clothColor) && p.centre[1] < 0.8);
    rectangleSeam(stitch, backpack, backpack.centre[0], backpack.centre[1], backpack.size[0] * 0.86, backpack.size[1] * 0.88, -1, 0.0025 * s);
    rectangleSeam(stitch, backPocket, backPocket.centre[0], backPocket.centre[1], backPocket.size[0] * 0.90, backPocket.size[1] * 0.85, -1, 0.0018 * s);
    patch(print, backPocket, backPocket.centre[0], backPocket.centre[1], backPocket.size[0] * 0.82, backPocket.size[1] * 0.83, { tile: TILES.backpack, side: -1 });
    rectangleSeam(edge, backpack, backpack.centre[0], backpack.centre[1], backpack.size[0] * 0.94, backpack.size[1] * 0.94, -1, 0.0022 * s);
    seam(steel, backpack, [[backpack.min[0] + 0.020 * s, backpack.max[1] - 0.030 * s], [backpack.max[0] - 0.020 * s, backpack.max[1] - 0.030 * s]], 0.003 * s, -1);
    stud(brass, backpack.max[0] - 0.027 * s, backpack.max[1] - 0.038 * s, backpack.min[2] - 0.002, 0.004 * s, -1);
    // Sewn carry loop at the top of the existing pack, in the original strap colour.
    const loopZ = backpack.centre[2] - 0.016 * s;
    for (const sign of [-1, 1]) rb(blue, backpack.centre[0] + sign * 0.043 * s, backpack.max[1] + 0.014 * s, loopZ, 0.011 * s, 0.034 * s, 0.014 * s, 0.003);
    rb(blue, backpack.centre[0], backpack.max[1] + 0.029 * s, loopZ, 0.094 * s, 0.012 * s, 0.014 * s, 0.004);
    // Ribs, zipper, riveted corners and a small luggage label retain the case's original colour.
    rectangleSeam(stitch, suitcase, suitcase.centre[0], suitcase.centre[1], suitcase.size[0] * 0.88, suitcase.size[1] * 0.91, 1, 0.0026 * s);
    rectangleSeam(stitch, suitcase, suitcase.centre[0], suitcase.centre[1], suitcase.size[0] * 0.88, suitcase.size[1] * 0.91, -1, 0.0026 * s);
    for (const q of [-0.24, 0, 0.24]) seam(edge, suitcase, [[suitcase.centre[0] + suitcase.size[0] * q, suitcase.min[1] + 0.034 * s], [suitcase.centre[0] + suitcase.size[0] * q, suitcase.max[1] - 0.036 * s]], 0.0055 * s, -1);
    for (const q of [-0.24, 0, 0.24]) seam(edge, suitcase, [[suitcase.centre[0] + suitcase.size[0] * q, suitcase.min[1] + 0.034 * s], [suitcase.centre[0] + suitcase.size[0] * q, suitcase.max[1] - 0.036 * s]], 0.007 * s, 1, false, 0.0022 * s);
    patch(print, suitcase, suitcase.centre[0] + 0.020 * s, suitcase.centre[1] + 0.063 * s, 0.106 * s, 0.064 * s, { tile: TILES.luggage, lift: 0.002 });
    for (const sign of [-1, 1]) {
      stud(steel, suitcase.centre[0] + sign * suitcase.size[0] * 0.38, suitcase.min[1] + 0.026 * s, suitcase.max[2] + 0.001, 0.0035 * s);
      stud(steel, suitcase.centre[0] + sign * suitcase.size[0] * 0.27, suitcase.max[1] - 0.021 * s, suitcase.max[2] + 0.001, 0.0035 * s);
    }
    patch(steel, suitcase, suitcase.max[0] - 0.025 * s, suitcase.max[1] - 0.040 * s, 0.009 * s, 0.021 * s, { lift: 0.0027 });
    patch(dark, suitcase, suitcase.max[0] - 0.025 * s, suitcase.max[1] - 0.040 * s, 0.003 * s, 0.010 * s, { lift: 0.0031 });
    const wheels = cs.filter(p => p.material === 1 && p.centre[1] < 0.5);
    for (const wheel of wheels) stud(steel, wheel.centre[0], wheel.centre[1], wheel.max[2] + 0.001, 0.011 * s);
    const straps = cs.filter(p => p.material === 1 && p.size[1] > 0.35);
    for (const strap of straps) {
      rectangleSeam(steel, strap, strap.centre[0], y0 + 0.105 * s, 0.027 * s, 0.022 * s, 1, 0.0026 * s);
    }
    const hand = source.json.nodes.find(n => n.name === 'grip.right').translation;
    rb(ivory, hand[0] - 0.066 * s, suitcase.max[1] + 0.031 * s, hand[2] + 0.011 * s, 0.034 * s, 0.049 * s, 0.006 * s, 0.003);
    const tile = TILES.luggage;
    const label = decal(print, hand[0] - 0.066 * s, suitcase.max[1] + 0.031 * s, hand[2] + 0.0145 * s, 0.030 * s, 0.043 * s, '+z');
    label.uvs = label.uvs.map((v, i) => (tile[i % 2] + tile[2 + i % 2] * v) / 512);
  } else {
    const capBadge = cs.find(p => p.material === 0 && p.positions.length / 3 === 24 && key(p.colors.slice(0, 3)) === key(ivoryColor) && p.centre[1] > 1.60);
    patch(print, capBadge, capBadge.centre[0], capBadge.centre[1], capBadge.size[0] * 0.95, capBadge.size[1] * 0.88, { tile: TILES[pilot ? 'capPilot' : 'capTrain'] });
    const cap = cs.find(p => p.material === 0 && p.size[0] > 0.30 && p.size[1] > 0.15 && p.size[1] < 0.18 && p.centre[1] > 1.6);
    seam(stitch, cap, [-0.32, -0.16, 0, 0.16, 0.32].map(t => [cap.centre[0] + cap.size[0] * t, cap.centre[1] - 0.031 * s]), 0.0017 * s, -1);
    seam(stitch, cap, [[cap.centre[0], cap.centre[1] - 0.030 * s], [cap.centre[0], cap.centre[1] + 0.018 * s], [cap.centre[0], cap.max[1] - 0.012 * s]], 0.0015 * s, -1);
    for (const sign of [-1, 1]) seam(stitch, torso, [[cx + sign * tw * 0.30, y1 - 0.095 * s], [cx + sign * tw * 0.27, cy + 0.035 * s], [cx + sign * tw * 0.25, y0 + 0.055 * s]], 0.0016 * s, -1);
    // Epaulettes and two tiny brass rank bars follow the existing shoulder caps.
    for (const i of [15, 26]) {
      const shoulder = cs[i], x = shoulder.centre[0], y = shoulder.centre[1] + shoulder.size[1] * 0.17;
      patch(stitch, shoulder, x, y, 0.055 * s, 0.026 * s, { nx: 2 });
      for (const dx of pilot ? [-0.016, 0, 0.016] : active ? [-0.012, 0.012] : [0]) patch(brass, shoulder, x + dx * s, y, 0.005 * s, 0.020 * s, { lift: 0.0022, ny: 2 });
    }
    for (const i of [18, 29]) {
      const cuff = cs[i];
      for (const dy of [-0.012, 0.003]) patch(brass, cuff, cuff.centre[0], cuff.centre[1] + dy * s, 0.047 * s, 0.003 * s, { nx: 2 });
    }
    if (pilot) {
      const paper = cs.find(p => p.material === 0 && p.positions.length / 3 === 24 && key(p.colors.slice(0, 3)) === key(ivoryColor) && p.size[0] > 0.25);
      const board = cs.find(p => p.material === 0 && p.positions.length / 3 === 24 && key(p.colors.slice(0, 3)) === key(clothColor) && p.size[0] > 0.30 && p.centre[2] > 0.2);
      // Retain the two/three original blue rules beneath the printed checklist.
      patch(print, paper, paper.centre[0], paper.centre[1], paper.size[0] * 0.97, paper.size[1] * 0.96, { tile: active ? TILES.checklistActive : TILES.checklist, lift: 0.0118 * s });
      rb(steel, board.centre[0], board.max[1] - 0.012 * s, board.max[2] + 0.002 * s, 0.065 * s, 0.023 * s, 0.008 * s, 0.003);
      stud(brass, board.centre[0] - 0.023 * s, board.max[1] - 0.010 * s, board.max[2] + 0.0065 * s, 0.0025 * s);
      stud(brass, board.centre[0] + 0.023 * s, board.max[1] - 0.010 * s, board.max[2] + 0.0065 * s, 0.0025 * s);
      rb(steel, board.centre[0], board.max[1] - 0.012 * s, board.min[2] - 0.002 * s, 0.065 * s, 0.022 * s, 0.008 * s, 0.003);
      for (const sign of [-1, 1]) stud(steel, board.centre[0] + sign * board.size[0] * 0.40, board.max[1] - 0.016 * s, board.min[2] - 0.0015 * s, 0.0032 * s, -1);
      rectangleSeam(edge, board, board.centre[0], board.centre[1], board.size[0] * 0.95, board.size[1] * 0.94, 1, 0.0017 * s);
      const satchel = cs.find(p => p.palette[0][0] === '154,108,62');
      const tanStitch = add({ name: 'Warm tan satchel seam', color: [...satchel.colors.slice(0, 3).map(v => v * 0.78), 1] });
      rectangleSeam(tanStitch, satchel, satchel.centre[0], satchel.centre[1], satchel.size[0] * 0.85, satchel.size[1] * 0.86, 1, 0.0019 * s);
      seam(tanStitch, satchel, [[satchel.min[0] + 0.009 * s, satchel.max[1] - 0.040 * s], [satchel.max[0] - 0.009 * s, satchel.max[1] - 0.040 * s]], 0.0023 * s);
      stud(brass, satchel.centre[0], satchel.max[1] - 0.045 * s, satchel.max[2] + 0.002, 0.005 * s);
      seam(tanStitch, satchel, [[satchel.min[0] + 0.012 * s, satchel.min[1] + 0.010 * s], [satchel.max[0] - 0.012 * s, satchel.min[1] + 0.010 * s]], 0.002 * s, -1);
    } else {
      const radio = cs.find(p => p.material === 0 && p.positions.length / 3 === 24 && key(p.colors.slice(0, 3)) === key(blueColor) && p.centre[1] < 1.1);
      const screen = cs.find(p => p.palette[0][0] === '124,177,188');
      for (let i = 0; i < 4; i++) patch(dark, radio, radio.centre[0], radio.min[1] + (0.025 + i * 0.010) * s, 0.052 * s, 0.0022 * s);
      for (const dx of [-0.016, 0.016]) stud(brass, radio.centre[0] + dx * s, radio.centre[1] + 0.013 * s, radio.max[2] + 0.001, 0.0032 * s);
      seam(ivory, screen, [[screen.min[0] + 0.009 * s, screen.centre[1]], [screen.max[0] - 0.009 * s, screen.centre[1]]], 0.002 * s);
      seam(ivory, screen, [[screen.max[0] - 0.017 * s, screen.min[1] + 0.009 * s], [screen.max[0] - 0.017 * s, screen.max[1] - 0.009 * s]], 0.002 * s);
      cylinder(dark, radio.min[0] + 0.019 * s, radio.max[1] + 0.005 * s, radio.centre[2], 0.009 * s, 0.013 * s, { axis: 'y', seg: 8, res: 1 });
      decal(dark, radio.max[0] + 0.001 * s, radio.centre[1] + 0.030 * s, radio.centre[2], 0.026 * s, 0.038 * s, '+x');
      decal(steel, radio.max[0] + 0.0015 * s, radio.centre[1] + 0.030 * s, radio.centre[2], 0.020 * s, 0.021 * s, '+x');
      rb(blue, radio.centre[0], radio.centre[1] + 0.022 * s, radio.min[2] - 0.005 * s, 0.022 * s, 0.085 * s, 0.010 * s, 0.003);
      stud(steel, radio.centre[0], radio.centre[1] + 0.056 * s, radio.min[2] - 0.0105 * s, 0.0030 * s, -1);
      rectangleSeam(steel, radio, radio.centre[0], radio.centre[1], radio.size[0] * 0.90, radio.size[1] * 0.92, -1, 0.002 * s);
    }
  }
  fitExactly(row);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.22, far: 0.12 } };
}
