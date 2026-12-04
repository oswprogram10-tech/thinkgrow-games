import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];

async function bundleTextures() {
  const font = 'font-family="WenQuanYi Zen Hei"';
  const signs = [
    ['기업 연수원', '배움 · 성장 · 함께', '#526b43'],
    ['기업 연수원', '교육관 · 연수실 · 라운지', '#315d66'],
    ['업무 · 상가 복합건물', '사무실 · 점포 · 상담', '#a75f40'],
    ['업무 · 상가 복합건물', '비즈니스 · 동네 생활', '#365a73'],
  ];
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs.map(([title, sub, color], i) => {
    const y = i * 64;
    return `<rect y="${y}" width="512" height="64" fill="${color}"/><path d="M8 ${y + 4}H504 M8 ${y + 60}H504" stroke="#f0dda8" stroke-width="2"/><text x="256" y="${y + 42}" ${font} font-size="40" text-anchor="middle" fill="#fff7df">${title}</text><text x="256" y="${y + 59}" ${font} font-size="15" text-anchor="middle" fill="#fff7df">${sub}</text>`;
  }).join('')}</svg>`, 512, 256);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="64" height="64" fill="#f8f0db"/><rect x="3" y="3" width="58" height="58" rx="3" fill="#345d63"/><text x="32" y="28" ${font} font-size="13" text-anchor="middle" fill="#fff7df">20-10</text><text x="32" y="47" ${font} font-size="11" text-anchor="middle" fill="#fff7df">연수원</text>
    <rect x="64" width="64" height="64" fill="#f8f0db"/><rect x="67" y="3" width="58" height="58" rx="3" fill="#315d66"/><text x="96" y="28" ${font} font-size="13" text-anchor="middle" fill="#fff7df">20-10</text><text x="96" y="47" ${font} font-size="11" text-anchor="middle" fill="#fff7df">교육관</text>
    <rect y="64" width="64" height="64" fill="#f8f0db"/><rect x="3" y="67" width="58" height="58" rx="3" fill="#a75f40"/><text x="32" y="92" ${font} font-size="13" text-anchor="middle" fill="#fff7df">20-11</text><text x="32" y="111" ${font} font-size="11" text-anchor="middle" fill="#fff7df">안내</text>
    <rect x="64" y="64" width="64" height="64" fill="#f8f0db"/><rect x="67" y="67" width="58" height="58" rx="3" fill="#365a73"/><text x="96" y="92" ${font} font-size="13" text-anchor="middle" fill="#fff7df">20-11</text><text x="96" y="111" ${font} font-size="11" text-anchor="middle" fill="#fff7df">안내</text>
    <rect x="128" width="64" height="64" fill="#f8f0db"/><rect x="131" y="3" width="58" height="58" rx="3" fill="#4b7654"/><text x="160" y="29" ${font} font-size="12" text-anchor="middle" fill="#fff7df">재활용</text><path d="M151 42h18" stroke="#fff7df" stroke-width="3"/>
    <rect x="192" width="64" height="64" fill="#f8f0db"/><rect x="195" y="3" width="58" height="58" rx="3" fill="#365a73"/><text x="224" y="29" ${font} font-size="12" text-anchor="middle" fill="#fff7df">일반</text><path d="M215 42h18" stroke="#fff7df" stroke-width="3"/>
    <rect x="128" y="64" width="64" height="64" fill="#f8f0db"/><rect x="131" y="67" width="58" height="58" rx="3" fill="#4b7654"/><text x="160" y="104" ${font} font-size="12" text-anchor="middle" fill="#fff7df">영업중</text>
    <rect x="192" y="64" width="64" height="64" fill="#f8f0db"/><rect x="195" y="67" width="58" height="58" rx="3" fill="#365a73"/><text x="224" y="104" ${font} font-size="12" text-anchor="middle" fill="#fff7df">안내</text>
    </svg>`, 256, 128);
  return [sign, labels];
}

