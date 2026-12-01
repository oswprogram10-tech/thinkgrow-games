// 전파 무반사 시험동 (RF anechoic test hall): an open diorama like the original: floor slab, back and side walls, a roof
// slab and monitor over the back half, no front wall. Inside, in the original's places: the rack of pyramid absorbers
// on the left wall and the antenna test table under its gantry rails at the right; a bench with a signal generator at
// the back. Outside: the absorber store on the -x wall and the outdoor antenna stand on the +x side.
// Shared builder: _bundle-bld003.mjs.
import { makeLab } from './_bundle-bld003.mjs';

export default async function make(row) {
  return makeLab(row, {
    kind: 'rf', name: row.name, wing: 'B동', num: '28-0', lamp: '시험중', lampBg: [232, 120, 60], sideLabel: '흡수체 보관', posterLine: '전파가 숨는 방',
    wall: [246, 198, 168], accent: [96, 140, 196], roof: [96, 148, 178], panel: [164, 202, 232], door: [86, 124, 176], canopy: [96, 140, 196],
    awning: [108, 160, 214], signBg: [64, 96, 160], plinth: [178, 120, 104], tank: [244, 214, 120],
    inner: [254, 242, 232], dado: [190, 212, 240], floor: [200, 222, 246], mat: [86, 124, 190],
    bx0: -3.64, bx1: 3.36, bz0: -2.89, bz1: 2.61, H: 3.12, top: 3.84,
    slab: { x0: -3.73, x1: 3.45, z0: -2.89, z1: -0.25 }, mon: { x0: -1.71, x1: 1.44, z0: -2.57, z1: -0.58, top: 3.72 }, lid: { x0: -1.89, x1: 1.61, z0: -2.70, z1: -0.45 },
    tank3: [-2.75, -1.55], vent: [-2.75, -0.6], condenser: [2.45, -2.1],
    backWins: [-1.75, -0.14, 1.47], backY: [1.72, 2.32], sideWinZ: -1.6, sideAwning: true, clock: [-0.95, 2.3],
    extra: (k) => { rack(k); rackOut(k); table(k); stand(k); dish(k); back(k); },
  });
}

/** The absorber rack inside on the left wall (where the original's rack stands): posts, three shelves, blue foam blocks
 * with pyramid tops. */
function rack({ M, box, transform, xi0, FY }) {
  const x0 = xi0 + 0.02, x1 = -1.55, z0 = -0.4, z1 = 0.53, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
  for (const x of [x0 + 0.03, x1 - 0.03]) for (const z of [z0 + 0.03, z1 - 0.03]) box(M.metal, x, (FY + 2.3) / 2, z, 0.05, 2.3 - FY, 0.05);
  [0.29, 1.21, 2.14].forEach((y, r) => {
    box(M.trim, xc, y, zc, x1 - x0, 0.05, z1 - z0);
    for (let i = 0; i < 3; i++) {
      const bx = x0 + (x1 - x0) * (i + 0.5) / 3, m = (i + r) % 2 ? M.mat : M.panel;
      box(m, bx, y + 0.1, zc, 0.52, 0.16, 0.8);
      const p = box(m, bx, y + 0.2, zc, 0.5, 0.3, 0.3); transform(p, { rotX: 45, about: [bx, y + 0.2, zc] });
    }
  });
}

/** Absorber store on the -x wall outside: posts, three shelves, blue pyramid wedges, a little roof. */
function rackOut({ M, box, transform, bx0 }) {
  const x0 = -3.96, xc = (x0 + bx0) / 2, w = bx0 - x0, z0 = -0.40, z1 = 0.53;
  for (const z of [z0 + 0.03, z1 - 0.03]) box(M.metal, x0 + 0.03, 1.38, z, 0.05, 2.76, 0.05);
  for (const y of [0.29, 1.21, 2.14]) box(M.metal, xc, y, (z0 + z1) / 2, w, 0.05, z1 - z0);
  box(M.canopy, xc, 2.75, (z0 + z1) / 2, w, 0.08, z1 - z0);
  for (const y of [0.31, 1.23, 2.16]) for (let i = 0; i < 3; i++) {
    const z = z0 + 0.16 + i * 0.31, p = box(i % 2 ? M.awnA : M.panel, xc, y + 0.26, z, 0.22, 0.4, 0.22);
    transform(p, { rotX: 45, about: [xc, y + 0.26, z] });
  }
}

