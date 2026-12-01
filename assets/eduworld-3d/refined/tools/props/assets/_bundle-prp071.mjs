// Cube-shelf family: the original three columns and 3 / 4 / 5 rows, +z open,
// warm wood uprights/back, and ivory horizontal boards. All contents fit inside.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { SOURCES, M, makeMaterials } from './_bundle-prp071-materials.mjs';

// Continuous UVs let identical bevel vertices be shared, keeping the small
// rounded shapes well below the bundle's 6,000-position budget.
function soft(mat, x, y, z, w, h, d, radius = 0.005, seg = 1) {
  const p = roundedBox(mat, x, y, z, w, h, d, radius, { seg, res: 3 });
  const grainVertical = mat === M.WOOD && h > w && h > d;
  p.uvs = [];
  for (let i = 0; i < p.positions.length; i += 3) {
    const [px, py, pz] = p.positions.slice(i, i + 3);
    p.uvs.push(...(grainVertical ? [py / 1.4, (px + pz) / 1.4] : [(px + pz) / 0.7, py / 0.7]));
  }
  const seen = new Map(), positions = [], normals = [], uvs = [], remap = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const a = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
    const key = [...a, ...n, ...uv].map(v => v.toFixed(7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3);
      positions.push(...a); normals.push(...n); uvs.push(...uv);
    }
    remap.push(seen.get(key));
  }
  p.positions = positions; p.normals = normals; p.uvs = uvs;
  p.indices = p.indices.map(i => remap[i]);
  return p;
}

function atlas(part, u0, v0, u1, v1) {
  part.uvs = part.uvs.map((v, i) => i % 2 ? v0 + v * (v1 - v0) : u0 + v * (u1 - u0));
  return part;
}
function label(index, x, y, z, w, h, facing = '+z') {
  const u = (index % 4) / 4, v = 0.5 + Math.floor(index / 4) / 8;
  return atlas(decal(M.PRINT, x, y, z, w, h, facing), u + 0.002, v + 0.002, u + 0.248, v + 0.123);
}
function spine(index, x, y, z, w, h) {
  return atlas(decal(M.PRINT, x, y, z, w, h, '+z'), index / 8 + 0.001, 0.001, (index + 1) / 8 - 0.001, 0.499);
}

function book(x, bottom, front, w, h, d, colour, lean = 0) {
  const z = front - d / 2, y = bottom + h / 2;
  const made = [soft(M.FIRST_BOOK + colour, x, y, z, w, h, d, 0.003)];
  made.push(decal(M.PAPER, x, bottom + h + 0.0002, z - 0.003, w - 0.008, d - 0.015, 'up'));
  made.push(spine(colour, x, y, front + 0.00025, w - 0.001, h - 0.003));
  if (lean) {
    for (const p of made) transform(p, { rotZ: lean, about: [x, bottom, z] });
    const lift = bottom - made[0].box.min[1];
    for (const p of made) transform(p, { move: [0, lift, 0] });
  }
}

function bookend(x, bottom, front, depth, h) {
  soft(M.STEEL, x, bottom + h / 2, front - depth / 2, 0.007, h, depth, 0.002);
  box(M.STEEL, x - 0.017, bottom + 0.0025, front - depth / 2, 0.041, 0.005, depth);
  // The small dark slot is a stamped grip in the folded steel.
  decal(M.INK, x + 0.0036, bottom + h * 0.70, front - depth / 2, 0.035, 0.008, '+x');
}

