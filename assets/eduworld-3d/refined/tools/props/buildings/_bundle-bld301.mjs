import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld301-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (color, scale = 1) => [...color.map(c => c / 255 * scale), 1];
const normal = v => { const length = Math.hypot(...v); return v.map(c => c / length); };

// Measured on all four originals. As in bld202's form(row, B), the row supplies
// the footprint; these L05 galleries have their own lower eaves and central canopy.
export function form(row) {
  const B = row.short.includes('-b-'), bw = row.w - .5, bd = row.d - 1.2, cz = -.35;
  return { B, bw, bd, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 3.08 : 3.28,
    wx: [-.30 * bw, .30 * bw], ww: .22 * bw + .355,
    room: [-.20 * bw, cz - .15 * bd, .55 * bw, .60 * bd] };
}

function face(material, vertices, repeat = 1.4) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((c, k) => c - vertices[0][k]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(c => [c[0] / repeat, (c[2] + c[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(c => c[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(c => c[k]))) } };
  allParts().push(p);
  return p;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let i = 0; i <= seg; i++) {
      const b = i / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(i / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    indices.push(0, i + 1, i + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + i;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + i;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hip(M, x, z, w, d, eave, ridge) {
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2;
  const fl = [l, eave, f], fr = [r, eave, f], bl = [l, eave, b], br = [r, eave, b];
  const rl = [x - w / 4, ridge, z], rr = [x + w / 4, ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  // Retain the originals' 10 cm fascia and 12 cm roof edge, including overhang.
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * d / 2, w, .12, .10);
    box(M.slate, x + s * w / 2, eave, z, .10, .12, d);
  }
  box(M.slate, x, ridge - .018, z, w / 2, .036, .065);
}

function roof(M, f, row) {
  if (!f.B) {
    hip(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.28, row.h);
    const z = f.cz - .8, y = 3.28 + (row.h - 3.28) * (1 - .8 / ((f.bd + .4) / 2));
    cylinder(M.steel, f.bw * .26, y + .06, z, .07, .22, { seg: 8, res: 8 });
    cylinder(M.slate, f.bw * .26, y + .18, z, .12, .04, { seg: 8, res: 8 });
    return;
  }
  box(M.slate, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.upper, s * (f.bw / 2 + .2), 3.22, f.cz, .10, .28, f.bd + .4);
    box(M.upper, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .10);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 3.14, z, w + .15, .16, d + .15);
  box(M.upper, x, 3.845, z, w, 1.25, d, { res: .8 });
  hip(M, x, z, w + .4, d + .4, 4.47, row.h);
  pane(M, x + w * .18, 3.92, z + d / 2, .93, .67, '+z');
  box(M.door, x - w * .28, 3.81, z + d / 2 + .024, .46, .58, .048);
  for (let i = 0; i < 5; i++) box(M.steel, x - w * .28, 3.61 + i * .085, z + d / 2 + .058, .37, .03, .018);
  const tx = f.bw * .30, tz = f.cz - .8;
  for (const s of [-1, 1]) box(M.dark, tx + s * .16, 3.25, tz, .06, .08, .40);
  cylinder(M.steel, tx, 3.59, tz, .25, .60, { seg: 10, res: 8 });
  for (const yy of [3.34, 3.84]) cylinder(M.pipe, tx, yy, tz, .263, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 3.92, tz, .27, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .29, 3.48, tz, .08, .04, .04);
  box(M.pipe, tx + .32, 3.37, tz, .04, .24, .04);
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    // Opaque original jade glass; the display relief stays behind the glazing bars.
    box(M.glass, 0, 0, .097, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      // Separate reveals connect the original 6.5 cm rails to the masonry.
      box(M.upper, s * (w / 2 - .0325), 0, .0375, .065, h, .075);
      box(M.upper, 0, s * (h / 2 - .0325), .0375, w - .13, .065, .075);
      box(M.trim, s * (w / 2 - .0325), 0, .1125, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .1125, w - .13, .065, .075);
    }
    if (display) {
      const first = allParts().length;
      display(w - .24, h - .2);
      for (const p of allParts().slice(first)) transform(p, { move: [0, 0, -.025] });
    }
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), 0, .128, .09, h - .16, .014);
    }
    box(M.trim, 0, 0, .142, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .142, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .107, w + .09, .07, .19);
  });
}

