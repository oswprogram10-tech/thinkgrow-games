import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld367-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function form(row) {
  const B = row.short.includes('-b-v1');
  const cx = B ? .075 : 0, cz = B ? -.79 : -.875;
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.58 : 2.38);
  return { row, B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, edge: row.d / 2,
    top: B ? 3.13 : 2.78, rw: bw + .5, rd: bd + .5,
    wx: [-.37, -.185, .185, .37].map(t => cx + bw * t), ww: bw * .115 + .13 };
}

function face(material, points) {
  const a = points[0], u = points[1].map((v, i) => v - a[i]), v = points[2].map((n, i) => n - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1, normal = n.map(v => v / len), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function roofHeight(f, x, z, H) {
  const riseZ = Math.max(0, Math.min(1, 1 - Math.abs(z - f.cz) / (f.rd / 2)));
  if (f.B) return f.top + (H - .0683 - f.top) * riseZ;
  const ridgeHalf = f.rw / 4;
  const riseX = Math.max(0, Math.min(1, (f.rw / 2 - Math.abs(x - f.cx)) / (f.rw / 2 - ridgeHalf)));
  return f.top + (H - f.top) * Math.min(riseZ, riseX);
}

function roof(M, f, H) {
  const { cx: x, cz: z, rw: w, rd: d, top: e, B } = f, hx = w / 2, hz = d / 2;
  const fl = [x - hx, e, z + hz], fr = [x + hx, e, z + hz];
  const bl = [x - hx, e, z - hz], br = [x + hx, e, z - hz];
  const ridgeY = B ? H - .0683 : H;
  const rl = [x - hx * (B ? 1 : .5), ridgeY, z], rr = [x + hx * (B ? 1 : .5), ridgeY, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  if (B) {
    // The original B roof is a full gable with a left-to-right ridge and cream end walls.
    face(M.wall, [[x - hx + .004, e, z + hz], [x - hx + .004, e, z - hz], [x - hx + .004, ridgeY, z]]);
    face(M.wall, [[x + hx - .004, e, z - hz], [x + hx - .004, e, z + hz], [x + hx - .004, ridgeY, z]]);
    cylinder(M.slate, x, H - .05, z, .05, w, { axis: 'x', seg: 6, res: 20 });
  } else {
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    box(M.slate, x, H - .015, z, w / 2, .03, .06);
    for (const s of [-1, 1]) box(M.slate, x + s * hx, e, z, .10, .12, d);
  }
  // Eave rails retain the original low roof profile; the rear A rail reaches the catalog edge.
  for (const s of [-1, 1]) {
    const rear = s < 0, thickness = !B && rear ? .13 : (B ? .10 : .10);
    box(M.slate, x, e - (B ? .05 : 0), z + s * hz, w, .12, thickness);
  }
  if (B) for (const s of [-1, 1]) box(M.slate, x + s * hx, e, z, .10, .12, d);

  // Low, wide roof ventilation, seated parallel to the original rear roof slope.
  const vx = x, vz = z - d * .29, vy = roofHeight(f, vx, vz, H);
  const slope = Math.atan2((B ? H - .0683 : H) - e, d / 2) * 180 / Math.PI;
  const rearAngle = -slope;
  const base = box(M.dark, vx, .02, vz, .78, .04, .48);
  transform(base, { rotX: rearAngle, about: [vx, .02, vz], move: [0, vy + .015, 0] });
  const unit = box(M.steel, vx, .14, vz, .70, .20, .40);
  transform(unit, { rotX: rearAngle, about: [vx, .14, vz], move: [0, vy + .015, 0] });
  const cap = box(M.slate, vx, .255, vz, .76, .03, .44);
  transform(cap, { rotX: rearAngle, about: [vx, .255, vz], move: [0, vy + .015, 0] });
  for (let i = 0; i < 5; i++) {
    const louver = box(M.dark, vx - .22 + i * .11, .14, vz + .205, .035, .12, .014);
    transform(louver, { rotX: rearAngle, about: [vx, .14, vz], move: [0, vy + .015, 0] });
  }
}

function wallWithOpenings(M, f, rear, holes) {
  const bottom = .18, z = rear ? f.back + .10 : f.front - .10;
  const left = f.left + .20, right = f.right - .20;
  let start = left;
  for (const h of [...holes].sort((a, b) => a.x - b.x)) {
    const l = Math.max(left, h.x - h.w / 2), r = Math.min(right, h.x + h.w / 2);
    if (l > start) box(M.wall, (start + l) / 2, (bottom + f.top) / 2, z, l - start, f.top - bottom, .20);
    if (h.low > bottom) box(M.wall, h.x, (bottom + h.low) / 2, z, h.w, h.low - bottom, .20);
    if (h.high < f.top) box(M.wall, h.x, (h.high + f.top) / 2, z, h.w, f.top - h.high, .20);
    start = Math.max(start, r);
  }
  if (start < right) box(M.wall, (start + right) / 2, (bottom + f.top) / 2, z, right - start, f.top - bottom, .20);
}

function shell(M, f) {
  box(M.stone, f.cx, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.floor, f.cx, .192, f.cz, f.bw - .38, .024, f.bd - .38);
  for (const s of [-1, 1]) {
    box(M.wall, s < 0 ? f.left + .10 : f.right - .10, (.18 + f.top) / 2,
      f.cz, .20, f.top - .18, f.bd);
  }
  const windows = f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 }));
  windows.push({ x: f.cx, w: 1.12, low: .18, high: 2.10 });
  wallWithOpenings(M, f, false, windows);
  const backX = f.cx - .29 * f.bw;
  wallWithOpenings(M, f, true, [{ x: backX, w: .88, low: .18, high: 1.98 }]);
  for (const s of [-1, 1]) {
    box(M.trim, s < 0 ? f.left - .008 : f.right + .008, .29, f.cz, .025, .12, f.bd);
  }
  box(M.trim, f.cx, .29, f.back - .01, f.bw, .12, .025);
}

