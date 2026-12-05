import { allParts, box, roundedBox, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { local, atlas, face, foliage, tube, omitBuriedFaces } from './_bundle-bld431-geometry.mjs';
import { bundleTextures } from './_bundle-bld431-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measured source plans, including the offset upper room and unequal connected
// wings. Flat roofs, 10 cm parapets, slit windows and viga diameters are retained.
function form(row, kind) {
  const block = (x, z, w, d, bottom, height, floors = 1, door = true) =>
    ({ x, z, w, d, bottom, height, floors, door, top: bottom + height });
  const blocks = [
    [block(0, -.095, 3.4, 3, .18, 1.9)],
    [block(0, -.07, 3.4, 3, .18, 1.9), block(-.3, -.67, 2.4, 1.9, 2.2, 1.65)],
    [block(0, -1.8, 6, 1.4, .15, 2), block(-2.3, .7, 1.4, 3.6, .15, 2, 1, false),
      block(2.3, .7, 1.4, 3.6, .15, 2, 1, false)],
    [block(-.5, -.02, 3.4, 3, .18, 1.9), block(1.9, .48, 2.2, 2.3, .18, 2.9, 2),
      block(-2.1, -.82, 1.8, 2, .18, 2.5, 2)]
  ][kind - 1];
  return { kind, blocks, catalog: [[3.9, 3.69, 2.36], [3.9, 3.74, 4.13], [6.5, 5.5, 2.43], [6.5, 4.14, 3.36]][kind - 1] };
}

function roof(M, b) {
  const { x, z, w, d, top } = b;
  box(M.roof, x, top + .065, z, w + .4, .13, d + .4);
  // The four rails butt together, avoiding coplanar overlaps at roof corners.
  for (const s of [-1, 1]) {
    box(M.parapet, x + s * (w / 2 + .2), top + .14, z, .1, .28, d + .5);
    roundedBox(M.parapet, x, top + .14, z + s * (d / 2 + .2), w + .3, .28, .1, .012, { seg: 1, res: 10 });
  }
}

function window(M, x, y, z, facing, life = 0) {
  local(x, y, z, facing, () => {
    // Original outer dimensions .31 x .49; the original .20 x .38 dark pane
    // remains flat glass. Fine curtains and a ceramic silhouette sit within it.
    const outer = [[-.155, -.24], [.155, -.24], [.155, .25], [-.155, .25]];
    const inner = [[-.10, -.19], [.10, -.19], [.10, .19], [-.10, .19]];
    const at = (p, z) => [...p, z];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(M.frame, [at(outer[i], .0575), at(outer[j], .0575), at(inner[j], .0575), at(inner[i], .0575)]);
      face(M.frame, [at(outer[i], .0575), at(outer[i], 0), at(outer[j], 0), at(outer[j], .0575)]);
      face(M.frame, [at(inner[i], .0575), at(inner[j], .0575), at(inner[j], 0), at(inner[i], 0)]);
    }
    box(M.glass, 0, 0, .070, .20, .38, .025);
    box(M.frame, 0, -.257, .065, .34, .035, .12);
    box(M.woodDark, 0, -.068, .092, .20, .012, .012);
    if (life) {
      for (const s of [-1, 1]) decal(life % 2 ? M.linen : M.curtain, s * .084, .008, .085, .024, .32, '+z');
      if (life > 1) {
        decal(M.pot, .025, -.135, .087, .055, .07, '+z');
        face(M.leaf, [[-.011, -.10, .088], [-.029, -.055, .088], [.015, -.02, .088],
          [.055, -.065, .088], [.052, -.10, .088]]);
      }
    }
  });
}

