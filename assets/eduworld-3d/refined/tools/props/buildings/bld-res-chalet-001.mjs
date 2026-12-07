// Two-storey Swiss log chalet: retain the red gable, right-hand outbuilding,
// rooftop bell / horn sculpture and suspended red alpine bucket of the original.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, roofTexture, plasterTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const linear = (v) => v <= 10.31475 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const color = (c) => [...c.map(linear), 1];
const tintWood = (kind) => [...WOODS[kind].base.map((v, i) => linear(v) / linear(WOODS.oak.base[i])), 1];
const M = { wood: 0, dark: 1, roof: 2, render: 3, glass: 4, stone: 5, cream: 6,
  shutter: 7, brass: 8, steel: 9, leaf: 10, flower: 11, blossom: 12, pot: 13,
  shadow: 14, sign: 15, room: 15, number: 15, welcome: 15, fan: 15, mail: 15, red: 16 };

function atlas(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, a, b] = rect;
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * b) / 256 : (u + value * a) / 512);
  return p;
}

function beam(mat, a, b, thickness, depth = thickness) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  return transform(box(mat, 0, 0, 0, Math.hypot(dx, dy, dz), thickness, depth), {
    rotY: -Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: Math.atan2(dy, dx) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
}

// Cylinder cap centres are repeated around every segment by the shared kit.
// Weld identical complete vertices and discard only zero-area index triangles.
// This preserves the complete visible shape, UV seams and hard face normals.
function compactGeometry() {
  for (const part of allParts()) {
    const positions = [], normals = [], uvs = [], indices = [], remap = [], unique = new Map();
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3);
      const n = part.normals.slice(i * 3, i * 3 + 3);
      const uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => v.toFixed(7)).join(',');
      if (!unique.has(key)) {
        unique.set(key, positions.length / 3);
        positions.push(...p); normals.push(...n); uvs.push(...uv);
      }
      remap.push(unique.get(key));
    }
    for (let i = 0; i < part.indices.length; i += 3) {
      const a = remap[part.indices[i]], b = remap[part.indices[i + 1]], c = remap[part.indices[i + 2]];
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(part, { positions, normals, uvs, indices });
  }
}

function tapered(mat, x, y, z, radius, height, topRatio = 0.7, seg = 8) {
  const p = cylinder(mat, x, y, z, radius, height, { seg, res: 10 });
  const slope = radius * (topRatio - 1) / height;
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - y) / height + 0.5;
    const scale = 1 + t * (topRatio - 1);
    p.positions[i] = x + (p.positions[i] - x) * scale;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * scale;
    if (Math.abs(p.normals[i + 1]) < 0.5) {
      const n = Math.sqrt(1 + slope * slope);
      p.normals[i] /= n; p.normals[i + 1] = -slope / n; p.normals[i + 2] /= n;
    }
  }
  transform(p, {});
  return p;
}

function windowFront(x, y, z, w = 0.74, h = 0.82, facing = '+z', flowers = false, shutters = true) {
  const front = facing === '+z' ? 1 : -1;
  box(M.dark, x, y, z, w + 0.13, h + 0.14, 0.08);
  decal(M.glass, x, y, z + front * 0.044, w, h, facing);
  atlas(M.room, x, y - h * 0.06, z + front * 0.047, w * 0.78, h * 0.78, facing, [0, 128, 128, 128]);
  for (const sx of [-1, 1]) box(M.cream, x + sx * (w / 2 + 0.015), y, z + front * 0.06, 0.055, h + 0.11, 0.065);
  for (const sy of [-1, 1]) box(M.cream, x, y + sy * (h / 2 + 0.015), z + front * 0.06, w + 0.1, 0.055, 0.065);
  box(M.cream, x, y, z + front * 0.075, 0.035, h, 0.035);
  box(M.cream, x, y + 0.05, z + front * 0.078, w, 0.035, 0.035);
  box(M.wood, x, y - h / 2 - 0.085, z + front * 0.085, w + 0.24, 0.09, 0.24);
  if (shutters) for (const sx of [-1, 1]) {
    const xx = x + sx * (w / 2 + 0.17);
    box(M.shutter, xx, y, z + front * 0.025, 0.22, h + 0.08, 0.06);
    for (const off of [-0.25, 0, 0.25]) box(M.cream, xx, y + off * h, z + front * 0.06, 0.19, 0.025, 0.02);
    box(M.dark, xx + sx * 0.07, y - h * 0.23, z + front * 0.075, 0.035, 0.06, 0.02);
  }
  if (flowers) flowerBox(x, y - h / 2 - 0.15, z + front * 0.17, w + 0.18);
}

