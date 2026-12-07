// Bundle bld019, the science labs (copied from bld018; adds a barrel vault roof and a left-wall gap): all four originals share one open shell (floor slab, back wall with three framed
// windows, two full-depth side walls, a flat teal roof slab over the back strip only, no front wall, a free-standing
// door frame with a canopy at the front left). `lab` builds that shell refined, in each original's own measures;
// the rest are pieces the four share (a desk with a screen, a roof AC, an upright ring, a ladder, a lab table).
import {
  box, cylinder, transform, place, bar, crop, decal, cellCrop, sticker, smallCrop, noteCrop, plate, plateCrop, signboard, win,
  waterTank, vent, pipe, cylZ, awning, pot, poly,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, SAND, TRIM, SKY, PEACH, LILAC,
  INNER, FLOOR, BRASS, HAZARD,
} from './_bundle-bld019.mjs';
import { openShell, doorBay, innerWindow, tube, lantern, notice } from './_bundle-bld019-open.mjs';

/** The refined shell. o: {X0, X1, Z0, Z1, H, ZR (front edge of the roof slab), slabW, slabT, winX, winY, sign (0..3),
 * cells: [a, b], dado, door: {...}, lantern: {LX, LZ0, LZ1, LY1, capW, capD, capT} | null, signW, signX, fascia}. */
