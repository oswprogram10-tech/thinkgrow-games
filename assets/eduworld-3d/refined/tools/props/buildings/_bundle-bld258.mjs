import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld258-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };
const unit = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

// Measured C18 plan: retain the front recess, 1.10 m canopy, 10 cm posts,
// 10 cm parapets, dome radius, and B's complete off-centre rooftop room.
export function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.35, z = -.425;
  return { bw, bd, z, front: z + bd / 2, back: z - bd / 2,
    top: B ? 5.38 : 3.98, canopyW: .75 * bw, shopW: .65 * bw,
    room: [-.18 * bw, -.625, .55 * bw, .7 * bd] };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((n, k) => n - a[k]), v = vertices[2].map((n, k) => n - a[k]);
  const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8, half = false) {
  const rings = half ? 6 : 4, positions = [], normals = [], uvs = [], indices = [];
  for (let r = 0; r <= rings; r++) {
    const a = (half ? 0 : -Math.PI / 2) + r / rings * (half ? Math.PI / 2 : Math.PI);
    for (let s = 0; s <= seg; s++) {
      const b = s / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...unit([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(s / seg, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
    const k = r * (seg + 1) + s;
    indices.push(k, k + seg + 1, k + seg + 2, k, k + seg + 2, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, half ? y : y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, facing, draw) {
  const start = allParts().length;
  draw();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function window(M, x, y, z, w, h, facing = '+z', planted = false) {
  local(x, y, z, facing, () => {
    box(M.glass, 0, 0, .035, w - .14, h - .14, .028);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .035), 0, .045, .07, h, .09);
      box(M.trim, 0, s * (h / 2 - .035), .045, w - .14, .07, .09);
      box(M.curtain, s * (w / 2 - .115), .02, .058, .065, h - .18, .012);
    }
    box(M.trim, 0, 0, .082, .035, h - .14, .035);
    box(M.trim, 0, -h / 2 - .02, .065, w + .08, .06, .18);
    if (planted) {
      box(M.clay, w * .24, -h / 2 + .14, .078, .15, .15, .025);
      ellipsoid(M.leaf, w * .24, -h / 2 + .3, .078, .12, .13, .019, 6);
    }
  });
}

function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.dark, 0, 0, .035, .15, .25, .07);
    box(M.lamp, 0, 0, .082, .1, .17, .024);
    box(M.dark, 0, .135, .061, .21, .035, .125);
  });
}

function roof(M, f, row, B) {
  box(M.roof, 0, f.top + .065, f.z, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.parapet, s * (row.w / 2 - .05), f.top + .14, f.z, .1, .28, f.bd + .4);
    box(M.parapet, 0, f.top + .14, f.z + s * (f.bd + .4) / 2, row.w - .1, .28, .1);
  }
  if (B) {
    const [x, z, w, d] = f.room, hw = (w + .4) / 2, hd = (d + .4) / 2, e = 6.7;
    box(M.plinth, x, 5.52, z, w + .15, .16, d + .15);
    box(M.upper, x, 6.15, z, w, 1.1, d);
    const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
    const rl = [x - hw / 2, row.h, z], rr = [x + hw / 2, row.h, z];
    face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.roof, x, e, z + s * hd, w + .4, .12, .1);
      box(M.roof, x + s * hw, e, z, .1, .12, d + .4);
    }
    box(M.roof, x, row.h - .018, z, hw, .036, .065);
    for (const s of [-1, 1]) window(M, x + s * w * .24, 6.14, z + d / 2 + .004, 1.04, .58);
    window(M, x, 6.14, z - d / 2 - .004, 1.2, .56, '-z');
  } else {
    ellipsoid(M.glass, 0, 4.1, f.z, 1.3, row.h - 4.1, 1.3, 24, true);
    cylinder(M.pipe, 0, 4.115, f.z, 1.305, .03, { seg: 24, res: 10 });
  }
  // Keep service equipment lower than the original roof landmark.
  const x = f.bw * .31, z = f.z - .95, y = f.top + .13;
  for (const s of [-1, 1]) box(M.dark, x + s * .35, y + .04, z, .07, .08, .60);
  roundedBox(M.steel, x, y + .24, z, .96, .32, .60, .025, soft);
  for (let i = 0; i < 6; i++) box(M.dark, x - .34 + i * .137, y + .24, z + .31, .045, .20, .018);
  cylinder(M.dark, x, y + .412, z, .20, .024, { seg: 12, res: 10 });
  cylinder(M.steel, x, y + .43, z, .075, .012, { seg: 8, res: 10 });
}

