// 식물 표현형 분석 온실: the original's open diorama: floor slab, back wall, two full-depth side walls, a gabled roof
// (ridge along x) over the back strip only, no front wall and no roof over the front half. Refined: the front half's
// side walls are greenhouse glazing on a knee wall, the plant conveyor (rails, sleepers, pots on carriers) runs from
// the back room out to the front under an imaging arch, the original's bench with its monitor and three pots stands
// by the left wall, grow-light trusses span the open half, and the signboard sits on the fascia over the back room.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, poly, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop,
  acUnit, pipe, vent, pot, bench, planter, decal, signboard,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, LILAC, SKY, PEACH, INNER,
} from './_bundle-bld004.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, shelfUnit, chair, boxes, bigPlant, notice, sill } from './_bundle-bld004-open.mjs';
import { prism } from '../../kit.mjs';

export default async function make(row) {
  const X0 = -2.97, X1 = 3.03, Z0 = -2.44, Z1 = 2.15, ZR = -0.24, H = 3.02, EAVE = 2.97, t = 0.18;
  const S = openShell({ X0, X1, Z0, Z1, H, leftTo: ZR, rightTo: ZR, edges: false, dado: SKY });
  const cx = S.cx, W = S.W;

  // ---- gabled roof over the back strip (as the original), gable ends at the side walls, ridge cap, a ceiling inside
  const zc = (Z0 + ZR) / 2, run = (ZR - Z0) / 2 + 0.2, rise = 0.74;
  prism(ROOF, null, cx, EAVE, zc, W + 0.34, run * 2, rise, { ridge: 'x', slab: 0.09, uv: 1, res: 0.8 });
  const tri = [[Z0, H], [ZR, H], [zc, EAVE + (rise * ((ZR - Z0) / 2)) / run - 0.02]];
  poly(WALL, tri, X0 - 0.001, -1, 1.5, 'x');
  poly(WALL, tri, X1 + 0.001, 1, 1.5, 'x');
  box(TRIM, cx, EAVE + rise - 0.02, zc, W + 0.4, 0.1, 0.16);
  for (const s of [-1, 1]) box(TRIM, cx, EAVE - 0.06, zc + s * (run - 0.02), W + 0.36, 0.1, 0.12);
  for (const [x, f] of [[X0, '-x'], [X1, '+x']]) place([box(IVORY, 0, 0, 0.01, 0.42, 0.3, 0.04), box(ACCENT, 0, 0, 0.03, 0.34, 0.22, 0.02)], x, EAVE + 0.3, zc, f);
  box(INNER, cx, EAVE - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
  // the fascia over the back room's open front, carrying the signboard
  box(WALL, cx, 2.7, ZR - 0.07, W - 2 * t, 0.52, 0.14, { uv: 1.5 });
  box(IVORY, cx, 2.43, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  // the signboard stands on the roof's front edge, over the open front
  signboard(1, 0.3, 3.24, ZR + 0.02, 2.9, 0.44, '+z', WHITE);
  for (const x of [-0.9, 1.5]) bar(STEEL, [x, 3.1, ZR + 0.02], [x, 3.3, ZR - 0.3], 0.04);
  // the fascia: a strip of grow-room lights and a small plate
  for (const x of [-2.0, -0.6, 0.8, 2.2]) box(BUTTER, x, 2.47, ZR - 0.005, 0.5, 0.04, 0.04);
  sticker(SIGN, -2.3, 2.72, ZR + 0.002, 0.5, 0.25, '+z', smallCrop(0));
  for (const x of [-1.2, 1.4]) tube(x, EAVE - 0.05, -1.3, 1.1);

  // ---- the front half's side walls: greenhouse glazing on a knee wall, white glazing bars, both faces
  const KNEE = 0.62, MID = 1.85, zs = [ZR, 0.55, 1.35, Z1];
  for (const [xc, s] of [[X0 + t / 2, -1], [X1 - t / 2, 1]]) {
    box(WALL2, xc, KNEE / 2, (ZR + Z1) / 2, t, KNEE, Z1 - ZR, { uv: 1.5 });
    box(IVORY, xc, KNEE + 0.02, (ZR + Z1) / 2, t + 0.06, 0.04, Z1 - ZR);
    box(SKY, xc, (KNEE + H) / 2, (ZR + Z1) / 2, 0.05, H - KNEE, Z1 - ZR);
    for (let i = 0; i < 3; i++) {
      const zm = (zs[i] + zs[i + 1]) / 2, w = zs[i + 1] - zs[i] - 0.08;
      for (const [y0, y1, cell] of [[KNEE, MID, 'green'], [MID, H - 0.06, i === 1 ? 'grow' : 'green']]) {
        crop(decal(GLASS, xc + s * 0.03, (y0 + y1) / 2, zm, w, y1 - y0 - 0.06, s > 0 ? '+x' : '-x'), cellCrop(cell), 256, 256);
        crop(decal(GLASS, xc - s * 0.03, (y0 + y1) / 2, zm, w, y1 - y0 - 0.06, s > 0 ? '-x' : '+x'), cellCrop(cell), 256, 256);
      }
    }
    for (const z of zs) box(WHITE, xc, (KNEE + H) / 2, Math.min(Z1 - 0.04, Math.max(ZR + 0.04, z)), 0.1, H - KNEE, 0.08);
    box(WHITE, xc, MID, (ZR + Z1) / 2, 0.1, 0.06, Z1 - ZR);
    box(TRIM, xc, H - 0.03, (ZR + Z1) / 2, t + 0.04, 0.08, Z1 - ZR);
  }

  // ---- the door bay at the entrance (front left), number plate, notice
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 1.95, color: ACCENT, canopy: NAVY, canopyDepth: 0.48, cell: 'green' });
  plate(plateCrop(1), DOORX + 0.67, 1.6, Z1, 0.24, 0.12);
  // a low planted sill along the front between the door bay and the conveyor, flower pots on it
  sill(-1.22, 1.22, Z1 - 0.08, { h: 0.4, rail: false });
  pot(-0.6, Z1 - 0.08, { y: 0.44, r: 0.11, kind: 'flower', flower: BUTTER });

  // ---- the plant conveyor (the original's rails and seven sleepers), pots on carriers, the imaging arch
  const RX = 2.08;
  for (const x of [1.49, 2.67]) box(STEEL, x, 0.2, 0.38, 0.09, 0.15, 3.72);
  for (let i = 0; i < 7; i++) box(TEAL, RX, 0.14, -1.32 + i * 0.57, 1.7, 0.05, 0.15);
  for (const z of [-1.05, 0.35, 1.65]) {
    box(WHITE, RX, 0.31, z, 1.3, 0.06, 0.42);
    cylinder(CLAY, RX, 0.47, z, 0.15, 0.26, { seg: 8, res: 10 });
    box(LEAF, RX, 0.67, z, 0.32, 0.2, 0.28); transform(box(SAGE, 0, 0, 0, 0.22, 0.18, 0.22), { rotY: 45, move: [RX, 0.82, z] });
  }
  for (const x of [RX - 0.8, RX + 0.8]) box(IVORY, x, 0.98, 0.95, 0.12, 1.72, 0.18);
  box(ACCENT, RX, 1.9, 0.95, 1.74, 0.18, 0.24);
  box(NAVY, RX, 1.72, 0.95, 0.26, 0.18, 0.2);
  cylZ(DARK, RX, 1.7, 1.07, 0.06, 0.04, { seg: 8, res: 10 });
  for (const s of [-1, 1]) box(BUTTER, RX + s * 0.45, 1.79, 0.95, 0.4, 0.03, 0.14);
  sticker(SIGN, RX, 1.9, 1.072, 0.5, 0.14, '+z', smallCrop(0));
  // the control box at the conveyor's back end
  box(WHITE, RX, 0.6, -1.75, 0.6, 0.96, 0.3); box(NAVY, RX, 0.85, -1.59, 0.4, 0.26, 0.02);
  crop(decal(GLASS, RX, 0.85, -1.578, 0.34, 0.2, '+z'), cellCrop('lab'), 256, 256);
  box(LEAF, RX - 0.2, 0.45, -1.59, 0.06, 0.06, 0.02); box(BLUSH, RX - 0.08, 0.45, -1.59, 0.06, 0.06, 0.02);

  // grow-light trusses across the open half, wall to wall
  for (const z of [0.5, 1.55]) {
    box(STEEL, cx, H - 0.1, z, W - 2 * t, 0.05, 0.05);
    for (const x of [-1.1, 0.4, 2.0]) { box(STEEL, x, H - 0.4, z, 0.015, 0.3, 0.015); box(WHITE, x, H - 0.56, z, 0.8, 0.05, 0.14); box(LILAC, x, H - 0.595, z, 0.72, 0.02, 0.09); }
  }

  // ---- the original's bench by the left wall: monitor and three plant pots on it, a chair, a plant
  labBench(-1.95, 0.03, 1.62, '+z', ['pots', 'monitor', 'pots'], { door: SKY });
  chair(-1.95, 0.8, Math.PI, ACCENT);
  // the back room: work bench under the windows, inside faces of the windows, a shelf unit, boxes, a plant, notices
  for (const x of [-1.35, 0.03, 1.41]) innerWindow(x, 1.96, Z0 + t + 0.012, 0.74, 0.62, '+z', x > 1 ? 'grow' : 'green');
  labBench(-0.66, Z0 + t + 0.33, 2.2, '+z', ['scope', 'flasks', 'trays']);
  chair(-0.3, -1.25, Math.PI, NAVY);
  shelfUnit(X0 + t + 0.21, -1.45, 1.1, 1.75, '+x', { rows: 3, fill: ['plant', 'box', 'jar'] });
  boxes(0.75, -1.55, 0.3);
  bigPlant(X1 - t - 0.35, -1.95, 1);
  notice(-2.4, 1.8, Z0 + t + 0.012, '+z', 1);
  notice(X1 - t - 0.012, 1.55, -0.9, '-x', 4, 0.36);

  // ---- outside: the potting sink on the left wall (the original's bench passes through it), the outdoor unit on the
  // right, a hose reel, a sensor mast, pipes, back and side windows
  box(WOOD, -3.165, 1.19, 0.025, 0.39, 0.07, 1.05);
  for (const z of [-0.45, 0.5]) box(STEEL, -3.13, 0.58, z, 0.05, 1.16, 0.05);
  box(STEEL, -3.12, 0.35, 0.025, 0.04, 0.04, 0.95);
  box(STEEL, -3.13, 1.25, -0.2, 0.3, 0.06, 0.42);
  pot(-3.15, 0.25, { y: 1.225, r: 0.1, kind: 'flower', flower: PEACH });
  box(CLAY, -3.15, 0.45, 0.2, 0.3, 0.2, 0.3);
  acUnit(X1 - 0.07, 0, 0.38, '+x');
  box(STEEL, X1 - 0.09, H + 0.3, Z1 - 0.09, 0.05, 0.6, 0.05);
  box(STEEL, X1 - 0.09, H + 0.57, Z1 - 0.09, 0.5, 0.025, 0.025);
  for (const s of [-1, 1]) box(WHITE, X1 - 0.09 + s * 0.24, H + 0.6, Z1 - 0.09, 0.09, 0.05, 0.09);
  transform(box(NAVY, 0, 0, 0, 0.36, 0.03, 0.26), { rotX: 30, move: [X1 - 0.09, H + 0.42, Z1 + 0.01] });
  pipe(X0 + 0.1, Z0, EAVE, '-z');
  pipe(X1 - 0.1, Z0, EAVE, '-z');
  for (const x of [-1.35, 0.03, 1.41]) win(x, 1.96, Z0, 0.74, 0.62, '-z', { cell: x > 1 ? 'grow' : 'lab', flowers: x === 0.03, shutters: null });
  plate(noteCrop(1), -2.35, 1.4, Z0, 0.46, 0.23, '-z', IVORY);
  win(X0, 1.85, -1.35, 0.8, 0.62, '-x', { cell: 'lab' });
  win(X1, 1.85, -1.35, 0.8, 0.62, '+x', { cell: 'grow', shutters: ACCENT });
  vent(-1.6, 3.36, -1.85, 0.28);

  // street front: a bench and pots beside the opening
  bench(-0.1, 2.45, '+z', 1.25);
  pot(DOORX - 0.72, 2.45, { kind: 'flower', flower: BLUSH, r: 0.15 });

  return { ...(await finish({ wall: [246, 240, 226], wall2: [150, 192, 218], roof: [86, 140, 172], accent: [110, 160, 205], trim: [92, 136, 168], roofKind: 'roof', inner: [236, 246, 250], floor: [206, 222, 214] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
