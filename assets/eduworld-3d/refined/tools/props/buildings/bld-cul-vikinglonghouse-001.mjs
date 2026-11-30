// A neighbourhood timber longhouse, retaining the original roof ship, striped sail,
// shields, waterside strip and entrance runestone. All coordinates are metres.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, sidingTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const C = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const M = { timber: 0, siding: 1, roof: 2, glass: 3, stone: 4, atlas: 5, cream: 6, coral: 7, brass: 8, teal: 9, dark: 10, sage: 11, water: 12, steel: 13, ivory: 14 };
const R = { seg: 1, res: 20 };

function beam(mat, a, b, thickness = 0.055, depth = thickness) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const p = box(mat, 0, 0, 0, thickness, depth, length);
  transform(p, { rotX: -Math.asin(v[1] / length) * 180 / Math.PI });
  return transform(p, { rotY: Math.atan2(v[0], v[2]) * 180 / Math.PI, move: a.map((n, i) => (n + b[i]) / 2) });
}

function patch(mat, points, uv = 1) {
  const a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len);
  const positions = points.flat();
  const p = { material: mat, positions, normals: points.flatMap(() => normal), uvs: points.flatMap((v) => [v[0] / uv, v[1] / uv]), indices: [0, 1, 2, 0, 2, 3] };
  p.box = { min: [0, 1, 2].map((i) => Math.min(...points.map((v) => v[i])) - 0.001), max: [0, 1, 2].map((i) => Math.max(...points.map((v) => v[i])) + 0.001) };
  allParts().push(p);
  return p;
}

function atlasDecal(cx, cy, cz, w, h, facing, rect) {
  const p = decal(M.atlas, cx, cy, cz, w, h, facing);
  p.uvs = p.uvs.map((v, i) => (rect[i % 2] + v * rect[2 + i % 2]) / 512);
  return p;
}

// A low-poly, genuinely open clinker hull, curved at both stems, rather than a block.
function hull(cx, y, cz, length, width, alongZ = false, roofShip = false) {
  const start = allParts().length;
  const stations = [-1, -0.82, -0.48, 0, 0.48, 0.82, 1];
  const rows = stations.map((s) => {
    const x = cx + s * length / 2, half = Math.max(0.018, Math.pow(Math.cos(s * Math.PI / 2), 0.72) * width / 2);
    const rise = Math.pow(Math.abs(s), 3) * (roofShip ? 0.27 : 0.16);
    return [[x, y + 0.30 + rise, cz - half], [x, y + 0.10 + rise, cz - half * 0.68], [x, y + rise, cz], [x, y + 0.10 + rise, cz + half * 0.68], [x, y + 0.30 + rise, cz + half]];
  });
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < 4; j++) patch(roofShip ? M.timber : M.siding, [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]], 0.8);
    for (const j of [0, 4]) beam(M.timber, rows[i][j], rows[i + 1][j], 0.045);
    // Visible overlapping lower strake along each flank.
    for (const j of [1, 3]) beam(M.timber, rows[i][j], rows[i + 1][j], 0.024);
  }
  for (const i of [1, 2, 3, 4, 5]) {
    const s = stations[i], x = cx + s * length / 2, row = rows[i];
    beam(M.cream, [x, row[1][1] + 0.025, row[1][2]], [x, row[2][1] + 0.026, cz], 0.035);
    beam(M.cream, [x, row[2][1] + 0.026, cz], [x, row[3][1] + 0.025, row[3][2]], 0.035);
  }
  if (roofShip) for (const s of [-0.42, 0, 0.42]) box(M.timber, cx + s * length / 2, y + 0.24, cz, 0.12, 0.045, width * 0.74);
  if (alongZ) for (const part of allParts().slice(start)) transform(part, { rotY: 90, about: [cx, y, cz] });
}