function craftDisplay(M, width, alternate, B) {
  for (const y of [-.50, .15]) box(M.wood, 0, y, .126, width, .04, .042);
  const colors = B ? [M.navy, M.sky, M.brass] : [M.clay, M.mint, M.butter];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * width * .29;
    if (!alternate) {
      ellipsoid(colors[i], x, -.30, .131, .13, .18, .023);
      box(colors[i], x, -.11, .133, .095, .13, .025);
      box(M.trim, x, -.035, .135, .12, .027, .025);
      box(M.trim, x, -.45, .13, .15, .035, .03);
    } else {
      box(M.trim, x, -.43, .135, .24, .10, .03);
      const p = box(colors[i], x, -.24, .133, .18, .27, .025);
      transform(p, { rotZ: (i - 1) * 24, about: [x, -.24, .133] });
    }
    box(M.wood, x, .44, .127, width * .23, .37, .024);
    box(colors[(i + 1) % 3], x, .44, .144, width * .19, .30, .014);
    cylinder(M.butter, x, .47, .156, .063, .008, { axis: 'z', seg: 10, res: 8 });
  }
}

function childrenDisplay(M, width, alternate, B) {
  const colors = B ? [M.lilac, M.butter, M.sky] : [M.clay, M.mint, M.butter];
  box(M.wood, 0, -.5, .126, width, .04, .042);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * width * .28;
    box(M.wood, x, .38, .127, width * .235, .47, .023);
    box(M.trim, x, .38, .143, width * .20, .41, .012);
    cylinder(colors[i], x - .035, .47, .154, .071, .008, { axis: 'z', seg: 10, res: 8 });
    face(colors[(i + 1) % 3], [[x - width * .085, .23, .16], [x + width * .085, .23, .16], [x + .025, .42, .16]]);
    if (alternate) {
      const p = box(colors[i], x, -.33, .136, .19, .25, .023);
      transform(p, { rotZ: i * 17 - 12, about: [x, -.33, .136] });
      box(M.trim, x, -.34, .153, .08, .11, .009);
    } else {
      for (let j = 0; j < 2 + i % 2; j++) box(colors[(i + j) % 3], x + (j - .5) * .07, -.4 + j * .03, .135, .23, .07, .025);
    }
  }
}

function front(M, f, row, children) {
  const cw = .55 * f.bw, edge = row.d / 2;
  box(M.canopy, 0, 2.215, edge - .5, cw, .13, 1.0);
  // Shallow cloth trim sits within, and keeps, the original solid olive canopy.
  const stripes = Math.floor(cw / .30);
  for (let i = 0; i < stripes; i += 2) box(M.trim, -cw / 2 + (i + .5) * cw / stripes, 2.17, edge - .004, cw / stripes * .36, .035, .008);
  for (const s of [-1, 1]) {
    box(M.dark, s * cw * .36, 2.11, f.front + .16, .04, .08, .38);
    const p = box(M.dark, s * cw * .36, 1.98, f.front + .14, .04, .35, .04);
    transform(p, { rotX: -35, about: [s * cw * .36, 1.98, f.front + .14] });
  }
  for (const y of [2.50, 3.09]) box(M.dark, 0, y, f.front + .046, 1.48, .045, .092);
  roundedBox(M.door, 0, 2.795, f.front + .13, 1.8, .75, .09, .018, soft);
  const si = (children ? 2 : 0) + (f.B ? 1 : 0);
  label(M.sign, [si % 2 * 256, Math.floor(si / 2) * 128, 256, 128], 0, 2.795, f.front + .181, 1.72, .68, '+z', 512, 256);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.44, f.front, f.ww, 1.78, '+z',
    width => children ? childrenDisplay(M, width, i === 1, f.B) : craftDisplay(M, width, i === 1, f.B));
  entry(M, f, row, si);
}

