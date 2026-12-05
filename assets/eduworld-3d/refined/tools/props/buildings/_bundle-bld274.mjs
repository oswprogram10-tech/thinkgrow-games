import { box, roundedBox, cylinder, decal, transform, prism, allParts } from '../../kit.mjs';
import { bundleTextures } from './_bundle-bld274-art.mjs';

const V = {
  wall: 0, trim: 1, stone: 2, roof: 3, slate: 4, canopy: 5, post: 6, door: 7,
  glass: 8, brass: 9, dark: 10, wood: 11, sign: 12, labels: 13, green: 14,
  terracotta: 15, pale: 16, leaf: 17, soil: 18, lamp: 19, steel: 20,
};
const rgb = (c, scale = 1) => [...c.map(n => n / 255 * scale), 1];

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross) || 1, normal = cross.map(n => n / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / 1.4, p[2] / 1.4]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, '+z'), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function form(row, B) {
  const g = { W: row.w, D: row.d, H: row.h, B, cx: B ? -.1375 : 0, cz: B ? -.5375 : -.315 };
  g.bw = row.w - (B ? .775 : .5); g.bd = row.d - (B ? 1.575 : 1.13);
  g.left = g.cx - g.bw / 2; g.right = g.cx + g.bw / 2;
  g.front = g.cz + g.bd / 2; g.back = g.cz - g.bd / 2;
  g.wx = [g.cx - .31 * g.bw, g.cx + .30 * g.bw]; g.ww = .24 * g.bw + .13;
  g.sideZ = [g.cz - .27 * g.bd, g.cz + .22 * g.bd];
  if (B) Object.assign(g, { uw: .2 * g.bw + .13, room: [g.cx - .25 * g.bw, g.cz - .2 * g.bd, .36 * g.bw, .55 * g.bd] });
  return g;
}

// Wall panels are split around genuine window and door openings; the glass
// stays a single clean pane behind the projecting cream frame.
function wall(axis, fixed, lo, hi, y0, y1, holes, material, depth = .15) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let j = 1; j < cuts.length; j++) {
    const lowY = cuts[j - 1], highY = cuts[j];
    if (highY <= lowY || lowY < y0 || highY > y1) continue;
    const open = holes.filter(h => h.y0 < highY && h.y1 > lowY).sort((a, b) => a.lo - b.lo);
    let cursor = lo;
    for (const h of [...open, { lo: hi, hi }]) {
      if (h.lo > cursor + 1e-6) {
        const span = h.lo - cursor, center = (cursor + h.lo) / 2;
        if (axis === 'z') box(material, center, (lowY + highY) / 2, fixed - depth / 2, span, highY - lowY, depth);
        else box(material, fixed - depth / 2, (lowY + highY) / 2, center, depth, highY - lowY, span);
      }
      cursor = Math.max(cursor, h.hi);
    }
  }
}

function opening(c, w, y, h) { return { lo: c - w / 2, hi: c + w / 2, y0: y - h / 2, y1: y + h / 2 }; }

function windowFront(M, g, x, y, w, h, style = 0) {
  const sillY = y - h / 2 - .04, faceZ = g.front;
  box(M.glass, x, y, faceZ + .012, w - .12, h - .12, .022);
  for (const s of [-1, 1]) box(M.trim, x + s * w / 2, y, faceZ + .045, .065, h + .05, .085);
  for (const s of [-1, 1]) box(M.trim, x, y + s * h / 2, faceZ + .045, w, .065, .085);
  box(M.trim, x, y, faceZ + .095, .035, h - .08, .026);
  box(M.trim, x, y - .05, faceZ + .095, w - .08, .035, .026);
  box(M.stone, x, sillY, faceZ + .07, w + .18, .085, .19);
  // A pair of timber display ledges and colourful lending gear sit inside.
  for (const level of [-.23, .19]) {
    box(M.wood, x, y + level, faceZ - .095, w - .18, .045, .2);
    const count = style ? 4 : 5;
    for (let i = 0; i < count; i++) {
      const xx = x + (i - (count - 1) / 2) * (w - .27) / count;
      const tone = [M.green, M.pale, M.terracotta, M.glass][(i + style) % 4];
      if (level < 0) {
        box(tone, xx, y + level + .105, faceZ - .105, .14, .16, .12);
        box(M.brass, xx, y + level + .19, faceZ - .038, .09, .018, .015);
      } else {
        roundedBox(tone, xx, y + level + .085, faceZ - .11, .14, .14, .12, .018, { seg: 1, res: 1 });
        box(M.trim, xx, y + level + .158, faceZ - .04, .09, .018, .015);
      }
    }
  }
  for (const s of [-1, 1]) box(M.pale, x + s * (w / 2 - .11), y, faceZ - .002, .045, h - .16, .025);
}

