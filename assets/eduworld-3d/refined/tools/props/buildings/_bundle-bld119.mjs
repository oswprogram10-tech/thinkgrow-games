// 도시락 전문점: the original low hipped shop and the taller, post-supported
// wraparound-canopy variant. Dimensions below follow the original mesh parts.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE, drawing, roofTexture, woodTexture, tileTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (rgb) => [...rgb.map((v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// Identical embedded images are reused by both variants. The atlas includes the
// main sign, menu, opening hours, number plate, and the rear kitchen-door label.
async function sharedTextures() {
  const cream = hex(PALETTE.cream), ivory = hex(PALETTE.ivory);
  const green = hex(mix(PALETTE.teal, PALETTE.charcoal, 0.35));
  const navy = hex(PALETTE.navy), clay = hex(PALETTE.clay);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${cream}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="3" y="3" width="506" height="122" rx="10" fill="${ivory}" stroke="${green}" stroke-width="6"/>
      <g transform="translate(18 23)">
        <rect x="0" y="17" width="78" height="61" rx="10" fill="${green}"/>
        <rect x="7" y="24" width="34" height="47" rx="5" fill="${cream}"/>
        <rect x="47" y="24" width="24" height="20" rx="4" fill="${clay}"/>
        <rect x="47" y="50" width="24" height="21" rx="4" fill="${hex(PALETTE.sage)}"/>
        <path d="M18 9 Q12 3 19 -3 M38 9 Q32 3 39 -3 M58 9 Q52 3 59 -3" fill="none" stroke="${green}" stroke-width="4"/>
      </g>
      <text x="304" y="62" font-size="45" fill="${green}">도시락 전문점</text>
      <text x="305" y="99" font-size="22" fill="${navy}">따뜻한 한 끼 · 정성 가득</text>
      <rect x="4" y="140" width="246" height="262" rx="7" fill="${green}"/>
      <text x="127" y="183" font-size="31" fill="${ivory}">오늘의 도시락</text>
      <path d="M24 199 H230" stroke="${cream}" stroke-width="2"/>
      <text x="127" y="235" font-size="26" fill="${ivory}">불고기  7,000</text>
      <text x="127" y="278" font-size="26" fill="${ivory}">채소밥  6,000</text>
      <text x="127" y="321" font-size="26" fill="${ivory}">매일 정성껏</text>
      <text x="127" y="374" font-size="24" fill="${hex(PALETTE.butter)}">포장 · 예약 주문</text>
      <rect x="264" y="142" width="242" height="113" rx="8" fill="${ivory}" stroke="${clay}" stroke-width="5"/>
      <text x="385" y="187" font-size="31" fill="${green}">영업중</text>
      <text x="385" y="231" font-size="25" fill="${navy}">09:00 - 20:00</text>
      <rect x="264" y="270" width="242" height="90" rx="7" fill="${navy}"/>
      <text x="385" y="332" font-size="48" fill="${ivory}">12-3</text>
      <rect x="264" y="375" width="242" height="106" rx="7" fill="${ivory}" stroke="${green}" stroke-width="5"/>
      <text x="385" y="419" font-size="28" fill="${green}">주방 출입문</text>
      <text x="385" y="456" font-size="22" fill="${navy}">식재료 반입</text>
      <text x="127" y="456" font-size="25" fill="${green}">단체 주문 환영</text>
      <text x="127" y="491" font-size="20" fill="${navy}">갓 지은 밥 · 오늘의 반찬</text>
    </g>
  </svg>`;
  return [
    await drawing(svg, 512, 512),
    await roofTexture(mix(PALETTE.navy, PALETTE.teal, 0.28), { rows: 7, size: 256, seed: 119 }),
    await woodTexture('oak', { size: 256, seed: 119, marks: false }),
    await tileTexture(PALETTE.cream, { count: 6, size: 128, grout: PALETTE.sand, seed: 119 }),
  ];
}

function atlas(material, x, y, z, w, h, facing, region) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, a, b] = region.map((n) => n / 512);
  p.uvs = p.uvs.map((n, i) => i % 2 ? v + n * b : u + n * a);
  return p;
}

// A four-slope hip with the original short ridge. Flat faces stay simple and
// avoid the bounding-box shade artifacts of a stack of rotated roof slabs.
function hip(material, cx, cz, w, d, eave, rise) {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const z0 = cz - d / 2, z1 = cz + d / 2;
  const a = [cx - w / 4, eave + rise, cz], b = [cx + w / 4, eave + rise, cz];
  const sw = [x0, eave, z1], se = [x1, eave, z1];
  const nw = [x0, eave, z0], ne = [x1, eave, z0];
  for (const vertices of [[sw, se, b, a], [ne, nw, a, b], [se, ne, b], [nw, sw, a]]) {
    const u = vertices[1].map((v, i) => v - vertices[0][i]);
    const v = vertices[2].map((v, i) => v - vertices[0][i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n);
    const normal = n.map((v) => v / len);
    const p = {
      material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
      uvs: vertices.flatMap((p) => [p[0] / 1.5, (p[2] + p[1] * 0.35) / 1.5]),
      indices: vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [x0, eave, z0], max: [x1, eave + rise, z1] },
    };
    allParts().push(p);
  }
}

export default async function make(row) {
  const big = /-b-v1$/.test(row.short) || row.name.includes('B ·');
  const { w: W, d: D, h: H, entrance } = row;
  if (entrance.nx !== 0 || entrance.nz !== 1) throw Error('Expected original +z entrance');
  const cx = entrance.x, front = entrance.z - (big ? 0.9 : 0.65);
  const bw = W - (big ? 0.775 : 0.5), bd = D - (big ? 1.575 : 1.15);
  const back = front - bd, cz = (front + back) / 2;
  const left = cx - bw / 2, right = cx + bw / 2;
  const top = big ? 4.13 : 2.63;
  const awningBottom = big ? 2.15 : 1.95, awningTop = awningBottom + 0.13;
  const awningFront = D / 2 - (big ? 0 : 0.02);
  const awningBack = front - 0.025;
  const awningWidth = big ? bw + 0.45 : bw + 0.2;
  const materials = [];
  const mat = (name, c) => { materials.push({ name, color: linear(c) }); return materials.length - 1; };
  const WALL = mat('Flat warm painted render', big ? mix(PALETTE.peach, PALETTE.cream, 0.55) : PALETTE.cream);
  const TRIM = mat('Original substantial ivory frames', PALETTE.ivory);
  const ACCENT = mat(big ? 'Navy shop joinery' : 'Teal shop joinery', big ? PALETTE.navy : mix(PALETTE.teal, PALETTE.charcoal, 0.22));
  const canopyColor = big
    ? PALETTE.clay.map((v, i) => v * [1, 0.84, 0.78][i])
    : PALETTE.sage.map((v, i) => v * [0.82, 0.85, 0.74][i]);
  const CANOPY = mat(big ? 'Terracotta wraparound canopy' : 'Leaf green full-width canopy', canopyColor);
  const SHADE = mat('Recesses and grilles', PALETTE.charcoal);
  const BRASS = mat('Brass handles and bamboo hoops', PALETTE.brass);
  const LEAF = mat('Fresh kitchen herbs', mix(PALETTE.sage, PALETTE.teal, 0.45));
  const POT = mat('Terracotta flowerpots', PALETTE.clay);
  const STEP = mat('Stone thresholds and foundation', PALETTE.sand);
  const METAL = mat('Pale enamel equipment', PALETTE.steel);
  const FOOD = mat('Rice and paper lunch sleeves', PALETTE.ivory);
  const CARROT = mat('Lunch side dishes', PALETTE.peach);
  const GLASS = materials.length;
  // These originals use opaque, flat, green glazing (no BLEND or metallic parts).
  materials.push({ name: 'Original clean green glazing', color: [0.34670406579971313, 0.6239603757858276, 0.5583403706550598, 1] });
  const SIGN = materials.length; materials.push({ name: 'Shared Korean shop sign atlas', texture: 0 });
  const ROOF = materials.length; materials.push({ name: 'Slate blue roof tiles', texture: 1 });
  const WOOD = materials.length; materials.push({ name: 'Oak shop furniture', texture: 2 });
  const TILE = materials.length; materials.push({ name: 'Small cream ceramic tiles', texture: 3 });
  const smallRound = { seg: 1, res: 10 };

  // No surrounding paving: the original narrow foundation is the only slab.
  box(STEP, cx, 0.09, cz, bw + 0.15, 0.18, bd + 0.15);
  box(WALL, cx, (top + 0.18) / 2, cz, bw, top - 0.18, bd);
  box(TILE, cx, 0.31, front + 0.014, bw, 0.26, 0.028, { uv: 1.5 });
  for (const x of [left + 0.045, right - 0.045]) {
    box(TRIM, x, (top + 0.18) / 2, front + 0.018, 0.09, top - 0.18, 0.036);
  }

  function windowAt(x, y, z, w, h, facing = '+z', display = false, curtains = false) {
    const side = facing === '+x';
    const faceBox = (m, u, v, n, a, b, depth) => side
      ? box(m, x + n, y + v, z - u, depth, b, a)
      : box(m, x + u, y + v, z + n, a, b, depth);
    // The wall, flat pane, products, and frame occupy distinct depth planes.
    faceBox(GLASS, 0, 0, 0.035, w - 0.13, h - 0.13, 0.025);
    for (const u of [-w / 2 + 0.0325, w / 2 - 0.0325]) faceBox(TRIM, u, 0, 0.046, 0.065, h, 0.075);
    for (const v of [-h / 2 + 0.0325, h / 2 - 0.0325]) faceBox(TRIM, 0, v, 0.046, w - 0.13, 0.065, 0.075);
    faceBox(TRIM, 0, 0, 0.09, 0.035, h - 0.13, 0.024);
    faceBox(TRIM, 0, -0.045, 0.09, w - 0.13, 0.035, 0.024);
    faceBox(TRIM, 0, -h / 2 - 0.005, 0.1, w + 0.09, 0.07, 0.19);
    if (curtains) {
      for (const u of [-w / 2 + 0.13, w / 2 - 0.13]) faceBox(FOOD, u, 0.04, 0.058, 0.08, h - 0.24, 0.015);
      faceBox(WOOD, 0, -h / 2 + 0.16, 0.06, w - 0.2, 0.045, 0.025);
    }
    if (display) {
      faceBox(WOOD, 0, -h / 2 + 0.17, 0.068, w - 0.15, 0.05, 0.035);
      for (const u of [-0.31, 0, 0.31]) {
        faceBox(SHADE, u, -h / 2 + 0.245, 0.068, 0.22, 0.09, 0.035);
        faceBox(FOOD, u - 0.04, -h / 2 + 0.275, 0.092, 0.105, 0.05, 0.009);
        faceBox(CARROT, u + 0.065, -h / 2 + 0.29, 0.092, 0.055, 0.025, 0.009);
        faceBox(LEAF, u + 0.065, -h / 2 + 0.255, 0.092, 0.055, 0.025, 0.009);
      }
    }
  }

  const wx = big ? [-1.686015, 1.36106] : [-1.3826, 1.338];
  for (const x of wx) windowAt(x, 1.155, front + 0.0075, big ? 1.32885 : 1.2004, 1.21, '+z', true);
  const sideZ = big ? [-1.3586, 0.13154] : [-1.2079, 0.3944];
  for (const z of sideZ) windowAt(right + 0.0025, 1.14, z, 0.78, 0.98, '+x', false, true);
  if (big) {
    for (const x of [-1.68601, -0.1375, 1.36106]) windowAt(x, 3.555, front + 0.0075, 1.12904, 0.75, '+z', false, true);
  }

  // A short sheltered entry brings the actual door plane to the catalog entrance.
  // Its width, ivory jamb thickness, and dark leaf follow the original central door.
  const doorZ = entrance.z, doorTop = 1.73, entryBack = front - 0.015;
  for (const sx of [-1, 1]) {
    box(GLASS, cx + sx * 0.4025, 0.965, (doorZ + entryBack) / 2, 0.025, 1.32, doorZ - entryBack - 0.07);
    box(TRIM, cx + sx * 0.4025, 0.2575, (doorZ + entryBack) / 2, 0.075, 0.155, doorZ - entryBack);
    box(TRIM, cx + sx * 0.4025, 0.955, entryBack + 0.02, 0.075, 1.55, 0.07);
    box(TRIM, cx + sx * 0.4025, 0.955, doorZ - 0.008, 0.075, 1.55, 0.075);
  }
  box(TRIM, cx, doorTop - 0.0325, (entryBack + doorZ) / 2, 0.88, 0.065, doorZ - entryBack + 0.075);
  box(ACCENT, cx, 0.92, doorZ - 0.03, 0.72, 1.48, 0.06);
  for (const x of [cx - 0.216, cx, cx + 0.216]) box(BRASS, x, 0.92, doorZ + 0.007, 0.018, 1.26, 0.012);
  box(BRASS, cx + 0.22, 0.91, doorZ + 0.045, 0.025, 0.19, 0.045);
  box(STEP, cx, 0.045, (doorZ + D / 2) / 2, 0.94, 0.09, D / 2 - doorZ);
  box(TRIM, cx, 0.135, doorZ + 0.035, 0.88, 0.09, 0.15);
  atlas(SIGN, cx - 0.18, 1.38, doorZ + 0.012, 0.27, 0.126, '+z', [264, 142, 242, 113]);
  // The wall lamp has a backplate and a bracket which meets the entry jamb.
  box(ACCENT, cx + 0.45, 1.79, doorZ - 0.045, 0.1, 0.15, 0.1);
  box(FOOD, cx + 0.45, 1.79, doorZ + 0.035, 0.085, 0.105, 0.06);
  box(ACCENT, cx + 0.45, 1.86, doorZ + 0.005, 0.16, 0.035, 0.13);
  box(TRIM, cx + 0.67, 1.63, front + 0.06, 0.29, 0.15, 0.06);
  atlas(SIGN, cx + 0.67, 1.63, front + 0.093, 0.26, 0.097, '+z', [264, 270, 242, 90]);

  // Original flat, full-width canopy and, on B, the right-hand return and 10 cm posts.
  box(CANOPY, cx, awningBottom + 0.065, (awningFront + awningBack) / 2,
    awningWidth, 0.13, awningFront - awningBack);
  const stripeCount = big ? 13 : 11;
  for (let k = 0; k < stripeCount; k++) {
    const x = cx + (k - (stripeCount - 1) / 2) * 0.4;
    box(TRIM, x, awningTop + 0.004, (awningFront + awningBack) / 2,
      0.065, 0.008, awningFront - awningBack - 0.018);
  }
  if (big) {
    box(CANOPY, right + 0.2, awningBottom + 0.065, (back - 0.125 + front + 0.125) / 2,
      0.65, 0.13, bd + 0.25);
    for (let z = back + 0.04; z < front; z += 0.4) {
      box(TRIM, right + 0.2, awningTop + 0.004, z, 0.62, 0.008, 0.065);
    }
    for (const x of [cx - awningWidth / 2 + 0.1, cx + awningWidth / 2 - 0.1]) {
      box(WOOD, x, awningBottom / 2, awningFront - 0.1, 0.1, awningBottom, 0.1);
      box(BRASS, x, 0.075, awningFront - 0.1, 0.104, 0.15, 0.104);
    }
  }
  const signY = big ? 2.705 : 2.545, signZ = big ? 1.37805 : 1.705;
  roundedBox(ACCENT, cx, signY, signZ, 1.65, 0.75, 0.09, 0.025, smallRound);
  atlas(SIGN, cx, signY, signZ + 0.048, 1.56, 0.65, '+z', [0, 0, 512, 128]);
  for (const x of [cx - 0.55, cx + 0.55]) {
    box(ACCENT, x, (awningTop + signY - 0.375) / 2, signZ, 0.045, signY - 0.375 - awningTop, 0.07);
  }

  if (big) {
    // Original flat roof, slim parapets and offset little gabled rooftop room.
    box(ACCENT, cx, 4.195, cz, bw + 0.4, 0.13, bd + 0.4);
    for (const x of [-W / 2 + 0.05, cx + (bw + 0.5) / 2 - 0.05]) {
      box(WALL, x, 4.27, cz, 0.1, 0.28, bd + 0.4);
    }
    for (const z of [-D / 2 + 0.05, front + 0.2]) box(WALL, cx, 4.27, z, bw + 0.4, 0.28, 0.1);
    const tx = -1.3863, tz = -1.14572;
    box(STEP, tx, 4.22, tz, 1.94828, 0.16, 1.8226);
    box(WALL, tx, 4.625, tz, 1.79828, 0.65, 1.6726);
    box(ACCENT, tx, 4.63, tz + 0.8483, 0.57, 0.29, 0.025);
    for (let k = 0; k < 4; k++) {
      box(TRIM, tx, 4.535 + k * 0.062, tz + 0.8673, 0.51, 0.026, 0.015);
    }
    prism(ROOF, ACCENT, tx, 4.95, tz, 2.19828, 2.0726, 0.7, { ridge: 'x', slab: 0.08, uv: 1.5, res: 0 });
    for (const z of [-2.18202, -0.10942]) box(ACCENT, tx, 4.9, z, 2.19828, 0.12, 0.09);
    // Six-sided ridge cap: its original upper extent is exactly catalog height.
    const capY = H - Math.sqrt(3) * 0.025;
    const cap = cylinder(ACCENT, tx, capY, tz, 0.05, 2.19828, { axis: 'x', seg: 6, res: 10 });
    transform(cap, { rotX: 30, about: [tx, capY, tz] });
    const tankX = 1.2, tankZ = -1.35;
    for (const dx of [-0.18, 0.18]) box(METAL, tankX + dx, 4.32, tankZ, 0.045, 0.12, 0.045);
    cylinder(METAL, tankX, 4.68, tankZ, 0.29, 0.6, { seg: 12, res: 10 });
    for (const y of [4.46, 4.88]) cylinder(TRIM, tankX, y, tankZ, 0.3, 0.035, { seg: 12, res: 10 });
    cylinder(ACCENT, tankX, 5.005, tankZ, 0.11, 0.05, { seg: 10, res: 10 });
    box(METAL, tankX - 0.3, 4.53, tankZ, 0.08, 0.04, 0.05);
    box(METAL, tankX - 0.34, 4.395, tankZ, 0.04, 0.27, 0.05);
  } else {
    hip(ROOF, 0, cz, 4.86, 3.67, 2.63, 0.7);
    for (const z of [-2.16, 1.51]) box(ACCENT, 0, 2.63, z, 4.86, 0.12, 0.1);
    for (const x of [-2.43, 2.43]) box(ACCENT, x, 2.63, cz, 0.1, 0.12, 3.67);
    box(ACCENT, 0, 3.335, cz, 2.43, 0.035, 0.06);
    // Preserve the original chimney's location, square section and total height.
    box(POT, -1.338, 3.265, -0.979, 0.25, 0.37, 0.3);
    box(TRIM, -1.338, H - 0.04, -0.979, 0.36, 0.08, 0.4);
    const ventX = 0.85, ventZ = -1.2;
    const ventBase = 2.63 + 0.7 * (1 - Math.abs(ventZ - cz) / (3.67 / 2));
    cylinder(METAL, ventX, ventBase + 0.13, ventZ, 0.095, 0.28, { seg: 10, res: 10 });
    cylinder(ACCENT, ventX, ventBase + 0.28, ventZ, 0.15, 0.045, { seg: 10, res: 10 });
  }

  // Proper rear kitchen entrance, step, light and a separate little label.
  const rearX = big ? -1.58611 : -1.2934;
  for (const x of [rearX - 0.37, rearX + 0.37]) box(TRIM, x, 0.965, back - 0.04, 0.07, 1.57, 0.08);
  box(TRIM, rearX, 1.715, back - 0.04, 0.81, 0.07, 0.08);
  box(ACCENT, rearX, 0.905, back - 0.11, 0.65, 1.45, 0.06);
  for (const x of [rearX - 0.195, rearX, rearX + 0.195]) box(BRASS, x, 0.905, back - 0.147, 0.018, 1.25, 0.012);
  box(BRASS, rearX - 0.24, 0.93, back - 0.18, 0.025, 0.16, 0.05);
  box(STEP, rearX, 0.07, back - 0.14, 0.9, 0.14, 0.22);
  box(TRIM, rearX, 0.16, back - 0.12, 0.74, 0.04, 0.16);
  box(TRIM, rearX + 0.53, 1.54, back - 0.033, 0.38, 0.19, 0.066);
  atlas(SIGN, rearX + 0.53, 1.54, back - 0.069, 0.35, 0.153, '-z', [264, 375, 242, 106]);
  box(ACCENT, rearX, 1.88, back - 0.065, 0.2, 0.07, 0.13);
  box(FOOD, rearX, 1.83, back - 0.085, 0.13, 0.06, 0.09);

  // Rear AC condenser, grille, connected brackets and drain; all within the roof footprint.
  const acX = cx + 0.75, acY = big ? 2.8 : 1.35;
  roundedBox(METAL, acX, acY, back - 0.105, 0.7, 0.43, 0.21, 0.018, smallRound);
  for (const dx of [-0.26, 0.26]) box(ACCENT, acX + dx, acY - 0.25, back - 0.09, 0.045, 0.07, 0.18);
  cylinder(SHADE, acX - 0.1, acY, back - 0.214, 0.155, 0.012, { axis: 'z', seg: 12, res: 10 });
  cylinder(METAL, acX - 0.1, acY, back - 0.223, 0.052, 0.012, { axis: 'z', seg: 10, res: 10 });
  for (let k = -2; k <= 2; k++) box(METAL, acX - 0.1, acY + k * 0.048, back - 0.23, 0.28, 0.012, 0.009);
  for (let k = 0; k < 5; k++) box(SHADE, acX + 0.23, acY - 0.12 + k * 0.055, back - 0.213, 0.115, 0.012, 0.009);
  box(TRIM, acX + 0.36, (acY + 0.22) / 2, back - 0.035, 0.028, acY - 0.22, 0.035);
  const pipeX = right - 0.16;
  cylinder(ACCENT, pipeX, (top + 0.18) / 2, back - 0.065, 0.035, top - 0.18, { seg: 8, res: 10 });
  box(ACCENT, pipeX, top - 0.015, back - 0.13, 0.07, 0.07, 0.2);
  for (const y of [0.5, 1.5, ...(big ? [2.7, 3.7] : [])]) box(METAL, pipeX, y, back - 0.06, 0.1, 0.035, 0.12);

  // Keep the original street-side drum table and pair of little stools.
  const drumX = big ? -1.73596 : -1.4272, drumZ = big ? 1.56305 : 1.89;
  cylinder(WOOD, drumX, 0.35, drumZ, 0.315, 0.7, { seg: 12, res: 10 });
  for (const y of [0.13, 0.56]) cylinder(BRASS, drumX, y, drumZ, 0.32, 0.035, { seg: 12, res: 10 });
  cylinder(WOOD, drumX, 0.7175, drumZ, 0.32, 0.035, { seg: 12, res: 10 });
  for (const dx of [-0.53, 0.53]) {
    box(STEP, drumX + dx, 0.13, drumZ, 0.19, 0.26, 0.21);
    roundedBox(TRIM, drumX + dx, 0.29, drumZ, 0.25, 0.06, 0.28, 0.012, smallRound);
  }
  box(ACCENT, drumX - 0.04, 0.765, drumZ, 0.25, 0.06, 0.17);
  box(FOOD, drumX - 0.04, 0.802, drumZ, 0.245, 0.014, 0.165);
  cylinder(POT, drumX + 0.18, 0.8, drumZ - 0.04, 0.045, 0.13, { seg: 8, res: 10 });

  // A compact bench, kitchen herb pots and a menu fixed to the facade.
  const benchX = big ? 1.35 : 1.25, benchZ = front + 0.52;
  for (const dx of [-0.33, 0.33]) for (const dz of [-0.095, 0.095]) box(ACCENT, benchX + dx, 0.19, benchZ + dz, 0.045, 0.38, 0.045);
  for (const dz of [-0.105, 0, 0.105]) box(WOOD, benchX, 0.405, benchZ + dz, 0.87, 0.055, 0.085);
  for (const dx of [-0.33, 0.33]) box(ACCENT, benchX + dx, 0.54, benchZ - 0.13, 0.035, 0.32, 0.035);
  for (const y of [0.54, 0.67]) box(WOOD, benchX, y, benchZ - 0.13, 0.87, 0.08, 0.035);
  function plant(x, z, scale = 1) {
    const base = 0.22 * scale;
    cylinder(POT, x, base / 2, z, 0.13 * scale, base, { seg: 8, res: 10 });
    cylinder(STEP, x, base - 0.015, z, 0.14 * scale, 0.045 * scale, { seg: 8, res: 10 });
    cylinder(SHADE, x, base + 0.01, z, 0.108 * scale, 0.012, { seg: 8, res: 10 });
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 2 / 5;
      const p = box(LEAF, x + Math.sin(a) * 0.055 * scale, base + 0.11 * scale, z + Math.cos(a) * 0.055 * scale, 0.08 * scale, 0.21 * scale, 0.05 * scale);
      transform(p, { rotZ: Math.sin(a) * 25, rotX: Math.cos(a) * 25, about: [x, base, z] });
    }
  }
  plant(right - 0.23, front + 0.33, big ? 1.15 : 0.9);
  plant(left + 0.22, front + 0.3, 0.75);
  const menuX = big ? left + 0.34 : left + 0.37;
  box(WOOD, menuX, 1.24, front + 0.045, 0.37, 0.48, 0.09);
  atlas(SIGN, menuX, 1.24, front + 0.093, 0.32, 0.375, '+z', [4, 140, 246, 262]);
  for (const dx of [-0.18, 0.18]) {
    const x = right - 0.55 + dx;
    cylinder(dx < 0 ? ACCENT : CANOPY, x, 0.24, back - 0.07, 0.135, 0.48, { seg: 8, res: 10 });
    cylinder(TRIM, x, 0.495, back - 0.07, 0.143, 0.03, { seg: 8, res: 10 });
  }
  if (big) {
    // An extra flower box and order placard distinguish the expanded upstairs shop.
    box(CANOPY, 1.36106, 3.13, front + 0.115, 0.77, 0.12, 0.17);
    for (const dx of [-0.25, 0, 0.25]) box(LEAF, 1.36106 + dx, 3.225, front + 0.115, 0.17, 0.11, 0.12);
    box(TRIM, right + 0.04, 1.85, -0.55, 0.08, 0.24, 0.73);
    atlas(SIGN, right + 0.083, 1.85, -0.55, 0.68, 0.2, '+x', [0, 420, 254, 92]);
  }
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
