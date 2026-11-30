// 나무결 가구점: retain the original two-storey block, wraparound canopy,
// offset gabled rooftop room, three upper front windows, and outside chair.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, woodTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const oak = hex(WOODS.oak.base), walnut = hex(WOODS.walnut.base);
const color = c => [...c.map(v => v / 255), 1];
const tint = (a, b) => [...a.map((v, i) => v / b[i]), 1];
const M = { wall: 0, wood: 1, roof: 2, glass: 3, sign: 4, shop: 5, trim: 6,
  clay: 7, teal: 8, metal: 9, dark: 10, stone: 11, brass: 12, leaf: 13, mint: 14, ivory: 15, peach: 16 };

function crop(part, x, y, w, h, tw, th) {
  part.uvs = [x / tw, (y + h) / th, (x + w) / tw, (y + h) / th, (x + w) / tw, y / th, x / tw, y / th];
  return part;
}
function label(cx, cy, cz, w, h, area, facing = '+z') {
  return crop(decal(M.sign, cx, cy, cz, w, h, facing), ...area, 512, 256);
}
function face(part, center, facing) {
  return transform(part, { rotY: { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing], move: center });
}
function windowAt(center, w, h, facing = '+z', scene = null) {
  // Rear and west walls already sit close to the catalog bounds: use shallow reveals.
  const relief = facing === '-z' || facing === '-x' ? 0.40 : 1;
  const b = (m, u, v, n, bw, bh, bd) => face(box(m, u, v, n * relief, bw, bh, bd * relief), center, facing);
  b(M.dark, 0, 0, 0, w + 0.12, h + 0.12, 0.035);
  const pane = face(decal(scene === null ? M.glass : M.shop, 0, 0, 0.022 * relief, w, h, '+z'), center, facing);
  if (scene !== null) crop(pane, 1, scene * 128 + 1, 254, 126, 256, 256);
  for (const s of [-1, 1]) {
    b(M.trim, s * (w / 2 + 0.025), 0, 0.058, 0.075, h + 0.16, 0.10);
    b(M.trim, 0, s * (h / 2 + 0.025), 0.058, w + 0.16, 0.075, 0.10);
  }
  const mullion = scene === null ? 0 : scene === 0 ? w * 0.27 : -w * 0.30;
  b(M.wood, mullion, 0, 0.078, 0.047, h, 0.055);
  if (scene === null) b(M.trim, 0, -h * 0.13, 0.080, w, 0.035, 0.05);
  b(M.trim, 0, -h / 2 - 0.105, 0.085, w + 0.26, 0.075, 0.25);
  b(M.stone, 0, h / 2 + 0.105, -0.015, w + 0.22, 0.055, 0.09);
}
function pot(x, z, size = 1) {
  cylinder(M.clay, x, 0.14 * size, z, 0.18 * size, 0.28 * size, { seg: 8, res: 1 });
  cylinder(M.trim, x, 0.275 * size, z, 0.195 * size, 0.055 * size, { seg: 8, res: 1 });
  cylinder(M.dark, x, 0.306 * size, z, 0.16 * size, 0.012 * size, { seg: 8, res: 1 });
  for (const [dx, dz, height] of [[0, 0, 0.54], [-0.085, 0.02, 0.43], [0.075, -0.035, 0.46]]) {
    box(M.wood, x + dx * size, (0.30 + height / 2) * size, z + dz * size, 0.025 * size, height * size, 0.025 * size);
    const leaf = roundedBox(M.leaf, x + dx * size, (0.33 + height) * size, z + dz * size, 0.23 * size, 0.26 * size, 0.15 * size, 0.065 * size, { seg: 1, res: 3 });
    transform(leaf, { rotZ: dx * 190, about: [x + dx * size, (0.33 + height) * size, z + dz * size] });
  }
}
function outsideChair(x, z) {
  for (const dx of [-0.32, 0.32]) for (const dz of [-0.21, 0.21]) box(M.wood, x + dx, 0.20, z + dz, 0.07, 0.40, 0.07);
  roundedBox(M.wood, x, 0.44, z, 0.86, 0.13, 0.63, 0.04, { seg: 1, res: 3 });
  roundedBox(M.mint, x, 0.53, z + 0.03, 0.66, 0.08, 0.48, 0.035, { seg: 1, res: 3 });
  for (const dx of [-0.35, 0.35]) {
    box(M.wood, x + dx, 0.72, z - 0.24, 0.07, 0.59, 0.075);
    box(M.wood, x + dx, 0.65, z + 0.21, 0.06, 0.34, 0.06);
    box(M.wood, x + dx, 0.84, z, 0.10, 0.065, 0.65);
  }
  for (const dx of [-0.21, 0, 0.21]) box(M.wood, x + dx, 0.86, z - 0.25, 0.14, 0.31, 0.065);
}

