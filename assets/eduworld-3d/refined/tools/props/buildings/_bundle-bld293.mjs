import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { sourceParts } from './_bundle-bld293-source.mjs';
import { bundleTextures } from './_bundle-bld293-art.mjs';

const rgba = (c, factor = 1) => [...c.map(v => v / 255 * factor), 1];
const soft = { seg: 1, res: 8 };
const near = (a, b) => Math.abs(a - b) < .004;

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
}

function local(x, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, 0, z] });
}

function envelope(row, source, materials, B) {
  const cache = new Map();
  for (const part of source) {
    let color = part.color.slice();
    if (near(color[0], .863)) color = B ? [.96, .885, .70, 1] : [.94, .86, .68, 1];
    if (near(color[0], .578)) color = B ? [.74, .665, .51, 1] : [.72, .645, .49, 1];
    if (part.metallic > .3) color = color.map((v, i) => i < 3 ? v * (1 - part.metallic) : v);
    const key = color.join(',') + (part.alpha || '');
    if (!cache.has(key)) {
      cache.set(key, materials.length);
      materials.push({ name: near(part.color[0], .347) ? 'Original clean jade glass' :
        near(part.color[0], .122) || near(part.color[0], .118) ? 'Original dark slate roof and antenna' :
          near(part.color[0], .863) ? 'Clear pale cream masonry' : 'Retained source finish', color, alpha: part.alpha });
    }
    part.material = cache.get(key);
    // A single six-face source box spreads the floor/eave bake over an entire wall.
    // Retessellate only large closed masonry boxes so shade remains local to the edges.
    // All measured corners, surface positions, material hues and dimensions stay exact.
    if (part.positions.length === 108 && part.box.max[1] - part.box.min[1] > 2 &&
      ((near(part.color[0], .863) && part.box.max[1] > 3.4) ||
        (near(part.color[0], .947) && near(part.box.max[1], 2.28)))) {
      const lo = part.box.min, hi = part.box.max;
      const surface = box(part.material, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2,
        hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], { res: 1.15 });
      Object.assign(part, surface);
    } else allParts().push(part);
  }
  const main = source.find(p => near(p.color[0], .863) && p.box.max[1] > 3.4);
  const porch = source.find(p => near(p.color[0], .947) && near(p.box.max[1], 2.28));
  const canopy = source.find(p => near(p.color[0], .283));
  const frontGlass = source.filter(p => near(p.color[0], .347) && p.positions.length === 108 && p.box.max[2] > 3);
  const sideGlass = source.filter(p => near(p.color[0], .347) && p.positions.length === 108 && p.box.min[0] > 4);
  return { B, main, porch, canopy, frontGlass, sideGlass,
    left: main.box.min[0], right: main.box.max[0], front: main.box.max[2], back: main.box.min[2],
    ex: row.entrance.x, ez: row.entrance.z, top: main.box.max[1] };
}

function signs(M, f, index) {
  // The camera emblem remains in its original standing sign panel, untouched.
  // A matching name board sits on the masonry immediately above the entrance roof.
  const w = Math.min(4.10, f.porch.box.max[0] - f.porch.box.min[0] + .05), y = f.B ? 3.30 : 3.10;
  box(M.accent, f.ex, y, f.front + .047, w, .59, .094);
  label(M.names, [0, index * 64, 512, 64], f.ex, y, f.front + .099, w - .07, .52, '+z', 512, 256);
  for (const s of [-1, 1]) {
    box(M.gold, f.ex + s * (w / 2 - .05), y, f.front + .103, .022, .49, .016);
    box(M.dark, f.ex + s * w * .33, y + .34, f.front + .11, .035, .09, .22);
    box(M.dark, f.ex + s * w * .33, y + .295, f.front + .22, .18, .045, .10);
    box(M.lamp, f.ex + s * w * .33, y + .269, f.front + .22, .13, .012, .075);
  }
  const px = f.B ? f.right - 1.10 : f.left + .94;
  box(M.wood, px, 1.62, f.front + .045, .84, 1.12, .09);
  label(M.labels, [index < 2 ? 0 : 128, 0, 128, 144], px, 1.62, f.front + .095, .74, 1.02);
  box(M.dark, px, 2.225, f.front + .09, .94, .055, .18);
  // Slim cream stripes lie on the leading edge of the existing full-depth olive slab.
  const edge = f.canopy.box.max[2], left = f.canopy.box.min[0], right = f.canopy.box.max[0];
  const count = Math.floor((right - left) / .29);
  for (let i = 0; i < count; i++) if (i % 2 === 0) box(M.trim,
    left + (i + .5) * (right - left) / count, 2.187, edge - .09, (right - left) / count * .42, .014, .15);
}

