// 대장간 공방: retain the two-storey gable, ridge monitor, twin forge flues,
// and the original open, post-supported smithing shelter on the right.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, plasterTexture, brickTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const P = PALETTE;
const C = (rgb) => [...rgb.map((v) => v / 255), 1];
const hex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
const M = { plaster: 0, ash: 1, brick: 2, roof: 3, wood: 4, glass: 5, ink: 6, steel: 7, brass: 8, teal: 9, cream: 10, clay: 11, sage: 12, sand: 13, water: 14, atlas: 15, butter: 16 };

function sticker(x, y, z, w, h, region, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, rw, rh] = region.map((n) => n / 256);
  part.uvs = part.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw));
  return part;
}

function tapered(mat, x, y0, z, bw, bd, tw, td, h) {
  const part = box(mat, x, y0 + h / 2, z, bw, h, bd);
  for (let i = 0; i < part.positions.length; i += 3) {
    const t = (part.positions[i + 1] - y0) / h;
    part.positions[i] = x + (part.positions[i] - x) * (bw + (tw - bw) * t) / bw;
    part.positions[i + 2] = z + (part.positions[i + 2] - z) * (bd + (td - bd) * t) / bd;
    const nx = part.normals[i], nz = part.normals[i + 2];
    if (nx || nz) {
      const ny = nx ? (bw - tw) / (2 * h) : (bd - td) / (2 * h);
      const l = Math.hypot(nx, ny, nz);
      part.normals.splice(i, 3, nx / l, ny / l, nz / l);
    }
  }
  return part;
}

function beam(mat, a, b, thick = 0.045) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d);
  const part = box(mat, 0, 0, 0, thick, len, thick);
  transform(part, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
  return part;
}

function windowFront(x, y, z, w, h, facing = '+z') {
  const side = facing === '-z' ? -1 : 1;
  box(M.wood, x, y, z, w + 0.13, h + 0.13, 0.105);
  decal(M.glass, x, y, z + side * 0.055, w, h, facing);
  box(M.cream, x, y, z + side * 0.069, 0.045, h, 0.028);
  box(M.cream, x, y - 0.045, z + side * 0.069, w, 0.035, 0.028);
  roundedBox(M.sand, x, y - h / 2 - 0.09, z + side * 0.04, w + 0.22, 0.09, 0.22, 0.018, { seg: 1, res: 3 });
  box(M.wood, x, y + h / 2 + 0.09, z, w + 0.22, 0.08, 0.12);
}

function windowSide(x, y, z, w, h, facing) {
  const s = facing === '+x' ? 1 : -1;
  box(M.wood, x, y, z, 0.095, h + 0.13, w + 0.13);
  decal(M.glass, x + s * 0.052, y, z, w, h, facing);
  box(M.cream, x + s * 0.067, y, z, 0.025, h, 0.045);
  box(M.cream, x + s * 0.067, y - 0.02, z, 0.025, 0.04, w);
  box(M.sand, x + s * 0.035, y - h / 2 - 0.08, z, 0.23, 0.09, w + 0.21);
}

function plant(x, z, scale = 1) {
  tapered(M.clay, x, 0.08, z, 0.25 * scale, 0.25 * scale, 0.34 * scale, 0.34 * scale, 0.31 * scale);
  box(M.wood, x, 0.08 + 0.31 * scale, z, 0.28 * scale, 0.018, 0.28 * scale);
  for (const [dx, dz, h] of [[-0.08, 0, 0.29], [0.06, 0.05, 0.4], [0, -0.07, 0.32]]) {
    const p = roundedBox(M.sage, x + dx * scale, 0.08 + (0.31 + h / 2) * scale, z + dz * scale,
      0.14 * scale, h * scale, 0.13 * scale, 0.05 * scale, { seg: 1, res: 2 });
    transform(p, { rotZ: dx < 0 ? 20 : -15, about: [x + dx * scale, 0.08 + 0.31 * scale, z + dz * scale] });
  }
}

