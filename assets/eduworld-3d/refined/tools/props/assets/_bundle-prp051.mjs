// Six library props; variant numbers come from the asset suffix because --asset sets row.variant to zero.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { M, ATLAS, cardRect, print, materialsFor } from './_bundle-prp051-materials.mjs';

const small = { seg: 1, res: 2, uv: 0.5 };
const large = { seg: 2, res: 0.24, uv: 1.1 };
const rb = (m, x, y, z, w, h, d, r = 0.004, o = small) => roundedBox(m, x, y, z, w, h, d, r, o);

// A bent metal drawer pull, with an actual open gap and smoothly joined elbows (48 vertices).
function pull(x, y, face, end, width) {
  const a = width / 2, b = 0.006, radius = 0.0034;
  const path = [[-a, face], [-a, end - b], [-a + b, end], [a - b, end], [a, end - b], [a, face]];
  const positions = [], normals = [], uvs = [], indices = [], rings = 8;
  for (let i = 0; i < path.length; i++) {
    const before = path[Math.max(0, i - 1)], after = path[Math.min(path.length - 1, i + 1)];
    const horizontal = i === 2 || i === 3;
    const dx = horizontal ? 1 : after[0] - before[0], dz = horizontal ? 0 : after[1] - before[1], len = Math.hypot(dx, dz);
    for (let j = 0; j < rings; j++) {
      const t = j * Math.PI * 2 / rings, sy = Math.cos(t), sz = Math.sin(t);
      const n = [sz * dz / len, sy, -sz * dx / len];
      positions.push(x + path[i][0] + n[0] * radius, y + n[1] * radius, path[i][1] + n[2] * radius);
      normals.push(...n); uvs.push(i / 6, j / rings);
      if (i < path.length - 1) { const k = i * rings + j, next = i * rings + (j + 1) % rings; indices.push(k, next + rings, next, k, k + rings, next + rings); }
    }
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material: M.metal, positions, normals, uvs, indices, box: { min, max } });
}

function screw(x, y, z, size = 0.008, facing = '+z') {
  print(ATLAS.screw, x, y, z, size, size, facing);
}

function lockButton(x, y, z) {
  const positions = [], normals = [], uvs = [], indices = [], r = 0.006;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + c * r, y + s * r, z + 0.004);
    normals.push(0, 0, 1); uvs.push(c * 0.5 + 0.5, s * 0.5 + 0.5);
  }
  for (let i = 1; i < 5; i++) indices.push(0, i, i + 1);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    for (const d of [0, 0.004]) { positions.push(x + c * r, y + s * r, z + d); normals.push(c, s, 0); uvs.push(i / 6, d / 0.004); }
    const k = 6 + i * 2, n = 6 + ((i + 1) % 6) * 2; indices.push(k, n, n + 1, k, n + 1, k + 1);
  }
  allParts().push({ material: M.metal, positions, normals, uvs, indices, box: { min: [x - r, y - r, z], max: [x + r, y + r, z + 0.004] } });
  print(ATLAS.lock, x, y, z + 0.0042, 0.006, 0.008);
}

