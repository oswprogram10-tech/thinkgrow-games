// 해양 생물 배양 연구동 (marine culture lab): the long low walled yard with a flat-roofed back strip. The culture
// raceway with its plank bridge stays at the left by the door; round culture tanks, drums, a water tank on a stand
// and a rack of aquariums under the roof fill the long yard. The signboard hangs on the beam under the roof edge.
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, frontDoor, fence, signboard, plant, bin, bench, bicycle, acUnit, art, REG, B, C, R } from './_bundle-bld005.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const o = {
    w: row.w, d: row.d, h: row.h, wall: 2.02, roof: 'flat', slab: 0.16, roofW: row.w, beamH: 0.24,
    WALL: M.tex('Sky render', 0, [150, 198, 222]), BASE: M.tex('Sand brick base', 4, [228, 196, 150]),
    TRIM: M.IVORY, ROOF: M.tex('Teal roof paint', 3, [112, 170, 172]), DOOR: M.TEAL, CANOPY: M.TEAL, RAIL: M.TEAL,
    winY: 1.41, winX: [-2.3, 0.04, 2.34], winRegion: REG.winSea, plate: REG.plate288,
    doorX: row.entrance?.x ?? -3.36, doorH: 1.68,
  };
  const F = shell(M, o);
  const door = frontDoor(M, F, o);
  fence(M, F, o, door.right, F.xi);

  // culture raceway: base, rim walls, water, plank bridge with an aerator, a few fish at the surface
  const tx = -3.68, tz = 0.04, tw = 2.91, td = 2.29;
  B(M.STEP, tx, 0.17, tz, tw, 0.1, td, { uv: 0.5 });
  for (const s of [-1, 1]) {
    B(M.WHITE, tx + s * (tw / 2 - 0.1), 0.48, tz, 0.2, 0.56, td);
    B(M.WHITE, tx, 0.48, tz + s * (td / 2 - 0.1), tw - 0.4, 0.56, 0.2);
  }
  B(M.TEAL, tx, 0.75, tz + td / 2 - 0.005, tw, 0.04, 0.02);
  B(M.WATER, tx, 0.6, tz, tw - 0.4, 0.04, td - 0.4);
  B(M.OAK, tx, 0.86, tz, tw - 0.1, 0.06, 0.3);
  for (const s of [-1, 1]) B(M.STEEL, tx + s * 0.9, 0.8, tz, 0.08, 0.06, 0.3);
  B(M.NAVY, tx + 0.3, 1.0, tz, 0.4, 0.22, 0.26);
  C(M.SKY, tx + 0.3, 0.72, tz, 0.16, 0.24, { axis: 'z', seg: 10 });
  for (const [x, z, m] of [[-4.3, 0.6, M.PEACH], [-3.1, -0.5, M.BUTTER], [-3.0, 0.7, M.PEACH], [-4.1, -0.45, M.CLAY]]) B(m, x, 0.625, z, 0.18, 0.012, 0.07);

  // round culture tanks with water and an air line
  for (const [x, z, r] of [[-0.95, 0.7, 0.58], [0.5, 0.8, 0.5], [1.75, 0.65, 0.45]]) {
    C(M.SKY, x, 0.12 + 0.44, z, r, 0.88, { seg: 16 });
    C(M.WHITE, x, 1.02, z, r + 0.03, 0.05, { seg: 16, caps: false });
    C(M.WATER, x, 0.95, z, r - 0.03, 0.02, { seg: 16 });
    C(M.STEEL, x, 1.25, z - r + 0.1, 0.02, 0.5, { seg: 5 });
  }
  B(M.STEEL, 0.4, 1.5, 0.2, 3.0, 0.03, 0.03); // air manifold over the tanks
  R(M.NAVY, 2.55, 0.35, 0.25, 0.5, 0.45, 0.4, 0.03); // air pump
  B(M.MINT, 2.55, 0.45, 0.455, 0.2, 0.1, 0.01);
  // blue drums and a water tank on a stand at the right
  for (const [x, z] of [[3.35, 1.4], [3.9, 1.5]]) { C(M.NAVY, x, 0.12 + 0.42, z, 0.27, 0.84, { seg: 12 }); C(M.WHITE, x, 0.98, z, 0.2, 0.04, { seg: 12 }); }
  const wx = 4.4, wz = 0.15;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(M.STEEL, wx + sx * 0.3, 0.7, wz + sz * 0.3, 0.05, 1.16, 0.05);
  B(M.STEEL, wx, 1.3, wz, 0.72, 0.06, 0.72);
  C(M.SKY, wx, 1.62, wz, 0.33, 0.56, { seg: 14, bevel: 0.06 });
  C(M.WHITE, wx, 1.92, wz, 0.12, 0.05, { seg: 10 });

  // aquarium rack under the roof against the back wall
  const az = F.zbi + 0.3;
  for (const x of [0.9, 2.5, 4.1]) {
    for (const sx of [-0.68, 0.68]) B(M.CHAR, x + sx, 0.75, az, 0.05, 1.26, 0.44);
    for (const y of [0.35, 0.95]) {
      B(M.STEEL, x, y, az, 1.42, 0.05, 0.46);
      B(M.CHAR, x, y + 0.26, az, 1.2, 0.48, 0.4);
      art(M.ATLAS, REG.winSea, x, y + 0.26, az + 0.202, 1.12, 0.42);
    }
  }
  art(M.ATLAS, REG.fishPoster, -0.95, 1.3, F.zbi + 0.005, 0.8, 0.4);
  art(M.ATLAS, REG.notice, -1.95, 1.3, F.zbi + 0.005, 0.7, 0.35);
  // hose reel on the right wall
  C(M.CLAY, F.xi - 0.08, 0.95, 1.4, 0.2, 0.12, { axis: 'x', seg: 12 });
  C(M.TEAL, F.xi - 0.08, 0.95, 1.4, 0.15, 0.14, { axis: 'x', seg: 10 });

  // signboard on the beam under the roof edge; back wall services; roof vents (flat: within the height)
  signboard(M, REG.sign288, 0.8, 1.62, F.zr + 0.06, 3.9, 0.49, M.SKY, M.NAVY, false);
  for (const dx of [-1.3, 1.3]) { B(M.CHAR, 0.8 + dx, 1.95, F.zr + 0.12, 0.03, 0.03, 0.2); B(M.BUTTER, 0.8 + dx, 1.92, F.zr + 0.22, 0.12, 0.05, 0.08); }
  acUnit(M, 3.9, 0.9, F.zb, -1);
  acUnit(M, -4.0, 0.9, F.zb, -1);
  B(M.STEEL, -1.2, 1.1, F.zb - 0.06, 0.3, 0.42, 0.12);
  for (const x of [-3.5, 3.5]) B(M.STEEL, x, 2.17, -1.6, 0.4, 0.02, 0.4);

  // street strip
  plant(M, door.x - 0.68, F.zf + 0.34, 0.9);
  plant(M, door.x + 0.7, F.zf + 0.34, 0.9, M.WHITE);
  bench(M, -0.6, F.zf + 0.36, 1.4);
  plant(M, 0.6, F.zf + 0.34, 0.8, M.SKY);
  bicycle(M, 2.2, F.zf + 0.36, M.TEAL);
  plant(M, 3.4, F.zf + 0.34, 1);
  bin(M, 4.2, F.zf + 0.32, M.TEAL);
  bin(M, 4.7, F.zf + 0.32, M.BUTTER);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
