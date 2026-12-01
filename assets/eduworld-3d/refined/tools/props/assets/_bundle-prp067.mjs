// Library shelving bundle: stepped display shelving and rolling archive stacks.
// Original GLB base colours sampled per bundle: warm panel 214/200/170, wood edge 161/116/70,
// and archive rail 92/118/124. Books and printed shelf labels are new library-use details.
import { allParts, box as plainBox, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, drawing } from '../../style.mjs';

const MAT = { panel: 0, edge: 1, rail: 2, rubber: 3, metal: 4, print: 5, book: 6 };
const PANEL = [214, 200, 170], EDGE = [161, 116, 70], RAIL = [92, 118, 124];
const textureColor = (linear) => linear.map((v) => {
  const c = v / 255;
  return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
});
const BOOKS = [P.sky, P.peach, P.butter, P.teal, P.sage, P.blush, P.navy, P.clay];
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const labels = ['그림책', '동화책', '과학책', '우리말', '자연책', '역사책', '문학', '자료실', '열람', '보관', '유아책', '도서', '주제책', '분류', '책장', '읽기'];

async function labelAtlas() {
  const cells = labels.map((text, i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    const color = ['#f7edda', '#e7f0e6', '#e3eef3', '#f5e4df'][i % 4];
    return `<g transform="translate(${x},${y})"><rect x="3" y="4" width="122" height="56" rx="10" fill="${color}" stroke="#a17446" stroke-width="4"/><circle cx="15" cy="32" r="4" fill="#a17446"/><text x="68" y="43" font-family="WenQuanYi Zen Hei,sans-serif" font-size="30" text-anchor="middle" fill="#584a3b">${text}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f4e9d2"/>${cells}</svg>`, 512, 512);
}

function box(mat, x, y, z, w, h, d, r = 0.008, res = 0.9) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: Math.max(res, 0.9), uv: 0.48 });
}

function tag(x, y, z, w, h, cell, facing = '+z') {
  const p = decal(MAT.print, x, y, z, w, h, facing);
  const ox = (cell % 4) * 128 / 512, oy = Math.floor(cell / 4) * 64 / 512;
  p.uvs = p.uvs.map((n, i) => i % 2 ? oy + n * 64 / 512 : ox + n * 128 / 512);
  return p;
}

function bolt(x, y, z, facing = '+z', radius = 0.009) {
  const size = radius * 1.65;
  return decal(MAT.metal, x, y, z, size, size, facing);
}

function book(x, baseY, z, width, height, depth, index, labelCell) {
  plainBox(MAT.book + (index % BOOKS.length), x, baseY + height / 2, z, width, height, depth, { uv: 0.48 });
  // A narrow paper title panel on the exposed +z book face.
  tag(x, baseY + Math.min(height * 0.67, height - 0.035), z + depth / 2 + 0.0005,
    Math.min(width * 0.72, 0.028), Math.min(0.055, height * 0.38), labelCell);
}

function bookSet(cx, baseY, z, usableW, count, seed, minH, maxH, depth) {
  const gap = usableW * 0.045, widths = Array.from({ length: count }, (_, i) => usableW * (0.105 + ((i * 7 + seed) % 4) * 0.012));
  const total = widths.reduce((a, b) => a + b, 0) + gap * (count - 1);
  let x = cx - total / 2;
  for (let i = 0; i < count; i++) {
    const width = widths[i], height = minH + ((i * 3 + seed) % 5) / 4 * (maxH - minH);
    book(x + width / 2, baseY, z, width, height, depth * (0.82 + (i % 3) * 0.06), i + seed, (i * 3 + seed) % labels.length);
    x += width + gap;
  }
}

function shelfLabel(x, y, z, width, cell) {
  // Raised paper tab with a short Korean shelf category.
  plainBox(MAT.edge, x, y, z - 0.001, width, 0.039, 0.012, { uv: 0.48 });
  tag(x, y, z + 0.006, width * 0.91, 0.032, cell);
}

