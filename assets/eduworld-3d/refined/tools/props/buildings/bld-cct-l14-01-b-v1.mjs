// Indoor swimming pool B: preserve the original broad gabled hall and its lower, offset reception wing.
// The entrance is intentionally set by row.entrance rather than the centre of the whole building.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, metalTexture, tileTexture, glassTexture, drawing } from '../../style.mjs';

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const ink = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const rgb = (c) => [...c.map((n) => n / 255), 1];
const simpleRound = { seg: 1, res: 100 };

function signAtlas() {
  const c = ink;
  const wave = (x, y, width, color = c.ivory) => `<path d="M${x} ${y} q${width / 8} -11 ${width / 4} 0 t${width / 4} 0 t${width / 4} 0 t${width / 4} 0" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="0" y="0" width="512" height="100" rx="10" fill="${c.teal}"/>
    <rect x="5" y="5" width="502" height="90" rx="8" fill="none" stroke="${c.mint}" stroke-width="2"/>
    <g fill="${c.ivory}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="298" y="61" font-size="58" font-weight="bold">실내수영장</text>
      <text x="298" y="86" font-size="17">우리 동네 · 어린이 수영 교실</text>
    </g>
    <circle cx="54" cy="29" r="10" fill="${c.ivory}"/>
    <path d="M34 52 L53 43 L72 54 L90 44 M53 43 L70 31" fill="none" stroke="${c.ivory}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    ${wave(18, 70, 80)}${wave(18, 84, 80)}
    <rect x="0" y="108" width="176" height="148" rx="8" fill="${c.sky}"/>
    <text x="88" y="132" text-anchor="middle" fill="${c.navy}" font-family="WenQuanYi Zen Hei" font-size="22" font-weight="bold">수영 교실</text>
    <circle cx="67" cy="158" r="10" fill="${c.navy}"/>
    <path d="M30 187 L68 171 L103 191 L142 175 M68 171 L103 150" fill="none" stroke="${c.navy}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    ${wave(18, 208, 140, c.ivory)}${wave(18, 225, 140, c.ivory)}
    <text x="88" y="248" text-anchor="middle" fill="${c.navy}" font-family="WenQuanYi Zen Hei" font-size="14">어린이 · 자유수영</text>
    <rect x="184" y="108" width="150" height="148" rx="5" fill="${c.ivory}"/>
    <rect x="190" y="114" width="138" height="34" rx="3" fill="${c.teal}"/>
    <g fill="${c.navy}" text-anchor="middle" font-family="WenQuanYi Zen Hei">
      <text x="259" y="138" font-size="22" fill="${c.ivory}">이용 안내</text>
      <text x="259" y="174" font-size="18">06:00 – 21:00</text>
      <text x="259" y="204" font-size="17">수영모 · 샤워 필수</text>
      <text x="259" y="232" font-size="17">함께, 천천히!</text>
    </g>
    <rect x="342" y="108" width="170" height="62" rx="6" fill="${c.navy}"/>
    <text x="427" y="151" fill="${c.ivory}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="40">14-1</text>
    <rect x="342" y="178" width="170" height="34" rx="4" fill="${c.teal}"/>
    <text x="427" y="202" fill="${c.ivory}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23">운영중</text>
    <rect x="342" y="220" width="170" height="36" rx="4" fill="${c.sand}"/>
    <text x="427" y="246" fill="${c.navy}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21">물길 수영센터</text>
  </svg>`;
}

