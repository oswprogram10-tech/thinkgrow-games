// 위성 음향시험동 (satellite acoustic test hall): the original's open diorama: floor slab, back wall, two tall
// full-depth side walls, a flat roof slab over the back strip with the raised glazed lantern, no front wall. Its
// landmark stays in place: the row of three big round horn drums on teal posts across the room, facing the street.
// Refined: peach render, each drum with a teal rim, a speaker grille and cone, a yoke and cable; a satellite mock-up
// (gold body, solar wings, dish) on its stand in front of them; the signboard on a fascia beam under the roof slab's edge;
// a bench and shelf in the back room, windows with shutters, pipes, a roof tank and vents, bins, AC unit and plants.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, awning, pipe, waterTank, vent, fanBox, pot, bins, bench,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, INNER, PEACH, LILAC,
} from './_bundle-bld013.mjs';
import { openShell, doorBay, innerWindow, lamp, labBench, chair, boxes, bigPlant, notice, shelfUnit, lantern } from './_bundle-bld013-open.mjs';

export default async function make(row) {
  const X0 = -3.5, X1 = 3.5, Z0 = -2.89, Z1 = 2.61, H = 3.12, ZR = -0.25, t = 0.18, cx = 0;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: MINT });
  const RT = H + 0.15;

  // ---- the roof slab over the back strip, the fascia beam with the signboard, ceiling, lamps
  box(ROOF, cx, H + 0.075, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0, { res: 1.6, uv: 1.5 });
  box(WALL2, cx, H - 0.2, ZR - 0.1, S.W - 2 * t, 0.5, 0.2, { uv: 1.5 });
  box(IVORY, cx, H - 0.46, ZR - 0.1, S.W - 2 * t, 0.04, 0.24);
  box(TRIM, cx, H + 0.075, ZR + 0.01, 7.18, 0.16, 0.04);
  signboard(3, cx + 0.4, H - 0.2, ZR, 2.9, 0.4, '+z', NAVY);
  box(INNER, cx, H - 0.02, (Z0 + t + ZR - 0.2) / 2, S.W - 2 * t, 0.03, ZR - 0.2 - Z0 - t);
  for (const x of [-1.8, 1.8]) lamp(x, H - 0.04, -1.4, 0.4, ACCENT);

  // the lantern on the slab (the original's glass band and ivory cap), a squat tank, a fan box, vents
  lantern({ cx, LX: 1.575, LZ0: -2.57, LZ1: -0.59, LY0: RT, LY1: 3.72, capW: 3.5, capD: 2.24, capZ: -1.58, capT: 0.12, core: SKY, post: TEAL, cells: ['space', 'sound'] });
  waterTank(-2.55, RT, -1.6, 0.36, 0.24, MINT);
  fanBox(2.6, RT, -2.0, 0.5);
  vent(2.6, RT, -0.8, 0.3);

  // ---- the three horn drums on teal posts (the original's): post with a base plate and yoke, ivory drum along z,
  // teal front rim, navy grille with a steel cone, a lilac band, the back cap and a cable down the post
  const DY = 2.17, DR = 0.62, DZ0 = 0.56, DZ1 = 1.8, DZ = (DZ0 + DZ1) / 2;
  [-1.55, 0, 1.55].forEach((x, i) => {
    box(STEEL, x, 0.15, DZ0, 0.5, 0.06, 0.5);
    cylinder(TEAL, x, 0.18 + (DY - DR + 0.02 - 0.18) / 2, DZ0, 0.16, DY - DR + 0.02 - 0.18, { seg: 10, res: 10 });
    box(TEAL, x, DY - DR - 0.02, DZ, 0.5, 0.08, 0.7);
    for (const s of [-1, 1]) box(STEEL, x + s * (DR + 0.04), DY - 0.15, DZ, 0.05, 0.7, 0.3);
    box(STEEL, x, DY - DR - 0.1, DZ, 1.38, 0.05, 0.3);
    cylZ(IVORY, x, DY, DZ, DR, DZ1 - DZ0, { seg: 14, res: 3 });
    cylZ([LILAC, BUTTER, LILAC][i], x, DY, DZ - 0.15, DR + 0.012, 0.16, { seg: 14, res: 3, caps: false });
    cylZ(TEAL, x, DY, DZ1 - 0.02, DR + 0.04, 0.12, { seg: 14, res: 3, caps: false });
    cylZ(NAVY, x, DY, DZ1 + 0.01, DR - 0.06, 0.03, { seg: 14, res: 3 });
    cylZ(STEEL, x, DY, DZ1 + 0.04, 0.2, 0.04, { seg: 10, res: 3 });
    cylZ(DARK, x, DY, DZ1 + 0.065, 0.07, 0.02, { seg: 6, res: 3 });
    box(DARK, x + 0.17, (0.14 + DY - DR) / 2, DZ0 - 0.15, 0.035, DY - DR - 0.14, 0.035);
    box(DARK, x + 0.17, 0.14, DZ0 - 0.55, 0.035, 0.03, 0.8);
  });
  sticker(SIGN, -1.55, 0.95, DZ0 + 0.165, 0.32, 0.16, '+z', smallCrop(1));
  box(BUTTER, 0, 0.125, DZ0 + 0.45, 4.6, 0.01, 0.08);

  // ---- the satellite mock-up on its stand in front of the drums, between their posts:
  // gold body, solar wings, a dish and an antenna
  const SY = 1.0, sat = [box(STEEL, 0, 0.16, 0, 0.9, 0.08, 0.9), cylinder(STEEL, 0, 0.2 + (SY - 0.55) / 2, 0, 0.07, SY - 0.55, { seg: 8, res: 10 }),
    box(BUTTER, 0, SY, 0, 0.66, 0.66, 0.66), box(SAND, 0, SY, 0.335, 0.5, 0.5, 0.01), box(BUTTER, 0, SY, -0.335, 0.5, 0.5, 0.01)];
  for (const s of [-1, 1]) {
    sat.push(box(STEEL, s * 0.42, SY, 0, 0.2, 0.04, 0.04), box(NAVY, s * 0.78, SY, 0, 0.54, 0.5, 0.03));
    for (let k = 0; k < 2; k++) sat.push(box(SKY, s * (0.65 + k * 0.26), SY, 0.018, 0.22, 0.42, 0.005));
  }
  sat.push(cylinder(WHITE, 0, SY + 0.42, 0.1, 0.26, 0.05, { seg: 12, res: 10 }), bar(STEEL, [0, SY + 0.33, 0], [0, SY + 0.42, 0.1], 0.04), bar(STEEL, [0.25, SY + 0.33, -0.25], [0.36, SY + 0.6, -0.3], 0.02));
  place(sat, -0.78, 0, 1.85, '+z');

  // ---- the door bay at the entrance (front left): plate, notice
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.95, h: 2.0, color: TEAL, canopy: NAVY, canopyDepth: 0.5, cell: 'space' });
  plate(plateCrop(3), DOORX + 0.66, 1.75, Z1, 0.22, 0.11);
  plate(noteCrop(0), DOORX, 2.7, Z1, 0.6, 0.3, '+z', IVORY);

  // ---- the back room: a bench under the left window, shelf on the right, chair, notices, plant, boxes
  for (const [x, c] of [[-1.61, 'sound'], [0, 'space'], [1.61, 'lab']]) innerWindow(x, 2.02, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  labBench(-2.2, Z0 + t + 0.33, 1.7, '+z', ['monitor', 'jars'], { door: TEAL });
  chair(-2.3, -1.85, Math.PI * 1.1, ACCENT);
  shelfUnit(2.5, Z0 + t + 0.22, 1.2, 1.8, '+z', { rows: 4, fill: ['box', 'binder', 'jar'] });
  notice(X1 - t - 0.012, 1.6, -0.9, '-x', 0, 0.44);
  notice(X0 + t + 0.012, 1.7, -0.4, '+x', 4, 0.36);
  bigPlant(2.9, 2.0, 1.0);
  boxes(2.7, 0.9, 0.4);

  // ---- outside: back windows, side windows, pipes, bins, AC, bench, plants
  for (const [x, c] of [[-1.61, 'sound'], [0, 'space'], [1.61, 'lab']]) win(x, 2.02, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== 0 ? ACCENT : null, sill: 0.1 });
  awning(0, 2.02 + 0.36, Z0, 0.9, 0.19, '-z', [ACCENT, WHITE], 24);
  plate(plateCrop(3), -2.6, 1.6, Z0, 0.24, 0.12, '-z');
  plate(noteCrop(0), 0.0, 1.2, Z0, 0.44, 0.22, '-z', IVORY);
  win(X0, 2.2, -1.7, 0.7, 0.7, '-x', { cell: 'space', shutters: ACCENT, sill: 0.09 });
  win(X1, 2.2, -1.7, 0.7, 0.7, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.09 });
  pipe(X0 + 0.12, Z0, RT, '-z');
  pipe(X1 - 0.12, Z0, RT, '-z');
  bins(1.9, 2.76, '+z');
  acUnit(3.0, 0, 2.8, '+z', true);
  bench(-0.6, 2.9, '+z', 1.1);
  pot(DOORX - 0.72, 2.85, { kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(DOORX + 0.74, 2.85, { kind: 'bush', r: 0.13 });

  return { ...(await finish({ wall: [248, 196, 166], wall2: [84, 150, 156], roof: [86, 138, 150], accent: [118, 116, 200], trim: P.navy, roofKind: 'flat', inner: [252, 248, 238], floor: [214, 220, 214], conc: [214, 206, 190] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
