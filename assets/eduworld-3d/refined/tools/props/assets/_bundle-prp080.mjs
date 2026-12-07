import { box, cylinder } from '../../kit.mjs';
import { M, soft, finishes, print, screw, pull, routedDoor, cup, napkins, saucer, keyLock } from './_bundle-prp080-detail.mjs';

// Each entry was independently sampled from that model's source GLB COLOR_0.
// Main material factors in these originals are white; the actual palette is vertex data.
const SOURCES = {
  'interior-200-beverage-station-001-v1': { wood: [161,116,70], ivory: [214,200,170], door: [121,152,163], metal: [92,118,124], sx: 1, doors: 1, cubbies: 3 },
  'interior-200-beverage-station-003-v1': { wood: [161,116,70], ivory: [214,200,170], door: [171,128,146], metal: [92,118,124], sx: 1.06, doors: 3, cubbies: 5 },
  'interior-200-beverage-station-002-v1': { wood: [161,116,70], ivory: [214,200,170], door: [136,152,100], metal: [92,118,124], sx: 0.96, doors: 2, cubbies: 4 },
  'interior-200-mobile-hospitality-bar-001-v1': { wood: [161,116,70], ivory: [214,200,170], door: [121,152,163], metal: [92,118,124], rubber: [57,80,84], sx: 1, doors: 2 },
  'interior-200-mobile-hospitality-bar-003-v1': { wood: [161,116,70], ivory: [214,200,170], door: [171,128,146], metal: [92,118,124], rubber: [57,80,84], sx: 1.06, doors: 4 },
  'interior-200-mobile-hospitality-bar-002-v1': { wood: [161,116,70], ivory: [214,200,170], door: [136,152,100], metal: [92,118,124], rubber: [57,80,84], sx: 0.96, doors: 3 },
};

function cabinet(row, source, mobile) {
  const sx = source.sx, sz = row.d / (mobile ? 0.708 : 0.758);
  const W = mobile ? 1.25 * sx : row.w - 0.06 * sx;
  const bottom = mobile ? row.h - 0.87 : 0, top = mobile ? row.h - 0.06 : 0.82;
  const back = (mobile ? -0.314 : -0.349) * sz;
  const front = (mobile ? 0.286 : 0.311) * sz;
  const depth = front - back, cz = (front + back) / 2, wall = 0.045 * sx;
  const doorFace = (mobile ? 0.3155 : 0.3405) * sz, handleFront = row.d / 2;
  // The original wood carcass and ivory shelf edges remain on those same surfaces.
  for (const s of [-1, 1]) soft(M.WOOD, s * (W / 2 - wall / 2), (bottom + top) / 2, cz, wall, top - bottom, depth, 0.007, { res: 0.45 });
  soft(M.WOOD, 0, (bottom + top) / 2, back + 0.021 * sz, W - 0.006, top - bottom, 0.042 * sz, 0.005, { res: 0.4 });
  // Hidden internal panels use the kit's compact box; all exposed edges stay rounded.
  for (const y of [bottom + 0.0225, (bottom + top) / 2, top - 0.0225]) box(M.IVORY, 0, y, cz, W - 0.006, 0.045, depth - 0.006);
  for (let i = 1; i < source.doors; i++) box(M.WOOD, -W / 2 + i * W / source.doors, (bottom + top) / 2, cz + 0.025 * sz, wall, top - bottom, depth - 0.05 * sz);
  const pitch = W / source.doors, gap = 0.025 * sx;
  for (let i = 0; i < source.doors; i++) {
    const x = -W / 2 + pitch * (i + 0.5), dh = top - bottom - 0.025;
    const dw = pitch - gap, y = (bottom + top) / 2;
    soft(M.DOOR, x, y, doorFace - 0.0175 * sz, dw, dh, 0.035 * sz, 0.009, { res: 0.6 });
    routedDoor(x, y, doorFace, dw, dh);
    const hx = x + dw * 0.28;
    pull(hx, y, doorFace, handleFront, mobile && source.doors === 4 ? 0.1294 : 0.15, 0.016 * sx);
    keyLock(hx - 0.032, y + 0.13, doorFace + 0.0012);
    print(9 + i, x, top - 0.1, doorFace + 0.0009, Math.min(0.088, dw * 0.3), 0.025);
    // Visible hinge knuckles and their pin seams, at the original left hinge edge.
    for (const hy of [bottom + 0.14, top - 0.14]) {
      cylinder(M.METAL, x - dw / 2 + 0.007, hy, doorFace + 0.003, 0.0048, 0.034, { seg: 8, res: 5 });
    }
  }
  // Original exposed rear shelf-edge joints: ivory, never a colored rear panel.
  for (const y of [bottom + 0.046, (bottom + top) / 2, top - 0.046]) {
    soft(M.IVORY, 0, y, back - 0.001, W - 0.07, 0.005, 0.003, 0.001);
  }
  for (const s of [-1, 1]) {
    const x = s * W / 2;
    // Restore the original ivory shelf joint visible across each wooden end panel.
    soft(M.IVORY, x, (bottom + top) / 2, cz, 0.003, 0.018, depth - 0.014, 0.0013);
    for (const y of [bottom + 0.085, top - 0.085]) screw(x + s * 0.001, y, back + 0.095, s > 0 ? '+x' : '-x');
  }
  return { W, bottom, top, back, front, doorFace, sz, sx };
}

