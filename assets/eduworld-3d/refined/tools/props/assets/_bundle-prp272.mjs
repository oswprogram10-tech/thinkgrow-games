// Four park-bench forms, retaining the original timber/iron/concrete placement and +z front.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, concreteTexture, metalTexture, labelTexture } from '../../style.mjs';

const M = { wood: 0, darkWood: 1, lightWood: 2, concrete: 3, iron: 4, steel: 5, brass: 6, sign: 7, green: 8, red: 9, soil: 10 };
const rgb = c => [...c.map(v => v / 255), 1];

function b(mat, x, y, z, w, h, d, r = .012, res = .48) {
  // Coarse face grids keep the shared kit's per-vertex AO lightweight; the chamfer stays visible.
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: Math.max(1.0, res), uv: .55 });
}
function c(mat, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, bevel: Math.min(.003, length * .15), res: .8 });
}
function link(mat, a, end, radius = .012) {
  const v = end.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const part = c(mat, 0, 0, 0, radius, length, 'y', 8);
  return transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + end[i]) / 2),
  });
}
function screwTop(x, y, z, mat = M.steel, r = .009) {
  decal(mat, x, y + .0005, z, r * 2.1, r * 2.1, 'up');
}
function screwFront(x, y, z, mat = M.steel, r = .009) {
  decal(mat, x, y, z + .0005, r * 2.1, r * 2.1, '+z');
}
function plaque(text, x, y, z, w = .25, h = .06) {
  b(M.brass, x, y, z - .002, w, h, .009, .004, .2);
  decal(M.sign, x, y, z + .003, w * .90, h * .74, '+z');
  for (const sx of [-1, 1]) screwFront(x + sx * w * .40, y, z + .004, M.steel, .0045);
}
function stampScrewsAcross(xExtent, y, z, n, d, mat = M.steel) {
  for (let i = 0; i < n; i++) {
    const x = -xExtent / 2 + (i + .5) * xExtent / n;
    for (const sx of [-1, 1]) screwTop(sx * (xExtent * .46), y, z, mat, .008);
  }
}

function parkBench(row) {
  const W = row.w;
  // Four generous seat boards and four slim, slightly rising back slats.
  const seatZ = [-.21, -.07, .07, .21];
  for (const z of seatZ) b(M.wood, 0, .472, z, W, .052, .137, .018, .7);
  for (const z of seatZ) for (const x of [-.77, .77]) screwTop(x, .499, z, M.brass, .008);
  const backYs = [.685, .785, .885, .965];
  for (const y of backYs) b(M.wood, 0, y, -.207, 1.64, .067, .062, .015, .42);
  for (const y of backYs) for (const x of [-.64, -.24, .24, .64]) screwFront(x, y, -.173, M.brass, .007);

  // Cast side frames, foot rails, rear standards, and the signature dark armrests.
  for (const x of [-.70, .70]) {
    for (const z of [-.17, .17]) {
      b(M.iron, x, .238, z, .058, .448, .060, .012, .26);
      b(M.iron, x, .018, z, .084, .036, .086, .009, .2);
    }
    b(M.iron, x, .704, -.19, .060, .57, .057, .014, .30);
    b(M.iron, x, .618, .015, .083, .055, .33, .022, .25);
    b(M.iron, x, .578, -.125, .060, .034, .085, .010, .16);
    b(M.iron, x, .578, .155, .060, .034, .085, .010, .16);
    link(M.iron, [x, .10, .18], [x, .44, -.16], .019);
    screwFront(x, .625, .185, M.brass, .009);
    screwFront(x, .625, -.19, M.brass, .009);
  }
  for (const z of [-.17, .17]) b(M.iron, 0, .105, z, 1.30, .036, .035, .009, .4);
  for (const z of [-.13, .13]) b(M.iron, 0, .424, z, 1.34, .034, .034, .008, .4);
  b(M.wood, 0, .407, .155, 1.42, .032, .038, .008, .45);
  plaque('공원 쉼터 · 잠시 쉬어가요', 0, .405, .178, .31, .057);
  return 'park';
}

