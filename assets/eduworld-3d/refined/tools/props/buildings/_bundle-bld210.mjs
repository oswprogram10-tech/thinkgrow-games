// T08 LPG / hydrogen offices, both A and B. Dimensions were measured from the
// originals: the 2.70 m sage canopy, 0.10 m posts, cream parapet, recessed entry,
// and two mint-faced porch kiosks are shared landmarks, including on variant B.
import { allParts, box, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing, PALETTE, WOODS } from '../../style.mjs';

const lin = (v) => {
  const n = v / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
};
const rgba = (c) => [...c.map(lin), 1];
let atlas;

async function bundleTextures() {
  if (atlas) return atlas;
  const names = [
    ['액화석유가스 충전소', '관리동 · LPG 안전', '#466537', '#efd599'],
    ['액화석유가스 충전소', '관리동 · LPG 안내', '#225a45', '#b8e4cf'],
    ['수소충전소', '관리동 · 수소 안전', '#236651', '#b9e5ec'],
    ['수소충전소', '관리동 · 수소 안내', '#174d3e', '#e8d9a6'],
  ];
  const panels = names.map(([title, sub, fill, accent], i) => {
    const y = i * 128;
    return `<g transform="translate(0 ${y})"><rect x="5" y="5" width="502" height="118" rx="14" fill="${fill}" stroke="${accent}" stroke-width="5"/><circle cx="55" cy="64" r="33" fill="none" stroke="${accent}" stroke-width="6"/><path d="M38 76L54 42L72 76M45 66H66" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/><text x="302" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="42" fill="#fff8e7">${title}</text><text x="302" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${accent}">${sub}</text></g>`;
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
  const side = axis === 'x', edge = 0.065, projection = normal * 0.0825;
  const part = (mat, u, yy, offset, ww, hh, dd) => side
    ? box(mat, plane + offset, yy, center + u, dd, hh, ww)
    : box(mat, center + u, yy, plane + offset, ww, hh, dd);
  // Clean original opaque jade panes; no reflection stripes or noisy texture.
  part(m.glass, 0, y, normal * 0.096, w - 0.13, h - 0.13, 0.018);
  for (const s of [-1, 1]) {
    // Rear returns join the projecting original frame to the masonry opening.
    part(m.trim, s * (w / 2 - edge / 2), y, normal * 0.0025, edge, h, 0.09);
    part(m.trim, 0, y + s * (h / 2 - edge / 2), normal * 0.0025,
      w - 2 * edge, edge, 0.09);
    part(m.trim, s * (w / 2 - edge / 2), y, projection, edge, h, 0.075);
    part(m.trim, 0, y + s * (h / 2 - edge / 2), projection, w - 2 * edge, edge, 0.075);
  }
  // Original 35 mm glazing bars sit 9 mm clear of the pane's front surface.
  part(m.trim, 0, y, normal * 0.126, 0.035, h - 0.13, 0.024);
  part(m.trim, 0, y - 0.0475, normal * 0.126, w - 0.13, 0.035, 0.024);
  part(m.trim, 0, y - h / 2 - 0.005, normal * 0.085, w + 0.09, 0.07, 0.24);
  // Office equipment is physically behind the original opaque glass.
  const shelfY = y - h / 2 + 0.15;
  part(m.furniture, 0, shelfY, -normal * 0.14, w - 0.16, 0.035, 0.30);
  part(m.metal, 0, shelfY + 0.065, -normal * 0.13, 0.035, 0.10, 0.035);
  part(m.inside, 0, shelfY + 0.17, -normal * 0.13, w * 0.38, 0.20, 0.035);
  part(m.metal, 0, shelfY + 0.17, -normal * 0.105, w * 0.31, 0.14, 0.012);
  for (let i = 0; i < 2; i++) part(i ? m.h2 : m.gas, -w * 0.27 + i * 0.07,
    shelfY + 0.10, -normal * 0.13, 0.05, 0.16, 0.12);
}

function meterPost(m, x, z, hydrogen) {
  // White 0.35 x 0.95 x 0.30 m kiosk, standing ON the 10 cm porch.
  roundedBox(m.trim, x, 0.575, z, 0.35, 0.95, 0.30, 0.012, { seg: 1, res: 2 });
  box(m.trim, x, 1.055, z, 0.37, 0.025, 0.32);
  box(m.glass, x, 0.77, z + 0.159, 0.25, 0.22, 0.018);
  box(m.metal, x, 0.58, z + 0.159, 0.13, 0.017, 0.018);
  panel(m.labels, x, 0.41, z + 0.162, 0.24, 0.12, '+z', 1,
     hydrogen ? [128, 128, 128, 128] : [0, 128, 128, 128]);
}

function planter(m, x, z, base = 0, size = 1) {
  const radius = 0.14 * size;
  cylinder(m.pot, x, base + 0.13 * size, z, radius, 0.26 * size, { seg: 8, res: 8 });
  cylinder(m.trim, x, base + 0.26 * size, z, radius * 1.09, 0.035 * size, { seg: 8, res: 8 });
  cylinder(m.soil, x, base + 0.27 * size, z, radius * 0.82, 0.012, { seg: 8, res: 8 });
  cylinder(m.leaf, x, base + 0.405 * size, z, 0.014 * size, 0.28 * size, { seg: 6, res: 8 });
  for (let i = 0; i < 3; i++) {
    const s = i % 2 ? -1 : 1;
    box(m.leaf, x + s * 0.045 * size, base + (0.34 + i * 0.05) * size,
      z, 0.12 * size, 0.08 * size, 0.10 * size);
  }
  cylinder(m.flower, x, base + 0.54 * size, z, 0.045 * size, 0.035 * size, { seg: 6, res: 8 });
}

function bench(m, x, back) {
  const z = back - 0.13;
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.36, 0.19, z, 0.045, 0.38, 0.22);
    box(m.metal, x + s * 0.36, 0.48, back - 0.035, 0.04, 0.36, 0.07);
    box(m.metal, x + s * 0.36, 0.46, back - 0.20, 0.035, 0.12, 0.035);
    box(m.furniture, x + s * 0.36, 0.535, back - 0.12, 0.055, 0.03, 0.20);
  }
  for (let i = -1; i <= 1; i++) box(m.furniture, x, 0.39, z + i * 0.075, 0.94, 0.045, 0.065);
  for (const y of [0.56, 0.66]) box(m.furniture, x, y, back - 0.0275, 0.94, 0.07, 0.055);
}

