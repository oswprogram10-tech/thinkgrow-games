// Bundle bld019, the open dioramas: the originals have a floor slab, back wall, two full-depth side walls, a roof over
// the back strip only and no front wall, so the rooms and their equipment show. These helpers build that open shell
// (cut wall edges, lighter inner walls, floor finish), the door bay at the entrance, the clerestory lantern and the
// small lab life inside. (Started from a copy of the bld018 open helpers; `gap` adds a pass-through in the left wall.)
import {
  box, cylinder, transform, place, bar, crop, decal, cellCrop, sticker, smallCrop, noteCrop, door, cylZ,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, SAND, TRIM, SKY, PEACH, LILAC,
  INNER, FLOOR,
} from './_bundle-bld019.mjs';

/** The open shell. o: {X0, X1, Z0, Z1, H, t, leftTo, rightTo (z where the solid side walls end), base}. */
export function openShell(o) {
  const { X0, X1, Z0, Z1, H } = o, t = o.t ?? 0.18, base = o.base ?? 0.44, cx = (X0 + X1) / 2, W = X1 - X0;
  const lt = o.leftTo ?? Z1, rt = o.rightTo ?? Z1, zi = Z0 + t;
  // floor slab and the floor finish inside the walls
  box(CONC, cx, 0.06, (Z0 + Z1) / 2, W, 0.12, Z1 - Z0, { uv: 1 });
  box(FLOOR, cx, 0.126, (zi + Z1) / 2, W - 2 * t, 0.012, Z1 - zi, { uv: 0.8 });
  // back wall and the two side walls (to lt / rt)
  box(WALL, cx, H / 2, Z0 + t / 2, W, H, t, { res: 1.5, uv: 1.5 });
  // the left wall: whole, or with a pass-through gap {z0, z1, y1} (open from the floor to y1)
  const G = o.gap, L = (z0, z1, fn) => { if (!G) return fn(z0, z1); if (G.z0 > z0) fn(z0, G.z0); if (G.z1 < z1) fn(G.z1, z1); };
  L(zi, lt, (a, b) => box(WALL, X0 + t / 2, H / 2, (a + b) / 2, t, H, b - a, { res: 1.5, uv: 1.5 }));
  if (G) { box(WALL, X0 + t / 2, (G.y1 + H) / 2, (G.z0 + G.z1) / 2, t, H - G.y1, G.z1 - G.z0, { uv: 1.5 }); box(INNER, X0 + t + 0.006, (G.y1 + H) / 2, (G.z0 + G.z1) / 2, 0.012, H - G.y1, G.z1 - G.z0); }
  if (G) for (const z of [G.z0, G.z1]) box(TRIM, X0 + t / 2, G.y1 / 2, z, t + 0.04, G.y1, 0.05);
  if (G) box(TRIM, X0 + t / 2, G.y1, (G.z0 + G.z1) / 2, t + 0.04, 0.05, G.z1 - G.z0 + 0.05);
  box(WALL, X1 - t / 2, H / 2, (zi + rt) / 2, t, H, rt - zi, { res: 1.5, uv: 1.5 });
  // the outside base band
  box(WALL2, cx, base / 2, Z0 - 0.012, W + 0.05, base, 0.03, { uv: 1.5 });
  L(Z0, Z1, (a, b) => box(WALL2, X0 - 0.012, base / 2, (a + b) / 2, 0.03, base, b - a, { uv: 1.5 }));
  box(WALL2, X1 + 0.012, base / 2, (Z0 + Z1) / 2, 0.03, base, Z1 - Z0, { uv: 1.5 });
  // lighter inner walls, skirting and a chair rail
  const ih = H - 0.13, iy = 0.13 + ih / 2;
  box(INNER, cx, iy, zi + 0.006, W - 2 * t, ih, 0.012, { res: 1.5, uv: 1.5 });
  L(zi, lt, (a, b) => box(INNER, X0 + t + 0.006, iy, (a + b) / 2, 0.012, ih, b - a, { res: 1.5, uv: 1.5 }));
  box(INNER, X1 - t - 0.006, iy, (zi + rt) / 2, 0.012, ih, rt - zi, { res: 1.5, uv: 1.5 });
  box(TRIM, cx, 0.18, zi + 0.015, W - 2 * t, 0.1, 0.02);
  L(zi, lt, (a, b) => box(TRIM, X0 + t + 0.015, 0.18, (a + b) / 2, 0.02, 0.1, b - a));
  box(TRIM, X1 - t - 0.015, 0.18, (zi + rt) / 2, 0.02, 0.1, rt - zi);
  if (o.dado != null) {
    // a pastel dado on the lower inner walls, under the chair rail
    box(o.dado, cx, 0.57, zi + 0.014, W - 2 * t, 0.86, 0.006);
    L(zi, lt, (a, b) => box(o.dado, X0 + t + 0.014, 0.57, (a + b) / 2, 0.006, 0.86, b - a));
    box(o.dado, X1 - t - 0.014, 0.57, (zi + rt) / 2, 0.006, 0.86, rt - zi);
  }
  if (o.rail !== false) {
    box(IVORY, cx, 1.0, zi + 0.02, W - 2 * t, 0.04, 0.03);
    L(zi, lt, (a, b) => box(IVORY, X0 + t + 0.02, 1.0, (a + b) / 2, 0.03, 0.04, b - a));
    box(IVORY, X1 - t - 0.02, 1.0, (zi + rt) / 2, 0.03, 0.04, rt - zi);
  }
  // coping on the wall tops, and the cut front edges of the side walls (their thickness shows)
  const cop = o.coping ?? IVORY;
  box(cop, cx, H + 0.02, Z0 + t / 2, W + 0.06, 0.04, t + 0.06);
  box(cop, X0 + t / 2, H + 0.02, (Z0 + lt) / 2 + 0.015, t + 0.06, 0.04, lt - Z0 + 0.03);
  box(cop, X1 - t / 2, H + 0.02, (Z0 + rt) / 2 + 0.015, t + 0.06, 0.04, rt - Z0 + 0.03);
  if (o.edges !== false) {
    if (lt >= Z1 - 0.01) box(TRIM, X0 + t / 2, H / 2, Z1 - 0.02, t + 0.05, H, 0.06);
    if (rt >= Z1 - 0.01) box(TRIM, X1 - t / 2, H / 2, Z1 - 0.02, t + 0.05, H, 0.06);
  }
  return { X0, X1, Z0, Z1, H, t, zi, xl: X0 + t + 0.012, xr: X1 - t - 0.012, cx, W };
}