function windowSide(M, g, z, y, w, h) {
  const x = g.right;
  box(M.glass, x + .012, y, z, .022, h - .12, w - .12);
  for (const s of [-1, 1]) box(M.trim, x + .045, y, z + s * w / 2, .085, h + .05, .065);
  for (const s of [-1, 1]) box(M.trim, x + .045, y + s * h / 2, z, .085, .065, w);
  box(M.trim, x + .095, y, z, .026, h - .08, .035);
  box(M.trim, x + .095, y - .05, z, .026, .035, w - .08);
  box(M.stone, x + .07, y - h / 2 - .04, z, .19, .085, w + .18);
  for (let i = -1; i <= 1; i++) {
    const zz = z + i * .19;
    box(i ? M.terracotta : M.green, x - .09, y - .12, zz, .12, .19, .13);
  }
}

function frontWall(M, g, y0, y1, windows, doorHole) {
  const holes = windows.map(h => opening(h.x, h.w, h.y, h.h));
  if (doorHole) holes.push(opening(doorHole.x, .9, .18 + doorHole.h / 2, doorHole.h));
  wall('z', g.front, g.left, g.right, y0, y1, holes, M.wall);
}

function rearDoor(M, g) {
  const x = g.cx - .29 * g.bw, z = g.back;
  box(M.door, x, .91, z + .03, .66, 1.46, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .37, .96, z - .035, .07, 1.58, .1);
  box(M.trim, x, 1.74, z - .035, .81, .07, .1);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .92, z - .008, .018, 1.22, .014);
  box(M.brass, x + .23, .93, z - .04, .025, .18, .04);
  box(M.stone, x, .08, z + .12, .9, .16, .24);
  atlas(M.labels, x, 1.98, z - .006, .7, .13, [0, 168, 256, 64]);
  box(M.dark, x + .58, 1.68, z - .045, .16, .23, .11);
  box(M.lamp, x + .58, 1.68, z - .105, .1, .14, .018);
}

function entry(M, g, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C23 rental-shop door must face +z');
  const height = g.B ? 1.55 : 1.42, bottom = .18, top = bottom + height;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .46, bottom + height / 2, (g.front + z) / 2, .08, height, z - g.front);
    box(M.trim, x + s * .44, bottom + height / 2, z + .022, .08, height + .06, .09);
  }
  box(M.trim, x, top + .025, (g.front + z) / 2, .98, .08, z - g.front + .08);
  box(M.door, x, bottom + height / 2, z - .03, .78, height, .06);
  box(M.glass, x - .17, bottom + height * .69, z + .003, .16, .46, .015);
  box(M.trim, x - .17, bottom + height * .69, z + .013, .025, .48, .018);
  for (const s of [-1, 1]) box(M.brass, x + s * .27, bottom + height / 2, z + .008, .018, height - .22, .014);
  box(M.brass, x + .24, .91, z + .04, .026, .21, .03);
  for (const y of [.82, 1.02]) box(M.brass, x + .24, y, z + .019, .022, .02, .046);
  // The two low steps meet the door and stay within the catalogue footprint.
  box(M.stone, x, .08, z - .16, 1.02, .16, .24);
  box(M.trim, x, .17, z - .15, .92, .045, .22);
  box(M.stone, x, .035, z - .37, .9, .07, .18);
  atlas(M.labels, x - .02, 1.36, z + .008, .47, .09, [0, 0, 128, 48]);
  box(M.dark, x + .61, 1.66, g.front + .1, .18, .23, .12);
  box(M.lamp, x + .61, 1.66, g.front + .17, .115, .14, .02);
  box(M.dark, x + .61, 1.79, g.front + .12, .22, .035, .2);
  box(M.door, x - .61, 1.9, g.front + .018, .35, .16, .035);
  atlas(M.labels, x - .61, 1.9, g.front + .039, .32, .12, [131, 0, 122, 48]);
}

