import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld257-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const unit = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

// These four originals have identical plan rules. Dimensions include the roof
// trim at the sides/back and the original 1.10 m canopy at the front.
function form(row) {
  const B = row.h > 6, bw = row.w - .5, bd = row.d - 1.35;
  return { B, bw, bd, z: -.425, front: row.d / 2 - 1.1, back: -row.d / 2 + .25,
    top: B ? 5.38 : 3.98, canopyW: bw * .75, glassW: bw * .65,
    room: [-bw * .18, -.625, bw * .55, bd * .7] };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((n, k) => n - a[k]);
  const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function dome(material, x, y, z, rx, ry, rz, rings = 5, seg = 20) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let r = 0; r <= rings; r++) {
    const a = r / rings * Math.PI / 2;
    for (let s = 0; s <= seg; s++) {
      const b = s / seg * Math.PI * 2, nx = Math.cos(a) * Math.cos(b), ny = Math.sin(a), nz = Math.cos(a) * Math.sin(b);
      positions.push(x + rx * nx, y + ry * ny, z + rz * nz);
      normals.push(...unit([nx / rx, ny / ry, nz / rz])); uvs.push(s / seg, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
    const k = r * (seg + 1) + s;
    indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f, row) {
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 6.7;
  box(M.plinth, x, 5.52, z, w + .15, .16, d + .15);
  box(M.upper, x, 6.15, z, w, 1.1, d);
  const fl = [x - rw / 2, e, z + rd / 2], fr = [x + rw / 2, e, z + rd / 2];
  const bl = [x - rw / 2, e, z - rd / 2], br = [x + rw / 2, e, z - rd / 2];
  const rl = [x - rw / 4, row.h, z], rr = [x + rw / 4, row.h, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, x, e, z + s * rd / 2, rw, .12, .1);
    box(M.roof, x + s * rw / 2, e, z, .1, .12, rd);
  }
  // Small access windows belong to the full rooftop chamber, below its cap.
  box(M.trim, x, 6.14, z + d / 2 + .026, 1.08, .55, .052);
  box(M.glass, x, 6.14, z + d / 2 + .058, .94, .41, .016);
  box(M.trim, x, 6.14, z + d / 2 + .074, .045, .41, .025);
}

function shell(M, f, row) {
  box(M.plinth, 0, .1, f.z, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.z, f.bw, f.top - .18, f.bd);
  // Quiet masonry skirt only; all large painted wall planes stay flat colour.
  box(M.brick, 0, .29, f.z, f.bw + .012, .22, f.bd + .012, { uv: 1.6 });
  box(M.roof, 0, f.top + .065, f.z, row.w - .1, .13, row.d - .95);
  for (const s of [-1, 1]) {
    box(M.trim, s * (row.w / 2 - .05), f.top + .14, f.z, .1, .28, row.d - .95);
    box(M.trim, 0, f.top + .14, f.z + s * ((row.d - .95) / 2), row.w - .1, .28, .1);
  }
  if (f.B) hipRoof(M, f, row);
  else dome(M.glass, 0, 4.1, f.z, 1.3, row.h - 4.1, 1.3);
}

function display(M, x, y, z, width, shop, alternate) {
  const colors = [M.clay, M.sky, M.butter, M.mint, M.blush];
  for (let r = 0; r < 2; r++) {
    box(M.wood, x, y + r * .45, z, width, .045, .1);
    const n = shop ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const xx = x + (i - (n - 1) / 2) * width / (n + .3), h = shop ? .17 + (i % 2) * .06 : .24;
      box(colors[(i + r + alternate) % colors.length], xx, y + r * .45 + h / 2 + .024, z + .015, width / (n + 1.4), h, .07);
      box(M.cream, xx, y + r * .45 + h * .48, z + .055, width / (n + 1.4) * .7, .035, .008);
    }
  }
}