function windows(M, b, f, index) {
  const { x, z, w, d, bottom, height, floors } = b;
  const front = z + d / 2, back = z - d / 2;
  for (let floor = 0; floor < floors; floor++) {
    const y = bottom + .79 + floor * height / floors;
    if (b.door || f.kind !== 3) for (const s of [-1, 1]) {
      let wx = x + s * w * .28;
      if (index === 0 && (f.kind === 1 || f.kind === 2) && s > 0) wx = 1.26;
      if (index === 0 && f.kind === 4 && s > 0) wx = .53;
      if (f.kind === 4 && index === 2) continue;
      window(M, wx, y, front, '+z', floor ? 1 : 3);
    }
    for (const s of [-1, 1]) for (const zz of [z - d * .27, z + d * .27])
      window(M, x + s * w / 2, y, zz, s > 0 ? '+x' : '-x', floor ? 2 : 1);
  }
  for (const s of [-1, 1]) window(M, x + s * w * .25, bottom + .89, back, '-z', 2);
}

function nameplate(M, x, y, z, kind, width = 1.24, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.woodDark, 0, 0, .025, width + .05, .205, .05);
    atlas(M.art, 0, 0, .053, width, .18, [0, (kind - 1) * 48, 208, 44]);
  });
}

function entry(M, x, bottom, wallZ, doorFront, width = .72, height = 1.4) {
  const outer = width + .16, top = bottom + height, start = wallZ - .015;
  const depth = doorFront - start, solids = [];
  for (const s of [-1, 1]) {
    solids.push(box(M.door, x + s * (outer / 2 - .04), bottom + height / 2, start + depth / 2, .08, height, depth));
    box(M.trim, x + s * (outer / 2 - .04), bottom + (height + .12) / 2, doorFront - .012, .08, height + .12, .08);
  }
  box(M.door, x, top + .045, start + depth / 2, outer, .09, depth);
  box(M.trim, x, top + .08, doorFront - .012, outer, .08, .08);
  box(M.door, x, bottom + height / 2, doorFront - .03, width, height, .06);
  for (const dx of [-.31, 0, .31]) box(M.doorEdge, x + dx * width, bottom + height / 2, doorFront + .008, .018, height - .20, .016);
  for (const yy of [bottom + .10, bottom + height * .48, top - .10])
    box(M.doorEdge, x, yy, doorFront + .010, width - .12, .025, .02);
  box(M.brass, x + width * .30, bottom + height * .54, doorFront + .021, .025, .13, .025);
  box(M.brass, x + width * .25, bottom + height * .55, doorFront + .030, .09, .018, .018);
  box(M.brass, x, bottom + height * .78, doorFront + .018, .18, .028, .016);
  box(M.iron, x, bottom + height * .78, doorFront + .028, .145, .008, .006);
  return solids;
}

function steps(M, x, edge, bottom = 0) {
  box(M.stone, x, bottom + .04, edge - .14, .9, .08, .28);
  box(M.trim, x, bottom + .10, edge - .20, .86, .08, .28);
  box(M.trim, x, bottom + .16, edge - .10, .80, .04, .18);
  box(M.iron, x, bottom + .185, edge - .10, .58, .01, .13);
}

function lamp(M, x, y, wallZ) {
  box(M.iron, x, y + .02, wallZ + .025, .09, .18, .05);
  box(M.iron, x, y + .09, wallZ + .085, .023, .025, .13);
  roundedBox(M.lamp, x, y - .025, wallZ + .14, .105, .14, .09, .012, { seg: 1, res: 10 });
  for (const yy of [y - .11, y + .065]) box(M.iron, x, yy, wallZ + .14, .14, .025, .13);
}

function mailbox(M, x, wallZ, kind) {
  box(M.door, x, 1.30, wallZ + .025, .24, .18, .05);
  atlas(M.art, x, 1.30, wallZ + .053, .22, .16, [212, (kind - 1) * 48, 44, 44]);
  roundedBox(M.door, x, .69, wallZ + .070, .24, .26, .14, .016, { seg: 1, res: 10 });
  atlas(M.art, x, .69, wallZ + .144, .19, .13, [172, 196, 84, 56]);
  box(M.brass, x, .79, wallZ + .148, .17, .013, .014);
}

function vigas(M, b) {
  for (let i = 0; i < 8; i++) {
    const x = b.x - 1.5 + i * .4, z = b.z + b.d / 2 + .075;
    tube(M.woodDark, x, 1.88, z, .055, .45, 'z', 6);
    decal(M.endGrain, x, 1.88, z + .228, .045, .012, '+z');
  }
}

