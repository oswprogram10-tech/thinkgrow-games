// Shared, low-poly street fittings for the railway service buildings in bundle bld088.
// Colours are flat on masonry and glass. Both families reuse the same two small textures.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture } from '../../style.mjs';

export { box, roundedBox, cylinder, decal, transform, allParts };
const rgb = (c, gain = 1) => [...c.map(v => {
  const s = v / 255;
  return (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * gain;
}), 1];

export const LABELS = {
  sub: [0, 0, 256, 48], hall: [0, 48, 256, 48],
  subA: [0, 96, 64, 32], subB: [64, 96, 64, 32],
  hallA: [128, 96, 64, 32], hallB: [192, 96, 64, 32],
  danger: [0, 128, 128, 64], safety: [128, 128, 128, 64],
  bay1: [0, 192, 48, 32], bay2: [48, 192, 48, 32], bay3: [96, 192, 48, 32],
  office: [144, 192, 112, 32], controls: [0, 224, 128, 32], exit: [128, 224, 128, 32],
};

async function sharedTextures() {
  const text = (x, y, s, t, fill = '#5c708c') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${s}" fill="${fill}">${t}</text>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f8f4e8"/>';
  for (const y of [0, 48]) svg += `<rect x="3" y="${y + 3}" width="250" height="42" rx="5" fill="#f2ead6" stroke="#78b2b0" stroke-width="2"/>`;
  svg += text(128, 34, 31, '철도 변전소') + text(128, 82, 31, '철도 검수동');
  ['12-3', '12-5', '18-1', '18-2'].forEach((t, i) => {
    svg += `<rect x="${i * 64 + 2}" y="98" width="60" height="28" rx="3" fill="#5c708c"/>` + text(i * 64 + 32, 120, 21, t, '#f8f4e8');
  });
  svg += '<rect x="2" y="130" width="124" height="60" rx="3" fill="#f0dea0" stroke="#ce9678" stroke-width="2"/><path d="M22 136 L37 160 H7 Z" fill="#5c708c"/><path d="M24 141 L17 150 H23 L20 156 L29 147 H23 Z" fill="#f0dea0"/>';
  svg += text(78, 153, 17, '고압주의') + text(65, 178, 12, '관계자 외 출입금지');
  svg += '<rect x="130" y="130" width="124" height="60" rx="3" fill="#b2decd" stroke="#78b2b0" stroke-width="2"/>';
  svg += text(192, 154, 21, '안전 제일') + text(192, 179, 13, '작업 전 확인');
  for (let i = 0; i < 3; i++) {
    svg += `<rect x="${i * 48 + 2}" y="194" width="44" height="28" rx="3" fill="#5c708c"/>` + text(i * 48 + 24, 216, 23, `0${i + 1}`, '#f8f4e8');
  }
  svg += text(200, 215, 15, '검수 사무실');
  svg += '<rect x="2" y="226" width="124" height="28" fill="#5c708c"/><path d="M8 246 H116 M12 242 L25 235 L40 239 L54 231 L68 237 L86 231 L110 236" fill="none" stroke="#b2decd" stroke-width="2"/>';
  svg += text(192, 246, 17, '비상구 →', '#78b2b0') + '</svg>';
  return [await drawing(svg, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
}

export async function look(row, family) {
  const extended = row.short.includes('-b-v1');
  const materials = [], M = {};
  const add = (key, color, gain = 1) => {
    M[key] = materials.length;
    materials.push({ name: `bld088-${key}`, color: rgb(color, gain) });
  };
  add('wall', extended ? (family === 'sub' ? PALETTE.butter : PALETTE.peach) : PALETTE.cream);
  add('inside', PALETTE.ivory);
  add('trim', PALETTE.ivory);
  add('accent', extended ? PALETTE.navy : PALETTE.teal);
  add('sign', extended ? PALETTE.navy : PALETTE.teal, 0.68);
  add('roof', extended ? PALETTE.navy : PALETTE.teal, 0.64);
  add('seam', extended ? PALETTE.navy : PALETTE.teal, 0.48);
  add('steel', PALETTE.steel, 0.72);
  add('dark', PALETTE.charcoal);
  add('glass', PALETTE.teal, 0.86);
  // All original panes in this bundle use this same opaque teal, stored as linear vertex colour.
  materials[M.glass].color = [0.3467040658, 0.6239603758, 0.5583403707, 1];
  add('base', PALETTE.sand);
  add('yellow', PALETTE.butter);
  add('clay', PALETTE.clay);
  add('leaf', PALETTE.sage, 0.64);
  add('mint', PALETTE.mint);
  add('sky', PALETTE.sky);
  add('brass', PALETTE.brass);
  add('light', PALETTE.white);
  M.atlas = materials.length;
  materials.push({ name: 'bld088-shared-Korean-signs', texture: 0 });
  M.wood = materials.length;
  materials.push({ name: 'bld088-oak-seat-and-worktops', texture: 1 });
  return { M, materials, textures: await sharedTextures(), extended };
}

export function label(M, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, rw, rh] = LABELS[rect];
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? v : u) + n * (i % 2 ? rh : rw)) / 256);
  return p;
}

