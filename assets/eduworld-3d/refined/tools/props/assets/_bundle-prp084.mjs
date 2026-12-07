// Kitchen carts and base cabinets. Each source GLB was inspected independently:
// its neutral material factors are white; the actual colours below are COLOR_0.
// Texture factors compensate for sRGB texture decoding to retain those colours.
import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

const SOURCE = {
  'interior-200-kitchen-cart-001-v1': { type: 'cart', count: 2, ivory: [.83880, .78354, .66539], accent: [.47353, .59720, .63760], frame: [.36131, .46208, .48515], rubber: [.22323, .31399, .32778] },
  'interior-200-kitchen-cart-003-v1': { type: 'cart', count: 4, ivory: [.83880, .78354, .66539], accent: [.67244, .50289, .57112], frame: [.36131, .46208, .48515], rubber: [.22323, .31399, .32778] },
  'interior-200-kitchen-cart-002-v1': { type: 'cart', count: 3, ivory: [.83880, .78354, .66539], accent: [.53328, .59720, .39157], frame: [.36131, .46208, .48515], rubber: [.22323, .31399, .32778] },
  'interior-200-kitchen-base-cabinet-001-v1': { type: 'cabinet', count: 2, ivory: [.83880, .78354, .66539], wood: [.63076, .45641, .27468], accent: [.47353, .59720, .63760], frame: [.36131, .46208, .48515] },
  'interior-200-kitchen-base-cabinet-003-v1': { type: 'cabinet', count: 4, ivory: [.83880, .78354, .66539], wood: [.63076, .45641, .27468], accent: [.67244, .50289, .57112], frame: [.36131, .46208, .48515] },
  'interior-200-kitchen-base-cabinet-002-v1': { type: 'cabinet', count: 3, ivory: [.83880, .78354, .66539], wood: [.63076, .45641, .27468], accent: [.53328, .59720, .39157], frame: [.36131, .46208, .48515] },
};
const M = { ivory: 0, accent: 1, frame: 2, wood: 3, rubber: 4, steel: 5, cloth: 6, print: 7, dark: 8, panel: 9 };
const low = { seg: 1, res: 5, uv: .45 };
const rb = (m, x, y, z, w, h, d, r = .004) => roundedBox(m, x, y, z, w, h, d, r, low);
const block = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: .45 });
const cy = (m, x, y, z, r, length, axis = 'y', seg = 8, caps = true) => cylinder(m, x, y, z, r, length, { axis, seg, caps, res: 5, uv: .25 });
const linear = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
const paletteColor = c => [...linear(c), 1];

async function textureMean(texture) {
  const { data, info } = await sharp(texture.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += info.channels) {
    const values = linear([data[i], data[i + 1], data[i + 2]]);
    for (let k = 0; k < 3; k++) sum[k] += values[k];
  }
  return sum.map(v => v / (info.width * info.height));
}

async function laminateTexture() {
  const paint = await paintTexture(PALETTE.white, { seed: 84, size: 128, chips: 1 });
  // The shared paint recipe supplies fine grain, kept quiet on clean laminate.
  return { mime: 'image/jpeg', data: await sharp(paint.data).linear([.22, .22, .22], PALETTE.white.map(v => v * .78)).jpeg({ quality: 90 }).toBuffer() };
}

// A single shared atlas: kitchen labels, hardware slots, stitched hems, panel
// outlines and unobtrusive maker badges. Identical pixels in all six GLBs.
const ATLAS = {
  cart: [0, 0, 256, 64], cabinet: [256, 0, 256, 64],
  dishes: [0, 64, 256, 64], tools: [256, 64, 256, 64],
  clean: [0, 128, 256, 64], lock: [256, 128, 256, 64],
  one: [0, 192, 64, 64], two: [64, 192, 64, 64], three: [128, 192, 64, 64], four: [192, 192, 64, 64],
  maker: [256, 192, 256, 64], screw: [0, 256, 64, 64],
  hem: [64, 256, 448, 64], panel: [0, 320, 256, 192], grainWear: [256, 320, 256, 192],
};

function stamp(key, x, y, z, w, h, facing = '+z') {
  const rect = ATLAS[key], p = decal(M.print, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + 1 + p.uvs[i] * (rect[2] - 2)) / 512;
    p.uvs[i + 1] = (rect[1] + 1 + p.uvs[i + 1] * (rect[3] - 2)) / 512;
  }
  return p;
}

