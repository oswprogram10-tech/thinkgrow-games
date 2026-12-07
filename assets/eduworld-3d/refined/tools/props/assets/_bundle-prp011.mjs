// Preserve the catalog's cutaway rooms and the original furniture coordinates; front is +z.
import { roundedBox, box, decal, transform, allParts } from '../../kit.mjs';
import { M, CELL, surfaces } from './_bundle-prp011-textures.mjs';

const soft = (mat, x, y, z, w, h, d, r = .018, detail = false) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: detail ? 2 : 1, res: 1.2, uv: .6 });
const bar = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d, { uv: .4 });
// Tiny capped hardware uses shared rim vertices with soft normals rather than six duplicated rings.
function round(mat, x, y, z, radius, length, axis = 'y', seg = 8) {
  const positions = [], normals = [], uvs = [], indices = [];
  const place = (a, b, c) => axis === 'x' ? [b, a, -c] : axis === 'z' ? [a, -c, b] : [a, b, c];
  const vertex = (p, n, u, v) => {
    const a = place(...p), b = place(...n);
    positions.push(x + a[0], y + a[1], z + a[2]);
    normals.push(...b); uvs.push(u, v);
  };
  for (const side of [-1, 1]) for (let s = 0; s < seg; s++) {
    const a = Math.PI * 2 * s / seg;
    const c = Math.cos(a), sn = Math.sin(a), norm = Math.hypot(1, .28);
    vertex([c * radius, side * length / 2, sn * radius], [c / norm, side * .28 / norm, sn / norm], s / seg, (side + 1) / 2);
  }
  vertex([0, -length / 2, 0], [0, -1, 0], .5, .5);
  vertex([0, length / 2, 0], [0, 1, 0], .5, .5);
  for (let s = 0; s < seg; s++) {
    const n = (s + 1) % seg;
    indices.push(s, n + seg, n, s, s + seg, n + seg, 2 * seg, s, n, 2 * seg + 1, n + seg, s + seg);
  }
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material: mat, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// Give each printed quad a padded subrectangle of the common 4 x 4 atlas.
function print(cell, x, y, z, w, h, facing = '+z', crop = [0, 0, 1, 1]) {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [left, top, right, bottom] = crop;
  p.uvs = p.uvs.map((v, i) => (i % 2 === 0
    ? ((cell % 4) * 128 + 1 + (left + v * (right - left)) * 126) / 512
    : (Math.floor(cell / 4) * 128 + 1 + (top + v * (bottom - top)) * 126) / 512));
  return p;
}

function screw(x, y, z, facing = '+z') {
  const p = round(M.steel, x, y, z, .011, .006, 'z', 6);
  if (facing === '+x') transform(p, { rotY: 90, about: [x, y, z] });
  bar(M.navy, x, y, z + .0032, .011, .002, .001);
}

function cable(points) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], v = b.map((value, k) => value - a[k]);
    const length = Math.hypot(...v), mid = a.map((value, k) => (value + b[k]) / 2);
    const p = round(M.navy, ...mid, .005, length + .003, 'y', 6);
    transform(p, { rotX: Math.asin(v[2] / length) * 180 / Math.PI,
      rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI, about: mid });
  }
}

function sign(cell, x, y, z, w = .62, h = .31) {
  soft(M.ivory, x, y, z, w + .035, h + .025, .022, .012);
  print(cell, x, y, z + .012, w, h);
}

