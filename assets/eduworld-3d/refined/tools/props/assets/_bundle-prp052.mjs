// The original 5x4 / 4x3 teaching grids and 2 / 4 / 3-door changing cabinets.
// Front is +z. Only the lower row has trays; care rails leave the front open.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { M, bundleMaterials } from './_bundle-prp052-materials.mjs';

const small = { seg: 1, res: 1, uv: 0.35 };
const rb = (m, x, y, z, w, h, d, r = 0.005, opts = small) => roundedBox(m, x, y, z, w, h, d, r, opts);
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 1 });

function upright(part) {
  for (let i = 0; i < part.uvs.length; i += 2) [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  return part;
}

function print(tile, x, y, z, w, h, facing = '+z', strip = false) {
  const p = decal(M.print, x, y, z, w, h, facing);
  const x0 = (tile % 4) * 128 + 4, y0 = Math.floor(tile / 4) * 128 + (strip ? 93 : 4);
  const tw = 120, th = strip ? 27 : 120;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (x0 + p.uvs[i] * tw) / 512;
    p.uvs[i + 1] = (y0 + p.uvs[i + 1] * th) / 512;
  }
  return p;
}

function screw(x, y, z, facing) {
  print(14, x, y, z, 0.009, 0.009, facing);
}

function book(x, base, z, h, mat, number, thickness = 0.027) {
  box(mat, x, base + h / 2, z, thickness, h, 0.103);
  box(M.ivory, x, base + h / 2, z - 0.004, thickness - 0.006, h - 0.012, 0.099);
  const p = decal(M.print, x, base + h / 2, z + 0.052, thickness, h, '+z');
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (384 + (number % 4) * 32 + 1 + p.uvs[i] * 30) / 512;
    p.uvs[i + 1] = (385 + p.uvs[i + 1] * 126) / 512;
  }
}

