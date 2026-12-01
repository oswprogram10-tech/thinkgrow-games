// prp055 nursery furniture. All three forms of each prop share the original
// structure; the catalog dimensions and original spindle/back counts are retained.
import { allParts, roundedBox, cylinder, decal, transform, box } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const M = { wood: 0, edge: 1, color: 2, ivory: 3, cloth: 4, linen: 5, pipe: 6, metal: 7, dark: 8, art: 9, peach: 10, mint: 11 };
const small = { seg: 1, res: 10, uv: 0.45 };
const soft = { seg: 2, res: 10, uv: 0.45 };
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const rgba = c => [...c.map(v => v / 255), 1];
// glTF factors are linear. Convert the palette's sRGB pigments so the room's
// output gamma does not turn the original blue / pink / green into pale grey.
const pigment = c => [...c.map(v => Math.pow(v / 255, 2.2)), 1];
const svgColor = name => hex(P[name]);

function rb(mat, x, y, z, w, h, d, r = 0.006, quality = small) {
  return roundedBox(mat, x, y, z, w, h, d, r, quality);
}

function dot(mat, x, y, z, r, length, axis = 'y', seg = 8) {
  return cylinder(mat, x, y, z, r, length, { axis, seg, res: 10 });
}

function patch(slot, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing);
  const col = slot % 2, row = Math.floor(slot / 2);
  // A small inset avoids filtering adjacent atlas tiles onto the label edge.
  p.uvs = p.uvs.map((v, i) => i % 2 ? (row + 0.012 + v * 0.976) / 4 : (col + 0.006 + v * 0.988) / 2);
  return p;
}

function bolt(x, y, z, facing = '+z', r = 0.006) {
  const axis = facing.includes('x') ? 'x' : 'z';
  dot(M.metal, x, y, z, r, 0.0024, axis, 8);
  const direction = facing.startsWith('-') ? -1 : 1;
  const at = [x, y, z]; at[axis === 'x' ? 0 : 2] += direction * 0.0013;
  const line = decal(M.dark, ...at, r * 1.05, r * 0.17, facing);
  transform(line, axis === 'x' ? { rotX: 25, about: at } : { rotZ: 25, about: at });
}

function bounds(part) {
  part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]);
    part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
  }
  return part;
}

function mesh(material, positions, normals, uvs, indices) {
  const p = bounds({ material, positions, normals, uvs, indices });
  allParts().push(p); return p;
}

// Continuous bowed rockers, with a chamfered cross-section and genuine contact
// at the middle of the rail. No seams from a stack of short straight boxes.
function rocker(x) {
  const positions = [], normals = [], uvs = [], indices = [];
  const half = 0.7547, width = 0.0475, thickness = 0.04, bevel = 0.007;
  const ring = [
    [-width / 2 + bevel, -thickness / 2, 0, -1], [width / 2 - bevel, -thickness / 2, 0, -1],
    [width / 2, -thickness / 2 + bevel, 1, 0], [width / 2, thickness / 2 - bevel, 1, 0],
    [width / 2 - bevel, thickness / 2, 0, 1], [-width / 2 + bevel, thickness / 2, 0, 1],
    [-width / 2, thickness / 2 - bevel, -1, 0], [-width / 2, -thickness / 2 + bevel, -1, 0],
  ];
  const stations = 17;
  for (let j = 0; j < stations; j++) {
    const t = 2 * j / (stations - 1) - 1, z = half * t, y = thickness / 2 + 0.0883 * t * t;
    const slope = 0.1766 * t / half;
    for (let k = 0; k < 8; k++) {
      const [dx, dy, nx, ny] = ring[k], len = Math.hypot(nx, ny, ny * slope);
      positions.push(x + dx, y + dy, z);
      normals.push(nx / len, ny / len, -ny * slope / len);
      uvs.push((k / 8) * 0.16, z / 0.55);
    }
    if (j) for (let k = 0; k < 8; k++) {
      const a = (j - 1) * 8 + k, b = (j - 1) * 8 + (k + 1) % 8, c = j * 8 + (k + 1) % 8, d = j * 8 + k;
      indices.push(a, b, c, a, c, d);
    }
  }
  for (const end of [0, stations - 1]) {
    const base = positions.length / 3;
    for (let k = 0; k < 8; k++) {
      positions.push(...positions.slice(end * 24 + k * 3, end * 24 + k * 3 + 3));
      normals.push(0, 0, end ? 1 : -1); uvs.push(ring[k][0] / 0.2, ring[k][1] / 0.2);
    }
    for (let k = 1; k < 7; k++) indices.push(...(end ? [base, base + k, base + k + 1] : [base, base + k + 1, base + k]));
  }
  return mesh(M.wood, positions, normals, uvs, indices);
}