function displays(M, f, media) {
  f.frontGlass.forEach((p, i) => {
    const [lo, hi] = [p.box.min, p.box.max], x = (lo[0] + hi[0]) / 2, w = hi[0] - lo[0], z = hi[2] + .006;
    // Equipment is drawn in the shallow window recess, behind the original proud mullions.
    // The original uninterrupted jade pane remains the background, without texture streaks.
    box(M.wood, x, .815, z, w - .09, .035, .012);
    for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .048), 1.22, z, .045, .88, .010);
    if (i === 0) {
      box(M.dark, x - .09, .983, z + .009, w * .46, .25, .010);
      box(M.screen, x - .09, .988, z + .017, w * .40, .19, .005);
      box(M.dark, x - .09, .847, z + .007, .045, .06, .010);
      box(M.dark, x - .09, .820, z + .009, .20, .014, .016);
      if (!media) {
        for (let k = 0; k < 3; k++) box([M.clay, M.gold, M.leaf][k], x - .21 + k * .085, .99 + k % 2 * .045, z + .022, .055, .035, .004);
      } else {
        for (let k = 0; k < 5; k++) box(M.paper, x - .23 + k * .065, .986, z + .022, .018, .035 + k % 3 * .026, .004);
      }
      box(M.clay, x + w * .29, .918, z + .009, .10, .17, .012);
      box(M.gold, x + w * .29, .95, z + .018, .065, .026, .004);
    } else {
      for (let k = 0; k < 3; k++) {
        box([M.accent, M.gold, M.clay][k], x - .21 + k * .14, .944 + k % 2 * .02, z + .008, .09, .22 + k % 2 * .04, .014);
        box(M.paper, x - .21 + k * .14, .98, z + .018, .065, .022, .005);
      }
      box(M.dark, x + .02, 1.38, z + .007, .28, .19, .012);
      box(M.screen, x + .02, 1.38, z + .016, .22, .13, .004);
    }
  });
  f.sideGlass.forEach((p, i) => {
    const x = p.box.max[0] + .006, z = (p.box.min[2] + p.box.max[2]) / 2, w = p.box.max[2] - p.box.min[2];
    local(x, z, 90, () => {
      box(M.wood, 0, 2.11, 0, w - .12, .028, .012);
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .04), 2.39, 0, .036, .48, .009);
      box(M.dark, -.16, 2.23, .007, .28, .18, .010);
      box(i === 1 ? M.clay : M.screen, -.16, 2.23, .016, .23, .13, .004);
      for (let k = 0; k < 2; k++) box([M.gold, M.accent][k], .17 + .10 * k, 2.225, .008, .07, .20, .011);
    });
  });
}

function entrance(M, f, source, row, index) {
  // Bring the exterior door leaf and its original hardware onto the catalog approach plane.
  const leaf = source.find(p => near(p.color[0], .138) && near(p.box.min[1], .18) &&
    Math.abs((p.box.min[0] + p.box.max[0]) / 2 - f.ex) < .01 && p.box.min[2] > f.ez - .15 && p.box.max[1] < 2);
  const shift = f.ez - leaf.box.max[2];
  const oldFront = leaf.box.max[2];
  for (const p of source) if ((p === leaf || near(p.color[0], .617) || near(p.color[0], .658)) &&
    p.box.min[2] > oldFront - .065 && p.box.max[2] < oldFront + .11) transform(p, { move: [0, 0, shift] });
  const wall = f.porch.box.max[2], depth = f.ez - wall + .025;
  for (const s of [-1, 1]) box(M.trim, f.ex + s * .4025, .94, wall + depth / 2, .075, 1.52, depth);
  box(M.trim, f.ex, 1.6625, wall + depth / 2, .88, .075, depth);
  label(M.labels, [0, 144, 128, 32], f.ex - .015, 1.38, f.ez + .006, .55, .1375);
  box(M.dark, f.ex, .146, f.ez + .12, .61, .012, .18);
  const lx = f.ex + .65;
  box(M.dark, lx, 1.83, wall + .05, .13, .25, .10);
  box(M.lamp, lx, 1.83, wall + .108, .095, .17, .016);
  box(M.dark, lx, 1.97, wall + .075, .18, .04, .15);
  box(M.accent, f.ex - .67, 1.91, wall + .025, .42, .21, .05);
  label(M.labels, [index * 64, 176, 64, 32], f.ex - .67, 1.91, wall + .055, .37, .185);
}

