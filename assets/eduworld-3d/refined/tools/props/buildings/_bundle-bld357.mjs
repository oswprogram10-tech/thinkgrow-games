import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld357-art.mjs';

const solid = { seg: 1, res: 6 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function polygon(material, pts, uv = 1) {
  const a = pts[1].map((v, k) => v - pts[0][k]), b = pts[2].map((v, k) => v - pts[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, normal = n.map(v => v / len), indices = [];
  for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: pts.flat(), normals: pts.flatMap(() => normal),
    uvs: pts.flatMap(p => [p[0] / uv, (p[1] + p[2]) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...pts.map(p => p[k]))) },
  };
  allParts().push(part);
}

// A shallow, closed roof facet: the upper silhouette stays the measured original outline.
function roofFacet(material, pts, thickness = .075) {
  polygon(material, pts, 1.3);
  polygon(material, pts.map(([x, y, z]) => [x, y - thickness, z]).reverse(), 1.3);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    polygon(material, [a, b, [b[0], b[1] - thickness, b[2]], [a[0], a[1] - thickness, a[2]]], 1.3);
  }
}

function hipRoof(M, row, eave, top, centerZ, depth, ridgeHalf) {
  const x = row.w / 2, zf = centerZ + depth / 2, zb = centerZ - depth / 2, rx = ridgeHalf;
  const fL = [-x, eave, zf], fR = [x, eave, zf], bL = [-x, eave, zb], bR = [x, eave, zb];
  const rL = [-rx, top, centerZ], rR = [rx, top, centerZ];
  roofFacet(M.roof, [fL, fR, rR, rL]);
  roofFacet(M.roof, [bR, bL, rL, rR]);
  roofFacet(M.roof, [bL, fL, rL]);
  roofFacet(M.roof, [fR, bR, rR]);
  // Narrow slate fascia keeps the roof edge crisp without growing beyond its catalog plan.
  box(M.roofEdge, 0, eave - .035, centerZ + depth / 2 - .035, row.w, .07, .07);
  box(M.roofEdge, 0, eave - .035, centerZ - depth / 2 + .035, row.w, .07, .07);
  box(M.roofEdge, -x + .035, eave - .035, centerZ, .07, .07, depth - .14);
  box(M.roofEdge, x - .035, eave - .035, centerZ, .07, .07, depth - .14);
}

function rooftopHip(M, cx, cz, width, depth, eave, top) {
  const x = width / 2, z = depth / 2, rx = width * .19;
  const fL = [cx - x, eave, cz + z], fR = [cx + x, eave, cz + z];
  const bL = [cx - x, eave, cz - z], bR = [cx + x, eave, cz - z];
  const rL = [cx - rx, top, cz], rR = [cx + rx, top, cz];
  roofFacet(M.roof, [fL, fR, rR, rL], .065);
  roofFacet(M.roof, [bR, bL, rL, rR], .065);
  roofFacet(M.roof, [bL, fL, rL], .065);
  roofFacet(M.roof, [fR, bR, rR], .065);
  box(M.roofEdge, cx, eave - .035, cz + z - .035, width, .07, .07);
  box(M.roofEdge, cx, eave - .035, cz - z + .035, width, .07, .07);
  box(M.roofEdge, cx - x + .035, eave - .035, cz, .07, .07, depth - .14);
  box(M.roofEdge, cx + x - .035, eave - .035, cz, .07, .07, depth - .14);
}

