import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld228-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Start with the reviewed bld202 plan; these C06 originals use the same measured rules.
function form(row, B) {
  // C06's round table projects 2 cm farther than bld202's shop marker.
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.325;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.15);
  return { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], rearX: cx - .29 * bw,
    top: B ? 4.13 : 2.63, room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]), v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0] / 1.6, p[2] / 1.6]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, rect, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, make) {
  const first = allParts().length; make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function roofs(m, f, row) {
  if (!f.B) {
    const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, eave = 2.63, ridge = 3.33;
    const fl = [f.cx - hw, eave, f.cz + hd], fr = [f.cx + hw, eave, f.cz + hd];
    const bl = [f.cx - hw, eave, f.cz - hd], br = [f.cx + hw, eave, f.cz - hd];
    const rl = [f.cx - hw / 2, ridge, f.cz], rr = [f.cx + hw / 2, ridge, f.cz];
    for (const points of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) face(m.roof, points);
    for (const s of [-1, 1]) {
      box(m.slate, f.cx, eave, f.cz + s * hd, hw * 2, .12, .1);
      box(m.slate, f.cx + s * hw, eave, f.cz, .1, .12, hd * 2);
    }
    box(m.slate, f.cx, ridge - .016, f.cz, hw, .032, .065);
    // The chimney, not the hipped roof, reaches the original 3.53 m catalog height.
    const x = f.cx - .3 * f.bw, z = f.cz - .203 * f.bd;
    box(m.clay, x, 3.075, z, .25, .75, .3);
    box(m.trim, x, row.h - .04, z, .36, .08, .4);
    for (const y of [3.15, 3.31]) box(m.pot, x, y, z, .258, .018, .308);
    // A low kitchen exhaust follows the existing back slope, below the chimney cap.
    const vx = f.cx + .16 * f.bw, vz = f.back + .68;
    const heightAt = z => eave + (ridge - eave) * (z - (f.cz - hd)) / hd;
    const capY = heightAt(vz) + .15, halfW = .14, halfD = .12;
    const a = [vx - halfW, heightAt(vz + halfD), vz + halfD], b = [vx + halfW, heightAt(vz + halfD), vz + halfD];
    const c = [vx + halfW, heightAt(vz - halfD), vz - halfD], d = [vx - halfW, heightAt(vz - halfD), vz - halfD];
    const A = [a[0], capY, a[2]], B = [b[0], capY, b[2]], C = [c[0], capY, c[2]], D = [d[0], capY, d[2]];
    for (const points of [[a, b, B, A], [c, d, D, C], [d, a, A, D], [b, c, C, B]]) face(m.steel, points);
    box(m.slate, vx, capY + .02, vz, .36, .04, .32);
    for (let i = 0; i < 3; i++) box(m.metal, vx, capY - .035 - i * .032, vz - halfD - .007, .21, .012, .014);
  } else {
    box(m.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    // A thin cream ring, with butt joints instead of overlapping coplanar corner faces.
    for (const s of [-1, 1]) {
      box(m.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .5);
      box(m.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .3, .28, .1);
    }
    const [x, z, w, d] = f.room;
    box(m.stone, x, 4.23, z, w + .15, .14, d + .15);
    box(m.wall, x, 4.625, z, w, .65, d);
    prism(m.roof, m.slate, x, 4.95, z, w + .4, d + .4, .7, { ridge: 'x', slab: .08, res: 0, uv: 1.6 });
    for (const s of [-1, 1]) box(m.slate, x, 4.9, z + s * (d / 2 + .2), w + .4, .12, .09);
    cylinder(m.slate, x, row.h - .05, z, .05, w + .4, { axis: 'x', seg: 8, res: 8 });
    box(m.door, x + .24, 4.6, z + d / 2 + .018, .42, .53, .036);
    box(m.brass, x + .38, 4.6, z + d / 2 + .051, .025, .09, .03);
    for (let i = 0; i < 4; i++) box(m.metal, x - .5, 4.47 + i * .08, z + d / 2 + .025, .35, .03, .05);
    const tx = f.cx + f.bw * .27, tz = f.cz - .3;
    box(m.metal, tx, 4.31, tz, .54, .1, .54);
    cylinder(m.steel, tx, 4.63, tz, .24, .54, { seg: 10, res: 8 });
    for (const y of [4.42, 4.83]) cylinder(m.metal, tx, y, tz, .247, .03, { seg: 10, res: 8 });
    cylinder(m.steel, tx, 4.925, tz, .26, .05, { seg: 10, res: 8 });
    box(m.metal, tx + .28, 4.48, tz, .07, .27, .045);
  }
}

function window(m, x, y, z, w, h, angle, art) {
  local(x, y, z, angle, () => {
    const iw = w - .13, ih = h - .13;
    box(m.glass, 0, 0, .092, iw, ih, .024);
    // Opaque original jade glass remains flat; food is drawn behind it without reflection noise.
    atlas(m.display, 0, 0, .109, iw, ih, art);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - .0325), 0, .052, .065, h, .09);
      box(m.trim, 0, s * (h / 2 - .0325), .052, iw, .065, .09);
    }
    box(m.trim, 0, 0, .139, .035, ih, .024);
    for (const s of [-1, 1]) box(m.trim, s * (iw + .035) / 4, -.0475, .139, (iw - .035) / 2, .035, .024);
    box(m.trim, 0, -h / 2 - .005, .103, w + .09, .07, .19);
    box(m.trim, 0, h / 2 + .047, .04, w + .04, .075, .08);
  });
}

