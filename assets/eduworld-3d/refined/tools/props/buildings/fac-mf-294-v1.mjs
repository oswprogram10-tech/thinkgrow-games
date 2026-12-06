// 기후환경 챔버동 (climate chamber hall): the open shed under a shallow barrel vault over the back strip, the signboard
// in the vault's front arch. In the open room the original's climate chamber unit on the left (plinth, control
// cabinet, cube chamber with a porthole showing seedlings) and, refined small life on the right: a grow-light rack
// of seedling trays against the back wall, a trolley of pots and a log desk. AC unit on the left wall outside.
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, doorBay, planterSill, chamberUnit, signboard, plant, bin, bench, bicycle, acUnit, art, mix, REG, B, C } from './_bundle-bld006.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const o = {
    X0: -3.63, X1: 3.77, Z0: -2.64, Z1: 2.36, H: 2.32, zr: -0.24, roof: 'barrel', h: row.h, back: -row.d / 2,
    WALL: M.tex('Mint render', 0, P.mint), INNER: M.tex('Pale mint inner wall', 0, mix(P.mint, P.ivory, 0.7)),
    BASE: M.tex('Sage brick base', 4, [150, 182, 160]), TRIM: M.IVORY, ROOF: M.tex('Green vault roof', 0, [128, 178, 134]),
    FLOOR: M.tex('Warm floor tiles', 1, [238, 226, 204]), CANOPY: M.CLAY,
    winY: 1.58, winX: [-1.63, 0.07, 1.77], winRegion: REG.winPlant, planterX: -1.63, lampX: [-1.6, 1.9],
  };
  const F = shell(M, o);
  const door = doorBay(M, F, { ...o, x: row.entrance?.x ?? -2.45, d: row.d, DOOR: M.CLAY, CANOPY: M.CLAY, plate: REG.plate294 });
  signboard(M, REG.sign294, F.cx + 0.2, o.H + 0.2, o.zr + 0.04, 2.5, 0.31, M.SAGE, M.NAVY, false);

  // the climate chamber unit (cabinet + cube with a porthole of seedlings), a hose to the wall, a sample cart
  chamberUnit(M, -2.33, 0.45, { BASE: M.TEAL, BODY: M.WHITE, ACCENT: M.SAGE, LAMP: M.SAGE, inside: REG.winPlant });
  C(M.STEEL, -3.0, 1.0, (0.45 - 0.62 + F.zi) / 2, 0.04, 0.45 - 0.62 - F.zi, { axis: 'z', seg: 8 });
  B(M.STEEL, -1.0, 0.45, 1.2, 0.6, 0.04, 0.45); B(M.STEEL, -1.0, 0.85, 1.2, 0.6, 0.04, 0.45);
  for (const ddx of [-0.27, 0.27]) for (const ddz of [-0.19, 0.19]) B(M.STEEL, -1.0 + ddx, 0.5, 1.2 + ddz, 0.03, 0.8, 0.03);
  for (const [i, ddx] of [-0.15, 0.15].entries()) plant(M, -1.0 + ddx, 1.2, 0.5, [M.CLAY, M.WHITE][i], 0.87);

  // grow-light rack against the back wall: uprights, three shelves with seedling trays and lamp bars
  const gx = 2.2, gz = F.zi + 0.32, gw = 2.2;
  for (const s of [-1, 1]) for (const ddz of [-0.22, 0.22]) B(M.TEAL, gx + s * gw / 2, 0.95, gz + ddz, 0.04, 1.66, 0.04);
  for (const y of [0.45, 1.0, 1.55]) {
    B(M.WHITE, gx, y, gz, gw, 0.04, 0.5);
    B(M.BUTTER, gx, y + 0.42, gz, gw - 0.1, 0.03, 0.08);
    for (let k = 0; k < 4; k++) {
      const tx = gx - gw / 2 + 0.3 + k * 0.53;
      B(M.CLAY, tx, y + 0.06, gz, 0.46, 0.08, 0.36);
      B(k % 2 ? M.SAGE : M.LEAF, tx, y + 0.13, gz, 0.4, 0.07, 0.3);
    }
  }
  // log desk with monitor and chair by the right wall
  B(M.OAK, 2.9, 0.78, 0.7, 1.2, 0.05, 0.6);
  for (const ddx of [-0.55, 0.55]) B(M.TEAL, 2.9 + ddx, 0.45, 0.7, 0.05, 0.66, 0.55);
  B(M.CHAR, 2.9, 1.12, 0.5, 0.6, 0.38, 0.04); art(M.ATLAS, REG.panel, 2.9, 1.12, 0.522, 0.54, 0.32);
  B(M.CHAR, 2.9, 0.86, 0.5, 0.1, 0.12, 0.06);
  B(M.CLAY, 2.9, 0.5, 1.2, 0.45, 0.06, 0.45); B(M.CLAY, 2.9, 0.78, 1.42, 0.45, 0.5, 0.05);
  C(M.STEEL, 2.9, 0.27, 1.2, 0.03, 0.4, { seg: 6 });
  art(M.ATLAS, REG.notice, 0.5, 1.62, F.zi + 0.016, 0.7, 0.35);
  art(M.ATLAS, REG.staff, -0.5, 1.75, F.zi + 0.016, 0.5, 0.09);

  // AC unit outside the left wall
  acUnit(M, -1.2, 0.85, F.X0, -1, 'x');
  // street: planter sill, plants, bench, bicycle, bin
  planterSill(M, F, o, door.right + 0.15, -0.2);
  plant(M, door.right + 0.25, 2.65, 0.85);
  bench(M, 0.9, 2.66, 1.2);
  bicycle(M, 2.35, 2.62, M.SAGE);
  bin(M, 3.45, 2.63, M.CLAY);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