function awning(M, x, y, z, width = .46, facing = '+z') {
  local(x, y, z, facing, () => {
    const p = box(M.awning, 0, .01, .105, width, .028, .24);
    transform(p, { rotX: 12, about: [0, .01, .105] });
    for (const xx of [-.28, 0, .28]) {
      const stripe = box(M.trim, xx * width, .027, .105, width * .12, .006, .24);
      transform(stripe, { rotX: 12, about: [0, .01, .105] });
    }
    box(M.awning, 0, -.045, .222, width, .065, .025);
    for (const s of [-1, 1]) box(M.iron, s * width * .38, -.03, .04, .025, .10, .08);
  });
}

function bench(M, x, z, y = 0, facing = '+z', width = .68) {
  local(x, y, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * width * .35, .15, 0, .045, .30, .20);
      box(M.iron, s * width * .35, .37, -.085, .035, .28, .035);
    }
    for (const dz of [-.07, 0, .07]) box(M.wood, 0, .32, dz, width, .045, .06, { uv: .5 });
    for (const yy of [.405, .49]) box(M.wood, 0, yy, -.10, width, .06, .035, { uv: .5 });
  });
}

function plant(M, x, z, size = 1, bottom = 0, flowers = false) {
  tube(M.pot, x, bottom + .10 * size, z, .105 * size, .20 * size);
  tube(M.trim, x, bottom + .205 * size, z, .114 * size, .03 * size);
  tube(M.soil, x, bottom + .223 * size, z, .09 * size, .008 * size);
  box(M.woodDark, x, bottom + .32 * size, z, .018, .20 * size, .018);
  foliage(M.leaf, x, bottom + .36 * size, z, .14 * size, .14 * size, .12 * size);
  foliage(M.leafLight, x + .045 * size, bottom + .46 * size, z, .09 * size, .12 * size, .09 * size);
  if (flowers) for (const s of [-1, 1]) foliage(M.blossom, x + s * .075 * size, bottom + .49 * size, z + .035 * size, .04 * size, .04 * size, .035 * size);
}

function herbBox(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    for (const s of [-1, 1]) box(M.iron, s * .13, -.13, .07, .025, .10, .14);
    box(M.pot, 0, -.10, .14, .40, .13, .17);
    box(M.trim, 0, -.025, .14, .43, .025, .19);
    for (const s of [-1, 1]) {
      foliage(M.leaf, s * .105, .02, .15, .09, .07, .07);
      foliage(M.blossom, s * .105 + .025, .085, .15, .032, .032, .028);
    }
  });
}

function ladder(M, x, front, edge) {
  const bottom = .10, top = 2.60, bz = edge - .055, tz = front + .285;
  const angle = Math.atan2(tz - bz, top - bottom) * 180 / Math.PI;
  for (const s of [-1, 1]) {
    const p = tube(M.woodDark, x + s * .22, (bottom + top) / 2, (bz + tz) / 2, .039,
      Math.hypot(top - bottom, tz - bz), 'y');
    transform(p, { rotX: angle, about: [x + s * .22, (bottom + top) / 2, (bz + tz) / 2] });
  }
  for (let i = 0; i < 10; i++) {
    const y = .29 + i * .25, z = bz + (tz - bz) * (y - bottom) / (top - bottom);
    tube(M.woodLight, x, y, z, .028, .44, 'x');
  }
  for (const y of [.65, 1.65]) for (const s of [-1, 1]) {
    const zz = bz + (tz - bz) * (y - bottom) / (top - bottom);
    box(M.iron, x + s * .22, y, (front + zz) / 2, .035, .035, zz - front);
  }
}