function catalogue({ w: W, d: D, h: H }, variant) {
  const cols = [4, 5, 6][variant - 1], rows = 4, face = D / 2 - 0.034;
  const carcassFront = face - 0.026, back = -D / 2, depth = carcassFront - back;
  const pitch = (W - 0.048) / cols, rowH = (H - 0.06) / rows;
  // Continuous cabinet construction: birch cap, upright cheeks, recessed back and a low plinth.
  rb(M.wood, 0, H - 0.014, (back + carcassFront) / 2, W, 0.028, depth, 0.007);
  rb(M.wood, 0, 0.022, (back + carcassFront) / 2, W, 0.044, depth, 0.006);
  for (const s of [-1, 1]) rb(M.wood, s * (W / 2 - 0.0125), H / 2, (back + carcassFront) / 2, 0.023, H - 0.05, depth, 0.005);
  box(M.wood, 0, H / 2, back + 0.01, W - 0.04, H - 0.05, 0.016, { uv: 1 });
  // Shadow behind the grid, and pale wood dividers between each original drawer position.
  box(M.ink, 0, H / 2, carcassFront - 0.009, W - 0.047, H - 0.06, 0.018);
  for (let c = 1; c < cols; c++) box(M.wood, -W / 2 + 0.024 + c * pitch, H / 2, carcassFront + 0.006, 0.012, H - 0.055, 0.018);
  for (let r = 1; r < rows; r++) box(M.wood, 0, 0.03 + r * rowH, carcassFront + 0.006, W - 0.04, 0.014, 0.018);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -W / 2 + 0.024 + (c + 0.5) * pitch, y = 0.03 + (r + 0.5) * rowH;
    rb(M.paint, x, y, face - 0.012, pitch - 0.014, rowH - 0.016, 0.024, 0.007);
    const labelW = Math.min(0.143, pitch * 0.68), labelH = labelW * 0.375;
    // Raised metal card holder, printed category card, rod retainer, and two screw-mounted pull ends.
    box(M.metal, x, y + 0.063, face + 0.0015, labelW + 0.005, labelH + 0.004, 0.003);
    print(cardRect((3 - r) * cols + c), x, y + 0.063, face + 0.0033, labelW, labelH);
    const handleW = Math.min(0.102, pitch * 0.47), handleY = y - 0.009;
    pull(x, handleY, face + 0.001, D / 2 - 0.0034, handleW);
    for (const s of [-1, 1]) print(ATLAS.plate, x + s * handleW / 2, handleY, face + 0.0015, 0.013, 0.013);
    lockButton(x, y - 0.076, face + 0.001);
    // Small protective rubber buffers stay within the original drawer grid.
    for (const s of [-1, 1]) decal(M.rubber, x + s * (pitch / 2 - 0.024), y - rowH / 2 + 0.023, face + 0.0007, 0.006, 0.004, '+z');
  }
  // Rear board rebates and fasteners remain visible when the cabinet is placed away from a wall.
  for (let r = 1; r < 4; r++) {
    box(M.cream, 0, r * H / 4, back + 0.002, W - 0.045, 0.018, 0.004);
    for (const s of [-1, 1]) decal(M.cream, s * (W / 2 - 0.0005), r * H / 4, (back + carcassFront) / 2, depth - 0.016, 0.014, s > 0 ? '+x' : '-x');
  }
  for (const sx of [-1, 1]) for (const y of [0.07, H / 2, H - 0.07]) screw(sx * (W / 2 - 0.045), y, back + 0.0013, 0.009, '-z');
  print(ATLAS.service, W * 0.21, 0.14, back + 0.0012, 0.13, 0.065, '-z');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.rubber, sx * (W / 2 - 0.05), 0.005, sz * (depth / 2 - 0.04) - 0.03, 0.05, 0.01, 0.043);
  print(ATLAS.catalogue, W / 2 - 0.0004, H - 0.13, (back + carcassFront) / 2, 0.27, 0.051, '+x');
}

function closedBook(x, y, z, w, d, thickness, mat, angle = 0, cover = false) {
  const group = [];
  group.push(rb(mat, x, y + 0.002, z, w, 0.004, d, 0.0015));
  group.push(box(M.paper, x + 0.003, y + thickness / 2, z, w - 0.012, thickness - 0.006, d - 0.009));
  group.push(rb(mat, x, y + thickness - 0.002, z, w, 0.004, d, 0.0015));
  group.push(rb(mat, x - w / 2 + 0.004, y + thickness / 2, z, 0.008, thickness, d, 0.002));
  for (let i = 0; i < 2; i++) group.push(box(M.cream, x + 0.002, y + 0.005 + i * (thickness - 0.01), z + d / 2 - 0.003, w - 0.02, 0.0007, 0.001));
  if (cover) group.push(print(ATLAS.cover, x, y + thickness + 0.0003, z, w - 0.016, d - 0.016, 'up'));
  if (angle) for (const p of group) transform(p, { rotY: angle, about: [x, y, z] });
}

