import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { bundleTextures } from './_bundle-bld352-art.mjs';

const slate = [.115, .165, .185, 1];
const creamTrim = [.96, .885, .7, 1];

function polygon(material, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), normal = cross.map(n => n / length), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const positions = points.flat(), boxBounds = {
    min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
    max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
  };
  allParts().push({ material, positions, normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0], p[1] + p[2]]), indices, box: boxBounds });
}

function atlas(mat, x, y, z, w, h, facing, rect, texW, texH) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / texW, (v + rh) / texH, (u + rw) / texW, (v + rh) / texH,
    (u + rw) / texW, v / texH, u / texW, v / texH];
  return p;
}

function hipRoof(M, row, front, back, eave) {
  const halfW = row.w / 2, halfD = row.d / 2, ridgeHalf = row.w * .29, ridgeZ = (front + back) / 2;
  const left = -halfW, right = halfW, fz = halfD, bz = -halfD, peak = row.h;
  const rl = [-ridgeHalf, peak, ridgeZ], rr = [ridgeHalf, peak, ridgeZ];
  polygon(M.roof, [[left, eave, fz], [right, eave, fz], rr, rl]);
  polygon(M.roof, [[right, eave, bz], [left, eave, bz], rl, rr]);
  polygon(M.roof, [[left, eave, bz], [left, eave, fz], rl]);
  polygon(M.roof, [[right, eave, fz], [right, eave, bz], rr]);
  // Narrow, flat eave boards emphasize the original hipped roof without changing its outline.
  box(M.roofEdge, 0, eave - .035, fz - .045, row.w, .11, .09);
  box(M.roofEdge, 0, eave - .035, bz + .045, row.w, .11, .09);
  box(M.roofEdge, left + .045, eave - .035, 0, .09, .11, row.d - .09);
  box(M.roofEdge, right - .045, eave - .035, 0, .09, .11, row.d - .09);
}

function flatRoof(M, row, bodyH, shortDepth) {
  box(M.roof, 0, bodyH + .045, 0, row.w, .13, row.d);
  const wall = .11, top = bodyH + .22;
  for (const s of [-1, 1]) {
    box(M.parapet, s * (row.w / 2 - wall / 2), bodyH + .18, 0, wall, .23, row.d - .04);
    box(M.parapet, 0, bodyH + .18, s * (row.d / 2 - wall / 2), row.w - .04, .23, wall);
  }
  // Low rooftop condenser, set on the roof clear of the thin parapet.
  const x = row.w * .19, z = -shortDepth * .21, unitH = Math.min(.58, row.h - top - .05), unitY = top + unitH / 2;
  box(M.ac, x, unitY, z, 1.02, unitH, .72);
  box(M.acTop, x, top + unitH + .025, z, 1.06, .05, .76);
  for (let i = 0; i < 5; i++) box(M.acVent, x - .36 + i * .18, unitY, z + .368, .035, unitH * .62, .018);
  box(M.acVent, x, top + unitH * .45, z + .38, .62, .035, .025);
  box(M.pipe, x + .54, top + .06, z - .19, .06, .12, .06);
}

function shell(M, row, f, bodyH, doorTop) {
  const xL = -f.bodyW / 2, xR = f.bodyW / 2, back = f.back, entry = f.entryZ, front = f.front;
  const depth = entry - back;
  box(M.wall, 0, bodyH / 2, (entry + back) / 2, f.bodyW, bodyH, depth);
  // The short forward return leaves a real recessed doorway rather than a door painted on a solid facade.
  const gap = f.doorW + .2;
  const sideW = (f.bodyW - gap) / 2;
  box(M.wall, xL + sideW / 2, bodyH / 2, (front + entry) / 2, sideW, bodyH, front - entry);
  box(M.wall, xR - sideW / 2, bodyH / 2, (front + entry) / 2, sideW, bodyH, front - entry);
  box(M.wall, 0, (doorTop + bodyH) / 2, (front + entry) / 2, gap, bodyH - doorTop, front - entry);
  // Reveals at the entrance sides, connecting the recessed door to the outside face.
  for (const s of [-1, 1]) box(M.trim, s * (f.doorW / 2 + .035), doorTop / 2, (front + entry) / 2,
    .07, doorTop, front - entry + .015);
  // A restrained raised plinth follows the walls, not a surrounding plaza.
  box(M.plinth, 0, .12, (back + front) / 2, f.bodyW, .24, front - back);
  box(M.plinth, 0, .26, front + .014, f.bodyW, .045, .035);
}

