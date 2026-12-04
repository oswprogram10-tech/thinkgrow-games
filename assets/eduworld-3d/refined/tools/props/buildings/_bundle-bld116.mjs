// Four restaurants, measured from the source meshes. A keeps the low hipped
// roof; B keeps the wraparound canopy and offset gabled rooftop room.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { restaurantTextures } from './_bundle-bld116-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (c) => [...c.map((v) => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const soft = { seg: 1, res: 10 };
const cyl = { seg: 10, res: 10 };

function atlas(material, x, y, z, w, h, facing, rect, size) {
  const p = decal(material, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / size[0];
    p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / size[1];
  }
  return p;
}

function triangle(material, a, b, c) {
  const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
  let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const len = Math.hypot(...n); n = n.map((v) => v / len);
  const P = [...a, ...b, ...c];
  allParts().push({ material, positions: P, normals: [...n, ...n, ...n], uvs: [a[0] / 2.8, a[2] / 2.8, b[0] / 2.8, b[2] / 2.8, c[0] / 2.8, c[2] / 2.8], indices: [0, 1, 2],
    box: { min: [0, 1, 2].map((k) => Math.min(a[k], b[k], c[k])), max: [0, 1, 2].map((k) => Math.max(a[k], b[k], c[k])) } });
}

function hipRoof(mat, edge, w, d, front, back) {
  const half = w / 2 - .05, f = front + .2, b = back - .2, z = (f + b) / 2;
  const a = [-half, 2.63, f], c = [half, 2.63, f], e = [half, 2.63, b], g = [-half, 2.63, b];
  const l = [-half / 2, 3.33, z], r = [half / 2, 3.33, z];
  for (const face of [[a, c, r], [a, r, l], [c, e, r], [e, g, l], [e, l, r], [g, a, l]]) triangle(mat, ...face);
  // The original 10 cm eave edges establish the exact catalog width and depth.
  box(edge, 0, 2.63, b, 2 * half, .12, .1);
  box(edge, 0, 2.63, f, 2 * half, .12, .1);
  box(edge, -w / 2 + .05, 2.63, z, .1, .12, f - b);
  box(edge, w / 2 - .05, 2.63, z, .1, .12, f - b);
  box(edge, 0, 3.33, z, half, .035, .045);
}

