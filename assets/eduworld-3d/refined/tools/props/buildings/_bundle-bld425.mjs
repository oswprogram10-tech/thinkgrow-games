import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { face, local, atlas, gable, foliage, omitBuriedFaces } from './_bundle-bld425-geometry.mjs';
import { bundleTextures } from './_bundle-bld425-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

function form(row, kind) {
  const ornate = kind === 2, corner = kind === 4;
  return { cx: corner ? -.275 : 0, cz: [-.095, -.2875, -.285, -.07][kind - 1],
    bw: ornate || corner ? 4 : 3.1, bd: 3.5, wallTop: ornate ? 5.68 : 4.48,
    wallHeight: ornate ? 5.5 : 4.3, windowStep: ornate ? 5.5 / 3 : 4.3 / 3,
    frontPaneW: ornate || corner ? .64 : .589, frontPaneH: ornate ? .78 : .7166667,
    kind, ornate, corner, catalog: [[3.6, 4.19, 5.2], [4.5, 4.575, 6.4], [3.5, 4.56, 5.5983], [5.05, 4.24, 5.2]][kind - 1] };
}

function window(M, x, bottom, z, w, h, facing, life = 0) {
  local(x, bottom + h / 2, z, facing, () => {
    // The source panes project 5.9–9.5 cm from the wall. Independent 6.5 cm
    // surround rails, 3.5 cm muntins and the original 7 cm sill stay separate.
    box(M.glass, 0, 0, .077, w, h, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 + .0325), 0, .03, .065, h + .13, .075);
      box(M.trim, 0, s * (h / 2 + .0325), .03, w, .065, .075);
    }
    box(M.trim, 0, 0, .103, .035, h, .024);
    box(M.trim, 0, -h / 15, .103, w, .035, .024);
    box(M.trim, 0, -h / 2 - .07, .09, w + .22, .07, .19);
    if (life) {
      // Small linen edges and ceramics sit inside the outer muntins. Most of
      // each original flat green pane remains clear, without reflection noise.
      for (const s of [-1, 1]) decal(life % 2 ? M.linen : M.curtain, s * (w / 2 - .025), .018, .097, .045, h - .04, '+z');
      if (life > 1) {
        decal(M.pot, w * .23, -h / 2 + .065, .098, .085, .105, '+z');
        face(M.leaf, [[w * .23 - .062, -h / 2 + .12, .099], [w * .23 - .055, -h / 2 + .21, .099],
          [w * .23 + .005, -h / 2 + .24, .099], [w * .23 + .065, -h / 2 + .18, .099], [w * .23 + .04, -h / 2 + .12, .099]]);
      }
    }
  });
}

function flatRoof(M, x, z, w, d, y) {
  box(M.roof, x, y + .065, z, w + .4, .13, d + .4);
  for (const s of [-1, 1]) {
    box(M.parapet, x + s * (w / 2 + .2), y + .14, z, .1, .28, d + .4);
    box(M.parapet, x, y + .14, z + s * (d / 2 + .2), w + .4, .28, .1);
  }
}

function tube(material, x, y, z, radius, length, axis = 'y', seg = 8) {
  const p = cylinder(material, x, y, z, radius, length, { axis, seg, res: 10 });
  // Correct the kit's mirrored winding for a cylinder facing along z locally.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function bench(M, x, z, w = .68) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * w * .36, .175, z, .045, .35, .23);
    box(M.iron, x + s * w * .36, .44, z - .092, .035, .28, .035);
  }
  for (const dz of [-.075, 0, .075]) box(M.wood, x, .365, z + dz, w, .045, .06, { uv: .65 });
  for (const yy of [.47, .55]) box(M.wood, x, yy, z - .105, w, .06, .03, { uv: .65 });
}

function plant(M, x, z, size = 1) {
  tube(M.pot, x, .105 * size, z, .105 * size, .21 * size);
  tube(M.trim, x, .217 * size, z, .114 * size, .035 * size);
  box(M.wood, x, .32 * size, z, .018, .23 * size, .018);
  foliage(M.leaf, x, .39 * size, z, .17 * size, .16 * size, .13 * size);
  foliage(M.leafLight, x + .05 * size, .48 * size, z, .11 * size, .12 * size, .10 * size);
}

