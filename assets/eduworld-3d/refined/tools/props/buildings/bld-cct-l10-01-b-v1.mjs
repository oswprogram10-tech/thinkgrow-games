// 도예공방 · B: keep the broad one-storey workshop and shallow blue-grey roof,
// but turn the right-hand structural notch into a proper recessed studio entry.
// The long street face is now a warm, glazed pottery gallery with a small working yard.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => (v * k) / 255), 1];
const css = (c) => `rgb(${c.join(',')})`;
const hex = (c) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));

// Six shared textures keep the town-friendly file small: wall, roof, timber, glass,
// one sign/notice sheet, and one opaque illustration of the pottery studio.
const M = {
  wall: 0, roof: 1, wood: 2, glass: 3, sign: 4, display: 5,
  ivory: 6, teal: 7, clay: 8, dark: 9, metal: 10, sage: 11, mint: 12,
  butter: 13, soil: 14, navy: 15, stone: 16, terracotta: 17,
};
const soft = { seg: 1, res: 0.32 };

function crop(mat, x, y, z, w, h, facing, u0, v0, u1, v1) {
  const p = decal(mat, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u0 + p.uvs[i] * (u1 - u0);
    p.uvs[i + 1] = v0 + p.uvs[i + 1] * (v1 - v0);
  }
  return p;
}

function pot(mat, x, y, z, r = 0.13, h = 0.28) {
  cylinder(mat, x, y + h / 2, z, r, h, { seg: 8, bevel: 0.018, res: 0.14 });
  cylinder(M.soil, x, y + h + 0.008, z, r * 0.72, 0.018, { seg: 8, res: 0.1 });
  cylinder(M.ivory, x, y + h + 0.024, z, r * 0.82, 0.025, { seg: 8, res: 0.1 });
}

function leaf(mat, x, y, z, scale, rz = 0) {
  // The flat folded leaf silhouette is deliberately a cheap box: there are many of them,
  // and the soft material colour is more readable at town distance than a dense bevel.
  const p = box(mat, 0, 0, 0, 0.12 * scale, 0.32 * scale, 0.055 * scale);
  transform(p, { rotZ: rz, about: [0, 0, 0], move: [x, y, z] });
}

function plant(x, z, scale = 1) {
  const h = 0.28 * scale;
  pot(M.clay, x, 0.18, z, 0.17 * scale, h);
  for (let i = 0; i < 6; i++) leaf(i % 2 ? M.sage : M.mint, x + (i % 3 - 1) * 0.035 * scale, 0.48 * scale + 0.28, z, scale * (0.72 + (i % 2) * 0.12), -28 + i * 21);
}

function frontWindow(x, y, z, w, h, art = 0) {
  box(M.dark, x, y, z, w + 0.13, h + 0.14, 0.07);
  crop(M.display, x, y, z + 0.045, w, h, '+z', art * 0.5, 0, art * 0.5 + 0.5, 1);
  for (const sx of [-1, 1]) box(M.ivory, x + sx * (w / 2 + 0.035), y, z + 0.075, 0.07, h + 0.18, 0.075);
  for (const sy of [-1, 1]) box(M.ivory, x, y + sy * (h / 2 + 0.035), z + 0.075, w + 0.14, 0.07, 0.075);
  box(M.teal, x, y, z + 0.085, 0.045, h, 0.045);
  roundedBox(M.wood, x, y - h / 2 - 0.10, z + 0.10, w + 0.24, 0.12, 0.24, 0.025, soft);
}

function sideWindow(face, x, y, z, w, h, art = 0) {
  const sign = face === '+x' ? 1 : -1;
  box(M.dark, x, y, z, 0.07, h + 0.14, w + 0.14);
  crop(M.display, x + sign * 0.045, y, z, w, h, face, art * 0.5, 0, art * 0.5 + 0.5, 1);
  for (const sz of [-1, 1]) box(M.ivory, x + sign * 0.075, y, z + sz * (w / 2 + 0.035), 0.075, h + 0.18, 0.07);
  for (const sy of [-1, 1]) box(M.ivory, x + sign * 0.075, y + sy * (h / 2 + 0.035), z, 0.075, 0.07, w + 0.14);
  box(M.teal, x + sign * 0.085, y, z, 0.045, h, 0.045);
  box(M.stone, x + sign * 0.02, y - h / 2 - 0.10, z, 0.12, 0.12, w + 0.24);
}

