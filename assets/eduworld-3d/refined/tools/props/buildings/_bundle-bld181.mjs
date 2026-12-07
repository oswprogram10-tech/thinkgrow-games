// Grocery-shop bundle 181: preserve the original hip roofs, deep canopies and back-left rooftop rooms.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { shopTextures } from './_bundle-bld181-textures.mjs';

const mid = (a, b) => (a + b) / 2;
const rgba = (c) => [...c.map((v) => v / 255), 1];

function face(P, N, U, I, points, expected) {
  const [a, b, c] = points;
  let n = [(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]), (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]), (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];
  if (n.reduce((s, v, k) => s + v * expected[k], 0) < 0) { points = [...points].reverse(); n = n.map((v) => -v); }
  const nl = Math.hypot(...n), start = P.length / 3;
  n = n.map((v) => v / nl);
  for (const p of points) { P.push(...p); N.push(...n); U.push((Math.abs(n[0]) > .8 ? p[2] : p[0]) / 1.4, (p[1] + p[2]) / 1.4); }
  for (let i = 1; i < points.length - 1; i++) I.push(start, start + i, start + i + 1);
}

function addPart(material, P, N, U, I) {
  const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
}

function roofSlab(material, top, thickness, outward, center) {
  const P = [], N = [], U = [], I = [], bottom = top.map(([x, y, z]) => [x, y - thickness, z]);
  face(P, N, U, I, top, outward);
  face(P, N, U, I, [...bottom].reverse(), outward.map((v) => -v));
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length, a = top[i], b = top[j];
    face(P, N, U, I, [a, b, bottom[j], bottom[i]], [mid(a[0], b[0]) - center[0], 0, mid(a[2], b[2]) - center[2]]);
  }
  addPart(material, P, N, U, I);
}

function triangle(material, points, normal) {
  const P = [], N = [], U = [], I = [];
  face(P, N, U, I, points, normal); addPart(material, P, N, U, I);
}

// Perimeter walls are segmented around true openings; the originals have enclosed shop fronts.
function wall(mat, axis, plane, normal, a0, a1, y0, y1, openings, thickness = .14) {
  const A = [a0, a1], Y = [y0, y1];
  for (const o of openings) { A.push(o.a - o.width / 2, o.a + o.width / 2); Y.push(o.y0, o.y1); }
  const unique = (a, lo, hi) => [...new Set(a.map((v) => Math.max(lo, Math.min(hi, v))))].sort((a, b) => a - b);
  const aa = unique(A, a0, a1), yy = unique(Y, y0, y1);
  for (let j = 0; j < yy.length - 1; j++) {
    const y = mid(yy[j], yy[j + 1]);
    let start = null;
    for (let i = 0; i < aa.length; i++) {
      const a = i < aa.length - 1 ? mid(aa[i], aa[i + 1]) : 0;
      const open = i === aa.length - 1 || openings.some((o) => Math.abs(a - o.a) < o.width / 2 - 1e-6 && y > o.y0 && y < o.y1);
      if (!open && start === null) start = aa[i];
      if (open && start !== null) {
        const center = mid(start, aa[i]), span = aa[i] - start;
        if (axis === 'z') box(mat, center, y, plane - normal * thickness / 2, span, yy[j + 1] - yy[j], thickness);
        else box(mat, plane - normal * thickness / 2, y, center, thickness, yy[j + 1] - yy[j], span);
        start = null;
      }
    }
  }
}

function atlas(M, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect.map((n) => n / 256);
  p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
}

