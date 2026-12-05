import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld247-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };

function face(material, vertices) {
  const [a, b, c] = vertices, u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], -p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(material, x, y, z, w, h, rect, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function pipe(mat, x, y, z, r, length, axis = 'y', seg = 8) {
  return cylinder(mat, x, y, z, r, length, { axis, seg, res: 10 });
}

function ring(mat, x, y, z, outer, inner, length, axis = 'y', seg = 16) {
  const start = allParts().length;
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    const p = (r, h, t) => [r * Math.cos(t), h, r * Math.sin(t)];
    const lo = -length / 2, hi = length / 2;
    face(mat, [p(outer, lo, a), p(outer, hi, a), p(outer, hi, b), p(outer, lo, b)]);
    face(mat, [p(inner, lo, b), p(inner, hi, b), p(inner, hi, a), p(inner, lo, a)]);
    face(mat, [p(inner, hi, a), p(inner, hi, b), p(outer, hi, b), p(outer, hi, a)]);
    face(mat, [p(inner, lo, b), p(inner, lo, a), p(outer, lo, a), p(outer, lo, b)]);
  }
  for (const p of allParts().slice(start)) transform(p, { rotX: axis === 'z' ? 90 : 0, rotZ: axis === 'x' ? -90 : 0, move: [x, y, z] });
}

function cone(mat, x, bottom, z, radius, height, seg = 16) {
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    face(mat, [[x + radius * Math.cos(a), bottom, z + radius * Math.sin(a)], [x, bottom + height, z], [x + radius * Math.cos(b), bottom, z + radius * Math.sin(b)]]);
  }
}

function gauge(M, x, y, wallZ, radius = .12) {
  box(M.roof, x, y, wallZ + .022, radius * 2.18, radius * 2.18, .044);
  pipe(M.roof, x, y, wallZ + .055, radius, .022, 'z', 12);
  pipe(M.trim, x, y, wallZ + .07, radius * .81, .008, 'z', 12);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (.15 + i * .175), px = x + Math.cos(a) * radius * .62, py = y + Math.sin(a) * radius * .62;
    box(M.dark, px, py, wallZ + .077, .013, .023, .006);
  }
  const needle = box(M.brass, x + .014, y + .018, wallZ + .083, .013, radius * 1.05, .008);
  transform(needle, { rotZ: -36, about: [x, y, wallZ + .083] });
}

function handwheel(M, x, y, z, color = M.brass) {
  pipe(M.steel, x, y -.075, z, .022, .15);
  ring(color, x, y, z, .14, .111, .026, 'y', 8);
  for (let i = 0; i < 2; i++) {
    const p = box(color, x, y, z, .24, .022, .025);
    transform(p, { rotY: i * 90, about: [x, y, z] });
  }
}

function plant(M, x, z, y = .13, s = 1) {
  pipe(M.clay, x, y + .11 * s, z, .13 * s, .22 * s);
  pipe(M.trim, x, y + .225 * s, z, .14 * s, .035 * s);
  box(M.dark, x, y + .249 * s, z, .17 * s, .016, .17 * s);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, px = x + Math.cos(a) * .065 * s, pz = z + Math.sin(a) * .065 * s;
    const p = box(i % 2 ? M.leaf : M.leafLight, px, y + (.38 + i % 2 * .07) * s, pz, .12 * s, .25 * s, .055 * s);
    transform(p, { rotZ: Math.cos(a) * -25, rotX: Math.sin(a) * 25, about: [px, y + .31 * s, pz] });
  }
}

