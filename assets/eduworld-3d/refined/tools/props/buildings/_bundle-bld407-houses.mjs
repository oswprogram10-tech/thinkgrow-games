import { box, roundedBox, cylinder, transform, allParts } from '../../kit.mjs';
import { palette, local, sign, numberPlate, lamp, window, deepWindow, door, flatRoof,
  plant, bench, ac, drain, bins, mailbox, vent, dome, exact } from './_bundle-bld407.mjs';

// Dimensions below were measured from every original primitive, including each roof and canopy.
// Catalog depth includes the porch, pergola or courtyard: it is never used as the main roof depth.
export async function makeDome(row) {
  const kind = 0, { materials, textures, M } = await palette(kind), cz = -.4325;
  cylinder(M.wall, 0, .90, cz, 1.80, 1.80, { seg: 32, res: 10 });
  dome(M.sandRoof, 0, 1.80, cz, 1.95, 1.30, 32, 8);

  // The compact cream vestibule retains its original height, width and own parapet.
  box(M.stone, 0, .10, 1.2675, 1.70, .16, 1.50);
  box(M.portal, 0, .98, 1.2675, 1.55, 1.60, 1.35);
  flatRoof(M, 0, 1.78, 1.2675, 1.95, 1.75, true);
  for (const z of [.903, 1.632]) {
    window(M, .775, 1.145, z, .40, .83, '+x', true);
    window(M, -.775, 1.145, z, .40, .83, '-x', true);
  }
  // The small rear-facing portal panes remain distinct from the circular house wall.
  for (const x of [-.3875, .3875]) window(M, x, 1.22, .5925, .4245, .78, '-z');
  door(M, row.entrance.x, row.entrance.z, { facade: 1.9425, w: .465, h: 1.20, bottom: .18, stepShift: .015 });
  sign(M, kind, 0, 1.64, 1.9425, 1.26, .22);
  numberPlate(M, kind, -.55, 1.37, 1.9425);
  lamp(M, .52, 1.36, 1.9425);
  mailbox(M, -.53, .74, 1.9425);

  // Utilities are fixed to the round wall along its local tangent, not hung in empty space.
  const r = 1.80;
  ac(M, 0, 1.03, cz - r, '-z', .12);
  drain(M, -.36, cz - Math.sqrt(r * r - .36 * .36), 1.76, '-z');
  vent(M, .63, 1.91, 1.16);
  // Low rear service bins fit inside the dome's footprint, with their backs following the curve.
  bins(M, -.37, cz - Math.sqrt(r * r - .37 * .37), '-z', 0, .12);
  plant(M, -1.17, 1.74, .80);
  plant(M, 1.17, 1.74, .73);
  // A small shaded seat is beside the entry, clear of its two original stone treads.
  bench(M, -1.20, 1.37, .60);
  exact(row);
  return { materials, textures, bake: { strength: .15 } };
}

export async function makeLattice(row) {
  const kind = 1, { materials, textures, M } = await palette(kind), cz = -.77;
  const front = .83, back = -2.37;
  box(M.stone, 0, .10, cz, 4.25, .16, 3.35);
  box(M.wall, 0, 1.18, cz, 4.10, 2.0, 3.20);
  flatRoof(M, 0, 2.18, cz, 4.50, 3.60);

  // Eight 75 mm rafters and four 100 mm posts retain the full 1.78 m front shade structure.
  for (const x of [-2.05, 2.05]) for (const z of [.93, 2.53])
    box(M.post, x, 1.05, z, .10, 2.10, .10);
  for (let i = 0; i < 8; i++) box(M.wood, -2.05 + i * 4.10 / 7, 2.15, 1.73, .075, .10, 1.78);
  for (const z of [.93, 2.53]) box(M.wood, 0, 2.075, z, 4.20, .05, .10);
  // Fine open cross ties reinforce the shade without changing its original depth or silhouette.
  for (const z of [1.27, 1.81, 2.25]) box(M.bench, 0, 2.211, z, 4.16, .022, .028);
  for (const x of [-2.05, 2.05]) {
    for (const z of [.93, 2.53]) box(M.brass, x, .12, z, .108, .055, .108);
  }

  for (const x of [-1.148, 1.148]) window(M, x, 1.185, front, .77, .91, '+z', true);
  for (const z of [-1.634, .094]) {
    window(M, 2.05, 1.145, z, .73, .83, '+x', true);
    window(M, -2.05, 1.145, z, .73, .83, '-x', true);
  }
  for (const x of [-1.025, 1.025]) window(M, x, 1.22, back, .73, .78, '-z', true);
  door(M, row.entrance.x, row.entrance.z, { facade: front });
  sign(M, kind, 0, 1.88, front, 1.80, .27);
  numberPlate(M, kind, -.65, 1.57, front);
  lamp(M, .61, 1.58, front);
  mailbox(M, -.65, 1.12, front);

  ac(M, 0, 1.48, back, '-z');
  for (const x of [-1.92, 1.92]) drain(M, x, back, 2.18);
  vent(M, .94, 2.31, -1.10);
  vent(M, 1.27, 2.31, -1.10);
  bins(M, 1.24, back, '-z');
  bench(M, 1.17, 1.56, 1.02);
  plant(M, -1.67, 1.61, .93);
  plant(M, 1.70, 2.13, .72);
  // Short doormat, without an added plaza or base slab.
  box(M.post, 0, .012, 1.44, .67, .024, .24);
  exact(row);
  return { materials, textures, bake: { strength: .15 } };
}

