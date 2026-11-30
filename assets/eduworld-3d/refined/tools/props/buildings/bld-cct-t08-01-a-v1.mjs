// 이웃 주유소: retain the original low office, flat parapet roof, two-post green
// canopy and two dispensers. All forecourt furniture leaves the centre approach open.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, paintTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const css = c => `rgb(${c.join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const soft = { seg: 1, res: 100 };

function patch(mat, x, y, z, w, h, facing, rect, tw = 512, th = 512) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function tube(mat, a, b, radius = 0.022, seg = 8) {
  const d = b.map((v, i) => v - a[i]);
  const len = Math.hypot(...d);
  const p = cylinder(mat, 0, 0, 0, radius, len, { axis: 'y', seg, res: 100 });
  // Turn the vertical axis toward b, first in yz, then in xy.
  transform(p, {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
  return p;
}

async function signAtlas() {
  const text = (x, y, s, t, color = C.navy) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${color}">${t}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <rect x="3" y="3" width="506" height="90" rx="10" fill="${C.ivory}" stroke="${C.teal}" stroke-width="5"/>
    <path d="M45 17 C30 39 20 48 20 61 A25 25 0 0 0 70 61 C70 48 59 35 45 17Z" fill="${C.teal}"/>
    <path d="M32 61 Q32 72 44 75" fill="none" stroke="${C.ivory}" stroke-width="5" stroke-linecap="round"/>
    ${text(294, 67, 57, '이웃 주유소')}
    ${[0, 1].map(i => `<g transform="translate(${i * 256},104)">
      <rect width="256" height="152" rx="8" fill="${i ? C.sage : C.butter}"/>
      ${text(128, 39, 35, i ? '경유' : '휘발유')}
      <rect x="19" y="52" width="218" height="57" rx="4" fill="${C.navy}"/>
      ${text(128, 94, 38, '0.00 L', C.ivory)}
      ${text(128, 139, 23, `셀프 · 0${i + 1}`)}
    </g>`).join('')}
    <rect x="2" y="258" width="124" height="92" rx="7" fill="${C.teal}"/>
    ${text(64, 314, 29, '영업중', C.ivory)}
    <rect x="130" y="258" width="124" height="92" rx="7" fill="${C.navy}"/>
    ${text(192, 316, 36, '28-1', C.ivory)}
    <rect x="258" y="258" width="252" height="92" rx="7" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
    ${text(384, 316, 31, '사무실 · 결제')}
    <rect x="3" y="355" width="250" height="154" rx="8" fill="${C.navy}"/>
    ${text(128, 402, 37, '셀프 주유', C.ivory)}
    ${text(128, 445, 28, '휘발유 · 경유', C.butter)}
    ${text(128, 484, 24, '카드 · 현금', C.ivory)}
    <rect x="259" y="355" width="250" height="154" rx="8" fill="${C.peach}" stroke="${C.clay}" stroke-width="5"/>
    ${text(384, 419, 39, '소화기')}
    ${text(384, 471, 26, 'FIRE')}
  </svg>`, 256, 256);
}

async function roomAtlas() {
  const packs = [P.butter, P.mint, P.peach, P.sky, P.lilac, P.cream];
  let goods = '';
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    const x = 22 + i * 35, y = 80 + row * 57, h = 28 + (i % 3) * 5;
    goods += `<rect x="${x}" y="${y - h}" width="27" height="${h}" rx="3" fill="${css(packs[(row * 2 + i) % packs.length])}" stroke="${C.navy}" stroke-width="1.5"/>
      <rect x="${x + 4}" y="${y - h + 10}" width="19" height="10" rx="2" fill="${C.ivory}"/>
      <path d="M${x + 8} ${y - 7} H${x + 20}" stroke="${C.teal}" stroke-width="3"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.sky}"/>
    <rect x="10" y="12" width="236" height="231" fill="${C.cream}"/>
    <path d="M10 12 L35 30 V232 L10 243Z" fill="${C.sand}"/>
    <rect x="33" y="27" width="198" height="198" fill="${C.navy}"/>
    ${goods}
    ${[84, 141, 198].map(y => `<rect x="18" y="${y}" width="220" height="8" fill="${C.ivory}"/>`).join('')}
    <rect x="18" y="216" width="220" height="28" fill="${C.teal}"/>
    <g transform="translate(256,0)">
      <rect x="10" y="12" width="236" height="231" fill="${C.cream}"/>
      <rect x="25" y="35" width="70" height="73" fill="${C.ivory}" stroke="${C.sand}" stroke-width="5"/>
      ${[51, 66, 81, 96].map(y => `<path d="M34 ${y} H83" stroke="${C.teal}" stroke-width="4"/>`).join('')}
      <circle cx="189" cy="51" r="27" fill="${C.ivory}" stroke="${C.navy}" stroke-width="5"/>
      <path d="M189 32 V51 L202 59" fill="none" stroke="${C.navy}" stroke-width="4"/>
      <rect x="18" y="178" width="220" height="66" fill="${C.sand}"/>
      <rect x="18" y="170" width="220" height="12" fill="${C.ivory}"/>
      <rect x="109" y="112" width="76" height="52" rx="4" fill="${C.navy}"/>
      <rect x="116" y="119" width="62" height="38" fill="${C.teal}"/>
      <path d="M147 164 V171 M133 171 H161" stroke="${C.navy}" stroke-width="6"/>
      <rect x="40" y="149" width="44" height="21" rx="3" fill="${C.white}"/>
      <rect x="47" y="140" width="30" height="15" fill="${C.ivory}"/>
      <rect x="204" y="142" width="17" height="28" fill="${C.mint}"/>
    </g>
    <g fill="${C.white}" opacity="0.14">
      <path d="M0 7 H46 L174 256 H140Z M107 0 H125 L256 253 H239Z"/>
      <path d="M256 7 H302 L430 256 H396Z M363 0 H381 L512 253 H495Z"/>
    </g>
    <g fill="${C.ivory}" opacity="0.68"><rect width="12" height="256"/><rect x="244" width="24" height="256"/><rect x="500" width="12" height="256"/></g>
  </svg>`, 256, 128);
}

export default async function make(row) {
  const materials = [], textures = [];
  const solid = (name, color, k = 1) => materials.push({ name, color: rgb(color, k) }) - 1;
  const tex = async (name, image) => {
    textures.push(await image);
    return materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const wall = await tex('Cream painted render', plasterTexture(P.cream, { size: 256 }));
  const stone = await tex('Warm concrete', concreteTexture(P.sand, { size: 128, seed: 123 }));
  const canopy = await tex('Sage enamel roof', paintTexture(P.sage, { size: 128, chips: 0.99 }));
  const glass = await tex('Opaque reflected glass', glassTexture({ tint: P.sky, size: 128 }));
  const signs = await tex('Korean station lettering', signAtlas());
  const rooms = await tex('Shelves and cashier behind glass', roomAtlas());
  const ivory = solid('Ivory enamel', P.ivory);
  const teal = solid('Teal enamel', P.teal);
  const navy = solid('Slate blue roof and shadows', P.navy);
  const dark = solid('Hoses and inset shadows', P.charcoal);
  const steel = solid('Brushed aluminium', P.steel);
  const butter = solid('Safety yellow', P.butter);
  const clay = solid('Terracotta pots', P.clay);
  const sage = solid('Sage leaves', P.sage);
  const mint = solid('Mint leaves', P.mint);
  const oak = solid('Oak bench slats', WOODS.oak.base);
  const brass = solid('Brass service tap', P.brass);
  const sand = solid('Sand painted columns', P.sand);

  const W = row.w, D = row.d, H = row.h;
  const back = -D / 2, roofFront = 1.075, officeZ = -1.125;
  // Original masonry block: 4.185 x 3.900, roof 4.685 x 4.400.
  box(stone, 0, 0.09, officeZ, 4.335, 0.18, 4.05);
  box(wall, 0, 1.33, officeZ, 4.185, 2.30, 3.9, { uv: 2.1, res: 0.8 });
  box(stone, 0, 0.30, officeZ, 4.215, 0.24, 3.93, { uv: 1.6 });
  box(ivory, 0, 0.44, officeZ, 4.24, 0.045, 3.95);
  box(navy, 0, 2.545, officeZ, 4.58, 0.13, 4.30, { res: 1 });
  for (const s of [-1, 1]) {
    box(wall, s * 2.2925, 2.62, officeZ, 0.10, 0.28, 4.30);
    box(ivory, s * 2.2925, 2.755, officeZ, 0.12, 0.05, 4.32);
  }
  for (const z of [back + 0.05, roofFront - 0.05]) {
    box(wall, 0, 2.62, z, 4.585, 0.28, 0.10);
    box(ivory, 0, 2.755, z, 4.60, 0.05, 0.10);
  }

  // Wide, thin canopy with the original extent, now with a deep readable fascia.
  roundedBox(canopy, 0, H - 0.07, 1.975, W, 0.14, 2.70, 0.045, soft);
  roundedBox(teal, 0, 2.625, 3.231, W, 0.40, 0.18, 0.025, soft);
  box(butter, 0, 2.851, 3.328 - 0.012, W - 0.04, 0.035, 0.018);
  for (const s of [-1, 1]) {
    box(teal, s * (W / 2 - 0.059), 2.66, 1.975, 0.11, 0.38, 2.70);
    box(sand, s * 3.36, 1.40, 3.16, 0.105, 2.80, 0.105);
    box(teal, s * 3.36, 0.16, 3.16, 0.16, 0.32, 0.16);
    box(stone, s * 3.36, 0.025, 3.16, 0.24, 0.05, 0.24);
    // Underside rails and modest, warm covered strip lights.
    box(ivory, s * 1.90, 2.73, 1.95, 0.075, 0.10, 2.37);
    box(steel, s * 1.70, 2.67, 1.96, 0.74, 0.045, 0.19);
    box(ivory, s * 1.70, 2.643, 1.96, 0.66, 0.016, 0.13);
  }
  // Mount the printed faces inside the exact canopy bounds.
  patch(signs, 0, 2.615, 3.324, 2.94, 0.330, '+z', [0, 0, 512, 96]);
  patch(signs, W / 2 - 0.001, 2.625, 1.975, 1.85, 0.270, '+x', [0, 0, 512, 96]);

  // Entry stays centred on the original office facade. The catalog entrance
  // (z=3.475) is an approach marker, 0.15 m beyond the canopy's front edge.
  box(stone, 0, 0.04, 1.145, 1.12, 0.08, 0.60);
  box(stone, 0, 0.11, 1.025, 1.02, 0.10, 0.36);
  box(dark, 0, 0.012, 1.59, 0.78, 0.024, 0.32);
  box(dark, 0, 1.225, 0.86, 1.00, 2.13, 0.095);
  box(teal, 0, 1.205, 0.92, 0.88, 2.09, 0.055);
  decal(glass, 0, 1.40, 0.951, 0.70, 1.50, '+z');
  for (const x of [-0.47, 0.47]) box(ivory, x, 1.225, 0.944, 0.06, 2.13, 0.07);
  box(ivory, 0, 2.275, 0.944, 1.00, 0.065, 0.07);
  box(steel, 0, 0.28, 0.956, 0.77, 0.23, 0.025);
  box(ivory, 0, 1.04, 0.973, 0.76, 0.045, 0.035);
  tube(steel, [0.28, 1.13, 0.996], [0.28, 1.41, 0.996], 0.018);
  for (const y of [1.15, 1.39]) box(steel, 0.28, y, 0.976, 0.035, 0.032, 0.045);
  patch(signs, -0.10, 1.70, 0.956, 0.37, 0.24, '+z', [0, 256, 128, 96]);
  box(teal, 0, 2.425, 0.89, 1.26, 0.19, 0.08);
  patch(signs, 0, 2.425, 0.935, 1.20, 0.16, '+z', [256, 256, 256, 96]);
  box(navy, 0.71, 2.17, 0.92, 0.19, 0.24, 0.14);
  roundedBox(ivory, 0.71, 2.17, 1.003, 0.14, 0.18, 0.06, 0.025, soft);
  patch(signs, -0.70, 2.18, 0.853, 0.31, 0.22, '+z', [128, 256, 128, 96]);

  // Framed shop windows: left supplies, right cashier, painted reflections on
  // opaque pictures so the same interiors remain visible in the game's loader.
  for (const [i, x] of [-1.24, 1.24].entries()) {
    box(navy, x, 1.34, 0.859, 1.16, 1.29, 0.095);
    decal(glass, x, 1.34, 0.911, 1.07, 1.19, '+z');
    patch(rooms, x, 1.34, 0.913, 1.03, 1.15, '+z', [i * 256, 0, 256, 256], 512, 256);
    for (const s of [-1, 1]) {
      box(ivory, x + s * 0.558, 1.34, 0.934, 0.05, 1.29, 0.07);
      box(ivory, x, 1.34 + s * 0.615, 0.934, 1.16, 0.06, 0.07);
    }
    box(ivory, x, 1.34, 0.947, 0.036, 1.18, 0.045);
    box(steel, x, 1.11, 0.949, 1.07, 0.028, 0.04);
    box(stone, x, 0.675, 0.94, 1.26, 0.085, 0.25);
    box(teal, x, 2.04, 0.94, 1.22, 0.11, 0.16);
  }

  // The two original dispensers, on low islands, with screens, hoses and nozzles.
  for (const s of [-1, 1]) {
    const x = s * 1.785, z = 1.90;
    roundedBox(stone, x, 0.04, z + 0.08, 1.16, 0.08, 0.91, 0.035, soft);
    box(teal, x, 0.12, z, 0.52, 0.12, 0.43);
    box(ivory, x, 0.47, z, 0.48, 0.62, 0.38);
    roundedBox(ivory, x, 0.95, z, 0.59, 0.48, 0.43, 0.045, soft);
    patch(signs, x, 0.97, z + 0.217, 0.51, 0.38, '+z', [s < 0 ? 0 : 256, 104, 256, 152]);
    box(steel, x, 0.67, z + 0.206, 0.31, 0.05, 0.025);
    box(teal, x, 0.44, z + 0.196, 0.48, 0.12, 0.02);
    const hose = [[0.28, 1.10], [0.42, 1.01], [0.49, 0.77], [0.49, 0.31],
      [0.44, 0.20], [0.32, 0.19], [0.26, 0.29], [0.28, 0.83]];
    for (let i = 0; i < hose.length - 1; i++) {
      tube(dark, [x + s * hose[i][0], hose[i][1], z + 0.08],
        [x + s * hose[i + 1][0], hose[i + 1][1], z + 0.08], 0.021);
    }
    box(navy, x + s * 0.31, 0.87, z + 0.08, 0.07, 0.23, 0.14);
    const nozzle = box(dark, x + s * 0.34, 0.88, z + 0.155, 0.065, 0.20, 0.07);
    transform(nozzle, { rotZ: -s * 20, about: [x + s * 0.34, 0.88, z + 0.155] });
    tube(steel, [x + s * 0.34, 0.97, z + 0.155], [x + s * 0.27, 1.06, z + 0.155], 0.017);
    cylinder(butter, x + s * 0.49, 0.32, 2.69, 0.055, 0.64, { seg: 8, res: 100 });
    cylinder(dark, x + s * 0.49, 0.43, 2.69, 0.057, 0.08, { seg: 8, res: 100 });
  }

  // Street furniture sits around the pumps, outside the clear centre route.
  const boardX = -2.72, boardZ = 2.20;
  for (const s of [-1, 1]) for (const dx of [-0.26, 0.26]) {
    tube(oak, [boardX + dx, 0.015, boardZ + s * 0.22], [boardX + dx, 0.92, boardZ], 0.025);
  }
  box(oak, boardX, 0.62, boardZ + 0.09, 0.64, 0.62, 0.065);
  patch(signs, boardX, 0.62, boardZ + 0.126, 0.57, 0.54, '+z', [0, 352, 256, 160]);
  // Short oak bench along the office's right edge.
  for (const x of [2.48, 3.08]) {
    for (const z of [0.47, 0.76]) box(navy, x, 0.235, z, 0.055, 0.47, 0.055);
    box(navy, x, 0.43, 0.62, 0.07, 0.06, 0.43);
    box(navy, x, 0.66, 0.45, 0.055, 0.55, 0.055);
  }
  for (let i = 0; i < 3; i++) box(oak, 2.78, 0.48, 0.49 + i * 0.12, 0.91, 0.055, 0.095);
  for (const y of [0.70, 0.85]) box(oak, 2.78, y, 0.45, 0.91, 0.105, 0.045);
  for (const [x, mat] of [[2.61, teal], [3.04, navy]]) {
    box(mat, x, 0.30, -0.18, 0.32, 0.56, 0.34);
    roundedBox(ivory, x, 0.60, -0.18, 0.35, 0.08, 0.37, 0.025, soft);
    box(dark, x, 0.51, 0.001, 0.20, 0.065, 0.015);
    box(steel, x, 0.29, 0.001, 0.12, 0.10, 0.018);
  }
  cylinder(clay, -2.72, 0.17, 1.14, 0.18, 0.34, { seg: 10, res: 100 });
  cylinder(clay, -2.72, 0.32, 1.14, 0.20, 0.065, { seg: 10, res: 100 });
  cylinder(dark, -2.72, 0.354, 1.14, 0.158, 0.012, { seg: 10, res: 100 });
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    const xx = -2.72 + Math.cos(a) * 0.11, zz = 1.14 + Math.sin(a) * 0.11;
    tube(sage, [-2.72, 0.35, 1.14], [xx, 0.65 + (i % 2) * 0.10, zz], 0.018);
    const leaf = box(i % 2 ? mint : sage, xx, 0.60 + (i % 2) * 0.10, zz, 0.20, 0.13, 0.095);
    transform(leaf, { rotY: i * 51, rotZ: i % 2 ? -22 : 22, about: [xx, 0.60 + (i % 2) * 0.10, zz] });
  }
  box(clay, 3.36, 0.73, 3.24, 0.29, 0.43, 0.15);
  patch(signs, 3.36, 0.73, 3.316, 0.25, 0.35, '+z', [256, 352, 256, 160]);
  // A tiny physical latch makes the cabinet read as service equipment.
  box(steel, 3.455, 0.72, 3.320, 0.018, 0.08, 0.008);

  // Service elevations: two high rear windows, gutters, pipe clips and an AC.
  for (const x of [-0.94, 0.94]) {
    box(navy, x, 1.70, -3.102, 1.15, 0.62, 0.07);
    decal(glass, x, 1.70, -3.141, 1.04, 0.52, '-z');
    for (const s of [-1, 1]) {
      box(ivory, x + s * 0.55, 1.70, -3.145, 0.045, 0.62, 0.055);
      box(ivory, x, 1.70 + s * 0.286, -3.145, 1.15, 0.045, 0.055);
    }
    box(ivory, x, 1.70, -3.16, 0.035, 0.55, 0.035);
    box(stone, x, 1.36, -3.16, 1.23, 0.07, 0.21);
  }
  for (const x of [-2.12, 2.12]) {
    tube(steel, [x, 0.16, -3.18], [x, 2.56, -3.18], 0.035);
    tube(steel, [x, 0.16, -3.18], [x, 0.07, -3.26], 0.035);
    for (const y of [0.49, 1.43, 2.36]) box(ivory, x, y, -3.14, 0.10, 0.045, 0.10);
    box(stone, x, 0.035, -3.19, 0.20, 0.07, 0.25);
  }
  // Left-side outdoor unit, on two wall brackets rather than floating.
  roundedBox(ivory, -2.30, 0.79, -1.93, 0.42, 0.67, 0.91, 0.04, soft);
  for (const z of [-2.24, -1.62]) {
    box(steel, -2.29, 0.43, z, 0.43, 0.065, 0.06);
    box(steel, -2.13, 0.53, z, 0.06, 0.25, 0.06);
  }
  cylinder(navy, -2.52, 0.80, -1.86, 0.24, 0.018, { axis: 'x', seg: 12, res: 100 });
  for (const angle of [0, 60, 120]) {
    const bar = box(steel, -2.535, 0.80, -1.86, 0.023, 0.43, 0.024);
    transform(bar, { rotX: angle, about: [-2.535, 0.80, -1.86] });
  }
  cylinder(steel, -2.55, 0.80, -1.86, 0.065, 0.024, { axis: 'x', seg: 8, res: 100 });
  for (let i = 0; i < 5; i++) box(steel, -2.52, 0.62 + i * 0.075, -2.22, 0.02, 0.025, 0.19);
  tube(ivory, [-2.13, 1.00, -2.28], [-2.13, 1.45, -2.28], 0.035);
  tube(ivory, [-2.13, 1.45, -2.28], [-2.08, 1.45, -2.28], 0.035);
  // Side utility grille, brass tap and a drain tray give the service wall a use.
  box(ivory, -2.12, 1.84, -0.43, 0.07, 0.42, 0.69);
  box(navy, -2.159, 1.84, -0.43, 0.016, 0.31, 0.56);
  for (let i = 0; i < 5; i++) box(steel, -2.172, 1.72 + i * 0.06, -0.43, 0.022, 0.025, 0.56);
  tube(brass, [-2.10, 0.67, -0.40], [-2.29, 0.67, -0.40], 0.025);
  tube(brass, [-2.29, 0.67, -0.40], [-2.29, 0.59, -0.40], 0.025);
  tube(brass, [-2.20, 0.69, -0.40], [-2.20, 0.77, -0.40], 0.018);
  box(teal, -2.20, 0.78, -0.40, 0.055, 0.035, 0.14);
  box(stone, -2.35, 0.04, -0.40, 0.43, 0.08, 0.46);
  box(dark, -2.35, 0.083, -0.40, 0.30, 0.008, 0.31);
  for (let i = 0; i < 5; i++) box(steel, -2.47 + i * 0.06, 0.09, -0.40, 0.018, 0.012, 0.30);
  box(steel, 2.15, 1.16, -2.20, 0.14, 0.47, 0.35);
  decal(glass, 2.223, 1.25, -2.20, 0.20, 0.18, '+x');
  tube(steel, [2.17, 0.20, -2.20], [2.17, 0.94, -2.20], 0.018);

  // Squat roof vents stay below the original canopy's 2.93 m maximum.
  for (const x of [-0.85, 0.78]) {
    box(steel, x, 2.635, -2.30, 0.44, 0.05, 0.42);
    cylinder(steel, x, 2.735, -2.30, 0.125, 0.18, { seg: 10, res: 100 });
    cylinder(navy, x, 2.826, -2.30, 0.18, 0.025, { seg: 10, res: 100 });
    cylinder(steel, x, 2.857, -2.30, 0.20, 0.045, { seg: 10, res: 100 });
  }
  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.42 } };
}
