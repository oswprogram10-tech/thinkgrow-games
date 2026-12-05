import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld308-art.mjs';

const soft = { seg: 1, res: 12 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measured from every source: A is hipped, B is gabled with an extra left canopy.
// The source interaction marker is 15 cm beyond the actual front footprint edge.
export function form(row) {
  const B = row.short.includes('-b-'), water = row.short.includes('-09-');
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  return { B, water, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, edge: row.d / 2,
    top: B ? 3.13 : 2.78, ridge: B ? 4.03 : 3.23, rw: bw + .5, rd: bd + .5,
    ww: .115 * bw + .13, wx: [-.37, -.185, .185, .37].map(t => cx + t * bw) };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((v, k) => v - a[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), normal = n.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function envelope(M, f) {
  const low = .18, t = .20;
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.floor, f.cx, .19, f.cz, f.bw - .4, .035, f.bd - .4);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - t / 2), (low + f.top) / 2,
    f.cz, t, f.top - low, f.bd);
  const wall = (z, holes) => {
    let start = f.left + t;
    for (const hole of holes.sort((a, b) => a.x - b.x)) {
      const left = hole.x - hole.w / 2, right = hole.x + hole.w / 2;
      if (left > start) box(M.wall, (left + start) / 2, (low + f.top) / 2, z, left - start, f.top - low, t);
      if (hole.low > low) box(M.wall, hole.x, (low + hole.low) / 2, z, hole.w, hole.low - low, t);
      box(M.wall, hole.x, (hole.high + f.top) / 2, z, hole.w, f.top - hole.high, t);
      start = right;
    }
    if (start < f.right - t) box(M.wall, (start + f.right - t) / 2, (low + f.top) / 2,
      z, f.right - t - start, f.top - low, t);
  };
  // Enclosed originals; four windows and the central door retain the five-bay rhythm.
  wall(f.front - t / 2, [...f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 })),
    { x: f.cx, w: 1.11, low, high: 2.21 }]);
  wall(f.back + t / 2, [{ x: f.cx - f.bw * .27, w: .85, low, high: 1.95 }]);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .012), .36, f.cz, .024, .10, f.bd);
  box(M.trim, f.cx, .36, f.back - .014, f.bw, .10, .028);
}

function roof(M, f, H) {
  const x = f.cx, z = f.cz, hx = f.rw / 2, hz = f.rd / 2, e = f.top;
  const fl = [x - hx, e, z + hz], fr = [x + hx, e, z + hz];
  const bl = [x - hx, e, z - hz], br = [x + hx, e, z - hz];
  const rl = [x - hx * (f.B ? 1 : .5), f.ridge, z], rr = [x + hx * (f.B ? 1 : .5), f.ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  if (f.B) {
    face(M.roof, [[x - hx, e - .11, z - hz], [x - hx, e - .11, z + hz], fl, rl, bl]);
    face(M.roof, [[x + hx, e - .11, z + hz], [x + hx, e - .11, z - hz], br, rr, fr]);
    cylinder(M.roof, x, f.ridge, z, H - f.ridge, f.rw, { axis: 'x', seg: 8, res: 20 });
  } else {
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    box(M.roof, x, f.ridge - .015, z, hx, .03, .06);
    for (const s of [-1, 1]) box(M.roof, x + s * hx, e, z, .10, .12, f.rd);
  }
  for (const s of [-1, 1]) box(M.roof, x, e - (f.B ? .05 : 0), z + s * hz, f.rw, .12, f.B ? .09 : .10);
  // Original tall, narrow jade roof pane: its footprint, full height and solid glass are retained.
  box(M.glass, x + f.bw * .33, 2.35, z - f.bd * .20, .30, 2.50, f.bd * .55);
  const vx = x - f.bw * .12, vz = z - f.rd * .30;
  const surface = e + (f.ridge - e) * .40;
  box(M.steel, vx, surface + .045, vz, .49, .18, .34);
  box(M.roof, vx, surface + .15, vz, .55, .035, .39);
  for (let i = 0; i < 4; i++) box(M.dark, vx - .15 + i * .10, surface + .055, vz + .177, .025, .09, .014);
}

function window(M, f, x, index) {
  const w = f.ww, h = 1.48, y = 1.47, z = f.front, b = .065;
  box(M.glass, x, y, z + .077, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - b / 2), y, z + .03, b, h, .075);
    box(M.trim, x, y + s * (h / 2 - b / 2), z + .03, w - .13, b, .075);
  }
  box(M.trim, x, y, z + .105, .035, h - .13, .024);
  box(M.trim, x, y - .0475, z + .105, w - .13, .035, .024);
  box(M.trim, x, .725, z + .09, w + .09, .07, .19);
  for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .11), y + .02, z + .100, .045, h - .20, .012);
  // Shallow recess displays sit behind the proud mullions, keeping the jade pane flat.
  box(M.wood, x, 1.03, z + .109, w - .22, .035, .03);
  if (index % 2 === 0) {
    box(M.dark, x + .18, 1.20, z + .110, .30, .23, .018);
    box(M.sky, x + .18, 1.21, z + .124, .24, .16, .008);
    box(M.dark, x + .18, 1.055, z + .110, .035, .05, .02);
    box(M.paper, x - .23, 1.15, z + .110, .14, .20, .025);
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.accent, M.gold, M.clay][i], x - .22 + i * .18, 1.18, z + .110, .12, .25, .018);
      box(M.paper, x - .22 + i * .18, 1.22, z + .124, .085, .025, .008);
    }
  }
  if (index === 0) label(M.labels, [f.water ? 128 : 0, 64, 128, 64], x, 1.83, z + .108, w * .72, .34);
}

