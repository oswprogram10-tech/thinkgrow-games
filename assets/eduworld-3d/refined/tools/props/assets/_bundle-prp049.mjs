// Library bundle: keep the original 74 cm worktops, sloping bookrests, frame
// variants, and the two/three/four-bay, closed-back wooden book trucks.
import { allParts, soft, rod, box, stamp, screw, uprightBook, flatBook, bookend, transform, scaleXZ } from './_bundle-prp049-geometry.mjs';
import { M, materialsFor } from './_bundle-prp049-materials.mjs';

function readingDesk({ w: W, d: D, h: H }, variant) {
  const sx = W / 1.1, sz = D / 0.65, panel = variant === 2, braced = variant === 1;
  soft(M.birch, 0, 0.71, 0, W, 0.06, D, 0.018, { seg: 2, res: 0.28, uv: 1 });
  // The exposed lower laminate edge and a small inset front apron.
  for (const s of [-1, 1]) soft(M.oak, 0, 0.689, s * (D / 2 - 0.003), W - 0.055, 0.008, 0.004, 0.0015);
  soft(M.frame, 0, 0.665, D / 2 - 0.075 * sz, W - 0.15 * sx, 0.032, 0.023, 0.005);
  stamp('desk', 0, 0.665, D / 2 - 0.075 * sz + 0.0121, 0.186, 0.027, '+z');
  const lx = W / 2 - (panel ? 0.09 : braced ? 0.08 : 0.07) * sx;
  const lz = D / 2 - (braced ? 0.08 : 0.07) * sz;
  if (panel) {
    for (const s of [-1, 1]) {
      soft(M.frame, s * lx, 0.3475, 0, 0.055 * sx, 0.665, 0.57 * sz, 0.008, { res: 0.28 });
      soft(M.rubber, s * lx, 0.0075, 0, 0.058 * sx, 0.015, 0.56 * sz, 0.004);
      soft(M.accent, s * (lx + 0.028 * sx), 0.355, -0.20 * sz, 0.002, 0.54, 0.013, 0.0008);
      for (const z of [-0.21, 0.21]) screw(s * (lx + 0.029 * sx), 0.62, z * sz, s > 0 ? '+x' : '-x');
      stamp('tag' + variant, s * (lx + 0.0285 * sx), 0.53, 0.13 * sz, 0.13, 0.034, s > 0 ? '+x' : '-x');
    }
  } else {
    for (const x of [-lx, lx]) for (const z of [-lz, lz]) {
      soft(M.frame, x, 0.351, z, 0.045 * sx, 0.658, 0.045 * sz, 0.006, { res: 0.28 });
      soft(M.rubber, x, 0.011, z, 0.052 * sx, 0.022, 0.052 * sz, 0.005);
      soft(M.metal, x, 0.655, z, 0.052 * sx, 0.023, 0.052 * sz, 0.003);
      if (z > 0) screw(x, 0.626, z + 0.024 * sz, '+z');
      if (braced) soft(M.accent, x, 0.103, z, 0.050 * sx, 0.025, 0.050 * sz, 0.003);
    }
    if (braced) for (const x of [-lx, lx]) soft(M.frame, x, 0.13, 0, 0.045 * sx, 0.035, 0.55 * sz, 0.006);
  }
  if (panel || braced) {
    const z = -(panel ? 0.247 : 0.2145) * sz;
    soft(M.frame, 0, 0.4624, z, 2 * lx, panel ? 0.065 : 0.055, 0.04 * sz, 0.006);
    for (const s of [-1, 1]) screw(s * (lx - 0.035), 0.4624, z - 0.022 * sz, '-z');
  }
  // Exact original slopes: 25°, 30°, 35°, followed by catalog X/Z scaling.
  const angle = [25, 30, 35][variant], radians = angle * Math.PI / 180;
  const board = soft(M.oak, 0, 0, 0, 0.65, 0.04, 0.35, 0.008, { seg: 2, res: 0.3 });
  transform(board, { rotX: angle }); scaleXZ(board, sx, sz);
  const cy = H - board.box.max[1], cz = -0.12 * sz;
  transform(board, { move: [0, cy, cz] });
  const onBoard = (p) => {
    transform(p, { rotX: angle }); scaleXZ(p, sx, sz);
    return transform(p, { move: [0, cy, cz] });
  };
  for (const s of [-1, 1]) {
    const postTop = cy + (-0.02 + 0.08 * Math.sin(radians)) / Math.cos(radians);
    soft(M.frame, s * 0.25 * sx, (0.74 + postTop) / 2, -0.20 * sz, 0.025 * sx, postTop - 0.74, 0.025 * sz, 0.004);
    rod(M.metal, s * 0.25 * sx, postTop, -0.20 * sz, 0.012, 0.048 * sx, 'x', 10);
    onBoard(soft(M.metal, s * 0.25, -0.024, -0.06, 0.018, 0.008, 0.14, 0.003));
    onBoard(soft(M.accent, s * 0.24, 0.034, 0.122, 0.018, 0.026, 0.043, 0.005));
    onBoard(rod(M.brass, s * 0.24, 0.048, 0.123, 0.0035, 0.002, 'y', 8));
  }
  onBoard(soft(M.frame, 0, 0.030, 0.153, 0.56, 0.020, 0.021, 0.006));
  onBoard(stamp('angle', 0.263, 0.0205, -0.108, 0.095, 0.028));
  // A real open book, separated page blocks, a recessed gutter and a ribbon.
  onBoard(soft(M.books + (variant === 0 ? 2 : variant === 1 ? 1 : 0), 0, 0.024, 0.008, 0.444, 0.005, 0.248, 0.002));
  for (const s of [-1, 1]) {
    const page = soft(M.paper, s * 0.108, 0.031, 0.008, 0.212, 0.011, 0.229, 0.002, { uv: 0.18 });
    const face = stamp(s < 0 ? 'leftPage' : 'rightPage', s * 0.108, 0.0368, 0.008, 0.207, 0.225);
    for (const p of [page, face]) { transform(p, { rotZ: s * 3, about: [0, 0.026, 0] }); onBoard(p); }
  }
  onBoard(soft(M.birch, 0, 0.031, 0.008, 0.004, 0.008, 0.227, 0.001));
  onBoard(box(M.accent, 0.048, 0.043, 0.103, 0.012, 0.0015, 0.066));
  // A reading-log booklet, pencil groove, sharpened pencil and seat tag.
  flatBook(-0.35 * sx, 0.74, 0.165 * sz, 0.18 * sx, 0.145 * sz, 0.012, 3, -6, 'record');
  soft(M.ink, 0.37 * sx, 0.7405, 0.16 * sz, 0.023, 0.0015, 0.23 * sz, 0.0006);
  rod(M.books + 3, 0.37 * sx, 0.7455, 0.155 * sz, 0.0044, 0.15 * sz, 'z', 6);
  rod(M.metal, 0.37 * sx, 0.7455, 0.238 * sz, 0.0046, 0.016 * sz, 'z', 6);
  rod(M.books + 7, 0.37 * sx, 0.7455, 0.253 * sz, 0.0045, 0.014 * sz, 'z', 6);
  const tip = rod(M.oak, 0.37 * sx, 0.7455, 0.069 * sz, 0.0044, 0.022 * sz, 'z', 6);
  for (let i = 0; i < tip.positions.length; i += 3) {
    const t = (tip.positions[i + 2] - 0.058 * sz) / (0.022 * sz);
    tip.positions[i] = 0.37 * sx + (tip.positions[i] - 0.37 * sx) * t;
    tip.positions[i + 1] = 0.7455 + (tip.positions[i + 1] - 0.7455) * t;
  }
  rod(M.ink, 0.37 * sx, 0.7455, 0.059 * sz, 0.0014, 0.004 * sz, 'z', 6);
  stamp('tag' + variant, 0, 0.7408, 0.25 * sz, 0.13, 0.033);
}

