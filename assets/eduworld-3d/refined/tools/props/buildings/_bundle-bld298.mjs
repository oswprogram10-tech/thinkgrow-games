import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, NAMES, LABELS } from './_bundle-bld298-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

function face(material, vertices, repeat = 1) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((q, k) => q - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...cross);
  const normal = cross.map(q => q / len), axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1], indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(q => [q[axes[0]] / repeat, q[axes[1]] / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(q => q[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(q => q[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', main = false) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect, size = main ? 512 : 256;
  part.uvs = [u / size, (v + rh) / size, (u + rw) / size, (v + rh) / size,
    (u + rw) / size, v / size, u / size, v / size];
  return part;
}

function materialsFor(B) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.64, .572, .448, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1]); // flat slate like the original hipped roof, no shingle speckle
  add('canopy', B ? [.245, .36, .165, 1] : [.2831, .3663, .1812, 1]);
  add('door', B ? [.085, .17, .255, 1] : [.1384, .2623, .227, 1]);
  add('accent', B ? [.10, .19, .275, 1] : [.12, .27, .20, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('gold', [.6584, .4397, .147, 1]);
  add('steel', rgba(P.steel, .48)); add('dark', rgba(P.charcoal, .43)); add('pipe', rgba(P.teal, .55));
  add('paper', rgba(P.cream)); add('curtain', rgba(B ? P.peach : P.sand)); add('lamp', rgba(P.butter));
  add('clay', rgba(P.clay, .78)); add('sky', rgba(P.sky, .8));
  add('leaf', rgba(P.sage, .43)); add('leafLight', rgba(P.mint, .58));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

function plant(M, x, z, floor = 0, scale = 1) {
  cylinder(M.clay, x, floor + .125 * scale, z, .14 * scale, .25 * scale, { seg: 8, res: 10 });
  cylinder(M.gold, x, floor + .25 * scale, z, .153 * scale, .045 * scale, { seg: 8, res: 10 });
  box(M.wood, x, floor + .36 * scale, z, .026 * scale, .25 * scale, .026 * scale);
  for (let i = 0; i < 3; i++) roundedBox(i % 2 ? M.leaf : M.leafLight,
    x + Math.cos(i * 2.4) * .065 * scale, floor + (.43 + i % 2 * .1) * scale,
    z + Math.sin(i * 2.4) * .065 * scale, .20 * scale, .17 * scale, .16 * scale, .045 * scale, soft);
}

function bench(M, x, z, floor = 0, width = 1.3, high = .43) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .37, floor + (high - .04) / 2, z, .05, high - .04, .30);
    box(M.dark, x + s * width * .37, floor + high + .13, z - .13, .045, .31, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + high, z - .12 + i * .12, width, .06, .105);
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + high + .15 + i * .10, z - .13, width, .075, .035);
}

function bin(M, x, z, floor = 0, facing = '+z') {
  roundedBox(M.accent, x, floor + .25, z, .29, .50, .25, .025, soft);
  box(M.dark, x, floor + .515, z, .32, .04, .28);
  const s = facing === '-z' ? -1 : 1;
  label(M.labels, LABELS.recycle, x, floor + .32, z + s * .132, .235, .075, facing);
}

// Hollow envelope: each original window and the entrance have their own opening.
function wall(M, span, top, holes) {
  const levels = [...new Set([.18, top, ...holes.flatMap(h => [h.bottom, h.top])])].sort((a, b) => a - b);
  for (let i = 0; i < levels.length - 1; i++) {
    const lo = levels[i], hi = levels[i + 1], mid = (lo + hi) / 2;
    const active = holes.filter(h => h.bottom < mid && h.top > mid).sort((a, b) => a.x - b.x);
    let cursor = -span / 2;
    for (const h of active) {
      const left = h.x - h.w / 2;
      if (left > cursor) box(M.wall, (cursor + left) / 2, mid, -.09, left - cursor, hi - lo, .18);
      cursor = h.x + h.w / 2;
    }
    if (cursor < span / 2) box(M.wall, (cursor + span / 2) / 2, mid, -.09, span / 2 - cursor, hi - lo, .18);
  }
}

function window(M, x, y, z, w, h, angle = 0, display = false, index = 0) {
  local(x, y, z, angle, () => {
    // Original 65 mm borders, 35 mm mullions, and clean flat jade panes.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .030, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .030, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .108, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .108, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    box(M.curtain, -w / 2 + .105, .015, .099, .045, h - .18, .012);
    if (display) {
      box(M.wood, 0, -h * .27, .104, w - .18, .028, .035);
      if (index % 2 === 0) {
        box(M.dark, .10, -.06, .108, .23, .18, .018);
        box(M.sky, .10, -.05, .122, .19, .125, .008);
        box(M.dark, .10, -.18, .108, .025, .06, .022);
      } else {
        for (let i = 0; i < 3; i++) box([M.accent, M.clay, M.gold][i], -.14 + i * .12, -.10, .111, .08, .20 + (i % 2) * .04, .025);
      }
    }
  });
}

function door(M, x, z, back = false) {
  local(x, 0, z, back ? 180 : 0, () => {
    box(M.door, 0, .88, -.03, .72, 1.40, .06);
    for (const s of [-1, 1]) box(M.trim, s * .4075, .94, -.045, .065, 1.52, .08);
    box(M.trim, 0, 1.6675, -.045, .88, .065, .08);
    for (const s of [-1, 0, 1]) box(M.gold, s * .22, .88, .009, .016, 1.20, .012);
    if (!back) for (const s of [-1, 1]) box(M.glass, s * .16, 1.28, .013, .22, .30, .014);
    box(M.gold, .25, .90, .042, .025, .19, .026);
    for (const y of [.82, .98]) box(M.gold, .25, y, .022, .025, .025, .045);
    box(M.stone, 0, .04, back ? .09 : .16, .96, .08, back ? .18 : .30);
    box(M.trim, 0, .11, .08, .90, .06, .26);
    box(M.dark, 0, .146, .09, .63, .012, .15);
  });
}

function wallLight(M, x, y, z, back = false) {
  local(x, y, z, back ? 180 : 0, () => {
    box(M.dark, 0, 0, .06, .13, .22, .12);
    box(M.lamp, 0, 0, .129, .09, .15, .018);
    box(M.dark, 0, .126, .085, .18, .03, .17);
  });
}

function condenser(M, x, y, back) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .25, back - .105, .045, .04, .21);
    box(M.dark, x + s * .28, y - .17, back - .025, .045, .17, .05);
  }
  roundedBox(M.trim, x, y, back - .11, .75, .46, .20, .025, soft);
  cylinder(M.dark, x - .14, y, back - .219, .15, .018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .14, y, back - .233, .055, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .14, y + i * .045, back - .242, .25, .012, .010);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .23, y - .105 + i * .07, back - .216, .15, .018, .012);
  box(M.pipe, x + .41, y - .3, back - .025, .035, .48, .05);
}