function utilities(M, b, kind, index = 0) {
  const back = b.z - b.d / 2, roofY = b.top + .13;
  if (index) return;
  const ax = b.x, ay = 1.43, az = back - .105;
  for (const s of [-1, 1]) box(M.iron, ax + s * .23, ay - .2225, back - .09, .035, .035, .18);
  roundedBox(M.utility, ax, ay, az, .61, .41, .18, .018, { seg: 1, res: 10 });
  tube(M.iron, ax - .11, ay, az - .098, .137, .012, 'z', 12);
  tube(M.utility, ax - .11, ay, az - .108, .042, .014, 'z');
  for (let i = 0; i < 5; i++) box(M.utility, ax - .11, ay - .11 + i * .055, az - .12, .24, .012, .012);
  for (let i = 0; i < 4; i++) box(M.iron, ax + .20, ay - .10 + i * .06, az - .098, .10, .012, .01);
  box(M.pipe, ax + .29, ay - .39, back - .045, .035, .42, .05);
  const px = b.x + b.w / 2 - .13, pz = back - .10;
  tube(M.pipe, px, (b.top + .22) / 2, pz, .026, b.top - .22);
  tube(M.pipe, px, .22, back - .13, .026, .16, 'z');
  box(M.pipe, px, b.top + .065, back - .065, .055, .055, .21);
  for (const yy of [.40, 1.45]) box(M.utility, px, yy, back - .065, .07, .025, .13);
  for (let i = 0; i < 2; i++) {
    const bx = b.x - .22 + i * .36, bz = back - .13;
    roundedBox(i ? M.iron : M.bin, bx, .205, bz, .28, .41, .20, .012, { seg: 1, res: 10 });
    box(M.iron, bx, .425, bz, .30, .035, .22);
    atlas(M.art, bx, .25, bz - .104, .20, .12, [i ? 86 : 0, 196, 82, 56], '-z');
  }
  box(M.utility, b.x - .56, 1.72, back - .035, .20, .25, .07);
  box(M.pipe, b.x - .56, 1.22, back - .027, .025, .75, .035);
}

function tank(M, x, z, bottom) {
  box(M.iron, x, bottom + .025, z, .44, .05, .44);
  tube(M.utility, x, bottom + .235, z, .19, .37, 'y', 10);
  for (const yy of [.085, .385]) tube(M.pipe, x, bottom + yy, z, .198, .024, 'y', 10);
  tube(M.utility, x, bottom + .44, z, .21, .05, 'y', 10);
  box(M.pipe, x + .23, bottom + .15, z, .10, .03, .03);
  box(M.pipe, x + .27, bottom + .10, z, .03, .19, .03);
}

function courtyard(M, row, f) {
  // The original open U-shaped court retains its own small sand-coloured floor.
  // Only a low, 90 cm entry gate occupies the interaction marker; no front wall.
  const x = row.entrance.x, front = row.entrance.z;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .49, .56, front - .06, .10, .98, .15);
    box(M.door, x + s * .215, .53, front - .035, .41, .78, .06);
    for (const dx of [-.13, 0, .13]) box(M.doorEdge, x + s * .215 + dx, .53, front + .004, .018, .67, .014);
  }
  box(M.brass, x, .61, front + .019, .13, .025, .018);
  box(M.stone, x, .035, front - .16, 1.10, .07, .30);
  for (const zz of [1.95, 1.22, .49, -.24]) box(M.stone, 0, .083, zz, .48, .026, .42);
  const backDoorWall = -1.1;
  entry(M, 0, .15, backDoorWall, -.945);
  box(M.trim, 0, .11, -.80, .9, .08, .30);
  nameplate(M, 0, 1.85, backDoorWall, f.kind, 1.20);
  lamp(M, .63, 1.71, backDoorWall);
  mailbox(M, -.64, backDoorWall, f.kind);
  nameplate(M, -2.3, 1.67, 2.5, f.kind, 1.18);
  awning(M, -1.6, 1.34, 1.672, .48, '+x');
  herbBox(M, -1.6, .67, 1.672, '+x');
  herbBox(M, 1.6, .67, 1.672, '-x');
  bench(M, 1.29, .74, .07, '-x', .94);
  plant(M, -.98, -.45, 1.08, .07, true);
  plant(M, 1.05, 2.12, .88, .07, true);
  plant(M, -1.02, 1.78, .90, .07);
}