function flowerBox(M, x, bottom, z, width) {
  box(M.pot, x, bottom - .13, z + .155, width, .18, .16);
  box(M.trim, x, bottom - .025, z + .155, width + .04, .035, .18);
  for (const s of [-1, 1]) box(M.iron, x + s * width * .33, bottom - .18, z + .09, .035, .14, .18);
  for (let i = 0; i < 4; i++) {
    const xx = x - width * .35 + i * width * .7 / 3;
    foliage(M.leaf, xx, bottom + .025, z + .17, .10, .10, .07);
    foliage(i % 2 ? M.blossom : M.butter, xx + .025, bottom + .11, z + .18, .045, .045, .035);
  }
}

function entry(M, f, row) {
  const x = row.entrance.x, front = f.cz + f.bd / 2;
  // All four supplied interaction markers stand exactly 10 cm outside the
  // catalog's +z extent. The threshold ends on that extent, directly in front
  // of the marker, rather than enlarging or shifting the centred footprint.
  const edge = row.entrance.z - .1, doorFront = edge - .055;
  const frameW = f.kind === 3 ? .76 : .88, leafW = frameW - .16;
  const start = front + .025, depth = doorFront - start;
  const solids = [];
  for (const s of [-1, 1]) {
    solids.push(box(M.door, x + s * (frameW / 2 - .035), .89, start + depth / 2, .07, 1.42, depth));
    box(M.trim, x + s * (frameW / 2 - .035), .94, doorFront + .004, .07, 1.52, .08);
  }
  box(M.door, x, 1.64, start + depth / 2, frameW, .12, depth + .045);
  box(M.trim, x, 1.66, doorFront + .004, frameW, .08, .08);
  box(M.door, x, .88, doorFront - .03, leafW, 1.40, .06);
  // Panel mouldings, a brass letter slot, a knocker and a real lever handle.
  for (const xx of [-leafW * .30, 0, leafW * .30]) box(M.woodDark, x + xx, .88, doorFront + .007, .016, 1.20, .012);
  for (const yy of [.30, .78, 1.46]) box(M.woodDark, x, yy, doorFront + .010, leafW - .10, .025, .014);
  box(M.brass, x, .76, doorFront + .022, .20, .038, .018);
  box(M.iron, x, .762, doorFront + .033, .16, .010, .008);
  box(M.brass, x + leafW * .32, .90, doorFront + .028, .025, .14, .025);
  box(M.brass, x + leafW * .27, .92, doorFront + .041, .09, .022, .018);
  tube(M.brass, x, 1.15, doorFront + .024, .033, .015, 'z', 10);
  box(M.stone, x, .04, edge - .20, .90, .08, .40);
  box(M.trim, x, .11, edge - .12, .84, .06, .24);
  box(M.trim, x, .16, edge - .09, .84, .04, .18);
  box(M.iron, x, .184, edge - .12, .56, .008, .10);

  const signZ = f.ornate ? f.cz + 2.567 : doorFront - .01;
  const signY = f.ornate ? 1.72 : 1.845;
  const signW = f.kind === 3 ? 1.12 : 1.36;
  if (!f.ornate) {
    for (const s of [-1, 1]) box(M.iron, x + s * .30, 1.735, doorFront - .065, .025, .20, .14);
  }
  box(M.door, x, signY, signZ - .025, signW + .05, .205, .05);
  atlas(M.art, x, signY, signZ + .003, signW, .18, [0, (f.kind - 1) * 48, 208, 44]);

  const plateX = x - frameW / 2 - .17;
  box(M.door, plateX, 1.49, front + .023, .25, .19, .046);
  atlas(M.art, plateX, 1.49, front + .049, .225, .17, [212, (f.kind - 1) * 48, 44, 44]);
  roundedBox(M.door, plateX, .74, front + .07, .24, .27, .14, .018, { seg: 1, res: 10 });
  atlas(M.art, plateX, .75, front + .144, .20, .135, [172, 196, 84, 56]);
  box(M.brass, plateX, .86, front + .146, .18, .013, .012);
  box(M.brass, x - frameW / 2 - .045, 1.16, front + .015, .048, .11, .03);
  tube(M.iron, x - frameW / 2 - .045, 1.18, front + .036, .013, .012, 'z');

  const lx = x + (f.kind === 3 ? -1 : 1) * (frameW / 2 + .14);
  box(M.iron, lx, 1.83, front + .033, .10, .23, .066);
  box(M.iron, lx, 1.91, front + .108, .025, .025, .15);
  box(M.lamp, lx, 1.77, front + .15, .115, .19, .10);
  for (const yy of [1.655, 1.88]) box(M.iron, lx, yy, front + .15, .15, .035, .14);
  return solids;
}

