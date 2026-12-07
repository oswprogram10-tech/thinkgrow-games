// 지반 원심모형 실험동 (geotechnical centrifuge lab): the original's open diorama: floor slab, back wall, two tall
// full-depth side walls, a flat roof slab over the back strip with the raised clerestory lantern, no front wall. Its
// landmarks stay in place: the big centrifuge drum lying along z by the left wall (pushing out through the wall, teal
// ring at its front), the tall teal portal gantry at the front with the test basket ring hanging in it and the control
// desk beside it, the sample rack by the right wall. Refined: mint render, teal trim, the signboard hanging from the
// gantry, a lab bench and tube lights in the back room, water tank and AC on the roof.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, waterTank, vent, pot, bins,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, INNER,
} from './_bundle-bld007.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, boxes, bigPlant, notice, lantern } from './_bundle-bld007-open.mjs';

export default async function make(row) {
  const X0 = -2.87, X1 = 3.13, Z0 = -2.92, Z1 = 1.68, H = 4.12, ZR = -0.72, t = 0.18, cx = 0.13;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: BUTTER });
  const W = S.W;

  // ---- the roof slab over the back strip, ceiling, fascia and tube lights
  box(ROOF, cx, H + 0.075, (Z0 + ZR) / 2 - 0.005, 6.18, 0.15, ZR - Z0 + 0.01, { res: 1.2 });
  box(TRIM, cx, H + 0.075, ZR, 6.2, 0.15, 0.04);
  box(INNER, cx, H - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
  box(IVORY, cx, H - 0.2, ZR - 0.07, W - 2 * t, 0.36, 0.14);
  box(WALL2, cx, H - 0.39, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  for (const x of [-1.9, -0.5, 0.9, 2.3]) box(BUTTER, x, H - 0.42, ZR - 0.005, 0.5, 0.04, 0.04);
  sticker(SIGN, 2.2, H - 0.2, ZR + 0.002, 0.5, 0.25, '+z', smallCrop(0));
  for (const x of [-0.4, 1.6]) tube(x, H - 0.05, -1.8, 1.0);

  // the clerestory lantern (glass band between posts, ivory cap), water tank, AC unit and a vent on the slab
  lantern({ cx, LX: 1.35, LZ0: -2.65, LZ1: -0.99, LY0: H + 0.15, LY1: 4.72, capW: 3.0, capD: 1.88, capZ: -1.82, capT: 0.12, cells: ['lab', 'quake'] });
  waterTank(2.45, H + 0.15, -1.85, 0.34, 0.2, SKY);
  acUnit(-2.15, H + 0.15, -1.75, '+z', true);
  vent(-1.55, H + 0.15, -2.55, 0.24);

  // ---- the centrifuge drum by the left wall (the original's), on its plinth: ribbed body, teal front ring, porthole
  // with the spinning arm behind, a control panel, the drive housing at the back
  const DX = -2.1, DY = 1.55, DR = 1.24, DZ0 = -1.38, DZ1 = 0.48, DZ = (DZ0 + DZ1) / 2;
  box(TEAL, DX, 0.2, DZ, 2.17, 0.39, 2.01, { uv: 1.5 });
  box(IVORY, DX, 0.41, DZ, 2.21, 0.04, 2.05);
  cylZ(WHITE, DX, DY, DZ, DR, DZ1 - DZ0, { seg: 24, res: 4 });
  cylZ(ACCENT, DX, DY, -0.45, DR + 0.025, 0.14, { seg: 20, res: 3, caps: false });
  cylZ(TEAL, DX, DY, DZ1 + 0.02, 1.285, 0.16, { seg: 20, res: 3, caps: false });
  cylZ(NAVY, DX + 0.25, DY + 0.15, DZ1 + 0.03, 0.42, 0.06, { seg: 14, res: 3 });
  crop(decal(GLASS, DX + 0.25, DY + 0.15, DZ1 + 0.062, 0.56, 0.56, '+z'), cellCrop('lab'), 256, 256);
  box(STEEL, DX + 0.25, DY + 0.15, DZ1 + 0.075, 0.5, 0.05, 0.02);
  box(IVORY, DX + 0.55, DY - 0.62, DZ1 + 0.05, 0.42, 0.42, 0.06);
  sticker(SIGN, DX + 0.55, DY - 0.55, DZ1 + 0.082, 0.34, 0.17, '+z', smallCrop(1));
  box(BUTTER, DX + 0.47, DY - 0.75, DZ1 + 0.085, 0.06, 0.06, 0.02); box(LEAF, DX + 0.6, DY - 0.75, DZ1 + 0.085, 0.06, 0.06, 0.02); box(ACCENT, DX + 0.73, DY - 0.75, DZ1 + 0.085, 0.06, 0.06, 0.02);
  box(STEEL, DX, DY + DR + 0.06, DZ, 0.5, 0.12, 1.2);
  bar(STEEL, [DX + 0.9, DY + 0.9, DZ0 + 0.2], [DX + 1.3, H - 0.2, -2.0], 0.06);
  // a step ladder up to the drum's front
  for (const s of [-1, 1]) box(STEEL, DX + 0.95 + s * 0.22, 0.45, DZ1 + 0.35, 0.04, 0.9, 0.04);
  for (let k = 0; k < 3; k++) box(STEEL, DX + 0.95, 0.3 + k * 0.25, DZ1 + 0.35, 0.44, 0.03, 0.12);

  // ---- the portal gantry at the front (the original's): four teal posts, ivory top beam, knee braces, the hanging
  // test basket ring, a hoist; it stands on a test pad with a safety stripe in front of the floor slab
  const GX0 = -0.96, GX1 = 1.21, GZ0 = 1.48, GZ1 = 3.03, GC = (GX0 + GX1) / 2, GZ = (GZ0 + GZ1) / 2;
  box(CONC, 0.62, 0.06, (Z1 + 3.1) / 2, 3.3, 0.12, 3.1 - Z1, { uv: 1 });
  box(BUTTER, 0.62, 0.122, 3.05, 3.3, 0.01, 0.08);
  for (let i = 0; i < 4; i++) box(DARK, -0.7 + i * 0.84, 0.124, 3.05, 0.14, 0.01, 0.08);
  for (const x of [GX0, GX1]) for (const z of [GZ0, GZ1]) { box(TEAL, x, 1.86, z, 0.16, 3.72, 0.16); box(STEEL, x, 0.15, z, 0.3, 0.06, 0.3); }
  box(IVORY, GC, 3.815, GZ, 2.4, 0.19, 1.78);
  box(TRIM, GC, 3.7, GZ, 2.3, 0.04, 1.7);
  for (const z of [GZ0, GZ1]) { box(TEAL, GC, 3.6, z, GX1 - GX0, 0.12, 0.1); for (const s of [-1, 1]) bar(TEAL, [s < 0 ? GX0 : GX1, 2.95, z], [GC + s * 0.45, 3.56, z], 0.06); }
  for (const x of [GX0, GX1]) { box(TEAL, x, 3.6, GZ, 0.1, 0.12, GZ1 - GZ0); bar(STEEL, [x, 0.4, GZ0], [x, 2.6, GZ1], 0.04); bar(STEEL, [x, 0.4, GZ1], [x, 2.6, GZ0], 0.04); }
  // the test basket ring: closed drum, teal bands, a porthole facing the street, rods and a hoist under the beam
  const RY = 1.7, RR = 0.9;
  cylZ(IVORY, GC, RY, GZ, RR, 1.0, { seg: 20, res: 3 });
  for (const z of [GZ - 0.5, GZ + 0.5]) cylZ(TEAL, GC, RY, z, RR + 0.03, 0.1, { seg: 20, res: 3, caps: false });
  cylZ(NAVY, GC, RY, GZ + 0.52, 0.34, 0.04, { seg: 12, res: 3 });
  crop(decal(GLASS, GC, RY, GZ + 0.545, 0.44, 0.44, '+z'), cellCrop('rock'), 256, 256);
  box(STEEL, GC, RY, GZ + 0.56, 0.06, 0.5, 0.02);
  for (const s of [-1, 1]) box(STEEL, GC + s * 0.5, (RY + RR * 0.75 + 3.6) / 2, GZ, 0.04, 3.6 - RY - RR * 0.75, 0.04);
  box(NAVY, GC, 3.45, GZ, 0.5, 0.24, 0.4); box(BUTTER, GC, 3.45, GZ + 0.205, 0.3, 0.06, 0.01);
  // the signboard hanging from the gantry beam's front
  for (const x of [GC - 0.8, GC + 0.8]) box(STEEL, x, 3.67, GZ1, 0.03, 0.12, 0.03);
  signboard(0, GC, 3.38, GZ1 + 0.02, 2.2, 0.36, '+z', NAVY);
  // the control desk beside the gantry (the original's): teal legs, ivory top, a monitor on a stand, a keyboard
  const KX = 1.6, KZ = 2.26;
  for (const x of [1.23, 1.97]) box(TEAL, x, 0.62, KZ, 0.1, 1.0, 0.84);
  box(IVORY, KX, 1.19, KZ, 0.93, 0.08, 1.0);
  box(NAVY, KX, 1.62, 2.0, 1.0, 0.64, 0.08);
  crop(decal(GLASS, KX, 1.62, 2.042, 0.88, 0.52, '+z'), cellCrop('quake'), 256, 256);
  box(STEEL, KX, 1.28, 2.0, 0.08, 0.12, 0.06);
  box(WHITE, KX, 1.24, 2.4, 0.5, 0.02, 0.16); box(DARK, KX + 0.33, 1.24, 2.4, 0.08, 0.02, 0.12);
  box(BUTTER, KX - 0.35, 1.26, 2.6, 0.2, 0.06, 0.14);

  // ---- the sample rack by the right wall (the original's): teal uprights, three shelves of model containers
  const SX0 = 1.01, SX1 = 2.93, SZ = -0.1;
  for (const x of [SX0, SX1]) box(TEAL, x, 1.4, SZ, 0.1, 2.56, 0.93);
  for (const y of [0.29, 1.22, 2.15, 2.62]) box(IVORY, (SX0 + SX1) / 2, y, SZ, SX1 - SX0, 0.08, 0.93);
  for (const y of [0.33, 1.26, 2.19]) for (const x of [1.52, 2.17, 2.62]) {
    box(y > 2 ? SKY : MINT, x, y + 0.2, SZ - 0.05, 0.46, 0.4, 0.62);
    box(SAND, x, y + 0.35, SZ - 0.05, 0.4, 0.06, 0.56);
  }
  boxes(1.75, 0.75, 0.3);

  // ---- the door bay at the entrance (front left), its plate and a notice
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 2.0, color: ACCENT, canopy: TEAL, canopyDepth: 0.5, cell: 'lab' });
  plate(plateCrop(0), DOORX + 0.62, 1.7, Z1, 0.24, 0.12);
  plate(noteCrop(0), DOORX, 2.62, Z1, 0.5, 0.25, '+z', IVORY);

  // ---- the back room: a bench under the windows, chair, notices, a plant
  for (const x of [-1.25, 0.13, 1.51]) innerWindow(x, 2.57, Z0 + t + 0.012, 0.7, 0.6, '+z', x > 1 ? 'rock' : 'lab');
  labBench(0.45, Z0 + t + 0.33, 2.3, '+z', ['monitor', 'jars', 'flasks'], { door: TEAL });
  chair(0.2, -1.95, Math.PI * 1.1, ACCENT);
  notice(-0.55, 1.8, Z0 + t + 0.012, '+z', 0);
  notice(X1 - t - 0.012, 1.7, -1.9, '-x', 4, 0.36);
  notice(X1 - t - 0.012, 3.0, -0.1, '-x', 1);
  bigPlant(X1 - t - 0.35, 1.3, 1.05);
  pot(-0.6, 1.3, { y: 0.12, r: 0.14, kind: 'tall' });

  // ---- outside: windows, pipes, the right wall's cabinet, bins and plants
  for (const x of [-1.25, 0.13, 1.51]) win(x, 2.57, Z0, 0.7, 0.6, '-z', { cell: x === 0.13 ? 'rock' : 'lab', flowers: x === 0.13, shutters: x !== 0.13 ? ACCENT : null, sill: 0.12 });
  plate(noteCrop(1), 1.5, 1.35, Z0, 0.44, 0.22, '-z', IVORY);
  win(X1, 2.5, -1.9, 0.9, 0.8, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.1 });
  win(X1, 2.5, 1.0, 0.9, 0.8, '+x', { cell: 'rock', sill: 0.1 });
  win(X0, 3.25, -0.45, 0.9, 0.6, '-x', { cell: 'lab', sill: 0.1 });
  win(X0, 2.3, 1.15, 0.7, 0.7, '-x', { cell: 'rock', shutters: ACCENT, sill: 0.1 });
  pipe(X0 + 0.1, Z0, H + 0.1, '-z');
  pipe(X1 - 0.1, Z0, H + 0.1, '-z');
  place([box(IVORY, 0, 0.55, 0.12, 0.6, 0.9, 0.24), box(TEAL, 0, 1.03, 0.13, 0.66, 0.06, 0.26), sticker(SIGN, 0, 0.62, 0.242, 0.4, 0.2, '+z', smallCrop(1)), box(STEEL, -0.2, 1.3, 0.04, 0.05, 0.6, 0.05)], X1, 0.2, -0.1, '+x');
  bins(2.55, 2.55, '+z');
  pot(DOORX - 0.72, 2.0, { kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(DOORX + 0.75, 2.0, { kind: 'bush', r: 0.13 });

  return { ...(await finish({ wall: [184, 226, 200], wall2: [104, 166, 170], roof: [92, 150, 162], accent: [226, 132, 108], trim: P.navy, roofKind: 'roof', inner: [252, 248, 232], floor: [204, 222, 218] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