function poolInterior() {
  const c = ink;
  let tiles = '';
  for (let x = 0; x <= 256; x += 21) tiles += `<path d="M${x} 0V122"/>`;
  for (let y = 8; y < 122; y += 19) tiles += `<path d="M0 ${y}H256"/>`;
  let floats = '';
  for (let i = 0; i < 11; i++) {
    const y = 127 + i * 11, shift = i * 3;
    floats += `<circle cx="${92 - shift}" cy="${y}" r="${2.5 + i * 0.2}" fill="${i % 2 ? c.ivory : c.peach}"/><circle cx="${172 + shift}" cy="${y}" r="${2.5 + i * 0.2}" fill="${i % 2 ? c.ivory : c.butter}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <svg x="0" y="0" width="256" height="128" viewBox="0 0 256 256" preserveAspectRatio="none">
    <rect width="256" height="256" fill="${c.cream}"/>
    <path d="M0 116H256V256H0Z" fill="${c.sand}"/>
    <g stroke="${c.sky}" stroke-width="1" opacity=".6">${tiles}</g>
    <rect x="16" y="22" width="124" height="47" rx="2" fill="${c.sky}"/>
    <path d="M57 22V69 M98 22V69 M16 46H140" stroke="${c.ivory}" stroke-width="3"/>
    <circle cx="208" cy="58" r="20" fill="${c.clay}"/><circle cx="208" cy="58" r="12" fill="${c.ivory}"/>
    <path d="M193 44L199 50 M219 66L225 72" stroke="${c.ivory}" stroke-width="6"/>
    <path d="M36 122H221L256 256H0Z" fill="${c.teal}"/>
    <path d="M47 130H210L240 256H16Z" fill="${c.sky}"/>
    <path d="M118 132L104 256 M147 132L161 256" stroke="${c.navy}" stroke-width="5" opacity=".65"/>
    ${floats}
    <g fill="none" stroke="${c.ivory}" stroke-width="2" opacity=".65"><path d="M45 155q20-8 40 0t40 0t40 0t40 0"/><path d="M32 183q28-9 56 0t56 0t56 0"/><path d="M28 224q32-9 64 0t64 0t64 0"/></g>
    <path d="M231 155V109q0-9 8-9t8 9v53 M232 128h15 M233 141h14" fill="none" stroke="${c.ivory}" stroke-width="4"/>
    <path d="M0 0H256V65L0 165Z" fill="${c.white}" opacity=".14"/>
    <path d="M18 0H40L234 256H213Z" fill="${c.white}" opacity=".16"/>
    </svg>
    <svg x="0" y="128" width="256" height="128" viewBox="0 0 256 160" preserveAspectRatio="none">
      <rect width="256" height="160" fill="${c.cream}"/>
      <rect y="125" width="256" height="35" fill="${c.sand}"/>
      <rect x="155" y="15" width="83" height="102" fill="${c.navy}"/>
      <g fill="${hex(WOODS.oak.base)}"><rect x="151" y="12" width="91" height="5"/><rect x="151" y="45" width="91" height="5"/><rect x="151" y="79" width="91" height="5"/><rect x="151" y="112" width="91" height="5"/></g>
      <g fill="${c.mint}"><rect x="161" y="28" width="30" height="16" rx="3"/><rect x="197" y="25" width="30" height="19" rx="3"/><rect x="161" y="93" width="30" height="18" rx="3"/></g>
      <g fill="${c.peach}"><rect x="161" y="59" width="30" height="19" rx="3"/><rect x="197" y="61" width="30" height="17" rx="3"/></g>
      <rect x="197" y="93" width="30" height="18" rx="3" fill="${c.butter}"/>
      <circle cx="45" cy="37" r="20" fill="${c.ivory}" stroke="${c.navy}" stroke-width="3"/>
      <path d="M45 22V37L55 43" fill="none" stroke="${c.navy}" stroke-width="3"/>
      <rect x="18" y="102" width="121" height="46" rx="3" fill="${c.teal}"/>
      <rect x="12" y="98" width="133" height="8" rx="2" fill="${c.sand}"/>
      <rect x="78" y="71" width="40" height="27" rx="3" fill="${c.navy}"/><rect x="83" y="75" width="30" height="17" fill="${c.sky}"/>
      <text x="74" y="131" fill="${c.ivory}" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle">안내 · 접수</text>
      <path d="M0 0H256V28L0 110Z M25 0H45L181 160H161Z" fill="${c.white}" opacity=".16"/>
    </svg>
  </svg>`;
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, ex = row.entrance.x, ez = row.entrance.z;
  const WALL = 0, ROOF = 1, TILE = 2, GLASS = 3, ROOM = 4, SIGNS = 5;
  const IVORY = 6, TEAL = 7, MINT = 8, NAVY = 9, STONE = 10, METAL = 11, OAK = 12, SAGE = 13, CLAY = 14, SOIL = 15, BUTTER = 16;
  const materials = [
    { name: 'Warm mineral render', texture: 0 }, { name: 'Muted standing-seam roof', texture: 1 },
    { name: 'Pool mosaic tile', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Pool rooms behind reflected glass', texture: 4 }, { name: 'Korean pool signboard atlas', texture: 5 },
    ...[['Ivory powder-coated frames', P.ivory], ['Teal fittings', P.teal], ['Mint awning', P.mint], ['Navy recesses', P.navy],
      ['Sand stone', P.sand], ['Brushed steel', P.steel], ['Oak bench', WOODS.oak.base], ['Sage foliage', P.sage],
      ['Clay planters', P.clay], ['Potting soil', P.charcoal], ['Warm lamps', P.butter]].map(([name, color]) => ({ name, color: rgb(color) })),
  ];
  const atlas = (x, y, z, width, height, region, facing = '+z') => {
    const p = decal(SIGNS, x, y, z, width, height, facing);
    const [u, v, w, h] = region;
    p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * h) / 256 : (u + value * w) / 512);
    return p;
  };
  const beam = (mat, a, b, thickness = 0.045) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const p = box(mat, 0, 0, 0, thickness, Math.hypot(dx, dy, dz), thickness);
    return transform(p, { rotZ: -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI, rotX: Math.atan2(dz, dy) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  };

  // Full footprint is set by the roof edges and the original front canopy, not an added display plinth.
  roundedBox(STONE, 0, 0.09, -0.7525, 10.99, 0.18, 8.29, 0.035, simpleRound);
  box(WALL, 0, 2.085, -0.7525, 10.80, 3.81, 8.11, { uv: 2.0, res: 1.3 });
  box(TILE, 0, 0.40, 3.308, 10.80, 0.44, 0.045, { uv: 1.2 });
  for (const side of [-1, 1]) box(TILE, side * 5.405, 0.40, -0.7525, 0.04, 0.44, 8.10, { uv: 1.2 });
  box(TILE, 0, 0.40, -4.815, 10.80, 0.44, 0.04, { uv: 1.2 });

  // Shallow x-ridge gable at the original eaves and ridge; compensate the sloped slab thickness at its eaves.
  const roofCenter = -0.775, roofRise = 0.86, roofSlab = 0.10, targetDepth = 3.4506 + D / 2;
  let roofDepth = targetDepth;
  for (let i = 0; i < 5; i++) roofDepth = targetDepth - roofSlab * Math.sin(Math.atan2(roofRise, roofDepth / 2));
  const angle = Math.atan2(roofRise, roofDepth / 2), eaveY = H - roofRise - roofSlab / 2 * Math.cos(angle);
  const roofParts = prism(ROOF, WALL, 0, eaveY, roofCenter, W, roofDepth, roofRise, { ridge: 'x', slab: roofSlab, uv: 3.5, res: 1.4 });
  // Inset the gable infill within the roof; the kit gives planar faces a one-millimetre bake box.
  for (const part of roofParts.filter((p) => p.positions.length === 9)) transform(part, { move: [part.normals[0] > 0 ? -0.002 : 0.002, 0, 0] });
  roundedBox(TEAL, 0, H - 0.035, roofCenter, W - 0.04, 0.07, 0.14, 0.025, simpleRound);
  const roofY = (z) => eaveY + roofRise * (1 - Math.abs(z - roofCenter) / (roofDepth / 2)) + 0.052;
  for (let x = -5.1; x <= 5.11; x += 1.02) for (const side of [-1, 1]) {
    const z0 = roofCenter + side * 0.15, z1 = roofCenter + side * (roofDepth / 2 - 0.10);
    beam(NAVY, [x, roofY(z0) + 0.007, z0], [x, roofY(z1) + 0.007, z1], 0.024);
  }
  for (const z of [3.445, -D / 2 + 0.055]) box(TEAL, 0, eaveY - 0.025, z, W - 0.03, 0.12, 0.095);

  // Offset one-storey reception extension and two display windows, as in the source building.
  const wingW = 6.5122;
  roundedBox(STONE, ex, 0.09, 3.62, wingW + 0.15, 0.18, 1.91, 0.035, simpleRound);
  box(WALL, ex, 1.235, 3.64, wingW, 2.11, 1.62, { uv: 1.6, res: 1.2 });
  box(TILE, ex, 0.36, 4.465, wingW, 0.36, 0.045, { uv: 1.2 });
  roundedBox(IVORY, ex, 2.35, 3.63, 6.91, 0.16, 1.90, 0.025, simpleRound);
  box(ROOF, ex, 2.439, 3.60, 6.66, 0.025, 1.66, { uv: 3.5 });
  for (const x of [ex - 3.40, ex + 3.40]) box(IVORY, x, 2.51, 3.63, 0.09, 0.23, 1.90);

  const frontWindow = (x, reception = false) => {
    box(NAVY, x, 1.28, 4.483, 1.78, 1.34, 0.045);
    const scene = decal(ROOM, x, 1.28, 4.509, 1.62, 1.19, '+z');
    scene.uvs = scene.uvs.map((v, i) => i % 2 ? (v + (reception ? 1 : 0)) / 2 : v);
    for (const xx of [x - 0.87, x + 0.87]) box(IVORY, xx, 1.28, 4.535, 0.075, 1.39, 0.10);
    for (const y of [0.605, 1.955]) box(IVORY, x, y, 4.535, 1.81, 0.075, 0.10);
    box(IVORY, x, 1.28, 4.535, 0.045, 1.30, 0.065);
    box(IVORY, x, 1.50, 4.535, 1.72, 0.04, 0.065);
    roundedBox(STONE, x, 0.54, 4.56, 1.95, 0.10, 0.24, 0.022, simpleRound);
  };
  frontWindow(ex - 1.96, true); frontWindow(ex + 1.96);

  // Door face is exactly the specified entrance plane. Steps and pull bar sit immediately outside it.
  box(IVORY, ex, 1.19, ez - 0.09, 1.09, 2.02, 0.12);
  decal(GLASS, ex, 1.20, ez, 0.91, 1.84, '+z');
  for (const x of [ex - 0.485, ex, ex + 0.485]) box(TEAL, x, 1.20, ez + 0.018, 0.045, 1.92, 0.035);
  for (const y of [0.26, 1.02, 2.15]) box(TEAL, ex, y, ez + 0.02, 0.98, 0.055, 0.04);
  for (const x of [ex - 0.12, ex + 0.12]) box(METAL, x, 1.14, ez + 0.07, 0.035, 0.35, 0.045);
  atlas(ex, 1.63, ez + 0.028, 0.46, 0.093, [342, 178, 170, 34]);
  roundedBox(STONE, ex, 0.075, 4.77, 1.44, 0.15, 0.46, 0.03, simpleRound);
  box(NAVY, ex, 0.157, 4.73, 0.93, 0.014, 0.28);
  for (const x of [ex - 0.67, ex + 0.67]) {
    box(NAVY, x, 1.98, ez - 0.05, 0.17, 0.30, 0.18);
    roundedBox(BUTTER, x, 1.98, ez + 0.053, 0.115, 0.20, 0.085, 0.025, simpleRound);
  }

  // Low canopy retains the original long front projection and gets a quiet striped fabric face.
  const awningDepth = 0.58, awningAngle = 10;
  const awningZ = D / 2 - awningDepth / 2 * Math.cos(awningAngle * Math.PI / 180) - 0.03 * Math.sin(awningAngle * Math.PI / 180);
  for (let i = 0; i < 14; i++) {
    const stripeW = 6.76 / 14;
    transform(box(i % 2 ? IVORY : MINT, ex - 3.38 + stripeW * (i + 0.5), 2.34, awningZ, stripeW, 0.06, awningDepth), { rotX: awningAngle, about: [ex, 2.34, awningZ] });
  }
  box(TEAL, ex, 2.25, D / 2 - 0.025, 6.80, 0.15, 0.05);
  for (const x of [ex - 3.1, ex + 3.1]) beam(TEAL, [x, 2.02, 4.49], [x, 2.27, 4.94], 0.04);

  // Big original-position Korean name sign, with a real depth and mounting legs.
  for (const x of [ex - 2.15, ex + 2.15]) box(METAL, x, 2.78, 4.35, 0.06, 0.69, 0.08);
  roundedBox(IVORY, ex, 3.08, 4.39, 5.78, 1.05, 0.16, 0.05, simpleRound);
  atlas(ex, 3.08, 4.475, 5.61, 0.91, [0, 0, 512, 100]);
  box(TEAL, 3.43, 2.47, 3.325, 1.52, 1.60, 0.065);
  atlas(3.43, 2.47, 3.363, 1.41, 1.48, [0, 108, 176, 148]);
  box(NAVY, ex + 0.77, 1.76, 4.4775, 0.40, 0.17, 0.10);
  atlas(ex + 0.77, 1.76, 4.533, 0.36, 0.132, [342, 108, 170, 62]);

  const sideWindow = (side, z, material = ROOM) => {
    const x = side * 5.413;
    box(NAVY, x, 2.43, z, 0.04, 0.96, 1.64);
    const scene = decal(material, x + side * 0.027, 2.43, z, 1.48, 0.80, side > 0 ? '+x' : '-x');
    if (material === ROOM) scene.uvs = scene.uvs.map((v, i) => i % 2 ? v / 2 : v);
    for (const zz of [z - 0.82, z + 0.82]) box(IVORY, x + side * 0.05, 2.43, zz, 0.09, 1.02, 0.065);
    for (const y of [1.95, 2.91]) box(IVORY, x + side * 0.05, y, z, 0.09, 0.065, 1.71);
    box(IVORY, x + side * 0.06, 2.43, z, 0.09, 0.94, 0.045);
    box(STONE, x + side * 0.055, 1.875, z, 0.18, 0.09, 1.84);
  };
  for (const z of [1.68, -0.75, -3.18]) { sideWindow(1, z); sideWindow(-1, z, GLASS); }
  for (const z of [1.68, -0.75, -3.18]) {
    box(TILE, 5.422, 1.07, z, 0.045, 0.66, 1.80, { uv: 1.2 });
    for (const [i, color] of [[0, MINT], [1, IVORY], [2, TEAL]]) box(color, 5.452, 1.00 + i * 0.12, z, 0.035, 0.055, 1.46 - i * 0.14);
  }

  // Rear clerestory and firmly wall-mounted extraction grilles.
  for (const x of [-3.4, 0, 3.4]) {
    box(IVORY, x, 2.73, -4.835, 1.62, 0.79, 0.08);
    decal(GLASS, x, 2.73, -4.88, 1.46, 0.64, '-z');
    box(IVORY, x, 2.73, -4.895, 0.045, 0.68, 0.04);
    box(STONE, x, 2.29, -4.87, 1.78, 0.08, 0.18);
  }
  for (const x of [-2.2, 2.2]) {
    box(IVORY, x, 1.25, -4.865, 1.16, 0.72, 0.13);
    box(NAVY, x, 1.25, -4.930, 1.02, 0.60, 0.025);
    for (let i = 0; i < 6; i++) box(METAL, x, 0.995 + i * 0.10, -4.958, 0.99, 0.045, 0.035);
  }
  for (const x of [-5.24, 5.24]) {
    cylinder(TEAL, x, 2.055, -4.89, 0.045, 3.76, { seg: 8, res: 4 });
    for (const y of [0.60, 2.00, 3.43]) box(METAL, x, y, -4.86, 0.13, 0.045, 0.12);
    cylinder(TEAL, x, 0.18, -4.91, 0.06, 0.15, { axis: 'z', seg: 8, res: 1 });
  }

  // Pool plant room equipment: rooftop water tank and low capped extractor, below the original ridge.
  const tankX = -3.85, tankZ = 2.30, tankBase = roofY(tankZ) + 0.01;
  for (const x of [tankX - 0.26, tankX + 0.26]) for (const z of [tankZ - 0.25, tankZ + 0.25]) {
    const foot = roofY(z) - 0.045, top = tankBase + 0.05;
    if (top > foot) box(METAL, x, (top + foot) / 2, z, 0.055, top - foot, 0.055);
  }
  box(METAL, tankX, tankBase + 0.025, tankZ, 0.86, 0.05, 0.76);
  cylinder(METAL, tankX, tankBase + 0.27, tankZ, 0.35, 0.48, { seg: 10, res: 1 });
  for (const y of [tankBase + 0.10, tankBase + 0.43]) cylinder(IVORY, tankX, y, tankZ, 0.36, 0.035, { seg: 10, res: 1 });
  cylinder(TEAL, tankX, tankBase + 0.52, tankZ, 0.36, 0.045, { seg: 10, res: 1 });
  const ventZ = -3.72, ventY = roofY(ventZ);
  box(METAL, 3.60, ventY + 0.12, ventZ, 0.41, 0.24, 0.43);
  box(NAVY, 3.60, ventY + 0.245, ventZ, 0.46, 0.055, 0.47);
  roundedBox(IVORY, 3.60, ventY + 0.30, ventZ, 0.60, 0.08, 0.59, 0.025, simpleRound);

  // Outdoor condenser with visible fan, grille and two steel wall brackets.
  const acX = 4.65;
  for (const x of [acX - 0.30, acX + 0.30]) { box(METAL, x, 0.66, 3.54, 0.05, 0.08, 0.48); box(METAL, x, 0.77, 3.34, 0.05, 0.28, 0.05); }
  roundedBox(IVORY, acX, 1.00, 3.56, 0.90, 0.60, 0.43, 0.04, simpleRound);
  cylinder(NAVY, acX - 0.13, 1.00, 3.781, 0.22, 0.016, { axis: 'z', seg: 12, res: 1 });
  cylinder(METAL, acX - 0.13, 1.00, 3.796, 0.055, 0.024, { axis: 'z', seg: 8, res: 1 });
  for (const angle of [0, 60, 120]) transform(box(METAL, acX - 0.13, 1.00, 3.81, 0.37, 0.016, 0.018), { rotZ: angle, about: [acX - 0.13, 1.00, 3.81] });
  for (let i = 0; i < 5; i++) box(METAL, acX + 0.28, 0.82 + i * 0.085, 3.789, 0.14, 0.022, 0.03);
  beam(IVORY, [5.13, 0.43, 3.36], [5.13, 1.20, 3.36], 0.06);

  // A small, genuinely open lifebuoy hung on the hall wall beside the pool-class sign.
  const buoyX = 2.15, buoyY = 1.85, buoyZ = 3.40, buoyInner = 0.15;
  box(METAL, buoyX, 2.17, 3.35, 0.05, 0.12, 0.10);
  const buoy = cylinder(CLAY, buoyX, buoyY, buoyZ, 0.27, 0.075, { axis: 'z', seg: 16, res: 1 });
  for (let i = 0; i < buoy.positions.length; i += 3) {
    if (Math.hypot(buoy.positions[i] - buoyX, buoy.positions[i + 1] - buoyY) < 0.01) {
      const angle = (i / 3 % 17) / 16 * Math.PI * 2;
      buoy.positions[i] = buoyX + Math.cos(angle) * buoyInner;
      buoy.positions[i + 1] = buoyY + Math.sin(angle) * buoyInner;
    }
  }
  const lining = cylinder(CLAY, buoyX, buoyY, buoyZ, buoyInner, 0.075, { axis: 'z', seg: 16, res: 1, caps: false });
  lining.normals = lining.normals.map((v) => -v);
  for (let i = 0; i < lining.indices.length; i += 3) [lining.indices[i + 1], lining.indices[i + 2]] = [lining.indices[i + 2], lining.indices[i + 1]];
  for (const side of [-1, 1]) {
    box(IVORY, buoyX + side * 0.213, buoyY, buoyZ + 0.004, 0.115, 0.075, 0.085);
    box(IVORY, buoyX, buoyY + side * 0.213, buoyZ + 0.004, 0.075, 0.115, 0.085);
  }

  // Solid timber waiting bench on four feet, clear of the front entrance.
  for (const x of [2.52, 3.76]) for (const z of [3.87, 4.25]) box(NAVY, x, 0.23, z, 0.07, 0.46, 0.07);
  for (let i = 0; i < 3; i++) roundedBox(OAK, 3.14, 0.48, 3.86 + i * 0.15, 1.65, 0.07, 0.12, 0.02, simpleRound);
  for (const x of [2.52, 3.76]) box(NAVY, x, 0.73, 3.85, 0.05, 0.55, 0.05);
  for (const y of [0.73, 0.91]) box(OAK, 3.14, y, 3.84, 1.65, 0.14, 0.055);

  const plant = (x, z, radius = 0.21) => {
    cylinder(CLAY, x, 0.20, z, radius, 0.40, { seg: 8, res: 1 });
    cylinder(STONE, x, 0.39, z, radius + 0.025, 0.055, { seg: 8, res: 1 });
    cylinder(SOIL, x, 0.424, z, radius - 0.025, 0.015, { seg: 8, res: 1 });
    for (const [dx, dz, y, material] of [[-0.075, 0, 0.64, SAGE], [0.085, 0.03, 0.69, TEAL], [0, -0.07, 0.82, SAGE]]) {
      const leaf = cylinder(material, x + dx, y, z + dz, 0.16, 0.43, { seg: 6, res: 0.15 });
      for (let i = 0; i < leaf.positions.length; i += 3) {
        const t = (leaf.positions[i + 1] - (y - 0.215)) / 0.43;
        const taper = Math.max(0.15, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) + 0.15);
        leaf.positions[i] = x + dx + (leaf.positions[i] - x - dx) * taper;
        leaf.positions[i + 2] = z + dz + (leaf.positions[i + 2] - z - dz) * taper;
      }
    }
  };
  plant(-4.86, 4.72); plant(4.81, 4.45);

  // Small wayfinding notice and recycling bin are reachable beside the lobby, without blocking the steps.
  box(TEAL, 1.94, 0.33, 4.40, 0.40, 0.66, 0.39);
  roundedBox(IVORY, 1.94, 0.69, 4.40, 0.46, 0.09, 0.44, 0.035, simpleRound);
  box(NAVY, 1.94, 0.747, 4.40, 0.25, 0.025, 0.16);
  for (const x of [0.91, 1.37]) box(OAK, x, 0.61, 4.70, 0.045, 1.22, 0.06);
  roundedBox(OAK, 1.14, 0.93, 4.72, 0.70, 0.87, 0.08, 0.035, simpleRound);
  atlas(1.14, 0.93, 4.765, 0.61, 0.75, [184, 108, 150, 148]);

  return {
    materials,
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await metalTexture(P.navy, { size: 256 }),
      await tileTexture(P.mint, { count: 5, size: 256 }),
      await glassTexture({ tint: P.sky, size: 128 }),
      await drawing(poolInterior(), 256, 256),
      await drawing(signAtlas(), 512, 256),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.44 },
  };
}