function windowAt(M, x, y, z, w, h, facing, goods = false, variant = false) {
  const start = allParts().length;
  const side = facing === '+x' || facing === '-x';
  const paneZ = side ? .012 : .052, frameZ = side ? .03 : .09, railDepth = side ? .04 : .085;
  // The opaque jade pane is separate from its projecting cream frame and mullions.
  box(M.glass, 0, 0, paneZ, w - .14, h - .14, side ? .018 : .026);
  if (goods) {
    if (M.realtor) {
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * w * .23;
        box([M.displayA, M.displayB, M.displayC][i], xx, -.13 + i % 2 * .055, .073, w * .18, .2, .055);
        box(M.paper, xx, -.045 + i % 2 * .055, .104, w * .13, .018, .012);
      }
      // Little house model in the center of the realtor display.
      box(M.paper, 0, .2, .075, .27, .19, .15);
      polygon(M.roof, [[-.17, .29, .13], [.17, .29, .13], [0, .43, .13]]);
      box(M.door, 0, .16, .156, .055, .11, .025);
    } else {
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * w * .23;
        box(i === 1 ? M.gold : M.displayA, xx, -.14 + i % 2 * .05, .073, w * .18, .18, .05);
        box(M.paper, xx, -.11 + i % 2 * .05, .103, w * .12, .025, .012);
        box(M.displayB, xx, .16, .073, w * .17, .1, .05);
      }
    }
  } else {
    box(M.curtain, -w * .34, 0, side ? .02 : .072, .09, h - .19, side ? .014 : .018);
    box(M.curtain, w * .34, 0, side ? .02 : .072, .09, h - .19, side ? .014 : .018);
    box(M.sillFlower, w * .2, -h * .3, side ? .02 : .078, .17, .09, side ? .025 : .035);
  }
  for (const s of [-1, 1]) box(M.trim, s * (w / 2 - .035), 0, frameZ, .07, h, railDepth);
  for (const s of [-1, 1]) box(M.trim, 0, s * (h / 2 - .035), frameZ, w - .12, .07, railDepth);
  box(M.trim, 0, 0, frameZ + (side ? .003 : .014), .035, h - .13, side ? .025 : .035);
  box(M.trim, 0, -.05, frameZ + (side ? .003 : .02), w - .13, .035, side ? .025 : .035);
  box(M.trim, 0, -h / 2 - .035, side ? .025 : .12, w + .1, .08, side ? .045 : .18);
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function frontWindows(M, row, f, B, exchange) {
  const xs = B ? [-row.w * .29, row.w * .29] : [-row.w * .29, row.w * .29];
  for (let i = 0; i < xs.length; i++) windowAt(M, xs[i], B ? .98 : 1.02, f.front, B ? .88 : .84, .78, '+z', true, i > 0);
  for (let i = 0; i < xs.length; i++) windowAt(M, xs[i], B ? 3.45 : 2.57, f.front, B ? .84 : .83, B ? .76 : .62, '+z', false, i > 0);
  // B has a second-floor landing row on its long side wall; A keeps two rows under the hipped eaves.
  const zs = [f.back + (f.front - f.back) * .34, f.back + (f.front - f.back) * .72];
  const levels = B ? [.95, 2.45, 3.67] : [1.04, 2.27];
  for (const side of [-1, 1]) for (const y of levels) for (let i = 0; i < zs.length; i++) {
    windowAt(M, side * f.bodyW / 2, y, zs[i], .72, .68, side > 0 ? '+x' : '-x', false, i > 0);
  }
}

function upperFlowerBoxes(M, row, f) {
  const y = 2.99, z = f.front + .14, width = .74;
  for (const x of [-row.w * .29, row.w * .29]) {
    for (const s of [-1, 1]) {
      box(M.metal, x + s * width * .32, y - .105, f.front + .06, .04, .19, .07);
      box(M.metal, x + s * width * .32, y - .19, z, .04, .035, .22);
    }
    box(M.pot, x, y, z, width, .16, .22);
    box(M.metal, x, y + .083, z, width - .05, .018, .17);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * .2;
      box(M.leaf, xx, y + .19, z, .045, .17, .055);
      box(i === 0 ? M.flower : M.leafLight, xx, y + .27, z + (i % 2) * .025, .105, .09, .095);
    }
  }
}