function window(M, f, x, index, kind) {
  const y = 1.47, h = 1.48, w = f.ww, z = f.front;
  // Flat original-colour glazing is inset behind proud cream frames and mullions.
  box(M.glass, x, y, z + .046, w - .13, h - .13, .018);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - .0325), y, z + .032, .065, h, .08);
    box(M.trim, x, y + s * (h / 2 - .0325), z + .032, w - .13, .065, .08);
  }
  box(M.trim, x, y, z + .082, .035, h - .13, .024);
  box(M.trim, x, .715, z + .075, w + .09, .07, .18);
  // Ticket counter, route leaflets and small display pieces sit just behind the glass.
  box(M.wood, x, .99, z - .105, w - .20, .045, .19);
  if ((index + kind) % 2 === 0) {
    box(M.dark, x + .15, 1.29, z - .105, .30, .25, .035);
    box(M.screen, x + .15, 1.30, z - .083, .25, .18, .012);
    box(M.brass, x + .15, 1.14, z - .078, .035, .08, .025);
    for (let i = 0; i < 2; i++) {
      box(i ? M.paper : M.accent, x - .24 + i * .11, 1.18, z - .10, .075, .20, .07);
      box(M.gold, x - .24 + i * .11, 1.23, z - .059, .048, .018, .012);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.accent, M.clay, M.gold][i], x - .22 + i * .20, 1.16 + (i % 2) * .025,
        z - .105, .13, .24, .075);
      box(M.paper, x - .22 + i * .20, 1.20 + (i % 2) * .025, z - .062, .085, .035, .012);
    }
  }
}