function patch(material, x, y, z, w, h, facing, rect, atlas) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, du, dv] = rect, [aw, ah] = atlas;
  const u0 = (u + 0.6) / aw, u1 = (u + du - 0.6) / aw;
  const v0 = (v + 0.6) / ah, v1 = (v + dv - 0.6) / ah;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function hipRoof(material, x, eave, z, w, d, rise) {
  const corners = [[x - w / 2, eave, z - d / 2], [x + w / 2, eave, z - d / 2], [x + w / 2, eave, z + d / 2], [x - w / 2, eave, z + d / 2]];
  const left = [x - w / 4, eave + rise, z], right = [x + w / 4, eave + rise, z];
  const triangles = [[corners[0], left, right], [corners[0], right, corners[1]], [corners[1], right, corners[2]], [corners[2], right, left], [corners[2], left, corners[3]], [corners[3], left, corners[0]]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let tri of triangles) {
    const a = tri[1].map((v, k) => v - tri[0][k]), b = tri[2].map((v, k) => v - tri[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (n[1] < 0) { tri = [tri[0], tri[2], tri[1]]; n = n.map((v) => -v); }
    const len = Math.hypot(...n), start = positions.length / 3;
    for (const p of tri) { positions.push(...p); normals.push(...n.map((v) => v / len)); uvs.push(p[0], p[2]); }
    indices.push(start, start + 1, start + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - w / 2, eave, z - d / 2], max: [x + w / 2, eave + rise, z + d / 2] } });
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const short = row.short || row.id;
  const expanded = H > 10;
  const office = short.includes('-11-');
  const textureIndex = (office ? 2 : 0) + (expanded ? 1 : 0);
  const textures = await bundleTextures();
  const materials = [];
  const mat = (name, color, extra = {}) => { materials.push({ name, color, ...extra }); return materials.length - 1; };
  const variants = {
    wall: office ? (expanded ? [228, 187, 145] : [222, 202, 165]) : (expanded ? [229, 182, 151] : [232, 217, 181]),
    glass: office ? (expanded ? [0.34, 0.58, 0.68, 1] : [0.43, 0.69, 0.62, 1]) : (expanded ? [0.31, 0.60, 0.68, 1] : [0.39, 0.68, 0.61, 1]),
    accent: office ? (expanded ? P.navy : P.clay) : (expanded ? P.teal : P.sage),
    sign: office ? (expanded ? [54, 90, 115] : [167, 95, 64]) : (expanded ? [49, 93, 102] : [82, 107, 67]),
  };
  const m = {
    wall: mat('warm pastel podium render', rgb(variants.wall)),
    trim: mat('warm ivory curtain wall frames', [0.94, 0.87, 0.68, 1]),
    sill: mat('sandstone and step edges', rgb(P.sand)),
    roof: mat('original blue grey roof membrane', [0.20, 0.28, 0.31, 1]),
    glass: mat('clean original colour curtain glazing', variants.glass),
    groundGlass: mat('clear softly tinted shop window', [0.36, 0.63, 0.58, 0.34], { alpha: 'blend' }),
    dark: mat('deep teal recess and door', [0.105, 0.23, 0.24, 1]),
    door: mat('painted teal door leaf', [0.16, 0.36, 0.35, 1]),
    canopy: mat('original sage green entrance canopy', [0.40, 0.49, 0.24, 1]),
    accent: mat('variant entrance and sign accents', rgb(variants.accent)),
    metal: mat('matte grey fittings', rgb(P.warmGrey)),
    brass: mat('warm brass handles and lamps', rgb(P.brass)),
    light: mat('warm light details', rgb(P.butter)),
    wood: mat('oak seating and display shelves', [0.77, 0.61, 0.40, 1]),
    foliage: mat('leaf green', [0.32, 0.53, 0.34, 1]),
    leafLight: mat('fresh mint leaves', [0.48, 0.72, 0.50, 1]),
    pot: mat('terracotta planters', rgb(P.clay)),
    flower: mat('small flower accents', rgb(office ? P.butter : P.blush)),
    sign: mat('Korean centre nameboard', [1, 1, 1, 1], { texture: 0 }),
    label: mat('street number and wayfinding plate', [1, 1, 1, 1], { texture: 1 }),
  };
  const B = (material, x, y, z, sx, sy, sz) => box(material, x, y, z, sx, sy, sz);
  const C = (material, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(material, x, y, z, radius, length, { axis, seg, res: 20 });
  const soft = (material, x, y, z, sx, sy, sz, radius = 0.025) => roundedBox(material, x, y, z, sx, sy, sz, radius, { seg: 1, res: 20 });

  const baseW = W - 0.5, baseD = D - 1.025, bz = -0.2625;
  const front = bz + baseD / 2, back = bz - baseD / 2;
  const tx = expanded ? -baseW * 0.09 : 0, tz = -0.4125;
  const tw = baseW * (expanded ? 0.75 : 0.83), td = baseD * (expanded ? 0.8 : 0.86);
  const floors = expanded ? 5 : 3, towerBase = 2.62, floorH = 1.45, towerTop = towerBase + floors * floorH;
  const towerFront = tz + td / 2, towerBack = tz - td / 2;
  const canopyW = baseW * 0.60, canopyD = 0.85, canopyZ = D / 2 - canopyD / 2;
  const ex = row.entrance?.x ?? 0, ez = row.entrance?.z ?? (D / 2 - 0.555);

  // The solid first storey, its low kerb, flat rooftop and parapet follow the original silhouette.
  B(m.sill, 0, 0.09, bz, baseW + 0.15, 0.18, baseD + 0.15);
  B(m.wall, 0, 1.33, bz, baseW, 2.30, baseD);
  B(m.accent, 0, 0.22, front + 0.009, baseW, 0.11, 0.018);
  B(m.accent, 0, 0.22, back - 0.009, baseW, 0.11, 0.018);
  for (const sx of [-1, 1]) B(m.accent, sx * (baseW / 2 + 0.009), 0.22, bz, 0.018, 0.11, baseD);
  B(m.roof, 0, 2.52, bz, W - 0.1, 0.08, D - 0.625);
  const baseRimD = D - 0.525;
  B(m.trim, -W / 2 + 0.05, 2.62, bz, 0.1, 0.28, baseRimD);
  B(m.trim, W / 2 - 0.05, 2.62, bz, 0.1, 0.28, baseRimD);
  for (const side of [-1, 1]) B(m.trim, 0, 2.62, bz + side * (baseRimD / 2 - 0.05), W - 0.1, 0.28, 0.1);

  // Four/five storey curtain wall: preserve the broad glass planes and fine original ivory grid.
  B(m.sill, tx, 2.54, tz, tw + 0.15, 0.16, td + 0.15);
  B(m.glass, tx, (towerBase + towerTop) / 2, tz, tw, towerTop - towerBase, td);
  B(m.roof, tx, towerTop + 0.065, tz, tw + 0.4, 0.13, td + 0.4);
  const gridWidth = tw - 0.30;
  for (let i = 0; i < 5; i++) {
    const x = tx + (i - 2) * gridWidth / 4;
    B(m.trim, x, (towerBase + towerTop) / 2, towerFront + 0.025, 0.055, towerTop - towerBase, 0.05);
  }
  for (const x of [tx - tw / 2 - 0.022, tx + tw / 2 + 0.022]) B(m.trim, x, (towerBase + towerTop) / 2, tz, 0.045, towerTop - towerBase, 0.055);
  for (const x of [tx - tw * 0.25, tx + tw * 0.25]) B(m.trim, x, (towerBase + towerTop) / 2, towerBack - 0.023, 0.055, towerTop - towerBase, 0.045);
  for (let i = 1; i <= floors; i++) {
    const y = towerBase + i * floorH + 0.04;
    B(m.trim, tx, y, towerFront + 0.024, tw + 0.06, 0.08, 0.05);
    B(m.trim, tx, y, towerBack - 0.024, tw + 0.06, 0.08, 0.05);
    for (const side of [-1, 1]) B(m.trim, tx + side * (tw / 2 + 0.024), y, tz, 0.05, 0.08, td + 0.06);
  }
  for (const side of [-1, 1]) {
    B(m.trim, tx + side * (tw / 2 + 0.2), towerTop + 0.14, tz, 0.1, 0.28, td + 0.4);
    B(m.trim, tx, towerTop + 0.14, tz + side * (td / 2 + 0.2), tw + 0.4, 0.28, 0.1);
  }

  if (expanded) {
    // The B variant's little rooftop room and shortened hip roof are the original landmark.
    const hx = tx - 0.30, hz = tz - 0.05, hw = tw * 0.58, hd = td * 0.65;
    B(m.sill, hx, 10.02, hz, hw + 0.15, 0.16, hd + 0.15);
    B(m.wall, hx, 10.70, hz, hw, 1.20, hd);
    hipRoof(m.wall, hx, 11.30, hz, hw + 0.40, hd + 0.40, 0.70);
    // Thin bright eaves keep the source roof size and pitch readable.
    for (const side of [-1, 1]) {
      B(m.trim, hx + side * (hw / 2 + 0.19), 11.29, hz, 0.08, 0.08, hd + 0.38);
      B(m.trim, hx, 11.29, hz + side * (hd / 2 + 0.19), hw + 0.38, 0.08, 0.08);
    }
    B(m.dark, hx + 0.18, 10.72, hz + hd / 2 + 0.025, 0.55, 0.66, 0.03);
    B(m.glass, hx + 0.18, 10.73, hz + hd / 2 + 0.044, 0.39, 0.39, 0.012);
    B(m.trim, hx + 0.18, 11.08, hz + hd / 2 + 0.045, 0.68, 0.05, 0.05);
    for (let i = 0; i < 4; i++) B(m.metal, hx - 0.58, 10.50 + i * 0.09, hz + hd / 2 + 0.024, 0.42, 0.025, 0.035);
    B(m.accent, hx, 10.12, hz + hd / 2 + 0.03, 0.65, 0.12, 0.045);
  } else {
    // Compact vents sit below the existing parapet, never above the catalog crown.
    for (const dx of [-0.62, 0.62]) {
      B(m.metal, tx + dx, towerTop + 0.18, tz - 0.65, 0.32, 0.075, 0.34);
      B(m.trim, tx + dx, towerTop + 0.23, tz - 0.65, 0.38, 0.025, 0.40);
    }
  }

  // Original full-width projecting green canopy and shallow striped soffit.
  B(m.canopy, 0, 2.115, canopyZ, canopyW, 0.13, canopyD);
  for (let i = 0; i < 9; i++) B(i % 2 ? m.accent : m.trim, (i - 4) * canopyW / 9, 2.184, canopyZ, canopyW / 18, 0.008, canopyD - 0.02);
  B(m.canopy, 0, 2.34, D / 2 - 0.065, canopyW, 0.34, 0.12);
  patch(m.sign, 0, 2.34, D / 2 - 0.003, canopyW - 0.10, 0.31, '+z', [0, textureIndex * 64, 512, 64], [512, 256]);
  for (const x of [-canopyW * 0.39, canopyW * 0.39]) {
    B(m.metal, x, 2.20, front + 0.04, 0.045, 0.08, 0.30);
    B(m.metal, x, 2.24, front + 0.15, 0.045, 0.04, 0.22);
  }

  // A real front door exactly centred on the catalog entrance, with a projecting frame, glass lights and step.
  const doorW = 1.04, doorZ = ez;
  B(m.dark, ex, 1.06, doorZ - 0.01, doorW, 1.91, 0.065);
  for (const side of [-1, 1]) B(m.trim, ex + side * 0.57, 1.08, ez - 0.075, 0.09, 2.08, 0.32);
  B(m.trim, ex, 2.12, ez - 0.075, 1.23, 0.09, 0.32);
  B(m.door, ex, 1.04, ez, 0.94, 1.84, 0.055);
  for (const x of [ex - 0.24, ex + 0.24]) B(m.groundGlass, x, 1.29, ez + 0.031, 0.34, 0.67, 0.012);
  B(m.trim, ex, 0.48, ez + 0.034, 0.94, 0.10, 0.018);
  B(m.brass, ex + 0.31, 1.06, ez + 0.046, 0.026, 0.27, 0.025);
  B(m.brass, ex + 0.31, 1.18, ez + 0.065, 0.12, 0.035, 0.06);
  B(m.sill, ex, 0.045, ez + 0.13, 1.32, 0.09, 0.34);
  B(m.sill, ex, 0.135, ez + 0.04, 1.18, 0.09, 0.20);

  // Small front window with display shelf and distinct objects visible through one clean flat pane.
  const frontWinZ = front + 0.055, winX = -baseW * 0.29, winY = 1.47, winW = 1.12, winH = 0.70;
  B(m.dark, winX, winY, frontWinZ, winW + 0.10, winH + 0.09, 0.05);
  B(m.wood, winX, winY - 0.18, frontWinZ + 0.035, winW - 0.12, 0.045, 0.11);
  for (let i = 0; i < 4; i++) {
    const x = winX - 0.37 + i * 0.24;
    B(i % 2 ? m.accent : m.light, x, winY - 0.04 + (i % 2) * 0.035, frontWinZ + 0.055, 0.13, 0.20 + (i % 2) * 0.06, 0.10);
  }
  B(m.door, winX + 0.29, winY - 0.16, frontWinZ + 0.059, 0.16, 0.08, 0.08);
  B(m.groundGlass, winX, winY, frontWinZ + 0.105, winW - 0.08, winH - 0.07, 0.012);
  patch(m.label, winX + 0.25, winY + 0.19, frontWinZ + 0.116, 0.36, 0.16, '+z', [office ? 128 : 192, 64, 64, 64], [256, 128]);
  for (const side of [-1, 1]) B(m.trim, winX + side * (winW / 2 + 0.01), winY, frontWinZ + 0.13, 0.055, winH + 0.08, 0.045);
  for (const side of [-1, 1]) B(m.trim, winX, winY + side * (winH / 2 + 0.01), frontWinZ + 0.13, winW + 0.06, 0.055, 0.045);
  B(m.trim, winX, winY, frontWinZ + 0.14, 0.035, winH, 0.04);
  B(m.sill, winX, winY - winH / 2 - 0.06, frontWinZ + 0.12, winW + 0.18, 0.075, 0.16);

  if (office) {
    // A single modest shop display on the blank half of the original podium.
    const sx = baseW * 0.30, sy = 1.46, sw = 1.12, sh = 0.70;
    B(m.dark, sx, sy, frontWinZ, sw + 0.10, sh + 0.09, 0.05);
    B(m.wood, sx, sy - 0.18, frontWinZ + 0.035, sw - 0.12, 0.045, 0.11);
    for (let i = 0; i < 3; i++) B([m.flower, m.light, m.accent][i], sx - 0.30 + i * 0.29, sy - 0.07, frontWinZ + 0.055, 0.18, 0.28, 0.10);
    B(m.groundGlass, sx, sy, frontWinZ + 0.105, sw - 0.08, sh - 0.07, 0.012);
    patch(m.label, sx + 0.25, sy + 0.19, frontWinZ + 0.116, 0.36, 0.16, '+z', [128, 64, 64, 64], [256, 128]);
    for (const side of [-1, 1]) B(m.trim, sx + side * (sw / 2 + 0.01), sy, frontWinZ + 0.13, 0.055, sh + 0.08, 0.045);
    for (const side of [-1, 1]) B(m.trim, sx, sy + side * (sh / 2 + 0.01), frontWinZ + 0.13, sw + 0.06, 0.055, 0.045);
    B(m.trim, sx, sy, frontWinZ + 0.14, 0.035, sh, 0.04);
    B(m.sill, sx, sy - sh / 2 - 0.06, frontWinZ + 0.12, sw + 0.18, 0.075, 0.16);
  }

  // Korean street number, welcome notice and warm door light sit on separated wall surfaces.
  B(m.accent, 0.92, 1.72, front + 0.035, 0.43, 0.30, 0.07);
  patch(m.label, 0.92, 1.72, front + 0.073, 0.37, 0.25, '+z', [(textureIndex % 2) * 64, Math.floor(textureIndex / 2) * 64, 64, 64], [256, 128]);
  B(m.accent, -0.94, 1.72, front + 0.035, 0.38, 0.28, 0.07);
  patch(m.label, -0.94, 1.72, front + 0.073, 0.33, 0.23, '+z', [(textureIndex % 2) * 64, Math.floor(textureIndex / 2) * 64, 64, 64], [256, 128]);
  B(m.metal, -0.95, 2.01, front + 0.055, 0.12, 0.10, 0.13);
  B(m.brass, -0.95, 1.97, front + 0.12, 0.17, 0.045, 0.18);
  B(m.light, -0.95, 1.82, front + 0.145, 0.10, 0.12, 0.04);

  // Neighbourhood planting, a slatted bench and a small two-hoop bicycle stand flank the entrance.
  function planter(x, z, scale = 1, bloom = false) {
    soft(m.pot, x, 0.17 * scale, z, 0.34 * scale, 0.34 * scale, 0.32 * scale, 0.035 * scale);
    B(m.dark, x, 0.34 * scale, z, 0.27 * scale, 0.025 * scale, 0.25 * scale);
    for (const [dx, dy, dz, sx, sy, rz] of [[-0.08, 0.48, 0, 0.20, 0.08, 28], [0.07, 0.57, 0.02, 0.19, 0.08, -28], [0, 0.67, -0.02, 0.16, 0.09, 0]]) {
      B(m.foliage, x + dx * scale, dy * scale, z + dz * scale, sx * scale, sy * scale, 0.12 * scale);
      if (bloom && dy > 0.56) soft(m.flower, x + dx * scale, dy * scale + 0.06, z + dz * scale, 0.10 * scale, 0.07 * scale, 0.10 * scale, 0.025 * scale);
    }
  }
  planter(-baseW * 0.44, ez + 0.13, 0.86, true);
  planter(baseW * 0.43, ez + 0.15, 0.92, office);
  const binsX = -baseW / 2 + 0.39, binsZ = front + 0.21;
  for (let i = 0; i < 2; i++) {
    const x = binsX + i * 0.40, material = i ? m.accent : m.canopy;
    soft(material, x, 0.31, binsZ, 0.32, 0.62, 0.34, 0.035);
    B(m.metal, x, 0.635, binsZ, 0.35, 0.045, 0.37);
    B(m.dark, x, 0.45, binsZ + 0.174, 0.19, 0.055, 0.018);
    patch(m.label, x, 0.22, binsZ + 0.177, 0.27, 0.13, '+z', [128 + i * 64, 0, 64, 64], [256, 128]);
  }
  const benchX = baseW * 0.29, benchZ = front + 0.46;
  for (const x of [benchX - 0.39, benchX + 0.39]) {
    B(m.metal, x, 0.22, benchZ, 0.055, 0.44, 0.28);
    B(m.metal, x, 0.64, benchZ - 0.11, 0.045, 0.42, 0.045);
  }
  for (let i = 0; i < 3; i++) B(m.wood, benchX, 0.45, benchZ - 0.10 + i * 0.10, 1.06, 0.055, 0.075);
  for (let i = 0; i < 2; i++) B(m.wood, benchX, 0.66 + i * 0.14, benchZ - 0.11, 1.06, 0.09, 0.05);
  for (let i = 0; i < 2; i++) {
    const z = front + 0.38 - i * 0.32;
    for (const x of [baseW / 2 - 0.58, baseW / 2 - 0.40]) C(m.metal, x, 0.30, z, 0.022, 0.60);
    C(m.accent, baseW / 2 - 0.49, 0.60, z, 0.022, 0.18, 'x');
  }

  // A narrow planter and the original terrace water tank remain within the podium roof footprint.
  const planterX = tx - tw * 0.28, planterZ = towerFront + 0.25;
  soft(m.pot, planterX, 2.72, planterZ, 0.92, 0.20, 0.24, 0.025);
  B(m.dark, planterX, 2.82, planterZ, 0.83, 0.018, 0.18);
  for (let i = 0; i < 4; i++) {
    const x = planterX - 0.30 + i * 0.20;
    B(i % 2 ? m.foliage : m.leafLight, x, 2.94 + (i % 2) * 0.035, planterZ, 0.17, 0.20, 0.15);
  }
  const tankX = tx + tw / 2 + Math.min(0.43, (W / 2 - (tx + tw / 2)) * 0.55), tankZ = -1.14;
  for (const dx of [-0.13, 0.13]) B(m.metal, tankX + dx, 2.68, tankZ, 0.055, 0.10, 0.36);
  C(m.trim, tankX, 2.98, tankZ, 0.22, 0.52, 'y', 10);
  C(m.metal, tankX, 2.72, tankZ, 0.226, 0.035, 'y', 10);
  C(m.metal, tankX, 3.24, tankZ, 0.226, 0.035, 'y', 10);
  C(m.trim, tankX, 3.27, tankZ, 0.085, 0.035, 'y', 8);
  B(m.metal, tankX, 2.83, tankZ + 0.21, 0.045, 0.16, 0.11);

  // Side condenser, wall grille, and downpipes touch the original side walls.
  const sideX = baseW / 2;
  for (const z of [bz - 0.53, bz + 0.22]) B(m.metal, sideX + 0.015, 0.88, z, 0.13, 0.055, 0.07);
  soft(m.trim, sideX + 0.09, 1.22, bz - 0.16, 0.18, 0.54, 0.82, 0.025);
  C(m.metal, sideX + 0.19, 1.22, bz - 0.32, 0.18, 0.015, 'x', 10);
  C(m.dark, sideX + 0.202, 1.22, bz - 0.32, 0.085, 0.012, 'x', 10);
  for (let i = -2; i <= 2; i++) B(m.metal, sideX + 0.205, 1.22 + i * 0.065, bz - 0.32, 0.014, 0.018, 0.30);
  for (let i = 0; i < 4; i++) B(m.metal, sideX + 0.20, 1.00 + i * 0.11, bz + 0.25, 0.025, 0.022, 0.15);
  for (const xSide of [-1, 1]) {
    const x = xSide * (baseW / 2 - 0.05);
    C(m.metal, x, 1.25, back + 0.27, 0.032, 2.35);
    for (const y of [0.48, 1.27, 2.05]) B(m.accent, x, y, back + 0.27, 0.075, 0.05, 0.075);
  }
  // One side window retains a visible shelf and books behind a flat, lightly translucent pane.
  const sideWindowZ = -0.76;
  B(m.dark, sideX + 0.015, 1.56, sideWindowZ, 0.055, 0.64, 0.94);
  B(m.wood, sideX + 0.044, 1.42, sideWindowZ, 0.08, 0.035, 0.76);
  for (let i = 0; i < 4; i++) B(i % 2 ? m.accent : m.light, sideX + 0.06, 1.55, sideWindowZ - 0.25 + i * 0.16, 0.08, 0.25, 0.09);
  B(m.groundGlass, sideX + 0.075, 1.56, sideWindowZ, 0.012, 0.56, 0.86);
  for (const z of [sideWindowZ - 0.49, sideWindowZ + 0.49]) B(m.trim, sideX + 0.10, 1.56, z, 0.05, 0.68, 0.05);
  for (const y of [1.22, 1.90]) B(m.trim, sideX + 0.10, y, sideWindowZ, 0.05, 0.05, 1.02);

  // The rear remains a proper service door with jambs, upper pane, lever, lamp and threshold.
  const rearX = baseW * 0.25, rearZ = back - 0.045;
  B(m.dark, rearX, 1.02, rearZ, 0.92, 1.78, 0.06);
  for (const side of [-1, 1]) B(m.trim, rearX + side * 0.50, 1.05, rearZ - 0.045, 0.085, 1.92, 0.09);
  B(m.trim, rearX, 2.00, rearZ - 0.045, 1.08, 0.08, 0.09);
  B(m.door, rearX, 1.01, rearZ - 0.06, 0.82, 1.72, 0.035);
  B(m.groundGlass, rearX, 1.50, rearZ - 0.083, 0.46, 0.35, 0.012);
  B(m.brass, rearX - 0.28, 1.03, rearZ - 0.10, 0.16, 0.025, 0.05);
  B(m.sill, rearX, 0.06, back - 0.12, 1.12, 0.12, 0.24);
  B(m.metal, rearX - 0.72, 1.70, back - 0.04, 0.13, 0.24, 0.08);
  B(m.light, rearX - 0.72, 1.70, back - 0.09, 0.09, 0.14, 0.035);
  for (let i = 0; i < 3; i++) B(m.metal, -baseW * 0.30, 1.28 + i * 0.15, back + 0.015, 0.80, 0.045, 0.035);

  // A compact striped shop shutter box and exterior wall light complete the Korean street frontage.
  if (office) {
    B(m.accent, baseW * 0.30, 2.04, front + 0.04, 1.23, 0.13, 0.12);
    for (let i = 0; i < 8; i++) B(i % 2 ? m.trim : m.accent, baseW * 0.30 - 0.54 + i * 0.155, 1.99, front + 0.108, 0.12, 0.025, 0.012);
  }

  return { materials, textures, bake: { strength: 0.15 } };
}
