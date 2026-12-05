import { box, cylinder, transform } from '../../kit.mjs';
import { C, labelTexture, atlas, windowFrame, doorFrame, entryDetails, plant, bench } from './_bundle-bld407.mjs';

export default async function make(row) {
  const M = { wall: 0, inner: 1, trim: 2, roof: 3, door: 4, doorInset: 5, glass: 6,
    recess: 7, cream: 8, stone: 9, brass: 10, dark: 11, wood: 12, woodLight: 13,
    curtain: 14, pot: 15, leaf: 16, leafLight: 17, flower: 18, pipe: 19, ac: 20,
    labels: 21, signEdge: 22, lamp: 23 };
  const materials = [
    { name: 'Warm ochre courtyard plaster', color: [.80, .63, .38, 1] },
    { name: 'Pale sandstone courtyard paving', color: [.72, .62, .45, 1] },
    { name: 'Cream arch moulding and coping', color: C.trim },
    { name: 'Original pale sandstone rooftop strips', color: [.91, .78, .54, 1] },
    { name: 'Rich blue-green doorway', color: [.018, .055, .05, 1] },
    { name: 'Raised deep door panels', color: [.03, .09, .08, 1] },
    { name: 'Clean flat turquoise glass', color: C.glass },
    { name: 'Deep window reveal shadow', color: C.glassDeep },
    { name: 'Ivory stone trim', color: C.cream },
    { name: 'Warm sandstone step', color: C.stone },
    { name: 'Aged brass details', color: C.brass },
    { name: 'Dark fittings', color: C.dark },
    { name: 'Cedar bench and lattice', color: C.wood },
    { name: 'Sunlit lattice timber', color: C.woodLight },
    { name: 'Warm curtains behind glass', color: [.82, .69, .50, 1] },
    { name: 'Terracotta pot', color: C.pot },
    { name: 'Olive leaves', color: C.leaf },
    { name: 'Fresh green leaves', color: C.leafLight },
    { name: 'Flower accents', color: C.flower },
    { name: 'Courtyard rain leader', color: C.pipe },
    { name: 'Small utility unit', color: C.ac },
    { name: 'Korean house sign and number', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Cedar sign backing', color: C.wood },
    { name: 'Warm entry lantern', color: [.96, .72, .31, 1] },
  ];
  const textures = [await labelTexture('오아시스집')];
  const wingX = 3.41, sideThickness = .18, yWall = 1.13, height = 2.18;
  const sideFront = 2.56, sideBack = -2.56, sideLength = sideFront - sideBack;
  const backZ = -2.56, backDepth = .18;

  // Open U-plan: full solid side wings and a full back wall, with no front facade or floor plate.
  // The source's sheltered courtyard paving is inset flush between the open side wings.
  box(M.inner, 0, .035, 0, row.w - .36, .07, row.d - .18);
  for (const s of [-1, 1]) {
    box(M.stone, s * wingX, .08, 0, sideThickness, .16, row.d - .18);
    box(M.wall, s * wingX, yWall, (sideFront + sideBack) / 2, sideThickness, height, sideLength);
    box(M.roof, s * wingX, 2.29, 0, sideThickness, .12, row.d);
    box(M.trim, s * wingX, 2.4075, 0, sideThickness, .045, row.d - .08);
  }
  box(M.stone, 0, .08, backZ, row.w - .14, .16, backDepth);
  box(M.wall, 0, yWall, backZ, row.w - .20, height, backDepth);
  box(M.roof, 0, 2.29, backZ, row.w - .06, .12, backDepth);
  box(M.trim, 0, 2.4075, backZ, row.w - .04, .045, backDepth);

  // The source's two arched inner wall openings retain their distinct pale surrounds and green glazing.
  for (const x of [-1.48, 1.48]) {
    windowFrame(M, x, 1.42, backZ + .105, .62, .76, '+z', { mullion: false });
    const archRadius = .36;
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * i / 6;
      const px = x + Math.cos(a) * archRadius, py = 1.84 + Math.sin(a) * archRadius;
      const segment = box(M.trim, px, py, backZ + .21, .16, .07, .075);
      transform(segment, { rotZ: (90 - i * 30), about: [px, py, backZ + .21] });
    }
    box(M.wood, x, .97, backZ + .22, .53, .055, .07);
    for (let i = 0; i < 3; i++) box(i === 1 ? M.leafLight : M.leaf, x - .17 + i * .17, 1.03, backZ + .22, .09, .11, .08);
  }

  // The original inner door remains on the back wall, with its own full frame and stepped sill.
  doorFrame(M, 0, backZ + .105, { width: .86, height: 1.88, bottom: .12 });
  box(M.stone, 0, .07, backZ + .36, 1.06, .14, .43);
  box(M.trim, 0, .15, backZ + .36, .98, .035, .39);
  box(M.wood, 0, 2.20, backZ + .24, 1.35, .30, .07);
  atlas(M.labels, 0, 2.20, backZ + .281, 1.24, .23);

  // The catalog entry sits at the open courtyard mouth: a short, open-sided passage leads to a real dark door.
  const { x: ex, z: ez } = row.entrance, passageRear = .62, passageHeight = 1.96;
  for (const s of [-1, 1]) {
    box(M.door, ex + s * .48, passageHeight / 2 + .10, (ez + passageRear) / 2,
      .12, passageHeight, ez - passageRear);
    box(M.trim, ex + s * .48, passageHeight / 2 + .10, ez - .07, .14, passageHeight + .08, .10);
  }
  box(M.door, ex, passageHeight + .15, (ez + passageRear) / 2, 1.10, .13, ez - passageRear);
  doorFrame(M, ex, ez, { width: .84, height: 1.84, bottom: .12 });
  box(M.stone, ex, .075, ez - .01, 1.06, .15, .18);
  box(M.trim, ex, .16, ez - .01, .98, .035, .15);
  box(M.dark, ex, .18, ez - .01, .76, .012, .10);
  box(M.wood, ex, 2.20, ez - .12, 1.22, .30, .10);
  atlas(M.labels, ex, 2.20, ez - .064, 1.12, .23);
  box(M.dark, ex + .66, 1.72, ez - .06, .17, .22, .12);
  box(M.lamp, ex + .66, 1.72, ez + .015, .10, .14, .04);

  // Courtyard life: low bench, planters, wall-mounted AC and a drainpipe on the outer rear corner.
  bench(M, -.12, .48, 1.08);
  for (const x of [-2.55, 2.55]) plant(M, x, 1.22, .92);
  for (const x of [-2.42, 2.40]) {
    box(M.dark, x, .63, .10, .34, .43, .18);
    box(M.trim, x, .86, .10, .37, .04, .20);
    box(M.brass, x, .66, .20, .15, .10, .02);
  }
  box(M.ac, -3.27, 1.34, -1.00, .18, .44, .68);
  box(M.dark, -3.17, 1.34, -1.00, .022, .29, .48);
  for (let i = -3; i <= 3; i++) box(M.trim, -3.15, 1.34 + i * .04, -1.00, .015, .014, .38);
  cylinder(M.pipe, -3.34, 1.16, -2.35, .03, 2.12, { seg: 8, res: .25 });
  box(M.pipe, -3.32, .16, -2.26, .08, .035, .24);
  box(M.trim, -3.33, .38, -2.08, .12, .045, .09);

  // A short straight canopy/lattice at the courtyard mouth recalls the source's narrow roof strips.
  for (const x of [-2.45, -1.65, -.85, .85, 1.65, 2.45]) {
    box(M.wood, x, 2.30, 1.82, .065, .10, 1.48);
  }
  box(M.woodLight, -1.65, 2.26, 2.50, 1.62, .07, .07);
  box(M.woodLight, 1.65, 2.26, 2.50, 1.62, .07, .07);
  plant(M, -2.95, 2.16, .74);
  plant(M, 2.95, 2.14, .70);

  return { materials, textures, bake: { strength: .15 } };
}