function castors(W, D) {
  const sx = W / 1.05, sz = D / 0.58;
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const x = s * (W / 2 - 0.08 * sx), z = t * (D / 2 - 0.08 * sz);
    rod(M.rubber, x, 0.045, z, 0.045, 0.034 * sx, 'x', 12);
    for (const face of [-1, 1]) {
      if (face === s) rod(M.metal, x + face * 0.018 * sx, 0.045, z, 0.022, 0.003, 'x', 10);
      box(M.metal, x + face * 0.024 * sx, 0.083, z, 0.008, 0.069, 0.041);
    }
    rod(M.brass, x + s * 0.029 * sx, 0.045, z, 0.008, 0.003, 'x', 6);
    rod(M.metal, x, 0.115, z, 0.014, 0.025, 'y', 8);
    soft(M.metal, x, 0.127, z, 0.07, 0.014, 0.065, 0.003);
    if (t > 0) {
      const brake = soft(M.frame, x, 0.088, z + 0.037, 0.035, 0.012, 0.042, 0.004);
      transform(brake, { rotX: -13, about: [x, 0.088, z + 0.037] });
      for (let i = 0; i < 3; i++) box(M.rubber, x, 0.097 - i * 0.002, z + 0.031 + i * 0.008, 0.025, 0.001, 0.002);
    }
  }
}

function sortingBox(x, floor, z, variant) {
  soft(M.accent, x, floor + 0.055, z, 0.24, 0.11, 0.22, 0.008);
  box(M.ink, x, floor + 0.1104, z, 0.208, 0.001, 0.188);
  soft(M.paper, x, floor + 0.101, z, 0.18, 0.025, 0.16, 0.003);
  stamp('category3', x, floor + 0.059, z + 0.1105, 0.15, 0.035, '+z');
  soft(M.frame, x, floor + 0.087, z + 0.112, 0.073, 0.009, 0.005, 0.003);
  if (variant === 0) box(M.books + 1, x + 0.045, floor + 0.118, z, 0.03, 0.002, 0.13);
}

