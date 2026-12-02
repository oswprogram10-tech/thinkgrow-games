// The three original beak-selection tables share construction, not colour assignments.
// Source components supply every main colour, part thickness, centre and beak shape.
import { allParts, roundedBox, cylinder, decal, box } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { originalParts, components } from './_bundle-prp302-source.mjs';

const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
const encode = colour => colour.map(v => Math.round(srgb(v) * 255));
const hex = colour => `#${colour.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normal = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };
const small = { seg: 1, res: 2, uv: 0.24 };

function bounds(part) {
  part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  return part;
}

function ellipsoid(material, center, size, segments = 12, rings = 8) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let row = 0; row <= rings; row++) for (let column = 0; column <= segments; column++) {
    const latitude = Math.PI * row / rings, angle = 2 * Math.PI * column / segments;
    const unit = [Math.sin(latitude) * Math.cos(angle), Math.cos(latitude), Math.sin(latitude) * Math.sin(angle)];
    p.positions.push(...unit.map((v, k) => center[k] + v * size[k] / 2));
    p.normals.push(...normal(unit.map((v, k) => v / size[k])));
    p.uvs.push(column / segments, row / rings);
    if (row < rings && column < segments) {
      const a = row * (segments + 1) + column, b = a + segments + 1;
      p.indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  allParts().push(bounds(p)); return p;
}

function torus(material, x, y, z, radius, tube, segments = 20, sides = 4) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let row = 0; row <= segments; row++) for (let column = 0; column <= sides; column++) {
    const a = 2 * Math.PI * row / segments, b = 2 * Math.PI * column / sides;
    const r = radius + tube * Math.cos(b);
    p.positions.push(x + r * Math.cos(a), y + tube * Math.sin(b), z + r * Math.sin(a));
    p.normals.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
    p.uvs.push(row / segments, column / sides);
    if (row < segments && column < sides) {
      const k = row * (sides + 1) + column;
      p.indices.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
    }
  }
  allParts().push(bounds(p)); return p;
}

function polygonPart(material, source) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let i = 0; i < source.indices.length; i += 3) {
    const triangle = source.indices.slice(i, i + 3).map(v => source.positions.slice(v * 3, v * 3 + 3));
    const n = normal(cross(triangle[1].map((v, k) => v - triangle[0][k]), triangle[2].map((v, k) => v - triangle[0][k])));
    const start = p.positions.length / 3;
    for (const vertex of triangle) {
      p.positions.push(...vertex); p.normals.push(...n); p.uvs.push(vertex[0] * 8, vertex[2] * 8);
    }
    p.indices.push(start, start + 1, start + 2);
  }
  allParts().push(bounds(p)); return p;
}

function ribbon(material, start, end, width, outward = [0, 1, 0]) {
  const direction = normal(end.map((v, k) => v - start[k])), side = normal(cross(outward, direction));
  const vertices = [[start, -1], [end, -1], [end, 1], [start, 1]];
  const p = { material, positions: vertices.flatMap(([v, sign]) => v.map((coordinate, k) => coordinate + sign * side[k] * width / 2)),
    normals: Array.from({ length: 4 }, () => outward).flat(), uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3], decal: true };
  allParts().push(bounds(p)); return p;
}

function foodCylinder(material, source) {
  const sourcePoints = Array.from({ length: source.positions.length / 3 }, (_, i) => source.positions.slice(i * 3, i * 3 + 3));
  const start = sourcePoints.at(-2), end = sourcePoints.at(-1);
  const axis = normal(end.map((v, k) => v - start[k])), length = Math.hypot(...end.map((v, k) => v - start[k]));
  const radial = normal([0, 1, 0].map((v, k) => v - axis[k] * axis[1])), tangent = normal(cross(radial, axis));
  const radius = Math.max(...sourcePoints.map(point => {
    const delta = point.map((v, k) => v - start[k]), along = dot(delta, axis);
    return Math.hypot(...delta.map((v, k) => v - along * axis[k]));
  }));
  const profile = [[0, -length / 2, -1], [radius * 0.85, -length / 2, -0.8], [radius, -length / 2 + radius * 0.35, 0],
    [radius, length / 2 - radius * 0.35, 0], [radius * 0.85, length / 2, 0.8], [0, length / 2, 1]];
  const center = start.map((v, k) => (v + end[k]) / 2), p = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (const [row, [r, y, ny]] of profile.entries()) for (let column = 0; column <= 8; column++) {
    const angle = 2 * Math.PI * column / 8, c = Math.cos(angle), s = Math.sin(angle);
    p.positions.push(...center.map((v, k) => v + y * axis[k] + r * (c * radial[k] + s * tangent[k])));
    p.normals.push(...normal(axis.map((v, k) => ny * v + (r ? 1 - Math.abs(ny) : 0) * (c * radial[k] + s * tangent[k]))));
    p.uvs.push(column / 8, row / (profile.length - 1));
    if (row < profile.length - 1 && column < 8) {
      const i = row * 9 + column; p.indices.push(i, i + 9, i + 1, i + 1, i + 9, i + 10);
    }
  }
  bounds(p);
  // Fit the smooth replacement to the measured original bounds, then rest it in the dish.
  const scale = source.size.map((v, k) => v / (p.box.max[k] - p.box.min[k]));
  const shiftY = 0.3466 - source.min[1];
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    p.positions[i + k] = source.min[k] + (p.positions[i + k] - p.box.min[k]) * scale[k] + (k === 1 ? shiftY : 0);
  }
  allParts().push(bounds(p));
  const surfacePoint = t => start.map((v, k) => v + (end[k] - v) * t + radial[k] * radius * 1.015 + (k === 1 ? shiftY : 0));
  return { surfacePoint, axis, radial, radius };
}

// Recover the original rotated box's orthogonal axes, retaining its thickness and angle.
function softOriginalBox(material, source, radius = 0.0015) {
  const points = Array.from({ length: source.positions.length / 3 }, (_, i) => source.positions.slice(i * 3, i * 3 + 3));
  const vectors = points.slice(1).map(p => p.map((v, k) => v - points[0][k])).filter(v => Math.hypot(...v) > 1e-6).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  let axes;
  for (const a of vectors) {
    for (const b of vectors) {
      if (Math.abs(dot(normal(a), normal(b))) > 0.0001) continue;
      const c = vectors.find(v => Math.abs(dot(normal(v), normal(a))) < 0.0001 && Math.abs(dot(normal(v), normal(b))) < 0.0001);
      if (c) { axes = [a, b, c]; break; }
    }
    if (axes) break;
  }
  if (!axes) return polygonPart(material, source);
  const lengths = axes.map(a => Math.hypot(...a)); axes = axes.map(normal);
  if (dot(cross(axes[0], axes[1]), axes[2]) < 0) axes[2] = axes[2].map(v => -v);
  const p = roundedBox(material, 0, 0, 0, ...lengths, radius, small);
  for (let i = 0; i < p.positions.length; i += 3) {
    const position = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = source.center[k] + dot(position, axes.map(a => a[k]));
      p.normals[i + k] = dot(n, axes.map(a => a[k]));
    }
  }
  return bounds(p);
}

async function labelAtlas(ivory) {
  const labels = ['새 부리 탐험', '먹이를 골라요', '씨앗 · 01', '벌레 · 02', '열매 · 03', '집게로 콕!',
    '길쭉 부리', '튼튼 부리', '넓적 부리', '살살 집어요', '관찰 · 비교 · 발견', '함께 탐구해요',
    '01', '02', '03', '사용 후 제자리에'];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${hex(encode(ivory))}"/>
    ${labels.map((text, i) => {
      const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
      return `<rect x="${x + 5}" y="${y + 6}" width="246" height="52" rx="13" fill="none" stroke="${hex(PALETTE.brass)}" stroke-width="2"/>
        <circle cx="${x + 17}" cy="${y + 32}" r="3" fill="#7d7770"/>
        <text x="${x + 133}" y="${y + 42}" font-family="sans-serif" font-size="${text.length > 9 ? 24 : 30}" font-weight="700" text-anchor="middle" fill="#3b4c4b">${text}</text>`;
    }).join('')}</svg>`, 512, 512);
}

