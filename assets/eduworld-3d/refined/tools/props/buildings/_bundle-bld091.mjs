// Fish and seafood shops. All four retain their original structural geometry:
// A's hipped roof; B's upper storey, parapet, rooftop gable and 10 cm canopy posts.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld091-source.mjs';
import { REGIONS, sharedTextures } from './_bundle-bld091-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => c.map(value => {
  const v = value / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
});
const soft = { seg: 1, res: 10 };
const near = (a, b) => Math.abs(a - b) < .002;
const span = (p, k) => p.box.max[k] - p.box.min[k];
const middle = (p, k) => (p.box.max[k] + p.box.min[k]) / 2;

function palette(row) {
  const extended = row.short.includes('-b-v1'), seafood = row.short.includes('-05-');
  const materials = [], M = {};
  const add = (name, c, gain = 1) => {
    M[name] = materials.length;
    materials.push({ name: 'bld091-' + name, color: [...linear(c).map(v => v * gain), 1] });
  };
  add('wall', seafood ? (extended ? mix(P.cream, P.sky, .75) : mix(P.cream, P.mint, .80)) :
    (extended ? mix(P.cream, P.peach, .80) : mix(P.cream, P.butter, .65)));
  add('trim', P.ivory);
  add('base', P.sand);
  add('accent', extended ? P.navy : P.teal, .72);
  add('sign', seafood ? P.navy : P.teal, .62);
  add('steel', P.steel, .65);
  add('dark', P.charcoal, .62);
  add('gold', P.brass);
  add('ice', P.white);
  add('mint', P.mint);
  add('sky', P.sky);
  add('pink', P.blush);
  add('clay', P.clay);
  add('leaf', P.sage, .62);
  add('soil', WOODS.walnut.base, .35);
  M.wood = materials.length; materials.push({ name: 'bld091-shared-oak', texture: 0 });
  M.tile = materials.length; materials.push({ name: 'bld091-shared-tile', texture: 1 });
  M.atlas = materials.length; materials.push({ name: 'bld091-shared-Korean-signs', texture: 2 });
  const cache = new Map();
  const original = p => {
    const key = p.sourceMaterial + '/' + p.color.join('/');
    if (!cache.has(key)) {
      cache.set(key, materials.length);
      const metallic = p.pbr.metallicFactor || 0;
      const rgba = p.color.map((v, k) => v * (p.pbr.baseColorFactor?.[k] ?? 1) *
        (k < 3 && metallic > .3 ? 1 - metallic : 1));
      materials.push({ name: 'bld091-original-' + cache.size, color: rgba,
        ...(p.alpha === 'BLEND' ? { alpha: 'blend' } : {}) });
    }
    return cache.get(key);
  };
  return { M, materials, extended, seafood, original };
}

function label(M, region, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing), [a, b, rw, rh] = REGIONS[region];
  part.uvs = part.uvs.map((v, i) => ((i % 2 ? b : a) + v * (i % 2 ? rh : rw)) / 256);
  return part;
}

function local(x, y, z, facing, make) {
  const start = allParts().length; make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

function rod(mat, a, b, r = .02, seg = 6) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta);
  const p = cylinder(mat, 0, 0, 0, r, length, { seg, res: 20 });
  // Rotate the cylinder's y axis onto the requested vector.
  transform(p, { rotX: Math.asin(delta[2] / length) * 180 / Math.PI,
    rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.accent, 0, 0, .02, .12, .20, .04);
    box(M.accent, 0, .075, .075, .19, .04, .15);
    roundedBox(M.ice, 0, -.005, .085, .11, .12, .08, .012, soft);
  });
}

