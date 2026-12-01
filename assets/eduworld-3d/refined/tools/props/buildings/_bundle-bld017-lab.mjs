// Bundle bld017, the shared shell of the four originals: a floor slab, a back wall with three windows, two full-depth
// side walls and no front wall (open dioramas), a roof over the back strip only (flat slab, or a barrel vault on the
// cavitation tunnel hall), a small door with a canopy at the front left. `shell` builds that refined: render walls,
// lighter inner walls and floor finish, back windows inside and out with shutters and an awning, the roof with its
// fascia and signboard, pipes, the door bay with plate, light and steps.
import {
  box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, noteCrop, plate, plateCrop, signboard, win, pipe, awning, poly, cylZ,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, STEEL, DARK, BUTTER, ACCENT, WHITE, TRIM, SKY, INNER, HAZARD,
} from './_bundle-bld017.mjs';
import { openShell, doorBay, innerWindow, tube } from './_bundle-bld017-open.mjs';

/** A barrel vault running along x (from x0 to x1), its arc across z from z0 to z1: eaves at eaveY, top of the crown
 * at topY; `n` slabs of thickness `slab`. Returns yAt(z), the vault's top surface. */
export function vaultX(material, x0, x1, z0, z1, eaveY, topY, { n = 12, slab = 0.1, uv = 1.2, ribs = TRIM } = {}) {
  const half = (z1 - z0) / 2, zc = (z0 + z1) / 2, rise = topY - slab - eaveY;
  const R = (half * half + rise * rise) / (2 * rise), cy = topY - slab - R, a = Math.asin(half / R);
  for (let i = 0; i < n; i++) {
    const t0 = -a + (2 * a * i) / n, t1 = -a + (2 * a * (i + 1)) / n, tm = (t0 + t1) / 2, len = 2 * R * Math.sin((t1 - t0) / 2) + 0.012;
    const s = box(material, 0, slab / 2, 0, x1 - x0, slab, len, { uv, res: 1.6 });
    transform(s, { rotX: (tm * 180) / Math.PI });
    transform(s, { move: [(x0 + x1) / 2, cy + R * Math.cos(tm) * Math.cos((t1 - t0) / 2), zc + R * Math.sin(tm)] });
  }
  // ribs (standing seams) along the arc at a few x
  const yAt = (z) => cy + Math.sqrt(Math.max(0, R * R - (z - zc) ** 2)) + slab;
  if (ribs !== null) for (const x of [x0 + 0.06, x1 - 0.06]) for (let i = 0; i < n; i++) {
    const t0 = -a + (2 * a * i) / n, t1 = -a + (2 * a * (i + 1)) / n, tm = (t0 + t1) / 2, len = 2 * R * Math.sin((t1 - t0) / 2) + 0.012;
    const s = box(ribs, 0, slab / 2, 0, 0.12, slab + 0.04, len);
    transform(s, { rotX: (tm * 180) / Math.PI });
    transform(s, { move: [x, cy + R * Math.cos(tm) * Math.cos((t1 - t0) / 2), zc + R * Math.sin(tm)] });
  }
  return { yAt, R, cy, zc };
}

/** The refined shell. o: {X0, X1, Z0, Z1, H, ZR (front of the roof), roof: 'slab' | 'vault', roofTop, sign (0..3),
 * signW, winX [], winY, cells [2], dado, door: {...}, doorH, canopyDepth, plateAt, awningAt (index of the window under
 * the awning)}. Returns the shell's numbers. */
