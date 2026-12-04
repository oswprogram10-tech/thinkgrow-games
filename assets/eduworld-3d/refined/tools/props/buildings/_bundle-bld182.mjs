// Shared refinement for C02 frozen-food and side-dish shops.
// The four catalog rows are the same little Korean storefront family: A is the
// compact hipped-roof shop and B is its taller, wrap-canopy extension.
import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// A shallow hipped roof keeps the original four-sided roof silhouette while
// avoiding a large rounded mesh.  The ridge is along x for this family.
function hipRoof(material, cx, eaveY, cz, w, d, rise, uv = 1.2) {
  const hx = w / 2, hz = d / 2;
  const A = [-hx, 0, -hz], B = [hx, 0, -hz], C = [hx, 0, hz], D = [-hx, 0, hz];
  const ridgeInset = Math.max(0, (w - d) / 2);
  const R1 = [-ridgeInset, rise, 0], R2 = [ridgeInset, rise, 0];
  const faces = [[D, C, R2, R1], [B, A, R1, R2], [C, B, R2], [A, D, R1]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const e1 = face[1].map((v, k) => v - face[0][k]);
    const e2 = face[2].map((v, k) => v - face[0][k]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const nl = Math.hypot(...n) || 1; n = n.map((v) => v / nl); if (n[1] < 0) n = n.map((v) => -v);
    const tl = Math.hypot(...e1) || 1, t = e1.map((v) => v / tl);
    const s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    const base = positions.length / 3;
    for (const v of face) {
      positions.push(cx + v[0], eaveY + v[1], cz + v[2]);
      normals.push(...n);
      uvs.push((v[0] * t[0] + v[1] * t[1] + v[2] * t[2]) / uv, (v[0] * s[0] + v[1] * s[1] + v[2] * s[2]) / uv);
    }
    const q = face.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    for (let i = 0; i < q.length; i += 3) {
      const tri = q.slice(i, i + 3).map((k) => base + k);
      indices.push(...(n[1] < 0 ? [tri[0], tri[2], tri[1]] : tri));
    }
  }
  const part = { material, positions, normals, uvs, indices, box: { min: [cx - hx, eaveY, cz - hz], max: [cx + hx, eaveY + rise, cz + hz] } };
  allParts().push(part);
  return part;
}

function atlasCell(material, x, y, z, w, h, facing, col, row, cols = 2, rows = 2) {
  const part = decal(material, x, y, z, w, h, facing);
  const u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

function makeSignArt(look) {
  const icon = look.kind === 'frozen'
    ? '<rect x="18" y="30" width="30" height="44" rx="4" fill="#edf6f2"/><path d="M23 41h20M23 53h20M23 65h13" stroke="#6f9cad" stroke-width="4"/><path d="M60 30h18v44H60z" fill="#d6edf0"/><path d="M64 42h10M64 54h10M64 66h7" stroke="#6f9cad" stroke-width="3"/>'
    : '<rect x="16" y="34" width="64" height="34" rx="8" fill="#e8ba70"/><circle cx="30" cy="51" r="9" fill="#d98670"/><circle cx="50" cy="49" r="9" fill="#86aa76"/><circle cx="68" cy="53" r="8" fill="#e8d27f"/>';
  const display = look.kind === 'frozen'
    ? `<rect width="128" height="128" fill="#c9e5e7"/><rect y="95" width="128" height="33" fill="#e8dbc0"/><rect x="8" y="39" width="112" height="5" fill="#9a8c78"/><rect x="8" y="76" width="112" height="5" fill="#9a8c78"/><rect x="17" y="48" width="18" height="24" rx="3" fill="#eaa47f"/><rect x="43" y="48" width="18" height="24" rx="3" fill="#8ebed2"/><rect x="69" y="48" width="18" height="24" rx="3" fill="#e8d27f"/><rect x="95" y="48" width="18" height="24" rx="3" fill="#b3d6b0"/><path d="M15 0L38 0L5 128H-18Z" fill="#fff" opacity=".28"/>`
    : `<rect width="128" height="128" fill="#cfe2d4"/><rect y="95" width="128" height="33" fill="#e7d1ae"/><rect x="8" y="38" width="112" height="5" fill="#aa825f"/><rect x="8" y="76" width="112" height="5" fill="#aa825f"/><circle cx="27" cy="59" r="14" fill="#d98972"/><circle cx="57" cy="56" r="15" fill="#84ad79"/><circle cx="90" cy="59" r="14" fill="#e4bc6a"/><path d="M15 0L38 0L5 128H-18Z" fill="#fff" opacity=".28"/>`;
  const name = look.kind === 'frozen' ? '냉동식품점' : '반찬가게';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <g><rect width="128" height="128" fill="${hex(look.sign)}"/><rect x="5" y="5" width="118" height="118" rx="10" fill="none" stroke="#fff8e8" stroke-width="5"/>${icon}<text x="96" y="47" font-family="WenQuanYi Zen Hei" font-size="12" font-weight="bold" fill="#fff8e8" text-anchor="middle">${name}</text><text x="96" y="66" font-family="WenQuanYi Zen Hei" font-size="8" fill="#f9e5b5" text-anchor="middle">${look.kind === 'frozen' ? '매일 신선하게' : '오늘 만든 집밥'}</text><rect x="86" y="78" width="30" height="18" rx="5" fill="#fff8e8"/><text x="101" y="91" font-family="WenQuanYi Zen Hei" font-size="8" font-weight="bold" fill="${hex(look.accent)}" text-anchor="middle">동네</text></g>
    <g transform="translate(128 0)">${display}</g>
    <g transform="translate(0 128)"><rect x="9" y="17" width="110" height="94" rx="12" fill="#fff8e8" stroke="${hex(look.accent)}" stroke-width="5"/><text x="64" y="62" font-family="WenQuanYi Zen Hei" font-size="24" fill="${hex(look.accent)}" text-anchor="middle">영업중</text><text x="64" y="88" font-family="WenQuanYi Zen Hei" font-size="11" fill="#786858" text-anchor="middle">08:00~21:00</text></g>
    <g transform="translate(128 128)"><rect x="8" y="22" width="112" height="84" rx="8" fill="#f6efdc" stroke="${hex(look.sign)}" stroke-width="5"/><text x="64" y="75" font-family="WenQuanYi Zen Hei" font-size="30" fill="${hex(look.accent)}" text-anchor="middle">12-3</text></g>
  </svg>`;
}

function frontWindow(M, x, y, front, width, height, display = true) {
  const pane = front + 0.018, frame = front + 0.055, t = 0.065;
  if (display) atlasCell(M.signs, x, y, pane, width, height, '+z', 1, 0);
  else decal(M.glass, x, y, pane, width, height, '+z');
  box(M.trim, x - width / 2 - t / 2, y, frame, t, height + 0.12, 0.10);
  box(M.trim, x + width / 2 + t / 2, y, frame, t, height + 0.12, 0.10);
  box(M.trim, x, y + height / 2 + t / 2, frame, width + 2 * t, t, 0.10);
  box(M.trim, x, y - height / 2 - t / 2, frame, width + 2 * t, t, 0.10);
  box(M.trim, x, y, frame + 0.035, 0.04, height, 0.035);
  box(M.sill, x, y - height / 2 - 0.11, front + 0.10, width + 0.20, 0.05, 0.18);
  box(M.shutter, x, y + height / 2 + 0.12, front + 0.075, width + 0.14, 0.13, 0.12);
  for (let i = 0; i < 4; i++) box(M.metal, x - width / 2 + 0.16 + i * (width - 0.32) / 3, y + height / 2 + 0.18, front + 0.14, 0.018, 0.08, 0.025);
}

function sideWindow(M, side, z, y, width, height, bodyW) {
  const pane = side * (bodyW / 2 + 0.018), frame = side * (bodyW / 2 + 0.055), t = 0.06;
  decal(M.glass, pane, y, z, width, height, side > 0 ? '+x' : '-x');
  for (const dz of [-1, 1]) box(M.trim, frame, y, z + dz * (width / 2 + t / 2), 0.10, height + 0.12, t);
  for (const dy of [-1, 1]) box(M.trim, frame, y + dy * (height / 2 + t / 2), z, 0.10, t, width + 2 * t);
  box(M.trim, frame + side * 0.035, y, z, 0.04, height, 0.04);
  box(M.sill, frame + side * 0.025, y - height / 2 - 0.11, z, 0.08, 0.05, width + 0.20);
}

function frontDoor(M, row, front, trimY) {
  const x = row.entrance.x, z = row.entrance.z, bottom = 0.13, dh = Math.min(2.05, trimY - 0.22), cy = bottom + dh / 2;
  box(M.trim, x - 0.53, cy, z - 0.01, 0.10, dh + 0.14, 0.12);
  box(M.trim, x + 0.53, cy, z - 0.01, 0.10, dh + 0.14, 0.12);
  box(M.trim, x, bottom + dh + 0.07, z - 0.01, 1.16, 0.12, 0.12);
  box(M.door, x, cy, z, 0.92, dh, 0.09);
  decal(M.glass, x, bottom + dh * 0.70, z + 0.051, 0.56, dh * 0.40, '+z');
  box(M.trim, x, bottom + dh * 0.70, z + 0.072, 0.035, dh * 0.42, 0.035);
  box(M.metal, x, bottom + dh * 0.39, z + 0.064, 0.40, 0.028, 0.03);
  cylinder(M.metal, x + 0.25, bottom + dh * 0.68, z + 0.065, 0.014, 0.42, { axis: 'x', seg: 8, res: 1 });
  box(M.step, x, 0.06, z + 0.07, 1.20, 0.12, 0.26);
  atlasCell(M.signs, x - 0.25, bottom + dh * 0.72, z + 0.071, 0.24, 0.18, '+z', 0, 1);
  atlasCell(M.signs, x + 0.39, bottom + dh * 0.72, z + 0.071, 0.25, 0.18, '+z', 1, 1);
  box(M.metal, x + 0.62, trimY - 0.22, z + 0.06, 0.035, 0.05, 0.08);
  box(M.lamp, x + 0.62, trimY - 0.30, z + 0.08, 0.12, 0.14, 0.10);
}

function backDoor(M, rear, bodyW) {
  const x = bodyW * 0.28, z = rear - 0.035;
  box(M.trim, x, 1.10, rear - 0.01, 0.92, 2.14, 0.10);
  box(M.door, x, 1.08, z, 0.72, 1.94, 0.07);
  decal(M.glass, x, 1.60, z - 0.041, 0.40, 0.45, '-z');
  box(M.metal, x - 0.23, 1.04, z - 0.07, 0.03, 0.08, 0.03);
  box(M.step, x, 0.06, rear - 0.03, 0.96, 0.12, 0.18);
}

function flowerPot(M, x, z, scale = 1) {
  cylinder(M.pot, x, 0.12 * scale, z, 0.11 * scale, 0.24 * scale, { seg: 8, res: 0.2 });
  cylinder(M.soil, x, 0.245 * scale, z, 0.09 * scale, 0.012, { seg: 8, res: 1 });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7;
    const leaf = box(i % 2 ? M.leaf : M.accent, x + Math.cos(a) * 0.06 * scale, 0.34 * scale, z + Math.sin(a) * 0.06 * scale, 0.07 * scale, 0.18 * scale, 0.035 * scale);
    transform(leaf, { rotZ: Math.cos(a) * 24, rotX: Math.sin(a) * 18, about: [x, 0.25 * scale, z] });
  }
}

function acUnit(M, side, bodyW, z) {
  const x = side * (bodyW / 2 + 0.035);
  box(M.ac, x, 1.52, z, 0.12, 0.44, 0.66);
  box(M.white, side * (bodyW / 2 + 0.11), 1.52, z, 0.02, 0.34, 0.54);
  cylinder(M.metal, side * (bodyW / 2 + 0.10), 1.52, z, 0.14, 0.025, { axis: 'x', seg: 10, res: 1 });
  for (let i = 0; i < 4; i++) box(M.metal, side * (bodyW / 2 + 0.115), 1.35 + i * 0.11, z, 0.018, 0.018, 0.50);
  box(M.metal, side * (bodyW / 2 + 0.11), 1.25, z, 0.02, 0.04, 0.76);
}

function roofDetails(M, row, B, bodyW, rear) {
  if (!B) {
    // Small low vents sit below the hipped roof peak, not above it.
    for (const [x, z] of [[-1.65, -0.95], [1.55, -0.75]]) {
      cylinder(M.metal, x, 2.76, z, 0.055, 0.25, { seg: 8, res: 1 });
      box(M.white, x, 2.89, z, 0.17, 0.035, 0.17);
    }
    return;
  }
  // The B roof has a service tank and vents on the low flat roof around the
  // retained raised hipped room.  They are deliberately low-wide, not stacks.
  const x = Math.min(row.w / 2 - 0.42, bodyW / 2 - 0.18), z = rear + 0.70;
  box(M.tank, x, 5.05, z, 0.62, 0.08, 0.54);
  for (const sx of [-1, 1]) box(M.metal, x + sx * 0.22, 5.14, z, 0.04, 0.16, 0.44);
  cylinder(M.tank, x, 5.38, z, 0.27, 0.48, { seg: 10, res: 0.1, bevel: 0.015 });
  cylinder(M.white, x, 5.63, z, 0.28, 0.035, { seg: 10, res: 1 });
  for (const vx of [-2.15, 2.15]) {
    cylinder(M.metal, vx, 5.03, rear + 0.25, 0.06, 0.28, { seg: 8, res: 1 });
    box(M.white, vx, 5.18, rear + 0.25, 0.18, 0.035, 0.18);
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-');
  const frozen = row.short.includes('-06-');
  const look = frozen
    ? (B
      ? { wall: [235, 218, 181], roof: [78, 104, 119], canopy: [196, 126, 103], sign: [67, 125, 126], accent: [44, 89, 99], door: [44, 79, 87], trim: P.ivory, kind: 'frozen' }
      : { wall: P.cream, roof: [91, 116, 126], canopy: [157, 184, 112], sign: [73, 123, 120], accent: [49, 91, 100], door: [38, 83, 86], trim: P.ivory, kind: 'frozen' })
    : (B
      ? { wall: [205, 231, 211], roof: [74, 101, 116], canopy: [214, 128, 99], sign: [73, 112, 105], accent: [60, 91, 82], door: [40, 79, 82], trim: P.ivory, kind: 'dishes' }
      : { wall: [242, 225, 190], roof: [87, 111, 123], canopy: [213, 143, 106], sign: [157, 91, 79], accent: [125, 71, 67], door: [45, 81, 84], trim: P.ivory, kind: 'dishes' });
  const materials = [], textures = [], M = {};
  const solid = (name, color) => { M[name] = materials.push({ name, color: rgb(color) }) - 1; };
  const tex = (name, value) => { M[name] = materials.push({ name, texture: textures.length }) - 1; textures.push(value); };

  tex('plaster', await plasterTexture(look.wall, { seed: frozen ? 182 : 207, size: 256 }));
  tex('roofTile', await roofTexture(look.roof, { rows: 7, seed: frozen ? 183 : 208, size: 256 }));
  tex('glass', await glassTexture({ tint: frozen ? [177, 211, 218] : [183, 211, 202], curtain: P.ivory, seed: frozen ? 184 : 209, size: 128 }));
  const awningSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64">${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 16}" width="17" height="64" fill="${hex(i % 2 ? P.ivory : look.canopy)}"/>`).join('')}</svg>`;
  tex('awning', await drawing(awningSvg, 128, 64));
  tex('signs', await drawing(makeSignArt(look), 256, 256));
  for (const [name, color] of Object.entries({
    trim: look.trim, sill: P.sand, shutter: frozen ? P.sky : P.butter, canopy: look.canopy,
    door: look.door, metal: P.steel, white: P.white, step: [211, 202, 184], lamp: P.butter,
    ac: frozen ? [154, 188, 196] : [181, 202, 183], pot: frozen ? P.sky : P.clay, soil: P.charcoal,
    leaf: frozen ? [118, 166, 139] : [107, 157, 112], accent: look.accent, tank: frozen ? [113, 164, 187] : [184, 195, 172],
  })) solid(name, color);

  const { w: W, d: D, h: H } = row;
  const ex = row.entrance.x, ez = row.entrance.z;
  // The real wall is set back behind the generous original canopy.  Foundation
  // and roof edges establish the exact catalog footprint without a plaza.
  const front = ez - (B ? 0.30 : 0.22), rear = -D / 2 + 0.14;
  const bodyW = W - (B ? 0.30 : 0.26), bodyD = front - rear;
  box(M.step, 0, 0.08, 0, W, 0.16, D);
  box(M.plaster, 0, B ? 2.46 : 1.30, (front + rear) / 2, bodyW, B ? 4.76 : 2.44, bodyD, { uv: 2.0, res: 1.0 });
  box(M.sill, 0, 0.25, (front + rear) / 2, bodyW + 0.10, 0.12, bodyD + 0.10);
  const eave = B ? 4.88 : 2.62;
  if (B) {
    box(M.metal, 0, 4.89, 0, W - 0.14, 0.10, D - 0.14, { uv: 1.4 });
    for (const s of [-1, 1]) {
      box(M.trim, 0, 4.99, s * (D / 2 - 0.07), W - 0.08, 0.16, 0.14);
      box(M.trim, s * (W / 2 - 0.07), 4.99, 0, 0.14, 0.16, D - 0.20);
    }
    const capW = 2.45, capD = 1.68, capZ = -0.24, capBottom = 4.96, capEave = 5.00;
    box(M.plaster, 0, (capBottom + capEave) / 2, capZ, capW, capEave - capBottom, capD);
    hipRoof(M.roofTile, 0, capEave, capZ, capW, capD, H - capEave, 0.9);
    // A small gable louver keeps the raised roof block legible from the side.
    decal(M.glass, capW / 2 + 0.012, 5.26, capZ, 0.34, 0.22, '+x');
    box(M.trim, capW / 2 + 0.055, 5.26, capZ, 0.04, 0.29, 0.42);
  } else {
    hipRoof(M.roofTile, 0, eave, 0, W, D, H - eave, 1.15);
    box(M.trim, 0, eave - 0.03, 0, W - 0.03, 0.10, D - 0.03);
  }

  const canopyY = B ? 2.22 : 2.02;
  const edgeZ = D / 2 - 0.05, canopyZ = (front + edgeZ) / 2, canopyD = edgeZ - front;
  box(M.canopy, 0, canopyY, canopyZ, W - 0.08, 0.14, canopyD, { uv: 1.4 });
  for (let i = 0; i < 12; i++) if (i % 2 === 0) {
    const sw = (W - 0.12) / 12;
    box(M.trim, -W / 2 + 0.06 + sw * (i + 0.5), canopyY + 0.074, canopyZ, sw * 0.82, 0.012, canopyD - 0.035);
    box(M.trim, -W / 2 + 0.06 + sw * (i + 0.5), canopyY - 0.055, edgeZ - 0.015, sw * 0.82, 0.12, 0.025);
  }
  if (B) {
    for (const x of [-W / 2 + 0.28, W / 2 - 0.28]) {
      box(M.metal, x, 1.13, edgeZ - 0.09, 0.08, 2.16, 0.08);
      box(M.step, x, 0.06, edgeZ - 0.09, 0.16, 0.12, 0.16);
    }
    // The original B canopy wraps around each side in short red/coral returns.
    for (const side of [-1, 1]) box(M.canopy, side * (W / 2 - 0.13), canopyY, (front + 0.30) / 2, 0.24, 0.14, Math.max(0.55, 0.30 - rear * 0.08));
  }

  const signY = B ? 2.76 : 2.47, signW = B ? 2.82 : 2.72;
  box(M.trim, ex, signY, front + 0.055, signW + 0.14, 0.62, 0.12);
  box(M.accent, ex, signY, front + 0.125, signW + 0.04, 0.52, 0.035);
  atlasCell(M.signs, ex, signY, front + 0.148, signW, 0.48, '+z', 0, 0);
  frontDoor(M, row, front, B ? 2.22 : 2.02);

  const firstY = 1.36;
  const lowerWindowOffset = Math.min(B ? 1.72 : 1.72, W / 2 - 0.84);
  frontWindow(M, ex - lowerWindowOffset, firstY, front, 1.48, 1.12, true);
  frontWindow(M, ex + lowerWindowOffset, firstY, front, 1.48, 1.12, true);
  if (B) {
    for (const x of [ex - 2.05, ex, ex + 2.05]) frontWindow(M, x, 3.70, front, 1.10, 0.82, false);
  }
  sideWindow(M, 1, -0.60, firstY, 0.88, 0.94, bodyW);
  sideWindow(M, -1, -0.48, firstY, 0.88, 0.94, bodyW);
  if (B) { sideWindow(M, 1, -0.30, 3.62, 0.82, 0.72, bodyW); sideWindow(M, -1, -0.25, 3.62, 0.82, 0.72, bodyW); }

  // Utility fittings are attached to walls, with a real rear service door.
  acUnit(M, 1, bodyW, -0.90);
  const pipeX = bodyW / 2 + 0.045, pipeY = B ? 2.45 : 1.28;
  cylinder(M.metal, pipeX, pipeY, front - 0.04, 0.028, B ? 4.55 : 2.35, { seg: 8, res: 1 });
  for (const y of (B ? [0.65, 1.65, 2.65, 3.65] : [0.65, 1.45])) box(M.metal, pipeX, y, front - 0.04, 0.08, 0.035, 0.05);
  backDoor(M, rear, bodyW);
  sideWindow(M, -1, -1.05, B ? 3.48 : 1.42, 0.72, B ? 0.70 : 0.62, bodyW);

  flowerPot(ex - 2.22, edgeZ - 0.20, B ? 0.86 : 1);
  flowerPot(ex + 2.22, edgeZ - 0.19, B ? 0.70 : 0.78);
  box(M.accent, ex - 2.24, 0.28, edgeZ - 0.14, 0.46, 0.34, 0.34);
  box(M.metal, ex - 2.24, 0.47, edgeZ - 0.14, 0.38, 0.025, 0.30);
  // A compact bench and two recycling bins sit beside the B storefront.
  if (B) {
    const bx = W / 2 - 0.20, bz = -0.10;
    box(M.sill, bx, 0.43, bz, 0.10, 0.06, 0.92);
    for (const z of [bz - 0.34, bz + 0.34]) box(M.metal, bx, 0.22, z, 0.08, 0.40, 0.07);
    for (const x of [-0.35, -0.02]) { box(M.accent, x, 0.25, rear + 0.09, 0.25, 0.46, 0.10); box(M.trim, x, 0.50, rear + 0.08, 0.27, 0.035, 0.10); }
  }
  roofDetails(M, row, B, bodyW, rear);
  return { materials, textures, bake: { strength: 0.15 } };
}