// Rounded rectangular lip around a recessed tray. Four profile rings give a
// rounded outside shoulder, a broad top lip, and an inner wall.
function trayLip(x, y, z, w, d) {
  const positions = [], normals = [], uvs = [], indices = [], perimeter = [];
  const radius = 0.027;
  for (const [cx, cz, start] of [[w / 2 - radius, d / 2 - radius, 0], [-w / 2 + radius, d / 2 - radius, 90], [-w / 2 + radius, -d / 2 + radius, 180], [w / 2 - radius, -d / 2 + radius, 270]]) {
    for (let j = 0; j <= 3; j++) {
      const a = (start + j * 30) * Math.PI / 180;
      perimeter.push([cx + radius * Math.cos(a), cz + radius * Math.sin(a), Math.cos(a), Math.sin(a)]);
    }
  }
  const count = perimeter.length;
  for (const [inset, dy, ny, radial] of [[0.003, 0, 0.4, 0.92], [0, 0.006, 0.7, 0.7], [0.014, 0.006, 1, 0], [0.018, -0.001, 0.3, -0.95]]) {
    for (const [px, pz, nx, nz] of perimeter) {
      positions.push(x + px - inset * nx, y + dy, z + pz - inset * nz);
      normals.push(radial * nx, ny, radial * nz); uvs.push(px / 0.4, pz / 0.4);
    }
  }
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < count; i++) {
    const a = ring * count + i, b = ring * count + (i + 1) % count, c = b + count, d1 = a + count;
    indices.push(a, c, b, a, d1, c);
  }
  return mesh(M.ivory, positions, normals, uvs, indices);
}