export function local(x, y, z, facing, fn) {
  const start = allParts().length;
  fn();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

// Arbitrary flat faces are used only for the original roof profiles and inexpensive leaves.
export function faces(material, polygons) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const poly of polygons) {
    const base = positions.length / 3;
    const a = poly[1].map((v, i) => v - poly[0][i]);
    const b = poly[2].map((v, i) => v - poly[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n) || 1;
    for (const p of poly) { positions.push(...p); normals.push(...n.map(v => v / len)); uvs.push(p[0], p[2]); }
    for (let i = 1; i < poly.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const min = [0, 1, 2].map(k => Math.min(...polygons.flat().map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...polygons.flat().map(p => p[k])));
  // Zero thickness faces still receive a tiny box for the occlusion calculation.
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

// Profile points go from left/back to right/front. The roof's footprint and ridge are original dimensions.
export function profileRoof(roof, ends, profile, along0, along1, bottom, across = 'x') {
  const at = (p, t) => across === 'x' ? [p[0], p[1], t] : [t, p[1], p[0]];
  const top = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const q = [at(profile[i], along0), at(profile[i], along1), at(profile[i + 1], along1), at(profile[i + 1], along0)];
    top.push(across === 'x' ? q : q.reverse());
  }
  faces(roof, top);
  const e0 = at([profile[0][0], bottom], along0), e1 = at([profile.at(-1)[0], bottom], along0);
  const e2 = at([profile.at(-1)[0], bottom], along1), e3 = at([profile[0][0], bottom], along1);
  faces(roof, [across === 'x' ? [e0, e1, e2, e3] : [e0, e3, e2, e1]]);
  for (const [t, front] of [[along0, false], [along1, true]]) {
    const q = [at([profile[0][0], bottom], t), ...profile.map(p => at(p, t)), at([profile.at(-1)[0], bottom], t)];
    faces(ends, [(front === (across === 'x')) ? q.reverse() : q]);
  }
  for (const p of [profile[0], profile.at(-1)]) {
    const q = [at([p[0], bottom], along0), at([p[0], bottom], along1), at(p, along1), at(p, along0)];
    faces(roof, [p === profile[0] ? q : q.reverse()]);
  }
}

export function windowPane(M, x, y, z, w, h, facing = '+z', books = false) {
  local(x, y, z, facing, () => {
    const t = 0.065;
    box(M.glass, 0, 0, 0.029, w - t, h - t, 0.036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w - t) / 2, 0, 0.036, t, h, 0.072);
      box(M.trim, 0, s * (h - t) / 2, 0.036, w - 2 * t, t, 0.072);
    }
    box(M.trim, 0, 0, 0.066, 0.035, h - 2 * t, 0.024);
    box(M.trim, 0, -h * 0.07, 0.066, w - 2 * t, 0.035, 0.024);
    box(M.trim, 0, -h / 2 - 0.008, 0.06, w + 0.09, 0.055, 0.16);
    // Restrained interior silhouettes read through the clean, uniformly tinted pane.
    box(M.mint, -w * 0.37, 0.05, 0.050, 0.055, h * 0.64, 0.005);
    if (books) {
      box(M.base, w * 0.21, -h * 0.30, 0.051, w * 0.31, 0.025, 0.005);
      for (let i = 0; i < 3; i++) box(i === 1 ? M.yellow : M.sky, w * (0.1 + i * 0.09), -h * 0.22, 0.052, w * 0.055, h * (0.11 + i * 0.025), 0.006);
    }
  });
}

export function wallLamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.dark, 0, 0, 0.019, 0.10, 0.22, 0.038);
    box(M.accent, 0, 0.086, 0.07, 0.20, 0.045, 0.14);
    roundedBox(M.light, 0, 0, 0.071, 0.115, 0.12, 0.085, 0.012, { seg: 1, res: 2 });
  });
}

