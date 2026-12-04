// L04 print and textile museums: preserve the original museum masses, roofs,
// entrance canopies and the textile museum's round entrance drum.
import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { drawing, roofTexture } from '../../style.mjs';
import { ORIGINALS, readGlb, pieces, center, dimensions, bounds } from './_bundle-bld170-source.mjs';

const close = (a, b) => Math.abs(a - b) < 0.0002;
const tube = { seg: 8, res: 0.5 };

const schemes = {
  printA: { wall: [234, 218, 177], roof: [105, 126, 132], door: [37, 91, 79], sign: [31, 80, 73], trim: [247, 231, 190], base: [166, 132, 91], wood: [159, 108, 65], metal: [80, 99, 105], brass: [190, 137, 61], pot: [191, 111, 79], leaf: [97, 153, 91], flower: [242, 190, 110], water: [72, 116, 126] },
  printB: { wall: [235, 185, 155], roof: [88, 104, 137], door: [102, 45, 61], sign: [68, 52, 82], trim: [247, 225, 195], base: [157, 111, 83], wood: [135, 89, 68], metal: [83, 91, 105], brass: [198, 148, 67], pot: [186, 104, 86], leaf: [96, 147, 94], flower: [236, 197, 120], water: [67, 96, 135] },
  textileA: { wall: [160, 218, 190], roof: [91, 124, 114], door: [48, 76, 119], sign: [41, 75, 101], trim: [237, 235, 203], base: [151, 131, 96], wood: [139, 101, 69], metal: [77, 103, 103], brass: [189, 146, 71], pot: [193, 122, 82], leaf: [91, 148, 97], flower: [229, 175, 161], water: [67, 115, 105] },
  textileB: { wall: [178, 207, 232], roof: [80, 117, 139], door: [89, 43, 78], sign: [45, 76, 91], trim: [239, 228, 200], base: [147, 125, 102], wood: [138, 93, 74], metal: [72, 97, 108], brass: [195, 145, 73], pot: [173, 104, 108], leaf: [92, 148, 104], flower: [240, 192, 137], water: [57, 112, 123] },
};

const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];