function drains(M, left, right, back, top) {
  box(M.pipe, (left + right) / 2, top - .06, back - .05, right - left, .06, .07);
  for (const x of [left + .12, right - .12]) {
    cylinder(M.pipe, x, top / 2, back - .07, .032, top, { seg: 8, res: 10 });
    for (const y of [.38, top * .52, top - .15]) box(M.dark, x, y, back - .03, .085, .028, .065);
    box(M.pipe, x, .045, back - .09, .06, .09, .14);
  }
}

// Plan measured from both management-office originals; the extra front depth is the canopy.
function officeForm(row, B) {
  const bw = row.w - .50, bd = row.d - 1.25, cz = -.375;
  return { bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2, top: B ? 4.48 : 2.98,
    floors: B ? 3 : 2, storey: B ? 4.3 / 3 : 1.4, rw: bw + .40, rd: bd + .40 };
}

function officeRoof(M, row, f, B) {
  const { rw: w, rd: d, cz: z, top: e } = f;
  if (B) {
    box(M.slate, 0, 4.545, z, w, .13, d);
    for (const s of [-1, 1]) {
      box(M.trim, s * w / 2, 4.62, z, .10, .28, d);
      box(M.trim, 0, 4.62, z + s * d / 2, w, .28, .10);
    }
    // The original low, broad rooftop condenser remains the height landmark.
    const x = f.bw * .30, rz = z - f.bd * .20;
    box(M.trim, x, 4.95, rz, .90, .50, .585);
    for (let i = 0; i < 5; i++) box(M.slate, x, 4.79 + i * .078, rz + .303, .72, .032, .018);
    box(M.trim, x, row.h - .015, rz, .9, .03, .585);
    box(M.dark, -1.30, 4.655, z - .40, .48, .09, .40);
    cylinder(M.steel, -1.30, 4.91, z - .40, .22, .42, { seg: 10, res: 10 });
    for (const y of [4.74, 5.08]) cylinder(M.pipe, -1.30, y, z - .40, .23, .035, { seg: 10, res: 10 });
  } else {
    const hx = w / 2, hz = d / 2, r = w / 4;
    const fl = [-hx, e, z + hz], fr = [hx, e, z + hz], bl = [-hx, e, z - hz], br = [hx, e, z - hz];
    const rl = [-r, row.h, z], rr = [r, row.h, z];
    face(M.roof, [fl, fr, rr, rl], 1.6); face(M.roof, [br, bl, rl, rr], 1.6);
    face(M.roof, [bl, fl, rl], 1.6); face(M.roof, [fr, br, rr], 1.6);
    for (const s of [-1, 1]) {
      box(M.slate, s * hx, e, z, .10, .12, d);
      box(M.slate, 0, e, z + s * hz, w, .12, .10);
    }
    box(M.slate, 0, row.h - .018, z, w / 2, .036, .065);
    const vx = .8, vz = z - .9, ry = e + (row.h - e) * (1 - .9 / hz);
    box(M.steel, vx, ry + .045, vz, .38, .20, .30);
    box(M.slate, vx, ry + .155, vz, .44, .035, .35);
    for (let i = 0; i < 3; i++) box(M.dark, vx -.12 + i * .12, ry + .065, vz + .157, .025, .08, .014);
  }
}