function door(m, f, row, labels) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C06 shop entrance must face +z');
  const h = 1.64, bottom = .18, top = bottom + h, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(m.wall, x + s * .415, 1, f.front + depth / 2, .07, h, depth);
    box(m.trim, x + s * .415, 1, z - .02, .07, h, .09);
  }
  box(m.trim, x, top - .04, f.front + depth / 2, .9, .08, depth + .04);
  // The door leaf's front surface is exactly the catalog interaction plane.
  box(m.door, x, .96, z - .03, .76, 1.56, .06);
  for (const dx of [-.23, 0, .23]) box(m.brass, x + dx, .96, z + .01, .018, 1.3, .016);
  box(m.brass, x, .3, z + .012, .64, .06, .016);
  for (const y of [.83, 1.02]) box(m.brass, x + .26, y, z + .035, .04, .03, .07);
  box(m.brass, x + .26, .925, z + .075, .026, .23, .035);
  box(m.stone, x, .04, z + .04, 1, .08, .34);
  box(m.trim, x, .115, z - .055, .92, .07, .26);
  box(m.stone, x, .165, f.front + depth / 2, .83, .03, depth);
  box(m.dark, x, .154, z - .055, .64, .008, .18);
  atlas(m.labels, x - .045, 1.43, z + .023, .43, .11, [0, 41, 256, 39]);
  box(m.metal, x + .59, 1.64, f.front + .06, .16, .21, .12);
  box(m.lamp, x + .59, 1.64, f.front + .13, .11, .13, .02);
  box(m.metal, x + .59, 1.765, f.front + .09, .2, .04, .18);
  box(m.door, x - .58, 1.66, f.front + .022, .29, .16, .044);
  atlas(m.labels, x - .58, 1.66, f.front + .049, .27, .14, [labels * 64, 0, 64, 40]);
}

