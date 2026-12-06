// 생물안전 연구동 (biosafety lab): an open diorama like the original: a gable roof over the back half, no front wall, the
// quiet booth corner at the left (as 279) with the pass booth out of the -x wall, and the glazed clean-room bay at the
// front right (glass side walls, its own roof with two air handlers) holding a biosafety cabinet. A sink bench at the
// back. Shared builder: _bundle-bld003.mjs.
import { makeLab, boothRoom, awning } from './_bundle-bld003.mjs';
import { booth } from './fac-mf-279-v1.mjs';

export default async function make(row) {
  return makeLab(row, {
    kind: 'bio', name: row.name, wing: 'D동', num: '28-2', lamp: 'BSL-2', lampBg: [232, 150, 40], sideLabel: '패스박스', posterLine: '미생물 관찰 교실',
    wall: [204, 184, 232], accent: [244, 200, 88], roof: [92, 150, 168], panel: [170, 218, 200], door: [104, 120, 176], canopy: [92, 150, 168],
    awning: [246, 204, 92], signBg: [118, 92, 172], plinth: [160, 150, 186], tank: [118, 176, 216],
    inner: [250, 247, 254], dado: [198, 232, 218], floor: [212, 238, 224], mat: [150, 136, 200],
    bx0: -2.99, bx1: 3.01, bz0: -2.44, bz1: 2.15, H: 2.92, top: 3.7383, gable: true,
    slab: { x0: -3.08, x1: 3.10, z0: -2.49, z1: -0.19 }, annex: { x0: 0.66, x1: 3.45, z0: -0.70, z1: 1.47 },
    signX: -0.95, signH: 0.55, lights: [-1.6, 1.2],
    backWins: [-1.375, 0.01, 1.39], backY: [1.66, 2.26], clock: [-0.68, 2.45],
    extra: (k) => { booth(k, -3.45); boothRoom(k, -1.06, -1.53); roof(k); annex(k); back(k); awning(k, '-z', k.bz0, 0.01, 1.0, 2.52, 0.2); },
  });
}

/** The gable over the back half: tiled slopes past the side walls, plastered gable ends, a ridge cap, gutter, vent stack. */
function roof({ M, box, cylinder, prism, bx0, bx1 }) {
  const cz = -1.34, d = 2.30, eave = 2.92, h = 0.7;
  prism(M.tiles, null, 0.01, eave, cz, 6.18, d, h, { ridge: 'x', slab: 0.08, uv: 1, res: 1.6 });
  prism(M.wall, M.wall, (bx0 + bx1) / 2, eave - 0.02, cz, bx1 - bx0, d - 0.06, h - 0.03, { ridge: 'x', slab: 0.02, res: 0 });
  box(M.trim, 0.01, 3.695, cz, 6.2, 0.087, 0.16);
  box(M.pipe, 0.01, eave - 0.03, -2.47, 6.1, 0.06, 0.07);
  box(M.pipe, -1.6, eave - 0.03, -0.17, 2.8, 0.06, 0.07);
  for (const x of [bx0 - 0.005, bx1 + 0.005]) box(M.louvre, x, 3.2, cz, 0.02, 0.24, 0.36);
  cylinder(M.metal, -2.2, 3.42, -0.8, 0.06, 0.4, { seg: 8, res: 5 }); cylinder(M.dark, -2.2, 3.64, -0.8, 0.1, 0.05, { seg: 8, res: 5 });
}

