import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const GLASS = [0.3467040658, 0.6239603758, 0.5583403707, 1];
const linear = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (c) => [...c.map(linear), 1];
const font = 'WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif';
let sharedTextures;

async function bundleTextures() {
  if (sharedTextures) return sharedTextures;
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#34786f"/><rect x="7" y="7" width="498" height="114" rx="5" fill="none" stroke="#f0de9f" stroke-width="4"/>
    <path d="M22 100H490" stroke="#f0de9f" stroke-width="2"/><text x="256" y="62" text-anchor="middle" font-family="${font}" font-size="50" font-weight="700" fill="#fff8e8">동네상회</text>
    <text x="256" y="114" text-anchor="middle" font-family="${font}" font-size="20" fill="#fff2d0">생활용품 · 택배 · 따뜻한 차</text>
    <rect y="128" width="512" height="128" fill="#865548"/><rect x="7" y="135" width="498" height="114" rx="5" fill="none" stroke="#f4e8cf" stroke-width="4"/>
    <path d="M22 228H490" stroke="#f4e8cf" stroke-width="2"/><text x="256" y="190" text-anchor="middle" font-family="${font}" font-size="43" font-weight="700" fill="#fff8e8">골목생활점</text>
    <text x="256" y="242" text-anchor="middle" font-family="${font}" font-size="19" fill="#ffebc3">생활잡화 · 이웃 쉼터 · 2층 주택</text>
  </svg>`;
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f2df"/>
    <g font-family="${font}" text-anchor="middle">
      <rect x="3" y="3" width="122" height="58" rx="4" fill="#34786f"/><text x="64" y="29" font-size="21" font-weight="700" fill="#fff8e8">12-12</text><text x="64" y="49" font-size="11" fill="#fff0c9">동네상회</text>
      <rect x="131" y="3" width="122" height="58" rx="4" fill="#865548"/><text x="192" y="29" font-size="21" font-weight="700" fill="#fff8e8">12-13</text><text x="192" y="49" font-size="11" fill="#fff0c9">골목생활점</text>
      <rect x="3" y="67" width="122" height="78" rx="4" fill="#b6d8c9"/><text x="64" y="99" font-size="22" font-weight="700" fill="#254c49">영업중</text><text x="64" y="124" font-size="13" fill="#385e57">09:00–20:00</text>
      <rect x="131" y="67" width="122" height="78" rx="4" fill="#f0dea0"/><text x="192" y="99" font-size="22" font-weight="700" fill="#614b3d">2층 주택</text><text x="192" y="124" font-size="13" fill="#614b3d">조용히 이용해요</text>
      <rect x="3" y="151" width="122" height="102" rx="4" fill="#e6ede0"/><text x="64" y="191" font-size="20" font-weight="700" fill="#365c52">택배 접수</text><text x="64" y="220" font-size="15" fill="#5c7060">작은 동네 서비스</text>
      <rect x="131" y="151" width="122" height="102" rx="4" fill="#e8c5ae"/><text x="192" y="191" font-size="20" font-weight="700" fill="#68473f">골목 안내</text><text x="192" y="220" font-size="15" fill="#68473f">안녕하세요</text>
    </g>
  </svg>`;
  sharedTextures = [await drawing(sign, 512, 256), await drawing(labels, 256, 256)];
  return sharedTextures;
}

function patch(material, x, y, z, w, h, facing, rect, atlas) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, du, dv] = rect, [aw, ah] = atlas;
  p.uvs = [(u + 0.7) / aw, (v + dv - 0.7) / ah, (u + du - 0.7) / aw, (v + dv - 0.7) / ah,
    (u + du - 0.7) / aw, (v + 0.7) / ah, (u + 0.7) / aw, (v + 0.7) / ah];
  return p;
}

