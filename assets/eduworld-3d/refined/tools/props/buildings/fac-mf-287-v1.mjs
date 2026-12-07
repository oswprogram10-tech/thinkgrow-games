// 곤충 사육 연구동 (insect rearing lab): walled yard with the gabled back strip; two tall rearing cages with shelves
// of leafy trays and insect boxes in the yard, a water tank on the right wall, rooftop Korean signboard on the eave.
import { transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, frontDoor, fence, signboard, plant, bin, bench, bicycle, acUnit, art, REG, B, C, R } from './_bundle-bld005.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const o = {
    w: row.w, d: row.d, h: row.h, wall: 3.02, roof: 'gable',
    WALL: M.tex('Butter render', 0, P.butter), BASE: M.tex('Sage brick base', 4, [176, 196, 150]),
    TRIM: M.IVORY, ROOF: M.tex('Teal roof tiles', 1, [112, 170, 168]), DOOR: M.SAGE, CANOPY: M.TEAL, RAIL: M.TEAL,
    winY: 1.96, winX: [-1.38, 0, 1.38], winRegion: REG.winInsect, plate: REG.plate287,
    doorX: row.entrance?.x ?? -2.04, doorH: 1.95,
  };
  const F = shell(M, o);
  const door = frontDoor(M, F, o);
  fence(M, F, o, door.right, F.xi);

  // two rearing cages: steel corner posts, cream lid, three shelves of trays, bars in front, netting at the sides
  const POST = M.TEAL;
  for (const cx of [-1.32, 1.32]) {
    const z0 = 0.17, z1 = 2.03, zc = (z0 + z1) / 2, cw = 2.07, top = 2.68;
    for (const sx of [-1, 1]) for (const z of [z0, z1]) B(POST, cx + sx * (cw / 2 - 0.07), 0.12 + (top - 0.12) / 2, z, 0.12, top - 0.12, 0.12);
    B(M.CREAM, cx, top + 0.05, zc, cw + 0.18, 0.14, z1 - z0 + 0.22);
    B(POST, cx, top - 0.04, zc, cw + 0.04, 0.06, z1 - z0 + 0.08);
    B(M.CREAM, cx, 0.2, zc, cw - 0.1, 0.16, z1 - z0 - 0.06);
    for (const y of [0.82, 1.6, 2.37]) {
      B(M.WHITE, cx, y, zc, cw - 0.2, 0.05, z1 - z0 - 0.16);
      for (let i = 0; i < 3; i++) B(i === 1 ? M.MINT : M.SKY, cx - 0.6 + i * 0.6, y + 0.07, zc + 0.15, 0.48, 0.1, 0.62); // trays
      B(M.LEAF, cx, y + 0.17, zc + 0.15, 1.6, 0.14, 0.5); // leaves along the trays
      B(M.SAGE, cx + (y > 1 ? 0.3 : -0.4), y + 0.27, zc + 0.12, 0.5, 0.12, 0.3);
      for (const i of [0, 2]) B(i ? M.WHITE : M.BUTTER, cx - 0.45 + i * 0.45, y + 0.09, zc - 0.48, 0.4, 0.14, 0.3); // insect boxes behind
    }
    // netting at the sides and back (opaque, leaves drawn behind)
    for (const sx of [-1, 1]) art(M.ATLAS, REG.net, cx + sx * (cw / 2 - 0.01), 1.4, zc, z1 - z0 - 0.12, 2.4, sx > 0 ? '+x' : '-x');
    art(M.ATLAS, REG.net, cx, 1.4, z0 - 0.065, cw - 0.14, 2.4, '-z');
    // front bars, a diagonal brace, door handle
    for (let i = 1; i < 8; i++) B(M.WHITE, cx - cw / 2 + 0.07 + (i * (cw - 0.14)) / 8, 1.42, z1 + 0.02, 0.03, 2.4, 0.03);
    B(POST, cx, 0.4, z1 + 0.03, cw - 0.1, 0.05, 0.04);
    B(POST, cx, 2.44, z1 + 0.03, cw - 0.1, 0.05, 0.04);
    const br = B(M.WHITE, 0, 0, 0, 2.2, 0.04, 0.03);
    transform(br, { rotZ: (cx < 0 ? 1 : -1) * 48, move: [cx, 1.42, z1 + 0.05] });
    B(M.BRASS, cx + (cx < 0 ? 0.55 : -0.55), 1.3, z1 + 0.07, 0.04, 0.22, 0.04);
    // butterflies and a beetle on the cage
    const fly = (x, y, z, m, a) => { for (const s of [-1, 1]) { const wg = B(m, 0, 0, 0, 0.11, 0.008, 0.08); transform(wg, { rotZ: s * 35, rotY: a, move: [x + s * 0.045, y, z] }); } };
    fly(cx - 0.4, 2.05, z1 + 0.09, M.PEACH, 0); fly(cx + 0.5, 1.15, z1 + 0.09, M.LILAC, 20); fly(cx + 0.1, 2.85, zc, M.BUTTER, -30);
    C(M.WALNUT, cx - 0.75, 1.75, z1 + 0.06, 0.05, 0.04, { axis: 'z', seg: 8 });
    // cage label
    art(M.ATLAS, REG.welcome, cx, 2.58, z1 + 0.08, 0.5, 0.09);
  }

  // rooftop signboard standing on the front eave
  signboard(M, REG.sign287, 0.05, row.h - 0.3, F.zr - 0.3, 3.6, 0.45, M.TEAL, M.NAVY, false);
  for (const x of [-1.3, 1.4]) B(M.STEEL, x, F.eave + 0.25, F.zr - 0.4, 0.05, 0.6, 0.05);

  // water tank on a steel stand over the right wall's back corner (a rooftop classic)
  const tx = F.xw - 0.42, tz = F.zr + 0.45;
  B(M.STEEL, tx, 3.07, tz, 0.72, 0.06, 0.72);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(M.STEEL, tx + sx * 0.3, 2.95, tz + sz * 0.3, 0.04, 0.2, 0.04);
  C(M.SKY, tx, 3.36, tz, 0.32, 0.52, { seg: 14, bevel: 0.06 });
  C(M.WHITE, tx, 3.64, tz, 0.12, 0.05, { seg: 10 });
  B(M.STEEL, tx - 0.33, 3.2, tz, 0.04, 0.5, 0.04);

  // roof vent pipe on the back slope and an exhaust hood on the back wall
  C(M.STEEL, -2.1, 3.35, F.zb + 0.5, 0.07, 0.5, { seg: 10 });
  C(M.CHAR, -2.1, 3.62, F.zb + 0.5, 0.12, 0.05, { seg: 10 });
  acUnit(M, 2.25, 0.95, F.zb, -1);
  B(M.STEEL, -2.3, 1.2, F.zb - 0.06, 0.3, 0.42, 0.12); // electric meter box
  B(M.WHITE, -2.3, 1.25, F.zb - 0.125, 0.18, 0.12, 0.01);

  // under the roof: workbench with microscope, shelf with jars, notice poster
  B(M.OAK, -1.2, 0.95, F.zbi + 0.35, 1.7, 0.06, 0.6);
  for (const dx of [-0.78, 0.78]) B(M.CHAR, -1.2 + dx, 0.53, F.zbi + 0.35, 0.05, 0.8, 0.55);
  B(M.WHITE, -1.5, 1.07, F.zbi + 0.35, 0.18, 0.18, 0.2); C(M.CHAR, -1.5, 1.27, F.zbi + 0.33, 0.035, 0.3, { seg: 8 });
  for (let i = 0; i < 4; i++) C([M.MINT, M.BUTTER, M.SKY, M.PEACH][i], -0.85 + i * 0.13, 1.05, F.zbi + 0.3, 0.05, 0.14, { seg: 8 });
  art(M.ATLAS, REG.notice, 1.6, 1.7, F.zbi + 0.005, 0.7, 0.35);

  // the street strip in front of the fence: plants by the steps, bin, bench, bicycle
  plant(M, door.x - 0.68, F.zf + 0.34, 0.9);
  plant(M, door.x + 0.7, F.zf + 0.34, 0.9, M.WHITE);
  bench(M, 0.35, F.zf + 0.36, 1.3);
  bicycle(M, 1.75, F.zf + 0.36, M.CLAY);
  bin(M, 2.7, F.zf + 0.32, M.SAGE);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