export async function makeOffice(row) {
  const B = row.short.includes('-b-'), f = officeForm(row, B), { materials, M } = materialsFor(B);
  const wx = [-.28 * f.bw, .28 * f.bw], sideZ = [-.27 * f.bd, .27 * f.bd].map(z => f.cz + z);
  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, .185, f.cz, f.bw - .36, .03, f.bd - .36);
  const frontHoles = [{ x: 0, w: .88, bottom: .18, top: 1.70 }], sideHoles = [];
  for (let floor = 0; floor < f.floors; floor++) {
    const bottom = .73 + floor * f.storey;
    for (const x of wx) frontHoles.push({ x, w: .77, bottom, top: bottom + f.storey - .57 });
    for (const z of [-.27 * f.bd, .27 * f.bd]) sideHoles.push({ x: z, w: .73, bottom, top: bottom + .83 });
  }
  local(0, 0, f.front, 0, () => wall(M, f.bw, f.top, frontHoles));
  for (const side of [-1, 1]) local(side * f.bw / 2, 0, f.cz, side * 90, () => wall(M, f.bd, f.top, sideHoles));
  const rearHoles = [-f.bw * .25, f.bw * .25].map(x => ({ x, w: .73, bottom: .83, top: 1.61 }));
  rearHoles.push({ x: 0, w: .88, bottom: .18, top: 1.70 });
  local(0, 0, f.back, 180, () => wall(M, f.bw, f.top, rearHoles));
  box(M.trim, 0, f.top - .035, f.cz, f.bw + .37, .07, f.bd + .37);
  for (let floor = 0; floor < f.floors; floor++) {
    const h = f.storey - .57, fy = .73 + floor * f.storey + h / 2, sy = 1.145 + floor * f.storey;
    wx.forEach((x, i) => window(M, x, fy, f.front, .77, h, 0, true, floor + i));
    for (const side of [-1, 1]) for (const z of sideZ) window(M, side * f.bw / 2, sy, z, .73, .83, side * 90);
  }
  for (const x of [-f.bw * .25, f.bw * .25]) window(M, x, 1.22, f.back, .73, .78, 180);
  // Door face is exactly on the catalog entrance, under the original full-depth green canopy.
  const ex = row.entrance.x, ez = row.entrance.z;
  for (const s of [-1, 1]) box(M.wall, ex + s * .425, .94, (ez + f.front) / 2 - .04, .07, 1.52, ez - f.front + .08);
  box(M.trim, ex, 1.6675, (ez + f.front) / 2 - .04, .88, .065, ez - f.front + .08);
  door(M, ex, ez); door(M, 0, f.back - .03, true);
  const canopyW = f.bw * .60;
  box(M.canopy, 0, 2.165, f.front + .5, canopyW, .13, 1.0);
  for (const x of [-canopyW * .38, canopyW * .38]) {
    box(M.dark, x, 2.07, f.front + .22, .045, .06, .44);
    box(M.gold, x, 2.13, row.d / 2 - .04, .075, .07, .045);
  }
  for (const s of [-1, 1]) box(M.dark, s * .70, 2.43, f.front + .035, .045, .14, .14);
  box(M.accent, 0, 2.225, f.front + .10, 1.80, .75, .09);
  const signRect = NAMES[B ? 'officeB' : 'officeA'];
  label(M.names, [15, signRect[1] + 15, 95, 95], -.68, 2.41, f.front + .152, .23, .28, '+z', true);
  label(M.names, [116, signRect[1] + 12, 390, 48], .12, 2.49, f.front + .152, 1.36, .15, '+z', true);
  label(M.names, [116, signRect[1] + 62, 390, 38], .12, 2.33, f.front + .152, 1.36, .13, '+z', true);
  wallLight(M, .63, 1.72, f.front); wallLight(M, -.62, 1.78, f.back, true);
  const nx = -f.bw * .38;
  box(M.accent, nx, 1.79, f.front + .035, .37, .18, .07);
  label(M.labels, LABELS[B ? 'officeB' : 'officeA'], nx, 1.79, f.front + .077, .34, .15);
  box(M.accent, f.bw * .39, 1.60, f.front + .035, .43, .42, .07);
  label(M.labels, LABELS.busNotice, f.bw * .39, 1.60, f.front + .077, .38, .36);
  label(M.labels, LABELS.staff, 0, 1.86, f.back - .008, .55, .13, '-z');
  drains(M, -f.bw / 2, f.bw / 2, f.back, f.top);
  condenser(M, f.bw * .27, B ? 2.45 : 2.28, f.back);
  bench(M, wx[1], f.front + .48, 0, 1.05);
  plant(M, wx[0] - .34, f.front + .38, 0, B ? 1 : .84);
  plant(M, f.bw / 2 - .20, f.front + .40, 0, .72);
  bin(M, -f.bw / 2 + .20, f.back - .11, 0, '-z');
  officeRoof(M, row, f, B);
  return { materials, textures: await bundleTextures(), bake: { strength: .15, far: .45 } };
}