function teachingShelf({ w: W, d: D, h: H }, modular) {
  const columns = modular ? 5 : 4, levels = modular ? 4 : 3;
  const t = 0.045, pitch = W / columns, wall = W * 0.041;
  const back = -D / 2, front = D / 2 - D * 0.032;
  const depth = front - back, cz = (back + front) / 2;
  const centers = Array.from({ length: columns }, (_, i) => -W / 2 + pitch * (i + 0.5));
  const shelfY = Array.from({ length: levels + 1 }, (_, i) => i * (H - t) / levels);
  const frameOpts = { seg: 1, res: 0.38, uv: 0.8 };

  for (const sx of [-1, 1]) for (const z of [back + 0.055, front - 0.055]) {
    box(M.rubber, sx * (W / 2 - wall / 2), 0.004, z, wall - 0.006, 0.008, 0.044);
  }
  for (let i = 0; i <= columns; i++) {
    const x = i === 0 ? -W / 2 + wall / 2 : i === columns ? W / 2 - wall / 2 : -W / 2 + i * pitch;
    upright(rb(M.wood, x, (H + 0.008) / 2, cz, wall - (i === 0 || i === columns ? 0.001 : 0), H - 0.008, depth, 0.007, frameOpts));
  }
  for (let i = 0; i < levels; i++) {
    const lo = i === 0 ? 0.008 : shelfY[i] + t, hi = shelfY[i + 1];
    upright(box(M.wood, 0, (lo + hi) / 2, back + 0.0125, W - 0.01, hi - lo, 0.024, { uv: 0.8, res: 0.35 }));
  }
  for (const y of shelfY) {
    rb(M.ivory, 0, y + t / 2, cz, W, t, depth, 0.006, frameOpts);
    box(M.wood, 0, y + t / 2, front - 0.002, W - 0.015, 0.022, 0.004, { uv: 0.8 });
  }
  for (const sx of [-1, 1]) for (const y of shelfY) for (const z of [back + 0.052, front - 0.041]) {
    screw(sx * (W / 2 - 0.0002), y + 0.0225, z, sx > 0 ? '+x' : '-x');
  }

  // Shallow removable trays reproduce the original coloured lower lips.
  for (const [i, x] of centers.entries()) {
    const tw = pitch - wall - 0.020, trayBack = back + 0.043, lip = D / 2;
    const trayD = lip - trayBack, tc = (lip + trayBack) / 2;
    box(M.accent, x, 0.049, tc, tw, 0.008, trayD - 0.008);
    for (const sx of [-1, 1]) box(M.accent, x + sx * (tw / 2 - 0.005), 0.074, tc, 0.010, 0.044, trayD - 0.010);
    box(M.accent, x, 0.074, trayBack + 0.005, tw, 0.044, 0.010);
    rb(M.accent, x, 0.0715, lip - 0.0125, tw, 0.038, 0.024, 0.005);
    for (const sx of [-1, 1]) box(M.accent, x + sx * (tw / 4 + 0.014), 0.099, lip - 0.012,
      tw / 2 - 0.028, 0.017, 0.024);
    box(M.cloth, x, 0.0535, tc - 0.01, tw - 0.025, 0.001, trayD - 0.045, { uv: 0.2 });
    print(i, x, 0.072, lip - 0.0002, tw - 0.022, 0.027, '+z', true);
    print(i, x, shelfY[1] + t / 2, front + 0.0003, Math.min(0.14, tw), 0.024, '+z', true);
    // A few loose oversized learning pieces sit on the liners, visible above the lip.
    if (i % 2 === 0) {
      rb(M.mint, x - tw * 0.18, 0.084, 0.085, 0.045, 0.060, 0.049, 0.004);
      cyl(M.butter, x + tw * 0.21, 0.082, 0.072, 0.024, 0.056);
    } else {
      rb(M.peach, x, 0.087, 0.081, 0.070, 0.066, 0.054, 0.004);
    }
  }
  print(5, 0, H - t / 2, front + 0.0003, 0.19, 0.029, '+z', true);

  // Small, self-contained activities leave the majority of the cubbies open.
  const base = shelfY[1] + t, z = front - 0.095;
  for (const [i, x] of centers.entries()) {
    const boardW = Math.min(pitch - wall - 0.026, 0.19);
    box(M.wood, x, base + 0.007, z, boardW, 0.014, 0.18, { uv: 0.8 });
    if (i === 0) {
      for (const [n, dx] of [-0.043, 0.042].entries()) {
        if (n === 0) rb(M.peach, x + dx, base + 0.035, z, 0.050, 0.042, 0.052, 0.005);
        else cyl(M.mint, x + dx, base + 0.035, z, 0.027, 0.042);
        cyl(M.wood, x + dx, base + 0.065, z, 0.008, 0.019, 'y', 6);
      }
    } else if (i === 1) {
      for (const [n, dx] of [-0.043, 0.043].entries()) {
        cyl(M.wood, x + dx, base + 0.057, z, 0.0045, 0.086, 'y', 6);
        for (let k = 0; k <= n; k++) cyl(n ? M.blue : M.peach, x + dx, base + 0.024 + k * 0.020, z, 0.026, 0.020);
      }
    } else if (i === 2) {
      let y = base + 0.014;
      for (const [mat, width, h] of [[M.mint, 0.110, 0.034], [M.butter, 0.082, 0.031], [M.peach, 0.053, 0.031]]) {
        rb(mat, x, y + h / 2, z, width, h, 0.065, 0.005); y += h;
      }
    } else {
      box(M.ivory, x, base + 0.024, z, 0.11, 0.020, 0.13);
      print(3 + i % 2, x, base + 0.0343, z, 0.10, 0.11, 'up');
      box(M.blue, x, base + 0.043, z - 0.011, 0.084, 0.018, 0.098);
    }
  }
  const upperBase = shelfY[levels - 1] + t;
  for (let i = 0; i < Math.min(3, columns); i++) {
    const x = centers[i] - 0.025;
    book(x - 0.019, upperBase, 0.016, 0.126 + i * 0.009, M.blue, i);
    book(x + 0.016, upperBase, 0.012, 0.142 - i * 0.008, M.peach, i + 1);
    box(M.metal, x + 0.047, upperBase + 0.036, 0.004, 0.004, 0.072, 0.086);
  }
  for (let i = 0; i < 2; i++) {
    const x = centers[columns - 1 - i];
    print(i + 3, x, upperBase + 0.084, back + 0.0248, 0.105, 0.105);
    box(M.metal, x, upperBase + 0.135, back + 0.026, 0.023, 0.012, 0.003);
  }
  if (modular) {
    const middleBase = shelfY[2] + t, x = centers[0], cardX = centers[3];
    box(M.wood, x, middleBase + 0.006, z, 0.155, 0.012, 0.165, { uv: 0.8 });
    rb(M.mint, x - 0.032, middleBase + 0.034, z, 0.052, 0.044, 0.058, 0.005);
    cyl(M.peach, x + 0.034, middleBase + 0.034, z, 0.026, 0.044);
    box(M.wood, cardX, middleBase + 0.006, z, 0.155, 0.012, 0.165, { uv: 0.8 });
    for (let i = 0; i < 3; i++) box(i % 2 ? M.blue : M.ivory, cardX + i * 0.006,
      middleBase + 0.017 + i * 0.010, z - i * 0.006, 0.105, 0.010, 0.126);
    print(4, cardX + 0.012, middleBase + 0.0423, z - 0.012, 0.098, 0.117, 'up');
  }
  const backLabelY = (upperBase + shelfY[levels]) / 2;
  print(5, centers[columns - 2], backLabelY, back + 0.0002, 0.10, 0.10, '-z');
}