function facade(M, f, B) {
  const yBottom = .12, yTop = B ? 4.12 : 3.28, winBottom = .68, winTop = 2.42;
  const winW = B ? 2.35 : 2.15, winX = B ? 2.15 : 1.98;
  const doorW = .92, doorTop = 2.08;
  const openings = [
    [-winX - winW / 2, -winX + winW / 2, winBottom, winTop],
    [-doorW / 2, doorW / 2, yBottom, doorTop],
    [winX - winW / 2, winX + winW / 2, winBottom, winTop],
  ];
  const xs = [...new Set([-f.bw / 2, f.bw / 2, ...openings.flatMap(o => [o[0], o[1]])])].sort((a, b) => a - b);
  const ys = [...new Set([yBottom, yTop, winBottom, winTop, doorTop])].sort((a, b) => a - b);
  for (let xi = 0; xi < xs.length - 1; xi++) for (let yi = 0; yi < ys.length - 1; yi++) {
    const x0 = xs[xi], x1 = xs[xi + 1], ym = (ys[yi] + ys[yi + 1]) / 2, xm = (x0 + x1) / 2;
    if (x1 - x0 < .03 || ys[yi + 1] <= yBottom || ys[yi] >= yTop) continue;
    const aperture = openings.some(([a, b, lo, hi]) => xm > a - .001 && xm < b + .001 && ym > lo && ym < hi);
    if (!aperture) box(M.wall, (x0 + x1) / 2, ym, f.front - .075, x1 - x0, ys[yi + 1] - ys[yi], .15);
  }
  // Side walls and a complete rear wall create a real interior behind the glazed openings.
  box(M.wall, -f.bw / 2 + .075, (yBottom + yTop) / 2, f.cz, .15, yTop - yBottom, f.depth - .15);
  box(M.wall, f.bw / 2 - .075, (yBottom + yTop) / 2, f.cz, .15, yTop - yBottom, f.depth - .15);
  box(M.inside, 0, (yBottom + yTop) / 2, f.back + .075, f.bw - .3, yTop - yBottom, .15);
  box(M.inside, 0, (yBottom + yTop) / 2, f.back + .16, f.bw - .34, yTop - yBottom - .08, .02);
  box(M.floor, 0, .1, f.cz, f.bw - .3, .2, f.depth - .3);
  box(M.ceiling, 0, B ? 4.015 : 3.185, f.cz, f.bw - .3, .07, f.depth - .3);
  return { winW, winX, winBottom, winTop, doorW, doorTop };
}

function panesAndShelves(M, f, s, kind, B) {
  for (const sign of [-1, 1]) {
    const x = sign * s.winX, w = s.winW, h = s.winTop - s.winBottom, y = (s.winTop + s.winBottom) / 2;
    // Clean, flat glazing sits in the open façade apertures; frames are a few millimetres forward.
    box(M.glass, x, y, f.front + .04, w - .12, h - .12, .024);
    const frameZ = f.front + .09;
    for (const side of [-1, 1]) box(M.trim, x + side * (w / 2 - .035), y, frameZ, .07, h, .07);
    for (const side of [-1, 1]) box(M.trim, x, y + side * (h / 2 - .035), frameZ, w - .12, .07, .07);
    box(M.trim, x, y, frameZ + .006, .035, h - .1, .024);
    box(M.trim, x, y - .17, frameZ + .006, w - .12, .032, .024);
    box(M.trim, x, s.winBottom + .06, f.front + .14, w + .1, .09, .19);
    // Shelves and books/records sit inside the reading or listening room, behind the glass.
    const shelfZ = f.front - .21;
    for (const sy of [.94, 1.52]) {
      box(M.wood, x, sy, shelfZ, w - .24, .055, .22);
      if (kind === 'braille') {
        const palette = [M.bookTeal, M.bookOchre, M.bookBlue, M.bookRed, M.bookCream];
        for (let i = 0; i < 7; i++) {
          const bx = x - w * .37 + i * w * .112;
          const bh = .26 + (i % 3) * .045;
          box(palette[(i + (B ? 1 : 0)) % palette.length], bx, sy + .04 + bh / 2, shelfZ + .005, .12, bh, .13);
          box(M.gold, bx, sy + .04 + bh / 2, shelfZ + .074, .018, bh * .72, .009);
        }
      } else {
        for (let i = 0; i < 4; i++) {
          const bx = x - w * .31 + i * w * .205;
          box(i % 2 ? M.musicTeal : M.musicRed, bx, sy + .04 + (i % 2) * .03, shelfZ + .015, .31, .16, .11);
          box(M.gold, bx, sy + .13, shelfZ + .078, .18, .018, .01);
          for (let n = 0; n < 3; n++) box(M.sheet, bx - .09 + n * .09, sy + .26, shelfZ + .03, .018, .2, .16);
        }
      }
    }
    box(M.curtain, x - w * .43, y, f.front - .04, .07, h - .16, .06);
  }
}