/** The door bay at the open front: a wall pier from the side wall's inner face (xIn) to the door frame, a short return
 * pier on the other side, the panel over the door up to the wall top, and the door itself (canopy, light, steps). */
export function doorBay(S, x, { w = 0.9, h = 1.9, ret = 0.16, ...opts } = {}) {
  const { Z1, H, t } = S, z = Z1 - t / 2, fl = x - w / 2 - 0.1, fr = x + w / 2 + 0.1, xl = S.X0 + t;
  const top = 0.12 + h + 0.1;
  if (fl - xl > 0.02) { box(WALL, (xl + fl) / 2, H / 2, z, fl - xl, H, t, { uv: 1.5 }); box(INNER, (xl + fl) / 2, 0.13 + (H - 0.13) / 2, Z1 - t - 0.006, fl - xl, H - 0.13, 0.012, { uv: 1.5 }); }
  box(WALL, fr + ret / 2, H / 2, z, ret, H, t, { uv: 1.5 });
  box(TRIM, fr + ret + 0.02, H / 2, z, 0.05, H, t + 0.05);
  box(WALL, x, (top + H) / 2, z, fr - fl, H - top, t, { uv: 1.5 });
  box(INNER, x, (top + H) / 2, Z1 - t - 0.006, fr - fl, H - top, 0.012);
  box(WALL2, (xl + fr + ret) / 2, 0.22, Z1 + 0.012, fr + ret - xl, 0.44, 0.03, { uv: 1.5 });
  box(IVORY, (xl - t + fr + ret) / 2, H + 0.02, z, fr + ret - xl + t + 0.04, 0.04, t + 0.06);
  door(x, Z1, '+z', { w, h, floor: 0.12, steps: 1, stepDepth: 0.36, ...opts });
  return { fl, fr: fr + ret + 0.04 };
}

