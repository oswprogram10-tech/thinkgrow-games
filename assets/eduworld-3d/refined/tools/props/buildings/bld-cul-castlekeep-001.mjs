// A neighbourhood castle attraction: square keep, two slate-blue front turrets,
// crenellated curtain walls and the original right-hand moat/drawbridge.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, brickTexture, plasterTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const hex = (color) => '#' + color.map((n) => n.toString(16).padStart(2, '0')).join('');
const rgba = (color) => [...color.map((n) => {
  const s = n / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const STONE = 0, TRIM = 1, ROOF = 2, WOOD = 3, GLASS = 4, SIGN = 5;
const IRON = 6, GOLD = 7, RED = 8, GREEN = 9, WATER = 10, SOIL = 11, GLOW = 12, PALE = 13;

function soft(mat, x, y, z, w, h, d, radius = 0.035) {
  return roundedBox(mat, x, y, z, w, h, d, radius, { seg: 1, res: 8, uv: 1.1 });
}

function disk(mat, x, y, z, radius, depth, seg = 8) {
  // Rotate the y-axis primitive so cap winding and normals stay consistent.
  return transform(cylinder(mat, x, y, z, radius, depth, { seg, res: 10 }),
    { rotX: 90, about: [x, y, z] });
}

function rod(mat, from, to, radius = 0.025, seg = 6) {
  const delta = to.map((n, i) => n - from[i]);
  const length = Math.hypot(...delta);
  const part = cylinder(mat, 0, 0, 0, radius, length, { seg, res: 10 });
  transform(part, {
    rotZ: -Math.acos(delta[1] / length) * 180 / Math.PI,
  });
  // The first rotation puts the rod in xy; the y rotation points its horizontal component.
  transform(part, { rotY: -Math.atan2(delta[2], delta[0]) * 180 / Math.PI,
    move: from.map((n, i) => n + delta[i] / 2) });
  return part;
}

// Faceted polygonal spires use only kit boxes: four sloping slate roof planes.
function pyramid(x, y, z, width, height) {
  const half = width / 2;
  const length = Math.hypot(half, height);
  const angle = Math.atan2(height, half) * 180 / Math.PI;
  for (const sign of [-1, 1]) {
    const p = box(ROOF, 0, 0, 0, width, 0.055, length, { uv: 1.1 });
    // Taper the flat slab into a triangular roof face before tilting it.
    for (let i = 0; i < p.positions.length; i += 3) {
      const factor = Math.max(0.012, (sign * p.positions[i + 2] + length / 2) / length);
      p.positions[i] *= factor;
    }
    transform(p, { rotX: sign * angle, move: [x, y + height / 2, z + sign * half / 2] });
  }
  for (const sign of [-1, 1]) {
    const p = box(ROOF, 0, 0, 0, length, 0.055, width, { uv: 1.1 });
    for (let i = 0; i < p.positions.length; i += 3) {
      const factor = Math.max(0.012, (sign * p.positions[i] + length / 2) / length);
      p.positions[i + 2] *= factor;
    }
    transform(p, { rotZ: -sign * angle, move: [x + sign * half / 2, y + height / 2, z] });
  }
}

function spire(x, y, z, radius, height) {
  const part = cylinder(ROOF, x, y + height / 2, z, radius, height, { seg: 8, res: 10, uv: 1.1 });
  for (let i = 0; i < part.positions.length; i += 3) {
    const fraction = Math.max(0.002, 1 - (part.positions[i + 1] - y) / height);
    part.positions[i] = x + (part.positions[i] - x) * fraction;
    part.positions[i + 2] = z + (part.positions[i + 2] - z) * fraction;
    if (Math.abs(part.normals[i + 1]) < 0.1) {
      const length = Math.hypot(height, radius);
      part.normals[i] *= height / length;
      part.normals[i + 1] = radius / length;
      part.normals[i + 2] *= height / length;
    }
  }
  transform(part, {});
}

function patch(x, y, z, w, h, facing, rect) {
  const part = decal(SIGN, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (rect[0] + part.uvs[i] * rect[2]) / 512;
    part.uvs[i + 1] = (rect[1] + part.uvs[i + 1] * rect[3]) / 256;
  }
  return part;
}

function windowAt(x, y, z, width = 0.62, height = 0.84, facing = '+z', books = false) {
  const side = facing === '+x' || facing === '-x';
  const sign = facing === '-z' || facing === '-x' ? -1 : 1;
  const place = (u, v, offset, w, h, d, mat) => side
    ? box(mat, x + sign * offset, y + v, z - sign * u, d, h, w)
    : box(mat, x + sign * u, y + v, z + sign * offset, w, h, d);
  place(0, 0, 0, width + 0.16, height + 0.16, 0.065, IRON);
  const glass = side ? [x + sign * 0.038, y, z] : [x, y, z + sign * 0.038];
  decal(GLASS, ...glass, width, height, facing);
  for (const u of [-width / 2 - 0.025, width / 2 + 0.025]) place(u, 0, 0.06, 0.075, height + 0.16, 0.12, TRIM);
  for (const v of [-height / 2 - 0.035, height / 2 + 0.035]) place(0, v, 0.06, width + 0.19, 0.085, 0.12, TRIM);
  place(0, -0.03, 0.07, 0.045, height, 0.09, WOOD);
  place(0, height * 0.12, 0.07, width, 0.04, 0.09, WOOD);
  place(0, -height / 2 - 0.11, 0.10, width + 0.27, 0.12, 0.25, TRIM);
  if (books) {
    for (let i = 0; i < 4; i++) place(-0.20 + i * 0.12, -height / 2 + 0.13, 0.052,
      0.075, 0.19 + (i % 2) * 0.06, 0.025, [RED, GOLD, GREEN, PALE][i]);
  }
}

function planter(x, z, flowers = false) {
  cylinder(RED, x, 0.34, z, 0.19, 0.30, { seg: 8, res: 10 });
  cylinder(TRIM, x, 0.49, z, 0.21, 0.065, { seg: 8, res: 10 });
  cylinder(SOIL, x, 0.525, z, 0.17, 0.018, { seg: 8, res: 10 });
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.105, yy = 0.65 + (i % 2) * 0.12;
    cylinder(GREEN, xx, yy, z, 0.105, 0.27, { seg: 5, res: 10 });
    if (flowers) soft(i % 2 ? GOLD : RED, xx, yy + 0.15, z, 0.12, 0.10, 0.13, 0.035);
  }
}

export default async function make(row) {
  const textures = [
    await brickTexture(P.sand, { rows: 7, mortar: P.cream, size: 256 }),
    await plasterTexture(P.cream, { size: 128 }),
    await roofTexture(P.navy, { rows: 7, size: 256 }),
    await woodTexture('oak', { size: 128, marks: false }),
    await glassTexture({ tint: P.sky, size: 128 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="${hex(P.cream)}"/>
      <rect x="5" y="5" width="502" height="118" rx="10" fill="${hex(P.navy)}" stroke="${hex(P.brass)}" stroke-width="5"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <text x="256" y="60" font-size="50" fill="${hex(P.ivory)}">중세 성채</text>
        <text x="256" y="103" font-size="30" fill="${hex(P.butter)}">망루 · 도개교 게이트</text>
        <rect x="3" y="136" width="122" height="114" rx="10" fill="${hex(P.teal)}"/>
        <text x="64" y="176" font-size="24" fill="${hex(P.ivory)}">성채길</text>
        <text x="64" y="222" font-size="40" fill="${hex(P.ivory)}">12-3</text>
        <rect x="136" y="136" width="240" height="114" rx="8" fill="${hex(P.ivory)}" stroke="${hex(P.brass)}" stroke-width="4"/>
        <text x="256" y="172" font-size="28" fill="${hex(P.navy)}">관람 안내</text>
        <text x="256" y="208" font-size="23" fill="${hex(P.charcoal)}">망루 · 도개교 체험</text>
        <text x="256" y="237" font-size="20" fill="${hex(P.navy)}">09:00 — 18:00</text>
        <rect x="388" y="136" width="120" height="114" rx="8" fill="${hex(P.sage)}"/>
        <text x="448" y="180" font-size="25" fill="${hex(P.charcoal)}">환영해요</text>
        <text x="448" y="218" font-size="22" fill="${hex(P.charcoal)}">열린 성채</text>
      </g></svg>`, 512, 256),
  ];
  const materials = [
    { name: 'Warm limestone courses', texture: 0 },
    { name: 'Soft ivory dressed stone', texture: 1 },
    { name: 'Slate blue roof shingles', texture: 2 },
    { name: 'Oak gates and bridge boards', texture: 3 },
    { name: 'Opaque reflected glass with curtain edges', texture: 4 },
    { name: 'Korean castle visitor signs', texture: 5 },
    ...[
      ['Iron fittings', P.charcoal], ['Brass caps and heraldry', P.brass],
      ['Muted red banners and terracotta', P.clay], ['Sage planting', P.sage],
      ['Pastel moat water', P.teal], ['Planter soil', P.warmGrey],
      ['Warm lantern panes', P.butter], ['Pale blue trim', P.sky],
    ].map(([name, color]) => ({ name, color: rgba(color) })),
  ];

  // Exact catalog footprint and ground contact. The moat is only a shallow inset.
  soft(TRIM, 0, 0.09, 0, row.w, 0.18, row.d, 0.045);
  box(IRON, 0, 0.025, 0, row.w - 0.05, 0.05, row.d - 0.05);
  box(WATER, 0, 0.185, 0, row.w - 0.28, 0.025, row.d - 0.28);
  for (const side of [-1, 1]) {
    box(PALE, side * (row.w / 2 - 0.15), 0.225, 0, 0.09, 0.08, row.d - 0.24);
    box(PALE, 0, 0.225, side * (row.d / 2 - 0.15), row.w - 0.24, 0.08, 0.09);
  }

  // The broad lower fort and its central square keep retain the original hierarchy.
  box(STONE, -0.22, 1.58, -0.31, 3.45, 2.76, 3.24, { uv: 1.6, res: 0.8 });
  box(TRIM, -0.22, 0.38, -0.31, 3.63, 0.26, 3.40);
  box(TRIM, -0.22, 2.97, -0.31, 3.68, 0.18, 3.48);
  box(ROOF, -0.22, 3.065, -0.31, 3.50, 0.035, 3.29);
  const battlement = (x, y, z, width = 0.35, depth = 0.29) => box(TRIM, x, y, z, width, 0.28, depth);
  for (let i = 0; i < 7; i++) {
    const x = -1.82 + i * 0.53;
    for (const z of [-1.91, 1.29]) battlement(x, 3.19, z);
  }
  for (let i = 1; i < 6; i++) {
    const z = -1.91 + i * 0.53;
    for (const x of [-1.91, 1.48]) battlement(x, 3.19, z, 0.29, 0.35);
  }
  box(STONE, -0.15, 3.81, -0.43, 1.88, 1.54, 1.70, { uv: 1.6, res: 0.75 });
  box(TRIM, -0.15, 4.57, -0.43, 2.10, 0.18, 1.92);
  for (let i = 0; i < 4; i++) for (const z of [-1.32, 0.46]) battlement(-1.04 + i * 0.59, 4.75, z, 0.30, 0.26);
  for (const x of [-1.06, 0.76]) for (const z of [-0.74, -0.15]) battlement(x, 4.75, z, 0.26, 0.30);
  pyramid(-0.15, 4.67, -0.43, 1.60, 0.98);
  rod(GOLD, [-0.15, 5.55, -0.43], [-0.15, 5.92, -0.43], 0.018);
  box(RED, 0.095, 5.785, -0.43, 0.46, 0.22, 0.035);

  // Slim front corner towers with dressed rings, narrow windows and blue spires.
  for (const x of [-1.67, 1.22]) {
    cylinder(STONE, x, 1.88, 1.08, 0.30, 3.23, { seg: 8, res: 0.85, uv: 1.6 });
    cylinder(TRIM, x, 0.47, 1.08, 0.35, 0.32, { seg: 8, res: 10 });
    cylinder(TRIM, x, 2.88, 1.08, 0.32, 0.13, { seg: 8, res: 10 });
    cylinder(TRIM, x, 3.43, 1.08, 0.36, 0.16, { seg: 8, res: 10 });
    spire(x, 3.48, 1.08, 0.46, 0.99);
    rod(GOLD, [x, 4.44, 1.08], [x, 4.61, 1.08], 0.018);
    windowAt(x, 2.49, 1.37, 0.14, 0.50);
  }

  // Projecting entrance: its recessed oak door and hardware meet the +z entrance.
  // A shallow voussoir arch makes the portcullis read from street distance.
  for (const x of [-0.68, 0.68]) box(STONE, x, 1.34, 1.78, 0.24, 2.23, 0.93, { uv: 1.6 });
  box(STONE, 0, 2.39, 1.78, 1.58, 0.50, 0.93, { uv: 1.6 });
  soft(TRIM, 0, 2.68, 1.79, 1.81, 0.15, 0.97, 0.025);
  box(IRON, 0, 1.34, 2.228, 1.19, 2.15, 0.025);
  box(WOOD, 0, 1.275, 2.23, 1.05, 2.03, 0.05, { uv: 0.7 });
  for (const x of [-0.55, 0.55]) soft(TRIM, x, 1.30, 2.23, 0.12, 2.13, 0.095, 0.025);
  for (const y of [0.62, 1.77]) box(IRON, 0, y, 2.26, 1.02, 0.085, 0.028);
  for (const x of [-0.27, 0, 0.27]) box(IRON, x, 1.91, 2.265, 0.038, 0.53, 0.025);
  box(IRON, 0, 2.02, 2.265, 1.0, 0.045, 0.022);
  disk(GOLD, 0.32, 1.18, 2.2625, 0.045, 0.035);
  const archShadow = disk(IRON, 0, 2.12, 2.239, 0.61, 0.032, 12);
  for (let i = 1; i < archShadow.positions.length; i += 3) archShadow.positions[i] = Math.max(2.275, 2.12 + (archShadow.positions[i] - 2.12) * 0.62);
  transform(archShadow, {});
  for (let i = 0; i <= 8; i++) {
    const angle = i * Math.PI / 8;
    const x = 0.65 * Math.cos(angle), y = 2.13 + 0.40 * Math.sin(angle);
    const tangent = Math.atan2(0.40 * Math.cos(angle), -0.65 * Math.sin(angle)) * 180 / Math.PI;
    const stone = box(i === 4 ? GOLD : TRIM, x, y, 2.254, 0.19, 0.16, 0.046);
    transform(stone, { rotZ: tangent, about: [x, y, 2.254] });
  }
  box(TRIM, 0, 0.235, 2.105, 1.30, 0.11, 0.35);
  soft(ROOF, 0, 2.89, 2.19, 2.42, 0.57, 0.11, 0.03);
  patch(0, 2.89, 2.252, 2.30, 0.55, '+z', [0, 0, 512, 128]);
  // Heraldic roundel recalls the original gold gate emblem; it is fixed to the parapet.
  box(ROOF, 0, 3.28, 1.41, 0.28, 0.30, 0.10);
  disk(GOLD, 0, 3.29, 1.49, 0.17, 0.045, 6);
  patch(-0.94, 1.71, 1.333, 0.30, 0.30, '+z', [0, 132, 128, 124]);
  patch(0.90, 1.69, 1.333, 0.42, 0.42, '+z', [132, 132, 248, 124]);
  for (const x of [-0.88, 0.88]) {
    box(IRON, x - Math.sign(x) * 0.08, 2.14, 2.18, 0.25, 0.08, 0.18);
    soft(IRON, x, 2.07, 2.18, 0.18, 0.30, 0.16, 0.025);
    box(GLOW, x, 2.08, 2.254, 0.11, 0.18, 0.04);
    soft(ROOF, x, 2.26, 2.18, 0.23, 0.07, 0.19, 0.02);
  }

  windowAt(-0.15, 3.90, 0.432, 0.33, 0.68);
  for (const x of [-0.78, 0.48]) {
    box(RED, x, 3.97, 0.467, 0.29, 0.91, 0.035);
    box(GOLD, x, 3.55, 0.49, 0.30, 0.065, 0.025);
    rod(GOLD, [x - 0.20, 4.44, 0.49], [x + 0.20, 4.44, 0.49], 0.021);
    soft(GOLD, x, 3.99, 0.49, 0.13, 0.18, 0.025, 0.025);
  }
  windowAt(0.81, 3.88, -0.43, 0.43, 0.72, '+x', true);
  windowAt(-1.11, 3.88, -0.43, 0.43, 0.72, '-x');
  windowAt(-0.15, 3.88, -1.299, 0.54, 0.73, '-z', true);
  for (const x of [-1.10, 0.65]) windowAt(x, 1.80, -1.945, 0.64, 0.87, '-z', true);
  windowAt(-1.959, 1.79, -0.30, 0.65, 0.87, '-x', true);
  // A modest striped canopy shades the rear reading/display window.
  for (let i = 0; i < 7; i++) {
    const stripe = box(i % 2 ? TRIM : PALE, -1.52 + i * 0.14, 2.43, -2.06, 0.14, 0.045, 0.40);
    transform(stripe, { rotX: -15, about: [-1.10, 2.43, -2.06] });
  }
  box(PALE, -1.10, 2.36, -2.244, 1.02, 0.11, 0.05);
  for (const x of [-1.49, -0.71]) rod(IRON, [x, 2.15, -1.96], [x, 2.34, -2.22], 0.018, 4);

  // Original side drawbridge: a narrow lowered oak deck over the right moat.
  box(IRON, 1.523, 1.34, -0.12, 0.045, 1.94, 0.91);
  box(WOOD, 1.553, 1.30, -0.12, 0.045, 1.84, 0.77);
  box(TRIM, 1.595, 2.28, -0.12, 0.18, 0.19, 1.05);
  box(IRON, 1.91, 0.35, -0.12, 0.79, 0.12, 1.02);
  for (let i = 0; i < 6; i++) box(WOOD, 1.57 + i * 0.14, 0.432, -0.12, 0.13, 0.065, 0.98);
  for (const z of [-0.59, 0.35]) {
    for (const x of [1.59, 2.27]) box(IRON, x, 0.74, z, 0.055, 0.66, 0.055);
    box(WOOD, 1.93, 1.04, z, 0.76, 0.065, 0.065);
    rod(IRON, [1.60, 2.14, z], [2.27, 0.53, z], 0.022);
    box(GOLD, 1.62, 0.47, z, 0.13, 0.04, 0.12);
  }
  // Bridge rests on a stone landing, rather than hovering above the moat.
  box(TRIM, 2.28, 0.32, -0.12, 0.22, 0.29, 1.12);
  for (let i = 0; i < 3; i++) box(PALE, 1.95 + i * 0.1, 0.202, -1.04 - i * 0.17, 0.18, 0.007, 0.022);

  // Practical neighbourhood additions sit on a paved rear service strip.
  box(TRIM, -0.26, 0.23, -2.035, 3.74, 0.08, 0.39);
  box(IRON, 0.90, 0.94, -2.01, 0.76, 0.10, 0.31);
  soft(TRIM, 0.90, 1.19, -2.04, 0.73, 0.43, 0.30, 0.04);
  disk(IRON, 0.90, 1.19, -2.205, 0.14, 0.025, 10);
  for (const dx of [-0.08, 0, 0.08]) box(TRIM, 0.90 + dx, 1.19, -2.224, 0.018, 0.23, 0.02);
  rod(TRIM, [1.29, 1.16, -2.00], [1.29, 1.55, -1.96], 0.028);
  for (const x of [-1.77, 1.33]) {
    rod(ROOF, [x, 0.38, -1.98], [x, 2.96, -1.98], 0.035);
    for (const y of [0.7, 2.40]) box(IRON, x, y, -1.97, 0.10, 0.065, 0.09);
  }
  cylinder(TRIM, -1.40, 3.30, -1.10, 0.17, 0.43, { seg: 8, res: 10 });
  cylinder(IRON, -1.40, 3.47, -1.10, 0.20, 0.045, { seg: 8, res: 10 });
  soft(ROOF, -1.40, 3.55, -1.10, 0.49, 0.10, 0.49, 0.03);

  // Bench, visitor board, terracotta pots and a lidded bin provide street scale.
  box(TRIM, -2.03, 0.235, 0.03, 0.62, 0.09, 1.18);
  for (const z of [-0.36, 0.36]) box(IRON, -2.05, 0.43, z, 0.32, 0.38, 0.065);
  for (const x of [-2.20, -2.04, -1.88]) box(WOOD, x, 0.64, 0, 0.13, 0.08, 0.94);
  for (const y of [0.84, 1.02]) box(WOOD, -1.90, y, 0, 0.07, 0.13, 0.94);
  box(TRIM, -2.04, 0.235, 1.69, 0.57, 0.09, 0.71);
  planter(-2.04, 1.69, true);
  box(TRIM, 1.94, 0.235, 1.45, 0.59, 0.09, 1.22);
  planter(1.94, 1.75, true);
  soft(GREEN, 1.95, 0.48, 1.05, 0.34, 0.49, 0.34, 0.035);
  soft(IRON, 1.95, 0.74, 1.05, 0.38, 0.07, 0.38, 0.02);
  box(IRON, 1.95, 0.66, 1.228, 0.16, 0.055, 0.018);
  box(TRIM, -1.10, 0.23, 1.94, 0.68, 0.08, 0.55);
  box(WOOD, -1.10, 0.68, 1.96, 0.49, 0.66, 0.07);
  for (const x of [-1.29, -0.91]) box(IRON, x, 0.45, 1.96, 0.055, 0.45, 0.10);
  patch(-1.10, 0.71, 2.002, 0.44, 0.40, '+z', [132, 132, 248, 124]);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.43 } };
}