function dish(mat, x, y, z, radius, height, segments = 16) {
  const positions = [], normals = [], uvs = [], indices = [];
  const profile = [[0, 0, 0, -1], [radius * 0.65, 0, 0.8, -0.3], [radius, height * 0.86, 0.85, 0.5], [radius * 0.94, height, 0, 1], [radius * 0.77, height * 0.8, -0.8, 0.4], [radius * 0.56, height * 0.28, -0.6, 0.8], [0, height * 0.28, 0, 1]];
  for (const [r, dy, nr, ny] of profile) for (let k = 0; k <= segments; k++) {
    const a = 2 * Math.PI * k / segments, len = Math.hypot(nr, ny);
    positions.push(x + r * Math.cos(a), y + dy, z + r * Math.sin(a));
    normals.push(nr * Math.cos(a) / len, ny / len, nr * Math.sin(a) / len);
    uvs.push(0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < segments; k++) {
    const a = j * (segments + 1) + k, b = a + 1, c = b + segments + 1, d = a + segments + 1;
    indices.push(a, c, b, a, d, c);
  }
  return mesh(mat, positions, normals, uvs, indices);
}

function cradle(variant) {
  const count = [8, 10, 9][variant];
  rocker(-0.28); rocker(0.28);
  if (variant === 1) {
    for (const s of [-1, 1]) rb(M.wood, s * 0.26, 0.13, 0, 0.055, 0.18, 1.12, 0.007);
    rb(M.edge, 0, 0.1224, -0.456, 0.54, 0.065, 0.04);
  } else {
    const lx = variant === 2 ? 0.27 : 0.28, lz = variant === 2 ? 0.52 : 0.53;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(M.wood, sx * lx, 0.13, sz * lz, 0.045, 0.18, 0.045);
    if (variant === 2) {
      for (const sx of [-1, 1]) rb(M.edge, sx * 0.27, 0.13, 0, 0.045, 0.035, 1.1);
      rb(M.wood, 0, 0.1224, -0.396, 0.54, 0.055, 0.04);
    }
  }
  rb(M.wood, 0, 0.25, 0, 0.70, 0.10, 1.20, 0.012, soft);
  // Side rails have the same full-height spindle rhythm as their originals.
  for (const sx of [-1, 1]) {
    rb(M.edge, sx * 0.35, 0.327, 0, 0.036, 0.04, 1.20, 0.009);
    rb(M.wood, sx * 0.35, 0.85, 0, 0.04, 0.0346, 1.20, 0.012, soft);
    for (let k = 0; k < count; k++) dot(M.wood, sx * 0.35, 0.589, -0.54 + 1.08 * k / (count - 1), 0.011, 0.506, 'y', 8);
    for (const z of [-0.55, 0.55]) bolt(sx * 0.3704, 0.326, z, sx > 0 ? '+x' : '-x', 0.0065);
    const footFace = variant === 1 ? 0.2885 : variant === 2 ? 0.2935 : 0.3035;
    for (const z of [-0.53, 0.53]) bolt(sx * footFace, 0.155, z, sx > 0 ? '+x' : '-x', 0.006);
  }
  // Solid head and foot boards, with routed inset faces and edge bands.
  for (const sz of [-1, 1]) {
    rb(M.wood, 0, 0.58, sz * 0.60, 0.70, 0.55, 0.04, 0.014, soft);
    rb(M.edge, 0, 0.58, sz * 0.621, 0.604, 0.432, 0.008, 0.018);
    rb(M.wood, 0, 0.58, sz * 0.626, 0.585, 0.413, 0.006, 0.017);
    rb(M.color, 0, 0.69, sz * 0.632, 0.276, 0.092, 0.009, 0.012);
    patch(0, 0, 0.69, sz * 0.637, 0.25, 0.076, sz > 0 ? '+z' : '-z');
    rb(M.ivory, 0, 0.495, sz * 0.631, 0.178, 0.102, 0.008, 0.014);
    patch(2, 0, 0.495, sz * 0.6355, 0.16, 0.085, sz > 0 ? '+z' : '-z');
    for (const x of [-0.308, 0.308]) bolt(x, 0.382, sz * 0.622, sz > 0 ? '+z' : '-z');
  }
  // Fitted mattress, piping, coloured pillow and a neatly folded light quilt.
  rb(M.pipe, 0, 0.349, 0, 0.665, 0.011, 1.165, 0.005);
  rb(M.linen, 0, 0.345, 0, 0.66, 0.13, 1.16, 0.028, soft);
  rb(M.pipe, 0, 0.443, -0.42, 0.497, 0.009, 0.357, 0.004);
  rb(M.cloth, 0, 0.447, -0.42, 0.49, 0.075, 0.35, 0.032, soft);
  patch(5, 0, 0.485, -0.42, 0.17, 0.084, 'up');
  rb(M.pipe, 0, 0.423, 0.328, 0.552, 0.009, 0.318, 0.004);
  rb(M.cloth, 0, 0.43, 0.328, 0.545, 0.04, 0.31, 0.018, soft);
  rb(M.linen, 0, 0.451, 0.375, 0.545, 0.009, 0.062, 0.004);
  for (const z of (variant === 1 ? [0.367, 0.388] : variant === 2 ? [0.354, 0.396] : [0.365, 0.386])) {
    rb(M.color, 0, 0.456, z, 0.51, 0.0025, variant === 2 ? 0.006 : 0.003, 0.001);
  }
  patch(5, 0, 0.452, 0.295, 0.39, 0.112, 'up');
  patch(4, 0.25, 0.456, 0.39, 0.042, 0.027, 'up');
}

function highChair(variant, row) {
  const seatZ = -0.115, top = variant === 0 ? 0.9715 : variant === 1 ? 0.9647 : 0.929;
  // Original four straight legs, with the two splayed side braces retained.
  for (const sx of [-1, 1]) for (const z of [-0.235, 0.005]) {
    rb(M.wood, sx * 0.12, 0.299, z, 0.045, 0.554, 0.045, 0.007);
    rb(M.dark, sx * 0.12, 0.012, z, 0.047, 0.024, 0.047, 0.006);
  }
  for (const sx of [-1, 1]) {
    const brace = rb(M.wood, 0, 0, 0, 0.048, 0.624, 0.037, 0.008);
    transform(brace, { rotX: -19, rotZ: sx * 8, move: [sx * 0.195, 0.315, -0.015] });
    for (const z of [-0.21, -0.02]) {
      const support = rb(M.color, 0, 0, 0, 0.028, 0.232, 0.025, 0.006);
      transform(support, { rotZ: sx * -18, move: [sx * 0.18, 0.705, z] });
    }
    rb(M.wood, sx * 0.1444, 0.776, -0.2632, 0.035, 0.306, 0.045, 0.007);
    rb(M.ivory, sx * 0.215, 0.84, seatZ, 0.07, 0.055, 0.361, 0.015, soft);
    bolt(sx * 0.1909, 0.607, 0.005, sx > 0 ? '+x' : '-x', 0.008);
    bolt(sx * 0.2509, 0.827, -0.022, sx > 0 ? '+x' : '-x', 0.006);
    bolt(sx * 0.1444, 0.792, -0.2868, '-z', 0.0055);
    for (const y of [0.247, 0.382, 0.424]) dot(M.dark, sx * 0.143, y, 0.005, 0.0033, 0.0013, 'x', 6);
    // Small under-tray latches are tucked just below the removable tray.
    rb(M.metal, sx * 0.176, 0.755, 0.082, 0.034, 0.018, 0.045, 0.005);
  }
  rb(M.color, 0, 0.608, seatZ, 0.38, 0.064, 0.38, 0.019, soft);
  rb(M.pipe, 0, 0.642, seatZ, 0.347, 0.01, 0.322, 0.004);
  rb(M.cloth, 0, 0.65, seatZ, 0.34, 0.027, 0.315, 0.013, soft);
  if (variant === 0) {
    rb(M.color, 0, (top + 0.7505) / 2, -0.2632, 0.3648, top - 0.7505, 0.045, 0.018, soft);
    patch(6, 0, 0.906, -0.2399, 0.20, 0.091);
  } else if (variant === 1) {
    for (const x of [-0.114, 0, 0.114]) rb(M.color, x, top - 0.1105, -0.2632, 0.0456, 0.221, 0.04, 0.011);
  } else {
    for (const y of [0.7828, 0.895]) rb(M.color, 0, y, -0.2632, 0.3648, 0.068, 0.04, 0.014, soft);
  }
  // Tray and its shallow removable liner face +z, as in the source models.
  rb(M.ivory, 0, 0.78, 0.145, 0.52, 0.045, 0.32, 0.024, soft);
  trayLip(0, 0.802, 0.145, 0.508, 0.308);
  patch(1, 0, 0.78, 0.3056, 0.137, 0.029);
  // Three-part restraint, metal buckle, and a contrasting sewn lap belt.
  rb(M.dark, 0, 0.669, -0.072, 0.295, 0.008, 0.025, 0.003);
  rb(M.dark, 0, 0.699, 0.055, 0.024, 0.107, 0.008, 0.003);
  rb(M.metal, 0, 0.697, 0.061, 0.037, 0.028, 0.009, 0.005);
  rb(M.dark, 0, 0.697, 0.066, 0.020, 0.012, 0.003, 0.001);
  // Original coloured footboard, with actual anti-slip treads and fixings.
  rb(M.color, 0, 0.31, 0.055, 0.31, 0.035, 0.20, 0.012, soft);
  for (const z of [0.009, 0.055, 0.101]) box(M.pipe, 0, 0.329, z, 0.258, 0.004, 0.008);
  for (const x of [-0.13, 0.13]) bolt(x, 0.308, 0.156, '+z', 0.0055);
  patch(7, 0, 0.31, 0.156, 0.092, 0.027);
  patch(3, 0, 0.598, -0.306, 0.165, 0.035, '-z');
  // A small child's bowl, spoon and two handled beaker make the tray useful.
  dish(M.color, -0.077, 0.803, 0.147, 0.064, 0.025);
  dot(M.ivory, -0.077, 0.812, 0.147, 0.047, 0.005, 'y', 12);
  for (const [dx, dz] of [[-0.016, -0.008], [0.018, -0.005], [0, 0.018]]) rb(M.peach, -0.077 + dx, 0.819, 0.147 + dz, 0.018, 0.012, 0.017, 0.005);
  dish(M.mint, 0.114, 0.803, 0.095, 0.027, 0.053, 12);
  for (const sx of [-1, 1]) {
    rb(M.mint, 0.114 + sx * 0.032, 0.833, 0.095, 0.012, 0.029, 0.012, 0.005);
    rb(M.mint, 0.114 + sx * 0.025, 0.845, 0.095, 0.018, 0.008, 0.012, 0.003);
  }
  const spoon = rb(M.wood, 0.092, 0.808, 0.213, 0.013, 0.006, 0.074, 0.003);
  transform(spoon, { rotY: -22, about: [0.092, 0.808, 0.213] });
  const tip = dot(M.ivory, 0.092, 0.809, 0.179, 0.016, 0.004, 'y', 10);
  transform(tip, { rotY: -22, about: [0.092, 0.808, 0.213] });
}

async function atlas() {
  const c = svgColor;
  const text = (x, y, s, content, fill = c('navy')) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" text-anchor="middle" fill="${fill}">${content}</text>`;
  const stars = (x, y) => `<g fill="${c('butter')}"><path d="M${x} ${y - 12}l3 8 9 1-7 5 2 9-7-5-7 5 2-9-7-5 9-1z"/></g>`;
  const tiles = [
    `<rect x="7" y="7" width="242" height="114" rx="24" fill="${c('cream')}" stroke="${c('brass')}" stroke-width="4"/>${stars(39, 53)}${text(144, 60, 37, '잘 자요')}${text(137, 96, 20, '포근한 꿈')}`,
    `<rect x="8" y="9" width="240" height="110" rx="22" fill="${c('cream')}" stroke="${c('sand')}" stroke-width="4"/>${text(128, 87, 66, '냠냠')}`,
    `<path d="M118 19a35 35 0 1 0 28 56 31 31 0 0 1-28-56" fill="${c('butter')}"/>${stars(65, 43)}${stars(187, 65)}${text(128, 114, 20, '꿈이 자라는 곳')}`,
    `<rect x="5" y="10" width="246" height="108" rx="15" fill="${c('cream')}" stroke="${c('brass')}" stroke-width="3"/>${text(128, 65, 33, '튼튼한 우리 의자')}${text(128, 102, 21, '식사 후 닦아 주세요')}`,
    `<rect x="6" y="5" width="244" height="118" rx="8" fill="${c('ivory')}" stroke="${c('navy')}" stroke-width="3"/>${text(128, 53, 29, '순면 100%')}${text(128, 93, 24, '포근포근')}`,
    `<rect x="5" y="5" width="246" height="118" rx="14" fill="${c('ivory')}"/><path d="M17 18h222v92H17z" fill="none" stroke="${c('teal')}" stroke-width="3" stroke-dasharray="5 5"/>${stars(55, 54)}${stars(202, 74)}<path d="M128 35a27 27 0 1 0 22 43 24 24 0 0 1-22-43" fill="${c('butter')}"/>`,
    `<rect x="4" y="4" width="248" height="120" rx="30" fill="${c('sky')}"/><path d="M56 82c-7-23 12-39 27-28 9-30 49-31 59-7 29-8 47 14 35 35z" fill="${c('ivory')}"/>${stars(199, 39)}<path d="M93 86q13 15 26 0m9 0q13 15 26 0" fill="none" stroke="${c('teal')}" stroke-width="4"/>`,
    `${text(128, 73, 39, '발 받침')}${text(128, 108, 21, '한 칸씩 쑥쑥')}`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c('ivory')}"/>${tiles.map((v, i) => `<g transform="translate(${(i % 2) * 256},${Math.floor(i / 2) * 128})">${v}</g>`).join('')}</svg>`, 512, 512);
}

function fit(row) {
  const parts = allParts();
  // Measure actual vertices, including physical printed labels and screw slots;
  // kit decals otherwise have a padded occlusion box rather than their envelope.
  for (const part of parts) bounds(part);
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  for (const part of parts) if (part.decal && [0, 1, 2].some(k => Math.abs(part.box.min[k] - lo[k]) < 1e-8 || Math.abs(part.box.max[k] - hi[k]) < 1e-8)) {
    // Physical stickers on the outer envelope also participate in sizeCheck.
    part.decal = false;
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...normal);
      for (let k = 0; k < 3; k++) { part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k]; part.normals[i + k] = normal[k] / len; }
    }
    bounds(part);
  }
}