/** The inside face of a wall window (frame, glass, sill) on an inner wall at (x, y, z) facing into the room. */
export function innerWindow(x, y, z, w, h, facing, cell = 'grow', frame = WHITE) {
  return place([box(frame, 0, 0, 0.015, w + 0.12, h + 0.12, 0.03), crop(decal(GLASS, 0, 0, 0.032, w, h, '+z'), cellCrop(cell), 256, 256),
    box(IVORY, 0, -h / 2 - 0.05, 0.06, w + 0.2, 0.04, 0.12), box(frame, 0, 0, 0.04, 0.03, h, 0.02)], x, y, z, facing);
}

/** A hanging lamp: cord from y0 down `drop`, a shade and a warm bulb. */
export function lamp(x, y0, z, drop = 0.35, shade = TEAL) {
  return [box(DARK, x, y0 - drop / 2, z, 0.015, drop, 0.015), cylinder(shade, x, y0 - drop - 0.06, z, 0.16, 0.12, { seg: 8, res: 10, caps: false }),
    cylinder(shade, x, y0 - drop, z, 0.07, 0.04, { seg: 8, res: 10 }), box(BUTTER, x, y0 - drop - 0.1, z, 0.12, 0.05, 0.12)];
}
/** A ceiling tube light along x (or z) under a ceiling at y. */
export function tube(x, y, z, len = 1.1, along = 'x') {
  const [w, d] = along === 'x' ? [len, 0.14] : [0.14, len];
  return [box(WHITE, x, y - 0.03, z, w, 0.05, d), box(BUTTER, x, y - 0.065, z, along === 'x' ? len - 0.08 : 0.08, 0.025, along === 'x' ? 0.08 : len - 0.08)];
}

/** A lab bench along local x (depth 0.62), its back to the wall, facing `facing`: cabinet doors, worktop and things
 * on it ('monitor', 'scope', 'flasks', 'trays', 'pots', 'jars', 'incubator', 'sink'). */