function room(w, d, signCell, { x = 0, stripe = M.mint } = {}) {
  // The slab alone fixes the exact footprint; the softened wall faces sit just inside it.
  soft(M.floor, x, .05, 0, w, .1, d, .018);
  soft(M.cream, x, .875, -d / 2 + .055, w - .012, 1.55, .1, .018);
  soft(M.cream, x - w / 2 + .055, .875, 0, .1, 1.55, d - .012, .018);
  soft(M.cream, x + w / 2 - .055, .875, -d / 4, .1, 1.55, d / 2 - .012, .018);
  // Coved plinths, upper trim and rounded cut ends retain the open front.
  soft(M.teal, x, .16, -d / 2 + .117, w - .22, .12, .027, .01);
  soft(M.teal, x - w / 2 + .117, .16, 0, .027, .12, d - .2, .01);
  soft(M.teal, x + w / 2 - .117, .16, -d / 4, .027, .12, d / 2 - .2, .01);
  soft(stripe, x, .51, -d / 2 + .112, w - .22, .065, .018, .008);
  soft(stripe, x - w / 2 + .112, .51, 0, .018, .065, d - .2, .008);
  soft(M.ivory, x, 1.625, -d / 2 + .055, w - .012, .05, .108, .012);
  soft(M.ivory, x - w / 2 + .055, 1.625, 0, .108, .05, d - .012, .012);
  soft(M.ivory, x + w / 2 - .055, 1.625, -d / 4, .108, .05, d / 2 - .012, .012);
  sign(signCell, x + w * .18, 1.29, -d / 2 + .122, .76, .32);
  // Back and exterior side details also make the reverse view look finished.
  print(CELL.vent, x - w * .25, .43, -d / 2 + .003, .34, .18, '-z');
  print(signCell, x + w * .12, 1.22, -d / 2 + .003, .58, .25, '-z');
  soft(M.teal, x, .16, -d / 2 + .0035, w - .08, .085, .006, .002);
  for (const z of [-d * .25, d * .18]) bar(M.cream, x, .101, z, w - .26, .001, .007);
  // Outlet and face screws on the back wall, below the clinical handrail.
  soft(M.ivory, x - w * .25, .32, -d / 2 + .118, .13, .08, .016, .01);
  for (const xx of [-.027, .027]) bar(M.navy, x - w * .25 + xx, .32, -d / 2 + .127, .012, .026, .001);
}

function pillow(x, z, compact = false) {
  soft(M.linen, x, .725, z, .56, .11, .32, .048, !compact);
  for (const sx of [-1, 1]) bar(M.cream, x + sx * .251, .741, z, .006, .009, .22);
}

function bed(x, z, { cloth = M.mintLinen, care = true, chart = true, compact = false } = {}) {
  soft(M.teal, x, .45, z, .75, .18, 1.45, .038, !compact);
  soft(M.linen, x, .615, z, .68, .11, 1.32, .045, !compact);
  pillow(x, z - .43, compact);
  // Original four legs, now with rubber wheels, steel stems and brake levers.
  for (const dx of [-.3, .3]) for (const dz of [-.6, .6]) {
    if (compact) bar(M.teal, x + dx, .26, z + dz, .045, .23, .045);
    else soft(M.teal, x + dx, .26, z + dz, .05, .23, .05, .009);
    round(M.rubber, x + dx, .155, z + dz, .055, .047, 'x', 10);
    round(M.steel, x + dx + .024, .155, z + dz, .022, .005, 'x', 8);
    bar(M.steel, x + dx, .214, z + dz + .027, .07, .012, .026);
  }
  soft(M.ivory, x, .69, z - .697, .73, .26, .055, .022);
  soft(M.mint, x, .72, z - .666, .53, .09, .012, .006);
  // Folded blanket, bound edges, and two woven stripes.
  soft(cloth, x, .694, z + .29, .665, .052, .44, .018);
  soft(cloth, x, .728, z + .415, .65, .025, .18, .011);
  for (const dx of [-.23, .23]) bar(M.linen, x + dx, .742, z + .415, .022, .003, .16);
  if (care) {
    for (const dx of [-.395, .395]) {
      for (const dz of [-.28, .17]) soft(M.steel, x + dx, .69, z + dz, .018, .23, .018, .006);
      soft(M.teal, x + dx, .807, z - .055, .025, .025, .52, .01);
      bar(M.ivory, x + dx, .729, z - .055, .012, .014, .46);
    }
  }
  if (chart) {
    soft(M.ivory, x, .462, z + .747, .26, .2, .025, .012);
    print(CELL.chart, x, .468, z + .761, .225, .172);
    bar(M.steel, x, .565, z + .765, .08, .018, .01);
  }
  for (const dx of [-.29, .29]) screw(x + dx, .455, z + .817 - .09);
}

