import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld307-art.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const soft = { seg: 1, res: 10 };

// All dimensions derive from measured source components, including B's asymmetric canopy.
export function form(row) {
  const B = row.short.includes('-b-'), transfer = row.short.includes('-07-');
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  const x = B ? .075 : 0, z = B ? -.775 : -.875;
  return { B, transfer, index: (transfer ? 2 : 0) + (B ? 1 : 0), x, z, bw, bd,
    left: x - bw / 2, right: x + bw / 2, front: z + bd / 2, back: z - bd / 2,
    eave: B ? 3.13 : 2.78, ridge: B ? 4.03 : 3.23, rw: bw + .5, rd: bd + .5,
    edge: row.d / 2, ww: bw * .115 + .13,
    windows: [-.37, -.185, .185, .37].map(t => x + bw * t) };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((q, k) => q - a[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n) || 1;
  const normal = n.map(q => q / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal), uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function roofAt(f, x, z) {
  const along = f.eave + (f.ridge - f.eave) * Math.max(0, 1 - Math.abs(z - f.z) / (f.rd / 2));
  if (f.B) return along;
  return Math.min(along, f.eave + (f.ridge - f.eave) * Math.min(1, (f.rw / 2 - Math.abs(x - f.x)) / (f.rw / 4)));
}

function roof(M, f, height) {
  const x0 = f.x - f.rw / 2, x1 = f.x + f.rw / 2, z0 = f.z - f.rd / 2, z1 = f.z + f.rd / 2;
  const fl = [x0, f.eave, z1], fr = [x1, f.eave, z1], bl = [x0, f.eave, z0], br = [x1, f.eave, z0];
  const rl = [f.x - f.rw * (f.B ? .5 : .25), f.ridge, f.z], rr = [f.x + f.rw * (f.B ? .5 : .25), f.ridge, f.z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  if (f.B) {
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    cylinder(M.roof, f.x, height - .05, f.z, .05, f.rw, { axis: 'x', seg: 6, res: 30 });
  } else {
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    box(M.roof, f.x, f.ridge - .015, f.z, f.rw / 2, .03, .06);
    for (const s of [-1, 1]) box(M.roof, f.x + s * f.rw / 2, f.eave, f.z, .1, .12, f.rd);
  }
  for (const s of [-1, 1]) box(M.roof, f.x, f.eave - (f.B ? .05 : 0), f.z + s * f.rd / 2, f.rw, .12, f.B ? .09 : .1);
  // Preserve the turquoise rooftop blade, including B's small exposed tip behind the higher gable.
  const fx = f.x + f.bw * .33, start = f.z - f.bd * .475;
  let end = f.z + f.bd * .075;
  if (f.B) end = Math.min(end, f.z - (f.rd / 2) * (1 - (3.6 - f.eave) / (f.ridge - f.eave)));
  const n = 10;
  for (let i = 0; i < n; i++) {
    const za = start + (end - start) * i / n, zb = start + (end - start) * (i + 1) / n;
    for (const s of [-1, 1]) {
      const x = fx + s * .15, ya = Math.min(3.6, roofAt(f, x, za) + .004), yb = Math.min(3.6, roofAt(f, x, zb) + .004);
      const vertices = [[x, ya, za], [x, yb, zb], [x, 3.6, zb], [x, 3.6, za]];
      face(M.glass, s > 0 ? vertices.reverse() : vertices);
    }
  }
  face(M.glass, [[fx - .15, 3.6, start], [fx - .15, 3.6, end], [fx + .15, 3.6, end], [fx + .15, 3.6, start]]);
  for (const [z, reverse] of [[start, true], [end, false]]) {
    const vertices = [[fx - .15, roofAt(f, fx - .15, z), z], [fx + .15, roofAt(f, fx + .15, z), z], [fx + .15, 3.6, z], [fx - .15, 3.6, z]];
    face(M.glass, reverse ? vertices.reverse() : vertices);
  }
  // Broad, low ventilation grilles hug the rear slope, below the source's silhouette.
  const vx = f.x - f.bw * .23, vz = f.z - f.bd * .24, vy = roofAt(f, vx, vz);
  box(M.steel, vx, vy + .055, vz, .66, .17, .38);
  box(M.roof, vx, vy + .153, vz, .72, .035, .43);
  for (let i = 0; i < 5; i++) box(M.dark, vx - .24 + i * .12, vy + .055, vz - .197, .06, .075, .014);
}

function wallWithHoles(material, left, right, z, bottom, top, holes, thickness = .2) {
  let edge = left;
  for (const hole of [...holes].sort((a, b) => a.x - b.x)) {
    const a = hole.x - hole.w / 2, b = hole.x + hole.w / 2;
    if (a > edge) box(material, (edge + a) / 2, (bottom + top) / 2, z, a - edge, top - bottom, thickness);
    if (hole.low > bottom) box(material, hole.x, (bottom + hole.low) / 2, z, hole.w, hole.low - bottom, thickness);
    if (hole.high < top) box(material, hole.x, (hole.high + top) / 2, z, hole.w, top - hole.high, thickness);
    edge = b;
  }
  if (right > edge) box(material, (edge + right) / 2, (bottom + top) / 2, z, right - edge, top - bottom, thickness);
}

function walls(M, f) {
  box(M.stone, f.x, .10, f.z, f.bw + .15, .16, f.bd + .15);
  box(M.floor, f.x, .19, f.z, f.bw - .4, .025, f.bd - .4);
  for (const s of [-1, 1]) box(M.wall, f.x + s * (f.bw / 2 - .1), (.18 + f.eave) / 2, f.z, .2, f.eave - .18, f.bd);
  const holes = f.windows.map(x => ({ x, w: f.ww, low: .73, high: 2.21 }));
  holes.push({ x: f.x, w: 1.11, low: .18, high: 1.95 });
  wallWithHoles(M.wall, f.left + .2, f.right - .2, f.front - .1, .18, f.eave, holes);
  wallWithHoles(M.wall, f.left + .2, f.right - .2, f.back + .1, .18, f.eave, [{ x: f.x - .25 * f.bw, w: .91, low: .18, high: 1.98 }]);
  for (const s of [-1, 1]) {
    box(M.trim, f.x + s * (f.bw / 2 + .008), .35, f.z, .016, .08, f.bd);
    box(M.trim, f.x, .35, f.z + s * (f.bd / 2 + .009), f.bw, .08, .018);
    for (const xx of [f.left + .08, f.right - .08]) box(M.trim, xx, (.36 + f.eave) / 2, f.z + s * (f.bd / 2 + .012), .10, f.eave - .36, .024);
  }
}

function windows(M, f) {
  for (const [i, x] of f.windows.entries()) {
    const w = f.ww, h = 1.48, z = f.front, y = 1.47, t = .065;
    box(M.glass, x, y, z + .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, x + s * (w / 2 - t / 2), y, z + .03, t, h, .075);
      box(M.trim, x, y + s * (h / 2 - t / 2), z + .03, w - .13, t, .075);
    }
    box(M.trim, x, y, z + .105, .035, h - .13, .024);
    box(M.trim, x, y - .0475, z + .105, w - .13, .035, .024);
    box(M.trim, x, .725, z + .09, w + .09, .07, .19);
    // Recessed ticket desks and travel brochures physically sit behind the original opaque jade panes.
    box(M.wood, x, 1.05, z - .14, w - .20, .05, .22);
    box(M.dark, x + .19, 1.22, z - .10, .28, .24, .06);
    box(M.sky, x + .19, 1.22, z - .062, .23, .18, .012);
    box(M.dark, x + .19, 1.08, z - .1, .035, .10, .06);
    for (let j = 0; j < 3; j++) box([M.accent, M.gold, M.clay][j], x - .31 + j * .12, 1.18, z - .14, .075, .22, .1);
    if (i === (f.transfer ? 3 : 0)) {
      box(M.accent, x, 1.82, z + .123, .72, .31, .025);
      label(M.labels, [f.transfer ? 128 : 0, 64, 128, 64], x, 1.82, z + .143, .66, .26);
    }
  }
}

function door(M, f, rear = false) {
  const x = rear ? f.x - f.bw * .25 : f.x;
  local(x, 0, rear ? f.back : f.front, rear ? 180 : 0, () => {
    const w = rear ? .76 : .95, h = rear ? 1.72 : 1.65;
    box(M.door, 0, .18 + h / 2, .145, w, h, .06);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 + .0475), .18 + (h + .12) / 2, .10, .065, h + .12, .08);
    box(M.trim, 0, .18 + h + .0875, .10, w + .16, .065, .08);
    if (rear) {
      for (let i = 0; i < 4; i++) box(M.steel, 0, 1.30 + i * .07, .181, .40, .025, .014);
      label(M.labels, [0, 128, 256, 32], 0, 2.12, .025, .85, .12);
    } else {
      for (const s of [-1, 1]) box(M.glass, s * .22, 1.42, .184, .30, .49, .018);
      for (const xx of [-.285, 0, .285]) box(M.gold, xx, 1.005, .199, .018, 1.45, .012);
      label(M.labels, [f.transfer ? 128 : 0, 160, 128, 32], 0, .72, .207, .74, .14);
    }
    box(M.gold, w * .30, 1.02, .225, .028, .24, .028);
    for (const y of [.92, 1.12]) box(M.gold, w * .30, y, .195, .03, .025, .06);
    box(M.stone, 0, .04, rear ? .14 : .18, w + .15, .08, .28);
    box(M.trim, 0, .11, rear ? .18 : .30, w + .15, .06, rear ? .20 : .28);
    box(M.dark, 0, .147, rear ? .19 : .29, w * .75, .014, rear ? .14 : .18);
    box(M.dark, w / 2 + .22, 1.83, .055, .12, .18, .11);
    box(M.lamp, w / 2 + .22, 1.83, .120, .08, .12, .02);
    box(M.dark, w / 2 + .22, 1.935, .075, .17, .03, .15);
  });
}