function entry(M, row, f, B, exchange, signMat) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C14 entrance must face +z');
  const bottom = .14, height = (B ? 2.04 : 1.98), width = B ? .98 : .9, panelZ = z + .045;
  box(M.doorFrame, x - width / 2 - .045, bottom + height / 2, panelZ, .09, height + .1, .12);
  box(M.doorFrame, x + width / 2 + .045, bottom + height / 2, panelZ, .09, height + .1, .12);
  box(M.doorFrame, x, bottom + height + .05, panelZ, width + .18, .1, .12);
  box(M.door, x, bottom + height / 2, panelZ + .015, width, height, .065);
  // Narrow warm-metal inlays echo the glazed vertical panels in the original entry door.
  for (const s of [-1, 1]) {
    box(M.gold, x + s * width * .27, bottom + height / 2, panelZ + .052, .018, height - .2, .012);
    box(M.glass, x + s * width * .16, bottom + height * .74, panelZ + .055, .105, height * .22, .018);
  }
  box(M.gold, x + width * .31, .97, panelZ + .065, .028, .19, .025);
  cylinder(M.gold, x + width * .31, .9, panelZ + .076, .034, .018, { axis: 'z', seg: 8, res: 3 });
  // Two shallow stone steps bridge the recessed door to the entrance marker.
  box(M.stone, x, .075, z + .12, 1.28, .15, .42);
  box(M.stoneLight, x, .18, z + .24, 1.12, .07, .22);
  box(M.dark, x, .22, z + .24, .72, .018, .12);
  const lampX = x + .72, lampZ = f.front + .08;
  box(M.metal, lampX, 1.68, lampZ, .18, .25, .13);
  box(M.lamp, lampX, 1.68, lampZ + .076, .12, .15, .025);
  box(M.metal, lampX, 1.82, lampZ, .23, .035, .17);
  atlas(signMat, x - .57, 1.66, f.front + .055, .34, .17, '+z', [exchange ? 0 : 128, B ? 64 : 0, 128, 64], 256, 128);
  atlas(signMat, x - .62, 1.95, f.front + .057, .26, .14, '+z', [exchange ? 0 : 128, B ? 64 : 0, 128, 64], 256, 128);
  // Wall-mounted number plate stands proud of the facade, beside the door light.
  box(M.trim, x + .63, .52, f.front + .05, .31, .23, .045);
  atlas(signMat, x + .63, .52, f.front + .077, .28, .18, '+z', [exchange ? 0 : 128, B ? 64 : 0, 128, 64], 256, 128);
}

function canopyAndSign(M, row, f, B, exchange, signMat) {
  const width = f.bodyW - .78, depth = 1.0, y = B ? 2.22 : 2.18, z = f.front + .06;
  box(M.canopy, 0, y, z, width, .15, depth);
  box(M.canopyEdge, 0, y - .105, z + depth / 2 - .018, width, .075, .035);
  const count = Math.floor(width / .42);
  for (let i = 0; i < count; i += 2) box(M.canopyStripe, -width / 2 + (i + .5) * width / count,
    y - .105, z + depth / 2 - .006, width / count * .48, .062, .008);
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - .13);
    box(M.post, x, y / 2, z + depth / 2 - .13, .11, y, .11);
    box(M.post, x, y + .018, z + depth / 2 - .13, .19, .06, .19);
  }
  // The original small upright sign remains centered over the green canopy.
  const signW = 1.9, signH = .55, sy = B ? 2.65 : 2.62, sz = f.front + .43;
  box(M.signBoard, 0, sy, sz, signW, signH, .09);
  box(M.signFrame, 0, sy, sz + .052, signW + .06, signH + .06, .025);
  atlas(signMat, 0, sy, sz + .068, signW - .08, signH - .08, '+z', [B ? 256 : 0, exchange ? 0 : 128, 256, 128], 512, 256);
  // Add the A/B sign distinction in a small colored enamel tab without replacing the main Korean shop name.
  box(M.signTab, signW * .39, sy - .34, sz + .04, .35, .14, .06);
  box(M.signGold, signW * .39, sy - .34, sz + .074, .25, .025, .01);
}

