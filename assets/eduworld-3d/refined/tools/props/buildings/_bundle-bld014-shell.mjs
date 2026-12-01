// Bundle bld014: the two shells the four originals share. All four are open dioramas: floor slab, back wall with
// three windows, two full-depth side walls, no front wall. 463 / 464 (impact, EMC) have a flat roof slab over the back
// strip with a raised box on it (refined as a glazed clerestory lantern); 465 / 466 (mirror coating, cryogenic) have a
// shallow barrel vault (curved across x) over the back strip. Each helper builds the shell, its roof, the fascia with the
// Korean signboard, the back windows and drainpipes, the door bay at the entrance and the street life in front.
import {
  box, cylinder, cylZ, place, transform, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, signboard, poly, vault,
  acUnit, pipe, waterTank, vent, fanBox, pot, bins, bench, bikeRack, awning, planter,
  WALL, WALL2, CONC, SIGN, ROOF, IVORY, TEAL, NAVY, MINT, STEEL, DARK, BUTTER, ACCENT, LEAF, WHITE, TRIM, SKY, SAND, INNER, BLUSH,
} from './_bundle-bld014.mjs';
import { openShell, doorBay, innerWindow, tube, lantern, notice } from './_bundle-bld014-open.mjs';

/** The back wall's outside: three framed windows (the original's places), drainpipes at the corners, an AC unit on a
 * bracket, a number plate and a notice. o: {S, xs, wy, cell, shutters, flowers}. */
function backFace(S, o) {
  const { X0, X1, Z0, H } = S;
  o.xs.forEach((x, i) => win(x, o.wy, Z0, 0.7, 0.6, '-z', { cell: o.cells[i % o.cells.length], shutters: i === 1 ? null : o.shutters, flowers: i === 1 && o.flowers !== false, sill: 0.1 }));
  o.xs.forEach((x, i) => innerWindow(x, o.wy, Z0 + S.t + 0.012, 0.7, 0.6, '+z', o.cells[(i + 1) % o.cells.length]));
  pipe(X0 + 0.12, Z0, H, '-z');
  pipe(X1 - 0.12, Z0, H, '-z');
  if (o.acX != null) acUnit(o.acX, 0.7, Z0, '-z');
  plate(plateCrop(o.plate), -2.75, 1.7, Z0, 0.32, 0.16, '-z');
  plate(noteCrop(o.note), o.noteX ?? -2.7, 1.2, Z0, 0.4, 0.2, '-z', IVORY);
}

/** 463 / 464: the flat-roofed shell. o: {X0, X1, Z0, Z1, H, ZR, signX0, sign, lanternCells, look...}. */
export function flatLab(row, o) {
  const { X0, X1, Z0, Z1, H, ZR } = o, t = 0.18, cx = (X0 + X1) / 2;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: o.dado ?? null, rail: o.rail ?? true });
  const W = S.W;
  // the roof slab over the back strip (overhanging the side walls like the original's), its ceiling and a fascia
  box(ROOF, cx, H + 0.075, (Z0 + ZR) / 2, W + 0.18, 0.15, ZR - Z0, { res: 1.4 });
  box(TRIM, cx, H + 0.075, ZR + 0.01, W + 0.18, 0.15, 0.04);
  box(TRIM, cx, H + 0.16, (Z0 + ZR) / 2, W + 0.18, 0.03, ZR - Z0 + 0.03);
  box(INNER, cx, H - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
  const fx0 = o.signX0 ?? X0 + t, fx1 = X1 - t, fcx = (fx0 + fx1) / 2;
  box(WALL, fcx, H - 0.24, ZR - 0.07, fx1 - fx0, 0.46, 0.14, { uv: 1.5 });
  box(IVORY, fcx, H - 0.49, ZR - 0.07, fx1 - fx0, 0.04, 0.18);
  signboard(o.sign, fcx, H - 0.24, ZR, Math.min(3.4, fx1 - fx0 - 0.4), 0.36, '+z', NAVY);
  for (const x of [fcx - 1.4, fcx, fcx + 1.4]) box(BUTTER, x, H - 0.52, ZR - 0.07, 0.5, 0.03, 0.06);
  for (const x of [cx - 1.3, cx + 1.3]) tube(x, H - 0.05, (Z0 + ZR) / 2 + 0.1, 1.0);
  // the raised box on the slab, refined as a glazed lantern with an ivory cap (top at the original's height)
  lantern({ cx: o.LX0 != null ? (o.LX0 + o.LX1) / 2 : cx, LX: o.LX ?? 1.575, LZ0: o.LZ0, LZ1: o.LZ1, LY0: H + 0.15, LY1: row.h - 0.12, capW: 3.5, capD: 2.24, capZ: (o.LZ0 + o.LZ1) / 2, capT: 0.12, cells: o.lanternCells, core: o.core ?? MINT });
  // roof life: a low water tank, vents, a fan box (all under the lantern cap's height)
  waterTank(o.tankX ?? 2.75, H + 0.15, (Z0 + ZR) / 2 - 0.2, o.tankR ?? 0.3, row.h - H - 0.15 - 0.24 - 0.12, SKY);
  fanBox(o.fanX ?? -2.55, H + 0.15, ZR - 0.55, 0.42);
  backFace(S, { xs: o.winXs, wy: o.wy ?? 2.02, cells: o.cells, shutters: o.shutters ?? null, plate: o.plateI, note: o.noteI, flowers: false });
  return { S, cx, W, t };
}