function canopies(M, f) {
  const w = f.bw + 1, cz = f.front + 1.05;
  box(M.canopy, f.x, 2.445, cz, w, .13, 2);
  for (const s of [-1, 1]) {
    const x = f.x + s * (w / 2 - .10), z = f.edge - .10;
    box(M.post, x, 1.19, z, .10, 2.38, .10);
    box(M.gold, x, .06, z, .104, .12, .104);
    box(M.post, x, 2.345, z - .09, .10, .07, .28);
  }
  if (f.B) {
    // Side and front slabs join edge-to-edge, avoiding overlapping surfaces at the corner.
    const sideFront = f.front + .05, sideBack = f.z - (f.bd + 1) / 2;
    box(M.canopy, f.left - .10, 2.445, (sideBack + sideFront) / 2, 1.10, .13, sideFront - sideBack);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
  }
  // The original standing sign remains attached above the canopy at the wall.
  box(M.accent, f.x, 2.425, f.front + .12, 1.8, .75, .09);
  label(M.names, [0, f.index * 64, 512, 64], f.x, 2.425, f.front + .171, 1.71, .38, '+z', 512, 256);
  // Repeat the name where it reads from the street, suspended directly from the original fascia.
  for (const s of [-1, 1]) box(M.dark, f.x + s * 1.30, 2.325, f.edge - .10, .025, .11, .025);
  box(M.accent, f.x, 2.10, f.edge - .10, 3.35, .40, .065);
  label(M.names, [0, f.index * 64, 512, 64], f.x, 2.10, f.edge - .061, 3.27, .36, '+z', 512, 256);
  for (const x of [f.x - 2.7, f.x + 2.7]) {
    box(M.dark, x, 2.355, cz, .62, .05, .17);
    box(M.lamp, x, 2.323, cz, .53, .014, .11);
  }
}

