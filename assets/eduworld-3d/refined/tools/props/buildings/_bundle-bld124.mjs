import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { original } from './_bundle-bld124-original.mjs';
import { bundleTextures } from './_bundle-bld124-textures.mjs';

const rgb = (name, factor = 1, alpha = 1) => [...PALETTE[name].map(v => v / 255 * factor), alpha];
const ID = { wall: 0, trim: 1, stone: 2, roof: 3, accent: 4, wood: 5, metal: 6, glass: 7, displayGlass: 8, leaf: 9, leafLight: 10, clay: 11, soil: 12, brass: 13, glow: 14, sign: 15, info: 16, brick: 17, book: 18, pale: 19 };

// Every wrapper uses this one maker. B keeps the original altered structure,
// rather than scaling the A shell or replacing its roof.
export default async function make(row) {
  const rescue = row.short.includes('-10-'), expanded = row.short.includes('-b-');
  const variant = rescue ? (expanded ? 1 : 0) : (expanded ? 3 : 2);
  const look = [
    { wall: 'butter', roof: 'teal', roofK: .68, accent: 'teal', garden: 'mint' },
    { wall: 'peach', roof: 'clay', roofK: .82, accent: 'clay', garden: 'butter' },
    { wall: 'mint', roof: 'navy', roofK: .75, accent: 'navy', garden: 'lilac' },
    { wall: 'sage', roof: 'teal', roofK: .58, accent: 'teal', garden: 'peach' },
  ][variant];
  const materials = [
    { name: 'Flat painted render', color: rgb(look.wall) },
    { name: 'Original thickness ivory joinery', color: rgb('ivory') },
    { name: 'Warm stone threshold', color: rgb('sand', .82) },
    { name: 'Original roof forms', color: rgb(look.roof, look.roofK), texture: 4 },
    { name: 'Shopfront enamel', color: rgb(look.accent, .85) },
    { name: 'Oak benches and display shelves', texture: 2 },
    { name: 'Matte grey metal', color: rgb('charcoal', .8) },
    { name: 'Original flat green glass', color: [.3467, .624, .5583, 1] },
    { name: 'Clean display glazing', color: [.3467, .624, .5583, .43], alpha: 'blend' },
    { name: 'Deep sage leaves', color: rgb('sage', .55) },
    { name: 'Mint leaves', color: rgb('mint', .8) },
    { name: 'Terracotta pots', color: rgb('clay', .75) },
    { name: 'Potting soil', color: rgb('charcoal', .46) },
    { name: 'Brass handles and plate screws', color: rgb('brass', .82) },
    { name: 'Warm door light', color: rgb('butter') },
    { name: 'Shared Korean sign atlas', texture: 0 },
    { name: 'Shared Korean neighbourhood labels', texture: 1 },
    { name: 'Small sandstone brick plinth', texture: 3 },
    { name: 'Display books and flowers', color: rgb(look.garden) },
    { name: 'Museum specimen backing', color: rgb('cream') },
  ];
  const source = await original(row), { carry, bounds } = source;
  const body = bounds(0, 36, 72), X = body.max[0], front = body.max[2], back = body.min[2], eave = body.max[1];
  const rearX = rescue ? (expanded ? 2.84022 : 2.6452) : (expanded ? 2.80976 : 2.618);
  carry(0, 0, 36, ID.stone);
  carry(0, 36, 72, ID.wall);
  if (!expanded) {
    carry(0, 180, 324, ID.trim);
    carry(0, 324, 360, ID.pale);
    carry(0, 360, 648, ID.trim);
    carry(1, 240, 402, ID.roof, { chunk: 162, roof: true });
  } else if (rescue) {
    carry(0, 108, 252, ID.trim);
    carry(0, 324, 468, ID.trim);
    carry(0, 468, 504, ID.pale);
    carry(0, 504, 792, ID.trim);
    carry(0, 792, 828, ID.stone);
    carry(0, 828, 864, ID.wall);
    carry(1, 240, 528, ID.roof, { chunk: 288, roof: true });
    carry(1, 564, 726, ID.roof, { chunk: 162, roof: true });
  } else {
    carry(0, 108, 252, ID.trim);
    carry(0, 324, 612, ID.pale, { chunk: 288 });
    carry(0, 612, 1272, ID.roof, { chunk: 660, roof: true });
    carry(0, 1308, 1596, ID.trim);
    carry(0, 1596, 1632, ID.stone);
    carry(0, 1632, 1668, ID.wall);
    carry(1, 240, 276, ID.roof, { roof: true });
    carry(1, 552, 714, ID.roof, { chunk: 162, roof: true });
  }
  carry(2, rescue ? 960 : 1188, rescue ? 1032 : 1260, ID.glass);

  function face(facing, plane) {
    const side = facing.endsWith('x'), sign = facing[0] === '-' ? -1 : 1;
    const at = (u, y, out) => side ? [plane + sign * out, y, -sign * u] : [sign * u, y, plane + sign * out];
    return {
      b(mat, u, y, out, w, h, d) { return box(mat, ...at(u, y, out), side ? d : w, h, side ? w : d); },
      d(mat, u, y, out, w, h) { return decal(mat, ...at(u, y, out), w, h, facing); },
      at,
    };
  }
  function tile(part, index, cols = 4, rows = 4) {
    const x = index % cols, y = Math.floor(index / cols);
    part.uvs = part.uvs.map((v, i) => ((i % 2 ? y : x) + .012 + v * .976) / (i % 2 ? rows : cols));
    return part;
  }
  function label(f, index, u, y, out, w, h) {
    const depth = out + .011;
    f.b(ID.trim, u, y, depth / 2, w + .035, h + .035, depth);
    return tile(f.d(ID.info, u, y, out + .014, w, h), index);
  }
  function window(f, u, y, w, h, specimen = false) {
    f.b(ID.metal, u, y, .011, w, h, .022);
    f.b(ID.pale, u, y, .031, w - .11, h - .11, .018);
    for (const s of [-1, 1]) {
      f.b(ID.trim, u + s * (w / 2 - .034), y, .11, .068, h, .20);
      f.b(ID.trim, u, y + s * (h / 2 - .034), .11, w, .068, .20);
    }
    f.b(ID.wood, u, y - h * .32, .102, w - .14, .045, .13);
    if (specimen) {
      tile(f.d(ID.info, u, y + .06, .048, w * .55, h * .6), rescue ? 9 : 11);
      for (const s of [-1, 1]) {
        f.b(ID.wood, u + s * w * .3, y - h * .2, .095, .16, .18, .08);
        f.b(s < 0 ? ID.leaf : ID.book, u + s * w * .3, y - h * .03, .097, .13, .15, .075);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const bh = .17 + (i % 3) * .065;
        f.b([ID.accent, ID.book, ID.brass, ID.leafLight, ID.clay][i], u - .32 + i * .155, y - h * .32 + bh / 2 + .024, .108, .10, bh, .085);
      }
      f.b(ID.wood, u, y + h * .19, .095, w - .14, .035, .12);
    }
    f.b(ID.displayGlass, u, y, .187, w - .14, h - .14, .01);
    f.b(ID.trim, u, y, .202, .035, h - .11, .03);
    f.b(ID.trim, u, y - .16, .202, w - .11, .035, .03);
    f.b(ID.stone, u, y - h / 2 - .018, .10, w + .13, .07, .23);
  }
  const frontFace = face('+z', front), rearFace = face('-z', back);
  if (rescue || !expanded) {
    window(frontFace, -1.90, 1.63, 1.42, 1.26, true);
    window(frontFace, 1.90, 1.63, 1.42, 1.26, false);
  } else {
    window(frontFace, -2.85, 1.60, 1.30, 1.24, true);
    window(frontFace, 2.85, 1.60, 1.30, 1.24, false);
  }
  for (const side of [-1, 1]) {
    const f = face(side > 0 ? '+x' : '-x', side * X);
    const z = (front + back) / 2 + .6;
    window(f, -side * z, 1.72, 1.48, 1.30, side < 0);
    label(f, rescue ? 8 : 10, -side * (back + .75), 2.65, .045, .60, .67);
    // Individual fabric strips meet edge to edge; no coplanar overlay decals.
    const u = -side * z, stripe = 1.64 / 8;
    for (let i = 0; i < 8; i++) {
      const shade = f.b(i % 2 ? ID.trim : ID.accent, u - .82 + stripe * (i + .5), 2.49, .108, stripe - .002, .035, .224);
      transform(shade, { rotZ: -side * 10, about: [side * X, 2.49, z] });
      f.b(i % 2 ? ID.trim : ID.accent, u - .82 + stripe * (i + .5), 2.407, .222, stripe - .002, .085, .018);
    }
    for (const du of [-.61, .61]) {
      f.b(ID.metal, u + du, 2.405, .014, .025, .16, .025);
      f.b(ID.metal, u + du, 2.445, .11, .025, .025, .22);
    }
  }

  if (expanded) {
    const pavilion = bounds(0, rescue ? 828 : 1632, rescue ? 864 : 1668);
    const centerX = (pavilion.min[0] + pavilion.max[0]) / 2;
    for (const side of [-1, 1]) {
      const f = face(side > 0 ? '+z' : '-z', side > 0 ? pavilion.max[2] : pavilion.min[2]);
      const u = side * centerX;
      f.b(ID.trim, u, 4.18, .0285, 1.11, .44, .057);
      f.b(ID.metal, u, 4.18, .061, .97, .32, .018);
      for (let i = 0; i < 4; i++) f.b(ID.accent, u, 4.065 + i * .075, .077, .96, .028, .024);
    }
  }

  // Low brick bands add material detail without mottling the flat wall paint.
  box(ID.brick, 0, .29, front + .013, X * 2, .22, .026, { uv: 1.8 });
  box(ID.brick, 0, .29, back - .013, X * 2, .22, .026, { uv: 1.8 });
  for (const side of [-1, 1]) box(ID.brick, side * (X + .013), .29, (front + back) / 2, .026, .22, front - back, { uv: 1.8 });

  const entranceX = row.entrance?.x || 0;
  // A's supplied marker is 0.175 m beyond its box. A doorway stays inside the
  // exact footprint, with the approach continuing outward along the marker normal.
  const doorZ = Math.min(row.entrance?.z ?? row.d / 2, row.d / 2 - (expanded ? .065 : .095));
  const doorWidth = expanded && !rescue ? .96 : 1.02;
  if (rescue || !expanded) {
    const length = doorZ - front;
    box(ID.stone, entranceX, .09, front + length / 2, 1.31, .18, length);
    for (const side of [-1, 1]) {
      box(ID.pale, entranceX + side * .602, 1.55, front + length / 2, .105, 2.74, length);
      // Narrow clean side lights keep the small vestibule visibly glazed.
      box(ID.displayGlass, entranceX + side * .66, 1.52, front + length * .48, .012, 2.15, Math.max(.12, length - .18));
    }
    box(ID.pale, entranceX, 2.91, front + length / 2, 1.31, .08, length);
    box(ID.glass, entranceX, 2.54, doorZ + .009, 1.02, .59, .016);
    box(ID.trim, entranceX, 2.87, doorZ + .024, 1.20, .065, .04);
    for (const side of [-1, 1]) box(ID.trim, entranceX + side * .548, 2.56, doorZ + .024, .065, .67, .04);
  }
  const door = face('+z', doorZ - .035);
  door.b(ID.metal, entranceX, 1.17, .006, doorWidth + .13, 2.02, .035);
  door.b(ID.glass, entranceX, 1.19, .035, doorWidth, 1.88, .018);
  for (const side of [-1, 1]) door.b(ID.trim, entranceX + side * (doorWidth / 2 + .027), 1.19, .057, .064, 2.04, .07);
  door.b(ID.trim, entranceX, 2.19, .057, doorWidth + .12, .075, .07);
  door.b(ID.accent, entranceX, .39, .056, doorWidth, .30, .035);
  door.b(ID.trim, entranceX, 1.18, .058, .034, 1.91, .035);
  // The rotunda's original flower centre set its last millimetre of depth.
  // Its new push bar retains that exact front bound after the emblem is redrawn.
  const pushOut = expanded && !rescue ? row.d / 2 - (doorZ - .035) - .022 : .102;
  door.b(ID.brass, entranceX, 1.12, pushOut, doorWidth * .68, .032, .044);
  door.b(ID.brass, entranceX - doorWidth * .27, 1.12, .08, .028, .13, .05);
  door.b(ID.brass, entranceX + doorWidth * .27, 1.12, .08, .028, .13, .05);
  tile(door.d(ID.info, entranceX + .22, 1.55, .049, .22, .22), 5);
  const availableStep = Math.min(.36, row.d / 2 - doorZ - .003);
  box(ID.stone, entranceX, .05, doorZ + availableStep / 2, doorWidth + .28, .10, availableStep);
  door.b(ID.metal, entranceX, 2.29, .032, .27, .105, .07);
  door.b(ID.glow, entranceX, 2.287, .079, .20, .064, .028);
  label(frontFace, variant, rescue || !expanded ? .89 : 2.03, 2.30, .035, .31, .27);

  // Korean fascia sign remains on the original canopy; B's rotunda keeps its
  // own wall plaque below the original curved roof.
  if (rescue || !expanded) {
    const canopy = bounds(0, expanded ? 468 : 324, expanded ? 504 : 360);
    const signZ = canopy.max[2] - .035, f = face('+z', signZ);
    f.b(ID.trim, 0, 2.68, 0, 4.50, .53, .056);
    tile(f.d(ID.sign, 0, 2.68, .031, 4.40, .44), variant, 1, 4);
    for (const x of [-1.85, 1.85]) box(ID.metal, x, 2.94, signZ, .035, .10, .035);
    label(frontFace, 4, -3.18, 2.00, .032, .43, .52);
  } else {
    const f = face('+z', Math.min(row.d / 2 - .07, doorZ + .016));
    f.b(ID.trim, 0, 2.41, 0, 1.74, .57, .045);
    tile(f.d(ID.sign, 0, 2.41, .026, 1.65, .48), variant, 1, 4);
    for (const x of [-.69, .69]) f.b(ID.brass, x, 2.41, .030, .027, .027, .01);
    label(frontFace, 4, -2.06, 2.56, .035, .45, .53);
  }

  // A real service door, frame, pull, transom and stone step on the rear.
  rearFace.b(ID.trim, 0, 1.15, .050, .98, 1.99, .08);
  rearFace.b(ID.accent, 0, 1.12, .099, .82, 1.80, .028);
  rearFace.b(ID.glass, 0, 1.72, .118, .65, .39, .012);
  rearFace.b(ID.wood, 0, .58, .119, .65, .52, .014);
  rearFace.b(ID.brass, -.28, 1.12, .15, .045, .23, .04);
  rearFace.b(ID.stone, 0, .065, .11, 1.06, .13, .22);
  label(rearFace, 6, .79, 1.63, .025, .39, .28);
  rearFace.b(ID.metal, 0, 2.22, .06, .22, .09, .12);
  rearFace.b(ID.glow, 0, 2.21, .129, .15, .045, .025);

  function pipe(x, z, height) {
    cylinder(ID.trim, x, height / 2 + .18, z, .034, height, { seg: 8, res: 5 });
    for (const y of [.45, height - .14]) box(ID.metal, x, y, z + .017, .09, .038, .088);
    box(ID.trim, x, height + .16, z + .047, .068, .07, .16);
    box(ID.trim, x, .23, z + .065, .068, .09, .18);
  }
  pipe(X - .10, back - .06, eave - .27);
  pipe(-X + .10, back - .06, eave - .27);

  function aircon(side, z, y) {
    const f = face(side > 0 ? '+x' : '-x', side * X), u = -side * z;
    for (const du of [-.26, .26]) {
      f.b(ID.metal, u + du, y - .27, .09, .035, .07, .20);
      f.b(ID.metal, u + du, y - .17, .017, .035, .24, .035);
    }
    f.b(ID.trim, u, y, .112, .76, .47, .19);
    const at = f.at(u - .14, y, .217);
    cylinder(ID.metal, ...at, .16, .012, { axis: 'x', seg: 12, res: 2 });
    for (let i = 0; i < 5; i++) f.b(ID.metal, u + .22, y - .13 + i * .065, .215, .18, .018, .015);
    f.b(ID.trim, u - .14, y, .229, .018, .28, .012);
    f.b(ID.trim, u - .14, y, .229, .28, .018, .012);
    f.b(ID.trim, u + .42, y - .30, .025, .028, .58, .028);
  }
  aircon(1, back + .78, 1.48);
  if (expanded) aircon(-1, back + .81, 1.55);

  // Roof equipment is supported on the actual preserved roof surface, below
  // the authored ridge height. No new roof or raised silhouette is introduced.
  const tankX = X * .65, tankZ = back + .77;
  const roofAtTank = source.roofY(tankX, tankZ);
  if (Number.isFinite(roofAtTank)) {
    const radius = expanded ? .34 : .23, height = expanded ? .60 : .29;
    const baseY = Math.min(row.h - height - .05, roofAtTank + .11);
    for (const dx of [-radius * .65, radius * .65]) for (const dz of [-radius * .65, radius * .65]) {
      const ground = source.roofY(tankX + dx, tankZ + dz);
      const len = Math.max(.04, baseY - ground);
      box(ID.metal, tankX + dx, baseY - len / 2, tankZ + dz, .04, len, .04);
    }
    box(ID.metal, tankX, baseY, tankZ, radius * 2.04, .055, radius * 2.04);
    cylinder(ID.trim, tankX, baseY + height / 2 + .025, tankZ, radius, height, { seg: 12, res: 2 });
    for (const y of [baseY + .07, baseY + height - .025]) cylinder(ID.metal, tankX, y, tankZ, radius + .009, .027, { seg: 12, res: 2 });
    cylinder(ID.trim, tankX, baseY + height + .038, tankZ, radius * .55, .027, { seg: 12, res: 2 });
    box(ID.trim, tankX + radius + .025, baseY - .07, tankZ, .045, .23, .045);
  }

  function plant(x, z, scale = 1, blossoms = false) {
    const r = .18 * scale, potH = .29 * scale;
    cylinder(ID.clay, x, potH / 2, z, r, potH, { seg: 10, res: 2 });
    cylinder(ID.pale, x, potH - .028 * scale, z, r + .015 * scale, .045 * scale, { seg: 10, res: 2 });
    cylinder(ID.soil, x, potH + .003, z, r * .87, .012, { seg: 10, res: 2 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5, leaf = box(i % 2 ? ID.leaf : ID.leafLight, x + Math.sin(a) * r * .5, potH + scale * (.12 + i % 2 * .08), z + Math.cos(a) * r * .5, .19 * scale, .03 * scale, .095 * scale);
      transform(leaf, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 27 : -30, about: [x, potH, z] });
      const end = leaf.box.min.map((v, k) => (v + leaf.box.max[k]) / 2);
      const dx = end[0] - x, dy = end[1] - potH, dz = end[2] - z;
      const stemLength = Math.hypot(dx, dy, dz), midpoint = [(x + end[0]) / 2, (potH + end[1]) / 2, (z + end[2]) / 2];
      const stem = cylinder(ID.leaf, ...midpoint, .012 * scale, stemLength, { seg: 6, caps: false, res: 2 });
      transform(stem, { rotX: Math.asin(dz / stemLength) * 180 / Math.PI, rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, about: midpoint });
      if (blossoms && i < 3) {
        const bx = x + Math.sin(a) * .11 * scale, bz = z + Math.cos(a) * .11 * scale;
        cylinder(ID.leaf, bx, potH + .16 * scale, bz, .012, .32 * scale, { seg: 6, res: 2 });
        box(ID.book, bx, potH + .32 * scale, bz, .105 * scale, .075 * scale, .105 * scale);
        box(ID.glow, bx, potH + .366 * scale, bz, .038 * scale, .018 * scale, .038 * scale);
      }
    }
  }
  function bench(x, z, width = 1.10) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ID.metal, x + sx * width * .36, .22, z + sz * .125, .045, .44, .045);
    for (let i = 0; i < 3; i++) box(ID.wood, x, .46, z - .13 + i * .13, width, .065, .10, { uv: 1.2 });
    for (const sx of [-1, 1]) box(ID.metal, x + sx * width * .36, .65, z - .155, .045, .44, .045);
    for (const y of [.67, .83]) box(ID.wood, x, y, z - .16, width, .105, .048, { uv: 1.2 });
  }
  const streetZ = front + .35;
  bench(-X + .66, streetZ, .95);
  plant(X - .46, streetZ, .92, !rescue);
  plant(-X + .28, front + .11, .65, true);

  // Planters sit below the original opaque rear panes, leaving those panes and
  // their fine original mullions intact.
  for (const x of [-rearX, rearX]) {
    rearFace.b(ID.clay, -x, .54, .12, .70, .20, .16);
    rearFace.b(ID.trim, -x, .65, .12, .75, .045, .18);
    rearFace.b(ID.soil, -x, .642, .12, .64, .022, .13);
    for (const du of [-.23, .23]) {
      rearFace.b(ID.metal, -x + du, .46, .065, .035, .045, .13);
      rearFace.b(ID.metal, -x + du, .42, .015, .035, .12, .03);
    }
    for (let i = 0; i < 4; i++) {
      const p = rearFace.at(-x - .25 + i * .16, .72 + i % 2 * .05, .12);
      box(ID.leaf, p[0], .692, p[2], .018, .10, .018);
      box(i % 2 ? ID.leaf : ID.leafLight, ...p, .15, .13, .12);
      if (!rescue) box(ID.book, p[0], p[1] + .09, p[2], .075, .045, .07);
    }
  }

  const binX = X - .35, binZ = front + .02;
  roundedBox(ID.accent, binX, .29, binZ, .35, .58, .30, .025, { seg: 1, res: 2 });
  box(ID.metal, binX, .60, binZ, .38, .07, .33);
  box(ID.metal, binX, .48, binZ + .155, .19, .065, .018);
  tile(decal(ID.info, binX, .29, binZ + .158, .23, .23, '+z'), 7);

  // The role-specific teaching pieces make the two museums distinguishable.
  const crateX = rescue ? X - 1.10 : -X + 1.34;
  const crateZ = front + .30;
  box(ID.wood, crateX, .23, crateZ, .48, .46, .38, { uv: .7 });
  if (rescue) {
    box(ID.metal, crateX, .24, crateZ + .197, .36, .30, .022);
    for (let i = 0; i < 5; i++) box(ID.trim, crateX - .14 + i * .07, .24, crateZ + .214, .018, .27, .018);
    box(ID.brass, crateX, .49, crateZ, .17, .045, .055);
    tile(decal(ID.info, crateX, .40, crateZ + .218, .17, .11, '+z'), 12);
  } else {
    for (let i = 0; i < 3; i++) box([ID.book, ID.leafLight, ID.glow][i], crateX - .14 + i * .14, .53, crateZ, .10, .14 + (i % 2) * .04, .18);
    tile(decal(ID.info, crateX, .24, crateZ + .198, .31, .25, '+z'), 13);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