function entrance(M, f, row) {
  const ex = row.entrance.x, faceZ = row.entrance.z - .15;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(faceZ - f.edge) > .002) {
    throw Error('Unexpected terminal entrance offset or facing');
  }
  const depth = faceZ - f.front;
  // A short walled vestibule connects the closed façade to the catalog entrance point.
  for (const s of [-1, 1]) box(M.wall, ex + s * .59, 1.18, (f.front + faceZ) / 2,
    .16, 2.0, depth);
  for (const s of [-1, 1]) box(M.trim, ex + s * .535, 1.19, faceZ - .08, .075, 2.02, .12);
  box(M.trim, ex, 2.205, faceZ - .08, 1.14, .075, .12);
  box(M.door, ex, 1.10, faceZ - .07, .96, 1.84, .10);
  for (const s of [-1, 1]) box(M.glass, ex + s * .20, 1.49, faceZ - .013, .25, .52, .014);
  box(M.brass, ex + .30, 1.10, faceZ - .005, .022, 1.38, .016);
  box(M.gold, ex + .30, 1.02, faceZ - .002, .028, .20, .024);
  box(M.stone, ex, .06, faceZ - .18, 1.18, .12, .36);
  box(M.trim, ex, .125, faceZ - .22, 1.06, .07, .28);
  // The wall lamp and house number are fixed to the front wall beside the opening.
  box(M.dark, ex + .76, 1.76, f.front + .035, .14, .20, .12);
  box(M.lamp, ex + .76, 1.76, f.front + .105, .09, .14, .025);
  box(M.signBase, ex - .84, 2.23, f.front + .035, .56, .21, .07);
  atlas(M.labels, [0, 0, 128, 32], ex - .84, 2.23, f.front + .076, .48, .14, '+z', 256, 128);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .43, 1.08, z + .045, .07, 1.82, .11);
  box(M.trim, x, 1.995, z + .045, .93, .07, .11);
  box(M.door, x, 1.00, z + .03, .78, 1.64, .08);
  for (const dx of [-.23, -.08, .08, .23]) box(M.brass, x + dx, 1.0, z - .018, .018, 1.38, .012);
  box(M.gold, x + .25, 1.02, z - .021, .024, .20, .024);
  box(M.stone, x, .055, z - .15, .97, .11, .30);
  box(M.trim, x, .12, z - .20, .88, .07, .25);
  box(M.signBase, x, 2.17, z + .055, .80, .20, .07);
  atlas(M.labels, [0, 64, 128, 32], x, 2.17, z - .003, .70, .13, '-z', 256, 128);
  box(M.dark, x + .62, 1.72, z + .045, .14, .18, .10);
  box(M.lamp, x + .62, 1.72, z - .012, .08, .13, .02);
}

function canopies(M, f, kind) {
  const width = f.bw + 1, frontZ = f.edge;
  const innerZ = f.front + .04, depth = frontZ - innerZ;
  const centerZ = (innerZ + frontZ) / 2, y = 2.445, slab = .13;
  box(M.canopy, f.cx, y, centerZ, width, slab, depth);
  const postXs = [f.cx - (width / 2 - .10), f.cx + (width / 2 - .10)];
  for (const x of postXs) {
    const z = frontZ - .13;
    box(M.post, x, 1.19, z, .10, 2.28, .10);
    box(M.gold, x, .055, z, .12, .11, .12);
    box(M.post, x, 2.345, z - .08, .10, .07, .26);
  }
  if (f.B) {
    // B retains the original left-hand canopy return and its own slim support posts.
    const sideBack = f.cz - (f.bd + 1) / 2, sideFront = f.front + .05;
    box(M.canopy, f.left - .10, y, (sideBack + sideFront) / 2, 1.10, slab, sideFront - sideBack);
    for (const z of [f.cz, f.front + .40]) {
      box(M.post, f.left - .55, 1.19, z, .10, 2.28, .10);
      box(M.gold, f.left - .55, .055, z, .12, .11, .12);
    }
    box(M.canopy, f.left - .575, y, f.front + .275, .15, slab, .45);
  }
  // Alternating short valance tabs echo the simple original fascia without changing the solid slab.
  const count = Math.floor(width / .48);
  for (let i = 0; i < count; i++) if (i % 2 === 0) {
    const x = f.cx - width / 2 + (i + .5) * width / count;
    box(M.trim, x, y - .018, frontZ - .012, width / count * .42, .045, .012);
  }
  for (const x of [f.cx - f.bw * .25, f.cx + f.bw * .25]) {
    box(M.dark, x, y - .105, centerZ, .35, .04, .15);
    box(M.lamp, x, y - .135, centerZ, .28, .018, .11);
  }
  // A standing sign touches the canopy's front edge; the printed face is offset from its frame.
  const sw = kind ? (f.B ? 2.65 : 2.45) : (f.B ? 2.50 : 2.30);
  const sh = f.B ? .62 : .55, sy = y + slab / 2 + sh / 2 + .004, sz = frontZ - .05;
  box(M.signBase, f.cx, sy, sz, sw, sh, .09);
  const rowIndex = kind * 2 + Number(f.B);
  atlas(M.sign, [0, rowIndex * 64, 512, 64], f.cx, sy, frontZ - .003, sw - .12, sh - .08, '+z', 512, 256);
  for (const s of [-1, 1]) box(M.gold, f.cx + s * (sw / 2 - .07), sy, frontZ - .002, .025, sh - .10, .012);
}

