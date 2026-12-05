import { box, cylinder, roundedBox } from '../../kit.mjs';
import { C, labelTexture, atlas, windowFrame, doorFrame, entryDetails, plant, acUnit, drainpipe, bench } from './_bundle-bld407.mjs';

export default async function make(row) {
  const M = { wall: 0, inner: 1, trim: 2, slate: 3, wood: 4, woodLight: 5, door: 6,
    doorInset: 7, glass: 8, recess: 9, cream: 10, stone: 11, brass: 12, dark: 13,
    curtain: 14, pot: 15, leaf: 16, leafLight: 17, flower: 18, pipe: 19, ac: 20,
    labels: 21, signEdge: 22, lamp: 23 };
  const materials = [
    { name: 'Warm sand plaster, flat and sunlit', color: [.79, .70, .52, 1] },
    { name: 'Light sheltered interior plaster', color: [.86, .77, .60, 1] },
    { name: 'Cream parapet, frames and lintels', color: C.trim },
    { name: 'Original deep slate roof', color: C.slate },
    { name: 'Honey-brown pergola beams', color: C.wood },
    { name: 'Sunlit cedar slats', color: C.woodLight },
    { name: 'Deep saturated jade door', color: C.door },
    { name: 'Raised door panels', color: C.doorInset },
    { name: 'Clean flat blue-green window glass', color: C.glass },
    { name: 'Window reveal shadow', color: C.glassDeep },
    { name: 'Warm pale stone', color: C.cream },
    { name: 'Doorstep sandstone', color: C.stone },
    { name: 'Aged brass', color: C.brass },
    { name: 'Dark fittings', color: C.dark },
    { name: 'Linen behind glass', color: [.82, .73, .58, 1] },
    { name: 'Terracotta pots', color: C.pot },
    { name: 'Olive leaves', color: C.leaf },
    { name: 'New foliage', color: C.leafLight },
    { name: 'Flower accents', color: C.flower },
    { name: 'Muted service pipe', color: C.pipe },
    { name: 'Cream wall AC', color: C.ac },
    { name: 'Korean house name and number', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Cedar sign backing', color: C.wood },
    { name: 'Warm entry light', color: [.97, .74, .34, 1] },
  ];
  const textures = [await labelTexture('그늘집')];
  const left = -row.w / 2, right = row.w / 2, back = -row.d / 2, frontWall = 1.27;
  const doorX = row.entrance.x, doorZ = row.entrance.z, wallCenterZ = (back + frontWall) / 2;
  const wallDepth = frontWall - back;

  // Closed, one-storey house with a shallow flat slate roof and a thin cream parapet.
  box(M.stone, 0, .08, wallCenterZ, row.w - .14, .16, wallDepth);
  box(M.wall, 0, 1.105, back + .10, row.w - .20, 1.85, .20);
  for (const s of [-1, 1]) box(M.wall, s * (row.w / 2 - .10), 1.105, wallCenterZ, .20, 1.85, wallDepth);
  // Front wall panels flank a real recessed doorway; the short returns join it to the facade.
  const jambHalf = .52, facadeW = row.w - .20;
  box(M.wall, -(jambHalf + (facadeW / 2 - jambHalf) / 2), 1.105, frontWall - .04,
    facadeW / 2 - jambHalf, 1.85, .12);
  box(M.wall, jambHalf + (facadeW / 2 - jambHalf) / 2, 1.105, frontWall - .04,
    facadeW / 2 - jambHalf, 1.85, .12);
  box(M.wall, 0, 2.06, frontWall - .04, 1.04, .22, .12);
  for (const s of [-1, 1]) box(M.wall, doorX + s * .49, 1.06, (doorZ + frontWall) / 2, .08, 1.86, frontWall - doorZ);
  box(M.inner, 0, .13, wallCenterZ, row.w - .38, .045, wallDepth - .26);

  // The slate slab and narrow coping preserve the original flat-roof silhouette.
  box(M.slate, 0, 2.16, wallCenterZ, row.w - .06, .16, wallDepth);
  for (const s of [-1, 1]) {
    box(M.trim, s * (right - .05), 2.37, wallCenterZ, .10, .18, wallDepth - .10);
    box(M.trim, 0, 2.37, s > 0 ? frontWall - .05 : back + .05, row.w, .18, .10);
  }
  box(M.trim, 0, 2.37, frontWall - .05, row.w, .18, .10);
  box(M.slate, 0, 2.28, wallCenterZ, row.w - .30, .035, wallDepth - .30);

  // Full-depth slatted pergola, with its original warm timber posts and open lattice.
  for (let i = 0; i < 7; i++) {
    const x = -2.10 + i * .70;
    box(M.wood, x, 2.235, 0, .075, .15, row.d);
  }
  for (const z of [-2.27, -1.35, -.43, .49, 1.39, 2.27])
    box(M.woodLight, 0, 2.205, z, 4.38, .075, .07);
  for (const x of [-2.255, 2.255]) for (const z of [-2.565, 2.565]) {
    box(M.wood, x, .98, z, .09, 1.96, .11);
    box(M.woodLight, x, 1.98, z > 0 ? z - .02 : z + .02, .09, .07, .11);
  }

  // Broad front windows, narrow side windows, and an opaque clean pane behind each frame.
  for (const x of [-1.32, 1.32]) windowFrame(M, x, 1.17, frontWall + .015, .60, .82, '+z');
  for (const z of [-1.72, -.22]) windowFrame(M, right - .17, 1.13, z, .55, .74, '+x', { mullion: false });
  for (const z of [-1.55, -.10]) windowFrame(M, left + .17, 1.13, z, .52, .72, '-x', { mullion: false });

  // The catalog point is inside the porch; the door is reached through a short, open-sided passage.
  entryDetails(M, row, { width: 1.08, labelY: 0, maxZ: row.d / 2 });
  box(M.wood, -1.88, 1.80, frontWall + .105, .44, .29, .07);
  atlas(M.labels, -1.88, 1.80, frontWall + .145, .38, .22);

  // A restrained roof hatch and two short vents sit below the parapet, not above the house's catalog height.
  roundedBox(M.slate, .90, 2.335, -.94, .56, .12, .52, .035, { seg: 1, res: .2 });
  for (const x of [.45, .72]) {
    cylinder(M.pipe, x, 2.365, -.75, .075, .17, { seg: 8, res: .2 });
    cylinder(M.trim, x, 2.447, -.75, .09, .025, { seg: 8, res: .2 });
  }

  acUnit(M, 1.99, 1.20, -.18, '+x');
  drainpipe(M, 2.19, -2.43, 2.05);
  for (const z of [1.88, -1.75]) plant(M, z > 0 ? -1.82 : 1.82, z, .78);
  bench(M, 1.54, 1.95, .86);
  box(M.dark, 1.80, .26, 1.52, .28, .50, .22);
  box(M.trim, 1.80, .52, 1.52, .31, .045, .24);
  box(M.brass, 1.80, .29, 1.64, .13, .10, .02);

  return { materials, textures, bake: { strength: .15 } };
}