async function atlas() {
  const label = (x, y, text, fill = '#e8e2d0') => `<g transform="translate(${x},${y})"><rect x="1" y="1" width="254" height="62" rx="10" fill="${fill}"/><rect x="6" y="6" width="244" height="52" rx="7" fill="none" stroke="#b9b5a4" stroke-width="2"/><text x="128" y="43" font-family="WenQuanYi Zen Hei" font-size="34" text-anchor="middle" fill="#536568">${text}</text></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#eee5d1"/>
    ${label(0, 0, '조리 보조')}${label(256, 0, '조리 도구')}${label(0, 64, '식기 보관')}${label(256, 64, '도구 정리')}
    ${label(0, 128, '깨끗이 사용')}${label(256, 128, '안전 잠금')}
    ${[1, 2, 3, 4].map((n, i) => `<rect x="${i * 64 + 2}" y="194" width="60" height="60" rx="12" fill="#eee5d1"/><text x="${i * 64 + 32}" y="238" fill="#607479" font-size="40" text-anchor="middle" font-family="sans-serif">${n}</text>`).join('')}
    ${label(256, 192, '우리 주방')}
    <rect x="1" y="257" width="62" height="62" fill="#a7b6b7"/><circle cx="32" cy="288" r="24" fill="#bfcac9" stroke="#7e9192" stroke-width="2"/><path d="M18 288h28m-14-14v28" stroke="#607376" stroke-width="5"/>
    <rect x="65" y="257" width="446" height="62" fill="#e9dfca"/><path d="M65 276h446M65 301h446" stroke="#9aaeb0" stroke-width="3"/><path d="M65 282h446M65 295h446" stroke="#b9beb1" stroke-dasharray="8 8" stroke-width="2"/>
    <rect x="1" y="321" width="254" height="190" fill="#fff"/><rect x="10" y="330" width="236" height="172" rx="12" fill="none" stroke="#f0f0f0" stroke-width="3"/>
    <rect x="257" y="321" width="254" height="190" fill="#fff"/><path d="M285 476l28-2m-6 10l17-1m119-130l22-1" stroke="#ebebeb" stroke-width="2"/>
  </svg>`, 512, 512);
}

function screw(x, y, z, facing = '+z', size = .012) {
  stamp('screw', x, y, z, size, size, facing);
}

// An extruded rounded section spends geometry on the rail silhouette instead
// of invisible end-face grids, leaving room for better shelf shade sampling.
function rail(material, cx, cy, cz, w, h, d, r = .005) {
  const yy = h / 2, zz = d / 2;
  const outline = [[yy, -zz + r], [yy, zz - r], [yy - r, zz], [-yy + r, zz],
    [-yy, zz - r], [-yy, -zz + r], [-yy + r, -zz], [yy - r, -zz]];
  const P = [], N = [], U = [], I = [];
  const add = (x, y, z, nx, ny, nz) => { P.push(cx + x, cy + y, cz + z); N.push(nx, ny, nz); U.push((cx + x) / .45, (y + z) / .45); };
  for (const end of [-1, 1]) for (let k = 0; k <= 8; k++) {
    const [y, z] = outline[k % 8];
    const ny = y - Math.max(-yy + r, Math.min(yy - r, y));
    const nz = z - Math.max(-zz + r, Math.min(zz - r, z));
    const len = Math.hypot(ny, nz);
    add(end * w / 2, y, z, 0, ny / len, nz / len);
  }
  for (let k = 0; k < 8; k++) I.push(k, k + 1, k + 10, k, k + 10, k + 9);
  for (const end of [-1, 1]) {
    const base = P.length / 3;
    add(end * w / 2, 0, 0, end, 0, 0);
    for (const [y, z] of outline) add(end * w / 2, y, z, end, 0, 0);
    for (let k = 0; k < 8; k++) {
      const a = base + 1 + k, b = base + 1 + (k + 1) % 8;
      I.push(...(end > 0 ? [base, a, b] : [base, b, a]));
    }
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - w / 2, cy - yy, cz - zz], max: [cx + w / 2, cy + yy, cz + zz] } });
}