function door(M, f, rear = false) {
  const x = rear ? f.cx - f.bw * .27 : f.cx, z = rear ? f.back : f.front;
  local(x, 0, z, rear ? 180 : 0, () => {
    const w = rear ? .73 : .95, h = 1.65, low = .18;
    box(M.door, 0, low + h / 2, .10, w, h, .06);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 + .0475), 1.065, .075, .065, 1.77, .08);
    box(M.trim, 0, 1.9175, .075, w + .16, .065, .08);
    if (!rear) {
      for (const s of [-1, 1]) box(M.glass, s * .22, 1.43, .141, .32, .50, .018);
      box(M.gold, 0, 1.08, .156, .022, 1.45, .016);
      box(M.glass, 0, 2.08, .075, 1.02, .20, .025);
      label(M.labels, [0, 160, 128, 32], -.015, .70, .137, .58, .12);
    } else {
      for (let i = 0; i < 4; i++) box(M.steel, 0, 1.38 + i * .07, .14, .42, .025, .018);
      label(M.labels, [0, 128, 256, 32], 0, 2.10, .014, .68, .13);
    }
    box(M.gold, w * .31, 1.02, .182, .026, .23, .026);
    for (const yy of [.92, 1.12]) box(M.gold, w * .31, yy, .153, .026, .025, .06);
    box(M.stone, 0, .04, .13, w + .15, .08, .26);
    box(M.trim, 0, .11, .10, w + .15, .06, .24);
    box(M.dark, 0, .146, .15, w * .74, .012, .14);
    box(M.dark, w / 2 + .21, 1.78, .06, .12, .18, .12);
    box(M.lamp, w / 2 + .21, 1.78, .129, .082, .12, .018);
    box(M.dark, w / 2 + .21, 1.885, .075, .17, .03, .15);
  });
}

function canopies(M, f) {
  const w = f.bw + 1, y = 2.445;
  box(M.canopy, f.cx, y, f.front + 1.05, w, .13, 2);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (w / 2 - .10), z = f.edge - .10;
    box(M.post, x, 1.19, z, .10, 2.38, .10);
    box(M.gold, x, .06, z, .105, .12, .105);
    box(M.post, x, 2.34, z - .08, .10, .08, .26);
  }
  if (f.B) {
    box(M.canopy, f.left - .10, y, f.cz, 1.10, .13, f.bd + 1);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
    const count = Math.ceil((f.bd + 1) / .48);
    for (let i = 0; i < count; i += 2) box(M.trim, f.left - .644, 2.425,
      f.cz - (f.bd + 1) / 2 + (i + .5) * (f.bd + 1) / count, .012, .065, (f.bd + 1) / count * .48);
    box(M.dark, f.left - .23, 2.355, f.cz + .72, .13, .05, .42);
    box(M.lamp, f.left - .23, 2.323, f.cz + .72, .08, .014, .34);
  }
  // Original standing wall sign, in exactly its existing location above the canopy's back edge.
  box(M.accent, f.cx, 2.425, f.front + .12, 1.8, .75, .09);
  label(M.names, [0, f.water ? 128 : 0, 512, 128], f.cx, 2.425, f.front + .173, 1.71, .65, '+z', 512, 256);
  // A readable repeat is fastened to the leading fascia; both faces have a real casing.
  box(M.accent, f.cx, 2.235, f.edge - .065, 2.85, .43, .09);
  for (const s of [-1, 1]) box(M.dark, f.cx + s * 1.13, 2.44, f.edge - .065, .035, .13, .035);
  label(M.names, [108, (f.water ? 128 : 0) + 13, 390, 57], f.cx, 2.235, f.edge - .013,
    2.70, .33, '+z', 512, 256);
  const count = Math.ceil(w / .48);
  for (let i = 0; i < count; i += 2) box(M.trim, f.cx - w / 2 + (i + .5) * w / count,
    2.425, f.edge - .010, w / count * .48, .065, .012);
  for (const x of [f.cx - 1.75, f.cx + 1.75]) {
    box(M.dark, x, 2.355, f.front + 1.15, .42, .05, .13);
    box(M.lamp, x, 2.323, f.front + 1.15, .34, .014, .08);
  }
}