export function labBench(x, z, len, facing = '+z', items = [], { top = WHITE, body = IVORY, door: dm = ACCENT, h = 0.9 } = {}) {
  const p = [box(body, 0, h / 2 - 0.02, 0, len, h - 0.04, 0.58), box(top, 0, h - 0.02, 0.02, len + 0.04, 0.05, 0.64), box(DARK, 0, 0.05, 0.04, len - 0.04, 0.1, 0.54)];
  const n = Math.max(1, Math.round(len / 0.55));
  for (let i = 0; i < n; i++) {
    const dx = -len / 2 + (len * (i + 0.5)) / n;
    p.push(box(dm, dx, h / 2 + 0.02, 0.292, len / n - 0.06, h - 0.3, 0.02), box(STEEL, dx + (i % 2 ? -1 : 1) * (len / n / 2 - 0.1), h * 0.62, 0.31, 0.03, 0.12, 0.025));
  }
  const y = h + 0.005, slots = items.length, at = (i) => -len / 2 + (len * (i + 0.5)) / slots;
  items.forEach((it, i) => {
    const ix = at(i);
    if (it === 'monitor') {
      p.push(box(NAVY, ix, y + 0.33, -0.12, 0.62, 0.42, 0.04), crop(decal(GLASS, ix, y + 0.33, -0.098, 0.54, 0.34, '+z'), cellCrop('lab'), 256, 256));
      p.push(box(STEEL, ix, y + 0.08, -0.15, 0.05, 0.16, 0.05), box(STEEL, ix, y + 0.01, -0.12, 0.26, 0.02, 0.16), box(WHITE, ix, y + 0.015, 0.14, 0.44, 0.02, 0.14), box(DARK, ix + 0.32, y + 0.015, 0.14, 0.07, 0.02, 0.1));
    } else if (it === 'scope') {
      p.push(box(WHITE, ix, y + 0.03, 0, 0.24, 0.06, 0.28), box(WHITE, ix, y + 0.2, -0.09, 0.07, 0.34, 0.08), transform(box(NAVY, 0, 0, 0, 0.07, 0.28, 0.07), { rotX: 30, move: [ix, y + 0.36, 0.0] }),
        box(STEEL, ix, y + 0.13, 0.03, 0.18, 0.02, 0.14), box(DARK, ix, y + 0.47, -0.06, 0.05, 0.08, 0.05));
    } else if (it === 'flasks') {
      [[-0.18, MINT, 0.2], [0, BLUSH, 0.26], [0.17, SKY, 0.18]].forEach(([dx, m, hh]) => { p.push(cylinder(m, ix + dx, y + hh / 2, 0.02, 0.06, hh, { seg: 6, res: 10, caps: false }), box(WHITE, ix + dx, y + hh + 0.03, 0.02, 0.04, 0.06, 0.04)); });
      p.push(box(STEEL, ix, y + 0.02, 0.18, 0.5, 0.04, 0.12));
    } else if (it === 'trays') {
      for (const dz of [-0.13, 0.15]) { p.push(box(WOOD, ix, y + 0.04, dz, 0.5, 0.08, 0.24), box(LEAF, ix, y + 0.1, dz, 0.44, 0.06, 0.18)); }
      p.push(box(SAGE, ix - 0.12, y + 0.16, -0.13, 0.1, 0.08, 0.1), box(LEAF, ix + 0.12, y + 0.17, 0.15, 0.1, 0.1, 0.1));
    } else if (it === 'pots') {
      for (const dx of [-0.17, 0.17]) { p.push(cylinder(CLAY, ix + dx, y + 0.08, 0, 0.09, 0.16, { seg: 8, res: 10, caps: false })); p.push(transform(box(LEAF, 0, 0, 0, 0.17, 0.14, 0.17), { rotY: 30, move: [ix + dx, y + 0.22, 0] })); }
    } else if (it === 'jars') {
      for (let k = 0; k < 4; k++) { const jx = ix - 0.21 + k * 0.14; p.push(box(WHITE, jx, y + 0.09, -0.05, 0.1, 0.18, 0.1), box([CLAY, SAND, WOOD, CLAY][k], jx, y + 0.06, -0.04, 0.09, 0.1, 0.09)); }
    } else if (it === 'incubator') {
      p.push(box(WHITE, ix, y + 0.28, -0.04, 0.5, 0.56, 0.48), box(NAVY, ix - 0.03, y + 0.28, 0.205, 0.36, 0.42, 0.02), crop(decal(GLASS, ix - 0.03, y + 0.28, 0.217, 0.3, 0.34, '+z'), cellCrop('green'), 256, 256),
        box(BUTTER, ix + 0.2, y + 0.46, 0.205, 0.05, 0.05, 0.02), box(STEEL, ix + 0.17, y + 0.28, 0.225, 0.025, 0.2, 0.025));
    } else if (it === 'sink') {
      p.push(box(STEEL, ix, y + 0.0, 0.02, 0.5, 0.02, 0.4), box(DARK, ix, y + 0.012, 0.02, 0.4, 0.01, 0.3), box(STEEL, ix, y + 0.15, -0.2, 0.04, 0.3, 0.04), box(STEEL, ix, y + 0.29, -0.11, 0.04, 0.04, 0.2));
    }
  });
  return place(p, x, 0, z, facing);
}