function plant(M, x, z, y = 0, scale = 1) {
  const start = allParts().length;
  cylinder(M.clay, 0, .12, 0, .12, .24, { seg: 8, res: 10 });
  cylinder(M.gold, 0, .235, 0, .137, .04, { seg: 8, res: 10 });
  cylinder(M.soil, 0, .259, 0, .11, .008, { seg: 8, res: 10 });
  box(M.leaf, 0, .39, 0, .025, .27, .025);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4, c = Math.cos(angle), s = Math.sin(angle), h = .30 + i * .035;
    const q = [[0, h, 0], [c * .10 - s * .045, h + .07, s * .10 + c * .045],
      [c * .22, h + .13, s * .22], [c * .10 + s * .045, h + .07, s * .10 - c * .045]];
    const positions = [...q.flat(), ...q.flat()];
    const n = [-c * .2, .96, -s * .2];
    allParts().push({ material: i % 2 ? M.leaf : M.mint, positions,
      normals: [...q.flatMap(() => n), ...q.flatMap(() => n.map(v => -v))],
      uvs: q.concat(q).flatMap(v => [v[0], v[2]]),
      indices: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6], box: bounds(positions) });
  }
  for (const p of allParts().slice(start)) {
    p.positions = p.positions.map((v, i) => v * scale + [x, y, z][i % 3]);
    p.box = bounds(p.positions);
  }
}

function bench(M, x, z, w = .84) {
  for (const s of [-1, 1]) {
    box(M.accent, x + s * w * .35, .22, z, .045, .44, .29);
    box(M.accent, x + s * w * .35, .56, z - .13, .045, .38, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .455, z - .11 + i * .105, w, .045, .085);
  for (const y of [.61, .73]) box(M.wood, x, y, z - .14, w, .085, .035);
}

function bin(M, x, z) {
  roundedBox(M.accent, x, .24, z, .26, .48, .24, .025, soft);
  box(M.dark, x, .496, z, .285, .04, .265);
  box(M.trim, x, .32, z + .124, .10, .085, .008);
  box(M.steel, x, .527, z, .10, .022, .045);
}

function menu(M, x, z, seafood) {
  roundedBox(M.wood, x, .36, z, .44, .64, .06, .014, soft);
  label(M, seafood ? 'seafoodMenu' : 'fishMenu', x, .39, z + .034, .37, .45);
  for (const s of [-1, 1]) {
    rod(M.wood, [x + s * .17, .008, z - .16], [x + s * .17, .65, z], .021);
    box(M.dark, x + s * .17, .004, z - .16, .044, .008, .045);
    box(M.gold, x + s * .18, .23, z - .075, .02, .02, .19);
  }
}

function entrance(M, row, shell) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected entrance orientation');
  const wall = shell.max[2], depth = z - wall, top = 1.72, bottom = .16, t = .08, w = .88;
  for (const s of [-1, 1]) box(M.trim, x + s * (w - t) / 2, (top + bottom) / 2,
    wall + depth / 2, t, top - bottom, depth + .012);
  box(M.trim, x, top - t / 2, wall + depth / 2, w - 2 * t, t, depth + .012);
  // The leaf's front is exactly the catalog entrance; fittings project a little.
  box(M.accent, x, .88, z - .03, .72, 1.40, .06);
  for (const s of [-1, 1]) {
    box(M.gold, x + s * .225, .88, z + .008, .018, 1.18, .016);
    box(M.mint, x + s * .10, 1.18, z + .012, .12, .39, .018);
  }
  box(M.gold, x, .46, z + .012, .65, .04, .018);
  for (const y of [.79, 1.02]) box(M.steel, x + .25, y, z + .026, .035, .035, .052);
  roundedBox(M.steel, x + .25, .905, z + .054, .035, .265, .035, .009, soft);
  label(M, 'open', x, 1.47, z + .026, .60, .112);
  box(M.tile, x, .08, wall + depth / 2, .72, .16, depth);
  box(M.base, x, .08, z - .045, 1.02, .16, .30);
  box(M.trim, x, .04, z + .16, 1.09, .08, .14);
  lamp(M, x + .57, 1.63, wall);
}