function approach(M, f, row) {
  if (Math.abs(row.entrance.x - f.cx) > .00001 || Math.abs(row.entrance.z - f.edge - .15) > .00001 ||
    row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected terminal entrance');
  // A light boarding door under the existing canopy reaches the footprint edge on the catalog approach line.
  // The marker itself is outside the source bounds; no geometry can extend to it while keeping catalog depth.
  const x = row.entrance.x, z = row.entrance.z - .15;
  for (const s of [-1, 1]) box(M.post, x + s * .49, 1.19, z - .055, .065, 2.38, .08);
  box(M.door, x, .995, z - .055, .88, 1.65, .045);
  box(M.door, x, 1.86, z - .055, 1.045, .07, .08);
  box(M.glass, x, 1.955, z - .040, .91, .12, .018);
  for (const s of [-1, 1]) box(M.glass, x + s * .205, 1.21, z - .025, .30, .94, .015);
  box(M.gold, x, 1.10, z - .010, .025, 1.43, .012);
  box(M.gold, x + .27, 1.02, z - .009, .025, .23, .018);
  box(M.dark, x + .55, 1.94, z - .055, .11, .16, .07);
  box(M.lamp, x + .55, 1.94, z - .012, .075, .11, .012);
  box(M.stone, x, .035, z - .13, 1.04, .07, .26);
  box(M.trim, x, .115, z - .18, .97, .09, .22);
  label(M.labels, [0, 160, 128, 32], x - .04, .59, z - .027, .60, .13);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .145 * scale, .24 * scale, { seg: 8, res: 12 });
  cylinder(M.gold, x, .24 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 12 });
  box(M.post, x, .37 * scale, z, .025, .26 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, y = (.42 + i % 2 * .10) * scale;
    const part = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .06 * scale,
      y, z + Math.sin(a) * .06 * scale, .23 * scale, .18 * scale, .17 * scale, .04 * scale, soft);
    transform(part, { rotY: i * 53, about: [x, y, z] });
  }
}

function bench(M, x, z, width = 1.45) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .30);
    box(M.dark, x + s * width * .36, .55, z - .13, .045, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .10 + i * .10, width, .05, .085, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .60 + i * .11, z - .13, width, .08, .035, { uv: .8 });
}

function lifeRing(M, x, y, z) {
  const outer = .225, inner = .14, depth = .055, count = 12;
  const point = (r, a, dz) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z + dz];
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2, b = (i + 1) / count * Math.PI * 2;
    const mat = i % 3 === 0 ? M.paper : M.safety;
    face(mat, [point(inner, a, depth / 2), point(outer, a, depth / 2), point(outer, b, depth / 2), point(inner, b, depth / 2)]);
    face(mat, [point(outer, a, -depth / 2), point(outer, b, -depth / 2), point(outer, b, depth / 2), point(outer, a, depth / 2)]);
    face(mat, [point(inner, b, -depth / 2), point(inner, a, -depth / 2), point(inner, a, depth / 2), point(inner, b, depth / 2)]);
    face(mat, [point(outer, a, -depth / 2), point(inner, a, -depth / 2), point(inner, b, -depth / 2), point(outer, b, -depth / 2)]);
  }
}