function rod(material, a, b, thickness = .025) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta);
  const mid = a.map((v, k) => (v + b[k]) / 2);
  const p = box(material, 0, 0, 0, thickness, length, thickness);
  transform(p, { rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI,
    rotX: Math.asin(delta[2] / length) * 180 / Math.PI, move: mid });
  return p;
}

// A modest 12-sided tyre, shared rings rather than a costly torus mesh.
function wheel(M, y, z) {
  const positions = [], normals = [], uvs = [], indices = [], n = 12;
  const profile = [[-.028, .275], [.028, .275], [.028, .235], [-.028, .235]];
  for (let r = 0; r < 4; r++) for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, [x, radius] = profile[r], s = r < 2 ? 1 : -1;
    positions.push(x, y + Math.sin(a) * radius, z + Math.cos(a) * radius);
    normals.push((r === 0 || r === 3 ? -1 : 1) * .7071, Math.sin(a) * .7071 * s, Math.cos(a) * .7071 * s);
    uvs.push(i / n, r / 4);
  }
  for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) {
    const a = r * (n + 1) + i, b = ((r + 1) % 4) * (n + 1) + i;
    indices.push(a, b + 1, a + 1, a, b, b + 1);
  }
  allParts().push({ material: M.dark, positions, normals, uvs, indices,
    box: { min: [-.028, y - .275, z - .275], max: [.028, y + .275, z + .275] } });
  for (const angle of [0, 60, 120]) {
    const a = angle * Math.PI / 180;
    rod(M.steel, [0, y - Math.sin(a) * .235, z - Math.cos(a) * .235], [0, y + Math.sin(a) * .235, z + Math.cos(a) * .235], .012);
  }
  cylinder(M.gold, 0, y, z, .035, .08, { axis: 'x', seg: 8, res: 10 });
}