export async function makeDeep(row) {
  const kind = 2, { materials, textures, M } = await palette(kind), cz = -.095;
  const front = 1.505, back = -1.695;
  box(M.stone, 0, .10, cz, 4.25, .16, 3.35);
  box(M.wall, 0, 1.58, cz, 4.10, 2.80, 3.20);
  flatRoof(M, 0, 2.98, cz, 4.50, 3.60);

  // Exactly the original 14 tiny apertures: two rows on the front/sides and two rear windows.
  for (const y of [.975, 2.375]) {
    for (const x of [-1.148, 1.148]) deepWindow(M, x, y, front);
    for (const z of [-.959, .769]) {
      deepWindow(M, 2.05, y, z, '+x');
      deepWindow(M, -2.05, y, z, '-x');
    }
  }
  for (const x of [-1.025, 1.025]) deepWindow(M, x, 1.075, back, '-z');
  door(M, row.entrance.x, row.entrance.z, { facade: front });
  sign(M, kind, 0, 1.93, front, 1.86, .26);
  numberPlate(M, kind, -.63, 1.57, front);
  lamp(M, .61, 1.58, front);
  mailbox(M, -.63, 1.15, front);
  // A slender wall-mounted shade hood does not alter the original roof or broad plaster walls.
  box(M.wood, 0, 1.755, front + .12, .99, .055, .28);
  for (const x of [-.38, .38]) box(M.brass, x, 1.69, front + .075, .03, .09, .15);

  ac(M, 0, 1.93, back, '-z');
  for (const x of [-1.91, 1.91]) drain(M, x, back, 2.97);
  vent(M, .97, 3.11, -.63);
  box(M.slate, .58, 3.14, -.72, .35, .06, .38);
  bins(M, 1.23, back, '-z');
  bench(M, -1.19, 1.74, .86);
  plant(M, -1.78, 1.73, .78);
  plant(M, 1.76, 1.73, .87);
  exact(row);
  return { materials, textures, bake: { strength: .15 } };
}

function courtyardRoofs(M) {
  // Three broad flat roofs, retaining both full-width side wings and the narrow rear bar.
  // Their top slabs meet at joints instead of sharing coplanar overlapping faces.
  box(M.sandRoof, 0, 2.215, -1.70, 6.90, .13, 1.80);
  for (const x of [-2.55, 2.55]) box(M.sandRoof, x, 2.215, .90, 1.80, .13, 3.40);
  for (const x of [-3.45, 3.45]) box(M.parapet, x, 2.29, 0, .10, .28, 5.20);
  box(M.parapet, 0, 2.29, -2.60, 7.0, .28, .10);
  // Inner wing parapets retain their original 10 cm thickness and four short roof returns.
  for (const x of [-1.65, 1.65]) box(M.parapet, x, 2.29, .70, .10, .28, 3.80);
  for (const x of [-2.55, 2.55]) {
    box(M.parapet, x, 2.29, 2.60, 1.80, .28, .10);
    box(M.parapet, x, 2.29, -1.20, 1.70, .28, .10);
  }
  // Original cross coping over the back bar; disjoint segments avoid double faces at its intersections.
  for (const [x, w] of [[-2.55, 1.70], [0, 3.20], [2.55, 1.70]]) box(M.parapet, x, 2.29, -.80, w, .28, .10);
}

