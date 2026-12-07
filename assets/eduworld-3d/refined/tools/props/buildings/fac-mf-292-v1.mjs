// 대기복사 관측장 (solar radiation field station): the open shed with a flat roof over the back strip and its rooftop
// plant room (sky blue, ivory lid, signboard on its front) carrying pyranometer domes and a sun tracker; in the open
// yard the measuring desk with its screen and jars on the left and the solar-simulator chamber unit (cabinet + cube
// with a lit porthole) on the right, as in the original. Meter cabinet and AC units on the side walls.
import { decal } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, doorBay, planterSill, labDesk, chamberUnit, signboard, plant, bin, bench, acUnit, art, mix, REG, B, C } from './_bundle-bld006.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const o = {
    X0: -2.38, X1: 2.62, Z0: -2.14, Z1: 1.86, H: 3.02, zr: -0.22, roof: 'flat', back: -row.d / 2,
    WALL: M.tex('Butter render', 0, P.butter), INNER: M.tex('Pale butter inner wall', 0, mix(P.butter, P.ivory, 0.7)),
    BASE: M.tex('Clay brick base', 4, [210, 160, 124]), TRIM: M.IVORY, ROOF: M.tex('Slate blue roof deck', 3, [112, 136, 176]),
    FLOOR: M.tex('Pale grey floor tiles', 1, [226, 226, 222]), CANOPY: M.NAVY,
    winY: 1.96, winX: [-1.03, 0.12, 1.27], winRegion: REG.winSun, planterX: -1.03, lampX: [-1.2, 1.3],
  };
  const F = shell(M, o);
  const door = doorBay(M, F, { ...o, x: row.entrance?.x ?? -1.58, d: row.d, DOOR: M.TEAL, CANOPY: M.NAVY, plate: REG.plate292 });

  // rooftop plant room: sky walls, glazed sides, signboard, ivory lid
  const rx = 0.12, rz = -1.18, rw = 2.25, rd = 1.44, ry0 = F.roofTop, lidTop = row.h;
  B(M.SKY, rx, ry0 + 0.225, rz, rw, 0.45, rd, { uv: 1.5 });
  for (const s of [-1, 1]) decal(M.GLASS, rx + s * (rw / 2 + 0.004), ry0 + 0.24, rz, 1.0, 0.28, s > 0 ? '+x' : '-x');
  B(M.IVORY, rx, lidTop - 0.06, rz, 2.5, 0.12, 1.63);
  signboard(M, REG.sign292, rx, ry0 + 0.23, rz + rd / 2 + 0.05, 2.1, 0.27, M.BUTTER, M.NAVY, false);
  // pyranometers on posts (white disc, glass dome) and a sun tracker with a pointing tube
  for (const [x, z] of [[-1.85, -1.65], [1.9, -1.65]]) {
    C(M.STEEL, x, ry0 + 0.18, z, 0.03, 0.36, { seg: 6 });
    C(M.WHITE, x, ry0 + 0.38, z, 0.12, 0.04, { seg: 12 });
    C(M.SKY, x, ry0 + 0.43, z, 0.06, 0.08, { seg: 10, bevel: 0.04 });
  }
  // rooftop water tank on a steel stand
  for (const ddx of [-0.18, 0.18]) B(M.STEEL, -1.8 + ddx, ry0 + 0.05, -0.75, 0.06, 0.1, 0.56);
  C(M.WHITE, -1.8, ry0 + 0.33, -0.75, 0.3, 0.46, { seg: 14, bevel: 0.06 });
  C(M.SKY, -1.8, ry0 + 0.33, -0.75, 0.305, 0.06, { seg: 14, caps: false });
  B(M.STEEL, 1.9, ry0 + 0.15, -0.75, 0.3, 0.3, 0.3);
  B(M.NAVY, 1.9, ry0 + 0.36, -0.75, 0.36, 0.08, 0.2);
  C(M.WHITE, 1.9, ry0 + 0.46, -0.75, 0.05, 0.4, { axis: 'z', seg: 8 });

  // the measuring desk on the left (screen and jars) and the chamber unit on the right
  labDesk(M, -1.25, -0.02, { w: 1.7, screen: REG.graph, JAR: M.SKY, LEG: M.NAVY, STOOL: M.TEAL, NOTE: M.PEACH });
  chamberUnit(M, 1.3, 0.25, { BASE: M.NAVY, BODY: M.WHITE, ACCENT: M.BUTTER, LAMP: M.BUTTER });
  C(M.BUTTER, 1.77, 1.12, 0.775, 0.2, 0.012, { axis: 'z', seg: 14 }); // the lamp glow behind the porthole glass
  // back inner wall: notice, staff strip; a tripod radiometer under the roof
  art(M.ATLAS, REG.notice, 0.12, 2.5, F.zi + 0.016, 0.8, 0.4);
  art(M.ATLAS, REG.staff, 1.3, 1.55, F.zi + 0.016, 0.5, 0.09);
  for (const a of [0, 2.1, 4.2]) B(M.STEEL, -0.3 + Math.cos(a) * 0.18, 0.55, -1.35 + Math.sin(a) * 0.18, 0.03, 0.86, 0.03);
  C(M.WHITE, -0.3, 1.0, -1.35, 0.14, 0.06, { seg: 12 });
  C(M.SKY, -0.3, 1.07, -1.35, 0.07, 0.09, { seg: 10, bevel: 0.04 });

  // side walls outside: AC units (left and right) and a meter cabinet on the left
  acUnit(M, -1.0, 0.85, F.X0, -1, 'x');
  B(M.WHITE, F.X0 - 0.25, 1.05, 0.7, 0.5, 0.8, 0.5);
  B(M.STEEL, F.X0 - 0.505, 1.05, 0.7, 0.01, 0.6, 0.36);
  decal(M.GLASS, F.X0 - 0.512, 1.2, 0.7, 0.2, 0.14, '-x');
  B(M.TEAL, F.X0 - 0.25, 1.47, 0.7, 0.56, 0.04, 0.56);
  acUnit(M, -0.9, 0.85, F.X1, 1, 'x');

  // street: planter sill, plants, bench, bin
  planterSill(M, F, o, door.right + 0.15, 0.3);
  plant(M, door.right + 0.25, 2.15, 0.8);
  bench(M, 1.2, 2.17, 1.2);
  bin(M, 2.35, 2.17, M.NAVY);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
