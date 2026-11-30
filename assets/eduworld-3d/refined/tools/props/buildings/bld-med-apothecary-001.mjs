// 한방·약초 조제원: keep the original left-hand shop, herb yard, drawer facade,
// low hipped green roof and its large mortar-and-pestle landmark.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, woodTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const B = ink(WOODS.walnut.base), C = ink(P.cream), I = ink(P.ivory);
const T = ink(P.teal), S = ink(P.sage), A = ink(P.brass), N = ink(P.navy);

function crop(mat, x, y, z, w, h, facing, u, v, tw, th) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [u / 256, (v + th) / 256, (u + tw) / 256, (v + th) / 256,
    (u + tw) / 256, v / 256, u / 256, v / 256];
  return p;
}

// A hip is four tiled trapezoids with a short ridge, rather than a gable.
function hip(mat, trim, x, z, w, d, eave, rise) {
  const ridge = 0.86, top = eave + rise, p = [
    [[x - w / 2, eave, z + d / 2], [x + w / 2, eave, z + d / 2], [x + ridge / 2, top, z], [x - ridge / 2, top, z]],
    [[x + w / 2, eave, z - d / 2], [x - w / 2, eave, z - d / 2], [x - ridge / 2, top, z], [x + ridge / 2, top, z]],
    [[x + w / 2, eave, z + d / 2], [x + w / 2, eave, z - d / 2], [x + ridge / 2, top, z]],
    [[x - w / 2, eave, z - d / 2], [x - w / 2, eave, z + d / 2], [x - ridge / 2, top, z]],
  ];
  for (let f = 0; f < p.length; f++) {
    const vs = p[f], a = vs[1].map((v, k) => v - vs[0][k]), b = vs[2].map((v, k) => v - vs[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n), normal = n.map(v => v / len), pos = vs.flat();
    const uv = vs.flatMap(v => f < 2 ? [v[0] / 1.6, Math.hypot(v[2] - z, v[1] - top) / 1.6] : [v[2] / 1.6, Math.hypot(v[0] - x - (f === 2 ? ridge / 2 : -ridge / 2), v[1] - top) / 1.6]);
    allParts().push({ material: mat, positions: pos, normals: vs.flatMap(() => normal), uvs: uv,
      indices: vs.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [0, 1, 2].map(k => Math.min(...vs.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vs.map(v => v[k]))) } });
  }
  for (const s of [-1, 1]) {
    box(trim, x, eave - 0.035, z + s * d / 2, w, 0.09, 0.08);
    box(trim, x + s * w / 2, eave - 0.035, z, 0.08, 0.09, d);
  }
}

// Eight-sided tapered flower pots and a twelve-sided, open mortar bowl.
// A short ring profile keeps all of these substantially cheaper than bevelled cylinders.
function turned(mat, x, y, z, profile, seg = 10) {
  const pos = [], normals = [], uvs = [], indices = [];
  for (let row = 0; row < profile.length - 1; row++) {
    const [r0, h0] = profile[row], [r1, h1] = profile[row + 1], dy = h1 - h0, dr = r1 - r0;
    const len = Math.hypot(dy, dr) || 1, base = pos.length / 3;
    for (const [r, h] of [[r0, h0], [r1, h1]]) for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
      pos.push(x + r * co, y + h, z + r * si);
      normals.push(co * dy / len, -dr / len, si * dy / len); uvs.push(j / seg, h);
    }
    for (let j = 0; j < seg; j++) {
      const q = base + j, q1 = q + seg + 1;
      indices.push(q, q1, q1 + 1, q, q1 + 1, q + 1);
    }
  }
  allParts().push({ material: mat, positions: pos, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...pos.filter((_, j) => j % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...pos.filter((_, j) => j % 3 === k))) } });
}

