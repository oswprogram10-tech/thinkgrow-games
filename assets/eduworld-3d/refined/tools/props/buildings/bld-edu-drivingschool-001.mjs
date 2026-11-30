// Retain the original two-storey school, flat roof, giant signal, toy car and side practice road.
import { box, roundedBox, cylinder as kitCylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, brickTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const css = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, hex(c)]));
const smallRound = { seg: 1, res: 10 };
const linear = value => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
// The kit's z-axis cylinder swaps two axes. Restore outward winding locally.
function cylinder(material, x, y, z, r, h, options = {}) {
  const p = kitCylinder(material, x, y, z, r, h, options);
  if (options.axis === 'z') {
    for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  }
  return p;
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.cream, { size: 128 }),
    await concreteTexture(P.steel, { size: 128, joint: 0.5 }),
    await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory }),
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 9, mortar: P.cream }),
  ];
  const materials = [];
  const mat = (name, color, texture) => {
    const i = materials.length;
    materials.push({ name, ...(color ? { color: [...color.map(linear), 1] } : {}), ...(texture !== undefined ? { texture } : {}) });
    return i;
  };
  const WALL = mat('Warm cream fine render', null, 0);
  const PAVING = mat('Jointed concrete paving', null, 1);
  const GLASS = mat('Opaque reflected classroom glass', null, 2);
  const WOOD = mat('Oak bench slats', null, 3);
  const BRICK = mat('Sand brick plinth', null, 4);
  const INK = mat('Soft charcoal metal and tyres', P.charcoal);
  const NAVY = mat('Muted navy roof and frames', P.navy);
  const WHITE = mat('Warm white road paint and trim', P.ivory);
  const MINT = mat('Mint painted trim', P.mint);
  const TEAL = mat('Teal doors and fittings', P.teal);
  const BUTTER = mat('Butter yellow safety markings', P.butter);
  const CLAY = mat('Clay red safety accents', P.clay);
  const SAGE = mat('Sage leaves and signal', P.sage);
  const PEACH = mat('Terracotta planters', P.peach);
  const STEEL = mat('Galvanized steel fixtures', P.steel);
  const SKY = mat('Sky blue toy car glazing', P.sky);

  const glass = textures[2].data.toString('base64');
  // A single shared drawing atlas: the large Korean fascia, classroom interiors and small safety labels.
  textures.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs><pattern id="glass" width="1" height="1" patternContentUnits="objectBoundingBox"><image href="data:image/jpeg;base64,${glass}" width="1" height="1" preserveAspectRatio="none"/></pattern></defs>
    <rect width="512" height="512" fill="${css.ivory}"/>
    <rect x="4" y="4" width="504" height="104" rx="13" fill="${css.ivory}" stroke="${css.teal}" stroke-width="7"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${css.navy}">
      <text x="256" y="48" font-size="43" font-weight="bold">주니어 드라이빙 스쿨</text>
      <text x="256" y="91" font-size="32">교통안전 체험관</text>
    </g>
    <g transform="translate(0 120)">
      <rect width="248" height="152" fill="url(#glass)"/>
      <rect x="22" y="31" width="203" height="82" rx="6" fill="${css.cream}"/>
      <path d="M30 94H218M67 45V100M155 45V100" stroke="${css.sand}" stroke-width="5"/>
      <rect x="42" y="48" width="68" height="39" rx="4" fill="${css.navy}"/>
      <path d="M51 80L66 55H83L102 80M75 58V65M75 71V78" fill="none" stroke="${css.butter}" stroke-width="4"/>
      <rect x="133" y="53" width="61" height="34" rx="5" fill="${css.mint}"/>
      <circle cx="148" cy="92" r="15" fill="${css.charcoal}"/><circle cx="148" cy="92" r="9" fill="${css.steel}"/>
      <circle cx="189" cy="92" r="15" fill="${css.charcoal}"/><circle cx="189" cy="92" r="9" fill="${css.steel}"/>
      <rect x="27" y="116" width="199" height="9" fill="${css.sand}"/>
      <rect x="40" y="125" width="9" height="24" fill="${css.navy}"/><rect x="201" y="125" width="9" height="24" fill="${css.navy}"/>
      <path d="M12 0L12 152M239 0V152" stroke="${css.ivory}" stroke-width="15"/>
      <path d="M29 2L6 76M104 0L66 121" stroke="${css.white}" stroke-width="8" opacity=".24"/>
    </g>
    <g transform="translate(264 120)">
      <rect width="248" height="152" fill="url(#glass)"/>
      <rect x="24" y="20" width="201" height="100" rx="4" fill="${css.cream}"/>
      <rect x="44" y="35" width="53" height="70" rx="5" fill="${css.navy}"/>
      <circle cx="70" cy="49" r="9" fill="${css.clay}"/><circle cx="70" cy="71" r="9" fill="${css.butter}"/><circle cx="70" cy="93" r="9" fill="${css.sage}"/>
      <path d="M123 101H211M123 83H211M123 65H211" stroke="${css.navy}" stroke-width="11"/>
      <path d="M132 61L165 21L200 61Z" fill="${css.butter}" stroke="${css.clay}" stroke-width="6"/>
      <text x="165" y="54" font-family="sans-serif" font-size="25" text-anchor="middle" fill="${css.navy}">!</text>
      <rect x="35" y="124" width="180" height="8" fill="${css.teal}"/>
      <path d="M12 0V152M239 0V152" stroke="${css.ivory}" stroke-width="15"/>
      <path d="M105 0L64 120M180 0L140 120" stroke="${css.white}" stroke-width="8" opacity=".22"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="4" y="288" width="172" height="52" rx="8" fill="${css.teal}"/><text x="90" y="323" font-size="27" fill="${css.ivory}">체험관 입구</text>
      <rect x="188" y="288" width="94" height="52" rx="6" fill="${css.navy}"/><text x="235" y="324" font-family="sans-serif" font-size="32" fill="${css.ivory}">12-3</text>
      <rect x="292" y="284" width="104" height="104" fill="${css.clay}"/><path d="M320 289H369L391 311V361L369 383H320L298 361V311Z" fill="none" stroke="${css.ivory}" stroke-width="5"/><text x="344" y="348" font-size="34" fill="${css.ivory}">정지</text>
      <rect x="406" y="284" width="102" height="104" rx="6" fill="${css.cream}" stroke="${css.teal}" stroke-width="5"/><text x="457" y="320" font-size="22" fill="${css.navy}">어린이</text><text x="457" y="348" font-size="22" fill="${css.navy}">보호구역</text><text x="457" y="377" font-family="sans-serif" font-size="24" fill="${css.clay}">30</text>
      <rect x="4" y="350" width="276" height="62" rx="7" fill="${css.butter}"/><text x="142" y="378" font-size="23" fill="${css.navy}">멈추고 · 살피고 · 건너요</text><text x="142" y="402" font-size="17" fill="${css.navy}">어린이 교통안전 교육</text>
      <rect x="4" y="424" width="276" height="80" rx="7" fill="${css.mint}"/><text x="142" y="455" font-size="27" fill="${css.navy}">교통안전 체험관</text><text x="142" y="487" font-size="23" fill="${css.navy}">안전한 우리 동네</text>
      <rect x="294" y="400" width="100" height="104" fill="${css.steel}"/>
      <circle cx="344" cy="452" r="41" fill="${css.navy}"/><circle cx="344" cy="452" r="34" fill="${css.warmGrey}"/>
      <path d="M344 418C370 416 375 450 347 448C361 469 344 491 340 457C317 476 300 444 337 446C317 426 339 411 344 444" fill="${css.steel}"/>
      <circle cx="344" cy="452" r="6" fill="${css.navy}"/>
      <rect x="406" y="400" width="102" height="104" rx="7" fill="${css.ivory}" stroke="${css.teal}" stroke-width="5"/><text x="457" y="431" font-size="20" fill="${css.navy}">오늘도</text><text x="457" y="459" font-size="22" fill="${css.navy}">안전운전</text><text x="457" y="488" font-size="18" fill="${css.teal}">체험 수업 중</text>
    </g>
  </svg>`, 512, 512));
  const ART = mat('Korean school and safety drawing atlas', null, 5);
  function sign(rect, x, y, z, w, h, facing = '+z') {
    const p = decal(ART, x, y, z, w, h, facing);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 512;
      p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 512;
    }
    return p;
  }
  const R = {
    name: [0, 0, 512, 112], simulator: [0, 120, 248, 152], lesson: [264, 120, 248, 152],
    entrance: [4, 288, 172, 52], number: [188, 288, 94, 52], stop: [292, 284, 104, 104],
    zone: [406, 284, 102, 104], crossing: [4, 350, 276, 62], back: [4, 424, 276, 80],
    fan: [294, 400, 100, 104], open: [406, 400, 102, 104],
  };

  // Full catalogue footprint. The original's road remains on the right of the school.
  box(PAVING, 0, 0.07, 0, row.w, 0.14, row.d, { uv: 1.2 });
  box(WHITE, -0.67, 0.17, -0.08, 3.86, 0.06, 4.56);
  box(INK, 1.94, 0.151, -0.02, 1.28, 0.022, 4.70);
  for (const x of [1.34, 2.54]) box(WHITE, x, 0.165, -0.02, 0.035, 0.008, 4.66);
  for (const z of [-1.94, -1.12, 0.62, 1.69, 2.1]) box(BUTTER, 1.95, 0.168, z, 0.065, 0.01, 0.36);
  for (let i = 0; i < 5; i++) box(WHITE, 1.47 + i * 0.23, 0.17, 1.13, 0.14, 0.012, 0.62);
  box(WHITE, 1.94, 0.168, 0.63, 1.13, 0.01, 0.065);

  // Two compact storeys, a brick splash course, and the original three-colour belt.
  box(BRICK, -0.57, 0.36, -0.31, 3.54, 0.32, 3.48, { uv: 1.3 });
  box(WALL, -0.57, 1.93, -0.31, 3.5, 3.02, 3.44, { uv: 1.5, res: 0.7 });
  for (const [y, material] of [[2.19, SAGE], [2.27, BUTTER], [2.35, CLAY]]) {
    box(material, -0.57, y, -0.31, 3.59, 0.065, 3.53);
  }
  for (const x of [-2.27, 1.13]) box(WHITE, x, 1.4, 1.429, 0.13, 1.81, 0.06);
  roundedBox(NAVY, -0.57, 3.48, -0.31, 3.82, 0.18, 3.72, 0.045, smallRound);
  box(INK, -0.57, 3.58, -0.31, 3.58, 0.03, 3.48);
  // Low parapet coping, no change to the recognizable flat roof.
  for (const x of [-2.38, 1.24]) box(STEEL, x, 3.6, -0.31, 0.09, 0.06, 3.52);
  box(STEEL, -0.57, 3.6, -2.08, 3.7, 0.06, 0.09);

  function window(x, y, z, w, h, facing, room) {
    const alongX = facing === '+z' || facing === '-z';
    const normal = facing === '+z' || facing === '+x' ? 1 : -1;
    const local = (dx, dy, dz, bw, bh, bd, material) => box(material,
      x + (alongX ? dx : dz * normal), y + dy, z + (alongX ? dz * normal : dx),
      alongX ? bw : bd, bh, alongX ? bd : bw);
    local(0, 0, 0, w + 0.12, h + 0.12, 0.07, NAVY);
    decal(GLASS, x + (alongX ? 0 : 0.043 * normal), y, z + (alongX ? 0.043 * normal : 0), w, h, facing);
    if (room) sign(room, x + (alongX ? 0 : 0.046 * normal), y, z + (alongX ? 0.046 * normal : 0), w, h, facing);
    for (const dx of [-w / 2, w / 2]) local(dx, 0, 0.057, 0.045, h + 0.04, 0.045, WHITE);
    for (const dy of [-h / 2, h / 2]) local(0, dy, 0.057, w + 0.045, 0.045, 0.045, WHITE);
    local(0, -h / 2 - 0.073, 0.08, w + 0.23, 0.075, 0.24, STEEL);
    local(0, 0, 0.06, 0.035, h, 0.035, TEAL);
  }
  window(-1.55, 1.27, 1.432, 1.08, 1.24, '+z', R.simulator);
  window(0.73, 1.28, 1.432, 0.55, 1.2, '+z', R.lesson);
  for (const x of [-1.58, 0.41]) window(x, 3.02, 1.432, 0.82, 0.59, '+z');
  for (const z of [-1.29, 0.36]) window(1.201, 1.31, z, 1.12, 1.2, '+x', R.lesson);
  for (const x of [-1.53, 0.38]) window(x, 2.92, -2.038, 0.83, 0.64, '-z');
  window(-2.341, 1.34, -1.05, 1.4, 1.19, '-x', R.simulator);

  // Central entrance lands on the supplied (0,+d/2) entrance, connected to the older front wall.
  box(MINT, 0, 1.14, 1.9, 1.17, 1.87, 1.02);
  box(NAVY, 0, 1.2, 2.418, 1.04, 1.91, 0.035);
  decal(GLASS, 0, 1.23, 2.439, 0.86, 1.65, '+z');
  for (const x of [-0.46, 0.46]) box(WHITE, x, 1.21, 2.444, 0.045, 1.8, 0.012);
  for (const y of [0.34, 1.22, 2.1]) box(WHITE, 0, y, 2.444, 0.95, 0.045, 0.012);
  box(TEAL, 0, 0.48, 2.446, 0.9, 0.23, 0.008);
  box(STEEL, 0.24, 1.11, 2.448, 0.24, 0.045, 0.004);
  sign(R.open, -0.1, 1.6, 2.448, 0.38, 0.39);
  box(PAVING, 0, 0.225, 2.22, 1.32, 0.05, 0.46);
  box(NAVY, 0, 0.265, 2.24, 1.13, 0.03, 0.35);
  roundedBox(BUTTER, 0, 2.22, 2.01, 1.4, 0.12, 0.84, 0.035, smallRound);
  for (let i = 0; i < 6; i++) box(WHITE, -0.55 + i * 0.22, 2.286, 2.01, 0.1, 0.008, 0.77);
  sign(R.entrance, -0.12, 2.223, 2.437, 0.91, 0.11);
  sign(R.number, 0.53, 2.223, 2.437, 0.28, 0.11);
  for (const x of [-0.49, 0.49]) box(TEAL, x, 2.06, 1.82, 0.055, 0.21, 0.52);
  box(NAVY, -0.57, 2.275, 1.482, 3.5, 0.63, 0.13);
  sign(R.name, -0.57, 2.275, 1.551, 3.4, 0.59);
  box(TEAL, -0.72, 1.72, 1.5, 0.18, 0.25, 0.09);
  box(BUTTER, -0.72, 1.73, 1.558, 0.12, 0.16, 0.05);
  box(NAVY, -0.72, 1.86, 1.55, 0.23, 0.045, 0.17);

  // The oversized rooftop traffic signal is the original building's landmark silhouette.
  box(NAVY, -0.24, 3.65, -1.06, 0.65, 0.13, 0.6);
  cylinder(INK, -0.24, 3.83, -1.06, 0.115, 0.3, { seg: 8, res: 2 });
  roundedBox(BUTTER, -0.24, 4.88, -1.06, 0.77, 1.96, 0.4, 0.065, smallRound);
  roundedBox(INK, -0.24, 4.88, -0.849, 0.59, 1.76, 0.06, 0.055, smallRound);
  for (const [y, material] of [[5.43, CLAY], [4.88, BUTTER], [4.33, SAGE]]) {
    cylinder(material, -0.24, y, -0.794, 0.198, 0.055, { axis: 'z', seg: 12, res: 2 });
    box(INK, -0.24, y + 0.223, -0.763, 0.46, 0.055, 0.17);
  }
  box(STEEL, -0.24, 4.73, -1.268, 0.46, 1.28, 0.02);
  for (let i = 0; i < 4; i++) box(NAVY, -0.24, 4.4 + i * 0.12, -1.281, 0.27, 0.025, 0.014);

  // Friendly roof display car: soft red body, glazed cabin, four tyres, lamps and a learner badge.
  const carX = -0.56, carZ = 0.55;
  box(STEEL, carX, 3.64, carZ, 1.43, 0.1, 0.97);
  roundedBox(CLAY, carX, 3.94, carZ, 1.3, 0.4, 0.7, 0.09, smallRound);
  roundedBox(SKY, carX - 0.07, 4.23, carZ, 0.75, 0.42, 0.61, 0.065, smallRound);
  roundedBox(WHITE, carX - 0.07, 4.46, carZ, 0.88, 0.08, 0.69, 0.025, smallRound);
  for (const x of [-0.92, -0.16]) for (const z of [carZ - 0.37, carZ + 0.37]) {
    cylinder(INK, x, 3.81, z, 0.18, 0.105, { axis: 'z', seg: 10, res: 2 });
    cylinder(BUTTER, x, 3.81, z + (z > carZ ? 0.056 : -0.056), 0.095, 0.014, { axis: 'z', seg: 8, res: 2 });
  }
  for (const z of [carZ - 0.22, carZ + 0.22]) box(BUTTER, carX + 0.658, 3.99, z, 0.022, 0.13, 0.15);
  box(WHITE, carX + 0.67, 3.84, carZ, 0.05, 0.08, 0.63);
  box(WHITE, carX - 0.12, 4.55, carZ, 0.27, 0.11, 0.17);
  box(TEAL, carX - 0.15, 4.558, carZ + 0.09, 0.025, 0.08, 0.01);
  box(TEAL, carX - 0.12, 4.527, carZ + 0.09, 0.08, 0.022, 0.01);

  // Street teaching props remain in the small practice lane.
  function cone(x, z) {
    roundedBox(CLAY, x, 0.205, z, 0.32, 0.07, 0.32, 0.025, smallRound);
    const p = cylinder(CLAY, x, 0.408, z, 0.12, 0.34, { seg: 8, res: 2 });
    for (let i = 0; i < p.positions.length; i += 3) {
      const t = (p.positions[i + 1] - 0.238) / 0.34, factor = 1 - t * 0.8;
      p.positions[i] = x + (p.positions[i] - x) * factor;
      p.positions[i + 2] = z + (p.positions[i + 2] - z) * factor;
    }
    cylinder(WHITE, x, 0.425, z, 0.069, 0.05, { seg: 8, res: 2 });
  }
  cone(2.32, 1.91); cone(1.55, -0.25);
  cylinder(NAVY, 2.37, 0.86, 0.66, 0.031, 1.4, { seg: 8, res: 2 });
  const stop = cylinder(CLAY, 2.37, 1.53, 0.66, 0.28, 0.065, { axis: 'z', seg: 8, res: 2 });
  transform(stop, { rotZ: 22.5, about: [2.37, 1.53, 0.66] });
  sign(R.stop, 2.37, 1.53, 0.698, 0.49, 0.49);
  box(TEAL, 1.268, 2.36, -0.4, 0.08, 0.85, 0.77);
  sign(R.zone, 1.313, 2.36, -0.4, 0.71, 0.73, '+x');

  // Service-side detail, all fixed to the building or paving.
  for (const x of [-2.4, 1.24]) {
    cylinder(STEEL, x, 1.84, -1.9, 0.04, 3.35, { seg: 8, res: 4 });
    for (const y of [0.65, 1.7, 2.75]) box(NAVY, x, y, -1.9, 0.18, 0.055, 0.12);
    box(STEEL, x, 0.22, -1.83, 0.09, 0.08, 0.18);
  }
  box(STEEL, -1.34, 1.17, -2.17, 0.91, 0.6, 0.24);
  sign(R.fan, -1.34, 1.18, -2.296, 0.51, 0.51, '-z');
  for (const x of [-1.7, -0.98]) box(NAVY, x, 0.82, -2.145, 0.055, 0.12, 0.35);
  box(STEEL, -1.04, 3.78, -1.1, 0.52, 0.37, 0.46);
  roundedBox(NAVY, -1.04, 4.005, -1.1, 0.65, 0.09, 0.58, 0.025, smallRound);
  for (let i = 0; i < 3; i++) box(INK, -1.04, 3.72 + i * 0.075, -0.862, 0.38, 0.025, 0.02);
  box(TEAL, 0.17, 1.82, -2.054, 1.61, 0.51, 0.05);
  sign(R.back, 0.17, 1.82, -2.084, 1.55, 0.45, '-z');
  box(NAVY, 0.17, 1.1, -2.054, 1.24, 0.31, 0.05);
  sign(R.crossing, 0.17, 1.1, -2.084, 1.18, 0.265, '-z');

  // A small waiting bench, two plants, and a lidded bin on the paved left edge.
  for (const z of [0.5, 0.68, 0.86]) box(WOOD, -1.72, 0.59, z + 1.11, 0.95, 0.07, 0.13);
  for (const x of [-2.09, -1.35]) {
    box(NAVY, x, 0.39, 1.78, 0.06, 0.38, 0.44);
    box(NAVY, x, 0.74, 1.58, 0.055, 0.8, 0.055);
  }
  for (const y of [0.86, 1.04]) box(WOOD, -1.72, y, 1.58, 0.95, 0.12, 0.05);
  function plant(x, z) {
    cylinder(PEACH, x, 0.38, z, 0.19, 0.36, { seg: 8, res: 2 });
    cylinder(CLAY, x, 0.58, z, 0.205, 0.055, { seg: 8, res: 2 });
    cylinder(INK, x, 0.607, z, 0.15, 0.008, { seg: 8, res: 2 });
    for (const [dx, dy, dz] of [[-0.1, 0.77, 0], [0.09, 0.81, -0.04], [0, 0.94, 0.04]]) {
      roundedBox(SAGE, x + dx, dy, z + dz, 0.24, 0.33, 0.25, 0.1, smallRound);
    }
  }
  plant(-2.28, 2.02); plant(0.94, 1.98);
  roundedBox(TEAL, 0.65, 0.45, -2.26, 0.43, 0.62, 0.28, 0.045, smallRound);
  box(NAVY, 0.65, 0.78, -2.26, 0.47, 0.055, 0.32);
  box(INK, 0.65, 0.68, -2.408, 0.2, 0.09, 0.015);

  return { materials, textures, bake: { rays: 48, far: 0.75, strength: 0.44 } };
}
