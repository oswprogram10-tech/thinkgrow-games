import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld356-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Derived from bld202's row-sized plan, with L01's measured canopy and rooftop-room proportions.
function form(row) {
  const B = row.h > 4.5, bw = row.w - .5, bd = row.d - 1.2, cz = -.35;
  return { B, bw, bd, cz, left: -bw/2, right: bw/2, front: cz+bd/2, back: cz-bd/2,
    top: B ? 3.08 : 3.28, wx: [-.30*bw, .30*bw], ww: .25*bw+.13, canopyW: .55*bw,
    room: { x: -.2*bw, z: cz-.15*bd, w: .55*bw, d: .6*bd } };
}
function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}
function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u/tw, (v+rh)/th, (u+rw)/tw, (v+rh)/th, (u+rw)/tw, v/th, u/tw, v/th];
  return p;
}
function face(material, vertices) {
  const a = vertices[1].map((v, k) => v-vertices[0][k]);
  const b = vertices[2].map((v, k) => v-vertices[0][k]);
  let n = [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const length = Math.hypot(...n), indices = [];
  n = n.map(v => v/length);
  for (let i = 1; i < vertices.length-1; i++) indices.push(0, i, i+1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[1]+p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}
function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y-ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI/2+ring*Math.PI/4;
    for (let j = 0; j <= seg; j++) {
      const b = j/seg*Math.PI*2, n = [Math.cos(a)*Math.cos(b), Math.sin(a), Math.cos(a)*Math.sin(b)];
      positions.push(x+n[0]*rx, y+n[1]*ry, z+n[2]*rz);
      const q = [n[0]/rx, n[1]/ry, n[2]/rz], length = Math.hypot(...q);
      normals.push(...q.map(v => v/length)); uvs.push(j/seg, ring/4);
    }
  }
  const top = positions.length/3;
  positions.push(x, y+ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j+1, j+2);
    for (let r = 0; r < 2; r++) {
      const k = 1+r*(seg+1)+j;
      indices.push(k, k+seg+2, k+1, k, k+seg+1, k+seg+2);
    }
    const k = 1+2*(seg+1)+j; indices.push(k, top, k+1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x-rx, y-ry, z-rz], max: [x+rx, y+ry, z+rz] } });
}