function hipRoof(material, x, eave, z, w, d, rise) {
  const corners = [[x - w / 2, eave, z - d / 2], [x + w / 2, eave, z - d / 2],
    [x + w / 2, eave, z + d / 2], [x - w / 2, eave, z + d / 2]];
  const ridgeL = [x - w / 4, eave + rise, z], ridgeR = [x + w / 4, eave + rise, z];
  const triangles = [[corners[0], ridgeL, ridgeR], [corners[0], ridgeR, corners[1]], [corners[1], ridgeR, corners[2]],
    [corners[2], ridgeR, ridgeL], [corners[2], ridgeL, corners[3]], [corners[3], ridgeL, corners[0]]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let tri of triangles) {
    const a = tri[1].map((v, k) => v - tri[0][k]), b = tri[2].map((v, k) => v - tri[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (n[1] < 0) { tri = [tri[0], tri[2], tri[1]]; n = n.map((v) => -v); }
    const length = Math.hypot(...n), start = positions.length / 3;
    for (const point of tri) { positions.push(...point); normals.push(...n.map((v) => v / length)); uvs.push(point[0], point[2]); }
    indices.push(start, start + 1, start + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - w / 2, eave, z - d / 2], max: [x + w / 2, eave + rise, z + d / 2] } });
}

function plant(M, x, z, scale = 1, flowering = false) {
  const potH = 0.34 * scale;
  roundedBox(M.pot, x, potH / 2, z, 0.34 * scale, potH, 0.32 * scale, 0.025 * scale, { seg: 1, res: 4 });
  box(M.soil, x, potH - 0.015, z, 0.26 * scale, 0.025 * scale, 0.24 * scale);
  for (const [dx, y, dz, sx, sz] of [[-0.09, 0.49, 0, 0.18, 0.12], [0.08, 0.58, 0.01, 0.18, 0.12], [0, 0.68, -0.02, 0.17, 0.12]]) {
    const leaf = roundedBox(M.leaf, x + dx * scale, y * scale, z + dz * scale, sx * scale, 0.12 * scale, sz * scale, 0.035 * scale, { seg: 1, res: 4 });
    if (flowering && y > 0.55) box(M.flower, x + dx * scale, (y + 0.08) * scale, z + dz * scale, 0.07 * scale, 0.045 * scale, 0.07 * scale);
    void leaf;
  }
}

function frontWindow(M, x, y, z, w, h, scene) {
  // The source panes are clean opaque teal. The sill and small display pieces
  // are offset in front, so neither the frame nor the display sits in the pane.
  box(M.glass, x, y, z + 0.014, w - 0.12, h - 0.12, 0.018);
  for (const sx of [-1, 1]) box(M.trim, x + sx * (w / 2 - 0.025), y, z + 0.055, 0.07, h + 0.07, 0.06);
  for (const sy of [-1, 1]) box(M.trim, x, y + sy * (h / 2 - 0.025), z + 0.055, w, 0.07, 0.06);
  box(M.trim, x, y, z + 0.055, 0.045, h - 0.10, 0.06);
  box(M.stone, x, y - h / 2 - 0.065, z + 0.08, w + 0.18, 0.09, 0.22);
  box(M.wood, x, y - h / 2 + 0.12, z + 0.22, w - 0.18, 0.035, 0.14);
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * 0.25;
    roundedBox(i === 1 ? M.goods : M.wood, px, y - h / 2 + 0.24, z + 0.22, 0.16, 0.20 + (i % 2) * 0.06, 0.12, 0.018, { seg: 1, res: 5 });
    box(M.light, px, y - h / 2 + 0.35, z + 0.23, 0.09, 0.045, 0.13);
  }
}

function sideWindow(M, x, y, z, w, h, side = 1) {
  box(M.glass, x + side * 0.014, y, z, 0.018, h - 0.12, w - 0.12);
  for (const sz of [-1, 1]) box(M.trim, x + side * 0.055, y, z + sz * (w / 2 - 0.025), 0.06, h + 0.07, 0.07);
  for (const sy of [-1, 1]) box(M.trim, x + side * 0.055, y + sy * (h / 2 - 0.025), z, 0.06, 0.07, w);
  box(M.stone, x + side * 0.08, y - h / 2 - 0.065, z, 0.22, 0.09, w + 0.18);
}