function label(material, index, x, y, z, width, height, facing = 'up') {
  const p = decal(material, x, y, z, width, height, facing);
  const column = index % 2, row = Math.floor(index / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (column + p.uvs[i]) / 2;
    p.uvs[i + 1] = (row + p.uvs[i + 1]) / 8;
  }
  return p;
}

function exactCatalogBounds(row) {
  const parts = allParts();
  for (const p of parts) bounds(p);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const dimensions = [row.w, row.h, row.d], scale = dimensions.map((v, k) => v / (max[k] - min[k]));
  const center = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = normal(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    bounds(p);
    // Weld identical cap vertices and discard zero-area triangles without changing surfaces.
    const vertices = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const point = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...point, ...n, ...uv].map(v => Math.round(v * 1e8)).join(',');
      if (!vertices.has(key)) {
        vertices.set(key, positions.length / 3); positions.push(...point); normals.push(...n); uvs.push(...uv);
      }
      remap.push(vertices.get(key));
    }
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const triangle = p.indices.slice(i, i + 3).map(index => remap[index]);
      const a = positions.slice(triangle[0] * 3, triangle[0] * 3 + 3);
      const b = positions.slice(triangle[1] * 3, triangle[1] * 3 + 3);
      const c = positions.slice(triangle[2] * 3, triangle[2] * 3 + 3);
      if (Math.hypot(...cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k]))) > 1e-15) indices.push(...triangle);
    }
    const used = new Set(indices), compact = new Map();
    p.positions = []; p.normals = []; p.uvs = [];
    for (const index of used) {
      compact.set(index, p.positions.length / 3);
      p.positions.push(...positions.slice(index * 3, index * 3 + 3));
      p.normals.push(...normals.slice(index * 3, index * 3 + 3));
      p.uvs.push(...uvs.slice(index * 2, index * 2 + 2));
    }
    p.indices = indices.map(index => compact.get(index));
  }
}