function stepped(row, n) {
  const W = row.w, D = row.d, H = row.h, moduleW = W / n;
  const panelT = Math.min(0.026, moduleW * 0.065), backT = 0.014, shelfT = 0.035;
  const frontZ = D / 2 - 0.012;
  for (let i = 0; i < n; i++) {
    const cx = -W / 2 + moduleW * (i + 0.5), height = 0.65 + i * 0.22;
    const baseY = 0, midY = height * 0.5, topY = height;
    const interiorW = moduleW - panelT * 2;
    // Stepped open fronts, backed compartments and thick rounded shelves retain the original silhouette.
    for (const sx of [-1, 1]) box(MAT.edge, cx + sx * (moduleW / 2 - panelT / 2), height / 2, 0,
      panelT, height, D, 0.007, 0.25);
    box(MAT.panel, cx, height / 2, -D / 2 + backT / 2 + 0.006, interiorW, height - 0.035, backT, 0.005, 0.25);
    for (const [level, yy] of [[0, 0.025], [1, midY], [2, topY - shelfT / 2]]) {
      const y = level === 0 ? yy + shelfT / 2 : yy;
      box(MAT.panel, cx, y, 0, interiorW, shelfT, D - 0.016, 0.006, 0.25);
      // A clean, dark wood edge band sits only on the exposed shelf lip.
      plainBox(MAT.edge, cx, y, frontZ - 0.006, interiorW, 0.012, 0.012, { uv: 0.48 });
      if (level > 0) {
        for (const sx of [-1, 1]) bolt(cx + sx * (moduleW / 2 - panelT / 2), y, frontZ - 0.001, '+z', 0.007);
      }
    }
    const lowTop = midY - shelfT / 2, upperFloor = midY + shelfT / 2;
    const bookZ = frontZ - 0.09;
    bookSet(cx - interiorW * 0.20, shelfT + 0.028, bookZ, interiorW * 0.49, 2 + (i % 2), i,
      0.12, Math.max(0.15, lowTop - 0.055), 0.15);
    bookSet(cx + interiorW * 0.18, upperFloor + 0.003, bookZ, interiorW * 0.49, 2 + ((i + 1) % 2), i + 3,
      0.11, Math.max(0.14, topY - upperFloor - 0.055), 0.15);
    shelfLabel(cx, midY - 0.003, frontZ, Math.min(0.15, interiorW * 0.55), (i + 1) % labels.length);
    // A compact bookend and two inset-style plugs finish each stepped bay.
    box(MAT.rail, cx - interiorW * 0.39, shelfT + 0.073, bookZ, 0.012, 0.10, 0.065, 0.004, 0.15);
    for (const yy of [0.075, height - 0.075]) bolt(cx + moduleW / 2 - panelT / 2, yy, frontZ - 0.001, '+z', 0.006);
  }
}

function ringHandle(cx, cy, z) {
  const r = 0.044, inner = 0.034, segments = 16, positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < segments; i++) {
    const a0 = 2 * Math.PI * i / segments, a1 = 2 * Math.PI * (i + 1) / segments;
    const quad = [[cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z],
      [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z],
      [cx + Math.cos(a1) * inner, cy + Math.sin(a1) * inner, z],
      [cx + Math.cos(a0) * inner, cy + Math.sin(a0) * inner, z]];
    const base = positions.length / 3;
    positions.push(...quad.flat());
    normals.push(...Array(4).fill([0, 0, 1]).flat());
    uvs.push(...quad.flatMap((p) => [(p[0] - cx) / (r * 2) + 0.5, (p[1] - cy) / (r * 2) + 0.5]));
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  allParts().push({ material: MAT.rail, positions, normals, uvs, indices,
    box: { min: [cx - r, cy - r, z - 0.001], max: [cx + r, cy + r, z + 0.001] } });
  decal(MAT.metal, cx, cy, z + 0.0005, 0.014, 0.014, '+z');
  decal(MAT.rail, cx, cy, z + 0.0007, 0.0055, r * 1.2, '+z');
  decal(MAT.rail, cx, cy, z + 0.0007, r * 1.2, 0.0055, '+z');
}