function shield(x, y, z, r, face, color = M.coral) {
  const axis = face.endsWith('z') ? 'z' : 'x';
  cylinder(M.timber, x, y, z, r + 0.018, 0.046, { axis, seg: 8, res: 10 });
  const n = face.startsWith('-') ? -1 : 1;
  const at = axis === 'z' ? [x, y, z + n * 0.027] : [x + n * 0.027, y, z];
  const normal = axis === 'z' ? [0, 0, n] : [n, 0, 0];
  const points = [at];
  for (let i = 0; i <= 8; i++) {
    const a = i / 8 * Math.PI * 2;
    points.push(axis === 'z' ? [x + n * r * Math.cos(a), y + r * Math.sin(a), at[2]] : [at[0], y + r * Math.sin(a), z - n * r * Math.cos(a)]);
  }
  const p = { material: color, positions: points.flat(), normals: points.flatMap(() => normal), uvs: points.flatMap((_, i) => i ? [0.5 + Math.cos((i - 1) / 8 * Math.PI * 2) * 0.5, 0.5 + Math.sin((i - 1) / 8 * Math.PI * 2) * 0.5] : [0.5, 0.5]), indices: [], decal: true };
  for (let i = 1; i <= 8; i++) p.indices.push(0, i, i + 1);
  p.box = { min: at.map((v, i) => v - (i === 1 || i === (axis === 'z' ? 0 : 2) ? r : 0.001)), max: at.map((v, i) => v + (i === 1 || i === (axis === 'z' ? 0 : 2) ? r : 0.001)) };
  allParts().push(p);
  const hub = axis === 'z' ? [x, y, z + n * 0.05] : [x + n * 0.05, y, z];
  cylinder(M.brass, ...hub, r * 0.26, 0.042, { axis, seg: 6, res: 10 });
}

function windowPane({ x, y, z, w, h, facing, scene = false }) {
  const side = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const slab = (mat, across, up, out, width, height, depth) => side
    ? box(mat, x + sign * out, y + up, z - sign * across, depth, height, width)
    : box(mat, x + sign * across, y + up, z + sign * out, width, height, depth);
  slab(M.timber, 0, 0, 0, w + 0.12, h + 0.12, 0.09);
  const point = side ? [x + sign * 0.05, y, z] : [x, y, z + sign * 0.05];
  if (scene) atlasDecal(...point, w - 0.03, h - 0.03, facing, [1, 257, 254, 190]);
  else decal(M.glass, ...point, w - 0.03, h - 0.03, facing);
  for (const sx of [-1, 1]) slab(M.cream, sx * w / 2, 0, 0.065, 0.055, h + 0.12, 0.06);
  for (const sy of [-1, 1]) slab(M.cream, 0, sy * h / 2, 0.065, w + 0.10, 0.055, 0.06);
  slab(M.cream, 0, 0, 0.065, 0.045, h, 0.06);
  slab(M.cream, 0, 0.14, 0.065, w, 0.035, 0.06);
  slab(M.stone, 0, -h / 2 - 0.06, 0.08, w + 0.25, 0.09, 0.21);
}

function plant(x, z, scale = 1) {
  const bottom = 0.22, y = bottom + 0.12 * scale;
  cylinder(M.coral, x, y, z, 0.14 * scale, 0.24 * scale, { seg: 8, res: 10 });
  cylinder(M.cream, x, y + 0.10 * scale, z, 0.155 * scale, 0.045 * scale, { seg: 8, res: 10 });
  cylinder(M.timber, x, y + 0.125 * scale, z, 0.125 * scale, 0.015, { seg: 8, res: 10 });
  for (const [dx, dz, a] of [[-0.07, 0.01, -25], [0.06, -0.03, 22], [0, 0.05, 0]]) {
    const p = roundedBox(M.sage, x + dx * scale, y + 0.28 * scale, z + dz * scale, 0.13 * scale, 0.30 * scale, 0.12 * scale, 0.05 * scale, R);
    transform(p, { rotZ: a, about: [x + dx * scale, y + 0.17 * scale, z + dz * scale] });
  }
}