function bookGroup(cx, bottom, front, free, cellWidth, rows, seed) {
  const count = rows === 5 ? 3 : 4;
  const widths = Array.from({ length: count }, (_, i) => 0.033 + ((i + seed) % 3) * 0.007);
  const maxH = Math.min(0.275, free * 0.76), depth = 0.17 + (seed % 2) * 0.014;
  const total = widths.reduce((a, b) => a + b, 0) + (count - 1) * 0.006;
  let x = cx - total / 2 - 0.008;
  for (let i = 0; i < count; i++) {
    const h = maxH * [0.88, 1, 0.81, 0.94][(i + seed) % 4];
    const lean = i === count - 1 && seed % 2 === 0 ? -6 : 0;
    book(x + widths[i] / 2, bottom, front - (i % 2) * 0.007, widths[i], h, depth - (i % 3) * 0.005, (seed + i) % 8, lean);
    x += widths[i] + 0.006;
    if (lean) x += h * Math.sin(Math.PI / 30);
  }
  bookend(Math.min(x + 0.006, cx + cellWidth / 2 - 0.028), bottom, front - 0.014, depth * 0.72, Math.min(0.12, free * 0.51));
}

function stack(cx, bottom, front, free, seed) {
  for (let i = 0; i < 2; i++) {
    const w = 0.225 - i * 0.018, h = 0.03 + (i % 2) * 0.006, d = 0.176;
    const x = cx + (i % 2 ? 0.009 : -0.006), z = front - d / 2, y = bottom + h / 2;
    const made = [soft(M.FIRST_BOOK + (seed + i) % 8, x, y, z, w, h, d, 0.003)];
    made.push(decal(M.PAPER, x, y, front + 0.00025, w - 0.012, h - 0.009, '+z'));
    made.push(decal(M.PAPER, x + w / 2 + 0.0002, y, z, d - 0.012, h - 0.009, '+x'));
    if (i === 1) {
      made.push(label(seed % 4, x, bottom + h + 0.00025, z, 0.115, 0.055, 'up'));
      // A fabric bookmark just peeks between the pages.
      made.push(box(M.FIRST_BOOK + 5, x + w * 0.24, y, front + 0.003, 0.012, 0.0015, 0.009));
    }
    for (const p of made) transform(p, { rotY: i % 2 ? -4 : 3, about: [x, y, z] });
    bottom += h;
  }
}

function displayBook(cx, bottom, front, free) {
  const w = 0.156, h = Math.min(0.235, free * 0.83), d = 0.026, z = front - 0.075;
  const made = [soft(M.FIRST_BOOK + 5, cx, bottom + h / 2, z, w, h, d, 0.003)];
  made.push(atlas(decal(M.PRINT, cx, bottom + h / 2, z + d / 2 + 0.0002, w - 0.005, h - 0.005, '+z'), 0.752, 0.752, 0.998, 0.998));
  made.push(decal(M.PAPER, cx + w / 2 + 0.0002, bottom + h / 2, z, d - 0.009, h - 0.012, '+x'));
  made.push(decal(M.PAPER, cx, bottom + h + 0.0002, z, w - 0.008, d - 0.008, 'up'));
  for (const p of made) transform(p, { rotX: -8, about: [cx, bottom, z] });
  const lift = bottom - made[0].box.min[1];
  for (const p of made) transform(p, { move: [0, lift, 0] });
  // Small folded display stand, mostly hidden behind the book.
  box(M.STEEL, cx, bottom + 0.0025, z - 0.025, w * 0.78, 0.005, 0.087);
  const brace = box(M.STEEL, cx, bottom + h * 0.26, z - 0.048, 0.008, h * 0.50, 0.008);
  transform(brace, { rotX: -21, about: [cx, bottom, z - 0.048] });
}