function rearDoor(m, f) {
  local(f.rearX, 0, f.back, 180, () => {
    box(m.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(m.trim, s * .365, .965, .045, .08, 1.57, .08);
    box(m.trim, 0, 1.71, .045, .81, .08, .08);
    for (const dx of [-.195, 0, .195]) box(m.brass, dx, .905, .146, .018, 1.2, .016);
    box(m.brass, .21, .92, .183, .03, .18, .045);
    box(m.stone, 0, .06, .1, .88, .12, .23);
    box(m.trim, 0, .15, .065, .76, .06, .16);
    atlas(m.labels, 0, 1.92, .014, .58, .12, [0, 80, 256, 40]);
    box(m.metal, -.59, 1.75, .06, .17, .2, .12);
    box(m.lamp, -.59, 1.75, .13, .12, .13, .02);
  });
}

function canopy(m, f, row, sign) {
  const y = f.B ? 2.215 : 2.015, w = f.bw + (f.B ? .45 : .2), depth = f.B ? 1.35 : .9;
  const front = f.front + (f.B ? 1.325 : .88);
  if (f.B) {
    // Split the original L into adjoining slabs, retaining its complete depth and corner wrap.
    box(m.canopy, f.cx, y, f.front + .725, w, .13, 1.2);
    box(m.canopy, f.cx - .175, y, f.front + .05, f.bw + .1, .13, .15);
    box(m.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
    for (const s of [-1, 1]) box(m.post, f.cx + s * (w / 2 - .1), 1.075, row.d / 2 - .1, .1, 2.15, .1);
  } else box(m.canopy, f.cx, y, f.front + .43, w, .13, depth);
  const stripes = Math.floor(w / .32);
  box(m.canopy, f.cx, y - .0925, front - .016, w, .055, .02);
  for (let i = 0; i < stripes; i += 2) box(m.trim, f.cx - w / 2 + (i + .5) * w / stripes, y - .0925, front - .004, .09, .055, .008);
  if (f.B) {
    box(m.canopy, f.right + .509, y - .0925, f.cz, .02, .055, f.bd + .25);
    for (let z = f.back + .06; z < f.front + .06; z += .36) box(m.trim, f.right + .521, y - .0925, z, .008, .055, .09);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) {
    box(m.metal, f.cx + s * .57, (y + .065 + sy - .375) / 2, sz, .04, sy - .375 - y - .065, .04);
    box(m.metal, f.cx + s * .57, sy - .27, (sz + f.front) / 2, .04, .04, sz - f.front);
  }
  roundedBox(m.signBase, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  atlas(m.sign, f.cx, sy, sz + .051, 1.6, .69, [0, sign * 128, 512, 128], '+z', 512, 512);
}

function plant(m, x, z, size = 1, floor = 0) {
  cylinder(m.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(m.trim, x, floor + .245 * size, z, .14 * size, .035 * size, { seg: 8, res: 8 });
  cylinder(m.dark, x, floor + .266 * size, z, .115 * size, .009, { seg: 8, res: 8 });
  box(m.post, x, floor + .36 * size, z, .02, .2 * size, .02);
  for (const [dx, yy, angle] of [[-.065, .39, -28], [.065, .46, 28], [0, .55, -12]]) {
    const center = [x + dx * size, floor + yy * size, z];
    transform(roundedBox(yy > .5 ? m.leafLight : m.leaf, ...center, .2 * size, .1 * size, .15 * size, .035 * size, soft), { rotZ: angle, about: center });
  }
}

function street(m, f, kind) {
  // Retain the original golden round table and its two cream stools in front of the left window.
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  cylinder(m.post, x, .06, z, .23, .12, { seg: 12, res: 8 });
  cylinder(m.post, x, .36, z, .255, .54, { seg: 12, res: 8 });
  cylinder(m.wood, x, .665, z, .32, .07, { seg: 12, res: 8 });
  for (const s of [-1, 1]) {
    box(m.trim, x + s * .53, .395, z, .25, .05, .28);
    for (const dx of [-.08, .08]) box(m.trim, x + s * .53 + dx, .185, z, .045, .37, .2);
  }
  box(m.trim, x, .718, z, .36, .035, .23);
  box(m.food, x - .045, .78, z, .14, .09, .12);
  cylinder(m.trim, x + .12, .788, z, .045, .14, { seg: 8, res: 8 });
  box(m.brass, x + .12, .89, z, .014, .08, .014);

  const bx = f.wx[1], bz = f.front + .34, width = Math.min(1.05, f.ww * .8);
  for (const s of [-1, 1]) {
    box(m.metal, bx + s * width * .35, .18, bz, .055, .36, .28);
    box(m.metal, bx + s * width * .35, .53, bz - .1, .035, .4, .035);
  }
  for (let i = 0; i < 3; i++) box(m.wood, bx, .39, bz - .1 + i * .1, width, .055, .08);
  for (const y of [.55, .66]) box(m.wood, bx, y, bz - .12, width, .075, .035);
  plant(m, f.right - .14, f.front + .65, .95);

  const ax = f.left + .3, az = f.front + .51;
  const boardY = .34 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(m.wood, ax, boardY, az + s * .07, .36, .68, .035);
    transform(p, { rotX: -s * 12, about: [ax, boardY, az + s * .07] });
  }
  const p = atlas(m.labels, ax, boardY + .02, az + .0935, .3, .49, [kind * 85, 128, 85, 96]);
  transform(p, { rotX: -12, about: [ax, boardY, az + .07] });
  cylinder(m.brass, ax, boardY + .34 * Math.cos(Math.PI / 15), az, .012, .38, { axis: 'x', seg: 8, res: 8 });

  if (!f.B) {
    const z = f.sideZ[1];
    for (const s of [-1, 1]) box(m.metal, f.right + .06, .39, z + s * .21, .12, .045, .035);
    box(m.pot, f.right + .1, .49, z, .18, .15, .6);
    box(m.dark, f.right + .1, .57, z, .15, .012, .54);
    for (const dz of [-.18, 0, .18]) roundedBox(dz ? m.leaf : m.leafLight, f.right + .13, .63, z + dz, .15, .13, .14, .025, soft);
  }
}

function utilities(m, f) {
  // All services fit in the original overhang; brackets connect the condenser to the back wall.
  const ax = f.cx + .22 * f.bw, ay = f.B ? 2.85 : 1.93;
  local(ax, ay, f.back, 180, () => {
    for (const s of [-1, 1]) box(m.metal, s * .28, -.25, .09, .04, .05, .18);
    roundedBox(m.trim, 0, 0, .09, .79, .44, .16, .025, soft);
    cylinder(m.dark, -.16, 0, .18, .15, .012, { axis: 'z', seg: 12, res: 8 });
    cylinder(m.steel, -.16, 0, .193, .055, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(m.steel, -.16, i * .05, .203, .26, .012, .012);
    for (let i = 0; i < 5; i++) box(m.metal, .23, -.13 + i * .065, .178, .18, .016, .012);
    box(m.trim, .44, -.28, .025, .035, .56, .05);
  });
  box(m.metal, f.cx, f.top - .04, f.back - .075, f.bw + .13, .07, .12);
  for (const x of [f.left + .1, f.right - .1]) {
    cylinder(m.metal, x, (f.top + .1) / 2, f.back - .07, .03, f.top - .1, { seg: 8, res: 8 });
    for (let y = .4; y < f.top; y += 1.3) box(m.steel, x, y, f.back - .035, .08, .04, .07);
    box(m.metal, x, .11, f.back - .105, .06, .07, .13);
    box(m.metal, x, f.top - .03, f.back - .115, .06, .07, .23);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + .65 + i * .38, z = f.back - .105;
    box(i ? m.canopy : m.door, x, .23, z, .29, .46, .18);
    box(m.metal, x, .48, z, .32, .04, .2);
    atlas(m.labels, x, .28, z - .097, .24, .065, [0, 226, 128, 30], '-z');
  }
}

function upperWindowBox(m, f, x, flowers) {
  const z = f.front + .12, y = 3.035;
  // The brackets meet the wall and support a shallow planter under the original sill.
  for (const s of [-1, 1]) box(m.metal, x + s * .26, y - .07, f.front + .065, .035, .045, .13);
  box(m.pot, x, y, z, .72, .16, .23);
  box(m.trim, x, y + .085, z, .75, .03, .25);
  box(m.dark, x, y + .105, z, .65, .012, .18);
  for (const dx of [-.22, 0, .22]) {
    roundedBox(dx ? m.leaf : m.leafLight, x + dx, y + .17, z, .19, .15, .14, .025, soft);
    if (flowers) box(m.lamp, x + dx, y + .255, z, .07, .06, .07);
  }
}

export default async function make(row) {
  const B = row.h > 4, kind = row.short.includes('-01-') ? 0 : row.short.includes('-02-') ? 1 : 2;
  const sign = B ? 2 : kind === 2 ? 3 : kind, f = form(row, B);
  const materials = [], m = {};
  const add = (name, color, extra = {}) => m[name] = materials.push({ name, color, ...extra }) - 1;
  const walls = [[.91, .79, .56, 1], [.9, .77, .52, 1], [.92, .8, .59, 1]];
  add('wall', B ? [.93, .78, .54, 1] : walls[kind]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.64, .565, .405, 1]);
  add('roof', [.1221, .1779, .2016, 1], { texture: 2 }); add('slate', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('door', B ? [.075, .15, .23, 1] : kind === 2 ? [.16, .285, .2, 1] : [.1384, .2623, .227, 1]);
  add('post', [.6172, .402, .1651, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('brass', rgb(P.brass, .75)); add('steel', rgb(P.steel, .4)); add('metal', rgb(P.charcoal, .35));
  add('dark', rgb(P.charcoal, .22)); add('lamp', rgb(P.butter)); add('pot', rgb(P.clay, .68));
  add('clay', [.5089, .2874, .2016, 1]); add('leaf', rgb(P.sage, .4)); add('leafLight', rgb(P.mint, .52));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('brick', [1, 1, 1, 1], { texture: 5 });
  add('food', rgb(kind === 2 ? P.brass : kind === 1 ? P.clay : P.butter, .78));
  add('signBase', [.1384, .2623, .227, 1]); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('display', [1, 1, 1, 1], { texture: 4 });

  box(m.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(m.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  // Texture is restricted to the low skirt; the broad plaster walls stay flat coloured.
  box(m.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.6 });
  roofs(m, f, row); canopy(m, f, row, sign);
  const art = kind === 0 ? [0, 0, 128, 128] : kind === 1 ? [128, 0, 128, 128] : [0, 128, 128, 128];
  for (const x of f.wx) window(m, x, 1.155, f.front, f.ww, 1.21, 0, art);
  for (const z of f.sideZ) window(m, f.right, 1.14, z, .78, .98, 90, [128, 128, 128, 128]);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) window(m, x, 3.555, f.front, .2 * f.bw + .13, .75, 0, [128, 128, 128, 128]);
    upperWindowBox(m, f, f.wx[0], false);
    upperWindowBox(m, f, f.wx[1], true);
  }
  door(m, f, row, sign); rearDoor(m, f); street(m, f, kind); utilities(m, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