function beverageStation(row, source) {
  const c = cabinet(row, source, false), { sx, sz, back } = c;
  const topZ = -0.019 * sz;
  soft(M.IVORY, 0, 0.845, topZ, row.w, 0.05, 0.72 * sz, 0.014, { seg: 2, res: 0.55 });
  const UW = 1.4 * sx, ub = -0.324 * sz, uf = -0.074 * sz, ud = uf - ub;
  const uy0 = 0.87, uy1 = row.h, th = 0.045;
  // Upper organizer: wood back and dividers, ivory top and lower shelf.
  soft(M.WOOD, 0, (uy0 + uy1) / 2, ub + 0.012 * sz, UW, uy1 - uy0, 0.024 * sz, 0.005, { res: 0.5 });
  for (let i = 0; i <= source.cubbies; i++) {
    const x = -UW / 2 + 0.0225 * sx + i * (UW - 0.045 * sx) / source.cubbies;
    const inset = i > 0 && i < source.cubbies ? 0.026 * sz : 0;
    soft(M.WOOD, x, (uy0 + uy1) / 2, (ub + uf + inset) / 2, 0.045 * sx, uy1 - uy0, ud - inset, 0.006, { res: 0.8 });
  }
  for (const y of [uy0 + th / 2, uy1 - th / 2]) soft(M.IVORY, 0, y, (ub + uf) / 2, UW, th, ud, 0.007, { res: 0.7 });
  const inside = UW - 0.045 * sx, cw = inside / source.cubbies, floor = uy0 + th;
  for (let i = 0; i < source.cubbies; i++) {
    const x = -inside / 2 + cw * (i + 0.5);
    print([1, 2, 3, 4, 8][i], x, floor - 0.022, uf + 0.0011, Math.min(cw - 0.04, 0.18), 0.034);
    if (i === 0) {
      for (let k = 0; k < 3; k++) cup(x, floor + k * 0.016, (ub + uf) / 2, Math.min(0.044, cw * 0.22), 0.065);
    } else if (i === 1) {
      for (const s of [-1, 1]) {
        const bx = x + s * Math.min(0.047, cw * 0.18), bz = ub + 0.115 * sz;
        soft(M.IVORY, bx, floor + 0.073, bz, Math.min(0.083, cw * 0.32), 0.146, 0.09, 0.004);
        print(14, bx, floor + 0.085, bz + 0.0455, Math.min(0.074, cw * 0.29), 0.022);
      }
    } else if (i === 2) {
      napkins(x, floor, ub + 0.12 * sz, Math.min(0.16, cw - 0.07), 0.13 * sz);
    } else if (i === 3) {
      soft(M.IVORY, x, floor + 0.037, ub + 0.13 * sz, Math.min(0.15, cw - 0.06), 0.074, 0.1, 0.006);
      for (let k = -1; k <= 1; k++) soft(M.WOOD, x + k * 0.026, floor + 0.095, ub + 0.13 * sz, 0.008, 0.08, 0.008, 0.002);
    } else {
      cup(x, floor, ub + 0.13 * sz, 0.04, 0.075);
    }
  }
  // A service tray sits on the free front portion of the existing countertop.
  const trayX = -row.w * 0.31, trayZ = 0.12 * sz;
  soft(M.WOOD, trayX, 0.881, trayZ, 0.29, 0.022, 0.19 * sz, 0.011);
  for (const s of [-1, 1]) {
    saucer(trayX + s * 0.065, 0.892, trayZ);
    cup(trayX + s * 0.065, 0.897, trayZ, 0.034, 0.062);
  }
  // Small countertop sign on the right, well below the original hutch height.
  const signX = row.w * 0.31;
  soft(M.WOOD, signX, 0.88, 0.075, 0.24, 0.02, 0.085, 0.006);
  soft(M.IVORY, signX, 0.95, 0.075, 0.225, 0.13, 0.016, 0.006);
  print(0, signX, 0.96, 0.0838, 0.205, 0.053);
  print(15, signX, 0.915, 0.0838, 0.19, 0.027);
  for (const x of [-UW / 2 + 0.02, UW / 2 - 0.02]) {
    for (const y of [0.96, 1.32]) screw(x, y, ub - 0.001, '-z');
  }
  print(5, 0, 0.7, back - 0.0026, 0.24, 0.052, '-z');
}