function hipRoof(M, g) {
  const left = -g.W / 2, right = g.W / 2;
  const front = g.front + .235, back = -g.D / 2;
  const centerZ = (front + back) / 2, eave = 2.63, ridge = 3.27;
  const r = g.W * .24;
  const fl = [left, eave, front], fr = [right, eave, front], bl = [left, eave, back], br = [right, eave, back];
  const rl = [-r, ridge, centerZ], rr = [r, ridge, centerZ];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const x of [left + .0425, right - .0425]) box(M.slate, x, eave, centerZ, .085, .11, front - back);
  for (const z of [back + .045, front - .045]) box(M.slate, 0, eave, z, g.W, .11, .09);
  cylinder(M.slate, 0, ridge, centerZ, .06, r * 2, { axis: 'x', seg: 8, res: 1 });
  // A compact ridge vent sits low on the rear roof pitch.
  const vz = centerZ - .93, vy = eave + (ridge - eave) * (1 - Math.abs(vz - centerZ) / ((front - back) / 2));
  box(M.slate, .82, vy + .08, vz, .42, .16, .34);
  for (let i = 0; i < 3; i++) box(M.steel, .82, vy + .17, vz - .1 + i * .1, .3, .018, .025);
}

function flatTerrace(M, g) {
  // Original B's broad, dark terrace, with a restrained, thin cream parapet.
  box(M.slate, 0, 4.195, 0, g.W, .13, g.D);
  for (const s of [-1, 1]) {
    box(M.trim, s * (g.W / 2 - .05), 4.26, 0, .1, .14, g.D - .1);
    box(M.trim, 0, 4.26, s * (g.D / 2 - .05), g.W, .14, .1);
  }
}

function rooftopRoom(M, g) {
  const [x, z, w, d] = g.room, rw = w + .4, rd = d + .4;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const l = x - rw / 2, r = x + rw / 2, b = z - rd / 2, f = z + rd / 2, eave = 4.95, ridge = 5.65;
  face(M.roof, [[l, eave, f], [r, eave, f], [r, ridge, z], [l, ridge, z]]);
  face(M.roof, [[r, eave, b], [l, eave, b], [l, ridge, z], [r, ridge, z]]);
  face(M.wall, [[l, eave, f], [r, eave, f], [x, ridge, f]]);
  face(M.wall, [[r, eave, b], [l, eave, b], [x, ridge, b]]);
  for (const side of [-1, 1]) {
    const p = box(M.slate, 0, 0, 0, .07, .09, Math.hypot(rd / 2, .7));
    transform(p, { rotX: side * Math.atan2(.7, rd / 2) * 180 / Math.PI, move: [x - .05, 4.95 + .35, z + side * rd / 4] });
  }
  for (const side of [-1, 1]) {
    const zEdge = z + side * rd / 2;
    box(M.slate, x, 4.91, zEdge, rw, .08, .075);
  }
  cylinder(M.slate, x, 5.65, z, g.H - 5.65, rw, { axis: 'x', seg: 8, res: 1 });
  // Real access door, frame and latch on the visible gable end.
  box(M.door, x, 4.59, z + d / 2 + .018, .48, .52, .035);
  for (const side of [-1, 1]) box(M.trim, x + side * .26, 4.59, z + d / 2 + .038, .045, .58, .05);
  box(M.trim, x, 4.89, z + d / 2 + .038, .56, .045, .05);
  box(M.brass, x + .16, 4.58, z + d / 2 + .06, .025, .06, .025);
}