function limb(mat, a, b, width = 0.025) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
  const p = box(mat, 0, 0, 0, width, len, width);
  transform(p, { rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function atlas() {
  const jars = [P.sage, P.brass, P.clay, P.teal];
  let shelves = '';
  for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) {
    const x = 11 + j * 30, y = 21 + r * 44;
    shelves += `<rect x="${x}" y="${y}" width="22" height="29" rx="4" fill="${ink(jars[(j + r) % 4])}"/><rect x="${x - 1}" y="${y - 3}" width="24" height="6" rx="2" fill="${B}"/><rect x="${x + 3}" y="${y + 11}" width="16" height="9" rx="1" fill="${I}"/><path d="M${x + 7} ${y + 17}l4 -4 4 4" fill="none" stroke="${S}" stroke-width="2"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C}"/>
    <rect width="136" height="164" fill="${ink(P.sky)}"/>
    <rect x="5" y="8" width="126" height="152" rx="3" fill="${N}"/>
    <rect x="9" y="14" width="118" height="143" fill="${B}"/>
    ${shelves}
    <path d="M8 53h120M8 97h120M8 141h120" stroke="${A}" stroke-width="5"/>
    <path d="M12 5L5 88M51 5L5 164M134 32L72 164" stroke="${I}" opacity=".18" stroke-width="10"/>
    <rect x="2" width="7" height="164" fill="${I}" opacity=".56"/>
    <rect x="140" y="4" width="112" height="154" rx="7" fill="${I}" stroke="${S}" stroke-width="3"/>
    <path d="M194 106v-65m0 34q-38 -4 -30 -28q28 -3 30 22m0 -9q28 -8 32 -25q-27 -3 -32 20m0 47q-25 -4 -30 -23q27 -5 30 17m0 -6q26 -4 33 -25q-28 -4 -33 19" fill="${S}" stroke="${T}" stroke-width="2"/>
    <text x="196" y="132" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${B}">우리 약초</text>
    <rect x="2" y="169" width="124" height="38" rx="5" fill="${T}"/>
    <text x="64" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${I}">영업중</text>
    <rect x="130" y="169" width="124" height="38" rx="5" fill="${N}"/>
    <text x="192" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="${I}">12-3</text>
    <rect x="2" y="213" width="124" height="40" rx="4" fill="${I}" stroke="${A}" stroke-width="2"/>
    <text x="64" y="241" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${B}">약초 · 차</text>
    <rect x="131" y="213" width="122" height="40" rx="4" fill="${I}"/>
    <text x="192" y="240" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${B}">정성 조제</text>
  </svg>`;
}

export default async function make(row) {
  const materials = [], textures = [], m = {};
  function color(name, c, k = 1) { m[name] = materials.push({ name, color: rgb(c, k) }) - 1; }
  async function tex(name, promise) { textures.push(await promise); m[name] = materials.push({ name, texture: textures.length - 1 }) - 1; }
  await tex('cream-plaster', plasterTexture(P.cream, { size: 256, seed: 94 }));
  await tex('walnut-grain', woodTexture('walnut', { size: 256, marks: false }));
  await tex('sage-roof-tiles', roofTexture(P.teal, { size: 256, rows: 6 }));
  await tex('opaque-reflecting-glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }));
  await tex('Korean-apothecary-sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="100">
    <rect width="512" height="100" rx="9" fill="${I}"/>
    <rect x="5" y="5" width="502" height="90" rx="6" fill="none" stroke="${S}" stroke-width="5"/>
    <path d="M35 73V31m0 22q-23 -1 -23 -20q22 -1 23 16m0 -4q22 -1 23 -20q-22 -2 -23 15" fill="${S}" stroke="${T}" stroke-width="2"/>
    <text x="282" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="47" fill="${ink(P.charcoal)}">한방·약초 조제원</text>
  </svg>`, 512, 100));
  await tex('herbal-goods-and-street-labels', drawing(atlas(), 256, 256));
  color('ivory-painted-trim', P.ivory); color('sage-canvas', P.sage); color('mint-paint', P.mint);
  color('weathered-teal', P.teal); color('warm-stone', P.warmGrey); color('sand-stone', P.sand);
  color('brass', P.brass); color('clay-pots', P.clay); color('soil', WOODS.walnut.base, 0.68);
  color('leaf-sage', P.sage, 0.88); color('leaf-teal', P.teal, 0.85); color('metal-steel', P.steel);
  color('charcoal', P.charcoal); color('butter-glow', P.butter); color('peach-goods', P.peach);
  const wall = m['cream-plaster'], wood = m['walnut-grain'], roof = m['sage-roof-tiles'];
  const white = m['ivory-painted-trim'], stone = m['warm-stone'], green = m['weathered-teal'];
  const brass = m.brass, atlasMat = m['herbal-goods-and-street-labels'], glass = m['opaque-reflecting-glass'];
  const soft = { seg: 1, res: 8, uv: 1 };
  const cx = -0.575, front = 2.27, back = -1.73, right = 1.15;

  // The slab fixes the exact catalogue footprint and puts every street object on the ground.
  roundedBox(stone, 0, 0.05, 0, row.w, 0.10, row.d, 0.035, soft);
  box(m['sand-stone'], cx, 0.13, 0.25, 3.61, 0.06, 4.18);
  roundedBox(wall, cx, 1.805, 0.27, 3.45, 3.29, 4.0, 0.045, { seg: 1, res: 0.85, uv: 2 });
  box(wood, cx, 0.29, 0.27, 3.51, 0.25, 4.04, { uv: 1.4 });
  box(wood, cx, 2.29, 0.27, 3.55, 0.13, 4.07, { uv: 1.4 });
  box(wood, cx, 3.415, 0.27, 3.56, 0.10, 4.08, { uv: 1.4 });
  for (const x of [-2.28, 1.13]) for (const z of [back + 0.04, front - 0.04])
    box(wood, x, 1.81, z, 0.10, 3.25, 0.10, { uv: 1.3 });

  function window(x, y, z, w, h, facing = '+z', goods = false) {
    const side = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
    const p = (mat, a, b, ww, hh, dd, offset = 0) => side
      ? box(mat, x + sign * offset, y + b, z - sign * a, dd, hh, ww)
      : box(mat, x + sign * a, y + b, z + sign * offset, ww, hh, dd);
    p(wood, 0, 0, w + 0.14, h + 0.15, 0.09, 0.015);
    p(white, 0, 0, w + 0.055, h + 0.055, 0.04, 0.07);
    const gx = side ? x + sign * 0.093 : x, gz = side ? z : z + sign * 0.093;
    decal(glass, gx, y, gz, w, h, facing);
    if (goods) crop(atlasMat, side ? gx + sign * 0.002 : gx, y, side ? gz : gz + sign * 0.002,
      w * 0.98, h * 0.98, facing, 0, 0, 136, 164);
    p(white, 0, 0, 0.035, h + 0.06, 0.04, 0.107);
    p(white, 0, -h / 2 - 0.075, w + 0.24, 0.095, 0.20, 0.035);
  }
  window(-1.46, 1.27, front, 1.13, 1.37, '+z', true);
  window(0.77, 1.29, front, 0.43, 1.28, '+z', true);

  // Door and hardware end at (x=0,z=2.45), facing +z, with a low stone threshold.
  roundedBox(m['sand-stone'], 0, 0.13, 2.17, 1.16, 0.06, 0.56, 0.015, soft);
  box(wood, 0, 1.175, 2.345, 1.02, 2.03, 0.19);
  box(white, 0, 1.175, 2.419, 0.88, 1.91, 0.035);
  box(green, 0, 1.18, 2.443, 0.76, 1.80, 0.010);
  decal(glass, 0, 1.30, 2.449, 0.65, 1.31, '+z');
  box(green, 0, 0.49, 2.443, 0.76, 0.42, 0.010);
  box(brass, 0.15, 1.08, 2.445, 0.35, 0.037, 0.010);
  crop(atlasMat, 0, 1.65, 2.450, 0.49, 0.15, '+z', 2, 169, 124, 38);
  box(stone, 0, 0.172, 2.38, 0.76, 0.024, 0.14);

  // A broad striped canvas awning, its front valance and wall-mounted brackets.
  for (let i = 0; i < 12; i++) {
    const x = -2.25 + (i + 0.5) * 3.35 / 12;
    const p = box(i % 2 ? white : m['sage-canvas'], x, 2.35, 2.22, 3.35 / 12, 0.045, 0.40);
    transform(p, { rotX: 12, about: [x, 2.35, 2.22] });
    box(i % 2 ? white : m['sage-canvas'], x, 2.23, 2.415, 3.35 / 12, 0.16, 0.045);
  }
  for (const x of [-2.15, 0.99]) limb(wood, [x, 2.10, 2.285], [x, 2.32, 2.41], 0.045);

  // The name is readable at street distance; the drawers remain the original facade's motif.
  roundedBox(wood, cx, 2.65, 2.305, 3.20, 0.54, 0.13, 0.035, soft);
  decal(m['Korean-apothecary-sign'], cx, 2.65, 2.372, 3.08, 0.46, '+z');
  box(wood, cx, 3.175, 2.288, 3.07, 0.47, 0.085);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
    const x = cx - 1.255 + c * 0.502, y = 3.015 + r * 0.157;
    box(m['sand-stone'], x, y, 2.345, 0.46, 0.131, 0.048);
    box(wood, x, y, 2.375, 0.415, 0.103, 0.024);
    box(white, x - 0.075, y + 0.008, 2.389, 0.09, 0.043, 0.005);
    box(brass, x + 0.075, y - 0.014, 2.395, 0.063, 0.022, 0.015);
  }

  // Side and rear workrooms are glazed and furnished, not blank walls.
  window(right, 1.33, 0.56, 1.08, 1.14, '+x', true);
  window(right, 2.96, 0.45, 1.17, 0.48, '+x');
  window(-2.30, 1.32, -0.30, 1.03, 1.15, '-x');
  window(-2.30, 2.96, -0.16, 1.03, 0.48, '-x');
  box(wood, -2.42, 2.56, -0.16, 0.23, 0.17, 1.02);
  box(m.soil, -2.42, 2.65, -0.16, 0.19, 0.015, 0.93);
  for (let j = 0; j < 4; j++) {
    const z = -0.51 + j * 0.235;
    for (const sign of [-1, 1]) {
      const leaf = box(j % 2 ? m['leaf-teal'] : m['leaf-sage'], -2.43, 2.72, z,
        0.15, 0.045, 0.20);
      transform(leaf, { rotX: sign * 31, rotY: j * 35, about: [-2.43, 2.70, z] });
    }
  }
  window(-1.39, 1.34, back, 0.86, 1.03, '-z');
  window(0.37, 2.97, back, 0.84, 0.45, '-z');
  box(wood, 0.43, 1.12, back - 0.025, 0.76, 1.89, 0.07);
  box(m['sage-canvas'], 0.43, 1.12, back - 0.067, 0.62, 1.75, 0.025);
  box(brass, 0.22, 1.03, back - 0.086, 0.04, 0.13, 0.018);
  box(m['sand-stone'], 0.43, 0.16, back - 0.22, 0.93, 0.12, 0.42);

  // Low hip roof and the large sculptural mortar-and-pestle, kept from the original.
  hip(roof, green, cx, 0.10, 3.84, 4.48, 3.50, 0.53);
  roundedBox(wood, -0.65, 4.025, -0.32, 1.62, 0.24, 1.04, 0.025, soft);
  cylinder(green, -0.65, 4.18, -0.32, 0.47, 0.11, { seg: 12, res: 5 });
  turned(brass, -0.65, 4.22, -0.32, [[0.40, 0], [0.47, 0.08], [0.69, 0.73], [0.69, 0.78], [0.59, 0.78], [0.40, 0.35]], 12);
  cylinder(m.soil, -0.65, 4.58, -0.32, 0.40, 0.02, { seg: 12, res: 5 });
  turned(m['sage-canvas'], -0.65, 4.97, -0.32, [[0.69, 0], [0.72, 0.02], [0.72, 0.075], [0.59, 0.075]], 12);
  cylinder(brass, -0.65, 5.18, -0.32, 0.105, 0.90, { seg: 10, res: 5 });
  turned(wood, -0.65, 5.57, -0.32, [[0.105, 0], [0.16, 0.10], [0.09, 0.21], [0, 0.21]], 10);
  // Two display jars accompany the roof emblem as in the source.
  for (const [x, y, r, h] of [[-1.17, 4.14, 0.13, 0.42], [-1.33, 4.14, 0.10, 0.28]]) {
    cylinder(green, x, y + h / 2, -0.12, r, h, { seg: 8, res: 5 });
    cylinder(brass, x, y + h + 0.025, -0.12, r + 0.01, 0.05, { seg: 8, res: 5 });
  }

  // Practical servicing: a ventilated AC condenser, brackets, drain and roof exhaust.
  roundedBox(white, -1.35, 0.90, back - 0.22, 0.92, 0.57, 0.34, 0.035, soft);
  cylinder(stone, -1.53, 0.90, back - 0.398, 0.21, 0.022, { axis: 'z', seg: 12, res: 5 });
  cylinder(m.charcoal, -1.53, 0.90, back - 0.414, 0.165, 0.012, { axis: 'z', seg: 10, res: 5 });
  for (let i = 0; i < 5; i++) box(white, -1.53, 0.75 + i * 0.075, back - 0.427, 0.35, 0.025, 0.012);
  for (let i = 0; i < 4; i++) box(stone, -1.03, 0.76 + i * 0.085, back - 0.401, 0.13, 0.023, 0.016);
  for (const x of [-1.70, -0.99]) {
    box(m['metal-steel'], x, 0.59, back - 0.18, 0.05, 0.07, 0.39);
    box(m['metal-steel'], x, 0.71, back - 0.045, 0.05, 0.30, 0.04);
  }
  limb(white, [-0.88, 0.91, back - 0.07], [-0.65, 1.48, back - 0.07], 0.04);
  roundedBox(m['sand-stone'], -0.43, 1.46, back - 0.09, 0.25, 0.32, 0.10, 0.018, soft);
  box(white, -0.43, 1.51, back - 0.145, 0.16, 0.12, 0.012);
  box(m.charcoal, -0.43, 1.49, back - 0.153, 0.11, 0.028, 0.006);
  box(m['metal-steel'], -0.43, 0.75, back - 0.06, 0.025, 1.11, 0.025);
  cylinder(m['metal-steel'], -2.38, 1.80, -1.70, 0.041, 3.30, { seg: 8, res: 5 });
  for (const y of [0.48, 1.75, 3.16]) box(wood, -2.37, y, -1.70, 0.11, 0.055, 0.14);
  cylinder(m['metal-steel'], 0.61, 3.79, -0.96, 0.095, 0.38, { seg: 8, res: 5 });
  cylinder(stone, 0.61, 4.005, -0.96, 0.16, 0.05, { seg: 8, res: 5 });

  // Herb drying rack and two low outdoor trays, retaining the source's right-hand yard.
  for (const x of [1.58, 2.36]) for (const z of [-1.43, -0.81])
    box(wood, x, 1.04, z, 0.055, 1.88, 0.055);
  box(wood, 1.97, 1.98, -1.12, 0.90, 0.06, 0.055);
  for (let j = 0; j < 3; j++) {
    const x = 1.70 + j * 0.27;
    box(brass, x, 1.88, -1.12, 0.018, 0.18, 0.018);
    for (let k = 0; k < 3; k++) {
      const leaf = box(k % 2 ? m['leaf-teal'] : m['leaf-sage'], x + (k - 1) * 0.043,
        1.69, -1.12, 0.055, 0.26, 0.10);
      transform(leaf, { rotZ: (k - 1) * 20, about: [x, 1.80, -1.12] });
    }
    box(brass, x, 1.80, -1.12, 0.08, 0.035, 0.10);
  }
  for (const y of [0.46, 0.95, 1.44]) {
    box(wood, 1.97, y, -1.12, 0.90, 0.07, 0.74);
    box(m['sage-canvas'], 1.97, y + 0.055, -1.12, 0.77, 0.04, 0.61);
    for (let j = 0; j < 4; j++) {
      const x = 1.68 + j * 0.19;
      const leaf = box(j % 2 ? m['leaf-sage'] : m['leaf-teal'], x, y + 0.10, -1.12, 0.13, 0.04, 0.42);
      transform(leaf, { rotY: (j - 1.5) * 7, about: [x, y + 0.10, -1.12] });
    }
  }
  limb(wood, [1.61, 0.17, -1.47], [2.32, 1.73, -1.47], 0.04);

  function plant(x, z, r, height, ground = 0.10) {
    turned(m['clay-pots'], x, ground, z, [[r * 0.68, 0], [r, height * 0.42], [r * 1.04, height * 0.46], [r * 0.86, height * 0.46]], 8);
    cylinder(m.soil, x, ground + height * 0.44, z, r * 0.86, 0.012, { seg: 8, res: 5 });
    for (let j = 0; j < 3; j++) {
      const a = j * Math.PI * 2 / 3 + 0.3, by = ground + height * 0.44;
      const ex = x + Math.cos(a) * r * 0.55, ez = z + Math.sin(a) * r * 0.55;
      limb(m['leaf-teal'], [x, by, z], [ex, ground + height * 0.94, ez], 0.016);
      for (const sign of [-1, 1]) {
        const p = box(j % 2 ? m['leaf-sage'] : m['leaf-teal'], ex + sign * r * 0.25, ground + height * 0.77, ez, r * 0.94, 0.035, r * 0.45);
        transform(p, { rotZ: sign * 28, rotY: j * 80, about: [ex, ground + height * 0.77, ez] });
      }
    }
  }
  for (const z of [0.20, 1.31]) {
    box(m['sand-stone'], 1.98, 0.23, z, 0.92, 0.26, 0.74);
    box(wood, 1.98, 0.375, z, 0.85, 0.05, 0.67);
    for (let i = 0; i < 3; i++) {
      const x = 1.71 + i * 0.27;
      cylinder(i % 2 ? m['peach-goods'] : green, x, 0.56, z, 0.085, 0.32, { seg: 8, res: 5 });
      cylinder(brass, x, 0.745, z, 0.060, 0.05, { seg: 8, res: 5 });
      box(white, x, 0.56, z + 0.084, 0.10, 0.10, 0.009);
    }
  }
  plant(2.05, 2.08, 0.19, 0.72);
  plant(-2.03, 2.03, 0.16, 0.58);

  // A compact A-frame advertises loose herbs and tea beside the clear entrance route.
  for (const z of [1.91, 2.25]) for (const x of [1.24, 1.66])
    limb(wood, [x, 0.10, z], [x, 0.89, 2.08], 0.04);
  box(wood, 1.45, 0.60, 2.185, 0.49, 0.54, 0.05);
  box(m['sage-canvas'], 1.45, 0.60, 2.215, 0.41, 0.45, 0.016);
  crop(atlasMat, 1.45, 0.70, 2.225, 0.37, 0.12, '+z', 2, 213, 124, 40);
  crop(atlasMat, 1.45, 0.51, 2.225, 0.33, 0.11, '+z', 131, 213, 122, 40);

  // A small waiting bench, herb poster, door lantern, address and lidded recycling bin.
  for (const z of [-0.02, 0.78]) box(m.charcoal, -2.47, 0.31, z, 0.23, 0.42, 0.07);
  for (let i = 0; i < 3; i++) box(wood, -2.53 + i * 0.07, 0.54, 0.38, 0.055, 0.06, 1.06);
  box(wood, -2.34, 0.86, 0.38, 0.06, 0.30, 1.06);
  for (const z of [-0.03, 0.79]) box(m.charcoal, -2.35, 0.70, z, 0.035, 0.64, 0.04);
  roundedBox(m['mint-paint'], 1.93, 0.36, -1.98, 0.45, 0.52, 0.43, 0.045, soft);
  roundedBox(green, 1.93, 0.64, -1.98, 0.49, 0.06, 0.47, 0.025, soft);
  box(white, 1.93, 0.40, -2.199, 0.17, 0.16, 0.006);
  box(wood, -0.82, 1.87, 2.31, 0.40, 0.56, 0.07);
  crop(atlasMat, -0.82, 1.87, 2.348, 0.35, 0.49, '+z', 140, 4, 112, 154);
  box(m.charcoal, 0.67, 2.01, 2.35, 0.08, 0.25, 0.11);
  roundedBox(m['butter-glow'], 0.67, 2.04, 2.415, 0.16, 0.22, 0.06, 0.02, soft);
  box(green, 0.67, 2.18, 2.41, 0.22, 0.05, 0.08);
  crop(atlasMat, 0.77, 0.575, 2.416, 0.40, 0.12, '+z', 130, 169, 124, 38);

  return { materials, textures, bake: { rays: 48, far: 1.10, strength: 0.42 } };
}