function bowl(x, y, z) {
  const profile = [[0, 0], [.046, 0], [.058, .008], [.086, .052], [.084, .058], [.078, .058], [.074, .050], [.046, .013], [0, .013]];
  const P = [], N = [], U = [], I = [], seg = 12;
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dr = b[0] - a[0], dh = b[1] - a[1], len = Math.hypot(dr, dh);
    for (let k = 0; k <= seg; k++) {
      const c = Math.cos(k / seg * Math.PI * 2), s = Math.sin(k / seg * Math.PI * 2);
      P.push(x + r * c, y + h, z + r * s); N.push(dh / len * c, -dr / len, dh / len * s); U.push(k / seg, h / .15);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < seg; k++) {
    const n = j * (seg + 1) + k; I.push(n, n + seg + 1, n + 1, n + 1, n + seg + 1, n + seg + 2);
  }
  allParts().push({ material: M.ivory, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x - .086, y, z - .086], max: [x + .086, y + .058, z + .086] } });
}

function plateStack(x, shelfTop, z, number = 4) {
  for (let i = 0; i < number; i++) {
    cy(M.ivory, x, shelfTop + .007 + i * .009, z, .082 - i * .001, .008, 'y', 12);
    cy(M.frame, x, shelfTop + .0114 + i * .009, z, .078 - i * .001, .0012, 'y', 12, false);
  }
  cy(M.ivory, x, shelfTop + .012 + (number - 1) * .009, z, .069, .002, 'y', 12);
  bowl(x, shelfTop + .014 + (number - 1) * .009, z);
}

function towel(x, y, z, w = .22, d = .19) {
  rb(M.cloth, x, y + .014, z, w, .028, d, .009);
  rb(M.cloth, x + .009, y + .036, z - .004, w - .016, .022, d - .008, .008);
  stamp('hem', x + .009, y + .0474, z + d * .28, w - .03, .021, 'up');
  stamp('hem', x, y + .014, z + d / 2 + .0002, w - .02, .012);
}

function smallBin(x, y, z) {
  rb(M.ivory, x, y + .034, z, .185, .068, .18, .009);
  rb(M.frame, x, y + .070, z, .194, .009, .188, .003);
  rb(M.ivory, x, y + .077, z, .178, .009, .174, .003);
  for (const sx of [-1, 1]) block(M.frame, x + sx * .052, y + .046, z + .092, .032, .01, .006);
  stamp('tools', x, y + .029, z + .0904, .11, .0275);
}

