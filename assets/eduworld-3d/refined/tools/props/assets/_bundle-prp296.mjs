// Water-cycle exhibits: original front, silhouette, part sizes, colour placement,
// three-sided screen (002), and pump/standpipe (003), with readable lesson detail.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, drawing } from '../../style.mjs';
import { original, bounds, srgb, hex } from './_bundle-prp296-source.mjs';

const rounded = (m, x, y, z, w, h, d, r = 0.003) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1, uv: 0.35 });
const cyl = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 1 });

function fittedBox(m, part, radius = 0.004) {
  return rounded(m, ...part.center, ...part.size, radius);
}

function rod(m, a, b, radius, seg = 8) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d);
  const part = cyl(m, 0, 0, 0, radius, length, 'y', seg);
  transform(part, {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, k) => v + d[k] / 2),
  });
  return part;
}

function mesh(m, P, N, U, I) {
  const part = { material: m, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

function ellipsoid(m, source, segments = 12, rings = 8) {
  const P = [], N = [], U = [], I = [], half = source.size.map((v) => v / 2);
  for (let y = 0; y <= rings; y++) {
    const a = Math.PI * y / rings;
    for (let x = 0; x <= segments; x++) {
      const b = Math.PI * 2 * x / segments;
      const unit = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      P.push(...unit.map((v, k) => source.center[k] + v * half[k]));
      const normal = unit.map((v, k) => v / half[k]), length = Math.hypot(...normal);
      N.push(...normal.map((v) => v / length)); U.push(x / segments, y / rings);
    }
  }
  for (let y = 0; y < rings; y++) for (let x = 0; x < segments; x++) {
    const a = y * (segments + 1) + x, b = a + segments + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(m, P, N, U, I);
}

// Keep the original tapered mountain, river bend, arrow cones and pipe elbows.
// Welding their triangles lets the same shapes read as smooth moulded parts.
function smoothCopy(m, source, smooth = true) {
  const P = [], N = [], U = [], I = [], lookup = new Map();
  for (const old of source.indices) {
    const p = source.positions.slice(old * 3, old * 3 + 3);
    const n = source.normals.slice(old * 3, old * 3 + 3);
    // Keep top/bottom cap normals separate from the sloping sides. Averaging a
    // downward cap into the green mountain's foot made its original paint dark.
    const cap = Math.abs(n[1]) > 0.999 ? `cap:${n[1]}` : '';
    const key = p.map((v) => v.toFixed(6)).join() + (smooth ? cap : n.join());
    let at = lookup.get(key);
    if (at === undefined) {
      at = P.length / 3; lookup.set(key, at); P.push(...p); N.push(0, 0, 0); U.push(p[0], p[2]);
    }
    for (let k = 0; k < 3; k++) N[at * 3 + k] += n[k];
    I.push(at);
  }
  for (let i = 0; i < N.length; i += 3) {
    const length = Math.hypot(...N.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) N[i + k] /= length;
  }
  return mesh(m, P, N, U, I);
}

const CELLS = {
  title: [0, 0, 512, 64], evaporation: [0, 64, 128, 64], condensation: [128, 64, 128, 64],
  rain: [256, 64, 128, 64], collection: [384, 64, 128, 64], legend: [0, 128, 512, 64],
  water: [0, 192, 320, 256], pump: [320, 192, 192, 128], observe: [320, 320, 192, 128],
};

function printCell(material, cell, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing), [u, v, uw, vh] = CELLS[cell];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + 1 + part.uvs[i] * (uw - 2)) / 512;
    part.uvs[i + 1] = (v + 1 + part.uvs[i + 1] * (vh - 2)) / 512;
  }
  return part;
}