export function door(M, row, { w, top, wall, plate, step = 0.30, above = false }) {
  const { x, z } = row.entrance, floor = 0.18, t = 0.08, deep = z - wall + 0.035;
  for (const s of [-1, 1]) box(M.trim, x + s * (w - t) / 2, (floor + top) / 2, wall + deep / 2, t, top - floor, deep);
  box(M.trim, x, top - t / 2, wall + deep / 2, w - t * 2, t, deep);
  box(M.accent, x, (floor + top - t) / 2, z - 0.045, w - 2 * t, top - floor - t, 0.09);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * (w - 2 * t) * 0.3, (floor + top - 0.16) / 2, z + 0.007, 0.015, top - floor - 0.24, 0.014);
  box(M.steel, x + w * 0.23, 0.91, z + 0.024, 0.032, 0.20, 0.028);
  box(M.brass, x + w * 0.23, 0.96, z + 0.0345, 0.10, 0.025, 0.025);
  box(M.base, x, 0.09, step < 0.1 ? z - 0.09 : z + Math.min(step * 0.20, 0.045), w + 0.08, 0.18, step < 0.1 ? 0.22 : step * 0.56);
  if (step > 0.1) box(M.base, x, 0.045, z + step - 0.085, w + 0.14, 0.09, 0.17);
  wallLamp(M, above ? x : x + w / 2 + 0.16, above ? top + 0.57 : top - 0.13, wall);
  const plateX = above ? x : x - w / 2 - 0.315 < -row.w / 2 ? x + w / 2 + 0.18 : x - w / 2 - 0.18;
  const plateY = above ? top + 0.26 : 1.25;
  box(M.accent, plateX, plateY, wall + 0.016, 0.27, 0.16, 0.032);
  label(M, plate, plateX, plateY, wall + 0.035, 0.24, 0.12);
}

export function buildingSign(M, kind, x, y, wallZ, frontZ, w = 1.4) {
  const h = 0.75;
  for (const s of [-1, 1]) box(M.steel, x + s * w * 0.3, y, (wallZ + frontZ - 0.06) / 2, 0.07, 0.30, frontZ - 0.06 - wallZ);
  box(M.sign, x, y, frontZ - 0.045, w, h, 0.09);
  label(M, kind, x, y + 0.18, frontZ + 0.004, w - 0.12, 0.24);
  if (kind === 'sub') {
    box(M.trim, x, y - 0.095, frontZ + 0.018, 0.31, 0.22, 0.028);
    box(M.glass, x, y - 0.080, frontZ + 0.036, 0.25, 0.14, 0.012);
    box(M.trim, x, y - 0.23, frontZ + 0.018, 0.045, 0.07, 0.028);
    box(M.trim, x, y - 0.27, frontZ + 0.018, 0.18, 0.025, 0.028);
    const a = box(M.yellow, x, y - 0.08, frontZ + 0.047, 0.025, 0.12, 0.01);
    transform(a, { rotZ: -26, about: [x, y - 0.08, frontZ] });
  } else {
    box(M.trim, x, y - 0.09, frontZ + 0.018, 0.27, 0.29, 0.028);
    box(M.glass, x, y - 0.055, frontZ + 0.036, 0.19, 0.11, 0.012);
    for (const s of [-1, 1]) {
      box(M.steel, x + s * 0.083, y - 0.23, frontZ + 0.055, 0.04, 0.07, 0.07);
      cylinder(M.dark, x + s * 0.083, y - 0.26, frontZ + 0.0875, 0.053, 0.035, { axis: 'z', seg: 8, res: 2 });
    }
  }
}

export function louver(M, x, y, z, w, h, facing = '+z', bars = 5) {
  local(x, y, z, facing, () => {
    box(M.trim, 0, 0, 0.025, w, h, 0.05);
    box(M.dark, 0, 0, 0.054, w - 0.08, h - 0.08, 0.014);
    for (let i = 0; i < bars; i++) box(M.steel, 0, -h * 0.35 + h * 0.7 * i / (bars - 1), 0.071, w - 0.09, 0.023, 0.021);
  });
}

export function acUnit(M, x, y, z, facing = '+z', depth = 0.20) {
  local(x, y, z, facing, () => {
    const first = allParts().length;
    for (const s of [-1, 1]) {
      box(M.steel, s * 0.30, -0.29, 0.15, 0.045, 0.09, 0.30);
      box(M.steel, s * 0.30, -0.18, 0.025, 0.045, 0.28, 0.05);
    }
    roundedBox(M.trim, 0, 0, 0.20, 0.85, 0.50, 0.30, 0.025, { seg: 1, res: 2 });
    cylinder(M.dark, -0.12, 0, 0.359, 0.17, 0.018, { axis: 'z', seg: 12, res: 2 });
    cylinder(M.steel, -0.12, 0, 0.372, 0.054, 0.018, { axis: 'z', seg: 8, res: 2 });
    for (let i = 0; i < 4; i++) {
      const p = box(M.steel, -0.12, 0, 0.375, 0.295, 0.018, 0.012);
      transform(p, { rotZ: i * 45, about: [-0.12, 0, 0.375] });
    }
    for (let i = 0; i < 5; i++) box(M.steel, 0.25, -0.14 + i * 0.07, 0.359, 0.16, 0.017, 0.018);
    box(M.trim, 0.49, -0.12, 0.035, 0.045, 0.55, 0.07);
    box(M.trim, 0.39, -0.38, 0.035, 0.24, 0.045, 0.07);
    for (const p of allParts().slice(first)) {
      p.positions = p.positions.map((v, i) => i % 3 === 2 ? v * depth / 0.384 : v);
      p.box.min[2] *= depth / 0.384;
      p.box.max[2] *= depth / 0.384;
    }
  });
}