function desk(x, z, width = .9, { hearing = false } = {}) {
  // The original slab-sided desk and upright display retain their exact location.
  soft(M.wood, x, .765, z, width, .09, .68, .022);
  for (const dx of [-width * .4, width * .4]) {
    soft(M.teal, x + dx, .41, z, .07, .62, .54, .014);
    bar(M.rubber, x + dx, .117, z, .074, .034, .5);
  }
  bar(M.teal, x, .63, z - .23, width * .8, .06, .04);
  soft(M.ivory, x, .685, z + .09, width * .57, .1, .31, .012);
  soft(M.steel, x, .685, z + .252, .18, .017, .018, .006);
  // Monitor outer dimensions are kept, including the hearing desk's catalog-width endpoint.
  soft(M.teal, x, 1.045, z - .18, .75, .45, .08, .025);
  print(hearing ? CELL.audiogram : CELL.monitor, x, 1.03, z - .138, .63, .325);
  bar(M.ivory, x + .267, .863, z - .136, .027, .009, .002);
  round(M.mint, x + .302, .862, z - .136, .009, .003, 'z', 8);
  // Low keyboard, track pad and chart with a steel clip.
  soft(M.ivory, x - .025, .826, z + .11, Math.min(.44, width * .65), .025, .19, .012);
  print(CELL.keyboard, x - .025, .839, z + .11, Math.min(.41, width * .61), .165, 'up');
  soft(M.mint, x + width * .37, .829, z + .15, .09, .032, .13, .012);
  print(CELL.chart, x - width * .28, .812, z - .16, .13, .19, 'up');
  bar(M.steel, x - width * .28, .814, z - .246, .055, .007, .012);
  for (const dx of [-width * .35, width * .35]) screw(x + dx, .663, z + .248);
}

function chair(x, z, { cloth = M.mintLinen, number = 0, arms = true } = {}) {
  soft(M.teal, x, .51, z, .6, .12, .6, .035);
  soft(M.ivory, x, .91, z - .26, .6, .7, .1, .034);
  soft(cloth, x, .588, z + .015, .55, .07, .53, .031);
  soft(cloth, x, .94, z - .197, .49, .45, .035, .017);
  for (const dx of [-.24, .24]) {
    soft(M.teal, x + dx, .295, z, .045, .35, .5, .015);
    bar(M.rubber, x + dx, .113, z, .052, .027, .47);
    if (arms) {
      for (const dz of [-.12, .17]) bar(M.steel, x + dx, .696, z + dz, .018, .2, .018);
      soft(M.wood, x + dx, .804, z + .015, .065, .04, .44, .018);
    }
  }
  bar(M.steel, x, .27, z - .15, .45, .018, .018);
  // Piping, back joinery strip, rivets and a small numbered badge.
  bar(M.linen, x, .594, z + .283, .48, .009, .005);
  soft(M.wood, x, 1.235, z - .26, .5, .027, .104, .009);
  for (const dx of [-.245, .245]) screw(x + dx, .705, z - .203);
  print(CELL.numbers, x, 1.156, z - .177, .1, .045, '+z', [.15, number * 25 / 128, .85, (number * 25 + 25) / 128]);
}

function divider(x, z, h, d, { solid = false } = {}) {
  soft(M.wood, x, .1 + h / 2, z, .09, h, d, .02);
  soft(solid ? M.mintLinen : M.mint, x - .052, .14 + (h - .13) / 2, z, .018, h - .13, d - .1, .009);
  soft(M.teal, x, .18, z, .16, .09, d - .08, .015);
  if (solid) {
    for (let i = 1; i < 4; i++) bar(M.ivory, x - .063, .8, z - d / 2 + i * d / 4, .002, h * .72, .007);
  } else {
    for (const zz of [z - d * .32, z + d * .32]) {
      print(CELL.acoustic, x + .046, .84, zz, d * .24, .86, '+x');
    }
  }
}

// Rounded, open annulus. Each wedge owns a small AO box so the aperture never shades as a solid wall.
function annulus(mat, cx, cy, cz, outer, inner, depth, { seg = 40, bevel = .035, start = 0, sweep = Math.PI * 2 } = {}) {
  const b = Math.min(bevel, (outer - inner) / 3, depth / 3);
  const half = depth / 2;
  const profile = [[inner, -half + b, -1, 0], [inner + b, -half, -.7, -.7],
    [outer - b, -half, .7, -.7], [outer, -half + b, 1, 0],
    [outer, half - b, 1, 0], [outer - b, half, .7, .7],
    [inner + b, half, -.7, .7], [inner, half - b, -1, 0]];
  for (let s = 0; s < seg; s++) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let side = 0; side < 2; side++) {
      const a = start + sweep * (s + side) / seg;
      for (const [r, z, nr, nz] of profile) {
        positions.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + z);
        const n = Math.hypot(nr, nz);
        normals.push(Math.cos(a) * nr / n, Math.sin(a) * nr / n, nz / n);
        uvs.push((cx + Math.cos(a) * r) / .6, (cy + Math.sin(a) * r) / .6);
      }
    }
    for (let j = 0; j < 8; j++) {
      const next = (j + 1) % 8;
      indices.push(j, next + 8, next, j, j + 8, next + 8);
    }
    const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
    allParts().push({ material: mat, positions, normals, uvs, indices, box: { min, max } });
  }
}