function electronics(M, x, z, w, B, right) {
  box(M.wood, x, .51, z + .113, w, .065, .07);
  if (!right) {
    box(M.dark, x - .13, 1.15, z + .104, w * .67, .63, .038);
    box(M.screen, x - .13, 1.15, z + .128, w * .61, .53, .012);
    box(M.mint, x - .13, 1.055, z + .139, w * .56, .12, .008);
    box(M.butter, x - w * .23, 1.30, z + .139, .11, .11, .008);
    box(M.steel, x - .13, .705, z + .112, .06, .265, .028);
    box(M.dark, x - .13, .56, z + .116, .40, .035, .045);
    box(M.navy, x + w * .40, .9425, z + .107, .22, .8, .042);
    for (const yy of [.86, 1.13]) cylinder(M.dark, x + w * .40, yy, z + .138, .067, .018, { axis: 'z', seg: 10, res: 10 });
    box(M.wood, x, 1.60, z + .104, w, .04, .055);
    for (let i = 0; i < 3; i++) {
      const xx = x + (i - 1) * w * .29;
      box(B ? M.mint : M.blush, xx, 1.77, z + .106, .28, .30, .035);
      box(M.trim, xx, 1.78, z + .129, .20, .18, .012);
    }
  } else {
    const fridge = x - w * .27;
    roundedBox(M.trim, fridge, 1.1025, z + .108, .49, 1.12, .047, .018, soft);
    box(M.steel, fridge, 1.28, z + .138, .45, .025, .012);
    for (const yy of [.98, 1.46]) box(M.brass, fridge + .145, yy, z + .151, .025, .18, .016);
    roundedBox(B ? M.mint : M.steel, x + w * .25, .8625, z + .108, .65, .64, .048, .018, soft);
    cylinder(M.dark, x + w * .25, .85, z + .142, .20, .018, { axis: 'z', seg: 12, res: 10 });
    cylinder(M.glass, x + w * .25, .85, z + .156, .145, .010, { axis: 'z', seg: 12, res: 10 });
    box(M.dark, x + w * .29, 1.12, z + .139, .30, .04, .014);
    box(M.wood, x + w * .2, 1.46, z + .108, w * .55, .04, .065);
    for (let i = 0; i < 2; i++) box(B ? M.navy : M.clay, x + .03 + i * .36, 1.59, z + .108, .25, .22, .045);
  }
}