function fillBay(W, D, floor, clearance, bay, bays, variant) {
  const sx = W / 1.05, front = D / 2 - 0.06, count = bays === 4 ? 7 : 8;
  const direction = bays > 2 && bay % 2 ? -1 : 1;
  let cursor = -W / 2 + 0.076 * sx;
  const widths = [0.037, 0.044, 0.030, 0.040, 0.035, 0.046, 0.032, 0.039];
  for (let i = 0; i < count; i++) {
    const w = widths[(i + bay) % widths.length] * sx;
    const h = Math.min(0.315, clearance * (0.72 + ((i * 3 + bay) % 5) * 0.043));
    const d = Math.min(0.245, h * 0.58 + 0.09);
    uprightBook(direction * (cursor + w / 2), floor, front - (i % 3) * 0.006, w, h, d, (i + bay * 2 + variant) % 8, i === count - 1 ? -5 * direction : 0);
    cursor += w + 0.004;
  }
  bookend(direction * (cursor + 0.015), floor, front - 0.09, Math.min(0.13, clearance * 0.64), direction);
  const right = direction * W * 0.245;
  if (bay === 0 && bays === 2) sortingBox(right, floor, front - 0.13, variant);
  else {
    const n = 2;
    for (let i = 0; i < n; i++) flatBook(right + (i % 2) * 0.012, floor + i * 0.025, front - 0.115, (0.245 - i * 0.016) * sx, 0.205, 0.024, (bay + i + variant + 3) % 8, i === n - 1 ? -7 : 2);
  }
}

function bookTruck({ w: W, d: D, h: H }, variant) {
  const bays = [2, 3, 4][variant], bottom = 0.1278, bodyH = H - bottom, t = 0.045;
  // Side boards retain the original solid lower panels; eased finger openings
  // and flush push grips are built into their upper rails, within the footprint.
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.0225), lowTop = H - 0.14;
    soft(M.oak, x, (bottom + lowTop) / 2, 0, t, lowTop - bottom, D - 0.008, 0.008, { res: 0.3 });
    soft(M.oak, x, H - 0.035, 0, t, 0.07, D - 0.008, 0.008);
    const end = (D - 0.008 - 0.24) / 2;
    for (const z of [-1, 1]) soft(M.oak, x, H - 0.105, z * (0.12 + end / 2), t, 0.07, end, 0.006);
    rod(M.frame, x, H - 0.074, 0, 0.012, 0.224, 'z', 10);
    for (const z of [-0.103, 0.103]) rod(M.metal, x, H - 0.074, z, 0.014, 0.014, 'z', 8);
    // Protective edge strips and small joinery caps are visible from the front.
    soft(M.frame, x, (bottom + H) / 2, D / 2 - 0.008, 0.025, bodyH - 0.04, 0.016, 0.004);
    for (const y of [bottom + 0.065, H - 0.16]) screw(x, y, D / 2 - 0.0025, '+z');
  }
  soft(M.oak, 0, (bottom + H) / 2, -D / 2 + 0.0185, W - 0.04, bodyH, 0.025, 0.006, { res: 0.32 });
  for (let i = 0; i <= bays; i++) {
    const y = bottom + 0.0225 + (bodyH - 0.045) * i / bays - (i === bays ? 0.001 : 0);
    soft(M.birch, 0, y, 0, W, t, D - 0.008, 0.010, { seg: i === bays ? 2 : 1, res: 0.32, uv: 0.9 });
    soft(M.frame, 0, y - 0.009, D / 2 - 0.003, W - 0.062, 0.009, 0.003, 0.001);
    box(M.accent, 0, y, -D / 2 + 0.002, W - 0.06, 0.009, 0.004);
    if (i < bays) {
      stamp('category' + ((i + variant) % 4), -W * 0.27, y + 0.001, D / 2 - 0.0035, 0.154, 0.028, '+z');
      const floor = y + t / 2, clearance = (bodyH - t) / bays - t;
      fillBay(W, D, floor, clearance, i, bays, variant);
    }
  }
  castors(W, D);
  // Flush rear panel seams, cart identity and a dated maintenance sticker.
  stamp('back', 0, H - 0.0225 - (bodyH - t) / (bays * 2), -D / 2 + 0.0054, 0.34, 0.086, '-z');
  stamp('service', W * 0.25, bottom + 0.095, -D / 2 + 0.0054, 0.18, 0.060, '-z');
  for (const x of [-W / 2 + 0.073, W / 2 - 0.073]) for (const y of [bottom + 0.06, H - 0.09]) screw(x, y, -D / 2 + 0.004, '-z');
  // The maximum-height top stays useful and uncluttered, just as in the original.
  stamp('truck', 0, H - 0.0005, 0.04, 0.31, 0.085);
  for (const s of [-1, 1]) soft(M.accent, s * (W / 2 - 0.06), bottom + 0.015, D / 2 - 0.012, 0.09, 0.027, 0.016, 0.006);
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(00[123])-v1$/)[1]) - 1;
  const result = await materialsFor(variant);
  if (row.short.includes('bookrest-reading-desk')) readingDesk(row, variant);
  else if (row.short.includes('book-truck')) bookTruck(row, variant);
  else throw Error('Unexpected prp049 asset ' + row.short);
  return result;
}
