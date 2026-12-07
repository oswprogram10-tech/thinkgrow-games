import { soft, tube, pull, outline, slot, engraving, screw, decal, allParts } from './_bundle-prp086-geometry.mjs';
import { materialsFor, M, PRINTS } from './_bundle-prp086-materials.mjs';

function print(key, x, y, z, w, h, facing = '+z') {
  const [u, v, a, b] = PRINTS[key];
  const part = decal(M.PRINT, x, y, z, w, h, facing);
  part.uvs = part.uvs.map((value, i) => i % 2 ? (v + value * b) / 256 : (u + value * a) / 512);
}

const FOOD = [
  [ // A tied grain bag with a small wheat ear.
    [[-.34, -.42], [-.40, -.30], [-.40, .29], [-.28, .42], [.28, .42], [.40, .29], [.40, -.30], [.34, -.42], [-.34, -.42]],
    [[-.33, .28], [.33, .28]], [[0, -.26], [0, .16]],
    [[0, -.10], [-.17, .04], [-.14, .10], [0, -.02]],
    [[0, -.02], [.17, .10], [.14, .16], [0, .06]],
  ],
  [ // A lidded snack tin and its biscuit stamp.
    [[-.35, -.39], [-.40, -.31], [-.40, .27], [-.32, .34], [.32, .34], [.40, .27], [.40, -.31], [.35, -.39], [-.35, -.39]],
    [[-.44, .28], [-.44, .40], [.44, .40], [.44, .28]],
    [[0, -.20], [-.14, -.14], [-.20, 0], [-.14, .14], [0, .20], [.14, .14], [.20, 0], [.14, -.14], [0, -.20]],
    [[-.04, -.06], [.04, .02]],
  ],
  [ // Two neatly nested bowls.
    [[-.43, .19], [-.32, -.10], [-.18, -.25], [0, -.30], [.18, -.25], [.32, -.10], [.43, .19], [-.43, .19]],
    [[-.36, -.12], [-.27, -.29], [-.13, -.39], [.13, -.39], [.27, -.29], [.36, -.12]],
    [[-.42, .19], [-.23, .27], [.23, .27], [.42, .19]],
  ],
  [ // A teacup with a round handle and two little steam strokes.
    [[-.34, .13], [-.30, -.24], [-.18, -.35], [.13, -.35], [.24, -.24], [.28, .13], [-.34, .13]],
    [[.28, .07], [.46, .07], [.49, -.09], [.40, -.20], [.25, -.20]],
    [[-.39, -.40], [.34, -.40]],
    [[-.18, .25], [-.23, .35], [-.16, .45]], [[.06, .25], [.02, .35], [.09, .45]],
  ],
];

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const { original, materials, textures } = await materialsFor(row);
  const sx = W / 1.1, sz = D / .648, n = original.doors;
  const back = -D / 2, front = .256 * sz, depth = front - back, zc = (front + back) / 2;
  const t = .045, side = t * sx, pitch = (H - t) / original.levels, bay = W / n;

  // Retain every original shelf, full-height divider, tan side/back panel and
  // ivory shelf edge. Segment the wood at the shelf bands to avoid coplanar faces.
  for (let r = 0; r <= original.levels; r++) {
    const y = t / 2 + r * pitch;
    soft(M.IVORY, 0, y, zc, W, t, depth, .006, { res: .58, uv: .50 });
    decal(M.SHADOW, 0, y - .018, back + .00005, W - .030, .0011, '-z');
  }
  for (let r = 0; r < original.levels; r++) {
    const low = t + r * pitch, high = (r + 1) * pitch, y = (low + high) / 2;
    for (const sign of [-1, 1]) {
      soft(M.WOOD, sign * (W / 2 - side / 2 - .0008), y, zc, side, high - low, depth, .006, { res: .6, uv: .95 });
      screw(M.METAL, M.SHADOW, sign * (W / 2 - .0002), low + .048, back + .068 * sz, sign > 0 ? '+x' : '-x', .0035);
    }
    soft(M.WOOD, 0, y, back + .0188, W - 2 * side, high - low, .036, .005, { res: .65, uv: .95 });
    for (const sign of [-1, 1]) {
      screw(M.METAL, M.SHADOW, sign * (W / 2 - .072), low + .044, back + .0002, '-z', .0037);
    }
  }
  for (let c = 1; c < n; c++) {
    soft(M.WOOD, -W / 2 + c * bay, H / 2, zc, side, H - .020, depth - .004, .005, { res: 1, uv: .95 });
  }
  // Small non-slip pads nest under the bottom shelf within its original bounds.
  for (const x of [-W / 2 + .075, W / 2 - .075]) for (const z of [back + .065, front - .065]) {
    soft(M.RUBBER, x, .004, z, .056, .008, .048, .003);
  }

  const doorZ = .268 * sz, doorT = .035 * sz, doorFront = doorZ + doorT / 2;
  const doorW = bay - .025 * sx, doorH = H - .025;
  for (let c = 0; c < n; c++) {
    const x = -W / 2 + (c + .5) * bay, left = x - doorW / 2, right = x + doorW / 2;
    soft(M.DOOR, x, H / 2, doorZ, doorW, doorH, doorT, .007, { seg: 2, res: .85, uv: .58 });
    // A shallow routed outline stays the same colour as this variant's door.
    outline(M.GROOVE, x, .947, doorFront + .00035, doorW - .046, 1.637, .018, .0025);
    outline(M.HIGHLIGHT, x, .946, doorFront + .00040, doorW - .049, 1.634, .017, .0006);

    // Tall doors use three discreet knuckle hinges, all on the original left edge.
    for (const y of [.265, .950, 1.635]) {
      soft(M.HANDLE, left + .009, y, doorFront + .0017, .017, .046, .005, .002);
      tube(M.METAL, left + .002, y, doorFront + .004, .004, .037, { seg: 6 });
      for (const offset of [-.008, .008]) {
        decal(M.HANDLE, left + .002, y + offset, doorFront + .0081, .006, .0012, '+z');
      }
      screw(M.METAL, M.SHADOW, left + .012, y, doorFront + .0044, '+z', .0027);
    }
    const hx = x + original.handleOffset, hh = original.handleHeight, hr = .0075 * sx;
    for (const y of [.95 - hh / 2, .95 + hh / 2]) {
      tube(M.HANDLE, hx, y, doorFront + .002, .010 * sx, .005, { axis: 'z', seg: 8 });
      screw(M.METAL, M.SHADOW, hx, y, doorFront + .005, '+z', .0024);
    }
    pull(M.HANDLE, hx, .950, doorFront + .002, D / 2, hh, hr);

    // Short, readable labels and a tiny numbered inventory badge on each leaf.
    print(['grain', 'snacks', 'dishes', 'tea'][c], x, 1.48, doorFront + .0006, Math.min(.155, doorW * .63), .053);
    engraving(M.ETCH, x, 1.345, doorFront + .0008, .085, FOOD[c]);
    print(`n${c + 1}`, left + .052, 1.100, doorFront + .0006, .031, .031);
    // Ventilation grooves are milled into the coloured door, rather than white inserts.
    for (let v = 0; v < 3; v++) {
      slot(M.GROOVE, x, .200 + v * .017, doorFront + .0008, Math.min(.130, doorW * .48), .0048);
    }
    if (c === n - 1) {
      tube(M.METAL, hx, .810, doorFront + .0024, .0075, .004, { axis: 'z', seg: 8 });
      decal(M.SHADOW, hx, .8094, doorFront + .0045, .0018, .006, '+z');
    }
    // Small protected corner rub marks, with no large pale or grey patches.
    decal(M.HIGHLIGHT, right - .027, .078, doorFront + .0005, .018, .0011, '+z');
  }

  const tagX = -W / 2 + bay / 2;
  print('title', tagX, 1.752, doorFront + .0007, Math.min(.230, doorW - .045), .058);
  print('close', tagX, .535, doorFront + .0007, Math.min(.185, doorW - .060), .047);

  // Quiet rear service detail: a plate and breathing slots near the top corner.
  print('inventory', 0, .128, back + .0003, .222, .055, '-z');
  for (const sign of [-1, 1]) for (let v = 0; v < 4; v++) {
    decal(M.SHADOW, sign * (W / 2 - .0002), 1.733 + v * .013, back + .116 * sz,
      .091 * sz, .0032, sign > 0 ? '+x' : '-x');
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures, bake: { strength: .22, far: .18 } };
}