/** 465 / 466: the vaulted shell. o: {X0, X1, Z0, Z1, H, ZV, crown, sign, ...}. Returns {S, v, cx}. */
export function vaultLab(row, o) {
  const { X0, X1, Z0, Z1, H, ZV } = o, t = 0.18, cx = (X0 + X1) / 2;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: o.dado ?? null, rail: o.rail ?? false });
  const W = S.W;
  // the vault (crown at the catalog height), back end closed, front end an arched panel with the signboard
  const v = vault(ROOF, cx, row.h, W / 2 + 0.03, row.h - H - 0.02, Z0 - 0.01, ZV, { n: 14, uv: 1 });
  const arc = (x0, x1, n = 12) => { const a = []; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; a.push([x, v.yAt(x) - 0.1]); } return a; };
  poly(WALL, [[X0, H], [X1, H], ...arc(X0, X1).reverse()], Z0 - 0.001, -1);
  poly(INNER, [[X0, H], [X1, H], ...arc(X0, X1).reverse()], Z0 + t + 0.02, 1);
  const FX0 = o.frontX0 ?? X0, FX1 = o.frontX1 ?? X1;
  poly(WALL, [[FX0, H - 0.1], [FX1, H - 0.1], ...arc(FX0, FX1).reverse()], ZV + 0.001, 1);
  poly(INNER, [[FX0, H - 0.1], [FX1, H - 0.1], ...arc(FX0, FX1).reverse()], ZV - 0.06, -1);
  box(TRIM, (FX0 + FX1) / 2, H - 0.16, ZV - 0.03, FX1 - FX0, 0.14, 0.1);
  // seams: trim ribs along the vault's two ends and three standing seams across it
  for (const z of [Z0 - 0.02, ZV + 0.01]) for (let i = 0; i < 6; i++) {
    const t0 = X0 - 0.03 + ((W + 0.06) * i) / 6, t1 = t0 + (W + 0.06) / 6;
    bar(TRIM, [t0, v.yAt(t0) - 0.04, z], [t1, v.yAt(t1) - 0.04, z], 0.06);
  }
  for (const x of [X0 - 0.015, X1 + 0.015]) box(TRIM, x, H, (Z0 + ZV) / 2, 0.05, 0.1, ZV - Z0);
  signboard(o.sign, o.signX ?? cx, (H + row.h) / 2 - 0.08, ZV + 0.01, o.signW ?? 3.0, 0.34, '+z', NAVY);
  for (const x of [cx - 1.6, cx + 1.6]) tube(x, v.yAt(x) - 0.12, (Z0 + ZV) / 2, 1.0);
  // two roof lights laid on the vault (nothing taller than the crown stands on it)
  for (const x of [cx - 1.4, cx + 1.4]) transform(box(o.skylight ?? MINT, 0, 0, 0, 0.8, 0.04, 1.2), { rotZ: -((x - cx) / v.R) * 57.3, move: [x, v.yAt(x) + 0.01, (Z0 + ZV) / 2] });
  backFace(S, { xs: o.winXs, wy: o.wy ?? 1.58, cells: o.cells, shutters: o.shutters ?? ACCENT, plate: o.plateI, note: o.noteI, acX: o.acX, noteX: o.noteX, flowers: false });
  return { S, v, cx, W, t };
}

/** The door bay at the entrance with its number plate, a door-side notice and a planter. */
export function entrance(S, row, o = {}) {
  const x = row.entrance.x;
  doorBay(S, x, { w: 0.92, h: o.h ?? 1.95, color: o.color ?? NAVY, canopy: o.awning ? null : (o.canopy ?? TEAL), canopyDepth: 0.5, cell: o.cell ?? 'lab', steps: o.steps ?? 1, stepDepth: o.stepDepth ?? 0.36, floor: o.floor ?? 0.12 });
  if (o.awning) awning(x, Math.min(S.H - 0.06, 0.12 + (o.h ?? 1.95) + 0.42), S.Z1, 1.5, 0.5, '+z', o.awning, 20);
  plate(plateCrop(o.plateI ?? 0), x + 0.68, 1.62, S.Z1, 0.26, 0.13);
  sticker(SIGN, x - 0.66, 1.25, S.Z1 + 0.005, 0.3, 0.15, '+z', smallCrop(o.smallI ?? 0));
  return x;
}

export { openShell, doorBay, innerWindow, tube, lantern, notice };

/** A compact AC outdoor unit standing on a roof or the ground (0.5 tall), facing `facing`. */
export function acLow(x, y, z, facing = '+z') {
  const p = [box(CONC, 0, 0.02, 0, 0.8, 0.04, 0.34), box(WHITE, 0, 0.25, 0, 0.72, 0.42, 0.28), box(DARK, -0.1, 0.25, 0.142, 0.34, 0.32, 0.01),
    cylZ(STEEL, -0.1, 0.25, 0.15, 0.13, 0.02, { seg: 10, res: 10 }), box(STEEL, 0.22, 0.25, 0.143, 0.14, 0.28, 0.01)];
  return place(p, x, y, z, facing);
}

/** A window in the right (+x) side wall at z, its inner face too, under a striped awning. */
export function sideWindow(S, z, y, { w = 0.8, h = 0.62, cell = 'lab', colors = [ACCENT, WHITE], awn = false } = {}) {
  win(S.X1, y, z, w, h, '+x', { cell, sill: 0.05 });
  innerWindow(S.X1 - S.t - 0.012, y, z, w, h, '-x', cell);
  if (awn) awning(S.X1 + 0.005, y + h / 2 + 0.2, z, w + 0.2, 0.3, '+x', colors, 24);
}