function entry(M, f, row, si) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected L05 entrance direction');
  // The catalog approach is 20 cm beyond the entire original bounding box.
  // Keep the original wall-mounted door on that approach axis, under its canopy.
  const x = row.entrance.x, z = f.front + .10, bottom = .18, top = 1.95;
  for (const s of [-1, 1]) box(M.trim, x + s * .4925, (top + bottom) / 2, z, .075, top - bottom, .08);
  box(M.trim, x, top - .0375, z, .91, .075, .08);
  box(M.door, x, 1.005, z + .065, .90, 1.65, .06);
  for (const dx of [-.27, 0, .27]) box(M.brass, x + dx, 1.005, z + .105, .018, 1.45, .012);
  box(M.glass, x - .105, 1.405, z + .105, .25, .46, .012);
  for (const yy of [.95, 1.13]) box(M.brass, x + .27, yy, z + .127, .028, .025, .048);
  box(M.brass, x + .27, 1.04, z + .153, .028, .22, .028);
  box(M.stone, x, .04, z + .10, 1.01, .08, .42);
  box(M.trim, x, .115, z + .03, .93, .07, .29);
  box(M.dark, x, .157, z + .04, .68, .012, .17);
  label(M.labels, [0, 64, 128, 32], x - .08, .73, z + .102, .39, .10);
  const lx = x + .68;
  box(M.dark, lx, 1.72, f.front + .055, .14, .22, .11);
  box(M.lamp, lx, 1.72, f.front + .122, .105, .15, .024);
  box(M.dark, lx, 1.85, f.front + .08, .19, .035, .17);
  box(M.door, x - .7, 1.79, f.front + .021, .35, .15, .042);
  label(M.labels, [si % 2 * 128, Math.floor(si / 2) * 32, 128, 32], x - .7, 1.79, f.front + .047, .32, .12);
  label(M.labels, [128, 64, 128, 32], x + .72, 1.45, f.front + .008, .35, .095);
}

function sculpture(M, f) {
  // Original landmark: gold, tapered five-sided sculpture on a separate stone plinth.
  const x = -.35 * f.bw, z = f.front + .632;
  box(M.stone, x, .305, z, .60, .25, .60);
  box(M.stone, x, .09, z, .53, .18, .53);
  const lower = [], upper = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    lower.push([x + Math.cos(a) * .20, .43, z + Math.sin(a) * .20]);
    upper.push([x + .07 + Math.cos(a) * .045, 1.08, z + Math.sin(a) * .045]);
  }
  for (let i = 0; i < 5; i++) face(M.brass, [lower[(i + 1) % 5], lower[i], upper[i], upper[(i + 1) % 5]]);
  face(M.brass, upper.slice().reverse());
  box(M.door, x, .31, z + .307, .35, .11, .014);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .13 * size, z, .15 * size, .26 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .25 * size, z, .16 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .40 * size, z, .025, .30 * size, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * size, (.43 + i % 2 * .10) * size,
      z + Math.sin(a) * .06 * size, .125 * size, .12 * size, .085 * size, 6);
  }
}

function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .10 + i * .095, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .10, z - .115, width, .075, .035);
}

function rearDoor(M, f) {
  const x = -f.bw * .27, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .39, 1.08, z - .045, .07, 1.80, .09);
  box(M.trim, x, 1.945, z - .045, .72, .07, .09);
  box(M.door, x, 1.045, z - .080, .71, 1.73, .06);
  for (const dx of [-.23, 0, .23]) box(M.brass, x + dx, 1.045, z - .118, .016, 1.49, .012);
  box(M.brass, x - .24, 1.03, z - .147, .026, .18, .046);
  box(M.stone, x, .04, z - .10, .96, .08, .30);
  box(M.trim, x, .13, z - .07, .85, .10, .20);
  label(M.labels, [0, 96, 128, 32], x, 2.12, z - .008, .52, .15, '-z');
  box(M.dark, x + .63, 1.78, z - .055, .16, .22, .11);
  box(M.lamp, x + .63, 1.78, z - .122, .11, .14, .024);
}