function frontDoor(M, row, front, coreWidth, expanded) {
  const { x, z: ez } = row.entrance, wallGap = ez - front, returnZ = (front + ez) / 2;
  for (const sx of [-1, 1]) box(M.wall, x + sx * 0.59, 1.03, returnZ, 0.14, 1.9, Math.max(0.16, wallGap + 0.16));
  box(M.trim, x, 2.01, returnZ, 1.32, 0.12, Math.max(0.16, wallGap + 0.16));
  for (const sx of [-1, 1]) box(M.trim, x + sx * 0.53, 1.04, ez - 0.05, 0.10, 2.04, 0.10);
  box(M.trim, x, 2.06, ez - 0.05, 1.16, 0.10, 0.10);
  box(M.door, x, 1.03, ez - 0.095, 0.91, 1.86, 0.055);
  box(M.glass, x, 1.47, ez - 0.035, 0.66, 0.83, 0.018);
  box(M.trim, x, 1.47, ez + 0.005, 0.045, 0.83, 0.035);
  box(M.trim, x, 1.04, ez + 0.005, 0.86, 0.045, 0.035);
  box(M.brass, x + 0.29, 1.02, ez + 0.018, 0.025, 0.28, 0.035);
  box(M.brass, x + 0.29, 1.16, ez + 0.018, 0.07, 0.035, 0.035);
  box(M.stone, x, 0.055, ez + 0.16, 1.34, 0.11, 0.38);
  box(M.stone, x, 0.13, ez + 0.05, 1.14, 0.09, 0.23);
  box(M.dark, x + 0.77, 1.77, front + 0.07, 0.15, 0.26, 0.08);
  roundedBox(M.light, x + 0.77, 1.77, front + 0.12, 0.09, 0.17, 0.035, 0.012, { seg: 1, res: 4 });
  const faceZ = front + 0.061;
  box(M.accent, x + 1.55, 1.72, faceZ - 0.015, 0.56, 0.43, 0.09);
  patch(M.label, x + 1.55, 1.72, faceZ + 0.033, 0.49, 0.35, '+z', [expanded ? 131 : 3, 3, 122, 58], [256, 256]);
  patch(M.label, x - 0.27, 1.67, ez + 0.014, 0.30, 0.18, '+z', expanded ? [131, 68, 122, 76] : [3, 68, 122, 76], [256, 256]);
  void coreWidth;
}

function backDoor(M, x, back) {
  box(M.trim, x, 1.04, back + 0.05, 1.02, 1.98, 0.10);
  box(M.door, x, 1.01, back + 0.105, 0.83, 1.82, 0.05);
  box(M.glass, x, 1.48, back + 0.071, 0.56, 0.70, 0.018);
  box(M.trim, x, 1.48, back + 0.04, 0.04, 0.72, 0.04);
  box(M.brass, x + 0.27, 1.01, back + 0.035, 0.025, 0.26, 0.035);
  box(M.stone, x, 0.06, back - 0.12, 1.08, 0.12, 0.25);
  box(M.trim, x - 0.67, 1.61, back + 0.055, 0.10, 0.22, 0.05);
  roundedBox(M.light, x - 0.67, 1.61, back + 0.09, 0.07, 0.13, 0.03, 0.01, { seg: 1, res: 4 });
}