function storage(cx, bottom, front, free, cellWidth, secondary = false) {
  const mat = secondary ? M.FABRIC2 : M.FABRIC;
  const w = Math.min(0.282, cellWidth * 0.76), h = Math.min(0.185, free * 0.69), d = 0.225;
  const z = front - d / 2;
  soft(mat, cx, bottom + h / 2, z, w, h, d, 0.012);
  soft(mat, cx, bottom + h - 0.005, z, w + 0.006, 0.018, d + 0.006, 0.006);
  // A bound lid edge, corner stitching, and recessed finger pull.
  for (const sx of [-1, 1]) {
    const p = decal(M.PAPER, cx + sx * (w / 2 - 0.013), bottom + h * 0.46, front + 0.00025, 0.0012, h * 0.65, '+z');
    p.uvs = [0.01, 1, 0.04, 1, 0.04, 0, 0.01, 0];
  }
  soft(M.INK, cx, bottom + h - 0.043, front + 0.0005, 0.068, 0.016, 0.002, 0.005);
  box(M.STEEL, cx, bottom + h - 0.041, front + 0.0017, 0.052, 0.003, 0.002);
  label(secondary ? 4 : 12, cx, bottom + h * 0.34, front + 0.0018, w * 0.57, 0.041);
}

function leaf(mat, x, y, z, length, width, angle) {
  // A folded six-point leaf has a curved ridge, two pointed ends, and both faces.
  const positions = [0, 0, 0, length * 0.37, length * 0.10, -width / 2,
    length, length * 0.23, 0, length * 0.37, length * 0.10, width / 2,
    length * 0.44, length * 0.22, 0, length * 0.44, length * 0.04, 0];
  const indices = [], normals = positions.map(() => 0);
  for (let i = 0; i < 4; i++) indices.push(i, 4, (i + 1) % 4, i, (i + 1) % 4, 5);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const ab = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
    const ac = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(...normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= len;
  }
  const p = { material: mat, positions, normals, indices,
    uvs: positions.flatMap((v, i) => i % 3 ? [] : [v / length, positions[i + 2] / width]) };
  allParts().push(p);
  transform(p, { rotY: angle, move: [x, y, z] });
}

function plant(x, bottom, z, free) {
  const scale = Math.min(1, free / 0.28), ph = 0.074 * scale, r = 0.046 * scale;
  cylinder(M.POT, x, bottom + ph / 2, z, r, ph, { seg: 10, res: 3, bevel: 0.004 * scale });
  cylinder(M.POT, x, bottom + ph - 0.003 * scale, z, r * 1.08, 0.012 * scale, { seg: 10, res: 3 });
  cylinder(M.INK, x, bottom + ph + 0.003 * scale, z, r * 0.88, 0.003 * scale, { seg: 10, res: 3 });
  box(M.LEAF, x, bottom + ph + 0.055 * scale, z, 0.005 * scale, 0.11 * scale, 0.005 * scale);
  for (let i = 0; i < 5; i++) leaf(i % 2 ? M.LEAF2 : M.LEAF, x, bottom + ph + (0.02 + i * 0.021) * scale,
    z, (0.079 - i * 0.005) * scale, 0.037 * scale, [0, 165, 35, 205, 95][i]);
  label(2, x, bottom + ph * 0.5, z + r + 0.0002, 0.041 * scale, 0.025 * scale);
}

function screw(x, y, z, facing = '+z') {
  const sign = facing === '+z' ? 1 : -1;
  cylinder(M.STEEL, x, y, z, 0.0053, 0.0022, { axis: 'z', seg: 8, res: 3 });
  decal(M.INK, x, y, z + sign * 0.0012, 0.0065, 0.0012, facing);
}

const LAYOUTS = {
  3: [['box', 'books', 'stack'], ['books', 'display', 'books'], ['books', 'plant', 'box2']],
  4: [['books', 'box', 'stack'], ['stack', 'books', 'books'], ['books', 'plant', 'display'], ['books', 'books', 'box2']],
  5: [['box', 'books', 'stack'], ['books', 'stack', 'books'], ['display', 'books', 'box2'], ['books', 'plant', 'books'], ['books', 'stack', 'books']],
};

