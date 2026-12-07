import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld381-art.mjs';

const soft = { seg: 1, res: 12 };
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// Measured from the four L14 source meshes. The source's small asymmetric
// overhangs and window sills collectively centre the catalog bounding box.
function form(row) {
  const B = row.short.includes('-b-'), diving = row.short.includes('-03-');
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const pw = bw * (B ? .6 : .45), pd = B ? 1.5 : .95;
  const front = cz + bd / 2, pz = front + .3, px = row.entrance.x;
  return { B, diving, cx, cz, bw, bd, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: B ? 3.98 : 3.53,
    rw: bw + (B ? .10 : .30), rd: bd + .30, px, pz, pw, pd,
    pf: pz + pd / 2, pl: px - pw / 2, pr: px + pw / 2,
    sign: (diving ? 2 : 0) + (B ? 1 : 0) };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
}

function barrelRoof(M, f, row) {
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const arc = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return [f.cx - f.rw / 2 * Math.cos(a), f.eave + (row.h - f.eave) * Math.sin(a)];
  });
  for (let i = 0; i < 16; i++) {
    const a = arc[i], b = arc[i + 1];
    face(M.slate, [[...a, zb], [...a, zf], [...b, zf], [...b, zb]]);
  }
  for (const s of [-1, 1]) {
    const outline = [[f.cx, f.eave, f.cz + s * f.rd / 2], ...arc.map(p => [...p, f.cz + s * f.rd / 2])];
    face(M.trim, s > 0 ? outline.reverse() : outline);
    box(M.slate, f.cx + s * (f.rw / 2 - .025), f.eave - .035, f.cz, .05, .07, f.rd);
  }
}