function bench(M, x, z) {
  for (const dx of [-0.38, 0.38]) {
    box(M.metal, x + dx, 0.23, z, 0.055, 0.44, 0.30);
    box(M.metal, x + dx, 0.62, z - 0.12, 0.04, 0.38, 0.04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.46, z - 0.11 + i * 0.11, 1.05, 0.055, 0.08);
  for (const y of [0.65, 0.78]) box(M.wood, x, y, z - 0.13, 1.05, 0.08, 0.04);
}

function rooftopTank(M, x, z) {
  box(M.metal, x, 2.69, z, 0.42, 0.11, 0.42);
  for (const dx of [-0.13, 0.13]) box(M.metal, x + dx, 2.78, z, 0.045, 0.13, 0.34);
  cylinder(M.tank, x, 3.10, z, 0.19, 0.53, { seg: 10, res: 0.35 });
  for (const y of [2.88, 3.12, 3.34]) cylinder(M.trim, x, y, z, 0.196, 0.025, { seg: 10, res: 0.2 });
  cylinder(M.tank, x, 3.40, z, 0.075, 0.09, { seg: 8, res: 0.1 });
  box(M.metal, x + 0.14, 2.91, z + 0.19, 0.035, 0.22, 0.035);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const expanded = /-b-v1$/.test(row.short || row.id);
  const entrance = row.entrance;
  if (!entrance || entrance.nx !== 0 || entrance.nz !== 1) throw new Error('Expected original +z entrance');
  if (Math.abs(entrance.x) > 0.01) throw new Error('Expected centered storefront door');
  const textures = await bundleTextures(), materials = [];
  const mat = (name, color) => { materials.push({ name, color: rgb(color) }); return materials.length - 1; };
  const m = {
    wall: mat('A warm cream / B peach shop-house plaster', expanded ? P.peach : P.cream),
    trim: mat('A warm ivory / B pale-gold frames', expanded ? P.ivory : P.cream),
    accent: mat('A jade / B terracotta shop accents', expanded ? P.clay : P.teal),
    stone: mat('Sandstone thresholds and sills', P.sand),
    roof: materials.push({ name: 'Original blue-charcoal flat roof', color: [0.122, 0.178, 0.202, 1] }) - 1,
    canopy: materials.push({ name: 'A original sage / B deep teal canopy', color: expanded ? [0.15, 0.30, 0.29, 1] : [0.283, 0.366, 0.181, 1] }) - 1,
    metal: mat('Matte grey service metal', P.warmGrey),
    brass: mat('Brushed brass door hardware', P.brass),
    door: mat('Deep painted timber door', expanded ? P.navy : P.teal),
    glass: materials.push({ name: 'Original clean opaque sea-glass teal', color: GLASS }) - 1,
    wood: mat('Warm oak display and seating', P.sand),
    soil: mat('Dark planter soil', P.charcoal),
    pot: mat('Terracotta plant pots', expanded ? P.clay : P.teal),
    leaf: mat('Neighbourhood foliage', P.sage),
    flower: mat('Small flower accents', expanded ? P.blush : P.butter),
    light: mat('Warm cream lamp and display details', P.butter),
    dark: mat('Deep service recesses', P.charcoal),
    goods: mat('Shop display goods', expanded ? P.clay : P.butter),
    soil: mat('Dark planter soil', P.charcoal),
    tank: mat('Pale rooftop water tank', expanded ? P.ivory : P.sky),
  };
  m.sign = materials.push({ name: 'Korean shop-house signboard', texture: 0 }) - 1;
  m.label = materials.push({ name: 'Street number and shop notices', texture: 1 }) - 1;

  const baseW = W - 0.5, baseD = D - 1.025, bz = -0.2625;
  const front = bz + baseD / 2, back = bz - baseD / 2;
  const towerX = expanded ? -baseW * 0.09 : 0, towerZ = -0.4125;
  const towerW = baseW * (expanded ? 0.75 : 0.83), towerD = baseD * (expanded ? 0.8 : 0.86);
  const towerBottom = 2.62, levels = expanded ? 5 : 3;
  const towerTop = expanded ? 9.80 : H - 0.25;
  const towerFront = towerZ + towerD / 2, towerBack = towerZ - towerD / 2;

  // The source's low podium remains a solid, one-storey shop. The front wall
  // has proper window and doorway openings; the original wide roof ledge stays.
  box(m.stone, 0, 0.09, bz, baseW + 0.15, 0.18, baseD + 0.15);
  for (const sx of [-1, 1]) box(m.wall, sx * (baseW / 2 - 0.08), 1.33, bz, 0.16, 2.30, baseD);
  box(m.wall, 0, 1.33, back + 0.08, baseW, 2.30, 0.16);

  const windowX = -baseW * 0.28, windowW = 0.98, windowH = 0.66;
  const intervals = [[-baseW / 2, windowX - windowW / 2], [windowX + windowW / 2, -0.60], [0.60, baseW / 2]];
  for (const [x0, x1] of intervals) box(m.wall, (x0 + x1) / 2, 1.33, front - 0.08, x1 - x0, 2.30, 0.16);
  box(m.wall, windowX, 0.61, front - 0.08, windowW, 0.86, 0.16);
  box(m.wall, windowX, 2.16, front - 0.08, windowW, 0.64, 0.16);
  box(m.wall, 0, 2.25, front - 0.08, 1.20, 0.46, 0.16);
  frontWindow(m, windowX, 1.48, front, windowW, windowH, expanded ? 1 : 0);

  // Exact source podium roof footprint, rim and small full-width shop canopy.
  box(m.roof, 0, 2.545, bz, W - 0.1, 0.13, D - 0.625);
  for (const sx of [-1, 1]) box(m.trim, sx * (W / 2 - 0.05), 2.62, bz, 0.10, 0.28, D - 0.625);
  for (const sz of [-1, 1]) box(m.trim, 0, 2.62, bz + sz * (D - 0.625) / 2, W - 0.1, 0.28, 0.10);
  const canopyW = baseW * 0.61, canopyD = 0.90, canopyZ = D / 2 - canopyD / 2;
  box(m.canopy, 0, 2.08, canopyZ, canopyW, 0.14, canopyD);
  for (const sx of [-1, 1]) box(m.metal, sx * (canopyW / 2 - 0.12), 2.00, front + 0.15, 0.045, 0.12, 0.26);
  const signZ = D / 2 - 0.11;
  box(m.accent, 0, 2.37, signZ, canopyW - 0.12, 0.40, 0.16);
  patch(m.sign, 0, 2.37, signZ + 0.083, canopyW - 0.20, 0.36, '+z', [0, expanded ? 128 : 0, 512, 128], [512, 256]);

  frontDoor(m, row, front, baseW, expanded);
  // A restrained wall lamp and tiled number plaque sit on the other side.
  box(m.accent, -baseW * 0.41, 1.17, front + 0.055, 0.34, 0.34, 0.08);
  patch(m.label, -baseW * 0.41, 1.17, front + 0.101, 0.28, 0.26, '+z', [expanded ? 131 : 3, 3, 122, 58], [256, 256]);
  box(m.metal, -baseW * 0.41, 1.48, front + 0.085, 0.11, 0.07, 0.11);
  roundedBox(m.light, -baseW * 0.41, 1.43, front + 0.13, 0.09, 0.10, 0.07, 0.012, { seg: 1, res: 4 });

  // Three-storey A / five-storey B clean curtain glazing, with the original
  // narrow posts and level bands; the upper panes stay a single flat colour.
  box(m.stone, towerX, 2.54, towerZ, towerW + 0.15, 0.16, towerD + 0.15);
  box(m.glass, towerX, (towerBottom + towerTop) / 2, towerZ, towerW, towerTop - towerBottom, towerD);
  for (let i = 1; i <= levels; i++) {
    const y = towerBottom + (towerTop - towerBottom) * i / levels;
    box(m.trim, towerX, y, towerZ, towerW + 0.06, 0.075, towerD + 0.06);
  }
  for (let i = 0; i <= 3; i++) {
    const x = towerX - towerW / 2 + towerW * i / 3;
    box(m.trim, x, (towerBottom + towerTop) / 2, towerFront + 0.029, 0.055, towerTop - towerBottom, 0.052);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(m.trim, towerX + sx * (towerW / 2 + 0.025), (towerBottom + towerTop) / 2,
      towerZ + sz * (towerD / 2 + 0.025), 0.055, towerTop - towerBottom, 0.055);
  }
  box(m.roof, towerX, towerTop + 0.065, towerZ, towerW + 0.40, 0.13, towerD + 0.40);
  for (const sz of [-1, 1]) box(m.trim, towerX, towerTop + 0.14, towerZ + sz * (towerD / 2 + 0.20), towerW + 0.40, 0.22, 0.10);

  if (expanded) {
    // The original B rooftop utility room and low hipped cap remain the highest landmark.
    const roomX = towerX - 0.30, roomZ = -0.4625, roomW = towerW * 0.58, roomD = towerD * 0.65;
    const roomFront = roomZ + roomD / 2;
    box(m.stone, roomX, 10.02, roomZ, roomW + 0.15, 0.16, roomD + 0.15);
    box(m.wall, roomX, 10.70, roomZ, roomW, 1.20, roomD);
    hipRoof(m.roof, roomX, 11.30, roomZ, roomW + 0.40, roomD + 0.40, 0.70);
    for (const sz of [-1, 1]) box(m.accent, roomX, 11.30, roomZ + sz * (roomD / 2 + 0.20), roomW + 0.40, 0.08, 0.08);
    box(m.trim, roomX + 0.23, 10.65, roomFront + 0.022, 0.72, 0.98, 0.06);
    box(m.door, roomX + 0.23, 10.65, roomFront + 0.058, 0.59, 0.83, 0.028);
    box(m.glass, roomX + 0.23, 10.77, roomFront + 0.078, 0.43, 0.43, 0.014);
    box(m.metal, roomX + roomW / 2 + 0.04, 10.65, roomZ, 0.08, 0.04, 0.46);
    for (let i = 0; i < 4; i++) box(m.metal, roomX + roomW / 2 + 0.04, 10.54 + i * 0.08, roomZ, 0.08, 0.025, 0.46);
  } else {
    // Shallow rooftop vents sit below A's parapet, preserving its flat roof line.
    for (const dx of [-0.72, 0.72]) {
      box(m.metal, towerX + dx, towerTop + 0.16, towerZ - 0.68, 0.35, 0.08, 0.34);
      box(m.trim, towerX + dx, towerTop + 0.205, towerZ - 0.68, 0.42, 0.025, 0.40);
      for (let i = 0; i < 3; i++) box(m.dark, towerX + dx, towerTop + 0.12 + i * 0.035, towerZ - 0.50, 0.24, 0.012, 0.012);
    }
  }

  // Street furniture, planters, and a small rack are kept within the catalogue footprint.
  const outsideZ = Math.min(entrance.z + 0.28, D / 2 - 0.29);
  plant(m, -baseW / 2 + 0.49, outsideZ, 0.90, !expanded);
  plant(m, baseW / 2 - 0.49, outsideZ, 0.90, expanded);
  bench(m, baseW * 0.30, Math.min(entrance.z + 0.28, D / 2 - 0.25));
  const binX = -baseW * 0.41;
  roundedBox(m.accent, binX, 0.29, outsideZ - 0.12, 0.34, 0.58, 0.30, 0.025, { seg: 1, res: 4 });
  box(m.metal, binX, 0.59, outsideZ - 0.12, 0.36, 0.045, 0.32);
  box(m.dark, binX, 0.42, outsideZ + 0.036, 0.19, 0.10, 0.018);
  for (const dx of [-0.22, 0.22]) {
    box(m.metal, -baseW * 0.25 + dx, 0.17, outsideZ - 0.15, 0.035, 0.30, 0.035);
    box(m.metal, -baseW * 0.25 + dx, 0.32, outsideZ - 0.15, 0.035, 0.035, 0.31);
  }
  box(m.metal, -baseW * 0.25, 0.32, outsideZ, 0.48, 0.035, 0.035);

  // Service side and rear: attached condenser, clean side window, drainpipes and a real back door.
  sideWindow(m, baseW / 2, 1.52, -0.68, 0.92, 0.68, 1);
  const acX = baseW / 2 - 0.055;
  for (const dz of [-0.23, 0.23]) box(m.metal, acX + 0.08, 0.80, -0.78 + dz, 0.18, 0.055, 0.06);
  roundedBox(m.trim, acX + 0.09, 1.10, -0.78, 0.18, 0.48, 0.55, 0.025, { seg: 1, res: 5 });
  cylinder(m.dark, acX + 0.19, 1.10, -0.91, 0.095, 0.014, { axis: 'x', seg: 10, res: 0.2 });
  cylinder(m.metal, acX + 0.20, 1.10, -0.91, 0.034, 0.016, { axis: 'x', seg: 8, res: 0.2 });
  for (let i = -2; i <= 2; i++) box(m.metal, acX + 0.20, 1.10 + i * 0.055, -0.91, 0.018, 0.012, 0.28);
  for (const sx of [-1, 1]) {
    const x = sx * (baseW / 2 + 0.035);
    cylinder(m.metal, x, 1.34, back + 0.22, 0.026, 2.35, { seg: 8, res: 0.8 });
    for (const y of [0.42, 1.28, 2.20]) box(m.trim, x, y, back + 0.22, 0.075, 0.035, 0.07);
  }
  backDoor(m, baseW * 0.24, back);
  for (const side of [-1, 1]) sideWindow(m, side * baseW / 2, 1.49, -1.12, 0.72, 0.58, side);

  // An original-style roof tank sits on the exposed podium ledge, never above the silhouette.
  rooftopTank(m, W / 2 - 0.39, -1.10);
  const towerDrainX = towerX + towerW / 2 + 0.045;
  cylinder(m.metal, towerDrainX, (towerBottom + towerTop) / 2, towerBack + 0.16, 0.025, towerTop - towerBottom, { seg: 8, res: 0.8 });
  for (const y of [towerBottom + 0.18, (towerBottom + towerTop) / 2, towerTop - 0.18]) box(m.trim, towerDrainX, y, towerBack + 0.16, 0.06, 0.035, 0.06);

  return { materials, textures, bake: { strength: 0.15 } };
}