function window(M, axis, normal, along, plane, y0, y1, width, display = false) {
  const cy = mid(y0, y1), h = y1 - y0, frame = plane + normal * .046, pane = plane + normal * .066;
  const horizontal = (mat, y, w, t, at = frame, depth = .075) => axis === 'z'
    ? box(mat, along, y, at, w, t, depth)
    : box(mat, at, y, along, depth, t, w);
  const vertical = (mat, a, y, hh, t, at = frame, depth = .075) => axis === 'z'
    ? box(mat, a, y, at, t, hh, depth)
    : box(mat, at, y, a, depth, hh, t);
  if (axis === 'z') box(M.glass, along, cy, pane, width - .13, h - .13, .024);
  else box(M.glass, pane, cy, along, .024, h - .13, width - .13);
  if (display) {
    decal(M.display, axis === 'z' ? along : pane + normal * .015, cy, axis === 'z' ? pane + normal * .015 : along,
      width - .13, h - .13, axis === 'z' ? (normal > 0 ? '+z' : '-z') : (normal > 0 ? '+x' : '-x'));
  }
  for (const side of [-1, 1]) vertical(M.trim, along + side * (width / 2 - .0325), cy, h, .065);
  horizontal(M.trim, y0 + .0325, width, .065); horizontal(M.trim, y1 - .0325, width, .065);
  vertical(M.trim, along, cy, h - .13, .035, plane + normal * .095, .024);
  horizontal(M.trim, y0 + h * .46, width - .13, .035, plane + normal * .095, .024);
  horizontal(M.stone, y0 - .005, width + .09, .07, plane + normal * .10, .19);
  if (!display) {
    // Curtain edges behind the glazing's frame; the central glass stays a single clean aqua pane.
    for (const side of [-1, 1]) vertical(M.curtain, along + side * (width / 2 - .13), cy, h - .16, .075, plane + normal * .082, .012);
  }
}

function door(M, x, plane, normal, back = false) {
  const width = back ? .81 : .88, leafWidth = width - .16, y0 = .18, top = back ? 1.75 : 1.70;
  // The leaf's outward face is exactly on the supplied entrance plane.
  box(M.door, x, mid(y0, top - .12), plane - normal * .03, leafWidth, top - y0 - .12, .06);
  const framePlane = plane - normal * (back ? .04 : .012), frameDepth = back ? .16 : .08;
  for (const s of [-1, 1]) box(M.trim, x + s * (width / 2 - .04), mid(y0, top), framePlane, .08, top - y0, frameDepth);
  box(M.trim, x, top - .04, framePlane, width, .08, frameDepth);
  for (const offset of [-.18, 0, .18]) box(M.brass, x + offset, .89, plane + normal * .005, .018, 1.16, .009);
  box(M.doorPanel, x, .35, plane + normal * .012, leafWidth - .10, .20, .014);
  const handleX = x + leafWidth * .31;
  box(M.brass, handleX, .91, plane + normal * .030, .035, .12, .05);
  cylinder(M.brass, handleX, .91, plane + normal * .058, .025, .024, { seg: 8, axis: 'z', res: 1 });
  const stepPlane = back ? plane - normal * .12 : plane;
  box(M.stone, x, .065, stepPlane + normal * .08, width + .16, .13, .24);
  box(M.stone, x, .04, stepPlane + normal * (back ? .14 : .11), width + .22, .08, back ? .18 : .22);
  if (!back) atlas(M, [131, 3, 122, 58], x, 1.35, plane + normal * .013, .35, .16);
}

