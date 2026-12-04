// T08 gas and hydrogen station offices.  A keeps the low olive canopy and B
// its higher, expanded canopy; the compact flat-roofed office remains intact.
import { box, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const lin = (v) => {
  const n = v / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
};
const rgba = (c) => [...c.map(lin), 1];
let atlas;

async function bundleTextures() {
  if (atlas) return atlas;
  const names = [
    ['액화석유가스 충전소', '관리동 · LPG', '#556b37', '#ead79a'],
    ['액화석유가스 충전소', '관리동 · LPG', '#176e61', '#b8e4cf'],
    ['수소충전소', '관리동 · 수소 안전', '#236c88', '#b9e5ec'],
    ['수소충전소', '관리동 · 수소 안전', '#175779', '#d5e9a6'],
  ];
  const panels = names.map(([title, sub, fill, accent], i) => {
    const y = i * 128;
    return `<g transform="translate(0 ${y})"><rect x="5" y="5" width="502" height="118" rx="14" fill="${fill}" stroke="${accent}" stroke-width="5"/><circle cx="55" cy="64" r="33" fill="none" stroke="${accent}" stroke-width="6"/><path d="M38 76L54 42L72 76M45 66H66" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/><text x="302" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="34" fill="#fff8e7">${title}</text><text x="302" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${accent}">${sub}</text></g>`;
  }).join('');
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${panels}</svg>`, 512, 512);
  const labels = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f5efdc"/><rect x="3" y="3" width="122" height="122" rx="9" fill="#37654c"/><text x="64" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" fill="#fff8e7">영업중</text><rect x="131" y="3" width="122" height="122" rx="9" fill="#315b70"/><text x="192" y="77" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="34" fill="#fff8e7">12-3</text><rect x="3" y="131" width="122" height="122" rx="9" fill="#a04d37"/><text x="64" y="207" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fff8e7">가스안전</text><rect x="131" y="131" width="122" height="122" rx="9" fill="#27748b"/><text x="192" y="207" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fff8e7">수소안전</text></svg>', 256, 256);
  atlas = [sign, labels];
  return atlas;
}

function panel(mat, x, y, z, w, h, facing, atlasIndex, region) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = region;
  const divisor = atlasIndex === 0 ? 512 : 256;
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v + value * rh : u + value * rw) / divisor);
  return p;
}

function wall(axis, fixed, outward, lo, hi, bottom, top, holes, mat, thickness = 0.14) {
  const ys = [...new Set([bottom, top, ...holes.flatMap((h) => [
    Math.max(bottom, h.y0), Math.min(top, h.y1),
  ])])].sort((a, b) => a - b);
  for (let j = 1; j < ys.length; j++) {
    const y0 = ys[j - 1], y1 = ys[j];
    if (y1 - y0 < 0.001) continue;
    const cuts = holes.filter((h) => h.y0 < y1 && h.y1 > y0)
      .map((h) => ({ lo: Math.max(lo, h.lo), hi: Math.min(hi, h.hi) }))
      .filter((h) => h.hi > h.lo).sort((a, b) => a.lo - b.lo);
    let at = lo;
    for (const cut of [...cuts, { lo: hi, hi }]) {
      if (cut.lo > at + 0.001) {
        const center = (at + cut.lo) / 2, span = cut.lo - at;
        if (axis === 'z') box(mat, center, (y0 + y1) / 2, fixed - outward * thickness / 2,
          span, y1 - y0, thickness);
        else box(mat, fixed - outward * thickness / 2, (y0 + y1) / 2, center,
          thickness, y1 - y0, span);
      }
      at = Math.max(at, cut.hi);
    }
  }
}

function windowUnit(m, axis, plane, normal, center, y, w, h) {
  const side = axis === 'x', edge = 0.06, projection = normal * 0.085;
  const part = (mat, u, yy, offset, ww, hh, dd) => side
    ? box(mat, plane + offset, yy, center + u, dd, hh, ww)
    : box(mat, center + u, yy, plane + offset, ww, hh, dd);
  const glassOffset = normal * 0.045;
  part(m.glass, 0, y, glassOffset, w - 0.13, h - 0.13, 0.015);
  for (const s of [-1, 1]) {
    part(m.trim, s * (w / 2 - edge / 2), y, projection, edge, h + 0.10, 0.075);
    part(m.trim, 0, y + s * (h / 2 - edge / 2), projection, w, edge, 0.075);
  }
  // The slim glazing bars occupy their own plane, just ahead of the flat pane.
  part(m.trim, 0, y, normal * 0.135, 0.035, h - 0.04, 0.026);
  part(m.trim, 0, y - 0.04, normal * 0.135, w - 0.05, 0.035, 0.026);
  part(m.stone, 0, y - h / 2 - 0.055, normal * 0.105, w + 0.18, 0.065, 0.18);
  // Recessed interior display shelf, service panel, and warm ceiling glow.
  part(m.wood, 0, y - h / 2 + 0.17, -normal * 0.10, w - 0.18, 0.045, 0.23);
  part(m.inside, 0, y + 0.08, -normal * 0.125, w * 0.36, h * 0.34, 0.045);
  part(m.metal, 0, y + 0.08, -normal * 0.095, w * 0.27, h * 0.24, 0.025);
  part(m.light, 0, y + h / 2 - 0.13, -normal * 0.11, w * 0.42, 0.035, 0.045);
}

function meterPost(m, x, z, y, hydrogen) {
  box(m.stone, x, y / 2, z, 0.25, y, 0.23);
  box(m.trim, x, y + 0.025, z, 0.30, 0.05, 0.27);
  box(m.metal, x, y + 0.13, z + 0.119, 0.12, 0.10, 0.014);
  panel(m.labels, x, y * 0.70, z + 0.122, 0.19, 0.11, '+z', 1,
    hydrogen ? [128, 128, 128, 128] : [0, 128, 128, 128]);
  box(m.brass, x, y * 0.70 - 0.09, z + 0.125, 0.07, 0.018, 0.018);
}

function planter(m, x, z, size = 1) {
  const radius = 0.14 * size;
  cylinder(m.pot, x, 0.15 * size, z, radius, 0.30 * size, { seg: 8, res: 8 });
  cylinder(m.trim, x, 0.30 * size, z, radius * 1.09, 0.035 * size, { seg: 8, res: 8 });
  cylinder(m.soil, x, 0.32 * size, z, radius * 0.82, 0.012, { seg: 8, res: 8 });
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3), xx = x + Math.cos(a) * radius * 0.6;
    const zz = z + Math.sin(a) * radius * 0.6, yy = 0.43 * size + (i % 2) * 0.055;
    box(m.leaf, xx, yy, zz, 0.16 * size, 0.12 * size, 0.12 * size);
  }
  cylinder(m.flower, x, 0.53 * size, z, 0.045 * size, 0.035 * size, { seg: 6, res: 8 });
}

function bench(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.36, 0.19, z, 0.045, 0.38, 0.25);
    box(m.metal, x + s * 0.36, 0.48, z - 0.11, 0.04, 0.36, 0.04);
  }
  for (let i = -1; i <= 1; i++) box(m.wood, x, 0.39, z + i * 0.08, 0.94, 0.045, 0.065);
  for (const y of [0.56, 0.66]) box(m.wood, x, y, z - 0.11, 0.94, 0.07, 0.04);
}

function sideCondenser(m, g) {
  const xWall = g.bw / 2, x = xWall + 0.19, z = g.cz - 0.52, y = 1.32;
  // Two steel brackets touch the outside wall and support the condenser.
  for (const s of [-1, 1]) {
    box(m.metal, xWall + 0.065, y - 0.19, z + s * 0.20, 0.13, 0.045, 0.055);
    box(m.metal, xWall + 0.07, y - 0.06, z + s * 0.20, 0.12, 0.035, 0.035);
  }
  box(m.steel, x, y, z, 0.30, 0.40, 0.53);
  cylinder(m.metal, x + 0.157, y, z + 0.035, 0.135, 0.024,
    { axis: 'x', seg: 10, res: 8 });
  cylinder(m.steel, x + 0.173, y, z + 0.035, 0.09, 0.012,
    { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(m.metal, x + 0.175, y + i * 0.045, z + 0.035,
    0.012, 0.012, 0.22);
}

function services(m, g, hydrogen) {
  const back = -g.d / 2;
  for (const s of [-1, 1]) {
    const x = s * (g.bw / 2 - 0.13), z = back + 0.045, top = 2.59;
    cylinder(m.metal, x, top / 2, z, 0.026, top, { seg: 8, res: 8 });
    for (const y of [0.42, 1.36, 2.42]) box(m.steel, x, y, z + 0.03, 0.075, 0.03, 0.065);
    box(m.metal, x, 0.10, z + 0.06, 0.065, 0.07, 0.11);
  }
  // A back-wall control cabinet stays within the original footprint.
  const bx = g.bw * 0.20, by = 1.12, bz = back + 0.14;
  box(m.steel, bx, by, bz, 0.66, 0.72, 0.14);
  box(hydrogen ? m.h2 : m.gas, bx, by + 0.12, bz + 0.074, 0.38, 0.25, 0.018);
  box(m.metal, bx, by - 0.17, bz + 0.078, 0.44, 0.04, 0.014);
  for (let i = 0; i < 3; i++) cylinder(m.brass, bx - 0.13 + i * 0.13, by - 0.27, bz + 0.08,
    0.025, 0.025, { axis: 'z', seg: 8, res: 8 });

  // A low rooftop tank/vent preserves the horizontal service silhouette.
  const tx = -0.62, tz = g.cz - 0.82, y = g.H > 3 ? 2.93 : 2.78;
  if (hydrogen) {
    const tankHeight = g.H > 3 ? 0.18 : 0.12;
    const tubeLength = g.H > 3 ? 0.27 : 0.07;
    box(m.steel, tx, y, tz, 0.60, tankHeight, 0.43);
    for (let i = -1; i <= 1; i++) {
      const tubeY = y + (g.H > 3 ? 0.15 : 0.08);
      cylinder(m.h2, tx + i * 0.17, tubeY, tz, 0.043, tubeLength,
        { seg: 8, res: 8 });
      cylinder(m.metal, tx + i * 0.17, tubeY + tubeLength / 2 + (g.H > 3 ? 0.013 : 0.006), tz, 0.052, g.H > 3 ? 0.025 : 0.012,
        { seg: 8, res: 8 });
    }
  } else {
    cylinder(m.gas, tx, y, tz, g.H > 3 ? 0.19 : 0.11, g.H > 3 ? 0.28 : 0.12,
      { seg: 10, res: 8 });
    for (const yy of [y - (g.H > 3 ? 0.11 : 0.045), y + (g.H > 3 ? 0.11 : 0.045)])
      cylinder(m.brass, tx, yy, tz, g.H > 3 ? 0.198 : 0.116, 0.025,
        { seg: 10, res: 8, caps: false });
    cylinder(m.metal, tx, y + (g.H > 3 ? 0.16 : 0.075), tz, 0.21, 0.025,
      { seg: 10, res: 8 });
  }
  // Low, wide service box on the roof, never a tall stack.
  const ventY = g.H > 3 ? 2.92 : 2.825;
  box(m.steel, 0.60, ventY, g.cz - 0.72, 0.67, 0.13, 0.43);
  box(m.metal, 0.60, ventY + 0.075, g.cz - 0.72, 0.71, 0.025, 0.47);
  for (let i = -2; i <= 2; i++) box(m.metal, 0.60 + i * 0.11, ventY + 0.092, g.cz - 0.72,
    0.018, 0.012, 0.36);
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || '') || row.name.includes('B ·');
  const hydrogen = row.name.includes('수소');
  const W = row.w, D = row.d, H = row.h, bodyW = W * 0.75 - 0.625, bodyD = D - 1.30;
  const g = { w: W, d: D, h: H, bw: bodyW, bd: bodyD, cz: -0.65,
    front: D / 2 - 1.30, back: -D / 2, H, B };
  const materials = [], m = {};
  const add = (key, name, color, extra = {}) => {
    m[key] = materials.length;
    const value = Array.isArray(color) && color.length === 4 ? color : rgba(color);
    materials.push({ name, color: value, ...extra });
  };

  add('wall', 'Warm ochre office render', B ? [232, 197, 143] : [220, 195, 151]);
  add('trim', 'Cream stone window and door frames', [239, 226, 195]);
  add('stone', 'Warm limestone foundation and sills', [205, 184, 145]);
  add('roof', 'Original charcoal blue-grey flat roof', [0.19, 0.24, 0.26, 1]);
  add('canopy', B ? 'Expanded deep jade canopy' : 'Original olive green canopy',
    B ? [40, 130, 108] : [151, 167, 116]);
  add('wood', 'Oiled oak entry and street furniture', [151, 101, 56]);
  add('glass', 'Clean flat original jade glazing', [0.3467, 0.6240, 0.5583, 1]);
  add('door', 'Saturated gas and hydrogen entry doors',
    hydrogen ? (B ? [20, 70, 93] : [21, 87, 108]) : (B ? [21, 70, 70] : [25, 78, 60]));
  add('metal', 'Matte charcoal brackets, gutters and grilles', [88, 96, 95]);
  add('steel', 'Cool grey control cabinets', [147, 158, 158]);
  add('brass', 'Warm brass door and service fittings', [191, 144, 55]);
  add('inside', 'Warm lit interior equipment', [240, 207, 125]);
  add('gas', 'LPG amber service fittings', [190, 101, 30]);
  add('h2', 'Hydrogen blue-green service fittings', [37, 145, 161]);
  add('pot', 'Terracotta flower pots', [177, 89, 58]);
  add('soil', 'Dark garden soil', [83, 61, 43]);
  add('leaf', 'Neighbourhood garden foliage', B ? [73, 139, 88] : [103, 149, 72]);
  add('flower', 'Warm yellow flower centres', [237, 193, 82]);
  add('signEdge', 'Dark enamel Korean sign casing', hydrogen ? [27, 79, 94] : [58, 73, 46]);
  add('sign', 'Korean station office sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Korean safety and neighbourhood plate atlas', [1, 1, 1, 1], { texture: 1 });

  const halfW = bodyW / 2, halfD = bodyD / 2;
  const f = g.front, b = g.back, doorHole = { lo: -0.54, hi: 0.54, y0: 0.18, y1: 1.98 };
  const frontWindows = [-1, 1].map((s) => ({ x: s * bodyW * 0.30, y: 1.44, w: 1.04, h: 1.12 }));
  const frontHoles = [doorHole, ...frontWindows.map((v) => ({ lo: v.x - v.w / 2, hi: v.x + v.w / 2,
    y0: v.y - v.h / 2, y1: v.y + v.h / 2 }))];
  const sideWindow = { c: g.cz + 0.54, y: 1.40, w: 0.82, h: 0.84 };

  // Four real walls around openings, a thin roof deck, and perimeter footing courses.
  wall('z', f, 1, -halfW, halfW, 0.18, 2.76, frontHoles, m.wall);
  wall('z', b, -1, -halfW, halfW, 0.18, 2.76, [], m.wall);
  wall('x', halfW, 1, b, f, 0.18, 2.76, [{ lo: sideWindow.c - sideWindow.w / 2,
    hi: sideWindow.c + sideWindow.w / 2, y0: sideWindow.y - sideWindow.h / 2,
    y1: sideWindow.y + sideWindow.h / 2 }], m.wall);
  wall('x', -halfW, -1, b, f, 0.18, 2.76, [], m.wall);
  box(m.roof, 0, 2.70, g.cz, bodyW - 0.10, 0.12, bodyD - 0.10);
  for (const z of [f - 0.04, b + 0.06]) box(m.stone, 0, 0.09, z, bodyW + 0.02, 0.18, 0.12);
  for (const x of [-halfW + 0.04, halfW - 0.04]) box(m.stone, x, 0.09, g.cz, 0.12, 0.18, bodyD - 0.16);
  box(m.inside, 0, 0.205, g.cz, bodyW - 0.28, 0.035, bodyD - 0.28);

  for (const win of frontWindows) windowUnit(m, 'z', f, 1, win.x, win.y, win.w, win.h);
  windowUnit(m, 'x', halfW, 1, sideWindow.c, sideWindow.y, sideWindow.w, sideWindow.h);

  // Deep entry returns connect the original facade to the catalog approach point.
  const edgeZ = D / 2, doorFront = edgeZ, hallLength = doorFront - f;
  for (const s of [-1, 1]) box(m.wall, s * 0.56, 0.98, (f + doorFront) / 2,
    0.10, 1.60, hallLength);
  box(m.door, 0, 0.18 + 1.57 / 2, doorFront - 0.03, 0.82, 1.57, 0.06);
  for (const s of [-1, 1]) box(m.trim, s * 0.47, 0.99, doorFront - 0.055, 0.085, 1.70, 0.09);
  box(m.trim, 0, 1.88, doorFront - 0.055, 1.02, 0.09, 0.09);
  for (const yy of [0.57, 1.04, 1.50]) box(m.brass, -0.20, yy, doorFront - 0.012, 0.022, 0.025, 0.012);
  box(m.brass, 0.24, 0.96, doorFront - 0.019, 0.04, 0.16, 0.025);
  box(m.stone, 0, 0.06, edgeZ - 0.14, 1.02, 0.12, 0.28);
  box(m.wood, 0, 0.143, edgeZ - 0.16, 0.88, 0.035, 0.22);
  box(m.metal, 0.67, 1.94, doorFront - 0.15, 0.13, 0.20, 0.14);
  box(m.inside, 0.67, 1.94, doorFront - 0.07, 0.09, 0.12, 0.025);
  box(m.signEdge, 0.70, 1.63, doorFront - 0.14, 0.32, 0.26, 0.07);
  panel(m.labels, 0.70, 1.63, doorFront - 0.098, 0.28, 0.21, '+z', 1, [128, 0, 128, 128]);

  // Standing nameboard sits on the front render above the glazing, clear of the canopy.
  const signY = B ? 2.36 : 2.56, signH = B ? 0.49 : 0.40;
  const signW = Math.min(3.10, bodyW - 0.40), signZ = B ? f + 0.112 : edgeZ - 0.006;
  const signBackZ = B ? f + 0.045 : edgeZ - 0.057;
  box(m.signEdge, 0, signY, signBackZ, signW + 0.10, signH, 0.085);
  const rowIndex = (hydrogen ? 2 : 0) + (B ? 1 : 0);
  panel(m.sign, 0, signY, signZ, signW, B ? 0.42 : 0.35, '+z', 0, [0, rowIndex * 128, 512, 128]);
  for (const win of frontWindows) {
    const yy = win.y - win.h / 2 - 0.14;
    for (const s of [-1, 1]) box(m.metal, win.x + s * win.w * 0.30, yy - 0.035, f + 0.13,
      0.035, 0.06, 0.12);
    box(m.pot, win.x, yy + 0.015, f + 0.17, win.w * 0.74, 0.13, 0.20);
    box(m.soil, win.x, yy + 0.087, f + 0.17, win.w * 0.68, 0.012, 0.15);
    for (let i = -1; i <= 1; i++) box(m.leaf, win.x + i * 0.25, yy + 0.16, f + 0.17,
      0.10, 0.12 + (i === 0 ? 0.04 : 0), 0.09);
  }

  // Original wide open-front canopy, its two full-height timber posts, and slim fascia.
  const canopyDepth = 1.40, canopyY = H - 0.08, canopyZ = D / 2 - canopyDepth / 2;
  box(m.canopy, 0, canopyY, canopyZ, W, 0.16, canopyDepth);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.10), z = D / 2 - 0.12;
    box(m.wood, x, (H - 0.16) / 2, z, 0.10, H - 0.16, 0.10);
    box(m.stone, x, 0.055, z, 0.20, 0.11, 0.19);
  }
  box(m.canopy, 0, canopyY - 0.105, D / 2 - 0.025, W - 0.08, 0.055, 0.045);

  // The original front service bollards, beside a tidy lamp-lit entry.
  for (const s of [-1, 1]) meterPost(m, s * (bodyW * 0.405), f + 0.27, 0.86, hydrogen);
  services(m, g, hydrogen);
  sideCondenser(m, g);

  // A bench, planted pots and recycling pair fit beneath the inherited canopy.
  bench(m, -W / 2 + 0.63, g.cz - 0.22);
  planter(m, -W / 2 + 0.63, f + 0.72, 0.94);
  planter(m, W / 2 - 0.48, g.cz - 1.06, 0.80);
  for (let i = 0; i < 2; i++) {
    const x = W / 2 - 0.58 - i * 0.28, z = f + 0.96;
    box(i ? m.leaf : m.door, x, 0.27, z, 0.23, 0.48, 0.22);
    box(m.metal, x, 0.52, z, 0.25, 0.045, 0.24);
    box(m.trim, x, 0.34, z + 0.114, 0.12, 0.045, 0.012);
  }

  const textures = await bundleTextures();
  return { materials, textures, bake: { strength: 0.15 } };
}
