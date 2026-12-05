import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, labels } from './_bundle-bld370-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 10 };

// The reviewed bld202 plan method, measured against all four source GLBs.
export function form(row) {
  const B = row.short.includes('-b-'), funicular = row.short.includes('-05-');
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  return { B, funicular, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2,
    wallTop: B ? 3.13 : 2.78, ridge: B ? 4.10 : 3.23,
    roofW: bw + .5, roofD: bd + .5, ww: .115 * bw + .13,
    windows: [-2, -1, 1, 2].map(i => cx + i * .185 * bw) };
}

function face(material, vertices, normals) {
  const [a, b, c] = vertices, u = b.map((v, k) => v - a[k]), v = c.map((p, k) => p - a[k]);
  const raw = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], length = Math.hypot(...raw) || 1;
  const n = raw.map(p => p / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: normals ? normals.flat() : vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function hip(m, cx, cz, w, d, eave, ridge, ridgeFraction = .5) {
  const x = w / 2, z = d / 2, rx = w * ridgeFraction / 2;
  const fl = [cx - x, eave, cz + z], fr = [cx + x, eave, cz + z], bl = [cx - x, eave, cz - z], br = [cx + x, eave, cz - z];
  const rl = [cx - rx, ridge, cz], rr = [cx + rx, ridge, cz];
  face(m.roof, [fl, fr, rr, rl]); face(m.roof, [br, bl, rl, rr]);
  face(m.roof, [bl, fl, rl]); face(m.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(m.roof, cx, eave, cz + s * z, w, .12, .10);
    box(m.roof, cx + s * x, eave, cz, .10, .12, d);
  }
  if (rx > .01) box(m.roof, cx, ridge - .018, cz, rx * 2, .036, .065);
}

function gable(m, f) {
  const xl = f.cx - f.roofW / 2, xr = f.cx + f.roofW / 2, b = f.cz - f.roofD / 2, fr = f.cz + f.roofD / 2;
  const e = 3.13, r = 4.03;
  face(m.roof, [[xl, e, fr], [xr, e, fr], [xr, r, f.cz], [xl, r, f.cz]]);
  face(m.roof, [[xr, e, b], [xl, e, b], [xl, r, f.cz], [xr, r, f.cz]]);
  // These originals have closed slate gable ends, including the original deep eave edge.
  face(m.roof, [[xl, 3.03, b], [xl, 3.03, fr], [xl, e, fr], [xl, r, f.cz], [xl, e, b]]);
  face(m.roof, [[xr, 3.03, fr], [xr, 3.03, b], [xr, e, b], [xr, r, f.cz], [xr, e, fr]]);
  for (const s of [-1, 1]) box(m.roof, f.cx, 3.08, f.cz + s * f.roofD / 2, f.roofW, .12, .09);
  box(m.roof, f.cx, 4.065, f.cz, f.roofW, .07, .10);
}

function stamp(material, key, x, y, z, w, h, facing = '+z', main = false) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = labels[key], tw = main ? 512 : 256;
  p.uvs = [u / tw, (v + rh) / 256, (u + rw) / tw, (v + rh) / 256,
    (u + rw) / tw, v / 256, u / tw, v / 256];
  return p;
}

function localParts(x, y, z, facing, draw) {
  const start = allParts().length;
  draw();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function pane(m, x, y, z, w, h, facing = '+z', kind = 0) {
  localParts(x, y, z, facing, () => {
    // Original 65 mm borders, 35 mm mullions, and flat opaque jade glass.
    box(m.glass, 0, 0, .062, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - .0325), 0, .045, .065, h, .075);
      box(m.trim, 0, s * (h / 2 - .0325), .045, w - .13, .065, .075);
      box(m.curtain, s * (w / 2 - .115), .02, .048, .07, h - .17, .018);
    }
    box(m.trim, 0, 0, .105, .035, h - .13, .024);
    box(m.trim, 0, -.0475, .105, w - .13, .035, .024);
    box(m.trim, 0, -h / 2 - .005, .095, w + .09, .07, .19);
    box(m.wood, 0, -.32, .080, w - .22, .035, .045);
    for (let i = 0; i < 3; i++) {
      const px = (i - 1) * (w - .28) * .28;
      box(i % 2 ? m.ticket : m.gold, px, -.20 + (i % 2) * .025, .084, .09, .20 + (i % 2) * .05, .018);
      box(m.trim, px, -.18, .099, .055, .06, .008);
    }
    if (kind) box(m.curtain, w * .18, .32, .082, w * .22, .22, .02);
  });
}

