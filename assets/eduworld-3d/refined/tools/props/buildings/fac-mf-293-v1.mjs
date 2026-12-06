// 구름 물리 실험동 (cloud physics lab): the open shed under a shallow barrel vault over the back strip, the signboard in
// the vault's front arch. In the open room the landmark: the big horizontal cloud chamber drum on its plinth, its
// flanged ring bulging through the left wall as in the original, with a porthole showing a cloud, gauges, pipes and
// a step platform; on the right the analysis bench with its screen and sample jars.
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, doorBay, planterSill, labDesk, signboard, plant, bin, bench, bicycle, acUnit, art, ring, mix, REG, B, C, R } from './_bundle-bld006.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const o = {
    X0: -3.53, X1: 3.87, Z0: -2.64, Z1: 2.36, H: 2.32, zr: -0.24, roof: 'barrel', h: row.h, back: -row.d / 2,
    WALL: M.tex('Lilac render', 0, P.lilac), INNER: M.tex('Pale lilac inner wall', 0, mix(P.lilac, P.ivory, 0.7)),
    BASE: M.tex('Blue-grey brick base', 4, [156, 166, 204]), TRIM: M.IVORY, ROOF: M.tex('Teal vault roof', 0, [108, 172, 184]),
    FLOOR: M.tex('Pale floor tiles', 1, [232, 228, 236]), CANOPY: M.SKY,
    winY: 1.58, winX: [-1.53, 0.17, 1.87], winRegion: REG.winCloud, planterX: 0.17, lampX: [-0.4, 2.2],
  };
  const F = shell(M, o);
  const door = doorBay(M, F, { ...o, x: row.entrance?.x ?? -2.35, d: row.d, DOOR: M.NAVY, CANOPY: M.SKY, plate: REG.plate293 });
  // the signboard in the vault's front arch, on the beam
  signboard(M, REG.sign293, F.cx + 0.2, o.H + 0.2, o.zr + 0.04, 2.5, 0.31, M.LILAC, M.NAVY, false);

  // cloud chamber: plinth, drum (axis z), bands, front flange ring, porthole with a cloud, gauges, pipes
  const dx = -2.58, dy = 1.5, z0 = -0.89, z1 = 0.97, r = 1.1;
  R(M.TEAL, dx, 0.26, (z0 + z1) / 2 + 0.05, 2.17, 0.28, 2.01, 0.04);
  for (let i = 0; i < 5; i++) B(M.STEEL, dx + 0.3 + i * 0.13, 0.26, z1 + 0.06 + 0.04 + 0.005, 0.08, 0.16, 0.01);
  for (const s of [-1, 1]) B(M.TEAL, dx + s * 0.6, 0.5, (z0 + z1) / 2, 0.3, 0.3, 1.6); // saddles
  C(M.WHITE, dx, dy, (z0 + z1) / 2, r, z1 - z0, { axis: 'z', seg: 22, bevel: 0.05 });
  for (const z of [-0.45, 0.35]) C(M.SKY, dx, dy, z, r + 0.02, 0.1, { axis: 'z', seg: 22, caps: false });
  ring(M.TEAL, dx, dy, z1 + 0.02, 1.2, 0.17, 0.15, 18);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; B(M.STEEL, dx + Math.cos(a) * 1.2, dy + Math.sin(a) * 1.2, z1 + 0.1, 0.05, 0.05, 0.03); }
  ring(M.NAVY, dx + 0.15, dy, z1 + 0.03, 0.4, 0.07, 0.06, 12);
  art(M.ATLAS, REG.cloudScreen, dx + 0.15, dy, z1 + 0.012, 0.6, 0.6);
  for (const [gx, gy] of [[dx + 0.75, dy + 0.35], [dx + 0.75, dy - 0.3]]) {
    C(M.CHAR, gx, gy, z1 + 0.02, 0.1, 0.04, { axis: 'z', seg: 10 });
    C(M.WHITE, gx, gy, z1 + 0.042, 0.08, 0.01, { axis: 'z', seg: 10 });
  }
  art(M.ATLAS, REG.chamber, dx + 0.15, dy - 0.62, z1 + 0.012, 0.5, 0.09);
  // pipes from the drum top to the back wall, a vacuum pump box with its hose
  for (const [px, py] of [[dx + 0.4, dy + 0.6], [dx + 0.7, dy - 0.2]]) C(M.STEEL, px, py, (z0 + F.zi) / 2, 0.05, z0 - F.zi + 0.05, { axis: 'z', seg: 8 });
  R(M.SKY, -0.95, 0.42, -1.2, 0.6, 0.6, 0.55, 0.04);
  C(M.CHAR, -0.95, 0.42, -0.92, 0.12, 0.03, { axis: 'z', seg: 10 });
  C(M.STEEL, -1.25 - 0.05, 0.6, -1.2, 0.04, 0.2, { axis: 'x', seg: 6 });
  // step platform on the drum's right side
  for (let i = 0; i < 3; i++) B(M.STEP, -1.25, 0.2 + i * 0.18, 0.55 - i * 0.22, 0.6, 0.06, 0.24, { uv: 0.5 });
  for (const s of [-1, 1]) B(M.NAVY, -1.25 + s * 0.3, 0.45, 0.33, 0.04, 0.7, 0.75);
  B(M.NAVY, -0.95, 0.95, 0.2, 0.04, 0.04, 0.6);

  // the analysis bench on the right, a water vapour generator beside it
  labDesk(M, 2.55, 0.43, { w: 2.0, screen: REG.cloudScreen, JAR: M.SKY, LEG: M.TEAL, STOOL: M.LILAC });
  R(M.WHITE, 1.1, 0.6, -1.6, 0.6, 0.96, 0.6, 0.04);
  art(M.ATLAS, REG.panel, 1.1, 0.85, -1.295, 0.4, 0.2);
  C(M.STEEL, 1.1, 1.25, -1.6, 0.06, 0.3, { seg: 8 });
  art(M.ATLAS, REG.notice, 2.7, 1.62, F.zi + 0.016, 0.7, 0.35);

  // AC unit on the back wall, outside
  acUnit(M, 2.9, 0.8, F.Z0, -1);
  // street: planter sill, plants, bench, bicycle, bin
  planterSill(M, F, o, door.right + 0.15, -0.1);
  plant(M, door.right + 0.25, 2.65, 0.85);
  bench(M, 1.0, 2.66, 1.2);
  bicycle(M, 2.45, 2.62, M.LILAC);
  bin(M, 3.55, 2.63, M.SKY);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
