// 선형 가속기 실험동: the original's long open hall. The cream accelerator ring under its gantry (teal posts, cream
// slab) at the left and the tall operator desk with its screen stay where they were; the linac tube with copper
// cavities runs behind them along the hall, with klystron cabinets, a bench and shelves at the back wall.
import { box, cylinder } from '../../kit.mjs';
import { buildLab, ring, P, mix } from './_bundle-bld001.mjs';

export default async function make(row) {
  return buildLab(row, {
    name: row.name, en: 'LINEAR ACCELERATOR HALL', plate: '과학로 27-2', label: '선형 가속기 관람석', icon: 'linac',
    wall: mix(P.peach, P.blush, 0.25), band: mix(P.teal, P.navy, 0.5), accent: P.navy, trim: P.ivory, pent: mix(P.mint, P.teal, 0.3), cap: mix(P.cream, P.butter, 0.45),
    inner: mix(P.ivory, P.peach, 0.2), wain: mix(P.mint, P.white, 0.15), floor: mix(P.sand, P.white, 0.35),
    signBg: mix(P.teal, P.navy, 0.45), signAccent: P.butter, posterBg: P.clay, awning: [P.teal, P.ivory], bloom: P.butter, bike: P.sky,
    doorFrame: P.navy, tank: mix(P.butter, P.clay, 0.25), xL: -4.18, xR: 4.22, pentX: 0.02, pentW: 3.78, signX: 0.4, signW: 3.3,
    winX: [-1.91, 0.02, 1.95], noCrane: true, winStart: 1,
    exhibit({ fl, xi0, xi1, zi, zf, Ht, col, patch, STEEL, DARK, A, chair }) {
      const T = col(mix(P.teal, P.navy, 0.2)), C = col(P.ivory);
      // the gantry: four teal posts and the cream slab, with a hoist and lamp under it
      for (const x of [xi0 + 0.07, -2.02]) for (const z of [-0.77, 0.78]) box(T, x, (fl + 3.72) / 2, z, 0.14, 3.72 - fl, 0.14);
      box(C, (xi0 - 0.12 - 1.91) / 2, 3.815, 0.01, -1.91 - xi0 + 0.12, 0.19, 1.78);
      box(T, (xi0 - 1.91) / 2, 3.68, 0.86, -1.91 - xi0, 0.08, 0.06);
      // the gantry's outer posts show on the left wall outside, as in the original
      for (const z of [-0.77, 0.78]) box(T, -4.22, (0.04 + 3.72) / 2, z, 0.08, 3.68, 0.14);
      box(col(P.navy), -3.1, 3.55, 0.0, 0.36, 0.26, 0.36);
      box(DARK, -3.1, 3.12, 0.0, 0.02, 0.6, 0.02);
      box(col(P.butter), -3.1, 2.8, 0.0, 0.14, 0.08, 0.08);
      // the ring: a cream drum facing the street on a teal cradle, dark bore, coloured coil marks
      const rx = -3.11, ry = 1.7;
      ring(C, rx, ry, 0.0, 0.74, 0.36, 1.0, 16);
      cylinder(col(mix(P.navy, P.charcoal, 0.4)), rx, ry, -0.2, 0.56, 0.6, { axis: 'z', seg: 16, res: 1 });
      for (const a of [45, 135, 225, 315]) {
        const r = (a * Math.PI) / 180;
        box(col(a % 180 === 45 ? P.clay : P.butter), rx + 0.74 * Math.cos(r), ry + 0.74 * Math.sin(r), 0.51, 0.22, 0.22, 0.03);
      }
      box(T, rx, fl + 0.32, 0.0, 1.3, 0.24, 0.9);
      for (const s of [-1, 1]) box(T, rx + s * 0.45, fl + 0.65, 0.0, 0.16, 0.44, 0.7);
      // the tall desk with its screen, as the original, and a stool
      const dx = -1.64;
      box(col(mix(P.sand, P.white, 0.3)), dx, 1.19, 0.01, 0.93, 0.14, 1.06);
      for (const x of [-2.0, -1.27]) box(T, x, (fl + 1.12) / 2, 0.01, 0.11, 1.12 - fl, 0.84);
      box(DARK, dx, 1.62, -0.27, 1.17, 0.7, 0.12);
      patch(dx, 1.62, -0.208, 1.08, 0.62, '+z', A.screen);
      box(col(P.lilac), dx + 0.3, 1.3, 0.3, 0.16, 0.1, 0.12);
      cylinder(col(P.blush), dx - 0.1, fl + 0.72, 0.75, 0.17, 0.06, { seg: 10, res: 1 });
      box(DARK, dx - 0.1, (fl + 0.7) / 2, 0.75, 0.05, 0.7 - fl, 0.05);
      box(DARK, dx - 0.1, fl + 0.02, 0.75, 0.36, 0.04, 0.36);
      // the linac behind: a steel tube with copper and brass cavities on stands, from the ring to the right wall
      const y = 1.05, lz = -1.0, x0 = rx + 0.2, x1 = xi1 - 0.3, L = x1 - x0;
      cylinder(STEEL, (x0 + x1) / 2, y, lz, 0.09, L, { axis: 'x', seg: 10, res: L });
      const n = Math.floor((L - 0.6) / 0.55);
      for (let i = 0; i < n; i++) cylinder(col(i % 2 ? P.brass : P.clay), x0 + 0.7 + i * 0.55, y, lz, 0.19, 0.14, { axis: 'x', seg: 10, res: 1 });
      for (let x = x0 + 0.95; x < x1; x += 1.65) { box(STEEL, x, (fl + y) / 2, lz, 0.07, y - fl, 0.07); box(STEEL, x, fl + 0.02, lz, 0.34, 0.04, 0.3); }
      box(col(P.navy), x1 + 0.05, y, lz, 0.3, 0.5, 0.5);
      patch(x1 + 0.05, y + 0.05, lz + 0.252, 0.26, 0.26, '+z', A.warn);
      // klystron cabinets along the back wall
      for (let i = 0; i < 3; i++) {
        const x = 0.75 + i * 0.85;
        box(col(mix(P.sky, P.navy, 0.2)), x, fl + 0.6, zi + 0.16, 0.66, 1.2, 0.3);
        box(col(P.mint), x - 0.18, fl + 1.02, zi + 0.312, 0.07, 0.07, 0.01);
        box(col(P.blush), x - 0.06, fl + 1.02, zi + 0.312, 0.07, 0.07, 0.01);
        box(col(P.white), x + 0.1, fl + 0.55, zi + 0.312, 0.3, 0.5, 0.01);
      }
      // operator desk at the front right, screen facing the chair
      const ox = 3.2, oz = 1.2;
      box(col(mix(P.sand, P.white, 0.3)), ox, fl + 0.72, oz, 1.0, 0.05, 0.5);
      for (const s of [-1, 1]) box(DARK, ox + s * 0.45, (fl + 0.7) / 2 + 0.06, oz, 0.05, 0.7 - fl, 0.45);
      box(DARK, ox, fl + 1.02, oz - 0.12, 0.62, 0.42, 0.05);
      patch(ox, fl + 1.02, oz - 0.094, 0.56, 0.38, '+z', A.screen);
      chair(ox - 0.1, oz + 0.45, '-z');
    },
    life({ fl, xi0, xi1, zi, zf, zr, Ht, labBench, shelf, crate, extinguisher, clock, plant, ipatch, bd, A }) {
      labBench(-1.3, zi + 0.3, 1.5, 'x', { flask: P.butter, boxC: P.mint });
      shelf(xi1 - 0.55, zi + 0.17, 0.9, 1.8, '+z');
      clock('-z', bd, Ht * 0.62);
      extinguisher(bd + 0.62, zi + 0.12);
      crate(xi1 - 0.3, zr + 0.35, 0.44); crate(xi1 - 0.75, zr + 0.35, 0.4, mix(P.mint, P.teal, 0.2));
      plant(1.9, zf - 0.4, 0.9, P.blush, fl);
      ipatch('+x', 0.3, 1.5, 0.01, 0.42, 0.49, A.chart);
      ipatch('+x', 1.1, 1.6, 0.01, 0.66, 0.22, A.label);
    },
  });
}