export default async function make(row) {
  const source = originalParts(row.short), pieces = components(source);
  const variant = Number(row.short.slice(-3));
  const table = pieces.find(p => p.material === 0 && p.size[0] > 1.14);
  const top = pieces.find(p => p.material === 0 && p.size[0] > 1 && p.size[1] < 0.02);
  const rail = pieces.find(p => p.material === 0 && p.size[0] > 0.9 && p.size[0] < 1);
  const ivory = top.colour, woodColour = rail?.colour || pieces.find(p => p.material === 2 && p.center[0] > 0.29 && p.size[1] < 0.03).colour;
  const textures = [await paintTexture(encode(ivory), { size: 128, seed: 302, chips: 1 }),
    await paintTexture(PALETTE.white, { size: 128, seed: 304, chips: 1 }),
    await metalTexture(PALETTE.steel, { size: 128, seed: 306 }),
    await woodTexture({ base: encode(woodColour), grain: 0.023 }, { size: 128, seed: 308, marks: false }),
    await labelAtlas(ivory)];
  const materials = [], cache = new Map();
  function material(piece, kind = 'paint') {
    const metallic = source.json.materials[piece.material]?.pbrMetallicRoughness?.metallicFactor || 0;
    const attenuation = metallic > 0.3 ? 1 - metallic : 1;
    const key = `${piece.material}:${piece.colour.join(',')}:${kind}`;
    if (cache.has(key)) return cache.get(key);
    let texture = kind === 'top' ? 0 : kind === 'wood' ? 3 : metallic > 0.3 ? 2 : 1;
    const neutral = texture === 2 ? PALETTE.steel : PALETTE.white;
    const color = kind === 'top' || kind === 'wood' ? [1, 1, 1, 1]
      : [...piece.colour.map((v, k) => Math.min(1, v * attenuation / linear(neutral[k] / 255))), 1];
    const index = materials.length;
    materials.push({ name: `Original-${piece.material}-${kind}-${index}`, color, texture }); cache.set(key, index); return index;
  }
  const accent = material(table), topMat = material(top, 'top');
  const postSource = pieces.find(p => p.material === 1 && p.size[1] > 0.2 && p.size[0] < 0.03);
  const steel = material(postSource);
  const rubber = material(pieces.find(p => p.material === 0 && p.size[0] < 0.1));
  const darkSource = pieces.find(p => p.material === 2 && p.size[0] < 0.02) || pieces.find(p => p.material === 1 && Math.abs(p.size[0] - 0.045) < 0.0001);
  const dark = darkSource ? material(darkSource) : rubber;
  const labels = materials.length; materials.push({ name: 'Shared Korean activity labels', texture: 4 });
  const glint = materials.length; materials.push({ name: 'Ivory highlights', color: [...ivory, 1] });
  const fine = materials.length; materials.push({ name: 'Restrained edge and grip seams', color: [...table.colour.map(v => v * 0.76), 1] });

  // Preserve the original four 45 mm legs and 85 mm rubber feet.
  for (const p of pieces.filter(p => p.material === 0 && p.size[0] < 0.1)) {
    roundedBox(rubber, ...p.center, ...p.size, 0.006, small);
    for (const offset of [-0.011, 0.008]) decal(dark, p.center[0], p.center[1] + offset, p.center[2] + p.size[2] / 2 + 0.0002,
      p.size[0] * 0.73, 0.0018, '+z');
  }
  for (const p of pieces.filter(p => p.material === 1 && p.size[0] > 0.044 && p.size[0] < 0.046)) {
    roundedBox(material(p), ...p.center, ...p.size, 0.003, small);
    cylinder(steel, p.center[0], 0.224, p.center[2] + 0.0228, 0.005, 0.0015, { axis: 'z', seg: 8, res: 2 });
    decal(rubber, p.center[0], 0.224, p.center[2] + 0.02365, 0.0055, 0.001, '+z');
  }
  roundedBox(accent, ...table.center, ...table.size, 0.008, { ...small, res: 0.35 });
  roundedBox(topMat, ...top.center, ...top.size, 0.004, { ...small, res: 0.32, uv: 0.7 });
  // The ivory laminate remains ivory; a thin join line follows the original coloured edge.
  for (const sign of [-1, 1]) {
    box(fine, 0, 0.257, sign * 0.349, 1.124, 0.002, 0.0015);
    label(labels, sign > 0 ? 0 : 10, 0, 0.285, sign * 0.35035, 0.32, 0.039, sign > 0 ? '+z' : '-z');
    for (const x of [-0.535, 0.535]) cylinder(steel, x, 0.283, sign * 0.3504, 0.004, 0.0012, { axis: 'z', seg: 8, res: 2 });
  }

  // Three food wells stay at their original x/z centres, diameter and total height.
  const trays = pieces.filter(p => p.material === 0 && Math.abs(p.size[0] - 0.24) < 0.001).sort((a, b) => a.center[0] - b.center[0]);
  for (const [index, p] of trays.entries()) {
    cylinder(accent, p.center[0], 0.3355, p.center[2], 0.12, 0.021, { seg: 20, bevel: 0, res: 2 });
    torus(accent, p.center[0], 0.3463, p.center[2], 0.115, 0.0037, 20, 4);
    torus(fine, p.center[0], 0.3461, p.center[2], 0.1005, 0.0009, 20, 3);
    label(labels, index + 2, p.center[0], 0.32575, 0.284, 0.19, 0.046);
  }

  // Real post sockets, a front screw and small identification tabs anchor every mechanism.
  const posts = pieces.filter(p => p.material === 1 && p.size[0] < 0.031 && p.size[1] > 0.2 && Math.abs(p.center[2]) < 0.2);
  for (const [index, p] of posts.entries()) {
    cylinder(material(p), ...p.center, p.size[0] / 2, p.size[1], { seg: 12, res: 2 });
    cylinder(steel, p.center[0], 0.328, p.center[2], p.size[0] * 0.85, 0.006, { seg: 12, res: 2 });
    cylinder(rubber, p.center[0], 0.332, p.center[2] + p.size[0] * 0.72, 0.003, 0.0012, { axis: 'z', seg: 8, res: 2 });
    label(labels, 12 + index, p.center[0], 0.326, p.center[2] - 0.053, 0.066, 0.026);
  }

  // Original foods: five seeds, five worms, five broad pods, in the same dishes.
  for (const p of pieces.filter(p => p.material === 2 && p.center[1] < 0.4)) {
    const m = material(p), position = [...p.center];
    position[1] = 0.3466 + p.size[1] / 2;
    if (p.center[0] < -0.2) {
      ellipsoid(m, position, p.size, 8, 4);
      decal(glint, position[0] - 0.003, position[1] + p.size[1] * 0.48, position[2], 0.002, 0.009);
    } else if (p.center[0] < 0.2) {
      const food = foodCylinder(m, p);
      for (const t of [0.3, 0.65]) {
        const center = food.surfacePoint(t), side = normal(cross(food.radial, food.axis));
        ribbon(dark, center.map((v, k) => v - side[k] * 0.0025), center.map((v, k) => v + side[k] * 0.0025), 0.0011, food.radial);
      }
    } else {
      const food = foodCylinder(m, p);
      ribbon(glint, food.surfacePoint(0.13), food.surfacePoint(0.87), 0.0012, food.radial);
    }
  }

  if (variant === 1) {
    const arms = pieces.filter(p => p.material === 1 && p.center[1] > 0.53 && p.size[0] > 0.03 && p.size[2] > 0.1);
    for (const arm of arms) softOriginalBox(material(arm), arm, 0.0018);
    for (const [index, p] of posts.entries()) {
      // Pivot pin links the two distinct original tweezer arms to their support.
      const arm = arms[index * 2], brass = material(arm);
      const postTop = p.max[1];
      cylinder(steel, p.center[0], (postTop + 0.586) / 2, -0.14, p.size[0] / 2, 0.586 - postTop + 0.002, { seg: 12, res: 2 });
      cylinder(brass, p.center[0], 0.585, -0.136, 0.006, 0.028, { axis: 'x', seg: 10, res: 2 });
      cylinder(steel, p.center[0] + 0.015, 0.585, -0.136, 0.0044, 0.002, { axis: 'x', seg: 8, res: 2 });
      label(labels, 5, p.center[0], 0.326, -0.263, 0.17, 0.036);
    }
  } else {
    const heads = pieces.filter(p => p.material === 2 && p.size[1] > 0.13).sort((a, b) => a.center[0] - b.center[0]);
    const beaks = pieces.filter(p => p.material === 2 && p.size[2] > 0.15 && p.size[1] < 0.1).sort((a, b) => a.center[0] - b.center[0]);
    for (const [index, p] of heads.entries()) {
      ellipsoid(material(p), p.center, p.size, 12, 8);
      const beak = beaks[index]; polygonPart(material(beak), beak);
      const mouth = materials.length;
      materials.push({ name: `Original beak shaded mouth ${index + 1}`, color: [...beak.colour.map(v => v * 0.61), 1] });
      for (const side of [-1, 1]) {
        const baseIndex = side < 0 ? 0 : 6, tipIndex = side < 0 ? 3 : 7;
        const base = beak.positions.slice(baseIndex * 3, baseIndex * 3 + 3), tip = beak.positions.slice(tipIndex * 3, tipIndex * 3 + 3);
        const at = t => base.map((v, k) => v + (tip[k] - v) * t + (k === 0 ? side * 0.00025 : 0));
        ribbon(mouth, at(0.10), at(0.94), 0.0011, [side, 0, 0]);
        const nostril = at(0.22);
        decal(mouth, ...nostril, 0.005, 0.0025, side < 0 ? '-x' : '+x');
      }
      const eyeY = 0.655, dx = 0.036;
      const surfaceZ = p.center[2] + p.size[2] / 2 * Math.sqrt(Math.max(0, 1 - (dx / (p.size[0] / 2)) ** 2 - ((eyeY - p.center[1]) / (p.size[1] / 2)) ** 2));
      for (const side of [-1, 1]) {
        ellipsoid(dark, [p.center[0] + side * dx, eyeY, surfaceZ + 0.001], [0.016, 0.016, 0.009], 8, 4);
        ellipsoid(glint, [p.center[0] + side * dx - 0.0017, eyeY + 0.0022, surfaceZ + 0.005], [0.0035, 0.0035, 0.002], 6, 4);
      }
      label(labels, index + 6, p.center[0], 0.326, variant === 3 ? -0.193 : -0.273, 0.16, 0.031);
    }
  }
  if (rail) {
    roundedBox(material(rail, 'wood'), ...rail.center, ...rail.size, 0.006, { ...small, uv: 0.7, res: 0.35 });
    for (const p of pieces.filter(p => p.material === 1 && p.size[0] < 0.02 && p.size[1] > 0.22)) {
      softOriginalBox(material(p), p, 0.0017);
      const vertices = Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3)).sort((a, b) => a[1] - b[1]);
      const lower = [0, 1, 2].map(k => vertices.slice(0, 4).reduce((sum, v) => sum + v[k], 0) / 4);
      const bottom = rail.max[1] - 0.002, upper = lower[1] + 0.003;
      cylinder(material(p), p.center[0], (bottom + upper) / 2, lower[2], 0.013, upper - bottom, { seg: 8, res: 2 });
    }
    for (const x of [-0.424, 0.424]) for (const z of [-0.2244, -0.3156]) cylinder(steel, x, 0.385, z, 0.006, 0.0014, { axis: 'z', seg: 8, res: 2 });
    label(labels, 1, 0, 0.385, -0.316, 0.30, 0.05, '-z');
  }
  exactCatalogBounds(row);
  return { materials, textures, bake: { strength: 0.12, far: 0.15 } };
}
