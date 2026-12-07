// Bundle bld015, the high-voltage halls: all four originals share one open shell (floor slab, back wall with three
// windows, two full-depth side walls, a flat roof slab over the back strip with a raised clerestory lantern, no front
// wall, a door with a canopy at the front left). `hall` builds that shell refined, in each original's own offset; the
// rest are the test equipment the four share (transformer tank, insulator bushings, sample rack, grading rings,
// safety chains, a step ladder).
import {
  box, cylinder, transform, place, bar, crop, decal, cellCrop, sticker, smallCrop, noteCrop, plate, plateCrop, signboard, win,
  waterTank, acUnit, vent, pipe, cylZ, awning,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, SAND, TRIM, SKY, PEACH, LILAC,
  INNER, FLOOR, BRASS, HAZARD,
} from './_bundle-bld015.mjs';
import { openShell, doorBay, innerWindow, tube, lantern } from './_bundle-bld015-open.mjs';

/** The refined shell. o: {ox, oz (the shell's centre), sign (0..3), dado, core (lantern), cells, door: {...},
 * left / right: z list of side windows, rightAC (z) }. Returns the shell's numbers. */
export function hall(row, o) {
  const { ox, oz } = o, X0 = ox - 3.5, X1 = ox + 3.5, Z0 = oz - 2.75, Z1 = oz + 2.75, H = 3.12, t = 0.18, ZR = Z0 + 2.64, cx = ox;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: o.dado });
  const W = S.W;
  // roof slab over the back strip, its ceiling, the fascia with the signboard, lights
  box(ROOF, cx, H + 0.075, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0 + 0.02, { res: 1.2 });
  box(TRIM, cx, H + 0.075, ZR + 0.01, 7.2, 0.15, 0.04);
  box(INNER, cx, H - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
  box(WALL, cx, 2.86, ZR - 0.07, W - 2 * t, 0.48, 0.14, { uv: 1.5 });
  box(IVORY, cx, 2.6, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  signboard(o.sign, cx + 0.3, 2.86, ZR, 3.5, 0.4, '+z', NAVY);
  for (const x of [-2.2, -0.6, 1.0, 2.5]) box(BUTTER, cx + x, 2.565, ZR - 0.07, 0.5, 0.03, 0.06);
  for (const x of [-1.2, 1.2]) tube(cx + x, H - 0.05, oz - 1.41, 1.2);
  // lantern, water tank, AC and a vent on the slab
  lantern({ cx, LX: 1.575, LZ0: Z0 + 0.34, LZ1: Z0 + 2.28, LY0: H + 0.15, LY1: 3.72, capW: 3.5, capD: 2.24, capZ: Z0 + 1.31, capT: 0.12, cells: o.cells, core: o.core });
  waterTank(cx + 2.68, H + 0.15, Z0 + 1.32, 0.34, 0.2, o.tank ?? SKY);
  roofAC(cx - 2.62, H + 0.15, Z0 + 1.4);
  // the door bay at the entrance and its number plate
  const DX = row.entrance.x;
  doorBay(S, DX, { w: 0.9, h: 2.0, ...o.door });
  plate(plateCrop(o.sign), DX + 0.66, 1.75, Z1, 0.26, 0.13);
  sticker(SIGN, DX + 0.66, 1.4, Z1 + 0.003, 0.3, 0.15, '+z', smallCrop(1));
  // back wall windows inside and out; pipes; the notice by the back door
  const WX = [cx - 1.61, cx, cx + 1.61];
  WX.forEach((x, i) => innerWindow(x, 2.02, Z0 + t + 0.012, 0.7, 0.6, '+z', o.cells[i % 2]));
  WX.forEach((x, i) => win(x, 2.02, Z0, 0.7, 0.6, '-z', { cell: o.cells[(i + 1) % 2], flowers: i === 1, shutters: i !== 1 ? ACCENT : null, sill: 0.1 }));
  awning(cx, 2.47, Z0, 1.0, 0.21, '-z', [ACCENT, WHITE], 18);
  plate(noteCrop(o.sign), cx - 2.75, 1.3, Z0, 0.44, 0.22, '-z', IVORY);
  pipe(X0 + 0.1, Z0, H + 0.1, '-z');
  pipe(X1 - 0.1, Z0, H + 0.1, '-z');
  for (const z of o.right ?? []) win(X1, 1.9, z, 0.8, 0.7, '+x', { cell: o.cells[1], shutters: ACCENT, sill: 0.08 });
  for (const z of o.left ?? []) win(X0, 1.9, z, 0.8, 0.7, '-x', { cell: o.cells[0], shutters: ACCENT, sill: 0.08 });
  return { ...S, ZR, oz, ox, DX };
}

/** A ring (torus) of `n` square bars, radius R, bar width wb, centred at (x, y, z), in the plane facing `axis` ('z': an
 * upright ring seen from the front; 'y': lying flat). */
export function ring(mat, x, y, z, R, wb = 0.06, { n = 12, axis = 'z' } = {}) {
  const pt = (k) => { const a = (k / n) * 2 * Math.PI, u = Math.cos(a) * R, v = Math.sin(a) * R; return axis === 'z' ? [x + u, y + v, z] : [x + u, y, z + v]; };
  const p = [];
  for (let k = 0; k < n; k++) p.push(bar(mat, pt(k), pt(k + 1), wb));
  return p;
}

/** An insulator bushing standing on y0: a core, `sheds` discs and a brass cap; height h, core radius r. */
export function bushing(x, y0, z, h, r = 0.07, { sheds = 4, mat = IVORY, shed = null, cap = BRASS } = {}) {
  const p = [cylinder(mat, x, y0 + h / 2, z, r, h, { seg: 6, res: 10 })];
  for (let i = 0; i < sheds; i++) p.push(cylinder(shed ?? mat, x, y0 + h * (0.18 + (0.62 * i) / Math.max(1, sheds - 1)), z, r * 1.9, 0.035, { seg: 6, res: 10 }));
  p.push(cylinder(cap, x, y0 + h + 0.04, z, r * 1.1, 0.08, { seg: 6, res: 10 }));
  return p;
}

/** A power transformer tank: w x h x d at (x, z) on the ground, facing +z. Louvred front, radiator fins on the
 * sides listed in `fins` (-1 left, 1 right), three bushings on top, a conservator drum, a nameplate. */
export function transformer(x, z, w, h, d, { body = TEAL, fins = [-1, 1], bush = 0.62, conservator = true, floor = 0 } = {}) {
  const y0 = floor;
  box(DARK, x, y0 + 0.05, z, w + 0.04, 0.1, d + 0.04);
  box(body, x, y0 + 0.1 + (h - 0.16) / 2, z, w, h - 0.16, d);
  box(body, x, y0 + h - 0.03, z, w + 0.06, 0.06, d + 0.06);
  // louvred front: a dark recess with ivory slats
  box(DARK, x, y0 + 0.95, z + d / 2 + 0.005, w - 0.15, 1.3, 0.01);
  for (const y of [0.42, 0.68, 0.94, 1.2, 1.46]) box(IVORY, x, y0 + y, z + d / 2 + 0.03, w - 0.2, 0.07, 0.06);
  plate(plateCrop(0), x - w / 2 + 0.3, y0 + h - 0.22, z + d / 2, 0.3, 0.15, '+z', STEEL);
  sticker(SIGN, x + w / 2 - 0.3, y0 + h - 0.22, z + d / 2 + 0.003, 0.34, 0.17, '+z', smallCrop(1));
  for (const s of fins) for (let i = 0; i < 5; i++) box(body, x + s * (w / 2 + 0.09), y0 + 0.2 + (h - 0.5) / 2, z - d / 2 + 0.2 + ((d - 0.4) * i) / 4, 0.18, h - 0.5, 0.035);
  for (const s of fins) box(DARK, x + s * (w / 2 + 0.05), y0 + h - 0.36, z, 0.1, 0.06, d - 0.3);
  for (const k of [-1, 0, 1]) bushing(x + k * w / 3, y0 + h, z + 0.05, bush - 0.12, 0.08, { sheds: 3 });
  if (conservator) {
    box(STEEL, x + w / 2 - 0.25, y0 + h + 0.12, z - d / 2 + 0.22, 0.06, 0.24, 0.06);
    box(STEEL, x - w / 2 + 0.25, y0 + h + 0.12, z - d / 2 + 0.22, 0.06, 0.24, 0.06);
    cylinder(body, x, y0 + h + 0.32, z - d / 2 + 0.22, 0.16, w - 0.3, { axis: 'x', seg: 10, res: 10 });
  }
}

/** The sample rack of the originals: two teal end frames, three ivory shelves, panels standing three deep. */
export function panelRack(x0, x1, z, { d = 0.93, h = 2.79, shelves = [0.29, 1.22, 2.15], panels = [MINT, SKY, MINT], frame = TEAL } = {}) {
  const cx = (x0 + x1) / 2, L = x1 - x0;
  for (const x of [x0, x1]) { box(frame, x, h / 2, z, 0.11, h, d); box(DARK, x, 0.03, z, 0.15, 0.06, d + 0.04); }
  box(frame, cx, h - 0.04, z, L, 0.08, d);
  bar(STEEL, [x0 + 0.06, 0.3, z - d / 2 + 0.03], [x1 - 0.06, h - 0.1, z - d / 2 + 0.03], 0.035);
  shelves.forEach((y, r) => {
    box(IVORY, cx, y, z, L - 0.1, 0.11, d);
    box(HAZARD, cx, y, z + d / 2 + 0.006, L - 0.1, 0.05, 0.01);
    const xs = [-1, 0, 1].map((k) => cx + k * (L - 0.4) * 0.34), zs = [-0.22, 0, 0.22].map((k) => z + k * d / 0.93);
    xs.forEach((x, i) => zs.forEach((zz, j) => box(panels[(i + j + r) % panels.length], x, y + 0.34, zz, 0.51, 0.56, 0.05)));
    xs.forEach((x, i) => box(NAVY, x, y + 0.64, zs[2], 0.12, 0.05, 0.02));
  });
}

/** Safety chain posts around a rectangle (x0..x1, z0..z1), chains at 0.7 m. */
export function chainFence(x0, x1, z0, z1, { open = null } = {}) {
  const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  for (const [x, z] of corners) { box(HAZARD, x, 0.5, z, 0.07, 0.76, 0.07); box(DARK, x, 0.15, z, 0.18, 0.06, 0.18); }
  for (let i = 0; i < 4; i++) {
    if (open === i) continue;
    const [a, b] = [corners[i], corners[(i + 1) % 4]];
    bar(ACCENT, [a[0], 0.78, a[1]], [b[0], 0.78, b[1]], 0.025);
  }
  // the hazard border on the floor
  for (const [z, w] of [[z0, x1 - x0], [z1, x1 - x0]]) box(HAZARD, (x0 + x1) / 2, 0.128, z, w, 0.01, 0.08);
  for (const x of [x0, x1]) box(HAZARD, x, 0.128, (z0 + z1) / 2, 0.08, 0.01, z1 - z0);
}

/** An A-frame step ladder (fibreglass) at (x, z), height h, its feet along z. */
export function stepLadder(x, z, h, { rotY = 0, mat = TEAL, s = 0.34 } = {}) {
  const p = [];
  for (const side of [-1, 1]) {
    p.push(bar(mat, [-s / 2 + 0.02, 0.04, side * 0.36], [-s / 2 + 0.02, h, side * 0.04], 0.05));
    p.push(bar(mat, [s / 2 - 0.02, 0.04, side * 0.36], [s / 2 - 0.02, h, side * 0.04], 0.05));
  }
  for (let i = 1; i <= 3; i++) { const f = i / 4.2; p.push(box(STEEL, 0, h * f, 0.36 * (1 - f), s, 0.03, 0.08)); }
  p.push(box(DARK, 0, h + 0.02, 0, s + 0.04, 0.05, 0.14));
  for (const q of p) transform(q, { rotY, move: [x, 0, z] });
  return p;
}

/** A desk with a control screen and a keyboard, facing `facing`. */
export function controlDesk(x, z, w, facing = '+z', cell = 'coil') {
  const p = [box(WHITE, 0, 0.72, 0, w, 0.05, 0.6), box(IVORY, -w / 2 + 0.25, 0.36, 0, 0.45, 0.68, 0.55), box(STEEL, w / 2 - 0.04, 0.36, 0, 0.04, 0.68, 0.55),
    box(NAVY, 0.1, 1.05, -0.18, 0.72, 0.48, 0.05), crop(decal(GLASS, 0.1, 1.05, -0.153, 0.64, 0.4, '+z'), cellCrop(cell), 256, 256),
    box(STEEL, 0.1, 0.8, -0.2, 0.06, 0.12, 0.06), box(WHITE, 0.05, 0.755, 0.1, 0.5, 0.02, 0.16), box(ACCENT, -w / 2 + 0.25, 0.4, 0.28, 0.35, 0.02, 0.01)];
  return place(p, x, 0.12, z, facing);
}

/** A small split-type AC outdoor unit standing on a roof at y (0.47 tall). */
export function roofAC(x, y, z, facing = '+z') {
  const p = [box(CONC, 0, 0.02, 0, 0.8, 0.04, 0.36), box(WHITE, 0, 0.25, 0, 0.72, 0.42, 0.28), box(DARK, -0.12, 0.25, 0.142, 0.36, 0.34, 0.01),
    cylZ(STEEL, -0.12, 0.25, 0.15, 0.14, 0.02, { seg: 8, res: 10 }), box(STEEL, 0.22, 0.25, 0.143, 0.16, 0.3, 0.01)];
  return place(p, x, y, z, facing);
}
export { ring as torus };