export default async function make(row) {
  const kind = Number(row.short.match(/(\d+)$/)[1]), f = form(row, kind);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.600, .320, .184, 1], [.625, .345, .196, 1], [.590, .310, .176, 1], [.615, .328, .185, 1]][kind - 1]);
  add('frame', [.655, .372, .223, 1]); add('parapet', [.89, .80, .625, 1]);
  add('roof', [.70838, .57112, .36625, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('glass', [.14996, .13014, .0999, 1]);
  add('door', [[.115, .265, .216, 1], [.095, .245, .275, 1], [.145, .26, .218, 1], [.12, .275, .22, 1]][kind - 1]);
  add('doorEdge', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('woodDark', [.31399, .13563, .06301, 1]); add('woodLight', [.61721, .40198, .16513, 1]);
  add('wood', [1, 1, 1, 1], { texture: 1 }); add('endGrain', [.47, .24, .10, 1]);
  add('iron', [.10, .135, .12, 1]); add('pipe', [.31, .33, .28, 1]);
  add('utility', rgb(P.warmGrey, .86)); add('linen', rgb(P.cream, .86));
  add('curtain', rgb(kind === 2 ? P.sky : P.peach, .72)); add('lamp', rgb(P.butter));
  add('pot', [.52, .205, .10, 1]); add('soil', [.16, .105, .055, 1]);
  add('leaf', [.20, .34, .115, 1]); add('leafLight', rgb(P.sage, .66));
  add('blossom', rgb(kind === 3 ? P.blush : P.peach)); add('awning', [.28, .38, .24, 1]);
  add('bin', [.16, .33, .235, 1]); add('art', [1, 1, 1, 1], { texture: 0 });

  const solids = [];
  if (kind === 3) box(M.roof, 0, .035, 0, 6, .07, 5);
  for (const [index, b] of f.blocks.entries()) {
    const baseH = .16, baseBottom = b.bottom > .2 ? b.bottom - .16 : kind === 3 ? 0 : .02;
    box(M.stone, b.x, baseBottom + baseH / 2, b.z, b.w + .15, baseH, b.d + .15);
    solids.push(box(M.wall, b.x, b.bottom + b.height / 2, b.z, b.w, b.height, b.d));
    roof(M, b);
    windows(M, b, f, index);
    utilities(M, b, kind, index);
  }

  if (kind === 3) courtyard(M, row, f);
  else {
    const b = f.blocks[0], front = b.z + b.d / 2, edge = row.entrance.z - .1, doorFront = edge - .045;
    solids.push(...entry(M, row.entrance.x, .18, front, doorFront));
    steps(M, row.entrance.x, edge);
    for (const s of [-1, 1]) box(M.iron, row.entrance.x + s * .36, 1.715, doorFront - .034, .025, .09, .05);
    nameplate(M, row.entrance.x, 1.81, doorFront - .05, kind, 1.23);
    mailbox(M, kind === 4 ? -.83 : -.30, front, kind);
    lamp(M, row.entrance.x + .61, 1.72, front);
    vigas(M, b);
    awning(M, b.x - b.w * .28, 1.34, front);
    herbBox(M, b.x - b.w * .28, .70, front);
    bench(M, kind === 4 ? -1.52 : -.97, edge - .145);
    plant(M, kind === 4 ? 2.77 : kind === 2 ? -1.56 : 1.51, edge - .15, .84, 0, true);
    if (kind === 2) {
      const upper = f.blocks[1];
      entry(M, upper.x, upper.bottom, upper.z + upper.d / 2, .435, .72, 1.2375);
      ladder(M, 1.6, front, edge);
      plant(M, -.98, 1.03, .72, 2.21, true);
    }
    if (kind === 4) {
      entry(M, 1.9, .18, 1.63, 1.785, .66);
      steps(M, 1.9, 2.07);
      entry(M, -2.1, .18, .18, .335, .54);
      ladder(M, 1.1, front, edge);
      plant(M, -.24, .83, .74, 2.21, true);
    }
  }

  omitBuriedFaces(solids);
  // Catalog size is an exact contract, not the build tool's tolerance. These
  // measured plans already match; keep the formula explicit for row sizing.
  const scale = [row.w / f.catalog[0], row.h / f.catalog[2], row.d / f.catalog[1]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] *= scale[i % 3];
    for (const key of ['min', 'max']) p.box[key] = p.box[key].map((v, k) => v * scale[k]);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
