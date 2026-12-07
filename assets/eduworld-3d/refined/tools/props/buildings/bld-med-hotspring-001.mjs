// Single-storey timber spa, rooftop wooden bath and right-hand bamboo footbath.
// The source's gable, steam silhouette, parasol and terrace remain its landmarks.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, woodTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = c => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 8, uv: 1.2 };

function surface(material, positions, uvs, indices) {
  const a = positions.slice(3, 6).map((v, k) => v - positions[k]);
  const b = positions.slice(6, 9).map((v, k) => v - positions[k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const l = Math.hypot(...n) || 1;
  const part = { material, positions, uvs, indices,
    normals: Array.from({ length: positions.length / 3 }, () => n.map(v => v / l)).flat(),
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } };
  allParts().push(part);
  return part;
}

function turned(material, x, y, z, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, h0] = profile[j], [r1, h1] = profile[j + 1];
    const dy = h1 - h0, dr = r1 - r0, len = Math.hypot(dy, dr) || 1;
    const base = positions.length / 3;
    for (const [r, h] of [[r0, h0], [r1, h1]]) for (let i = 0; i <= seg; i++) {
      const a = i * 2 * Math.PI / seg;
      positions.push(x + r * Math.cos(a), y + h, z + r * Math.sin(a));
      normals.push(Math.cos(a) * dy / len, -dr / len, Math.sin(a) * dy / len);
      uvs.push(i / seg * 2.2, h);
    }
    for (let i = 0; i < seg; i++) {
      const q = base + i, p = q + seg + 1;
      indices.push(q, p, p + 1, q, p + 1, q + 1);
    }
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } };
  allParts().push(part);
  return part;
}