function furniture(M, x, z, w, B, right) {
  box(M.wood, x, .48, z + .113, w, .065, .07);
  if (!right) {
    const fabric = B ? M.navy : M.clay, sw = w * .83;
    roundedBox(fabric, x, .88, z + .108, sw, .55, .04, .025, soft);
    for (const s of [-1, 1]) {
      roundedBox(fabric, x + s * sw * .44, .78, z + .139, .16, .33, .05, .018, soft);
      box(M.wood, x + s * sw * .36, .56, z + .112, .07, .11, .034);
      roundedBox(B ? M.butter : M.blush, x + s * sw * .22, .87, z + .139, .29, .22, .035, .015, soft);
    }
    box(M.wood, x, .72, z + .148, sw * .72, .045, .025);
    box(M.wood, x, 1.40, z + .106, w, .045, .05);
    for (const s of [-1, 1]) {
      box(M.brass, x + s * w * .27, 1.62, z + .112, .024, .38, .024);
      box(M.brass, x + s * w * .27, 1.435, z + .111, .24, .025, .035);
      const shade = box(M.butter, x + s * w * .27, 1.81, z + .119, .36, .23, .038);
      transform(shade, { rotZ: s * 4, about: [x + s * w * .27, 1.81, z + .119] });
    }
  } else {
    box(M.wood, x, .99, z + .124, w * .68, .075, .055);
    for (const s of [-1, 1]) {
      box(M.wood, x + s * w * .22, .735, z + .114, .065, .445, .035);
      box(B ? M.clay : M.mint, x + s * w * .38, .96, z + .107, .28, .49, .032);
      box(M.wood, x + s * w * .38, .72, z + .137, .31, .055, .035);
      for (const dx of [-.10, .10]) box(M.wood, x + s * w * .38 + dx, .6025, z + .113, .035, .18, .026);
    }
    box(M.wood, x, 1.3575, z + .11, w * .68, .065, .07);
    box(M.wood, x, 1.63, z + .11, w * .6, .48, .045);
    for (const s of [-1, 1]) box(M.brass, x + s * w * .07, 1.63, z + .143, .016, .09, .018);
    box(M.trim, x, 1.63, z + .137, .024, .45, .012);
  }
}

function shopfront(M, f, row, B, furnitureShop, index) {
  const z = f.front;
  // Original flat, opaque jade glass. The shallow goods sit in the display recess,
  // behind the projecting 7 cm framework; there is no coplanar glass/frame surface.
  box(M.glass, 0, 1.73, z + .07, f.shopW, 3.1, .08);
  for (let i = -2; i <= 2; i++) {
    const h = i ? 3.1 : 1.16, y = i ? 1.73 : 2.70;
    box(M.trim, i * f.bw * .15, y, z + .13, .07, h, .07);
  }
  for (const y of [.215, 2.19, 3.245]) box(M.trim, 0, y, z + .13, f.shopW + .06, .07, .07);
  box(M.trim, 0, .18, z + .13, f.shopW + .16, .08, .18);
  for (const s of [-1, 1]) {
    const x = s * f.bw * .22, w = f.bw * .22;
    if (furnitureShop) furniture(M, x, z, w, B, s > 0);
    else electronics(M, x, z, w, B, s > 0);
    box(M.trim, x, .405, z + .129, .51, .13, .028);
    atlas(M.labels, x, .405, z + .149, .46, .10, '+z', [furnitureShop ? 86 : 0, 155, 84, 26]);
  }
  const signW = 3.55;
  roundedBox(M.accent, 0, 2.975, z + .137, signW, .75, .11, .022, soft);
  atlas(M.sign, 0, 2.975, z + .198, signW - .08, .66, '+z', [0, index * 64, 512, 64], 512, 256);
  for (const s of [-1, 1]) box(M.accent, s * .98, 2.975, z + .065, .07, .18, .13);
  if (B) for (const x of [-f.bw * .26, 0, f.bw * .26]) window(M, x, 4.42, z + .004, 1.32, .78, '+z', true);

  box(M.canopy, 0, 2.365, z + .55, f.canopyW, .13, 1.10);
  for (const s of [-1, 1]) {
    const x = s * (f.canopyW / 2 - .10), edge = row.d / 2 - .1;
    box(M.post, x, 1.15, edge, .10, 2.3, .10);
    box(M.brass, x, .05, edge, .11, .10, .11);
    box(M.post, x, 2.24, z + .55, .1, .10, 1.0);
  }
  for (let i = 0; i < 18; i++) box(M.trim, -f.canopyW / 2 + (i + .5) * f.canopyW / 18, 2.354, row.d / 2 - .004, .055, .084, .008);
  for (const s of [-1, 1]) {
    box(M.dark, s * f.canopyW * .25, 2.28, z + .35, .58, .04, .16);
    box(M.lamp, s * f.canopyW * .25, 2.253, z + .35, .48, .014, .10);
  }
}

