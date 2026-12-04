// Shared refinement for the C02 frozen-food and side-dish storefronts.
// A keeps the low hipped roof; B keeps its flat parapet roof and raised gable.
import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

// glTF baseColorFactor values are linear; palette inputs and the reference
// screenshots use sRGB bytes.
const rgb = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

function face(material, vertices, uvMode = 'xz', direction = null) {
  let positions = vertices.flat();
  let a = vertices[1].map((v, k) => v - vertices[0][k]);
  let b = vertices[2].map((v, k) => v - vertices[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nl = Math.hypot(...n) || 1;
  n = n.map((v) => v / nl);
  if (direction && n[direction.axis] * direction.sign < 0) {
    vertices = [...vertices].reverse();
    positions = vertices.flat();
    n = n.map((v) => -v);
  }
  const uvs = vertices.flatMap((v) => uvMode === 'xy' ? [v[0], v[1]] : uvMode === 'zy' ? [v[2], v[1]] : [v[0], v[2]]);
  const normals = vertices.flatMap(() => n);
  const indices = vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const min = [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k])));
  const max = [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k])));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// The four sloping faces stay within the catalog roof envelope. No oversized
// cap or replacement roof changes the original hip silhouette.
function hipRoof(material, cx, eave, cz, w, d, rise) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const inset = Math.max(0, (w - d) / 2), rx0 = cx - inset, rx1 = cx + inset, ridge = eave + rise;
  face(material, [[x0, eave, z1], [x1, eave, z1], [rx1, ridge, cz], [rx0, ridge, cz]], 'xy', { axis: 1, sign: 1 });
  face(material, [[x1, eave, z0], [x0, eave, z0], [rx0, ridge, cz], [rx1, ridge, cz]], 'xy', { axis: 1, sign: 1 });
  face(material, [[x1, eave, z1], [x1, eave, z0], [rx1, ridge, cz]], 'zy', { axis: 1, sign: 1 });
  face(material, [[x0, eave, z0], [x0, eave, z1], [rx0, ridge, cz]], 'zy', { axis: 1, sign: 1 });
}

// Small B rooftop pavilion: a shallow wall block with a true left-right
// gable ridge and triangular end faces, as in the source model.
function gableRoof(material, gableMaterial, cx, eave, cz, w, d, rise) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, ridge = eave + rise;
  face(material, [[x0, eave, z0], [x1, eave, z0], [x1, ridge, cz], [x0, ridge, cz]], 'xy', { axis: 1, sign: 1 });
  face(material, [[x1, eave, z1], [x0, eave, z1], [x0, ridge, cz], [x1, ridge, cz]], 'xy', { axis: 1, sign: 1 });
  face(gableMaterial, [[x0, eave, z0], [x0, eave, z1], [x0, ridge, cz]], 'zy', { axis: 0, sign: -1 });
  face(gableMaterial, [[x1, eave, z1], [x1, eave, z0], [x1, ridge, cz]], 'zy', { axis: 0, sign: 1 });
}