function plant(M, x, z, floor = 0) {
  cylinder(M.pot, x, floor + .13, z, .16, .26, { seg: 8, res: 10 });
  cylinder(M.gold, x, floor + .25, z, .17, .045, { seg: 8, res: 10 });
  box(M.post, x, floor + .39, z, .025, .26, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, y = floor + .44 + (i % 2) * .13;
    transform(roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08, y, z + Math.sin(a) * .08, .25, .20, .19, .045, soft), { rotY: i * 37, about: [x, y, z] });
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.steel, x + s * .55, .21, z, .065, .42, .35);
    box(M.steel, x + s * .55, .58, z - .14, .055, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .44, z - .11 + i * .11, 1.55, .055, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .63 + i * .11, z - .14, 1.55, .085, .035);
  for (const s of [-1, 1]) {
    box(M.steel, x + s * .69, .58, z, .035, .24, .035);
    box(M.steel, x + s * .69, .715, z, .06, .03, .32);
  }
}

function luggage(M, x, z, large = false) {
  const w = large ? .32 : .26, h = large ? .48 : .38;
  for (const s of [-1, 1]) cylinder(M.dark, x + s * w * .32, .05, z, .05, .035, { axis: 'x', seg: 8, res: 10 });
  roundedBox(large ? M.accent : M.clay, x, .08 + h / 2, z, w, h, .22, .025, soft);
  for (const s of [-1, 1]) box(M.gold, x + s * .06, h + .16, z, .018, .16, .018);
  box(M.dark, x, h + .24, z, .16, .025, .028);
  for (const s of [-1, 1]) box(M.gold, x + s * .07, .08 + h / 2, z + .117, .012, h * .80, .01);
}

