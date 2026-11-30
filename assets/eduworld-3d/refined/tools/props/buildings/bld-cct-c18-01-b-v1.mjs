// 늘봄 백화점: keep the original broad block, front arcade and left-offset hipped roof annex.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, plasterTexture, brickTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((n) => n / 255), 1];
const hex = (c) => '#' + c.map((n) => n.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, brick: 1, glass: 2, signs: 3, goods: 4, paving: 5, cream: 6, teal: 7, sage: 8, dark: 9, brass: 10, steel: 11, wood: 12, leaf: 13, peach: 14, ivory: 15 };

function sticker(mat, x, y, z, w, h, facing, rect, atlas = [512, 256]) {
  const part = decal(mat, x, y, z, w, h, facing);
  if (rect) for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (rect[0] + part.uvs[i] * rect[2]) / atlas[0];
    part.uvs[i + 1] = (rect[1] + part.uvs[i + 1] * rect[3]) / atlas[1];
  }
  return part;
}

// Frame coordinates: u runs along the wall and t projects outwards.
function wallBox(mat, facing, u, y, plane, w, h, depth, out = 0) {
  if (facing === '+z' || facing === '-z') return box(mat, u, y, plane + (facing === '+z' ? out : -out), w, h, depth);
  return box(mat, plane + (facing === '+x' ? out : -out), y, u, depth, h, w);
}
function wallDecal(mat, facing, u, y, plane, w, h, rect, atlas) {
  return facing.endsWith('z') ? sticker(mat, u, y, plane, w, h, facing, rect, atlas) : sticker(mat, plane, y, u, w, h, facing, rect, atlas);
}
function window(facing, u, y, plane, w = 1.36, h = 1.18, display = -1) {
  const s = facing[0] === '+' ? 1 : -1;
  wallBox(M.dark, facing, u, y, plane, w + 0.13, h + 0.13, 0.065);
  wallDecal(display < 0 ? M.glass : M.goods, facing, u, y, plane + s * 0.04, w, h,
    display < 0 ? null : [display * 128 + 2, 2, 124, 252], [256, 256]);
  for (const dx of [-1, 1]) wallBox(M.cream, facing, u + dx * (w / 2 + 0.035), y, plane, 0.07, h + 0.14, 0.1, 0.055);
  for (const dy of [-1, 1]) wallBox(M.cream, facing, u, y + dy * (h / 2 + 0.035), plane, w + 0.2, 0.07, 0.1, 0.055);
  wallBox(M.teal, facing, u, y + h * 0.23, plane, w, 0.045, 0.065, 0.065);
  if (display < 0) wallBox(M.cream, facing, u, y, plane, 0.045, h, 0.065, 0.065);
  wallBox(M.paving, facing, u, y - h / 2 - 0.1, plane, w + 0.28, 0.1, 0.23, 0.075);
}

function hipRoof(cx, cz, width, depth, eave, ridge, ridgeLength) {
  const x0 = cx - width / 2, x1 = cx + width / 2, z0 = cz - depth / 2, z1 = cz + depth / 2;
  const a = [cx - ridgeLength / 2, ridge, cz], b = [cx + ridgeLength / 2, ridge, cz];
  const faces = [
    [[x0, eave, z1], [x1, eave, z1], b, a],
    [[x1, eave, z0], [x0, eave, z0], a, b],
    [[x0, eave, z0], [x0, eave, z1], a],
    [[x1, eave, z1], [x1, eave, z0], b],
  ];
  for (const vertices of faces) {
    const p = vertices[0], q = vertices[1], r = vertices[2];
    const u = q.map((n, k) => n - p[k]), v = r.map((n, k) => n - p[k]);
    let normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...normal); normal = normal.map((n) => n / length);
    const positions = vertices.flat();
    allParts().push({ material: M.sage, positions, normals: vertices.flatMap(() => normal), uvs: vertices.flatMap((v) => [v[0] / 1.2, v[2] / 1.2]),
      indices: vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) } });
  }
}