function gableRoof(M, f, row) {
  const left = f.cx - f.rw / 2, right = f.cx + f.rw / 2, zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2, peak = 4.83;
  // One continuous straight ridge, two complete slopes, closed gable ends.
  face(M.slate, [[left, f.eave, zf], [right, f.eave, zf], [right, peak, f.cz], [left, peak, f.cz]]);
  face(M.slate, [[right, f.eave, zb], [left, f.eave, zb], [left, peak, f.cz], [right, peak, f.cz]]);
  face(M.slate, [[left, f.eave - .10, zb], [left, f.eave - .10, zf], [left, f.eave, zf], [left, peak, f.cz], [left, f.eave, zb]]);
  face(M.slate, [[right, f.eave - .10, zf], [right, f.eave - .10, zb], [right, f.eave, zb], [right, peak, f.cz], [right, f.eave, zf]]);
  for (const z of [zb, zf]) box(M.slate, f.cx, 3.93, z, f.rw, .12, .09);
  const radius = .05, y = row.h - radius * Math.sqrt(3) / 2;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3;
    face(M.slate, [[left, y + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
      [right, y + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
      [right, y + radius * Math.sin(b), f.cz + radius * Math.cos(b)],
      [left, y + radius * Math.sin(b), f.cz + radius * Math.cos(b)]]);
  }
  // Original pale hatch is a low 90 x 58.5 cm slab, seated on a fitted curb.
  const x = f.cx - .32 * f.bw, z = f.cz - .22 * f.bd;
  const surface = zz => f.eave + (peak - f.eave) * (1 - Math.abs(zz - f.cz) / (f.rd / 2));
  const z0 = z - .2925, z1 = z + .2925, top = surface(z1) + .008;
  for (const s of [-1, 1]) {
    const xx = x + s * .45, q = [[xx, surface(z0), z0], [xx, surface(z1), z1], [xx, top, z1], [xx, top, z0]];
    face(M.steel, s > 0 ? q.reverse() : q);
  }
  for (const s of [-1, 1]) {
    const zz = z + s * .2925, q = [[x - .45, surface(zz), zz], [x + .45, surface(zz), zz], [x + .45, top, zz], [x - .45, top, zz]];
    face(M.steel, s > 0 ? q : q.reverse());
  }
  box(M.trim, x, top + .06, z, .90, .12, .585);
}

function shell(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (f.eave + .18) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (f.B) gableRoof(M, f, row); else barrelRoof(M, f, row);
  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.slate, f.px, 2.345, f.pz, f.pw + .40, .13, f.pd + .40);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .20), 2.42, f.pz, .10, .28, f.pd + .40);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .20), f.pw + .40, .28, .10);
  }
  box(M.canopy, f.px, 2.115, f.pf + .30, f.pw + .25, .13, .70);
  roundedBox(M.accent, f.px, 2.695, f.pf + .08, 1.80, .75, .09, .012, soft);
  label(M.sign, [(f.sign % 2) * 256, Math.floor(f.sign / 2) * 128, 256, 75],
    f.px, 2.79, f.pf + .132, 1.72, .50, '+z', 512, 256);
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .045, .14, .23, .09);
    box(M.lamp, 0, 0, .101, .095, .15, .022);
    box(M.dark, 0, .13, .06, .19, .03, .12);
  });
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.pf - .20) > .00002) throw Error('Unexpected L14 entrance');
  const depth = z - f.pf;
  for (const s of [-1, 1]) {
    box(M.door, x + s * .405, .94, f.pf + depth / 2, .07, 1.52, depth);
    box(M.trim, x + s * .405, .94, z - .025, .07, 1.52, .08);
  }
  box(M.trim, x, 1.665, f.pf + depth / 2, .88, .07, depth + .04);
  box(M.door, x, .88, z - .03, .72, 1.40, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .010, .018, 1.20, .020);
  box(M.brass, x + .25, .91, z + .052, .028, .23, .026);
  for (const yy of [.81, 1.01]) box(M.brass, x + .25, yy, z + .027, .028, .025, .054);
  box(M.stone, x, .04, z + .015, .98, .08, .30);
  box(M.trim, x, .115, z - .005, .88, .07, .23);
  box(M.trim, x, .165, z - .018, .84, .03, .14);
  box(M.dark, x, .184, z - .018, .65, .008, .12);
  label(M.labels, [0, 224, 128, 32], x - .035, 1.34, z + .022, .46, .10);
  lamp(M, x + .55, 1.72, f.pf);
  box(M.accent, x - .58, 1.84, f.pf + .025, .40, .15, .05);
  label(M.labels, [(f.sign % 2) * 128, Math.floor(f.sign / 2) * 32, 128, 32], x - .58, 1.84, f.pf + .056, .37, .12);
  label(M.labels, [0, 160, 256, 32], x, 1.94, f.pf + .008, 1.48, .115);
  for (const dx of [-.30, .30]) {
    box(M.dark, f.px + f.pw * dx, 2.025, f.pf + .18, .32, .05, .12);
    box(M.lamp, f.px + f.pw * dx, 1.991, f.pf + .18, .25, .018, .08);
  }
}

function window(M, x, y, z, w, h, angle, f, display = false) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .10, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .10, w - .13, .065, .075);
    }
    if (display) {
      // Equipment silhouettes behind the front mullions leave the original
      // flat jade glazing clear over most of each pane.
      box(M.wood, 0, -.34, .116, w - .21, .035, .04, { uv: .6 });
      if (f.diving) {
        for (let i = 0; i < 3; i++) {
          box(i % 2 ? M.accent : M.curtain, -w * .23, -.2925 + i * .06, .13, w * .23, .06, .025);
          box(M.trim, -w * .23, -.2925 + i * .06, .148, .035, .05, .012);
        }
        // A low training platform and its rail are visible in the lobby.
        for (const s of [-1, 1]) box(M.steel, w * .19 + s * w * .09, -.2225, .127, .025, .20, .025);
        box(M.accent, w * .19, -.0925, .132, w * .29, .06, .035);
        box(M.steel, w * .05, .035, .127, .018, .25, .018);
        box(M.steel, w * .18, .16, .127, w * .26, .018, .018);
      } else {
        for (let i = 0; i < 2; i++) {
          const xx = (i - .5) * w * .25;
          roundedBox(i ? M.accent : M.lamp, xx, -.1625, .129, w * .14, .32, .025, .025, soft);
          box(M.trim, xx, -.14, .147, w * .07, .035, .012);
        }
        box(M.pot, w * .30, -.25, .123, .13, .15, .025);
        box(M.leaf, w * .30, -.10, .129, .18, .19, .018);
      }
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), .01, .117, .075, h - .20, .012);
    }
    box(M.trim, 0, 0, .143, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .143, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .10, w + .09, .07, .19);
  });
}