function canopy(M, g) {
  const y = g.B ? 2.215 : 2.015, depth = g.B ? 1.35 : .9, width = g.bw + (g.B ? .45 : .2);
  const z = g.front - (g.B ? .025 : .02) + depth / 2;
  box(M.canopy, g.cx, y, z, width, .13, depth);
  if (g.B) {
    for (const side of [-1, 1]) box(M.post, g.cx + side * (width / 2 - .1), 1.075, z + depth / 2 - .1, .1, 2.15, .1);
    // Full-depth return around the right-hand corner.
    box(M.canopy, g.right + .2, y, g.cz, .65, .13, g.bd + .25);
    // Slim eave cap makes the left edge of the asymmetrical canopy extension
    // align with the centred catalogue footprint without altering its form.
    box(M.canopy, -g.W / 2 + .0125, y, z, .025, .13, depth);
  }
  const sy = g.B ? 2.705 : 2.545, sz = g.front + .395, signW = g.B ? 1.82 : 1.72;
  for (const side of [-1, 1]) box(M.post, g.cx + side * (signW / 2 - .03), sy - .21, sz - .045, .045, .59, .045);
  roundedBox(M.door, g.cx, sy, sz, signW, .75, .09, .022, { seg: 1, res: 2 });
  atlas(M.sign, g.cx, sy, sz + .049, signW - .1, .64, [0, g.B ? 128 : 0, 512, 128], 512, 256);
  // Narrow striped valance along the awning's front lip.
  box(M.canopy, g.cx, y - .09, z + depth / 2 - .017, width, .065, .03);
  const stripes = Math.ceil(width / .45);
  for (let i = 0; i < stripes; i += 2) {
    const x = g.cx - width / 2 + (i + .5) * width / stripes;
    box(M.trim, x, y - .09, z + depth / 2 - .01, width / stripes, .055, .012);
  }
}

function street(M, g) {
  const front = g.B ? 2.08 : 1.98;
  const benchX = g.B ? g.wx[1] : 1.98;
  for (const side of [-1, 1]) {
    const x = benchX + side * .38;
    box(M.dark, x, .18, front, .055, .36, .27);
    box(M.dark, x, .49, front - .1, .04, .4, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, benchX, .37, front - .11 + i * .075, .9, .045, .065);
  for (const y of [.55, .64]) box(M.wood, benchX, y, front - .12, .9, .06, .03);
  // Two compact rental return bins, set against the rear wall.
  for (let i = 0; i < 2; i++) {
    const x = g.cx + (i ? .48 : -.48), z = g.back + .17;
    box(i ? M.green : M.door, x, .23, z, .34, .46, .26);
    box(M.dark, x, .475, z, .37, .04, .28);
    box(M.trim, x, .29, z + .14, .12, .07, .012);
  }
  // Clay planters with simple upright leaves; kept below the canopy edge.
  for (const side of [-1, 1]) {
    const x = g.cx + side * (g.bw / 2 - .25), z = g.front + .62;
    cylinder(M.terracotta, x, .15, z, .14, .3, { seg: 8, res: .3 });
    cylinder(M.trim, x, .3, z, .15, .035, { seg: 8, res: .3 });
    box(M.wood, x, .46, z, .025, .29, .025);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const leaf = box(M.leaf, x + Math.cos(a) * .09, .51 + (i % 2) * .07, z + Math.sin(a) * .07, .13, .09, .07);
      transform(leaf, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 18 : -18, about: [x + Math.cos(a) * .09, .51 + (i % 2) * .07, z + Math.sin(a) * .07] });
    }
  }
  // A compact steel bicycle hoop on the side walk, tucked within the frontage.
  const bx = g.right - .32, bz = g.front + .66;
  for (const dx of [-.19, .19]) box(M.steel, bx + dx, .16, bz, .035, .32, .035);
  const hoop = cylinder(M.steel, bx, .23, bz, .17, .025, { axis: 'z', seg: 10, res: 1, caps: false });
  // The lower half is visually hidden by the ground-level supports; retain a simple rack silhouette.
  transform(hoop, { rotX: 90, about: [bx, .23, bz] });
}