function bench(M, x, z, y = .128) {
  for (const s of [-1, 1]) {
    box(M.roof, x + s * .4, y + .18, z, .065, .36, .32);
    box(M.roof, x + s * .4, y + .5, z - .13, .045, .44, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, y + .39, z - .115 + i * .115, 1.05, .055, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, y + .57 + i * .11, z - .135, 1.05, .08, .035);
}

// The four unscaled originals share this 6.4 x 4.4 three-wall diorama shell.
// Offsets are measured from their own catalog entrances, not a centred generic door.
function form(row, kind) {
  const cx = row.entrance.x + 2.176, cz = kind === 151 ? -.6308 : -.145;
  return { cx, cz, left: cx - 3.2, right: cx + 3.2, back: cz - 2.2, front: cz + 2.2,
    tankX: cx - 2.3808, workX: cx + 2.1824 };
}

function materials() {
  const materials = [], M = {}, add = (name, color, extra = {}) => M[name] = materials.push({ name: `marine-${name}`, color, ...extra }) - 1;
  // The source uses linear vertex colours; keep those hues in the kit's linear factors.
  add('wall', [.89, .786, .581, 1]); add('inside', [.935, .848, .661, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1441, .2874, .3419, 1]); add('seam', [.119, .247, .293, 1]);
  add('mint', [.3467, .624, .5583, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('water', [.1912, .5333, .5029, 1]); add('door', [.1384, .2623, .227, 1]);
  add('brass', [.6172, .402, .1651, 1]); add('carton', [.6172, .402, .1651, 1]);
  add('steel', rgb(P.steel, .47)); add('dark', rgb(P.charcoal, .39));
  add('clay', rgb(P.clay, .76)); add('leaf', rgb(P.sage, .44)); add('leafLight', rgb(P.mint, .58));
  add('lamp', rgb(P.butter)); add('butter', rgb(P.butter, .83)); add('paper', rgb(P.ivory));
  add('floor', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

function shell(M, f, kind) {
  const { cx: x, cz: z, back, left, right } = f;
  box(M.plinth, x, .06, z, 6.4, .12, 4.4);
  box(M.floor, x, .124, z, 6.03, .008, 4.03, { uv: 2 });
  box(M.wall, x, 1.52, back + .09, 6.4, 2.8, .18);
  for (const xx of [left + .09, right - .09]) box(M.wall, xx, 1.52, z, .18, 2.8, 4.4);
  // A lighter inner finish, without adding a front or an extra side wall.
  box(M.inside, x, 1.52, back + .184, 6.03, 2.79, .008);
  for (const xx of [left + .184, right - .184]) box(M.inside, xx, 1.52, z, .008, 2.79, 4.03);
  for (const xx of [left + .09, right - .09]) box(M.trim, xx, 2.904, z, .18, .032, 4.4);

  if (kind === 149) {
    // Two sawtooth slopes across X, only over the original narrow rear strip.
    for (let i = 0; i < 2; i++) {
      const a = left + i * 3.2, b = a + 3.2, zb = back, zf = back + 2.112;
      face(M.roof, [[a, 2.9, zf], [b, 3.65, zf], [b, 3.65, zb], [a, 2.9, zb]]);
      face(M.seam, [[a, 2.86, zb], [b, 3.61, zb], [b, 3.61, zf], [a, 2.86, zf]]);
      for (const zz of [zb, zf]) face(M.roof, [[a, 2.86, zz], [b, 3.61, zz], [b, 3.65, zz], [a, 2.9, zz]]);
      box(M.mint, b, 3.275, back + 1.056, .06, .75, 2.112);
    }
  } else {
    box(M.roof, x, 2.99, back + 1.056, 6.58, .14, 2.112);
    for (let i = 0; i < 11; i++) box(M.seam, x - 3.2 + i * .64, 3.07, back + 1.056, .022, .02, 2.112);
  }
  for (const xx of [x - 1.6, x + 1.6]) {
    const underside = kind === 149 ? 3.235 : 2.92;
    box(M.steel, xx, (underside + 2.83) / 2, back + 1.25, .035, underside - 2.83, .035);
    box(M.roof, xx, 2.7975, back + 1.25, .64, .065, .17);
    box(M.lamp, xx, 2.756, back + 1.25, .55, .018, .12);
  }
  const sy = 2.6, sz = back + 2.16;
  for (const s of [-1, 1]) {
    const xx = x + s * 1.39;
    const top = kind === 149 ? 2.86 + ((xx - left) % 3.2) / 3.2 * .75 : 2.92;
    box(M.roof, xx, (top + 2.79) / 2, sz - .025, .04, top - 2.79, .06);
  }
  roundedBox(M.roof, x, sy, sz, 3.52, .45, .085, .02, { seg: 1, res: 10 });
  atlas(M.sign, x, sy, sz + .047, 3.43, .395, [0, (kind - 149) * 64, 512, 64], '+z', 512, 256);
}

function windows(M, f) {
  for (let i = 0; i < 3; i++) {
    const x = f.cx + (i - 1) * 1.472, z = f.back, y = 1.905;
    box(M.glass, x, y, z - .117, .7, .6, .036);
    for (const s of [-1, 1]) {
      box(M.trim, x + s * .3825, y, z - .07, .065, .73, .2);
      box(M.trim, x, y + s * .3325, z - .07, .7, .065, .2);
    }
    box(M.trim, x, y, z - .143, .035, .6, .024);
    box(M.trim, x, y - .0475, z - .143, .7, .035, .024);
    box(M.trim, x, 1.535, z - .13, .92, .07, .19);
    // Clean flat panes with a few room objects in the shallow window recess.
    box(M.wood, x, 1.666, z - .151, .58, .025, .014);
    for (let j = 0; j < 3; j++) box(j % 2 ? M.butter : M.roof, x - .23 + j * .065, 1.736, z - .148, .045, .115 + j * .014, .012);
    box(M.clay, x + .2, 1.715, z - .148, .105, .08, .015);
    box(M.leafLight, x + .2, 1.802, z - .15, .14, .1, .014);
  }
}

function entrance(M, f, row, kind) {
  const x = row.entrance.x;
  // The three z=2.645 interaction markers sit .075 beyond the catalog box.
  // Keep the door immediately behind that marker without expanding the footprint.
  const front = Math.min(row.entrance.z, row.d / 2 - .07), bottom = .07;
  for (const s of [-1, 1]) box(M.trim, x + s * .4625, .88, front - .015, .085, 1.62, .1);
  box(M.trim, x, 1.6475, front - .015, .84, .085, .1);
  box(M.door, x, bottom + .75, front - .016, .85, 1.5, .06);
  for (const dx of [-.255, 0, .255]) box(M.brass, x + dx, .82, front + .023, .018, 1.3, .012);
  box(M.glass, x, 1.275, front + .019, .42, .25, .014);
  box(M.brass, x + .28, .86, front + .044, .025, .2, .025);
  box(M.plinth, x, .0225, kind === 151 ? front - .23 : row.d / 2 - .275, 1.5, .045, .55);
  box(M.trim, x, .0575, front - .115, 1.05, .025, .28);
  box(M.dark, x, .074, front - .055, .64, .008, .12);
  const canopyFront = Math.min(front + .07, row.d / 2);
  box(M.roof, x, 1.75, canopyFront - .2625, 1.35, .1, .475);
  // A solid half-metre canopy, with the stripe colours occupying separate fascia segments.
  for (let i = 0; i < 9; i++) box(i % 2 ? M.trim : M.roof, x -.6 + i * .15, 1.75, canopyFront -.0125, .15, .1, .025);
  for (const s of [-1, 1]) box(M.brass, x + s * .45, 1.66, front - .09, .035, .08, .2);
  // The doorway remains a small fragment at the edge of the open diorama.
  atlas(M.labels, x, .525, front + .0155, .59, .135, [0, 34, 128, 30]);
  atlas(M.labels, x, 1.652, front + .039, .36, .083, [(kind - 149) * 64, 0, 64, 32]);
  box(M.roof, x - .57, 1.4, front - .012, .13, .19, .13);
  box(M.lamp, x - .57, 1.4, front + .061, .09, .125, .018);
  box(M.roof, x - .49, 1.4, front - .019, .045, .06, .05);
  // The back face has its own plate and a working leaf/handle, not a blank panel.
  box(M.brass, x - .28, .86, front - .057, .025, .2, .025);
  atlas(M.labels, x, .525, front - .048, .59, .135, [0, 34, 128, 30], '-z');
  return front;
}

function utilities(M, f, kind) {
  for (const x of [f.cx - 2.98, f.cx + 2.98]) {
    pipe(M.roof, x, 1.49, f.back - .054, .028, 2.74);
    for (const y of [.32, 1.5, 2.74]) box(M.brass, x, y, f.back - .028, .08, .035, .09);
    pipe(M.roof, x, .16, f.back - .075, .028, .1, 'z');
  }
  const ax = f.cx + 2.36, ay = 2.37, az = f.back + .315;
  for (const s of [-1, 1]) box(M.roof, ax + s * .235, ay - .2375, f.back + .25, .04, .045, .22);
  roundedBox(M.trim, ax, ay, az, .68, .43, .24, .025, { seg: 1, res: 10 });
  pipe(M.dark, ax - .12, ay, az + .127, .142, .012, 'z', 12);
  pipe(M.steel, ax - .12, ay, az + .14, .051, .013, 'z');
  for (let i = 0; i < 5; i++) box(M.steel, ax + .2, ay - .12 + i * .06, az + .127, .17, .018, .012);
  box(M.trim, ax + .29, ay - .36, az - .03, .045, .3, .045);
  // A low wall vent stays beneath the roof's original catalog height.
  box(M.roof, f.cx - .65, 2.48, f.back + .21, .48, .24, .06);
  for (let i = 0; i < 4; i++) box(M.steel, f.cx - .65, 2.405 + i * .05, f.back + .248, .39, .018, .016);
  for (let i = 0; i < 2; i++) {
    const x = f.cx + 2.42 + i * .34;
    box(i ? M.mint : M.roof, x, .23, f.back - .105, .27, .46, .18);
    box(M.dark, x, .475, f.back - .105, .3, .035, .2);
    atlas(M.labels, x, .285, f.back - .201, .21, .057, [128, 198, 128, 30], '-z');
  }
  const noticeX = f.cx + 2.33;
  box(M.roof, noticeX, 1.45, f.back -.045, .72, .43, .09);
  atlas(M.labels, noticeX, 1.55, f.back -.094, .65, .135, [128, 34, 128, 30], '-z');
  atlas(M.labels, noticeX, 1.35, f.back -.094, .65, .135, [128, 230, 128, 26], '-z');
  bench(M, f.cx + .3, f.back + .55);
  plant(M, f.cx + .82, f.front - .28, .128, .8);
  if (kind !== 151) plant(M, f.cx -.65, f.back + .68, .128, .72);
}

function tank(M, f) {
  const x = f.tankX, z = f.cz + .165;
  box(M.plinth, x, .1085, z, 2.914, .217, 2.294);
  box(M.water, x, .248, z, 2.635, .062, 2.015);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * 1.3175, .48825, z, .186, .5425, 2.015);
    box(M.trim, x, .48825, z + s * 1.0075, 2.635, .5425, .186);
  }
  // The original crossbar receives short feet, so it no longer floats over the tank.
  box(M.roof, x, .9145, z, 2.79, .124, .2635);
  for (const s of [-1, 1]) box(M.roof, x + s * 1.31, .806, z, .1, .0935, .18);
  for (let i = 0; i < 4; i++) {
    const fx = x - .85 + i * .52, fz = z + (i % 2 ? .48 : -.48);
    const fish = box(M.roof, fx, .292, fz, .27, .023, .075);
    transform(fish, { rotY: i % 2 ? 18 : -22, about: [fx, .292, fz] });
    face(M.roof, [[fx - .12, .292, fz], [fx - .23, .292, fz -.075], [fx -.23, .292, fz + .075]]);
  }
  pipe(M.steel, x + .94, .55, z -.81, .035, .5);
  pipe(M.steel, x + .86, .812, z -.81, .035, .16, 'x');
  box(M.brass, x + .94, .69, z -.81, .17, .025, .035);
  return { x, z };
}

function feed(M, f, row) {
  const x = f.tankX, z = f.cz + .165;
  pipe(M.plinth, x, .093, z, .8215, .186, 'y', 16);
  pipe(M.trim, x, 1.891, z, .6975, 3.41, 'y', 16);
  cone(M.roof, x, 3.596, z, .6975, row.h - 3.596);
  for (const y of [.6975, 1.705, 2.7125]) ring(M.roof, x, y, z, .7254, .6978, .062);
  for (const s of [-1, 1]) box(M.roof, x + s * .6975, .73625, z, .124, 1.1625, .124);
  box(M.trim, x, 2.2, z + .637, .8, .195, .14);
  atlas(M.labels, x, 2.2, z + .711, .77, .17, [0, 100, 128, 28]);
  const wx = f.workX, wz = f.cz + .506;
  box(M.trim, wx, .6355, wz, 3.41, .341, 1.86);
  for (const s of [-1, 1]) box(M.roof, wx + s * 1.395, .2325, wz, .2325, .465, 1.395);
  for (const s of [-1, 1]) {
    pipe(M.roof, wx, 1.705, wz + s * .8525, .05425, 2.79, 'x');
    for (const xx of [wx - 1.395, wx + 1.395]) pipe(M.roof, xx, 1.2555, wz + s * .8525, .05425, .899);
  }
  for (let i = 0; i < 3; i++) {
    const bx = wx - .92 + i * .5;
    roundedBox(M.butter, bx, 1.025, wz -.18, .42, .438, .55, .035, { seg: 1, res: 10 });
    box(M.brass, bx, 1.045, wz + .101, .055, .36, .012);
    atlas(M.labels, bx, 1.04, wz + .109, .32, .07, [0, 100, 128, 28]);
  }
  pipe(M.roof, x + 1.42, 1.18, z + .24, .065, 1.55, 'x');
  pipe(M.roof, x + 2.16, .995, z + .24, .065, .378);
  box(M.trim, wx + .9, 1.056, wz -.27, .42, .5, .25);
  atlas(M.labels, wx + .9, 1.13, wz -.137, .34, .17, [0, 130, 128, 66]);
  pipe(M.brass, wx + 1.02, .93, wz -.131, .028, .015, 'z');
  // A ladder on the silo's right side retains its silhouette and exact cone height.
  for (const s of [-1, 1]) {
    pipe(M.steel, x + .745, 1.7, z + s * .17, .022, 2.8);
    for (const yy of [.5, 1.75, 2.98]) box(M.roof, x + .695, yy, z + s * .17, .14, .03, .04);
  }
  for (let i = 0; i < 9; i++) pipe(M.steel, x + .745, .43 + i * .32, z, .018, .34, 'z');
  box(M.roof, x + .1, 2.65, z + .71, .08, .68, .05);
  box(M.mint, x + .1, 2.58, z + .74, .035, .48, .012);
  for (let i = 0; i < 5; i++) box(M.trim, x + .115, 2.4 + i * .11, z + .75, .025, .012, .008);
}

function fishCollection(M, f) {
  tank(M, f);
  const x = f.workX, z = f.cz + .506;
  box(M.plinth, x, .19375, z, 2.48, .3875, 2.015);
  for (const s of [-1, 1]) box(M.roof, x + s * 1.085, 1.27875, z -.5425, .1085, 2.5575, .93);
  for (let r = 0; r < 3; r++) {
    const sy = .28675 + r * .93;
    box(M.trim, x, sy, z -.5425, 2.17, .1085, .93);
    for (let c = 0; c < 3; c++) {
      const bx = x + (c - 1) * .6076, by = sy + .3255;
      box(M.wood, bx, sy + .062, z -.5425, .52, .0155, .64);
      box(M.carton, bx, by, z -.5425, .5425, .527, .651);
      box(M.trim, bx, by, z -.2105, .053, .51, .013);
      box(M.trim, bx, by + .27, z -.5425, .053, .013, .64);
      atlas(M.labels, bx -.08, by, z -.203, .25, .065, [128, 100, 128, 28]);
    }
  }
  box(M.roof, x, .50375, z + .93, 1.705, .2325, .62);
  box(M.steel, x, .632, z + .93, 1.61, .024, .54);
  box(M.roof, x + .55, .82, z + .73, .04, .35, .04);
  box(M.roof, x + .55, 1.015, z + .73, .43, .19, .065);
  atlas(M.labels, x + .55, 1.015, z + .768, .37, .125, [0, 198, 128, 30]);
  box(M.plinth, f.cx + 1.792, .15, f.front, 1.8, .3, .7);
  // An open fish crate stands on the original scale rather than concealing it.
  const cz = z + .93, cy = .644;
  box(M.mint, x -.08, cy + .025, cz, 1.03, .05, .43);
  for (const s of [-1, 1]) {
    box(M.mint, x -.08 + s * .495, cy + .16, cz, .04, .27, .43);
    box(M.mint, x -.08, cy + .16, cz + s * .195, .95, .27, .04);
  }
  for (let i = 0; i < 6; i++) box(M.roof, x -.49 + i * .16, cy + .16, cz + .219, .09, .1, .008);
  for (let i = 0; i < 3; i++) {
    const fx = x -.36 + i * .29, fz = cz + (i % 2 ? .04 : -.04), yy = cy + .105;
    face(M.steel, [[fx -.135, yy, fz], [fx, yy, fz + .07], [fx + .135, yy, fz], [fx, yy, fz -.07]]);
    face(M.roof, [[fx -.11, yy + .004, fz], [fx -.19, yy + .004, fz -.065], [fx -.19, yy + .004, fz + .065]]);
  }
  const hx = f.cx - 2.55, hy = 1.37, hz = f.back + .3;
  box(M.roof, hx, hy, f.back + .235, .32, .34, .1);
  pipe(M.roof, hx, hy, hz, .23, .06, 'z', 12);
  ring(M.mint, hx, hy, hz + .05, .205, .125, .055, 'z', 12);
  pipe(M.brass, hx, hy, hz + .085, .055, .045, 'z');
  pipe(M.mint, hx + .18, .94, hz + .06, .027, .75);
}

function oil(M, f) {
  const x = f.tankX, z = f.cz + .165;
  pipe(M.plinth, x, .093, z, 1.147, .186, 'y', 16);
  pipe(M.trim, x, 1.3485, z, 1.023, 2.325, 'y', 16);
  for (const y of [.6975, 1.705]) ring(M.roof, x, y, z, 1.0509, 1.0233, .062);
  pipe(M.roof, x, 2.56525, z, .94116, .1085, 'y', 16);
  const sx = f.cx - 1.0633, sz = f.cz + .63;
  pipe(M.plinth, sx, .093, sz, .589, .186, 'y', 16);
  pipe(M.trim, sx, .961, sz, .465, 1.55, 'y', 16);
  ring(M.roof, sx, .6975, sz, .4929, .4653, .062);
  pipe(M.roof, sx, 1.79025, sz, .4278, .1085, 'y', 16);
  box(M.butter, x, 1.25, z + .985, .76, .21, .1);
  atlas(M.labels, x, 1.25, z + 1.039, .73, .185, [0, 66, 128, 32]);
  box(M.butter, sx, 1.19, sz + .431, .52, .145, .09);
  atlas(M.labels, sx, 1.19, sz + .48, .49, .12, [0, 66, 128, 32]);
  // The three original L-shaped transfer pipes retain their radius and heights.
  const px = f.cx + 2.9574, pz = f.cz + .041;
  box(M.roof, f.cx + 2.1824, .93, f.cz + .506, .186, 1.86, .186);
  for (const yy of [.6975, 1.1625, 1.6275]) {
    pipe(M.trim, f.cx + 1.9499, yy, pz, .06975, 2.015, 'x', 12);
    pipe(M.trim, px, yy, f.cz + .7385, .06975, 1.395, 'z', 12);
    box(M.roof, f.cx + 2.6, yy -.095, f.cz + .506, .84, .05, .09);
    ring(M.brass, px, yy, f.cz + .59, .092, .07, .06, 'z', 8);
  }
  const bx = f.cx, bz = f.cz + 2.7566;
  box(M.roof, bx, .062, bz, 2.325, .124, 1.86);
  box(M.mint, bx - 1.1625, 1.054, bz, .124, 1.86, 1.86);
  box(M.wall, bx, 1.054, bz -.93, 2.325, 1.86, .124);
  box(M.trim, bx, 1.18575, bz, 1.395, .1395, 1.054);
  for (const s of [-1, 1]) box(M.roof, bx + s * .558, .62, bz, .1085, .992, .837);
  box(M.roof, bx, 1.61975, bz -.279, 1.1625, .6975, .124);
  box(M.glass, bx, 1.581, bz -.186, .93, .465, .03875);
  atlas(M.labels, bx, 1.581, bz -.164, .83, .385, [0, 130, 128, 66]);
  box(M.dark, bx + .05, 1.264, bz + .16, .58, .015, .2);
  box(M.paper, bx -.44, 1.269, bz + .12, .21, .02, .26);
  atlas(M.labels, bx -.44, 1.28, bz + .12, .18, .23, [130, 130, 126, 66], 'up');
  box(M.roof, bx + .85, .39, bz + .54, .065, .53, .065);
  box(M.wood, bx + .85, .67, bz + .54, .36, .07, .34);
  box(M.wood, bx + .85, .92, bz + .68, .36, .38, .045);
  box(M.roof, x + .5, 1.98, z + .9, .28, .28, .08);
  gauge(M, x + .5, 1.98, z + .94);
  handwheel(M, f.cx + 1.92, 1.84725, pz);
  handwheel(M, f.cx + 1.5, 1.38225, pz, M.mint);
  const kitX = f.cx + 1.72, kitZ = f.front -.35;
  box(M.butter, kitX, .353, kitZ, .45, .45, .4);
  box(M.roof, kitX, .595, kitZ, .49, .034, .43);
  atlas(M.labels, kitX, .4, kitZ + .204, .39, .1, [0, 66, 128, 32]);
}

function sewage(M, f) {
  tank(M, f);
  const x = f.workX, z = f.cz + .506;
  box(M.roof, x, .31, z, 2.17, .62, 1.705);
  box(M.trim, x -.6975, 1.4725, z, .465, 1.705, 1.24);
  box(M.wall, x + .465, 1.12375, z, 1.085, 1.0075, 1.0075);
  ring(M.roof, x + .465, 1.24, z + .5425, .341, .25575, .093, 'z', 20);
  pipe(M.dark, x + .465, 1.24, z + .51, .246, .027, 'z', 12);
  pipe(M.steel, x + .465, 1.24, z + .54, .11, .035, 'z');
  atlas(M.labels, x -.6975, 1.79, z + .629, .36, .21, [0, 130, 128, 66]);
  atlas(M.labels, x, .36, z + .857, .72, .18, [128, 66, 128, 32]);
  for (let i = 0; i < 5; i++) box(M.roof, x + .14 + i * .145, .91, z + .873, .075, .05, .014);
  pipe(M.roof, f.cx + .15, .86, z -.12, .065, 2.55, 'x');
  pipe(M.roof, f.cx - 1.125, .78, z -.12, .065, .16);
  pipe(M.roof, x -.73, .74, z -.12, .065, .24);
  box(M.brass, f.cx + .05, .94, z -.12, .26, .035, .045);
  gauge(M, x -.6975, 1.25, z + .62, .117);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    pipe(M.brass, x + .465 + Math.cos(a) * .293, 1.24 + Math.sin(a) * .293, z + .598, .026, .024, 'z');
  }
  box(M.steel, f.cx + .03, .1355, f.front -.35, 1.05, .015, .22);
  for (let i = 0; i < 8; i++) box(M.dark, f.cx -.4 + i * .12, .147, f.front -.35, .065, .008, .16);
}

function checkBounds(row) {
  const ps = allParts().filter(p => !p.decal), min = [0, 1, 2].map(k => Math.min(...ps.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...ps.map(p => p.box.max[k])));
  const want = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(max[k] - min[k] - want[k]) > .0001 || Math.abs(min[k] - (k === 1 ? 0 : -want[k] / 2)) > .0001) {
      throw Error(`marine bounds ${row.short}: ${JSON.stringify({ min, max, want })}`);
    }
  }
}

export async function makeMarine(row, kind) {
  const f = form(row, kind), { materials: mats, M } = materials();
  shell(M, f, kind); windows(M, f); entrance(M, f, row, kind);
  if (kind === 149) feed(M, f, row);
  if (kind === 150) fishCollection(M, f);
  if (kind === 151) oil(M, f);
  if (kind === 152) sewage(M, f);
  utilities(M, f, kind);
  checkBounds(row);
  return { materials: mats, textures: await bundleTextures(), bake: { strength: .15 } };
}