function hipRoof(M, W, D, H) {
  // Exact original asymmetrical footprint and long, left-to-right ridge.
  const x = (W - .10) / 2, z0 = -D / 2 + .05, z1 = D / 2 - .68, cz = mid(z0, z1), ridge = x / 2, eave = 2.63;
  const lf = [-x, eave, z1], rf = [x, eave, z1], lb = [-x, eave, z0], rb = [x, eave, z0];
  const ltop = [-ridge, H, cz], rtop = [ridge, H, cz];
  roofSlab(M.slate, [lf, rf, rtop, ltop], .07, [0, 1, 1], [0, eave, cz]);
  roofSlab(M.slate, [lb, ltop, rtop, rb], .07, [0, 1, -1], [0, eave, cz]);
  roofSlab(M.slate, [lb, lf, ltop], .07, [-1, 1, 0], [0, eave, cz]);
  roofSlab(M.slate, [rb, rtop, rf], .07, [1, 1, 0], [0, eave, cz]);
  box(M.roof, 0, eave, z0, x * 2, .12, .10);
  box(M.roof, 0, eave, z1, x * 2, .12, .10);
  for (const s of [-1, 1]) box(M.roof, s * x, eave, cz, .10, .12, z1 - z0);
  box(M.roof, 0, H - .025, cz, ridge * 2, .05, .065);
  // Small roof exhausts sit on the actual back slope, well below the original ridge.
  const vz = z0 + .60, surfaceY = eave + (vz - z0) / (cz - z0) * (H - eave);
  box(M.pipe, .65, surfaceY + .055, vz, .34, .19, .24);
  box(M.roof, .65, surfaceY + .165, vz, .41, .05, .30);
  for (const dx of [-.10, 0, .10]) box(M.metal, .65 + dx, surfaceY + .07, vz + .126, .025, .10, .012);
}

function canopyAndSign(M, g, isB) {
  const { W, D, cx, front } = g;
  const bottom = isB ? 2.15 : 1.95, top = bottom + .13, depth = isB ? 1.35 : .90, width = W - (isB ? .325 : .30);
  box(M.canopy, cx, mid(bottom, top), D / 2 - depth / 2, width, .13, depth);
  // A remains a solid sage canopy. B retains its deep terracotta front and right-hand return.
  if (isB) {
    box(M.canopy, g.right + .20, mid(bottom, top), mid(g.back - .125, front + .125), .65, .13, front - g.back + .25);
    for (const x of [cx - (W - .525) / 2, cx + (W - .525) / 2]) {
      box(M.wood, x, bottom / 2, D / 2 - .10, .10, bottom, .10, { uv: .5 });
      box(M.metal, x, .055, D / 2 - .10, .106, .11, .106);
      const brace = box(M.wood, x, bottom - .15, D / 2 - .23, .07, .28, .07, { uv: .5 });
      transform(brace, { rotX: -38, about: [x, bottom - .15, D / 2 - .23] });
    }
  }
  const sy = isB ? 2.705 : 2.545, sz = front + .395;
  roundedBox(M.sign, cx, sy, sz, 1.65, .75, .09, .012, { seg: 1, res: 1 });
  decal(M.signImage, cx, sy, sz + .048, 1.57, .67, '+z');
  for (const s of [-1, 1]) {
    box(M.metal, cx + s * .57, sy - .17, mid(front, sz - .045), .045, .045, sz - .045 - front);
    box(M.metal, cx + s * .57, sy + .17, mid(front, sz - .045), .045, .045, sz - .045 - front);
  }
}

