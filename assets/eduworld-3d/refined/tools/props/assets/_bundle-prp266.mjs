// Six library shelves. The original GLB supplies every structural panel, its own colour, and its castors.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { original, bounds } from './_bundle-prp266-source.mjs';
import { sharedTextures, BOOK_COLORS, BOOK_TILES, COVER_TILES, PAGE_TILE, FLAT_TILE, HANDLE_TILE, LABEL_TILES, BASKET_TILE, SCREW_TILE, PIN_TILE, CARD_TILE, INVENTORY_TILE } from './_bundle-prp266-art.mjs';

const soft = { seg: 1, res: 4, uv: 0.7 };

export default async function make(row) {
  const source = original(row), kind = Number(row.short.match(/bookshelf-(\d+)/)[1]);
  const materials = [], materialMap = new Map();
  function material(name, color, wood = false) {
    const key = `${wood}:${color.join(',')}`;
    if (materialMap.has(key)) return materialMap.get(key);
    const index = materials.length;
    materials.push({ name, texture: wood ? 0 : 1, color: [...color, 1] });
    materialMap.set(key, index); return index;
  }
  const paint = (name, color) => material(name, color.map(v => v / 255));
  const BOOK = BOOK_COLORS.map((c, i) => paint(`Book cloth ${i}`, c));
  const IVORY = paint('Ivory paper and bookend coating', PALETTE.ivory);
  const BRASS = paint('Brass hardware', PALETTE.brass), STEEL = paint('Axle metal', PALETTE.steel);
  const POT = paint('Terracotta pot', PALETTE.clay), LEAF = paint('Sage leaves', PALETTE.sage), LEAF2 = paint('Mint leaves', PALETTE.mint);
  const SOIL = material('Potting soil', WOODS.walnut.base.map(v => v / 255), true);
  const BASKET = paint('Woven storage basket', PALETTE.sand);
  const ATLAS = materials.push({ name: 'Shared illustrated books, cloth spines and page edges', texture: 2 }) - 1;
  const DETAIL = materials.push({ name: 'Shared Korean labels, basket weave and fittings', texture: 3 }) - 1;
  const atlas = (mat, tile, x, y, z, w, h, facing = '+z') => {
    const part = decal(mat, x, y, z, w, h, facing), height = mat === ATLAS ? 512 : 256;
    const [u, v, tw, th] = tile;
    for (let i = 0; i < part.uvs.length; i += 2) {
      part.uvs[i] = (u + 0.8 + part.uvs[i] * (tw - 1.6)) / 512;
      part.uvs[i + 1] = (v + 0.8 + part.uvs[i + 1] * (th - 1.6)) / height;
    }
    return part;
  };
  const group = (start, operation) => allParts().slice(start).forEach(operation);
  const mirror = (start, x, z, side) => {
    if (side < 0) group(start, p => transform(p, { rotY: 180, about: [x, 0, z] }));
  };
  const panelMaterials = source.panels.map((p, i) => {
    const wood = p.size[1] > 0.1 && p.color[0] > p.color[1] * 1.15;
    const mat = material(`Original panel ${i}: ${wood ? 'warm wood' : 'original finish'}`, p.color, wood);
    roundedBox(mat, ...p.center, ...p.size, Math.min(0.009, ...p.size.map(v => v * 0.22)), soft);
    return mat;
  });
  for (const castor of source.castors) {
    const mat = material('Original castor colour', castor.color);
    allParts().push({ ...castor, material: mat });
  }

  function upright(x, bottom, front, width, height, depth, index, side = 1, leaning = 0, cover = false) {
    const start = allParts().length, z = side * (front - depth / 2), y = bottom + height / 2, color = index % 8;
    roundedBox(BOOK[color], x, y, z, width, height, depth, 0.005, soft);
    if (cover) atlas(ATLAS, COVER_TILES[index % 4], x, y, z + depth / 2 + 0.00025, width - 0.006, height - 0.006);
    else atlas(ATLAS, BOOK_TILES[color], x, y, z + depth / 2 + 0.00025, width - 0.0025, height - 0.004);
    atlas(ATLAS, PAGE_TILE, x + width / 2 + 0.0002, y, z - 0.004, depth - 0.016, height - 0.014, '+x');
    atlas(ATLAS, PAGE_TILE, x - width / 2 - 0.0002, y, z - 0.004, depth - 0.016, height - 0.014, '-x');
    atlas(ATLAS, PAGE_TILE, x, bottom + height + 0.0002, z - 0.004, width - 0.007, depth - 0.016, 'up');
    mirror(start, x, z, side);
    if (leaning) group(start, p => transform(p, { rotZ: leaning, about: [x, bottom, z], move: [0, width / 2 * Math.sin(Math.abs(leaning) * Math.PI / 180), 0] }));
    return width;
  }
  function flatStack(x, bottom, front, width, side, seed, count = 2) {
    for (let i = 0; i < count; i++) {
      const depth = 0.15, height = 0.026 + (i % 2) * 0.007, z = side * (front - depth / 2 - i * 0.005), start = allParts().length;
      const w = width - i * 0.014, y = bottom + height / 2;
      roundedBox(BOOK[(seed + i) % 8], x + i * 0.004, y, z, w, height, depth, 0.004, soft);
      atlas(ATLAS, PAGE_TILE, x + i * 0.004, y, z + depth / 2 + 0.0002, w - 0.012, height - 0.009);
      atlas(ATLAS, FLAT_TILE, x + i * 0.004, bottom + height + 0.0002, z, w - 0.006, depth - 0.006, 'up');
      mirror(start, x, z, side);
      bottom += height;
    }
    // A cloth bookmark emerging from the top book, entirely supported by the stack.
    box(BOOK[(seed + 3) % 8], x + width * 0.2, bottom + 0.0008, side * (front - 0.07), 0.012, 0.0015, 0.12);
  }
  function bookend(x, bottom, front, side, accent = IVORY) {
    const depth = 0.13, z = side * (front - depth / 2);
    roundedBox(accent, x, bottom + 0.064, z, 0.008, 0.128, depth, 0.002, soft);
    box(accent, x - 0.025, bottom + 0.004, z, 0.058, 0.008, depth);
    atlas(DETAIL, PIN_TILE, x + 0.0043, bottom + 0.091, z + 0.012, 0.017, 0.017, '+x');
  }
  function basket(x, bottom, front, width, side) {
    const height = 0.16, depth = 0.19, z = side * (front - depth / 2), start = allParts().length;
    roundedBox(BASKET, x, bottom + height / 2, z, width, height, depth, 0.012, soft);
    atlas(DETAIL, BASKET_TILE, x, bottom + height / 2, z + depth / 2 + 0.0003, width - 0.008, height - 0.008);
    box(IVORY, x, bottom + height - 0.009, z, width - 0.009, 0.012, depth - 0.006);
    mirror(start, x, z, side);
  }
  function plant(x, bottom, front, side) {
    const z = side * (front - 0.065), r = 0.042, stemTop = bottom + 0.18;
    cylinder(POT, x, bottom + 0.034, z, r, 0.068, { seg: 8, bevel: 0.004, res: 1 });
    cylinder(SOIL, x, bottom + 0.0685, z, r * 0.82, 0.003, { seg: 8, res: 1 });
    box(SOIL, x, (stemTop + bottom + 0.065) / 2, z, 0.004, stemTop - bottom - 0.065, 0.004);
    for (let i = 0; i < 5; i++) {
      const positions = [0, 0, 0, -0.019, 0.03, 0, 0, 0.063, 0, 0.019, 0.03, 0, 0, 0.03, 0.007, 0, 0.03, -0.006];
      const normals = [0, -0.3, 0.95, -0.7, 0, 0.7, 0, 0.4, 0.91, 0.7, 0, 0.7, 0, 0, 1, 0, 0, -1];
      const indices = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5];
      const leaf = { material: i % 2 ? LEAF : LEAF2, positions, normals, uvs: [0.5, 1, 0, 0.5, 0.5, 0, 1, 0.5, 0.5, 0.5, 0.5, 0.5], indices, box: bounds(positions) };
      allParts().push(leaf);
      transform(leaf, { rotY: i * 74, rotZ: i % 2 ? 48 : -43, move: [x, bottom + 0.086 + i * 0.018, z] });
    }
  }

  const bays = [];
  function bay(index, left, right, topIndex, side = 1, backOverride) {
    const p = source.panels[index], top = source.panels[topIndex].min[1];
    bays.push({ index, left, right, bottom: p.max[1], top, side, front: side > 0 ? p.max[2] : -p.min[2], back: backOverride ?? p.min[2] + 0.026 });
  }
  if (kind === 1) for (const [l, r] of [[source.panels[0].max[0], source.panels[6].min[0]], [source.panels[6].max[0], source.panels[1].min[0]]]) {
    bay(2, l, r, 3); bay(3, l, r, 4);
  }
  if (kind === 2) for (let i = 2; i < 7; i++) bay(i, source.panels[0].max[0], source.panels[1].min[0], i + 1);
  if (kind === 3) for (let bank = 0; bank < 3; bank++) for (let level = 0; level < 2; level++) {
    const i = bank * 6; bay(i + 2 + level, source.panels[i].max[0], source.panels[i + 1].min[0], i + 3 + level);
  }
  if (kind === 4) for (const [l, r] of [[source.panels[0].max[0], source.panels[7].min[0]], [source.panels[7].max[0], source.panels[8].min[0]], [source.panels[8].max[0], source.panels[1].min[0]]]) {
    for (let i = 2; i < 5; i++) bay(i, l, r, i + 1);
  }
  if (kind === 5) for (const side of [1, -1]) for (let i = 2; i < 5; i++) bay(i, source.panels[0].max[0], source.panels[1].min[0], i + 1, side, 0.0175);
  if (kind === 6) {
    for (let i = 2; i < 6; i++) bay(i, source.panels[0].max[0], source.panels[1].min[0], i + 1);
    for (let i = 10; i < 14; i++) bay(i, source.panels[8].max[0], source.panels[9].min[0], i + 1);
  }

  for (let i = 0; i < bays.length; i++) {
    const b = bays[i], width = b.right - b.left, height = b.top - b.bottom;
    const front = b.front - 0.032, depth = Math.min(0.18, (b.front - b.back) * 0.74), mode = (i + kind) % 5;
    const narrow = width < 0.34, tallDisplay = kind === 3 && height > 0.4;
    const count = narrow ? 2 : tallDisplay ? 2 : width > 0.9 ? 5 : width > 0.7 ? 4 : 3;
    let cursor = b.left + 0.027;
    const baseHeight = Math.min(tallDisplay ? 0.32 : 0.25, height * 0.78);
    for (let j = 0; j < count; j++) {
      const bw = narrow ? 0.035 + j * 0.006 : 0.037 + ((j + i) % 4) * 0.008;
      const bh = baseHeight * (0.79 + ((j * 3 + i) % 5) * 0.045);
      const leaning = !narrow && i % 2 && j === count - 1 ? 5.5 : 0;
      if (leaning) cursor += 0.014;
      upright(cursor + bw / 2, b.bottom, front - (j % 3) * 0.004, bw, bh, depth - (j % 2) * 0.012, i * 3 + j + kind, b.side, leaning);
      cursor += bw + 0.008;
    }
    bookend(cursor + 0.004, b.bottom, front, b.side, i % 2 ? BRASS : IVORY);
    const freeLeft = cursor + 0.025, freeRight = b.right - 0.027, freeWidth = freeRight - freeLeft;
    if (freeWidth > 0.115) {
      const x = (freeLeft + freeRight) / 2;
      if (mode === 0 && freeWidth > 0.19) basket(x, b.bottom, front, Math.min(0.25, freeWidth - 0.014), b.side);
      else if (mode === 1 && freeWidth > 0.12) plant(x, b.bottom, front - 0.017, b.side);
      else if (mode === 2 && freeWidth > 0.18) flatStack(x, b.bottom, front, Math.min(0.23, freeWidth - 0.014), b.side, i + kind, 2);
      else {
        const bw = Math.min(tallDisplay ? 0.185 : 0.155, freeWidth - 0.012), bh = Math.min(tallDisplay ? 0.3 : 0.245, height * 0.79);
        upright(x, b.bottom, front - 0.025, bw, bh, 0.024, i + kind, b.side, 0, true);
        box(BRASS, x, b.bottom + 0.008, b.side * (front - 0.013), bw + 0.006, 0.016, 0.021);
      }
    }
    if (width > 0.9 && i % 3 === 1) {
      const x = freeRight - 0.077, z = b.side * (front - 0.03);
      roundedBox(IVORY, x, b.bottom + 0.062, z, 0.14, 0.105, 0.009, 0.004, soft);
      atlas(DETAIL, CARD_TILE, x, b.bottom + 0.062, z + b.side * 0.0047, 0.134, 0.099, b.side > 0 ? '+z' : '-z');
      box(BRASS, x, b.bottom + 0.006, z, 0.15, 0.012, 0.045);
    }
    const p = source.panels[b.index], labelWidth = Math.min(0.18, width * 0.5), labelX = (b.left + b.right) / 2;
    atlas(DETAIL, LABEL_TILES[(i + kind) % 8], labelX, p.center[1], b.side * (b.front + 0.00025), labelWidth, 0.038, b.side > 0 ? '+z' : '-z');
    // Small shelf support sockets on both inner cheeks, just above the shelf surface.
    for (const [x, facing] of [[b.left + 0.0003, '+x'], [b.right - 0.0003, '-x']]) {
      atlas(DETAIL, PIN_TILE, x, b.bottom + 0.018, b.side * (front - 0.015), 0.013, 0.013, facing);
    }
  }

  // Front assembly screws are placed on the original wooden cheeks, rather than recolouring the shelf edges.
  for (let i = 0; i < source.panels.length; i++) {
    const p = source.panels[i];
    if (p.size[0] < 0.07 && p.size[1] > 0.5) {
      for (const y of [p.min[1] + 0.085, p.max[1] - 0.085]) atlas(DETAIL, SCREW_TILE, p.center[0], y, p.max[2] + 0.0002, 0.015, 0.015);
    }
  }
  if (kind === 5) {
    for (const x of [-0.5, 0.5]) for (const z of [-0.23, 0.23]) {
      cylinder(STEEL, x, 0.045, z, 0.011, 0.038, { axis: 'x', seg: 8, res: 1 });
    }
    for (const x of [-0.5, 0.5]) box(STEEL, x, 0.095, 0.258, 0.031, 0.014, 0.041);
    for (const side of [-1, 1]) {
      const x = side * (row.w / 2 + 0.00025), y = 0.98;
      atlas(ATLAS, HANDLE_TILE, x, y, 0, 0.2, 0.075, side > 0 ? '+x' : '-x');
      // A shallow raised lower lip makes the recessed grip readable from oblique room views.
      box(STEEL, x, y - 0.009, 0, 0.002, 0.009, 0.112);
    }
  } else {
    const feet = kind === 6 ? [0, 1, 8, 9] : kind === 3 ? [0, 1, 6, 7, 12, 13] : [0, 1];
    const felt = material('Discreet felt pads', PALETTE.warmGrey.map(v => v / 255));
    for (const index of feet) {
      const p = source.panels[index];
      for (const z of [p.min[2] + 0.04, p.max[2] - 0.04]) box(felt, p.center[0], 0.004, z, p.size[0] - 0.006, 0.008, 0.035);
    }
  }
  const backPanel = source.panels.find(p => p.size[2] < 0.04 && p.size[0] > 0.4);
  if (backPanel && kind !== 5) {
    atlas(DETAIL, INVENTORY_TILE, backPanel.center[0], 0.16, backPanel.min[2] - 0.0002, 0.2, 0.05, '-z');
  }
  if (kind !== 5) for (const p of source.panels.filter(p => p.size[2] < 0.04 && p.size[1] > 0.5)) {
    for (const x of [p.min[0] + 0.041, p.max[0] - 0.041]) for (const y of [p.min[1] + 0.065, p.max[1] - 0.065]) {
      atlas(DETAIL, SCREW_TILE, x, y, p.min[2] - 0.00022, 0.012, 0.012, '-z');
    }
    if (p.size[0] > 0.65) {
      const seam = material('Fine plywood back joint', p.color.map(v => v * 0.965), true);
      box(seam, p.center[0], p.center[1], p.min[2] - 0.00015, 0.0018, p.size[1] - 0.075, 0.0004);
    }
  }

  // Microscopic decal offsets are included in the final bounds, so the exported mesh is exactly catalog-sized.
  const parts = allParts(), complete = bounds(parts.flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / complete.size[k]);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - complete.min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      const normal = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = normal[k] / length;
    }
    p.box = bounds(p.positions);
    // The matte paint has no directional grain: share identical bevel vertices between its faces.
    // This retains the rounded silhouette and smooth normals without paying for planar UV seams.
    if (materials[p.material].texture === 1 && !p.decal) {
      const vertices = new Map(), positions = [], normals = [], uvs = [], remap = [];
      for (let i = 0; i < p.positions.length / 3; i++) {
        const key = [...p.positions.slice(i * 3, i * 3 + 3), ...p.normals.slice(i * 3, i * 3 + 3)].map(v => Math.round(v * 1e8)).join(',');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3);
          positions.push(...p.positions.slice(i * 3, i * 3 + 3)); normals.push(...p.normals.slice(i * 3, i * 3 + 3)); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
        }
        remap.push(vertices.get(key));
      }
      p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
    }
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds bundle budget`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.065 } };
}
