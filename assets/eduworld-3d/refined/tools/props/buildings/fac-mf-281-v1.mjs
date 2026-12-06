// 유전체 분석 센터 (genome analysis centre): an open diorama like the original: a low block, roof slab and monitor over
// the back half, no front wall. Inside, in the original's places: the high sample bench on the left with the
// sequencer screen and racks of tubes; then a DNA model, a -80 freezer, a back bench with a centrifuge and microscope.
// Outside: the gas-cylinder cage on the -x wall. Shared builder: _bundle-bld003.mjs.
import { makeLab } from './_bundle-bld003.mjs';

export default async function make(row) {
  return makeLab(row, {
    kind: 'genome', name: row.name, wing: 'C동', num: '28-1', lamp: '분석중', lampBg: [70, 170, 140], sideLabel: '가스 보관', posterLine: 'DNA 모형 만들기',
    wall: [180, 222, 198], accent: [236, 138, 150], roof: [100, 156, 170], panel: [196, 224, 242], door: [84, 146, 136], canopy: [236, 138, 150],
    awning: [240, 148, 160], signBg: [56, 146, 124], plinth: [196, 134, 112], tank: [118, 176, 216],
    inner: [246, 253, 248], dado: [248, 212, 216], floor: [244, 226, 192], mat: [150, 196, 226],
    bx0: -2.85, bx1: 3.15, bz0: -2.44, bz1: 2.15, H: 2.67, top: 3.39,
    slab: { x0: -2.94, x1: 3.24, z0: -2.44, z1: -0.24 }, mon: { x0: -1.20, x1: 1.50, z0: -2.17, z1: -0.51, top: 3.27 }, lid: { x0: -1.35, x1: 1.65, z0: -2.28, z1: -0.40 },
    tank3: [-2.15, -1.3], vent: [2.65, -0.65], condenser: [2.3, -1.75], signH: 0.56,
    backWins: [-1.23, 0.15, 1.53], backY: [1.47, 2.07], clock: [-0.54, 2.32],
    extra: (k) => { gasCage(k); sampleBench(k); room(k); helix(k, 1.15, 0.85); },
  });
}

/** The high sample bench on the left (top at 1.12 as the original): sequencer, screen, tube racks, pipettes, stool. */
function sampleBench(k) {
  const { M, box, cylinder, xi0, FY } = k, x0 = xi0 + 0.02, x1 = -0.92, xc = (x0 + x1) / 2, w = x1 - x0;
  box(M.white, xc, (FY + 1.06) / 2, 0.02, w, 1.06 - FY, 0.9);
  box(M.dark, xc, 0.96, 0.475, w - 0.2, 0.02, 0.02); box(M.dark, xc, 0.5, 0.475, w - 0.2, 0.02, 0.02);
  box(M.wood, xc, 1.09, 0.03, w + 0.04, 0.06, 1.02);
  // sequencer: a white machine with a lid, its screen on a stand behind (the original's tall panel)
  box(M.white, xc - 0.25, 1.32, -0.18, 0.7, 0.4, 0.46); box(M.panel, xc - 0.25, 1.53, -0.18, 0.66, 0.04, 0.42);
  box(M.screen, xc - 0.25, 1.33, 0.056, 0.4, 0.16, 0.01); box(M.binG, xc + 0.02, 1.2, 0.056, 0.06, 0.06, 0.01);
  k.monitor(k, xc + 0.42, 1.12, -0.32, 0.52, 0.42);
  // two tube racks with coloured tubes, a pipette stand
  const tubes = [M.red, M.yellow, M.binB, M.binG, M.pink];
  for (const [rx, rz] of [[xc - 0.45, 0.28], [xc + 0.1, 0.3]]) {
    box(M.trim, rx, 1.15, rz, 0.4, 0.06, 0.14);
    for (let i = 0; i < 5; i++) box(tubes[(i + (rx > xc ? 2 : 0)) % 5], rx - 0.16 + i * 0.08, 1.22, rz, 0.035, 0.12, 0.035);
  }
  box(M.metal, xc + 0.55, 1.13, 0.25, 0.16, 0.02, 0.16); box(M.metal, xc + 0.55, 1.3, 0.2, 0.02, 0.34, 0.02);
  for (const dx of [-0.04, 0, 0.04]) box(M.white, xc + 0.55 + dx, 1.33, 0.23, 0.025, 0.2, 0.025);
  // a high stool in front
  cylinder(M.door, xc, 0.82, 0.75, 0.16, 0.06, { seg: 10, res: 5 }); cylinder(M.metal, xc, 0.47, 0.75, 0.025, 0.66, { seg: 6, res: 5 });
  box(M.dark, xc, FY + 0.01, 0.75, 0.4, 0.02, 0.05); box(M.dark, xc, FY + 0.01, 0.75, 0.05, 0.02, 0.4);
}