function studioArt() {
  const ink = css(P.navy), oak = css(P.sand), clay = css(P.clay), teal = css(P.teal);
  const ivory = css(P.ivory), sage = css(P.sage), peach = css(P.peach), sky = css(P.sky);
  const vase = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12-36h24v11c16 9 16 30 6 36h-28c-10-6-10-27 6-36Z" fill="${fill}"/><ellipse cy="-36" rx="12" ry="4" fill="${ivory}"/><ellipse cy="-35" rx="8" ry="2" fill="${ink}"/><path d="M-12-7q12 7 24 0" fill="none" stroke="${ivory}" stroke-width="2" opacity=".7"/></g>`;
  let pots = '';
  [28, 67, 107, 150, 193, 232].forEach((x, i) => { pots += vase(x, 126, 0.65 + (i % 2) * 0.12, [clay, teal, ivory, peach, sage, clay][i]); pots += vase(x + 3, 208, 0.57 + (i % 3) * 0.1, [sage, ivory, clay, teal, peach, ivory][i]); });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${ink}"/><rect x="7" y="7" width="242" height="242" fill="${sky}"/><path d="M7 70h242v179H7z" fill="${oak}"/><rect x="12" y="68" width="232" height="175" fill="${ink}"/><path d="M13 72h230v26H13z" fill="${teal}" opacity=".7"/><path d="M15 98h226v142H15z" fill="#536875"/>${pots}<path d="M14 139h228M14 218h228" stroke="${oak}" stroke-width="8"/><path d="M13 69h230" stroke="${ivory}" stroke-width="5" opacity=".8"/><path d="M18 10h28L10 160V89m106-79h14L83 241H65z" fill="#fff" opacity=".14"/><path d="M16 13q17 12 17 63v165H16zm224 0q-17 12-17 63v165h17z" fill="${ivory}" opacity=".35"/></svg>`, 160, 160);
}