function safetyEquipment(M, f) {
  local(f.right, 0, f.cz - 1.25, 90, () => {
    // A shallow wall-fastened cabinet, open at the front so its safety equipment is visible.
    box(M.accent, 0, 1.15, .018, .72, .90, .036);
    for (const s of [-1, 1]) {
      box(M.paper, s * .3375, 1.15, .095, .045, .90, .19);
      box(M.paper, 0, 1.15 + s * .4275, .095, .63, .045, .19);
    }
    box(M.wood, 0, .90, .11, .63, .05, .18);
    if (f.water) {
      for (const s of [-1, 1]) {
        box(M.safety, s * .16, 1.15, .105, .21, .42, .09);
        box(M.gold, s * .16, 1.25, .160, .16, .06, .02);
        box(M.dark, s * .16, 1.045, .160, .16, .025, .018);
      }
      box(M.dark, 0, 1.94, .07, .10, .14, .14);
      lifeRing(M, 0, 1.91, .14);
      label(M.labels, [0, 224, 256, 32], 0, .80, .198, .63, .10);
    } else {
      cylinder(M.safety, -.14, 1.095, .11, .075, .34, { seg: 10, res: 12 });
      box(M.dark, -.14, 1.295, .11, .05, .06, .065);
      box(M.gold, -.11, 1.335, .11, .15, .025, .035);
      box(M.paper, -.14, 1.095, .187, .085, .11, .012);
      box(M.door, .15, 1.075, .105, .24, .30, .13);
      box(M.gold, .15, 1.075, .177, .035, .27, .012);
      for (const s of [-1, 1]) box(M.gold, .15 + s * .06, 1.25, .105, .018, .05, .025);
      box(M.gold, .15, 1.28, .105, .14, .018, .025);
      box(M.accent, 0, 1.91, .03, .40, .40, .06);
      // Familiar helipad H, made as three clean cream bars, fixed to its backing.
      for (const s of [-1, 1]) box(M.paper, s * .085, 1.91, .07, .045, .26, .025);
      box(M.paper, 0, 1.91, .07, .17, .045, .025);
      label(M.labels, [128, 160, 128, 32], 0, .80, .198, .63, .10);
    }
  });
}

function luggageCart(M, f) {
  const x = f.wx[0] + .12, z = f.front + 1.05;
  box(M.dark, x, .175, z, .72, .05, .38);
  for (const s of [-1, 1]) {
    cylinder(M.dark, x + s * .30, .075, z - .10, .075, .055, { axis: 'x', seg: 8, res: 12 });
    cylinder(M.gold, x + s * .332, .075, z - .10, .03, .015, { axis: 'x', seg: 8, res: 12 });
    box(M.steel, x + s * .29, .38, z - .13, .028, .41, .028);
  }
  box(M.steel, x, .59, z - .13, .61, .028, .028);
  box(M.steel, x, .075, z + .13, .035, .15, .035);
  roundedBox(M.door, x - .17, .38, z, .30, .36, .25, .025, soft);
  roundedBox(f.B ? M.safety : M.gold, x + .17, .335, z, .28, .27, .24, .02, soft);
  for (const s of [-1, 1]) box(M.paper, x - .17 + s * .085, .38, z + .132, .018, .33, .014);
  box(M.gold, x - .17, .58, z, .11, .04, .035);
  box(M.dark, x + .17, .49, z, .10, .04, .035);
}

function utilities(M, f) {
  const acx = f.cx + .23 * f.bw, acy = f.B ? 2.10 : 1.94, acz = f.back - .105;
  for (const s of [-1, 1]) {
    box(M.dark, acx + s * .27, acy - .265, f.back - .11, .045, .04, .24);
    box(M.dark, acx + s * .27, acy - .19, f.back - .025, .045, .19, .05);
  }
  roundedBox(M.paper, acx, acy, acz, .78, .48, .21, .025, soft);
  cylinder(M.dark, acx - .15, acy, acz - .116, .16, .018, { axis: 'z', seg: 12, res: 12 });
  cylinder(M.steel, acx - .15, acy, acz - .130, .055, .012, { axis: 'z', seg: 8, res: 12 });
  for (let i = -2; i <= 2; i++) box(M.steel, acx - .15, acy + i * .048, acz - .14, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, acx + .23, acy - .14 + i * .07, acz - .115, .17, .018, .012);
  box(M.paper, acx + .43, acy - .32, f.back - .026, .035, .53, .052);
  box(M.pipe, f.cx, f.top - .07, f.back - .055, f.bw, .06, .07);
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, f.top / 2, f.back - .07, .032, f.top, { seg: 8, res: 12 });
    for (const y of [.42, 1.45, f.top - .18]) box(M.dark, x, y, f.back - .03, .085, .03, .06);
    box(M.pipe, x, .045, f.back - .08, .064, .09, .14);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .40 - i * .37, z = f.back - .115;
    box(i ? M.canopy : M.accent, x, .23, z, .28, .46, .20);
    box(M.dark, x, .48, z, .30, .04, .22);
    label(M.labels, [i * 128, 192, 128, 32], x, .30, z - .107, .22, .09, '-z');
  }
  const px = f.right - .25, py = f.B ? 2.77 : 2.32;
  box(M.accent, px, py, f.front + .022, .40, .17, .044);
  label(M.labels, [f.B ? 128 : 0, f.water ? 32 : 0, 128, 32], px, py, f.front + .051, .37, .13);
  const nx = f.cx - f.bw * .275, nz = f.front + .045;
  box(M.accent, nx, 1.59, nz, .40, .58, .09);
  label(M.labels, [f.water ? 128 : 0, 64, 128, 64], nx, 1.59, nz + .052, .34, .48);
}