export default async function make(row) {
  const source = SOURCES[row.short];
  if (!source) throw new Error(`Missing independent original finish for ${row.short}`);
  const { w: W, d: D, h: H } = row, { rows, number } = source;
  const t = 0.045, tx = W / 30, backT = D * 0.11842105263157895;
  const step = (H - t) / rows, F = D / 2;
  const levels = Array.from({ length: rows + 1 }, (_, i) => i * step);

  // Full-width boards and the exact top/base footprint retain catalog dimensions.
  levels.forEach((bottom, i) => {
    const depth = i === 0 || i === rows ? D : D - 0.002;
    soft(M.IVORY, 0, bottom + t / 2, 0, W, t, depth, 0.006, i === 0 || i === rows ? 2 : 1);
    if (i > 0 && i < rows) {
      // Same-colour lipping lies inside the footprint, with its fine seam visible.
      box(M.IVORY, 0, bottom + t * 0.30, F - 0.0007, W - 0.015, 0.007, 0.0008);
      for (let c = 0; c < 3; c++) label((i + c + number) % 6,
        (c - 1) * W / 3, bottom + t / 2, F - 0.00015, 0.108, 0.029);
    }
  });

  // Continuous original uprights sit 0.4 mm behind the shelf fronts and ends.
  // This keeps their joins clean without repeating their hidden horizontal caps.
  for (const sx of [-1, 1]) {
    soft(M.WOOD, sx * (W / 2 - tx / 2 - 0.0006), H / 2, 0,
      tx - 0.0012, H - 2 * t, D - 0.0028, 0.005);
    soft(M.WOOD, sx * W / 6, H / 2, backT / 2 - 0.0007,
      tx, H - 2 * t, D - backT - 0.0014, 0.005);
  }
  soft(M.WOOD, 0, H / 2, -D / 2 + backT / 2 + 0.0007,
    W - tx * 2, H - 2 * t, backT - 0.0014, 0.004);

  for (let r = 0; r < rows; r++) {
    const bottom = levels[r] + t, top = levels[r + 1], h = top - bottom;

    // Shelf support pins sit immediately below the next board, inside the cases.
    if (r < rows - 1) for (const sx of [-1, 1]) {
      cylinder(M.STEEL, sx * (W / 2 - tx - 0.002), top - 0.010, F - 0.047,
        0.004, 0.006, { axis: 'x', seg: 6, res: 3 });
    }
    // A small metal joiner at each centre divider makes the reinforced frame
    // legible without changing the original warm-wood face.
    if (r < rows - 1) {
      soft(M.STEEL, 0, top - 0.010, F - 0.0032, 0.026, 0.030, 0.006, 0.003);
      screw(-0.006, top - 0.010, F - 0.007);
      screw(0.006, top - 0.010, F - 0.007);
    }

    for (let c = 0; c < 3; c++) {
      const cx = (c - 1) * W / 3, seed = number + r * 3 + c, front = F - 0.035;
      const free = h - 0.008, cellWidth = W / 3 - tx;
      switch (LAYOUTS[rows][r][c]) {
        case 'books': bookGroup(cx, bottom, front, free, cellWidth, rows, seed); break;
        case 'stack': stack(cx, bottom, front - 0.014, free, seed); break;
        case 'display': displayBook(cx, bottom, front, free); break;
        case 'box': storage(cx, bottom, front - 0.008, free, cellWidth); break;
        case 'box2': storage(cx, bottom, front - 0.008, free, cellWidth, true); break;
        case 'plant': plant(cx, bottom, 0, free); break;
      }
    }
  }

  for (const sx of [-1, 1]) for (const y of [0.112, H - 0.112]) {
    screw(sx * (W / 2 - tx / 2), y, F - 0.0013);
    screw(sx * (W / 2 - tx - 0.018), y, -D / 2 + 0.0013, '-z');
  }
  // A quiet inventory tag belongs on the solid back; the open front stays clear.
  label(7 + number, -W * 0.28, 0.105, -D / 2 + 0.0002, 0.135, 0.045, '-z');
  label(8 + number, W * 0.20, H * 0.82, -D / 2 + 0.0002, 0.205, 0.053, '-z');

  return { ...await makeMaterials(source), bake: { strength: 0.27, far: 0.16 } };
}
