// Two-storey neighbourhood record shop. Preserve the original stepped roof,
// rooftop LP / tonearm, right speaker wing, gramophone and little equalizer canopy.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, brickTexture, woodTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

// glTF factors are linear, while the shared palette and SVG recipes are sRGB.
const rgb = (color, scale = 1) => [...color.map((v) => {
  const s = v * scale / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const ink = (color, scale = 1) => `rgb(${color.map((v) => Math.round(v * scale)).join(',')})`;
const soft = { seg: 1, res: 8 };
const low = { seg: 10, res: 8 };

function crop(material, x, y, z, w, h, rect, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect.map((n) => n / 256);
  part.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
  return part;
}

function ring(material, x, y, z, radius, width, segments = 40) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const a = i * Math.PI * 2 / segments;
    for (const r of [radius - width / 2, radius + width / 2]) {
      positions.push(x + r * Math.cos(a), y + r * Math.sin(a), z);
      normals.push(0, 0, 1); uvs.push(i / segments, r);
    }
    if (i < segments) { const k = i * 2; indices.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const part = { material, positions, normals, uvs, indices, decal: true,
    box: { min: [x - radius - width, y - radius - width, z - 0.001], max: [x + radius + width, y + radius + width, z + 0.001] } };
  allParts().push(part); return part;
}

// Flared, open gramophone bell. Separate inside / outside, with a rolled lip.
function horn(outer, inner) {
  const profile = [[0, 0.055], [0.12, 0.075], [0.32, 0.17], [0.58, 0.37]];
  const segments = 12, made = [];
  for (const inward of [false, true]) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (const [z, radius] of profile) for (let i = 0; i <= segments; i++) {
      const a = i * Math.PI * 2 / segments, r = radius - (inward ? 0.018 : 0);
      positions.push(r * Math.cos(a), r * Math.sin(a), z);
      const sign = inward ? -1 : 1;
      normals.push(sign * Math.cos(a) * 0.82, sign * Math.sin(a) * 0.82, -sign * 0.572);
      uvs.push(i / segments, z);
    }
    for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
      const k = j * (segments + 1) + i, q = [k, k + 1, k + segments + 2, k + segments + 1];
      indices.push(...(inward ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]]));
    }
    const part = { material: inward ? inner : outer, positions, normals, uvs, indices,
      box: { min: [-0.37, -0.37, 0], max: [0.37, 0.37, 0.58] } };
    allParts().push(part); made.push(part);
  }
  made.push(ring(outer, 0, 0, 0.582, 0.365, 0.028, segments));
  for (const part of made) transform(part, { rotY: -15, rotX: -30, move: [1.65, 1.35, 1.30] });
}