function windowSide(side, z, y, w = 0.78, h = 0.84, wallX) {
  const x = wallX ?? (side < 0 ? -2.24 : 1.4);
  const face = side < 0 ? '-x' : '+x';
  box(M.dark, x, y, z, 0.07, h + 0.15, w + 0.14);
  decal(M.glass, x + side * 0.039, y, z, w, h, face);
  atlas(M.room, x + side * 0.043, y - 0.04, z, w * 0.78, h * 0.78, face, [0, 128, 128, 128]);
  for (const s of [-1, 1]) {
    box(M.cream, x + side * 0.055, y, z + s * (w / 2 + 0.015), 0.07, h + 0.1, 0.06);
    box(M.cream, x + side * 0.055, y + s * (h / 2 + 0.015), z, 0.07, 0.055, w + 0.13);
  }
  box(M.cream, x + side * 0.07, y, z, 0.035, h, 0.035);
  box(M.wood, x + side * 0.09, y - h / 2 - 0.085, z, 0.24, 0.09, w + 0.24);
}

function flowerBox(x, y, z, w) {
  box(M.pot, x, y, z, w, 0.2, 0.26);
  box(M.wood, x, y + 0.105, z, w + 0.055, 0.04, 0.3);
  box(M.leaf, x, y + 0.14, z, w * 0.92, 0.06, 0.22);
  for (let i = 0; i < 5; i++) {
    const xx = x - w * 0.36 + i * w * 0.18;
    const yy = y + 0.22 + (i % 2) * 0.045;
    box(M.leaf, xx, yy - 0.03, z, 0.045, 0.15, 0.06);
    cylinder(i % 2 ? M.flower : M.blossom, xx, yy + 0.025, z + 0.09, 0.068, 0.045, { axis: 'z', seg: 6, res: 10 });
  }
}

function plant(x, z, height = 0.65) {
  tapered(M.pot, x, 0.31, z, 0.17, 0.28, 1.24);
  cylinder(M.dark, x, 0.455, z, 0.17, 0.018, { seg: 8, res: 10 });
  box(M.wood, x, 0.47 + height * 0.3, z, 0.055, height * 0.6, 0.055);
  tapered(M.leaf, x, 0.48 + height * 0.4, z, 0.24, height * 0.8, 0.08);
  tapered(M.shutter, x, 0.59 + height * 0.55, z, 0.18, height * 0.65, 0.03);
}

function bellSculpture() {
  // Horizontal timber cradle with saddles meeting the pitched roof.
  for (const x of [-1.25, -0.1]) {
    const bottom = 3.35 + 0.96 * (1 - Math.abs(x + 0.42) / 1.96);
    box(M.dark, x, (bottom + 4.25) / 2, -0.22, 0.18, 4.25 - bottom, 0.68);
  }
  box(M.dark, -0.65, 4.27, -0.22, 1.85, 0.16, 0.83);
  for (const x of [-0.51, 0.29]) {
    box(M.dark, x, 4.995, -0.18, 0.14, 1.51, 0.18);
    box(M.brass, x, 5.57, -0.078, 0.18, 0.05, 0.022);
  }
  roundedBox(M.wood, -0.11, 5.77, -0.18, 1.14, 0.18, 0.3, 0.035, { seg: 1, res: 10 });
  box(M.red, -0.11, 5.49, -0.16, 0.115, 0.42, 0.1);
  tapered(M.brass, -0.11, 5.1, -0.14, 0.24, 0.58, 0.53);
  cylinder(M.brass, -0.11, 4.82, -0.14, 0.255, 0.055, { seg: 10, res: 10 });
  cylinder(M.dark, -0.11, 4.755, -0.14, 0.05, 0.13, { seg: 6, res: 10 });
  // The second golden shape and upright horn are characteristic of the source.
  cylinder(M.brass, -1.08, 4.7, -0.19, 0.31, 0.69, { seg: 10, res: 10 });
  cylinder(M.cream, -1.08, 5.055, -0.19, 0.265, 0.035, { seg: 10, res: 10 });
  for (const off of [-0.15, 0.13]) cylinder(M.wood, -1.08 + off, 4.76 + off * 0.7, 0.126, 0.052, 0.018, { axis: 'z', seg: 6, res: 10 });
  box(M.brass, -1.27, 5.025, -0.19, 0.37, 0.08, 0.09);
  tapered(M.brass, -1.43, 5.21, -0.19, 0.09, 0.38, 2.0);
  cylinder(M.brass, -1.43, 5.406, -0.19, 0.19, 0.03, { seg: 10, res: 10 });
  cylinder(M.shadow, -1.43, 5.424, -0.19, 0.155, 0.008, { seg: 10, res: 10 });
}