function bud(material, x, y, z, rx, ry, rz) {
  const vertices = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y + ry, z], [x, y - ry, z]];
  allParts().push({ material, positions: vertices.flat(), normals: [-1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1, 0, 1, 0, 0, -1, 0],
    uvs: [0, .5, .25, .5, .5, .5, .75, .5, .5, 1, .5, 0], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5],
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .16 * scale, .30 * scale, { seg: 8, res: 12 });
  cylinder(M.trim, x, .29 * scale, z, .17 * scale, .045 * scale, { seg: 8, res: 12 });
  cylinder(M.soil, x, .314 * scale, z, .135 * scale, .012 * scale, { seg: 8, res: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .07 * scale, zz = z + Math.sin(a) * .07 * scale;
    box(M.leaf, xx, .44 * scale, zz, .02, .27 * scale, .02);
    bud(i % 2 ? M.leaf : M.leafLight, xx, (.54 + i % 2 * .10) * scale, zz, .15 * scale, .17 * scale, .12 * scale);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .20, z, .055, .40, .34);
    box(M.dark, x + s * width * .35, .59, z - .14, .04, .47, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .11, width, .05, .09, { uv: .75 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .64 + i * .12, z - .14, width, .085, .035, { uv: .75 });
}

function aquaticBadge(M, f) {
  const x = f.cx + .35 * f.bw, y = 2.63, z = f.front;
  cylinder(M.trim, x, y, z + .025, .35, .05, { axis: 'z', seg: 20, res: 12 });
  const stroke = (x0, y0, x1, y1, width = .035) => {
    const part = box(M.accent, x + (x0 + x1) / 2, y + (y0 + y1) / 2, z + .063,
      Math.hypot(x1 - x0, y1 - y0), width, .022);
    transform(part, { rotZ: Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI,
      about: [x + (x0 + x1) / 2, y + (y0 + y1) / 2, z + .063] });
  };
  if (f.diving) {
    cylinder(M.accent, x + .14, y + .17, z + .065, .055, .02, { axis: 'z', seg: 10, res: 12 });
    stroke(.075, .105, -.075, -.04, .05);
    stroke(.06, .09, .21, .035); stroke(.06, .09, -.05, .18);
    stroke(-.075, -.04, -.21, -.11); stroke(-.075, -.04, -.20, .015);
  } else {
    cylinder(M.accent, x + .13, y + .14, z + .065, .057, .02, { axis: 'z', seg: 10, res: 12 });
    stroke(-.18, -.015, .015, .075, .05); stroke(.015, .075, .17, -.005, .05);
    stroke(-.09, .035, -.14, .17); stroke(-.14, .17, -.24, .13);
  }
  for (let i = 0; i < 6; i++) stroke(-.24 + i * .08, -.19 + (i % 2) * .035,
    -.16 + i * .08, -.19 + ((i + 1) % 2) * .035, .025);
}

function equipmentTrolley(M, f) {
  const x = f.pr + .76, z = f.front + .87;
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    cylinder(M.dark, x + s * .24, .055, z + t * .12, .055, .045, { axis: 'x', seg: 8, res: 12 });
    box(M.steel, x + s * .25, .39, z + t * .13, .025, .67, .025);
  }
  for (const yy of [.19, .49]) box(M.steel, x, yy, z, .55, .03, .30);
  for (const s of [-1, 1]) box(M.steel, x + s * .25, .74, z, .025, .025, .30);
  for (let i = 0; i < 3; i++) {
    if (f.diving) {
      box(i % 2 ? M.curtain : M.lamp, x, .235 + i * .06, z, .43, .06, .24);
      box(M.accent, x, .235 + i * .06, z + .126, .07, .05, .008);
    } else {
      roundedBox(i % 2 ? M.accent : M.lamp, x + (i - 1) * .15, .335, z, .12, .26, .065, .025, soft);
    }
  }
  box(M.accent, x, .565, z, .44, .12, .23);
  box(M.trim, x, .6375, z, .46, .025, .25);
}