function plant(M, x, z, B, floor = 0) {
  cylinder(M.clay, x, floor + .13, z, .145, .26, { seg: 8, res: 8 });
  cylinder(M.gold, x, floor + .255, z, .155, .035, { seg: 8, res: 8 });
  box(M.wood, x, floor + .40, z, .022, .30, .022);
  for (let i = 0; i < 3; i++) {
    const y = floor + .40 + i * .09;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.sin(i * 2.4) * .065,
      y, z + Math.cos(i * 2.4) * .05, .23, .15, .17, .045, soft);
    transform(p, { rotY: i * 48, about: [x, y, z] });
  }
  if (B) for (const s of [-1, 1]) cylinder(M.flower, x + s * .085, floor + .61, z, .045, .065, { seg: 6, res: 8 });
}

function bench(M, x, z, B) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .51, .21, z, .065, .42, .37);
    box(M.dark, x + s * .51, .59, z - .15, .048, .49, .048);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .445, z - .13 + i * .13, 1.30, .065, .115, { uv: .7 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .67 + i * .13, z - .15, 1.30, .10, .045, { uv: .7 });
  if (B) {
    box(M.accent, x + .25, .507, z + .025, .28, .055, .20);
    box(M.paper, x + .25, .54, z + .025, .245, .012, .18);
  }
}

function services(M, f, media, index) {
  const x = f.right - .81, z = f.front;
  // Wall-mounted outdoor unit and both brackets meet the front masonry.
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .32, 2.52, z + .17, .055, .055, .34);
    box(M.dark, x + s * .32, 2.61, z + .025, .055, .22, .05);
  }
  roundedBox(M.trim, x, 2.80, z + .18, 1.02, .49, .34, .035, soft);
  cylinder(M.dark, x - .20, 2.80, z + .36, .16, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .20, 2.80, z + .373, .12, .012, { axis: 'z', seg: 10, res: 8 });
  for (let i = 0; i < 4; i++) box(M.trim, x - .20, 2.70 + i * .066, z + .385, .27, .012, .010);
  for (let i = 0; i < 5; i++) box(M.steel, x + .23, 2.67 + i * .055, z + .357, .25, .017, .014);
  for (const px of [f.left + .10, f.right - .10]) {
    cylinder(M.steel, px, (f.top + .18) / 2, z + .065, .033, f.top - .18, { seg: 8, res: 8 });
    box(M.steel, px, f.top - .06, z + .105, .066, .075, .15);
    for (const y of [.52, 1.66, 2.95]) box(M.dark, px, y, z + .027, .095, .032, .06);
  }
  // The rear service entrance is a framed door with a leaf, hardware, step and light.
  const rx = f.left + 1.05, rz = f.back;
  local(rx, rz, 180, () => {
    box(M.door, 0, 1.02, .045, .82, 1.68, .09);
    for (const s of [-1, 1]) box(M.trim, s * .455, 1.04, .0475, .07, 1.72, .095);
    box(M.trim, 0, 1.935, .0475, .98, .07, .095);
    box(M.gold, .29, 1.05, .108, .025, .19, .035);
    box(M.stone, 0, .075, .075, 1.0, .15, .15);
    for (let i = 0; i < 4; i++) box(M.steel, 0, 1.43 + i * .065, .097, .42, .024, .012);
    label(M.labels, [128, 144, 128, 32], 0, 2.10, .01, .72, .18);
    box(M.dark, .65, 1.81, .045, .13, .21, .09);
    box(M.lamp, .65, 1.81, .097, .085, .14, .014);
  });
  local((f.left + f.right) / 2, f.back, 180, () => {
    const half = (f.right - f.left) / 2, meterX = -half + 1.03, ventX = -.70;
    box(M.steel, meterX, 1.37, .055, .44, .55, .10);
    box(M.dark, meterX, 1.48, .111, .28, .18, .012);
    box(M.screen, meterX, 1.48, .120, .21, .11, .006);
    box(M.gold, meterX + .13, 1.19, .112, .045, .065, .015);
    box(M.steel, meterX, 2.28, .03, .034, 1.27, .045);
    box(M.steel, -.10, 2.93, .03, 2 * (half - .60), .035, .045);
    for (const y of [1.89, 2.40, 2.87]) box(M.dark, meterX, y, .017, .075, .027, .034);
    box(M.trim, ventX, 2.58, .038, .89, .47, .076);
    box(M.dark, ventX, 2.58, .082, .76, .34, .012);
    for (let i = 0; i < 6; i++) box(M.steel, ventX, 2.445 + i * .053, .096, .74, .025, .018);
    cylinder(M.steel, -half + .14, (f.top + .20) / 2, .052, .028, f.top - .20, { seg: 8, res: 8 });
    box(M.steel, -half + .14, .19, .087, .056, .065, .12);
    for (const y of [.47, 1.75, 3.08]) box(M.dark, -half + .14, y, .023, .085, .026, .055);
  });
  const bx = f.B ? f.right - 1.10 : f.right - 1.25, bz = f.front + .63;
  bench(M, bx, bz, f.B);
  const binX = f.B ? f.ex + 3.22 : f.left + .43, binZ = f.front + .56;
  roundedBox(M.leaf, binX, .32, binZ, .36, .64, .34, .025, soft);
  box(M.dark, binX, .65, binZ, .40, .045, .38);
  box(M.dark, binX, .515, binZ + .176, .23, .065, .016);
  label(M.labels, [0, 208, 128, 48], binX, .31, binZ + .177, .30, .1125);
  plant(M, f.porch.box.min[0] + .13, f.ez + .21, f.B);
  plant(M, f.porch.box.max[0] - .13, f.ez + .21, f.B);
  // Small mailbox and public notice tile are mounted beside the poster.
  const mx = f.B ? f.right - 2.0 : f.left + 1.64;
  box(M.accent, mx, .91, f.front + .08, .33, .38, .16);
  box(M.gold, mx, 1.01, f.front + .169, .23, .025, .015);
  label(M.labels, [128, 208, 128, 48], mx, .86, f.front + .167, .27, .10125);
}