export function drain(M, x, z, top, facing = '+z') {
  local(x, 0, z, facing, () => {
    cylinder(M.accent, 0, (top + 0.16) / 2, 0.043, 0.028, top - 0.16, { seg: 8, res: 10 });
    for (const y of [0.40, top * 0.51, top - 0.20]) box(M.steel, 0, y, 0.024, 0.08, 0.045, 0.048);
    box(M.accent, 0, 0.18, 0.065, 0.056, 0.056, 0.11);
  });
}

export function bench(M, x, z, w = 1.08, facing = '+z', floor = 0) {
  local(x, floor, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * w * 0.36, 0.23, 0, 0.045, 0.46, 0.28);
      box(M.dark, s * w * 0.36, 0.58, -0.12, 0.045, 0.43, 0.045);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, 0.46, -0.11 + i * 0.11, w, 0.04, 0.09, { uv: 1.2 });
    for (const y of [0.64, 0.77]) box(M.wood, 0, y, -0.13, w, 0.085, 0.04, { uv: 1.2 });
  });
}

export function plant(M, x, z, floor = 0, scale = 1) {
  const start = allParts().length;
  cylinder(M.clay, 0, 0.12, 0, 0.13, 0.24, { seg: 8, res: 2 });
  cylinder(M.base, 0, 0.235, 0, 0.145, 0.04, { seg: 8, res: 2 });
  cylinder(M.dark, 0, 0.258, 0, 0.115, 0.012, { seg: 8, res: 2 });
  cylinder(M.leaf, 0, 0.43, 0, 0.014, 0.35, { seg: 6, res: 2 });
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, y = 0.33 + i * 0.045, px = Math.cos(a) * 0.16, pz = Math.sin(a) * 0.16;
    const q = [[0, y - 0.02, 0], [px - Math.sin(a) * 0.07, y + 0.09, pz + Math.cos(a) * 0.07], [px * 1.35, y + 0.16, pz * 1.35], [px + Math.sin(a) * 0.07, y + 0.09, pz - Math.cos(a) * 0.07]];
    faces(i % 2 ? M.leaf : M.mint, [q, [...q].reverse()]);
  }
  for (const p of allParts().slice(start)) {
    p.positions = p.positions.map((v, i) => v * scale + [x, floor, z][i % 3]);
    p.box = { min: p.box.min.map((v, i) => v * scale + [x, floor, z][i]), max: p.box.max.map((v, i) => v * scale + [x, floor, z][i]) };
  }
}

export function bin(M, x, z, floor = 0) {
  roundedBox(M.accent, x, floor + 0.27, z, 0.30, 0.54, 0.28, 0.025, { seg: 1, res: 2 });
  box(M.dark, x, floor + 0.55, z, 0.33, 0.05, 0.31);
  box(M.trim, x, floor + 0.33, z + 0.146, 0.13, 0.11, 0.012);
}

export function finish(row, result, strength = 0.15) {
  const parts = allParts();
  const lo = [0, 1, 2].map(k => Math.min(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const hi = [0, 1, 2].map(k => Math.max(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const target = [row.w, row.h, row.d], origin = [-row.w / 2, 0, -row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(hi[k] - lo[k] - target[k]) > 0.002 || Math.abs(lo[k] - origin[k]) > 0.002) {
      throw Error(`bld088 footprint exceeded on axis ${k}: ${lo[k]}..${hi[k]}`);
    }
  }
  // Catalog dimensions round a few of the source coordinates at the fifth decimal place.
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => origin[i % 3] + (v - lo[i % 3]) * target[i % 3] / (hi[i % 3] - lo[i % 3]));
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
    for (let k = 0; k < 3; k++) if (p.box.max[k] - p.box.min[k] < 0.002) {
      p.box.min[k] = Math.max(origin[k], p.box.min[k] - 0.001);
      p.box.max[k] = Math.min(origin[k] + target[k], p.box.max[k] + 0.001);
    }
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`bld088 point budget: ${count}`);
  return { materials: result.materials, textures: result.textures, bake: { strength } };
}