function hipRoof(M, x, z, w, d, e, H) {
  const hw = w/2, hd = d/2;
  const fl = [x-hw, e, z+hd], fr = [x+hw, e, z+hd], bl = [x-hw, e, z-hd], br = [x+hw, e, z-hd];
  const rl = [x-hw/2, H, z], rr = [x+hw/2, H, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  // Original 10 cm wide fascia, 12 cm deep; no new roof texture or enlarged outline.
  for (const s of [-1, 1]) {
    box(M.roof, x, e, z+s*hd, w, .12, .1);
    box(M.roof, x+s*hw, e, z, .1, .12, d);
  }
  box(M.roof, x, H-.012, z, hw, .024, .045);
}
function roof(M, f, row) {
  if (!f.B) {
    hipRoof(M, 0, f.cz, f.bw+.4, f.bd+.4, f.top, row.h);
    const z = f.cz-.65, y = f.top+(row.h-f.top)*(1-.65/((f.bd+.4)/2));
    cylinder(M.steel, 1.08, y+.035, z, .065, .19, { seg: 8, res: 8 });
    cylinder(M.roof, 1.08, y+.15, z, .11, .04, { seg: 8, res: 8 });
    return;
  }
  box(M.roof, 0, 3.145, f.cz, f.bw+.4, .13, f.bd+.4);
  // B's flat slate terrace and thin cream parapet are separate from its full rooftop room.
  for (const s of [-1, 1]) {
    box(M.upper, s*(f.bw/2+.2), 3.22, f.cz, .1, .28, f.bd+.4);
    box(M.upper, 0, 3.22, f.cz+s*(f.bd/2+.2), f.bw+.4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 3.14, r.z, r.w+.15, .16, r.d+.15);
  box(M.upper, r.x, 3.845, r.z, r.w, 1.25, r.d);
  hipRoof(M, r.x, r.z, r.w+.4, r.d+.4, 4.47, row.h);
  for (const s of [-1, 1]) pane(M, r.x+s*r.w*.25, 3.88, r.z+r.d/2, .84, .64, 0);
  // Low tank is supported on the existing terrace, clear of the landmark's hipped cap.
  const tx = f.right-.68, tz = f.cz-.5;
  for (const s of [-1, 1]) box(M.dark, tx+s*.16, 3.255, tz, .045, .09, .39);
  cylinder(M.steel, tx, 3.56, tz, .25, .52, { seg: 10, res: 8 });
  for (const yy of [3.34, 3.78]) cylinder(M.pipe, tx, yy, tz, .262, .026, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 3.845, tz, .27, .05, { seg: 10, res: 8 });
  box(M.pipe, tx+.27, 3.4, tz, .08, .035, .035);
  box(M.pipe, tx+.3, 3.31, tz, .035, .2, .035);
}

function books(M, width, picture, alternate) {
  const colors = picture ? [M.clay, M.butter, M.mint, M.lilac] : [M.sky, M.clay, M.sage, M.butter];
  // Display objects are shallow interior silhouettes over the original opaque, flat jade glass.
  for (const y of [-.51, -.05]) box(M.wood, 0, y, .105, width, .035, .045);
  for (let i = 0; i < 7; i++) {
    const x = -width*.42+i*width*.14, h = .22+(i%3)*.035;
    box(colors[(i+alternate)%4], x, -.4925+h/2, .111, width*.095, h, .025);
    box(M.cream, x, -.4925+h*.7, .128, width*.07, .015, .008);
  }
  for (let i = 0; i < 3; i++) {
    const x = (i-1)*width*.28, index = picture ? (i+alternate)%2+2 : (i+alternate)%2;
    box(colors[i], x, .1375, .105, width*.2, .34, .033);
    label(M.art, [index*64, 160, 64, 96], x, .1375, .126, width*.18, .3);
  }
}
function pane(M, x, y, z, w, h, angle, display = null) {
  local(x, y, z, angle, () => {
    // Source 65 mm border, 35 mm mullions, and 36 mm pane, with separated face depths.
    box(M.glass, 0, 0, .077, w-.13, h-.13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s*(w/2-.0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s*(h/2-.0325), .03, w-.13, .065, .075);
    }
    if (display) display(w-.22);
    else {
      for (const s of [-1, 1]) box(M.curtain, s*(w/2-.12), .012, .104, .065, h-.17, .012);
      box(M.pot, w*.2, -h/2+.135, .108, .12, .13, .018);
      foliage(M.leaf, w*.2, -h/2+.26, .11, .09, .105, .012);
    }
    box(M.trim, 0, 0, .145, .035, h-.13, .024);
    box(M.trim, 0, -.0475, .145, w-.13, .035, .024);
    box(M.trim, 0, -h/2-.005, .09, w+.09, .07, .19);
  });
}
function canopy(M, f, picture) {
  const edge = f.front+.95;
  box(M.canopy, 0, 2.215, f.front+.45, f.canopyW, .13, 1);
  const count = Math.floor(f.canopyW/.34);
  for (let i = 0; i < count; i++) box(M.trim, -f.canopyW/2+(i+.5)*f.canopyW/count, 2.215, edge-.004, .055, .065, .008);
  for (const s of [-1, 1]) {
    const x = s*(f.canopyW/2-.18);
    box(M.dark, x, 2.04, f.front+.025, .04, .22, .05);
    box(M.dark, x, 2.115, f.front+.17, .04, .04, .34);
    const p = box(M.dark, 0, 0, 0, .035, .035, .36);
    transform(p, { rotX: -25, move: [x, 2.04, f.front+.17] });
    box(M.dark, s*.59, 2.795, f.front+.05, .045, .12, .1);
    box(M.dark, s*f.canopyW*.27, 2.1325, f.front+.56, .16, .035, .16);
    box(M.lamp, s*f.canopyW*.27, 2.109, f.front+.56, .105, .012, .105);
  }
  // The book sign stays in its original wall position above the canopy.
  roundedBox(M.accent, 0, 2.795, f.front+.13, 1.8, .75, .09, .018, soft);
  const index = picture ? 2 : f.B ? 1 : 0;
  label(M.sign, [index%2*256, Math.floor(index/2)*128, 256, 128], 0, 2.795, f.front+.181, 1.69, .65, '+z', 512, 256);
}
function entrance(M, f, row, picture) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z-row.d/2-.2) > .00001) throw Error('Unexpected L01 entrance marker');
  // All three catalog interaction markers stand 20 cm beyond the exact mesh footprint.
  // The entrance remains on their centreline, with its handle and threshold at the footprint edge.
  const edge = row.d/2, leaf = edge-.055, bottom = .18, top = 1.95, depth = edge-.04-f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x+s*.4925, (bottom+top)/2, f.front+depth/2, .075, top-bottom, depth);
    box(M.trim, x+s*.4975, (bottom+top)/2, edge-.045, .065, top-bottom, .09);
  }
  box(M.trim, x, top-.0325, f.front+depth/2, 1.06, .065, depth);
  box(M.door, x, 1.005, leaf-.03, .9, 1.65, .06);
  for (const dx of [-.27, 0, .27]) box(M.brass, x+dx, 1.005, leaf+.01, .018, 1.45, .012);
  for (const dx of [-.14, .14]) box(M.glass, x+dx, 1.48, leaf+.012, .19, .36, .016);
  box(M.brass, x+.32, 1.01, edge-.013, .027, .21, .026);
  for (const yy of [.93, 1.09]) box(M.brass, x+.32, yy, leaf+.016, .027, .02, .052);
  box(M.stone, x, .04, edge-.2, 1.06, .08, .4);
  box(M.trim, x, .115, edge-.25, .98, .07, .3);
  box(M.trim, x, .165, edge-.28, .91, .03, .24);
  box(M.dark, x, .156, edge-.15, .7, .012, .18);
  label(M.labels, [0, 64, 256, 32], x-.055, .63, leaf+.018, .52, .075);
  const lx = x+.62;
  box(M.dark, lx, 1.74, f.front+.065, .15, .22, .13);
  box(M.lamp, lx, 1.74, f.front+.14, .1, .15, .02);
  box(M.dark, lx, 1.865, f.front+.09, .2, .03, .18);
  const plate = picture ? [0, 32, 128, 32] : [f.B ? 128 : 0, 0, 128, 32];
  box(M.accent, x-.67, 1.75, f.front+.02, .32, .14, .04);
  label(M.labels, plate, x-.67, 1.75, f.front+.046, .29, .105);
}
function bookReturn(M, f) {
  const x = .33*f.bw, z = f.front+.18;
  // The original 65 x 75 cm return box is wall-mounted, with visible supporting brackets.
  for (const s of [-1, 1]) box(M.dark, x+s*.23, .78, f.front+.035, .045, .42, .09);
  roundedBox(M.accent, x, .875, z, .65, .75, .25, .02, soft);
  box(M.trim, x, 1.0825, z+.145, .45, .065, .04);
  box(M.dark, x, 1.0825, z+.17, .37, .033, .012);
  box(M.brass, x, 1.13, z+.147, .48, .025, .08);
  box(M.door, x, .705, z+.132, .51, .27, .014);
  cylinder(M.brass, x+.2, .71, z+.147, .018, .013, { axis: 'z', seg: 8, res: 8 });
  label(M.labels, [0, 96, 256, 32], x, .9, z+.133, .51, .075);
}
function plant(M, x, z, size = 1, flowers = false) {
  cylinder(M.pot, x, .12*size, z, .13*size, .24*size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235*size, z, .143*size, .035*size, { seg: 8, res: 8 });
  cylinder(M.soil, x, .257*size, z, .119*size, .008, { seg: 8, res: 8 });
  box(M.wood, x, .36*size, z, .022, .27*size, .022);
  for (let i = 0; i < 4; i++) {
    const a = i*2.4, px = x+Math.cos(a)*.065*size, pz = z+Math.sin(a)*.055*size, y = (.39+i%2*.11)*size;
    foliage(i%2 ? M.leafLight : M.leaf, px, y, pz, .13*size, .13*size, .095*size);
    if (flowers && i < 3) cylinder(M.clay, px, y+.14*size, pz, .034*size, .035, { seg: 6, res: 8 });
  }
}
function bench(M, x, z, w = 1.14) {
  for (const s of [-1, 1]) {
    box(M.dark, x+s*w*.36, .185, z, .055, .37, .29);
    box(M.dark, x+s*w*.36, .55, z-.115, .04, .43, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .395, z-.105+i*.1, w, .05, .085);
  for (const y of [.59, .7]) box(M.wood, x, y, z-.12, w, .08, .035);
}
function readingBooks(M, f, picture) {
  const x = f.wx[0]+.34, z = f.front+.4, material = picture ? M.clay : f.B ? M.sky : M.sage;
  box(material, x, .4425, z, .27, .045, .19);
  box(M.cream, x, .4425, z+.099, .23, .022, .008);
  box(M.butter, x-.025, .4825, z-.006, .24, .035, .18);
  box(M.cream, x-.025, .4825, z+.088, .2, .015, .008);
}
function notice(M, f, picture) {
  const x = -1.03, z = f.front+.45;
  for (const s of [-1, 1]) box(M.wood, x+s*.245, .48, z, .045, .96, .055);
  box(M.accent, x, .64, z, .56, .76, .07);
  label(M.art, [picture ? 128 : 0, 0, 128, 160], x, .64, z+.041, .49, .65);
  box(M.wood, x, 1.04, z, .63, .045, .12);
  box(M.wood, x, .18, z-.07, .52, .035, .27);
}
function pictureBookStand(M, f) {
  // A child-height open picture book makes the picture-book library distinct at street level.
  const x = 1.18, z = f.front+.4;
  for (const s of [-1, 1]) box(M.dark, x+s*.19, .24, z, .04, .48, .21);
  box(M.wood, x, .49, z, .53, .05, .27);
  const first = allParts().length;
  for (const s of [-1, 1]) {
    const page = box(M.cream, s*.125, 0, 0, .25, .025, .26);
    transform(page, { rotZ: s*10 });
    const cover = label(M.art, [s < 0 ? 128 : 192, 160, 64, 96], s*.125, .016, 0, .205, .22, 'up');
    transform(cover, { rotZ: s*10 });
  }
  box(M.clay, 0, -.025, 0, .026, .045, .28);
  for (const p of allParts().slice(first)) transform(p, { rotX: 13, move: [x, .55, z] });
}
function rearDoor(M, f) {
  local(-.2, 0, f.back, 180, () => {
    box(M.door, 0, .965, .04, .72, 1.57, .08);
    for (const s of [-1, 1]) box(M.trim, s*.3975, .99, .025, .065, 1.62, .1);
    box(M.trim, 0, 1.7675, .025, .86, .065, .1);
    for (let i = 0; i < 3; i++) box(M.pipe, 0, 1.29+i*.07, .09, .44, .025, .018);
    box(M.brass, .26, .98, .105, .028, .18, .04);
    box(M.stone, 0, .04, .12, .94, .08, .24);
    box(M.trim, 0, .13, .075, .82, .1, .15);
    label(M.labels, [0, 128, 256, 32], 0, 1.95, .008, .65, .12);
    box(M.dark, -.61, 1.7, .045, .15, .22, .09);
    box(M.lamp, -.61, 1.7, .1, .1, .14, .02);
  });
}
function utilities(M, f) {
  const top = f.top-.03;
  box(M.roof, 0, top, f.back-.17, f.bw+.17, .065, .09);
  for (const x of [f.left+.14, f.right-.14]) {
    cylinder(M.pipe, x, (top+.13)/2, f.back-.075, .03, top-.13, { seg: 8, res: 8 });
    for (let y = .42; y < top; y += 1.14) box(M.dark, x, y, f.back-.038, .08, .033, .076);
    box(M.pipe, x, top-.045, f.back-.12, .06, .06, .15);
    box(M.pipe, x, .13, f.back-.11, .06, .06, .13);
  }
  const ax = f.right-.7, ay = 2.28;
  local(ax, ay, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s*.24, -.24, .105, .04, .04, .21);
      box(M.dark, s*.24, -.16, .025, .04, .2, .05);
    }
    roundedBox(M.trim, 0, 0, .11, .69, .44, .2, .02, soft);
    cylinder(M.dark, -.12, 0, .218, .146, .016, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.12, 0, .231, .05, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.pipe, -.12, i*.05, .24, .25, .012, .012);
    for (let i = 0; i < 5; i++) box(M.pipe, .22, -.13+i*.065, .217, .13, .018, .014);
    box(M.trim, .38, -.32, .025, .04, .49, .05);
  });
  for (let i = 0; i < 2; i++) {
    const x = 1.03+i*.38, z = f.back-.12;
    roundedBox(i ? M.sage : M.accent, x, .23, z, .28, .46, .19, .018, soft);
    box(M.dark, x, .475, z, .31, .035, .21);
    label(M.labels, [i*128, 160, 128, 32], x, .29, z-.103, .22, .065, '-z');
  }
}