function utilities(M, g) {
  const top = g.B ? 4.13 : 2.63;
  for (const side of [-1, 1]) {
    const x = side < 0 ? g.left + .07 : g.right - .07, z = g.back - .055;
    cylinder(M.slate, x, (top + .15) / 2, z, .033, top - .15, { seg: 8, res: .5 });
    for (const y of [.42, 1.46, top - .18]) box(M.dark, x, y, z + .018, .08, .035, .055);
  }
  // Rear wall condenser, mounted on touching brackets and clear of the service door.
  const acy = g.B ? 3.08 : 1.74, acx = g.cx + .92, acz = g.back - .11;
  for (const dx of [-.2, .2]) box(M.steel, acx + dx, acy - .23, g.back - .025, .04, .04, .05);
  roundedBox(M.steel, acx, acy, acz, .58, .43, .22, .025, { seg: 1, res: 1 });
  cylinder(M.dark, acx, acy, g.back - .235, .145, .018, { axis: 'z', seg: 10, res: .5 });
  cylinder(M.steel, acx, acy, g.back - .23, .055, .018, { axis: 'z', seg: 8, res: .5 });
  for (let i = 0; i < 5; i++) box(M.trim, acx - .2 + i * .1, acy - .13, g.back - .225, .024, .14, .018);
  if (g.B) {
    // Rooftop water tank, seated on a low plinth away from the gabled room.
    const x = 2.18, z = -1.85;
    box(M.dark, x, 4.32, z, .64, .12, .72);
    cylinder(M.steel, x, 4.65, z, .29, .56, { seg: 10, res: .2 });
    for (const y of [4.39, 4.89]) cylinder(M.slate, x, y, z, .3, .035, { seg: 10, res: .2 });
    cylinder(M.steel, x, 4.94, z, .31, .06, { seg: 10, res: .2 });
    box(M.slate, x + .34, 4.52, z, .12, .045, .05);
    box(M.slate, x + .38, 4.39, z, .045, .24, .045);
  }
}

function rooftopWindows(M, g) {
  const [x, z, w, d] = g.room, frontZ = z + d / 2;
  box(M.glass, x, 4.64, frontZ + .012, .58, .34, .018);
  for (const side of [-1, 1]) box(M.trim, x + side * .32, 4.64, frontZ + .038, .045, .4, .06);
  for (const side of [-1, 1]) box(M.trim, x, 4.64 + side * .2, frontZ + .038, .64, .045, .06);
  box(M.trim, x, 4.64, frontZ + .07, .028, .34, .024);
}

