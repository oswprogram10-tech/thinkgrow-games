// 음향 무향실동 (acoustic anechoic chamber hall): an open diorama like the original: floor slab, back and side walls, a
// flat roof slab with a roof monitor over the back half, no front wall. Inside: the quiet booth corner at the left
// (foam mat, wedge partition, high desk with monitor), a test bench, a loudspeaker and a sound-level meter on a tripod.
// The anechoic booth bulges out of the left (-x) wall. Shared builder: _bundle-bld003.mjs.
import { makeLab, boothRoom } from './_bundle-bld003.mjs';

export default async function make(row) {
  return makeLab(row, {
    kind: 'acoustic', name: row.name, wing: 'A동', num: '27-9', lamp: '측정중', lampBg: [226, 82, 72], sideLabel: '무향실 B', posterLine: '소리 없는 방 체험',
    wall: [246, 224, 158], accent: [104, 170, 178], roof: [100, 158, 170], panel: [168, 216, 198], door: [92, 142, 152], canopy: [100, 158, 170],
    awning: [236, 146, 124], signBg: [66, 118, 170], plinth: [200, 136, 112], tank: [118, 176, 216],
    inner: [253, 248, 232], dado: [186, 222, 226], floor: [238, 214, 176], mat: [120, 150, 196],
    bx0: -2.82, bx1: 3.18, bz0: -2.44, bz1: 2.15, H: 3.02, top: 3.74,
    slab: { x0: -2.91, x1: 3.27, z0: -2.44, z1: -0.24 }, mon: { x0: -1.17, x1: 1.53, z0: -2.17, z1: -0.51, top: 3.62 }, lid: { x0: -1.32, x1: 1.68, z0: -2.28, z1: -0.40 },
    tank3: [-2.15, -1.3], vent: [2.7, -0.65], condenser: [2.3, -1.75],
    backWins: [-1.195, 0.185, 1.565], backY: [1.66, 2.26], clock: [-0.5, 2.2],
    extra: (k) => { booth(k, -3.27); boothRoom(k, -0.89, -1.4); room(k); },
  });
}

/** The right part of the room: a bench along the back wall, a loudspeaker, a meter on a tripod, shelf, chair, plant. */
function room(k) {
  const { M, box, cylinder, transform, xi1, zi0, bz1, FY } = k;
  k.labBench(k, 0.15, 2.95, zi0, zi0 + 0.62);
  // oscilloscope and amplifier on the bench
  box(M.white, 0.75, 1.07, zi0 + 0.3, 0.5, 0.26, 0.36); box(M.screen, 0.66, 1.08, zi0 + 0.485, 0.24, 0.16, 0.01); box(M.glow, 0.66, 1.08, zi0 + 0.492, 0.2, 0.02, 0.003);
  for (const x of [0.86, 0.94]) cylinder(M.awnA, x, 1.04, zi0 + 0.49, 0.025, 0.02, { axis: 'z', seg: 8, res: 5 });
  box(M.dark, 1.45, 1.0, zi0 + 0.3, 0.5, 0.12, 0.34); for (const x of [1.3, 1.45, 1.6]) box(M.yellow, x, 1.0, zi0 + 0.475, 0.06, 0.04, 0.01);
  // test loudspeaker on the bench end: cabinet and two cones
  box(M.door, 2.5, 1.27, zi0 + 0.3, 0.46, 0.66, 0.4);
  cylinder(M.dark, 2.5, 1.12, zi0 + 0.505, 0.15, 0.02, { axis: 'z', seg: 12, res: 5 }); cylinder(M.metal, 2.5, 1.12, zi0 + 0.515, 0.05, 0.02, { axis: 'z', seg: 8, res: 5 });
  cylinder(M.dark, 2.5, 1.44, zi0 + 0.505, 0.07, 0.02, { axis: 'z', seg: 10, res: 5 });
  // sound-level meter on a tripod in the room
  const tx = 1.0, tz = 0.55;
  for (let i = 0; i < 3; i++) { const a = i * 120, p = box(M.dark, tx, 0.5, tz, 0.025, 0.8, 0.025); transform(p, { rotX: 16, about: [tx, 0.9, tz] }); transform(p, { rotY: a, about: [tx, 0, tz] }); }
  box(M.dark, tx, 1.0, tz, 0.04, 0.2, 0.04);
  box(M.yellow, tx, 1.18, tz, 0.1, 0.22, 0.07); box(M.screen, tx, 1.2, tz + 0.036, 0.07, 0.06, 0.004);
  cylinder(M.metal, tx, 1.37, tz, 0.018, 0.16, { seg: 6, res: 5 }); cylinder(M.white, tx, 1.47, tz, 0.035, 0.05, { seg: 8, bevel: 0.015, res: 5 });
  // shelf on the right wall, chair at the bench, plant in the front corner, small bin
  k.shelf(k, xi1 - 0.38, xi1, 0.25, 1.3, 1.45);
  k.chair(k, 1.4, zi0 + 1.0, 0);
  k.plant(k, xi1 - 0.3, bz1 - 0.35, 1.1, FY);
  box(M.binB, 0.2, FY + 0.18, -0.3, 0.26, 0.36, 0.26);
}

/** The anechoic booth out of the -x wall: quilted acoustic panels, a heavy hatch with a porthole, a cable tray. */
export function booth({ M, B, Dc, R, box, cylinder, bx0 }, xo) {
  const x0 = xo + 0.07, w = bx0 - x0, xc = (x0 + bx0) / 2, h = 1.98;
  box(M.panel, xc, h / 2, 0, w, h, 1.92, { uv: 0.6 });
  box(M.trim, xc - 0.03, h + 0.03, 0, w + 0.06, 0.06, 2.0);
  box(M.plinth, xc, 0.08, 0, w + 0.04, 0.16, 1.96);
  // the hatch on its outer face
  B('-x', M.trim, x0, -0.3, 0.95, 0.015, 0.78, 1.5, 0.03);
  B('-x', M.door, x0, -0.3, 0.95, 0.035, 0.66, 1.4, 0.02);
  cylinder(M.trim, x0 - 0.05, 1.3, -0.3, 0.15, 0.03, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.glass, x0 - 0.065, 1.3, -0.3, 0.11, 0.01, { axis: 'x', seg: 10, res: 5 });
  for (const y of [0.55, 1.35]) B('-x', M.metal, x0, -0.58, y, 0.045, 0.06, 0.12, 0.04);
  B('-x', M.metal, x0, -0.06, 0.9, 0.045, 0.04, 0.32, 0.03);
  Dc('-x', M.atlas, x0, 0.5, 1.45, 0.005, 0.5, 0.25, R.side);
  // cable tray running up to the roof
  B('-x', M.metal, bx0, 1.2, 1.9, 0.05, 0.12, 2.2, 0.06);
  box(M.dark, xc, 1.4, 0.6, 0.02, 0.22, 0.22);
}
