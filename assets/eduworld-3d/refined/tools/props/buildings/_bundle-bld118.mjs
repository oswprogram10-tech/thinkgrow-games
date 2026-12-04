// Retain the original four shop shells and refine their joinery, signs, food
// displays, and street/service details within the catalog bounds.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld118-original.mjs';
import { ACCENTS, shopTextures } from './_bundle-bld118-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (rgb) => [...rgb.map((v) => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const soft = { seg: 1, res: 10 }, round = { seg: 10, res: 10 };
const near = (v, n) => Math.abs(v - n) < .007;

function atlas(material, x, y, z, w, h, facing, rect, size = [256, 256]) {
  const part = decal(material, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (rect[0] + part.uvs[i] * rect[2]) / size[0];
    part.uvs[i + 1] = (rect[1] + part.uvs[i + 1] * rect[3]) / size[1];
  }
  return part;
}

export async function makeShop(row, kind) {
  const B = row.h > 4, gimbap = kind === 'gimbap', look = (gimbap ? 0 : 2) + (B ? 1 : 0);
  const source = sourceParts(row.short), shell = source.find((p) => near(p.sourceColor[0], .863) && bounds(p).h > 2);
  const mass = bounds(shell), { min, max } = shell.box;
  const left = min[0], right = max[0], back = min[2], front = max[2];
  const { x: ex, z: ez, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('bld118 expects the listed +z entrances');
  const materials = [];
  const mat = (name, color, texture) => {
    materials.push({ name, ...(color ? { color: linear(color) } : {}), ...(texture !== undefined ? { texture } : {}) });
    return materials.length - 1;
  };
  const wallColor = gimbap ? (B ? mix(P.mint, P.ivory, .56) : mix(P.cream, P.butter, .13)) : (B ? mix(P.butter, P.ivory, .36) : mix(P.peach, P.cream, .65));
  const WALL = mat('Smooth flat painted shop render', wallColor);
  const TRIM = mat('Ivory window frames and roof coping', P.ivory);
  const BASE = mat('Sandstone foundation and entrance steps', P.sand);
  const WOOD = mat('Oak barrel table, stools, bench and canopy posts', null, 3);
  const ROOF = mat('Slate roof tiles on the unchanged original roof', null, 4);
  const BRICK = mat('Clay brick plinth and original chimney', null, 5);
  const ACCENT = mat('Distinctive shop painted joinery', ACCENTS[look]);
  const BRASS = mat('Matte brass hardware and barrel bands', P.brass);
  const METAL = mat('Matte service metal and brackets', P.warmGrey);
  const DARK = mat('Vent recesses and rubber', P.charcoal);
  const LEAF = mat('Green herbs and plants', P.sage.map((v, i) => v * [.63, .78, .53][i]));
  const POT = mat('Terracotta planters', P.clay);
  const LIGHT = mat('Warm lamp panes', P.butter);
  const SIGN = mat('Shared Korean signboard atlas', null, 0);
  const LABEL = mat('Shared Korean menus, labels and addresses', null, 1);
  const DISPLAY = mat('Clean flat jade glass with small interior furnishings', null, 2);
  materials.push({ name: 'Original opaque jade glass', color: [.347, .624, .558, 1] });
  const GLASS = materials.length - 1;
  materials.push({ name: 'Original green A or terracotta B full-width canopy', color: B ? [.485, .159, .089, 1] : [.283, .366, .181, 1] });
  const AWNING = materials.length - 1;
  materials.push({ name: 'Original slate gutters, ridges and downpipes', color: [.122, .178, .202, 1] });
  const EDGE = materials.length - 1;

  const frontLeaf = source.find((p) => near(p.sourceColor[0], .138) && bounds(p).h > 1 && bounds(p).z > front);
  const doorMove = ez - frontLeaf.box.max[2];
  const sign = source.find((p) => near(p.sourceColor[0], .138) && near(bounds(p).h, .75));
  const sb = bounds(sign);
  const canopy = source.find((p) => (near(p.sourceColor[0], .283) || near(p.sourceColor[0], .485)) && bounds(p).w > 2);
  const cb = bounds(canopy);
  const barrel = source.find((p) => near(p.sourceColor[0], .617) && near(bounds(p).w, .64));
  // The A barrel defines the catalog's foremost point. Inset its body by the
  // new tabletop's 14 mm rim so that the final footprint remains exact.
  if (!B) transform(barrel, { move: [0, 0, -.014] });
  const barrelBox = bounds(barrel);
  const windows = [];

  // Preserve all original visible structural pieces. The old generic cup logo
  // is replaced in its existing sign location with a Korean name and food icon.
  for (const part of source) {
    const b = bounds(part), c = part.sourceColor[0];
    if (part.sourceMaterial === 2 && near(c, .947)) continue;
    if (near(c, .578) && near(b.w, .9) && b.z > front) continue;
    let material;
    if (near(c, .863)) material = WALL;
    else if (near(c, .947)) material = TRIM;
    else if (near(c, .578)) material = BASE;
    else if (near(c, .509)) material = BRICK;
    else if (near(c, .138)) material = ACCENT;
    else if (near(c, .617)) material = WOOD;
    else if (near(c, .658)) material = BRASS;
    else if (near(c, .122) || near(c, .118)) material = b.h > .3 ? ROOF : EDGE;
    else if (near(c, .283) || near(c, .485)) material = AWNING;
    else if (near(c, .347)) material = GLASS;
    else throw Error('Unclassified bld118 source colour ' + part.sourceColor);
    // Shift the original front door, surround, slats and handle as an assembly.
    const entryPiece = b.y < 1.8 && b.h > .02 && b.z > front && Math.abs(b.x - ex) < .45 && b.w < .9 && b.d < .15;
    if (entryPiece) transform(part, { move: [0, 0, doorMove] });
    part.material = material;
    if (material === ROOF || material === BRICK || material === WOOD) {
      const scale = material === ROOF ? 2.2 : material === BRICK ? .9 : .75;
      part.uvs = part.uvs.map((v) => v / scale);
    }
    if (material === GLASS) windows.push(part);
    if (part.sourceAlpha === 'BLEND' && part.sourceColor[3] < 1) {
      materials.push({ name: 'Retained original translucent pane', color: part.sourceColor, alpha: 'blend' });
      part.material = materials.length - 1;
    }
    allParts().push(part);
  }

  const label = (x, y, z, w, h, facing, rect) => atlas(LABEL, x, y, z, w, h, facing, rect);
  function plant(x, z, s = 1, floor = 0) {
    cylinder(POT, x, floor + .12 * s, z, .13 * s, .24 * s, round);
    cylinder(TRIM, x, floor + .235 * s, z, .14 * s, .03 * s, round);
    cylinder(DARK, x, floor + .252 * s, z, .111 * s, .008, round);
    box(LEAF, x, floor + .39 * s, z, .027, .28 * s, .027);
    for (const [dx, dz, yy, angle] of [[-.07, 0, .34, -30], [.07, .01, .41, 30], [0, -.055, .49, -22]]) {
      const p = roundedBox(LEAF, x + dx * s, floor + yy * s, z + dz * s, .16 * s, .075 * s, .1 * s, .03 * s, soft);
      transform(p, { rotZ: angle, about: [x + dx * s, floor + yy * s, z + dz * s] });
    }
  }
  function lamp(x, y, z, facing = '+z') {
    const n = facing === '+z' ? 1 : -1;
    box(ACCENT, x, y, z + n * .018, .12, .21, .045);
    box(BRASS, x, y + .055, z + n * .075, .035, .035, .13);
    roundedBox(LIGHT, x, y - .025, z + n * .14, .12, .17, .11, .014, soft);
    box(ACCENT, x, y + .075, z + n * .14, .17, .035, .16);
    box(ACCENT, x, y - .122, z + n * .14, .14, .025, .13);
  }
  function littleWindow(x, y, z, w, h, facing = '+z') {
    const n = facing === '-z' ? -1 : 1;
    box(GLASS, x, y, z + n * .042, w - .13, h - .13, .02);
    atlas(DISPLAY, x, y, z + n * .056, w - .13, h - .13, facing, [0, 128, 128, 128]);
    for (const s of [-1, 1]) {
      box(TRIM, x + s * (w / 2 - .0325), y, z + n * .045, .065, h, .07);
      box(TRIM, x, y + s * (h / 2 - .0325), z + n * .045, w - .13, .065, .07);
    }
    box(TRIM, x, y, z + n * .089, .035, h - .13, .025);
    box(TRIM, x, y - h / 2 - .005, z + n * .06, w + .08, .06, .16);
  }

  // Narrow entry returns reach the catalog entrance beneath the original canopy.
  const foundation = bounds(source.find((p) => near(p.sourceColor[0], .578) && bounds(p).w > 3 && bounds(p).y < .2));
  box(BASE, foundation.x, .01, foundation.z, foundation.w, .02, foundation.d);
  const porchDepth = ez - front - .055;
  for (const s of [-1, 1]) box(WALL, ex + s * .4075, .94, front + porchDepth / 2, .065, 1.52, porchDepth);
  box(TRIM, ex, 1.665, front + porchDepth / 2, .88, .07, porchDepth);
  box(BASE, ex, .09, front + (ez - front) / 2, .88, .18, ez - front);
  box(BASE, ex, .04, ez + .075, 1.01, .08, .29);
  box(BASE, ex, .125, ez + .015, .9, .09, .21);
  box(GLASS, ex, 1.21, ez + .004, .51, .47, .008);
  for (const s of [-1, 1]) {
    box(TRIM, ex + s * .27, 1.21, ez + .013, .03, .53, .018);
    box(TRIM, ex, 1.21 + s * .25, ez + .013, .51, .03, .018);
  }
  label(ex, 1.25, ez + .021, .3, .115, '+z', [0, 160, 64, 24]);
  box(BRASS, ex + .215, .91, ez + .057, .027, .2, .04);
  lamp(ex + .57, 1.69, front);
  box(ACCENT, ex - .57, 1.74, front + .035, .29, .18, .065);
  label(ex - .57, 1.74, front + .071, .26, .13, '+z', [look * 64, 192, 64, 32]);

  // Original clean glass, mullions and frame thicknesses remain. Small interior
  // scenes are offset 4 mm in front of the source panes to avoid coplanar faces.
  for (const p of windows) {
    const b = bounds(p), side = b.w < .05, upper = b.y > 2;
    const rect = side ? [128, 128, 128, 128] : upper ? [0, 128, 128, 128] : [gimbap ? 0 : 128, 0, 128, 128];
    if (side) atlas(DISPLAY, p.box.max[0] + .004, b.y, b.z, b.d, b.h, '+x', rect);
    else atlas(DISPLAY, b.x, b.y, p.box.max[2] + .004, b.w, b.h, '+z', rect);
  }

  // Source-size signboard, visibly anchored to the canopy and wall.
  atlas(SIGN, sb.x, sb.y, sign.box.max[2] + .004, sb.w - .045, sb.h - .045, '+z', [look % 2 * 256, Math.floor(look / 2) * 128, 256, 128], [512, 256]);
  for (const dx of [-.54, .54]) {
    const signBack = sign.box.min[2], canopyTop = canopy.box.max[1], signBottom = sign.box.min[1];
    box(METAL, sb.x + dx, sb.y, (front + signBack) / 2, .04, .04, signBack - front + .012);
    box(ACCENT, sb.x + dx, (canopyTop + signBottom) / 2, sb.z, .045, signBottom - canopyTop + .008, .06);
  }
  // Preserve full canopy depth/colour and B's posts and side return.
  const stripeY = canopy.box.max[1] + .004;
  for (let x = cb.x - cb.w / 2 + .18; x < cb.x + cb.w / 2 - .1; x += .43) {
    box(TRIM, x, stripeY, cb.z, .045, .006, cb.d - .018);
  }
  box(TRIM, cb.x, canopy.box.min[1] - .009, canopy.box.max[2] - .01, cb.w - .02, .018, .02);
  if (B) {
    for (const p of source.filter((p) => near(p.sourceColor[0], .617) && near(bounds(p).w, .1) && bounds(p).h > 2)) {
      const b = bounds(p);
      box(BRASS, b.x, .06, b.z, .106, .12, .106);
    }
    const sideCanopy = source.find((p) => near(p.sourceColor[0], .485) && bounds(p).w < 1 && bounds(p).d > 2);
    const side = bounds(sideCanopy);
    for (let z = sideCanopy.box.min[2] + .17; z < sideCanopy.box.max[2] - .1; z += .43) {
      box(TRIM, side.x, sideCanopy.box.max[1] + .004, z, side.w - .018, .006, .045);
    }
    box(TRIM, sideCanopy.box.max[0] - .01, sideCanopy.box.min[1] - .009, side.z, .02, .018, side.d - .02);
  }

  // A supported herb box below the forward side window adds life on the lane.
  const sideWindow = windows.filter((p) => bounds(p).w < .05).sort((a, b) => bounds(b).z - bounds(a).z)[0];
  const herbZ = bounds(sideWindow).z, herbX = right + .125;
  box(POT, herbX, .515, herbZ, .2, .14, .5);
  box(TRIM, herbX, .592, herbZ, .22, .028, .53);
  for (const dz of [-.17, .17]) box(METAL, right + .065, .51, herbZ + dz, .15, .15, .035);
  for (const dz of [-.15, 0, .15]) roundedBox(LEAF, herbX, .66, herbZ + dz, .15, .13, .17, .035, soft);

  // Retained barrel and stools gain feet, timber tops, hoops and condiments.
  cylinder(WOOD, barrelBox.x, .06, barrelBox.z, .23, .12, { ...round, seg: 12 });
  for (const y of [.25, .57]) cylinder(BRASS, barrelBox.x, y, barrelBox.z, .323, .025, { ...round, seg: 12 });
  cylinder(WOOD, barrelBox.x, .714, barrelBox.z, .334, .028, { ...round, seg: 12 });
  box(TRIM, barrelBox.x, .738, barrelBox.z, .23, .02, .15);
  for (const [dx, material, h] of [[-.055, ACCENT, .11], [.055, TRIM, .14]]) {
    cylinder(material, barrelBox.x + dx, .748 + h / 2, barrelBox.z, .032, h, { ...round, seg: 8 });
    cylinder(BRASS, barrelBox.x + dx, .752 + h, barrelBox.z, .034, .012, { ...round, seg: 8 });
  }
  for (const stool of source.filter((p) => near(p.sourceColor[0], .947) && near(bounds(p).w, .25) && bounds(p).y < .4)) {
    const b = bounds(stool);
    for (const s of [-1, 1]) box(WOOD, b.x + s * .08, .05, b.z, .045, .1, .21);
    roundedBox(ACCENT, b.x, .433, b.z, .26, .026, .29, .009, soft);
  }

  // A real timber menu easel; its back legs meet the ground after rotation.
  const mx = ex + .72, mz = ez - .04;
  roundedBox(WOOD, mx, .47, mz, .43, .73, .055, .012, soft);
  label(mx, .48, mz + .032, .37, .63, '+z', [gimbap ? 0 : 128, 0, 128, 160]);
  for (const s of [-1, 1]) {
    box(WOOD, mx + s * .16, .06, mz, .035, .12, .04);
    const length = .7, tilt = 18, cy = (length * Math.cos(tilt * Math.PI / 180) + .035 * Math.sin(tilt * Math.PI / 180)) / 2 + 1e-8;
    const leg = box(WOOD, mx + s * .16, cy, mz - .14, .035, length, .035);
    transform(leg, { rotX: tilt, about: [mx + s * .16, cy, mz - .14] });
  }
  const seatX = right - .63, seatZ = ez - .05;
  for (const dz of [-.085, 0, .085]) box(WOOD, seatX, .43, seatZ + dz, .75, .05, .078);
  box(WOOD, seatX, .69, seatZ - .12, .75, .18, .04);
  for (const dx of [-.28, .28]) {
    box(ACCENT, seatX + dx, .2025, seatZ, .045, .405, .23);
    box(ACCENT, seatX + dx, .59, seatZ - .12, .035, .35, .035);
  }
  plant(right + .005, front + .13, .8);

  // Quiet brick plinth and corner strips give the flat walls a finished edge.
  for (const s of [-1, 1]) box(BRICK, mass.x + s * (mass.w / 2 + .005), .31, mass.z, .018, .26, mass.d);
  box(BRICK, mass.x, .31, back - .009, mass.w, .26, .018);
  for (const s of [-1, 1]) {
    box(TRIM, mass.x + s * (mass.w / 2 - .055), (max[1] + .44) / 2, front + .013, .085, max[1] - .44, .026);
    box(TRIM, mass.x + s * (mass.w / 2 - .055), (max[1] + .44) / 2, back - .013, .085, max[1] - .44, .026);
  }

  // Preserve and finish the original rear door rather than drawing a panel.
  const rearLeaf = source.find((p) => near(p.sourceColor[0], .138) && bounds(p).h > 1 && bounds(p).z < back);
  const rb = bounds(rearLeaf);
  box(BASE, rb.x, .045, back - .1, .87, .09, .27);
  box(BASE, rb.x, .135, back - .075, .75, .09, .19);
  label(rb.x, 1.4, rearLeaf.box.min[2] - .004, .4, .15, '-z', [128, 160, 64, 24]);
  box(BRASS, rb.x - .22, .91, rearLeaf.box.min[2] - .046, .024, .18, .03);
  lamp(rb.x + .58, 1.83, back, '-z');
  box(ACCENT, rb.x + .62, 1.12, back - .0325, .24, .23, .07);
  box(TRIM, rb.x + .62, 1.243, back - .04, .27, .026, .09);
  box(DARK, rb.x + .62, 1.16, back - .071, .17, .022, .009);
  box(BRASS, rb.x + .62, 1.06, back - .072, .035, .025, .013);

  // Bracketed AC, kitchen louvres, gutter-connected drain and recycling bin.
  const acx = right - .63, acy = B ? 2.65 : 1.56, acz = back - .105;
  for (const dx of [-.29, .29]) {
    box(METAL, acx + dx, acy - .255, back - .1, .04, .04, .22);
    box(METAL, acx + dx, acy - .2, back - .02, .04, .2, .04);
  }
  roundedBox(TRIM, acx, acy, acz, .81, .46, .18, .028, soft);
  cylinder(DARK, acx - .13, acy, acz - .098, .157, .014, { ...round, axis: 'z', seg: 12 });
  cylinder(METAL, acx - .13, acy, acz - .109, .137, .014, { ...round, axis: 'z', seg: 12 });
  for (const angle of [0, 45, 90, 135]) {
    const p = box(TRIM, acx - .13, acy, acz - .12, .28, .016, .012);
    transform(p, { rotZ: angle, about: [acx - .13, acy, acz - .12] });
  }
  for (let i = 0; i < 5; i++) box(METAL, acx + .23, acy - .12 + i * .06, acz - .098, .15, .014, .016);
  box(TRIM, acx + .44, acy - .23, back - .033, .032, .5, .042);
  const vy = B ? 2.75 : 1.92, vx = mass.x + .12;
  box(TRIM, vx, vy, back - .035, .62, .42, .075);
  box(DARK, vx, vy, back - .078, .5, .3, .016);
  for (let i = 0; i < 5; i++) box(METAL, vx, vy - .115 + i * .058, back - .096, .52, .024, .025);
  const pipeX = right - .1, pipeTop = B ? 4.37 : 2.63;
  cylinder(EDGE, pipeX, (pipeTop + .13) / 2, back - .067, .034, pipeTop - .13, { ...round, seg: 8 });
  box(EDGE, pipeX, pipeTop - .025, back - .132, .068, .068, .2);
  for (const y of [.46, 1.65, pipeTop - .18]) box(METAL, pipeX, y, back - .045, .088, .035, .08);
  box(EDGE, pipeX - .05, .13, back - .067, .13, .068, .068);
  const binX = mass.x + .22;
  roundedBox(ACCENT, binX, .28, back - .12, .32, .56, .2, .025, soft);
  box(TRIM, binX, .578, back - .12, .36, .036, .22);
  label(binX, .34, back - .224, .24, .1, '-z', [192, 160, 64, 24]);
  plant(left + .26, back - .08, .65);

  if (B) {
    // B keeps its three upper front windows, plus modest attached herb boxes.
    for (const p of windows.filter((p) => bounds(p).y > 3 && Math.abs(bounds(p).x - ex) > .5)) {
      const b = bounds(p);
      box(POT, b.x, 3.03, front + .115, .53, .14, .2);
      box(TRIM, b.x, 3.105, front + .115, .56, .025, .22);
      for (const dx of [-.17, 0, .17]) roundedBox(LEAF, b.x + dx, 3.17, front + .115, .17, .12, .15, .035, soft);
      for (const dx of [-.18, .18]) box(METAL, b.x + dx, 2.955, front + .055, .035, .08, .11);
    }
    littleWindow(mass.x + .55, 3.52, back, 1.12, .7, '-z');
    const room = source.find((p) => near(p.sourceColor[0], .863) && near(bounds(p).h, .65));
    const roomBox = bounds(room);
    littleWindow(roomBox.x, 4.64, room.box.max[2], .62, .35);
    label(roomBox.x, 4.36, room.box.max[2] + .004, .45, .115, '+z', [128, 224, 128, 32]);
    const tx = right - .54, tz = back + .71;
    for (const dx of [-.18, .18]) box(METAL, tx + dx, 4.33, tz, .055, .14, .35);
    cylinder(METAL, tx, 4.69, tz, .3, .58, { ...round, seg: 12 });
    for (const y of [4.45, 4.92]) cylinder(TRIM, tx, y, tz, .31, .03, { ...round, seg: 12 });
    cylinder(EDGE, tx, 5.005, tz, .105, .05, round);
    cylinder(METAL, tx + .315, 4.52, tz, .025, .52, { ...round, seg: 8 });
    box(BRASS, tx + .33, 4.56, tz, .09, .035, .035);
    box(BRASS, tx + .365, 4.59, tz, .025, .07, .025);
    box(ACCENT, tx + .365, 4.63, tz, .095, .02, .035);
    cylinder(METAL, right - .52, 4.5, front - .48, .095, .48, round);
    cylinder(EDGE, right - .52, 4.755, front - .48, .16, .05, round);
  }

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error('bld118 point budget exceeded: ' + points);
  const solid = allParts().filter((p) => !p.decal);
  const lower = [0, 1, 2].map((k) => Math.min(...solid.map((p) => p.box.min[k])));
  const upper = [0, 1, 2].map((k) => Math.max(...solid.map((p) => p.box.max[k])));
  const target = [row.w, row.h, row.d];
  if (target.some((v, k) => Math.abs(upper[k] - lower[k] - v) > .00002) || Math.abs(lower[1]) > .000001 || Math.abs(lower[0] + upper[0]) > .000001 || Math.abs(lower[2] + upper[2]) > .000001) {
    throw Error('bld118 must exactly fit the centered catalog bounds');
  }
  if (Math.abs(frontLeaf.box.max[2] - ez) > .000001 || Math.abs(bounds(frontLeaf).x - ex) > .000001) {
    throw Error('bld118 door must sit at the listed entrance');
  }
  return { materials, textures: await shopTextures(), bake: { strength: .15 } };
}
