// Two open science dioramas: retain the original shell, roof, apparatus and structural members.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, tileTexture, woodTexture, drawing } from '../../style.mjs';

const linear = (c) => c.map((v) => v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const rgb = (c) => [...linear(c), 1];
const mix = (a, b, f) => a.map((v, k) => v * (1 - f) + b[k] * f);
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const P = PALETTE;
const FONT = 'WenQuanYi Zen Hei';

// All image bytes are identical in both buildings. Flat glass and large walls use no texture.
async function sharedTextures() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex(P.ivory)}"/>
    <rect x="0" y="0" width="256" height="44" rx="5" fill="${hex(P.navy)}"/>
    <rect x="3" y="3" width="250" height="38" rx="3" fill="none" stroke="${hex(P.mint)}"/>
    <text x="128" y="29" text-anchor="middle" font-family="${FONT}" font-size="22" fill="${hex(P.ivory)}">충격파관 실험동</text>
    <rect x="0" y="44" width="256" height="44" rx="5" fill="${hex(P.clay)}"/>
    <rect x="3" y="47" width="250" height="38" rx="3" fill="none" stroke="${hex(P.butter)}"/>
    <text x="128" y="73" text-anchor="middle" font-family="${FONT}" font-size="21" fill="${hex(P.ivory)}">인공태양 일사 실험동</text>
    <g transform="translate(0 88)">
      <rect x="0" y="0" width="128" height="92" fill="${hex(P.sky)}"/>
      <text x="64" y="18" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${hex(P.navy)}">충격파 측정</text>
      <path d="M9 69H119M12 69V28M12 54H39L45 28L51 71L60 48L70 59H116" fill="none" stroke="${hex(P.navy)}" stroke-width="3"/>
      <text x="64" y="86" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${hex(P.navy)}">압력 · 시간 · 관찰</text>
    </g>
    <g transform="translate(128 88)">
      <rect width="128" height="92" fill="${hex(P.butter)}"/>
      <text x="64" y="18" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${hex(P.navy)}">태양빛 에너지</text>
      <circle cx="35" cy="44" r="13" fill="${hex(P.clay)}"/>
      <path d="M35 25V20M35 63V68M16 44H11M54 44H59M21 30L17 26M49 58L53 62M21 58L17 62M49 30L53 26M70 29V63H116M74 59L85 46L94 51L111 32" fill="none" stroke="${hex(P.navy)}" stroke-width="3"/>
      <text x="64" y="86" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${hex(P.navy)}">일사량 · 온도 · 기록</text>
    </g>
    <rect x="0" y="180" width="128" height="44" fill="${hex(P.navy)}"/>
    <path d="M6 214H122M7 202H31L38 185L46 216L54 198L64 207H121" fill="none" stroke="${hex(P.mint)}" stroke-width="2"/>
    <text x="105" y="194" text-anchor="middle" font-size="9" font-family="${FONT}" fill="${hex(P.ivory)}">READY</text>
    <rect x="128" y="180" width="64" height="44" fill="${hex(P.ivory)}"/>
    <circle cx="160" cy="202" r="18" fill="${hex(P.cream)}" stroke="${hex(P.navy)}" stroke-width="2"/>
    <path d="M145 205L146 194M151 190L154 187M160 185V190M168 188L171 192M175 198L176 205M160 202L171 192" stroke="${hex(P.navy)}" stroke-width="2"/>
    <circle cx="160" cy="202" r="3" fill="${hex(P.clay)}"/>
    <rect x="192" y="180" width="64" height="44" fill="${hex(P.butter)}"/>
    <text x="224" y="199" text-anchor="middle" font-family="${FONT}" font-size="12" fill="${hex(P.navy)}">실험중</text>
    <text x="224" y="215" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${hex(P.navy)}">안전 제일</text>
    <rect x="0" y="224" width="64" height="32" fill="${hex(P.navy)}"/>
    <text x="32" y="247" text-anchor="middle" font-family="${FONT}" font-size="21" fill="${hex(P.ivory)}">23-1</text>
    <rect x="64" y="224" width="64" height="32" fill="${hex(P.clay)}"/>
    <text x="96" y="247" text-anchor="middle" font-family="${FONT}" font-size="21" fill="${hex(P.ivory)}">23-2</text>
    <rect x="128" y="224" width="128" height="32" fill="${hex(P.mint)}"/>
    <text x="192" y="246" text-anchor="middle" font-family="${FONT}" font-size="18" fill="${hex(P.navy)}">동네 과학연구소</text>
  </svg>`;
  return [
    await tileTexture(P.ivory, { count: 4, grout: P.sand, size: 128, seed: 230 }),
    await woodTexture('birch', { size: 128, marks: false, seed: 231 }),
    await drawing(svg, 256, 256),
  ];
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + part.uvs[i] * rw) / 256;
    part.uvs[i + 1] = (v + part.uvs[i + 1] * rh) / 256;
  }
  return part;
}

function rod(mat, a, b, r = 0.025) {
  const delta = b.map((v, k) => v - a[k]), len = Math.hypot(...delta);
  const part = cylinder(mat, 0, 0, 0, r, len, { axis: 'y', seg: 8, res: 20 });
  transform(part, { rotX: Math.atan2(delta[2], Math.hypot(delta[0], delta[1])) * 180 / Math.PI });
  transform(part, { rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return part;
}

function ring(mat, x, y, z, outer, inner, len, seg = 16) {
  const positions = [], normals = [], uvs = [], indices = [];
  const face = (pts, ns) => {
    const at = positions.length / 3;
    positions.push(...pts.flat()); normals.push(...ns.flat());
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1); indices.push(at, at + 1, at + 2, at, at + 2, at + 3);
  };
  const p = (side, r, a) => [x + side * len / 2, y + Math.cos(a) * r, z + Math.sin(a) * r];
  for (let i = 0; i < seg; i++) {
    const a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
    for (const side of [-1, 1]) {
      const pts = [p(side, outer, a), p(side, outer, b), p(side, inner, b), p(side, inner, a)];
      if (side < 0) pts.reverse();
      face(pts, pts.map(() => [side, 0, 0]));
    }
    for (const [r, s] of [[outer, 1], [inner, -1]]) {
      const pts = [p(-1, r, a), p(-1, r, b), p(1, r, b), p(1, r, a)];
      const ns = [[0, Math.cos(a) * s, Math.sin(a) * s], [0, Math.cos(b) * s, Math.sin(b) * s],
        [0, Math.cos(b) * s, Math.sin(b) * s], [0, Math.cos(a) * s, Math.sin(a) * s]];
      if (s < 0) { pts.reverse(); ns.reverse(); }
      face(pts, ns);
    }
  }
  const part = { material: mat, positions, normals, uvs, indices,
    box: { min: [x - len / 2, y - outer, z - outer], max: [x + len / 2, y + outer, z + outer] } };
  allParts().push(part);
  return part;
}

export default async function make(row) {
  const solar = row.short === 'fac-mf-550-v1' || row.name.includes('인공태양');
  const shift = solar ? 0 : 0.0775;
  const FLOOR = 0, WALL = 1, INNER = 2, IVORY = 3, ROOF = 4, ACCENT = 5, FRAME = 6,
    GLASS = 7, STEEL = 8, BRASS = 9, DARK = 10, WOOD = 11, LABEL = 12, LEAF = 13,
    POT = 14, LAMP = 15, CLAY = 16, PAPER = 17;
  const materials = [
    { name: 'Ceramic laboratory floor', texture: 0 },
    { name: 'Flat warm exterior render', color: rgb(solar ? mix(P.cream, P.butter, 0.32) : P.cream) },
    { name: 'Light interior plaster', color: rgb(P.ivory) },
    { name: 'Ivory edging and apparatus', color: rgb(P.ivory) },
    { name: solar ? 'Terracotta roof enamel' : 'Teal roof enamel', color: rgb(solar ? P.clay : mix(P.teal, P.navy, 0.35)) },
    { name: solar ? 'Peach roof monitor' : 'Mint roof monitor', color: rgb(solar ? P.peach : P.mint) },
    { name: 'Original square-section painted steel', color: rgb(solar ? P.clay : P.teal) },
    { name: 'Original clean mint glass', color: [0.3467, 0.624, 0.5583, 1] },
    { name: 'Matte equipment steel', color: rgb(P.steel) },
    { name: 'Warm brass fittings', color: rgb(P.brass) },
    { name: 'Dark rubber and instrument bezels', color: rgb(P.navy) },
    { name: 'Birch bench and shelving', texture: 1 },
    { name: 'Shared Korean signs and instruments', texture: 2 },
    { name: 'Sage foliage', color: rgb(P.sage) },
    { name: 'Terracotta flowerpots', color: rgb(P.clay) },
    { name: 'Warm ceiling diffusers', color: rgb(P.butter) },
    { name: 'Clay samples and binders', color: rgb(P.peach) },
    { name: 'Paper and porcelain', color: rgb(P.white) },
  ];
  const cyl = (mat, x, y, z, r, len, axis = 'y', seg = 12) => cylinder(mat, x, y, z, r, len, { axis, seg, res: 20 });
  const soft = (mat, x, y, z, w, h, d, r = 0.025) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 20 });

  // The four original slabs: no front wall and no extension of the rear roof over the cutaway.
  box(FLOOR, shift, 0.06, -0.145, 6, 0.12, 4.6, { uv: 1.6 });
  box(WALL, shift, 1.57, -2.355, 6, 2.9, 0.18);
  for (const side of [-1, 1]) {
    box(WALL, shift + side * 2.91, 1.57, -0.145, 0.18, 2.9, 4.6);
    box(INNER, shift + side * 2.814, 1.57, -0.145, 0.008, 2.9, 4.6);
    box(IVORY, shift + side * 2.91, 3.02, 0.91, 0.18, 0.035, 2.49);
  }
  box(INNER, shift, 1.57, -2.259, 5.64, 2.9, 0.008);
  // A wall-mounted exhibit explains the apparatus from the street without closing the cutaway.
  box(IVORY, shift + 3.018, 2.02, -0.76, 0.036, 0.76, 1.1);
  atlas(LABEL, [solar ? 128 : 0, 88, 128, 92], shift + 3.042, 2.02, -0.76, 1.02, 0.733125, '+x');
  box(ROOF, shift + 3.019, 2.64, -0.76, 0.038, 0.25, 1.9);
  atlas(LABEL, [0, solar ? 44 : 0, 256, 44], shift + 3.044, 2.64, -0.76, 1.82, 0.215, '+x');
  soft(IVORY, shift + 3.035, 0.91, -1.42, 0.07, 0.42, 0.3, 0.012);
  box(STEEL, shift + 3.074, 0.91, -1.42, 0.008, 0.32, 0.22);
  cyl(ROOF, shift + 3.025, 1.76, -1.64, 0.019, 2.46, 'y', 8);
  for (const y of [0.6, 1.74, 2.85]) box(STEEL, shift + 3.013, y, -1.64, 0.05, 0.035, 0.09);
  box(BRASS, shift + 3.08, 0.92, -1.35, 0.01, 0.06, 0.025);
  box(ROOF, shift, 3.095, -1.341, 6.18, 0.15, 2.208);
  box(ACCENT, shift, 3.395, -1.341, 2.7, 0.45, 1.656);
  soft(IVORY, shift, 3.68, -1.341, 3, 0.12, 1.8768, 0.015);
  // Louvres on the raised roof box give the existing landmark a purpose.
  for (let i = 0; i < 4; i++) box(IVORY, shift, 3.26 + i * 0.075, -0.504, 1.7, 0.025, 0.035);
  box(IVORY, shift, 2.94, -1.8, 1.8, 0.065, 0.18);
  box(LAMP, shift, 2.9, -1.8, 1.58, 0.022, 0.12);

  // Three original rear windows: same opening, frame width, mullions and untextured glass colour.
  for (const wx of [-1.38, 0, 1.38]) {
    const x = shift + wx;
    box(GLASS, x, 1.96, -2.476, 0.7, 0.6, 0.022);
    for (const sx of [-1, 1]) box(IVORY, x + sx * 0.3825, 1.96, -2.487, 0.065, 0.73, 0.075);
    for (const sy of [-1, 1]) box(IVORY, x, 1.96 + sy * 0.3325, -2.487, 0.7, 0.065, 0.075);
    box(IVORY, x, 1.96, -2.534, 0.035, 0.6, 0.024);
    box(IVORY, x, 1.9125, -2.534, 0.7, 0.035, 0.024);
    box(IVORY, x, 1.59, -2.575, 0.92, 0.07, 0.19);
    if (wx !== 0) {
      box(ACCENT, x, 1.695, -2.567, 0.52, 0.14, 0.13);
      box(DARK, x, 1.769, -2.567, 0.45, 0.008, 0.085);
      for (let i = 0; i < 3; i++) {
        const bx = x - 0.16 + i * 0.16;
        soft(LEAF, bx, 1.81 + (i % 2) * 0.045, -2.567, 0.16, 0.13, 0.13, 0.04);
        cyl(solar ? LAMP : CLAY, bx, 1.885 + (i % 2) * 0.045, -2.567, 0.032, 0.045, 'y', 6);
      }
    }
    // Curtains and folders on the room side, visible through the cutaway.
    for (const sx of [-1, 1]) box(ACCENT, x + sx * 0.29, 1.96, -2.24, 0.1, 0.57, 0.035);
    box(WOOD, x, 1.62, -2.14, 0.85, 0.055, 0.22, { uv: 0.8 });
    for (let i = 0; i < 2; i++) box(i ? CLAY : ACCENT, x - 0.1 + i * 0.14, 1.77, -2.12, 0.09, 0.24, 0.12);
  }

  // Original left door portal. The marker is 75 mm outside the catalog bound; fit the threshold to that bound.
  const ex = row.entrance.x, ez = Math.min(row.entrance.z, row.d / 2);
  const doorZ = ez - 0.065;
  box(WALL, ex, 0.045, 2.37, 1.5, 0.09, 0.6);
  box(IVORY, ex, 0.115, 2.37, 1.19, 0.05, 0.47);
  for (const side of [-1, 1]) box(IVORY, ex + side * 0.465, 0.89, doorZ, 0.08, 1.54, 0.08);
  box(IVORY, ex, 1.62, doorZ, 1.01, 0.08, 0.08);
  box(FRAME, ex, 0.87, doorZ + 0.006, 0.85, 1.5, 0.06);
  for (const x of [-0.255, 0, 0.255]) box(BRASS, ex + x, 0.87, doorZ + 0.043, 0.018, 1.3, 0.012);
  box(BRASS, ex + 0.27, 0.86, doorZ + 0.057, 0.045, 0.16, 0.012);
  box(ROOF, ex, 1.75, 2.36, 1.35, 0.1, 0.62);
  for (const x of [-0.4, 0.4]) rod(IVORY, [ex + x, 1.72, doorZ - 0.01], [ex + x, 1.46, doorZ - 0.18], 0.024);
  box(FRAME, ex - 0.52, 1.41, doorZ - 0.025, 0.13, 0.06, 0.07);
  box(DARK, ex - 0.59, 1.41, doorZ - 0.005, 0.12, 0.24, 0.1);
  box(LAMP, ex - 0.59, 1.41, doorZ + 0.05, 0.085, 0.15, 0.025);
  box(IVORY, ex + 0.6, 1.44, doorZ, 0.26, 0.16, 0.07);
  atlas(LABEL, [solar ? 64 : 0, 224, 64, 32], ex + 0.6, 1.44, doorZ + 0.04, 0.24, 0.12);
  atlas(LABEL, [192, 180, 64, 44], ex, 1.25, doorZ + 0.039, 0.36, 0.2475);

  // Interior recording station, back-wall teaching diagram and open storage.
  box(WOOD, shift - 1.52, 0.91, -1.65, 1.55, 0.09, 0.6, { uv: 0.8 });
  for (const dx of [-0.65, 0.65]) box(FRAME, shift - 1.52 + dx, 0.495, -1.65, 0.065, 0.74, 0.47);
  box(DARK, shift - 1.61, 1.2, -1.74, 0.65, 0.41, 0.065);
  atlas(LABEL, [0, 180, 128, 44], shift - 1.61, 1.2, -1.702, 0.59, 0.25);
  box(STEEL, shift - 1.61, 1.005, -1.73, 0.22, 0.1, 0.17);
  box(DARK, shift - 1.61, 0.966, -1.48, 0.49, 0.026, 0.14);
  box(PAPER, shift - 0.98, 0.99, -1.63, 0.17, 0.055, 0.22);
  box(FRAME, shift + 1.85, 0.75, -1.95, 1.08, 0.065, 0.4);
  box(WOOD, shift + 1.85, 0.18, -1.95, 1.08, 0.07, 0.4);
  for (const dx of [-0.51, 0.51]) box(FRAME, shift + 1.85 + dx, 0.47, -1.95, 0.06, 0.65, 0.4);
  for (let i = 0; i < 5; i++) box([ACCENT, CLAY, BRASS, PAPER, ROOF][i], shift + 1.48 + i * 0.16, 0.94, -1.92, 0.12, 0.32, 0.24);
  box(IVORY, shift + 0.65, 2.09, -2.237, 1.17, 0.88, 0.035);
  atlas(LABEL, [solar ? 128 : 0, 88, 128, 92], shift + 0.65, 2.09, -2.212, 1.08, 0.77625);
  cyl(FRAME, shift - 1.47, 0.62, -0.9, 0.24, 0.07);
  cyl(STEEL, shift - 1.47, 0.38, -0.9, 0.035, 0.43);
  for (const side of [-1, 1]) rod(STEEL, [shift - 1.47, 0.18, -0.9], [shift - 1.47 + side * 0.28, 0.15, -0.9], 0.025);

  if (solar) {
    // Original 4.5725 x 3.0225 m flat simulator canopy and four 139.5 mm posts.
    for (const x of [-2.17, 2.17]) for (const z of [-0.298, 2.492]) {
      box(FRAME, x, 1.86, z, 0.1395, 3.72, 0.1395);
      box(STEEL, x, 0.065, z, 0.22, 0.13, 0.22);
    }
    box(IVORY, 0, 3.813, 1.097, 4.5725, 0.186, 3.0225);
    for (const z of [-0.298, 2.492]) rod(IVORY, [-2.17, 0.31, z], [2.17, 3.4875, z], 0.03875);
    for (const x of [-1.24, 0, 1.24]) for (const z of [0.322, 1.872]) {
      cyl(STEEL, x, 3.6425, z, 0.055, 0.155);
      cyl(BRASS, x, 3.3325, z, 0.279, 0.465, 'y', 12);
      cyl(IVORY, x, 3.113, z, 0.286, 0.055, 'y', 12);
      cyl(LAMP, x, 3.0805, z, 0.232, 0.013, 'y', 12);
    }
    box(IVORY, 0, 1.18575, 1.097, 3.1, 0.1395, 1.054);
    for (const x of [-1.24, 1.24]) box(FRAME, x, 0.558, 1.097, 0.1085, 1.116, 0.837);
    soft(FRAME, -0.5425, 1.573, 1.097, 0.465, 0.635, 0.465, 0.015);
    box(DARK, -0.5425, 1.65, 1.335, 0.36, 0.23, 0.025);
    atlas(LABEL, [0, 180, 128, 44], -0.5425, 1.65, 1.353, 0.32, 0.17);
    for (const x of [-0.66, -0.48]) cyl(x < -0.5 ? BRASS : LAMP, x, 1.42, 1.349, 0.028, 0.023, 'z', 8);
    cyl(IVORY, 0.465, 1.26325, 1.097, 0.28, 0.0155, 'y', 16);
    cyl(BRASS, 0.465, 1.395, 1.097, 0.31, 0.248, 'y', 16);
    cyl(DARK, 0.465, 1.527, 1.097, 0.26, 0.016, 'y', 16);
    for (const x of [0.32, 0.465, 0.61]) box(ACCENT, x, 1.54, 1.097, 0.105, 0.012, 0.29);
    for (const z of [0.96, 1.03, 1.1, 1.17, 1.24]) box(BRASS, 0.465, 1.5475, z, 0.4, 0.003, 0.009);
    box(STEEL, -2.08, 2.75, -0.298, 0.055, 1.6, 0.06);
    rod(STEEL, [-2.08, 1.96, -0.298], [-0.55, 1.93, 0.86], 0.016);
    box(ROOF, 0, 3.649, 2.588, 3.93, 0.33, 0.07);
    atlas(LABEL, [0, 44, 256, 44], 0, 3.649, 2.628, 3.83, 0.285);
    for (const x of [-1.76, 1.76]) box(ROOF, x, 3.755, 2.576, 0.065, 0.13, 0.065);
  } else {
    // Three stepped diameters and the large right-hand drum are the shock tube's original landmark.
    cyl(IVORY, -1.24, 1.395, 1.097, 0.248, 4.185, 'x', 16);
    cyl(ROOF, 1.6275, 1.395, 1.097, 0.465, 1.55, 'x', 16);
    cyl(IVORY, 2.815, 1.395, 1.097, 0.775, 0.825, 'x', 16);
    ring(IVORY, 3.2675, 1.395, 1.097, 0.775, 0.54, 0.085, 16);
    cyl(DARK, 3.231, 1.395, 1.097, 0.535, 0.006, 'x', 16);
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI * 2 * i / 8;
      cyl(BRASS, 3.32125, 1.395 + Math.cos(angle) * 0.66, 1.097 + Math.sin(angle) * 0.66, 0.026, 0.0225, 'x', 6);
    }
    for (const x of [-2.68, -0.66, 0.89, 2.36]) cyl(STEEL, x, 1.395, 1.097, x < 0.85 ? 0.266 : 0.482, 0.058, 'x', 16);
    // Keep the original frame perimeter; open its middle so the apparatus is not buried in a slab.
    for (const x of [-2.635, 2.79]) for (const z of [0.2445, 1.9495]) box(FRAME, x, 0.62, z, 0.1395, 1.24, 0.1395);
    for (const z of [0.21825, 1.97575]) box(IVORY, shift, 1.333, z, 5.6575, 0.186, 0.18);
    for (const z of [0.2445, 1.9495]) rod(IVORY, [-2.62, 0.31, z], [2.775, 1.0075, z], 0.03875);
    for (const x of [-2.2, -0.5]) {
      box(STEEL, x, 0.64, 1.097, 0.09, 1.04, 0.09);
      box(FRAME, x, 1.098, 1.097, 0.22, 0.095, 0.42);
    }
    cyl(BRASS, 1.35, 1.96, 1.097, 0.035, 0.2);
    cyl(IVORY, 1.35, 2.075, 1.097, 0.12, 0.045, 'z', 12);
    atlas(LABEL, [128, 180, 64, 44], 1.35, 2.075, 1.125, 0.205, 0.141);
    box(DARK, -0.2, 1.81, 1.18, 0.45, 0.25, 0.07);
    atlas(LABEL, [0, 180, 128, 44], -0.2, 1.81, 1.221, 0.4, 0.17);
    box(STEEL, -0.2, 1.65, 1.17, 0.07, 0.08, 0.09);
    for (const x of [-2.05, -1.53, -1.01, -0.49, 0.03, 0.55]) {
      box(BRASS, x, 1.398, 1.347, 0.008, 0.075, 0.007);
      box(ROOF, x + 0.1, 1.398, 1.347, 0.2, 0.012, 0.007);
    }
    box(ROOF, shift, 3.045, -0.201, 3.65, 0.32, 0.07);
    atlas(LABEL, [0, 0, 256, 44], shift, 3.045, -0.159, 3.55, 0.272);
  }

  // Rear service equipment stays inside the original rear sill's depth envelope.
  for (const x of [shift - 2.58, shift + 2.58]) {
    cyl(ROOF, x, 1.58, -2.54, 0.043, 2.84, 'y', 8);
    for (const y of [0.4, 1.65, 2.8]) box(STEEL, x, y, -2.485, 0.12, 0.04, 0.12);
    rod(ROOF, [x, 3, -2.54], [x, 3.11, -2.45], 0.043);
  }
  box(ROOF, shift, 3.08, -2.47, 5.78, 0.09, 0.12);
  soft(IVORY, shift + 2.09, 0.88, -2.55, 0.88, 0.56, 0.2, 0.025);
  for (const x of [shift + 1.78, shift + 2.4]) box(STEEL, x, 0.55, -2.535, 0.07, 0.12, 0.22);
  cyl(DARK, shift + 1.93, 0.88, -2.657, 0.19, 0.014, 'z', 12);
  cyl(STEEL, shift + 1.93, 0.88, -2.667, 0.055, 0.006, 'z', 8);
  for (let i = 0; i < 4; i++) box(STEEL, shift + 2.3, 0.735 + i * 0.09, -2.661, 0.26, 0.025, 0.012);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI * 2 * i / 3;
    rod(STEEL, [shift + 1.93 + Math.cos(a) * 0.06, 0.88 + Math.sin(a) * 0.06, -2.655],
      [shift + 1.93 + Math.cos(a + 0.6) * 0.15, 0.88 + Math.sin(a + 0.6) * 0.15, -2.655], 0.014);
  }
  cyl(STEEL, shift + 2.32, 3.3, -1.46, 0.13, 0.26, 'y', 8);
  cyl(IVORY, shift + 2.32, 3.45, -1.46, 0.19, 0.07, 'y', 8);

  // Neighbourhood details placed beside the open face, with no new facade.
  const px = ex - 0.77;
  cyl(POT, px, 0.13, 2.4, 0.16, 0.26, 'y', 10);
  cyl(IVORY, px, 0.27, 2.4, 0.17, 0.045, 'y', 10);
  cyl(DARK, px, 0.295, 2.4, 0.133, 0.01, 'y', 10);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const x = px + Math.cos(a) * 0.085, z = 2.4 + Math.sin(a) * 0.085;
    rod(LEAF, [px, 0.29, 2.4], [x, 0.56, z], 0.014);
    soft(LEAF, x, 0.53, z, 0.15, 0.22, 0.13, 0.045);
  }
  for (const x of [-0.06, 0.78]) {
    box(FRAME, x, 0.2, 2.4, 0.07, 0.4, 0.34);
    box(FRAME, x, 0.52, 2.225, 0.055, 0.44, 0.055);
  }
  for (let i = 0; i < 3; i++) box(WOOD, 0.36, 0.41, 2.28 + i * 0.11, 1.1, 0.055, 0.085, { uv: 0.6 });
  box(WOOD, 0.36, 0.66, 2.232, 1.1, 0.17, 0.05, { uv: 0.6 });
  soft(ACCENT, 2.49, 0.25, 2.43, 0.34, 0.5, 0.35, 0.025);
  box(ROOF, 2.49, 0.515, 2.43, 0.38, 0.04, 0.38);
  box(DARK, 2.49, 0.54, 2.43, 0.23, 0.012, 0.12);
  box(IVORY, 2.49, 0.28, 2.613, 0.17, 0.13, 0.015);
  // Short approach marks keep the activity area legible beside the open laboratory floor.
  for (let i = 0; i < 5; i++) box(solar ? BRASS : FRAME, 0.6 + i * 0.31, 0.123, 1.945, 0.17, 0.006, 0.045);
  atlas(LABEL, [128, 224, 128, 32], shift + 1.87, 0.47, -2.18, 0.95, 0.2375);

  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