function awning(M, x, bottom, z, width, ornate) {
  const angle = 14, yy = bottom + .91;
  const slab = box(ornate ? M.door : M.awning, x, yy, z + .105, width, .035, .25);
  transform(slab, { rotX: angle, about: [x, yy, z + .105] });
  for (let i = 0; i < 5; i++) {
    const xx = x - width / 2 + (i + .5) * width / 5;
    const stripe = box(M.trim, xx, yy + .02, z + .105, width / 10, .005, .25);
    transform(stripe, { rotX: angle, about: [x, yy, z + .105] });
  }
  box(ornate ? M.door : M.awning, x, yy - .055, z + .23, width, .07, .024);
}

function utilities(M, f, row) {
  const back = f.cz - f.bd / 2, left = f.cx - f.bw / 2;
  // Rear wall utilities fit inside the original 25 cm parapet projection.
  const ax = f.cx + f.bw * .20, ay = f.ornate ? 2.02 : 1.95, az = back - .098;
  for (const s of [-1, 1]) box(M.iron, ax + s * .23, ay - .235, back - .085, .035, .035, .17);
  roundedBox(M.utility, ax, ay, az, .64, .42, .19, .02, { seg: 1, res: 10 });
  tube(M.iron, ax - .11, ay, az - .101, .145, .012, 'z', 12);
  tube(M.utility, ax - .11, ay, az - .110, .045, .012, 'z');
  for (let i = 0; i < 5; i++) box(M.utility, ax - .11, ay - .12 + i * .06, az - .116, .27, .012, .012);
  for (let i = 0; i < 4; i++) box(M.iron, ax + .23, ay - .11 + i * .065, az - .101, .10, .012, .012);
  box(M.pipe, ax + .29, ay - .41, back - .026, .035, .43, .05);
  for (const sx of [-1, 1]) {
    const px = f.cx + sx * (f.bw / 2 - .09), pz = back - .085;
    tube(M.pipe, px, (f.wallTop + .18) / 2, pz, .025, f.wallTop - .18);
    tube(M.pipe, px, .18, back - .11, .025, .13, 'z');
    for (let y = .40; y < f.wallTop; y += 1.2) box(M.utility, px, y, back - .045, .07, .025, .09);
    box(M.pipe, px, f.wallTop - .02, back - .025, .05, .05, .17);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.cx - .31 + i * .34, bz = back - .12;
    roundedBox(i ? M.iron : M.bin, bx, .205, bz, .27, .41, .21, .012, { seg: 1, res: 10 });
    box(M.iron, bx, .425, bz, .29, .035, .23);
    atlas(M.art, bx, .25, bz - .108, .19, .12, [i ? 86 : 0, 196, 82, 56], '-z');
  }
  if (f.kind !== 3) {
    const tx = f.cx + f.bw * .25, tz = f.cz - .35, floor = f.wallTop + .13;
    box(M.iron, tx, floor + .03, tz, .46, .06, .46);
    tube(M.utility, tx, floor + .23, tz, .205, .34, 'y', 10);
    for (const y of [floor + .09, floor + .37]) tube(M.pipe, tx, y, tz, .213, .028, 'y', 10);
    tube(M.utility, tx, floor + .415, tz, .22, .05, 'y', 10);
    box(M.pipe, tx + .25, floor + .18, tz, .09, .035, .035);
    box(M.pipe, tx + .285, floor + .10, tz, .035, .19, .035);
  } else {
    const vz = -1.85, base = 4.48 + (vz + 2.235) / 1.95 * 1.05;
    tube(M.iron, .65, base + .07, vz, .055, .16);
    tube(M.utility, .65, base + .16, vz, .08, .035);
  }
  // A pair of electrical boxes and tidy conduits reads on the unadorned rear.
  box(M.utility, f.cx - .76, 1.86, back - .035, .22, .27, .07);
  box(M.pipe, f.cx - .76, 1.34, back - .026, .025, .78, .035);
}