function atlasCell(material, x, y, z, w, h, facing, col, row, cols = 2, rows = 2) {
  const part = decal(material, x, y, z, w, h, facing);
  const u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

function signAtlas(look) {
  const frozen = look.kind === 'frozen';
  const mark = frozen
    ? '<path d="M36 31v42M20 52h33M24 39l25 26M49 39L24 65M35 31l-6 7m7-7 6 7M20 52l9-4m-9 4 9 4" stroke="#eff7e8" stroke-width="4" fill="none"/><circle cx="36" cy="52" r="20" fill="none" stroke="#d2edf1" stroke-width="3"/>'
    : '<circle cx="27" cy="52" r="11" fill="#df896a"/><circle cx="51" cy="49" r="12" fill="#86ad75"/><circle cx="76" cy="54" r="10" fill="#e7c56a"/><path d="M16 73h70" stroke="#f7ecd3" stroke-width="4"/>';
  const display = frozen
    ? '<rect width="128" height="128" fill="#b9dce1"/><rect y="91" width="128" height="37" fill="#e8dbc0"/><path d="M9 43h110M9 81h110" stroke="#90785f" stroke-width="5"/><rect x="15" y="48" width="20" height="28" rx="3" fill="#efa27c"/><rect x="42" y="48" width="20" height="28" rx="3" fill="#7fb3c9"/><rect x="69" y="48" width="20" height="28" rx="3" fill="#e7c66d"/><rect x="96" y="48" width="19" height="28" rx="3" fill="#a6c78e"/><path d="M17 0L43 0L6 128H-18Z" fill="#fff" opacity=".22"/>'
    : '<rect width="128" height="128" fill="#c5dfd0"/><rect y="92" width="128" height="36" fill="#e9d7b8"/><path d="M9 42h110M9 81h110" stroke="#927859" stroke-width="5"/><circle cx="28" cy="61" r="14" fill="#d98a69"/><circle cx="61" cy="58" r="14" fill="#88ad75"/><circle cx="97" cy="62" r="14" fill="#e5c36a"/><path d="M16 0L41 0L8 128H-15Z" fill="#fff" opacity=".22"/>';
  const name = frozen ? '냉동식품점' : '반찬가게';
  const promise = frozen ? '시원하고 신선하게' : '오늘 만든 집밥';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <g><rect width="128" height="128" fill="${hex(look.sign)}"/><rect x="4" y="4" width="120" height="120" rx="8" fill="none" stroke="#f8edcf" stroke-width="4"/>${mark}<text x="91" y="49" font-family="WenQuanYi Zen Hei" font-size="14" font-weight="bold" fill="#fff5dc" text-anchor="middle">${name}</text><text x="91" y="68" font-family="WenQuanYi Zen Hei" font-size="8" fill="#fff0ca" text-anchor="middle">${promise}</text><text x="91" y="92" font-family="WenQuanYi Zen Hei" font-size="9" fill="#fff5dc" text-anchor="middle">우리 동네 가게</text></g>
    <g transform="translate(128 0)">${display}</g>
    <g transform="translate(0 128)"><rect x="8" y="17" width="112" height="94" rx="10" fill="#fff6dd" stroke="${hex(look.accent)}" stroke-width="5"/><text x="64" y="62" font-family="WenQuanYi Zen Hei" font-size="23" fill="${hex(look.accent)}" text-anchor="middle">영업중</text><text x="64" y="87" font-family="WenQuanYi Zen Hei" font-size="10" fill="#695b46" text-anchor="middle">매일 08:00~21:00</text></g>
    <g transform="translate(128 128)"><rect x="8" y="22" width="112" height="84" rx="8" fill="#f8efd9" stroke="${hex(look.sign)}" stroke-width="5"/><text x="64" y="76" font-family="WenQuanYi Zen Hei" font-size="29" fill="${hex(look.accent)}" text-anchor="middle">12-3</text></g>
  </svg>`;
}

function shopSign(look) {
  const frozen = look.kind === 'frozen', name = frozen ? '냉동식품점' : '반찬가게';
  const icon = frozen
    ? '<circle cx="66" cy="98" r="41" fill="none" stroke="#f6edce" stroke-width="7"/><path d="M66 61v74M33 98h66M43 75l46 46M89 75l-46 46M66 61l-12 15m12-15 12 15M33 98l16-8m-16 8 16 8" stroke="#f6edce" stroke-width="6" fill="none"/>'
    : '<ellipse cx="66" cy="102" rx="48" ry="31" fill="#f6edce"/><circle cx="47" cy="96" r="13" fill="#dc8769"/><circle cx="67" cy="90" r="14" fill="#83a971"/><circle cx="86" cy="99" r="12" fill="#e5bd61"/><path d="M25 119h82" stroke="#a46e54" stroke-width="5"/>';
  const subtitle = frozen ? '시원하고 신선하게  ·  매일 입고' : '오늘 만든 집밥  ·  정성 가득';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="208"><rect width="512" height="208" rx="20" fill="${hex(look.sign)}"/><rect x="9" y="9" width="494" height="190" rx="16" fill="none" stroke="#f6edce" stroke-width="7"/>${icon}<text x="310" y="103" font-family="WenQuanYi Zen Hei" font-size="47" font-weight="bold" fill="#fff5dc" text-anchor="middle">${name}</text><text x="310" y="153" font-family="WenQuanYi Zen Hei" font-size="22" fill="#f6e4b7" text-anchor="middle">${subtitle}</text><circle cx="470" cy="45" r="12" fill="#e4bd69"/><circle cx="470" cy="163" r="12" fill="#e4bd69"/></svg>`;
}

function frontWindow(M, x, y, front, width, height, display = true) {
  const pane = front + 0.018, frame = front + 0.058, t = 0.065;
  if (display) atlasCell(M.prints, x, y, pane, width, height, '+z', 1, 0);
  else decal(M.glass, x, y, pane, width, height, '+z');
  box(M.trim, x - width / 2 - t / 2, y, frame, t, height + 0.12, 0.10);
  box(M.trim, x + width / 2 + t / 2, y, frame, t, height + 0.12, 0.10);
  box(M.trim, x, y + height / 2 + t / 2, frame, width + 2 * t, t, 0.10);
  box(M.trim, x, y - height / 2 - t / 2, frame, width + 2 * t, t, 0.10);
  box(M.trim, x, y, frame + 0.045, 0.04, height, 0.035);
  box(M.sill, x, y - height / 2 - 0.10, front + 0.10, width + 0.20, 0.055, 0.18);
  box(M.shutter, x, y + height / 2 + 0.12, front + 0.075, width + 0.14, 0.13, 0.12);
  for (let i = 0; i < 4; i++) box(M.metal, x - width / 2 + 0.16 + i * (width - 0.32) / 3, y + height / 2 + 0.18, front + 0.14, 0.018, 0.08, 0.025);
}

function sideWindow(M, side, z, y, width, height, bodyW) {
  const pane = side * (bodyW / 2 + 0.014), frame = side * (bodyW / 2 + 0.05), t = 0.06;
  decal(M.glass, pane, y, z, width, height, side > 0 ? '+x' : '-x');
  for (const dz of [-1, 1]) box(M.trim, frame, y, z + dz * (width / 2 + t / 2), 0.10, height + 0.12, t);
  for (const dy of [-1, 1]) box(M.trim, frame, y + dy * (height / 2 + t / 2), z, 0.10, t, width + 2 * t);
  box(M.trim, frame + side * 0.04, y, z, 0.04, height, 0.04);
  box(M.sill, frame + side * 0.024, y - height / 2 - 0.10, z, 0.08, 0.055, width + 0.20);
}

function frontDoor(M, row, front, canopyY) {
  const x = row.entrance.x, z = row.entrance.z, bottom = 0.12, dh = Math.min(1.82, canopyY - 0.38), cy = bottom + dh / 2;
  box(M.trim, x - 0.52, cy, z - 0.01, 0.10, dh + 0.16, 0.13);
  box(M.trim, x + 0.52, cy, z - 0.01, 0.10, dh + 0.16, 0.13);
  box(M.trim, x, bottom + dh + 0.08, z - 0.01, 1.14, 0.12, 0.13);
  box(M.door, x, cy, z + 0.005, 0.91, dh, 0.085);
  // Dark glazed inset is offset from the leaf; the bright metal push rail sits forward of it.
  decal(M.glass, x, bottom + dh * 0.68, z + 0.051, 0.48, dh * 0.40, '+z');
  box(M.trim, x, bottom + dh * 0.68, z + 0.074, 0.035, dh * 0.42, 0.035);
  box(M.metal, x, bottom + dh * 0.38, z + 0.074, 0.38, 0.032, 0.025);
  cylinder(M.brass, x + 0.30, bottom + dh * 0.67, z + 0.075, 0.018, 0.40, { axis: 'x', seg: 8, res: 1 });
  box(M.step, x, 0.065, z + 0.07, 1.12, 0.13, 0.27);
  atlasCell(M.prints, x - 0.30, bottom + dh * 0.73, z + 0.078, 0.24, 0.17, '+z', 0, 1);
  atlasCell(M.prints, x + 0.37, bottom + dh * 0.73, z + 0.078, 0.23, 0.17, '+z', 1, 1);
  box(M.metal, x + 0.65, canopyY - 0.30, z + 0.06, 0.035, 0.06, 0.08);
  box(M.lamp, x + 0.65, canopyY - 0.39, z + 0.08, 0.13, 0.15, 0.11);
  // House number plate beside the entrance, mounted clear of the door frame.
  box(M.trim, x - 0.70, canopyY - 0.23, z + 0.045, 0.32, 0.22, 0.035);
  atlasCell(M.prints, x - 0.70, canopyY - 0.23, z + 0.067, 0.28, 0.18, '+z', 1, 1);
}

function backDoor(M, rear) {
  const x = 0.68;
  box(M.trim, x, 1.08, rear - 0.025, 0.94, 2.10, 0.11);
  box(M.door, x, 1.06, rear - 0.075, 0.74, 1.90, 0.075);
  decal(M.glass, x, 1.55, rear - 0.118, 0.34, 0.42, '-z');
  box(M.brass, x - 0.25, 1.00, rear - 0.12, 0.035, 0.08, 0.035);
  box(M.step, x, 0.055, rear - 0.035, 0.94, 0.11, 0.19);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, 0.12 * scale, z, 0.12 * scale, 0.24 * scale, { seg: 8, res: 0.2 });
  cylinder(M.soil, x, 0.245 * scale, z, 0.094 * scale, 0.014, { seg: 8, res: 1 });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.35, leaf = box(i % 2 ? M.leaf : M.flower, x + Math.cos(a) * 0.055 * scale, 0.34 * scale, z + Math.sin(a) * 0.055 * scale, 0.075 * scale, 0.17 * scale, 0.045 * scale);
    transform(leaf, { rotZ: Math.cos(a) * 22, rotX: Math.sin(a) * 16, about: [x, 0.25 * scale, z] });
  }
}