export default async function make(row) {
  const variant = row.short.includes('-003-') ? 1 : row.short.includes('-002-') ? 2 : 0;
  const accent = [P.sky, P.blush, P.sage][variant];
  const materials = [
    { name: 'Warm oak / fine grain', texture: 0 },
    { name: 'End grain and routed joints', texture: 0, color: rgba(WOODS.oak.base.map((v, i) => Math.round(v / WOODS.pine.base[i] * 255))) },
    { name: 'Blue / rose / leaf enamel', texture: 1, color: pigment(accent) },
    { name: 'Warm ivory washable tray', texture: 1, color: rgba(P.ivory) },
    { name: 'Coloured woven cotton', texture: 2, color: pigment(accent) },
    { name: 'Cream cotton mattress', texture: 2, color: rgba(P.ivory) },
    { name: 'Contrasting stitched piping', texture: 2, color: rgba(P.cream) },
    { name: 'Satin brass fittings', texture: 3 },
    { name: 'Soft navy straps and foot pads', texture: 2, color: pigment(P.navy) },
    { name: 'Shared Korean nursery label atlas', texture: 4 },
    { name: 'Peach fruit pieces', texture: 1, color: pigment(P.peach) },
    { name: 'Mint handled beaker', texture: 1, color: pigment(P.mint) },
  ];
  if (row.short.includes('-cradle-')) cradle(variant); else highChair(variant, row);
  fit(row);
  return { materials, textures: [
    await woodTexture('oak', { seed: 55, size: 128, marks: true }),
    await paintTexture(P.white, { seed: 55, size: 128, chips: 1 }),
    await fabricTexture(P.white, { seed: 55, size: 128 }),
    await metalTexture(P.brass, { seed: 55, size: 64 }),
    await atlas(),
  ], bake: { strength: 0.34, far: 0.22, rays: 32 } };
}