function bench(M, x, z, width = 1.25) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .21, z, .055, .42, .30);
    box(M.dark, x + s * width * .36, .56, z - .12, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .43, z - .10 + i * .10, width, .055, .08);
  box(M.wood, x, .61, z - .12, width, .075, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.gold, x, .265 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  box(M.wood, x, .39 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, y = (.42 + i % 2 * .09) * scale;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .075 * scale, y,
      z + Math.sin(a) * .06 * scale, .20 * scale, .16 * scale, .13 * scale, .025 * scale, soft);
    transform(p, { rotY: i * 51, about: [x, y, z] });
  }
}

function ticketMachine(M, x, z, B) {
  const height = B ? 1.12 : .88, y = .10 + height / 2;
  box(M.dark, x, .055, z, .48, .11, .38);
  roundedBox(M.machine, x, y, z, B ? .52 : .45, height, .36, .025, soft);
  box(M.dark, x, y + height * .22, z + .188, .36, .25, .025);
  box(M.screen, x, y + height * .22, z + .205, .30, .19, .012);
  box(M.gold, x + .12, y + .035, z + .20, .09, .05, .018);
  box(M.dark, x, y - height * .28, z + .19, .26, .16, .02);
  for (let i = 0; i < 3; i++) box(M.paper, x - .10 + i * .10, y - height * .28, z + .206, .035, .11, .009);
  box(M.signBase, x, y + height * .43, z + .19, .36, .12, .025);
  atlas(M.labels, [128, 32, 128, 32], x, y + height * .43, z + .205, .33, .09, '+z', 256, 128);
}

function vendingMachine(M, x, z, variant = 0) {
  const body = variant ? M.machineB : M.machine;
  box(M.dark, x, .05, z, .64, .10, .42);
  roundedBox(body, x, .67, z, .64, 1.24, .42, .025, soft);
  box(M.dark, x - .105, .88, z + .218, .36, .56, .025);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const mat = [M.clay, M.gold, M.paper, M.accent][(i + j + variant) % 4];
    cylinder(mat, x - .19 + i * .085, .70 + j * .18, z + .243, .034, .10,
      { axis: 'z', seg: 8, res: 8 });
  }
  box(M.screen, x + .18, .91, z + .22, .13, .30, .025);
  box(M.gold, x + .18, .69, z + .24, .09, .045, .018);
  for (const yy of [.48, .52, .56]) box(M.paper, x, yy, z + .22, .25, .012, .012);
}

function sideUtilities(M, f, H) {
  // Wall-mounted condenser: its case and brackets meet the right wall, with the fan facing outward.
  local(f.right, 1.88, f.cz + .48, 90, () => {
    for (const s of [-1, 1]) box(M.dark, s * .23, -.20, .11, .04, .04, .22);
    roundedBox(M.trim, 0, 0, .13, .72, .46, .24, .025, soft);
    cylinder(M.dark, 0, 0, .265, .145, .018, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, 0, 0, .278, .052, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = 0; i < 5; i++) box(M.steel, .23, -.14 + i * .07, .258, .014, .022, .12);
  });
  // A framed timetable/map case on the opposite side wall, not a flat floating decal.
  local(f.left, 1.67, f.cz + .56, -90, () => {
    box(M.signBase, 0, 0, .035, 1.18, .82, .07);
    atlas(M.travel, [Number(f.B) * 256, (f.row.short.includes('08') ? 128 : 0), 256, 128],
      0, 0, .078, 1.08, .72, '+z');
  });
  // Two slim rear drainpipes with neat bends down to the ground.
  for (const x of [f.left - .035, f.right + .035]) {
    const length = Math.max(1.2, f.top - .18);
    cylinder(M.pipe, x, (.16 + f.top - .12) / 2, f.back + .10, .032, length, { seg: 8, res: 8 });
    for (const yy of [.48, 1.43, f.top - .20]) box(M.dark, x, yy, f.back + .10, .085, .025, .065);
    cylinder(M.pipe, x, .15, f.back + .015, .032, .17, { axis: 'z', seg: 8, res: 8 });
  }
  // Small sorting bins sit against the rear wall, within the roof and footprint.
  for (let i = 0; i < 2; i++) {
    const x = f.right - .48 - i * .36, z = f.back + .30;
    box(i ? M.machineB : M.canopy, x, .25, z, .29, .48, .23);
    box(M.dark, x, .50, z, .31, .035, .25);
    box(M.paper, x, .27, z + .122, .19, .095, .012);
    atlas(M.labels, [i * 128, 96, 128, 32], x, .27, z + .13, .16, .07, '+z', 256, 128);
  }
  void H;
}