function mobileBar(row, source) {
  const c = cabinet(row, source, true), { sx, sz, bottom, top, back, W } = c;
  soft(M.WOOD, 0, row.h - 0.03, -0.014 * sz, row.w, 0.06, 0.68 * sz, 0.017, { seg: 2, res: 0.55 });
  // Four original caster locations; round tires, separate hubs, forks and brakes.
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const x = s * 0.545 * sx, z = (t < 0 ? -0.234 : 0.206) * sz;
    cylinder(M.RUBBER, x, 0.044, z, 0.044, 0.036 * sx, { axis: 'x', seg: 12, res: 5 });
    cylinder(M.METAL, x + s * 0.019 * sx, 0.044, z, 0.019, 0.003, { axis: 'x', seg: 10, res: 5 });
    soft(M.METAL, x, 0.107, z, 0.024 * sx, 0.064, 0.035 * sz, 0.004);
    soft(M.METAL, x, bottom + 0.001, z, 0.065 * sx, 0.01, 0.07 * sz, 0.004);
    if (t > 0) soft(M.METAL, x, 0.074, z + 0.036 * sz, 0.032 * sx, 0.009, 0.044 * sz, 0.003);
  }
  // Low corner bumpers protect the cabinet while moving between tables.
  for (const s of [-1, 1]) {
    soft(M.RUBBER, s * (W / 2 - 0.006), bottom + 0.027, 0.27 * sz, 0.018, 0.036, 0.055, 0.007);
  }
  print(6, 0, top - 0.12, back - 0.0026, 0.21, 0.05, '-z');
  print(7, W / 2 + 0.0015, bottom + 0.17, 0.04, 0.17, 0.042, '+x');
  // Subtle inset end handles: hardware stays inside the existing top's overhang.
  for (const s of [-1, 1]) {
    soft(M.METAL, s * (W / 2 + 0.008), top - 0.105, -0.03, 0.014, 0.022, 0.22, 0.006);
  }
}

export default async function make(row) {
  const source = SOURCES[row.short];
  if (!source) throw Error('Unexpected prp080 asset ' + row.short);
  const result = await finishes(source);
  if (row.short.includes('beverage-station')) beverageStation(row, source);
  else mobileBar(row, source);
  return result;
}