function wall(m, x0, x1, z, top, holes, back = false) {
  const t = .20, c = z + (back ? 1 : -1) * t / 2, base = .18;
  let edge = x0;
  for (const q of [...holes].sort((a, b) => a.x - b.x)) {
    const l = q.x - q.w / 2, r = q.x + q.w / 2;
    if (l > edge) box(m.wall, (edge + l) / 2, (top + base) / 2, c, l - edge, top - base, t);
    if (q.bottom > base) box(m.wall, q.x, (base + q.bottom) / 2, c, q.w, q.bottom - base, t);
    if (q.top < top) box(m.wall, q.x, (q.top + top) / 2, c, q.w, top - q.top, t);
    edge = r;
  }
  if (edge < x1) box(m.wall, (edge + x1) / 2, (top + base) / 2, c, x1 - edge, top - base, t);
}

function shell(m, f) {
  box(m.stone, f.cx, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(m.floor, f.cx, .18, f.cz, f.bw - .18, .04, f.bd - .18);
  const holes = f.windows.map(x => ({ x, w: f.ww, bottom: .73, top: 2.21 }));
  holes.push({ x: f.cx, w: 1.11, bottom: .18, top: 2.25 });
  wall(m, f.left, f.right, f.front, f.wallTop, holes);
  const rearDoor = f.cx - f.bw * .28;
  wall(m, f.left, f.right, f.back, f.wallTop, [{ x: rearDoor, w: .88, bottom: .18, top: 2.14 }], true);
  for (const side of [-1, 1]) box(m.wall, f.cx + side * (f.bw / 2 - .10), (f.wallTop + .18) / 2, f.cz, .20, f.wallTop - .18, f.bd);
  for (const x of f.windows) pane(m, x, 1.47, f.front, f.ww, 1.48, '+z', f.B);
  for (const side of [-1, 1]) pane(m, f.cx + side * f.bw / 2, 1.58, f.cz + .15, 1.3, 1.25, side > 0 ? '+x' : '-x');
  // A quiet cream belt and narrow corner quoins leave the main wall planes flat.
  for (const side of [-1, 1]) {
    box(m.trim, f.cx + side * (f.bw / 2 - .035), 1.43, f.back + .025, .09, 2.5, .075);
    box(m.trim, f.cx + side * (f.bw / 2 - .035), 1.43, f.front + .012, .09, 2.5, .065);
  }
  box(m.trim, f.cx, .32, f.back - .022, f.bw, .09, .065);
}

function canopy(m, row, f) {
  const fe = row.d / 2, fx = f.cx;
  box(m.canopy, fx, 2.445, fe - 1, row.w - (f.B ? .15 : 0), .13, 2);
  box(m.canopyEdge, fx, 2.395, fe - .035, row.w - (f.B ? .15 : 0), .07, .07);
  for (const x of [fx - (row.w - (f.B ? .15 : 0)) / 2 + .1, row.w / 2 - .1]) {
    box(m.post, x, 1.19, fe - .10, .10, 2.38, .10);
    box(m.brass, x, .065, fe - .10, .12, .13, .12);
    box(m.post, x, 2.30, fe - .26, .10, .10, .38);
  }
  if (f.B) {
    const x = -row.w / 2 + .55, z = (f.back + f.front) / 2;
    box(m.canopy, x, 2.445, z, 1.1, .13, f.bd + 1);
    box(m.canopyEdge, -row.w / 2 + .035, 2.395, z, .07, .07, f.bd + 1);
    for (const zz of [f.front + .4, f.back - .4]) {
      box(m.post, -row.w / 2 + .10, 1.19, zz, .10, 2.38, .10);
      box(m.brass, -row.w / 2 + .10, .065, zz, .12, .13, .12);
    }
  }
  const name = f.funicular ? (f.B ? 'funicularB' : 'funicularA') : (f.B ? 'mountainB' : 'mountainA');
  const sw = f.funicular ? 2.50 : 3.12, sz = f.front + .38;
  box(m.signBack, f.cx, 2.73, sz, sw, .44, .09);
  stamp(m.main, name, f.cx, 2.73, sz + .05, sw - .07, .39, '+z', true);
  for (const s of [-1, 1]) box(m.signBack, f.cx + s * sw * .38, 2.56, sz - .015, .045, .20, .06);
  for (const s of [-1, 1]) {
    const x = f.cx + s * f.bw * .24, z = fe - .65;
    box(m.dark, x, 2.345, z, .43, .07, .14);
    box(m.lamp, x, 2.307, z, .36, .012, .10);
  }
  stamp(m.small, 'tickets', f.windows[1], 2.30, f.front + .008, .55, .15);
}

function entrance(m, row, f) {
  const x = row.entrance.x, edge = row.d / 2, dz = edge - .05, back = f.front;
  // Catalog interaction markers are 150 mm beyond the exact model bounds.
  // This narrow glazed vestibule ends directly behind each marker, under the original canopy.
  for (const s of [-1, 1]) {
    const sx = x + s * .52;
    for (const yy of [.205, .73, 2.205]) box(m.trim, sx, yy, (back + dz) / 2, .065, .065, dz - back);
    box(m.door, sx + s * .038, 1.33, (back + dz) / 2, .024, 1.5, dz - back - .12); // dark returned jambs, not a glass vestibule
    box(m.door, sx + s * .055, .45, (back + dz) / 2, .028, .53, dz - back - .12);
    box(m.trim, sx, 1.19, dz - .015, .065, 2.10, .075);
    box(m.trim, sx, 1.19, back + .035, .065, 2.10, .075);
  }
  for (const z of [back + .035, dz - .015]) box(m.trim, x, 2.205, z, 1.11, .07, .075);
  box(m.door, x, 1.15, dz - .03, .93, 1.98, .06);
  for (const s of [-1, 1]) {
    box(m.glass, x + s * .235, 1.51, dz + .009, .37, .93, .018);
    box(m.brass, x + s * .11, 1.02, dz + .024, .024, .31, .025);
  }
  box(m.trim, x, 1.45, dz + .022, .033, 1.34, .024);
  box(m.brass, x, .30, dz + .008, .80, .11, .012);
  box(m.stone, x, .04, edge - .18, 1.21, .08, .36);
  box(m.floor, x, .11, edge - .20, 1.09, .06, .27);
  box(m.dark, x, .145, edge - .19, .73, .01, .18);
  stamp(m.small, 'open', x, .69, dz + .033, .39, .12);
  box(m.dark, x + .64, 2.08, f.front + .08, .15, .23, .16);
  box(m.lamp, x + .64, 2.08, f.front + .169, .10, .14, .025);
  stamp(m.small, f.funicular ? 'numberB' : 'numberA', f.right - .30, 2.66, f.front + .008, .40, .15);
}

function clockTower(m, row, f) {
  const x = f.cx - f.bw * .30, z = -.575, w = 1.15;
  box(m.upper, x, 4.40, z, w, 1.70, w);
  box(m.trim, x, 3.84, z, 1.30, .16, 1.30);
  box(m.trim, x, 5.19, z, 1.25, .12, 1.25);
  for (const s of [-1, 1]) box(m.trim, x + s * .53, 4.60, z + .585, .065, 1.08, .06);
  hip(m, x, z, 1.55, 1.55, 5.25, row.h, .23);
  cylinder(m.signBack, x, 4.60, z + .607, .397, .045, { axis: 'z', seg: 20, res: 8 });
  cylinder(m.clock, x, 4.60, z + .635, .35, .02, { axis: 'z', seg: 20, res: 8 });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, mark = box(m.dark, 0, 0, 0, .015, i % 3 ? .035 : .060, .008);
    transform(mark, { rotZ: -i * 30, move: [x + Math.sin(a) * .294, 4.60 + Math.cos(a) * .294, z + .657] });
  }
  box(m.dark, x, 4.69, z + .651, .026, .24, .015);
  box(m.dark, x + .095, 4.60, z + .652, .215, .027, .014);
  cylinder(m.brass, x, 4.60, z + .667, .034, .018, { axis: 'z', seg: 8, res: 8 });
  for (let i = 0; i < 4; i++) box(m.roof, x + .584, 4.33 + i * .13, z, .02, .035, .5);
}