function frontDetails(M, f, kind) {
  const edge = f.edge;
  bench(M, f.cx - f.bw * .245, edge - .71, f.B ? 1.28 : 1.18);
  bench(M, f.cx + f.bw * .245, edge - .71, f.B ? 1.28 : 1.18);
  plant(M, f.cx - (f.bw / 2 - .28), edge - .40, .85);
  plant(M, f.cx + (f.bw / 2 - .28), edge - .40, .85);
  if (kind === 0) {
    if (f.B) {
      ticketMachine(M, f.left + .67, edge - .78, true);
      // A little luggage trolley beside the expanded ticket unit.
      const x = f.left + 1.55, z = edge - .70;
      for (const s of [-1, 1]) cylinder(M.dark, x + s * .22, .09, z, .065, .05, { axis: 'x', seg: 8, res: 8 });
      box(M.steel, x, .17, z, .50, .04, .42);
      for (const s of [-1, 1]) box(M.steel, x + s * .21, .50, z - .18, .035, .68, .035);
      box(M.accent, x - .04, .37, z + .04, .25, .34, .25);
      box(M.gold, x - .04, .37, z + .175, .015, .28, .012);
    } else {
      ticketMachine(M, f.left + .69, edge - .78, false);
      for (let i = 0; i < 3; i++) box([M.paper, M.clay, M.gold][i],
        f.left + .47 + i * .19, .25, edge - .56, .14, .25, .16);
    }
  } else {
    vendingMachine(M, f.right - .70, edge - .76, Number(f.B));
    if (f.B) vendingMachine(M, f.right - 1.48, edge - .76, 1);
    else {
      box(M.wood, f.left + .58, .36, edge - .72, .76, .68, .34);
      box(M.trim, f.left + .58, .72, edge - .72, .82, .055, .38);
      for (let i = 0; i < 3; i++) box([M.clay, M.gold, M.paper][i], f.left + .35 + i * .22,
        .79, edge - .70, .13, .12, .12);
    }
  }
}

function makeMaterials(B, kind) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: `bld367-${key}`, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('floor', [.72, .65, .51, 1]); add('slate', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.22, .34, .13, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('wood', [.52, .34, .18, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', B ? [.055, .16, .265, 1] : [.075, .245, .16, 1]);
  add('accent', kind ? (B ? [.20, .13, .23, 1] : [.34, .18, .11, 1]) : (B ? [.08, .20, .29, 1] : [.12, .27, .19, 1]));
  add('machine', kind ? (B ? [.13, .28, .31, 1] : [.39, .18, .10, 1]) : (B ? [.10, .25, .34, 1] : [.14, .31, .24, 1]));
  add('machineB', [.24, .31, .17, 1]); add('dark', rgb(P.charcoal, .43));
  add('steel', rgb(P.steel, .52)); add('pipe', rgb(P.teal, .55));
  add('brass', rgb(P.brass, .78)); add('gold', [.69, .47, .18, 1]);
  add('screen', rgb(P.sky, .76)); add('paper', rgb(P.cream));
  add('clay', rgb(P.clay, .82)); add('pot', rgb(kind ? P.clay : P.teal, .78));
  add('leaf', [.21, .39, .17, 1]); add('leafLight', [.34, .51, .24, 1]);
  add('lamp', rgb(P.butter)); add('signBase', B ? [.11, .23, .29, 1] : (kind ? [.34, .20, .12, 1] : [.16, .31, .22, 1]));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('travel', [1, 1, 1, 1], { texture: 1 });
  add('labels', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

export async function makeTerminal(row, kind) {
  const f = form(row), { materials, M } = makeMaterials(f.B, kind), H = row.h;
  shell(M, f);
  for (let i = 0; i < f.wx.length; i++) window(M, f, f.wx[i], i, kind);
  roof(M, f, H);
  canopies(M, f, kind);
  entrance(M, f, row);
  rearDoor(M, f);
  sideUtilities(M, f, H);
  frontDetails(M, f, kind);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