async function sharedTextures(s) {
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#f5e8c9"/><rect x="8" y="8" width="496" height="112" rx="8" fill="none" stroke="#805c38" stroke-width="6"/>
    <path d="M24 27h22v74H24zM466 27h22v74h-22z" fill="#bd8848"/>
    <text x="256" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#294b4c">인쇄박물관</text>
    <text x="256" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#694f3e">활자와 종이의 기록</text>
    <rect y="128" width="512" height="128" fill="#e7f0e4"/><rect x="8" y="136" width="496" height="112" rx="8" fill="none" stroke="#53746c" stroke-width="6"/>
    <path d="M24 155h22v74H24zM466 155h22v74h-22z" fill="#bf8e69"/>
    <text x="256" y="195" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#294b4c">섬유박물관</text>
    <text x="256" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#684f44">실과 옷감의 이야기</text>
  </svg>`;
  const numbers = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    ${['12-6', '12-7', '12-8', '12-9'].map((n, i) => {
      const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
      return `<rect x="${x}" y="${y}" width="128" height="64" fill="${hex(s.trim)}"/><rect x="${x + 4}" y="${y + 4}" width="120" height="56" rx="5" fill="none" stroke="${hex(s.sign)}" stroke-width="4"/><text x="${x + 64}" y="${y + 44}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="31" fill="${hex(s.sign)}">${n}</text>`;
    }).join('')}
  </svg>`;
  return [
    await roofTexture(s.roof, { size: 128, rows: 8, seed: 170 }),
    await drawing(signs, 512, 256),
    await drawing(numbers, 256, 128),
  ];
}

function palette(s) {
  const materials = [], m = {};
  const add = (key, color, name = key) => { m[key] = materials.push({ name, color: linear(color) }) - 1; };
  add('wall', s.wall, 'warm coloured render');
  add('trim', s.trim, 'soft ivory architectural trim');
  add('base', s.base, 'ochre stone plinth');
  add('door', s.door, 'dark saturated entrance doors');
  add('sign', s.sign, 'museum sign enamel');
  add('wood', s.wood, 'painted timber');
  add('metal', s.metal, 'dark bronze steelwork');
  add('brass', s.brass, 'aged brass details');
  add('pot', s.pot, 'terracotta planters');
  add('leaf', s.leaf, 'garden foliage');
  add('flower', s.flower, 'flower accents');
  add('warm entrance lamps', [255, 218, 139]);
  add('window display goods', [197, 123, 76]);
  add('deep window display goods', [75, 111, 133]);
  add('water', s.water, 'water tank enamel');
  m.roof = materials.push({ name: 'slate roof tiles', texture: 0 }) - 1;
  m.glass = materials.push({ name: 'original clean jade glazing', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] }) - 1;
  m.nameSign = materials.push({ name: 'Korean museum lettering', texture: 1 }) - 1;
  m.numberSign = materials.push({ name: 'Korean building number plate', texture: 2 }) - 1;
  return { materials, m };
}

function loadOriginal(row, m) {
  const source = pieces(readGlb(`${ORIGINALS}/${row.short}.glb`));
  const model = { windows: [], roofParts: [], door: null, sign: null, round: null, body: null };
  for (const p of source) {
    const c = p.sourceColor, size = dimensions(p), at = center(p);
    // Replace the original tiny triangular pictogram; the entrance sign itself remains.
    if (p.material === 2 && p.positions.length === 9) continue;
    if (close(c[0], 0.86316)) {
      p.material = m.wall;
      if (size[0] > row.w * 0.74 && size[1] > 2.8 && size[2] > row.d * 0.55) model.body = p;
    } else if (close(c[0], 0.94731)) {
      p.material = m.trim;
      if (size[0] > row.w * 0.36 && size[0] < row.w * 0.55 && size[1] > 2.35 && size[2] > row.d * 0.40 && at[1] > 1.1) model.round = p;
    } else if (close(c[0], 0.57758)) p.material = m.base;
    else if (close(c[0], 0.13843)) {
      p.material = m.door;
      if (size[1] > 1.2 && at[1] < 2) model.door = p;
      else if (size[0] > 1.1 && at[1] > 2) model.sign = p;
    } else if (close(c[0], 0.61721)) p.material = m.brass;
    else if (close(c[0], 0.65837)) p.material = m.brass;
    else if (close(c[0], 0.12214) || close(c[0], 0.11786)) {
      p.material = m.roof;
      model.roofParts.push(p);
      for (let i = 0; i < p.positions.length; i += 3) {
        p.uvs[(i / 3) * 2] = p.positions[i] / 1.4;
        p.uvs[(i / 3) * 2 + 1] = p.positions[i + 2] / 1.4;
      }
    } else if (close(c[0], 0.3467)) {
      p.material = m.glass;
      model.windows.push(p);
    } else p.material = m.trim;
    p.box = bounds(p.positions);
    allParts().push(p);
  }
  if (!model.body || !model.door || !model.sign || model.roofParts.length === 0) throw Error(`Missing original architecture for ${row.short}`);
  return model;
}

function remapDecal(p, rect) {
  const [u0, v0, u1, v1] = rect;
  p.uvs = [u0, v0, u1, v0, u1, v1, u0, v1];
  return p;
}

function namePlaque(m, model, row) {
  const s = model.sign.box, width = Math.min(1.56, s.max[0] - s.min[0] - 0.12), height = Math.min(0.54, s.max[1] - s.min[1] - 0.12);
  const z = s.max[2] + 0.004, y = (s.min[1] + s.max[1]) / 2;
  const p = decal(m.nameSign, 0, y, z, width, height, '+z');
  return remapDecal(p, row.short.includes('l04-06') ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5]);
}

function frontLamp(m, x, y, z) {
  // The local +z face is the wall; every layer is stepped away from it to avoid coplanar streaks.
  box(m.metal, x, y, z + 0.025, 0.16, 0.24, 0.05);
  box(m.brass, x, y + 0.015, z + 0.057, 0.105, 0.15, 0.025);
  box(m['warm entrance lamps'], x, y, z + 0.074, 0.075, 0.12, 0.012);
  box(m.metal, x, y + 0.14, z + 0.04, 0.20, 0.035, 0.08);
}

function wallNumber(m, body, row, index) {
  const w = body.box.max[0] - body.box.min[0], x = body.box.min[0] + 0.42;
  const front = body.box.max[2] + 0.02, y = 2.42;
  box(m.sign, x, y, front, 0.52, 0.29, 0.05);
  const p = decal(m.numberSign, x, y, front + 0.028, 0.44, 0.21, '+z');
  const col = index % 2, rowIndex = Math.floor(index / 2), u0 = col * 0.5, u1 = u0 + 0.5;
  const v0 = rowIndex * 0.5, v1 = v0 + 0.5;
  remapDecal(p, [u0, v0, u1, v1]);
}

function sideFacing(facing, at, draw) {
  const start = allParts().length, angle = { '+x': 90, '-x': -90 }[facing];
  draw();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: at });
}

function airConditioner(m, body) {
  const b = body.box, z = b.min[2] + 1.05, y = 1.86;
  sideFacing('-x', [b.min[0], y, z], () => {
    box(m.trim, 0, 0, 0.085, 0.68, 0.43, 0.17);
    box(m.metal, 0, 0.015, 0.178, 0.55, 0.33, 0.025);
    cylinder(m.sign, -0.13, 0.015, 0.197, 0.13, 0.025, { ...tube, axis: 'z', seg: 10 });
    cylinder(m.metal, -0.13, 0.015, 0.215, 0.09, 0.012, { ...tube, axis: 'z', seg: 10 });
    for (const dz of [-0.10, -0.04, 0.02, 0.08, 0.14]) box(m.metal, 0.18, dz, 0.2, 0.19, 0.018, 0.014);
    for (const dx of [-0.25, 0.25]) box(m.metal, dx, -0.27, 0.045, 0.035, 0.09, 0.09);
  });
}

function drainPipe(m, body) {
  const b = body.box, x = b.max[0] + 0.035, z = b.min[2] + 0.45, top = b.max[1] - 0.16, length = top - 0.22;
  cylinder(m.metal, x, (top + 0.22) / 2, z, 0.031, length, { ...tube, res: 1 });
  for (const y of [0.46, (top + 0.22) / 2, top - 0.18]) box(m.brass, x, y, z, 0.09, 0.035, 0.075);
  cylinder(m.metal, x, 0.13, z + 0.075, 0.03, 0.15, { ...tube, axis: 'z', res: 1 });
}

function windowDetails(m, windows) {
  for (let index = 0; index < windows.length; index++) {
    const p = windows[index], b = p.box, x = (b.min[0] + b.max[0]) / 2;
    const y = (b.min[1] + b.max[1]) / 2, paneZ = (b.min[2] + b.max[2]) / 2, bottom = b.min[1];
    const nz = Math.sign(p.normals.filter((_, i) => i % 3 === 2).reduce((sum, value) => sum + value, 0)) || -1;
    const faceZ = nz > 0 ? b.max[2] : b.min[2], frameZ = faceZ + nz * 0.045;
    const width = b.max[0] - b.min[0], height = b.max[1] - b.min[1];
    // Raised sash frame and muntins are stepped away from the clean glass pane.
    for (const dx of [-width / 2 - 0.025, width / 2 + 0.025]) box(m.trim, x + dx, y, frameZ, 0.055, height + 0.10, 0.045);
    for (const dy of [-height / 2 - 0.025, height / 2 + 0.025, 0]) box(m.trim, x, y + dy, frameZ, width + 0.10, dy === 0 ? 0.045 : 0.055, 0.045);
    // Display objects sit several centimetres behind the original pane, clear of its glass surface.
    const shelfZ = paneZ - nz * 0.065;
    box(m.wood, x, bottom + 0.36, shelfZ, 0.58, 0.035, 0.025);
    for (let item = 0; item < 3; item++) {
      const h = 0.20 + ((index + item) % 2) * 0.08;
      box((index + item) % 2 ? m['window display goods'] : m['deep window display goods'], x - 0.18 + item * 0.17, bottom + 0.38 + h / 2, shelfZ, 0.105, h, 0.035);
    }
    // The trough remains outside, below the glazing, like the original projecting sill.
    const outer = b.min[2];
    const troughZ = outer - (rowMargin(p, 0.12) ? 0.062 : 0.07);
    box(m.wood, x, bottom - 0.12, troughZ, Math.min(1.05, b.max[0] - b.min[0] + 0.18), 0.16, 0.09);
    box(m.base, x, bottom - 0.035, troughZ - 0.01, Math.min(1.10, b.max[0] - b.min[0] + 0.22), 0.035, 0.11);
    for (let leaf = 0; leaf < 3; leaf++) {
      const lx = x - 0.22 + leaf * 0.22;
      cylinder(m.leaf, lx, bottom + 0.06, troughZ, 0.018, 0.25 + (leaf % 2) * 0.06, { ...tube, res: 0.5 });
      box(m.leaf, lx, bottom + 0.18 + (leaf % 2) * 0.025, troughZ - 0.01, 0.13, 0.10, 0.08);
    }
  }
}

// Window recess depths are nearly identical; use the pane's wall-side margin to
// keep its flower trough safely inside the exact original bounding box.
function rowMargin(p, delta) {
  return Math.abs(p.box.min[2]) > 3.8 && delta < 0.13;
}

function bench(m, x, z, scale = 1) {
  for (const dx of [-0.40, 0.40]) {
    box(m.metal, x + dx * scale, 0.23 * scale, z, 0.065 * scale, 0.46 * scale, 0.32 * scale);
    box(m.metal, x + dx * scale, 0.59 * scale, z - 0.14 * scale, 0.05 * scale, 0.40 * scale, 0.05 * scale);
  }
  for (const dz of [-0.105, 0, 0.105]) box(m.wood, x, 0.46 * scale, z + dz * scale, 1.16 * scale, 0.055 * scale, 0.09 * scale);
  for (const y of [0.61, 0.75]) box(m.wood, x, y * scale, z - 0.15 * scale, 1.12 * scale, 0.10 * scale, 0.045 * scale);
}

function planter(m, x, z, scale = 1) {
  const w = 0.37 * scale, h = 0.28 * scale;
  box(m.pot, x, h / 2, z, w, h, w);
  box(m.wood, x, h - 0.015 * scale, z, w + 0.045 * scale, 0.035 * scale, w + 0.045 * scale);
  for (const [dx, dz, height] of [[-0.08, 0, 0.38], [0.06, -0.04, 0.48], [0.10, 0.08, 0.34]]) {
    cylinder(m.leaf, x + dx * scale, h + height * scale / 2, z + dz * scale, 0.018 * scale, height * scale, tube);
    box(m.leaf, x + dx * scale, h + height * scale, z + dz * scale, 0.18 * scale, 0.16 * scale, 0.17 * scale);
    box(m.flower, x + dx * scale, h + (height + 0.09) * scale, z + dz * scale, 0.07 * scale, 0.06 * scale, 0.07 * scale);
  }
}

function recyclingBin(m, x, z) {
  box(m.sign, x, 0.29, z, 0.34, 0.58, 0.34);
  box(m.metal, x, 0.60, z, 0.38, 0.045, 0.38);
  box(m.door, x, 0.53, z + 0.173, 0.21, 0.07, 0.015);
  box(m.trim, x, 0.29, z + 0.18, 0.20, 0.07, 0.018);
}

function bicycleRack(m, x, z) {
  for (const dx of [-0.34, 0, 0.34]) {
    cylinder(m.metal, x + dx, 0.23, z - 0.07, 0.025, 0.46, { ...tube, seg: 6 });
    cylinder(m.metal, x + dx, 0.23, z + 0.07, 0.025, 0.46, { ...tube, seg: 6 });
    cylinder(m.metal, x + dx, 0.46, z, 0.025, 0.14, { ...tube, axis: 'z', seg: 6 });
  }
}

function surfaceY(parts, x, z) {
  let best = -Infinity;
  for (const p of parts) for (let i = 0; i < p.indices.length; i += 3) {
    const [a, b, c] = p.indices.slice(i, i + 3).map(v => p.positions.slice(v * 3, v * 3 + 3));
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) best = Math.max(best, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  if (!Number.isFinite(best)) throw Error(`No roof at ${x}, ${z}`);
  return best;
}

function roofDetails(m, model, row, expanded) {
  if (expanded) {
    const x = row.short.includes('l04-06') ? 3.15 : 3.60;
    const z = row.short.includes('l04-06') ? -2.85 : -2.48;
    const y = surfaceY(model.roofParts, x, z);
    box(m.metal, x, y + 0.045, z, 0.66, 0.09, 0.62);
    cylinder(m.water, x, y + 0.39, z, 0.28, 0.60, { ...tube, seg: 10, res: 0.25 });
    for (const yy of [y + 0.16, y + 0.60, y + 0.70]) cylinder(m.trim, x, yy, z, yy === y + 0.70 ? 0.15 : 0.292, 0.035, { ...tube, seg: 10 });
    cylinder(m.metal, x, y + 0.77, z, 0.09, 0.10, { ...tube, seg: 8 });
  } else {
    for (const x of [-2.55, 2.55]) {
      const z = -2.15, y = surfaceY(model.roofParts, x, z);
      const length = Math.max(0.08, Math.min(0.25, row.h - y - 0.11));
      box(m.metal, x, y + 0.025, z, 0.34, 0.05, 0.30);
      cylinder(m.water, x, y + 0.05 + length / 2, z, 0.09, length, { ...tube, seg: 8, res: 0.25 });
      cylinder(m.trim, x, y + 0.05 + length, z, 0.12, 0.035, { ...tube, seg: 8 });
    }
  }
}

async function make(row, family) {
  const expanded = row.short.endsWith('-b-v1'), scheme = schemes[`${family}${expanded ? 'B' : 'A'}`];
  const { materials, m } = palette(scheme), model = loadOriginal(row, m);
  const textures = await sharedTextures(scheme);
  namePlaque(m, model, row);

  const b = model.body.box, front = b.max[2], bodyWidth = b.max[0] - b.min[0];
  wallNumber(m, model.body, row, row.short.includes('l04-06') ? (expanded ? 1 : 0) : (expanded ? 3 : 2));
  windowDetails(m, model.windows);
  airConditioner(m, model.body);
  drainPipe(m, model.body);

  const lampX = model.round ? -0.68 : -0.68;
  let lampZ = front + 0.035;
  if (model.round) {
    const rb = model.round.box, radius = Math.min(rb.max[0] - rb.min[0], rb.max[2] - rb.min[2]) / 2;
    const cz = (rb.min[2] + rb.max[2]) / 2;
    lampZ = cz + Math.sqrt(Math.max(0, radius * radius - lampX * lampX)) + 0.035;
  }
  frontLamp(m, lampX, model.round ? 1.90 : 1.95, lampZ);

  // Street furniture stays beside the doorway, clear of the facade and inside the original footprint.
  const nearFront = Math.min(front + 0.35, row.d / 2 - 0.55);
  const farFront = row.d / 2 - 0.20;
  const sideX = Math.min(bodyWidth / 2 - 0.25, row.w / 2 - 0.35);
  const benchX = Math.min(bodyWidth / 2 - 0.72, row.w / 2 - 1.0);
  planter(m, -sideX, nearFront, 0.95);
  bench(m, benchX, nearFront + 0.05, 0.8);
  recyclingBin(m, sideX, nearFront);

  for (const x of [-bodyWidth / 2 + 0.20, bodyWidth / 2 - 0.20]) {
    box(m.trim, x, Math.min(1.62, (b.max[1] - 0.3) / 2), front + 0.018, 0.07, Math.min(2.55, b.max[1] - 0.55), 0.035);
  }
  roofDetails(m, model, row, expanded);
  // These compact original shells use broad nested slabs; the default bake makes the
  // pastel render read markedly darker than the catalogue buildings. Keep the extra
  // detail readable with a lighter bake, as required for this family.
  return { materials, textures, bake: { strength: 0.15 } };
}

export const makePrinting = row => make(row, 'print');
export const makeTextile = row => make(row, 'textile');