function fishSilhouette(mat, x, y, z, w, h) {
  const outline = [[-.50, -.38], [-.50, .38], [-.24, 0], [-.08, -.40],
    [.31, -.30], [.50, 0], [.31, .30], [-.08, .40]];
  const positions = outline.flatMap(([a, b]) => [x + a * w, y + b * h, z]);
  allParts().push({ material: mat, positions, normals: outline.flatMap(() => [0, 0, 1]),
    uvs: outline.flatMap(([a, b]) => [a + .5, .5 - b]),
    indices: [0, 2, 1, 2, 3, 4, 2, 4, 5, 2, 5, 6, 2, 6, 7], box: bounds(positions), decal: true });
}

function windowDisplay(M, pane, seafood) {
  const facing = span(pane, 0) < .10 ? '+x' : '+z';
  const w = facing === '+z' ? span(pane, 0) : span(pane, 2), h = span(pane, 1);
  const x = facing === '+z' ? middle(pane, 0) : pane.box.max[0];
  const z = facing === '+z' ? pane.box.max[2] : middle(pane, 2);
  const upper = pane.box.min[1] > 3;
  // Opaque original glazing keeps its flat mint colour. Tinted display shapes
  // sit inside the raised original muntins, like goods visible through a pane.
  local(x, middle(pane, 1), z, facing, () => {
    for (const s of [-1, 1]) box(M.mint, s * w * .42, .02, .006, w * .065, h * .76, .008);
    box(M.gold, 0, -h * .32, .008, w * .76, .022, .008);
    if (upper) {
      for (let i = 0; i < 3; i++) box([M.sky, M.pink, M.mint][i], (i - 1) * w * .19,
        -h * .22, .011, w * .12, h * (.16 + i * .02), .008);
      box(M.leaf, w * .25, -h * .15, .013, w * .09, h * .22, .008);
    } else {
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * w * .235;
        box(M.ice, xx, -h * .255, .011, w * .19, h * .11, .008);
        if (seafood) {
          cylinder(i % 2 ? M.pink : M.gold, xx, -h * .22, .019, w * .062, .008,
            { axis: 'z', seg: 6, res: 10 });
        } else {
          fishSilhouette(M.sky, xx, -h * .225, .018, w * .17, h * .095);
        }
      }
      box(M.gold, 0, h * .20, .008, w * .72, .022, .008);
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * w * .23;
        box([M.mint, M.sky, M.pink][i], xx, h * .29, .011, w * .10, h * .15, .008);
        box(M.gold, xx, h * .38, .012, w * .065, h * .025, .008);
      }
    }
  });
}

function shutterHousings(M, panes, shell) {
  for (const pane of panes.filter(p => p.box.max[1] < 2)) {
    const facing = span(pane, 0) < .10 ? '+x' : '+z';
    const w = facing === '+z' ? span(pane, 0) : span(pane, 2);
    const x = facing === '+z' ? middle(pane, 0) : shell.max[0];
    const z = facing === '+z' ? shell.max[2] : middle(pane, 2);
    local(x, pane.box.max[1] + .115, z, facing, () => {
      roundedBox(M.trim, 0, 0, .065, w + .16, .10, .13, .012, soft);
      box(M.steel, 0, -.022, .135, w + .08, .016, .01);
      for (const s of [-1, 1]) box(M.accent, s * (w / 2 + .06), 0, .137, .025, .05, .012);
    });
  }
}