function trolley(M, x, z, transfer) {
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    cylinder(M.dark, x + s * .19, .07, z + t * .22, .07, .045, { axis: 'x', seg: 8, res: 10 });
    box(M.steel, x + s * .19, .13, z + t * .22, .035, .09, .04);
  }
  box(M.steel, x, .19, z, .45, .04, .62);
  for (const s of [-1, 1]) {
    cylinder(M.steel, x + s * .19, .55, z - .25, .022, .72, { seg: 8, res: 10 });
    cylinder(M.steel, x + s * .19, .45, z, .018, .50, { axis: 'z', seg: 6, res: 10 });
  }
  cylinder(M.accent, x, .91, z - .25, .032, .43, { axis: 'x', seg: 8, res: 10 });
  box(M.accent, x, .68, z - .25, .35, .17, .035);
  label(M.labels, [transfer ? 0 : 128, 224, 128, 32], x, .68, z - .275, .31, .11, '-z');
  roundedBox(M.clay, x, .39, z + .08, .31, .35, .25, .025, soft);
  box(M.gold, x, .57, z + .08, .14, .03, .035);
}

function passengerDetails(M, f) {
  const bx = f.x - f.bw * .28, bz = f.front + .76;
  bench(M, bx, bz);
  luggage(M, bx - 1.02, bz + .04, f.B);
  plant(M, f.x + 1.04, f.front + .51);
  plant(M, f.right - .23, f.front + .48);
  // Flight board/connection map, attached to the original blank end wall.
  local(f.right, 1.66, f.z + .30, 90, () => {
    box(M.accent, 0, 0, .04, 1.24, .78, .08);
    label(M.boards, [0, f.transfer ? 128 : 0, 256, 128], 0, 0, .087, 1.15, .68);
  });
  local(f.right, f.B ? 2.57 : 2.39, f.z + .30, 90, () => {
    cylinder(M.accent, 0, 0, .035, .23, .07, { axis: 'z', seg: 20, res: 10 });
    cylinder(M.trim, 0, 0, .078, .193, .022, { axis: 'z', seg: 20, res: 10 });
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      transform(box(M.gold, Math.sin(angle) * .16, Math.cos(angle) * .16, .095, .012, .029, .01), { rotZ: -i * 30, about: [Math.sin(angle) * .16, Math.cos(angle) * .16, .095] });
    }
    box(M.dark, -.045, .01, .105, .10, .017, .012);
    transform(box(M.dark, .025, .053, .108, .015, .13, .012), { rotZ: -25 });
    cylinder(M.gold, 0, 0, .12, .021, .014, { axis: 'z', seg: 8, res: 10 });
  });
  if (f.B) trolley(M, f.left + .57, f.front + .83, f.transfer);
  const px = f.x + f.bw * .25, pz = f.front + .26;
  if (f.B) {
    box(M.steel, px, .035, pz, .50, .07, .42);
    roundedBox(M.accent, px, .64, pz, .44, 1.14, .34, .025, soft);
    box(M.dark, px, .90, pz + .183, .35, .32, .026);
    label(M.boards, [0, f.transfer ? 128 : 0, 256, 128], px, .90, pz + .203, .30, .25);
    box(M.gold, px + .11, .62, pz + .185, .07, .08, .025);
    box(M.dark, px, .42, pz + .185, .26, .04, .025);
    box(M.trim, px, 1.23, pz, .49, .04, .38);
    luggage(M, px + .48, pz + .12, true);
  } else {
    box(M.accent, px, 1.68, f.front + .045, .86, .65, .09);
    label(M.boards, [0, f.transfer ? 128 : 0, 256, 128], px, 1.68, f.front + .097, .79, .56);
    luggage(M, px + .55, pz + .2, false);
  }
  const numberX = f.right - .35, numberY = f.B ? 2.80 : 2.35;
  box(M.accent, numberX, numberY, f.front + .022, .48, .19, .044);
  label(M.labels, [f.B ? 128 : 0, f.transfer ? 32 : 0, 128, 32], numberX, numberY, f.front + .051, .43, .15);
}