function signArt() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${C.teal}"/><rect x="5" y="5" width="502" height="118" rx="12" fill="${C.teal}" stroke="${C.ivory}" stroke-width="4"/><path d="M26 68q9-34 35-42 27 8 36 42-9 25-36 25Q35 93 26 68Z" fill="${C.ivory}"/><path d="M61 26v64M43 45q18-9 36 0" fill="none" stroke="${C.clay}" stroke-width="5"/><text x="310" y="75" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="62" fill="${C.ivory}">도예공방</text><text x="315" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${C.butter}">흙 · 불 · 손으로 빚는 하루</text><rect y="128" width="170" height="128" fill="${C.ivory}"/><text x="85" y="176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="${C.teal}">영업중</text><text x="85" y="224" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${C.clay}">공방</text><rect x="170" y="128" width="171" height="128" fill="${C.navy}"/><text x="255" y="177" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${C.ivory}">원데이 클래스</text><text x="255" y="221" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" fill="${C.butter}">예약 환영</text><rect x="341" y="128" width="171" height="128" fill="${C.clay}"/><text x="427" y="173" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${C.ivory}">12-3</text><text x="427" y="218" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${C.cream}">도자기 수업</text></svg>`, 256, 128);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const ex = row.entrance.x, ez = row.entrance.z;
  const zBack = -D / 2 + 0.10, zFront = D / 2 - 0.38;
  const wallBottom = 0.32, wallTop = 3.58, bodyW = W - 0.25;
  const bayW = 1.50, bayBack = ez - 0.08;
  const leftW = ex - bayW / 2 - (-W / 2 + 0.125);
  const rightW = W / 2 - 0.125 - (ex + bayW / 2);

  // Foundation, plinth and the split wall plan: the gap is a real recessed entry,
  // so the catalog door remains at x=3.9248, z=1.93954 rather than being pasted on.
  box(M.stone, 0, 0.075, 0, W, 0.15, D);
  box(M.terracotta, 0, 0.235, -0.01, W - 0.05, 0.17, D - 0.10);
  box(M.wall, -W / 2 + 0.125 + leftW / 2, (wallBottom + wallTop) / 2, (zBack + zFront) / 2, leftW, wallTop - wallBottom, zFront - zBack, { uv: 2.2, res: 0.9 });
  box(M.wall, W / 2 - 0.125 - rightW / 2, (wallBottom + wallTop) / 2, (zBack + zFront) / 2, rightW, wallTop - wallBottom, zFront - zBack, { uv: 2.2, res: 0.9 });
  box(M.wall, ex, (wallBottom + wallTop) / 2, (zBack + bayBack) / 2, bayW, wallTop - wallBottom, bayBack - zBack, { uv: 2.2, res: 0.9 });
  // Return walls make the recess read as a structural extension under the old roof.
  box(M.wall, ex - bayW / 2, (wallBottom + wallTop) / 2, (bayBack + zFront) / 2, 0.16, wallTop - wallBottom, zFront - bayBack);
  box(M.wall, ex + bayW / 2, (wallBottom + wallTop) / 2, (bayBack + zFront) / 2, 0.16, wallTop - wallBottom, zFront - bayBack);
  box(M.ivory, 0, 0.34, (zBack + zFront) / 2, bodyW + 0.02, 0.20, zFront - zBack + 0.03);

  // The original workshop has a shallow barrel vault: the arc crosses the short
  // side while the roof runs continuously along the long axis. Narrow tangent
  // slabs keep the curve smooth without spending a dense mesh on it.
  const roofZ = -0.05, roofHalf = (D - 0.20) / 2, roofRise = 0.78, eaveY = 3.54;
  const radius = (roofHalf * roofHalf + roofRise * roofRise) / (2 * roofRise);
  const roofY = (z) => eaveY + roofRise - radius + Math.sqrt(Math.max(0, radius * radius - z * z));
  const roofSlices = 24, sliceD = (roofHalf * 2) / roofSlices, roofSlab = 0.10;
  for (let i = 0; i < roofSlices; i++) {
    const z0 = -roofHalf + i * sliceD, z1 = z0 + sliceD, z = (z0 + z1) / 2;
    const root = Math.sqrt(radius * radius - z * z), angle = Math.atan2(z, root);
    const arcWidth = Math.hypot(sliceD, roofY(z1) - roofY(z0)) + 0.014;
    const panel = box(M.roof, 0, 0, 0, W - 0.018, roofSlab, arcWidth, { uv: 2.0 });
    transform(panel, {
      rotX: angle * 180 / Math.PI,
      move: [0, roofY(z) - Math.cos(angle) * roofSlab / 2,
        roofZ + z - Math.sin(angle) * roofSlab / 2],
    });
  }
  // Plain end-wall faces rise into the curved roof. A small fan mesh gives the
  // arched profile with far fewer vertices than a stack of separate wall boxes.
  const archLimitY = wallTop + 0.065;
  const archRoot = archLimitY - (eaveY + roofRise - radius);
  const archLimit = Math.sqrt(radius * radius - archRoot * archRoot), archSteps = 24;
  const archLine = [{ z: -archLimit, y: wallTop }];
  for (let i = 1; i < archSteps; i++) {
    const z = -archLimit + (2 * archLimit * i) / archSteps;
    archLine.push({ z, y: roofY(z) - 0.065 });
  }
  archLine.push({ z: archLimit, y: wallTop });
  for (const end of [-1, 1]) for (const face of [-1, 1]) {
    const centerX = end * (W / 2 - 0.08), x = centerX + face * 0.08;
    const positions = [x, (wallTop + roofY(0) - 0.065) / 2, roofZ];
    const uvs = [0.5, 0.5], normals = [face, 0, 0], indices = [];
    for (const p of archLine) {
      positions.push(x, p.y, roofZ + p.z);
      uvs.push((p.z + roofHalf) / 2, (p.y - wallTop) / 2);
    }
    for (let i = 0; i < archLine.length - 1; i++) {
      indices.push(0, face > 0 ? i + 1 : i + 2, face > 0 ? i + 2 : i + 1);
    }
    for (let i = 0; i < archLine.length; i++) normals.push(face, 0, 0);
    allParts().push({ material: M.wall, positions, normals, uvs, indices,
      box: { min: [centerX - 0.08, wallTop, roofZ - archLimit],
        max: [centerX + 0.08, roofY(0) - 0.065, roofZ + archLimit] } });
  }
  // Continuous dark eave fascia and a fine ivory edge trim follow both eaves.
  for (const z of [roofZ - roofHalf, roofZ + roofHalf]) {
    box(M.navy, 0, eaveY - 0.025, z, W - 0.10, 0.12, 0.10);
    box(M.ivory, 0, eaveY - 0.115, z, W - 0.18, 0.05, 0.08);
  }
  box(M.terracotta, -2.25, 4.53, -0.46, 0.29, 0.46, 0.31);
  box(M.ivory, -2.25, H - 0.025, -0.46, 0.40, 0.05, 0.40);
  box(M.dark, -2.25, H - 0.05, -0.46, 0.25, 0.025, 0.25);
  // Keep this cap exactly at the catalog height.
  for (const [x, z] of [[1.20, -0.55], [2.05, -0.55]]) {
    const roofSurface = roofY(z - roofZ);
    cylinder(M.metal, x, roofSurface + 0.10, z, 0.10, 0.18, { seg: 8, res: 0.08 });
    box(M.ivory, x, roofSurface + 0.205, z, 0.26, 0.035, 0.26);
  }

  // Two large display bays on the long street facade, with a narrow pier between them.
  frontWindow(-2.65, 1.67, zFront + 0.012, 2.72, 1.68, 0);
  frontWindow(0.20, 1.67, zFront + 0.012, 2.16, 1.68, 1);
  box(M.ivory, -1.22, 2.54, zFront + 0.095, 0.16, 0.18, 0.12);
  box(M.ivory, 1.38, 2.54, zFront + 0.095, 0.16, 0.18, 0.12);

  // Deep striped hood, safely inside the original front edge, shelters both gallery windows.
  const aw = 5.72, az = zFront + 0.22;
  box(M.navy, -1.25, 2.83, az, aw, 0.13, 0.28);
  for (let i = 0; i < 12; i++) {
    const x = -1.25 - aw / 2 + (i + 0.5) * aw / 12;
    box(i % 2 ? M.ivory : M.sage, x, 2.73, az + 0.12, aw / 12 - 0.012, 0.15, 0.045);
  }
  box(M.teal, -1.25, 2.64, zFront + 0.31, aw, 0.12, 0.10);

  // Prominent Korean sign in the original upper-front position.
  for (const x of [-2.12, 1.12]) box(M.wood, x, 3.10, zFront + 0.26, 0.07, 0.46, 0.16);
  box(M.teal, -0.50, 3.23, zFront + 0.30, 4.45, 0.60, 0.13);
  crop(M.sign, -0.50, 3.23, zFront + 0.372, 4.28, 0.52, '+z', 0, 0, 1, 0.5);

  // Recessed glazed door, with a lit transom, push bar, address plate and two grounded steps.
  const doorZ = ez + 0.035;
  box(M.dark, ex, 1.38, doorZ, 1.05, 2.18, 0.08);
  roundedBox(M.teal, ex, 1.38, doorZ + 0.045, 0.91, 2.06, 0.075, 0.025, soft);
  crop(M.glass, ex, 1.62, doorZ + 0.087, 0.67, 1.42, '+z', 0, 0, 1, 1);
  box(M.ivory, ex - 0.46, 1.38, doorZ + 0.09, 0.07, 2.16, 0.06);
  box(M.ivory, ex + 0.46, 1.38, doorZ + 0.09, 0.07, 2.16, 0.06);
  box(M.ivory, ex, 2.45, doorZ + 0.09, 1.00, 0.07, 0.06);
  box(M.metal, ex + 0.27, 1.25, doorZ + 0.115, 0.035, 0.30, 0.035);
  box(M.metal, ex, 1.02, doorZ + 0.12, 0.57, 0.035, 0.035);
  crop(M.sign, ex - 0.26, 1.83, doorZ + 0.125, 0.40, 0.20, '+z', 0, 0.5, 0.33, 0.72);
  box(M.stone, ex, 0.18, ez + 0.20, 1.22, 0.22, 0.36);
  box(M.ivory, ex, 0.315, ez + 0.34, 1.35, 0.07, 0.22);
  box(M.metal, ex - 0.76, 2.00, doorZ + 0.11, 0.42, 0.24, 0.05);
  crop(M.sign, ex - 0.76, 2.00, doorZ + 0.14, 0.35, 0.17, '+z', 0.67, 0.5, 1, 0.72);
  box(M.dark, ex + 0.78, 2.02, doorZ + 0.10, 0.20, 0.25, 0.06);
  box(M.butter, ex + 0.78, 2.01, doorZ + 0.14, 0.13, 0.16, 0.035);

  // Small pottery pieces sit on the deep gallery sills, making the opaque windows readable as a shop.
  for (const [x, r, h, mat] of [[-3.55, 0.12, 0.24, M.clay], [-3.10, 0.14, 0.18, M.teal], [-2.62, 0.10, 0.30, M.ivory], [-2.12, 0.13, 0.22, M.peach], [-1.55, 0.12, 0.28, M.sage], [-0.55, 0.14, 0.20, M.clay], [0.02, 0.10, 0.29, M.teal], [0.56, 0.13, 0.19, M.butter], [1.08, 0.11, 0.26, M.ivory]]) pot(mat, x, 0.79, zFront + 0.14, r, h);

  // Right-side service windows and rear clerestory preserve the quiet workshop sides.
  sideWindow('+x', W / 2 - 0.15, 2.14, -0.68, 1.08, 1.12, 1);
  sideWindow('-x', -W / 2 + 0.15, 2.12, -0.95, 1.18, 1.18, 0);
  sideWindow('+x', W / 2 - 0.15, 2.14, -2.08, 0.86, 0.72, 0);
  // Put the opaque pane just outside the rear frame so the reverse camera sees the glass,
  // rather than the dark backing box in front of it.
  crop(M.glass, -1.75, 2.33, -D / 2 + 0.015, 1.55, 0.54, '-z', 0, 0, 1, 1);
  box(M.dark, -1.75, 2.33, -D / 2 + 0.06, 1.70, 0.68, 0.05);
  for (const x of [-2.55, -1.75, -0.95]) box(M.ivory, x, 2.33, -D / 2 + 0.065, 0.055, 0.68, 0.06);

  // Slim drainpipes follow the eaves and turn into short grounded outlets.
  for (const [x, z] of [[-W / 2 + 0.16, zBack + 0.10], [W / 2 - 0.16, zBack + 0.10], [W / 2 - 0.16, zFront - 0.08]]) {
    cylinder(M.teal, x, 1.91, z, 0.038, 3.20, { seg: 8, res: 0.18 });
    for (const y of [0.55, 1.55, 2.62, 3.25]) box(M.metal, x, y, z, 0.13, 0.04, 0.10);
    cylinder(M.teal, x, 0.28, z + 0.08, 0.04, 0.20, { axis: 'z', seg: 8, res: 0.1 });
  }

  // Condenser, pipework and a little reclaim bin make the altered right wall useful.
  const ax = W / 2 - 0.56, azc = -1.62;
  box(M.steel ?? M.metal, ax, 1.05, azc, 0.30, 0.62, 0.86);
  box(M.ivory, ax + 0.16, 1.05, azc, 0.045, 0.50, 0.76);
  cylinder(M.navy, ax + 0.19, 1.05, azc, 0.20, 0.04, { axis: 'x', seg: 10, res: 0.1 });
  cylinder(M.metal, ax + 0.22, 1.05, azc, 0.055, 0.05, { axis: 'x', seg: 8, res: 0.1 });
  for (let i = -2; i <= 2; i++) box(M.metal, ax + 0.24, 1.05, azc + i * 0.065, 0.025, 0.40, 0.014);
  box(M.metal, ax, 0.70, azc, 0.42, 0.045, 0.92);
  roundedBox(M.sage, -2.90, 0.57, -2.30, 0.56, 0.70, 0.52, 0.04, soft);
  box(M.ivory, -2.90, 0.94, -2.30, 0.61, 0.06, 0.57);
  crop(M.sign, -2.90, 0.57, -2.585, 0.33, 0.28, '-z', 0.33, 0.5, 0.67, 0.72);

  // Street life: a low bench, two leafy pots and a compact A-frame class board.
  const benchX = -2.85, benchZ = zFront + 0.12;
  for (const x of [benchX - 0.48, benchX + 0.48]) {
    box(M.navy, x, 0.30, benchZ, 0.07, 0.56, 0.09);
    box(M.navy, x, 0.58, benchZ - 0.14, 0.06, 0.54, 0.07);
  }
  for (const z of [benchZ - 0.13, benchZ, benchZ + 0.13]) roundedBox(M.wood, benchX, 0.56, z, 1.06, 0.075, 0.10, 0.018, soft);
  roundedBox(M.wood, benchX, 0.80, benchZ - 0.15, 1.06, 0.12, 0.06, 0.018, soft);
  plant(-4.10, zFront + 0.14, 0.95);
  plant(2.45, zFront + 0.15, 0.82);
  const bx = 1.92, bz = zFront + 0.13;
  for (const x of [bx - 0.22, bx + 0.22]) {
    const leg = box(M.wood, x, 0.46, bz, 0.045, 0.80, 0.055);
    transform(leg, { rotX: x < bx ? -8 : 8, about: [x, 0.46, bz] });
  }
  box(M.wood, bx, 0.62, bz + 0.035, 0.54, 0.50, 0.06);
  crop(M.sign, bx, 0.63, bz + 0.07, 0.46, 0.40, '+z', 0.67, 0.72, 1, 1);
  for (const [x, mat] of [[3.08, M.sage], [3.48, M.mint]]) {
    roundedBox(mat, x, 0.30, zFront + 0.12, 0.31, 0.55, 0.35, 0.035, soft);
    roundedBox(M.ivory, x, 0.60, zFront + 0.12, 0.34, 0.07, 0.38, 0.025, soft);
    box(M.navy, x, 0.40, zFront + 0.31, 0.16, 0.10, 0.025);
  }

  const materials = [
    { name: 'Warm cream plaster', texture: 0 }, { name: 'Blue grey roof tile', texture: 1 },
    { name: 'Oak gallery timber', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Korean pottery sign and notices', texture: 4 }, { name: 'Opaque pottery display', texture: 5 },
    ...[['Ivory trim', P.ivory], ['Studio teal', P.teal], ['Hand thrown clay', P.clay], ['Dark recess', P.charcoal],
      ['Brushed metal', P.steel], ['Sage planters', P.sage], ['Mint leaves', P.mint], ['Warm lamp', P.butter],
      ['Potting soil', WOODS.walnut.base], ['Navy ironwork', P.navy], ['Stone steps', P.sand], ['Terracotta base', P.terracotta ?? P.clay]]
      .map(([name, color]) => ({ name, color: rgb(color) })),
  ];
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 210 }),
    await roofTexture(P.navy, { size: 256, rows: 7, seed: 210 }),
    await woodTexture('oak', { size: 128, seed: 210, marks: false }),
    await glassTexture({ tint: P.sky, size: 128, seed: 210 }),
    await signArt(), await studioArt(),
  ];
  return { materials, textures, bake: { rays: 48, far: 0.9, strength: 0.46 } };
}