export default async function make(row) {
  const kind = Number(row.short.match(/(\d+)$/)[1]), f = form(row, kind);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.94, .86, .68, 1] : [[.57, .302, .211, 1], [], [.61, .305, .205, 1], [.57, .278, .195, 1]][kind - 1]);
  add('trim', [.98, .91, .75, 1]); add('parapet', [.94, .86, .68, 1]);
  add('stone', [.66, .57, .415, 1]); add('roof', [.12214, .17789, .20156, 1]);
  add('door', [[.1384, .2623, .227, 1], [.105, .215, .19, 1], [.085, .195, .235, 1], [.16, .25, .205, 1]][kind - 1]);
  add('glass', [.3467, .6240, .5583, 1]); add('woodDark', [.38, .23, .09, 1]);
  add('wood', [1, 1, 1, 1], { texture: 1 }); add('brick', [.90, .78, .69, 1], { texture: 2 });
  add('brass', rgb(P.brass, .78)); add('iron', [.095, .135, .135, 1]);
  add('pipe', [.20, .30, .28, 1]); add('utility', rgb(P.warmGrey, .85));
  add('pot', [.485, .159, .089, 1]); add('leaf', [.20, .35, .15, 1]);
  add('leafLight', rgb(P.sage, .73)); add('blossom', rgb(kind === 3 ? P.blush : P.peach));
  add('butter', rgb(P.butter)); add('linen', rgb(P.ivory)); add('curtain', rgb(kind === 4 ? P.peach : P.lilac));
  add('lamp', rgb(P.butter)); add('awning', rgb(kind === 4 ? P.clay : P.sage, .60));
  add('bin', [.15, .34, .27, 1]); add('art', [1, 1, 1, 1], { texture: 0 });

  const solids = [], front = f.cz + f.bd / 2, back = f.cz - f.bd / 2;
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  solids.push(box(M.wall, f.cx, .18 + f.wallHeight / 2, f.cz, f.bw, f.wallHeight, f.bd));
  if (kind === 3) gable(M, 0, f.cz, 3.5, 3.9, 4.48, 1.05, row.h);
  else flatRoof(M, f.cx, f.cz, f.bw, f.bd, f.wallTop);

  // Original front bands at 95 cm spacing, plus the ornate terrace's pilasters.
  const bands = f.ornate ? 6 : 5;
  for (let i = 0; i < bands; i++) box(M.trim, f.cx, .24 + i * .95, front + .075, f.bw + .08, .08, .12);
  if (f.ornate) for (const s of [-1, 1]) box(M.trim, s * 1.9, 2.95, front + .08, .13, 5.5, .17);
  if (f.ornate) for (let i = 0; i < 13; i++) {
    box(M.trim, -1.86 + i * .31, f.wallTop - .045, front + .085, .085, .09, .12);
  }

  const wx = f.bw * .28;
  for (let floor = 0; floor < 3; floor++) {
    const bottom = .795 + floor * f.windowStep;
    for (const s of [-1, 1]) window(M, f.cx + s * wx, bottom, front, f.frontPaneW, f.frontPaneH, '+z', floor === 1 ? 3 : 1);
    for (const s of [-1, 1]) for (const z of [f.cz - .945, f.cz + .945]) {
      // Lower rear windows on this face are hidden inside the original wing.
      if (f.corner && s > 0 && z < f.cz && floor < 2) continue;
      window(M, f.cx + s * f.bw / 2, bottom, z, .60, .70, s > 0 ? '+x' : '-x', floor === 2 ? 1 : 0);
    }
  }
  const rearW = Math.min(.60, f.bw * .19);
  for (const s of [-1, 1]) window(M, f.cx + s * f.bw * .25, .895, back, rearW, .65, '-z', 2);

  // Original full-height chimney and its cream cap, including the mostly hidden
  // source chimney on the gabled house. Its radius/height are not enlarged.
  box(M.brick, f.cx - .70, f.wallTop + .22, f.cz - .70, .35, .80, .40, { uv: .50 });
  box(M.trim, f.cx - .70, f.wallTop + .67, f.cz - .70, .47, .10, .50);

  if (f.ornate) {
    box(M.wood, 0, .135, front + .35, 1.5, .13, .70, { uv: .7 });
    for (const s of [-1, 1]) box(M.woodDark, s * .65, .975, front + .62, .09, 1.55, .09);
    // Keep a 5 mm clean offset between the fascia and its name plaque.
    gable(M, 0, front + .35, 1.7, .86, 1.75, .35, 2.1683, .07);
  }
  if (kind === 3) {
    solids.push(box(M.parapet, .7, 1.525, 1.765, 1.15, 2.65, .65));
    window(M, .7, .765, 2.095, .75, .90, '+z', 2);
    window(M, .7, 2.165, 2.095, .75, .70, '+z', 3);
    for (const bottom of [.765, 2.165]) window(M, 1.275, bottom, 1.76, .27, .61, '+x', 1);
    gable(M, .7, 1.765, 1.3, .90, 2.90, .70, 3.6683);
  }
  if (f.corner) {
    box(M.stone, 1.375, .10, -.87, 1.95, .16, 2.15);
    solids.push(box(M.wall, 1.375, 1.98, -.87, 1.80, 3.60, 2.0));
    flatRoof(M, 1.375, -.87, 1.80, 2, 3.78);
    for (let floor = 0; floor < 2; floor++) for (const z of [-1.41, -.33]) window(M, 2.275, .795 + floor * 1.8, z, .40, .70, '+x', 2);
    for (const x of [.925, 1.825]) window(M, x, .895, -1.87, .342, .65, '-z', 1);
    // The wing's second original door remains a real framed, panelled door.
    box(M.trim, 1.375, .94, .19, .70, 1.52, .08);
    box(M.door, 1.375, .88, .255, .54, 1.40, .06);
    for (const dx of [-.17, 0, .17]) box(M.woodDark, 1.375 + dx, .88, .294, .016, 1.20, .012);
    box(M.brass, 1.54, .9, .312, .025, .13, .03);
    box(M.stone, 1.375, .04, .31, .90, .08, .28);
    box(M.trim, 1.375, .10, .43, .90, .08, .28);
  }

  solids.push(...entry(M, f, row));
  awning(M, f.cx - wx, .795, front, f.frontPaneW + .23, f.ornate);
  for (const s of [-1, 1]) flowerBox(M, f.cx + s * wx, .795 + f.windowStep, front, f.frontPaneW + .06);
  bench(M, f.cx - wx - (f.ornate ? .13 : 0), Math.min(front + .30, row.d / 2 - .14));
  plant(M, f.cx + f.bw / 2 - .16, Math.min(front + .29, row.d / 2 - .15), .90);
  utilities(M, f, row);

  omitBuriedFaces(solids);
  // Original dimensions are measured in metres. Preserve their exact centered
  // extents when the catalog row is passed to the shared family script.
  const scale = [row.w / f.catalog[0], row.h / f.catalog[2], row.d / f.catalog[1]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] *= scale[i % 3];
    for (const key of ['min', 'max']) p.box[key] = p.box[key].map((v, k) => v * scale[k]);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