function bicycle(M, x, z, floor, color, angle = 0, basket = false) {
  local(x, floor, z, angle, () => {
    wheel(M, .275, -.47); wheel(M, .275, .47);
    const rear = [0, .275, -.47], crank = [0, .29, -.04], seat = [0, .67, -.17], head = [0, .69, .32], front = [0, .275, .47];
    for (const [a, b] of [[rear, crank], [crank, seat], [seat, rear], [seat, head], [head, crank], [head, front]]) rod(color, a, b, .032);
    rod(M.steel, seat, [0, .80, -.19], .025); box(M.dark, 0, .81, -.20, .18, .045, .24);
    rod(M.steel, head, [0, .87, .31], .024); box(M.steel, 0, .88, .31, .40, .022, .025);
    for (const s of [-1, 1]) box(M.dark, s * .17, .88, .31, .09, .035, .045);
    rod(M.steel, [-.09, .29, -.04], [.09, .29, -.04], .024);
    box(M.dark, -.11, .29, -.04, .10, .025, .07);
    if (basket) {
      box(M.wood, 0, .76, .47, .28, .035, .24);
      for (const s of [-1, 1]) {
        box(M.gold, s * .135, .85, .47, .02, .17, .24);
        box(M.gold, 0, .85, .47 + s * .11, .26, .17, .018);
      }
    }
  });
}

function shelterRoof(M, row, B) {
  if (!B) {
    box(M.canopy, 0, row.h - .075, 0, row.w, .15, row.d);
  } else {
    const hx = row.w / 2, hz = row.d / 2 - .045, e = 2.61, ridge = 3.11;
    face(M.slate, [[-hx, e, hz], [hx, e, hz], [hx, ridge, 0], [-hx, ridge, 0]]);
    face(M.slate, [[hx, e, -hz], [-hx, e, -hz], [-hx, ridge, 0], [hx, ridge, 0]]);
    // Full triangular gable ends and the original six-sided ridge cap.
    face(M.slate, [[-hx, 2.50, -hz], [-hx, 2.50, hz], [-hx, e, hz], [-hx, ridge, 0], [-hx, e, -hz]]);
    face(M.slate, [[hx, 2.50, hz], [hx, 2.50, -hz], [hx, e, -hz], [hx, ridge, 0], [hx, e, hz]]);
    for (const s of [-1, 1]) box(M.slate, 0, 2.56, s * (row.d / 2 - .045), row.w, .12, .09);
    cylinder(M.slate, 0, row.h - .05, 0, .05, row.w, { axis: 'x', seg: 6, res: 20 });
  }
}

