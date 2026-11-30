// Two-storey stepped-gable house, side tulip plot and the original rooftop clog emblem.
// All details stay inside the catalog footprint; the entrance is centred on +z.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, brickTexture, sidingTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

// glTF colour factors are linear; the shared palette is sRGB.
const rgb = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));

// Small extrusion, used for the pointed tulip cups and the uncluttered clog silhouette.
function extrusion(mat, outline, z, depth) {
  const positions = [], normals = [], uvs = [], indices = [];
  const add = (p, n) => { positions.push(...p); normals.push(...n); uvs.push(p[0], p[1]); return positions.length / 3 - 1; };
  for (const side of [-1, 1]) {
    const ids = outline.map(([x, y]) => add([x, y, z + side * depth / 2], [0, 0, side]));
    for (let i = 1; i < ids.length - 1; i++) indices.push(...(side > 0 ? [ids[0], ids[i], ids[i + 1]] : [ids[0], ids[i + 1], ids[i]]));
  }
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = [(b[1] - a[1]) / len, (a[0] - b[0]) / len, 0];
    const q = [[...a, z - depth / 2], [...b, z - depth / 2], [...b, z + depth / 2], [...a, z + depth / 2]].map((p) => add(p, n));
    indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material: mat, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function label(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 256;
    p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 256;
  }
  return p;
}