function entrance(M, f, s, row, kind, B) {
  const x = row.entrance.x, z = f.front;
  // Recessed, framed glazed door sits 0.71 m behind the catalog approach point.
  for (const side of [-1, 1]) box(M.trim, x + side * (s.doorW / 2 + .035), .99, z + .065, .07, 1.98, .10);
  box(M.trim, x, 2.02, z + .065, s.doorW + .14, .07, .10);
  box(M.door, x, 1.04, z + .04, s.doorW, 1.88, .055);
  box(M.doorInset, x, 1.02, z + .073, .59, 1.72, .018);
  box(M.glass, x, 1.60, z + .088, .52, .52, .014);
  box(M.trim, x, 1.32, z + .103, .58, .035, .025);
  box(M.gold, x + .29, 1.0, z + .12, .025, .16, .024);
  cylinder(M.gold, x + .29, 1.01, z + .139, .035, .018, { axis: 'z', seg: 8, res: 3 });
  // Paired shallow steps lead from the original setback to the entrance point, within the footprint.
  box(M.stone, x, .065, row.entrance.z - .31, 1.15, .13, .22);
  box(M.stone, x, .155, row.entrance.z - .48, .99, .13, .22);
  box(M.trim, x, .23, z + .07, 1.0, .045, .12);
  // Warm wall lamp and a legible local room/number plaque.
  const lampX = x - .65;
  box(M.dark, lampX, 2.12, z + .08, .15, .22, .12);
  box(M.lamp, lampX, 2.12, z + .15, .105, .14, .025);
  box(M.dark, lampX, 2.25, z + .09, .19, .035, .14);
  const plaqueX = x + .72, plaqueY = 1.76;
  box(M.signBack, plaqueX, plaqueY, z + .033, .62, .23, .066);
  decal(M.labels, plaqueX, plaqueY, z + .069, .56, .17, '+z');
  // An accessible braille return box or a music-room speaker cabinet beside the jamb.
  const utilityX = (kind === 'braille' ? 1 : -1) * (f.bw / 2 - .40), utilityW = .42;
  roundedBox(kind === 'braille' ? M.bookTeal : M.musicCabinet, utilityX, .53, z + .1, utilityW, .82, .27, .035, solid);
  box(M.dark, utilityX, .79, z + .245, utilityW - .08, .08, .022);
  if (kind === 'braille') {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) cylinder(M.gold, utilityX - .07 + i * .07, .58 + j * .075, z + .263, .013, .014, { axis: 'z', seg: 6, res: 2 });
    box(M.signBack, utilityX, 1.045, z + .12, .3, .13, .05);
    decal(M.labels, utilityX, 1.045, z + .148, .26, .095, '+z');
  } else {
    cylinder(M.dark, utilityX, .46, z + .251, .11, .018, { axis: 'z', seg: 12, res: 3 });
    cylinder(M.gold, utilityX, .46, z + .264, .035, .012, { axis: 'z', seg: 8, res: 2 });
    for (let i = 0; i < 3; i++) box(M.trim, utilityX - .13 + i * .13, .93, z + .25, .035, .045, .02);
  }
  if (B) box(M.accent, utilityX, .17, z + .1, .33, .035, .24);
}

function canopyAndSign(M, f, row, kind, B) {
  const width = Math.min(f.bw - .45, 4.15), depth = .70, y = 2.39, centerZ = f.front + depth / 2 - .19;
  // Original central green canopy, kept as a solid slab with the same wall attachment and full projection.
  box(M.canopy, 0, y, centerZ, width, .16, depth);
  box(M.roofEdge, 0, y - .093, centerZ + depth / 2 - .014, width, .025, .028);
  for (const side of [-1, 1]) {
    const bx = side * (width / 2 - .16);
    box(M.dark, bx, y - .12, f.front + .08, .07, .16, .14);
    box(M.dark, bx, y - .12, f.front + .31, .07, .07, .35);
  }
  const boardY = 2.83, boardZ = f.front + .04, boardW = 2.25, boardH = .40;
  roundedBox(M.signBack, 0, boardY, boardZ, boardW, boardH, .08, .025, solid);
  decal(M.sign, 0, boardY, boardZ + .044, boardW - .12, boardH - .075, '+z');
  // The old central pictogram remains a landmark: open book for braille, equaliser for music.
  if (kind === 'braille') {
    box(M.gold, -.78, boardY, boardZ + .05, .035, .19, .012);
    box(M.gold, -.63, boardY, boardZ + .05, .035, .19, .012);
    for (const yy of [-.055, 0, .055]) box(M.gold, -.705, boardY + yy, boardZ + .06, .17, .018, .012);
  } else {
    for (let i = 0; i < 4; i++) box(M.gold, -.79 + i * .07, boardY, boardZ + .058, .025, .12 + (i % 2) * .07, .014);
    cylinder(M.musicRed, -.66, boardY + .09, boardZ + .06, .045, .02, { axis: 'z', seg: 8, res: 3 });
  }
}