export async function make(row, B) {
  const g = form(row, B), mats = [];
  const add = (name, color, extra = {}) => mats.push({ name, color, ...extra }) - 1;
  add('warm sand plaster', B ? [.90, .84, .72, 1] : [.86, .77, .60, 1]);
  add('cream window frames', [.94731, .87137, .70838, 1]);
  add('warm stone plinths and sills', [.65, .57, .43, 1]);
  add('dark slate tiled roof', [1, 1, 1, 1], { texture: 2 });
  add('slate metal edges and gutters', [.16, .22, .24, 1]);
  add(B ? 'terracotta corner awning' : 'olive green awning', B ? [.57, .25, .17, 1] : [.37, .46, .22, 1]);
  add('painted timber posts', [.52, .34, .17, 1]);
  add('deep teal door leaf', [.12, .24, .20, 1]);
  add('flat mint glazing', [.3467, .62396, .55834, 1]);
  add('brass door fittings', [.57, .40, .17, 1]);
  add('charcoal fixtures', [.19, .22, .22, 1]);
  add('oak street furniture', [1, 1, 1, 1], { texture: 3 });
  add('Korean rental sign', [1, 1, 1, 1], { texture: 0 });
  add('number and service labels', [1, 1, 1, 1], { texture: 1 });
  add('sage equipment cases', [.33, .49, .34, 1]);
  add('terracotta pottery', [.60, .31, .22, 1]);
  add('cream equipment cartons', [.91, .83, .66, 1]);
  add('green leaves', [.33, .50, .29, 1]);
  add('soil', [.24, .17, .10, 1]);
  add('warm entrance light', [.94, .72, .35, 1]);
  add('air conditioner steel', [.42, .46, .47, 1]);
  const M = Object.fromEntries(Object.entries(V).map(([name, i]) => [name, i]));

  const lowTop = B ? 2.15 : 2.63, frontHole = { x: row.entrance.x, h: B ? 1.56 : 1.46 };
  const frontWindows = [
    { x: g.wx[0], y: 1.15, w: g.ww, h: 1.08 },
    { x: g.wx[1], y: 1.15, w: g.ww, h: 1.08 },
  ];
  const lowerHoles = [...frontWindows.map(v => opening(v.x, v.w, v.y, v.h)), opening(frontHole.x, .9, .18 + frontHole.h / 2, frontHole.h)];
  box(M.stone, g.cx, .1, g.cz, g.bw + .15, .16, g.bd + .15);
  if (!B) {
    frontWall(M, g, .16, lowTop, frontWindows, frontHole);
    wall('x', g.right, g.back, g.front, .16, lowTop,
      g.sideZ.map(z => opening(z, .82, 1.14, .96)), M.wall);
    wall('x', g.left, g.back, g.front, .16, lowTop, [], M.wall);
    wall('z', g.back, g.left, g.right, .16, lowTop,
      [opening(g.cx - .29 * g.bw, .74, .91, 1.46)], M.wall);
    box(M.stone, g.cx, .25, g.cz, g.bw + .012, .18, g.bd + .012);
  } else {
    frontWall(M, g, .16, lowTop, frontWindows, frontHole);
    const upperWindows = [-.31, 0, .30].map(v => ({ x: g.cx + v * g.bw, y: 3.53, w: g.uw, h: .76 }));
    frontWall(M, g, lowTop, 4.13, upperWindows, null);
    wall('x', g.right, g.back, g.front, .16, lowTop,
      g.sideZ.map(z => opening(z, .82, 1.14, .96)), M.wall);
    wall('x', g.right, g.back, g.front, lowTop, 4.13,
      [opening(g.cz + .15, .9, 3.48, .82)], M.wall);
    wall('x', g.left, g.back, g.front, .16, 4.13, [], M.wall);
    wall('z', g.back, g.left, g.right, .16, 4.13,
      [opening(g.cx - .29 * g.bw, .74, .91, 1.46)], M.wall);
    box(M.stone, g.cx, .25, g.cz, g.bw + .012, .18, g.bd + .012);
  }
  for (const win of frontWindows) windowFront(M, g, win.x, win.y, win.w, win.h, B ? 1 : 0);
  for (const z of g.sideZ) windowSide(M, g, z, 1.14, .82, .96);
  if (B) {
    for (const win of [-.31, 0, .30].map(v => ({ x: g.cx + v * g.bw, y: 3.53, w: g.uw, h: .76 }))) windowFront(M, g, win.x, win.y, win.w, win.h, 1);
    flatTerrace(M, g);
    rooftopRoom(M, g);
    rooftopWindows(M, g);
  } else hipRoof(M, g);
  canopy(M, g);
  entry(M, g, row);
  rearDoor(M, g);
  street(M, g);
  utilities(M, g);
  return { materials: mats, textures: await bundleTextures(), bake: { strength: .15 } };
}