export async function restaurant(row, kind) {
  const meat = kind === 'meat', B = row.h > 4, { w: W, d: D, h: H } = row;
  const cx = B ? -.1375 : 0, wallW = W - (B ? .775 : .5), half = wallW / 2;
  const left = cx - half, right = cx + half, back = -D / 2 + .25;
  const front = row.entrance.z - (B ? .9 : .65), wallD = front - back, cz = (front + back) / 2;
  const top = B ? 4.13 : 2.63, ex = row.entrance.x, ez = row.entrance.z;
  const materials = [], add = (name, color, texture) => {
    materials.push({ name, ...(color ? { color: linear(color) } : {}), ...(texture !== undefined ? { texture } : {}) });
    return materials.length - 1;
  };
  const WALL = add('Flat painted restaurant render', meat ? (B ? mix(PALETTE.peach, PALETTE.ivory, .45) : mix(PALETTE.butter, PALETTE.cream, .55)) : (B ? mix(PALETTE.mint, PALETTE.ivory, .55) : PALETTE.cream));
  const TRIM = add('Ivory frames and sills', PALETTE.ivory);
  const BASE = add('Sandstone foundation and steps', PALETTE.sand);
  const WOOD = add('Oak barrel, seating and canopy posts', null, 3);
  const ROOF = add('Slate roof tiles', null, 4);
  const EDGE = add('Slate gutters and roof edges', mix(PALETTE.navy, PALETTE.teal, .25));
  const AWNING = add('Original canopy colour', B ? PALETTE.clay.map((v, k) => v * [.93, .81, .78][k]) : PALETTE.sage.map((v) => v * .9));
  const ACCENT = add('Shop painted joinery', meat ? PALETTE.clay.map((v, k) => v * [.78, .6, .59][k]) : PALETTE.teal.map((v) => v * .74));
  const METAL = add('Matte grey service metal', PALETTE.warmGrey);
  const DARK = add('Vent recesses and rubber feet', PALETTE.charcoal);
  const BRASS = add('Brass handles and lamp fittings', PALETTE.brass);
  const LEAF = add('Green herbs', PALETTE.sage.map((v, k) => v * [.64, .74, .56][k]));
  const POT = add('Clay flowerpots', PALETTE.clay);
  const LIGHT = add('Warm door lantern glass', PALETTE.butter);
  const BRICK = add('Brick plinth and original chimney', null, 5);
  const SIGN = add('Shared Korean restaurant sign atlas', null, 0);
  const LABEL = add('Shared menu and address atlas', null, 1);
  const DISPLAY = add('Flat jade glass with restaurant display behind it', null, 2);
  materials.push({ name: 'Original clean opaque jade glazing', color: [.347, .624, .558, 1] });
  const GLASS = materials.length - 1;

  const label = (x, y, z, w, h, facing, rect) => atlas(LABEL, x, y, z, w, h, facing, rect, [256, 256]);
  function plant(x, z, scale = 1, floor = 0) {
    cylinder(POT, x, floor + .13 * scale, z, .15 * scale, .26 * scale, cyl);
    cylinder(BASE, x, floor + .25 * scale, z, .16 * scale, .035 * scale, cyl);
    cylinder(DARK, x, floor + .27 * scale, z, .125 * scale, .009, cyl);
    box(LEAF, x, floor + .42 * scale, z, .035, .3 * scale, .035);
    for (const [dx, dz, y, angle] of [[-.1, 0, .4, -35], [.1, .02, .47, 30], [0, -.09, .56, -20]]) {
      const p = roundedBox(LEAF, x + dx * scale, floor + y * scale, z + dz * scale, .18 * scale, .075 * scale, .1 * scale, .03 * scale, soft);
      transform(p, { rotZ: angle, about: [x + dx * scale, floor + y * scale, z + dz * scale] });
    }
  }
  function lamp(x, y, z, facing = '+z') {
    const s = facing === '+z' ? 1 : -1;
    box(ACCENT, x, y, z, .14, .22, .045);
    box(BRASS, x, y + .06, z + s * .075, .045, .045, .15);
    roundedBox(LIGHT, x, y - .035, z + s * .145, .13, .18, .12, .018, soft);
    box(ACCENT, x, y + .065, z + s * .145, .18, .035, .17);
    box(ACCENT, x, y - .14, z + s * .145, .15, .025, .14);
  }
  function window(x, y, surface, w, h, facing = '+z', display = true) {
    const side = facing === '+x', n = side ? 1 : (facing === '+z' ? 1 : -1);
    // The 6.5 cm frame and 3.5 cm mullions retain the original thickness.
    const part = (mat, u, v, out, ww, hh, dep) => side ? box(mat, surface + n * out, v, u, dep, hh, ww) : box(mat, u, v, surface + n * out, ww, hh, dep);
    part(GLASS, x, y, .09, w - .13, h - .13, .018);
    if (display) {
      const p = side ? atlas(DISPLAY, surface + .104, y, x, w - .13, h - .13, '+x', [0, meat ? 128 : 0, 256, 128], [256, 256]) : atlas(DISPLAY, x, y, surface + n * .104, w - .13, h - .13, facing, [0, meat ? 128 : 0, 256, 128], [256, 256]);
      p.name = 'Food and seating visible behind clean glass';
    }
    for (const s of [-1, 1]) {
      part(WALL, x + s * (w / 2 - .0325), y, .02, .065, h, .055);
      part(WALL, x, y + s * (h / 2 - .0325), .02, w - .13, .065, .055);
      part(TRIM, x + s * (w / 2 - .0325), y, .085, .065, h, .075);
      part(TRIM, x, y + s * (h / 2 - .0325), .085, w - .13, .065, .075);
    }
    part(TRIM, x, y, .126, .035, h - .13, .024);
    part(TRIM, x, y - .048, .126, w - .13, .035, .024);
    part(TRIM, x, y - h / 2 - .005, .095, w + .09, .07, .19);
  }
  function backDoor() {
    const x = cx - wallW * .29, z = back - .055;
    box(ACCENT, x, .905, z - .025, .65, 1.45, .06);
    for (const s of [-1, 1]) box(TRIM, x + s * .3725, .965, z + .005, .065, 1.57, .08);
    box(TRIM, x, 1.7175, z + .005, .68, .065, .08);
    box(BASE, x, .05, back - .1, .87, .1, .26);
    box(BASE, x, .145, back - .07, .77, .09, .2);
    for (const dx of [-.195, 0, .195]) box(WOOD, x + dx, .905, z - .063, .018, 1.25, .012);
    box(BRASS, x - .22, .94, z - .09, .022, .19, .03);
    label(x, 1.42, z - .061, .38, .19, '-z', [128, 224, 64, 32]);
    lamp(x + .58, 1.83, back - .02, '-z');
  }
  function aircon(x, y) {
    const z = back - .09;
    for (const dx of [-.3, .3]) {
      box(METAL, x + dx, y - .245, back - .095, .045, .045, .23);
      box(METAL, x + dx, y - .19, back - .02, .045, .2, .04);
    }
    roundedBox(TRIM, x, y, z, .82, .46, .2, .035, soft);
    cylinder(DARK, x - .13, y, z - .11, .163, .02, { ...cyl, axis: 'z', seg: 12 });
    cylinder(METAL, x - .13, y, z - .123, .14, .012, { ...cyl, axis: 'z', seg: 12 });
    for (const a of [0, 45, 90, 135]) {
      const p = box(TRIM, x - .13, y, z - .135, .29, .018, .012);
      transform(p, { rotZ: a, about: [x - .13, y, z - .135] });
    }
    for (let i = 0; i < 5; i++) box(METAL, x + .245, y - .12 + i * .06, z - .108, .15, .015, .015);
    box(TRIM, x + .45, y - .25, back - .04, .035, .5, .045);
  }

  // Original building mass and its narrow foundation, with no surrounding plate.
  box(BASE, cx, .1, cz, wallW + .15, .16, wallD + .15);
  box(WALL, cx, (top + .18) / 2, cz, wallW, top - .18, wallD);
  for (const s of [-1, 1]) box(BRICK, cx + s * (half + .006), .32, cz, .018, .28, wallD);
  box(BRICK, cx, .32, front + .009, wallW, .28, .018);
  box(BRICK, cx, .32, back - .009, wallW, .28, .018);
  for (const s of [-1, 1]) {
    box(TRIM, cx + s * (half - .065), (top + .46) / 2, front + .016, .1, top - .46, .035);
    box(TRIM, cx + s * (half - .065), (top + .46) / 2, back - .016, .1, top - .46, .035);
  }

  if (B) {
    box(EDGE, cx, 4.195, cz, wallW + .4, .13, wallD + .4);
    for (const s of [-1, 1]) box(WALL, cx + s * (half + .2), 4.27, cz, .1, .28, wallD + .4);
    for (const s of [-1, 1]) box(WALL, cx, 4.27, cz + s * (wallD / 2 + .2), wallW + .4, .28, .1);
    const rw = wallW * .36, rd = wallD * .55, rx = cx - wallW * .25, rz = cz - wallD * .2;
    box(BASE, rx, 4.22, rz, rw + .15, .16, rd + .15);
    box(WALL, rx, 4.625, rz, rw, .65, rd);
    prism(ROOF, EDGE, rx, 4.95, rz, rw + .4, rd + .4, .7, { ridge: 'x', slab: .045, uv: 2.6, res: 0 });
    for (const s of [-1, 1]) box(EDGE, rx, 4.9, rz + s * (rd / 2 + .2), rw + .4, .12, .09);
    box(EDGE, rx, H - .025, rz, rw + .4, .05, .1);
    window(rx, 4.63, rz + rd / 2, .62, .39, '+z', false);
    // A modest Korean rooftop water tank, supported on the existing flat roof.
    const tx = right - .55, tz = back + .65;
    for (const s of [-1, 1]) box(METAL, tx + s * .2, 4.34, tz, .06, .16, .38);
    cylinder(METAL, tx, 4.72, tz, .32, .6, { ...cyl, seg: 12 });
    for (const y of [4.48, 4.93]) cylinder(TRIM, tx, y, tz, .33, .035, { ...cyl, seg: 12 });
    cylinder(EDGE, tx, 5.05, tz, .12, .06, cyl);
    cylinder(METAL, right - .5, 4.55, front - .55, .11, .58, cyl);
    cylinder(EDGE, right - .5, 4.85, front - .55, .18, .055, cyl);
  } else {
    hipRoof(ROOF, EDGE, W, D, front, back);
    const x = -.3 * wallW, z = back + wallD * .3;
    box(BRICK, x, 3.075, z, .25, .75, .3);
    box(TRIM, x, H - .04, z, .36, .08, .4);
  }

  // Full-width, source-depth canopy. B's 10 cm posts remain separate parts.
  const canopyY = B ? 2.15 : 1.95, canopyD = B ? 1.35 : .9;
  const canopyFront = B ? D / 2 : D / 2 - .02;
  const canopyW = wallW + (B ? .45 : .2);
  box(AWNING, cx, canopyY + .065, canopyFront - canopyD / 2, canopyW, .13, canopyD);
  box(AWNING, cx, canopyY - .02, canopyFront - .025, canopyW, .09, .05);
  for (let x = cx - canopyW / 2 + .16; x < cx + canopyW / 2 - .1; x += .43) {
    box(TRIM, x, canopyY + .134, canopyFront - canopyD / 2, .055, .008, canopyD - .016);
  }
  if (B) {
    for (const x of [left - .125, right + .125]) {
      box(WOOD, x, canopyY / 2, D / 2 - .1, .1, canopyY, .1);
      box(BRASS, x, .08, D / 2 - .1, .108, .16, .108);
    }
    box(AWNING, right + .2, canopyY + .065, cz, .65, .13, wallD + .25);
    box(TRIM, cx, 2.99, front + .018, wallW - .12, .06, .035);
  }

  // Sign stays in its source position, now visibly supported by the wall and canopy.
  const signY = B ? 2.705 : 2.545, signZ = front + .395;
  roundedBox(ACCENT, cx, signY, signZ, 1.65, .75, .09, .022, soft);
  for (const dx of [-.55, .55]) {
    box(ACCENT, cx + dx, (canopyY + .13 + signY) / 2, signZ, .045, signY - canopyY - .13, .06);
    box(METAL, cx + dx, signY, front + .18, .04, .04, .36);
  }
  atlas(SIGN, cx, signY, signZ + .049, 1.59, .69, '+z', [meat ? 256 : 0, 0, 256, 128], [512, 128]);

  // Same window arrangement as the originals: two front, two on the right,
  // and B's three upper windows. No facade is added to an open cut-away.
  const wx = [cx - wallW * .31, cx + wallW * .3], ww = wallW * .24 + .13;
  for (const x of wx) window(x, 1.155, front, ww, 1.21);
  for (const z of [back + wallD * .23, back + wallD * .72]) window(z, 1.14, right, .78, .98, '+x');
  if (B) for (const x of [wx[0], cx, wx[1]]) window(x, 3.555, front, wallW * .2 + .13, .75, '+z', false);
  if (B) for (const x of [wx[0], wx[1]]) {
    box(POT, x, 3.03, front + .1, .56, .16, .2);
    box(TRIM, x, 3.115, front + .1, .59, .035, .22);
    box(DARK, x, 3.137, front + .1, .5, .009, .15);
    for (const dx of [-.17, 0, .17]) {
      roundedBox(LEAF, x + dx, 3.19, front + .11, .17, .12, .14, .035, soft);
    }
    for (const dx of [-.19, .19]) box(METAL, x + dx, 2.95, front + .055, .035, .08, .11);
  }

  // A small entry recess joins the original facade to the catalog entrance.
  const entryDepth = ez - front;
  for (const s of [-1, 1]) box(WALL, ex + s * .4275, .99, front + entryDepth / 2, .065, 1.62, entryDepth);
  box(TRIM, ex, 1.775, front + entryDepth / 2, .92, .07, entryDepth);
  Object.assign(box(ACCENT, ex, .955, ez - .03, .72, 1.55, .06), { role: 'entrance-door', facing: [0, 0, 1] });
  for (const s of [-1, 1]) box(TRIM, ex + s * .3925, .99, ez + .009, .065, 1.62, .075);
  box(TRIM, ex, 1.7675, ez + .009, .85, .065, .075);
  box(GLASS, ex, 1.215, ez + .006, .54, .7, .012);
  for (const dx of [-.18, 0, .18]) box(WOOD, ex + dx, .5, ez + .012, .025, .44, .015);
  box(BRASS, ex + .235, .98, ez + .055, .025, .24, .045);
  box(BASE, ex, .04, ez + .055, 1.02, .08, .29);
  box(BASE, ex, .13, front + (entryDepth + .08) / 2, .91, .1, entryDepth + .08);
  label(ex - .02, 1.24, ez + .016, .34, .17, '+z', [0, 192, 64, 32]);
  lamp(ex + .59, 1.68, front + .02);
  const numRect = meat ? (B ? [64, 224, 64, 32] : [192, 192, 64, 32]) : (B ? [0, 224, 64, 32] : [128, 192, 64, 32]);
  box(ACCENT, ex - .61, 1.73, front + .048, .3, .18, .06);
  label(ex - .61, 1.73, front + .082, .27, .14, '+z', numRect);

  // Original barrel table and two little stools, grounded and finished.
  const bx = cx - wallW * .32, bz = B ? ez - .32 : D / 2 - .33;
  cylinder(WOOD, bx, .35, bz, .32, .7, { ...cyl, seg: 12 });
  for (const y of [.12, .57]) cylinder(BRASS, bx, y, bz, .324, .025, { ...cyl, seg: 12 });
  cylinder(BASE, bx, .705, bz, .33, .025, { ...cyl, seg: 12 });
  box(WOOD, bx, .73, bz, .25, .025, .17);
  for (const [dx, mat, height] of [[-.065, TRIM, .12], [.065, ACCENT, .15]]) {
    cylinder(mat, bx + dx, .7425 + height / 2, bz, .035, height, { ...cyl, seg: 8 });
    cylinder(BRASS, bx + dx, .75 + height, bz, .037, .018, { ...cyl, seg: 8 });
  }
  for (const dx of [-.53, .53]) {
    roundedBox(TRIM, bx + dx, .3, bz, .25, .08, .28, .018, soft);
    for (const sx of [-1, 1]) box(WOOD, bx + dx + sx * .085, .13, bz, .035, .26, .19);
  }

  // Freestanding menu, with the rear leg reaching the floor.
  const mx = ex + .79, mz = ez - .02;
  roundedBox(WOOD, mx, .5, mz, .46, .77, .055, .015, soft);
  label(mx, .51, mz + .031, .4, .65, '+z', [meat ? 128 : 0, 0, 128, 192]);
  for (const s of [-1, 1]) {
    box(WOOD, mx + s * .18, .08, mz, .04, .16, .045);
    const legY = (.75 * Math.cos(Math.PI / 10) + .035 * Math.sin(Math.PI / 10)) / 2 + 1e-6;
    const leg = box(WOOD, mx + s * .18, legY, mz - .14, .035, .75, .035);
    transform(leg, { rotX: 18, about: [mx + s * .18, legY, mz - .14] });
  }

  const seatX = right - .58, seatZ = front + .39;
  for (const z of [-.105, 0, .105]) box(WOOD, seatX, .44, seatZ + z, .91, .055, .1);
  box(WOOD, seatX, .72, seatZ - .14, .91, .2, .045);
  for (const dx of [-.35, .35]) {
    box(ACCENT, seatX + dx, .22, seatZ, .045, .44, .28);
    box(ACCENT, seatX + dx, .62, seatZ - .14, .035, .36, .035);
  }
  plant(right + .09, front - .06, .8);

  backDoor();
  aircon(right - .64, B ? 2.75 : 1.68);
  const ventY = B ? 2.85 : 1.94;
  box(TRIM, cx + .12, ventY, back - .045, .64, .43, .09);
  box(DARK, cx + .12, ventY, back - .095, .52, .32, .02);
  for (let i = 0; i < 5; i++) box(METAL, cx + .12, ventY - .125 + i * .0625, back - .112, .54, .025, .025);
  const pipeX = right - .12, pipeTop = B ? 4.37 : 2.61;
  cylinder(EDGE, pipeX, (pipeTop + .16) / 2, back - .065, .035, pipeTop - .16, { ...cyl, seg: 8 });
  for (const y of [.48, 1.7, pipeTop - .14]) box(METAL, pipeX, y, back - .041, .09, .035, .09);
  box(EDGE, pipeX - .06, .15, back - .065, .15, .07, .07);
  const binX = cx + .25;
  roundedBox(ACCENT, binX, .3, back - .12, .34, .6, .2, .035, soft);
  box(TRIM, binX, .615, back - .12, .38, .045, .23);
  label(binX, .37, back - .225, .25, .125, '-z', [192, 224, 64, 32]);
  plant(left + .26, back - .07, .7);

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld116 geometry exceeds budget: ${points}`);
  const bounds = allParts().filter((p) => !p.decal).map((p) => p.box);
  const min = [0, 1, 2].map((k) => Math.min(...bounds.map((b) => b.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...bounds.map((b) => b.max[k])));
  const wantedMin = [-W / 2, 0, -D / 2], wantedMax = [W / 2, H, D / 2];
  if (min.some((v, k) => Math.abs(v - wantedMin[k]) > 1e-7) || max.some((v, k) => Math.abs(v - wantedMax[k]) > 1e-7)) {
    throw Error(`bld116 catalog bounds mismatch: ${JSON.stringify({ min, max, wantedMin, wantedMax })}`);
  }
  return { materials, textures: await restaurantTextures(), bake: { strength: .15 } };
}