function storefront(M, f, row, shop) {
  const z = f.front, gw = f.glassW;
  box(M.glass, 0, 1.73, z + .07, gw, 3.1, .08);
  // Match the original 7 cm mullions; rails are offset from the glass faces.
  for (const x of [-.3, -.15, 0, .15, .3].map(v => v * f.bw)) box(M.trim, x, 1.73, z + .13, .07, 3.1, .07);
  for (const y of [.215, 3.245]) box(M.trim, 0, y, z + .13, gw + .07, .07, .07);
  for (const x of [-1, 1].map(s => s * f.bw * .23)) display(M, x, .56, z + .13, f.bw * .135, shop, x < 0 ? 0 : 2);
  // Retain the original solid green slab, its full depth and both slim posts.
  box(M.canopy, 0, 2.365, z + .55, f.canopyW, .13, 1.1);
  for (const s of [-1, 1]) box(M.post, s * (f.canopyW / 2 - .1), 1.15, z + 1, .1, 2.3, .1);
  const n = Math.ceil(f.canopyW / .48);
  for (let i = 0; i < n; i++) box(M.cream, -f.canopyW / 2 + (i + .5) * f.canopyW / n, 2.433, z + 1.015, .075, .006, .16);
  cylinder(M.canopy, 0, 2.3, z + 1.07, .025, f.canopyW - .12, { axis: 'x', seg: 8, res: 10 });
  const sy = 2.975, sw = shop ? 2.8 : 3.25;
  box(M.door, 0, sy, z + .12, sw + .1, .75, .09);
  const line = (shop ? 2 : 0) + (f.B ? 1 : 0);
  atlas(M.sign, 0, sy, z + .169, sw, .64, '+z', [0, line * 64, 512, 64], 512, 256);
  // Door remains centred on the original facade and faces the catalog approach.
  for (const s of [-1, 1]) box(M.trim, row.entrance.x + s * .45, 1.185, z + .16, .07, 2.01, .1);
  box(M.trim, row.entrance.x, 2.155, z + .16, .97, .07, .1);
  box(M.door, row.entrance.x, 1.15, z + .205, .82, 1.94, .06);
  for (const s of [-1, 1]) {
    box(M.glass, row.entrance.x + s * .19, 1.45, z + .241, .25, 1.12, .012);
    box(M.brass, row.entrance.x + s * .095, 1.02, z + .269, .022, .27, .035);
  }
  box(M.brass, row.entrance.x, .52, z + .24, .81, .075, .013);
  box(M.plinth, row.entrance.x, .04, z + .59, 1.06, .08, .9);
  box(M.trim, row.entrance.x, .125, z + .32, .96, .09, .42);
  box(M.dark, row.entrance.x, .174, z + .3, .71, .008, .27);
  atlas(M.labels, row.entrance.x, .69, z + .244, .68, .106, '+z', [0, 96, 256, 40]);
  atlas(M.labels, -gw / 2 - .31, 1.92, z + .008, .37, .14, '+z', [shop ? 128 : 0, f.B ? 48 : 0, 128, 48]);
  for (const x of [-.65, .65]) {
    box(M.dark, x, 2.05, z + .07, .14, .21, .14);
    box(M.lamp, x, 2.05, z + .147, .105, .135, .022);
    box(M.dark, x, 2.17, z + .11, .18, .03, .2);
  }
}

function pane(M, x, y, z, w, h, side = '+x') {
  const start = allParts().length;
  box(M.glass, 0, 0, .033, w, h, .025);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 + .025), 0, .055, .05, h + .1, .07);
    box(M.trim, 0, s * (h / 2 + .025), .055, w, .05, .07);
  }
  box(M.trim, 0, 0, .065, .035, h, .05);
  box(M.trim, 0, -h / 2 - .075, .085, w + .18, .05, .17);
  for (const s of [-1, 1]) box(M.cream, s * (w / 2 - .08), 0, .05, .08, h - .07, .016);
  const rotY = side === '+x' ? 90 : side === '-x' ? -90 : side === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .17 * scale, .3 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, .29 * scale, z, .185 * scale, .045 * scale, { seg: 8, res: 10 });
  box(M.wood, x, .49 * scale, z, .025, .4 * scale, .025);
  for (const [dx, dy, dz] of [[-.09, .47, 0], [.09, .5, .025], [0, .64, -.015]])
    dome(M.leaf, x + dx * scale, dy * scale, z + dz * scale, .15 * scale, .16 * scale, .12 * scale, 2, 8);
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .35, .2, z, .065, .4, .32);
    box(M.dark, x + s * w * .35, .57, z - .13, .045, .45, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .43, z - .11 + i * .1, w, .06, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .66 + i * .105, z - .15, w, .075, .04);
}