function barrelRoom(m, row, f) {
  const rw = f.bw * .60, rd = f.bd * .85, rx = rw / 2;
  // The original full-size 0.9 m machinery room rests on a discreet collar, rather than floating above the roof.
  box(m.upper, f.cx, 3.125, f.cz, f.bw * .5 - .28, .81, f.bd * .8 - .28);
  box(m.upper, f.cx, 3.95, f.cz, f.bw * .5, .90, f.bd * .8);
  box(m.trim, f.cx, 3.52, f.cz, f.bw * .5 + .04, .075, f.bd * .8 + .04);
  const n = 16, eave = 4.4, rise = row.h - eave;
  const curve = Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI - i / n * Math.PI;
    return [f.cx + rx * Math.cos(a), eave + rise * Math.sin(a)];
  });
  for (let i = 0; i < n; i++) {
    const [x0, y0] = curve[i], [x1, y1] = curve[i + 1];
    const normal = j => { const a = Math.PI - j / n * Math.PI, v = [Math.cos(a) / rx, Math.sin(a) / rise, 0], l = Math.hypot(...v); return v.map(p => p / l); };
    face(m.roof, [[x0, y0, f.cz + rd / 2], [x1, y1, f.cz + rd / 2], [x1, y1, f.cz - rd / 2], [x0, y0, f.cz - rd / 2]], [normal(i), normal(i + 1), normal(i + 1), normal(i)]);
  }
  const profile = curve.map(([x, y]) => [x, y]);
  face(m.upper, [...profile].reverse().map(([x, y]) => [x, y, f.cz + rd / 2]));
  face(m.upper, profile.map(([x, y]) => [x, y, f.cz - rd / 2]));
  for (const side of [-1, 1]) box(m.roof, f.cx + side * rx, 4.385, f.cz, .07, .06, rd);
  const front = f.cz + f.bd * .4;
  box(m.signBack, f.cx, 4.11, front + .025, .86, .25, .05);
  stamp(m.small, 'platform', f.cx, 4.11, front + .056, .78, .19);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw * .25 + .011);
    box(m.dark, x, 3.97, f.cz + .12, .02, .34, .65);
    for (let i = 0; i < 4; i++) box(m.trim, x + s * .016, 3.85 + i * .08, f.cz + .12, .018, .025, .58);
  }
  // The visible paired guide rails lie on the original roof slopes, entering the machinery room.
  const bar = (x, a, b) => {
    const dy = b[0] - a[0], dz = b[1] - a[1];
    const p = box(m.roof, 0, 0, 0, .07, .06, Math.hypot(dy, dz));
    transform(p, { rotX: -Math.atan2(dy, dz) * 180 / Math.PI, move: [x, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
  };
  for (const s of [-1, 1]) {
    const x = f.cx + s * .35;
    const roofY = z => (f.B ? 3.13 : 2.78) + ((f.B ? 4.03 : 3.23) - (f.B ? 3.13 : 2.78)) * (1 - Math.abs(z - f.cz) / (f.roofD / 2));
    const back = f.cz - f.roofD / 2, front = f.cz + f.roofD / 2;
    const rb = f.cz - f.bd * .4, rf = f.cz + f.bd * .4;
    bar(x, [roofY(back) + .047, back], [roofY(rb) + .047, rb]);
    bar(x, [roofY(rf) + .047, rf], [roofY(front) + .047, front]);
    for (const z of [(back + rb) / 2, (front + rf) / 2]) box(m.brass, x, roofY(z) + .015, z, .16, .035, .10);
  }
}

function roofVent(m, f) {
  box(m.upper, f.cx, 3.25, f.cz - .4, .68, .50, .42);
  box(m.upper, f.cx, 3.7275, f.cz - .4, .9, .455, .585);
  box(m.trim, f.cx, 3.975, f.cz - .4, .94, .05, .625);
  for (let i = 0; i < 4; i++) box(m.roof, f.cx, 3.60 + i * .1067, f.cz - .0925, .72, .04, .03);
}

function bench(m, x, z, width) {
  for (const s of [-1, 1]) {
    box(m.dark, x + s * width * .36, .2, z, .055, .40, .32);
    box(m.dark, x + s * width * .36, .55, z - .135, .045, .44, .045);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, .42, z - .115 + i * .11, width, .06, .09);
  for (let i = 0; i < 2; i++) box(m.wood, x, .61 + i * .12, z - .135, width, .08, .04);
}

function plant(m, x, z) {
  cylinder(m.pot, x, .17, z, .18, .34, { seg: 8, res: 8 });
  cylinder(m.gold, x, .335, z, .19, .04, { seg: 8, res: 8 });
  cylinder(m.soil, x, .359, z, .155, .012, { seg: 8, res: 8 });
  box(m.post, x, .48, z, .025, .26, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    roundedBox(i % 2 ? m.leaf : m.leafLight, x + Math.cos(a) * .09, .55 + i % 2 * .11, z + Math.sin(a) * .07, .21, .23, .16, .045, soft);
  }
}

function street(m, row, f) {
  const front = row.d / 2;
  bench(m, f.cx - f.bw * .29, front - .73, f.funicular ? .98 : 1.38);
  if (!f.funicular) bench(m, f.cx + f.bw * .29, front - .73, 1.18);
  plant(m, -row.w / 2 + .48, front - .56);
  plant(m, row.w / 2 - .48, front - .56);
  const bx = f.cx + f.bw * .32, bz = front - 1.35;
  roundedBox(m.ticket, bx, .29, bz, .34, .58, .31, .025, soft);
  box(m.dark, bx, .595, bz, .36, .045, .33);
  box(m.dark, bx, .46, bz + .165, .21, .055, .02);
  stamp(m.small, 'recycling', bx, .29, bz + .163, .28, .085);
  // Timetable casing mounts directly to the wall, away from the window apertures.
  const tx = f.right + .045;
  box(m.signBack, tx, 1.72, f.cz - 1.2, .09, .84, .65);
  stamp(m.small, 'timetable', tx + .051, 1.72, f.cz - 1.2, .59, .76, '+x');
}

function utilities(m, f) {
  for (const x of [f.left + .12, f.right - .12]) {
    const z = f.back - .063;
    cylinder(m.pipe, x, (f.wallTop + .1) / 2, z, .035, f.wallTop - .1, { seg: 8, res: 8 });
    for (const y of [.4, 1.45, f.wallTop - .18]) box(m.dark, x, y, f.back - .026, .09, .035, .075);
    box(m.pipe, x, .11, f.back - .10, .065, .07, .15);
    box(m.pipe, x, f.wallTop - .025, f.back - .15, .06, .06, .24);
  }
  box(m.pipe, f.cx, f.wallTop - .015, f.cz - f.roofD / 2 + .035, f.roofW - .10, .075, .075);
  const x = f.cx + f.bw * .26, y = 1.97, z = f.back - .115;
  for (const s of [-1, 1]) box(m.dark, x + s * .28, y - .26, z + .05, .045, .045, .27);
  roundedBox(m.steel, x, y, z, .77, .48, .23, .025, soft);
  cylinder(m.dark, x - .15, y, z - .128, .158, .025, { axis: 'z', seg: 12, res: 8 });
  cylinder(m.steel, x - .15, y, z - .147, .045, .018, { axis: 'z', seg: 8, res: 8 });
  for (let i = 0; i < 5; i++) box(m.dark, x + .24, y - .14 + i * .07, z - .127, .17, .019, .02);
  box(m.pipe, x + .42, y - .15, f.back - .04, .035, .3, .08);
  const dx = f.cx - f.bw * .28, dz = f.back - .045;
  box(m.door, dx, 1.13, dz, .75, 1.90, .075);
  for (const s of [-1, 1]) box(m.trim, dx + s * .415, 1.14, dz + .006, .065, 1.92, .09);
  box(m.trim, dx, 2.125, dz + .006, .895, .065, .09);
  box(m.brass, dx - .25, 1.12, dz - .053, .025, .19, .035);
  box(m.stone, dx, .075, f.back - .15, .97, .15, .30);
  box(m.floor, dx, .165, f.back - .12, .88, .03, .24);
  stamp(m.small, 'service', dx, 2.31, f.back - .008, .65, .20, '-z');
}

export async function makeStation(row) {
  const f = form(row), materials = [], m = {};
  const add = (key, name, color, texture) => m[key] = materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }) - 1;
  add('wall', 'Flat pale cream masonry', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('upper', 'Clear cream landmark plaster', [.96, .885, .72, 1]);
  add('trim', 'Original cream window borders', [.9473, .8714, .7084, 1]);
  add('floor', 'Warm threshold stone', rgb(P.sand));
  add('stone', 'Narrow original foundation', [.5776, .5210, .4125, 1]);
  add('roof', 'Original smooth dark slate', [.1221, .1779, .2016, 1]);
  add('canopy', 'Solid original olive canopy', f.B ? [.264, .367, .167, 1] : [.2831, .3863, .1812, 1]);
  add('canopyEdge', 'Olive canopy edge', [.235, .315, .145, 1]);
  add('post', 'Original slender warm timber', [.6172, .402, .1651, 1]);
  add('glass', 'Clean original opaque jade panes', [.3467, .624, .5583, 1]);
  add('door', 'Entrance dark enamel', f.B ? [.09, .19, .25, 1] : [.1384, .2623, .227, 1]);
  add('curtain', 'Cream interior curtains', rgb(f.B ? P.peach : P.butter));
  add('brass', 'Brass handles and fittings', rgb(P.brass, .76));
  add('gold', 'Warm painted detail', rgb(P.butter, .83));
  add('dark', 'Dark painted service metal', rgb(P.charcoal, .56));
  add('steel', 'Muted equipment casing', rgb(P.steel, .64));
  add('pipe', 'Drainpipe enamel', rgb(P.teal, .66));
  add('lamp', 'Warm door light', rgb(P.butter));
  add('pot', 'Terracotta flowerpots', rgb(P.clay, .82));
  add('soil', 'Potting earth', rgb(P.charcoal, .4));
  add('leaf', 'Neighbourhood foliage', rgb(P.sage, .55));
  add('leafLight', 'Fresh foliage', rgb(P.mint, .58));
  add('ticket', 'Station recycling and ticket enamel', rgb(f.funicular ? (f.B ? P.teal : P.clay) : (f.B ? P.navy : P.teal), .70));
  add('clock', 'Ivory clock dial', rgb(P.ivory));
  add('signBack', 'Station name casing', f.B ? [.09, .20, .25, 1] : f.funicular ? [.32, .14, .08, 1] : [.12, .25, .18, 1]);
  add('wood', 'Oiled oak bench slats', [1, 1, 1, 1], 2);
  add('main', 'Shared Korean station names', [1, 1, 1, 1], 0);
  add('small', 'Shared station service atlas', [1, 1, 1, 1], 1);

  shell(m, f);
  if (f.B) gable(m, f); else hip(m, f.cx, f.cz, f.roofW, f.roofD, 2.78, 3.23);
  canopy(m, row, f);
  entrance(m, row, f);
  if (f.funicular) barrelRoom(m, row, f);
  else if (f.B) clockTower(m, row, f);
  else roofVent(m, f);
  utilities(m, f);
  street(m, row, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