function plant(M, x, z, scale = 1, flowering = false) {
  const r = .15 * scale, ph = .28 * scale;
  cylinder(M.pot, x, ph / 2, z, r, ph, { seg: 8, res: 1 });
  cylinder(M.soil, x, ph - .018, z, r * .84, .02, { seg: 8, res: 1 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, px = x + .055 * scale * Math.cos(a), pz = z + .055 * scale * Math.sin(a);
    const leaf = roundedBox(M.leaf, px, ph + .17 * scale, pz, .10 * scale, .34 * scale, .13 * scale, .035 * scale, { seg: 1, res: 1 });
    transform(leaf, { rotZ: i % 2 ? 18 : -18, rotY: i * 90, about: [px, ph, pz] });
    if (flowering) {
      cylinder(M.leaf, px, ph + .16 * scale, pz, .012 * scale, .32 * scale, { seg: 6, res: 1 });
      cylinder(M.flower, px, ph + .32 * scale, pz, .046 * scale, .04, { seg: 6, res: 1 });
    }
  }
}

function streetDetails(M, g, type, isB, E) {
  const { cx, front, left, right, D } = g;
  const crateX = g.lower[0].a, crateZ = front + .56;
  box(M.wood, crateX, .29, crateZ, 1.04, .50, .43, { uv: .65 });
  for (const side of [-1, 1]) box(M.wood, crateX + side * .39, .04, crateZ, .10, .08, .35, { uv: .65 });
  for (const y of [.20, .46]) box(M.wood, crateX, y, crateZ + .222, 1.04, .045, .015, { uv: .65 });
  for (const side of [-1, 1]) box(M.wood, crateX + side * .42, .31, crateZ + .233, .045, .43, .018, { uv: .65 });
  box(M.soil, crateX, .545, crateZ, .94, .015, .34);
  for (const side of [-1, 1]) box(M.wood, crateX + side * .52, .58, crateZ, .045, .10, .43, { uv: .65 });
  for (const side of [-1, 1]) box(M.wood, crateX, .58, crateZ + side * .20, 1.04, .10, .035, { uv: .65 });
  for (let i = 0; i < 5; i++) {
    const px = crateX - .39 + i * .195;
    cylinder(i % 2 ? M.green : M.orange, px, .64, crateZ, .077, .13, { seg: 8, res: 1 });
    box(M.leaf, px, .715, crateZ, .032, .035, .045);
  }
  atlas(M, [67, 67, 120, 58], crateX, .34, crateZ + .218, .56, .17);
  const benchX = g.lower[1].a + (isB ? .04 : 0), benchZ = front + .37;
  for (const s of [-1, 1]) box(M.metal, benchX + s * .36, .19, benchZ, .06, .38, .28);
  for (const s of [-1, 1]) roundedBox(M.wood, benchX, .405, benchZ + s * .078, .96, .075, .14, .012, { seg: 1, res: 1, uv: .65 });
  for (const s of [-1, 1]) box(M.metal, benchX + s * .36, .57, benchZ - .125, .04, .36, .04);
  for (const y of [.605, .705]) box(M.wood, benchX, y, benchZ - .12, .96, .065, .045, { uv: .65 });
  plant(M, right - .10, D / 2 - .23, .90, type === 'imported');
  const binX = left + .15, binZ = front + .45;
  box(M.bin, binX, .25, binZ, .26, .50, .28);
  box(M.trim, binX, .51, binZ, .29, .035, .30);
  atlas(M, [2, 66, 60, 60], binX, .33, binZ + .144, .17, .18);
  // Entry returns reach the catalog entrance, while the original full-depth canopy stays visible either side.
  for (const s of [-1, 1]) box(M.wall, E.x + s * .49, .92, mid(front, E.z - .03), .10, 1.48, E.z - .03 - front);
  box(M.trim, E.x, 1.69, mid(front, E.z - .03), 1.08, .10, E.z - .03 - front + .06);
  box(M.stone, E.x, .115, mid(front, E.z), 1.08, .13, E.z - front + .10);
  door(M, E.x, E.z, E.nz);
  box(M.metal, E.x + .50, 1.50, E.z - .025, .025, .26, .025);
  box(M.brass, E.x + .50, 1.62, E.z + .014, .105, .14, .075);
  box(M.light, E.x + .50, 1.62, E.z + .057, .075, .095, .012);
  box(M.sign, E.x + .49, 1.15, E.z - .015, .26, .17, .035);
  atlas(M, [3, 3, 122, 58], E.x + .49, 1.15, E.z + .0055, .24, .13);
  const posterX = g.lower[1].a - g.lower[1].width / 2 - .24;
  box(M.wood, posterX, .99, front + .025, .29, .43, .05);
  atlas(M, [3, 132, 120, 120], posterX, .99, front + .053, .25, .38);
  if (isB) {
    const herbX = type === 'organic' ? g.lower[0].a : g.lower[1].a, herbZ = front + .13;
    for (const s of [-1, 1]) {
      box(M.metal, herbX + s * .30, 3.025, front + .08, .045, .12, .16);
      box(M.metal, herbX + s * .30, 2.99, front + .17, .045, .035, .25);
    }
    box(M.pot, herbX, 3.075, herbZ, .88, .15, .22);
    box(M.soil, herbX, 3.146, herbZ, .80, .01, .17);
    for (let i = 0; i < 5; i++) {
      const x = herbX - .32 + i * .16;
      roundedBox(M.leaf, x, 3.205, herbZ, .125, .135, .115, .035, { seg: 1, res: 1 });
      if (type === 'imported') cylinder(M.flower, x, 3.275, herbZ, .038, .035, { seg: 6, res: 1 });
    }
  }
}

function serviceDetails(M, g, isB) {
  const { left, right, back, top, W, D } = g, acZ = back + 1.08, acY = 1.12;
  // A shallow condenser on brackets fits inside the original 25 cm side overhang.
  box(M.ac, left - .11, acY, acZ, .18, .42, .60);
  for (const s of [-1, 1]) box(M.metal, left - .08, acY - .25, acZ + s * .22, .16, .04, .06);
  atlas(M, [128, 128, 128, 128], left - .203, acY, acZ, .49, .34, '-x');
  box(M.pipe, left - .035, .86, acZ + .40, .045, .52, .045);
  box(M.pipe, left - .035, 1.10, acZ + .33, .045, .045, .18);
  const pipeX = right - .16, pipeZ = back - .065, pipeTop = isB ? 4.20 : 2.63;
  cylinder(M.pipe, pipeX, mid(.15, pipeTop), pipeZ, .028, pipeTop - .15, { seg: 8, res: 5 });
  for (const y of [.42, 1.54, ...(isB ? [2.8, 3.85] : [])]) box(M.metal, pipeX, y, back - .032, .08, .035, .065);
  cylinder(M.pipe, pipeX, .15, pipeZ - .045, .028, .13, { seg: 8, axis: 'z', res: 1 });
  cylinder(M.pipe, pipeX, pipeTop - .02, mid(pipeZ, -D / 2 + .04), .028, Math.abs(pipeZ - (-D / 2 + .04)), { seg: 8, axis: 'z', res: 1 });
  const bx = g.backDoorX, doorPlane = back - .12;
  door(M, bx, doorPlane, -1, true);
  box(M.metal, bx + .49, 1.53, back - .032, .11, .17, .064);
  box(M.light, bx + .49, 1.53, back - .069, .075, .11, .012);
  box(M.sign, bx + .49, 1.25, back - .013, .24, .14, .026);
  atlas(M, [3, 3, 122, 58], bx + .49, 1.25, back - .029, .22, .11, '-z');
  box(M.bin, bx + .67, .75, back - .04, .24, .30, .08);
  box(M.brass, bx + .67, .82, back - .084, .13, .016, .014);
  // The back step is clipped to the retained roof/parapet footprint.
  // Door furniture is shallow enough to stay inside its 25 cm rear margin.
  void W; void top;
}

function expandedRoof(M, g, H) {
  const { W, D, cx, front, back, bodyW, bodyD, cz } = g;
  const roofW = W - .375, roofD = D - 1.175;
  box(M.roof, cx, 4.195, cz, roofW, .13, roofD);
  const py = 4.27, ph = .28;
  for (const s of [-1, 1]) {
    box(M.parapet, cx + s * roofW / 2, py, cz, .10, ph, roofD);
    box(M.parapet, cx, py, cz + s * roofD / 2, roofW, ph, .10);
  }
  const hutW = bodyW * .36, hutD = bodyD * .55, hx = cx - bodyW * .25, hz = cz - bodyD * .20;
  box(M.stone, hx, 4.28, hz, hutW + .15, .04, hutD + .15);
  box(M.parapet, hx, 4.625, hz, hutW, .65, hutD);
  const rw = hutW + .40, rd = hutD + .40, xx = rw / 2, zz = rd / 2, eave = 4.95, ridge = H - .0683;
  roofSlab(M.slate, [[hx-xx,eave,hz+zz],[hx+xx,eave,hz+zz],[hx+xx,ridge,hz],[hx-xx,ridge,hz]], .10, [0,1,1], [hx,eave,hz]);
  roofSlab(M.slate, [[hx-xx,eave,hz-zz],[hx-xx,ridge,hz],[hx+xx,ridge,hz],[hx+xx,eave,hz-zz]], .10, [0,1,-1], [hx,eave,hz]);
  for (const s of [-1, 1]) {
    const x = hx + s * rw / 2;
    triangle(M.roof, [[x,eave-.10,hz-rd/2],[x,eave-.10,hz+rd/2],[x,ridge-.10,hz]], [s,0,0]);
    box(M.roof, hx, 4.90, hz + s * rd / 2, rw, .12, .09);
  }
  cylinder(M.roof, hx, ridge, hz, .0683, rw, { axis: 'x', seg: 8, res: 4 });
  // A small access hatch belongs to the full-height roof room, with its threshold on the terrace.
  box(M.trim, hx + .22, 4.58, hz + hutD / 2 + .015, .48, .55, .03);
  box(M.door, hx + .22, 4.58, hz + hutD / 2 + .035, .41, .49, .02);
  box(M.brass, hx + .36, 4.56, hz + hutD / 2 + .052, .024, .07, .018);
  const tx = cx + 1.08, tz = back + .54;
  for (const dx of [-.14, .14]) box(M.metal, tx + dx, 4.30, tz, .06, .08, .28);
  cylinder(M.ac, tx, 4.52, tz, .22, .36, { seg: 10, res: 1 });
  cylinder(M.pipe, tx, 4.71, tz, .23, .025, { seg: 10, res: 1 });
  for (const y of [4.40, 4.61]) cylinder(M.metal, tx, y, tz, .224, .022, { seg: 10, res: 1 });
  box(M.pipe, tx + .20, 4.43, tz + .12, .045, .30, .045);
  const ux = g.right - .52, uz = back + .65;
  for (const dx of [-.24, .24]) box(M.metal, ux + dx, 4.29, uz, .07, .06, .40);
  roundedBox(M.ac, ux, 4.43, uz, .72, .22, .46, .018, { seg: 1, res: 1 });
  for (let i = 0; i < 5; i++) box(M.metal, ux - .23 + i * .115, 4.43, uz + .237, .025, .12, .014);
}

function materialsFor(type, isB) {
  const wallColour = type === 'organic' ? (isB ? PALETTE.mint : PALETTE.butter) : (isB ? PALETTE.sky : PALETTE.peach);
  const defs = [
    ['wall', 'Smooth coloured render, both storeys', wallColour],
    ['roof', 'Original dark slate edges', [31,45,51]],
    ['trim', 'Original cream window frames', [242,222,181]],
    ['glass', 'Original clean opaque aqua glazing', [88,159,142]],
    ['door', 'Dark saturated shop doors', type === 'organic' ? [20,68,50] : [27,47,85]],
    ['canopy', isB ? 'Solid terracotta canopy' : 'Solid sage green canopy', isB ? [137,42,25] : [74,105,43]],
    ['sign', 'Green shop sign panel', [35,67,58]],
    ['wood', 'Oak timber and produce crates', { texture: 3 }],
    ['interior', 'Warm shop floor', PALETTE.sand],
    ['ac', 'Outdoor units and water tank', [202,212,203]],
    ['pipe', 'Grey rainwater fittings', [87,102,102]],
    ['green', 'Fresh green produce', [92,159,67]],
    ['orange', 'Golden seasonal produce', [236,163,46]],
    ['leaf', 'Plant and produce leaves', [58,122,48]],
    ['brass', 'Warm brass door fittings', [168,112,37]],
    ['doorPanel', 'Lower painted door panels', type === 'organic' ? [28,80,59] : [35,58,98]],
    ['flower', 'Flowers outside the import shop', PALETTE.blush],
    ['pot', 'Clay plant pots', PALETTE.clay],
    ['soil', 'Soil and crate interiors', [61,48,30]],
    ['signImage', 'Korean name and original steaming cup emblem', { texture: 0 }],
    ['atlas', 'Shared address, opening hours and service labels', { texture: 1 }],
    ['stone', 'Sandstone threshold and sills', [205,190,149]],
    ['metal', 'Galvanised brackets', [98,113,111]],
    ['parapet', 'Clear cream parapet and rooftop room', [236,220,176]],
    ['bin', 'Recycling bin', isB ? PALETTE.teal : PALETTE.sage],
    ['light', 'Warm entrance lamp glass', PALETTE.butter],
    ['curtain', 'Curtain edges', PALETTE.cream],
    ['display', 'Products behind clean flat glass', { texture: 2 }],
    ['slate', 'Matte slate roof', { texture: 4 }],
  ];
  const M = {}, materials = defs.map(([key, name, c], i) => { M[key] = i; return { name, ...(Array.isArray(c) ? { color: rgba(c) } : c) }; });
  return { M, materials };
}

export default async function makeShop(row, type = 'organic') {
  const isB = /-b-v1$/.test(row.short || row.id || ''), { M, materials } = materialsFor(type, isB);
  const W = row.w, D = row.d, H = row.h, E = row.entrance;
  if (!E || E.nx !== 0 || E.nz !== 1) throw Error('Bundle 181 expects its catalog +z entrance');
  const cx = isB ? E.x : 0, bodyW = W - (isB ? .775 : .50), bodyD = D - (isB ? 1.575 : 1.13);
  const back = -D / 2 + .25, front = back + bodyD, cz = mid(back, front), left = cx - bodyW / 2, right = cx + bodyW / 2, top = isB ? 4.13 : 2.63;
  const lower = [
    { a: cx - bodyW * .31, width: bodyW * .264, y0: .55, y1: 1.76 },
    { a: cx + bodyW * .30, width: bodyW * .264, y0: .55, y1: 1.76 },
  ];
  const upper = isB ? [cx - bodyW * .31, cx, cx + bodyW * .30].map((a) => ({ a, width: bodyW * .2214, y0: 3.18, y1: 3.93 })) : [];
  const backDoorX = cx - bodyW * .29;
  const g = { W, D, H, cx, cz, bodyW, bodyD, left, right, back, front, top, lower, backDoorX };
  box(M.stone, cx, .10, cz, bodyW + .15, .16, bodyD + .15);
  box(M.interior, cx, .17, cz, bodyW - .20, .04, bodyD - .20);
  wall(M.wall, 'z', front, 1, left, right, .18, top, [...lower, ...upper, { a: E.x, width: .88, y0: .18, y1: 1.70 }]);
  wall(M.wall, 'z', back, -1, left, right, .18, top, [{ a: backDoorX, width: .81, y0: .18, y1: 1.75 }]);
  wall(M.wall, 'x', left, -1, back + .14, front - .14, .18, top, []);
  const sideWindows = [back + bodyD * .23, back + bodyD * .72].map((a) => ({ a, width: .78, y0: .65, y1: 1.63 }));
  wall(M.wall, 'x', right, 1, back + .14, front - .14, .18, top, sideWindows);
  for (const w of lower) window(M, 'z', 1, w.a, front, w.y0, w.y1, w.width, true);
  for (const w of upper) window(M, 'z', 1, w.a, front, w.y0, w.y1, w.width);
  for (const w of sideWindows) window(M, 'x', 1, w.a, right, w.y0, w.y1, w.width, true);
  canopyAndSign(M, g, isB);
  streetDetails(M, g, type, isB, E);
  serviceDetails(M, g, isB);
  if (isB) expandedRoof(M, g, H); else hipRoof(M, W, D, H);
  return { materials, textures: await shopTextures(type), bake: { strength: .15 } };
}