function canopyDetails(M, canopy, sideCanopy, extended) {
  const b = canopy.box, w = span(canopy, 0), n = Math.floor(w / .39), step = w / n;
  // The slab retains its exact original dimensions and green/red colour.
  for (let i = 0; i < n; i++) {
    const x = b.min[0] + step * (i + .5);
    decal(M.trim, x, b.max[1] + .004, middle(canopy, 2), .085, span(canopy, 2) - .025, 'up');
    box(i % 2 ? M.trim : canopy.material, x, b.min[1] - .026, b.max[2] - .016, step - .012, .052, .032);
  }
  for (const s of [-1, 1]) {
    const x = middle(canopy, 0) + s * w * .30, z = b.min[2] + .28;
    box(M.accent, x, b.min[1] - .015, z, .23, .03, .11);
    box(M.ice, x, b.min[1] - .036, z, .18, .012, .075);
  }
  if (extended) for (const s of [-1, 1]) {
    // Small foot cuffs leave the original 10 cm posts visibly unchanged.
    box(M.gold, middle(canopy, 0) + s * (w / 2 - .10), .06, b.max[2] - .10, .10, .12, .10);
  }
  if (sideCanopy) {
    const side = sideCanopy.box, end = Math.min(side.max[2], b.min[2] - .012);
    const count = Math.floor((end - side.min[2]) / .39), spacing = (end - side.min[2]) / count;
    for (let i = 0; i < count; i++) {
      const z = side.min[2] + spacing * (i + .5);
      decal(M.trim, middle(sideCanopy, 0), side.max[1] + .004, z,
        span(sideCanopy, 0) - .025, .085, 'up');
      box(i % 2 ? M.trim : sideCanopy.material, side.max[0] - .016, side.min[1] - .026,
        z, .032, .052, spacing - .012);
    }
  }
}

function signDetails(M, row, sign, canopy, shell, seafood, extended) {
  const b = sign.box, x = middle(sign, 0), y = middle(sign, 1);
  label(M, seafood ? 'seafood' : 'fish', x, y, b.max[2] + .006, span(sign, 0) - .075, span(sign, 1) - .065);
  label(M, seafood ? 'seafood' : 'fish', x, y, b.min[2] - .006,
    span(sign, 0) - .075, span(sign, 1) - .065, '-z');
  // The sign light's arm and backplate touch the original signboard.
  box(M.accent, x, b.max[1] - .045, b.max[2] + .015, .22, .08, .03);
  box(M.accent, x, b.max[1] + .005, b.max[2] + .065, .20, .03, .13);
  box(M.ice, x, b.max[1] - .017, b.max[2] + .075, .16, .014, .07);
  for (const s of [-1, 1]) {
    const sx = x + s * .56;
    box(M.steel, sx, (canopy.box.max[1] + b.min[1]) / 2, b.min[2] + .035,
      .035, b.min[1] - canopy.box.max[1], .055);
    box(M.steel, sx, y - .12, (shell.max[2] + b.min[2]) / 2, .035, .06, b.min[2] - shell.max[2]);
  }
  const px = shell.max[0] - .18;
  box(M.accent, px, 1.80, shell.max[2] + .02, .27, .18, .04);
  label(M, 'number' + (seafood ? (extended ? 3 : 2) : (extended ? 1 : 0)), px, 1.80,
    shell.max[2] + .044, .24, .145);
}

function scallop(M, x, y, z, scale = 1) {
  const positions = [x, y + .026 * scale, z + .07 * scale];
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + i * Math.PI / 6;
    positions.push(x + Math.cos(a) * .105 * scale, y + (i % 2 ? .033 : .015) * scale,
      z + Math.sin(a) * .12 * scale);
  }
  const indices = []; for (let i = 1; i <= 6; i++) indices.push(0, i + 1, i);
  allParts().push({ material: M.pink, positions,
    normals: Array.from({ length: 8 }, () => [0, 1, 0]).flat(),
    uvs: positions.flatMap((v, i) => i % 3 === 0 ? [v, positions[i + 2]] : []), indices, box: bounds(positions) });
  for (const s of [-1, 0, 1]) rod(M.trim, [x, y + .035 * scale, z + .05 * scale],
    [x + s * .07 * scale, y + .035 * scale, z - .09 * scale], .006 * scale, 4);
}

