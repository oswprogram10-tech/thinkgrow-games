import { box, cylinder, roundedBox } from '../../kit.mjs';
import { C, labelTexture, atlas, windowFrame, doorFrame, entryDetails, plant, acUnit } from './_bundle-bld407.mjs';

export default async function make(row) {
  const M = { wall: 0, inner: 1, trim: 2, slate: 3, door: 4, doorInset: 5, glass: 6,
    recess: 7, cream: 8, stone: 9, brass: 10, dark: 11, curtain: 12, wood: 13,
    woodLight: 14, pot: 15, leaf: 16, leafLight: 17, flower: 18, pipe: 19, ac: 20,
    labels: 21, signEdge: 22, lamp: 23 };
  const materials = [
    { name: 'Saturated ochre courtyard plaster', color: [.81, .64, .40, 1] },
    { name: 'Pale warm inner reveal', color: [.88, .78, .59, 1] },
    { name: 'Ivory window and door trim', color: C.trim },
    { name: 'Original deep slate rooftop', color: C.slate },
    { name: 'Deep teal entrance door', color: C.door },
    { name: 'Raised door panels', color: C.doorInset },
    { name: 'Clean flat jade glass', color: C.glass },
    { name: 'Dark recessed window wells', color: C.glassDeep },
    { name: 'Cream parapet and sills', color: C.cream },
    { name: 'Sandstone threshold', color: C.stone },
    { name: 'Brass door fittings', color: C.brass },
    { name: 'Dark metal', color: C.dark },
    { name: 'Warm linen curtains', color: [.81, .68, .50, 1] },
    { name: 'Cedar sign and bench', color: C.wood },
    { name: 'Light cedar boards', color: C.woodLight },
    { name: 'Terracotta planters', color: C.pot },
    { name: 'Olive foliage', color: C.leaf },
    { name: 'Light green foliage', color: C.leafLight },
    { name: 'Flower color', color: C.flower },
    { name: 'Downpipe', color: C.pipe },
    { name: 'Outdoor AC', color: C.ac },
    { name: 'Korean house name and number', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Cedar nameboard backing', color: C.wood },
    { name: 'Warm door lamp', color: [.97, .73, .32, 1] },
  ];
  const textures = [await labelTexture('깊은창집')];
  const left = -row.w / 2, right = row.w / 2, back = -row.d / 2;
  const front = row.entrance.z, sideX = 2.10, wallBack = back + .09;
  const wallDepth = front - wallBack;
  const wallTop = 3.02;

  // Closed solid side and rear walls keep the original compact two-level window rhythm.
  box(M.stone, 0, .08, (back + front) / 2, row.w - .16, .16, front - back);
  // Rear wall panels leave genuine openings for two small recessed, glazed windows.
  for (const [y, h] of [[.355, .39], [2.015, 2.01]])
    box(M.wall, 0, y, wallBack, row.w - .20, h, .18);
  for (const x of [-1.82, 0, 1.82])
    box(M.wall, x, .78, wallBack, x === 0 ? 2.30 : .76, .46, .18);
  for (const s of [-1, 1]) box(M.wall, s * sideX, wallTop / 2 + .08, (wallBack + front) / 2,
    .18, wallTop - .16, wallDepth);

  // The front is solid around the entrance, with a genuine door opening and short jamb returns.
  const bodyHalf = 2.10, doorHalf = .52, faceZ = front - .06;
  for (const s of [-1, 1]) box(M.wall, s * (doorHalf + (bodyHalf - doorHalf) / 2), wallTop / 2 + .08,
    faceZ, bodyHalf - doorHalf, wallTop - .16, .12);
  box(M.wall, 0, 2.16, faceZ, 1.04, 1.88, .12);
  for (const s of [-1, 1]) box(M.wall, s * .49, 1.04, (front - .24 + front) / 2, .08, 1.84, .24);
  box(M.inner, 0, .17, (back + front) / 2, row.w - .40, .05, wallDepth - .28);

  // Flat slate roof, exact-size cream parapet and a deep-shadow eave line.
  box(M.slate, 0, 3.08, 0, row.w - .12, .12, row.d - .12);
  box(M.slate, 0, 3.145, 0, row.w - .34, .02, row.d - .34);
  for (const s of [-1, 1]) {
    box(M.trim, s * (right - .05), 3.20, 0, .10, .12, row.d);
    box(M.trim, 0, 3.20, s * (row.d / 2 - .05), row.w, .12, .10);
  }

  // Deliberately small, deep-set windows: the tall ochre walls stay broad and quiet like the source.
  for (const x of [-1.35, 1.35]) {
    windowFrame(M, x, .78, front + .015, .34, .46, '+z', { mullion: false });
    windowFrame(M, x, 2.38, front + .015, .38, .44, '+z', { mullion: false });
  }
  windowFrame(M, 0, 2.38, front + .015, .34, .42, '+z', { mullion: false });
  for (const z of [-1.25, .25]) {
    windowFrame(M, right - .17, .82, z, .28, .46, '+x', { mullion: false, sill: false });
    windowFrame(M, left + .17, 2.28, z, .30, .42, '-x', { mullion: false, sill: false });
  }
  for (const x of [-1.32, 1.32]) windowFrame(M, x, .78, back + .105, .34, .46, '-z', { mullion: false, sill: false });
  entryDetails(M, row, { width: 1.10, labelY: 0, maxZ: row.d / 2 });
  box(M.wood, 0, 2.32, front + .105, 1.34, .34, .07);
  atlas(M.labels, 0, 2.32, front + .145, 1.22, .27);

  // Tiny roof vents remain below the parapet line rather than becoming chimneys.
  roundedBox(M.slate, .98, 3.165, -.58, .42, .12, .48, .028, { seg: 1, res: .2 });
  for (const x of [.82, 1.10]) {
    cylinder(M.pipe, x, 3.19, -.55, .06, .11, { seg: 8, res: .2 });
    cylinder(M.trim, x, 3.245, -.55, .075, .02, { seg: 8, res: .2 });
  }

  // Side-mounted AC, downpipe, an entry bench, flower pots and a small wall mailbox.
  roundedBox(M.ac, 1.90, 1.50, -.22, .58, .42, .24, .035, { seg: 1, res: .2 });
  box(M.dark, 2.035, 1.50, -.22, .018, .29, .47);
  for (let i = -3; i <= 3; i++) box(M.pipe, 2.047, 1.50 + i * .04, -.22, .012, .014, .36);
  cylinder(M.pipe, 2.17, 1.48, -1.84, .035, 2.80, { seg: 8, res: .3 });
  box(M.pipe, 2.17, .18, -1.79, .035, .14, .13);
  plant(M, -1.73, 1.70, .82);
  plant(M, 1.72, 1.72, .76);
  for (const z of [1.57, 1.70]) box(M.dark, -1.47, .67, z, .05, .38, .05);
  for (let i = 0; i < 3; i++) box(M.woodLight, -1.47, .83, 1.635 + i * .06, .48, .055, .05);
  box(M.wood, 1.74, .88, 1.70, .34, .44, .18);
  box(M.trim, 1.74, 1.11, 1.70, .37, .04, .20);
  box(M.brass, 1.74, .90, 1.80, .14, .09, .02);

  return { materials, textures, bake: { strength: .15 } };
}