export async function makeBicycleShelter(row) {
  const B = row.short.includes('-b-'), { materials, M } = materialsFor(B);
  const bw = row.w - .40, bd = row.d - .40, back = -bd / 2, floor = .12, postX = bw / 2 - .08, postZ = bd / 2 - .08;
  // Keep the original foundation only. Front and both ends remain completely open.
  box(M.stone, 0, .06, 0, bw, .12, bd);
  box(M.glass, 0, 1.345, back, bw, 2.45, .08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * postX, z = sz * postZ;
    const top = B ? 2.61 + .50 * (1 - postZ / (row.d / 2 - .045)) : 2.60;
    box(M.trim, x, (floor + top) / 2, z, .09, top - floor, .09);
    box(M.gold, x, .16, z, .095, .08, .095);
  }
  for (const s of [-1, 1]) box(M.trim, s * postX, 2.56, 0, .09, .08, postZ * 2);
  box(M.trim, 0, 2.56, back + .08, postX * 2, .08, .09);
  // Refine the ten original rack stations without thickening their slender steel uprights.
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * bw * .175, z = bd * .17;
    for (const side of [-1, 1]) {
      box(M.slate, x, floor + .24, side * z, .028, .45, .056);
      box(M.slate, x, floor + .47, side * z, .028, .035, .24);
      box(M.steel, x, floor + .02, side * z, .14, .04, .26);
      // Paint lies on the existing floor slab, with no additional paving.
      for (const s of [-1, 1]) box(M.paper, x + s * .18, floor + .003, side * z, .026, .006, .48);
      box(M.paper, x, floor + .003, side * (z + .24), .386, .006, .026);
    }
  }
  for (const side of [-1, 1]) bench(M, side * bw * .32, -bd * .18, floor, bw * .22, .425);
  // Existing rear sign retains its place; a fascia repeat identifies the open entrance from the street.
  box(M.accent, 0, 2.175, back + .09, 1.50, .75, .09);
  label(M.names, NAMES[B ? 'bikeB' : 'bikeA'], 0, 2.175, back + .142, 1.42, .66, '+z', true);
  const entry = row.entrance;
  const signY = B ? 2.24 : 2.34, signRect = NAMES[B ? 'bikeB' : 'bikeA'];
  box(M.accent, entry.x, signY, entry.z - .11, 2.35, .40, .07);
  const hangTop = B ? 2.61 + .50 * (1 - (entry.z - .11) / (row.d / 2 - .045)) : 2.60;
  for (const s of [-1, 1]) box(M.dark, entry.x + s * .91, (signY + .20 + hangTop) / 2, entry.z - .11, .022, hangTop - signY - .20, .022);
  label(M.names, [10, signRect[1] + 18, 100, 90], entry.x - .95, signY, entry.z - .068, .30, .30, '+z', true);
  label(M.names, [116, signRect[1] + 12, 390, 48], entry.x + .18, signY + .06, entry.z - .068, 1.82, .20, '+z', true);
  label(M.names, [116, signRect[1] + 63, 390, 36], entry.x + .18, signY - .10, entry.z - .068, 1.82, .10, '+z', true);
  // Entrance threshold marks the catalog point without closing the shelter with a door.
  box(M.trim, entry.x, .025, Math.min(entry.z, row.d / 2 - .05), 1.10, .05, .10);
  const parkZ = bd * .17 - .745;
  bicycle(M, -bw * .175, -parkZ, floor, M.clay, 0, true);
  bicycle(M, bw * .175, parkZ, floor, M.accent, 0);
  bicycle(M, bw * .35, -parkZ, floor, B ? M.gold : M.pipe, 0);
  const az = bd / 2 - .65;
  box(M.paper, entry.x, floor + .003, az + .16, .08, .006, .28);
  face(M.paper, [[entry.x - .16, floor + .007, az + .02], [entry.x + .16, floor + .007, az + .02], [entry.x, floor + .007, az - .23]]);
  const noticeX = -bw * .30;
  box(M.accent, noticeX, 1.73, back + .08, .62, .54, .08);
  label(M.labels, LABELS.bikeNotice, noticeX, 1.73, back + .128, .56, .46);
  const numberX = bw * .43;
  box(M.accent, numberX, 2.24, back + .08, .38, .19, .08);
  label(M.labels, LABELS[B ? 'bikeB' : 'bikeA'], numberX, 2.24, back + .128, .34, .16);
  // Two warm ceiling lights and a compact air pump belong to the equipment inside the open room.
  for (const x of [-bw * .25, bw * .25]) {
    const ry = B ? 2.95 : 2.60;
    if (B) box(M.dark, x, (ry + 3.11) / 2, 0, .025, 3.11 - ry, .025);
    box(M.dark, x, ry - .035, 0, .66, .07, .16);
    box(M.lamp, x, ry - .076, 0, .56, .018, .11);
  }
  const px = bw * .40, pz = back + .42;
  box(M.dark, px, floor + .025, pz, .28, .05, .24);
  cylinder(M.gold, px, floor + .36, pz, .045, .64, { seg: 8, res: 10 });
  box(M.dark, px, floor + .71, pz, .31, .04, .065);
  rod(M.dark, [px + .05, floor + .56, pz], [px + .17, floor + .26, pz + .04], .022);
  rod(M.dark, [px + .17, floor + .26, pz + .04], [px + .10, floor + .07, pz + .10], .022);
  box(M.wood, px - .10, 1.49, back + .08, .45, .50, .08);
  for (const s of [-1, 1]) {
    box(M.dark, px - .10 + s * .10, 1.49, back + .134, .025, .28, .018);
    box(M.gold, px - .10 + s * .10, 1.36, back + .145, .065, .10, .025);
    box(M.steel, px - .10 + s * .10, 1.64, back + .146, .085, .035, .025);
  }
  plant(M, -bw * .44, bd * .35, floor, .90);
  bin(M, bw * .44, bd * .35, floor);
  // An electrical cupboard and rear conduits touch the original opaque jade rear panel.
  box(M.trim, bw * .34, 1.70, back - .10, .48, .58, .12);
  for (let i = 0; i < 4; i++) box(M.pipe, bw * .34, 1.54 + i * .08, back - .168, .32, .02, .012);
  box(M.pipe, bw * .34, 1.10, back - .055, .035, .62, .03);
  drains(M, -postX, postX, back, 2.60);
  shelterRoof(M, row, B);
  return { materials, textures: await bundleTextures(), bake: { strength: .15, far: .45 } };
}