function marketStall(M, stall, source, seafood) {
  const b = stall.box, x = middle(stall, 0), z = middle(stall, 2), w = span(stall, 0), d = span(stall, 2), top = b.max[1];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.wood,
    x + sx * (w / 2 - .065), .05, z + sz * (d / 2 - .06), .07, .10, .07);
  for (const y of [.20, .36, .52]) box(M.gold, x, y, b.max[2] + .006, w - .045, .022, .012);
  box(M.steel, x, top + .016, z, w, .032, d);
  box(M.tile, x, top + .038, z, w - .08, .025, d - .06);
  for (const sx of [-1, 1]) box(M.steel, x + sx * (w / 2 - .018), top + .055, z, .036, .11, d);
  for (let i = 0; i < 8; i++) box(M.ice, x + ((i % 4) - 1.5) * .22, top + .067,
    z + (i < 4 ? -.10 : .08), .14, .045, .11);
  if (seafood) {
    for (let i = 0; i < 4; i++) scallop(M, x + (i - 1.5) * .22, top + .085, z + (i % 2 ? -.045 : .035), .87);
  } else {
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * .29, pz = z + (i % 2 ? -.02 : .025);
      const start = allParts().length;
      fishSilhouette(M.sky, 0, 0, 0, .25, .14);
      for (const p of allParts().slice(start)) transform(p, { rotX: -90, move: [px, top + .101, pz] });
      box(M.dark, px + .075, top + .108, pz - .018, .013, .009, .013);
    }
  }
  // The original fish pictogram remains at the same place over the counter,
  // with a real backboard and brackets instead of unsupported floating artwork.
  const icon = source.find(p => p.sourceMaterial === 2 && near(p.color[0], .9473) && p.box.max[1] < 1.2);
  const ib = icon.box, ix = middle(icon, 0), iy = middle(icon, 1), iz = ib.min[2];
  roundedBox(M.sign, ix, iy, iz - .015, .82, .40, .022, .014, soft);
  for (const s of [-1, 1]) box(M.steel, ix + s * .30, (top + iy) / 2,
    (z + iz) / 2, .025, iy - top, iz - z);
  label(M, 'fresh', x, .37, b.max[2] + .016, .52, .22);
}

function airConditioner(M, x, y, rear, available) {
  local(x, y, rear, '-z', () => {
    const d = Math.min(.15, available - .035);
    for (const s of [-1, 1]) {
      box(M.steel, s * .27, -.265, d / 2, .045, .045, d);
      box(M.steel, s * .27, -.16, .015, .045, .27, .03);
    }
    roundedBox(M.trim, 0, 0, d / 2, .76, .46, d, .02, soft);
    cylinder(M.dark, -.13, 0, d + .009, .15, .016, { axis: 'z', seg: 12, res: 10 });
    cylinder(M.steel, -.13, 0, d + .021, .043, .016, { axis: 'z', seg: 8, res: 10 });
    for (let i = 0; i < 4; i++) {
      const p = box(M.steel, -.13, 0, d + .021, .26, .016, .012);
      transform(p, { rotZ: i * 45, about: [-.13, 0, d + .021] });
    }
    for (let i = 0; i < 4; i++) box(M.steel, .23, -.12 + i * .08, d + .010, .15, .018, .014);
  });
}