function cart(row, look) {
  const { w: W, d: D, h: H } = row, sx = W / 1.09, sz = D / .6;
  const cx = .07 * sx, sw = .95 * sx, lx = [-.345 * sx, .485 * sx], lz = .24 * sz;
  const shelfTop = i => .1953 + i * .62 / (look.count - 1);
  // The characteristic short, left-projecting push grip remains on its source side.
  rb(M.frame, -W / 2 + .07 * sx, H - .0156, 0, .14 * sx, .0312, .036, .01);
  block(M.frame, -.397 * sx, H - .04, 0, .034 * sx, .043, .026);
  for (let i = 0; i < 5; i++) block(M.rubber, -W / 2 + (.026 + i * .021) * sx, H - .0156, .0182, .005, .018, .0014);

  for (const x of lx) for (const sign of [-1, 1]) {
    const z = sign * lz;
    cy(M.frame, x, (.116 + H - .017) / 2, z, .011, H - .017 - .116, 'y', 8, false);
    // Individual rubber tyre, swivel spindle, fork, hub and front-wheel brake.
    cy(M.rubber, x, .043, z, .043, .035, 'x', 12);
    cy(M.frame, x, .043, z, .023, .037, 'x', 10);
    cy(M.steel, x + .019, .043, z, .009, .003, 'x', 8);
    for (const side of [-1, 1]) block(M.frame, x + side * .024, .071, z, .009, .058, .019);
    block(M.frame, x, .105, z, .06, .012, .048);
    cy(M.steel, x, .121, z, .016, .02, 'y', 8);
    if (sign === 1) {
      rb(M.frame, x, .083, z + .027, .045, .009, .028, .003);
      for (let i = 0; i < 3; i++) block(M.rubber, x, .088, z + .02 + i * .007, .031, .002, .002);
    }
  }
  for (const sign of [-1, 1]) rb(M.frame, cx, .13, sign * lz, .83 * sx, .024, .022, .006);
  for (const x of lx) rb(M.frame, x, .13, 0, .022, .024, 2 * lz, .006);

  for (let i = 0; i < look.count; i++) {
    const top = shelfTop(i);
    roundedBox(M.ivory, cx, top - .0175, 0, sw, .035, D, .008, { seg: 1, res: .25, uv: .45 });
    for (const sign of [-1, 1]) {
      const z = sign * (D / 2 - .015 * sz);
      rail(M.accent, cx, top + .0225, z, sw, .045, .025 * sz, .005);
      for (const side of [-1, 1]) {
        const x = cx + side * (sw / 2 - .025 * sx);
        block(M.frame, x, top + .0225, z + sign * .013 * sz, .022 * sx, .029, .003);
        screw(x, top + .0225, z + sign * .0147 * sz, sign === 1 ? '+z' : '-z', .012);
      }
    }
    if (i === 0 || i === look.count - 1) for (const x of lx) for (const sign of [-1, 1]) block(M.frame, x, top - .04, sign * lz, .03, .012, .028);
    if (i === look.count - 1) stamp('cart', cx, top + .0225, D / 2 - .0019, .138, .0345);
    else stamp(['one', 'two', 'three', 'four'][i], cx - sw / 2 + .092, top + .0225, D / 2 - .0019, .028, .028);
  }

  plateStack(cx + .19 * sx, shelfTop(0), -.015, look.count === 2 ? 4 : 3);
  towel(cx - .19 * sx, shelfTop(0), .01);
  if (look.count > 2) smallBin(cx + .18 * sx, shelfTop(1), -.015);
  if (look.count === 4) towel(cx - .14 * sx, shelfTop(2), -.02, .25, .20);

  // Shallow top tray and two clearly separate utensils stay below the original rim.
  const top = shelfTop(look.count - 1), tx = cx + .17 * sx, tz = -.025;
  rb(M.ivory, tx, top + .005, tz, .29, .010, .23, .005);
  for (const s of [-1, 1]) {
    block(M.frame, tx, top + .013, tz + s * .11, .28, .014, .009);
    block(M.frame, tx + s * .14, top + .013, tz, .009, .014, .23);
  }
  rb(M.steel, tx - .027, top + .014, tz, .014, .006, .13, .003);
  cy(M.steel, tx - .027, top + .014, tz - .075, .023, .005, 'y', 10);
  rb(M.frame, tx + .055, top + .014, tz + .008, .011, .006, .15, .003);
  for (const s of [-1, 1]) block(M.steel, tx + .055 + s * .012, top + .014, tz - .078, .008, .005, .036);
  stamp('clean', cx - .22 * sx, top + .0006, -.12, .15, .0375, 'up');
  towel(cx - .22 * sx, top, .065, .20, .14);
  const wear = stamp('grainWear', cx + sw * .31, shelfTop(0) + .0225, D / 2 - .0018, .08, .023);
  wear.material = M.panel;
}