function cart(M, x, z) {
  for (const s of [-1, 1]) {
    cylinder(M.steel, x, .1, z + s * .2, .018, .54, { axis: 'x', seg: 6, res: 10 });
    for (const t of [-1, 1]) cylinder(M.dark, x + t * .255, .085, z + s * .2, .085, .035, { axis: 'x', seg: 8, res: 10 });
    box(M.steel, x + s * .22, .375, z, .025, .55, .025);
    box(M.steel, x, .17, z + s * .2, .5, .035, .035);
    box(M.steel, x, .65, z + s * .22, .56, .025, .025);
    box(M.steel, x, .98, z + s * .22, .56, .025, .025);
    for (const yy of [.65, .98]) box(M.steel, x + s * .28, yy, z, .025, .025, .46);
    for (const zz of [-.15, 0, .15]) box(M.steel, x + s * .28, .815, z + zz, .02, .33, .015);
    box(M.steel, x + s * .23, .77, z - .27, .025, .56, .025);
  }
  for (let i = 0; i < 5; i++) {
    const xx = x - .23 + i * .115;
    box(M.steel, xx, .815, z + .22, .015, .33, .02);
    box(M.steel, xx, .815, z - .22, .015, .33, .02);
    box(M.steel, xx, .65, z, .015, .02, .44);
  }
  cylinder(M.door, x, 1.055, z - .27, .027, .56, { axis: 'x', seg: 8, res: 10 });
  box(M.canopy, x, .84, z + .239, .23, .13, .014);
}

function smallDisplayBoard(M, x, z) {
  const h = .74, t = .035, angle = 12, a = angle * Math.PI / 180;
  const y = (h * Math.cos(a) + t * Math.sin(a)) / 2;
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .1, .52, h, t);
    transform(p, { rotX: -s * angle, about: [x, y, z + s * .1] });
  }
  const p = atlas(M.labels, x, y + .055, z + .121, .45, .17, '+z', [128, 176, 128, 48]);
  transform(p, { rotX: -angle, about: [x, y, z + .1] });
  box(M.brass, x, .14, z, .4, .025, .27);
  cylinder(M.brass, x, y + h / 2 * Math.cos(a), z, .025, .55, { axis: 'x', seg: 8, res: 10 });
}

function deliveryShutter(M, f) {
  const x = f.bw * .13, z = f.back;
  box(M.trim, x, 1.32, z - .035, 2.12, 2.28, .07);
  box(M.steel, x, 1.32, z - .077, 1.96, 2.1, .028);
  for (let i = 0; i < 11; i++) box(M.pipe, x, .38 + i * .185, z - .097, 1.94, .022, .012);
  box(M.dark, x, .57, z - .112, .25, .035, .02);
  box(M.trim, x, 2.51, z - .065, 2.17, .16, .13);
  box(M.plinth, x, .065, z - .12, 2.2, .13, .24);
  atlas(M.labels, x, 2.78, z - .008, .65, .13, '-z', [128, 224, 128, 32]);
}