function services(M, row, shell, rearDoor, extended) {
  const rear = shell.min[2], left = shell.min[0], right = shell.max[0], top = shell.max[1];
  airConditioner(M, right - .66, 1.26, rear, rear + row.d / 2);
  box(M.trim, right - .25, .68, rear - .027, .04, 1.04, .054);
  for (const x of [left + .15, right - .10]) {
    cylinder(M.accent, x, top / 2, rear - .045, .027, top - .12, { seg: 8, res: 20 });
    for (const y of [.38, top - .30]) box(M.steel, x, y, rear - .028, .07, .04, .056);
    box(M.accent, x, .12, rear - .062, .054, .054, .09);
    box(M.accent, x, top - .045, rear - .025, .054, .054, .10);
    const roofRear = -row.d / 2 + (extended ? .055 : .035), pipeZ = rear - .045;
    box(M.accent, x, top - (extended ? .05 : .115), (roofRear + pipeZ) / 2,
      .054, .054, pipeZ - roofRear + .025);
    if (extended) box(M.accent, x, top - .075, roofRear, .054, .15, .054);
  }
  // Gutters overlap the existing eave/parapet edges by a few millimetres.
  box(M.accent, (left + right) / 2, top - (extended ? .0275 : .0875),
    -row.d / 2 + (extended ? .055 : .035), right - left + .10, .055, .055);
  const x = middle(rearDoor, 0), dz = rearDoor.box.min[2];
  box(M.base, x, .06, (dz - row.d / 2) / 2, .83, .12, dz + row.d / 2 - .012);
  label(M, 'service', x, 1.39, dz - .006, .54, .10, '-z');
  lamp(M, x + .52, 1.63, rear, '-z');
  box(M.wood, right - 1.35, 1.12, rear - .035, .29, .27, .07);
  box(M.dark, right - 1.35, 1.18, rear - .075, .21, .025, .009);
  label(M, 'delivery', right - 1.35, 1.065, rear - .078, .22, .10, '-z');
  if (extended) {
    const tx = right - .72, tz = rear + .73, floor = 4.26;
    box(M.steel, tx, floor + .04, tz, .70, .08, .70);
    cylinder(M.sky, tx, floor + .43, tz, .28, .70, { seg: 12, res: 10 });
    for (const y of [floor + .14, floor + .68]) cylinder(M.steel, tx, y, tz, .292, .034, { seg: 12, res: 10 });
    cylinder(M.accent, tx, floor + .80, tz, .30, .04, { seg: 12, res: 10 });
    box(M.steel, tx + .40, floor - .01, tz, .05, .67, .05);
    rod(M.steel, [tx + .26, floor + .30, tz], [tx + .40, floor + .30, tz], .025);
  } else {
    const vx = right * .53, vz = rear + .74, bottom = 2.90;
    box(M.steel, vx, bottom + .105, vz, .24, .21, .24);
    box(M.accent, vx, bottom + .225, vz, .34, .04, .34);
    for (let i = 0; i < 3; i++) box(M.dark, vx, bottom + .06 + i * .045, vz - .124, .18, .018, .012);
  }
}

function hipSeams(M, roof) {
  const b = roof.box, center = middle(roof, 2), halfRidge = span(roof, 0) / 4;
  const rise = span(roof, 1);
  // Thin standing seams lie on the original front/back hip planes. They stop
  // before the ridge, retaining its exact original height and roof silhouette.
  for (let i = -2; i <= 2; i++) for (const side of [-1, 1]) {
    const edge = side < 0 ? b.min[2] : b.max[2], run = Math.abs(edge - center);
    const x = i * halfRidge * .40;
    const z0 = edge - side * .07, z1 = center + side * .11;
    const surface = z => b.max[1] - Math.abs(z - center) / run * rise + .004;
    rod(M.accent, [x, surface(z0), z0], [x, surface(z1), z1], .006, 4);
  }
}

function ensureBounds(row) {
  const origin = [-row.w / 2, 0, -row.d / 2], target = [row.w, row.h, row.d];
  const parts = allParts(), solid = parts.filter(p => !p.decal);
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...solid.map(p => p.box.min[k])), max = Math.max(...solid.map(p => p.box.max[k]));
    if (Math.abs(min - origin[k]) > .0001 || Math.abs(max - origin[k] - target[k]) > .0001) {
      throw Error(`bld091 axis ${k} outside exact catalog bounds: ${min}..${max}`);
    }
  }
  // Snap float32 rounding at existing original extremes only. Nothing is scaled.
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => {
      const k = i % 3;
      if (Math.abs(v - origin[k]) < .00002) return origin[k];
      if (Math.abs(v - origin[k] - target[k]) < .00002) return origin[k] + target[k];
      return v;
    });
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error('bld091 point budget exceeded: ' + points);
}