function acUnit(M, side, bodyW, z) {
  const x = side * (bodyW / 2 + 0.035);
  box(M.ac, x, 1.50, z, 0.12, 0.42, 0.64);
  box(M.ivory, side * (bodyW / 2 + 0.105), 1.50, z, 0.02, 0.31, 0.52);
  cylinder(M.metal, side * (bodyW / 2 + 0.10), 1.50, z, 0.13, 0.025, { axis: 'x', seg: 10, res: 1 });
  for (let i = 0; i < 4; i++) box(M.metal, side * (bodyW / 2 + 0.105), 1.34 + i * 0.10, z, 0.012, 0.016, 0.48);
  box(M.metal, side * (bodyW / 2 + 0.10), 1.25, z, 0.025, 0.04, 0.72);
}

function roofDetails(M, B, W, H, rear) {
  if (!B) {
    for (const [x, z] of [[-1.55, -0.82], [1.55, -0.70]]) {
      cylinder(M.metal, x, H - 0.48, z, 0.055, 0.25, { seg: 8, res: 1 });
      box(M.ivory, x, H - 0.34, z, 0.17, 0.035, 0.17);
    }
    return;
  }
  // Low wide service tank and two short vents on the flat roof, behind the gabled room.
  const x = W / 2 - 0.68, z = rear + 0.68;
  box(M.tank, x, 4.94, z, 0.68, 0.16, 0.58);
  box(M.metal, x, 5.035, z, 0.49, 0.03, 0.40);
  for (const vx of [-W / 2 + 0.58, W / 2 - 0.58]) {
    cylinder(M.metal, vx, 4.96, rear + 0.25, 0.055, 0.24, { seg: 8, res: 1 });
    box(M.ivory, vx, 5.085, rear + 0.25, 0.16, 0.03, 0.16);
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), frozen = row.short.includes('-06-');
  const look = frozen
    ? (B
      ? { wall: [232, 215, 178], roof: [68, 92, 104], canopy: [196, 98, 72], sign: [54, 118, 111], accent: [43, 83, 78], door: [34, 72, 78], ac: [154, 190, 198], tank: [111, 157, 176], kind: 'frozen' }
      : { wall: [236, 220, 176], roof: [75, 98, 108], canopy: [140, 170, 100], sign: [55, 124, 114], accent: [44, 83, 78], door: [35, 77, 79], ac: [151, 188, 196], tank: [111, 157, 176], kind: 'frozen' })
    : (B
      ? { wall: [205, 231, 211], roof: [68, 92, 104], canopy: [196, 98, 72], sign: [56, 118, 104], accent: [47, 84, 69], door: [34, 72, 74], ac: [170, 198, 178], tank: [156, 183, 157], kind: 'dishes' }
      : { wall: [242, 225, 190], roof: [75, 98, 108], canopy: [140, 170, 100], sign: [55, 124, 114], accent: [43, 83, 78], door: [35, 77, 79], ac: [170, 198, 178], tank: [156, 183, 157], kind: 'dishes' });
  const materials = [], textures = [], M = {};
  const solid = (name, color) => { M[name] = materials.push({ name, color: rgb(color) }) - 1; };
  const tex = (name, value) => { M[name] = materials.push({ name, texture: textures.length }) - 1; textures.push(value); };
  tex('shop-sign', await drawing(shopSign(look), 512, 208));
  tex('shop-window-and-door-prints', await drawing(signAtlas(look), 256, 256));
  for (const [name, color] of Object.entries({
    wall: look.wall, roof: look.roof, parapet: [236, 220, 176], trim: [247, 239, 211], sill: [216, 202, 171],
    shutter: frozen ? [165, 195, 184] : [190, 205, 168], canopy: look.canopy, door: look.door, glass: [164, 207, 213],
    metal: [123, 139, 141], brass: [203, 163, 80], ivory: [243, 235, 207], step: [203, 190, 164], lamp: [255, 220, 139],
    ac: look.ac, pot: frozen ? [134, 177, 191] : [190, 128, 102], soil: [91, 77, 58], leaf: frozen ? [103, 151, 116] : [89, 149, 91],
    flower: frozen ? [224, 153, 109] : [221, 133, 107], accent: look.accent, tank: look.tank, wood: [176, 126, 79], bin: [90, 139, 137],
  })) solid(name, color);
  M.prints = M['shop-window-and-door-prints'];
  M.brand = M['shop-sign'];

  const { w: W, d: D, h: H } = row, ex = row.entrance.x, ez = row.entrance.z;
  const front = ez - (B ? 0.26 : 0.18), rear = -D / 2 + 0.14;
  const bodyW = W - (B ? 0.30 : 0.24), bodyD = front - rear;
  const bodyBottom = B ? 0.10 : 0.12, bodyTop = B ? 4.76 : 2.58;
  box(M.wall, 0, (bodyBottom + bodyTop) / 2, (front + rear) / 2, bodyW, bodyTop - bodyBottom, bodyD, { uv: 1.4, res: 0 });
  box(M.sill, 0, 0.20, (front + rear) / 2, bodyW + 0.08, 0.12, bodyD + 0.08);

  if (B) {
    // Dark slate deck and the full cream perimeter parapet remain the B roof landmark.
    box(M.roof, 0, 4.79, 0, W - 0.22, 0.10, D - 0.22);
    const py = 4.93, ph = 0.24;
    box(M.parapet, 0, py, -D / 2 + 0.07, W, ph, 0.14);
    box(M.parapet, 0, py, D / 2 - 0.07, W, ph, 0.14);
    for (const side of [-1, 1]) box(M.parapet, side * (W / 2 - 0.07), py, 0, 0.14, ph, D - 0.28);
    // Pavilion starts as a visible raised wall block, then its own real gable roof.
    const capW = 2.42, capD = 1.62, capZ = -0.20, capBottom = 4.82, capEave = 5.34;
    box(M.wall, 0, (capBottom + capEave) / 2, capZ, capW, capEave - capBottom, capD);
    gableRoof(M.roof, M.parapet, 0, capEave, capZ, capW, capD, H - capEave);
    // The ridge and eave fascias make the two roof slopes read clearly from a distance.
    box(M.roof, 0, H - 0.025, capZ, capW, 0.05, 0.085);
    for (const side of [-1, 1]) box(M.roof, 0, capEave - 0.045, capZ + side * (capD / 2 - 0.025), capW, 0.09, 0.06);
    // Small clean gable louvers, mounted on the pavilion end faces.
    decal(M.glass, capW / 2 + 0.012, 5.46, capZ, 0.30, 0.14, '+x');
    box(M.trim, capW / 2 + 0.05, 5.46, capZ, 0.035, 0.20, 0.34);
  } else {
    const eave = 2.61;
    hipRoof(M.roof, 0, eave, 0, W, D, H - eave);
    box(M.trim, 0, eave - 0.025, 0, W - 0.02, 0.09, D - 0.02);
  }

  const canopyY = B ? 2.23 : 2.04;
  const edgeZ = D / 2 - 0.045, canopyZ = (front + edgeZ) / 2, canopyD = edgeZ - front;
  // The storefront awning is a single unmistakable solid slab, never a striped substitute.
  box(M.canopy, 0, canopyY, canopyZ, W - 0.04, 0.17, canopyD, { uv: 1.4 });
  if (B) {
    for (const x of [-W / 2 + 0.22, W / 2 - 0.22]) {
      box(M.wood, x, (0.10 + canopyY - 0.085) / 2, edgeZ - 0.10, 0.105, canopyY - 0.185, 0.105);
      box(M.step, x, 0.055, edgeZ - 0.10, 0.17, 0.11, 0.17);
    }
    // The source canopy turns around the right-hand corner and stays within the footprint.
    box(M.canopy, W / 2 - 0.27, canopyY, edgeZ - 0.53, 0.54, 0.17, 1.02);
  }

  const signY = B ? 2.82 : 2.47, signW = B ? 1.62 : 1.56, signH = 0.66;
  const signZ = B ? front + 0.09 : D / 2 - 0.10;
  box(M.trim, ex, signY, signZ, signW + 0.12, signH + 0.12, 0.11);
  box(M.accent, ex, signY, signZ + 0.064, signW + 0.025, signH + 0.025, 0.035);
  decal(M.brand, ex, signY, signZ + 0.089, signW, signH, '+z');
  // Two short brackets physically connect the projecting A sign to the wall.
  if (!B) for (const dx of [-0.46, 0.46]) box(M.metal, ex + dx, signY - 0.06, signZ - 0.11, 0.045, 0.045, signZ - (front + 0.08));

  frontDoor(M, row, front, canopyY);
  const winOffset = Math.min(1.63, W / 2 - 0.78);
  frontWindow(M, ex - winOffset, 1.31, front, 1.42, 1.05, true);
  frontWindow(M, ex + winOffset, 1.31, front, 1.42, 1.05, true);
  if (B) for (const x of [ex - 1.94, ex, ex + 1.94]) frontWindow(M, x, 3.68, front, 1.04, 0.78, false);
  sideWindow(M, 1, -0.62, 1.32, 0.84, 0.90, bodyW);
  sideWindow(M, -1, -0.56, 1.32, 0.84, 0.90, bodyW);
  if (B) { sideWindow(M, 1, -0.34, 3.61, 0.78, 0.68, bodyW); sideWindow(M, -1, -0.30, 3.61, 0.78, 0.68, bodyW); }

  // Downpipe, wall-mounted AC condenser, and a separate rear service door.
  acUnit(M, 1, bodyW, -0.92);
  const pipeX = bodyW / 2 + 0.045, pipeY = B ? 2.40 : 1.24;
  cylinder(M.metal, pipeX, pipeY, front - 0.045, 0.027, B ? 4.45 : 2.24, { seg: 8, res: 1 });
  for (const y of (B ? [0.55, 1.50, 2.45, 3.40] : [0.50, 1.35])) box(M.metal, pipeX, y, front - 0.045, 0.075, 0.035, 0.05);
  backDoor(M, rear);
  sideWindow(M, -1, -1.10, B ? 3.50 : 1.36, 0.70, B ? 0.66 : 0.58, bodyW);

  // Everyday street details remain tucked against the shop, not on a broad base plate.
  plant(M, ex - 2.16, edgeZ - 0.24, B ? 0.82 : 0.92);
  plant(M, ex + 2.13, edgeZ - 0.23, B ? 0.72 : 0.78);
  box(M.wood, ex - 2.17, 0.26, edgeZ - 0.19, 0.46, 0.34, 0.34);
  box(M.sill, ex - 2.17, 0.44, edgeZ - 0.19, 0.40, 0.025, 0.29);
  for (let i = 0; i < 3; i++) box(M.flower, ex - 2.31 + i * 0.14, 0.50, edgeZ - 0.19, 0.08, 0.10, 0.08);
  if (B) {
    const bx = W / 2 - 0.28, bz = -0.12;
    box(M.wood, bx, 0.41, bz, 0.10, 0.06, 0.88);
    for (const z of [bz - 0.32, bz + 0.32]) box(M.metal, bx, 0.21, z, 0.07, 0.36, 0.065);
    for (const x of [-0.38, -0.06]) {
      box(M.bin, x, 0.24, rear + 0.14, 0.24, 0.43, 0.12);
      box(M.metal, x, 0.47, rear + 0.14, 0.26, 0.035, 0.14);
    }
  }
  roofDetails(M, B, W, H, rear);
  return { materials, textures, bake: { strength: 0.15 } };
}
