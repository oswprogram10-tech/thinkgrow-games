// 해양파랑 수조동 (ocean wave tank hall): the long open hall with a flat roof over the back strip; in front the long wave
// flume (ivory rims, glass windows in its front wall) with the three wave-maker flaps at the left end under their drive
// gantry, waves running down the tank with foam on the crests, three gauge bridges with wave gauges, and a sand beach
// with breakwater blocks at the right end.
import { finish, SIGN, box, transform, bar, cyl, cylinder, sticker, stripCrop, smallCrop, cone, place,
  IVORY, TEAL, NAVY, MINT, SAGE, STEEL, DARK, BUTTER, WHITE, SAND, TRIM, WATER, DEEP, POOL, RED, ORANGE, SKY, CONC, ACCENT, LEAF,
} from './_bundle-bld012.mjs';
import { hall } from './_bundle-bld012-hall.mjs';

export default async function make(row) {
  const out = await finish({ wall: [252, 240, 204], wall2: [122, 172, 212], roof: [92, 138, 182], accent: [132, 192, 232], trim: [84, 132, 176], inner: [250, 250, 240], floor: [216, 224, 230], water: [126, 208, 228] });
  const Z1 = 2.26;
  hall({ Z0: -2.54, Z1, roofZ1: -0.24, sign: 3, plate: 3, cell: 'wave', note: 3, dado: SKY, flower: SKY, bike: [3.75, 0.5, '+z', BUTTER, 0.12] });

  // ---- the flume
  const x0 = -2.84, x1 = 3.24, fcx = (x0 + x1) / 2, fl = x1 - x0, z0 = 0.005, z1 = 2.295, fcz = (z0 + z1) / 2, fd = z1 - z0;
  box(CONC, fcx, 0.11, fcz, fl, 0.22, fd);
  box(POOL, fcx, 0.23, fcz, fl - 0.3, 0.02, fd - 0.3, { uv: 0.6 });
  box(IVORY, fcx, 0.49, z0 + 0.08, fl, 0.54, 0.16);
  for (const x of [x0 + 0.08, x1 - 0.08]) box(IVORY, x, 0.49, fcz, 0.16, 0.54, fd - 0.32);
  // the front wall: ivory frame with glass windows showing the water inside
  box(IVORY, fcx, 0.25, z1 - 0.08, fl, 0.06, 0.16); box(IVORY, fcx, 0.73, z1 - 0.08, fl, 0.06, 0.16);
  const nw = 5, ww = (fl - 0.16) / nw;
  for (let i = 0; i <= nw; i++) box(IVORY, x0 + 0.08 + i * ww, 0.49, z1 - 0.08, 0.1, 0.54, 0.16);
  for (let i = 0; i < nw; i++) {
    const cx = x0 + 0.08 + (i + 0.5) * ww;
    box(DEEP, cx, 0.38, z1 - 0.1, ww - 0.1, 0.2, 0.06); box(WATER, cx, 0.53, z1 - 0.1, ww - 0.1, 0.1, 0.06); box(SKY, cx, 0.64, z1 - 0.1, ww - 0.1, 0.12, 0.06);
  }
  box(TRIM, fcx, 0.765, z1 - 0.08, fl + 0.02, 0.012, 0.18);
  sticker(SIGN, x1 - 0.7, 0.25, z1 + 0.002, 0.6, 0.06 * 2.5, '+z', stripCrop(2));

  // water: flat behind the flaps, then wave strips (crests with foam) down to the beach
  const wx0 = x0 + 0.16, wz = fd - 0.32;
  box(WATER, -2.45, 0.47, fcz, 0.7, 0.04, wz);
  const n = 16, ws = (2.5 - -2.1) / n;
  for (let i = 0; i < n; i++) {
    const x = -2.1 + (i + 0.5) * ws, sv = Math.sin((i / n) * Math.PI * 2 * 3.2 + 0.6), h = 0.47 + 0.05 * sv * (1 - (i / n) * 0.5);
    box(WATER, x, (0.26 + h) / 2, fcz, ws + 0.005, h - 0.26, wz);
    if (sv > 0.8) box(WHITE, x, h + 0.008, fcz, 0.13, 0.016, wz - 0.08);
  }
  // the beach slope and breakwater blocks at the right end
  const beach = box(SAND, 0, 0, 0, 0.95, 0.06, wz); transform(beach, { rotZ: 18, move: [2.72, 0.5, fcz] });
  for (const [x, z, r] of [[2.35, 0.5, 20], [2.4, 0.9, 50], [2.3, 1.3, 10], [2.42, 1.7, 40], [2.5, 1.1, 70]]) transform(box(CONC, 0, 0, 0, 0.16, 0.12, 0.16), { rotY: r, rotZ: 25, move: [x, 0.52, z] });

  // the wave-maker flaps and their drive gantry
  for (const x of [-2.0, -2.25, -2.5]) { const f = box(TEAL, 0, 0, 0, 0.06, 0.93, wz - 0.06); transform(f, { rotZ: 6, move: [x, 0.78, fcz] }); }
  for (const z of [z0 + 0.08, z1 - 0.08]) box(NAVY, -2.25, 1.15, z, 0.14, 0.78, 0.14);
  box(NAVY, -2.25, 1.6, fcz, 0.9, 0.14, fd);
  box(STEEL, -2.25, 1.75, fcz, 0.6, 0.16, 0.6); box(DARK, -2.25, 1.75, fcz + 0.305, 0.3, 0.08, 0.01);
  sticker(SIGN, -2.25, 1.6, z1 + 0.003, 0.5, 0.12, '+z', stripCrop(1));
  for (const x of [-2.0, -2.25, -2.5]) for (const z of [0.6, 1.7]) box(STEEL, x, 1.38, z, 0.04, 0.32, 0.04);

  // gauge bridges across the rims, each with a wave gauge and its sensor box
  for (const x of [-1.24, 0, 1.24]) {
    box(IVORY, x, 0.8, fcz, 0.08, 0.06, fd);
    box(NAVY, x, 0.88, fcz + 0.1, 0.12, 0.12, 0.1);
    box(STEEL, x, 0.62, fcz + 0.1, 0.02, 0.38, 0.02);
    box(BUTTER, x, 0.95, fcz + 0.1, 0.05, 0.02, 0.05);
  }
  bar(DARK, [1.24, 0.9, fcz - 0.3], [1.24, 0.9, z0 + 0.1], 0.02);

  // a lifebuoy on the right inner wall, a cone by the door
  const ring = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ring.push(transform(box(k % 2 ? WHITE : RED, 0, 0, 0, 0.17, 0.08, 0.08), { rotZ: (a * 180) / Math.PI + 90, move: [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.04] })); }
  place(ring, 4.8, 1.3, 1.3, '-x');
  cone(-4.4, 1.2, 0.12);

  return { ...out, bake: { rays: 48, far: 1.0 } };
}