export function shell(row, o) {
  const { X0, X1, Z0, Z1, H, ZR } = o, t = 0.18, cx = (X0 + X1) / 2, cells = o.cells ?? ['prop', 'water'];
  const S = openShell({ X0, X1, Z0, Z1, H, dado: o.dado, rail: o.rail ?? true });
  const W = S.W;
  // ---- the roof over the back strip
  if (o.roof === 'vault') {
    const v = vaultX(ROOF, X0 - 0.02, X1 + 0.02, Z0 - 0.04, ZR, H - 0.07, o.roofTop, { n: 10, slab: 0.1, ribs: null });
    // the lunettes over the side walls under the vault (render), and the inner faces
    const pts = []; for (let i = 0; i <= 10; i++) { const z = Z0 + ((ZR - Z0) * i) / 10; pts.push([z, Math.max(H, v.yAt(z) - 0.1)]); }
    const lun = [[Z0, H], [ZR, H], ...pts.reverse()]; // (counter-clockwise in z, y)
    for (const [x, sgn] of [[X0, -1], [X1, 1]]) {
      poly(WALL, lun.map(([z, y]) => [z, y]), x, sgn, 1.5, 'x');
      poly(INNER, lun.map(([z, y]) => [z, y]), x - sgn * t, -sgn, 1.5, 'x');
    }
    // the front beam the vault rests on, with the signboard
    box(WALL, cx, H - 0.14, ZR - 0.1, W - 2 * t, 0.36, 0.2, { uv: 1.5 });
    box(IVORY, cx, H - 0.33, ZR - 0.1, W - 2 * t, 0.04, 0.24);
    S.yAt = v.yAt;
  } else {
    const top = o.roofTop, th = 0.15;
    box(ROOF, cx, top - th / 2, (Z0 + ZR) / 2, W + 0.16, th, ZR - Z0 + 0.02, { res: 1.4, uv: 1.2 });
    box(IVORY, cx, top - th / 2, ZR + 0.01, W + 0.2, th + 0.02, 0.05);
    box(IVORY, cx, top - th / 2, Z0 - 0.02, W + 0.2, th + 0.02, 0.05);
    box(INNER, cx, H - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
    // the fascia under the slab's front edge, carrying the signboard
    box(WALL, cx, H - 0.18, ZR - 0.07, W - 2 * t, 0.36, 0.14, { uv: 1.5 });
    box(IVORY, cx, H - 0.37, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  }
  const sy = o.signY ?? H - 0.18;
  if (o.signOn !== false) signboard(o.sign, o.signX ?? cx, sy, ZR, o.signW ?? Math.min(3.6, W - 1.2), (o.signW ?? Math.min(3.6, W - 1.2)) / 8.5, '+z', NAVY);
  // lights under the fascia and tube lights inside
  for (const x of o.lights ?? []) box(BUTTER, x, H - 0.4, ZR - 0.07, 0.4, 0.03, 0.06);
  for (const x of o.tubes ?? []) tube(x, o.roof === 'vault' ? H + 0.1 : H - 0.05, (Z0 + ZR) / 2 + 0.2, 1.0);
  // ---- the back windows, inside and out, an awning over one, a notice by the back door
  const wy = o.winY, ww = 0.7, wh = 0.6;
  (o.winX ?? []).forEach((x, i) => {
    innerWindow(x, wy, Z0 + t + 0.012, ww, wh, '+z', cells[i % 2]);
    win(x, wy, Z0, ww, wh, '-z', { cell: cells[(i + 1) % 2], flowers: i === 1, shutters: i !== 1 ? ACCENT : null, sill: 0.1 });
  });
  if (o.awningAt != null && o.winX) awning(o.winX[o.awningAt], wy + wh / 2 + 0.12, Z0, 1.0, 0.2, '-z', [ACCENT, WHITE], 18);
  if (o.backNote != null) plate(noteCrop(o.backNote), o.backNote === 0 ? X0 + 0.7 : X1 - 0.7, 1.2, Z0, 0.42, 0.21, '-z', IVORY);
  pipe(X0 + 0.12, Z0, H, '-z');
  pipe(X1 - 0.12, Z0, H, '-z');
  // ---- the door bay at the entrance with its number plate and a caution sign
  const DX = row.entrance.x;
  if (o.door !== false) {
    doorBay(S, DX, { w: 0.9, h: o.doorH ?? 1.9, canopyDepth: o.canopyDepth ?? 0.55, ...o.door });
    plate(plateCrop(o.sign), DX + 0.66, Math.min(1.6, (o.doorH ?? 1.9) - 0.2), Z1, 0.26, 0.13);
  }
  return { ...S, ZR, DX, cx, t };
}

/** A Korean rooftop water tank on a steel stand (low profile), standing on `y`. */
export function roofTank(x, y, z, r = 0.34, h = 0.3, mat = SKY) {
  box(STEEL, x, y + 0.04, z, r * 2, 0.08, r * 2);
  cylinder(mat, x, y + 0.08 + h / 2, z, r, h, { seg: 12, res: 10, bevel: 0.03 });
  cylinder(WHITE, x, y + 0.08 + h * 0.5, z, r + 0.01, 0.035, { seg: 12, res: 10, caps: false });
  cylinder(mat, x, y + 0.1 + h, z, r * 0.35, 0.05, { seg: 8, res: 10 });
}
/** A small split-type AC outdoor unit standing on a roof at y (0.47 tall). */
export function roofAC(x, y, z, facing = '+z') {
  const p = [box(CONC, 0, 0.02, 0, 0.8, 0.04, 0.36), box(WHITE, 0, 0.25, 0, 0.72, 0.42, 0.28), box(DARK, -0.12, 0.25, 0.142, 0.36, 0.34, 0.01),
    cylZ(STEEL, -0.12, 0.25, 0.15, 0.14, 0.02, { seg: 8, res: 10 }), box(STEEL, 0.22, 0.25, 0.143, 0.16, 0.3, 0.01)];
  const rot = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  for (const q of p) transform(q, { rotY: rot, move: [x, y, z] });
  return p;
}
/** A hazard-striped band (yellow with dark stripes) as boxes, along x at (cx, y, z) facing +z. */
export function hazardBand(cx, y, z, w, h = 0.12, n = 0) {
  box(HAZARD, cx, y, z, w, h, 0.02);
  const k = n || Math.max(2, Math.round(w / 0.3));
  for (let i = 0; i < k; i++) transform(box(DARK, 0, 0, 0, 0.07, h * 1.05, 0.01), { rotZ: 35, move: [cx - w / 2 + (w * (i + 0.5)) / k, y, z + 0.012] });
}
export { box, cylinder, cylZ, bar, crop, decal, cellCrop, sticker, smallCrop };

/** A ring (torus) of `n` square bars, radius R, bar width wb, centred at (x, y, z), upright facing z ('z') or flat ('y'). */
export function ring(mat, x, y, z, R, wb = 0.06, { n = 12, axis = 'z' } = {}) {
  const pt = (k) => { const a = (k / n) * 2 * Math.PI, u = Math.cos(a) * R, v = Math.sin(a) * R; return axis === 'z' ? [x + u, y + v, z] : [x + u, y, z + v]; };
  const p = [];
  for (let k = 0; k < n; k++) p.push(bar(mat, pt(k), pt(k + 1), wb));
  return p;
}

/** A louvred wall vent (exhaust hood) on a wall at (x, y, z) facing out. */
export function wallVent(x, y, z, facing = '+z', w = 0.42, h = 0.32) {
  const rot = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  const p = [box(WHITE, 0, 0, 0.03, w, h, 0.06), box(DARK, 0, 0, 0.061, w - 0.08, h - 0.08, 0.005)];
  for (let i = 0; i < 3; i++) p.push(box(WHITE, 0, -h / 2 + 0.07 + i * ((h - 0.14) / 2), 0.07, w - 0.06, 0.03, 0.03));
  for (const q of p) transform(q, { rotY: rot, move: [x, y, z] });
  return p;
}
/** A gutter along x at (cx, y, z) with a half-round look. */
export function gutter(cx, y, z, w, mat = TRIM) { return [box(mat, cx, y, z, w, 0.08, 0.1), box(DARK, cx, y + 0.035, z, w - 0.04, 0.01, 0.06)]; }