function utilities(M, f) {
  const x = f.bw * .12, z = f.back, y = 1.94;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .29, y - .25, z - .10, .04, .04, .20);
    box(M.dark, x + s * .29, y - .17, z - .025, .04, .18, .05);
  }
  roundedBox(M.trim, x, y, z - .105, .82, .47, .18, .024, soft);
  cylinder(M.dark, x - .16, y, z - .206, .158, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .16, y, z - .222, .058, .014, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .16, y + i * .052, z - .224, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .23, y - .13 + i * .064, z - .203, .17, .016, .013);
  box(M.trim, x + .47, 1.66, z - .035, .04, .54, .07);
  box(M.pipe, 0, f.top - .06, z - .055, f.bw, .07, .11);
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .15), py = (f.top - .12 + .15) / 2;
    cylinder(M.pipe, px, py, z - .075, .033, f.top - .27, { seg: 8, res: 8 });
    for (let yy = .45; yy < f.top; yy += 1.1) box(M.dark, px, yy, z - .035, .085, .035, .07);
    box(M.pipe, px, .13, z - .10, .066, .07, .12);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .46 - i * .40, bz = z - .13;
    roundedBox(i ? M.sage : M.door, bx, .23, bz, .30, .46, .20, .018, soft);
    box(M.dark, bx, .48, bz, .33, .04, .22);
    label(M.labels, [128, 96, 128, 32], bx, .31, bz - .116, .23, .08, '-z');
  }
}

function sideDetails(M, f, children) {
  for (const z of [f.cz - .85, f.cz + .65]) pane(M, f.right, 1.72, z, .86, 1.14, '+x');
  const z = f.cz - .1;
  box(M.wood, f.right + .032, 1.69, z, .064, .81, .56);
  label(M.labels, [children ? 128 : 0, 128, 128, 96], f.right + .070, 1.69, z, .50, .72, '+x');
  const frontZ = f.front + .57;
  bench(M, f.wx[1], frontZ, 1.08);
  plant(M, f.right - .24, f.front + .64, f.B ? 1.05 : .88);
  if (f.B) plant(M, f.left + .29, f.front + .54, .74);
}

function guideBoard(M, f, children) {
  const x = f.wx[0] + .70, z = f.front + .59, angle = 10, a = angle * Math.PI / 180;
  const height = .76, y = height / 2 * Math.cos(a) + .0225 * Math.sin(a);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .075, .42, height, .045);
    transform(p, { rotX: -s * angle, about: [x, y, z + s * .075] });
  }
  box(M.brass, x, .12, z, .35, .025, .27);
  cylinder(M.brass, x, y + height / 2 * Math.cos(a), z, .016, .44, { axis: 'x', seg: 8, res: 8 });
  const poster = label(M.labels, [children ? 128 : 0, 128, 128, 96], x, y + .09, z + .1035, .35, .42);
  const caption = label(M.labels, [children ? 128 : 0, 224, 128, 32], x, y - .20, z + .1035, .35, .075);
  for (const p of [poster, caption]) transform(p, { rotX: -angle, about: [x, y, z + .075] });
}

export default async function make(row) {
  const f = form(row), children = row.short.includes('-05-'), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('upper', f.B ? [.96, .885, .70, 1] : [.9473, .8714, .7084, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .5210, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1]); // flat slate like the original, no shingle speckle
  add('glass', [.3467, .6240, .5583, 1]);
  add('door', children ? (f.B ? [.18, .105, .285, 1] : [.29, .12, .077, 1])
    : (f.B ? [.085, .16, .25, 1] : [.1384, .2623, .227, 1]));
  add('canopy', [.2831, .3663, .1812, 1]); add('brass', [.6584, .4397, .1470, 1]);
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('brick', [1, 1, 1, 1], { texture: 4 });
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48)); add('dark', rgba(P.charcoal, .34));
  add('curtain', rgba(children ? (f.B ? P.lilac : P.peach) : P.cream));
  add('lamp', rgba(P.butter)); add('pot', rgba(P.clay, .78));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  for (const color of ['clay', 'mint', 'butter', 'sky', 'lilac', 'navy', 'sage']) add(color, rgba(P[color], .90));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // Mid-wall samples prevent eave/floor occlusion at four corners from darkening
  // an entire facade. The material itself remains one flat cream colour.
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .8 });
  // Only the low skirt is textured; the large cream walls are clean, flat colour.
  box(M.brick, 0, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  roof(M, f, row); front(M, f, row, children); sculpture(M, f);
  rearDoor(M, f); utilities(M, f); sideDetails(M, f, children); guideBoard(M, f, children);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