function roofUtilities(M, row, f, B) {
  // Tall rainwater pipes are fixed to the rear corners and terminate above the ground.
  for (const side of [-1, 1]) {
    const x = side * (f.bodyW / 2 - .11), z = f.back + .065;
    const top = B ? 4.28 : 2.82;
    cylinder(M.pipe, x, (top + .12) / 2, z, .038, top - .12, { seg: 8, res: 5 });
    for (const y of [.42, 1.3, B ? 2.4 : 2.25]) box(M.pipeClip, x, y, z + .05, .095, .045, .055);
    cylinder(M.pipe, x, .12, z + .04, .038, .1, { axis: 'z', seg: 8, res: 5 });
  }
  // Wall AC on the less prominent side, on two small brackets with a drain line.
  const projection = row.w / 2 - f.bodyW / 2;
  const x = f.bodyW / 2 + projection / 2, outer = row.w / 2;
  const y = B ? 2.93 : 1.76, z = f.back + (f.front - f.back) * .42;
  box(M.metal, f.bodyW / 2 + projection * .22, y - .22, z, projection * .44, .04, .52);
  box(M.ac, x, y, z, projection, .4, .7);
  cylinder(M.acVent, outer - .008, y, z - .18, .14, .012, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.acVentDark, outer - .008, y, z - .18, .09, .014, { axis: 'x', seg: 10, res: 5 });
  for (let i = 0; i < 5; i++) box(M.acVentDark, outer - .008, y - .14 + i * .07, z + .25, .014, .02, .31);
  box(M.pipe, outer - .028, y - .28, z + .31, .05, .28, .04);
  // A modest pair of roof vents stays below the A ridge; B already has its rooftop condenser.
  if (!B) {
    const vz = f.back + .82, vy = 2.98 + (row.h - 2.98) * .43;
    box(M.vent, .62, vy, vz, .32, .13, .24);
    box(M.roofEdge, .62, vy + .075, vz, .36, .025, .28);
  }
}