function entry(M, f, row, index) {
  const x = row.entrance?.x ?? 0, z = f.front + .155;
  // All supplied entrance markers are .20 m outside the footprint. Preserve the
  // original recessed door on that +z approach axis, with steps to the boundary.
  for (const s of [-1, 1]) box(M.trim, x + s * .465, 1.12, z, .07, 1.88, .09);
  box(M.trim, x, 2.025, z, .86, .07, .09);
  box(M.door, x, 1.08, z + .025, .86, 1.8, .065);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .21, 1.47, z + .068, .24, .72, .018);
    box(M.brass, x + s * .31, 1.09, z + .093, .023, .27, .027);
    for (const y of [.975, 1.205]) box(M.brass, x + s * .31, y, z + .078, .028, .025, .042);
    box(M.door, x + s * .21, .33, z + .067, .37, .17, .018);
  }
  box(M.brass, x, 1.095, z + .08, .024, 1.7, .02);
  box(M.plinth, x, .03, f.front + .875, 1.06, .06, .45);
  box(M.plinth, x, .06, f.front + .55, 1.02, .12, .40);
  box(M.trim, x, .09, f.front + .29, .98, .18, .32);
  box(M.dark, x, .185, f.front + .28, .75, .01, .19);
  atlas(M.labels, x, 1.85, z + .10, .44, .124, '+z', [0, 40, 128, 36]);
  lamp(M, x - .69, 1.83, f.front + .015);
  const nx = -f.shopW / 2 - .42;
  box(M.accent, nx, 1.88, f.front + .03, .43, .22, .06);
  atlas(M.labels, nx, 1.88, f.front + .066, .39, .18, '+z', [index * 64, 0, 64, 38]);
}

function plant(M, x, z, s = 1) {
  cylinder(M.clay, x, .15 * s, z, .18 * s, .3 * s, { seg: 8, res: 10 });
  cylinder(M.trim, x, .29 * s, z, .19 * s, .04 * s, { seg: 8, res: 10 });
  box(M.wood, x, .43 * s, z, .032, .32 * s, .032);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .09 * s, (.49 + i % 2 * .13) * s,
      z + Math.sin(a) * .07 * s, .16 * s, .16 * s, .11 * s, 6);
  }
}

function bench(M, x, z, w = 1.25) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .35, .2, z, .07, .4, .32);
    box(M.dark, x + s * w * .35, .52, z - .12, .045, .45, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .12 + i * .11, w, .05, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .61 + i * .1, z - .14, w, .075, .035);
}

function saleBoard(M, x, z, furnitureShop) {
  const cy = .36 * Math.cos(Math.PI / 15) + .02 * Math.sin(Math.PI / 15) + .00001;
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, cy, z + s * .08, .50, .72, .04);
    transform(p, { rotX: -s * 12, about: [x, cy, z + s * .08] });
  }
  const p = atlas(M.labels, x, cy + .04, z + .104, .43, .46, '+z', [furnitureShop ? 128 : 0, 80, 128, 72]);
  transform(p, { rotX: -12, about: [x, cy, z + .08] });
  box(M.brass, x, .12, z, .42, .025, .34);
}