/** The clean-room bay: glass side walls (frames, kerbs), floor, its roof with two air handlers, a biosafety cabinet. */
function annex(k) {
  const { M, B, Dc, R, box, cylinder, bx1, FY, H } = k;
  const ax0 = 0.66, ax1 = 3.43, z0 = -0.70, z1 = 1.47, zc = (z0 + z1) / 2, gw = z1 - z0, top = 2.76;
  // floor out past the main wall, clean white tiles
  box(M.pave, (bx1 + ax1) / 2, 0.06, zc, ax1 - bx1, 0.12, gw);
  box(M.louvre, (0.78 + 3.32) / 2, 0.132, zc, 3.32 - 0.78, 0.01, gw, { uv: 1.2 });
  box(M.trim, (ax0 + ax1) / 2, 0.125, z1 - 0.03, ax1 - ax0, 0.012, 0.06);
  // the glass walls at x 0.69..0.78 (inside) and 3.32..3.42 (outside): kerb, posts, rails, panes both sides
  for (const [xa, xb] of [[0.69, 0.78], [3.32, 3.42]]) {
    const xm = (xa + xb) / 2, tw = xb - xa;
    box(M.white, xm, (FY + 0.42) / 2, zc, tw + 0.02, 0.42 - FY, gw);
    for (const z of [z0 + 0.04, zc, z1 - 0.04]) box(M.trim, xm, (0.42 + top) / 2, z, tw + 0.02, top - 0.42, 0.07);
    box(M.trim, xm, top - 0.03, zc, tw + 0.03, 0.06, gw);
    for (const f of ['+x', '-x']) for (const s of [-1, 1]) Dc(f, M.glass, f === '+x' ? xb : xa, zc + s * gw / 4, (0.42 + top) / 2, 0.003, gw / 2 - 0.1, top - 0.5);
  }
  box(M.plinth, 3.37, 0.21, zc, 0.12, 0.42, gw + 0.02);
  box(M.wall, (bx1 + 3.42) / 2, (FY + top) / 2, z0 + 0.05, 3.42 - bx1, top - FY, 0.1);
  B('+x', M.yellow, 3.42, zc, 0.45, 0.005, gw - 0.1, 0.05, 0.01);
  Dc('+x', M.atlas, 3.42, zc, 2.45, 0.006, 0.5, 0.25, R.lamp);
  // its roof: slab with an accent fascia, a ceiling light, the two air handlers with fans and ducts
  const ry0 = 2.78, ry1 = 3.0, rz0 = -0.19;
  box(M.roof, (ax0 + ax1) / 2, (ry0 + ry1) / 2, (rz0 + z1) / 2, ax1 - ax0, ry1 - ry0, z1 - rz0);
  B('+z', M.accent, z1, (ax0 + ax1) / 2, (ry0 + ry1) / 2, 0.01, ax1 - ax0, ry1 - ry0 + 0.02, 0.02);
  B('+x', M.accent, ax1, (rz0 + z1) / 2, (ry0 + ry1) / 2, 0.01, z1 - rz0 + 0.02, ry1 - ry0 + 0.02, 0.02);
  box(M.ceil, (ax0 + ax1) / 2, ry0 - 0.01, (rz0 + z1) / 2, ax1 - ax0 - 0.1, 0.02, z1 - rz0 - 0.1);
  box(M.glow, 2.05, ry0 - 0.03, 0.65, 1.2, 0.02, 0.3);
  box(M.coping, bx1 - 0.09, H + 0.03, (z0 + rz0) / 2, 0.26, 0.06, rz0 - z0);
  for (const [a, b] of [[0.97, 1.90], [2.21, 3.14]]) {
    const ux = (a + b) / 2;
    box(M.lid, ux, ry1 + 0.15, 0.385, b - a, 0.3, 1.01);
    for (const s of [-1, 1]) cylinder(M.dark, ux + s * 0.22, ry1 + 0.305, 0.385, 0.17, 0.01, { seg: 10, res: 5 });
    for (let i = 0; i < 3; i++) box(M.louvre, ux, ry1 + 0.07 + i * 0.07, 0.89, b - a - 0.16, 0.025, 0.02);
    box(M.metal, ux, ry1 + 0.1, -0.15, 0.3, 0.2, 0.12);
  }
  // biosafety cabinet on its stand (the original's desk and panel): body, dark work opening, glass sash, label, lamp
  const cx = 2.0, cw = 1.4, cz0 = -0.3, cz1 = 0.6, czc = (cz0 + cz1) / 2;
  for (const x of [cx - cw / 2 + 0.08, cx + cw / 2 - 0.08]) box(M.metal, x, (FY + 0.8) / 2, czc, 0.06, 0.8 - FY, cz1 - cz0 - 0.1);
  box(M.metal, cx, 0.3, czc, cw - 0.1, 0.04, 0.04);
  box(M.white, cx, 1.55, czc, cw, 1.5, cz1 - cz0);
  box(M.dark, cx, 1.12, cz1 + 0.003, cw - 0.2, 0.34, 0.01);
  for (let i = 0; i < 4; i++) box([M.red, M.yellow, M.binB, M.binG][i], cx - 0.3 + i * 0.2, 1.05, cz1 + 0.01, 0.05, 0.12, 0.01);
  Dc('+z', M.glass, cz1, cx, 1.6, 0.012, cw - 0.2, 0.52);
  box(M.trim, cx, 1.32, cz1 + 0.02, cw - 0.16, 0.04, 0.04);
  box(M.panel, cx, 2.12, cz1 + 0.006, cw - 0.1, 0.3, 0.01);
  Dc('+z', M.atlas, cz1, cx - 0.3, 2.12, 0.013, 0.44, 0.22, R.lamp);
  box(M.screen, cx + 0.35, 2.12, cz1 + 0.013, 0.3, 0.14, 0.005);
  box(M.metal, cx, 2.36, czc, 0.4, 0.12, 0.3);
  // stool and a yellow biohazard bin
  cylinder(M.door, cx, 0.62, 1.05, 0.16, 0.06, { seg: 10, res: 5 }); cylinder(M.metal, cx, 0.37, 1.05, 0.025, 0.46, { seg: 6, res: 5 });
  box(M.dark, cx, FY + 0.01, 1.05, 0.36, 0.02, 0.05); box(M.dark, cx, FY + 0.01, 1.05, 0.05, 0.02, 0.36);
  box(M.yellow, 3.02, FY + 0.22, 1.1, 0.34, 0.44, 0.34); box(M.red, 3.02, FY + 0.46, 1.1, 0.36, 0.05, 0.36);
}