export default async function make(row) {
  const ex = row.entrance?.x ?? -0.1375, ez = row.entrance?.z ?? 2.1109;
  const front = 1.6509, back = -2.3609;
  const glass = await glassTexture({ tint: P.sky, size: 128, seed: 109 });
  const font = 'WenQuanYi Zen Hei';
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="1" y="1" width="510" height="125" rx="9" fill="${C.teal}"/>
    <rect x="12" y="12" width="488" height="102" rx="3" fill="${C.navy}"/>
    <rect x="7" y="7" width="498" height="113" rx="6" fill="none" stroke="${C.cream}" stroke-width="3"/>
    <g fill="none" stroke="${C.cream}" stroke-width="5" stroke-linejoin="round"><path d="M30 67V34H68V67M25 69H75M31 70V94M69 70V94M34 50H64"/></g>
    <text x="292" y="65" text-anchor="middle" font-family="${font}" font-size="51" font-weight="bold" fill="${C.ivory}">나무결 가구점</text>
    <text x="292" y="101" text-anchor="middle" font-family="${font}" font-size="20" fill="${C.cream}">원목가구 · 맞춤제작 · 생활가구</text>
    <rect x="2" y="130" width="154" height="60" rx="6" fill="${C.cream}"/>
    <text x="79" y="171" text-anchor="middle" font-family="${font}" font-size="36" fill="${C.teal}">영업중</text>
    <rect x="162" y="130" width="90" height="60" rx="5" fill="${C.navy}"/>
    <text x="207" y="151" text-anchor="middle" font-family="${font}" font-size="15" fill="${C.ivory}">가구길</text>
    <text x="207" y="179" text-anchor="middle" font-family="${font}" font-size="29" fill="${C.ivory}">12-3</text>
    <rect x="258" y="130" width="250" height="124" rx="8" fill="${C.teal}"/>
    <text x="383" y="169" text-anchor="middle" font-family="${font}" font-size="32" fill="${C.ivory}">주문 제작</text>
    <text x="383" y="204" text-anchor="middle" font-family="${font}" font-size="27" fill="${C.ivory}">가구 상담</text>
    <text x="383" y="236" text-anchor="middle" font-family="${font}" font-size="18" fill="${C.cream}">편하게 둘러보세요</text>
    <rect x="2" y="195" width="178" height="58" rx="5" fill="${C.navy}"/>
    <text x="91" y="234" text-anchor="middle" font-family="${font}" font-size="34" fill="${C.ivory}">작업실</text>
    <rect x="186" y="195" width="64" height="58" fill="${C.cream}"/>
    <path d="M195 232H240M200 233V218H228V233M204 216V203H226V216" fill="none" stroke="${C.teal}" stroke-width="4"/>
  </svg>`;
  const sceneSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><pattern id="glass" width="256" height="128" patternUnits="userSpaceOnUse"><image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="256" height="128" preserveAspectRatio="none"/></pattern></defs>
    <rect width="256" height="256" fill="url(#glass)"/>
    <g>
      <path d="M10 14H246V105H10Z" fill="${C.cream}"/><path d="M10 105H246L256 128H0Z" fill="${C.sand}"/>
      <rect x="40" y="22" width="70" height="34" rx="2" fill="${oak}"/><rect x="45" y="27" width="60" height="24" fill="${C.ivory}"/><path d="M52 48L65 32 81 47 93 36 102 48Z" fill="${C.sage}"/>
      <rect x="28" y="65" width="131" height="44" rx="10" fill="${C.teal}"/><rect x="39" y="52" width="109" height="44" rx="10" fill="${C.mint}"/>
      <rect x="40" y="79" width="52" height="21" rx="6" fill="${C.sage}"/><rect x="96" y="79" width="51" height="21" rx="6" fill="${C.sage}"/>
      <rect x="28" y="76" width="15" height="31" rx="5" fill="${C.teal}"/><rect x="145" y="76" width="15" height="31" rx="5" fill="${C.teal}"/>
      <rect x="53" y="65" width="23" height="21" rx="4" fill="${C.blush}"/>
      <path d="M39 108V118M147 108V118" stroke="${walnut}" stroke-width="5"/>
      <ellipse cx="190" cy="99" rx="25" ry="7" fill="${oak}"/><path d="M175 102V120M205 102V120" stroke="${walnut}" stroke-width="4"/>
      <path d="M216 91V41" stroke="${C.brass}" stroke-width="4"/><path d="M204 19H229L237 43H196Z" fill="${C.butter}"/>
      <path d="M0 0H19L23 95H0ZM256 0H237L233 95H256Z" fill="${C.ivory}"/>
      <path d="M22 3L70 3 146 127H117Z" fill="${C.white}" opacity=".17"/>
    </g>
    <g transform="translate(0 128)">
      <path d="M10 12H246V105H10Z" fill="${C.cream}"/><path d="M10 105H246L256 128H0Z" fill="${C.sand}"/>
      <rect x="155" y="19" width="72" height="88" rx="3" fill="${walnut}"/><rect x="159" y="23" width="64" height="80" fill="${oak}"/>
      <path d="M191 24V103M159 79H223M159 53H223" stroke="${walnut}" stroke-width="3"/>
      <rect x="164" y="31" width="8" height="20" fill="${C.navy}"/><rect x="174" y="33" width="7" height="18" fill="${C.clay}"/>
      <ellipse cx="207" cy="43" rx="8" ry="9" fill="${C.ivory}"/><rect x="164" y="59" width="18" height="15" rx="2" fill="${C.mint}"/>
      <circle cx="188" cy="91" r="2" fill="${C.brass}"/><circle cx="195" cy="91" r="2" fill="${C.brass}"/>
      <rect x="26" y="71" width="105" height="10" rx="3" fill="${oak}"/>
      <path d="M36 81V117M120 81V117" stroke="${walnut}" stroke-width="6"/>
      <path d="M41 61V43H66V67M44 68V104M64 69V104M98 65V45H123V66" fill="none" stroke="${walnut}" stroke-width="5"/>
      <path d="M51 46V59M58 46V59M106 48V60M114 48V60" stroke="${oak}" stroke-width="4"/>
      <path d="M77 71L74 58H88L85 71Z" fill="${C.clay}"/><path d="M81 59V43M81 51L72 45M81 52L89 43" stroke="${C.sage}" stroke-width="5"/>
      <path d="M0 0H18L22 95H0ZM256 0H238L234 95H256Z" fill="${C.ivory}"/>
      <path d="M20 3H55L131 127H105Z" fill="${C.white}" opacity=".17"/>
    </g>
  </svg>`;
  const textures = [await plasterTexture(P.cream, { size: 128 }), await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(P.navy, { size: 128, rows: 5 }), glass, await drawing(signSvg, 512, 256), await drawing(sceneSvg, 256, 256)];

  // The original asymmetric envelope is retained exactly, including its projecting canopy.
  box(M.stone, -0.1375, 0.09, -0.355, 5.3244, 0.18, 4.0118);
  box(M.wall, -0.1375, 1.17, -0.355, 5.3244, 1.98, 4.0118, { uv: 1.8, res: 0.85 });
  box(M.wall, -0.1375, 3.185, -0.5375, 5.4744, 1.91, 3.7968, { uv: 1.8, res: 0.8 });
  for (const x of [-2.74, 2.465]) box(M.trim, x, 1.16, front + 0.025, 0.115, 1.98, 0.09);
  box(M.trim, -0.1375, 0.31, front + 0.03, 5.32, 0.12, 0.09);
  // Quiet raised render courses around the lower shop base.
  for (const y of [0.43, 0.56]) {
    box(M.stone, -1.78, y, front + 0.024, 1.90, 0.018, 0.012);
    box(M.stone, 1.48, y, front + 0.024, 1.83, 0.018, 0.012);
  }
  box(M.roof, -0.1375, 4.17, -0.5375, 5.5744, 0.08, 3.8968, { uv: 1.4, res: 1 });
  for (const x of [-2.9247, 2.6497]) {
    box(M.wall, x, 4.285, -0.5375, 0.10, 0.25, 3.9968);
    box(M.trim, x, 4.425, -0.5375, 0.10, 0.03, 3.9968);
  }
  for (const z of [-2.4859, 1.4109]) {
    box(M.wall, -0.1375, 4.285, z, 5.5744, 0.25, 0.10);
    box(M.trim, -0.1375, 4.425, z, 5.5744, 0.03, 0.10);
  }

  // Rooftop room, pitched parallel to x, offset left and back as in the source.
  box(M.wall, -1.4311, 4.58, -1.2369, 1.8628, 0.74, 1.9233, { uv: 1.4 });
  box(M.trim, -1.4311, 4.285, -1.2369, 2.00, 0.10, 2.03);
  prism(M.roof, M.wall, -1.4311, 4.95, -1.2369, 2.2628, 2.3233, 0.70, { ridge: 'x', slab: 0.08, uv: 1.1, res: 0.8 });
  box(M.roof, -1.4311, row.h - 0.03415, -1.2369, 2.2628, 0.0683, 0.12);
  for (const z of [-2.3985, -0.0752]) box(M.roof, -1.4311, 4.92, z, 2.30, 0.10, 0.09);
  windowAt([-1.4311, 4.65, -0.272], 0.70, 0.32);

  // Wraparound terracotta canopy, timber posts, feet and diagonal knee braces.
  box(M.clay, 0.0125, 2.215, 2.0859, 5.9244, 0.13, 0.90);
  box(M.clay, 2.7436, 2.215, 0.0625, 0.4622, 0.13, 4.9468);
  box(M.trim, 0.0125, 2.137, 2.493, 5.9244, 0.065, 0.055);
  box(M.trim, 2.941, 2.137, 0.04, 0.055, 0.065, 4.90);
  for (const x of [-2.80, 2.66]) {
    box(M.wood, x, 1.055, 2.4159, 0.105, 2.11, 0.105);
    box(M.stone, x, 0.07, 2.4159, 0.14, 0.14, 0.14);
    transform(box(M.wood, 0, 0, 0, 0.065, 0.44, 0.065), { rotZ: x < 0 ? -42 : 42, move: [x + (x < 0 ? 0.14 : -0.14), 1.95, 2.4159] });
  }
  box(M.wood, 2.66, 1.055, -2.25, 0.095, 2.11, 0.095);
  for (const x of [-2.4, -1.3, -0.15, 1.0, 2.15]) box(M.wood, x, 2.125, 2.04, 0.045, 0.045, 0.83);
  for (const x of [-2.1, -1.1, 0, 1.1, 2.1]) box(M.trim, x, 2.285, 2.08, 0.022, 0.012, 0.86);

  // Display rooms are opaque illustrations with reflected sky and curtain edges.
  windowAt([-1.70, 1.27, front + 0.025], 1.49, 1.12, '+z', 0);
  windowAt([1.47, 1.27, front + 0.025], 1.49, 1.12, '+z', 1);
  for (const x of [-1.90, -0.1375, 1.63]) windowAt([x, 3.55, 1.365], 1.03, 0.78);
  for (const z of [0.55, -1.16]) windowAt([2.54, 1.26, z], 1.10, 1.12, '+x', z > 0 ? 1 : 0);
  for (const z of [-0.22, -1.55]) windowAt([2.605, 3.48, z], 0.77, 0.86, '+x');
  for (const x of [-1.63, 0.28]) windowAt([x, 3.48, -2.442], 0.93, 0.83, '-z');
  windowAt([-2.88, 3.5, -0.20], 0.92, 0.80, '-x');

  // A shallow matching vestibule puts the actual front leaf at the catalog entrance.
  box(M.wall, ex, 1.13, (front + ez) / 2 - 0.025, 1.08, 1.96, ez - front);
  box(M.wood, ex, 1.13, ez - 0.045, 0.95, 1.94, 0.09);
  box(M.teal, ex, 1.13, ez - 0.028, 0.81, 1.82, 0.056);
  decal(M.glass, ex, 1.43, ez + 0.003, 0.65, 1.08, '+z');
  for (const dx of [-0.36, 0.36]) box(M.wood, ex + dx, 1.14, ez + 0.012, 0.048, 1.79, 0.034);
  box(M.wood, ex, 0.84, ez + 0.014, 0.75, 0.075, 0.04);
  box(M.wood, ex, 0.48, ez + 0.012, 0.68, 0.075, 0.035);
  box(M.brass, ex, 1.03, ez + 0.075, 0.49, 0.035, 0.035);
  for (const dx of [-0.22, 0.22]) box(M.brass, ex + dx, 1.03, ez + 0.048, 0.03, 0.04, 0.075);
  label(ex, 1.50, ez + 0.012, 0.39, 0.15, [2, 130, 154, 60]);
  box(M.stone, ex, 0.045, 2.3809, 1.20, 0.09, 0.31);
  box(M.trim, ex, 0.12, 2.2059, 1.03, 0.06, 0.34);
  box(M.dark, ex, 0.155, 2.2159, 0.73, 0.009, 0.25);
  box(M.metal, ex - 0.71, 1.97, 1.93, 0.055, 0.055, 0.50);
  box(M.brass, ex - 0.71, 1.91, 2.145, 0.17, 0.035, 0.17);
  box(M.ivory, ex - 0.71, 1.87, 2.145, 0.10, 0.08, 0.10);
  box(M.wood, 0.54, 1.85, front + 0.062, 0.25, 0.20, 0.05);
  label(0.54, 1.85, front + 0.089, 0.225, 0.15, [162, 130, 90, 60]);

  // Main sign sits in the same position beneath the three upstairs windows.
  for (const x of [-1.38, 1.10]) box(M.wood, x, 2.68, 1.39, 0.095, 0.38, 0.09);
  roundedBox(M.wood, ex, 2.68, 1.47, 3.39, 0.70, 0.14, 0.045, { seg: 1, res: 5 });
  label(ex, 2.68, 1.543, 3.24, 0.60, [1, 1, 510, 125]);
  for (const x of [-1.45, 1.18]) {
    box(M.metal, x, 3.035, 1.48, 0.035, 0.10, 0.16);
    box(M.brass, x, 3.06, 1.56, 0.19, 0.055, 0.12);
  }

  outsideChair(-1.84, 2.10);
  pot(2.16, 2.12, 0.82);
  // Small A-frame commission board on the right, with four grounded legs.
  for (const dx of [-0.23, 0.23]) for (const dz of [-0.15, 0.15]) {
    transform(box(M.wood, 0, 0, 0, 0.045, 0.82, 0.045), { rotX: dz < 0 ? -12 : 12, move: [1.15 + dx, 0.40572, 2.11 + dz] });
  }
  box(M.wood, 1.15, 0.51, 2.295, 0.59, 0.62, 0.055);
  label(1.15, 0.52, 2.325, 0.50, 0.51, [258, 130, 250, 124]);
  box(M.wood, 1.15, 0.15, 2.11, 0.48, 0.035, 0.30);

  // Service door, small workshop glazing, sheltered AC, waste and rainwater goods.
  box(M.trim, -1.56, 1.12, back - 0.025, 1.05, 1.95, 0.07);
  box(M.teal, -1.56, 1.12, back - 0.068, 0.91, 1.84, 0.035);
  for (const x of [-1.86, -1.26]) box(M.wood, x, 1.13, back - 0.092, 0.042, 1.65, 0.025);
  box(M.wood, -1.56, 0.15, back - 0.065, 0.92, 0.09, 0.07);
  label(-1.56, 1.62, back - 0.09, 0.47, 0.16, [2, 195, 178, 58], '-z');
  box(M.brass, -1.24, 1.05, back - 0.12, 0.035, 0.17, 0.045);
  box(M.stone, -1.56, 0.055, back - 0.075, 1.13, 0.11, 0.20);
  windowAt([0.37, 1.44, back - 0.025], 1.10, 0.66, '-z');
  box(M.ivory, 1.78, 2.85, back - 0.07, 0.91, 0.55, 0.16);
  for (const x of [1.43, 2.12]) box(M.metal, x, 2.55, back - 0.045, 0.05, 0.10, 0.16);
  cylinder(M.stone, 1.62, 2.85, back - 0.159, 0.205, 0.014, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.metal, 1.62, 2.85, back - 0.168, 0.075, 0.013, { axis: 'z', seg: 8, res: 1 });
  for (const y of [2.70, 2.78, 2.86, 2.94, 3.02]) box(M.metal, 2.02, y, back - 0.159, 0.23, 0.019, 0.009);
  for (const x of [-2.68, 2.46]) {
    cylinder(M.metal, x, 2.17, back - 0.09, 0.033, 4.22, { seg: 8, res: 5 });
    for (const y of [0.57, 2.72, 3.86]) box(M.stone, x, y, back - 0.065, 0.10, 0.06, 0.10);
  }
  box(M.teal, 1.22, 0.30, -2.44, 0.45, 0.60, 0.14);
  box(M.metal, 1.22, 0.62, -2.44, 0.49, 0.055, 0.17);
  box(M.ivory, 1.22, 0.39, -2.516, 0.16, 0.13, 0.012);
  box(M.dark, 1.22, 0.53, -2.516, 0.22, 0.027, 0.012);
  pot(-2.49, 2.12, 0.64);

  // A low cylindrical tank and a vent sit on plinths, below the original ridge.
  box(M.stone, 1.46, 4.29, -1.45, 0.82, 0.16, 0.80);
  cylinder(M.metal, 1.46, 4.69, -1.45, 0.35, 0.65, { seg: 12, res: 2 });
  for (const y of [4.40, 4.65, 4.96]) cylinder(M.trim, 1.46, y, -1.45, 0.358, 0.035, { seg: 12, res: 2 });
  cylinder(M.metal, 1.46, 5.03, -1.45, 0.16, 0.06, { seg: 8, res: 1 });
  cylinder(M.metal, 0.57, 4.44, 0.10, 0.105, 0.46, { seg: 8, res: 1 });
  cylinder(M.roof, 0.57, 4.68, 0.10, 0.18, 0.055, { seg: 8, res: 1 });

  return { textures, materials: [
    { name: 'Warm cream render', texture: 0 }, { name: 'Oak grain', texture: 1 },
    { name: 'Slate tiled roof', texture: 2 }, { name: 'Opaque sky and curtains', texture: 3 },
    { name: 'Original Korean furniture signage', texture: 4 }, { name: 'Furniture rooms behind reflective glass', texture: 5 },
    { name: 'Ivory trim', color: color(P.ivory) }, { name: 'Terracotta canopy and pots', color: color(P.clay) },
    { name: 'Teal joinery', color: color(P.teal) }, { name: 'Matte steel', color: color(P.steel) },
    { name: 'Recess shade', color: color(P.charcoal) }, { name: 'Sandstone render', texture: 0, color: tint(P.sand, P.cream) },
    { name: 'Warm brass', color: color(P.brass) }, { name: 'Sage foliage', color: color(P.sage) },
    { name: 'Mint seat', color: color(P.mint) }, { name: 'Warm lamp', color: color(P.butter) },
    { name: 'Peach detail', color: color(P.peach) },
  ], bake: { rays: 48, far: 0.90, strength: 0.43 } };
}