function concreteBench(row) {
  const W = row.w;
  // Four thick, parallel timber beams retain the promenade bench's flat, low silhouette.
  const zs = [-.21, -.07, .07, .21];
  for (let i = 0; i < zs.length; i++) {
    const d = i === 0 || i === zs.length - 1 ? .14 : .13;
    b(M.wood, 0, .493, zs[i], W, .046, d, .014, .72);
    for (const x of [-.70, .70]) screwTop(x, .517, zs[i], M.brass, .008);
  }
  // Two pale concrete pedestals, their charcoal shoes, and the original central dark pier.
  for (const x of [-.63, .63]) {
    b(M.concrete, x, .244, 0, .20, .42, .34, .018, .30);
    b(M.concrete, x, .446, 0, .15, .075, .31, .012, .24);
    b(M.iron, x, .026, 0, .226, .052, .36, .012, .22);
    b(M.steel, x, .054, 0, .20, .008, .33, .003, .2);
    for (const z of [-.12, .12]) screwFront(x, .16, z, M.iron, .008);
  }
  b(M.iron, 0, .235, 0, .14, .40, .18, .012, .22);
  b(M.iron, 0, .438, 0, 1.48, .034, .032, .008, .45);
  for (const x of [-.68, -.23, .23, .68]) b(M.steel, x, .457, 0, .035, .018, .22, .006, .18);

  // The distinctive small stainless U-shaped rest/holder on the seat.
  for (const x of [-.062, .062]) b(M.steel, x, .574, -.045, .018, .102, .025, .007, .12);
  b(M.steel, 0, .628, -.045, .142, .020, .025, .007, .12);
  b(M.steel, 0, .532, -.045, .122, .014, .022, .005, .12);
  plaque('산책로 · 편히 쉬어요', 0, .394, .179, .30, .055);
  return 'concrete';
}

function roundedTreeBench(row) {
  const W = row.w;
  // Broad slatted seat and the segmented back on the three characteristic iron standards.
  const seatZ = [-.24, -.08, .08, .24];
  for (const z of seatZ) b(M.darkWood, 0, .466, z, W, .050, .145, .018, .66);
  for (const y of [.69, .79, .89]) b(M.darkWood, 0, y, -.245, W, .067, .060, .014, .42);
  for (const z of seatZ) for (const x of [-.68, .68]) screwTop(x, .492, z, M.brass, .008);
  for (const y of [.69, .79, .89]) for (const x of [-.48, 0, .48]) screwFront(x, y, -.212, M.brass, .007);

  for (const x of [-.52, 0, .52]) {
    // The three original standards run from the ground through the seat to the finials.
    b(M.iron, x, .488, -.235, .052, .956, .052, .012, .42);
    b(M.iron, x, .018, -.235, .084, .036, .084, .009, .18);
    c(M.brass, x, .975, -.235, .024, .050, 'y', 8);
    screwFront(x, .52, .176, M.brass, .008);
  }
  b(M.iron, 0, .106, -.235, 1.02, .034, .034, .008, .4);
  b(M.iron, 0, .428, -.18, 1.08, .038, .036, .009, .4);
  b(M.iron, 0, .428, .16, 1.08, .038, .036, .009, .4);
  b(M.darkWood, 0, .410, .235, 1.42, .032, .035, .008, .45);
  plaque('나무 그늘 · 천천히 쉬어요', 0, .407, .255, .30, .055);
  return 'tree';
}