function changingTable({ w: W, d: D, h: H }, doors) {
  // The original footprint includes the handles. Its deck is offset 16.5 mm back.
  const sx = W / 0.91, sz = D / 0.683, sy = H / 0.97;
  const bodyW = 0.85 * sx, bodyD = 0.58 * sz, cz = -0.0165 * sz;
  const bodyFront = cz + bodyD / 2, bodyBack = cz - bodyD / 2;
  const deckFront = D / 2 - 0.033 * sz, deckBack = -D / 2;
  const wall = 0.045 * sx, pitch = bodyW / doors;
  const opts = { seg: 1, res: 0.34, uv: 0.8 };
  const Y = (y) => y * sy;

  for (const x of [-bodyW / 2 + wall / 2, bodyW / 2 - wall / 2]) for (const z of [bodyBack + 0.052, bodyFront - 0.05]) {
    rb(M.rubber, x, 0.004, z, 0.038 * sx, 0.008, 0.048 * sz, 0.003);
  }
  for (let i = 0; i <= doors; i++) {
    const x = i === 0 ? -bodyW / 2 + wall / 2 : i === doors ? bodyW / 2 - wall / 2 : -bodyW / 2 + i * pitch;
    upright(rb(M.wood, x, Y(0.404), cz, wall, Y(0.792), bodyD, 0.007, opts));
  }
  for (const y of [0.008, 0.3775, 0.755]) rb(M.ivory, 0, Y(y + (y === 0.008 ? 0.0185 : 0.0225)), cz,
    bodyW, Y(y === 0.008 ? 0.037 : 0.045), bodyD, 0.005, opts);
  for (const [lo, hi] of [[0.008, 0.3775], [0.4225, 0.8]]) {
    upright(box(M.wood, 0, Y((lo + hi) / 2), bodyBack + 0.011, bodyW - 0.005, Y(hi - lo), 0.022, { uv: 0.8, res: 0.35 }));
  }
  const doorZ = 0.2855 * sz, doorD = 0.035 * sz, face = doorZ + doorD / 2;
  const categories = doors === 2 ? [6, 8] : doors === 3 ? [6, 8, 10] : [6, 7, 8, 9];
  for (let i = 0; i < doors; i++) {
    const x = -bodyW / 2 + pitch * (i + 0.5), dw = pitch - 0.025 * sx;
    rb(M.accent, x, Y(0.4), doorZ, dw, Y(0.775), doorD, 0.008, opts);
    const hx = x + dw * 0.28, handleH = (0.224 - doors * 0.032) * sy;
    // Short standoffs and the original vertical pull on the right of each door.
    for (const hy of [-1, 1]) cyl(M.metal, hx, Y(0.4) + hy * (handleH / 2 - 0.010),
      face + 0.012 * sz, 0.006 * sx, 0.026 * sz, 'z', 6);
    cyl(M.metal, hx, Y(0.4), D / 2 - 0.007 * sx, 0.007 * sx, handleH);
    // The inset plate, exposed hinge tabs, and tiny numbered organisation labels.
    print(categories[i], x - dw * 0.09, Y(0.65), face + 0.0003, Math.min(0.104, dw * 0.58), Y(0.101));
    for (const hy of [0.14, 0.67]) {
      box(M.metal, x - dw / 2 + 0.008 * sx, Y(hy), face + 0.001, 0.014 * sx, Y(0.024), 0.002);
      screw(x - dw / 2 + 0.008 * sx, Y(hy), face + 0.0022, '+z');
    }
    box(M.ivory, x, Y(0.055), face + 0.0007, dw - 0.030 * sx, 0.008 * sy, 0.002);
  }
  // Thick washable deck and the original three-sided wooden guard, all below H.
  rb(M.ivory, 0, Y(0.84), cz, W, Y(0.08), 0.65 * sz, 0.012, { seg: 2, res: 0.34, uv: 0.6 });
  for (const side of [-1, 1]) upright(rb(M.wood, side * 0.43 * sx, Y(0.90), cz,
    0.045 * sx, Y(0.14), 0.65 * sz, 0.009, opts));
  rb(M.wood, 0, Y(0.90), -0.3165 * sz, 0.88 * sx, Y(0.14), 0.040 * sz, 0.008, opts);
  print(11, -0.055 * sx, Y(0.84), deckFront + 0.0003, 0.23 * sx, Y(0.046), '+z', true);
  for (const side of [-1, 1]) for (const y of [0.09, 0.4, 0.76]) for (const z of [bodyBack + 0.048, bodyFront - 0.040]) {
    screw(side * (bodyW / 2 + 0.0002), Y(y), z, side > 0 ? '+x' : '-x');
  }

  // Rounded pad, piped edges, webbing restraint, and a separate buckle.
  const px = -0.065 * sx, pz = -0.0065 * sz, pw = 0.62 * sx, pd = 0.49 * sz;
  rb(M.pad, px, Y(0.901), pz, pw, Y(0.042), pd, 0.018, { seg: 2, res: 0.32, uv: 0.35 });
  for (const side of [-1, 1]) {
    box(M.binding, px + side * (pw / 2 - 0.022), Y(0.9225), pz,
      0.003, Y(0.001), pd - 0.046, { uv: 0.15 });
    rb(M.pad, px + side * (pw / 2 - 0.036 * sx), Y(0.931), pz,
      0.040 * sx, Y(0.026), pd - 0.048, 0.012);
  }
  for (const end of [-1, 1]) box(M.binding, px, Y(0.9225), pz + end * (pd / 2 - 0.022),
    pw - 0.046, Y(0.001), 0.003, { uv: 0.15 });
  box(M.binding, px, Y(0.923), 0.035 * sz, pw - 0.120 * sx, Y(0.003), 0.026 * sz, { uv: 0.15 });
  // Short ribbons follow the two bolster profiles instead of passing through them.
  for (const side of [-1, 1]) {
    const cx = px + side * (pw / 2 - 0.036 * sx);
    const profile = [[-0.024, 0.9245], [-0.020, 0.933], [-0.008, 0.9448], [0.008, 0.9448], [0.020, 0.933], [0.024, 0.9245]];
    for (let i = 1; i < profile.length; i++) {
      const [ax, ay] = profile[i - 1], [bx, by] = profile[i];
      const x = cx + (ax + bx) / 2 * sx, y = Y((ay + by) / 2), z = 0.035 * sz;
      const dx = (bx - ax) * sx, dy = Y(by - ay);
      const p = decal(M.binding, x, y, z, Math.hypot(dx, dy), 0.026 * sz, 'up');
      transform(p, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI, about: [x, y, z] });
    }
  }
  rb(M.ink, px + 0.022 * sx, Y(0.927), 0.035 * sz, 0.034 * sx, Y(0.007), 0.035 * sz, 0.003);
  box(M.metal, px + 0.022 * sx, Y(0.931), 0.035 * sz, 0.014 * sx, Y(0.001), 0.021 * sz);

  // Wipes and a neat spare-nappy stack occupy the narrow side of the care tray.
  const supplyX = 0.325 * sx;
  rb(M.mint, supplyX, Y(0.904), -0.13 * sz, 0.103 * sx, Y(0.048), 0.136 * sz, 0.010);
  rb(M.ivory, supplyX, Y(0.930), -0.13 * sz, 0.054 * sx, Y(0.005), 0.075 * sz, 0.007);
  print(7, supplyX, Y(0.933), -0.13 * sz, 0.038 * sx, 0.050 * sz, 'up');
  rb(M.cloth, supplyX, Y(0.945), -0.13 * sz, 0.033 * sx, Y(0.024), 0.009 * sz, 0.004);
  for (let i = 0; i < 3; i++) {
    rb(M.cloth, supplyX, Y(0.888 + i * 0.014), 0.091 * sz,
      0.104 * sx, Y(0.016), 0.141 * sz, 0.006);
    box(M.blue, supplyX, Y(0.896 + i * 0.014), 0.091 * sz, 0.029 * sx, Y(0.001), 0.135 * sz);
  }

  // Towel rail is tucked inside the deck overhang; both the cloth and feet rest.
  const railX = bodyW / 2 + 0.013 * sx, towelZ = 0.025 * sz;
  for (const end of [-1, 1]) cyl(M.metal, bodyW / 2 + 0.006 * sx, Y(0.699), towelZ + end * 0.058 * sz,
    0.004, 0.018 * sx, 'x', 6);
  cyl(M.metal, railX, Y(0.699), towelZ, 0.005, 0.13 * sz, 'z');
  rb(M.cloth, railX + 0.003 * sx, Y(0.595), towelZ, 0.008 * sx, Y(0.204), 0.102 * sz, 0.003);
  box(M.binding, railX + 0.0072 * sx, Y(0.514), towelZ, 0.001, Y(0.009), 0.096 * sz);
  print(13, bodyW * 0.28, Y(0.66), bodyBack - 0.0002, 0.11, 0.036, '-z', true);
  // Flush back joinery gives the normally hidden face a finished construction.
  for (const y of [0.08, 0.73]) for (const x of [-bodyW / 2 + 0.055, bodyW / 2 - 0.055]) screw(x, Y(y), bodyBack - 0.0002, '-z');
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  const shelf = row.short.includes('teaching-tray-shelf');
  if (shelf) teachingShelf(row, variant === 3);
  else changingTable(row, variant === 1 ? 2 : variant === 2 ? 3 : 4);
  return bundleMaterials(shelf ? (variant === 3 ? PALETTE.lilac : PALETTE.sage)
    : variant === 1 ? PALETTE.sky : variant === 2 ? PALETTE.sage : PALETTE.blush,
  variant === 1 ? PALETTE.mint : variant === 2 ? PALETTE.butter : PALETTE.sky);
}