function streetAndServices(M, f, row, kind, B) {
  // Low planters and leafy shrubs remain inside the original eaves.
  const planterZ = f.front + .33;
  for (const side of [-1, 1]) {
    const x = side * (f.bw / 2 - .34);
    roundedBox(M.planter, x, .18, planterZ, .42, .34, .27, .035, solid);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .1, .43 + (i % 2) * .055, planterZ + Math.sin(a) * .07,
        .19, .22, .16, .045, solid);
    }
  }
  // Rear rain leaders, straps, elbow shoes and recycling pair.
  for (const side of [-1, 1]) {
    const x = side * (f.bw / 2 - .09), z = f.back + .0325;
    box(M.pipe, x, (B ? 2.12 : 1.70), z, .065, B ? 4.0 : 3.20, .065);
    for (const yy of [.5, 1.25, 2.0, 2.75]) box(M.dark, x, yy, z + .025, .105, .04, .085);
    box(M.pipe, x - side * .055, .16, z + .11, .07, .08, .18);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.bw / 2 - .56 + i * .34, z = f.front + .29;
    roundedBox(i ? M.leaf : M.musicTeal, x, .25, z, .27, .48, .25, .025, solid);
    box(M.dark, x, .50, z, .29, .035, .27);
    box(M.trim, x, .30, z + .14, .12, .08, .016);
  }
  // Compact wall-mounted outdoor unit; louvers face out and the rear plate touches the wall.
  const side = 1, acX = side * (f.bw / 2 + .075), acY = B ? 2.95 : 2.0, acZ = f.cz + .5;
  box(M.dark, side * (f.bw / 2 + .012), acY, acZ, .025, .58, .76);
  roundedBox(M.ac, acX, acY, acZ, .15, .52, .68, .018, solid);
  box(M.dark, side * (f.bw / 2 + .153), acY, acZ, .012, .36, .58);
  cylinder(M.dark, side * (f.bw / 2 + .164), acY, acZ - .08, .13, .015, { axis: 'x', seg: 10, res: 4 });
  cylinder(M.steel, side * (f.bw / 2 + .16), acY, acZ - .08, .043, .015, { axis: 'x', seg: 8, res: 3 });
  for (let i = 0; i < 5; i++) box(M.pipe, side * (f.bw / 2 + .163), acY - .15 + i * .075, acZ + .22, .012, .025, .20);
  // B's parapet roof retains a visible low roof vent and a modest tank, below the parapet cap.
  if (B) {
    const x = -row.w * .34, z = f.back + .63;
    box(M.dark, x, 4.245, z, .58, .08, .55);
    cylinder(M.tank, x, 4.35, z, .23, .16, { seg: 10, res: 4 });
    cylinder(M.roofEdge, x, 4.436, z, .24, .025, { seg: 10, res: 3 });
    box(M.pipe, x + .25, 4.33, z, .09, .035, .035);
  }
}

function shell(M, f, row, B, kind) {
  box(M.plinth, 0, .075, f.cz, f.bw + .1, .15, f.depth + (B ? 0 : .1));
  const s = facade(M, f, B);
  if (B) {
    // Dark flat roof and narrow cream parapet reproduce the larger, structurally altered variant.
    box(M.roof, 0, 4.16, 0, row.w, .12, row.d);
    box(M.parapet, 0, 4.28, row.d / 2 - .055, row.w, .14, .11);
    box(M.parapet, 0, 4.28, -row.d / 2 + .055, row.w, .14, .11);
    box(M.parapet, -row.w / 2 + .05, 4.28, 0, .10, .14, row.d - .2);
    box(M.parapet, row.w / 2 - .05, 4.28, 0, .10, .14, row.d - .2);
    // A full rooftop box stands above the flat roof and keeps its own hipped cap.
    const rw = row.w * .44, rd = Math.min(2.2, row.d * .38), rz = f.cz - .27, eave = 4.65;
    box(M.roofRoom, 0, (4.22 + eave) / 2, rz, rw, eave - 4.22, rd);
    box(M.roofTrim, 0, 4.25, rz, rw + .08, .08, rd + .08);
    rooftopHip(M, 0, rz, rw + .12, rd + .12, eave, row.h);
    // Small high front lights distinguish the room without changing its familiar box-and-hip silhouette.
    for (const side of [-1, 1]) {
      const wx = side * rw * .27, wz = rz + rd / 2 + .02;
      box(M.glass, wx, 4.43, wz, .44, .22, .025);
      for (const dx of [-1, 1]) box(M.roofTrim, wx + dx * .23, 4.43, wz + .02, .035, .25, .03);
      box(M.roofTrim, wx, 4.43, wz + .02, .44, .035, .03);
    }
  } else {
    hipRoof(M, row, 3.28, row.h, 0, row.d, row.w * .18);
  }
  return s;
}