export default async function make(row) {
  const { M, materials, extended, seafood, original } = palette(row), source = sourceParts(row);
  const shell = source[1].box;
  const green = p => near(p.color[0], .1384);
  const sign = source.find(p => green(p) && p.box.min[1] > 2);
  const canopy = source.find(p => p.sourceMaterial === 1 && span(p, 0) > 4 && p.box.min[2] > 0 &&
    p.box.min[1] > 1.8 && p.box.max[1] < 2.4);
  const sideCanopy = extended ? source.find(p => p.sourceMaterial === 1 && near(p.color[0], .4851) && span(p, 0) < 1) : null;
  const stall = source.find(p => p.sourceMaterial === 1 && near(p.color[0], .6172) &&
    span(p, 0) > 1 && p.box.min[1] > .09 && p.box.max[1] < .66);
  const rearDoor = source.find(p => green(p) && p.box.min[2] < shell.min[2] && p.box.max[1] < 2);
  const panes = [];
  for (const [index, p] of source.entries()) {
    const b = p.box;
    // Relocate the whole original front entry to its catalog navigation point.
    if (b.min[0] >= row.entrance.x - .46 && b.max[0] <= row.entrance.x + .46 &&
        b.min[2] > shell.max[2] && b.max[1] < 1.8) continue;
    // The generic sign fish is replaced by a Korean shop-name drawing. The
    // counter's original fish emblem remains, with its separate eye geometry.
    if (p.sourceMaterial === 2 && b.min[1] > 2 && !near(p.color[0], .3467)) continue;
    if (near(p.color[0], .8632)) p.material = b.min[1] > 4.1 && span(p, 1) < .4 ? M.trim : M.wall;
    else if (near(p.color[0], .9473)) p.material = M.trim;
    else if (near(p.color[0], .5776)) p.material = M.base;
    else if (green(p)) p.material = M.accent;
    else if (near(p.color[0], .6172)) p.material = M.wood;
    else if (near(p.color[0], .6584)) p.material = M.gold;
    else p.material = original(p);
    if (p === sign) p.material = M.sign;
    if (index === 0) {
      p.positions = p.positions.map((v, i) => i % 3 === 1 && Math.abs(v - .02) < .001 ? 0 : v);
      p.box = bounds(p.positions);
    }
    allParts().push(p);
    if (p.sourceMaterial === 2 && near(p.color[0], .3467)) panes.push(p);
  }
  entrance(M, row, shell);
  canopyDetails(M, canopy, sideCanopy, extended);
  signDetails(M, row, sign, canopy, shell, seafood, extended);
  for (const pane of panes) windowDisplay(M, pane, seafood);
  shutterHousings(M, panes, shell);
  marketStall(M, stall, source, seafood);
  // A washable wall finish and a few small street objects fit inside the
  // existing footprint; the original foundation is the only building slab.
  box(M.tile, (shell.min[0] + shell.max[0]) / 2, .30, shell.max[2] + .006,
    shell.max[0] - shell.min[0], .24, .012);
  bench(M, shell.max[0] - .63, row.d / 2 - .22);
  plant(M, shell.max[0] - .14, row.d / 2 - .17, 0, .73);
  menu(M, row.entrance.x + .73, row.d / 2 - .18, seafood);
  bin(M, shell.min[0] + .18, row.d / 2 - .18);
  if (extended) {
    const pane = panes.find(p => p.box.min[1] > 3);
    const px = middle(pane, 0), pz = shell.max[2] + .11;
    // A planter sits on the original upper sill, attached to the wall.
    box(M.clay, px, 3.23, pz, .62, .14, .18);
    for (const s of [-1, 1]) box(M.steel, px + s * .23, 3.18, shell.max[2] + .07, .035, .16, .14);
    for (let i = 0; i < 4; i++) box(i % 2 ? M.mint : M.leaf, px + (i - 1.5) * .13, 3.36, pz, .10, .16, .10);
  }
  services(M, row, shell, rearDoor, extended);
  if (!extended) hipSeams(M, source.find(p => p.positions.length === 42));
  ensureBounds(row);
  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}