function book(x, y, z, mat, w = .09, h = .23) {
  soft(mat, x, y, z, w, h, .16, .008);
  for (const yy of [-h * .32, h * .32]) bar(M.ivory, x, y + yy, z + .082, w * .7, .008, .002);
}

function recovery() {
  room(3.6, 3, CELL.recovery);
  bed(-.72, -.48);
  // Keep both original privacy walls around the workstation.
  divider(.078, -.54, 1.18, 1.2);
  soft(M.mint, .828, .69, -1.14, 1.5, 1.18, .08, .02);
  desk(.828, -.54);
  // Small wall shelf in the original unused rear-left corner.
  soft(M.wood, -1.28, 1.1, -1.27, .54, .045, .24, .015);
  for (let i = 0; i < 3; i++) book(-1.42 + i * .095, 1.2275 + i * .015, -1.27, [M.peach, M.mint, M.butter][i], .07, .21 + i * .03);
  print(CELL.breathe, -1.45, 1.34, -1.389, .3, .34);
  soft(M.ivory, -1.32, .44, -.08, .28, .65, .34, .025);
  soft(M.wood, -1.32, .78, -.08, .3, .035, .36, .012);
  for (const y of [.33, .6]) {
    bar(M.cream, -1.32, y, .094, .23, .003, .001);
    soft(M.steel, -1.32, y + .04, .106, .12, .016, .018, .006);
  }
  round(M.teal, -1.32, .86, -.08, .052, .13);
  round(M.ivory, -1.32, .934, -.08, .043, .02);
}

function calm() {
  room(3.6, 3, CELL.calm, { stripe: M.skyLinen });
  divider(.72, -.69, 1.45, 1.35, { solid: true });
  bed(0, .2, { cloth: M.skyLinen, care: false, chart: false });
  // The original paired padded partitions and four left-hand bolster panels.
  for (const x of [-1.2, 1.2]) {
    soft(M.wood, x, .75, 0, .15, 1.3, 1.8, .03);
    soft(M.linen, x, 1.385, 0, .16, .035, 1.76, .016);
  }
  for (let i = 0; i < 4; i++) {
    const z = -.7 + i * .5;
    soft(i % 2 ? M.mintLinen : M.skyLinen, -1.1, .85, z, .18, .7, .35, .055, true);
    bar(M.linen, -1.002, .85, z + .135, .004, .57, .008);
  }
  // Soft panels on the facing partition, a recessed call button and a calm breathing print.
  for (let i = 0; i < 3; i++) soft(M.mintLinen, 1.11, .84, -.6 + i * .56, .04, .9, .49, .018);
  print(CELL.breathe, -.29, 1.22, -1.387, .43, .39);
  soft(M.ivory, -.58, .84, -1.37, .15, .16, .035, .018);
  round(M.teal, -.58, .84, -1.348, .035, .01, 'z');
  // Threshold mat follows the original screen-side patch while sitting on the slab.
  soft(M.mintLinen, 1.296, .116, .3, .55, .032, .65, .016);
  for (const dz of [-.21, 0, .21]) bar(M.linen, 1.296, .133, .3 + dz, .44, .002, .009);
}

