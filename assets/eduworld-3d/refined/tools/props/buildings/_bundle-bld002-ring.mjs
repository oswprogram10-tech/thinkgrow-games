// The ring lab (fac-mf-275 전자현미경 센터, fac-mf-277 초고속 레이저 연구동), an open cut-away like the original: floor,
// back and side walls, a roof over the back strip with the raised clerestory, and the open front showing the lab.
// Inside: the big beam ring on its cradle, a glass room (275) or a raised booth (277) at the left with the bench,
// monitor and flasks, shelves, a cabinet and the big screen on the back wall. Outside: the tall steel frame at the
// right carrying the cream sunshade, the outdoor terminal, the glass bay on the left wall, the door at the front left.
import { transform } from '../../kit.mjs';
import { setup, kit, furniture, openHall, openDoor, sill, winThrough, clerestory, CELL, BAKE } from './_bundle-bld002.mjs';

/** g: geometry of the original (see the shorts' scripts); theme: colours, sign and atlas. */
export async function ringLab(row, g, theme) {
  const { materials, textures, M } = await setup(theme);
  const K = kit(M), { B, face, win, shade } = K, Fu = furniture(M, K);
  const { x0, x1, z0, z1, h } = g, D = row.d / 2, t = 0.18;
  const Hl = openHall(K, { x0, x1, z0, z1, h, t, roofZ: -0.24, beam: 0.42 });
  const { back, left, right, inBack, inLeft, inRight, roofTop } = Hl;
  clerestory(K, { ...g.clere, y0: roofTop, y1: g.clere.y1 });
  const xi0 = x0 + t, xi1 = x1 - t, zi0 = z0 + t;

  // ---- the door at the entrance (a frame standing in the open front, as the original's), the low sill to its right
  const ex = row.entrance.x;
  openDoor(K, Fu, ex, z1, { rect: CELL.door, canopy: g.canopy, steps: D - z1, stepsW: 1.5 });
  sill(K, Fu, ex + 0.62, xi1, z1, { y: 0.42 });
  K.patch('atlas', ex + 0.95, 0.3, z1 + 0.005, 0.36, 0.18, '+z', CELL.notice);

  // ---- the left room: the glass room (roofed, 275) or a raised booth with a back partition (277)
  const a = { ...g.annex, x0: -row.w / 2 };
  // the glass bay outside the left wall
  B('deck', a.x0, x0, 0, 0.12, a.z0, a.z1);
  for (const z of [a.z0, a.z1 - 0.08]) B('trim', a.x0, a.x0 + 0.08, 0.12, a.h, z, z + 0.08);
  B('mint glass', a.x0 + 0.02, x0, 0.12, a.h, a.z0 + 0.03, a.z1 - 0.03);
  B('frame', a.x0, a.x0 + 0.05, 0.9, 0.96, a.z0, a.z1);
  B('frame', a.x0, a.x0 + 0.05, 0.12, a.h, (a.z0 + a.z1) / 2 - 0.03, (a.z0 + a.z1) / 2 + 0.03);
  if (a.roof) {
    // one roof over the bay and the room inside, the sign on its front edge
    const ry = a.h + 0.1;
    B('roof', a.x0, a.xi + 0.1, ry, roofTop, a.z0 - 0.05, a.z1 + 0.05);
    B('cream', a.x0, a.xi + 0.12, roofTop, roofTop + 0.06, a.z1 - 0.03, a.z1 + 0.07);
    B('cream', a.x0, a.x0 + 0.08, roofTop, roofTop + 0.06, a.z0 - 0.07, a.z1 + 0.07);
    // the glass partition on the room's right, framed, with a post at its open front
    B('mint glass', a.xi, a.xi + 0.06, 0.13, ry, a.z0, a.z1 - 0.06);
    for (const z of [a.z0, (a.z0 + a.z1) / 2 - 0.03]) B('frame', a.xi - 0.02, a.xi + 0.08, 0.13, ry, z, z + 0.06);
    B('trim', a.xi - 0.03, a.xi + 0.09, 0.13, ry, a.z1 - 0.08, a.z1);
    B('frame', a.xi - 0.02, a.xi + 0.08, 1.0, 1.05, a.z0, a.z1 - 0.06);
    Fu.light((xi0 + a.xi) / 2, ry, (a.z0 + a.z1) / 2, 0.9, 0.22);
    // the signboard standing on the room's front roof edge, two lamps over it
    const sx0 = a.x0 + 0.1, sx1 = a.xi + 0.05, sw = sx1 - sx0, sh = Math.min(0.62, sw / 5.3), sy = roofTop + sh / 2 - 0.12;
    B('trim', sx0 - 0.04, sx1 + 0.04, sy - sh / 2 - 0.04, sy + sh / 2 + 0.04, a.z1 + 0.02, a.z1 + 0.09);
    K.patch('sign', (sx0 + sx1) / 2, sy, a.z1 + 0.095, sw, sh, '+z', [0, 0, 1, 1], 1);
    for (const u of [sx0 + sw * 0.2, sx0 + sw * 0.8]) {
      B('charcoal', u - 0.02, u + 0.02, sy + sh / 2 + 0.04, sy + sh / 2 + 0.08, a.z1 + 0.05, a.z1 + 0.3);
      B('lamp', u - 0.07, u + 0.07, sy + sh / 2 + 0.02, sy + sh / 2 + 0.06, a.z1 + 0.22, a.z1 + 0.34);
    }
  } else {
    // a raised booth floor and its back partition; the bay keeps its own little roof
    B('teal', xi0, a.xi, 0.12, 0.2, a.z0, a.z1);
    B('cream', xi0, a.xi, 0.2, a.h, a.z0, a.z0 + 0.12);
    B('accent', xi0, a.xi + 0.04, a.h, a.h + 0.06, a.z0 - 0.02, a.z0 + 0.14);
    B('roof', a.x0 - 0.0, x0 + 0.02, a.h, a.h + 0.14, a.z0 - 0.05, a.z1 + 0.05);
    B('cream', a.x0, a.x0 + 0.06, a.h + 0.14, a.h + 0.2, a.z0 - 0.05, a.z1 + 0.05);
    // the signboard on the beam under the roof's open edge
    const span = g.posts[0] - 0.2 - (xi0 + 0.2), sh = Math.min(0.5, span / 5.3), sw = sh * 5.3, sx0 = xi0 + 0.2 + (span - sw) / 2, sx1 = sx0 + sw;
    const F = Hl.beamFront;
    F.slab('trim', sx0 - 0.04, sx1 + 0.04, h - 0.21 - sh / 2 - 0.04, h - 0.21 + sh / 2 + 0.04, 0, 0.06);
    F.pic('sign', (sx0 + sx1) / 2, h - 0.21, sw, sh, 0.065);
  }
  // the bench, monitor, flasks and a stool in the left room (the original's pieces, in their places)
  const fl = a.roof ? 0 : 0.08;
  const bx0 = Math.max(xi0 + 0.02, g.bench[0]), bx1 = g.bench[1];
  Fu.bench2(bx0, bx1, -0.5, 0.55, 1.12, { drawers: 'left' });
  Fu.monitor((bx0 + bx1) / 2 + 0.1, 1.22, -0.33, 0.8, 0.5, CELL.extra);
  Fu.flasks((bx0 + bx1) / 2 - 0.05, 1.22, 0.25);
  Fu.stool((bx0 + bx1) / 2 + 0.3, 0.95);
  void fl;

  // ---- the beam ring on its cradle, the sample chamber through it, the beamline out through the right wall
  const rz0 = -0.16, rz1 = 0.93, rt = rz1 - rz0, rx = g.ring.x, ry = g.ring.y;
  Fu.ring(face('+z', rz0), rx, ry, 0.6, 0.93, rt, 'accent', 16);
  Fu.ring(face('+z', rz1 - 0.02), rx, ry, 0.9, 0.98, 0.06, 'frame', 12);
  Fu.cyl('frame', rx, ry, (rz0 + rz1) / 2, 0.3, rt + 0.2, { axis: 'z', seg: 12 });
  Fu.cyl('accent2', rx, ry, rz1 + 0.12, 0.2, 0.06, { axis: 'z', seg: 12 });
  Fu.cyl('steel', rx, ry, rz1 + 0.17, 0.08, 0.06, { axis: 'z', seg: 8 });
  for (const s of [-1, 1]) {
    B('trim', rx + s * 0.55 - 0.16, rx + s * 0.55 + 0.16, 0.13, ry - 0.62, rz0 + 0.1, rz1 - 0.1);
    B('steel', rx + s * 0.55 - 0.2, rx + s * 0.55 + 0.2, 0.13, 0.2, rz0 + 0.05, rz1 - 0.05);
  }
  B('cream', rx + 0.85, x1 + 0.05, 1.22, 1.6, 0.0, 0.75);
  B('accent', rx + 0.85, xi1, 1.6, 1.64, 0.0, 0.75);
  // a cable tray up to the ceiling and a little control desk beside the ring
  Fu.stool(rx - 1.2, 1.45, 'tank');

  // ---- the frame and its sunshade: four posts from the ground, X braces in both planes, louvres
  const [pl, pr] = g.posts, [pz0, pz1] = g.postZ, top = g.frameTop;
  for (const pz of [pz0, pz1]) {
    B('teal', pl, pl + 0.14, 0.12, top, pz, pz + 0.14);
    B('teal', pr, pr + 0.14, 0, top, pz, pz + 0.14);
    B('charcoal', pr - 0.03, pr + 0.17, 0, 0.08, pz - 0.03, pz + 0.17);
    B('charcoal', pl - 0.03, pl + 0.17, 0.12, 0.18, pz - 0.03, pz + 0.17);
    const run = pr - pl, rise = top - 0.6 - 0.35, len = Math.hypot(run, rise);
    const br = B('frame', -len / 2, len / 2, -0.02, 0.02, -0.02, 0.02);
    transform(br, { rotZ: (Math.atan2(rise, run) * 180) / Math.PI, about: [0, 0, 0], move: [(pl + pr + 0.14) / 2, 0.35 + rise / 2, pz + 0.07] });
  }
  B('teal', pl, pr + 0.14, top - 0.12, top, pz0, pz0 + 0.14);
  B('teal', pl, pr + 0.14, top - 0.12, top, pz1, pz1 + 0.14);
  B('accent', g.canopyX[0] + 0.02, g.canopyX[1] - 0.02, top, top + 0.07, pz0 - 0.03, pz1 + 0.17);
  B('cream', g.canopyX[0], g.canopyX[1], top + 0.07, row.h, pz0 - 0.05, pz1 + 0.19);
  for (let i = 0; i < 5; i++) { const x = pl + 0.25 + i * (pr - pl - 0.36) / 4; B('frame', x - 0.03, x + 0.03, top - 0.1, top, pz0 + 0.14, pz1); }
  for (const pz of [pz0, pz1]) B('teal', x1, pr, 2.35, 2.45, pz + 0.03, pz + 0.11);

  // ---- the outdoor terminal at the right, between the ground posts
  const c = { ...g.console, x1: row.w / 2 };
  B('frame', c.x0 + 0.12, c.x1 - 0.22, 0, 1.1, c.z0 + 0.12, c.z1 - 0.12);
  B('accent', c.x0 + 0.1, c.x1 - 0.2, 0.15, 0.22, c.z0 + 0.1, c.z1 - 0.1);
  B('cream', c.x0, c.x1 - 0.1, 1.1, 1.22, c.z0, c.z1);
  B('trim', c.x0 - 0.1, c.x1, 1.25, 1.95, c.z0 + 0.2, c.z0 + 0.32);
  B('charcoal', c.x0 + 0.3, c.x0 + 0.42, 1.22, 1.3, c.z0 + 0.2, c.z0 + 0.32);
  K.patch('atlas', (c.x0 - 0.1 + c.x1) / 2, 1.6, c.z0 + 0.325, c.x1 - c.x0 - 0.04, 0.62, '+z', CELL.extra);
  K.patch('atlas', (c.x0 - 0.1 + c.x1) / 2, 1.6, c.z0 + 0.195, c.x1 - c.x0 - 0.04, 0.62, '-z', CELL.louvre);

  // ---- inside the back wall: the big screen, shelves, a cabinet, the back windows from inside, ceiling lights
  const bw = g.backWin;
  for (const x of bw) winThrough(K, back, inBack, x, 1.95, 0.8, 0.72, { mull: 1, trans: 0.22 });
  win(back, bw[0] - 0.05, 0.95, 0.6, 0.45, { sill: false });
  Fu.poster(inBack, (bw[1] + bw[2]) / 2, 1.0, 0.62, 0.62, CELL.big);
  Fu.shelves(inBack, (bw[0] + bw[1]) / 2 + (a.roof ? 0.25 : 0), 0.6, 0.8);
  Fu.cabinet(inRight, z0 + 0.75, 0.75, 1.25, 'frame');
  Fu.poster(inRight, 1.5, 1.6, 0.5, 0.38, CELL.scene1, 'frame');
  for (const x of [xi0 + 1.1, (xi0 + xi1) / 2 + 0.6, xi1 - 0.7]) Fu.light(x, h, -1.25, 0.8, 0.22);
  Fu.plant(xi1 - 0.35, z1 - 0.5, 0.85);
  // a notice inside the left wall in front of the room
  Fu.poster(inLeft, (a.z1 + z1) / 2, 1.5, 0.4, 0.2, CELL.notice, 'accent');

  // ---- the left wall outside: a window, a drainpipe, the number plate and a mailbox at the front corner
  winThrough(K, left, inLeft, (zi0 + a.z0) / 2 - 0.05, 1.9, 0.7, 0.72, { mull: 1 });
  Fu.pipe(left, z0 + 0.15, h);
  left.pic('atlas', z1 - 0.45, 1.6, 0.4, 0.2, 0.012, CELL.plate);
  left.slab('accent', z1 - 0.62, z1 - 0.28, 0.85, 1.2, 0, 0.14);
  left.slab('charcoal', z1 - 0.55, z1 - 0.35, 1.1, 1.12, 0.14, 0.145);
  left.slab('accent', z1 - 0.64, z1 - 0.26, 1.2, 1.24, 0, 0.17);

  // ---- the back: the AC unit, pipes, the bins
  Fu.ac(back, bw[2] + 0.88, 0.95, CELL.fan, D + z0);
  Fu.pipe(back, x0 + 0.15, h);
  Fu.pipe(back, x1 - 0.15, h);
  Fu.bins(x1 + 0.5, z0 + 0.6);

  // ---- the right wall outside: a window under a striped awning, a pipe, the bicycle rack, a meter box
  winThrough(K, right, inRight, (z0 + pz0) / 2 - 0.05, 1.8, 0.9, 0.72, { mull: 1 });
  shade(right, (z0 + pz0) / 2 - 0.05, 2.22, 1.2, { mats: ['accent', 'cream'], n: 6, out: 0.4, drop: 0.24 });
  Fu.pipe(right, z1 - 0.15, h);
  Fu.bikes(x1 + 0.5, (pz1 + z1) / 2 + 0.3);
  right.slab('frame', z0 + 0.25, z0 + 0.6, 0.9, 1.25, 0, 0.18);

  // ---- the front pavement: a bench and plants beside the opening
  Fu.plant(Math.max(x0 - 0.3, a.x0 + 0.24), D - 0.28, 0.95);
  Fu.plant(ex + 0.98, D - 0.22, 0.7);
  Fu.bench((ex + 0.6 + pl) / 2 + 0.3, D - 0.22, 1.1, 1);

  // ---- the roof: air handlers, the water tank, a vent stack
  for (const [u0, u1, w0, w1] of g.roofUnits) Fu.unit(u0, u1, roofTop, roofTop + 0.28, w0, w1, CELL.louvre);
  Fu.tank(g.tank[0], roofTop, g.tank[1], 0.3, g.tank[2]);
  Fu.cyl('steel', g.clere.x0 - 0.35, roofTop + 0.2, g.clere.z0 + 0.3, 0.07, 0.4, { seg: 8 });
  Fu.cyl('steel', g.clere.x0 - 0.35, roofTop + 0.42, g.clere.z0 + 0.3, 0.11, 0.05, { seg: 8 });

  return { materials, textures, bake: BAKE };
}