async function signTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="11" fill="${ink(P.cream)}"/>
    <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="${ink(P.brass)}" stroke-width="4"/>
    <circle cx="57" cy="64" r="39" fill="${ink(P.charcoal)}"/>
    <circle cx="57" cy="64" r="30" fill="none" stroke="${ink(P.navy)}" stroke-width="2"/>
    <circle cx="57" cy="64" r="13" fill="${ink(P.clay)}"/>
    <circle cx="57" cy="64" r="4" fill="${ink(P.butter)}"/>
    <g fill="${ink(WOODS.walnut.base)}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif">
      <text x="301" y="58" font-size="45" font-weight="bold">빈티지 LP 레코드</text>
      <text x="301" y="99" font-size="27">&amp; 오디오 살롱 · VINYL</text>
    </g>
  </svg>`, 512, 128);
}

async function shopAtlas() {
  const c = (name, scale = 1) => ink(P[name], scale), walnut = ink(WOODS.walnut.base);
  const covers = [P.teal, P.clay, P.butter, P.sky, P.blush, P.sage];
  const sleeves = [0, 1].map((row) => covers.slice(row * 3, row * 3 + 3).map((color, col) => {
    const x = 11 + col * 36, y = 45 + row * 43;
    return `<rect x="${x}" y="${y}" width="30" height="32" fill="${ink(color)}"/><circle cx="${x + 15}" cy="${y + 15}" r="11" fill="${c('charcoal')}"/><circle cx="${x + 15}" cy="${y + 15}" r="4" fill="${c('cream')}"/><path d="M${x + 4} ${y + 28}h22" stroke="${c('ivory')}" stroke-width="2"/>`;
  }).join('')).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c('cream')}"/>
    <g>
      <rect width="128" height="128" fill="${c('sand')}"/>
      <rect x="7" y="8" width="114" height="112" rx="2" fill="${c('cream')}"/>
      <rect x="7" y="7" width="114" height="25" fill="${c('teal')}"/>
      <text x="64" y="25" fill="${c('ivory')}" font-size="15" font-family="WenQuanYi Zen Hei" text-anchor="middle">LP · JAZZ · SOUL</text>
      ${sleeves}
      <path d="M7 79h114M7 122h114" stroke="${walnut}" stroke-width="6"/>
      <path d="M12 5L54 5 118 115 103 115Z" fill="${c('sky')}" opacity=".26"/>
      <path d="M16 8L79 120" stroke="${c('ivory')}" stroke-width="3" opacity=".5"/>
    </g>
    <g transform="translate(128 0)">
      <rect width="128" height="128" fill="${c('sand')}"/>
      <path d="M0 0h15v128H0ZM113 0h15v128h-15Z" fill="${c('ivory')}"/>
      <rect x="19" y="32" width="28" height="82" rx="2" fill="${walnut}"/>
      <circle cx="33" cy="85" r="11" fill="${c('charcoal')}"/><circle cx="33" cy="48" r="6" fill="${c('charcoal')}"/>
      <rect x="84" y="32" width="26" height="82" rx="2" fill="${walnut}"/>
      <circle cx="97" cy="85" r="10" fill="${c('charcoal')}"/><circle cx="97" cy="48" r="6" fill="${c('charcoal')}"/>
      <rect x="45" y="73" width="40" height="40" fill="${c('teal')}"/>
      <rect x="45" y="73" width="40" height="10" fill="${c('steel')}"/>
      <path d="M51 78h16M52 89h25" stroke="${c('charcoal')}" stroke-width="3"/>
      <rect x="44" y="64" width="42" height="6" fill="${walnut}"/>
      <ellipse cx="64" cy="63" rx="15" ry="3" fill="${c('charcoal')}"/>
      <path d="M80 61v-4H67" fill="none" stroke="${c('brass')}" stroke-width="2"/>
      <text x="64" y="21" text-anchor="middle" fill="${c('charcoal')}" font-size="14" font-family="WenQuanYi Zen Hei">청음실 · HI-FI</text>
      <path d="M20 0L87 0 115 76 101 76Z" fill="${c('sky')}" opacity=".3"/>
    </g>
    <g transform="translate(0 128)">
      <rect width="128" height="80" rx="5" fill="${c('teal', 0.74)}"/>
      <g fill="${c('ivory')}" text-anchor="middle" font-family="WenQuanYi Zen Hei">
        <text x="64" y="20" font-size="15">오늘의 음반</text>
        <text x="64" y="68" font-size="12">한 장의 작은 여행</text>
      </g>
      <circle cx="64" cy="41" r="17" fill="${c('charcoal')}"/><circle cx="64" cy="41" r="6" fill="${c('butter')}"/>
    </g>
    <g transform="translate(128 128)">
      <rect width="64" height="32" rx="3" fill="${c('navy')}"/>
      <text x="32" y="24" font-size="25" font-family="sans-serif" text-anchor="middle" fill="${c('ivory')}">12-3</text>
    </g>
    <g transform="translate(192 128)">
      <rect width="64" height="32" rx="3" fill="${c('cream')}"/>
      <text x="32" y="23" font-size="21" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c('teal', 0.75)}">영업중</text>
    </g>
    <g transform="translate(128 160)">
      <rect width="128" height="48" fill="${c('ivory')}"/>
      ${Array.from({ length: 7 }, (_, i) => `<path d="M8 ${7 + i * 5}h112" stroke="${c('steel')}" stroke-width="2"/>`).join('')}
    </g>
    <g transform="translate(128 208)">
      <rect width="128" height="48" rx="3" fill="${c('cream')}"/>
      <text x="64" y="20" font-size="17" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c('charcoal')}">LP · 오디오 수리</text>
      <text x="64" y="39" font-size="13" font-family="sans-serif" text-anchor="middle" fill="${c('charcoal')}">11:00 — 20:00</text>
    </g>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], m = {};
  const color = (name, value, scale) => { m[name] = materials.push({ name, color: rgb(value, scale) }) - 1; };
  const tex = async (name, recipe) => { const texture = textures.push(await recipe) - 1; m[name] = materials.push({ name, texture }) - 1; };
  await tex('clay running-bond brick', brickTexture(P.clay, { rows: 10, mortar: P.sand, size: 256, seed: 83 }));
  await tex('walnut cabinetry', woodTexture('walnut', { size: 256, seed: 18, marks: false }));
  await tex('opaque reflected glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }));
  await tex('stone paving', concreteTexture(P.sand, { size: 128, seed: 122 }));
  await tex('Korean record-shop sign', signTexture());
  await tex('shop interiors and small labels', shopAtlas());
  for (const name of ['cream', 'ivory', 'teal', 'brass', 'charcoal', 'navy', 'clay', 'butter', 'steel', 'sage', 'mint', 'peach']) color(name, P[name]);
  color('vinyl grooves', P.charcoal, 0.78);
  color('vinyl edge', P.charcoal, 0.55);
  color('groove highlights', P.navy, 0.66);
  color('plant shadows', P.sage, 0.73);
  color('potting soil', WOODS.walnut.base, 0.68);
  const BRICK = m['clay running-bond brick'], WOOD = m['walnut cabinetry'], GLASS = m['opaque reflected glass'];
  const STONE = m['stone paving'], SIGN = m['Korean record-shop sign'], ATLAS = m['shop interiors and small labels'];

  function window(x, y, z, w, h, facing = '+z', scene) {
    const start = allParts().length;
    box(WOOD, 0, 0, 0, w + 0.14, h + 0.14, 0.12, { uv: 1.1 });
    box(m.cream, 0, 0, 0.047, w + 0.025, h + 0.025, 0.045);
    decal(GLASS, 0, 0, 0.071, w - 0.07, h - 0.07, '+z');
    if (scene !== undefined) crop(ATLAS, 0, -0.015, 0.072, w - 0.10, h - 0.13, [scene * 128, 0, 128, 128]);
    box(m.cream, 0, 0, 0.08, 0.035, h, 0.025);
    box(m.cream, 0, h * 0.28, 0.081, w, 0.028, 0.026);
    box(m.cream, 0, -h / 2 - 0.075, 0.04, w + 0.23, 0.065, 0.26);
    const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
    for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
  }

  function plant(x, z, size = 1, paint = m.clay) {
    const r = 0.14 * size, bottom = 0.24, potH = 0.27 * size;
    cylinder(paint, x, bottom + potH / 2, z, r, potH, low);
    cylinder(m.cream, x, bottom + potH - 0.025 * size, z, r + 0.014 * size, 0.05 * size, low);
    cylinder(m['potting soil'], x, bottom + potH + 0.002, z, r * 0.88, 0.012, low);
    for (let i = 0; i < 4; i++) {
      const a = i * 91 + 17, leaf = box(i % 2 ? m.sage : m['plant shadows'], x, bottom + potH + 0.11 * size, z, 0.085 * size, 0.30 * size, 0.028 * size);
      transform(leaf, { rotZ: 28, rotY: a, about: [x, bottom + potH, z] });
    }
  }

  // Exact catalog footprint. Two shallow, softly bevelled paving courses.
  roundedBox(STONE, 0, 0.075, 0, row.w, 0.15, row.d, 0.035, { ...soft, uv: 1.7 });
  roundedBox(STONE, 0, 0.195, 0, row.w - 0.16, 0.09, row.d - 0.16, 0.025, { ...soft, uv: 1.7 });
  for (const x of [-1.65, -0.82, 0.82, 1.65]) box(m.cream, x, 0.243, 2.10, 0.012, 0.006, 0.28);
  box(m.cream, -2.40, 0.245, 0, 0.018, 0.01, 4.24);

  // Compact original left-hand two-storey mass, cream belt and flat stepped roof.
  box(BRICK, -0.62, 1.82, -0.10, 3.26, 3.16, 3.44, { uv: 1.65, res: 0.8 });
  box(WOOD, -0.62, 0.42, -0.10, 3.32, 0.36, 3.50, { uv: 1.1 });
  box(m.cream, -0.62, 2.22, -0.10, 3.34, 0.085, 3.52);
  roundedBox(m.charcoal, -0.62, 3.45, -0.10, 3.46, 0.16, 3.62, 0.035, soft);
  box(m.brass, -0.62, 3.535, -0.10, 3.30, 0.025, 3.46);
  box(WOOD, -0.62, 3.60, -0.10, 3.18, 0.12, 3.32, { uv: 1.2 });
  box(WOOD, -0.62, 3.745, -0.10, 2.55, 0.17, 2.32, { uv: 1.2 });
  box(m.brass, -0.62, 3.833, -0.10, 2.59, 0.025, 2.36);

  // Framed record sleeves and hi-fi listening room behind opaque window art.
  window(-1.48, 1.36, 1.63, 1.03, 1.29, '+z', 0);
  window(0.75, 1.36, 1.63, 0.40, 1.29, '+z', 1);
  for (const x of [-1.57, 0.35]) window(x, 3.14, 1.63, 0.53, 0.39);
  for (const z of [-1.05, 0.37]) {
    window(-2.26, 1.40, z, 0.69, 0.86, '-x', z > 0 ? 0 : 1);
    window(-2.26, 2.93, z, 0.61, 0.55, '-x');
  }
  for (const x of [-1.58, 0.28]) window(x, 2.95, -1.83, 0.63, 0.55, '-z');
  window(1.02, 2.96, -0.70, 0.78, 0.54, '+x');

  // Projecting central doorway ends on the prescribed +z entrance line.
  box(WOOD, 0, 1.30, 1.94, 1.10, 1.96, 0.74, { uv: 1.1 });
  for (const side of [-1, 1]) {
    decal(GLASS, side * 0.551, 1.31, 1.94, 0.58, 1.71, side > 0 ? '+x' : '-x');
    box(m.cream, side * 0.512, 1.30, 2.32, 0.075, 1.96, 0.06);
  }
  decal(GLASS, 0, 1.31, 2.313, 0.94, 1.79, '+z');
  box(m.cream, 0, 2.26, 2.32, 1.08, 0.08, 0.06);
  box(m.cream, 0, 0.34, 2.32, 1.08, 0.08, 0.06);
  box(m.cream, 0, 1.31, 2.326, 0.035, 1.80, 0.04);
  box(m.brass, 0, 1.21, 2.335, 0.78, 0.04, 0.025);
  for (const x of [-0.36, 0.36]) box(m.brass, x, 1.21, 2.325, 0.025, 0.08, 0.04);
  crop(ATLAS, 0.24, 1.72, 2.315, 0.32, 0.16, [192, 128, 64, 32]);
  box(STONE, 0, 0.265, 2.10, 1.25, 0.05, 0.50);
  box(m.cream, 0, 0.31, 2.15, 1.12, 0.04, 0.40);
  box(m.charcoal, 0, 0.333, 2.24, 0.81, 0.006, 0.20);

  // Striped awning, retaining the original five raised golden equalizer bars.
  const awning = box(m.teal, 0, 2.365, 1.99, 1.27, 0.06, 0.67);
  transform(awning, { rotX: 9, about: [0, 2.365, 1.99] });
  for (let i = 0; i < 6; i++) {
    const stripe = box(m.cream, -0.53 + i * 0.212, 2.399, 1.99, 0.105, 0.009, 0.66);
    transform(stripe, { rotX: 9, about: [0, 2.365, 1.99] });
  }
  box(m.teal, 0, 2.275, 2.329, 1.27, 0.14, 0.03);
  for (let i = 0; i < 5; i++) {
    const h = [0.065, 0.11, 0.085, 0.13, 0.075][i];
    box(m.brass, -0.23 + i * 0.115, 2.245 + h / 2, 2.348, 0.067, h, 0.004);
  }
  roundedBox(WOOD, -0.62, 2.62, 1.73, 3.19, 0.48, 0.18, 0.035, { ...soft, uv: 1.1 });
  decal(SIGN, -0.62, 2.62, 1.821, 3.09, 0.44, '+z');
  box(m.brass, -0.75, 2.40, 1.79, 0.12, 0.07, 0.11);
  box(m.butter, -0.75, 2.37, 1.81, 0.085, 0.02, 0.07);
  // A warm little lantern is mounted directly to the projecting entry jamb.
  box(m.charcoal, -0.60, 2.04, 2.05, 0.10, 0.22, 0.16);
  box(m.butter, -0.60, 2.02, 2.16, 0.085, 0.12, 0.07);
  box(m.brass, -0.60, 2.10, 2.12, 0.12, 0.035, 0.15);
  crop(ATLAS, 0.83, 2.10, 1.704, 0.28, 0.14, [128, 128, 64, 32]);

  // Oversized roof LP, cream turntable pedestal and connected tonearm.
  cylinder(m.ivory, -0.70, 3.86, -0.10, 0.83, 0.14, { seg: 24, res: 8 });
  cylinder(m['vinyl edge'], -0.70, row.h - 1.04, -0.17, 1.04, 0.22, { axis: 'z', seg: 40, res: 8 });
  cylinder(m['vinyl grooves'], -0.70, row.h - 1.04, -0.054, 0.91, 0.016, { axis: 'z', seg: 40, res: 8 });
  for (const radius of [0.55, 0.70, 0.86]) {
    ring(m['groove highlights'], -0.70, row.h - 1.04, -0.044, radius, 0.009);
    const back = ring(m['groove highlights'], -0.70, row.h - 1.04, -0.283, radius, 0.009);
    transform(back, { rotY: 180, about: [-0.70, row.h - 1.04, -0.283] });
  }
  cylinder(m.clay, -0.70, row.h - 1.04, -0.041, 0.34, 0.018, { axis: 'z', seg: 24, res: 8 });
  cylinder(m.brass, -0.70, row.h - 1.04, -0.026, 0.075, 0.022, { axis: 'z', seg: 10, res: 8 });
  cylinder(m.clay, -0.70, row.h - 1.04, -0.293, 0.34, 0.018, { axis: 'z', seg: 24, res: 8 });
  cylinder(m.brass, -0.70, row.h - 1.04, -0.308, 0.075, 0.022, { axis: 'z', seg: 10, res: 8 });
  cylinder(m.steel, 0.29, 4.05, 0.36, 0.105, 0.40, low);
  box(m.steel, -0.025, 4.23, 0.32, 0.66, 0.065, 0.07);
  box(m.clay, -0.39, 4.19, 0.32, 0.16, 0.12, 0.11);
  box(m.charcoal, -0.39, 4.105, 0.32, 0.025, 0.06, 0.03);
  // A compact Korean rooftop tank, attached to the rear roof tier.
  for (const x of [0.10, 0.45]) box(m.charcoal, x, 3.91, -0.88, 0.07, 0.15, 0.25);
  cylinder(m.steel, 0.27, 4.22, -0.88, 0.285, 0.54, { seg: 12, res: 8 });
  for (const y of [4.02, 4.41]) cylinder(m.ivory, 0.27, y, -0.88, 0.294, 0.035, low);
  cylinder(m.steel, 0.27, 4.51, -0.88, 0.23, 0.04, low);

  // The original right-hand giant walnut speaker is a shallow service wing.
  roundedBox(WOOD, 1.61, 1.47, -0.52, 1.22, 2.46, 1.88, 0.045, { ...soft, uv: 1.1 });
  roundedBox(m.charcoal, 1.61, 1.47, 0.452, 1.10, 2.28, 0.08, 0.035, soft);
  box(m.brass, 1.61, 2.66, -0.52, 1.27, 0.035, 1.93);
  for (const [y, radius] of [[1.12, 0.40], [2.05, 0.235]]) {
    cylinder(m.cream, 1.61, y, 0.505, radius, 0.035, { axis: 'z', seg: 20, res: 8 });
    cylinder(m['vinyl grooves'], 1.61, y, 0.53, radius * 0.86, 0.03, { axis: 'z', seg: 20, res: 8 });
    cylinder(m.charcoal, 1.61, y, 0.55, radius * 0.40, 0.025, { axis: 'z', seg: 12, res: 8 });
  }
  for (const x of [1.13, 2.09]) for (const y of [0.47, 2.48]) cylinder(m.brass, x, y, 0.501, 0.022, 0.018, { axis: 'z', seg: 8, res: 8 });
  box(m.brass, 1.61, 0.56, 0.51, 0.37, 0.05, 0.02);

  // Low walnut gramophone cabinet, turntable, crank and flared brass horn.
  for (const x of [1.28, 1.96]) for (const z of [1.17, 1.70]) box(m.charcoal, x, 0.30, z, 0.08, 0.12, 0.08);
  roundedBox(WOOD, 1.62, 0.57, 1.44, 0.88, 0.48, 0.76, 0.035, { ...soft, uv: 0.85 });
  box(m.brass, 1.62, 0.815, 1.44, 0.90, 0.025, 0.78);
  cylinder(m.clay, 1.62, 0.855, 1.44, 0.30, 0.055, { seg: 16, res: 8 });
  cylinder(m.charcoal, 1.62, 0.89, 1.44, 0.25, 0.025, { seg: 20, res: 8 });
  cylinder(m.brass, 1.62, 0.912, 1.44, 0.055, 0.022, low);
  cylinder(m.brass, 1.65, 1.13, 1.30, 0.049, 0.45, low);
  cylinder(m.brass, 2.125, 0.59, 1.40, 0.025, 0.17, { axis: 'x', ...low });
  box(WOOD, 2.21, 0.53, 1.40, 0.045, 0.14, 0.055);
  horn(m.brass, m.butter);
  box(m.cream, 1.62, 0.57, 1.826, 0.58, 0.28, 0.015);
  for (let i = 0; i < 5; i++) box(WOOD, 1.42 + i * 0.10, 0.57, 1.838, 0.025, 0.20, 0.012);

  // Little bench and record-of-the-day A-frame beside the clear entrance.
  for (const x of [-1.96, -1.31]) {
    box(m.charcoal, x, 0.43, 1.98, 0.055, 0.38, 0.32);
    box(m.charcoal, x, 0.76, 1.82, 0.045, 0.45, 0.045);
  }
  for (const z of [1.88, 2.00, 2.12]) box(WOOD, -1.64, 0.64, z, 0.90, 0.065, 0.092, { uv: 1.1 });
  for (const y of [0.78, 0.92]) box(WOOD, -1.64, y, 1.83, 0.90, 0.09, 0.04, { uv: 1.1 });
  // A pair of square 12-inch jackets peeks out of a small open record crate.
  box(WOOD, -1.87, 0.6875, 2.01, 0.33, 0.03, 0.24, { uv: 0.85 });
  for (const z of [1.90, 2.12]) box(WOOD, -1.87, 0.77, z, 0.33, 0.16, 0.02, { uv: 0.85 });
  for (const x of [-2.025, -1.715]) box(WOOD, x, 0.77, 2.01, 0.02, 0.16, 0.24, { uv: 0.85 });
  for (let i = 0; i < 2; i++) {
    const y = 0.88 - i * 0.015, z = 1.99 + i * 0.055;
    box(i ? m.teal : m.clay, -1.87, y, z, 0.28, 0.28, 0.014);
    crop(ATLAS, -1.87, y, z + 0.008, 0.265, 0.265, [11 + i * 36, 45, 30, 32]);
  }
  const boardX = -0.88;
  for (const side of [-1, 1]) {
    const part = box(WOOD, boardX, 0.575, 2.015 + side * 0.07, 0.41, 0.73, 0.035);
    transform(part, { rotX: -side * 12, about: [boardX, 0.92, 2.015] });
  }
  const boardFace = crop(ATLAS, boardX, 0.62, 2.106, 0.35, 0.43, [0, 128, 128, 80]);
  transform(boardFace, { rotX: -12, about: [boardX, 0.92, 2.015] });
  box(m.brass, boardX, 0.94, 2.015, 0.46, 0.025, 0.05);
  plant(-2.24, 2.03, 0.90);
  plant(0.85, 2.05, 0.75, m.teal);

  // Rear service door, supported AC condenser, drains and recycling bin.
  box(WOOD, 0.40, 1.16, -1.86, 0.76, 1.84, 0.10);
  box(m.teal, 0.40, 1.16, -1.917, 0.63, 1.69, 0.02);
  box(m.brass, 0.17, 1.12, -1.94, 0.035, 0.19, 0.03);
  crop(ATLAS, 0.40, 1.65, -1.93, 0.53, 0.20, [128, 208, 128, 48], '-z');
  // Window box is inset into the wall below the existing cream sill.
  box(m.teal, 0.28, 2.49, -1.94, 0.70, 0.14, 0.23);
  for (let i = 0; i < 3; i++) {
    const x = 0.07 + i * 0.21;
    const leaf = box(i === 1 ? m.sage : m['plant shadows'], x, 2.64, -1.96, 0.075, 0.20, 0.04);
    transform(leaf, { rotZ: (i - 1) * 18, about: [x, 2.54, -1.96] });
  }
  for (const x of [-1.80, -1.08]) {
    box(m.steel, x, 1.26, -1.98, 0.055, 0.13, 0.38);
    box(m.steel, x, 1.42, -1.865, 0.055, 0.38, 0.055);
  }
  roundedBox(m.ivory, -1.44, 1.58, -2.025, 0.97, 0.55, 0.32, 0.035, soft);
  cylinder(m.charcoal, -1.62, 1.58, -2.194, 0.185, 0.02, { axis: 'z', seg: 16, res: 8 });
  cylinder(m.steel, -1.62, 1.58, -2.209, 0.05, 0.02, { axis: 'z', seg: 8, res: 8 });
  for (let i = 0; i < 5; i++) box(m.steel, -1.78 + i * 0.08, 1.58, -2.222, 0.012, 0.32, 0.012);
  crop(ATLAS, -1.14, 1.58, -2.191, 0.29, 0.43, [128, 160, 128, 48], '-z');
  for (const z of [-1.69, 1.33]) {
    cylinder(m.steel, -2.365, 1.84, z, 0.035, 3.12, { seg: 8, res: 8 });
    for (const y of [0.62, 1.72, 2.88]) box(m.charcoal, -2.355, y, z, 0.09, 0.045, 0.09);
    cylinder(m.steel, -2.365, 0.31, z + 0.07, 0.035, 0.16, { axis: 'z', seg: 8, res: 8 });
  }
  box(m.steel, -2.35, 3.41, -0.10, 0.10, 0.08, 3.48);
  roundedBox(m.teal, -0.64, 0.49, -2.03, 0.41, 0.50, 0.42, 0.035, soft);
  box(m.charcoal, -0.64, 0.755, -2.03, 0.45, 0.04, 0.45);
  box(m.cream, -0.64, 0.54, -2.247, 0.21, 0.08, 0.012);
  plant(-2.19, -2.02, 0.78, m.sage);

  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.48 } };
}
