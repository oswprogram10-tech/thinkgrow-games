// 유전자원 냉동보존동 (gene bank cryo store): walled yard with a flat-roofed back strip and its rooftop plant room
// (cream lid, glazed sides; the signboard on its front). In the yard the big LN2 dewar (bulging through the left
// wall, as in the original), a small dewar, a raised loading platform with sample shelving and a chest freezer;
// condensing units on the right wall outside.
import { decal } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, frontDoor, fence, signboard, plant, bin, bench, bicycle, acUnit, art, REG, B, C, R } from './_bundle-bld005.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const GREEN = M.tex('Teal roof paint', 3, [108, 162, 176]);
  const o = {
    w: row.w, d: row.d, h: row.h, wall: 2.67, roof: 'flat', slab: 0.15, xw: 3.0, roofW: 6.18, beam: false,
    WALL: M.tex('Lilac render', 0, [198, 180, 228]), BASE: M.tex('Blue-grey brick base', 4, [160, 172, 200]),
    TRIM: M.IVORY, ROOF: GREEN, DOOR: M.NAVY, CANOPY: M.SKY, RAIL: M.NAVY,
    winY: 1.77, winX: [-1.38, 0, 1.38], winRegion: REG.winCryo, plate: REG.plate290,
    doorX: row.entrance?.x ?? -1.99, doorH: 1.9,
  };
  const F = shell(M, o);
  const door = frontDoor(M, F, o);
  fence(M, F, o, door.right, F.xi);

  // dewars: plinth, body, bands, lid, vent valve, LN2 caution label, hose
  const dewar = (x, z, r, top, band) => {
    C(M.STEEL, x, 0.1, z, r + 0.12, 0.2, { seg: 18 });
    C(M.WHITE, x, (0.2 + top) / 2, z, r, top - 0.2, { seg: 20, bevel: 0.07 });
    for (const y of [0.7, 1.7].filter((y) => y < top - 0.2)) C(band, x, y, z, r + 0.02, 0.08, { seg: 20, caps: false });
    C(M.STEEL, x, top + 0.05, z, r * 0.92, 0.11, { seg: 18, bevel: 0.03 });
    C(M.BRASS, x + r * 0.3, top + 0.2, z + r * 0.2, 0.05, 0.22, { seg: 8 });
    C(M.WHITE, x - r * 0.3, top + 0.16, z, 0.08, 0.12, { seg: 8 });
  };
  dewar(-2.19, 0.03, 1.03, 2.51, M.SKY);
  dewar(-0.87, 0.49, 0.47, 1.74, M.NAVY);
  art(M.ATLAS, REG.ln2, -2.0, 1.25, 1.072, 0.7, 0.35);
  art(M.ATLAS, REG.ln2, -0.87, 1.2, 0.972, 0.42, 0.21);
  // the dewar's bulge outside the left wall gets its own band and label too
  art(M.ATLAS, REG.ln2, -3.225, 1.25, 0.03, 0.4, 0.2, '-x');
  C(M.STEEL, -1.4, 0.6, 0.85, 0.035, 0.9, { seg: 6 }); // fill hose
  C(M.STEEL, -1.4, 1.05, 0.62, 0.035, 0.5, { axis: 'z', seg: 6 });

  // raised loading platform with steps, sample shelving and a chest freezer
  B(M.STEP, 1.84, 0.2, 0.38, 1.96, 0.4, 2.0, { uv: 0.5 });
  B(M.CLAY, 1.84, 0.41, 1.37, 1.96, 0.02, 0.06); // safety edge
  B(M.STEP, 1.1, 0.1, 1.55, 0.6, 0.2, 0.34, { uv: 0.5 });
  const sx0 = 1.0, sx1 = 2.74, sz = -0.2;
  for (const x of [sx0, (sx0 + sx1) / 2, sx1]) for (const dz of [-0.3, 0.3]) B(M.NAVY, x, 1.45, sz + dz, 0.05, 2.1, 0.05);
  for (const y of [0.55, 1.25, 1.95]) {
    B(M.STEEL, (sx0 + sx1) / 2, y, sz, sx1 - sx0 + 0.06, 0.04, 0.66);
    [0, 1, 2].forEach((i) => B([M.OAK, M.SKY, M.OAK, M.WHITE][(i + Math.round(y * 2)) % 4], sx0 + 0.32 + i * 0.55, y + 0.21, sz + 0.02, 0.48, 0.38, 0.5));
  }
  B(M.WHITE, 1.95, 0.72, 0.95, 1.4, 0.64, 0.62); // chest freezer
  B(M.SKY, 1.95, 1.06, 0.95, 1.42, 0.04, 0.64);
  B(M.STEEL, 1.95, 0.9, 1.27, 0.5, 0.04, 0.04);
  art(M.ATLAS, REG.staff, 1.95, 0.68, 1.262, 0.6, 0.11);

  // rooftop plant room: glazed sides, sign on the front, cream lid; vent turbines
  const rz = -1.34, rw = 2.7, rd = 1.66;
  B(o.WALL, 0, 3.045, rz, rw, 0.45, rd, { uv: 1.5 });
  for (const s of [-1, 1]) art(M.ATLAS, REG.winCryo, s * (rw / 2 + 0.004), 3.05, rz, 1.3, 0.34, s > 0 ? '+x' : '-x');
  decal(M.GLASS, 0, 3.05, rz - rd / 2 - 0.004, 2.3, 0.34, '-z');
  B(M.CREAM, 0, 3.33, rz, 3.0, 0.12, 1.88);
  signboard(M, REG.sign290, 0, 3.05, rz + rd / 2 + 0.05, 2.56, 0.32, M.SKY, M.NAVY, false);
  for (const x of [-2.4, 2.4]) {
    C(M.STEEL, x, 2.95, -1.9, 0.07, 0.26, { seg: 8 });
    C(M.STEEL, x, 3.15, -1.9, 0.16, 0.16, { seg: 10, bevel: 0.07 });
  }

  // condensing units on brackets outside the right wall (reach the catalog width)
  for (const z of [-1.7, -0.6]) {
    B(M.WHITE, 3.16, 0.75, z, 0.3, 0.6, 0.8);
    C(M.CHAR, 3.32, 0.75, z - 0.12, 0.2, 0.02, { axis: 'x', seg: 12 });
    C(M.STEEL, 3.33, 0.75, z - 0.12, 0.05, 0.01, { axis: 'x', seg: 6 });
    for (const dz of [-0.3, 0.3]) B(M.STEEL, 3.12, 0.42, z + dz, 0.24, 0.04, 0.04);
    C(M.STEEL, 3.05, 1.6, z + 0.25, 0.03, 1.6, { seg: 6 });
  }
  acUnit(M, 2.2, 0.95, F.zb, -1);
  B(M.STEEL, -2.35, 1.15, F.zb - 0.06, 0.3, 0.42, 0.12);
  // under the roof: notice board
  art(M.ATLAS, REG.notice, 0.3, 1.6, F.zbi + 0.005, 0.7, 0.35);

  // street strip
  plant(M, door.x - 0.68, F.zf + 0.34, 0.9);
  plant(M, door.x + 0.7, F.zf + 0.34, 0.9, M.WHITE);
  bench(M, 0.4, F.zf + 0.36, 1.2);
  bicycle(M, 1.85, F.zf + 0.36, M.NAVY);
  bin(M, 2.72, F.zf + 0.32, M.SKY);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