function passengerDetails(M, f) {
  local(f.right, 1.63, f.cz + .55, 90, () => {
    box(M.accent, 0, 0, .032, 1.10, .77, .064);
    label(M.routes, [0, 0, 256, 144], 0, 0, .071, 1.01, .67);
  });
  const x = f.left + .32, z = f.front + .46;
  if (f.B) {
    box(M.dark, x, .02, z, .45, .04, .36);
    roundedBox(M.accent, x, .59, z, .41, 1.10, .33, .025, soft);
    box(M.dark, x, .88, z + .176, .32, .31, .022);
    label(M.routes, [0, 144, 128, 64], x, .88, z + .193, .28, .25);
    box(M.dark, x + .10, .62, z + .177, .10, .11, .025);
    box(M.gold, x + .10, .62, z + .196, .065, .012, .012);
    box(M.dark, x, .39, z + .174, .28, .035, .018);
    box(M.gold, x, .36, z + .21, .30, .025, .10);
  } else {
    box(M.wood, x, .33, z, .40, .66, .32);
    box(M.accent, x, .67, z, .43, .045, .35);
    label(M.routes, [128, 144, 128, 64], x, .38, z + .167, .33, .27);
    for (let i = 0; i < 3; i++) box([M.paper, M.sky, M.clay][i], x - .12 + i * .12, .76, z - .035, .085, .16, .08);
  }
  // Original helipad rear equipment is retained as two small, separate service cases.
  if (!f.water) for (let i = 0; i < 2; i++) {
    const ex = f.cx - f.bw * .33 + (i ? .12 : -.12), ez = f.back - .11, h = i ? .355 : .32;
    box(M.stone, ex, h / 2, ez, .16, h, .20);
    box(M.gold, ex, h - .025, ez + .105, .10, .025, .014);
  }
  bench(M, f.wx[2], f.front + .65, f.B ? 1.65 : 1.40);
  plant(M, f.right - .27, f.front + .48, f.B ? 1.03 : .87);
  plant(M, f.cx - f.bw * .25, f.front + 1.0, .78);
  safetyEquipment(M, f); luggageCart(M, f);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.122139, .177888, .201556, 1]);
  add('glass', [.346704, .623960, .558340, 1]);
  add('canopy', f.B ? [.255, .36, .16, 1] : [.283149, .366253, .181164, 1]);
  add('post', [.617207, .401978, .165132, 1]); add('gold', [.658375, .439657, .147027, 1]);
  add('door', f.B ? (f.water ? [.10, .245, .27, 1] : [.085, .135, .245, 1]) :
    (f.water ? [.10, .23, .31, 1] : [.138432, .262251, .226966, 1]));
  add('accent', f.water ? [.075, .19, .26, 1] : (f.B ? [.10, .16, .25, 1] : [.11, .26, .19, 1]));
  add('dark', rgba(P.charcoal, .40)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('paper', rgba(P.cream)); add('curtain', rgba(f.B ? P.peach : P.sand)); add('floor', rgba(P.sand));
  add('sky', rgba(P.sky, .82)); add('clay', rgba(P.clay, .82)); add('lamp', rgba(P.butter));
  add('safety', [...P.clay.map(v => (v / 255) ** 2.2), 1]);
  add('pot', rgba(f.B ? P.clay : P.teal, .66)); add('leaf', rgba(P.sage, .40)); add('leafLight', rgba(P.mint, .53));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('routes', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });

  envelope(M, f); roof(M, f, row.h);
  for (let i = 0; i < f.wx.length; i++) window(M, f, f.wx[i], i);
  door(M, f); door(M, f, true); canopies(M, f); approach(M, f, row);
  utilities(M, f); passengerDetails(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
