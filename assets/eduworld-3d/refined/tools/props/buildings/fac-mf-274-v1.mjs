// 고자기장 연구동: the original's low open hall. The teal plinth with the cream magnet cube, its teal ring on the
// front and the cream yoke at its back stay where they were, passing out through the left wall; a power rack,
// cryogen dewars, an operator desk, a bench and shelves fill the rest of the room under the overhead crane.
import { box, cylinder } from '../../kit.mjs';
import { buildLab, ring, P, mix } from './_bundle-bld001.mjs';

export default async function make(row) {
  return buildLab(row, {
    name: row.name, en: 'HIGH MAGNETIC FIELD LAB', plate: '과학로 27-4', label: '자기장 주의 구역', icon: 'magnet',
    wall: mix(P.sky, P.lilac, 0.3), band: mix(P.teal, P.navy, 0.5), accent: P.blush, trim: P.ivory, pent: mix(P.mint, P.teal, 0.3), cap: mix(P.cream, P.butter, 0.45),
    inner: mix(P.ivory, P.sky, 0.15), wain: mix(P.butter, P.white, 0.15), floor: mix(P.sage, P.white, 0.45),
    signBg: P.navy, signAccent: P.blush, posterBg: P.clay, awning: [P.blush, P.ivory], bloom: P.butter, bike: P.butter,
    doorFrame: P.navy, tank: mix(P.butter, P.clay, 0.2), xL: -2.89, xR: 3.11, pentX: 0.11, signX: 0.45, signW: 2.8,
    winX: [-1.27, 0.11, 1.49], openings: [{ side: -1, z0: -0.94, z1: 1.0, y1: 2.5 }], craneZ: 1.45, hoistX: 0.6, hookY: 1.9, winStart: 3, backDoorX: -2.25,
    exhibit({ fl, xi0, xi1, zi, zf, col, patch, STEEL, DARK, A, chair }) {
      const T = col(mix(P.teal, P.navy, 0.2)), C = col(P.ivory);
      // plinth (out through the wall) with a hazard edge
      box(T, -2.115, 0.31, 0.03, 2.17, 0.62, 1.7);
      patch(-1.6, 0.5, 0.882, 1.0, 0.12, '+z', A.hazard);
      for (const x of [-2.55, -1.35]) box(col(P.butter), x, 0.63, 0.75, 0.12, 0.02, 0.12);
      // the yoke: a cream slab standing across the wall, with bolts
      box(C, -2.815, 1.475, 0.03, 0.47, 1.71, 1.24);
      for (const y of [1.0, 1.9]) for (const z of [-0.4, 0.46]) box(STEEL, -2.57, y, z, 0.02, 0.08, 0.08);
      // the magnet cube, coil band, ring and bore on its front, cryostat on top
      const mx = -1.655, my = 1.125;
      box(col(mix(P.cream, P.sand, 0.4)), mx, my, 0.025, 1.09, 1.01, 1.01);
      box(col(P.navy), mx, my - 0.25, 0.025, 1.13, 0.16, 1.05);
      ring(T, mx, 1.24, 0.57, 0.3, 0.1, 0.1, 14);
      cylinder(DARK, mx, 1.24, 0.54, 0.22, 0.04, { axis: 'z', seg: 14, res: 1 });
      cylinder(STEEL, mx, 1.63 + 0.16, 0.025, 0.24, 0.32, { seg: 14, bevel: 0.04, res: 1 });
      cylinder(col(P.white), mx, 2.0, 0.025, 0.08, 0.1, { seg: 10, res: 1 });
      box(col(P.butter), mx + 0.2, 2.0, 0.025, 0.12, 0.08, 0.04);
      // a sample rod on a stand in front of the bore
      box(STEEL, mx, (fl + 1.24) / 2, 1.2, 0.05, 1.24 - fl, 0.05);
      box(STEEL, mx, fl + 0.02, 1.2, 0.3, 0.04, 0.3);
      box(col(P.blush), mx, 1.24, 0.95, 0.06, 0.06, 0.5);
      // power rack with lights and a screen, cables in a floor duct to the plinth
      const rx = 0.55, rz = zi + 0.25;
      box(col(mix(P.sky, P.navy, 0.3)), rx, fl + 0.75, rz, 0.6, 1.5, 0.45);
      for (let k = 0; k < 3; k++) box(col([P.mint, P.butter, P.blush][k]), rx - 0.14 + k * 0.14, fl + 1.3, rz + 0.226, 0.07, 0.07, 0.01);
      patch(rx, fl + 0.85, rz + 0.226, 0.44, 0.33, '+z', A.screen);
      box(DARK, (rx - 1.05) / 2, fl + 0.02, -1.15, rx + 1.05, 0.04, 0.14);
      box(DARK, -1.05, fl + 0.02, -0.98, 0.14, 0.04, 0.35);
      // cryogen dewars by the rack
      for (const [x, z, r] of [[1.15, zi + 0.3, 0.2], [1.55, zi + 0.28, 0.16]]) {
        cylinder(col(P.white), x, fl + 0.4, z, r, 0.8, { seg: 12, bevel: 0.05, res: 1 });
        cylinder(col(P.sky), x, fl + 0.84, z, r * 0.4, 0.1, { seg: 8, res: 1 });
      }
      patch(1.15, fl + 0.45, zi + 0.505, 0.24, 0.24, '+z', A.warn);
      // operator desk at the front right, screen facing the chair
      const ox = 2.1, oz = 1.35;
      box(col(mix(P.sand, P.white, 0.3)), ox, fl + 0.72, oz, 1.0, 0.05, 0.5);
      for (const s of [-1, 1]) box(DARK, ox + s * 0.45, (fl + 0.7) / 2 + 0.06, oz, 0.05, 0.7 - fl, 0.45);
      box(DARK, ox, fl + 1.02, oz - 0.12, 0.62, 0.42, 0.05);
      patch(ox, fl + 1.02, oz - 0.094, 0.56, 0.38, '+z', A.screen);
      chair(ox - 0.1, oz + 0.45, '-z', P.blush);
    },
    life({ fl, xi0, xi1, zi, zf, zr, Ht, labBench, shelf, crate, extinguisher, clock, plant, ipatch, bd, A }) {
      labBench(xi1 - 0.3, -0.75, 1.3, 'z', { face: -1, sx: 0.25, flask: P.sky, boxC: P.butter });
      shelf(2.35, zi + 0.17, 0.9, 1.45, '+z', mix(P.butter, P.white, 0.5));
      clock('-z', bd, 1.9);
      extinguisher(bd + 0.6, zi + 0.12);
      crate(-0.25, zf - 0.35, 0.42, mix(P.sand, P.clay, 0.2)); crate(0.25, zf - 0.32, 0.34, mix(P.mint, P.teal, 0.2));
      plant(xi1 - 0.3, zf - 0.35, 0.85, P.blush, fl);
      ipatch('+x', 0.6, 1.5, 0.01, 0.42, 0.49, A.chart);
    },
  });
}
