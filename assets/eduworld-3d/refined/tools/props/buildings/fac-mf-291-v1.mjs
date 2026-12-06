// 대기화학 관측탑 (atmospheric chemistry tower): the open shed with a flat roof over the back strip and its rooftop
// plant room (mint, cream lid, signboard on its front); in the open yard the tall guyed instrument mast (the landmark:
// crossarm with anemometer and wind vane, radiation shield, inlet, solar panel, beacon), the analysis desk with its
// screen and sample jars, gas cylinders under the roof. A Stevenson screen (백엽상) stands outside the left wall.
import { decal } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, doorBay, planterSill, labDesk, signboard, plant, bin, bicycle, acUnit, art, bar, mix, REG, B, C } from './_bundle-bld006.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const o = {
    X0: -2.77, X1: 3.23, Z0: -2.44, Z1: 2.16, H: 3.02, zr: -0.24, roof: 'flat', back: -row.d / 2,
    WALL: M.tex('Peach render', 0, P.peach), INNER: M.tex('Pale peach inner wall', 0, mix(P.peach, P.ivory, 0.72)),
    BASE: M.tex('Terracotta brick base', 4, [204, 140, 112]), TRIM: M.IVORY, ROOF: M.tex('Teal roof deck', 3, [104, 160, 172]),
    FLOOR: M.tex('Sand floor tiles', 1, [236, 222, 196]), CANOPY: M.TEAL,
    winY: 1.97, winX: [-1.15, 0.23, 1.61], winRegion: REG.winChem, planterX: 1.61, lampX: [-0.6, 1.6],
  };
  const F = shell(M, o);
  const door = doorBay(M, F, { ...o, x: row.entrance?.x ?? -1.81, d: row.d, DOOR: M.NAVY, CANOPY: M.TEAL, plate: REG.plate291 });

  // rooftop plant room: mint walls, glazed sides, signboard on the front, cream lid; vents and a water tank
  const rx = 0.23, rz = -1.34, rw = 2.7, rd = 1.66, ry0 = F.roofTop;
  B(M.MINT, rx, ry0 + 0.225, rz, rw, 0.45, rd, { uv: 1.5 });
  for (const s of [-1, 1]) decal(M.GLASS, rx + s * (rw / 2 + 0.004), ry0 + 0.24, rz, 1.2, 0.28, s > 0 ? '+x' : '-x');
  decal(M.GLASS, rx, ry0 + 0.24, rz - rd / 2 - 0.004, 2.2, 0.28, '-z');
  B(M.CREAM, rx, ry0 + 0.51, rz, 3.0, 0.12, 1.88);
  signboard(M, REG.sign291, rx, ry0 + 0.23, rz + rd / 2 + 0.05, 2.5, 0.31, M.PEACH, M.NAVY, false);
  for (const x of [-2.3, 2.75]) { C(M.STEEL, x, ry0 + 0.14, -1.9, 0.07, 0.28, { seg: 8 }); C(M.STEEL, x, ry0 + 0.33, -1.9, 0.16, 0.14, { seg: 8 }); }
  C(M.SKY, 2.45, ry0 + 0.3, -0.8, 0.26, 0.5, { seg: 14, bevel: 0.05 }); // small water tank
  for (const dx of [-0.15, 0.15]) B(M.STEEL, 2.45 + dx, ry0 + 0.03, -0.8, 0.06, 0.06, 0.5);

  // the instrument mast: plinth, banded pole, crossarm with anemometer and vane, shield, panel, beacon, guy wires
  const mx = -2.0, mz = 0.03, top = row.h;
  B(M.STEP, mx, 0.2, mz, 0.56, 0.16, 0.56, { uv: 0.5 });
  C(M.WHITE, mx, (0.28 + 4.1) / 2, mz, 0.092, 4.1 - 0.28, { seg: 10 });
  for (let y = 0.7; y < 4.0; y += 0.62) C(M.CLAY, mx, y, mz, 0.1, 0.24, { seg: 10, caps: false });
  for (let y = 0.5; y < 2.9; y += 0.46) B(M.STEEL, mx, y, mz + 0.1, 0.18, 0.025, 0.025); // climbing rungs
  B(M.NAVY, mx, 3.31, mz, 1.1, 0.06, 0.06);
  // anemometer (right end): spindle, three arms with cups
  C(M.STEEL, mx + 0.52, 3.45, mz, 0.02, 0.24, { seg: 6 });
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3, ex = mx + 0.52 + Math.cos(a) * 0.17, ez = mz + Math.sin(a) * 0.17;
    bar(M.STEEL, [mx + 0.52, 3.57, mz], [ex, 3.57, ez], 0.015);
    C(M.WHITE, ex, 3.57, ez, 0.05, 0.07, { seg: 6 });
  }
  // wind vane (left end): spindle, arrow, tail fin
  C(M.STEEL, mx - 0.52, 3.43, mz, 0.02, 0.2, { seg: 6 });
  B(M.NAVY, mx - 0.52, 3.53, mz, 0.5, 0.025, 0.025);
  B(M.CLAY, mx - 0.76, 3.55, mz, 0.04, 0.16, 0.14);
  B(M.NAVY, mx - 0.25, 3.53, mz, 0.06, 0.06, 0.06);
  // radiation shield (stacked white plates) and air inlet on a side arm
  B(M.STEEL, mx + 0.25, 2.5, mz, 0.4, 0.04, 0.04);
  for (let i = 0; i < 5; i++) C(M.WHITE, mx + 0.42, 2.34 + i * 0.07, mz, 0.12 - i * 0.008, 0.035, { seg: 10 });
  C(M.STEEL, mx - 0.12, 3.85, mz, 0.025, 0.3, { seg: 6 });
  C(M.TEAL, mx - 0.12, 4.0, mz, 0.06, 0.06, { seg: 8 });
  // solar panel and logger box
  B(M.STEEL, mx, 1.75, mz + 0.18, 0.05, 0.05, 0.22);
  B(M.NAVY, mx, 1.9, mz + 0.33, 0.62, 0.04, 0.44); B(M.SKY, mx, 1.925, mz + 0.33, 0.54, 0.01, 0.36);
  B(M.WHITE, mx, 1.15, mz + 0.14, 0.34, 0.42, 0.16); B(M.SAGE, mx + 0.1, 1.28, mz + 0.225, 0.04, 0.04, 0.01);
  art(M.ATLAS, REG.mast, mx, 0.95, mz + 0.09, 0.4, 0.075);
  // lightning rod and beacon at the very top
  C(M.CLAY, mx, 4.16, mz, 0.06, 0.1, { seg: 8, bevel: 0.03 });
  C(M.STEEL, mx, (4.2 + top) / 2, mz, 0.012, top - 4.2, { seg: 6 });
  // the guy wires (to anchors in the yard) and their anchor blocks
  for (const a of [[-0.6, 0.12, 0.03], [-2.4, 0.12, 1.85], [-2.4, 0.12, -0.95]]) {
    bar(M.CHAR, [mx, 3.78, mz], a, 0.014);
    B(M.STEP, a[0], 0.15, a[2], 0.16, 0.06, 0.16);
  }

  // analysis desk with the big screen and sample jars (the original's bench on the right)
  labDesk(M, 2.1, 0.32, { w: 1.8, screen: REG.graph, JAR: M.MINT });
  // gas cylinders chained to the back wall, a sampling line down from the roof, a notice board
  for (const [i, x] of [2.15, 2.45, 2.75].entries()) {
    C([M.SKY, M.PEACH, M.MINT][i], x, 0.72, F.zi + 0.2, 0.12, 1.2, { seg: 10, bevel: 0.05 });
    C(M.STEEL, x, 1.38, F.zi + 0.2, 0.04, 0.12, { seg: 6 });
  }
  B(M.CHAR, 2.45, 1.05, F.zi + 0.08, 0.8, 0.03, 0.03);
  C(M.STEEL, 1.6, (1.4 + F.H) / 2, F.zi + 0.06, 0.025, F.H - 1.4, { seg: 6 });
  art(M.ATLAS, REG.notice, -0.6, 1.95, F.zi + 0.016, 0.8, 0.4);
  art(M.ATLAS, REG.staff, -0.6, 1.6, F.zi + 0.016, 0.5, 0.09);
  B(M.WHITE, -0.4, 0.5, F.zi + 0.3, 0.9, 0.76, 0.5); // sample fridge / cabinet
  B(M.SKY, -0.4, 0.9, F.zi + 0.3, 0.92, 0.04, 0.52);
  B(M.STEEL, -0.75, 0.55, F.zi + 0.56, 0.03, 0.4, 0.03);
  for (const [i, x] of [-0.62, -0.4, -0.18].entries()) C([M.CLAY, M.BUTTER, M.SKY][i], x, 1.02, F.zi + 0.3, 0.06, 0.2, { seg: 8 });

  // rain gauge on a concrete pad and an air sampler on a stand in the yard
  B(M.STEP, 0.3, 0.15, 0.9, 0.5, 0.06, 0.5, { uv: 0.5 });
  C(M.WHITE, 0.3, 0.45, 0.9, 0.13, 0.56, { seg: 10 });
  C(M.TEAL, 0.3, 0.75, 0.9, 0.15, 0.05, { seg: 10, caps: false });
  for (const ddx of [-0.18, 0.18]) B(M.STEEL, -0.55 + ddx, 0.5, 1.0, 0.03, 0.76, 0.03);
  B(M.SKY, -0.55, 1.0, 1.0, 0.5, 0.3, 0.3);
  C(M.STEEL, -0.55, 1.25, 1.0, 0.05, 0.2, { seg: 6 });
  B(M.WHITE, -0.55, 1.36, 1.0, 0.16, 0.04, 0.16);
  // Stevenson screen outside the left wall: legs, louvred white box, roof
  const sx = -3.17, sz = 0.9;
  for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) B(M.WHITE, sx + dx, 0.5, sz + dz, 0.04, 1.0, 0.04);
  B(M.WHITE, sx, 1.24, sz, 0.48, 0.5, 0.5);
  for (let i = 0; i < 5; i++) { B(M.STEEL, sx, 1.04 + i * 0.09, sz + 0.255, 0.42, 0.02, 0.012); B(M.STEEL, sx - 0.245, 1.04 + i * 0.09, sz, 0.012, 0.02, 0.42); }
  B(M.TEAL, sx, 1.52, sz, 0.6, 0.05, 0.6);
  // AC outdoor unit on the right side wall, a drainpipe beside it
  acUnit(M, -0.8, 0.95, F.X1, 1, 'x');

  // street: planter sill on part of the open front, plants, bicycle, bin
  planterSill(M, F, o, door.right + 0.15, 0.55);
  plant(M, door.right + 0.25, 2.45, 0.85);
  bicycle(M, 1.45, 2.42, M.CLAY);
  bin(M, 2.8, 2.43, M.TEAL);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