function beam(material, a, b, width = 0.04) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(material, 0, 0, 0, width, Math.hypot(dx, dy, dz), width);
  transform(p, { rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function crop(mat, x, y, z, w, h, facing, u, v, tw, th) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [u / 256, (v + th) / 256, (u + tw) / 256, (v + th) / 256,
    (u + tw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function detailAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const wood = ink(WOODS.walnut.base);
  let towels = '';
  for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
    const x = 11 + 39 * k, y = 48 + j * 30;
    const color = [c.ivory, c.peach, c.mint][(j + k) % 3];
    towels += `<rect x="${x}" y="${y}" width="32" height="20" rx="4" fill="${color}"/><path d="M${x + 3} ${y + 14}h26" stroke="${c.sand}" stroke-width="2"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <rect width="136" height="158" fill="${c.sky}"/>
    <rect x="5" y="5" width="126" height="148" fill="${wood}"/>
    <rect x="9" y="8" width="118" height="139" fill="${c.navy}"/>
    ${towels}<path d="M8 75h120M8 105h120M8 135h120" stroke="${c.sand}" stroke-width="5"/>
    <path d="M3 3h11v148H3M124 3h9v148h-9" fill="${c.cream}" opacity=".8"/>
    <path d="M56 0L0 97M115 0L18 158M136 65L79 158" stroke="${c.white}" opacity=".23" stroke-width="10"/>
    <rect x="140" y="3" width="112" height="152" rx="5" fill="${c.teal}"/>
    <path d="M161 57h69m-61 -6q-13 -12 0 -23m27 23q-13 -12 0 -23m27 23q-13 -12 0 -23M166 65q8 23 59 0" fill="none" stroke="${c.ivory}" stroke-width="5" stroke-linecap="round"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="196" y="101" font-size="24" fill="${c.ivory}">대나무</text>
      <text x="196" y="133" font-size="26" fill="${c.ivory}">족욕</text>
      <rect x="2" y="164" width="124" height="36" rx="4" fill="${c.teal}"/>
      <text x="64" y="190" font-size="23" fill="${c.ivory}">영업중</text>
      <rect x="132" y="164" width="122" height="36" rx="4" fill="${c.navy}"/>
      <text x="193" y="191" font-size="25" fill="${c.ivory}">12-3</text>
      <rect x="2" y="207" width="124" height="46" rx="4" fill="${c.cream}" stroke="${c.teal}" stroke-width="2"/>
      <text x="64" y="226" font-size="16" fill="${wood}">따뜻한 쉼</text>
      <text x="64" y="246" font-size="14" fill="${wood}">10:00–21:00</text>
      <rect x="133" y="207" width="120" height="46" rx="4" fill="${c.ivory}"/>
      <text x="193" y="226" font-size="16" fill="${wood}">수건 반납</text>
      <text x="193" y="245" font-size="14" fill="${wood}">깨끗한 쉼터</text>
    </g>
  </svg>`;
}

export default async function make(row) {
  const materials = [], textures = [], m = {};
  const color = (name, c, k = 1) => m[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, promise) => {
    textures.push(await promise);
    m[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  await tex('warm-cream-render', plasterTexture(P.cream, { size: 256, seed: 96 }));
  await tex('oak-timber-and-bath-staves', woodTexture('oak', { size: 256, marks: false }));
  await tex('slate-blue-roof-tiles', roofTexture(P.navy, { size: 256, rows: 7 }));
  await tex('opaque-spa-glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }));
  await tex('Korean-spa-nameboard', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="160">
    <rect width="512" height="160" rx="12" fill="${ink(P.ivory)}"/>
    <rect x="6" y="6" width="500" height="148" rx="8" fill="none" stroke="${ink(P.teal)}" stroke-width="6"/>
    <path d="M28 93h65m-55 -10q-14 -18 0 -34m22 34q-14 -18 0 -34m22 34q-14 -18 0 -34M34 103q26 21 54 0" fill="none" stroke="${ink(P.teal)}" stroke-width="6" stroke-linecap="round"/>
    <text x="297" y="82" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="66" fill="${ink(P.charcoal)}">온천 스파</text>
    <text x="295" y="129" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="30" fill="${ink(P.teal)}">&amp; 대나무 족욕 파빌리온</text>
  </svg>`, 512, 160));
  await tex('towels-and-neighbourhood-labels', drawing(detailAtlas(), 256, 256));
  color('dark-timber', WOODS.walnut.base); color('ivory-trim', P.ivory);
  color('sage-bamboo', P.sage); color('teal-ceramic', P.teal); color('mint-tile', P.mint);
  color('sandstone', P.sand); color('warm-stone', P.warmGrey); color('steel', P.steel);
  color('charcoal', P.charcoal); color('brass', P.brass); color('clay-parasol-and-pots', P.clay);
  color('peach-canvas', P.peach); color('water', P.sky); color('foam-and-steam', P.white);
  color('coral-canvas', P.clay, 0.86); color('rose-canvas', P.blush, 0.90);
  color('bath-hoops', WOODS.walnut.base, 0.65);
  color('butter-light', P.butter); color('leaves', P.sage, 0.83); color('soil', WOODS.walnut.base, 0.64);
  const wall = m['warm-cream-render'], wood = m['oak-timber-and-bath-staves'];
  const dark = m['dark-timber'], roof = m['slate-blue-roof-tiles'], glass = m['opaque-spa-glass'];
  const white = m['ivory-trim'], stone = m['warm-stone'], sand = m.sandstone, teal = m['teal-ceramic'];
  const atlas = m['towels-and-neighbourhood-labels'], bamboo = m['sage-bamboo'];
  const cx = -0.56, front = 2.09, back = -1.91, right = 1.0;

  // Exact original footprint; all props stand on this shared plinth.
  roundedBox(stone, 0, 0.065, 0, row.w, 0.13, row.d, 0.035, soft);
  box(sand, 0, 0.17, 0, row.w - 0.14, 0.08, row.d - 0.14);
  roundedBox(wall, cx, 1.60, 0.09, 3.12, 2.78, 4.0, 0.035, { seg: 1, res: 0.9, uv: 2.2 });
  box(stone, cx, 0.355, 0.09, 3.18, 0.29, 4.02);
  box(wood, cx, 0.55, 0.09, 3.22, 0.12, 4.05);
  box(dark, cx, 2.91, 0.09, 3.24, 0.15, 4.05);
  for (const x of [-2.08, 0.96]) for (const z of [back + 0.04, front - 0.015])
    box(dark, x, 1.73, z, 0.115, 2.40, 0.115);
  box(dark, cx, 1.73, back - 0.015, 0.11, 2.40, 0.08);

  // Six framed windows, stone sills and towel shelves behind reflected glass.
  function window(x, y, z, w, h, facing, goods = false) {
    const side = facing.endsWith('x'), sign = facing[0] === '-' ? -1 : 1;
    const piece = (mat, a, b, ww, hh, dd, out) => side
      ? box(mat, x + sign * out, y + b, z - sign * a, dd, hh, ww)
      : box(mat, x + sign * a, y + b, z + sign * out, ww, hh, dd);
    piece(dark, 0, 0, w + 0.15, h + 0.16, 0.07, 0.025);
    piece(white, 0, 0, w + 0.055, h + 0.055, 0.04, 0.065);
    const gx = x + (side ? sign * 0.087 : 0), gz = z + (side ? 0 : sign * 0.087);
    decal(glass, gx, y, gz, w, h, facing);
    if (goods) crop(atlas, gx + (side ? sign * 0.002 : 0), y, gz + (side ? 0 : sign * 0.002),
      w, h, facing, 0, 0, 136, 158);
    piece(white, 0, 0, 0.038, h, 0.04, 0.10);
    piece(white, 0, h * 0.12, w, 0.032, 0.04, 0.10);
    piece(sand, 0, -h / 2 - 0.085, w + 0.24, 0.10, 0.20, 0.045);
  }
  window(-1.40, 1.60, front, 0.82, 1.33, '+z', true);
  window(0.75, 1.64, front, 0.34, 1.22, '+z');
  window(right, 1.91, 0.80, 1.05, 1.11, '+x', true);
  window(-2.12, 1.79, -0.08, 1.10, 1.16, '-x');
  window(-1.35, 1.83, back, 1.03, 1.02, '-z');
  window(0.40, 2.15, back, 0.56, 0.52, '-z');

  // The entrance face is on the +z footprint plane, centred at x=0.
  box(dark, 0, 1.35, 2.145, 1.01, 2.26, 0.20);
  box(teal, 0, 1.35, 2.255, 0.86, 2.12, 0.038);
  decal(glass, 0, 1.58, 2.276, 0.72, 1.40, '+z');
  box(wood, 0, 0.61, 2.275, 0.78, 0.50, 0.01);
  box(m.brass, 0.11, 1.18, 2.279, 0.40, 0.043, 0.002);
  crop(atlas, 0, 1.86, 2.279, 0.55, 0.16, '+z', 2, 164, 124, 36);
  box(sand, 0, 0.245, 2.11, 1.15, 0.07, 0.34);
  box(stone, 0, 0.217, 2.21, 1.30, 0.014, 0.14);
  box(dark, -0.65, 2.10, 2.15, 0.17, 0.27, 0.15);
  roundedBox(m['butter-light'], -0.65, 2.10, 2.235, 0.12, 0.20, 0.07, 0.018, soft);
  box(dark, -0.65, 2.23, 2.19, 0.23, 0.055, 0.18);
  crop(atlas, -0.65, 1.86, 2.181, 0.30, 0.12, '+z', 132, 164, 122, 36);

  // Short sage-and-ivory canvas awning, with visible wall brackets.
  for (let i = 0; i < 10; i++) {
    const x = -2.03 + (i + 0.5) * 3.03 / 10;
    const mat = i % 2 ? white : bamboo;
    const p = box(mat, x, 2.43, 2.13, 3.03 / 10, 0.045, 0.28);
    transform(p, { rotX: 13, about: [x, 2.43, 2.13] });
    box(mat, x, 2.34, 2.253, 3.03 / 10, 0.13, 0.03);
  }
  for (const x of [-1.91, 0.87]) beam(dark, [x, 2.20, 2.11], [x, 2.40, 2.25], 0.035);
  roundedBox(dark, cx, 2.76, 2.15, 3.02, 0.54, 0.12, 0.03, soft);
  decal(m['Korean-spa-nameboard'], cx, 2.76, 2.213, 2.90, 0.45, '+z');

  // Recognisable steep tiled gable, timber fascia and roof drainage.
  prism(roof, wall, cx, 2.97, 0.02, 3.50, 4.32, 0.81, { ridge: 'z', slab: 0.09, uv: 1.55, res: 0.9 });
  for (const z of [-2.16, 2.20]) {
    beam(dark, [-2.31, 2.95, z], [cx, 3.78, z], 0.09);
    beam(dark, [cx, 3.78, z], [1.19, 2.95, z], 0.09);
    box(dark, cx, 3.27, z - (z > 0 ? 0.035 : -0.035), 0.085, 0.89, 0.075);
  }
  box(roof, cx, 3.79, 0.02, 0.16, 0.09, 4.34);
  box(dark, cx, 3.34, 2.197, 0.52, 0.34, 0.05);
  crop(atlas, cx, 3.34, 2.224, 0.46, 0.28, '+z', 140, 3, 112, 75);
  box(m.steel, 0.48, 3.30, -1.65, 0.32, 0.08, 0.31);
  cylinder(m.steel, 0.48, 3.47, -1.65, 0.09, 0.35, { seg: 8, res: 5 });
  box(m.charcoal, 0.48, 3.65, -1.65, 0.29, 0.055, 0.27);
  for (const x of [-2.32, 1.20]) {
    box(m.charcoal, x, 2.94, 0.02, 0.09, 0.10, 4.34);
    cylinder(m.steel, x, 1.55, -1.86, 0.045, 2.70, { seg: 8, res: 5 });
    cylinder(m.steel, x, 0.225, -1.97, 0.045, 0.23, { axis: 'z', seg: 8, res: 5 });
    for (const y of [0.70, 2.34]) box(m.charcoal, x, y, -1.86, 0.11, 0.045, 0.08);
  }
  for (const z of [-1.35, -0.75, -0.15, 0.45, 1.05, 1.65]) {
    box(wood, 1.095, 2.91, z, 0.25, 0.095, 0.08);
    box(wood, -2.215, 2.91, z, 0.25, 0.095, 0.08);
  }

  // Rooftop bath emblem, supported by four posts seated on the roof slopes.
  const tx = -0.56, tz = -0.32;
  for (const x of [tx - 0.59, tx + 0.59]) for (const z of [tz - 0.53, tz + 0.53])
    box(dark, x, 3.70, z, 0.13, 0.49, 0.13);
  roundedBox(dark, tx, 3.99, tz, 1.75, 0.16, 1.56, 0.025, soft);
  turned(wood, tx, 4.06, tz, [[0.62, 0], [0.73, 0.08], [0.78, 0.84], [0.77, 0.94], [0.65, 0.94], [0.64, 0.79]], 16);
  for (const y of [4.25, 4.75]) turned(m['bath-hoops'], tx, y, tz, [[0.766, 0], [0.783, 0.02], [0.783, 0.12], [0.766, 0.14]], 16);
  turned(sand, tx, 4.94, tz, [[0.78, 0], [0.80, 0.035], [0.80, 0.10], [0.64, 0.10], [0.64, 0.025]], 16);
  cylinder(teal, tx, 4.965, tz, 0.64, 0.015, { seg: 16, res: 5 });
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const p = box(dark, tx + Math.sin(a) * 0.744, 4.57, tz + Math.cos(a) * 0.744, 0.014, 0.67, 0.008);
    transform(p, { rotY: a * 180 / Math.PI, about: [tx + Math.sin(a) * 0.744, 4.57, tz + Math.cos(a) * 0.744] });
  }
  // Continuous low-poly steam, rising out of the bath rather than hovering.
  turned(m['foam-and-steam'], tx - 0.03, 4.97, tz, [[0.08, 0], [0.18, 0.15], [0.24, 0.35], [0.22, 0.56], [0.13, 0.77], [0, 0.89]], 10);
  turned(m['foam-and-steam'], tx + 0.29, 4.97, tz + 0.06, [[0.045, 0], [0.095, 0.11], [0.11, 0.23], [0.06, 0.36], [0, 0.43]], 8);
  // Bamboo spout and two little cedar bath buckets echo the source rooftop props.
  cylinder(bamboo, tx + 0.73, 4.57, tz - 0.42, 0.075, 1.10, { seg: 8, res: 5 });
  cylinder(bamboo, tx + 0.56, 5.09, tz - 0.42, 0.065, 0.41, { axis: 'x', seg: 8, res: 5 });
  for (const x of [tx - 0.40, tx + 0.31]) {
    turned(wood, x, 4.97, tz + 0.38, [[0.105, 0], [0.14, 0.17], [0.105, 0.17], [0.08, 0.04]], 8);
    box(sand, x, 5.09, tz + 0.38, 0.24, 0.035, 0.04);
  }

  // Right-hand open-air footbath deck, red parasol and bamboo privacy screen.
  box(dark, 1.68, 0.25, 0.04, 1.44, 0.08, 4.18);
  for (let i = 0; i < 10; i++) box(wood, 1.68, 0.302, -1.84 + i * 0.414, 1.40, 0.024, 0.40);
  const bx = 1.65, bz = 1.13;
  roundedBox(stone, bx, 0.375, bz, 1.02, 0.13, 1.64, 0.045, soft);
  box(m['mint-tile'], bx, 0.425, bz, 0.93, 0.12, 1.55);
  roundedBox(teal, bx, 0.489, bz, 0.72, 0.018, 1.34, 0.06, soft);
  // Flat annular strips catch the light without alpha or extra textures.
  for (const [z, r] of [[0.65, 0.10], [0.65, 0.17], [1.39, 0.18]]) {
    const positions = [], uvs = [], indices = [];
    for (let i = 0; i <= 12; i++) for (const radius of [r, r + 0.012]) {
      const a = i * Math.PI / 6;
      positions.push(bx + Math.cos(a) * radius, 0.500, z + Math.sin(a) * radius);
      uvs.push(i / 12, radius);
    }
    for (let i = 0; i < 12; i++) {
      const q = i * 2;
      indices.push(q, q + 2, q + 3, q, q + 3, q + 1);
    }
    const p = surface(m['water'], positions, uvs, indices);
    p.normals = Array.from({ length: positions.length / 3 }, () => [0, 1, 0]).flat();
  }
  for (const x of [bx - 0.46, bx + 0.46]) box(sand, x, 0.505, bz, 0.11, 0.08, 1.59);
  for (const z of [bz - 0.74, bz + 0.74]) box(sand, bx, 0.505, z, 0.86, 0.08, 0.11);
  for (const z of [0.62, 0.98, 1.34, 1.70]) {
    box(white, bx - 0.46, 0.548, z, 0.11, 0.004, 0.009);
    box(white, bx + 0.46, 0.548, z, 0.11, 0.004, 0.009);
  }
  for (const z of [0.61, 1.60]) box(dark, 2.25, 0.43, z, 0.15, 0.24, 0.12);
  for (const x of [2.17, 2.33]) roundedBox(wood, x, 0.58, bz, 0.14, 0.10, 1.61, 0.02, soft);
  for (const z of [0.76, 1.03]) {
    cylinder(white, 2.25, 0.695, z, 0.065, 0.20, { axis: 'z', seg: 8, res: 5 });
    box(m['peach-canvas'], 2.25, 0.759, z, 0.11, 0.008, 0.035);
  }
  box(m.charcoal, 1.69, 0.320, 2.035, 1.23, 0.012, 0.075);
  for (let i = 0; i < 5; i++) box(m.steel, 1.19 + i * 0.25, 0.329, 2.035, 0.023, 0.006, 0.069);
  turned(wood, 2.13, 0.314, -0.86, [[0.12, 0], [0.17, 0.28], [0.135, 0.28], [0.095, 0.05]], 10);
  cylinder(teal, 2.13, 0.52, -0.86, 0.13, 0.012, { seg: 10, res: 5 });
  box(sand, 2.13, 0.58, -0.86, 0.32, 0.035, 0.05);
  cylinder(m.brass, 1.22, 0.70, 0.42, 0.025, 0.43, { seg: 8, res: 5 });
  cylinder(m.brass, 1.31, 0.90, 0.42, 0.025, 0.21, { axis: 'x', seg: 8, res: 5 });

  for (let i = 0; i < 8; i++) {
    const x = 1.16 + i * 0.16;
    cylinder(i % 2 ? bamboo : teal, x, 1.13, -1.36, 0.071, 1.62, { seg: 8, res: 5 });
    for (const y of [0.67, 1.25, 1.77]) box(sand, x, y, -1.285, 0.13, 0.035, 0.013);
  }
  for (const y of [0.53, 1.67]) box(dark, 1.72, y, -1.42, 1.35, 0.07, 0.08);
  const ux = 1.76, uz = -0.35;
  cylinder(dark, ux, 1.54, uz, 0.035, 2.46, { seg: 8, res: 5 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
    const rim1 = [ux + Math.cos(a) * 0.65, 2.53, uz + Math.sin(a) * 0.65];
    const rim2 = [ux + Math.cos(b) * 0.65, 2.53, uz + Math.sin(b) * 0.65];
    const verts = [ux, 2.83, uz, ...rim2, ...rim1];
    surface(i % 2 ? m['rose-canvas'] : m['coral-canvas'], verts, [0.5, 0, 1, 1, 0, 1], [0, 1, 2]);
    beam(white, rim1, rim2, 0.025);
  }
  cylinder(m.brass, ux, 2.85, uz, 0.045, 0.12, { seg: 8, res: 5 });
  box(dark, 1.10, 1.99, -0.41, 0.08, 0.06, 0.58);
  box(dark, 1.10, 1.62, -0.59, 0.08, 0.67, 0.39);
  crop(atlas, 1.147, 1.62, -0.59, 0.34, 0.61, '+x', 140, 3, 112, 152);

  // Neighbourhood details: towel return, plants, AC brackets and service fittings.
  roundedBox(teal, 0.66, 0.59, -2.105, 0.55, 0.76, 0.30, 0.035, soft);
  box(dark, 0.66, 0.97, -2.105, 0.58, 0.07, 0.33);
  box(m.charcoal, 0.66, 0.82, -2.279, 0.35, 0.095, 0.002);
  crop(atlas, 0.66, 0.58, -2.261, 0.40, 0.18, '-z', 133, 207, 120, 46);
  box(m.steel, -1.38, 1.02, -2.095, 0.95, 0.60, 0.30);
  cylinder(m.charcoal, -1.54, 1.02, -2.257, 0.20, 0.025, { axis: 'z', seg: 12, res: 5 });
  cylinder(stone, -1.54, 1.02, -2.273, 0.16, 0.008, { axis: 'z', seg: 12, res: 5 });
  for (let i = 0; i < 5; i++) box(m.charcoal, -1.06, 0.83 + i * 0.09, -2.251, 0.25, 0.02, 0.01);
  for (const x of [-1.74, -1.05]) {
    box(m.charcoal, x, 0.68, -2.09, 0.07, 0.08, 0.34);
    box(m.charcoal, x, 0.80, -1.97, 0.07, 0.29, 0.06);
  }
  cylinder(white, -0.77, 1.29, -1.99, 0.035, 0.91, { seg: 8, res: 5 });
  box(stone, 0.42, 1.39, -1.965, 0.38, 0.42, 0.10);
  for (let i = 0; i < 4; i++) box(m.charcoal, 0.42, 1.27 + i * 0.08, -2.021, 0.28, 0.025, 0.01);
  function plant(x, z, height = 0.72, scale = 1) {
    turned(m['clay-parasol-and-pots'], x, 0.21, z, [[0.12 * scale, 0], [0.18 * scale, 0.28], [0.19 * scale, 0.31], [0.14 * scale, 0.31]], 8);
    cylinder(m.soil, x, 0.507, z, 0.145 * scale, 0.01, { seg: 8, res: 5 });
    for (let j = 0; j < 3; j++) {
      const px = x + (j - 1) * 0.065 * scale, pz = z + (j % 2 ? 0.055 : -0.035) * scale, top = height + (j % 2) * 0.15;
      cylinder(bamboo, px, (top + 0.49) / 2, pz, 0.018, top - 0.49, { seg: 6, res: 5 });
      for (const s of [-1, 1]) {
        const verts = [px, top - 0.09, pz, px + s * 0.10 * scale, top + 0.02, pz - 0.055 * scale,
          px + s * 0.23 * scale, top + 0.055, pz, px + s * 0.10 * scale, top + 0.02, pz + 0.055 * scale];
        const leaf = surface(m.leaves, verts, [0, 0.5, 0.5, 0, 1, 0.5, 0.5, 1], [0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 2, 3]);
        transform(leaf, { rotY: j * 49, about: [px, top - 0.045, pz] });
      }
    }
  }
  plant(-2.28, 2.10, 0.93, 0.60);
  plant(2.14, -1.78, 1.01);
  roundedBox(dark, -1.37, 0.63, 2.23, 0.60, 0.70, 0.08, 0.02, soft);
  box(teal, -1.37, 0.63, 2.274, 0.51, 0.61, 0.008);
  crop(atlas, -1.37, 0.60, 2.279, 0.32, 0.43, '+z', 140, 3, 112, 152);
  for (const x of [-1.60, -1.14]) box(dark, x, 0.26, 2.19, 0.055, 0.10, 0.18);
  crop(atlas, 1.64, 0.365, 1.956, 0.68, 0.21, '+z', 2, 207, 124, 46);
  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.47 } };
}