function birth() {
  room(5, 4, CELL.birth, { stripe: M.peach });
  bed(-1, -.64, { cloth: M.peachLinen, compact: true });
  bed(1.15, -.72, { cloth: M.mintLinen, compact: true });
  divider(1.75, -1.12, 1.3, .7, { solid: true });
  chair(.5, -.52, { cloth: M.peachLinen, number: 1, arms: false });
  desk(1.9, -.32, .6);
  // Bassinet in the free space next to the left bed; no rearrangement of the original furniture.
  soft(M.teal, -1.78, .4, -.63, .43, .06, .79, .022);
  for (const dz of [-.29, .29]) {
    bar(M.steel, -1.78, .25, -.63 + dz, .026, .3, .026);
    bar(M.teal, -1.78, .13, -.63 + dz, .4, .035, .07);
  }
  bar(M.ivory, -1.78, .575, -.63, .43, .045, .79);
  for (const dx of [-.196, .196]) soft(M.ivory, -1.78 + dx, .7, -.63, .038, .24, .79, .016);
  for (const dz of [-.375, .375]) soft(M.ivory, -1.78, .7, -.63 + dz, .38, .24, .04, .016);
  soft(M.peachLinen, -1.78, .617, -.63, .34, .035, .66, .017);
  soft(M.linen, -1.78, .655, -.8, .28, .04, .22, .018);
  print(CELL.care, -1.78, .67, -.228, .23, .18);
  print(CELL.care, -1.47, 1.18, -1.887, .47, .51);
  // Pump bottle and a covered box on a low shelf, safely away from the bassinette.
  soft(M.wood, -.1, .96, -1.72, .65, .04, .31, .012);
  soft(M.ivory, -.25, 1.08, -1.72, .1, .2, .1, .018);
  bar(M.teal, -.25, 1.192, -1.72, .035, .025, .035);
  soft(M.teal, -.23, 1.21, -1.72, .085, .014, .025, .006);
  soft(M.peach, .08, 1.065, -1.72, .25, .17, .24, .025);
  soft(M.ivory, .08, 1.16, -1.72, .26, .025, .25, .009);
}

function group() {
  room(3.6, 3, CELL.group, { stripe: M.sage });
  // All five original chair positions face +z, including the two at the rear.
  const seats = [[1, 0], [.309, .951], [-.809, .588], [-.809, -.588], [.309, -.951]];
  seats.forEach(([x, z], i) => chair(x, z, { number: i, cloth: [M.mintLinen, M.skyLinen, M.mintLinen, M.skyLinen, M.mintLinen][i] }));
  print(CELL.breathe, -1.05, 1.22, -1.387, .43, .38);
  // Low wall rack and workbooks belong to the group room, outside its seating pattern.
  soft(M.wood, 1.42, .56, -1.15, .35, .055, .25, .014);
  for (let i = 0; i < 3; i++) book(1.31 + i * .085, .69, -1.15, [M.peach, M.butter, M.mint][i], .06, .2);
  soft(M.ivory, 1.42, .515, -.99, .26, .095, .025, .01);
  print(CELL.chart, 1.42, .514, -.975, .23, .08);
}

