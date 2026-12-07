// Keep the original striped tower, two pitched-roof wings, chimney, jetty and rowing boat.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, sidingTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

// Palette values are sRGB; glTF base-colour factors are linear.
const rgba = (c, k = 1) => [...c.map((v) => {
  const s = v / 255;
  return (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * k;
}), 1];
const rgb = (c) => `rgb(${c.join(',')})`;
const soft = { res: 10, seg: 1 };

function registerPart(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// A small revolved profile supplies tapering masonry, the lantern cap and hollow life rings.
function lathe(material, cx, cz, profile, seg = 12) {
  const p = [], n = [], uv = [], ix = [];
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
    const len = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / len, ny = (r0 - r1) / len;
    for (let s = 0; s < seg; s++) {
      const k = p.length / 3;
      for (const [r, y, f] of [[r0, y0, s], [r0, y0, s + 1], [r1, y1, s + 1], [r1, y1, s]]) {
        const a = f / seg * Math.PI * 2;
        p.push(cx + r * Math.cos(a), y, cz + r * Math.sin(a));
        n.push(nr * Math.cos(a), ny, nr * Math.sin(a));
        uv.push(f / seg, y);
      }
      ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
  }
  return registerPart(material, p, n, uv, ix);
}

function beam(material, a, b, width = 0.035, depth = width) {
  const mid = a.map((v, k) => (v + b[k]) / 2);
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const part = box(material, 0, 0, 0, width, Math.hypot(dx, dy, dz), depth);
  transform(part, { rotZ: -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI });
  transform(part, { rotX: Math.atan2(dz, dy) * 180 / Math.PI, move: mid });
  return part;
}

function atlasCell(material, x, y, z, w, h, face, rect) {
  const part = decal(material, x, y, z, w, h, face);
  const [u, v, tw, th] = rect.map((s) => s / 256);
  part.uvs = [u, v + th, u + tw, v + th, u + tw, v, u, v];
  return part;
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (key, c, k = 1) => { M[key] = materials.push({ name: key, color: rgba(c, k) }) - 1; };
  const tex = async (key, value) => { M[key] = materials.push({ name: key, texture: textures.length }) - 1; textures.push(await value); };
  await tex('warm limewashed masonry', plasterTexture(P.ivory, { size: 256 }));
  await tex('blue grey lap siding', sidingTexture(P.sky, { size: 256, boards: 6 }));
  await tex('slate roof', roofTexture(P.navy, { size: 256, rows: 6 }));
  await tex('salt worn oak', woodTexture('oak', { size: 128, marks: false }));
  await tex('opaque reflected glass', glassTexture({ tint: P.sky, curtain: P.cream, size: 128 }));
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  await tex('Korean harbour signs and window interior', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.cream}"/>
    <rect x="3" y="3" width="250" height="74" rx="9" fill="${c.navy}" stroke="${c.brass}" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c.ivory}">
      <text x="128" y="33" font-size="29">해안 등대와</text><text x="128" y="65" font-size="30">보트하우스</text>
    </g>
    <rect x="2" y="82" width="60" height="28" rx="4" fill="${c.navy}"/>
    <text x="32" y="104" font-size="22" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c.ivory}">12-3</text>
    <rect x="66" y="82" width="76" height="28" rx="3" fill="${c.sage}"/>
    <text x="104" y="103" font-size="19" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c.charcoal}">안내소</text>
    <rect x="146" y="82" width="108" height="76" rx="3" fill="${c.ivory}" stroke="${c.teal}" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c.navy}">
      <text x="200" y="103" font-size="18">바다 산책</text><text x="200" y="152" font-size="12">구명조끼 착용</text>
    </g>
    <path d="M154 132 Q166 117 177 129 T200 125 T225 127 T246 116" fill="none" stroke="${c.teal}" stroke-width="5"/>
    <path d="M156 138 Q179 126 198 139 T246 130" fill="none" stroke="${c.sky}" stroke-width="3"/>
    <rect x="2" y="114" width="138" height="110" fill="${c.navy}"/>
    <rect x="7" y="119" width="128" height="100" fill="${c.teal}"/>
    <path d="M10 124 H32 L25 214 H10Z M132 123 H117 L121 216 H132Z" fill="${c.cream}"/>
    <rect x="25" y="167" width="95" height="6" fill="${rgb(WOODS.oak.base)}"/>
    <rect x="25" y="203" width="95" height="7" fill="${rgb(WOODS.oak.base)}"/>
    <rect x="37" y="145" width="12" height="22" fill="${c.butter}"/><rect x="51" y="138" width="9" height="29" fill="${c.clay}"/>
    <rect x="62" y="143" width="10" height="24" fill="${c.sky}"/><circle cx="99" cy="153" r="12" fill="${c.cream}"/>
    <path d="M99 144 V161 M91 154 Q99 166 107 154 M95 149 H103" stroke="${c.navy}" stroke-width="2" fill="none"/>
    <path d="M39 189 L50 177 L63 190Z" fill="${c.ivory}"/><path d="M35 192 H68 L63 199 H40Z" fill="${c.clay}"/>
    <rect x="87" y="181" width="23" height="21" fill="${c.sand}"/><path d="M89 187 H108 M89 194 H108" stroke="${c.clay}" stroke-width="2"/>
    <path d="M37 122 L86 199 M56 121 L111 207" stroke="${c.white}" stroke-width="8" opacity=".16"/>
    <rect x="145" y="164" width="109" height="42" rx="4" fill="${c.navy}"/>
    <text x="200" y="192" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${c.ivory}">안전제일</text>
    <path d="M5 241 Q24 229 44 241 T83 241 T122 241 T161 241 T200 241 T250 241" fill="none" stroke="${c.sky}" stroke-width="4"/>
  </svg>`, 256, 256));
  color('ivory trim', P.ivory); color('navy ironwork', P.navy); color('faded coral stripes', P.clay);
  color('teal paint', P.teal); color('sandstone', P.warmGrey); color('water', P.teal, 0.85);
  color('foam', P.sky); color('brass', P.brass); color('warm light', P.butter); color('dark recess', P.charcoal, 0.78);
  color('sage leaves', P.sage, 0.8); color('mint leaves', P.mint, 0.82); color('terracotta', P.clay, 0.94);
  color('shoreline rocks', P.warmGrey, 0.75);
  const wall = M['warm limewashed masonry'], siding = M['blue grey lap siding'], roof = M['slate roof'];
  const wood = M['salt worn oak'], glass = M['opaque reflected glass'], atlas = M['Korean harbour signs and window interior'];
  const trim = M['ivory trim'], navy = M['navy ironwork'], coral = M['faded coral stripes'], teal = M['teal paint'];
  const stone = M.sandstone, brass = M.brass, light = M['warm light'], dark = M['dark recess'];
  const cyl = (m, x, y, z, r, h, opts = {}) => cylinder(m, x, y, z, r, h, { seg: 8, res: 10, ...opts });

  // Original square seawall and water apron establish the exact catalog footprint.
  box(stone, 0, 0.04, 0, row.w, 0.08, row.d);
  box(M.water, 0, 0.09, 0, 5.08, 0.02, 4.78);
  roundedBox(stone, 0, 0.16, -0.44, 4.88, 0.12, 3.65, 0.045, soft);
  box(trim, 0, 0.222, -0.44, 4.75, 0.025, 3.52);
  for (const x of [-2.45, 2.45]) box(stone, x, 0.16, -0.44, 0.09, 0.12, 3.72);
  for (let i = 0; i < 5; i++) box(M.foam, -2.03 + i * 0.92, 0.103, 2.25 - (i % 2) * 0.12, 0.38, 0.005, 0.02);

  // Keeper's cottage and attached, lower boathouse: retain both original gables.
  box(stone, -0.03, 0.35, -0.32, 2.32, 0.25, 2.78);
  box(wall, -0.03, 1.38, -0.32, 2.22, 2.05, 2.68, { uv: 1.6, res: 0.8 });
  prism(roof, wall, -0.03, 2.43, -0.32, 2.51, 2.98, 0.76, { ridge: 'x', uv: 1.8, res: 0 });
  box(navy, -0.03, 3.21, -0.32, 2.58, 0.085, 0.12);
  box(stone, 1.59, 0.35, -0.15, 1.58, 0.25, 2.43);
  box(siding, 1.59, 1.18, -0.15, 1.5, 1.73, 2.33, { uv: 1.55, res: 0.8 });
  prism(roof, siding, 1.59, 2.08, -0.15, 1.72, 2.61, 0.49, { ridge: 'x', uv: 1.6, res: 0 });
  box(navy, 1.59, 2.59, -0.15, 1.77, 0.07, 0.1);
  for (const z of [-1.8, 1.165]) box(trim, -0.03, 2.43, z, 2.58, 0.11, 0.08);
  for (const z of [-1.45, 1.15]) box(trim, 1.59, 2.08, z, 1.76, 0.095, 0.075);
  for (const x of [-1.12, 1.05]) box(trim, x, 1.38, 1.044, 0.075, 2.06, 0.075);
  for (const z of [-1.29, 0.985]) box(trim, 2.352, 1.17, z, 0.055, 1.72, 0.08);

  // The principal door is centred on the +z entrance, in a connected glazed porch.
  box(stone, 0, 0.12, 1.78, 1.15, 0.08, 1.34);
  box(siding, 0, 1.2, 1.71, 1.07, 2.08, 1.37);
  const porchRoof = box(roof, 0, 2.31, 1.72, 1.27, 0.09, 1.45, { uv: 1.4 });
  transform(porchRoof, { rotX: 5, about: [0, 2.31, 1.72] });
  box(trim, 0, 2.205, 2.4, 1.13, 0.1, 0.09);
  for (const x of [-0.425, 0.425]) box(navy, x, 1.16, 2.412, 0.065, 2.04, 0.072);
  box(navy, 0, 2.147, 2.412, 0.91, 0.065, 0.072);
  box(teal, 0, 1.135, 2.385, 0.76, 1.95, 0.05);
  decal(glass, 0, 1.47, 2.411, 0.58, 0.98, '+z');
  box(trim, 0, 1.03, 2.418, 0.64, 0.055, 0.018);
  box(brass, 0.258, 1.02, 2.43, 0.038, 0.24, 0.032);
  box(trim, 0, 0.185, 2.405, 0.92, 0.055, 0.09);
  box(stone, -0.72, 0.13, 2.11, 0.3, 0.1, 0.49);
  box(trim, -0.585, 0.18, 2.11, 0.19, 0.08, 0.49);
  atlasCell(atlas, 0, 1.56, 2.417, 0.44, 0.16, '+z', [64, 80, 80, 32]);
  atlasCell(atlas, -0.41, 2.04, 2.449, 0.2, 0.1, '+z', [0, 80, 64, 32]);
  box(navy, 0.57, 1.96, 2.31, 0.12, 0.12, 0.19);
  roundedBox(light, 0.57, 1.86, 2.37, 0.13, 0.16, 0.13, 0.025, soft);
  box(navy, 0.57, 1.98, 2.35, 0.2, 0.065, 0.19);
  for (const x of [-0.55, 0.55]) {
    const side = x < 0 ? '-x' : '+x';
    decal(glass, x, 1.4, 1.69, 0.75, 1.12, side);
    for (const z of [1.3, 2.08]) box(trim, x, 1.4, z, 0.06, 1.2, 0.055);
    for (const y of [0.82, 1.4, 1.98]) box(trim, x, y, 1.69, 0.06, 0.055, 0.82);
  }

  function window(x, y, z, w, h, facing, interior = false) {
    const start = allParts().length;
    box(navy, 0, 0, 0, w + 0.12, h + 0.12, 0.055);
    decal(glass, 0, 0, 0.032, w, h, '+z');
    if (interior) atlasCell(atlas, 0, 0, 0.034, w, h, '+z', [2, 114, 138, 110]);
    for (const sx of [-1, 1]) box(trim, sx * (w / 2 + 0.015), 0, 0.045, 0.055, h + 0.1, 0.06);
    for (const sy of [-1, 1]) box(trim, 0, sy * (h / 2 + 0.015), 0.045, w + 0.1, 0.06, 0.065);
    box(trim, 0, 0, 0.046, 0.045, h, 0.065);
    box(trim, 0, -h / 2 - 0.08, 0.063, w + 0.22, 0.075, 0.16);
    const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
    for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
  }
  window(-0.77, 1.43, 1.04, 0.41, 0.94, '+z', true);
  window(-0.03, 1.43, -1.676, 1.22, 0.95, '-z', true);
  window(2.35, 1.27, -0.2, 0.86, 0.84, '+x', true);
  window(1.62, 1.22, -1.322, 0.74, 0.78, '-z');

  // Timber double doors, sliding hardware and a supported striped canopy.
  box(navy, 1.61, 1.12, 1.035, 1.14, 1.73, 0.065);
  for (const x of [1.35, 1.87]) {
    box(wood, x, 1.1, 1.077, 0.49, 1.63, 0.035, { uv: 0.72 });
    for (const dx of [-0.2, 0.2]) box(trim, x + dx, 1.1, 1.102, 0.035, 1.63, 0.025);
    decal(glass, x, 1.54, 1.104, 0.32, 0.44, '+z');
    box(brass, x + (x < 1.6 ? 0.17 : -0.17), 1.03, 1.122, 0.025, 0.19, 0.04);
    beam(trim, [x - 0.19, 0.4, 1.106], [x + 0.19, 1.19, 1.106], 0.038, 0.025);
  }
  box(navy, 1.61, 2.01, 1.13, 1.36, 0.045, 0.06);
  for (let i = 0; i < 6; i++) {
    const canopy = box(i % 2 ? trim : teal, 1.025 + i * 0.235, 2.05, 1.31, 0.236, 0.065, 0.45);
    transform(canopy, { rotX: 7, about: [1.61, 2.05, 1.31] });
  }
  for (const x of [0.97, 2.24]) beam(navy, [x, 1.8, 1.08], [x, 2.02, 1.48], 0.04);
  roundedBox(navy, -0.02, 2.66, 1.223, 2.18, 0.58, 0.095, 0.035, soft);
  atlasCell(atlas, -0.02, 2.66, 1.275, 2.08, 0.53, '+z', [0, 0, 256, 80]);
  for (const x of [-0.84, 0.8]) box(brass, x, 2.46, 1.19, 0.045, 0.34, 0.075);

  // Original lighthouse: five tapered bands, an iron gallery and a warm lantern.
  const tx = -1.58, tz = -0.59;
  lathe(stone, tx, tz, [[0, 0.235], [0.7, 0.235], [0.7, 0.53], [0.62, 0.59], [0, 0.59]], 12);
  const y0 = 0.56, y1 = 4.65, radiusAt = (y) => 0.61 - (y - y0) / (y1 - y0) * 0.17;
  for (let i = 0; i < 5; i++) {
    const lo = y0 + (y1 - y0) * i / 5, hi = y0 + (y1 - y0) * (i + 1) / 5;
    lathe(i % 2 ? coral : wall, tx, tz, [[radiusAt(lo), lo], [radiusAt(hi), hi]], 12);
  }
  cyl(trim, tx, 0.61, tz, 0.625, 0.09, { seg: 12 });
  // Narrow tower windows sit tangent to the polygonal masonry, with lintels and sills.
  for (const y of [1.04, 2.58, 3.91]) {
    const r = radiusAt(y);
    window(tx, y, tz + r, 0.18, 0.36, '+z');
  }
  cyl(navy, tx, 4.69, tz, 0.73, 0.14, { seg: 12 });
  cyl(trim, tx, 4.79, tz, 0.52, 0.075, { seg: 12 });
  for (const y of [4.89, 5.15]) {
    lathe(navy, tx, tz, [[0.69, y - 0.025], [0.73, y - 0.025], [0.73, y + 0.025], [0.69, y + 0.025], [0.69, y - 0.025]], 12);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(navy, tx + Math.cos(a) * 0.71, 4.99, tz + Math.sin(a) * 0.71, 0.038, 0.52, 0.038);
  }
  cyl(light, tx, 5.13, tz, 0.445, 0.59, { seg: 8 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(navy, tx + Math.cos(a) * 0.445, 5.15, tz + Math.sin(a) * 0.445, 0.035, 0.65, 0.035);
    const faceAngle = a + Math.PI / 8;
    const pane = decal(glass, 0, 0, 0, 0.285, 0.46, '+z');
    transform(pane, { rotY: 90 - faceAngle * 180 / Math.PI, move: [tx + Math.cos(faceAngle) * 0.413, 5.15, tz + Math.sin(faceAngle) * 0.413] });
  }
  cyl(brass, tx, 5.15, tz + 0.445, 0.167, 0.024, { axis: 'z', seg: 12 });
  cyl(light, tx, 5.15, tz + 0.462, 0.125, 0.025, { axis: 'z', seg: 12 });
  cyl(navy, tx, 5.45, tz, 0.5, 0.08, { seg: 12 });
  lathe(coral, tx, tz, [[0, 5.48], [0.57, 5.48], [0.5, 5.58], [0.19, 5.77], [0, 5.77]], 12);
  cyl(brass, tx, 5.795, tz, 0.045, 0.11);
  box(brass, tx, 5.8, tz, 0.31, 0.035, 0.035);

  // Brick chimney, flue hood, gutters, downpipes, a rear AC unit and meter.
  box(coral, 0.64, 3.02, -0.98, 0.27, 0.86, 0.31);
  for (const y of [2.77, 2.98, 3.19]) box(trim, 0.64, y, -0.819, 0.27, 0.014, 0.008);
  box(trim, 0.64, 3.45, -0.98, 0.37, 0.085, 0.4);
  box(dark, 0.64, 3.53, -0.98, 0.19, 0.09, 0.21);
  box(navy, 0.64, 3.6, -0.98, 0.3, 0.05, 0.3);
  for (const z of [-1.82, 1.17]) {
    box(navy, -0.03, 2.43, z, 2.6, 0.065, 0.085);
    cyl(navy, 1.12, 1.33, z, 0.035, 2.12);
    for (const y of [0.63, 1.87]) box(brass, 1.12, y, z, 0.095, 0.035, 0.09);
  }
  for (const x of [-0.79, -0.26]) beam(navy, [x, 0.64, -1.69], [x, 0.92, -1.93], 0.045);
  roundedBox(trim, -0.53, 1.01, -1.88, 0.78, 0.48, 0.34, 0.035, soft);
  cyl(navy, -0.66, 1.02, -2.059, 0.16, 0.025, { axis: 'z', seg: 12 });
  for (let i = 0; i < 5; i++) box(stone, -0.29, 0.88 + i * 0.065, -2.06, 0.17, 0.016, 0.025);
  beam(trim, [-0.09, 0.94, -1.78], [0.05, 0.43, -1.78], 0.04);
  box(stone, 0.79, 1.08, -1.74, 0.24, 0.35, 0.14);
  atlasCell(atlas, 1.6, 1.89, -1.375, 0.58, 0.23, '-z', [144, 160, 112, 48]);

  // Timber jetty, mooring posts and a hollow clinker-style rowing dinghy.
  box(wood, 1.12, 0.235, 1.79, 0.74, 0.15, 1.2, { uv: 0.8 });
  for (let i = 0; i < 8; i++) box(wood, 1.12, 0.325, 1.25 + i * 0.15, 0.78, 0.045, 0.137, { uv: 0.6 });
  for (const x of [0.8, 1.43]) for (const z of [1.38, 2.25]) {
    cyl(wood, x, 0.28, z, 0.047, 0.4);
    cyl(navy, x, 0.48, z, 0.059, 0.04);
  }
  const boatX = 1.92, boatZ = 1.83;
  const outline = [[-0.18, -0.43], [0.18, -0.43], [0.27, -0.12], [0.23, 0.25], [0, 0.57], [-0.23, 0.25], [-0.27, -0.12]];
  const hull = (mat, scale0, bottom, scale1, top) => {
    const p = [], n = [], uv = [], ix = [];
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length], k = p.length / 3;
      const nx = b[1] - a[1], nz = a[0] - b[0], len = Math.hypot(nx, nz);
      for (const [v, s, y] of [[a, scale0, bottom], [b, scale0, bottom], [b, scale1, top], [a, scale1, top]]) {
        p.push(boatX + v[0] * s, y, boatZ + v[1] * s); n.push(nx / len, 0.2, nz / len); uv.push(v[0], v[1]);
      }
      ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
    return registerPart(mat, p, n, uv, ix);
  };
  hull(coral, 0.61, 0.12, 0.99, 0.31);
  hull(trim, 0.99, 0.31, 1, 0.39);
  hull(wood, 0.87, 0.37, 0.53, 0.16);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    beam(navy, [boatX + a[0], 0.395, boatZ + a[1]], [boatX + b[0], 0.395, boatZ + b[1]], 0.026);
  }
  box(wood, boatX, 0.18, boatZ, 0.25, 0.04, 0.59);
  for (const z of [1.6, 1.98]) box(wood, boatX, 0.345, z, 0.42, 0.04, 0.115);
  beam(brass, [1.71, 0.4, 1.39], [2.11, 0.4, 2.17], 0.026);
  const paddle = box(wood, 2.1, 0.4, 2.15, 0.09, 0.026, 0.2);
  transform(paddle, { rotY: 27, about: [2.1, 0.4, 2.15] });
  beam(brass, [1.45, 0.46, 2.25], [1.72, 0.38, 2.13], 0.013);

  // A life ring and oars are immediate, readable cues for the boathouse's role.
  const life = lathe(coral, 0, 0, [[0.145, -0.032], [0.245, -0.032], [0.245, 0.032], [0.145, 0.032], [0.145, -0.032]], 12);
  transform(life, { rotX: 90 });
  transform(life, { rotY: 90, move: [2.397, 1.29, 0.63] });
  for (const dy of [-0.195, 0.195]) box(trim, 2.434, 1.29 + dy, 0.63, 0.018, 0.095, 0.09);
  for (const dz of [-0.195, 0.195]) box(trim, 2.434, 1.29, 0.63 + dz, 0.018, 0.09, 0.095);
  for (const z of [0.57, 0.69]) box(brass, 2.393, 1.57, z, 0.075, 0.09, 0.028);
  for (const dz of [-0.08, 0.08]) {
    beam(wood, [2.393, 0.36, -0.85 + dz], [2.393, 1.87, -0.55 + dz], 0.032);
    box(wood, 2.393, 1.74, -0.58 + dz, 0.045, 0.32, 0.095);
  }

  // Grounded small furnishings: a slatted bench, notice, planters and lidded bins.
  for (const x of [-2.04, -1.16]) {
    for (const z of [0.81, 1.12]) box(navy, x, 0.42, z, 0.045, 0.38, 0.045);
    box(navy, x, 0.79, 0.81, 0.045, 0.73, 0.045);
  }
  for (let i = 0; i < 3; i++) box(wood, -1.6, 0.63, 0.83 + i * 0.14, 1.07, 0.055, 0.12);
  for (const y of [0.85, 1.04]) box(wood, -1.6, y, 0.81, 1.1, 0.135, 0.045);
  box(navy, -0.88, 0.83, 1.33, 0.06, 1.18, 0.06);
  box(wood, -0.88, 1.24, 1.33, 0.56, 0.62, 0.07);
  atlasCell(atlas, -0.88, 1.24, 1.37, 0.49, 0.55, '+z', [144, 80, 112, 80]);
  function plant(x, z, scale = 1) {
    const y = 0.235;
    lathe(M.terracotta, x, z, [[0, y], [0.115 * scale, y], [0.155 * scale, y + 0.25 * scale], [0.17 * scale, y + 0.25 * scale], [0.17 * scale, y + 0.29 * scale], [0, y + 0.29 * scale]], 8);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const part = box(i % 2 ? M['sage leaves'] : M['mint leaves'], x, y + 0.39 * scale, z, 0.085 * scale, 0.29 * scale, 0.06 * scale);
      transform(part, { rotZ: 25, about: [x, y + 0.28 * scale, z] });
      transform(part, { rotY: a * 180 / Math.PI, about: [x, y, z] });
    }
  }
  plant(-0.83, 0.57, 0.86); plant(0.68, 0.9, 0.86); plant(-2.06, -1.65, 1.12);
  for (const [x, mat] of [[1.52, teal], [1.98, navy]]) {
    roundedBox(mat, x, 0.49, -1.86, 0.34, 0.51, 0.36, 0.035, soft);
    box(trim, x, 0.77, -1.86, 0.38, 0.065, 0.4);
    box(brass, x, 0.65, -2.053, 0.13, 0.06, 0.02);
  }
  // Lamp base sits on the stone quay, and the lamp is sized to read at street distance.
  box(stone, -2.2, 0.28, 1.17, 0.19, 0.1, 0.19);
  cyl(navy, -2.2, 0.87, 1.17, 0.033, 1.12);
  box(navy, -2.2, 1.48, 1.17, 0.22, 0.07, 0.22);
  roundedBox(light, -2.2, 1.35, 1.17, 0.15, 0.21, 0.15, 0.02, soft);

  // Retain the original little shoreline rocks and navigation buoy on the water apron.
  for (const [x, z, r, h] of [[-1.92, 1.58, 0.23, 0.24], [-1.55, 1.69, 0.15, 0.16]]) {
    lathe(M['shoreline rocks'], x, z, [[0, 0.101], [r, 0.101], [r * 0.91, 0.101 + h * 0.56], [r * 0.38, 0.101 + h], [0, 0.101 + h]], 6);
  }
  lathe(coral, -2.15, 1.94, [[0, 0.101], [0.12, 0.101], [0.08, 0.17], [0.025, 0.4], [0, 0.4]], 8);
  cyl(trim, -2.15, 0.27, 1.94, 0.061, 0.08);

  return { materials, textures, bake: { rays: 48, far: 0.95, strength: 0.44 } };
}