/** An open steel shelf unit along local x, backed to the wall: `rows` shelves of boxes, jars and binders. */
export function shelfUnit(x, z, w, h, facing = '+z', { rows = 4, d = 0.38, frame = STEEL, fill = ['box', 'jar', 'binder', 'box'] } = {}) {
  const p = [];
  for (const s of [-1, 1]) p.push(box(frame, s * (w / 2 - 0.02), h / 2, 0, 0.04, h, d));
  for (let r = 0; r < rows; r++) {
    const y = 0.12 + (r * (h - 0.16)) / (rows - 1);
    p.push(box(IVORY, 0, y, 0, w - 0.04, 0.03, d));
    if (r === rows - 1) break;
    const kind = fill[r % fill.length], n = Math.max(2, Math.floor((w - 0.1) / 0.24));
    for (let i = 0; i < n; i++) {
      const ix = -w / 2 + 0.1 + ((w - 0.2) * (i + 0.5)) / n;
      if (kind === 'box') p.push(box(i % 3 === 1 ? SKY : SAND, ix, y + 0.1, 0, 0.2, 0.17, d - 0.08), box(WHITE, ix, y + 0.12, d / 2 - 0.035, 0.1, 0.05, 0.01));
      else if (kind === 'jar') { p.push(box(WHITE, ix, y + 0.1, 0, 0.12, 0.17, 0.12), box([CLAY, LEAF, SAND][i % 3], ix, y + 0.07, 0, 0.11, 0.1, 0.11)); }
      else if (kind === 'binder') p.push(box([TEAL, BLUSH, BUTTER, NAVY, MINT][i % 5], ix, y + 0.14, 0, 0.18, 0.25, d - 0.12));
      else if (kind === 'plant') { p.push(box(CLAY, ix, y + 0.06, 0, 0.12, 0.1, 0.12), transform(box(LEAF, 0, 0, 0, 0.16, 0.12, 0.16), { rotY: 40, move: [ix, y + 0.17, 0] })); }
    }
  }
  return place(p, x, 0, z, facing);
}

/** A swivel lab chair at (x, z), seat towards rotY. */
export function chair(x, z, rotY = 0, seat = NAVY) {
  const p = [box(DARK, 0, 0.03, 0, 0.44, 0.04, 0.06), box(DARK, 0, 0.03, 0, 0.06, 0.04, 0.44), box(STEEL, 0, 0.25, 0, 0.05, 0.42, 0.05),
    box(seat, 0, 0.48, 0, 0.42, 0.07, 0.42), box(seat, 0, 0.78, -0.2, 0.4, 0.42, 0.06), box(STEEL, 0, 0.56, -0.2, 0.04, 0.16, 0.03)];
  for (const q of p) transform(q, { rotY, move: [x, 0.12, z] });
  return p;
}
/** A stack of cardboard / sample boxes on the floor. */
export function boxes(x, z, rotY = 0, y = 0.12) {
  const p = [box(SAND, 0, 0.16, 0, 0.5, 0.32, 0.4), box(SAND, 0.04, 0.44, 0.02, 0.4, 0.24, 0.34), box(WHITE, 0, 0.2, 0.202, 0.18, 0.08, 0.005), box(TEAL, 0.04, 0.44, 0.19, 0.4, 0.04, 0.005)];
  for (const q of p) transform(q, { rotY, move: [x, y, z] });
  return p;
}
/** A floor-standing indoor plant (big leaves) on the floor slab. */
export function bigPlant(x, z, s = 1, y = 0.12) {
  const p = [cylinder(WHITE, x, y + 0.17 * s, z, 0.16 * s, 0.34 * s, { seg: 8, res: 10, caps: false }), box(DARK, x, y + 0.335 * s, z, 0.26 * s, 0.02, 0.26 * s), bar(WOOD, [x, y + 0.3 * s, z], [x, y + 0.95 * s, z], 0.035)];
  for (let k = 0; k < 5; k++) p.push(transform(box(k % 2 ? LEAF : SAGE, 0, 0, 0, 0.36 * s, 0.03, 0.15 * s), { rotZ: k % 2 ? 28 : -28, rotY: k * 72, move: [x + Math.cos(k * 1.26) * 0.12 * s, y + (0.55 + k * 0.1) * s, z + Math.sin(k * 1.26) * 0.12 * s] }));
  return p;
}
/** A pinned notice / chart on an inner wall. */
export function notice(x, y, z, facing, i = 0, w = 0.44) {
  return place([box(WOOD, 0, 0, 0.01, w + 0.06, w * 0.55 + 0.06, 0.02), sticker(SIGN, 0, 0, 0.022, w, w * 0.5, '+z', i < 4 ? noteCrop(i) : smallCrop(i - 4))], x, y, z, facing);
}
/** A low front sill: a short render wall with an ivory cap and a steel rail, from x0 to x1 at z. */
export function sill(x0, x1, z, { h = 0.45, rail = true, mat = WALL2 } = {}) {
  const L = x1 - x0, cx = (x0 + x1) / 2, p = [box(mat, cx, h / 2, z, L, h, 0.16, { uv: 1.5 }), box(IVORY, cx, h + 0.02, z, L + 0.04, 0.04, 0.22)];
  if (rail) {
    p.push(box(TRIM, cx, h + 0.5, z, L, 0.04, 0.05));
    const n = Math.max(2, Math.round(L / 0.6));
    for (let i = 0; i <= n; i++) p.push(box(STEEL, x0 + 0.03 + ((L - 0.06) * i) / n, h + 0.25, z, 0.03, 0.48, 0.03));
  }
  return p;
}
export { cylZ };