/** The antenna test table at the right (the original's table and gantry rails): turntable, horn, device under test. */
function table({ M, box, cylinder, xi1, FY }) {
  const x0 = 0.55, x1 = xi1 - 0.02, z0 = -0.44, z1 = 1.42, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, top = 0.81;
  for (const x of [x0 + 0.25, x1 - 0.25]) box(M.door, x, (FY + top) / 2, zc, 0.24, top - FY - 0.06, z1 - z0 - 0.3);
  box(M.trim, xc, top - 0.04, zc, x1 - x0, 0.08, z1 - z0);
  box(M.mat, xc, top + 0.005, zc, x1 - x0 - 0.1, 0.01, z1 - z0 - 0.1);
  cylinder(M.metal, xc - 0.5, top + 0.05, zc, 0.3, 0.08, { seg: 14, res: 5 });
  box(M.white, xc - 0.5, top + 0.22, zc, 0.3, 0.26, 0.22); box(M.screen, xc - 0.5, top + 0.24, zc + 0.115, 0.2, 0.12, 0.01);
  box(M.yellow, xc + 0.6, top + 0.2, zc - 0.3, 0.22, 0.24, 0.42); box(M.yellow, xc + 0.6, top + 0.2, zc - 0.58, 0.12, 0.14, 0.16);
  box(M.dark, xc + 0.6, top + 0.2, zc - 0.085, 0.18, 0.2, 0.01);
  box(M.metal, xc + 0.6, top + 0.04, zc - 0.3, 0.3, 0.08, 0.3);
  // gantry: four posts and the rails at 1.7 m, a probe hanging from the cross rail
  for (const x of [x0 + 0.06, x1 - 0.06]) for (const z of [z0 + 0.06, z1 - 0.06]) box(M.canopy, x, (top + 1.71) / 2, z, 0.06, 1.71 - top, 0.06);
  for (const z of [z0 + 0.06, z1 - 0.06]) box(M.canopy, xc, 1.71, z, x1 - x0, 0.08, 0.08);
  box(M.awnA, xc - 0.1, 1.73, zc, 0.12, 0.1, z1 - z0);
  box(M.dark, xc - 0.1, 1.5, zc, 0.03, 0.4, 0.03); box(M.red, xc - 0.1, 1.28, zc, 0.08, 0.08, 0.08);
  // a cable across the floor to the wall
  box(M.dark, xc - 0.2, FY + 0.01, z1 - 0.1, 0.03, 0.02, 0.9);
}

/** The outdoor antenna stand on the +x side: plinth, turntable, horn antenna, gantry rails. */
function stand({ M, box, cylinder, bx1 }) {
  const x1 = 3.96, xc = (bx1 + x1) / 2, w = x1 - bx1, z0 = -0.44, z1 = 1.42, zc = (z0 + z1) / 2;
  box(M.pave, xc, 0.235, zc, w, 0.47, z1 - z0);
  box(M.trim, xc, 0.49, zc, w, 0.04, z1 - z0);
  cylinder(M.metal, xc - 0.02, 0.56, zc, 0.24, 0.1, { seg: 12, res: 5 });
  box(M.metal, xc - 0.02, 0.8, zc, 0.06, 0.4, 0.06);
  box(M.yellow, xc - 0.02, 1.08, zc, 0.22, 0.24, 0.42);
  box(M.yellow, xc - 0.02, 1.08, zc - 0.28, 0.12, 0.14, 0.16);
  box(M.dark, xc - 0.02, 1.08, zc + 0.215, 0.18, 0.2, 0.01);
  for (const z of [z0 + 0.05, z1 - 0.05]) box(M.canopy, x1 - 0.05, 1.12, z, 0.08, 1.3, 0.08);
  for (const z of [z0 + 0.03, z1 - 0.03]) box(M.canopy, xc, 1.71, z, w, 0.1, 0.1);
}

/** The bench at the back wall: signal generator, analyser with a screen, chair, a shelf with boxes; a plant. */
function back(k) {
  const { M, box, zi0, xi1, bz1, FY } = k;
  k.labBench(k, -1.3, 2.0, zi0, zi0 + 0.62);
  box(M.white, -0.7, 1.08, zi0 + 0.3, 0.6, 0.28, 0.4); box(M.screen, -0.8, 1.1, zi0 + 0.505, 0.3, 0.18, 0.01); box(M.glow, -0.8, 1.1, zi0 + 0.511, 0.24, 0.02, 0.003);
  box(M.dark, 0.2, 1.0, zi0 + 0.3, 0.6, 0.12, 0.36); for (const x of [0.0, 0.15, 0.3]) box(M.awnA, x, 1.0, zi0 + 0.485, 0.06, 0.04, 0.01);
  k.monitor(k, 1.2, 0.92, zi0 + 0.3, 0.6, 0.38);
  k.chair(k, 0.5, zi0 + 1.0, 0);
  k.shelf(k, 2.25, xi1 - 0.02, zi0, zi0 + 0.4, 1.4);
  k.plant(k, xi1 - 0.3, bz1 - 0.35, 1.1, FY);
  k.plant(k, -1.1, bz1 - 0.35, 0.8, FY);
}

/** A small dish and a mast on the roof slab. */
function dish({ M, box, cylinder, transform, H }) {
  const x = 2.4, z = -1.1, y = H + 0.15;
  box(M.metal, x, y + 0.03, z, 0.3, 0.06, 0.3);
  box(M.metal, x, y + 0.15, z, 0.05, 0.2, 0.05);
  const d = cylinder(M.white, x, y + 0.33, z + 0.05, 0.2, 0.05, { axis: 'z', seg: 12, bevel: 0.02, res: 5 });
  transform(d, { rotX: -30, about: [x, y + 0.33, z + 0.05] });
  box(M.metal, 2.9, y + 0.25, -0.55, 0.04, 0.5, 0.04);
  for (const yy of [0.34, 0.44]) box(M.metal, 2.9, y + yy, -0.55, 0.3, 0.025, 0.025);
}