function archive(row, n) {
  const W = row.w, D = row.d, H = row.h, unitW = W / n;
  const bodyW = W - 0.07, bodyLeft = -bodyW / 2, bodyRight = bodyW / 2;
  const bottom = 0.075, top = H, shelfT = 0.035, sideT = Math.min(0.026, unitW * 0.04), backT = 0.016;
  const bodyFront = D / 2 - 0.043, bodyBack = -D / 2 + 0.035;
  const bodyD = bodyFront - bodyBack;
  // Twin powder-coated rails and low-profile rolling wheels match the original blue-grey underframe.
  for (const z of [-D / 2 + 0.017, D / 2 - 0.017]) {
    box(MAT.rail, 0, 0.027, z, W, 0.054, 0.034, 0.009, 0.35);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (W / 2 - 0.034), z = sz * (D / 2 - 0.048);
    cylinder(MAT.rubber, x, 0.034, z, 0.034, 0.048, { axis: 'x', seg: 12, res: 0.2 });
    cylinder(MAT.rail, x + sx * 0.002, 0.034, z, 0.012, 0.052, { axis: 'x', seg: 10, res: 0.2 });
    bolt(x + sx * 0.027, 0.034, z, sx < 0 ? '-x' : '+x', 0.007);
  }
  // Continuous back, top, and four shelf levels; module uprights reproduce the original split layout.
  box(MAT.edge, 0, (bottom + top) / 2, bodyBack + backT / 2, bodyW, top - bottom, backT, 0.008, 0.42);
  box(MAT.panel, 0, top - shelfT / 2, (bodyBack + bodyFront) / 2, bodyW, shelfT, bodyD, 0.008, 0.42);
  const levels = Array.from({ length: 5 }, (_, i) => bottom + (top - bottom) * i / 4);
  for (const level of levels.slice(0, 4)) {
    box(MAT.panel, 0, level + shelfT / 2, (bodyBack + bodyFront) / 2, bodyW, shelfT, bodyD, 0.006, 0.4);
    plainBox(MAT.edge, 0, level + shelfT / 2, bodyFront - 0.006, bodyW, 0.012, 0.012, { uv: 0.48 });
  }
  for (let i = 0; i <= n; i++) {
    const x = bodyLeft + bodyW * i / n;
    box(MAT.edge, x, (bottom + top) / 2, (bodyBack + bodyFront) / 2, sideT, top - bottom,
      bodyD, 0.007, 0.42);
    for (const level of levels.slice(1, 4)) {
      bolt(x + (i === n ? -sideT / 2 : sideT / 2), level + shelfT / 2, bodyFront - 0.0005, '+z', 0.0065);
    }
  }
  for (let i = 0; i < n; i++) {
    const cx = bodyLeft + bodyW * (i + 0.5) / n;
    const clearW = bodyW / n - sideT * 1.7;
    for (let level = 0; level < 4; level++) {
      const y0 = levels[level] + shelfT + 0.003, y1 = levels[level + 1] - 0.025;
      const z = bodyFront - 0.092;
      const count = level % 2 === 0 ? 3 : 2;
      bookSet(cx - clearW * 0.14, y0, z, clearW * 0.63, count, i * 2 + level,
        Math.min(0.13, Math.max(0.10, (y1 - y0) * 0.48)), Math.max(0.15, (y1 - y0) * 0.82), 0.15);
      // Slim category tabs are distributed over the shelving in the same warm printed style.
      if (level === 1 || (n < 3 && level === 3)) {
        shelfLabel(cx + clearW * 0.25, levels[level] + shelfT / 2, bodyFront - 0.005,
          Math.min(0.15, clearW * 0.39), (i * 3 + level + 5) % labels.length);
      }
    }
    ringHandle(cx, 0.90, D / 2 - 0.016);
    // A slim numbered brass-toned mount plate and paired fasteners mark each rolling section.
    plainBox(MAT.edge, cx, 0.785, D / 2 - 0.010, Math.min(0.10, clearW * 0.45), 0.036, 0.009, { uv: 0.48 });
    tag(cx, 0.785, D / 2 - 0.004, Math.min(0.088, clearW * 0.39), 0.028, (i + 8) % labels.length);
    for (const sx of [-1, 1]) bolt(cx + sx * Math.min(0.10, clearW * 0.39), 0.90, D / 2 - 0.006, '+z', 0.006);
  }
}

export default async function make(row) {
  const short = row.short ?? '';
  const match = short.match(/(?:stepped-shelf|rail-archive-shelf)-(00[123])/);
  if (!match) throw new Error(`Unknown prp067 shelving asset: ${short}`);
  const code = match[1];
  if (short.includes('stepped-shelf')) stepped(row, code === '001' ? 3 : code === '002' ? 4 : 5);
  else archive(row, code === '001' ? 2 : code === '002' ? 3 : 4);
  const labelTexture = await labelAtlas();
  return {
    materials: [
      { name: 'Original warm shelf panels', texture: 0 },
      { name: 'Original brown wood edges', texture: 1 },
      { name: 'Original blue-grey rolling rail', texture: 2 },
      { name: 'Rubber rollers', color: rgba(P.charcoal) },
      { name: 'Fasteners', color: rgba(P.brass) },
      { name: 'Korean shelf and book labels', texture: 3 },
      ...BOOKS.map((color, i) => ({ name: `Book cover ${i + 1}`, color: rgba(color) })),
    ],
    textures: [
      await woodTexture({ base: textureColor(PANEL), grain: 0.035 }, { seed: 72, size: 256, marks: true }),
      await woodTexture({ base: textureColor(EDGE), grain: 0.045 }, { seed: 79, size: 256, marks: true }),
      await paintTexture(textureColor(RAIL), { seed: 67, size: 128, chips: 1 }),
      labelTexture,
    ],
  };
}