function streetDetails(M, row, f, B, exchange) {
  // Small bench on the front-right side and planters by the storefront.
  const bx = f.bodyW * .31, bz = f.front + .42;
  for (const s of [-1, 1]) {
    box(M.metal, bx + s * .36, .2, bz, .055, .35, .26);
    box(M.metal, bx + s * .36, .46, bz - .09, .035, .36, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .37, bz - .1 + i * .09, .9, .045, .075);
  for (const [x, z, tint] of [[-f.bodyW * .38, f.front + .33, M.leaf], [f.bodyW * .39, f.front + .32, M.flower]]) {
    cylinder(M.pot, x, .15, z, .14, .3, { seg: 8, res: 5 });
    cylinder(M.potRim, x, .31, z, .155, .04, { seg: 8, res: 5 });
    box(tint, x, .49, z, .27, .3, .23);
    box(M.leafLight, x - .08, .58, z + .035, .12, .2, .11);
    box(exchange ? M.gold : M.flower, x + .08, .62, z - .04, .09, .09, .09);
  }
  // One curbside pair of waste/recycling bins tucks under the rear eave.
  for (let i = 0; i < 2; i++) {
    const x = f.bodyW * .27 + i * .34, z = f.back + .19;
    box(i ? M.binBlue : M.binGreen, x, .27, z, .28, .52, .25);
    box(M.metal, x, .545, z, .31, .045, .27);
    box(M.trim, x, .31, z + .143, .16, .12, .018);
  }
}

function makeMaterials(B, exchange) {
  const materials = [], M = {};
  const add = (name, color) => M[name] = materials.push({ name, color }) - 1;
  add('warm ivory render', B ? [.96, .89, .73, 1] : [.94, .85, .67, 1]);
  add('dark slate roof', slate); add('slate edge', [.15, .205, .22, 1]);
  add('cream parapet and window trim', creamTrim); add('warm foundation stone', [.59, .51, .39, 1]);
  add('foundation highlight', [.83, .75, .6, 1]); add('olive shop canopy', B ? [.23, .34, .16, 1] : [.29, .4, .19, 1]);
  add('canopy valance', exchange ? [.86, .78, .48, 1] : [.89, .79, .64, 1]);
  add('canopy accent stripe', exchange ? [.92, .85, .62, 1] : [.47, .25, .17, 1]);
  add('deep exchange teal door', exchange ? (B ? [.075, .18, .22, 1] : [.08, .24, .20, 1]) : (B ? [.19, .23, .36, 1] : [.27, .18, .15, 1]));
  add('dark door frame', [.28, .23, .17, 1]); add('flat jade glass', [.36, .67, .59, 1]);
  add('honey brass', [.72, .49, .18, 1]); add('curtain', [.9, .75, .67, 1]);
  add('window display green', [.2, .48, .33, 1]); add('window display coral', [.82, .36, .22, 1]);
  add('window display blue', [.24, .48, .64, 1]); add('paper and product labels', [.96, .87, .67, 1]);
  add('flowerbox ochre', [.69, .33, .22, 1]); add('dark steel', [.19, .23, .24, 1]);
  add('painted steel', [.43, .52, .52, 1]); add('aircon enamel', [.78, .81, .75, 1]);
  add('aircon top', [.86, .86, .78, 1]); add('aircon vents', [.34, .4, .4, 1]);
  add('rain pipe', [.31, .44, .4, 1]); add('pipe brackets', [.5, .51, .45, 1]);
  add('warm timber', [.48, .31, .19, 1]); add('leaf green', [.27, .46, .2, 1]);
  add('leaf highlights', [.44, .62, .28, 1]); add('flower pot terracotta', [.66, .34, .21, 1]);
  add('flower', [.9, .61, .23, 1]); add('exchange/realtor sign enamel', exchange ? [.18, .35, .28, 1] : [.32, .23, .2, 1]);
  add('sign frame', [.77, .58, .29, 1]); add('sign tab', exchange ? [.73, .52, .2, 1] : [.3, .45, .52, 1]);
  add('roof vent', [.45, .48, .43, 1]); add('green recycling bin', [.25, .43, .3, 1]);
  add('blue recycling bin', [.22, .38, .51, 1]); add('warm lamp glow', [.98, .78, .36, 1]);
  M.realtor = !exchange;
  M.roof = M['dark slate roof']; M.roofEdge = M['slate edge'];
  M.trim = M['cream parapet and window trim']; M.plinth = M['warm foundation stone'];
  M.canopy = M['olive shop canopy']; M.canopyEdge = M['canopy valance'];
  M.canopyStripe = M['canopy accent stripe']; M.door = M['deep exchange teal door'];
  M.doorFrame = M['dark door frame']; M.glass = M['flat jade glass']; M.gold = M['honey brass'];
  M.displayA = M['window display green']; M.displayB = M['window display coral'];
  M.displayC = M['window display blue']; M.paper = M['paper and product labels'];
  M.sillFlower = M['flowerbox ochre']; M.metal = M['dark steel']; M.ac = M['aircon enamel'];
  M.acTop = M['aircon top']; M.acVent = M['aircon vents']; M.acVentDark = M['aircon vents'];
  M.pipe = M['rain pipe']; M.pipeClip = M['pipe brackets']; M.wood = M['warm timber']; M.post = M.wood;
  M.leaf = M['leaf green']; M.leafLight = M['leaf highlights']; M.pot = M['flower pot terracotta'];
  M.potRim = M['flower pot terracotta']; M.signBoard = M['exchange/realtor sign enamel'];
  M.signFrame = M['sign frame']; M.signTab = M['sign tab']; M.signGold = M.gold;
  M.vent = M['roof vent']; M.parapet = M.trim; M.stone = M.plinth; M.stoneLight = M['foundation highlight'];
  M.dark = M.metal; M.binGreen = M['green recycling bin']; M.binBlue = M['blue recycling bin'];
  M.lamp = M['warm lamp glow'];
  return { materials, M };
}

export async function makeC14(row, exchange) {
  const B = row.h > 4.5;
  const { materials, M } = makeMaterials(B, exchange);
  M.signImage = materials.push({ name: 'Korean shop sign artwork', color: [1, 1, 1, 1], texture: 0 }) - 1;
  M.labelImage = materials.push({ name: 'Korean number plates', color: [1, 1, 1, 1], texture: 1 }) - 1;
  const f = {
    bodyW: row.w - (B ? .1 : .13), back: -row.d / 2,
    entryZ: row.entrance.z, front: row.entrance.z + .3,
    doorW: B ? .98 : .9,
  };
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('C14 entrance must face +z');
  const bodyH = B ? 4.38 : 2.98, doorTop = B ? 2.23 : 2.2;
  shell(M, row, f, bodyH, doorTop);
  if (B) flatRoof(M, row, bodyH, row.d);
  else hipRoof(M, row, f.front, f.back, bodyH);
  frontWindows(M, row, f, B, exchange);
  if (B) upperFlowerBoxes(M, row, f);
  canopyAndSign(M, row, f, B, exchange, M.signImage);
  entry(M, row, f, B, exchange, M.labelImage);
  roofUtilities(M, row, f, B);
  streetDetails(M, row, f, B, exchange);
  const [signTexture, labelTexture] = await bundleTextures();
  return { materials, textures: [signTexture, labelTexture], bake: { strength: .15 } };
}