async function atlas(source) {
  const ivory = hex(source.paint[5].color), water = hex(source.lesson[0].color);
  const gold = hex(source.lesson[11].color), blue = hex(source.lesson[13].color), cloud = hex(source.lesson[2].color);
  const dark = '#344958', sage = hex(source.paint[6].color), pump = blue;
  const txt = (x, y, value, size = 28, fill = dark, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${fill}">${value}</text>`;
  const stages = [['01', '증발', gold], ['02', '응결', sage], ['03', '강수', blue], ['04', '모임', water]];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <rect x="4" y="4" width="504" height="56" rx="10" fill="${ivory}" stroke="${sage}" stroke-width="3"/>
    ${txt(256, 43, '물의 순환', 38)}
    ${stages.map(([number, word, color], i) => `<g transform="translate(${i * 128} 64)"><rect x="2" y="3" width="124" height="58" rx="9" fill="${ivory}" stroke="${color}" stroke-width="3"/><circle cx="24" cy="32" r="18" fill="${color}"/>${txt(24, 38, number, 18, ivory)}${txt(85, 40, word, 28)}</g>`).join('')}
    <rect x="0" y="128" width="512" height="64" fill="${ivory}"/>
    ${txt(256, 168, '햇빛 → 증발 → 응결 → 강수 → 모임', 25)}
    <rect x="0" y="192" width="320" height="256" fill="${water}"/>
    <g fill="none" stroke="${hex(source.lesson[0].color.map((v) => Math.min(1, v * 1.22)))}" stroke-width="3" stroke-linecap="round">
      <path d="M24 240q15-9 30 0t30 0m80 34q15-9 30 0t30 0M40 366q15-9 30 0t30 0m106 30q15-9 30 0t30 0"/>
      <ellipse cx="164" cy="325" rx="49" ry="21"/><ellipse cx="164" cy="325" rx="30" ry="12"/>
    </g>${txt(261, 429, '04 모임', 22, dark)}
    <rect x="320" y="192" width="192" height="128" fill="${pump}"/>
    ${txt(416, 222, '물 펌프', 25, ivory)}
    <circle cx="369" cy="267" r="25" fill="${ivory}"/><path d="M350 274a20 20 0 0 1 38-8" fill="none" stroke="${gold}" stroke-width="5"/>
    <path d="M369 268l12-14" stroke="${dark}" stroke-width="4"/><circle cx="369" cy="268" r="4" fill="${dark}"/>
    <path d="M419 254h66m-66 10h66m-66 10h66m-66 10h66" stroke="${dark}" stroke-width="3"/>
    ${txt(416, 307, '순환 실험 · 03', 16, ivory)}
    <rect x="320" y="320" width="192" height="128" fill="${ivory}"/>
    ${txt(416, 354, '관찰해요', 27)}${txt(416, 389, '물은 어디로', 23)}${txt(416, 420, '갈까요?', 23)}
    <rect x="0" y="448" width="512" height="64" fill="${cloud}"/>
  </svg>`;
  return drawing(svg, 512, 512);
}

function screw(m, dark, x, y, z, axis = 'y', radius = 0.004) {
  cyl(m, x, y, z, radius, 0.0025, axis, 8);
  if (axis === 'z') decal(dark, x, y, z + 0.0014, radius * 1.15, 0.0009, '+z');
  else decal(dark, x, y + 0.0014, z, radius * 1.15, 0.0009, 'up');
}

function plaque(c, cell, x, y, z, w, h, bothSides = false) {
  rounded(c.ivory, x, y, z, w, h, 0.009, 0.003);
  printCell(c.print, cell, x, y, z + 0.0047, w - 0.002, h - 0.002);
  if (bothSides) printCell(c.print, cell, x, y, z - 0.0047, w - 0.002, h - 0.002, '-z');
}

function screen(source, c) {
  // Opaque edge strips and sparse surface glints depict clear acrylic without
  // alpha blending or a solid wall hiding the original three-dimensional lesson.
  for (const part of source.acrylic) {
    const [x, y, z] = part.center, [w, h, d] = part.size, t = 0.0045;
    if (w > d) box(c.pane, x, y, z, w - 2 * t, h - 2 * t, Math.min(d, 0.003));
    else box(c.pane, x, y, z, Math.min(w, 0.003), h - 2 * t, d - 2 * t);
    if (w > d) {
      for (const sy of [-1, 1]) box(c.glass, x, y + sy * (h / 2 - t / 2), z, w, t, d);
      for (const sx of [-1, 1]) box(c.glass, x + sx * (w / 2 - t / 2), y, z, t, h, d);
      rod(c.glass, [x - w * 0.35, y + h * 0.30, z], [x - w * 0.25, y + h * 0.43, z], 0.0012, 6);
    } else {
      for (const sy of [-1, 1]) box(c.glass, x, y + sy * (h / 2 - t / 2), z, w, t, d);
      for (const sz of [-1, 1]) box(c.glass, x, y, z + sz * (d / 2 - t / 2), w, h, t);
      rod(c.glass, [x, y + h * 0.26, z - d * 0.05], [x, y + h * 0.41, z - d * 0.25], 0.0012, 6);
    }
    for (const sy of [-1, 1]) {
      if (w > d) for (const sx of [-1, 1]) screw(c.steel, c.dark, x + sx * (w / 2 - 0.013), y + sy * (h / 2 - 0.013), z + d / 2, 'z', 0.004);
      else for (const sz of [-1, 1]) cyl(c.steel, x, y + sy * (h / 2 - 0.013), z + sz * (d / 2 - 0.013), 0.004, 0.011, 'x', 8);
    }
  }
}

function mountainContours(source, material) {
  const unique = (y) => [...new Map(Array.from({ length: source.positions.length / 3 }, (_, i) => source.positions.slice(i * 3, i * 3 + 3))
    .filter((p) => Math.abs(p[1] - y) < 0.00001)
    .filter((p) => Math.hypot(p[0] - source.center[0], p[2] + 0.104167) > 0.01)
    .map((p) => [p.map((v) => v.toFixed(6)).join(), p])).values()]
    .sort((a, b) => Math.atan2(a[2] + 0.104167, a[0] - source.center[0]) - Math.atan2(b[2] + 0.104167, b[0] - source.center[0]));
  const base = unique(source.min[1]), top = unique(source.max[1]);
  const P = [], N = [], U = [], I = [];
  for (const fraction of [0.20, 0.40, 0.60]) for (let i = 0; i < 7; i++) {
    const next = (i + 1) % 7, at = P.length / 3;
    for (const [side, index] of [[-1, i], [-1, next], [1, next], [1, i]]) {
      const t = fraction + side * 0.0024;
      const p = base[index].map((v, k) => v + (top[index][k] - v) * t);
      const radial = [p[0] - source.center[0], 0, p[2] + 0.104167], length = Math.hypot(...radial);
      p[0] += radial[0] / length * 0.00025; p[2] += radial[2] / length * 0.00025;
      P.push(...p); N.push(radial[0] / length, 0.50, radial[2] / length); U.push(0, 0);
    }
    I.push(at, at + 2, at + 1, at, at + 3, at + 2);
  }
  return mesh(material, P, N, U, I);
}

function sunEngraving(source, material, side = 1) {
  const P = [], N = [], U = [], I = [], [cx, cy, cz] = source.center;
  const [rx, ry, rz] = source.size.map((v) => v / 2);
  const put = (x, y) => {
    const z = Math.sqrt(Math.max(0.01, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2));
    P.push(x, y, cz + side * (rz * z + 0.0002)); N.push((x - cx) / rx, (y - cy) / ry, side * z); U.push(0, 0);
  };
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8, at = P.length / 3;
    for (const [angle, radius] of [[a, 0.335], [b, 0.335], [b, 0.365], [a, 0.365]]) put(cx + Math.cos(angle) * rx * radius, cy + Math.sin(angle) * ry * radius);
    I.push(at, at + 2, at + 1, at, at + 3, at + 2);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, at = P.length / 3;
    for (const [r, side] of [[0.49, -1], [0.73, -1], [0.73, 1], [0.49, 1]]) {
      put(cx + rx * (Math.cos(a) * r - Math.sin(a) * side * 0.016), cy + ry * (Math.sin(a) * r + Math.cos(a) * side * 0.016));
    }
    I.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  if (side < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  return mesh(material, P, N, U, I);
}

function exactSize(row) {
  const all = allParts(), whole = bounds(all.flatMap((p) => p.positions));
  const scale = [row.w / whole.size[0], row.h / whole.size[1], row.d / whole.size[2]];
  for (const part of all) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - whole.center[0]) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - whole.min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - whole.center[2]) * scale[2];
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const length = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k] / length;
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const source = original(row.short), variant = Number(row.short.slice(-3));
  const { paint: p, metal: m, lesson: l } = source;
  const materials = [], textures = [];
  const colorMaterial = (name, part, multiplier = 1) => {
    const index = materials.length, metalScale = part.metallic > 0.3 ? 1 - part.metallic : 1;
    materials.push({ name, color: [...part.color.map((v) => Math.min(1, v * multiplier * metalScale)), 1] });
    return index;
  };
  const painted = async (name, part) => {
    const index = materials.length;
    materials.push({ name, texture: textures.length });
    textures.push(await paintTexture(srgb(part.color), { size: 128, seed: 296, chips: 0.9999, under: PALETTE.ivory }));
    return index;
  };
  const c = {
    rim: await painted('Original variant table rim', p[4]),
    terrain: await painted('Original green landscape base', p[6]),
    ivory: await painted('Original warm ivory tabletop and label plates', p[5]),
    rubber: colorMaterial('Original charcoal rubber feet', p[0]),
    dark: colorMaterial('Original navy steel legs', m[0]),
    steel: colorMaterial('Original slate support metal, metallic compensation', m[4]),
    water: colorMaterial('Original turquoise water and pipes', l[0]),
    mountain: colorMaterial('Original forest green mountain', l[1]),
    cloud: colorMaterial('Original cream cloud puffs', l[2]),
    gold: colorMaterial('Original gold sun and evaporation arrow', l[10]),
    blue: colorMaterial('Original blue rainfall arrow and optional pump', l[13]),
    contour: colorMaterial('Slightly raised green topographic lines', l[1], 1.16),
    sunInk: colorMaterial('Tonal gold sun engraving', l[10], 0.83),
  };
  c.print = materials.length; materials.push({ name: 'Shared Korean water-cycle lesson atlas', texture: textures.length });
  textures.push(await atlas(source));
  c.glass = colorMaterial('Original acrylic pale blue-grey edges', source.acrylic[0] || { color: [0.7379, 0.8148, 0.8148], metallic: 0 });
  // The original acrylic case is a translucent pane (alpha 0.13, blended); keep the panes, not only their edges.
  c.pane = materials.length;
  materials.push({ name: 'Original clear acrylic pane', color: [...(source.acrylic[0]?.color || [0.7379, 0.8148, 0.8148]).slice(0, 3), 0.16], alpha: 'blend' });

  for (let i = 0; i < 4; i++) {
    fittedBox(c.rubber, p[i], 0.005);
    fittedBox(c.dark, m[i], 0.004);
    const [x, , z] = m[i].center;
    cyl(c.steel, x, 0.070, z, 0.025, 0.007, 'y', 8);
  }
  fittedBox(c.rim, p[4], 0.007);
  fittedBox(c.ivory, p[5], 0.003);
  fittedBox(c.terrain, p[6], 0.005);
  fittedBox(c.water, l[0], 0.004);
  smoothCopy(c.mountain, l[1]);
  mountainContours(l[1], c.contour);
  for (let i = 2; i < 10; i++) ellipsoid(c.cloud, l[i]);
  ellipsoid(c.gold, l[10], 16, 10);
  sunEngraving(l[10], c.sunInk);
  sunEngraving(l[10], c.sunInk, -1);
  for (let i = 4; i < 7; i++) smoothCopy(c.steel, m[i]);
  for (const [shaft, head, material] of [[11, 12, c.gold], [13, 14, c.blue]]) {
    smoothCopy(material, l[shaft]); smoothCopy(material, l[head]);
  }
  smoothCopy(c.water, l[15]);

  // Mounting sockets keep the original 18.75 mm cloud posts substantial.
  for (const post of m.slice(4, 6)) {
    const [x, , z] = post.center;
    cyl(c.steel, x, 0.397, z, 0.018, 0.014, 'y', 10);
    for (const dx of [-0.023, 0.023]) screw(c.steel, c.dark, x + dx, 0.393, z);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(c.steel, c.dark, sx * 0.553, 0.309, sz * 0.327);

  plaque(c, 'title', 0.04, 0.3485, 0.291, 0.43, 0.054);
  for (const x of [-0.192, 0.272]) screw(c.steel, c.dark, x, 0.3485, 0.295, 'z', 0.0035);
  printCell(c.print, 'legend', 0.03, 0.30755, 0.333, 0.75, 0.044, 'up');
  printCell(c.print, 'water', ...[l[0].center[0], l[0].max[1] + 0.00025, l[0].center[2]], 0.413, 0.327, 'up');
  plaque(c, 'evaporation', 0.3021, 0.564, 0.139, 0.132, 0.040, true);
  plaque(c, 'rain', -0.2292, 0.757, 0.078, 0.125, 0.040, true);
  plaque(c, 'condensation', 0.292, 0.875, -0.216, 0.140, 0.040, true);

  if (variant === 2) screen(source, c);
  if (variant === 3) {
    fittedBox(c.blue, p[7], 0.006);
    smoothCopy(c.water, l[16]);
    printCell(c.print, 'pump', p[7].center[0], 0.441, p[7].max[2] + 0.00025, 0.110, 0.083);
    cyl(c.steel, -0.45833, 0.500, 0.22917, 0.0195, 0.012, 'y', 10);
    cyl(c.steel, -0.45833, 0.838, 0.22917, 0.017, 0.013, 'y', 10);
    for (const sx of [-1, 1]) screw(c.steel, c.dark, p[7].center[0] + sx * 0.047, 0.405, p[7].max[2] + 0.001, 'z', 0.003);
    // Rear service slots stay within the original blue pump enclosure.
    for (let i = 0; i < 3; i++) decal(c.dark, -0.45833, 0.431 + i * 0.009, p[7].min[2] - 0.00015, 0.073, 0.002, '-z');
  }

  exactSize(row);
  return { materials, textures, bake: { strength: 0.05 } };
}