function lifeRing(M, f) {
  const x = f.cx + .35 * f.bw, y = 1.52, z = f.front;
  box(M.dark, x, y + .10, z + .015, .09, .35, .03);
  const r = .235, inner = .145, back = z + .032, front = z + .075;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8;
    const at = (radius, angle, zz) => [x + radius * Math.cos(angle), y + radius * Math.sin(angle), zz];
    const mat = Math.floor(i / 2) % 2 ? M.trim : M.safety;
    face(mat, [at(r, a, front), at(r, b, front), at(inner, b, front), at(inner, a, front)]);
    face(mat, [at(r, a, back), at(r, b, back), at(r, b, front), at(r, a, front)]);
    face(mat, [at(inner, b, back), at(inner, a, back), at(inner, a, front), at(inner, b, front)]);
  }
}

function street(M, f) {
  const bx = f.pr + (f.right - f.pr) * .47;
  bench(M, bx, f.front + .44, f.B ? 1.55 : 1.30);
  plant(M, f.right - .32, f.front + .78, f.B ? 1.08 : .95);
  plant(M, f.B ? f.pr + .32 : f.pl - .32, f.pf + .14, .80);
  const nx = f.B ? f.pr + .92 : f.pl - .83;
  box(M.accent, nx, 1.64, f.front + .04, 1.00, 1.04, .08);
  label(M.labels, [f.diving ? 128 : 0, 64, 128, 96], nx, 1.69, f.front + .087, .89, .75);
  label(M.labels, [0, 160, 256, 32], nx, 1.23, f.front + .089, .87, .10);
  for (let i = 0; i < 2; i++) {
    const x = f.B ? f.pr + .42 + i * .42 : f.pl - .90 - i * .42, z = f.front + .26;
    roundedBox(i ? M.canopy : M.accent, x, .26, z, .31, .52, .32, .016, soft);
    box(M.dark, x, .54, z, .35, .04, .35);
    box(M.brass, x, .45, z + .17, .11, .025, .020);
    label(M.labels, [i * 128, 192, 128, 32], x, .31, z + .167, .26, .08);
  }
  const rx = f.B ? f.right - .94 : f.left + .70, rz = f.front + .60;
  for (const dx of [-.25, .25]) {
    for (const s of [-1, 1]) cylinder(M.steel, rx + dx, .30, rz + s * .19, .028, .60, { seg: 6, res: 12 });
    cylinder(M.steel, rx + dx, .60, rz, .028, .38, { axis: 'z', seg: 6, res: 12 });
  }
  aquaticBadge(M, f);
  lifeRing(M, f);
  if (f.B) equipmentTrolley(M, f);
}

function rearDoor(M, f) {
  const x = f.cx - .24 * f.bw;
  local(x, 0, f.back, 180, () => {
    box(M.door, 0, 1.055, .055, .80, 1.75, .05);
    for (const s of [-1, 1]) box(M.trim, s * .445, 1.09, .04, .07, 1.82, .08);
    box(M.trim, 0, 1.965, .04, .96, .07, .08);
    box(M.glass, 0, 1.49, .09, .50, .40, .018);
    box(M.trim, 0, 1.49, .109, .025, .40, .018);
    box(M.brass, .15, 1.03, .124, .26, .025, .023);
    for (let i = 0; i < 3; i++) box(M.pipe, 0, .45 + i * .065, .088, .48, .025, .016);
    box(M.stone, 0, .045, .065, 1.02, .09, .13);
    box(M.trim, 0, .135, .05, .90, .09, .10);
    label(M.labels, [128, 224, 128, 32], 0, 2.16, .009, 1.04, .15);
  });
  lamp(M, x + .65, 1.86, f.back, 180);
}

