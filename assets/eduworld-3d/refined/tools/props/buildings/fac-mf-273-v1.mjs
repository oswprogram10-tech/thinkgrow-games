// 중성자 산란 실험동: the original's open hall. The tall teal rack of mint detector panels stays at the left, passing
// out through the side wall, and the glazed control booth (teal floor, mint glazing, desk and screen) at the right;
// between them the neutron guide runs from the back wall to the sample tank, under the overhead crane.
import { box, cylinder, decal } from '../../kit.mjs';
import { buildLab, P, mix } from './_bundle-bld001.mjs';

export default async function make(row) {
  return buildLab(row, {
    name: row.name, en: 'NEUTRON SCATTERING LAB', plate: '과학로 27-3', label: '중성자 실험 관람', icon: 'neutron',
    wall: mix(P.mint, P.sage, 0.35), band: mix(P.teal, P.navy, 0.5), accent: P.butter, trim: P.ivory, pent: mix(P.sky, P.teal, 0.25), cap: mix(P.cream, P.butter, 0.45),
    inner: mix(P.ivory, P.mint, 0.18), wain: mix(P.lilac, P.white, 0.2), floor: mix(P.sky, P.white, 0.45),
    signBg: P.clay, signAccent: P.ivory, posterBg: P.navy, awning: [P.butter, P.ivory], bloom: P.lilac, bike: P.blush,
    doorFrame: mix(P.teal, P.navy, 0.3), tank: mix(P.sky, P.navy, 0.25), xL: -2.88, xR: 3.12, pentX: 0.12, signX: 0.35,
    winX: [-1.26, 0.12, 1.5], openings: [{ side: -1, z0: -0.62, z1: 0.68, y1: 2.98 }], craneZ: 1.55, hoistX: -0.1, winStart: 2,
    exhibit({ fl, xi0, xi1, zi, zf, col, patch, ipatch, GL, STEEL, DARK, A, chair }) {
      const T = col(mix(P.teal, P.navy, 0.2)), M = col(mix(P.mint, P.teal, 0.12)), Cr = col(P.ivory);
      // the detector rack: two teal end frames (one outside the wall), three cream shelves, mint panels
      for (const x of [-3.265, -0.95]) box(T, x, 2.79 / 2 + 0.02, 0.025, 0.11, 2.75, 0.93);
      for (const y of [0.285, 1.215, 2.145]) {
        box(Cr, -2.11, y, 0.025, 2.32, 0.11, 0.93);
        for (const x of [-2.765, -2.115, -1.465]) for (const z of [-0.19, 0.025, 0.245]) box(M, x, y + 0.33, z, 0.51, 0.55, 0.05);
        for (const x of [-2.765, -2.115, -1.465]) box(col(P.butter), x, y + 0.52, 0.275, 0.18, 0.06, 0.01);
      }
      box(T, -2.1, 2.77, 0.025, 2.4, 0.06, 0.95);
      // cables from the rack to the floor duct
      box(DARK, -0.82, fl + 1.2, 0.3, 0.05, 2.4, 0.05);
      box(DARK, -0.55, fl + 0.02, 0.3, 0.6, 0.04, 0.12);
      // the control booth: teal raised floor, mint lower walls, glazing frame, roof, desk and screen
      const bx0 = 1.0, bx1 = xi1, bz0 = -0.58, bz1 = 1.31, fy = fl + 0.1, top = fl + 1.86;
      box(T, (bx0 + bx1) / 2, (fl + fy) / 2, (bz0 + bz1) / 2, bx1 - bx0, fy - fl, bz1 - bz0);
      box(col(mix(P.sand, P.white, 0.2)), (bx0 + bx1) / 2, (fy + top) / 2, bz0, bx1 - bx0, top - fy, 0.1);
      patch(2.4, fy + 1.05, bz0 + 0.052, 0.4, 0.53, '+z', A.poster);
      // glazed side (facing -x, the hall), as the original's mint panel
      const gx = bx0 - 0.03, gz = (bz0 + bz1) / 2, gd = bz1 - bz0;
      box(col(mix(P.mint, P.white, 0.15)), gx, fy + 0.4, gz, 0.1, 0.8, gd);
      for (const z of [bz0 + 0.05, gz, bz1 - 0.05]) box(T, gx, (fy + top) / 2, z, 0.08, top - fy, 0.08);
      decal(GL, gx - 0.051, fy + 1.33, gz - gd / 4, gd / 2 - 0.1, 0.98, '-x');
      decal(GL, gx - 0.051, fy + 1.33, gz + gd / 4, gd / 2 - 0.1, 0.98, '-x');
      box(T, gx, top, gz, 0.1, 0.08, gd);
      box(T, (bx0 + bx1) / 2, top, bz1 - 0.04, bx1 - bx0, 0.08, 0.08);
      box(Cr, gx, top + 0.06, gz, 0.16, 0.05, gd + 0.1);
      // desk (as the original's), screen facing the street, chair
      const dx = 2.165, dz = 0.385;
      box(col(mix(P.sand, P.white, 0.3)), dx, 1.19 - 0.12 + fy, dz, 1.39, 0.12, 1.05);
      for (const x of [1.605, 2.725]) box(T, x, (fy + 1.13) / 2, dz, 0.11, 1.13 - fy, 0.83);
      box(DARK, dx, 1.62 + 0.1, 0.105, 1.17, 0.7, 0.13);
      patch(dx, 1.72, 0.172, 1.08, 0.62, '+z', A.screen);
      box(col(P.peach), dx + 0.45, fy + 1.15, dz + 0.3, 0.16, 0.08, 0.12);
      chair(dx - 0.2, 1.05, '-z', P.teal);
      // the neutron guide from the back wall to the sample tank, with shielding blocks
      const sx = 0.0, sz = -0.35, y = fl + 0.95;
      cylinder(STEEL, sx, y, (zi + sz) / 2, 0.11, sz - zi - 0.3, { axis: 'z', seg: 10, res: 9 });
      for (const z of [zi + 0.35, zi + 1.05]) { box(col(mix(P.sand, P.warmGrey, 0.3)), sx, (fl + y + 0.3) / 2, z, 0.6, y + 0.3 - fl, 0.45); box(col(P.butter), sx, y + 0.31, z, 0.4, 0.03, 0.3); }
      cylinder(col(P.navy), sx, fl + 0.55, sz, 0.38, 0.9, { seg: 14, bevel: 0.05, res: 1 });
      cylinder(Cr, sx, fl + 1.08, sz, 0.24, 0.16, { seg: 12, res: 1 });
      box(col(P.butter), sx, fl + 1.21, sz, 0.1, 0.1, 0.1);
      patch(sx, fl + 0.55, sz + 0.385, 0.26, 0.26, '+z', A.warn);
    },
    life({ fl, xi0, xi1, zi, zf, zr, Ht, labBench, shelf, crate, extinguisher, clock, plant, ipatch, bd, A }) {
      labBench(1.95, zi + 0.3, 1.7, 'x', { flask: P.blush, boxC: P.sky });
      shelf(-0.8, zi + 0.17, 0.8, 1.8, '+z', mix(P.lilac, P.white, 0.4));
      clock('-z', bd, Ht * 0.62);
      extinguisher(bd + 0.58, zi + 0.12);
      crate(0.75, zf - 0.35, 0.42); crate(0.75, zf - 0.35, 0.32, mix(P.sky, P.navy, 0.2), fl + 0.34);
      plant(-0.4, zf - 0.32, 0.85, P.butter, fl);
      ipatch('-x', 1.45, 1.55, 0.01, 0.66, 0.22, A.label);
      ipatch('+x', 1.75, 2.35, 0.01, 0.42, 0.49, A.chart);
    },
  });
}