export async function makeLibrary(row, kind, B) {
  const kindIsBraille = kind === 'braille';
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  const wall = kindIsBraille ? (B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]) : (B ? [.95, .885, .72, 1] : [.96, .89, .74, 1]);
  add('wall', wall);
  add('inside', kindIsBraille ? [.96, .91, .80, 1] : [.97, .91, .80, 1]);
  add('floor', [.72, .64, .49, 1]);
  add('ceiling', [.98, .94, .84, 1]);
  add('plinth', [.60, .53, .41, 1]);
  add('trim', [.97, .91, .76, 1]);
  add('roof', [.12, .178, .202, 1]);
  add('roofEdge', [.105, .15, .17, 1]);
  add('parapet', [.96, .89, .73, 1]);
  add('roofRoom', B ? (kindIsBraille ? [.88, .77, .57, 1] : [.84, .79, .68, 1]) : wall);
  add('roofTrim', [.96, .89, .72, 1]);
  add('glass', [.347, .624, .558, 1]);
  add('curtain', rgb(kindIsBraille ? P.sage : P.peach, .9));
  add('door', kindIsBraille ? (B ? [.105, .20, .25, 1] : [.105, .235, .205, 1]) : (B ? [.12, .22, .30, 1] : [.14, .25, .22, 1]));
  add('doorInset', kindIsBraille ? [.08, .16, .15, 1] : [.09, .17, .20, 1]);
  add('gold', rgb(P.brass, .72));
  add('dark', rgb(P.charcoal, .44));
  add('canopy', kindIsBraille ? (B ? [.38, .34, .18, 1] : [.32, .42, .20, 1]) : (B ? [.21, .31, .34, 1] : [.19, .36, .29, 1]));
  add('signBack', kindIsBraille ? (B ? [.18, .31, .37, 1] : [.18, .34, .29, 1]) : (B ? [.26, .31, .36, 1] : [.20, .34, .31, 1]));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('stone', [.62, .57, .47, 1]);
  add('lamp', rgb(P.butter));
  add('wood', [.62, .43, .26, 1]);
  add('bookTeal', [.17, .39, .39, 1]);
  add('bookOchre', [.65, .36, .14, 1]);
  add('bookBlue', [.20, .32, .52, 1]);
  add('bookRed', [.57, .22, .19, 1]);
  add('bookCream', [.83, .71, .48, 1]);
  add('musicTeal', [.21, .40, .39, 1]);
  add('musicRed', [.68, .34, .24, 1]);
  add('musicCabinet', kindIsBraille ? [.23, .36, .36, 1] : [.27, .34, .39, 1]);
  add('sheet', [.90, .84, .70, 1]);
  add('planter', kindIsBraille ? [.67, .39, .25, 1] : [.58, .34, .29, 1]);
  add('leaf', rgb(P.sage, .55));
  add('leafLight', rgb(P.mint, .66));
  add('pipe', rgb(P.teal, .48));
  add('ac', [.68, .75, .70, 1]);
  add('steel', rgb(P.steel, .50));
  add('tank', kindIsBraille ? [.47, .58, .52, 1] : [.45, .58, .59, 1]);

  const front = row.entrance.z - .71;
  const depth = B ? row.d - .51 : row.d - .685;
  const cz = front - depth / 2;
  const f = { bw: row.w - .35, depth, front, back: front - depth, cz };
  const s = shell(M, f, row, B, kind);
  // Add the glazed framing and furnishings after cutting the original front openings open.
  panesAndShelves(M, f, s, kind, B);
  canopyAndSign(M, f, row, kind, B);
  entrance(M, f, s, row, kind, B);
  streetAndServices(M, f, row, kind, B);
  const textures = await bundleTextures(kind);
  return { materials, textures, bake: { strength: .15 } };
}