function beam() {
  room(5, 4, CELL.beam);
  divider(1, -.92, 1.45, 1.8);
  soft(M.mintLinen, 1.8, .116, .4, .55, .032, .65, .016);
  // Original 2.7 m ring, on the same axis and at the same height, refined into a rounded gantry.
  annulus(M.ivory, 0, 1.55, -.35, 1.35, .96, .7);
  annulus(M.teal, 0, 1.55, .005, 1.27, 1.16, .022, { bevel: .006 });
  annulus(M.mint, 0, 1.55, -.703, 1.24, 1.19, .016, { bevel: .004 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const x = Math.cos(a) * 1.305, y = 1.55 + Math.sin(a) * 1.305;
    const seam = bar(M.cream, x, y, .002, .009, .062, .002);
    transform(seam, { rotZ: a * 180 / Math.PI - 90, about: [x, y, .002] });
  }
  soft(M.floor, -1.5, 1.25, -.3, .3, 2.3, 1.1, .03);
  soft(M.teal, -1.5, .17, -.3, .4, .14, 1.16, .025);
  soft(M.ivory, -1.335, 1.3, -.3, .025, 1.91, .83, .01);
  print(CELL.vent, -1.315, .68, -.3, .57, .28, '+x');
  soft(M.teal, -1.5, 1.93, .264, .24, .34, .04, .018);
  print(CELL.monitor, -1.5, 1.93, .286, .2, .26);
  for (const y of [.45, 2.27]) screw(-1.5, y, .258);
  bed(0, .55, { cloth: M.skyLinen, care: false });
  // Treatment couch rails, alignment strips, control pad and a low machine plinth.
  bar(M.steel, 0, .31, .55, .43, .08, 1.22);
  for (const dx of [-.2, .2]) soft(M.teal, dx, .39, .55, .035, .04, 1.3, .012);
  bar(M.mint, 0, .674, .68, .012, .003, .54);
  soft(M.navy, -.45, .55, .65, .12, .045, .21, .012);
  print(CELL.keyboard, -.45, .574, .65, .09, .17, 'up');
  for (const x of [-.76, .76]) {
    soft(M.ivory, x, .22, -.35, .33, .24, .93, .025);
    print(CELL.vent, x, .24, .12, .2, .13);
  }
  sign(CELL.beam, -.9, 1.29, -1.88, .61, .29);
}

function hearing() {
  // The original slab is 2.6 m wide and offset; the outside monitor fixes the 2.675 m full width.
  const x = -.0375;
  room(2.6, 2.3, CELL.hearing, { x });
  soft(M.teal, x, .95, -.25, 1.6, 1.7, .1, .025);
  soft(M.teal, -.8375, .95, .3, .1, 1.7, 1.2, .025);
  soft(M.ivory, x, 1.85, .3, 1.7, .1, 1.2, .025);
  // Perforated acoustic lining follows the back and left walls; the entrance remains open.
  for (const dx of [-.48, 0, .48]) {
    soft(M.mint, x + dx, 1.03, -.185, .43, 1.29, .035, .017);
    print(CELL.acoustic, x + dx, 1.03, -.166, .39, 1.24);
  }
  for (const z of [.07, .55]) print(CELL.acoustic, -.785, 1.05, z, .43, 1.25, '+x');
  soft(M.teal, x, 1.79, .887, 1.63, .17, .035, .014);
  print(CELL.hearing, x + .06, 1.79, .907, .7, .15, '+z', [.1, .27, .9, .57]);
  soft(M.rubber, x, .117, .29, 1.47, .034, 1.08, .016);
  soft(M.steel, x, .136, .829, 1.43, .018, .065, .008);
  chair(x, .2, { cloth: M.skyLinen, arms: false });
  desk(.9625, -.8, .7, { hearing: true });
  // A mounted headset, ear cushions, cable, response switch, hinge plates and vent.
  annulus(M.navy, x, 1.36, -.095, .17, .143, .035, { seg: 16, bevel: .007, start: 0, sweep: Math.PI });
  for (const dx of [-.162, .162]) {
    soft(M.navy, x + dx, 1.29, -.095, .067, .16, .07, .024);
    soft(M.peachLinen, x + dx * .83, 1.29, -.07, .028, .12, .055, .012);
  }
  cable([[x + .19, 1.22, -.095], [x + .23, 1.15, -.11], [x + .26, 1.08, -.13],
    [x + .28, .99, -.15], [x + .28, .91, -.161]]);
  round(M.steel, x + .28, .91, -.166, .018, .018, 'z');
  soft(M.teal, .52, .68, -.167, .16, .04, .1, .012);
  soft(M.ivory, .52, .74, -.14, .13, .08, .075, .014);
  round(M.teal, .52, .786, -.14, .033, .016);
  for (const y of [.4, 1.48]) {
    soft(M.steel, -.776, y, .735, .021, .1, .08, .007);
    round(M.steel, -.76, y, .772, .013, .12, 'y', 8);
  }
  bar(M.rubber, -.779, .95, .893, .014, 1.63, .014);
  for (const y of [.96, 1.15]) round(M.steel, -.762, y, .72, .012, .045, 'x');
  soft(M.steel, -.734, 1.055, .72, .025, .215, .025, .01);
  // Opaque observation pane with a diagonal reflection, framed in the existing left panel.
  soft(M.ivory, -.773, 1.32, .29, .028, .4, .45, .013);
  print(CELL.glass, -.757, 1.32, .29, .39, .34, '+x');
  print(CELL.vent, x, 1.707, -.298, .46, .12, '-z');
  print(CELL.vent, x - .61, 1.79, .907, .17, .065);
}

export default async function make(row) {
  const makers = { 'fac-mf-222-v1': recovery, 'fac-mf-226-v1': calm, 'fac-mf-212-v1': birth,
    'fac-mf-223-v1': group, 'fac-mf-432-v1': beam, 'fac-mf-438-v1': hearing };
  const makeModel = makers[row.short];
  if (!makeModel) throw new Error('Unknown prp011 asset ' + row.short);
  makeModel();
  return { ...await surfaces(), bake: { rays: 36, far: .3, strength: .36 } };
}
