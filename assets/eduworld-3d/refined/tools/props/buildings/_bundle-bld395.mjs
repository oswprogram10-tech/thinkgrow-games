import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { original, coloredParts, connectedParts, bounds } from './_bundle-bld395-source.mjs';

// Preserve the catalog mesh's architectural forms rather than approximating its landmarks.
// The shared source reader only reads this bundle's four supplied original GLBs.
const RGBA = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const LABELS = ['숭례문', '기자의 대피라미드', '치첸이트사 엘 카스티요', '사그라다 파밀리아'];
let labelAtlas;
function atlas() {
  return labelAtlas ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${LABELS.map((text, i) => `
    <rect x="0" y="${i * 64}" width="256" height="64" fill="#543b29"/>
    <rect x="3" y="${i * 64 + 3}" width="250" height="58" rx="2" fill="none" stroke="#d9b36b" stroke-width="2"/>
    <text x="128" y="${i * 64 + 33}" fill="#ffe2a1" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 0 ? 29 : 18}">${text}</text>
    <text x="128" y="${i * 64 + 51}" fill="#e0c99b" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10">문화유산 · ${10 + i}</text>`).join('')}</svg>`, 256, 256);
}
function label(material, index, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  for (let i = 1; i < p.uvs.length; i += 2) p.uvs[i] = (index + p.uvs[i]) / 4;
  return p;
}
function surface(material, points, uv = null) {
  const a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1, indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: points.flat(), normals: points.flatMap(() => n.map(v => v / length)),
    uvs: uv || points.flatMap(([x, y]) => [x, y]), indices, box: bounds(points.flat()) };
  allParts().push(p); return p;
}

// Sharing positions only on the rounded roof ribs preserves every curve and tile line,
// while removing the original triangle-by-triangle duplicates and averaging their normals.
function smoothWeld(part) {
  const map = new Map(), positions = [], normals = [], uvs = [], remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), key = p.map(v => v.toFixed(5)).join(',');
    if (!map.has(key)) { map.set(key, positions.length / 3); positions.push(...p); normals.push(0, 0, 0); uvs.push(0, 0); }
    const v = map.get(key); remap[i] = v;
    for (let k = 0; k < 3; k++) normals[v * 3 + k] += part.normals[i * 3 + k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(...normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= len;
  }
  return { ...part, positions, normals, uvs, indices: part.indices.map(i => remap[i]) };
}

// The original tower windows are 748 thin rectangular solids. Keep both broad faces
// at the original coordinates; their invisible narrow edges cost thousands of points.
function windowFaces(part) {
  for (const window of connectedParts(part)) {
    const { min, max } = window.box, size = max.map((v, i) => v - min[i]);
    const axis = size[0] < size[2] ? 0 : 2;
    for (const sign of [-1, 1]) {
      const c = min.map((v, i) => (v + max[i]) / 2), face = sign < 0 ? min[axis] : max[axis];
      if (axis === 2) {
        const p = surface(part.material, [[min[0], min[1], face], [max[0], min[1], face], [max[0], max[1], face], [min[0], max[1], face]]);
        if (sign < 0) { p.normals = p.normals.map(v => -v); p.indices.reverse(); }
      } else {
        const p = surface(part.material, [[face, min[1], max[2]], [face, min[1], min[2]], [face, max[1], min[2]], [face, max[1], max[2]]]);
        if (sign < 0) { p.normals = p.normals.map(v => -v); p.indices.reverse(); }
      }
    }
  }
}

function source(row, colors, names) {
  const data = original(row.short), groups = coloredParts(data);
  const scale = [row.w / (data.box.max[0] - data.box.min[0]), row.h / (data.box.max[1] - data.box.min[1]), row.d / (data.box.max[2] - data.box.min[2])];
  const center = [(data.box.min[0] + data.box.max[0]) / 2, data.box.min[1], (data.box.min[2] + data.box.max[2]) / 2];
  for (const part of groups) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] = (part.positions[i] - center[i % 3]) * scale[i % 3];
    part.box = bounds(part.positions);
  }
  const materials = groups.map((p, i) => ({ name: names[i], color: [...(colors[i] || p.color), 1] }));
  return { groups, materials };
}
function addSource(part, material) { part.material = material; allParts().push(part); }
function addMaterial(materials, name, color) { const i = materials.length; materials.push({ name, color }); return i; }
function atlasMaterial(materials) { const i = materials.length; materials.push({ name: 'Shared Korean heritage sign atlas', texture: 0 }); return i; }

function wallPlaque(frame, sign, index, x, y, z, w = 1.4, h = 0.4) {
  box(frame, x, y, z, w + 0.1, h + 0.1, 0.06);
  label(sign, index, x, y, z + 0.034, w, h);
}
function bench(wood, dark, x, z, y = 0.16, width = 1.45) {
  for (const dz of [-0.15, 0, 0.15]) box(wood, x, y + 0.48, z + dz, width, 0.07, 0.12);
  box(wood, x, y + 0.78, z - 0.2, width, 0.13, 0.07);
  for (const dx of [-width * 0.34, width * 0.34]) {
    box(dark, x + dx, y + 0.24, z, 0.07, 0.48, 0.35);
    box(dark, x + dx, y + 0.57, z - 0.2, 0.06, 0.5, 0.06);
  }
}
function lantern(dark, gold, x, y, z) {
  box(dark, x, y + 0.16, z - 0.12, 0.08, 0.08, 0.27);
  box(dark, x, y - 0.02, z, 0.27, 0.36, 0.22);
  box(gold, x, y - 0.02, z + 0.114, 0.19, 0.25, 0.015);
  box(dark, x, y + 0.18, z, 0.35, 0.06, 0.29);
}

export async function makeGate(row) {
  const { groups, materials } = source(row, [
    [.607, .548, .436], [.965, .887, .731], [.425, .38, .299], [.665, .424, .171],
    [.515, .177, .118], [.266, .444, .332], [.126, .188, .216], [.232, .327, .351],
  ], ['Taupe-grey coursed fortress stone', 'Pale arch ring and crenellations', 'Stone course recesses', 'Ochre timber platform',
    'Vermilion columns and rear boards', 'Dancheong green brackets', 'Slate-teal hipped roof surfaces', 'Slate-teal curved tile ribs']);
  groups.forEach((p, i) => addSource(i === 7 ? smoothWeld(p) : p, i));
  const dark = addMaterial(materials, 'Dark lacquer and lantern iron', RGBA(51, 34, 28));
  const gold = addMaterial(materials, 'Warm lantern glass and gold carving', RGBA(224, 168, 63));
  const sign = atlasMaterial(materials);
  // The two original hipped roofs, their unequal sizes, upturns and every tile rib are retained.
  // The halls remain open between the red front columns.
  wallPlaque(3, sign, 0, 0, 7.77, 1.646, 1.9, 0.5);
  for (const x of [-3.51, -2.34, -1.17, 1.17, 2.34, 3.51]) {
    box(3, x, 7.98, 1.62, 0.32, 0.09, 0.12);
    box(5, x, 7.89, 1.625, 0.22, 0.08, 0.13);
  }
  for (const x of [-4.31, 4.31]) lantern(dark, gold, x, 5.68, 2.16);
  // Open door leaves hinge at the center entrance marker, against the tunnel walls.
  // They run along the passage, leaving its large front-to-back arch fully open.
  for (const s of [-1, 1]) {
    box(dark, s * 1.17, 1.12, 0.85, 0.08, 2.12, 1.7);
    for (const y of [0.5, 1.78]) box(6, s * 1.195, y, 0.06, 0.1, 0.12, 0.16);
    for (const z of [0.22, 0.68, 1.15, 1.58]) box(3, s * 1.126, 1.12, z, 0.012, 1.88, 0.025);
  }
  // Plaques are proud of the masonry; neither projects a central bay around the tunnel.
  wallPlaque(2, sign, 0, -3.75, 1.82, 2.991, 1.48, 0.4);
  // Fine radial joints articulate the pale voussoirs without narrowing the large opening.
  for (const s of [-1, 1]) for (let i = 1; i < 12; i++) {
    const a = Math.PI * i / 12, delta = 0.0035;
    const at = (radius, angle) => [radius * Math.cos(angle), 2 + radius * Math.sin(angle), s * 3.054];
    const p = surface(0, [at(1.226, a - delta), at(1.435, a - delta), at(1.435, a + delta), at(1.226, a + delta)]);
    if (s < 0) { p.normals = p.normals.map(v => -v); p.indices.reverse(); }
  }
  // Repeat the quiet horizontal courses on the originally plain rear and side stonework.
  for (const y of [0.65, 1.3, 1.95, 2.6, 3.25, 3.9]) {
    const gap = y < 2.9 ? 1.32 : 0;
    if (gap) for (const s of [-1, 1]) box(2, s * 3.66, y, -2.955, 4.66, 0.018, 0.012);
    else box(2, 0, y, -2.955, 11.98, 0.018, 0.012);
    for (const s of [-1, 1]) box(2, s * 5.997, y, 0, 0.006, 0.018, 5.88);
  }
  return { materials, textures: [await atlas()], bake: { strength: 0.15 } };
}

export async function makeGiza(row) {
  const { groups, materials } = source(row, [[.593, .532, .416], [.651, .508, .258], [.755, .6, .368]],
    ['Taupe limestone plinth', 'Broad ochre-tan face bands', 'Broad warm sandstone face bands']);
  // Remove the original hairline joint rods, retaining the few broad alternating face bands.
  const plinth = connectedParts(groups[0]).find(p => p.box.min[1] < 0.001 && p.box.max[1] < 0.17);
  addSource(plinth, 0); addSource(groups[1], 1); addSource(groups[2], 2);
  const frame = addMaterial(materials, 'Aged bronze heritage plaque', RGBA(111, 73, 37));
  const sign = atlasMaterial(materials);
  // A small plaque follows the front slope without changing its angle or blocking its bands.
  const y = 2.05, z = 9 * (1 - (y - 0.16) / 11.2), angle = -Math.atan(9 / 11.2) * 180 / Math.PI;
  const panel = box(frame, 0, y, z + 0.046, 2.8, 0.66, 0.05);
  transform(panel, { rotX: angle, about: [0, y, z + 0.046] });
  const text = label(sign, 1, 0, y, z + 0.079, 2.63, 0.52);
  transform(text, { rotX: angle, about: [0, y, z + 0.079] });
  // Four small fixings finish the plaque; the pyramid itself keeps its broad, clean bands.
  for (const x of [-1.31, 1.31]) for (const dy of [-0.255, 0.255]) {
    const bolt = cylinder(2, x, y + dy, z + 0.087, 0.027, 0.018, { axis: 'z', seg: 8, res: 1 });
    transform(bolt, { rotX: angle, about: [0, y, z + 0.079] });
  }
  return { materials, textures: [await atlas()], bake: { strength: 0.15 } };
}

export async function makeCastillo(row) {
  const { groups, materials } = source(row, [[.603, .548, .445], [.755, .601, .373], [.946, .865, .686], [.138, .285, .238]],
    ['Grey stairs balustrades and plinth', 'Warm limestone terrace risers and cap', 'Cream terrace copings and low summit temple', 'Dark green temple door']);
  groups.forEach((p, i) => addSource(p, i));
  const carved = addMaterial(materials, 'Carved serpent stone', RGBA(188, 159, 111));
  const dark = addMaterial(materials, 'Carved shadow and bronze details', RGBA(86, 68, 47));
  const sign = atlasMaterial(materials);
  // All four original grey stair flights and both balustrades per flight stay intact.
  // Small serpent heads terminate those balustrades at ground level.
  for (let side = 0; side < 4; side++) for (const s of [-1, 1]) {
    const parts = [];
    parts.push(box(carved, s * 1.04, 0.43, 8.06, 0.3, 0.48, 0.57));
    parts.push(box(carved, s * 1.04, 0.3, 8.3, 0.34, 0.17, 0.33));
    parts.push(box(dark, s * 1.04, 0.52, 8.35, 0.16, 0.045, 0.016));
    for (const p of parts) transform(p, { rotY: side * 90 });
  }
  // The low, wide original temple sits directly on its top terrace; no extra podium tiers.
  for (const x of [-0.49, 0.49]) box(1, x, 7.91, 1.875, 0.14, 1.42, 0.09);
  box(1, 0, 8.65, 1.875, 1.12, 0.13, 0.09);
  for (const x of [-0.23, 0.23]) {
    box(carved, x, 7.95, 1.856, 0.035, 0.23, 0.025);
    for (const y of [7.42, 8.29]) box(dark, x, y, 1.85, 0.045, 0.045, 0.016);
  }
  wallPlaque(1, sign, 2, 0, 8.84, 1.9, 2.48, 0.27);
  // A low interpretive plate is mounted on the front-left balustrade's stone head.
  wallPlaque(carved, sign, 2, -1.04, 0.46, 8.366, 0.26, 0.09);
  for (const s of [-1, 1]) for (const z of [-1.15, 0, 1.15]) {
    box(1, s * 1.84, 8.55, z, 0.07, 0.24, 0.38);
    box(2, s * 1.883, 8.55, z, 0.025, 0.14, 0.22);
  }
  return { materials, textures: [await atlas()], bake: { strength: 0.15 } };
}

export async function makeSagrada(row) {
  const { groups, materials } = source(row, [
    [.602, .542, .433], [.948, .868, .69], [.75, .605, .385], [.138, .281, .239],
    [.275, .452, .335], [.52, .17, .115], [.712, .472, .146], [.985, .912, .754],
    [.174, .085, .045], [.631, .738, .694],
  ], ['Original taupe ground plate', 'Cream basilica walls and full-radius rounded spires', 'Ochre raised nave and portal carving',
    'Green window-dot columns', 'Green ceramic finials', 'Red ceramic finials', 'Gold finials and star', 'Central tower crown',
    'Dark carved double door', 'Original metal handles']);
  const shift = row.entrance.z - groups[8].box.max[2];
  groups.forEach((p, i) => {
    p.material = i;
    if (i === 3) return windowFaces(p);
    if (i === 2) {
      for (const component of connectedParts(p)) {
        if (component.box.min[2] > 5.9 && component.box.max[1] < 3) {
          for (let j = 2; j < component.positions.length; j += 3) component.positions[j] += shift;
          component.box = bounds(component.positions);
        }
        // Smooth only the small rounded entrance archivolt, retaining the fat spire profiles.
        addSource(component.positions.length / 3 > 500 ? smoothWeld(component) : component, i);
      }
      return;
    }
    if (i === 8 || i === 9) {
      for (let j = 2; j < p.positions.length; j += 3) p.positions[j] += shift;
      p.box = bounds(p.positions);
    }
    addSource(p, i);
  });
  const sign = atlasMaterial(materials);
  // The original eighteen conical spires, colored finials, green dots and raised rear nave stay unchanged.
  wallPlaque(2, sign, 3, 0, 3.18, 5.848, 2.8, 0.43);
  box(1, 0, 0.19, row.entrance.z + 0.24, 2.25, 0.06, 0.58);
  box(2, 0, 0.172, row.entrance.z + 0.48, 2.5, 0.024, 0.28);
  for (const s of [-1, 1]) {
    lantern(2, 6, s * 1.38, 2.63, 5.997);
    // Real flat stained-glass panes and narrow stone frames on the solid rear wall.
    box(3, s * 2.9, 2.1, -5.813, 0.68, 1.65, 0.026);
    for (const dx of [-0.39, 0.39]) box(1, s * 2.9 + dx, 2.1, -5.835, 0.09, 1.85, 0.07);
    for (const y of [1.18, 3.02]) box(1, s * 2.9, y, -5.835, 0.88, 0.09, 0.07);
    box(2, s * 2.9, 2.1, -5.856, 0.045, 1.65, 0.025);
    // Side lancets lie on the existing solid nave wall between its tower bases.
    box(3, s * 4.364, 2.08, -2.6, 0.025, 1.55, 0.64);
    for (const z of [-2.97, -2.23]) box(1, s * 4.39, 2.08, z, 0.07, 1.75, 0.08);
    for (const y of [1.21, 2.95]) box(1, s * 4.39, y, -2.6, 0.07, 0.08, 0.82);
    box(2, s * 4.431, 2.08, -2.6, 0.025, 1.55, 0.04);
  }
  bench(2, 8, 4.9, -5.7, 0.16, 1.35);
  bench(2, 8, -5.25, 4.72, 0.16, 1.35);
  for (const x of [-2.15, 2.15]) {
    cylinder(2, x, 0.32, 6.52, 0.2, 0.32, { seg: 8, res: 1 });
    cylinder(4, x, 0.65, 6.52, 0.24, 0.4, { seg: 8, bevel: 0.055, res: 1 });
  }
  box(2, 5.05, 0.46, 5.36, 0.36, 0.6, 0.36);
  box(8, 5.05, 0.772, 5.36, 0.4, 0.025, 0.4);
  box(8, 5.05, 0.65, 5.548, 0.22, 0.07, 0.018);
  return { materials, textures: [await atlas()], bake: { strength: 0.15 } };
}