function service(M, f, B, furnitureShop) {
  const x = -f.bw * .26, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .445, 1.12, z - .04, .07, 1.88, .08);
  box(M.trim, x, 2.025, z - .04, .96, .07, .08);
  box(M.door, x, 1.075, z - .065, .82, 1.79, .065);
  box(M.brass, x - .27, 1.06, z - .114, .03, .23, .034);
  for (const y of [.96, 1.16]) box(M.brass, x - .27, y, z - .10, .035, .025, .04);
  box(M.plinth, x, .06, z - .12, 1.02, .12, .24);
  box(M.trim, x, .15, z - .07, .88, .06, .14);
  atlas(M.labels, x, 2.22, z - .009, .77, .21, '-z', [128, 40, 128, 36]);
  lamp(M, x + .66, 1.81, z + .002, '-z');
  window(M, f.bw * .13, 2.32, z - .004, 1.60, .87, '-z', true);
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .15), top = f.top + .14;
    cylinder(M.pipe, px, (top + .16) / 2, z - .07, .037, top - .16, { seg: 8, res: 10 });
    for (let y = .5; y < top; y += 1.2) box(M.dark, px, y, z - .04, .10, .035, .08);
    cylinder(M.pipe, px, .16, z - .11, .037, .1, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.bw * .34 + i * .38;
    box(i ? M.navy : M.canopy, bx, .24, z - .12, .3, .48, .21);
    box(M.dark, bx, .495, z - .12, .32, .04, .22);
    atlas(M.labels, bx, .29, z - .232, .23, .08, '-z', [i * 85, 220, 85, 36]);
  }
  const ax = f.bw / 2, az = f.z + .10, ay = B ? 3.0 : 2.06;
  for (const s of [-1, 1]) box(M.dark, ax + .10, ay - .265, az + s * .27, .20, .05, .04);
  roundedBox(M.trim, ax + .11, ay, az, .20, .49, .78, .025, soft);
  cylinder(M.dark, ax + .217, ay, az + .12, .17, .014, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, ax + .228, ay, az + .12, .061, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.steel, ax + .216, ay - .15 + i * .07, az - .23, .015, .025, .16);
  box(M.pipe, ax + .035, ay - .45, az - .31, .045, .44, .045);
  atlas(M.labels, f.bw * .32, 1.55, z - .009, .90, .225, '-z', [furnitureShop ? 128 : 0, 184, 128, 32]);
}

export default async function make(row) {
  const furnitureShop = row.short.includes('-08-'), B = row.h > 6, index = (furnitureShop ? 2 : 0) + (B ? 1 : 0);
  const f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? rgb(furnitureShop ? [244, 227, 197] : [241, 225, 190]) : [.9473, .8714, .7084, 1]);
  add('upper', [.9473, .8714, .7084, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('parapet', [.8632, .7758, .6038, 1]); add('roof', [.1221, .1779, .2016, 1]);
  add('glass', [.3467, .624, .5583, 1]); add('canopy', [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('plinth', [.5776, .521, .4125, 1]);
  const accent = furnitureShop ? B ? [.13, .26, .19, 1] : [.27, .13, .09, 1] : B ? [.10, .17, .29, 1] : [.1384, .2623, .227, 1];
  add('accent', accent); add('door', accent);
  add('brass', rgb(P.brass, .74)); add('steel', rgb(P.steel, .52)); add('dark', rgb(P.charcoal, .43));
  add('pipe', rgb(P.teal, .57)); add('curtain', rgb(B ? P.lilac : P.peach)); add('lamp', rgb(P.butter));
  add('leaf', rgb(P.sage, .42)); add('leafLight', rgb(P.mint, .59)); add('screen', rgb(B ? P.sky : P.teal, .55));
  for (const name of ['clay', 'blush', 'navy', 'butter', 'mint']) add(name, rgb(P[name], name === 'navy' ? .65 : 1));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('brick', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });

  box(M.plinth, 0, .10, f.z, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (f.top + .18) / 2, f.z, f.bw, f.top - .18, f.bd, { res: 1.4 });
  box(M.brick, 0, .30, f.z, f.bw + .012, .24, f.bd + .012, { uv: 1.5 });
  roof(M, f, row, B); shopfront(M, f, row, B, furnitureShop, index); entry(M, f, row, index);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 + .004), facing = s > 0 ? '+x' : '-x';
    for (const z of [f.z - f.bd * .23, f.z + f.bd * .27]) window(M, x, B ? 4.26 : 2.08, z, 1.18, .93, facing, true);
  }
  service(M, f, B, furnitureShop);
  plant(M, -f.canopyW / 2 + .32, f.front + .54, B ? 1.06 : .90);
  plant(M, f.canopyW / 2 - .30, f.front + .57, .76);
  bench(M, f.bw * .21, f.front + .64, furnitureShop ? 1.40 : 1.20);
  saleBoard(M, -f.bw * .17, f.front + .66, furnitureShop);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