function cabinet(row, look) {
  const { w: W, d: D, h: H } = row, sx = W / 1.58, sz = D / .698;
  const bodyW = 1.5 * sx, zc = -.019 * sz, doorZ = .293 * sz, front = .3105 * sz;
  // Original full-height oak gables, oak rear panel, ivory shelf bands and overhang.
  for (const sign of [-1, 1]) rb(M.wood, sign * (bodyW / 2 - .0225 * sx), .38, zc, .045 * sx, .76, .6 * sz, .004);
  rb(M.wood, 0, .38, -.2965 * sz, bodyW, .76, .045 * sz, .004);
  for (const y of [.0225, .38, .7375]) rb(M.ivory, 0, y, zc, bodyW, .045, .6 * sz, .005);
  const step = bodyW / look.count;
  for (let i = 1; i < look.count; i++) rb(M.wood, -bodyW / 2 + i * step, .38, zc, .035 * sx, .76, .6 * sz, .004);
  roundedBox(M.ivory, 0, H - .03, zc, W, .06, .66 * sz, .014, { seg: 2, res: 5, uv: .6 });
  // Fine underside edge: the original countertop remains entirely ivory.
  block(M.ivory, 0, H - .057, .3108 * sz, W - .025, .006, .001 * sz);

  for (let i = 0; i < look.count; i++) {
    const left = -bodyW / 2 + i * step, x = left + step / 2, dw = step - .025 * sx;
    rb(M.accent, x, .38, doorZ, dw, .735, .035 * sz, .007);
    // Same-colour inset finish retains the coloured front on every variant.
    const panel = stamp('panel', x, .38, front + .00015, dw - .024, .704);
    panel.material = M.panel;
    // Handle locations match the original right side of every leaf.
    const hx = left + step * (.578 / .75), hz = D / 2 - .008;
    for (const y of [.309, .451]) {
      rb(M.frame, hx, y, front + .0017, .024, .029, .003, .003);
      cy(M.frame, hx, y, (front + hz) / 2, .007, hz - front, 'z', 8);
      screw(hx, y, front + .0034, '+z', .010);
    }
    cy(M.frame, hx, .38, hz, .008, .164, 'y', 12);
    // Two small hinges with slotted fasteners per original hinge reference.
    for (const y of [.145, .615]) {
      block(M.frame, left + .024 * sx, y, front + .001, .024, .036, .004);
      cy(M.frame, left + .014 * sx, y, front + .004, .004, .04, 'y', 6);
      screw(left + .027 * sx, y, front + .0034, '+z', .010);
    }
    stamp(i % 2 ? 'tools' : 'dishes', x - dw * .12, .672, front + .0005, Math.min(.14, dw * .49), .035);
    stamp(['one', 'two', 'three', 'four'][i], x - dw * .30, .672, front + .0007, .028, .028);
  }

  // Back breathing slots, fastening heads and a kitchen maker tag.
  const back = -.319 * sz;
  for (let i = 0; i < 7; i++) rb(M.dark, (i - 3) * .042, .659, back - .0005, .026, .005, .0015, .0007);
  stamp('maker', 0, .153, back - .0007, .15, .0375, '-z');
  for (const sign of [-1, 1]) for (const y of [.102, .57]) screw(sign * (bodyW / 2 - .055), y, back - .0008, '-z', .011);
  // A small dish towel hangs within the worktop overhang on the right oak gable.
  const rx = bodyW / 2 + .009;
  rb(M.frame, rx, .642, .055, .013, .013, .21, .004);
  rb(M.cloth, rx + .005, .537, .057, .012, .213, .16, .005);
  stamp('hem', rx + .0113, .452, .057, .145, .020, '+x');
  for (const sign of [-1, 1]) cy(M.frame, rx - .006, .642, .055 + sign * .09, .009, .018, 'x', 8);
}

export default async function make(row) {
  const look = SOURCE[row.short];
  if (!look) throw new Error(`Unknown prp084 asset ${row.short}`);
  const textures = [
    await laminateTexture(),
    await metalTexture(PALETTE.white, { seed: 84, size: 128 }),
    await woodTexture('oak', { seed: 84, size: 256, marks: false }),
    await fabricTexture(PALETTE.cream, { seed: 84, size: 128 }),
    await atlas(),
  ];
  const means = await Promise.all(textures.slice(0, 4).map(textureMean));
  const tint = (source, texture) => [...source.map((v, i) => v / means[texture][i]), 1];
  const materials = [
    { name: 'Source ivory laminate', texture: 0, color: tint(look.ivory, 0) },
    { name: 'Source coloured doors and shelf lips', texture: 0, color: tint(look.accent, 0) },
    { name: 'Source blue grey hardware', texture: 1, color: tint(look.frame, 1) },
    { name: 'Source warm oak carcass', texture: 2, color: tint(look.wood ?? linear(WOODS.oak.base), 2) },
    { name: 'Source caster rubber', color: [...(look.rubber ?? linear(PALETTE.charcoal)), 1] },
    { name: 'Brushed fasteners and utensils', texture: 1, color: tint(linear(PALETTE.steel), 1) },
    { name: 'Cream woven dish towel', texture: 3, color: tint(look.ivory, 3) },
    { name: 'Shared kitchen label atlas', texture: 4 },
    { name: 'Ventilation recess', color: paletteColor(PALETTE.charcoal) },
    { name: 'Source door colour with fine inset seam', texture: 4, color: [...look.accent, 1] },
  ];
  if (look.type === 'cart') cart(row, look); else cabinet(row, look);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures, bake: { strength: .20, far: .13, rays: 32 } };
}