function archBand(M, x, z) {
  // The four source arches have a 12 cm depth and a low elliptical crown at y = 1.85.
  const spring = 1.48, rx = .49, rise = .37, band = .06, segments = 12;
  const P = [], N = [], U = [], I = [];
  const point = (a, inner) => [z + Math.cos(a) * (rx - (inner ? band : 0)), spring + Math.sin(a) * (rise - (inner ? band : 0))];
  const face = (corners, n) => {
    const k = P.length / 3; P.push(...corners.flat()); N.push(...corners.flatMap(() => n)); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (let i = 0; i < segments; i++) {
    const a = i / segments * Math.PI, b = (i + 1) / segments * Math.PI;
    const [za, ya] = point(a, false), [zb, yb] = point(b, false), [ia, ja] = point(a, true), [ib, jb] = point(b, true);
    for (const s of [-1, 1]) {
      const pts = [[x + s * .06, ya, za], [x + s * .06, yb, zb], [x + s * .06, jb, ib], [x + s * .06, ja, ia]];
      face(s > 0 ? pts.reverse() : pts, [s, 0, 0]);
    }
    const nz = Math.cos((a + b) / 2), ny = Math.sin((a + b) / 2);
    face([[x - .06, ya, za], [x + .06, ya, za], [x + .06, yb, zb], [x - .06, yb, zb]], [0, ny, nz]);
    face([[x + .06, ja, ia], [x - .06, ja, ia], [x - .06, jb, ib], [x + .06, jb, ib]], [0, -ny, -nz]);
  }
  for (const s of [-1, 1]) {
    const za = z + s * rx, zi = z + s * (rx - band);
    const pts = [[x - .06, spring, za], [x + .06, spring, za], [x + .06, spring, zi], [x - .06, spring, zi]];
    face(s > 0 ? pts.reverse() : pts, [0, -1, 0]);
  }
  allParts().push({ material: M.trim, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x - .06, spring, z - rx], max: [x + .06, spring + rise, z + rx] } });
  box(M.brass, x, .975, z, .12, 1.65, .12);
  box(M.trim, x, .18, z, .16, .06, .16);
  // Small wall ties keep the decorative arch attached to the original solid wing.
  const sx = Math.sign(x);
  for (const yy of [.33, 1.45]) box(M.trim, x + sx * .06, yy, z, .18, .035, .085);
}

export async function makeOasis(row) {
  const kind = 3, { materials, textures, M } = await palette(kind);
  // Original inset courtyard floor, original solid rear bar and both full-size roofed wings.
  box(M.sandRoof, 0, .035, 0, 6.50, .07, 4.80);
  box(M.stone, 0, .08, -1.70, 6.65, .16, 1.55);
  box(M.wall, 0, 1.15, -1.70, 6.50, 2.0, 1.40);
  for (const x of [-2.55, 2.55]) {
    box(M.stone, x, .08, .70, 1.55, .16, 3.55);
    box(M.wall, x, 1.15, .70, 1.40, 2.0, 3.40);
  }
  courtyardRoofs(M);
  for (const x of [-1.45, 1.45]) window(M, x, 1.105, -1.0, .63, .81, '+z', true);
  for (const z of [-.5, .5]) {
    window(M, -1.85, 1.105, z, .61, .81, '+x', true);
    window(M, 1.85, 1.105, z, .61, .81, '-x', true);
  }
  for (const x of [-3.25, 3.25]) deepWindow(M, x, 1.545, 0, x < 0 ? '-x' : '+x');
  for (const x of [-1.71, 1.71]) for (const z of [-.55, .70]) archBand(M, x, z);

  // The original rear door remains a real door. The catalog entrance is a slim courtyard gate.
  door(M, 0, -.875, { facade: -1.0, bottom: .15 });
  sign(M, kind, 0, 1.89, -1.0, 1.85, .27);
  lamp(M, .64, 1.55, -1.0);
  const { x: ex, z: ez } = row.entrance;
  for (const s of [-1, 1]) {
    box(M.post, ex + s * .43, .81, ez, .09, 1.62, .09);
    box(M.brass, ex + s * .43, 1.64, ez, .11, .04, .11);
  }
  // A small, partly openwork dark leaf keeps the entire U-shaped courtyard visible from the front.
  box(M.door, ex, .59, ez - .025, .74, .96, .05);
  for (const xx of [-.35, 0, .35]) box(M.door, ex + xx, 1.10, ez - .025, .035, .97, .05);
  box(M.door, ex, 1.57, ez - .025, .74, .04, .05);
  for (const xx of [-.23, -.115, .115, .23]) box(M.brass, ex + xx, 1.31, ez - .025, .014, .48, .018);
  box(M.brass, ex + .28, .88, ez + .018, .028, .12, .035);
  box(M.stone, ex, .04, ez + .04, .98, .08, .20);
  sign(M, kind, -2.55, 1.77, 2.40, 1.28, .25);
  numberPlate(M, kind, -2.55, 1.44, 2.40);
  lamp(M, -1.99, 1.43, 2.40);
  mailbox(M, 2.55, 1.20, 2.40);

  ac(M, 1.93, 1.33, -2.40);
  for (const x of [-3.12, 3.12]) drain(M, x, -2.40, 2.15);
  bins(M, -2.74, -2.40);
  vent(M, 2.45, 2.28, -.23);
  bench(M, -.94, 1.73, .85, '+z', .07);
  plant(M, -1.43, 2.06, .94, .07);
  plant(M, 1.43, 2.06, .84, .07);
  plant(M, .84, -.47, .70, .07);
  exact(row);
  return { materials, textures, bake: { strength: .15 } };
}