async function art(glass) {
  const q = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const walnut = hex(WOODS.walnut.base), oak = hex(WOODS.oak.base);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${q.cream}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="3" y="3" width="506" height="98" rx="12" fill="${q.teal}" stroke="${q.brass}" stroke-width="6"/>
      <text x="256" y="49" font-size="45" font-weight="bold" fill="${q.ivory}">바이킹 롱하우스</text>
      <text x="256" y="86" font-size="32" font-weight="bold" fill="${q.cream}">전통 목선 건조장</text>
      <rect x="2" y="114" width="124" height="76" rx="10" fill="${q.navy}"/>
      <text x="64" y="164" font-size="42" fill="${q.ivory}">12-3</text>
      <rect x="138" y="114" width="136" height="76" rx="10" fill="${q.cream}" stroke="${q.clay}" stroke-width="5"/>
      <text x="206" y="160" font-size="29" fill="${walnut}">영업중</text>
      <rect x="286" y="114" width="224" height="132" rx="8" fill="${q.navy}"/>
      <text x="398" y="148" font-size="28" fill="${q.cream}">목선 체험</text>
      <text x="398" y="184" font-size="21" fill="${q.mint}">배 만들기 · 전시</text>
      <text x="398" y="220" font-size="22" fill="${q.cream}">10:00 ~ 18:00</text>
    </g>
    <image x="0" y="256" width="256" height="192" preserveAspectRatio="none" xlink:href="data:${glass.mime};base64,${glass.data.toString('base64')}"/>
    <rect x="20" y="276" width="216" height="145" fill="${q.navy}" opacity="0.22"/>
    <path d="M25 408H230V418H25ZM49 418V445M209 418V445" fill="${walnut}" stroke="${walnut}" stroke-width="8"/>
    <path d="M44 367Q125 402 211 367L192 391Q126 420 63 390Z" fill="${oak}" stroke="${walnut}" stroke-width="5"/>
    <path d="M128 367V299M96 304H172" stroke="${walnut}" stroke-width="6"/>
    <path d="M131 309H168L182 358H131Z" fill="${q.cream}"/>
    <path d="M139 310H149L157 357H139Z" fill="${q.clay}"/>
    <path d="M37 291V338M32 294H42M213 290V335M199 300H227" stroke="${q.brass}" stroke-width="5"/>
    <circle cx="213" cy="386" r="12" fill="none" stroke="${q.cream}" stroke-width="5"/>
    <path d="M22 270L54 270L205 437L175 437Z" fill="${q.ivory}" opacity="0.16"/>
    <rect x="266" y="258" width="244" height="188" rx="5" fill="${q.navy}"/>
    <g fill="none" stroke="${q.cream}" stroke-width="3">
      <path d="M286 347Q388 387 490 347L471 376Q386 409 305 374Z M388 350V283M350 293H434M388 302L434 338H388Z"/>
      <path d="M300 421H473M300 415V427M473 415V427" stroke="${q.mint}"/>
      <path d="M326 370V385M352 379V391M378 384V395M404 383V394M430 380V390M456 373V384"/>
    </g>
    <text x="388" y="282" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${q.cream}">우리 동네 목선 공방</text>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${walnut}">
      <text x="132" y="486" font-size="26">전통 목선 · 문화 체험</text>
    </g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  if (Math.abs(row.entrance.x) > 0.001 || row.entrance.nz !== 1) throw new Error('This longhouse requires its catalog front entrance.');
  const glass = await glassTexture({ tint: P.sky, size: 128 });
  const textures = [await woodTexture('walnut', { size: 256, marks: false }), await sidingTexture(WOODS.oak.base, { size: 256, boards: 7 }), await roofTexture(P.navy, { size: 256, rows: 7 }), glass, await concreteTexture(P.sand, { size: 128, joint: 0.5 }), await art(glass)];
  const materials = [
    { name: 'Walnut posts and boat strakes', texture: 0 }, { name: 'Honey oak lap siding', texture: 1 },
    { name: 'Muted slate shingles', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Warm stone and paving', texture: 4 }, { name: 'Korean workshop sign and displays', texture: 5 },
    ...[['Cream painted joinery', P.cream], ['Coral sail and shields', P.clay], ['Aged brass fittings', P.brass], ['Teal trim', P.teal], ['Iron hardware', P.charcoal], ['Sage planting', P.sage], ['Blue shipyard water', P.sky], ['Steel utilities', P.steel], ['Ivory sailcloth', P.ivory]].map(([name, color]) => ({ name, color: C(color) })),
  ];

  // The entire original rectangular plinth is retained, and fixes the exact bounds.
  roundedBox(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, 0.045, R);
  box(M.cream, 0, 0.18, 0, row.w - 0.16, 0.08, row.d - 0.16);
  const cx = -0.45, wallW = 3.45, front = 2.10, back = -1.78, eave = 2.87, ridge = 4.02;
  box(M.stone, cx, 0.30, 0.16, wallW + 0.10, 0.16, 3.94);
  box(M.siding, cx, 1.60, 0.16, wallW, 2.44, 3.88, { uv: 1.6, res: 0.8 });
  for (const x of [cx - wallW / 2 + 0.055, cx + wallW / 2 - 0.055]) {
    for (const z of [front - 0.025, back + 0.025]) box(M.timber, x, 1.59, z, 0.13, 2.56, 0.14);
    for (const y of [0.55, 2.10, 2.78]) box(M.timber, x, y, 0.16, 0.12, 0.12, 3.94);
  }
  for (const z of [front + 0.025, back - 0.025]) {
    for (const y of [0.54, 2.18, 2.78]) box(M.timber, cx, y, z, wallW, 0.12, 0.095);
    beam(M.timber, [-2.03, 2.78, z], [-1.54, 2.26, z], 0.08);
    beam(M.timber, [1.12, 2.78, z], [0.67, 2.26, z], 0.08);
  }
  prism(M.roof, M.siding, cx, eave, 0, 3.94, 4.30, ridge - eave, { ridge: 'z', slab: 0.09, res: 1.05, uv: 1.5 });
  for (const z of [-2.16, 2.16]) {
    beam(M.cream, [-2.42, eave, z], [cx, ridge + 0.025, z], 0.075);
    beam(M.cream, [cx, ridge + 0.025, z], [1.52, eave, z], 0.075);
    box(M.timber, cx, 3.28, z, 0.10, 0.94, 0.075);
  }
  box(M.timber, cx, ridge + 0.035, 0, 0.12, 0.10, 4.34);
  for (const x of [-2.39, 1.49]) box(M.dark, x, 2.83, 0, 0.09, 0.07, 4.30);

  // Central entrance on the exact +z catalog plane, with integrated shallow steps.
  roundedBox(M.stone, 0, 0.23, 2.10, 1.22, 0.16, 0.36, 0.025, R);
  box(M.stone, 0, 0.325, 2.20, 1.04, 0.03, 0.16);
  for (const x of [-0.49, 0.49]) box(M.timber, x, 1.28, 2.175, 0.08, 1.96, 0.21);
  box(M.timber, 0, 2.22, 2.175, 1.06, 0.08, 0.21);
  roundedBox(M.teal, 0, 1.28, 2.245, 0.90, 1.88, 0.06, 0.025, R);
  decal(M.glass, 0, 1.55, 2.278, 0.62, 0.95, '+z');
  for (const x of [-0.34, 0.34]) box(M.cream, x, 1.55, 2.277, 0.035, 1.03, 0.006);
  for (const y of [1.04, 2.06]) box(M.cream, 0, y, 2.277, 0.70, 0.035, 0.006);
  box(M.brass, 0, 1.12, 2.275, 0.57, 0.045, 0.01);
  box(M.brass, 0, 0.59, 2.275, 0.69, 0.18, 0.01);
  atlasDecal(0, 1.73, 2.28, 0.40, 0.22, '+z', [137, 113, 138, 78]);
  // A short canvas canopy fits under the main sign and inside the plinth.
  const canopy = box(M.teal, 0, 2.27, 2.09, 1.30, 0.055, 0.34);
  transform(canopy, { rotX: 10, about: [0, 2.27, 2.09] });
  for (let i = 0; i < 5; i++) box(i % 2 ? M.ivory : M.teal, -0.52 + i * 0.26, 2.22, 2.258, 0.26, 0.09, 0.025);
  for (const x of [-0.57, 0.57]) beam(M.brass, [x, 2.05, 2.10], [x, 2.25, 2.26], 0.025);
  roundedBox(M.timber, -0.45, 2.57, 2.16, 3.18, 0.55, 0.12, 0.04, R);
  atlasDecal(-0.45, 2.57, 2.223, 3.05, 0.49, '+z', [1, 1, 510, 102]);
  atlasDecal(0.86, 1.99, 2.17, 0.30, 0.17, '+z', [1, 113, 126, 78]);
  box(M.dark, 0.65, 2.24, 2.15, 0.15, 0.07, 0.10);
  roundedBox(M.brass, 0.65, 2.17, 2.215, 0.13, 0.17, 0.10, 0.018, R);
  box(M.ivory, 0.65, 2.17, 2.269, 0.09, 0.12, 0.008);

  windowPane({ x: -1.30, y: 1.46, z: 2.095, w: 1.18, h: 1.04, facing: '+z', scene: true });
  windowPane({ x: 1.292, y: 1.86, z: -0.15, w: 1.72, h: 1.03, facing: '+x', scene: true });
  windowPane({ x: -2.19, y: 1.58, z: 0.22, w: 1.42, h: 1.12, facing: '-x' });
  windowPane({ x: -0.61, y: 1.91, z: -1.81, w: 1.59, h: 0.91, facing: '-z' });
  box(M.timber, -1.30, 0.67, 2.15, 0.94, 0.40, 0.08);
  atlasDecal(-1.30, 0.67, 2.193, 0.88, 0.34, '+z', [285, 113, 226, 134]);
  shield(-0.45, 3.28, 2.18, 0.25, '+z', M.teal);
  shield(0.89, 1.47, 2.14, 0.22, '+z', M.coral);
  for (const [i, x] of [-1.52, -0.54, 0.44].entries()) shield(x, 0.88, -1.84, 0.22, '-z', [M.coral, M.teal, M.brass][i]);

  // Shipyard retained on the original blue side strip: deck, trestles and an open hull.
  box(M.timber, 1.83, 0.235, -0.18, 0.98, 0.03, 3.95);
  box(M.water, 1.88, 0.257, -0.20, 0.85, 0.02, 3.81);
  for (const z of [-1.55, -0.57, 0.41, 1.32]) box(M.ivory, 2.18, 0.27, z, 0.15, 0.012, 0.025);
  for (const z of [-1.31, 0.28]) {
    box(M.timber, 1.84, 0.60, z, 0.74, 0.075, 0.10);
    for (const dx of [-0.25, 0.25]) beam(M.cream, [1.84 + dx * 1.15, 0.27, z], [1.84 + dx * 0.80, 0.63, z], 0.06);
  }
  hull(1.84, 0.54, -0.51, 2.31, 0.64, true, false);
  // Short boardwalk along the hull's outside, visibly resting on the water plinth.
  for (let i = 0; i < 9; i++) box(M.siding, 2.25, 0.30, -1.69 + i * 0.32, 0.22, 0.06, 0.28);
  for (const z of [-1.87, 1.05]) cylinder(M.timber, 2.28, 0.46, z, 0.065, 0.42, { seg: 8, res: 10 });
  // Workshop diagram beside the real hull.
  box(M.cream, 1.32, 0.93, -0.55, 0.045, 0.48, 0.67);
  atlasDecal(1.345, 0.93, -0.55, 0.62, 0.43, '+x', [265, 257, 246, 190]);
  // The original runestone is now a compact carved shipyard waymarker.
  roundedBox(M.stone, 1.84, 0.34, 1.66, 0.59, 0.21, 0.55, 0.035, R);
  roundedBox(M.steel, 1.84, 0.91, 1.65, 0.34, 0.97, 0.28, 0.07, R);
  prism(M.steel, M.steel, 1.84, 1.36, 1.65, 0.34, 0.28, 0.23, { ridge: 'z', slab: 0.015, res: 10 });
  beam(M.brass, [1.84, 0.62, 1.801], [1.84, 1.30, 1.801], 0.035);
  beam(M.coral, [1.72, 1.08, 1.805], [1.96, 1.08, 1.805], 0.035);
  beam(M.brass, [1.84, 0.82, 1.805], [1.97, 0.92, 1.805], 0.025);

  // Rear utilities, with proper supporting brackets, conduit and downpipe.
  for (const x of [0.48, 0.88]) {
    box(M.dark, x, 1.68, -1.97, 0.055, 0.08, 0.38);
    box(M.dark, x, 1.79, -1.83, 0.055, 0.29, 0.04);
  }
  roundedBox(M.steel, 0.68, 1.95, -1.975, 0.68, 0.43, 0.26, 0.035, R);
  cylinder(M.dark, 0.58, 1.95, -2.113, 0.151, 0.013, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, 0.58, 1.95, -2.125, 0.122, 0.014, { axis: 'z', seg: 12, res: 10 });
  for (const d of [-0.07, 0, 0.07]) box(M.dark, 0.58, 1.95 + d, -2.137, 0.25, 0.012, 0.01);
  for (const y of [1.85, 1.91, 1.97, 2.03]) box(M.dark, 0.86, y, -2.113, 0.08, 0.017, 0.014);
  beam(M.cream, [1.03, 1.97, -1.99], [1.14, 1.97, -1.99], 0.045);
  beam(M.cream, [1.14, 1.97, -1.99], [1.14, 0.42, -1.99], 0.045);
  cylinder(M.teal, 1.32, 1.53, -1.89, 0.044, 2.49, { seg: 8, res: 10 });
  beam(M.teal, [1.32, 2.77, -1.89], [1.49, 2.82, -1.89], 0.075);
  beam(M.teal, [1.32, 0.29, -1.89], [1.41, 0.27, -1.98], 0.07);
  for (const y of [0.68, 2.18]) box(M.brass, 1.32, y, -1.87, 0.14, 0.04, 0.09);
  cylinder(M.steel, -1.46, 3.65, -1.23, 0.09, 0.64, { seg: 8, res: 10 });
  cylinder(M.dark, -1.46, 3.97, -1.23, 0.14, 0.065, { seg: 8, res: 10 });

  // A narrow wall bench, a lidded bin and planting complete the neighbourhood edge.
  box(M.timber, -2.30, 0.59, 0.43, 0.21, 0.07, 1.13);
  for (const z of [0.02, 0.83]) box(M.dark, -2.30, 0.40, z, 0.13, 0.34, 0.07);
  box(M.siding, -2.23, 0.88, 0.43, 0.055, 0.27, 1.13);
  roundedBox(M.teal, -1.88, 0.49, -1.98, 0.31, 0.53, 0.29, 0.035, R);
  box(M.dark, -1.88, 0.77, -1.98, 0.34, 0.04, 0.32);
  box(M.cream, -1.88, 0.57, -2.132, 0.13, 0.10, 0.01);
  // A shallow front planter avoids burying a round pot inside the timber wall.
  box(M.coral, -1.99, 0.355, 2.19, 0.33, 0.27, 0.15);
  box(M.cream, -1.99, 0.48, 2.19, 0.36, 0.04, 0.16);
  for (const [dx, y] of [[-0.10, 0.60], [0, 0.66], [0.10, 0.59]]) roundedBox(M.sage, -1.99 + dx, y, 2.19, 0.13, 0.28, 0.08, 0.035, R);
  plant(-2.21, -1.47, 0.80);

  // The iconic rooftop longboat keeps its original scale and red/cream striped sail.
  for (const x of [-1.05, 0.15]) {
    beam(M.timber, [x, 3.65, -0.32], [x, 4.17, -0.20], 0.09);
    beam(M.timber, [x, 3.65, 0.32], [x, 4.17, 0.20], 0.09);
  }
  hull(-0.45, 4.09, 0, 2.95, 0.79, false, true);
  // Raised stems and a modest carved dragon head preserve the Viking silhouette.
  beam(M.timber, [-1.925, 4.57, 0], [-1.94, 4.91, 0], 0.13);
  roundedBox(M.brass, -1.93, 4.94, 0, 0.25, 0.20, 0.18, 0.035, R);
  box(M.dark, -2.015, 4.97, 0.096, 0.035, 0.035, 0.012);
  beam(M.timber, [1.025, 4.57, 0], [1.08, 4.74, 0], 0.09);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) shield(-1.23 + i * 0.52, 4.42, side * 0.38, 0.135, side > 0 ? '+z' : '-z', [M.coral, M.brass, M.teal, M.brass][i]);
  cylinder(M.timber, -0.45, 5.00, 0, 0.041, 1.75, { seg: 8, res: 10 });
  box(M.timber, -0.45, 5.86, 0.025, 2.35, 0.08, 0.08);
  box(M.timber, -0.45, 4.70, 0.03, 2.12, 0.065, 0.065);
  for (let i = 0; i < 7; i++) {
    const x = -1.43 + i * 0.28, bow = (1 - Math.pow((i - 3) / 3, 2)) * 0.08;
    box(i % 2 === 0 ? M.coral : M.ivory, x, 5.27, 0.065 + bow, 0.281, 1.06, 0.025);
  }
  for (const x of [-1.60, 0.70]) beam(M.cream, [x, 5.81, 0.025], [x, 4.45, 0.25], 0.018);
  beam(M.cream, [-0.45, 5.86, -0.02], [-1.86, 4.57, -0.03], 0.018);
  beam(M.cream, [-0.45, 5.86, -0.02], [0.98, 4.57, -0.03], 0.018);

  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.34 } };
}