export default async function make(row) {
  const f = form(row), picture = row.name.includes('그림책'), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra })-1;
  add('wall', f.B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('upper', picture ? [.97, .875, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('canopy', [.28315, .36625, .18116, 1]);
  add('door', picture ? [.20, .13, .075, 1] : f.B ? [.09, .18, .29, 1] : [.13843, .26225, .22697, 1]);
  add('accent', picture ? [.29, .17, .10, 1] : f.B ? [.105, .22, .34, 1] : [.13843, .26225, .22697, 1]);
  add('glass', [.346704, .62396, .55834, 1]); add('brass', [.61721, .40198, .16513, 1]);
  add('dark', rgba(P.charcoal, .38)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .5));
  add('pot', rgba(picture ? P.peach : f.B ? P.lilac : P.clay, .8));
  add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .58));
  add('soil', rgba(WOODS.walnut.base, .25)); add('curtain', rgba(picture ? P.peach : f.B ? P.sky : P.butter));
  add('lamp', rgba(P.butter)); add('cream', rgba(P.cream));
  for (const name of ['sky', 'clay', 'sage', 'butter', 'mint', 'lilac']) add(name, rgba(P[name], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('art', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });
  add('brick', [1, 1, 1, 1], { texture: 4 });

  box(M.stone, 0, .1, f.cz, f.bw+.15, .16, f.bd+.15);
  box(M.wall, 0, (f.top+.18)/2, f.cz, f.bw, f.top-.18, f.bd);
  // A restrained brick skirt gives the render a material edge; large walls and roofs stay flat.
  for (const s of [-1, 1]) {
    box(M.brick, 0, .29, f.cz+s*(f.bd/2+.004), f.bw, .22, .008, { uv: 1.5 });
    box(M.brick, s*(f.bw/2+.004), .29, f.cz, .008, .22, f.bd, { uv: 1.5 });
  }
  roof(M, f, row);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.44, f.front, f.ww, 1.78, 0, width => books(M, width, picture, i));
  for (const z of [f.cz-.95, f.cz+.83]) pane(M, f.right, 1.57, z, .98, 1.05, 90);
  for (const x of [-f.bw*.27, f.bw*.23]) pane(M, x, 1.94, f.back, 1.0, .78, 180);
  canopy(M, f, picture); entrance(M, f, row, picture); bookReturn(M, f);
  bench(M, f.wx[0], f.front+.4, 1.2);
  readingBooks(M, f, picture);
  notice(M, f, picture);
  if (picture) pictureBookStand(M, f);
  plant(M, f.left+.25, f.front+.44, f.B ? 1.05 : .88, picture);
  plant(M, f.right-.26, f.front+.43, .78, picture);
  rearDoor(M, f); utilities(M, f);
  // Programme board is fixed to the quiet side wall, with a framed illustrated notice.
  const boardZ = f.cz+.12;
  box(M.wood, f.left-.025, 1.72, boardZ, .05, .76, .61);
  label(M.art, [picture ? 128 : 0, 0, 128, 160], f.left-.056, 1.72, boardZ, .54, .68, '-x');
  box(M.accent, f.left-.025, 1.15, boardZ, .05, .27, .61);
  label(M.labels, [picture ? 128 : 0, 192, 128, 64], f.left-.057, 1.15, boardZ, .57, .23, '-x');

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  for (const [k, target] of [[0, row.w], [1, row.h], [2, row.d]]) {
    if (Math.abs(max[k]-min[k]-target) > .000001) throw Error(`L01 exact size axis ${k}: ${min[k]} .. ${max[k]}, wanted ${target}`);
  }
  // First comparison: the default .55 bake darkened the overlapping cream render and hip roofs.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
