// 방사광 가속기 연구소: the original's open research hall. Its slatted beamline hutch (teal legs, teal top, cream
// slats) stays where it was, passing out through the left wall; the storage-ring arc with its magnets feeds it, an
// operator desk watches it, and the back wall has the lab bench, shelves and clock.
import { box, cylinder, transform } from '../../kit.mjs';
import { buildLab, arcXZ, P, mix } from './_bundle-bld001.mjs';

export default async function make(row) {
  return buildLab(row, {
    name: row.name, en: 'SYNCHROTRON LIGHT LAB', plate: '과학로 27-1', label: '방사광 관람 구역', icon: 'ring',
    wall: mix(P.butter, P.peach, 0.3), band: mix(P.teal, P.navy, 0.5), accent: P.clay, trim: P.ivory, pent: mix(P.mint, P.teal, 0.3), cap: mix(P.cream, P.butter, 0.45),
    inner: mix(P.ivory, P.butter, 0.25), wain: mix(P.sky, P.white, 0.2), floor: mix(P.sky, P.white, 0.3),
    signBg: P.navy, signAccent: P.butter, posterBg: P.teal, awning: [P.clay, P.ivory], bloom: P.blush, bike: P.mint,
    doorFrame: P.teal, xL: -2.58, xR: 3.42, pentX: 0.42, signX: 0.75, winX: [-0.96, 0.42, 1.8],
    openings: [{ side: -1, z0: -0.66, z1: 0.7, y1: 1.5 }], craneZ: 1.15, hoistX: 2.2,
    exhibit({ fl, xL, xi0, xi1, zi, zf, col, patch, STEEL, DARK, A, chair }) {
      // the hutch: two teal panel legs (one outside the wall), the teal top, seven cream slats
      const T = col(mix(P.teal, P.navy, 0.25)), C = col(P.ivory);
      for (const x of [-3.17, -0.44]) box(T, x, (fl + 1.01) / 2, 0.02, 0.14, 1.01 - fl, 0.96);
      box(T, -1.8, 1.1, 0.03, 3.4, 0.17, 0.96);
      for (let k = 0; k < 7; k++) box(C, -3.27 + k * 0.49, 1.235, 0.025, 0.16, 0.05, 0.93);
      box(col(P.butter), -1.8, 1.05, 0.52, 3.4, 0.05, 0.02);
      // outside, under the hutch's outer end: sample crates and a tagged cart
      box(col(mix(P.sand, P.clay, 0.2)), -3.0, 0.24, -0.2, 0.36, 0.4, 0.36);
      box(col(mix(P.sky, P.navy, 0.2)), -3.0, 0.24, 0.25, 0.36, 0.4, 0.36);
      box(col(P.white), -2.81, 0.3, 0.25, 0.005, 0.12, 0.2);
      // under the top: a detector box and sample drawers
      box(col(P.navy), -1.25, fl + 0.36, 0.0, 0.6, 0.6, 0.6);
      patch(-1.25, fl + 0.42, 0.302, 0.36, 0.27, '+z', A.warn);
      box(col(P.lilac), -2.05, fl + 0.25, 0.05, 0.5, 0.36, 0.5);
      box(col(P.white), -2.05, fl + 0.3, 0.302, 0.2, 0.04, 0.01);
      // on the top: a sample stage and a small camera
      cylinder(col(P.blush), -1.0, 1.33, 0.0, 0.1, 0.14, { seg: 10, res: 1 });
      box(DARK, -1.6, 1.33, 0.0, 0.22, 0.14, 0.16);
      // the storage ring arc with magnets on stands, in the right part of the hall
      const cx = 1.9, cz = -0.3, R = 1.25, y = fl + 0.82;
      arcXZ(col(P.ivory), cx, y, cz, R, 0.24, 0.22, 32, 168, 12);
      arcXZ(col(P.clay), cx, y + 0.12, cz, R, 0.1, 0.03, 32, 168, 6);
      for (const a of [50, 90, 130]) {
        const r = (a * Math.PI) / 180, x = cx + R * Math.cos(r), z = cz + R * Math.sin(r);
        box(col(P.navy), x, y, z, 0.36, 0.4, 0.36);
        box(col(P.butter), x, y + 0.22, z, 0.26, 0.05, 0.26);
        box(STEEL, x, (fl + y - 0.2) / 2, z, 0.08, y - 0.2 - fl, 0.08);
      }
      // beamline from the arc's end into the hutch's detector
      const a0 = (168 * Math.PI) / 180, ax = cx + R * Math.cos(a0), az = cz + R * Math.sin(a0), hx = -0.95, hz = 0.0;
      const L = Math.hypot(hx - ax, hz - az), ang = (Math.atan2(hz - az, hx - ax) * 180) / Math.PI;
      const pipe = cylinder(STEEL, 0, 0, 0, 0.05, L, { axis: 'x', seg: 8, res: 9 });
      transform(pipe, { rotY: -ang }); transform(pipe, { move: [(ax + hx) / 2, y, (az + hz) / 2] });
      for (const k of [0.35, 0.75]) {
        const x = ax + (hx - ax) * k, z = az + (hz - az) * k;
        cylinder(col(P.butter), x, y, z, 0.1, 0.12, { axis: 'x', seg: 10, res: 1 });
        box(STEEL, x, (fl + y) / 2, z, 0.05, y - fl, 0.05);
      }
      // operator desk at the front right, screen facing the chair
      const dx = 2.55, dz = 1.45;
      box(col(mix(P.sand, P.white, 0.3)), dx, fl + 0.72, dz, 1.0, 0.05, 0.5);
      for (const s of [-1, 1]) box(DARK, dx + s * 0.45, (fl + 0.7) / 2 + 0.06, dz, 0.05, 0.7 - fl, 0.45);
      box(DARK, dx, fl + 1.02, dz - 0.12, 0.62, 0.42, 0.05);
      patch(dx, fl + 1.02, dz - 0.094, 0.56, 0.38, '+z', A.screen);
      box(col(P.lilac), dx + 0.35, fl + 0.8, dz + 0.05, 0.14, 0.12, 0.1);
      chair(dx - 0.1, dz + 0.45, '-z');
    },
    life({ fl, xi0, xi1, zi, zf, zr, patch, labBench, shelf, crate, extinguisher, clock, plant, ipatch, bd, A, Ht }) {
      labBench(0.75, zi + 0.3, 1.7, 'x', { flask: P.mint, boxC: P.lilac });
      shelf(2.7, zi + 0.17, 0.95, 1.75, '+z');
      clock('-z', bd, Ht * 0.62);
      extinguisher(bd + 0.6, zi + 0.12);
      crate(xi1 - 0.3, zr + 0.3, 0.44); crate(xi1 - 0.3, zr + 0.3, 0.34, mix(P.sky, P.navy, 0.2), fl + 0.36);
      plant(xi0 + 0.3, zf - 0.35, 0.9, P.butter, fl);
      plant(-3.1, -1.7, 0.9, P.blush, 0.04); plant(-3.1, 1.5, 0.8, P.lilac, 0.04);
      patch(-2.586, 1.6, 1.35, 0.46, 0.61, '-x', A.poster);
      ipatch('+x', 1.4, 1.5, 0.01, 0.42, 0.49, A.chart);
      ipatch('-x', 1.45, 1.6, 0.01, 0.66, 0.22, A.label);
      ipatch('-x', -1.45, 2.4, 0.01, 0.4, 0.53, A.poster);
    },
  });
}