function pencilPoint(x, y, z) {
  for (const [mat, start, end, r0, r1] of [[M.wood, x, x - 0.012, 0.0035, 0.0011], [M.ink, x - 0.012, x - 0.017, 0.0011, 0.0001]]) {
    const positions = [], normals = [], uvs = [], indices = [], seg = 6;
    for (const [xx, r] of [[start, r0], [end, r1]]) for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a), slope = (r0 - r1) / (start - end), len = Math.hypot(slope, 1);
      positions.push(xx, y + c * r, z + s * r); normals.push(-slope / len, c / len, s / len); uvs.push(i / seg, xx / 0.1);
    }
    for (let i = 0; i < seg; i++) indices.push(i, i + seg + 2, i + 1, i, i + seg + 1, i + seg + 2);
    allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [end, y - r0, z - r0], max: [start, y + r0, z + r0] } });
  }
}

function carrel({ w: W, d: D, h: H }, variant) {
  const top = 0.74, deskT = 0.06, panelT = 0.035, bottom = 0.705, panelH = H - bottom;
  const legX = W / 2 - 0.071, legZ = D / 2 - 0.071, legTop = top - deskT;
  rb(M.wood, 0, top - deskT / 2, 0, W, deskT, D, 0.012, large);
  // Three high screens, open toward the reader at +z, with exposed birch edge banding.
  rb(M.paint, 0, bottom + panelH / 2, -D / 2 + panelT / 2 + 0.0015, W, panelH, panelT - 0.003, 0.009, large);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.019);
    rb(M.paint, x, bottom + panelH / 2, 0.008, 0.034, panelH, D - 0.016, 0.009, large);
    rb(M.wood, x, H - 0.005, 0.008, 0.038, 0.01, D - 0.017, 0.003);
    rb(M.wood, x, bottom + panelH / 2, D / 2 - 0.004, 0.038, panelH - 0.006, 0.008, 0.003);
  }
  rb(M.wood, 0, H - 0.005, -D / 2 + panelT / 2, W - 0.035, 0.01, panelT, 0.003);
  // Keep each variant's original lower support layout.
  if (variant === 3) {
    for (const s of [-1, 1]) {
      rb(M.frame, s * legX, legTop / 2, 0.004, 0.055, legTop, D - 0.1, 0.006, { seg: 1, res: 0.3, uv: 0.6 });
      for (const sz of [-1, 1]) rb(M.rubber, s * legX, 0.009, sz * legZ, 0.061, 0.018, 0.053, 0.004);
    }
    rb(M.frame, 0, 0.46, -D / 2 + 0.082, 2 * legX, 0.065, 0.039, 0.005);
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      rb(M.frame, sx * legX, (legTop + 0.018) / 2, sz * legZ, 0.042, legTop - 0.018, 0.042, 0.005, { seg: 1, res: 0.3, uv: 0.5 });
      rb(M.rubber, sx * legX, 0.009, sz * legZ, 0.046, 0.018, 0.046, 0.004);
    }
    if (variant === 2) {
      for (const sx of [-1, 1]) rb(M.frame, sx * legX, 0.13, 0, 0.036, 0.035, D - 0.1, 0.004);
      rb(M.frame, 0, 0.46, -D / 2 + 0.106, 2 * legX, 0.055, 0.042, 0.005);
    }
  }
  // Under-top rails and fixing bolts.
  rb(M.frame, 0, 0.661, -D / 2 + 0.068, W - 0.1, 0.035, 0.034, 0.004);
  for (const sx of [-1, 1]) {
    rb(M.frame, sx * legX, 0.661, 0, 0.034, 0.035, D - 0.105, 0.004);
    for (const sz of [-1, 1]) screw(sx * (W / 2 - 0.001), 0.777, sz * (D / 2 - 0.043), 0.009, sx > 0 ? '+x' : '-x');
    for (const y of [0.79, H - 0.05]) screw(sx * (W / 2 - 0.065), y, -D / 2 + 0.0018, 0.008, '-z');
    // Interior screen mounting brackets are visible above the desktop, away from the reader's wrists.
    rb(M.metal, sx * (W / 2 - 0.05), top + 0.018, -D / 2 + 0.075, 0.016, 0.036, 0.056, 0.003);
    screw(sx * (W / 2 - 0.06), top + 0.023, -D / 2 + 0.075, 0.007, sx > 0 ? '-x' : '+x');
  }
  print(ATLAS.service, W * 0.24, 0.805, -D / 2 + 0.0017, 0.112, 0.056, '-z');
  print(ATLAS.quiet, 0, H - 0.115, -D / 2 + panelT + 0.001, 0.32, 0.06);
  print(ATLAS.seats[variant - 1], W / 2 - 0.14, top + 0.0005, D / 2 - 0.046, 0.16, 0.04, 'up');
  // Open illustrated book and its spine, resting on the desktop, with a woven ribbon bookmark.
  const bx = -W * 0.095, bz = D * 0.1, bw = 0.355, bd = 0.24;
  rb(M.blue, bx, top + 0.003, bz, bw + 0.009, 0.006, bd + 0.009, 0.002);
  for (const s of [-1, 1]) {
    rb(M.paper, bx + s * bw / 4, top + 0.01, bz, bw / 2 - 0.003, 0.012, bd, 0.003);
    for (let i = 0; i < 2; i++) box(M.cream, bx + s * bw / 4, top + 0.007 + i * 0.003, bz + bd / 2 + 0.0002, bw / 2 - 0.012, 0.0006, 0.0008);
  }
  print(ATLAS.book, bx, top + 0.0164, bz, bw, bd, 'up');
  box(M.coral, bx + 0.005, top + 0.017, bz + bd / 2 - 0.026, 0.009, 0.001, 0.078);
  // Two stacked borrowed books behind the reader's right hand.
  const stackX = W * 0.31, stackZ = -D * 0.12;
  closedBook(stackX, top, stackZ, 0.185, 0.24, 0.025, M.green, -4);
  closedBook(stackX - 0.006, top + 0.025, stackZ + 0.003, 0.177, 0.225, 0.022, M.coral, 3, true);
  // Recessed pencil tray, a yellow pencil, eraser, and a little page note.
  rb(M.wood, -W * 0.31, top + 0.006, -D * 0.26, 0.215, 0.012, 0.058, 0.006);
  box(M.ink, -W * 0.31, top + 0.0121, -D * 0.26, 0.188, 0.001, 0.032);
  cylinder(M.metal, -W * 0.31, top + 0.017, -D * 0.26, 0.0035, 0.155, { axis: 'x', seg: 6, res: 1 });
  pencilPoint(-W * 0.31 - 0.0775, top + 0.017, -D * 0.26);
  rb(M.coral, -W * 0.31 + 0.084, top + 0.017, -D * 0.26, 0.012, 0.009, 0.009, 0.002);
  rb(M.cream, W * 0.29, top + 0.008, D * 0.16, 0.04, 0.016, 0.023, 0.004);
  print(ATLAS.note, -W * 0.31 + 0.025, top + 0.0004, D * 0.18, 0.061, 0.061, 'up');
  // A compact bag hook, inside the right screen so it cannot change the footprint.
  const hx = W / 2 - 0.05, hz = D / 2 - 0.094;
  rb(M.metal, hx, 0.87, hz, 0.03, 0.013, 0.013, 0.003);
  rb(M.metal, hx - 0.011, 0.847, hz, 0.012, 0.052, 0.012, 0.003);
  rb(M.metal, hx - 0.023, 0.825, hz, 0.032, 0.012, 0.012, 0.003);
  // Protective contact pads at the screen corners.
  for (const sx of [-1, 1]) rb(M.rubber, sx * (W / 2 - 0.05), top + 0.003, D / 2 - 0.035, 0.012, 0.006, 0.012, 0.002);
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  if (row.short.includes('card-catalogue')) catalogue(row, variant);
  else carrel(row, variant);
  return materialsFor(variant);
}