function utilities(M, f) {
  // Exterior condenser on real L brackets, with fan, grille, conduit, and drain.
  const x = f.x + .22 * f.bw, y = f.B ? 2.12 : 1.92, z = f.back - .13;
  for (const s of [-1, 1]) {
    box(M.steel, x + s * .28, y - .265, f.back - .13, .045, .04, .28);
    box(M.steel, x + s * .28, y - .18, f.back - .025, .045, .20, .05);
  }
  roundedBox(M.trim, x, y, z, .80, .48, .24, .025, soft);
  cylinder(M.dark, x - .16, y, z - .133, .165, .025, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .16, y, z - .15, .057, .015, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .16, y + i * .05, z - .154, .27, .013, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .23, y - .14 + i * .07, z - .13, .18, .018, .012);
  box(M.pipe, x + .45, y - .32, f.back - .028, .035, .53, .055);
  box(M.pipe, f.x, f.eave - .07, f.back - .055, f.bw, .06, .07);
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, f.eave / 2, f.back - .065, .032, f.eave, { seg: 8, res: 10 });
    for (const yy of [.4, 1.4, f.eave - .18]) box(M.steel, px, yy, f.back - .025, .085, .03, .06);
    box(M.pipe, px, .045, f.back - .08, .064, .09, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .35 - i * .37, bz = f.back - .14;
    roundedBox(i ? M.canopy : M.accent, bx, .24, bz, .29, .48, .23, .02, soft);
    box(M.dark, bx, .50, bz, .31, .04, .25);
    label(M.labels, [i * 128, 192, 128, 32], bx, .32, bz - .123, .24, .10, '-z');
  }
  // A modest luggage cart rack against the rear wall adds airport-specific life.
  const rx = f.x + .5, rz = f.back - .25;
  for (const xx of [rx - .55, rx, rx + .55]) {
    for (const s of [-1, 1]) cylinder(M.steel, xx + s * .16, .36, rz, .022, .72, { seg: 6, res: 10 });
    cylinder(M.steel, xx, .72, rz, .022, .32, { axis: 'x', seg: 6, res: 10 });
  }
  if (f.transfer) plant(M, f.left - .27, f.back + .30);
}

export default async function make(row) {
  const f = form(row), textures = await bundleTextures(), materials = [];
  const add = (name, color, extra = {}) => { materials.push({ name, color, ...extra }); return materials.length - 1; };
  const accent = [[.075, .29, .23, 1], [.075, .15, .32, 1], [.37, .14, .065, 1], [.065, .24, .30, 1]][f.index];
  const M = {
    wall: add('Clear original cream render', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]),
    trim: add('Pale cream original 65 mm frames', [.9473, .8714, .7084, 1]),
    stone: add('Warm foundation and access steps', [.67, .61, .49, 1]),
    floor: add('Warm indoor floor', rgba(P.cream)),
    roof: add('Original uninterrupted dark slate roof', [.1221, .1779, .2016, 1]),
    canopy: add('Original solid olive canopy', f.B ? [.30, .385, .19, 1] : [.2831, .3663, .1812, 1]),
    glass: add('Original clean flat jade glazing', [.3467, .624, .5583, 1]),
    door: add('Saturated dark green door leaves', [.085, .23, .18, 1]),
    accent: add('Variant wayfinding colour', accent),
    post: add('Original warm timber posts', [.6172, .402, .1651, 1]),
    gold: add('Warm brass fixings', [.6584, .4397, .147, 1]),
    steel: add('Matte dark frame and hardware', [.23, .29, .30, 1]),
    pipe: add('Warm pale rainwater goods', [.59, .60, .51, 1]),
    dark: add('Display bezels and rubber', [.055, .10, .12, 1]),
    lamp: add('Warm entrance and canopy lights', [1, .89, .58, 1]),
    pot: add('Terracotta planters', [.55, .25, .13, 1]),
    leaf: add('Deep green foliage', [.16, .36, .13, 1]),
    leafLight: add('Fresh green foliage', [.33, .50, .20, 1]),
    clay: add('Warm luggage colour', rgba(P.clay)), sky: add('Office monitor', rgba(P.sky)),
    names: add('Shared Korean building names', [1, 1, 1, 1], { texture: 0 }),
    labels: add('Shared notices and number plates', [1, 1, 1, 1], { texture: 1 }),
    boards: add('Shared flight and transfer displays', [1, 1, 1, 1], { texture: 2 }),
    wood: add('Shared oak seating and counters', [1, 1, 1, 1], { texture: 3 }),
  };
  walls(M, f); windows(M, f); door(M, f); door(M, f, true);
  roof(M, f, row.h); canopies(M, f); passengerDetails(M, f); utilities(M, f);
  // The catalog's entrance is an approach target, 150 mm outside the source bounds.
  if (Math.abs(row.entrance.z - f.edge - .15) > .00001 || Math.abs(row.entrance.x - f.x) > .00001 || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected airport entrance alignment');
  return { materials, textures, bake: { strength: .15 } };
}