function planter(x, z) {
  roundedBox(M.peach, x, 0.24, z, 0.57, 0.48, 0.48, 0.045, { seg: 1, res: 3 });
  box(M.dark, x, 0.477, z, 0.47, 0.025, 0.38);
  box(M.wood, x, 0.69, z, 0.065, 0.42, 0.065);
  roundedBox(M.leaf, x, 0.87, z, 0.55, 0.58, 0.48, 0.2, { seg: 1, res: 3 });
  roundedBox(M.sage, x + 0.1, 1.08, z, 0.33, 0.32, 0.32, 0.14, { seg: 1, res: 3 });
}

function signAtlas() {
  const text = (x, y, size, value, fill = C.ivory, extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.cream}"/>
    <rect x="2" y="2" width="508" height="108" rx="10" fill="${C.teal}"/>
    <rect x="9" y="9" width="494" height="94" rx="7" fill="none" stroke="${C.brass}" stroke-width="2"/>
    <path d="M29 36l17-11 10 5 10-5 17 11-9 17-9-5v30H43V48l-8 5z" fill="${C.ivory}"/>
    ${text(284, 61, 46, '늘봄 백화점', C.ivory, 'text-anchor="middle" font-weight="bold"')}
    ${text(285, 88, 17, '패션 · 생활 · 선물', C.cream, 'text-anchor="middle"')}
    <rect x="0" y="120" width="120" height="60" rx="8" fill="${C.teal}"/>
    ${text(60, 160, 28, '영업중', C.ivory, 'text-anchor="middle"')}
    <rect x="128" y="120" width="104" height="60" rx="6" fill="${C.navy}"/>
    ${text(180, 162, 32, '18-2', C.ivory, 'text-anchor="middle"')}
    <rect x="240" y="120" width="272" height="60" fill="${C.ivory}"/>
    ${text(376, 145, 18, '매일 10:00 — 20:00', C.navy, 'text-anchor="middle"')}
    ${text(376, 169, 17, '어서 오세요', C.teal, 'text-anchor="middle"')}
    <rect x="0" y="190" width="248" height="66" fill="${C.teal}"/>
    ${text(124, 216, 20, '2F  생활 · 선물', C.ivory, 'text-anchor="middle"')}
    ${text(124, 244, 20, '1F  의류 · 잡화', C.ivory, 'text-anchor="middle"')}
    <rect x="260" y="190" width="252" height="66" fill="${C.ivory}"/>
    ${text(386, 216, 19, '늘봄의 작은 선물', C.teal, 'text-anchor="middle"')}
    ${text(386, 245, 21, '봄 신상품', C.navy, 'text-anchor="middle"')}
  </svg>`;
}

function shopDrawing() {
  const items = [C.peach, C.sage, C.butter, C.blush];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.sky}"/>
    <rect x="7" y="11" width="114" height="207" fill="${C.cream}"/>
    <rect x="135" y="11" width="114" height="207" fill="${C.cream}"/>
    <path d="M8 12h112v23H8zm128 0h112v23H136z" fill="${C.sand}"/>
    <rect x="5" y="219" width="118" height="32" fill="${C.sand}"/><rect x="133" y="219" width="118" height="32" fill="${C.sand}"/>
    <path d="M39 73h48M63 55v18" fill="none" stroke="${C.brass}" stroke-width="4"/>
    <circle cx="63" cy="77" r="12" fill="${C.sand}"/>
    <path d="M46 93h34l13 51-15 5 13 54H35l14-54-16-5z" fill="${C.blush}"/>
    <path d="M51 94l12 17 12-17M48 144h31" fill="none" stroke="${C.ivory}" stroke-width="4"/>
    <path d="M63 203v17m-17 0h34" stroke="${C.brass}" stroke-width="4"/>
    <rect x="12" y="188" width="24" height="27" rx="3" fill="${C.teal}"/><path d="M18 188v-8q7-11 13 0v8" fill="none" stroke="${C.brass}" stroke-width="3"/>
    <rect x="92" y="196" width="23" height="20" fill="${C.butter}"/><path d="M103 196v20m-11-10h23" stroke="${C.ivory}" stroke-width="3"/>
    <path d="M139 82h104m-104 62h104m-104 61h104" stroke="${C.warmGrey}" stroke-width="7"/>
    ${items.map((c, i) => `<rect x="${143 + i * 24}" y="${51 + (i % 2) * 7}" width="19" height="${29 - (i % 2) * 7}" rx="2" fill="${c}"/>`).join('')}
    <path d="M151 127q-1-29 16-29t16 29z" fill="${C.ivory}" stroke="${C.brass}" stroke-width="2"/><path d="M183 112q16-3 12 9t-12 3" fill="none" stroke="${C.brass}" stroke-width="3"/>
    <rect x="211" y="110" width="25" height="30" rx="4" fill="${C.teal}"/><path d="M218 110v-8q6-9 12 0v8" fill="none" stroke="${C.brass}" stroke-width="3"/>
    <rect x="146" y="175" width="35" height="26" fill="${C.peach}"/><path d="M163 175v26m-17-14h35" stroke="${C.ivory}" stroke-width="4"/>
    <rect x="191" y="162" width="43" height="39" fill="${C.sage}"/><path d="M212 162v39m-21-22h43" stroke="${C.ivory}" stroke-width="4"/>
    <path d="M10 35l88-24h22L10 116zM137 38l87-27h24L137 119z" fill="${C.white}" opacity=".19"/>
    <path d="M7 14v201m114-201v201m14-201v201m114-201v201" stroke="${C.ivory}" stroke-width="5"/>
  </svg>`;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, front = D / 2, back = -D / 2;
  const wallFront = front - 1.1, wallBack = back + 0.25, halfWall = W / 2 - 0.25;
  const wallDepth = wallFront - wallBack, cz = (wallFront + wallBack) / 2;
  box(M.paving, 0, 0.09, cz, W - 0.35, 0.18, wallDepth + 0.15);
  box(M.wall, 0, 2.78, cz, W - 0.5, 5.2, wallDepth, { uv: 2.4, res: 1.1 });
  box(M.brick, 0, 0.45, cz, W - 0.47, 0.54, wallDepth + 0.025, { uv: 2.0 });
  // Slender pilasters and floor string courses retain the quiet, wide original massing.
  for (const x of [-halfWall + 0.12, halfWall - 0.12]) box(M.cream, x, 2.82, wallFront + 0.055, 0.2, 5.1, 0.11);
  box(M.paving, 0, 3.58, cz, W - 0.36, 0.12, wallDepth + 0.14);
  box(M.sage, 0, 5.445, cz, W - 0.1, 0.13, wallDepth + 0.4);
  for (const x of [-1, 1]) box(M.wall, x * (W / 2 - 0.05), 5.52, cz, 0.1, 0.28, wallDepth + 0.4);
  box(M.wall, 0, 5.52, back + 0.05, W - 0.1, 0.28, 0.1);
  box(M.wall, 0, 5.52, wallFront + 0.2, W - 0.1, 0.28, 0.1);
  for (const z of [back + 0.07, wallFront + 0.2]) box(M.cream, 0, 5.65, z, W - 0.05, 0.06, 0.14);

  // The original left-offset rooftop extension, including its low hipped roof.
  const ax = -1.7432, az = -0.625;
  box(M.paving, ax, 5.55, az, 5.477, 0.12, 4.61);
  box(M.wall, ax, 6.14, az, 5.327, 1.12, 4.46, { uv: 2.4 });
  hipRoof(ax, az, 5.727, 4.86, 6.7, H, 2.8633);
  for (const z of [az - 2.43, az + 2.43]) box(M.teal, ax, 6.69, z, 5.827, 0.12, 0.1);
  for (const x of [ax - 2.8635, ax + 2.8635]) box(M.teal, x, 6.69, az, 0.1, 0.12, 4.86);
  box(M.teal, ax, H - 0.018, az, 2.91, 0.035, 0.07);
  // Raised standing seams stop short of the hip joints and stay below the ridge height.
  const roofAngle = Math.atan2(H - 6.7, 2.43) * 180 / Math.PI;
  for (const dx of [-1.18, -0.59, 0, 0.59, 1.18]) for (const side of [-1, 1]) {
    const seam = box(M.teal, 0, 0, 0, 0.018, 0.018, Math.hypot(2.43, H - 6.7) - 0.16);
    transform(seam, { rotX: side * roofAngle, move: [ax + dx, (H + 6.7) / 2 + 0.013, az + side * 1.215] });
  }
  window('+z', -2.85, 6.12, az + 2.23 + 0.015, 1.1, 0.53);
  window('+z', -0.73, 6.12, az + 2.23 + 0.015, 1.1, 0.53);

  // Four shop displays stay behind the original arcade; opaque painted interiors work with the game loader.
  for (const [i, x] of [-2.72, -1.46, 1.46, 2.72].entries()) window('+z', x, 1.24, wallFront + 0.075, 1.04, 1.77, i % 2);
  for (const x of [-3.4, -1.14, 1.14, 3.4]) window('+z', x, 4.37, wallFront + 0.025, 1.55, 1.17);
  for (const facing of ['+x', '-x']) for (const z of [-2.45, -0.4, 1.65]) window(facing, z, 4.28, (facing === '+x' ? halfWall : -halfWall) + (facing === '+x' ? 0.015 : -0.015), 1.22, 1.25);
  // Continue the department-store display around both side elevations at pedestrian height.
  for (const facing of ['+x', '-x']) for (const [i, z] of [-2.3, -0.3].entries()) {
    window(facing, z, 1.39, (facing === '+x' ? halfWall : -halfWall) + (facing === '+x' ? 0.015 : -0.015), 1.4, 1.5, i);
  }
  for (const x of [-3.1, 0, 3.1]) window('-z', x, 4.2, wallBack - 0.015, 1.5, 1.24);
  for (const x of [-2.9, -0.8]) window('-z', x, 1.63, wallBack - 0.015, 1.22, 1.02);

  // A shallow central vestibule brings the door towards the catalog's +z arrival point.
  const doorZ = front - 0.22;
  box(M.teal, 0, 1.24, (wallFront + doorZ) / 2, 1.98, 2.12, doorZ - wallFront);
  for (const x of [-0.985, 0.985]) box(M.cream, x, 1.3, (wallFront + doorZ) / 2, 0.11, 2.24, doorZ - wallFront + 0.05);
  for (const x of [-0.47, 0.47]) {
    box(M.dark, x, 1.23, doorZ + 0.025, 0.88, 2.1, 0.08);
    sticker(M.glass, x, 1.28, doorZ + 0.071, 0.78, 1.84, '+z');
    box(M.brass, x + (x < 0 ? 0.26 : -0.26), 1.18, doorZ + 0.11, 0.035, 0.49, 0.045);
    box(M.cream, x, 0.3, doorZ + 0.09, 0.87, 0.17, 0.06);
  }
  for (const x of [-0.94, 0, 0.94]) box(M.cream, x, 1.25, doorZ + 0.09, 0.055, 2.14, 0.07);
  box(M.cream, 0, 2.31, doorZ + 0.075, 2.03, 0.1, 0.1);
  box(M.paving, 0, 0.045, front - 0.2, 2.28, 0.09, 0.4);
  box(M.paving, 0, 0.13, doorZ - 0.045, 2.06, 0.1, 0.29);
  sticker(M.signs, 0.45, 1.72, doorZ + 0.078, 0.47, 0.235, '+z', [0, 120, 120, 60]);
  sticker(M.signs, -0.45, 0.78, doorZ + 0.078, 0.59, 0.16, '+z', [240, 120, 272, 60]);
  box(M.dark, 2.76, 3.03, wallFront + 0.09, 0.65, 0.37, 0.075);
  sticker(M.signs, 2.76, 3.03, wallFront + 0.132, 0.61, 0.35, '+z', [128, 120, 104, 60]);
  for (const x of [-0.985, 0.985]) {
    box(M.teal, x, 2.1, doorZ + 0.05, 0.14, 0.29, 0.12);
    box(M.ivory, x, 2.12, doorZ + 0.12, 0.095, 0.17, 0.07);
  }

  const canopyW = 7.2648, canopyDepth = 1.1;
  roundedBox(M.sage, 0, 2.365, wallFront + canopyDepth / 2, canopyW, 0.13, canopyDepth, 0.045, { seg: 1, res: 9 });
  for (let i = 0; i < 12; i++) {
    const x = -canopyW / 2 + 0.28 + i * (canopyW - 0.28) / 12;
    box(M.cream, x, 2.436, wallFront + canopyDepth / 2, 0.24, 0.012, canopyDepth - 0.075);
    box(M.cream, x, 2.29, front - 0.007, 0.24, 0.16, 0.012);
  }
  for (const x of [-3.5324, 3.5324]) {
    box(M.teal, x, 1.15, front - 0.1, 0.085, 2.3, 0.085);
    box(M.paving, x, 0.075, front - 0.1, 0.19, 0.15, 0.19);
    box(M.cream, x, 2.25, front - 0.1, 0.17, 0.14, 0.17);
  }
  box(M.teal, 0, 2.29, front - 0.048, canopyW, 0.17, 0.075);
  // The clothing emblem is carried over from the original sign.
  roundedBox(M.teal, 0, 3.02, wallFront + 0.15, 4.38, 0.94, 0.14, 0.07, { seg: 1, res: 9 });
  sticker(M.signs, 0, 3.02, wallFront + 0.226, 4.27, 0.91, '+z', [0, 0, 512, 112]);
  wallBox(M.teal, '+x', 1.25, 2.22, halfWall + 0.045, 1.48, 0.49, 0.075);
  wallDecal(M.signs, '+x', 1.25, 2.22, halfWall + 0.09, 1.42, 0.38, [0, 190, 248, 66]);

  // Roof services: tank on its plinth, cowl vents, fixed downpipes and external condenser units.
  box(M.paving, 3.1, 5.62, -1.45, 1.08, 0.22, 1.08);
  cylinder(M.steel, 3.1, 6.11, -1.45, 0.47, 0.76, { seg: 10, res: 5 });
  for (const y of [5.77, 6.44]) cylinder(M.teal, 3.1, y, -1.45, 0.482, 0.045, { seg: 10, res: 5 });
  cylinder(M.steel, 3.1, 6.51, -1.45, 0.49, 0.065, { seg: 10, res: 5 });
  for (const x of [2.4, 3.45]) {
    cylinder(M.steel, x, 5.8, 1.27, 0.14, 0.58, { seg: 8, res: 5 });
    box(M.teal, x, 6.1, 1.27, 0.42, 0.07, 0.42);
  }
  for (const x of [-4.7, 4.7]) {
    cylinder(M.teal, x, 2.8, back + 0.14, 0.045, 5.3, { seg: 8, res: 8 });
    for (const y of [0.55, 2.7, 5.15]) box(M.steel, x, y, back + 0.15, 0.12, 0.055, 0.13);
    box(M.teal, x, 5.43, back + 0.23, 0.09, 0.09, 0.24);
  }
  for (const x of [1.38, 3.05]) {
    box(M.steel, x, 2.45, wallBack - 0.11, 1.04, 0.63, 0.22);
    sticker(M.dark, x - 0.13, 2.45, wallBack - 0.225, 0.49, 0.47, '-z');
    cylinder(M.steel, x - 0.13, 2.45, wallBack - 0.231, 0.185, 0.025, { axis: 'z', seg: 10, res: 3 });
    for (let i = 0; i < 5; i++) box(M.dark, x + 0.3, 2.27 + i * 0.085, wallBack - 0.227, 0.23, 0.025, 0.018);
    for (const dx of [-0.36, 0.36]) box(M.teal, x + dx, 2.1, wallBack - 0.08, 0.06, 0.13, 0.25);
  }
  // Rear staff door and a projecting weather hood give the back an inhabited service elevation.
  box(M.teal, 1.45, 1.1, wallBack - 0.045, 1.02, 1.9, 0.08);
  for (const x of [0.91, 1.99]) box(M.cream, x, 1.13, wallBack - 0.095, 0.07, 1.98, 0.08);
  box(M.cream, 1.45, 2.13, wallBack - 0.095, 1.15, 0.1, 0.13);
  box(M.brass, 1.12, 1.1, wallBack - 0.11, 0.04, 0.25, 0.045);
  box(M.paving, 1.45, 0.09, wallBack - 0.06, 1.2, 0.18, 0.35);

  planter(-2.72, front - 0.32);
  planter(2.72, front - 0.32);
  // Oak bench, with its legs reaching the paving, outside the canopy's right end.
  for (const x of [3.69, 4.53]) for (const z of [front - 0.73, front - 0.43]) box(M.teal, x, 0.24, z, 0.075, 0.48, 0.075);
  for (let i = 0; i < 3; i++) box(M.wood, 4.11, 0.5, front - 0.77 + i * 0.16, 1.2, 0.075, 0.13);
  for (const x of [3.69, 4.53]) box(M.teal, x, 0.66, front - 0.77, 0.06, 0.51, 0.065);
  for (const y of [0.72, 0.88]) box(M.wood, 4.11, y, front - 0.77, 1.2, 0.12, 0.06);
  roundedBox(M.teal, -4.08, 0.4, front - 0.62, 0.48, 0.8, 0.43, 0.045, { seg: 1, res: 3 });
  box(M.cream, -4.08, 0.82, front - 0.62, 0.52, 0.055, 0.47);
  box(M.dark, -4.08, 0.72, front - 0.39, 0.28, 0.11, 0.015);

  return {
    materials: [
      { name: 'Warm lime render', texture: 0 }, { name: 'Clay brick plinth', texture: 1 },
      { name: 'Opaque reflected glass', texture: 2 }, { name: 'Korean shop signs', texture: 3 },
      { name: 'Fashion and housewares display', texture: 4 }, { name: 'Pale concrete', texture: 5 },
      { name: 'Ivory window joinery', color: rgb(PALETTE.cream) }, { name: 'Teal painted metal', color: rgb(PALETTE.teal) },
      { name: 'Sage hipped metal roof', color: rgb(PALETTE.sage) }, { name: 'Shadowed recesses', color: rgb(PALETTE.charcoal) },
      { name: 'Brass hardware', color: rgb(PALETTE.brass) }, { name: 'Galvanised service equipment', color: rgb(PALETTE.steel) },
      { name: 'Oak bench', color: rgb(WOODS.oak.base) }, { name: 'Muted green foliage', color: rgb(PALETTE.teal) },
      { name: 'Terracotta pots', color: rgb(PALETTE.clay) }, { name: 'Warm light diffuser', color: rgb(PALETTE.ivory) },
    ],
    textures: [await plasterTexture(PALETTE.cream, { size: 256 }), await brickTexture(PALETTE.sand, { rows: 10, mortar: PALETTE.ivory, size: 128 }),
      await glassTexture({ tint: PALETTE.sky, size: 128 }), await drawing(signAtlas(), 512, 256),
      await drawing(shopDrawing(), 256, 256), await concreteTexture(PALETTE.sand, { joint: 0.5, size: 128 })],
    bake: { rays: 48, far: 1.05, strength: 0.48 },
  };
}