function pergolaGardenBench(row) {
  // Bench seat and back: traditional timber slats beneath the tall, open pergola frame.
  for (const z of [-.20, -.07, .07, .20]) b(M.wood, 0, .468, z, 1.24, .048, .13, .015, .55);
  for (const y of [.70, .80, .90]) b(M.wood, 0, y, -.177, 1.24, .064, .052, .013, .4);
  for (const z of [-.20, -.07, .07, .20]) for (const x of [-.52, .52]) screwTop(x, .493, z, M.brass, .0075);
  for (const y of [.70, .80, .90]) for (const x of [-.48, 0, .48]) screwFront(x, y, -.147, M.brass, .0065);

  // Dark cast-iron bench frame is separate from the timber arbor above it.
  for (const x of [-.64, .64]) {
    for (const z of [-.16, .16]) {
      b(M.iron, x, .245, z, .052, .45, .052, .010, .24);
      b(M.iron, x, .016, z, .078, .032, .078, .008, .16);
    }
    b(M.iron, x, .695, -.16, .048, .55, .046, .010, .25);
    b(M.iron, x, .626, .015, .072, .050, .30, .018, .2);
    link(M.iron, [x, .10, .16], [x, .43, -.15], .016);
    screwFront(x, .64, .17, M.brass, .008);
  }
  for (const z of [-.14, .14]) b(M.iron, 0, .108, z, 1.18, .034, .032, .008, .36);
  b(M.iron, 0, .427, .13, 1.18, .032, .030, .008, .38);
  b(M.wood, 0, .405, .151, 1.20, .032, .030, .008, .4);
  plaque('정원 벤치 · 초록 아래 쉬어요', 0, .403, .169, .31, .054);

  // Four substantial pergola posts and a perimeter crown, all within the original outline.
  for (const x of [-.78, .78]) for (const z of [-.25, .25]) {
    b(M.wood, x, 1.055, z, .080, 1.99, .080, .016, .62);
    b(M.iron, x, .032, z, .102, .064, .102, .012, .24);
    b(M.lightWood, x, 1.995, z, .115, .11, .115, .018, .32);
    for (const y of [.40, 1.94, 2.01]) screwFront(x, y, z + .041, M.brass, .008);
  }
  for (const z of [-.25, .25]) b(M.lightWood, 0, 2.075, z, 1.80, .085, .075, .014, .65);
  for (const x of [-.78, .78]) b(M.wood, x, 2.075, 0, .075, .085, .64, .014, .42);
  // Slender repeated rafters make the open trellis read from both sides.
  for (const z of [-.24, -.12, 0, .12, .24]) {
    b(M.lightWood, 0, 2.128, z, 1.78, .044, .052, .010, .62);
    for (const x of [-.72, .72]) screwTop(x, 2.149, z, M.brass, .006);
  }

  // Pair of built-in wood planters, with the original compact green foliage and red blooms.
  for (const x of [-.92, .92]) {
    b(M.wood, x, .218, 0, .16, .30, .36, .014, .24);
    b(M.darkWood, x, .374, 0, .17, .022, .37, .006, .18);
    decal(M.soil, x, .386, 0, .125, .30, 'up');
    b(M.green, x, .410, 0, .105, .042, .16, .018, .11);
    c(M.red, x + .025, .432, .055, .030, .056, 'y', 8);
  }
  return 'pergola';
}

function fitCatalog(row) {
  const parts = allParts(), boundsParts = parts.filter(p => !p.decal), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of boundsParts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3;
    lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const length = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= length;
    }
  }
}

export default async function make(row) {
  const label = {
    'prop-street-bench-001': ['공원 쉼터', '잠시 쉬어가요'],
    'prop-street-bench-002': ['산책로 벤치', '편히 쉬어요'],
    'prop-street-bench-003': ['나무 그늘', '천천히 쉬어요'],
    'prop-street-bench-004': ['정원 벤치', '초록 아래 쉬어요'],
  }[row.short];
  if (!label) throw Error(`Not part of street bench bundle prp272: ${row.short}`);
  const builders = {
    'prop-street-bench-001': parkBench,
    'prop-street-bench-002': concreteBench,
    'prop-street-bench-003': roundedTreeBench,
    'prop-street-bench-004': pergolaGardenBench,
  };
  builders[row.short](row);
  const sign = await labelTexture([{ text: label[0], size: 30 }, { text: label[1], size: 23 }], {
    width: 360, height: 100, paper: '#f1dfb5', border: '#9c7742', radius: 12, out: [256, 72],
  });
  fitCatalog(row);
  return {
    bake: { strength: 0.12 },
    materials: [
      { name: 'Warm park timber', texture: 0 },
      { name: 'Dark seasoned timber', texture: 1 },
      { name: 'Sunlit timber edges', texture: 2 },
      { name: 'Cool cast concrete', texture: 3 },
      { name: 'Deep green-black iron', color: [0.012, 0.035, 0.027, 1] },
      { name: 'Brushed steel fittings', texture: 4 },
      { name: 'Original warm brass hardware', color: [194 / 255, 111 / 255, 10 / 255, 1] },
      { name: 'Korean bench plaques', texture: 5 },
      { name: 'Original garden foliage', color: [5 / 255, 60 / 255, 15 / 255, 1] },
      { name: 'Original garden flowers', color: [171 / 255, 14 / 255, 5 / 255, 1] },
      { name: 'Planter soil', color: [0.075, 0.035, 0.018, 1] },
    ],
    textures: [
      await woodTexture({ base: [198, 130, 66], grain: .055 }, { size: 256, seed: 271 }),
      await woodTexture({ base: [132, 63, 23], grain: .065 }, { size: 256, seed: 272 }),
      await woodTexture({ base: [221, 150, 83], grain: .045 }, { size: 256, seed: 273 }),
      await concreteTexture([175, 190, 202], { size: 128, seed: 274 }),
      await metalTexture(P.steel, { size: 128, seed: 275 }),
      sign,
    ],
  };
}