function sideCondenser(m, g) {
  const xWall = g.bw / 2, x = xWall + 0.15, z = g.cz - 0.44, y = 1.32;
  // Two steel brackets touch the outside wall and support the condenser.
  for (const s of [-1, 1]) {
    box(m.metal, xWall + 0.17, y - 0.22, z + s * 0.20, 0.34, 0.045, 0.055);
    box(m.metal, xWall + 0.022, y - 0.10, z + s * 0.20, 0.044, 0.24, 0.055);
  }
  box(m.steel, x, y, z, 0.30, 0.40, 0.53);
  cylinder(m.metal, x + 0.157, y, z + 0.035, 0.135, 0.024,
    { axis: 'x', seg: 10, res: 8 });
  cylinder(m.steel, x + 0.173, y, z + 0.035, 0.09, 0.012,
    { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(m.metal, x + 0.175, y + i * 0.045, z + 0.035,
    0.012, 0.012, 0.22);
  box(m.trim, xWall + 0.022, 0.68, z + 0.31, 0.044, 1.04, 0.035);
  box(m.trim, xWall + 0.09, 1.18, z + 0.31, 0.18, 0.035, 0.035);
}

function services(m, g, hydrogen) {
  const back = g.back;
  for (const s of [-1, 1]) {
    const x = s * (g.bw / 2 - 0.13), z = back - 0.03, top = 2.65;
    cylinder(m.metal, x, top / 2, z, 0.026, top, { seg: 8, res: 8 });
    for (const y of [0.42, 1.36, 2.42]) box(m.steel, x, y, back - 0.015, 0.075, 0.03, 0.03);
    box(m.metal, x, 0.045, back - 0.03, 0.065, 0.07, 0.04);
  }
  // Mounted against the actual back wall, facing out rather than into masonry.
  const bx = g.bw * 0.24, by = 1.12, bz = back - 0.07;
  box(m.steel, bx, by, bz, 0.66, 0.72, 0.14);
  box(hydrogen ? m.h2 : m.gas, bx, by + 0.12, bz - 0.079, 0.38, 0.25, 0.018);
  panel(m.labels, bx, by + 0.12, bz - 0.095, 0.35, 0.19, '-z', 1,
    hydrogen ? [128, 128, 128, 128] : [0, 128, 128, 128]);
  box(m.metal, bx, by - 0.17, bz - 0.079, 0.44, 0.04, 0.014);
  for (let i = 0; i < 3; i++) cylinder(m.brass, bx - 0.13 + i * 0.13, by - 0.27, bz - 0.08,
     0.025, 0.025, { axis: 'z', seg: 8, res: 8 });

  // All rooftop equipment sits directly on the slate deck, never floating.
  const tx = -0.57, tz = g.cz - 0.65, deckY = 2.61;
  if (hydrogen) {
    const tankHeight = g.B ? 0.19 : 0.12, tubeLength = 0.07;
    box(m.steel, tx, deckY + tankHeight / 2, tz, g.B ? 0.72 : 0.60, tankHeight, 0.43);
    for (let i = -1; i <= 1; i++) {
      const tubeY = deckY + tankHeight + tubeLength / 2;
      cylinder(m.h2, tx + i * 0.17, tubeY, tz, 0.043, tubeLength,
         { seg: 8, res: 8 });
      cylinder(m.metal, tx + i * 0.17, tubeY + tubeLength / 2 + 0.009, tz, 0.052, 0.018,
         { seg: 8, res: 8 });
    }
  } else {
    const height = g.B ? 0.23 : 0.16, radius = g.B ? 0.22 : 0.17, y = deckY + height / 2;
    cylinder(m.gas, tx, y, tz, radius, height,
       { seg: 10, res: 8 });
    for (const yy of [y - height * 0.33, y + height * 0.33])
      cylinder(m.brass, tx, yy, tz, radius + 0.008, 0.018,
         { seg: 10, res: 8 });
    cylinder(m.metal, tx, deckY + height + 0.014, tz, radius + 0.025, 0.028,
       { seg: 10, res: 8 });
  }
  // Low, wide service box on the roof, never a tall stack.
  const width = g.B ? 0.82 : 0.67, ventHeight = g.B ? 0.18 : 0.13;
  box(m.steel, 0.60, deckY + ventHeight / 2, g.cz - 0.62, width, ventHeight, 0.43);
  box(m.metal, 0.60, deckY + ventHeight + 0.0125, g.cz - 0.62, width + 0.04, 0.025, 0.47);
  for (let i = -2; i <= 2; i++) box(m.metal, 0.60 + i * 0.11,
    deckY + ventHeight + 0.031, g.cz - 0.62, 0.018, 0.012, 0.36);
}

function checkEnvelope(row) {
  const bounds = allParts().filter((p) => !p.decal).map((p) => p.box);
  const min = [0, 1, 2].map((k) => Math.min(...bounds.map((b) => b.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...bounds.map((b) => b.max[k])));
  const expectedMin = [-row.w / 2, 0, -row.d / 2];
  const expectedMax = [row.w / 2, row.h, row.d / 2];
  if ([0, 1, 2].some((k) => Math.abs(min[k] - expectedMin[k]) > 1e-6
    || Math.abs(max[k] - expectedMax[k]) > 1e-6)) {
    throw new Error(`T08 envelope mismatch: ${JSON.stringify({ min, max })}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`T08 point budget exceeded: ${points}`);
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || '') || row.name.includes('B ·');
  const hydrogen = row.name.includes('수소');
  const W = row.w, D = row.d, H = row.h, bodyW = W * 0.75 - 1.125, bodyD = D - 2.75;
  // These catalog entrances are approach markers 15 cm beyond the canopy, not
  // door leaves at the footprint boundary. Preserve the source's recessed door
  // on that axis; extending it to the marker creates the rejected vestibule.
  const entrance = row.entrance || { x: 0, z: D / 2 + 0.15, nx: 0, nz: 1 };
  if (Math.abs(entrance.x) > 1e-6 || Math.abs(entrance.nx) > 1e-6 || entrance.nz !== 1
    || Math.abs(entrance.z - D / 2 - 0.15) > 1e-6) throw new Error('Unexpected T08 entrance');
  const g = { w: W, d: D, bw: bodyW, bd: bodyD, cz: -1.125,
    front: entrance.z - 2.65, back: -D / 2 + 0.25, H, B };
  const materials = [], m = {};
  const add = (key, name, color, extra = {}) => {
    m[key] = materials.length;
    const value = Array.isArray(color) && color.length === 4 ? color : rgba(color);
    materials.push({ name, color: value, ...extra });
  };

  add('wall', 'Clear warm cream office render', B ? [247, 232, 197] : [246, 234, 204]);
  add('trim', 'Cream stone window frames and porch kiosks', [250, 241, 218]);
  add('stone', 'Warm stone foundation and entry steps', PALETTE.sand);
  add('roof', 'Original dark slate flat roof', [0.12214, 0.17789, 0.20156, 1]);
  add('canopy', 'Original sage green canopy on A and B', [150, 172, 110]);
  add('wood', 'Original golden timber canopy posts', [0.61721, 0.40198, 0.16513, 1]);
  add('furniture', B ? 'Walnut bench and office shelves' : 'Oak bench and office shelves',
    WOODS[B ? 'walnut' : 'oak'].base);
  add('glass', 'Clean flat original jade glazing', [0.3467, 0.6240, 0.5583, 1]);
  add('door', 'Closed saturated dark green double doors', B ? [29, 79, 63] : [35, 94, 71]);
  add('metal', 'Matte charcoal brackets, gutters and grilles', [88, 96, 95]);
  add('steel', 'Cool grey control cabinets', [147, 158, 158]);
  add('brass', 'Warm brass door and service fittings', [191, 144, 55]);
  add('inside', 'Warm lit interior equipment and door lights', PALETTE.butter);
  add('gas', 'LPG amber service fittings', B ? [184, 91, 40] : [202, 151, 57]);
  add('h2', 'Hydrogen blue-green service fittings', B ? [34, 106, 128] : [55, 152, 166]);
  add('pot', B ? 'Teal flower pots' : 'Terracotta flower pots', B ? [62, 131, 117] : PALETTE.clay);
  add('soil', 'Dark garden soil', [83, 61, 43]);
  add('leaf', 'Neighbourhood garden foliage', B ? [73, 139, 88] : [103, 149, 72]);
  add('flower', 'Warm yellow flower centres', [237, 193, 82]);
  add('signEdge', 'Dark enamel Korean sign casing', hydrogen ? [27, 79, 94] : [58, 73, 46]);
  add('sign', 'Korean station office sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Korean safety and neighbourhood plate atlas', [1, 1, 1, 1], { texture: 1 });

  const halfW = bodyW / 2;
  const f = g.front, b = g.back, doorHole = { lo: -0.37, hi: 0.37, y0: 0.18, y1: 1.63 };
  const frontWindows = [-1, 1].map((s) => ({ x: s * bodyW * (22 / 75), y: 1.165, w: 0.88, h: 1.13 }));
  const frontHoles = [doorHole, ...frontWindows.map((v) => ({ lo: v.x - v.w / 2, hi: v.x + v.w / 2,
    y0: v.y - v.h / 2, y1: v.y + v.h / 2 }))];
  const sideWindow = { c: g.cz + 0.64, y: 1.44, w: 0.92, h: 0.82 };

  // The compact original office, rather than a box filling the whole canopy.
  wall('z', f, 1, -halfW, halfW, 0.18, 2.48, frontHoles, m.wall);
  wall('z', b, -1, -halfW, halfW, 0.18, 2.48, [], m.wall);
  wall('x', halfW, 1, b, f, 0.18, 2.48, [{ lo: sideWindow.c - sideWindow.w / 2,
    hi: sideWindow.c + sideWindow.w / 2, y0: sideWindow.y - sideWindow.h / 2,
    y1: sideWindow.y + sideWindow.h / 2 }], m.wall);
  wall('x', -halfW, -1, b, f, 0.18, 2.48, [], m.wall);
  box(m.stone, 0, 0.09, g.cz, bodyW + 0.15, 0.18, bodyD + 0.15);
  box(m.inside, 0, 0.195, g.cz, bodyW - 0.28, 0.03, bodyD - 0.28);
  box(m.roof, 0, 2.545, g.cz, bodyW + 0.40, 0.13, bodyD + 0.40);
  // Four CREAM raised parapet edges: 15 cm above the slate, 12 cm thick.
  const rw = bodyW + 0.50, rd = bodyD + 0.50;
  for (const s of [-1, 1]) {
    box(m.wall, s * (rw / 2 - 0.06), 2.62, g.cz, 0.12, 0.28, rd);
    box(m.wall, 0, 2.62, g.cz + s * (rd / 2 - 0.06), rw - 0.24, 0.28, 0.12);
  }
  // Only the inherited narrow front porch; no surrounding base or plaza.
  box(m.trim, 0, 0.05, f + 0.645, bodyW + 0.10, 0.10, 1.29);

  for (const win of frontWindows) windowUnit(m, 'z', f, 1, win.x, win.y, win.w, win.h);
  windowUnit(m, 'x', halfW, 1, sideWindow.c, sideWindow.y, sideWindow.w, sideWindow.h);

  // Closed double door in its wall, retaining the original 1.40 m leaf height.
  for (const s of [-1, 1]) {
    // Shut leaves sit in the wall opening, just proud of the facade rather than ahead of it.
    box(m.door, entrance.x + s * 0.183, 0.88, f - 0.007, 0.36, 1.40, 0.05);
    box(m.trim, entrance.x + s * 0.405, 0.94, f + 0.065, 0.07, 1.52, 0.13);
    box(m.brass, entrance.x + s * 0.215, 0.88, f + 0.10, 0.018, 1.20, 0.020);
    box(m.brass, entrance.x + s * 0.075, 0.90, f + 0.122, 0.025, 0.15, 0.04);
    for (const yy of [0.845, 0.955]) box(m.brass, entrance.x + s * 0.075,
      yy, f + 0.106, 0.025, 0.018, 0.032);
    box(m.metal, entrance.x + s * 0.183, 0.245, f + 0.096, 0.28, 0.08, 0.012);
  }
  // The original centre stile makes the two shut leaves legible at street scale.
  box(m.brass, entrance.x, 0.88, f + 0.10, 0.018, 1.20, 0.020);
  box(m.trim, entrance.x, 1.64, f + 0.065, 0.74, 0.12, 0.13);
  box(m.stone, entrance.x, 0.12, f + 0.30, 0.90, 0.04, 0.20);
  box(m.stone, entrance.x, 0.16, f + 0.13, 0.90, 0.04, 0.20);
  for (const s of [-1, 1]) {
    box(m.metal, entrance.x + s * 0.56, 1.83, f + 0.05, 0.10, 0.17, 0.10);
    box(m.inside, entrance.x + s * 0.56, 1.83, f + 0.108, 0.065, 0.115, 0.018);
  }
  // Keep the house number at the outer end of the fascia so the name board cannot cover it.
  const numberX = halfW - 0.18;
  box(m.signEdge, numberX, 1.90, f + 0.025, 0.31, 0.19, 0.05);
  panel(m.labels, numberX, 1.90, f + 0.058, 0.27, 0.145, '+z', 1, [128, 0, 128, 128]);
  box(m.signEdge, -0.18, 1.23, f + 0.1025, 0.24, 0.15, 0.025);
  panel(m.labels, -0.18, 1.23, f + 0.122, 0.22, 0.13, '+z', 1, [0, 0, 128, 128]);

  // A small green name band, fixed to the wall above the door, below the roof.
  const signY = 1.92, signH = 0.36, signW = 1.80;
  box(m.signEdge, 0, signY, f + 0.04, signW + 0.05, signH, 0.08);
  const rowIndex = (hydrogen ? 2 : 0) + (B ? 1 : 0);
  panel(m.sign, 0, signY, f + 0.087, signW, 0.32, '+z', 0, [0, rowIndex * 128, 512, 128]);
  for (const win of frontWindows) {
    for (const s of [-1, 1]) box(m.metal, win.x + s * 0.24, 0.39, f + 0.105,
      0.035, 0.12, 0.21);
    box(m.pot, win.x, 0.455, f + 0.17, 0.65, 0.12, 0.20);
    box(m.soil, win.x, 0.520, f + 0.17, 0.60, 0.01, 0.15);
    for (let i = -1; i <= 1; i++) {
      box(m.leaf, win.x + i * 0.22, 0.55, f + 0.17, 0.15, 0.09, 0.11);
      if (B || i === 0) box(m.flower, win.x + i * 0.22, 0.604, f + 0.17, 0.045, 0.03, 0.045);
    }
  }

  // Original wide open-front canopy, its two full-height timber posts, and slim fascia.
  const canopyDepth = 2.70, canopyY = H - 0.065, canopyZ = D / 2 - canopyDepth / 2;
  box(m.canopy, 0, canopyY, canopyZ, W, 0.13, canopyDepth);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.10), z = D / 2 - 0.10;
    box(m.wood, x, (H - 0.13) / 2, z, 0.10, H - 0.13, 0.10);
    box(m.stone, x, 0.025, z, 0.15, 0.05, 0.15);
    box(m.metal, s * bodyW * 0.30, H - 0.145, f + 1.02, 0.28, 0.03, 0.15);
    box(m.inside, s * bodyW * 0.30, H - 0.164, f + 1.02, 0.22, 0.008, 0.11);
  }
  // Readable from the street and the comparison camera, clear above the doors.
  // The board hangs on two short brackets from the original slab's front edge.
  const canopySignW = hydrogen ? 2.85 : 3.25;
  for (const s of [-1, 1]) box(m.metal, s * canopySignW * 0.35, H - 0.155,
    D / 2 - 0.06, 0.04, 0.09, 0.07);
  roundedBox(m.signEdge, 0, H - 0.35, D / 2 - 0.06, canopySignW + 0.05,
    0.36, 0.10, 0.014, { seg: 1, res: 4 });
  panel(m.sign, 0, H - 0.35, D / 2 - 0.004, canopySignW, 0.32,
    '+z', 0, [0, rowIndex * 128, 512, 128]);

  // The original front service bollards, beside a tidy lamp-lit entry.
  for (const s of [-1, 1]) meterPost(m, s * bodyW * (32 / 75), f + 1.05, hydrogen);
  services(m, g, hydrogen);
  sideCondenser(m, g);

  // Furniture is grounded next to a wall; the front approach stays uncluttered.
  bench(m, -0.62, b);
  planter(m, -halfW + 0.19, f + 0.25, 0.10, 0.80);
  if (B) planter(m, halfW - 0.19, f + 0.25, 0.10, 0.80);
  for (let i = 0; i < 2; i++) {
    const x = -halfW - 0.12, z = g.cz + 0.28 + i * 0.29;
    box(i ? m.leaf : m.door, x, 0.24, z, 0.24, 0.48, 0.23);
    box(m.metal, x, 0.50, z, 0.25, 0.04, 0.25);
    box(m.trim, x - 0.125, 0.31, z, 0.012, 0.045, 0.12);
  }

  const textures = await bundleTextures();
  checkEnvelope(row);
  return { materials, textures, bake: { strength: 0.15 } };
}