function anvil(x, y, z) {
  // Extruded real anvil silhouette: horn, face, narrow waist, spreading foot.
  const outline = [[-0.29, 0], [0.29, 0], [0.29, 0.065], [0.12, 0.13], [0.12, 0.26],
    [0.34, 0.26], [0.38, 0.4], [-0.22, 0.4], [-0.64, 0.28], [-0.27, 0.27], [-0.12, 0.23], [-0.12, 0.13], [-0.29, 0.065]];
  const positions = [], normals = [], uvs = [], indices = [], depth = 0.28;
  const addFace = (vertices, n) => {
    const start = positions.length / 3;
    for (const v of vertices) { positions.push(...v); normals.push(...n); uvs.push(0, 0); }
    for (let i = 1; i < vertices.length - 1; i++) indices.push(start, start + i, start + i + 1);
  };
  // Concave front/back are split into horizontal silhouette strips.
  const strips = [
    [[-0.29, 0], [0.29, 0], [0.29, 0.065], [-0.29, 0.065]],
    [[-0.29, 0.065], [0.29, 0.065], [0.12, 0.13], [-0.12, 0.13]],
    [[-0.12, 0.13], [0.12, 0.13], [0.12, 0.26], [-0.12, 0.26]],
    [[-0.27, 0.26], [0.34, 0.26], [0.38, 0.4], [-0.22, 0.4]],
    [[-0.64, 0.28], [-0.27, 0.27], [-0.22, 0.4]],
  ];
  for (const side of [-1, 1]) for (const strip of strips) {
    const verts = strip.map(([a, b]) => [x + a, y + b, z + side * depth / 2]);
    addFace(side > 0 ? verts : verts.reverse(), [0, 0, side]);
  }
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    addFace([[x + a[0], y + a[1], z - depth / 2], [x + b[0], y + b[1], z - depth / 2],
      [x + b[0], y + b[1], z + depth / 2], [x + a[0], y + a[1], z + depth / 2]], [dy / l, -dx / l, 0]);
  }
  allParts().push({ material: M.ink, positions, normals, uvs, indices,
    box: { min: [x - 0.64, y, z - depth / 2], max: [x + 0.38, y + 0.4, z + depth / 2] } });
  box(M.steel, x + 0.07, y + 0.405, z, 0.57, 0.026, 0.29);
}

function tubRim(x, y, z) {
  const positions = [], normals = [], uvs = [], indices = [], count = 12;
  for (let i = 0; i <= count; i++) for (const r of [0.222, 0.195]) {
    const a = i * Math.PI * 2 / count;
    positions.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
    normals.push(0, 1, 0); uvs.push(0, 0);
  }
  for (let i = 0; i < count; i++) {
    const j = i * 2;
    indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
  }
  allParts().push({ material: M.steel, positions, normals, uvs, indices,
    box: { min: [x - 0.222, y - 0.001, z - 0.222], max: [x + 0.222, y + 0.001, z + 0.222] } });
}