function roofVent(M, source, f) {
  const x = f.right - 1.7, z = f.back + 1.1;
  // Intersect each curb corner with the retained roof, including B's curved profile.
  const roofAt = (x, z) => {
    let height = 0;
    for (const part of source) if ((near(part.color[0], .122) || near(part.color[0], .118)) && part.box.max[1] > 3.4 && part.box.max[1] < 5.6) {
    for (let i = 0; i < part.indices.length; i += 3) {
      const tri = part.indices.slice(i, i + 3).map(k => part.positions.slice(k * 3, k * 3 + 3));
      const [a, b, c] = tri, det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(det) < 1e-8) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) height = Math.max(height, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
      }
    }
    if (height < 3.4) throw Error('Could not locate original roof for vent');
    return height;
  };
  const corners = [[-.37, .24], [.37, .24], [.37, -.24], [-.37, -.24]].map(([dx, dz]) =>
    [x + dx, roofAt(x + dx, z + dz) + .002, z + dz]);
  const top = Math.max(...corners.map(p => p[1])) + .035;
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4], points = [a, b, [b[0], top, b[2]], [a[0], top, a[2]]];
    const dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz);
    const normal = [-dz / length, 0, dx / length];
    allParts().push({ material: M.slate, positions: points.flat(), normals: points.flatMap(() => normal),
      uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3],
      box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
        max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } });
  }
  box(M.slate, x, top - .006, z, .74, .012, .48);
  box(M.steel, x, top + .095, z, .65, .19, .40);
  box(M.slate, x, top + .21, z, .74, .04, .48);
  for (let i = 0; i < 5; i++) box(M.dark, x - .23 + i * .115, top + .095, z + .207, .045, .105, .014);
}

export default async function make(row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected entrance normal');
  const B = row.short.includes('-b-'), media = row.short.includes('-09-'), index = (media ? 2 : 0) + (B ? 1 : 0);
  const materials = [], textures = await bundleTextures(), M = {};
  const source = sourceParts(row.short), f = envelope(row, source, materials, B);
  const add = (name, mat) => { M[name] = materials.length; materials.push({ name, ...mat }); };
  add('names', { texture: 0 }); add('labels', { texture: 1 }); add('wood', { texture: 2 });
  add('accent', { color: [rgba([34, 91, 83]), rgba([134, 83, 58]), rgba([48, 89, 116]), rgba([115, 77, 101])][index] });
  add('door', { color: [[.11, .24, .20, 1], [.20, .12, .075, 1], [.08, .16, .25, 1], [.19, .08, .13, 1]][index] });
  for (const [name, color] of Object.entries({ trim: [.947, .871, .708, 1], dark: rgba(P.charcoal, .55),
    gold: rgba(P.brass), clay: rgba(P.clay, .85), steel: rgba(P.steel, .62),
    paper: rgba(P.cream), lamp: rgba(P.butter), stone: [.72, .645, .49, 1],
    curtain: rgba(B ? P.peach : P.ivory), leaf: [.17, .35, .19, 1],
    leafLight: [.32, .49, .23, 1], flower: rgba(B ? P.blush : P.butter),
    screen: [.25, .60, .59, 1], slate: [.122, .178, .202, 1] })) add(name, { color });
  signs(M, f, index);
  displays(M, f, media);
  entrance(M, f, source, row, index);
  services(M, f, media, index);
  roofVent(M, source, f);
  return { materials, textures, bake: { strength: .15 } };
}
