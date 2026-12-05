import { box, cylinder, decal, transform } from '../../kit.mjs';
import { C, labelTexture, atlas, windowFrame, doorFrame, plant, bench, dome, cylinderWall } from './_bundle-bld407.mjs';

export default async function make(row) {
  const M = { wall: 0, dome: 1, trim: 2, slate: 3, door: 4, doorInset: 5, glass: 6,
    recess: 7, cream: 8, wood: 9, stone: 10, brass: 11, dark: 12, curtain: 13,
    pot: 14, leaf: 15, leafLight: 16, flower: 17, pipe: 18, ac: 19, labels: 20,
    signEdge: 21, lamp: 22 };
  const materials = [
    { name: 'Warm sun-baked lime plaster', color: [.78, .66, .43, 1] },
    { name: 'Rounded ochre dome roof', color: [.90, .76, .53, 1] },
    { name: 'Ivory carved portal and window trim', color: C.trim },
    { name: 'Deep blue-grey porch cap', color: C.slate },
    { name: 'Saturated teal entry door', color: C.door },
    { name: 'Raised teal door panels', color: C.doorInset },
    { name: 'Clean pale-jade glass', color: C.glass },
    { name: 'Recess shadow', color: C.glassDeep },
    { name: 'Soft cream stone', color: C.cream },
    { name: 'Warm cedar', color: C.wood },
    { name: 'Sandstone threshold', color: C.stone },
    { name: 'Aged brass hardware', color: C.brass },
    { name: 'Dark metal details', color: C.dark },
    { name: 'Muted linen curtains', color: [.80, .68, .52, 1] },
    { name: 'Terracotta planter', color: C.pot },
    { name: 'Olive foliage', color: C.leaf },
    { name: 'Fresh leaves', color: C.leafLight },
    { name: 'Small warm flowers', color: C.flower },
    { name: 'Downpipe', color: C.pipe },
    { name: 'Outdoor air conditioner', color: C.ac },
    { name: 'Korean house sign and number', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Wood sign backing', color: C.wood },
    { name: 'Door lantern', color: [.96, .72, .31, 1] },
  ];
  const textures = [await labelTexture('돔집')];

  const radius = row.w / 2, cz = -0.4325, wallTop = 2.17;
  // A round, solid house and its broad low dome; the doorway wedge remains open to the projecting vestibule.
  cylinderWall(M.wall, 0, .11, cz, radius, wallTop - .11, { segments: 32, gapHalf: .37 });
  cylinder(M.trim, 0, .075, cz, radius, .15, { seg: 32, res: .2 });
  dome(M.dome, 0, wallTop, cz, radius, row.h - wallTop, 32, 8);

  // Deep front entry box with open side walls and a full-width flat cap, echoing the source's little portico.
  const { x: ex, z: ez } = row.entrance, wallBack = 1.38, face = ez;
  const sideX = .79, sideDepth = face - wallBack;
  for (const s of [-1, 1]) {
    box(M.wall, ex + s * sideX, 1.13, (wallBack + face) / 2, .20, 2.04, sideDepth);
    box(M.trim, ex + s * sideX, 1.16, face - .02, .12, 2.12, .12);
  }
  box(M.trim, ex, 2.19, (wallBack + face) / 2, 1.78, .14, sideDepth + .12);
  box(M.slate, ex, 2.27, (wallBack + face + .315) / 2, 1.82, .12, face + .315 - wallBack);
  box(M.trim, ex, 2.345, (wallBack + face + .315) / 2, 1.84, .035, face + .315 - wallBack);
  doorFrame(M, ex, ez, { width: .88, height: 1.88, bottom: .12 });

  // The original's small side window stays in the portal wall, with a deep reveal and glass behind its frame.
  windowFrame(M, ex + .57, 1.19, face - .015, .38, .72, '+z', { mullion: false });
  box(M.dark, ex + .67, 1.20, face + .055, .045, .05, .04);
  box(M.brass, ex + .82, 1.58, face + .065, .045, .15, .04);
  box(M.wood, ex, 2.46, face - .10, 1.36, .39, .10);
  atlas(M.labels, ex, 2.46, face - .044, 1.24, .31);

  // A compact step, a short rear service pipe and restrained household life stay within the source footprint.
  box(M.stone, ex, .075, ez + .1575, 1.14, .15, .315);
  box(M.trim, ex, .16, ez + .1575, 1.06, .035, .29);
  windowFrame(M, -1.12, 1.20, cz + radius * .87, .42, .62, '+z', { mullion: false });
  cylinder(M.pipe, 1.52, 1.15, cz - radius + .035, .035, 2.05, { seg: 8, res: .3 });
  box(M.pipe, 1.52, .24, cz - radius + .095, .035, .14, .12);
  box(M.ac, 1.63, 1.02, cz - .30, .25, .43, .52);
  box(M.dark, 1.63, 1.02, cz - .565, .19, .27, .02);
  for (let i = 0; i < 4; i++) box(M.trim, 1.63, .92 + i * .065, cz - .58, .16, .018, .015);
  plant(M, -1.30, 1.89, .85);
  plant(M, 1.30, 1.89, .82);
  bench(M, -.02, cz - radius + .32, .92);
  box(M.dark, ex + .30, .82, ez + .055, .03, .035, .025);
  cylinder(M.brass, ex + .30, .84, ez + .075, .025, .018, { axis: 'z', seg: 8, res: .2 });
  return { materials, textures, bake: { strength: .15 } };
}