function utilities(M, f) {
  const ax = f.cx + .12 * f.bw, ay = f.B ? 2.52 : 2.34, z = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, ax + s * .30, ay - .27, z - .06, .04, .04, .12);
    box(M.dark, ax + s * .30, ay - .17, z - .02, .04, .18, .04);
  }
  roundedBox(M.trim, ax, ay, z - .06, .87, .49, .12, .020, soft);
  cylinder(M.dark, ax - .17, ay, z - .127, .16, .014, { axis: 'z', seg: 12, res: 12 });
  cylinder(M.steel, ax - .17, ay, z - .141, .05, .010, { axis: 'z', seg: 8, res: 12 });
  for (let i = -2; i <= 2; i++) box(M.steel, ax - .17, ay + i * .053, z - .141, .27, .013, .009);
  for (let i = 0; i < 5; i++) box(M.pipe, ax + .23, ay - .14 + i * .067, z - .127, .19, .017, .012);
  box(M.trim, ax + .48, ay - .32, z - .023, .045, .63, .046);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .13);
    cylinder(M.pipe, x, (f.eave + .10) / 2, z - .065, .032, f.eave - .10, { seg: 8, res: 12 });
    for (let y = .45; y < f.eave; y += 1.1) box(M.dark, x, y, z - .032, .08, .035, .064);
    box(M.pipe, x, .10, z - .09, .065, .07, .12);
  }
  if (f.B) box(M.pipe, f.cx, f.eave - .10, z - .075, f.bw - .20, .065, .07);
  else for (const s of [-1, 1]) {
    box(M.pipe, f.cx + s * (f.bw / 2 + .11), f.eave - .07, f.cz, .055, .07, f.bd + .24);
    box(M.pipe, f.cx + s * (f.bw / 2 - .01), f.eave - .07, z - .065, .29, .055, .055);
  }
  // Retain the source's long low teal ceramic panel and five slender dividers.
  box(M.ceramic, f.right + .05, 1.25, f.cz, .08, 1.00, .65 * f.bd);
  for (let i = 0; i < 5; i++) box(M.trim, f.right + .10, 1.25, f.cz + (i - 2) * .15 * f.bd, .04, 1.00, .05);
  if (!f.B) {
    const x = f.cx - .36 * f.bw, zz = f.cz - .24 * f.bd;
    const surface = f.eave + (4.68 - f.eave) * Math.sqrt(1 - ((x - f.cx) / (f.rw / 2)) ** 2);
    cylinder(M.steel, x, surface + .065, zz, .085, .24, { seg: 8, res: 12 });
    cylinder(M.slate, x, surface + .195, zz, .14, .045, { seg: 8, res: 12 });
  }
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), low = [-row.w / 2, 0, -row.d / 2], high = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(min - low[k]) > .000002 || Math.abs(max - high[k]) > .000002) throw Error(`L14 bounds ${k}: ${min} .. ${max}, expected ${low[k]} .. ${high[k]}`);
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('ceramic', [.1912, .53328, .50289, 1]);
  add('canopy', f.B ? [.30, .38, .17, 1] : [.28315, .36625, .18116, 1]);
  add('door', f.diving ? (f.B ? [.09, .19, .30, 1] : [.10, .29, .28, 1]) : f.B ? [.085, .20, .32, 1] : [.13843, .26225, .22697, 1]);
  add('accent', f.diving ? (f.B ? [.12, .23, .34, 1] : [.10, .31, .29, 1]) : f.B ? [.10, .23, .36, 1] : [.10, .29, .24, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('dark', rgb(P.charcoal, .33));
  add('steel', rgb(P.steel, .47)); add('pipe', rgb(P.teal, .48));
  add('curtain', rgb(f.B ? P.lilac : P.peach)); add('lamp', rgb(P.butter));
  add('safety', [P.clay[0] / 255, P.clay[1] / 255 * .47, P.clay[2] / 255 * .28, 1]);
  add('pot', rgb(f.B ? P.teal : P.clay, .72)); add('soil', rgb(P.charcoal, .24));
  add('leaf', rgb(P.sage, .35)); add('leafLight', rgb(P.mint, .49));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f, row);
  entrance(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f.px + (i ? .3 : -.3) * f.pw, 1.165, f.pf, .23 * f.pw + .13, 1.23, 0, f, true);
  for (const t of [-.3, 0, .3]) window(M, f.right, 2.39, f.cz + t * f.bd, .17 * f.bd + .13, .78, 90, f);
  street(M, f);
  rearDoor(M, f);
  utilities(M, f);
  exactBounds(row);
  // Two comparison revisions preserve source hues, recess panes, finish the
  // thresholds and add role-specific equipment and mounted rescue rings.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