function rearAndUtilities(M, f, shop) {
  const z = f.back, x = -f.bw * .28;
  box(M.trim, x, 1.19, z - .04, .97, 2.02, .08);
  box(M.door, x, 1.16, z - .095, .81, 1.91, .05);
  box(M.glass, x, 1.66, z - .126, .57, .56, .012);
  box(M.brass, x + .26, 1.06, z - .145, .025, .22, .025);
  box(M.plinth, x, .065, z - .115, 1.08, .13, .23);
  box(M.trim, x, .16, z - .075, .92, .06, .15);
  atlas(M.labels, x, 2.34, z - .008, .86, .135, '-z', [0, 136, 256, 40]);
  box(M.dark, x - .7, 2.05, z - .05, .18, .25, .1);
  box(M.lamp, x - .7, 2.05, z - .109, .11, .15, .018);
  if (!shop) deliveryShutter(M, f);
  else {
    pane(M, f.bw * .09, 1.7, z, 1.55, .95, '-z');
    box(M.trim, f.bw * .32, 1.55, z - .044, .47, .65, .088);
    box(M.steel, f.bw * .32, 1.55, z - .095, .37, .55, .024);
    box(M.dark, f.bw * .32 - .12, 1.55, z - .115, .018, .15, .018);
  }
  const acx = -f.bw / 2, acz = .5, acy = f.B ? 3.68 : 2.78;
  for (const s of [-1, 1]) box(M.dark, acx - .1, acy - .28, acz + s * .31, .2, .04, .045);
  roundedBox(M.cream, acx - .12, acy, acz, .22, .5, .85, .025, { seg: 1, res: 10 });
  cylinder(M.dark, acx - .237, acy, acz - .13, .18, .012, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, acx - .242, acy, acz - .13, .067, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.steel, acx - .235, acy - .15 + i * .075, acz + .24, .015, .022, .18);
  box(M.pipe, acx - .025, acy - .43, acz + .34, .05, .42, .04);
  for (const s of [-1, 1]) {
    const xx = s * (f.bw / 2 - .13);
    cylinder(M.pipe, xx, (f.top + .14) / 2, z - .07, .035, f.top - .14, { seg: 8, res: 10 });
    for (const yy of [.42, f.top * .51, f.top - .22]) box(M.dark, xx, yy, z - .037, .1, .04, .074);
    cylinder(M.pipe, xx, .14, z - .105, .035, .14, { axis: 'z', seg: 8, res: 10 });
    box(M.pipe, xx, f.top + .015, z - .07, .07, .13, .07);
    cylinder(M.pipe, xx, f.top + .06, z - .125, .035, .18, { axis: 'z', seg: 8, res: 10 });
  }
  cylinder(M.pipe, 0, f.top - .035, z - .035, .04, f.bw - .26, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 2; i++) {
    const bx = f.bw * .35 + i * .4;
    box(i ? M.canopy : M.navy, bx, .27, z - .115, .32, .54, .2);
    box(M.dark, bx, .56, z - .115, .35, .045, .22);
    box(M.cream, bx, .36, z - .222, .17, .09, .01);
    atlas(M.labels, bx, .36, z - .23, .16, .04, '-z', [0, 224, 128, 32]);
  }
  // Low, wide mechanical units preserve the skyline of the main flat roof.
  const roofY = f.top + .13, vx = f.bw * .32;
  box(M.dark, vx, roofY + .05, -.8, 1.13, .1, .76);
  box(M.steel, vx, roofY + .23, -.8, 1.02, .3, .66);
  box(M.trim, vx, roofY + .405, -.8, 1.1, .05, .73);
  for (let i = 0; i < 5; i++) box(M.dark, vx - .36 + i * .18, roofY + .24, -.465, .07, .18, .015);
  if (f.B) {
    box(M.dark, vx, roofY + .055, .8, .78, .11, .78);
    cylinder(M.steel, vx, roofY + .45, .8, .34, .68, { seg: 12, res: 10 });
    for (const yy of [roofY + .15, roofY + .75]) cylinder(M.pipe, vx, yy, .8, .355, .04, { seg: 12, res: 10 });
    cylinder(M.steel, vx, roofY + .81, .8, .36, .06, { seg: 12, res: 10 });
    cylinder(M.pipe, vx + .4, roofY + .3, .8, .03, .22, { axis: 'x', seg: 8, res: 10 });
    cylinder(M.pipe, vx + .5, roofY + .2, .8, .03, .4, { seg: 8, res: 10 });
    box(M.dark, vx + .5, roofY + .02, .8, .12, .04, .12);
  }
  pane(M, f.bw / 2, f.B ? 4.15 : 2.65, -.1, shop ? 1.6 : 1.8, shop ? 1.02 : .7);
  pane(M, f.bw / 2, f.B ? 4.15 : 2.65, -2.45, shop ? 1.6 : 1.8, shop ? 1.02 : .7);
  if (f.B) for (const sx of [-1, 0, 1]) pane(M, sx * f.bw * .27, 4.3, f.front, shop ? 1.4 : 1.6, .65, '+z');
}

export default async function make(row) {
  const f = form(row), shop = row.short.includes('-06-'), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', rgb(f.B ? [240, 220, 172] : [242, 222, 176]));
  add('upper', [.8632, .7758, .6038, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('cream', rgb(P.cream)); add('plinth', rgb(P.sand, .8));
  add('brick', [1, 1, 1, 1], { texture: 3 }); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('glass', [.3467, .624, .5583, 1]); add('roof', [.1221, .1779, .2016, 1]);
  add('canopy', f.B ? [.25, .36, .19, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]);
  add('door', shop ? (f.B ? [.13, .27, .2, 1] : [.31, .16, .125, 1]) : (f.B ? [.12, .21, .29, 1] : [.1384, .2623, .227, 1]));
  add('brass', rgb(P.brass, .75)); add('steel', rgb(P.steel, .47));
  add('pipe', rgb(P.teal, .57)); add('dark', rgb(P.charcoal, .48));
  add('pot', rgb(P.clay)); add('leaf', rgb(P.sage, .54)); add('lamp', rgb(P.butter));
  for (const c of ['clay', 'sky', 'butter', 'mint', 'blush', 'navy']) add(c, rgb(P[c]));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f, row); storefront(M, f, row, shop); rearAndUtilities(M, f, shop);
  bench(M, f.bw * .22, f.front + .62, shop ? 1.35 : 1.5);
  plant(M, -f.canopyW / 2 + .42, f.front + .65, 1);
  plant(M, f.canopyW / 2 - .42, f.front + .65, .8);
  if (shop) smallDisplayBoard(M, -f.bw * .22, f.front + .73);
  else cart(M, -f.bw * .22, f.front + .72);
  // Wall-mounted hours board is outside the door and below the original canopy.
  box(M.wood, -1.2, 1.05, f.front + .14, .6, .3, .055);
  atlas(M.labels, -1.2, 1.05, f.front + .171, .54, .2025, '+z', [shop ? 128 : 0, 176, 128, 48]);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