export function lab(row, o) {
  const { X0, X1, Z0, Z1, H, ZR } = o, t = 0.18, cx = (X0 + X1) / 2, slabT = o.slabT ?? 0.15;
  const S = openShell({ X0, X1, Z0, Z1, H, t, dado: o.dado, gap: o.gap });
  const W = S.W;
  let top = H + slabT, yAt = () => top;
  if (o.vault) {
    // a barrel vault over the back strip: the arc across z, running along x; walls fill its two ends
    const rise = o.vault.rise, half = (ZR - Z0) / 2, zc = (Z0 + ZR) / 2, R = (half * half + rise * rise) / (2 * rise), cy = H + rise - R;
    const a = Math.asin(half / R), n = o.vault.n ?? 10, x0 = o.vault.x0 ?? X0, x1 = o.vault.x1 ?? X1;
    for (let i = 0; i < n; i++) {
      const t0 = -a + (2 * a * i) / n, t1 = t0 + (2 * a) / n, tm = (t0 + t1) / 2, len = 2 * R * Math.sin((t1 - t0) / 2) + 0.012;
      const s = box(i % 2 ? ROOF : ROOF, 0, -slabT / 2, 0, x1 - x0, slabT, len, { uv: 1.2 });
      transform(s, { rotX: (tm * 180) / Math.PI });
      transform(s, { move: [(x0 + x1) / 2, cy + R * Math.cos(tm) * Math.cos((t1 - t0) / 2) + slabT / 2, zc + R * Math.sin(tm)] });
      // standing seams over the vault
      if (i > 0) box(TRIM, (x0 + x1) / 2, cy + R * Math.cos(t0) + slabT + 0.01, zc + R * Math.sin(t0), x1 - x0, 0.03, 0.04);
    }
    const pts = []; for (let i = 0; i <= 12; i++) { const th = -a + (2 * a * i) / 12; pts.push([zc + R * Math.sin(th), cy + R * Math.cos(th)]); }
    poly(WALL, pts, x0 - 0.002, -1, 1.5, 'x'); poly(WALL, pts, x1 + 0.002, 1, 1.5, 'x');
    poly(INNER, pts, X0 + t, 1, 1.5, 'x'); poly(INNER, pts, X1 - t, -1, 1.5, 'x');
    for (const x of [x0, x1]) box(TRIM, x, H + 0.02, zc, 0.06, 0.06, ZR - Z0 + 0.04);
    box(TRIM, (x0 + x1) / 2, H + 0.03, ZR, x1 - x0 + 0.04, 0.06, 0.06);
    top = H + rise + slabT; yAt = (z) => cy + Math.sqrt(Math.max(0, R * R - (z - zc) ** 2)) + slabT;
  } else {
    // roof slab over the back strip: teal slab, a trim edge, the ceiling under it, a fascia beam with the signboard
    box(ROOF, cx, H + slabT / 2, (Z0 + ZR) / 2, o.slabW, slabT, ZR - Z0 + 0.02, { res: 1.4 });
    box(TRIM, cx, H + slabT / 2, ZR + 0.01, o.slabW, slabT + 0.01, 0.04);
    for (const s of [-1, 1]) box(TRIM, cx + s * (o.slabW / 2 - 0.012), H + slabT / 2, (Z0 + ZR) / 2, 0.03, slabT + 0.01, ZR - Z0 + 0.02);
  }
  box(INNER, cx, H - 0.02, (Z0 + t + ZR) / 2, W - 2 * t, 0.03, ZR - Z0 - t);
  const fb = o.fascia ?? 0.46;
  box(WALL, cx, H - fb / 2, ZR - 0.07, W - 2 * t, fb, 0.14, { uv: 1.5 });
  box(IVORY, cx, H - fb - 0.02, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  signboard(o.sign, cx + (o.signX ?? 0.3), H - fb / 2, ZR, o.signW ?? 3.2, fb - 0.08, '+z', NAVY);
  for (const k of [-0.36, -0.12, 0.12, 0.36]) box(BUTTER, cx + k * W, H - fb - 0.045, ZR - 0.07, 0.42, 0.025, 0.06);
  for (const k of [-0.25, 0.25]) tube(cx + k * W, H - 0.035, (Z0 + t + ZR) / 2, 1.1);
  // the clerestory lantern (the originals' mint band and ivory cap)
  if (o.lantern) {
    const L = o.lantern;
    lantern({ cx, LX: L.LX, LZ0: L.LZ0, LZ1: L.LZ1, LY0: top, LY1: L.LY1, capW: L.capW, capD: L.capD, capZ: (L.LZ0 + L.LZ1) / 2, capT: L.capT ?? 0.12, cells: o.cells, core: o.core ?? MINT, post: o.post ?? TEAL });
  }
  // the door bay at the entrance, its number plate and a small sign
  const DX = row.entrance.x;
  doorBay(S, DX, { w: 0.9, h: 1.95, canopyDepth: 0.5, stepDepth: 0.47, ...o.door });
  plate(plateCrop(o.sign), DX + 0.68, 1.72, Z1, 0.26, 0.13);
  sticker(SIGN, DX + 0.68, 1.38, Z1 + 0.003, 0.3, 0.15, '+z', smallCrop(0));
  // back wall windows inside and out; the awning over the middle one; pipes; a notice by the back
  o.winX.forEach((x, i) => innerWindow(x, o.winY, Z0 + t + 0.012, 0.7, 0.6, '+z', o.cells[i % 2]));
  o.winX.forEach((x, i) => win(x, o.winY, Z0 + 0.025, 0.7, 0.6, '-z', { cell: o.cells[(i + 1) % 2], flowers: i === 1, shutters: i !== 1 ? ACCENT : null, sill: 0.1 }));
  awning(o.winX[1], o.winY + 0.45, Z0, 1.0, 0.2, '-z', [ACCENT, WHITE], 18);
  plate(noteCrop(o.sign), X0 + 0.62, 1.3, Z0, 0.44, 0.22, '-z', IVORY);
  pipe(X0 + 0.12, Z0, H + slabT, '-z');
  pipe(X1 - 0.12, Z0, H + slabT, '-z');
  // inner notices on the back wall
  notice(X0 + 0.75, 1.45, Z0 + t + 0.012, '+z', o.sign, 0.42);
  return { ...S, ZR, top, DX, cx, yAt };
}

/** A desk with a screen and a keyboard, facing `facing` (back to the wall). */
export function desk(x, z, w, facing = '+z', cell = 'mag', { top = WOOD, body = IVORY, mug = BLUSH } = {}) {
  const p = [box(top, 0, 0.74, 0, w, 0.05, 0.6), box(body, -w / 2 + 0.24, 0.36, 0, 0.42, 0.68, 0.55), box(STEEL, w / 2 - 0.04, 0.36, 0, 0.04, 0.68, 0.55),
    box(NAVY, 0.1, 1.07, -0.18, 0.7, 0.46, 0.05), crop(decal(GLASS, 0.1, 1.07, -0.153, 0.62, 0.38, '+z'), cellCrop(cell), 256, 256),
    box(STEEL, 0.1, 0.82, -0.2, 0.06, 0.12, 0.06), box(WHITE, 0.05, 0.775, 0.1, 0.5, 0.02, 0.16), box(ACCENT, -w / 2 + 0.24, 0.5, 0.28, 0.3, 0.02, 0.01),
    box(mug, w / 2 - 0.2, 0.81, 0.08, 0.08, 0.1, 0.08), box(WHITE, -w / 2 + 0.2, 0.79, 0.05, 0.22, 0.04, 0.3)];
  return place(p, x, 0.12, z, facing);
}

/** A small split-type AC outdoor unit standing on a roof at y. */
export function roofAC(x, y, z, facing = '+z') {
  const p = [box(CONC, 0, 0.02, 0, 0.8, 0.04, 0.36), box(WHITE, 0, 0.25, 0, 0.72, 0.42, 0.28), box(DARK, -0.12, 0.25, 0.142, 0.36, 0.34, 0.01),
    cylZ(STEEL, -0.12, 0.25, 0.15, 0.14, 0.02, { seg: 8, res: 10 }), box(STEEL, 0.22, 0.25, 0.143, 0.16, 0.3, 0.01)];
  return place(p, x, y, z, facing);
}

/** A ring of `n` square bars, radius R, centred at (x, y, z); axis 'z' upright facing the front, 'x' upright facing the side, 'y' flat. */
export function ring(mat, x, y, z, R, wb = 0.06, { n = 12, axis = 'z' } = {}) {
  const pt = (k) => { const a = (k / n) * 2 * Math.PI, u = Math.cos(a) * R, v = Math.sin(a) * R; return axis === 'z' ? [x + u, y + v, z] : axis === 'x' ? [x, y + v, z + u] : [x + u, y, z + v]; };
  const p = [];
  for (let k = 0; k < n; k++) p.push(bar(mat, pt(k), pt(k + 1), wb));
  return p;
}

/** A straight ladder from (x, y0, z) up to y1, rails along x apart `w`, standing `off` off a face towards +z (local). */
export function ladder(x, y0, y1, z, facing = '+z', { w = 0.4, step = 0.32, mat = STEEL, cage = false, hoop = 0.9 } = {}) {
  const p = [], h = y1 - y0;
  for (const s of [-1, 1]) p.push(box(mat, s * w / 2, y0 + h / 2, 0.1, 0.04, h, 0.04));
  const n = Math.floor(h / step);
  for (let i = 1; i <= n; i++) p.push(box(mat, 0, y0 + i * step - 0.1, 0.1, w, 0.03, 0.03));
  for (const y of [y0 + 0.4, y0 + h * 0.5, y1 - 0.3]) for (const s of [-1, 1]) p.push(box(mat, s * w / 2, y, 0.05, 0.03, 0.03, 0.1));
  if (cage) for (let y = y0 + 2.2; y < y1 - 0.2; y += hoop) { p.push(box(mat, 0, y, 0.55, w + 0.1, 0.03, 0.03)); for (const s of [-1, 1]) p.push(box(mat, s * (w / 2 + 0.05), y, 0.33, 0.03, 0.03, 0.45)); }
  if (cage) for (const s of [-1, 0, 1]) p.push(box(mat, s * (w / 2 + 0.05) * (s ? 1 : 0), (y0 + 2.2 + y1 - 0.2) / 2, s ? 0.33 : 0.55, 0.025, y1 - y0 - 2.4, 0.025));
  return place(p, x, 0, z, facing);
}

/** A lab bench of the originals: an ivory top on two teal leg frames (x0..x1, z0..z1, top at yTop), a lower shelf. */
export function tableBench(cx, cz, L, D, yTop, { legs = TEAL, top = IVORY, legX = null, shelf = true } = {}) {
  box(top, cx, yTop - 0.07, cz, L, 0.14, D);
  box(WHITE, cx, yTop + 0.003, cz, L - 0.06, 0.01, D - 0.06);
  box(ACCENT, cx, yTop - 0.07, cz + D / 2 + 0.006, L, 0.05, 0.01);
  const lx = legX ?? (L / 2 - 0.39);
  for (const s of [-1, 1]) {
    box(legs, cx + s * lx, 0.12 + (yTop - 0.26) / 2, cz, 0.11, yTop - 0.26, D - 0.21);
    box(DARK, cx + s * lx, 0.15, cz, 0.16, 0.06, D - 0.12);
  }
  if (shelf) { box(legs, cx, 0.46, cz, 2 * lx, 0.05, D - 0.3); }
}
export { innerWindow, tube, notice };
