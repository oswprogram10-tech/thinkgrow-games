// Library shelving bundle: stepped display shelving and rolling archive stacks.
// Each variant samples its own original material/vertex colours through the materials helper.
// Preserve the existing books, labels and compartment layout while correcting the review items.
import { allParts, box as plainBox, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { BOOKS, originalLook, makeMaterials } from './_bundle-prp067-materials.mjs';

const MAT = { panel: 0, edge: 1, rail: 2, rubber: 3, metal: 4, print: 5, book: 6 };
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
    // Recess the tan back just enough for the original ivory shelf ends to remain visible behind it.
    box(MAT.edge, cx, height / 2, -D / 2 + backT / 2 + 0.010, interiorW, height - 0.035, backT, 0.005, 0.25);
    for (const [level, yy] of [[0, 0.025], [1, midY], [2, topY - shelfT / 2]]) {
      const y = level === 0 ? yy + shelfT / 2 : yy;
      box(MAT.panel, cx, y, 0, interiorW, shelfT, D - 0.016, 0.006, 0.25);
      // Shelf lips keep the original board's ivory, with a small edge-banding seam.
      plainBox(MAT.panel, cx, y, frontZ - 0.006, interiorW, 0.012, 0.012, { uv: 0.48 });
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

function ringHandle(cx, cy, front, radius, bodyFront) {
  // A real rounded ring, not a flat printed circle. Match the original 15 cm crank diameter.
  const tube = 0.009, major = radius - tube, z = front - tube;
  const segments = 24, cross = 6, positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) for (let j = 0; j <= cross; j++) {
    const a = 2 * Math.PI * i / segments, b = 2 * Math.PI * j / cross;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    positions.push(cx + ca * (major + tube * cb), cy + sa * (major + tube * cb), z + tube * sb);
    normals.push(ca * cb, sa * cb, sb);
    uvs.push(i / segments, j / cross);
    if (i < segments && j < cross) {
      const k = i * (cross + 1) + j;
      indices.push(k, k + cross + 1, k + cross + 2, k, k + cross + 2, k + 1);
    }
  }
  allParts().push({ material: MAT.rail, positions, normals, uvs, indices,
    box: { min: [cx - radius, cy - radius, z - tube], max: [cx + radius, cy + radius, front] } });
  // A mounting boss and hub physically connect the wheel to the middle shelf's front edge.
  cylinder(MAT.rail, cx, cy, bodyFront + 0.002, 0.024, 0.008, { axis: 'z', seg: 8, res: 1 });
  const hubBack = bodyFront - 0.002, hubFront = front - 0.0015;
  cylinder(MAT.rail, cx, cy, (hubBack + hubFront) / 2, 0.016, hubFront - hubBack, { axis: 'z', seg: 8, res: 1 });
  for (const angle of [-90, 30, 150]) {
    const a = angle * Math.PI / 180, length = major - 0.009;
    const x = cx + Math.cos(a) * (major + 0.007) / 2, y = cy + Math.sin(a) * (major + 0.007) / 2;
    const spoke = plainBox(MAT.rail, x, y, z, length, 0.008, 0.008);
    transform(spoke, { rotZ: angle, about: [x, y, z] });
  }
  // A short rubber grip stays entirely within the original crank's depth.
  cylinder(MAT.rubber, cx + major * 0.60, cy - major * 0.80, front - 0.010, 0.011, 0.020,
    { axis: 'z', seg: 8, res: 1 });
  bolt(cx, cy, front - 0.001, '+z', 0.010);
}

function archive(row, n, look) {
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
  box(MAT.edge, 0, (bottom + top) / 2, bodyBack + backT / 2 + 0.002, bodyW, top - bottom, backT, 0.008, 0.42);
  box(MAT.panel, 0, top - shelfT / 2, (bodyBack + bodyFront) / 2, bodyW, shelfT, bodyD, 0.008, 0.42);
  const levels = Array.from({ length: 5 }, (_, i) => bottom + (top - bottom) * i / 4);
  for (const level of levels.slice(0, 4)) {
    box(MAT.panel, 0, level + shelfT / 2, (bodyBack + bodyFront) / 2, bodyW, shelfT, bodyD, 0.006, 0.4);
    plainBox(MAT.panel, 0, level + shelfT / 2, bodyFront - 0.006, bodyW, 0.012, 0.012, { uv: 0.48 });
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
    ringHandle(look.wheel.xs[i], look.wheel.y, look.wheel.front, look.wheel.radius, bodyFront);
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
  const look = originalLook(row);
  if (short.includes('stepped-shelf')) stepped(row, code === '001' ? 3 : code === '002' ? 4 : 5);
  else archive(row, code === '001' ? 2 : code === '002' ? 3 : 4, look);
  const labelTexture = await labelAtlas();
  return { ...await makeMaterials(look, labelTexture), bake: { strength: 0.30 } };
}