async function signAtlas() {
  const col = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect width="256" height="256" fill="${col.cream}"/>
    <rect x="2" y="2" width="252" height="60" rx="5" fill="${col.teal}" stroke="${col.brass}" stroke-width="3"/>
    <g fill="${col.ivory}"><path d="M12 33H54L49 41H30L26 47H47V51H17V47H23L25 41L12 37Z"/>
      <path d="M23 10L42 19L39 25L20 16Z"/><path d="M32 22L36 24L29 37L25 35Z"/>
      <text x="156" y="34" text-anchor="middle" font-size="29" font-weight="bold" font-family="WenQuanYi Zen Hei">대장간 공방</text>
      <text x="157" y="52" text-anchor="middle" font-size="10" font-family="WenQuanYi Zen Hei">생활도구 · 수리 · 제작</text></g>
    <rect y="66" width="126" height="60" rx="5" fill="${col.teal}"/>
    <text x="63" y="93" text-anchor="middle" font-size="23" fill="${col.ivory}" font-family="WenQuanYi Zen Hei">영업중</text>
    <text x="63" y="115" text-anchor="middle" font-size="12" fill="${col.ivory}" font-family="WenQuanYi Zen Hei">09:00 — 18:00</text>
    <rect x="130" y="66" width="126" height="60" rx="5" fill="${col.navy}"/>
    <text x="193" y="107" text-anchor="middle" font-size="38" fill="${col.ivory}" font-family="WenQuanYi Zen Hei">12-3</text>
    <rect y="130" width="126" height="122" rx="6" fill="${col.charcoal}"/>
    <rect x="5" y="135" width="116" height="112" rx="3" fill="none" stroke="${col.sand}" stroke-width="2"/>
    <g fill="${col.ivory}" text-anchor="middle" font-family="WenQuanYi Zen Hei">
      <text x="63" y="160" font-size="18">수리 · 제작</text><text x="63" y="186" font-size="16">호미 · 낫</text>
      <text x="63" y="210" font-size="16">칼 갈아요</text><text x="63" y="235" font-size="13">손으로 만드는 곳</text></g>
    <rect x="130" y="130" width="126" height="78" fill="${col.charcoal}"/>
    <g fill="${col.clay}"><path d="M133 203L144 185L152 193L165 162L176 183L187 153L201 182L213 169L226 194L240 176L252 203Z"/></g>
    <path d="M136 205L153 190L164 199L182 175L193 194L207 183L221 202L240 189L251 205Z" fill="${col.butter}"/>
    <rect x="130" y="212" width="126" height="40" rx="3" fill="${col.cream}"/>
    <text x="193" y="239" text-anchor="middle" font-size="20" fill="${col.charcoal}" font-family="WenQuanYi Zen Hei">고철 수거</text>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const front = 1.7, rear = -2.16, cx = -0.65, wallW = 3.32, eave = 3.43;
  // Exact catalog footprint, with a low curb and a narrow planted edge.
  roundedBox(M.sand, 0, 0.04, 0, row.w, 0.08, row.d, 0.025, { seg: 1, res: 10 });
  box(M.sage, 0, 0.086, 0, 4.98, 0.012, 4.68);
  box(M.sand, 0, 0.096, 0, 4.8, 0.02, 4.48);
  box(M.ink, cx, 0.16, (front + rear) / 2, wallW + 0.05, 0.16, front - rear + 0.03);
  box(M.ash, cx, 1.18, (front + rear) / 2, wallW, 2.12, front - rear, { uv: 2.5, res: 0.75 });
  box(M.plaster, cx, 2.83, (front + rear) / 2, wallW, 1.2, front - rear, { uv: 2.5, res: 0.7 });
  for (const z of [front + 0.025, rear - 0.025]) box(M.wood, cx, 2.22, z, wallW + 0.13, 0.14, 0.12);
  for (const x of [cx - wallW / 2 - 0.025, cx + wallW / 2 + 0.025]) {
    box(M.wood, x, 2.22, (front + rear) / 2, 0.11, 0.14, front - rear + 0.1);
  }
  for (const x of [-2.25, 0.95]) box(M.wood, x, 1.18, front + 0.025, 0.095, 2.08, 0.095);
  prism(M.roof, M.plaster, cx, eave, -0.22, 3.62, 4.17, 1.14, { ridge: 'z', slab: 0.085, uv: 1.6, res: 0.8 });
  box(M.ink, cx, 4.575, -0.22, 0.12, 0.09, 4.22);
  // Narrow fascia boards under the two roof edges.
  for (const z of [1.88, -2.32]) for (const s of [-1, 1]) {
    beam(M.wood, [cx, 4.57, z], [cx + s * 1.82, 3.42, z], 0.09);
  }
  // Original raised ridge monitor: louvred cheeks rather than a new storey.
  box(M.wood, cx, 4.62, -0.42, 0.9, 0.42, 1.16);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    box(M.ink, cx + side * 0.455, 4.51 + i * 0.075, -0.42, 0.026, 0.036, 0.96);
  }
  prism(M.roof, M.wood, cx, 4.81, -0.42, 1.13, 1.36, 0.27, { ridge: 'z', slab: 0.07, uv: 1.6, res: 2 });
  box(M.ink, cx, 5.09, -0.42, 0.09, 0.05, 1.4);

  // Framed, opaque windows; sills project enough to read from the street.
  for (const x of [-1.72, 0.36]) windowFront(x, 3.05, front + 0.035, 0.64, 0.55);
  for (const x of [-1.55, 0.22]) windowFront(x, 2.97, rear - 0.035, 0.8, 0.66, '-z');
  for (const z of [-1.32, 0.73]) windowSide(-2.345, 2.97, z, 0.81, 0.63, '-x');
  windowSide(1.035, 2.97, 0.87, 0.74, 0.62, '+x');
  windowSide(-2.345, 1.3, -0.7, 1.05, 0.85, '-x');
  windowFront(-0.82, 1.26, rear - 0.04, 1.05, 0.85, '-z');
  // Little gable louvre, echoing the tall slit in the old model.
  box(M.wood, cx, 3.94, 1.878, 0.44, 0.52, 0.065);
  for (let i = 0; i < 5; i++) box(M.brass, cx, 3.76 + i * 0.085, 1.919, 0.34, 0.035, 0.025);

  // Main shop sign, above the shopfront and behind the shallow door canopy.
  roundedBox(M.wood, -0.65, 2.49, front + 0.105, 3.15, 0.54, 0.15, 0.035, { seg: 1, res: 5 });
  sticker(-0.65, 2.49, front + 0.183, 3.03, 0.46, [0, 0, 256, 64]);
  for (const x of [-1.91, 0.61]) box(M.brass, x, 2.49, front + 0.19, 0.038, 0.038, 0.018);

  // Display window: silhouettes sit within the deep frame, with reflection
  // strokes in front, so the game needs no unsupported transparent material.
  windowFront(-1.46, 1.34, front + 0.04, 1.13, 0.94);
  box(M.wood, -1.46, 1.08, front + 0.108, 1.1, 0.045, 0.075);
  box(M.wood, -1.46, 1.58, front + 0.108, 1.1, 0.035, 0.075);
  for (const [x, h] of [[-1.88, 0.27], [-1.66, 0.32], [-1.4, 0.24], [-1.17, 0.3]]) {
    box(M.wood, x, 1.08 + h / 2, front + 0.123, 0.035, h, 0.022);
    box(M.ink, x - 0.035, 1.08 + h, front + 0.127, 0.17, 0.085, 0.027);
  }
  for (const x of [-1.83, -1.57, -1.28]) {
    box(M.clay, x, 1.68, front + 0.123, 0.17, 0.14, 0.035);
    box(M.brass, x, 1.77, front + 0.126, 0.06, 0.045, 0.04);
  }
  for (const x of [-1.93, -1.08]) transform(box(M.cream, x, 1.44, front + 0.153, 0.025, 0.48, 0.008),
    { rotZ: -23, about: [x, 1.44, front + 0.153] });
  box(M.cream, -1.46, 1.34, front + 0.165, 0.045, 0.94, 0.025);

  // The entrance is at the catalogue's front centre, not on the side yard.
  const doorZ = row.entrance.z;
  box(M.wood, 0, 1.1, 1.995, 1.1, 2.04, 0.59);
  box(M.ink, 0, 1.1, doorZ - 0.062, 0.96, 1.96, 0.082);
  box(M.teal, 0, 1.11, doorZ - 0.038, 0.83, 1.9, 0.04);
  decal(M.glass, 0, 1.49, doorZ - 0.016, 0.64, 0.81, '+z');
  box(M.wood, 0, 0.68, doorZ - 0.017, 0.69, 0.62, 0.012);
  for (const x of [-0.49, 0.49]) box(M.wood, x, 1.12, doorZ - 0.055, 0.105, 2.08, 0.11);
  box(M.wood, 0, 2.105, doorZ - 0.055, 1.08, 0.12, 0.11);
  box(M.brass, 0, 1.02, doorZ - 0.012, 0.5, 0.04, 0.018);
  sticker(0, 1.51, doorZ - 0.014, 0.47, 0.223, [0, 66, 126, 60]);
  box(M.sand, 0, 0.115, 2.14, 1.26, 0.07, 0.52);
  box(M.cream, 0, 0.17, 2.25, 1.11, 0.04, 0.3);
  for (let i = 0; i < 6; i++) {
    const x = -0.51 + i * 0.204;
    transform(box(i % 2 ? M.cream : M.teal, x, 2.22, 2.015, 0.204, 0.045, 0.76),
      { rotX: 8, about: [x, 2.22, 2.015] });
  }
  box(M.teal, 0, 2.135, 2.389, 1.225, 0.11, 0.022);
  for (const x of [-0.5, 0.5]) beam(M.ink, [x, 1.94, 2.29], [x, 2.18, 2.38], 0.035);
  box(M.ink, 0.72, 1.95, 1.88, 0.075, 0.075, 0.3);
  roundedBox(M.brass, 0.72, 1.84, 2.0, 0.2, 0.23, 0.16, 0.025, { seg: 1, res: 1 });
  box(M.butter, 0.72, 1.84, 2.086, 0.14, 0.16, 0.018);
  box(M.ink, 0.72, 1.98, 2.0, 0.25, 0.045, 0.2);
  sticker(0.73, 2.12, front + 0.063, 0.32, 0.153, [130, 66, 126, 60]);

  // Brick forge and tapered gathering hood: the two flues set exact height.
  box(M.brick, 1.73, 1.35, -0.67, 1.02, 2.54, 1.12, { uv: 1.25, res: 0.6 });
  for (const y of [0.25, 1.57, 2.56]) box(M.ink, 1.73, y, -0.67, 1.09, 0.075, 1.18);
  tapered(M.brick, 1.73, 2.6, -0.67, 1.02, 1.12, 0.58, 0.64, 1.08);
  box(M.brick, 1.73, 3.7, -0.67, 0.66, 0.12, 0.72);
  for (const x of [1.55, 1.9]) {
    cylinder(M.ink, x, 4.535, -0.67, 0.115, 1.59, { seg: 10, res: 2 });
    cylinder(M.steel, x, 4.02, -0.67, 0.128, 0.055, { seg: 10, res: 2 });
    cylinder(M.clay, x, 5.37, -0.67, 0.155, 0.06, { seg: 10, res: 2 });
    cylinder(M.brass, x, 5.425, -0.67, 0.115, 0.05, { seg: 10, res: 2 });
  }
  box(M.ink, 1.725, 4.83, -0.67, 0.59, 0.045, 0.07);
  for (const x of [1.55, 1.9]) cylinder(M.steel, x, 4.83, -0.67, 0.124, 0.045, { seg: 10, res: 1 });
  box(M.ink, 1.73, 1.12, -0.096, 0.75, 0.57, 0.06);
  sticker(1.73, 1.11, -0.062, 0.63, 0.39, [130, 130, 126, 78]);
  box(M.ink, 1.73, 0.865, -0.005, 0.98, 0.12, 0.4);
  for (let i = 0; i < 5; i++) box(i % 2 ? M.brass : M.butter, 1.48 + i * 0.12, 0.95, 0.105, 0.09, 0.045, 0.075);

  // Sloping right-hand shelter, timber posts, shoes, and knee braces.
  transform(box(M.roof, 1.73, 2.59, 0.85, 1.56, 0.1, 2.91, { uv: 1.5, res: 0.8 }),
    { rotZ: -15.5, about: [1.73, 2.59, 0.85] });
  for (const z of [-0.47, 2.14]) {
    box(M.wood, 2.34, 1.235, z, 0.135, 2.31, 0.135);
    box(M.ink, 2.34, 0.16, z, 0.18, 0.16, 0.18);
    beam(M.wood, [2.34, 2.02, z], [1.97, 2.5, z], 0.08);
    const fascia = box(M.wood, 1.73, 2.53, z + 0.035, 1.56, 0.12, 0.11);
    transform(fascia, { rotZ: -15.5, about: [1.73, 2.53, z + 0.035] });
  }
  box(M.wood, 2.34, 2.38, 0.85, 0.13, 0.13, 2.76);
  cylinder(M.wood, 1.74, 0.34, 1.32, 0.28, 0.52, { seg: 10, res: 1 });
  for (const y of [0.21, 0.49]) cylinder(M.ink, 1.74, y, 1.32, 0.286, 0.037, { seg: 10, res: 1 });
  anvil(1.74, 0.6, 1.32);
  beam(M.wood, [1.55, 1.041, 1.31], [2.07, 1.041, 1.31], 0.043);
  box(M.steel, 2.07, 1.067, 1.31, 0.17, 0.1, 0.1);
  // The quench tub sits on the paving, with a deliberately opaque water top.
  cylinder(M.ink, 1.29, 0.26, 2.0, 0.21, 0.36, { seg: 10, res: 1 });
  cylinder(M.steel, 1.29, 0.44, 2.0, 0.222, 0.035, { seg: 12, res: 1, caps: false });
  tubRim(1.29, 0.458, 2.0);
  cylinder(M.water, 1.29, 0.446, 2.0, 0.189, 0.012, { seg: 10, res: 1 });
  box(M.steel, 1.29, 0.45, 2.0, 0.15, 0.009, 0.018);
  // Wall tool rack, hooks, and three large, readable hanging implements.
  box(M.wood, 1.04, 1.69, 0.78, 0.07, 0.72, 1.03);
  for (const z of [0.43, 0.78, 1.13]) {
    box(M.brass, 1.095, 1.94, z, 0.07, 0.06, 0.045);
    box(M.wood, 1.112, 1.62, z, 0.035, 0.53, 0.04);
    box(M.steel, 1.12, 1.34, z, 0.065, 0.15, 0.18);
  }
  beam(M.ink, [2.15, 0.11, 0.44], [2.19, 1.12, -0.035], 0.028);
  beam(M.ink, [2.26, 0.11, 0.44], [2.16, 1.12, -0.035], 0.028);
  box(M.steel, 2.18, 1.14, -0.035, 0.095, 0.12, 0.045);

  // Stacked stock at the old ingot tray position, with raised timber sides.
  box(M.wood, -1.79, 0.165, 2.04, 0.83, 0.13, 0.53);
  for (const x of [-2.1775, -1.4025]) box(M.wood, x, 0.26, 2.04, 0.055, 0.14, 0.53);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    tapered((i + j) % 2 ? M.steel : M.brass, -2.04 + i * 0.25, 0.23, 1.9 + j * 0.23, 0.19, 0.19, 0.14, 0.15, 0.11);
  }
  // Small pavement notice board, no printed brand or real business identity.
  for (const x of [-1.31, -0.87]) for (const s of [-1, 1]) {
    beam(M.wood, [x, 0.12, 2.08 + s * 0.2], [x, 0.96, 2.15], 0.05);
  }
  box(M.wood, -1.09, 0.68, 2.225, 0.53, 0.7, 0.065);
  sticker(-1.09, 0.68, 2.26, 0.46, 0.6, [0, 130, 126, 122]);
  plant(-2.32, 1.98, 0.7);
  plant(2.13, 1.79, 0.7);

  // Rear service details: bracket-mounted condenser, fan, pipes and a bench.
  const acStart = allParts().length;
  box(M.cream, 0.12, 1.57, -2.305, 0.86, 0.49, 0.24);
  cylinder(M.ink, -0.06, 1.57, -2.436, 0.17, 0.02, { axis: 'z', seg: 10, res: 1 });
  cylinder(M.steel, -0.06, 1.57, -2.451, 0.13, 0.012, { axis: 'z', seg: 10, res: 1 });
  for (let i = 0; i < 4; i++) box(M.ink, 0.35, 1.43 + i * 0.085, -2.43, 0.22, 0.025, 0.015);
  for (const x of [-0.2, 0.43]) {
    box(M.ink, x, 1.27, -2.28, 0.055, 0.11, 0.26);
    beam(M.ink, [x, 1.19, -2.17], [x, 1.32, -2.39], 0.035);
  }
  box(M.cream, 0.65, 1.27, -2.26, 0.045, 1.1, 0.055);
  box(M.cream, 0.58, 1.8, -2.26, 0.18, 0.045, 0.055);
  for (const part of allParts().slice(acStart)) transform(part, { move: [0, 0, 0.07] });
  for (const x of [-2.36, 1.09]) {
    cylinder(M.steel, x, 1.78, -2.27, 0.036, 3.36, { seg: 8, res: 4 });
    for (const y of [0.6, 2.75]) box(M.ink, x, y, -2.27, 0.1, 0.04, 0.1);
    beam(M.steel, [x, 0.16, -2.27], [x, 0.16, -2.35], 0.065);
  }
  for (const x of [-2.46, 1.16]) box(M.ink, x, 3.38, -0.22, 0.09, 0.09, 4.22);
  box(M.wood, -1.53, 0.54, -2.29, 1.1, 0.075, 0.21);
  box(M.wood, -1.53, 0.8, -2.205, 1.1, 0.16, 0.065);
  for (const x of [-1.93, -1.13]) box(M.ink, x, 0.315, -2.29, 0.07, 0.47, 0.17);
  // A modest herb box belongs to the upstairs workshop, not a new wing.
  box(M.wood, -1.55, 2.43, -2.28, 0.98, 0.17, 0.17);
  box(M.ink, -1.55, 2.522, -2.28, 0.88, 0.015, 0.12);
  for (const x of [-1.91, -1.67, -1.43, -1.19]) {
    roundedBox(M.sage, x, 2.61, -2.28, 0.22, 0.2, 0.18, 0.055, { seg: 1, res: 2 });
  }
  // Compact metal recycling bin and its lid are both grounded.
  box(M.teal, 1.87, 0.36, -1.72, 0.48, 0.56, 0.43);
  box(M.ink, 1.87, 0.66, -1.72, 0.52, 0.055, 0.47);
  sticker(1.87, 0.4, -1.942, 0.36, 0.114, [130, 212, 126, 40], '-z');

  return {
    materials: [
      { name: 'Warm cream render', texture: 0, color: C(P.cream) },
      { name: 'Original ash-grey lower storey', texture: 0, color: C(P.warmGrey) },
      { name: 'Handmade forge brick', texture: 1 },
      { name: 'Muted slate roof tiles', texture: 2 },
      { name: 'Walnut beams and joinery', texture: 3 },
      { name: 'Opaque reflective window glass', texture: 4 },
      { name: 'Soot-black iron', color: C(P.charcoal) },
      { name: 'Brushed steel', color: C(P.steel) },
      { name: 'Warm brass', color: C(P.brass) },
      { name: 'Pastel teal paint', color: C(P.teal) },
      { name: 'Ivory frames and canvas', color: C(P.ivory) },
      { name: 'Terracotta', color: C(P.clay) },
      { name: 'Sage leaves and edge planting', color: C(P.sage) },
      { name: 'Sandstone paving', color: C(P.sand) },
      { name: 'Opaque quench water', color: C(P.sky) },
      { name: 'Korean workshop sign and notices', texture: 5 },
      { name: 'Warm door light and forge coals', color: C(P.butter) },
    ],
    textures: [await plasterTexture(P.ivory, { size: 128 }), await brickTexture(P.clay, { rows: 7, size: 256 }),
      await roofTexture(P.navy, { rows: 6, size: 256 }), await woodTexture(WOODS.walnut, { size: 128 }),
      await glassTexture({ tint: P.sky, size: 128 }), await signAtlas()],
    bake: { rays: 48, far: 0.72, strength: 0.34 },
  };
}