export default async function make(row) {
  const M = { brick: 0, siding: 1, roof: 2, glass: 3, print: 4, wood: 5,
    ivory: 6, navy: 7, teal: 8, butter: 9, blush: 10, lilac: 11, sage: 12,
    charcoal: 13, stone: 14, brass: 15, steel: 16, clay: 17, peach: 18 };
  const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 99 });
  const B = box;
  const cx = -0.55, front = 2.0;

  // Foundation is the exact 4.96 × 4.56 footprint, with no geometry below ground.
  B(M.stone, 0, 0.07, 0, row.w, 0.14, row.d);
  B(M.ivory, 0, 0.175, 0, 4.83, 0.07, 4.43);
  B(M.brick, cx, 1.28, 0.02, 3.38, 2.14, 3.96, { uv: 2.0, res: 0.8 });
  B(M.siding, cx, 3.055, 0.02, 3.38, 1.41, 3.96, { uv: 1.8, res: 0.8 });
  for (const x of [-2.23, 1.13]) for (const z of [-1.96, 2.0]) B(M.ivory, x, 1.98, z, 0.10, 3.56, 0.10);
  for (const y of [0.31, 2.35, 3.73]) {
    B(M.ivory, cx, y, 0.02, 3.50, 0.105, 4.07);
  }

  // Clay tiled pitched roof, white stepped Dutch gable and small ridge caps.
  prism(M.roof, M.siding, cx, 3.77, -0.01, 3.78, 4.34, 0.68, { ridge: 'z', slab: 0.08, uv: 1.8, res: 1.1 });
  for (let i = 0; i < 7; i++) B(M.clay, cx, 4.477, -1.84 + i * 0.60, 0.17, 0.10, 0.57);
  for (const z of [2.12, -2.12]) {
    for (const [w, y, h] of [[3.30, 3.83, 0.18], [2.60, 3.99, 0.16], [1.85, 4.14, 0.15], [1.10, 4.29, 0.15], [0.48, 4.40, 0.10]]) {
      B(M.siding, cx, y, z, w, h, 0.105);
      B(M.ivory, cx, y + h / 2, z + (z > 0 ? 0.012 : -0.012), w + 0.10, 0.055, 0.16);
    }
  }
  for (const x of [-2.40, 1.30]) B(M.ivory, x, 3.76, -0.01, 0.09, 0.13, 4.30);

  // True opaque reflected glass, recessed into frames with projecting sills.
  function window(x, y, z, w, h, facing = '+z', flowerBox = false) {
    const start = allParts().length;
    B(M.navy, x, y, z, w + 0.12, h + 0.12, 0.055);
    decal(M.glass, x, y, z + 0.031, w, h, '+z');
    for (const dx of [-w / 2, 0, w / 2]) B(M.ivory, x + dx, y, z + 0.065, 0.045, h + 0.12, 0.075);
    for (const dy of [-h / 2, h / 2]) B(M.ivory, x, y + dy, z + 0.064, w + 0.13, 0.055, 0.075);
    B(M.stone, x, y - h / 2 - 0.075, z + 0.09, w + 0.23, 0.10, 0.23);
    if (flowerBox) {
      B(M.wood, x, y - h / 2 - 0.10, z + 0.11, w + 0.10, 0.13, 0.20, { uv: 0.8 });
      for (let i = 0; i < 3; i++) {
        B(M.sage, x - w * 0.30 + i * w * 0.30, y - h / 2 - 0.035, z + 0.13, 0.19, 0.08, 0.17);
        B(i % 2 ? M.butter : M.blush, x - w * 0.30 + i * w * 0.30, y - h / 2 + 0.015, z + 0.13, 0.085, 0.09, 0.075);
      }
    }
    const made = allParts().slice(start);
    if (facing === '-z') for (const p of made) transform(p, { rotY: 180, about: [x, y, z] });
    if (facing === '+x') for (const p of made) transform(p, { rotY: 90, about: [x, y, z] });
    if (facing === '-x') for (const p of made) transform(p, { rotY: -90, about: [x, y, z] });
  }
  for (const x of [-1.47, 0.37]) window(x, 3.30, 2.056, 0.73, 0.62, '+z', true);
  for (const x of [-1.47, 0.37]) window(x, 3.16, -1.996, 0.72, 0.77, '-z');
  for (const z of [-1.03, 0.87]) window(1.176, 3.14, z, 0.83, 0.78, '+x');
  window(-2.265, 3.14, -0.32, 0.91, 0.79, '-x');
  window(1.176, 1.34, -0.62, 1.17, 1.07, '+x');
  window(-1.47, 1.30, 2.052, 1.02, 1.13);

  // Front shop window: clogs, seed packets and vases on two shelves inside the frame.
  for (const y of [0.91, 1.31]) B(M.wood, -1.47, y, 2.113, 0.91, 0.045, 0.06, { uv: 0.6 });
  for (const [i, x] of [-1.77, -1.47, -1.18].entries()) {
    soft(M.butter, x, 0.986, 2.122, 0.23, 0.11, 0.075, 0.035);
    B(M.navy, x + 0.065, 1.045, 2.164, 0.065, 0.028, 0.012);
    B([M.peach, M.lilac, M.butter][i], x, 1.44, 2.12, 0.13, 0.20, 0.06);
    B(M.sage, x, 1.58, 2.12, 0.026, 0.12, 0.03);
    B([M.blush, M.butter, M.lilac][i], x, 1.65, 2.12, 0.09, 0.09, 0.04);
  }

  // Door front is precisely x=0, z=2.28. The short landing stays in the footprint.
  B(M.stone, 0, 0.245, 2.065, 1.23, 0.07, 0.43);
  B(M.navy, 0, 1.255, 2.12, 1.02, 2.02, 0.12);
  B(M.teal, 0, 1.255, 2.20, 0.87, 1.96, 0.10);
  decal(M.glass, 0, 1.48, 2.253, 0.70, 1.29, '+z');
  for (const x of [-0.48, 0.48]) B(M.ivory, x, 1.27, 2.21, 0.08, 2.04, 0.14);
  B(M.ivory, 0, 2.28, 2.21, 1.05, 0.09, 0.14);
  B(M.wood, 0, 0.56, 2.256, 0.69, 0.36, 0.015, { uv: 0.6 });
  B(M.brass, 0.25, 1.24, 2.27, 0.045, 0.32, 0.02);
  label(M.print, [0, 128, 95, 45], 0, 1.74, 2.277, 0.42, 0.20);
  soft(M.navy, 0, 2.33, 2.12, 1.19, 0.10, 0.29);
  B(M.brass, 0.74, 2.12, 2.075, 0.07, 0.16, 0.10);
  soft(M.butter, 0.74, 2.07, 2.16, 0.14, 0.16, 0.16, 0.02);
  soft(M.navy, 0.76, 1.79, 2.07, 0.38, 0.21, 0.08, 0.015);
  label(M.print, [96, 128, 78, 45], 0.76, 1.79, 2.114, 0.33, 0.18);

  // Broad Korean nameboard and a small striped canvas over the goods window.
  soft(M.wood, cx, 2.60, 2.11, 3.28, 0.46, 0.14, 0.025);
  label(M.print, [0, 0, 256, 124], cx, 2.60, 2.184, 3.16, 0.40);
  for (let i = 0; i < 7; i++) {
    const x = -2.04 + i * 0.19;
    const p = B(i % 2 ? M.ivory : M.sage, x, 2.038, 2.105, 0.19, 0.055, 0.31);
    transform(p, { rotX: 13, about: [x, 2.038, 2.105] });
    B(i % 2 ? M.ivory : M.sage, x, 1.951, 2.247, 0.19, 0.11, 0.045);
  }

  function tulip(x, z, ground, height, mat, width = 0.15) {
    const headY = ground + height - width * 0.55;
    const stem = width > 0.25 ? 0.055 : 0.025;
    B(M.teal, x, ground + (headY - ground) / 2, z, stem, headY - ground, stem);
    const leaves = extrusion(M.sage, [[x, ground + height * 0.30], [x + width * 0.55, ground + height * 0.36], [x + width * 0.86, ground + height * 0.68], [x + width * 0.21, ground + height * 0.52]], z, 0.018);
    const shape = [[-0.50, 0.55], [-0.42, -0.23], [0, -0.50], [0.42, -0.23], [0.50, 0.55], [0.19, 0.26], [0, 0.55], [-0.19, 0.26]];
    extrusion(mat, shape.map(([a, b]) => [x + a * width, headY + b * width]), z, width * 0.62);
    return leaves;
  }

  // The narrow side garden keeps the original four coloured planting ribbons.
  B(M.wood, 1.80, 0.30, -0.27, 1.08, 0.20, 3.65, { uv: 1.0 });
  B(M.charcoal, 1.80, 0.408, -0.27, 0.96, 0.025, 3.51);
  for (const x of [1.275, 2.325]) B(M.ivory, x, 0.32, -0.27, 0.045, 0.22, 3.68);
  for (const z of [-2.095, 1.555]) B(M.ivory, 1.80, 0.32, z, 1.10, 0.22, 0.045);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
    tulip(1.43 + r * 0.245, -1.78 + i * 0.58, 0.42, 0.43 + (i % 2) * 0.055, [M.blush, M.butter, M.lilac, M.peach][r], 0.19);
  }
  for (const z of [-1.52, 0.78]) {
    B(M.wood, 2.08, 0.68, z, 0.035, 0.50, 0.035);
    const p = B(M.ivory, 2.08, 0.92, z, 0.21, 0.16, 0.035);
    transform(p, { rotY: 90, about: [2.08, 0.92, z] });
  }

  // Original rooftop blue plinth, a shaped wooden clog, and two monumental tulips.
  soft(M.navy, cx, 4.46, -0.17, 1.98, 0.24, 1.03, 0.035);
  const outline = [[-0.98, 0], [-0.90, -0.21], [-0.57, -0.36], [0.32, -0.32], [0.90, -0.28], [1.00, -0.15], [1.00, 0.15], [0.90, 0.28], [0.32, 0.32], [-0.57, 0.36], [-0.90, 0.21]];
  const sole = extrusion(M.wood, outline, 0, 0.11);
  transform(sole, { rotX: 90, move: [cx, 4.635, -0.17] });
  // Arched toe with a visible opening at the heel, rather than a yellow cuboid.
  const rings = [[-0.96, 0.045, 0.07], [-0.79, 0.27, 0.29], [-0.43, 0.35, 0.40], [-0.04, 0.34, 0.39], [0.30, 0.29, 0.27]];
  const P = [], N = [], U = [], I = [], seg = 8;
  for (const [x, r, h] of rings) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI;
    P.push(cx + x, 4.68 + Math.sin(a) * h, -0.17 + Math.cos(a) * r);
    N.push(0, Math.sin(a), Math.cos(a)); U.push(x, i / seg);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) {
    const k = r * (seg + 1) + i;
    I.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: M.butter, positions: P, normals: N, uvs: U, indices: I, box: { min: [cx - 0.96, 4.68, -0.52], max: [cx + 0.30, 5.08, 0.18] } });
  soft(M.charcoal, cx + 0.54, 4.695, -0.17, 0.66, 0.05, 0.44, 0.07);
  const inside = extrusion(M.charcoal, [[-0.26, 0.01], [0.26, 0.01], [0.24, 0.10], [0.19, 0.19], [0, 0.245], [-0.19, 0.19], [-0.24, 0.10]], 0, 0.012);
  transform(inside, { rotY: 90, move: [cx + 0.304, 4.68, -0.17] });
  for (const z of [-0.455, 0.115]) B(M.butter, cx + 0.61, 4.75, z, 0.67, 0.17, 0.07);
  soft(M.butter, cx + 0.96, 4.78, -0.17, 0.10, 0.24, 0.53, 0.025);
  label(M.print, [176, 128, 78, 45], cx - 0.36, 4.82, 0.158, 0.41, 0.17);
  tulip(cx + 0.50, -0.07, 4.72, 1.16, M.clay, 0.40);
  tulip(cx + 0.81, -0.35, 4.72, 1.11, M.lilac, 0.36);

  // Utility details are mounted to walls and supported by brackets or feet.
  for (const [x, z] of [[-2.29, -1.83], [1.18, -1.83]]) {
    cylinder(M.teal, x, 1.98, z, 0.038, 3.43, { seg: 8, res: 99 });
    for (const y of [0.65, 2.12, 3.25]) B(M.steel, x, y, z + 0.015, 0.12, 0.045, 0.11);
  }
  for (const x of [-1.67, -1.07]) B(M.steel, x, 1.03, -2.035, 0.055, 0.37, 0.20);
  soft(M.ivory, -1.37, 1.35, -2.045, 0.91, 0.62, 0.29, 0.035);
  label(M.print, [0, 176, 96, 78], -1.54, 1.35, -2.194, 0.45, 0.48, '-z');
  for (let i = 0; i < 5; i++) B(M.steel, -1.06, 1.16 + i * 0.083, -2.196, 0.16, 0.022, 0.018);
  B(M.stone, 0.12, 0.265, -1.98, 0.84, 0.11, 0.50);
  B(M.teal, 0.12, 1.20, -1.995, 0.72, 1.83, 0.085);
  for (const x of [-0.27, 0.51]) B(M.ivory, x, 1.20, -2.052, 0.055, 1.90, 0.055);
  B(M.brass, -0.08, 1.19, -2.048, 0.035, 0.20, 0.025);
  label(M.print, [100, 180, 154, 73], 0.12, 1.73, -2.048, 0.57, 0.26, '-z');
  // Roof vent, kept behind the much taller clog marker.
  B(M.brick, -1.70, 4.05, -1.41, 0.32, 0.58, 0.34);
  B(M.navy, -1.70, 4.365, -1.41, 0.43, 0.065, 0.44);

  // A bench, watering can, bins, mailbox and potted welcome flowers.
  for (const x of [-2.01, -1.22]) for (const z of [-0.805, -0.675]) B(M.navy, x, 0.36, z, 0.055, 0.30, 0.055);
  for (const z of [-0.81, -0.74, -0.67]) B(M.wood, -1.615, 0.53, z, 0.98, 0.07, 0.055, { uv: 0.7 });
  // Bench sits along the left wall: rotate its complete subassembly into the side path.
  const benchParts = allParts().slice(-7);
  for (const p of benchParts) transform(p, { rotY: 90, about: [-1.615, 0, -0.74], move: [-0.74, 0, 0.10] });
  for (const [x, mat] of [[1.61, M.teal], [2.12, M.sage]]) {
    soft(mat, x, 0.48, 1.92, 0.35, 0.52, 0.38, 0.035);
    B(M.navy, x, 0.75, 1.92, 0.38, 0.06, 0.41);
    B(M.ivory, x, 0.52, 2.116, 0.12, 0.12, 0.012);
  }
  B(M.wood, -0.69, 1.12, 2.08, 0.25, 0.32, 0.16, { uv: 0.7 });
  B(M.navy, -0.69, 1.18, 2.166, 0.17, 0.032, 0.02);
  cylinder(M.clay, -2.02, 0.365, 1.84, 0.18, 0.31, { seg: 8, res: 99 });
  tulip(-2.04, 1.84, 0.52, 0.45, M.blush, 0.17);
  tulip(-1.94, 1.88, 0.52, 0.37, M.butter, 0.15);
  // Small watering can on the paving beside the growing bed.
  cylinder(M.teal, 1.44, 0.32, 1.78, 0.10, 0.22, { seg: 8, res: 99 });
  const spout = B(M.teal, 1.32, 0.37, 1.78, 0.21, 0.035, 0.035);
  transform(spout, { rotZ: -28, about: [1.44, 0.32, 1.78] });
  for (const z of [1.70, 1.86]) B(M.teal, 1.44, 0.485, z, 0.025, 0.12, 0.025);
  B(M.teal, 1.44, 0.545, 1.78, 0.025, 0.025, 0.18);

  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect x="2" y="2" width="252" height="120" rx="8" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
      <text transform="translate(128 84) scale(0.25 1)" x="0" y="0" font-size="60">네덜란드 튤립 농원 &amp; 나막신 하우스</text>
    </g>
    <rect x="0" y="128" width="95" height="45" rx="5" fill="${C.teal}"/>
    <text x="47" y="158" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}" font-size="24">영업중</text>
    <rect x="96" y="128" width="78" height="45" fill="${C.navy}"/>
    <text x="135" y="158" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}" font-size="27">12-3</text>
    <rect x="176" y="128" width="78" height="45" fill="${C.butter}"/>
    <path d="M213 166v-17m0 9l-10-7m10 2l10-7" stroke="${C.teal}" stroke-width="3" fill="none"/>
    <path d="M200 134l6 5 7-6 7 6 6-5-3 16h-20z" fill="${C.blush}"/>
    <rect x="0" y="176" width="96" height="78" fill="${C.ivory}"/>
    <circle cx="48" cy="215" r="33" fill="${C.steel}" stroke="${C.navy}" stroke-width="2"/>
    <g stroke="${C.warmGrey}" stroke-width="1"><path d="M16 200h64M16 207h64M16 214h64M16 221h64M16 228h64M32 184v62M40 184v62M48 184v62M56 184v62M64 184v62"/></g>
    <path d="M48 215Q13 190 43 189Q58 187 48 215Q81 189 77 219Q73 232 48 215Q55 250 29 237Q18 224 48 215" fill="${C.navy}"/>
    <circle cx="48" cy="215" r="5" fill="${C.ivory}"/>
    <rect x="100" y="180" width="154" height="73" rx="6" fill="${C.cream}" stroke="${C.teal}" stroke-width="3"/>
    <text x="177" y="210" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${C.navy}">나막신 공방</text>
    <text x="177" y="237" font-family="WenQuanYi Zen Hei" font-size="17" text-anchor="middle" fill="${C.teal}">튤립 가꾸기</text>
  </svg>`;
  return {
    materials: [
      { name: 'Warm clay brick', texture: 0 }, { name: 'Dutch teal lap siding', texture: 1 },
      { name: 'Terracotta roof tiles', texture: 2 }, { name: 'Opaque reflected window glass', texture: 3 },
      { name: 'Korean shop signs and utility labels', texture: 4 }, { name: 'Oak clogs and joinery', texture: 5 },
      ...['ivory', 'navy', 'teal', 'butter', 'blush', 'lilac', 'sage', 'charcoal', 'warmGrey', 'brass', 'steel', 'clay', 'peach'].map((k) => ({ name: k, color: rgb(PALETTE[k]) })),
    ],
    textures: [await brickTexture(PALETTE.clay, { size: 128, rows: 11 }),
      await sidingTexture(PALETTE.teal, { size: 128, boards: 9 }),
      await roofTexture(PALETTE.clay, { size: 128, rows: 7 }),
      await glassTexture({ tint: PALETTE.sky, size: 128 }),
      await drawing(atlas, 256, 256), await woodTexture('oak', { size: 128, marks: false })],
    bake: { rays: 48, far: 1.05, strength: 0.43 },
  };
}