function makeAtlas() {
  const p = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
  <rect width="512" height="256" fill="${p.cream}"/>
  <rect x="5" y="5" width="502" height="110" rx="13" fill="${p.ivory}" stroke="${p.clay}" stroke-width="6"/>
  <path d="M19 87L46 38L70 75L89 49L111 87Z" fill="${p.sage}"/>
  <path d="M35 59L46 38L58 59L47 54Z M80 62L89 49L99 65L88 61Z" fill="${p.ivory}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${rgb(WOODS.walnut.base)}">
    <text x="302" y="51" font-size="33">알프스 스위스 샬레</text>
    <text x="302" y="95" font-size="39">통나무집</text>
  </g>
  <g transform="translate(0 128)">
    <rect width="128" height="128" fill="${p.sky}"/>
    <rect x="14" y="8" width="100" height="112" fill="${p.sand}"/>
    <rect x="68" y="29" width="33" height="51" rx="2" fill="${rgb(WOODS.walnut.base)}"/>
    <path d="M70 46H99M70 63H99" stroke="${p.oak || p.sand}" stroke-width="4"/>
    <path d="M73 31V43M80 32V44M88 33V44M74 50V61M83 49V62M94 49V62" stroke="${p.teal}" stroke-width="5"/>
    <rect x="27" y="79" width="69" height="24" rx="6" fill="${p.blush}"/>
    <rect x="23" y="84" width="10" height="25" rx="3" fill="${p.peach}"/>
    <rect x="91" y="84" width="10" height="25" rx="3" fill="${p.peach}"/>
    <path d="M48 79V57M36 57H59L54 39H42Z" fill="${p.butter}" stroke="${p.brass}" stroke-width="3"/>
    <path d="M3 0H25L21 52L12 70L23 128H0Z M125 0H106L110 52L118 70L107 128H128Z" fill="${p.ivory}"/>
    <path d="M26 9L64 5L25 80Z M82 6L104 5L33 120L23 122Z" fill="${p.white}" opacity=".23"/>
  </g>
  <rect x="128" y="128" width="96" height="64" rx="7" fill="${p.navy}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="176" y="172" font-size="38" fill="${p.ivory}">12-3</text>
  <rect x="224" y="128" width="128" height="64" rx="6" fill="${p.cream}" stroke="${p.clay}" stroke-width="4"/>
  <text x="288" y="170" font-size="27" fill="${rgb(WOODS.walnut.base)}">어서오세요</text>
  <rect x="224" y="192" width="128" height="64" rx="6" fill="${p.teal}"/>
  <text x="288" y="234" font-size="31" fill="${p.ivory}">우편함</text></g>
  <rect x="128" y="192" width="64" height="64" fill="${p.cream}"/>
  <circle cx="160" cy="224" r="27" fill="${p.charcoal}"/>
  <g fill="${p.steel}"><path d="M160 221C128 191 164 188 165 216Z"/><path d="M163 224C205 210 187 243 166 231Z"/><path d="M158 227C151 269 128 243 153 224Z"/></g>
  <g fill="none" stroke="${p.warmGrey}" stroke-width="2"><circle cx="160" cy="224" r="21"/><circle cx="160" cy="224" r="15"/><circle cx="160" cy="224" r="8"/></g>
  <circle cx="160" cy="224" r="4" fill="${p.cream}"/>
  </svg>`, 512, 256);
}

export default async function make(row) {
  // The paving defines the exact footprint; the highest crossbeam defines 5.86 m.
  roundedBox(M.stone, 0, 0.065, 0, row.w, 0.13, row.d, 0.035, { seg: 1, res: 10, uv: 1.3 });
  box(M.cream, 0, 0.16, 0, row.w - 0.16, 0.06, row.d - 0.16, { uv: 1.3 });
  box(M.stone, -0.42, 0.285, -0.1, 3.55, 0.19, 3.67);
  box(M.render, -0.42, 1.025, -0.1, 3.44, 1.42, 3.5, { uv: 1.7, res: 1.2 });
  box(M.wood, -0.42, 2.52, -0.1, 3.44, 1.66, 3.5, { uv: 1.6 });
  // Real stacked log profiles rather than a flat siding print.
  for (let i = 0; i < 9; i++) {
    const y = 1.79 + i * 0.177;
    for (const z of [-1.86, 1.66]) cylinder(M.wood, -0.42, y, z, 0.095, 3.56, { axis: 'x', seg: 6, res: 10, uv: 1.2 });
    for (const x of [-2.15, 1.31]) cylinder(M.wood, x, y, -0.1, 0.095, 3.59, { axis: 'z', seg: 6, res: 10, uv: 1.2 });
  }
  for (const x of [-2.09, 1.25]) for (const z of [-1.82, 1.62]) box(M.dark, x, 1.85, z, 0.14, 3.1, 0.14);
  for (const z of [-1.85, 1.65]) box(M.dark, -0.42, 1.69, z, 3.58, 0.16, 0.14);
  prism(M.roof, M.wood, -0.42, 3.35, -0.1, 3.92, 4.02, 0.96, { ridge: 'z', slab: 0.095, uv: 1.6, res: 1.2 });
  for (const z of [-2.125, 1.925]) {
    beam(M.dark, [-2.38, 3.34, z], [-0.42, 4.3, z], 0.12, 0.1);
    beam(M.dark, [-0.42, 4.3, z], [1.54, 3.34, z], 0.12, 0.1);
  }
  box(M.roof, -0.42, 4.34, -0.1, 0.15, 0.085, 4.06);
  // Shuttered upstairs rooms and a warmly furnished ground-floor window.
  windowFront(-1.32, 2.65, 1.77, 0.72, 0.78, '+z', true);
  windowFront(0.43, 2.65, 1.77, 0.72, 0.78, '+z', true);
  windowFront(-1.37, 1.02, 1.69, 0.75, 0.87, '+z', false, false);
  windowFront(-1.3, 2.65, -1.96, 0.76, 0.82, '-z', true);
  windowFront(0.43, 2.65, -1.96, 0.76, 0.82, '-z', false);
  windowFront(-1.2, 1.02, -1.88, 0.84, 0.86, '-z', false, false);
  windowSide(-1, -0.88, 2.65);
  windowSide(-1, 0.76, 2.65);
  windowSide(-1, -0.85, 1.02, 0.8, 0.86, -2.15);
  windowSide(1, -0.68, 2.76, 0.78, 0.7);
  // Full Korean name on a carved, double-line board below the front gable.
  for (const x of [-1.65, 0.81]) box(M.dark, x, 3.35, 1.94, 0.11, 0.24, 0.23);
  roundedBox(M.dark, -0.42, 3.35, 2.025, 2.9, 0.51, 0.11, 0.045, { seg: 1, res: 10 });
  atlas(M.sign, -0.42, 3.35, 2.086, 2.79, 0.46, '+z', [0, 0, 512, 120]);
  for (const x of [-1.7, 0.86]) cylinder(M.brass, x, 3.35, 2.095, 0.027, 0.018, { axis: 'z', seg: 6, res: 10 });
  // A small louvred diamond below the ridge is traditional chalet joinery.
  transform(box(M.dark, -0.42, 3.96, 1.951, 0.29, 0.29, 0.075), { rotZ: 45, about: [-0.42, 3.96, 1.951] });
  transform(box(M.shadow, -0.42, 3.96, 1.994, 0.21, 0.21, 0.018), { rotZ: 45, about: [-0.42, 3.96, 1.994] });
  for (const [off, width] of [[-0.07, 0.14], [0, 0.23], [0.07, 0.14]]) box(M.wood, -0.42, 3.96 + off, 2.009, width, 0.027, 0.025);
  // A capped flue intersects the rear slope, with a metal flashing at its foot.
  transform(box(M.steel, 0.54, 3.87, -1.35, 0.49, 0.08, 0.54), {
    rotZ: -Math.atan2(0.96, 1.96) * 180 / Math.PI, about: [0.54, 3.87, -1.35],
  });
  box(M.render, 0.54, 4.065, -1.35, 0.31, 0.65, 0.35);
  box(M.dark, 0.54, 4.34, -1.35, 0.34, 0.075, 0.38);
  for (const x of [0.4, 0.68]) box(M.steel, x, 4.445, -1.35, 0.035, 0.17, 0.24);
  box(M.steel, 0.54, 4.54, -1.35, 0.47, 0.055, 0.51);
  // A modest projecting entrance places its handle on the catalog entrance plane.
  box(M.dark, 0, 1.14, 1.95, 1.09, 1.96, 0.56);
  box(M.wood, 0, 1.13, 2.237, 0.87, 1.78, 0.026);
  box(M.cream, 0, 1.34, 2.257, 0.63, 1.05, 0.018);
  decal(M.glass, 0, 1.35, 2.269, 0.52, 0.92, '+z');
  for (const x of [-0.455, 0.455]) box(M.cream, x, 1.16, 2.253, 0.065, 1.92, 0.05);
  box(M.cream, 0, 2.1, 2.253, 0.97, 0.08, 0.05);
  box(M.brass, 0.29, 1.1, 2.265, 0.035, 0.22, 0.03);
  atlas(M.welcome, 0, 1.47, 2.272, 0.47, 0.21, '+z', [224, 128, 128, 64]);
  box(M.stone, 0, 0.23, 2.055, 1.13, 0.08, 0.45);
  box(M.wood, 0, 0.277, 2.1, 0.67, 0.018, 0.3);
  const canopy = box(M.shutter, 0, 2.23, 1.99, 1.28, 0.08, 0.55);
  transform(canopy, { rotX: 8, about: [0, 2.23, 1.99] });
  for (const x of [-0.5, 0.5]) beam(M.dark, [x, 1.98, 1.74], [x, 2.2, 2.13], 0.055, 0.08);
  // Wall lantern and house plate attached to the actual entrance jamb.
  box(M.dark, 0.65, 1.87, 1.72, 0.1, 0.26, 0.16);
  box(M.dark, 0.65, 1.9, 1.82, 0.055, 0.06, 0.2);
  box(M.brass, 0.65, 1.87, 1.88, 0.17, 0.21, 0.12);
  box(M.cream, 0.65, 1.87, 1.948, 0.12, 0.13, 0.02);
  box(M.dark, 0.65, 2.0, 1.88, 0.22, 0.04, 0.18);
  box(M.dark, 0.94, 1.48, 1.69, 0.42, 0.29, 0.09);
  atlas(M.number, 0.94, 1.48, 1.741, 0.37, 0.24, '+z', [128, 128, 96, 64]);
  // The little gabled right-hand wing keeps its original location and scale.
  box(M.wood, 1.82, 1.03, -0.19, 0.85, 1.68, 2.82, { uv: 1.2 });
  for (let i = 0; i < 7; i++) box(M.dark, 2.25, 0.46 + i * 0.205, -0.19, 0.018, 0.018, 2.78);
  windowSide(1, -0.32, 1.12, 0.84, 0.62, 2.27);
  box(M.dark, 1.82, 0.31, -0.19, 0.95, 0.21, 2.9);
  prism(M.roof, M.wood, 1.82, 1.87, -0.19, 1.18, 3.04, 0.49, { ridge: 'z', slab: 0.065, uv: 1.2, res: 1 });
  for (const z of [-1.735, 1.355]) {
    beam(M.dark, [1.23, 1.87, z], [1.82, 2.36, z], 0.085);
    beam(M.dark, [1.82, 2.36, z], [2.41, 1.87, z], 0.085);
  }
  box(M.shutter, 1.82, 0.96, 1.241, 0.61, 1.3, 0.045);
  box(M.cream, 1.82, 1.3, 1.269, 0.39, 0.45, 0.025);
  decal(M.glass, 1.82, 1.3, 1.285, 0.32, 0.38, '+z');
  for (const x of [1.53, 2.1]) box(M.dark, x, 0.99, 1.28, 0.06, 1.42, 0.06);
  // The source's suspended red/yellow ornament: real straps connect it to the wing.
  box(M.dark, 1.82, 2.18, 1.45, 0.56, 0.12, 0.4);
  for (const x of [1.65, 1.99]) box(M.steel, x, 1.73, 1.53, 0.035, 0.83, 0.04);
  cylinder(M.red, 1.82, 1.04, 1.53, 0.3, 0.49, { seg: 10, res: 10 });
  cylinder(M.brass, 1.82, 1.3, 1.53, 0.335, 0.065, { seg: 10, res: 10 });
  cylinder(M.dark, 1.82, 0.76, 1.53, 0.21, 0.12, { seg: 8, res: 10 });
  box(M.cream, 1.82, 1.05, 1.825, 0.2, 0.2, 0.025);
  box(M.glass, 1.82, 1.065, 1.844, 0.15, 0.12, 0.02);
  bellSculpture();
  // Gutters and downpipes terminate inside the paving, with visible collars.
  for (const x of [-2.38, 1.54]) cylinder(M.steel, x, 3.32, -0.1, 0.045, 3.96, { axis: 'z', seg: 6, res: 10 });
  for (const x of [-2.33, 1.48]) {
    cylinder(M.steel, x, 1.8, -1.96, 0.04, 3.05, { seg: 6, res: 10 });
    box(M.steel, x, 3.305, -1.96, 0.17, 0.065, 0.085);
    for (const y of [0.53, 1.55, 2.57]) {
      box(M.dark, x, y, -1.96, 0.11, 0.04, 0.12);
      box(M.steel, x + (x < 0 ? 0.1 : -0.1), y, -1.89, 0.23, 0.04, 0.18);
    }
    box(M.steel, x, 0.29, -1.89, 0.08, 0.08, 0.18);
  }
  // A low service corner on the back: bracketed AC, conduit and recycling bins.
  for (const x of [0.22, 0.78]) box(M.steel, x, 0.65, -1.97, 0.065, 0.09, 0.28);
  roundedBox(M.cream, 0.5, 0.95, -2.0, 0.85, 0.55, 0.32, 0.035, { seg: 1, res: 10 });
  atlas(M.fan, 0.36, 0.95, -2.165, 0.4, 0.4, '-z', [128, 192, 64, 64]);
  for (let i = 0; i < 4; i++) box(M.steel, 0.78, 0.81 + i * 0.08, -2.168, 0.18, 0.025, 0.018);
  box(M.cream, 1.04, 1.33, -1.91, 0.045, 0.92, 0.07);
  for (const [x, mat] of [[1.64, M.shutter], [2.12, M.steel]]) {
    box(mat, x, 0.44, -1.97, 0.35, 0.49, 0.36);
    box(M.dark, x, 0.704, -1.97, 0.4, 0.045, 0.4);
    box(M.cream, x, 0.5, -2.159, 0.16, 0.11, 0.018);
  }
  // Bench, postal box, and small conifers make the tiny front apron feel inhabited.
  for (const x of [-1.9, -1.15]) box(M.dark, x, 0.38, 1.96, 0.08, 0.38, 0.3);
  for (const z of [1.86, 2.03]) box(M.wood, -1.525, 0.59, z, 1.05, 0.065, 0.14);
  for (const y of [0.79, 0.96]) box(M.wood, -1.525, y, 1.78, 1.05, 0.11, 0.055);
  for (const x of [-1.9, -1.15]) box(M.dark, x, 0.77, 1.76, 0.055, 0.48, 0.055);
  plant(-2.04, 1.21, 0.57);
  plant(0.91, 2.01, 0.43);
  box(M.shutter, -0.78, 1.2, 1.735, 0.3, 0.36, 0.18);
  box(M.dark, -0.78, 1.29, 1.83, 0.22, 0.035, 0.02);
  atlas(M.mail, -0.78, 1.12, 1.837, 0.24, 0.12, '+z', [224, 192, 128, 64]);
  compactGeometry();
  return {
    materials: [
      { name: 'Honey oak logs', texture: 0 }, { name: 'Walnut timber framing', texture: 0, color: tintWood('walnut') },
      { name: 'Muted terracotta roof tiles', texture: 1 }, { name: 'Warm lime plaster', texture: 2 },
      { name: 'Opaque reflected window glass', texture: 3 }, { name: 'Fine concrete paving', texture: 4 },
      { name: 'Ivory painted trim', color: color(P.ivory) }, { name: 'Teal shutters and canopy', color: color(P.teal) },
      { name: 'Matte golden alpine ornaments', color: color(P.brass) }, { name: 'Rainwater and service metal', color: color(P.steel) },
      { name: 'Sage foliage', color: color(P.sage) }, { name: 'Blush flowers', color: color(P.blush) },
      { name: 'Butter flowers', color: color(P.butter) }, { name: 'Clay flower pots', color: color(P.clay) },
      { name: 'Charcoal recesses', color: color(P.charcoal) },
      { name: 'Korean signs, furnished opaque panes and service details atlas', texture: 5 },
      { name: 'Clay red hanging alpine bucket', color: color(P.clay) },
    ],
    textures: [await woodTexture('oak', { size: 256, marks: false }), await roofTexture(P.clay, { size: 256, rows: 7 }),
      await plasterTexture(P.cream, { size: 128 }), await glassTexture({ size: 128, tint: P.sky }),
      await concreteTexture(P.warmGrey, { size: 128, joint: 0.5 }), await makeAtlas()],
    bake: { rays: 48, far: 1.2, strength: 0.42 },
  };
}