/** The rest of the room: back bench with centrifuge and microscope, the -80 freezer, chair, shelf, plants. */
function room(k) {
  const { M, box, cylinder, xi1, zi0, bz1, FY } = k;
  k.labBench(k, -0.55, 2.2, zi0, zi0 + 0.62);
  cylinder(M.white, -0.1, 1.04, zi0 + 0.3, 0.2, 0.24, { seg: 12, bevel: 0.05, res: 5 }); cylinder(M.binB, -0.1, 1.17, zi0 + 0.3, 0.12, 0.02, { seg: 10, res: 5 });
  box(M.white, 0.65, 0.97, zi0 + 0.25, 0.22, 0.06, 0.28); box(M.white, 0.65, 1.15, zi0 + 0.18, 0.06, 0.32, 0.06);
  box(M.white, 0.65, 1.28, zi0 + 0.26, 0.07, 0.07, 0.2); box(M.dark, 0.65, 1.2, zi0 + 0.3, 0.04, 0.14, 0.04);
  k.monitor(k, 1.5, 0.92, zi0 + 0.3, 0.55, 0.36);
  k.chair(k, 1.0, zi0 + 1.0, 0);
  // -80 freezer on the right wall: tall white box, a display, a handle
  const fx = xi1 - 0.36, fz = -1.8;
  box(M.white, fx, FY + 0.9, fz, 0.7, 1.8, 0.75); box(M.trim, fx - 0.355, FY + 0.95, fz, 0.01, 1.55, 0.68);
  box(M.screen, fx - 0.362, FY + 1.6, fz + 0.15, 0.005, 0.1, 0.2); box(M.metal, fx - 0.375, FY + 1.1, fz - 0.25, 0.03, 0.4, 0.04);
  box(M.binB, fx - 0.362, FY + 1.42, fz + 0.15, 0.005, 0.05, 0.2);
  k.shelf(k, xi1 - 0.38, xi1, 0.35, 1.35, 1.4);
  k.plant(k, xi1 - 0.3, bz1 - 0.35, 1.1, FY);
}

/** A big DNA model on a round base: a pole, coloured base-pair rungs turning round it, balls at the ends. */
function helix({ M, box, cylinder, transform, FY }, x, z) {
  cylinder(M.white, x, FY + 0.06, z, 0.32, 0.12, { seg: 12, bevel: 0.03, res: 5 });
  cylinder(M.metal, x, FY + 0.95, z, 0.02, 1.7, { seg: 6, res: 5 });
  const cols = [M.red, M.binB, M.yellow, M.binG];
  for (let i = 0; i < 10; i++) {
    const y = FY + 0.35 + i * 0.15, a = i * 36, r = box(cols[i % 4], x, y, z, 0.5, 0.035, 0.035);
    transform(r, { rotY: a, about: [x, y, z] });
    for (const s of [-1, 1]) {
      const b = box(s > 0 ? M.white : M.awnA, x + s * 0.27, y, z, 0.07, 0.07, 0.07);
      transform(b, { rotY: a, about: [x, y, z] });
    }
  }
}

/** Gas cylinders chained in a cage on the -x wall, under a small roof, with the label. */
function gasCage({ M, B, Dc, R, box, cylinder, bx0 }) {
  const x0 = -3.24, xc = (x0 + bx0) / 2, w = bx0 - x0, z0 = -0.5, z1 = 0.55;
  box(M.pave, xc, 0.03, (z0 + z1) / 2, w, 0.06, z1 - z0);
  [[M.binB, -0.3], [M.leaf2, 0.02], [M.metal, 0.33]].forEach(([m, z]) => {
    cylinder(m, xc + 0.02, 0.68, z, 0.12, 1.24, { seg: 10, bevel: 0.06, res: 5 });
    cylinder(M.dark, xc + 0.02, 1.36, z, 0.04, 0.12, { seg: 6, res: 5 });
  });
  for (const y of [0.5, 1.0]) box(M.dark, x0 + 0.03, y, (z0 + z1) / 2, 0.02, 0.03, z1 - z0);
  for (const z of [z0 + 0.02, z1 - 0.02]) box(M.trim, x0 + 0.03, 0.78, z, 0.04, 1.56, 0.04);
  box(M.canopy, xc, 1.6, (z0 + z1) / 2, w, 0.06, z1 - z0 + 0.1);
  Dc('-x', M.atlas, bx0, 1.0, 1.25, 0.005, 0.5, 0.25, R.side);
  B('-x', M.gas, bx0, 0.75, 1.0, 0.03, 0.035, 1.4, 0.035);
}