/** The raised clerestory lantern on a roof slab: a coloured core, glazed bands on all four faces between posts, a
 * trim plinth and an overhanging cap. o: {cx, LX (half width), LZ0, LZ1, LY0, LY1, capW, capD, capZ, capT, core, post,
 * cells: [front, side]}. */
export function lantern(o) {
  const { cx, LX, LZ0, LZ1, LY0, LY1 } = o, core = o.core ?? MINT, post = o.post ?? TEAL, cells = o.cells ?? ['lab', 'ice'];
  const my = (LY0 + LY1) / 2, gh = LY1 - LY0 - 0.12;
  box(core, cx, my, (LZ0 + LZ1) / 2, LX * 2 - 0.04, LY1 - LY0, LZ1 - LZ0 - 0.04);
  for (const [z, f] of [[LZ1, '+z'], [LZ0, '-z']]) for (let i = 0; i < 4; i++) {
    const x = cx - LX + 0.06 + ((2 * LX - 0.12) * (i + 0.5)) / 4;
    crop(decal(GLASS, x, my + 0.03, z + (f === '+z' ? 0.003 : -0.003), (2 * LX - 0.12) / 4 - 0.08, gh, f), cellCrop(cells[i % 2]), 256, 256);
  }
  for (const [x, f] of [[cx + LX, '+x'], [cx - LX, '-x']]) crop(decal(GLASS, x + (f === '+x' ? 0.003 : -0.003), my + 0.03, (LZ0 + LZ1) / 2, LZ1 - LZ0 - 0.16, gh, f), cellCrop(cells[1]), 256, 256);
  for (const x of [-LX, -LX / 2, 0, LX / 2, LX]) for (const z of [LZ0, LZ1]) box(post, cx + x, my, z, 0.07, LY1 - LY0, 0.07);
  box(TRIM, cx, LY0 + 0.04, (LZ0 + LZ1) / 2, LX * 2 + 0.06, 0.08, LZ1 - LZ0 + 0.06);
  const capT = o.capT ?? 0.12;
  box(IVORY, cx, LY1 + capT / 2, o.capZ, o.capW, capT, o.capD);
  box(TRIM, cx, LY1 - 0.015, o.capZ, o.capW - 0.08, 0.03, o.capD - 0.08);
}

/** A steel sample cage / gas cylinder pair chained to a wall. */
export function gasBottles(x, z, facing = '+z', colors = [SKY, PEACH]) {
  const p = [];
  colors.forEach((m, i) => { const bx = (i - (colors.length - 1) / 2) * 0.3; p.push(cylinder(m, bx, 0.62, 0.16, 0.12, 1.1, { seg: 8, res: 10 }), cylinder(STEEL, bx, 1.22, 0.16, 0.06, 0.1, { seg: 6, res: 10 }), box(DARK, bx, 1.29, 0.16, 0.1, 0.04, 0.04)); });
  p.push(box(STEEL, 0, 0.9, 0.3, colors.length * 0.3 + 0.1, 0.03, 0.02), box(STEEL, 0, 0.02, 0.16, colors.length * 0.3 + 0.1, 0.04, 0.32));
  return place(p, x, 0, z, facing);
}
