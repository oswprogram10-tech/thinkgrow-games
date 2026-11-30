// 도시택배 집배송센터: retain the original low warehouse, three loading bays,
// shallow transverse gable, two rooftop ventilators and left-hand public door.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, metalTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 10, uv: 1 };

function label(mat, x, y, z, w, h, rect, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect, aw = 512, ah = 256;
  part.uvs = [u / aw, (v + rh) / ah, (u + rw) / aw, (v + rh) / ah,
    (u + rw) / aw, v / ah, u / aw, v / ah];
  return part;
}

function signs() {
  const labels = ['01  접수', '02  분류', '03  배송', '14-1', '영업중', '픽업 · 반품', '택배 보관', '분리 배출'];
  const cells = labels.map((text, i) => {
    const x = (i % 4) * 128, y = 104 + Math.floor(i / 4) * 48;
    return `<rect x="${x + 2}" y="${y + 2}" width="124" height="36" rx="5" fill="${ink(i === 4 ? P.teal : P.ivory)}"/>
      <text x="${x + 64}" y="${y + 27}" font-size="21" text-anchor="middle" fill="${ink(i === 4 ? P.white : P.navy)}">${text}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${ink(P.navy)}"/>
    <g font-family="WenQuanYi Zen Hei">
      <rect x="3" y="3" width="506" height="90" rx="9" fill="${ink(P.ivory)}"/>
      <rect x="15" y="14" width="64" height="64" rx="12" fill="${ink(P.teal)}"/>
      <path d="M28 35 47 25 66 35 66 59 47 69 28 59Z M28 35 47 45 66 35 M47 45V69 M38 30 57 40" fill="none" stroke="${ink(P.ivory)}" stroke-width="3" stroke-linejoin="round"/>
      <text x="94" y="52" font-size="39" fill="${ink(P.navy)}">도시택배 집배송센터</text>
      <text x="298" y="78" font-size="17" text-anchor="middle" fill="${ink(P.teal, 0.85)}">동네에서 보내고 · 가까이에서 받아요</text>
      ${cells}
      <rect x="3" y="204" width="90" height="48" rx="2" fill="${ink(P.ivory)}"/>
      <text x="10" y="218" font-size="9" fill="${ink(P.charcoal)}">도시택배 / 배송</text>
      ${Array.from({ length: 18 }, (_, i) => `<rect x="${11 + i * 4}" y="225" width="${i % 3 === 0 ? 3 : 1}" height="18" fill="${ink(P.charcoal)}"/>`).join('')}
      <path d="M122 242V214m-7 8 7-8 7 8m10 20V214m-7 8 7-8 7 8" fill="none" stroke="${ink(P.ivory)}" stroke-width="3"/>
      <circle cx="189" cy="229" r="21" fill="${ink(P.charcoal)}"/>
      ${[0, 60, 120].map(a => `<ellipse cx="189" cy="218" rx="5" ry="11" transform="rotate(${a} 189 229)" fill="${ink(P.steel)}"/>`).join('')}
      <circle cx="189" cy="229" r="4" fill="${ink(P.ivory)}"/>
    </g></svg>`;
}

async function roomTexture() {
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const parcels = [
    [14, 35, 39, 27], [57, 40, 29, 22], [91, 29, 43, 33], [145, 36, 37, 26], [191, 30, 45, 32],
    [17, 84, 46, 29], [70, 78, 35, 35], [115, 91, 47, 22], [173, 82, 27, 31], [207, 88, 32, 25],
  ].map(([x, y, w, h], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ink(i % 3 ? P.sand : P.peach)}"/>
    <path d="M${x + w / 2} ${y}v${h}" stroke="${ink(P.cream)}" stroke-width="5"/>
    <rect x="${x + 4}" y="${y + 8}" width="12" height="7" fill="${ink(P.ivory)}"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${ink(P.navy, 0.73)}"/>
    <rect x="8" y="5" width="240" height="118" fill="${ink(P.warmGrey, 0.75)}"/>
    ${parcels}
    <path d="M9 66H247M9 117H247M9 8V124M140 8V124M247 8V124" fill="none" stroke="${ink(P.ivory, 0.9)}" stroke-width="6"/>
    <rect x="8" y="136" width="240" height="112" fill="${ink(P.sand, 0.88)}"/>
    <rect x="18" y="146" width="65" height="66" fill="${ink(P.ivory)}"/>
    <path d="M19 168H83M19 190H83" stroke="${ink(P.navy)}" stroke-width="3"/>
    <rect x="26" y="152" width="18" height="13" fill="${ink(P.peach)}"/>
    <rect x="49" y="152" width="26" height="13" fill="${ink(P.teal)}"/>
    <rect x="26" y="175" width="35" height="12" fill="${ink(P.sand)}"/>
    <rect x="102" y="206" width="139" height="9" fill="${ink(WOODS.oak.base)}"/>
    <rect x="114" y="215" width="7" height="30" fill="${ink(P.navy)}"/>
    <rect x="220" y="215" width="7" height="30" fill="${ink(P.navy)}"/>
    <rect x="137" y="171" width="48" height="31" rx="3" fill="${ink(P.navy)}"/>
    <rect x="142" y="176" width="38" height="20" fill="${ink(P.sky)}"/>
    <path d="M160 202v5m-10 0h20" stroke="${ink(P.navy)}" stroke-width="3"/>
    <rect x="198" y="186" width="28" height="20" fill="${ink(P.peach)}"/>
    <image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="256" height="256" opacity="0.16"/>
    <path d="m-15 99 98-98h28L-15 127m119 1L233 0h15L119 128M31 256l128-128h26L56 256" fill="${ink(P.white)}" opacity="0.17"/>
    </svg>`, 256, 256);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const materials = [], textures = [], M = {};
  const color = (key, c, k = 1) => { M[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; };
  const texture = async (key, recipe) => {
    textures.push(await recipe);
    M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1;
  };
  await texture('Warm ivory plaster', plasterTexture(P.cream, { size: 256 }));
  await texture('Sand brick plinth', brickTexture(P.sand, { rows: 9, mortar: P.ivory, size: 256 }));
  await texture('Blue grey standing seam metal', metalTexture(P.navy, { size: 128 }));
  await texture('Opaque sky glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }));
  await texture('Korean signs and shipping labels', drawing(signs(), 512, 256));
  await texture('Parcel sorting shelves and reception behind glass', roomTexture());
  color('Ivory enamel', P.ivory); color('Muted teal', P.teal); color('Mint canopy', P.mint);
  color('Navy trim', P.navy); color('Concrete', P.warmGrey); color('Charcoal rubber', P.charcoal);
  color('Kraft cardboard', P.sand); color('Peach cardboard', P.peach); color('Paper tape', P.cream);
  color('Brass hardware', P.brass); color('Oak bench', WOODS.oak.base); color('Terracotta', P.clay);
  color('Sage foliage', P.sage); color('Deep foliage', P.teal, 0.78); color('Steel', P.steel);
  color('Warm lamp', P.butter);
  const PL = M['Warm ivory plaster'], BR = M['Sand brick plinth'], RO = M['Blue grey standing seam metal'];
  const IV = M['Ivory enamel'], TE = M['Muted teal'], MI = M['Mint canopy'], NA = M['Navy trim'];
  const CO = M.Concrete, CH = M['Charcoal rubber'], SI = M['Korean signs and shipping labels'];
  const GL = M['Opaque sky glass'], RM = M['Parcel sorting shelves and reception behind glass'];

  // Original wall box and roof centre are behind the overall footprint centre;
  // the three loading platforms provide the original forward extent.
  const front = 3.2275, back = -3.80, roofZ = -0.3775;
  box(CO, 0, 0.09, -0.3775, W, 0.18, 7.36);
  box(PL, 0, 1.89, (front + back) / 2, 8.70, 3.42, front - back, { uv: 2.4, res: 1.05 });
  box(BR, 0, 0.44, (front + back) / 2, 8.72, 0.52, front - back + 0.025, { uv: 1.6 });
  box(IV, 0, 0.725, (front + back) / 2, 8.74, 0.055, front - back + 0.04);
  for (const x of [-4.29, 4.29]) box(IV, x, 2.10, front + 0.026, 0.10, 2.80, 0.065);

  prism(RO, PL, 0, 3.58, roofZ, W, 7.60, 0.56, { ridge: 'x', slab: 0.08, uv: 1.8, res: 1.1 });
  for (const z of [-D / 2 + 0.03, 3.4225]) box(NA, 0, 3.575, z, W, 0.13, 0.06);
  box(NA, 0, 4.17, roofZ, W, 0.06, 0.11);
  const slope = Math.atan2(0.56, 3.80) * 180 / Math.PI;
  for (let x = -4.12; x < 4.2; x += 0.75) for (const s of [-1, 1]) {
    const p = box(NA, 0, 0, 0, 0.022, 0.018, Math.hypot(3.8, 0.56));
    transform(p, { rotX: s * slope, move: [x, 3.913, roofZ + s * 1.90] });
  }
  for (const x of [-3.306, 3.306]) {
    box(NA, x, 3.99, -1.459, 0.98, 0.075, 0.66);
    roundedBox(IV, x, H - 0.18, -1.459, 0.90, 0.36, 0.585, 0.035, soft);
    box(NA, x, 4.12, -1.160, 0.72, 0.22, 0.012);
    for (const y of [4.05, 4.12, 4.19]) box(IV, x, y, -1.145, 0.74, 0.028, 0.028);
  }

  // Three recognisable shutters: one partially raised over a reception window,
  // one over the sorting shelves, and one closed for the outgoing loading bay.
  const bays = [-2.65, 0, 2.65];
  for (const [i, x] of bays.entries()) {
    box(NA, x, 1.445, front + 0.04, 1.87, 1.96, 0.11);
    box(TE, x, 1.445, front + 0.10, 1.65, 1.78, 0.045);
    if (i < 2) {
      const p = decal(RM, x, 1.19, front + 0.126, 1.61, 1.27, '+z');
      const v0 = i === 0 ? 0.5 : 0;
      p.uvs = [0, v0 + 0.5, 1, v0 + 0.5, 1, v0, 0, v0];
      if (i === 0) box(IV, x, 1.18, front + 0.144, 0.045, 1.30, 0.04);
      box(TE, x, 2.075, front + 0.15, 1.67, 0.53, 0.05);
      for (const y of [1.86, 2.00, 2.14, 2.28]) box(IV, x, y, front + 0.18, 1.63, 0.017, 0.018);
    } else {
      for (let y = 0.65; y < 2.35; y += 0.20) box(IV, x, y, front + 0.133, 1.63, 0.019, 0.018);
      box(NA, x, 0.62, front + 0.142, 1.64, 0.085, 0.035);
      box(M['Brass hardware'], x, 1.14, front + 0.17, 0.27, 0.035, 0.035);
    }
    for (const s of [-1, 1]) box(IV, x + s * 0.89, 1.445, front + 0.14, 0.08, 1.97, 0.09);
    box(IV, x, 0.50, front + 0.15, 1.88, 0.09, 0.17);
    roundedBox(IV, x, 2.415, front + 0.16, 1.91, 0.16, 0.19, 0.025, soft);
    label(SI, x, 2.71, front + 0.08, 1.13, 0.265, [i * 128, 104, 128, 40]);
    box(CO, x, 0.21, 3.705, 1.84, 0.42, 0.905);
    box(IV, x, 0.445, 3.705, 1.87, 0.05, 0.945);
    box(NA, x, 0.375, 4.160, 1.83, 0.08, 0.035);
    for (const sx of [-0.71, 0.71]) box(CH, x + sx, 0.26, 4.175, 0.11, 0.29, 0.005);
  }

  // Thin loading canopy with visible brackets, and a large original Korean sign.
  roundedBox(MI, 0, 2.565, 3.62, 8.40, 0.10, 0.76, 0.035, soft);
  box(NA, 0, 2.535, 3.991, 8.36, 0.08, 0.035);
  for (const x of [-4.02, -1.35, 1.34, 4.02]) {
    const brace = box(IV, x, 2.395, 3.45, 0.045, 0.045, 0.43);
    transform(brace, { rotX: -38, about: [x, 2.395, 3.45] });
  }
  roundedBox(NA, 0.20, 3.105, front + 0.095, 6.40, 0.64, 0.16, 0.055, soft);
  label(SI, 0.20, 3.105, front + 0.177, 6.27, 0.535, [0, 0, 512, 96]);

  // Public entrance panel's outer face is exactly the supplied x/z entrance.
  const ex = row.entrance.x, ez = row.entrance.z;
  box(PL, ex, 1.20, (front + ez) / 2, 1.00, 2.06, ez - front);
  box(NA, ex, 1.19, ez - 0.03, 0.83, 2.06, 0.06);
  box(TE, ex, 0.39, ez + 0.01, 0.72, 0.41, 0.025);
  decal(GL, ex, 1.35, ez + 0.0015, 0.67, 1.40, '+z');
  for (const sx of [-1, 1]) box(IV, ex + sx * 0.445, 1.20, ez + 0.025, 0.07, 2.09, 0.075);
  box(IV, ex, 2.25, ez + 0.025, 0.96, 0.09, 0.075);
  box(IV, ex, 0.65, ez + 0.025, 0.76, 0.055, 0.04);
  box(IV, ex, 1.72, ez + 0.025, 0.76, 0.035, 0.04);
  cylinder(M['Brass hardware'], ex + 0.25, 1.12, ez + 0.085, 0.018, 0.32, { seg: 8, res: 10 });
  for (const y of [0.99, 1.25]) box(M['Brass hardware'], ex + 0.25, y, ez + 0.05, 0.025, 0.025, 0.085);
  label(SI, ex - 0.02, 1.54, ez + 0.003, 0.39, 0.145, [0, 152, 128, 40]);
  label(SI, ex, 2.39, ez + 0.006, 0.48, 0.15, [384, 104, 128, 40]);
  box(CO, ex, 0.05, 3.76, 1.04, 0.10, 0.79);
  box(IV, ex, 0.135, 3.59, 0.98, 0.07, 0.40);
  box(NA, ex, 0.176, 3.62, 0.62, 0.012, 0.25);
  box(NA, -4.257, 2.24, 3.36, 0.13, 0.24, 0.19);
  box(M['Warm lamp'], -4.257, 2.24, 3.46, 0.09, 0.17, 0.025);

  // Framed side and rear windows, each with opaque glass and a real sill.
  function window(facing, x, y, z, w, h) {
    const axisX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
    box(NA, x, y, z, axisX ? 0.055 : w + 0.16, h + 0.16, axisX ? w + 0.16 : 0.055);
    decal(GL, x + (axisX ? sign * 0.032 : 0), y, z + (axisX ? 0 : sign * 0.032), w, h, facing);
    for (const s of [-1, 1]) {
      box(IV, x + (axisX ? sign * 0.045 : s * (w / 2 + 0.035)), y,
        z + (axisX ? s * (w / 2 + 0.035) : sign * 0.045), axisX ? 0.045 : 0.07, h + 0.17, axisX ? 0.07 : 0.045);
      box(IV, x + (axisX ? sign * 0.045 : 0), y + s * (h / 2 + 0.035), z + (axisX ? 0 : sign * 0.045),
        axisX ? 0.045 : w + 0.14, 0.07, axisX ? w + 0.14 : 0.045);
    }
    box(IV, x + (axisX ? sign * 0.045 : 0), y, z + (axisX ? 0 : sign * 0.045), axisX ? 0.045 : 0.045, h, axisX ? 0.045 : 0.045);
    box(IV, x + (axisX ? sign * 0.045 : 0), y - h / 2 - 0.11, z + (axisX ? 0 : sign * 0.045),
      axisX ? 0.075 : w + 0.26, 0.09, axisX ? w + 0.26 : 0.13);
  }
  for (const z of [1.30, -1.45]) window('+x', 4.347, 2.02, z, 1.65, 1.02);
  for (const z of [0.9, -1.8]) window('-x', -4.347, 2.23, z, 1.35, 0.78);
  window('-z', -0.1, 2.56, back - 0.025, 2.48, 0.66);
  box(NA, 2.64, 1.17, back - 0.025, 1.02, 1.98, 0.06);
  box(TE, 2.64, 1.16, back - 0.064, 0.89, 1.83, 0.035);
  decal(GL, 2.64, 1.57, back - 0.084, 0.65, 0.63, '-z');
  box(M['Brass hardware'], 2.93, 1.07, back - 0.10, 0.04, 0.25, 0.04);
  box(CO, 2.64, 0.09, back - 0.17, 1.17, 0.18, 0.37);

  // Gutters are connected to vertical downpipes and ground-level shoes.
  for (const x of [-4.19, 4.19]) {
    cylinder(NA, x, 1.83, front + 0.08, 0.038, 3.30, { seg: 8, res: 10 });
    box(NA, x, 3.485, front + 0.12, 0.075, 0.10, 0.33);
    cylinder(NA, x, 0.19, front + 0.15, 0.043, 0.19, { axis: 'z', seg: 8, res: 10 });
    for (const y of [0.80, 2.82]) box(IV, x, y, front + 0.065, 0.11, 0.055, 0.09);
  }

  // Rear outdoor AC on two brackets, with the shared atlas's fan face.
  box(NA, -2.35, 1.13, back - 0.16, 0.82, 0.075, 0.33);
  roundedBox(IV, -2.35, 1.46, back - 0.17, 0.92, 0.61, 0.34, 0.035, soft);
  label(SI, -2.48, 1.47, back - 0.343, 0.46, 0.46, [165, 205, 48, 48], '-z');
  for (const x of [-2.66, -2.04]) box(NA, x, 1.03, back - 0.12, 0.045, 0.24, 0.25);
  for (let y = 1.31; y < 1.69; y += 0.07) box(NA, -2.03, y, back - 0.349, 0.15, 0.018, 0.012);
  box(IV, -1.79, 1.01, back - 0.06, 0.045, 0.94, 0.08);

  function parcel(x, bottom, z, w, h, d, peach = false) {
    box(M[peach ? 'Peach cardboard' : 'Kraft cardboard'], x, bottom + h / 2, z, w, h, d);
    box(M['Paper tape'], x, bottom + h + 0.002, z, 0.055, 0.004, d + 0.003);
    box(M['Paper tape'], x, bottom + h / 2, z + d / 2 + 0.002, 0.055, h, 0.004);
    label(SI, x - w * 0.19, bottom + h * 0.58, z + d / 2 + 0.005,
      Math.min(0.19, w * 0.43), Math.min(0.10, h * 0.40), [0, 204, 94, 48]);
  }
  parcel(-2.98, 0.47, 3.78, 0.49, 0.40, 0.43);
  parcel(-2.99, 0.87, 3.80, 0.42, 0.31, 0.35, true);
  parcel(-2.36, 0.47, 3.69, 0.42, 0.32, 0.42);
  parcel(0.32, 0.47, 3.72, 0.52, 0.38, 0.44, true);

  // A hand trolley in the gap between platforms; wheels touch the ground.
  const tx = -1.33, tz = 3.70;
  for (const x of [tx - 0.18, tx + 0.18]) {
    cylinder(CH, x, 0.105, tz + 0.10, 0.105, 0.065, { axis: 'x', seg: 10, res: 10 });
    box(TE, x, 0.57, tz - 0.05, 0.035, 0.93, 0.035);
  }
  box(TE, tx, 1.035, tz - 0.05, 0.395, 0.04, 0.035);
  box(NA, tx, 0.145, tz + 0.10, 0.45, 0.035, 0.38);
  box(TE, tx, 0.48, tz - 0.05, 0.38, 0.035, 0.035);
  parcel(tx, 0.1625, tz + 0.10, 0.36, 0.33, 0.32);

  // Compact waiting bench, away from the public door and loading bay openings.
  for (const x of [1.02, 1.61]) for (const z of [3.48, 3.82]) box(NA, x, 0.225, z, 0.05, 0.45, 0.05);
  for (const z of [3.47, 3.61, 3.75, 3.87]) box(M['Oak bench'], 1.315, 0.47, z, 0.81, 0.055, 0.10);
  for (const x of [1.02, 1.61]) box(NA, x, 0.63, 3.47, 0.04, 0.43, 0.04);
  for (const y of [0.64, 0.78]) box(M['Oak bench'], 1.315, y, 3.47, 0.81, 0.10, 0.055);

  function plant(x, z) {
    cylinder(M.Terracotta, x, 0.14, z, 0.17, 0.28, { seg: 10, res: 10 });
    cylinder(M.Terracotta, x, 0.27, z, 0.19, 0.07, { seg: 10, res: 10 });
    cylinder(CH, x, 0.306, z, 0.16, 0.01, { seg: 8, res: 10 });
    for (const [dx, dy, dz, a] of [[0, 0.44, 0, -10], [0.085, 0.40, 0.02, -35], [-0.08, 0.43, -0.03, 30]]) {
      const leaf = box(M['Sage foliage'], x + dx, dy, z + dz, 0.11, 0.29, 0.09);
      transform(leaf, { rotZ: a, about: [x + dx, dy, z + dz] });
    }
  }
  plant(-4.18, 3.86);
  for (const [x, mat] of [[-0.78, TE], [-0.20, MI]]) {
    roundedBox(mat, x, 0.355, back - 0.18, 0.46, 0.71, 0.35, 0.035, soft);
    box(NA, x, 0.73, back - 0.18, 0.49, 0.065, 0.37);
    label(SI, x, 0.40, back - 0.358, 0.35, 0.12, [384, 152, 128, 40], '-z');
  }

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.40 } };
}