/** The back bench in the middle of the room: sink with a tap, microscope, a monitor, chair, plant, lab coats. */
function back(k) {
  const { M, box, cylinder, zi0, FY } = k;
  k.labBench(k, -0.95, 2.65, zi0, zi0 + 0.62);
  box(M.metal, -0.45, 0.89, zi0 + 0.3, 0.55, 0.02, 0.4); box(M.dark, -0.45, 0.9, zi0 + 0.3, 0.45, 0.01, 0.3);
  box(M.metal, -0.45, 1.08, zi0 + 0.08, 0.04, 0.32, 0.04); box(M.metal, -0.45, 1.22, zi0 + 0.17, 0.04, 0.04, 0.2);
  box(M.white, 0.35, 0.97, zi0 + 0.25, 0.22, 0.06, 0.28); box(M.white, 0.35, 1.15, zi0 + 0.18, 0.06, 0.32, 0.06);
  box(M.white, 0.35, 1.28, zi0 + 0.26, 0.07, 0.07, 0.2); box(M.dark, 0.35, 1.2, zi0 + 0.3, 0.04, 0.14, 0.04);
  k.monitor(k, 1.3, 0.92, zi0 + 0.3, 0.55, 0.36);
  for (let i = 0; i < 3; i++) cylinder([M.binB, M.pink, M.yellow][i], 2.0 + i * 0.15, 0.98, zi0 + 0.3, 0.05, 0.14, { seg: 8, res: 5 });
  k.chair(k, 0.35, zi0 + 1.0, 0);
  k.plant(k, 0.3, 1.75, 0.9, FY);
  // lab coats on hooks on the glass wall of the bay (room side)
  box(M.metal, 0.66, 1.9, 0.4, 0.04, 0.04, 0.8);
  for (const z of [0.15, 0.6]) { box(M.white, 0.56, 1.45, z, 0.14, 0.86, 0.36); box(M.panel, 0.48, 1.6, z, 0.01, 0.3, 0.1); }
}
