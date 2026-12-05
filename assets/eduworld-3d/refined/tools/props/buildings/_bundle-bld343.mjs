import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld343-art.mjs';

const soft = { seg: 1, res: 12 };
const rgb = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];
const normal = v => { const length = Math.hypot(...v); return v.map(n => n / length); };

// Original L12 halls: A has a shallow elliptical barrel, B three adjoining
// gable roof sections. The entrance wing grows and shifts left on B.
function form(row) {
  const B = row.short.includes('-b-'), ping = row.short.includes('-09-'); // cricket takes the second colour set
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const pw = bw * (B ? .6 : .45), pd = B ? 1.5 : .95;
  const front = cz + bd / 2, px = row.entrance.x, pz = front + .3;
  return { B, ping, paddle: false, ball: true, cx, cz, bw, bd, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: B ? 3.98 : 3.53,
    rw: bw + (B ? .1 : .3), rd: bd + .3, px, pw, pd, pz,
    pf: pz + pd / 2, pl: px - pw / 2, pr: px + pw / 2,
    sideZ: [-.3, 0, .3].map(t => cz + t * bd), sign: (ping ? 2 : 0) + (B ? 1 : 0) };
}

function face(material, vertices, normals) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = normal([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: normals ? normals.flat() : vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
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
  return p;
}

function barrelRoof(M, f, row) {
  const rx = f.rw / 2, ry = row.h - f.eave, zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const arc = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return [f.cx - rx * Math.cos(a), f.eave + ry * Math.sin(a)];
  });
  for (let i = 0; i < 16; i++) {
    const a = arc[i], b = arc[i + 1];
    // Match the original's restrained facet normals instead of a glossy band.
    face(M.slate, [[...a, zb], [...a, zf], [...b, zf], [...b, zb]]);
  }
  for (const s of [-1, 1]) {
    const outline = [[f.cx, f.eave, f.cz + s * f.rd / 2], ...arc.map(p => [...p, f.cz + s * f.rd / 2])];
    face(M.trim, s > 0 ? outline.reverse() : outline);
  }
  for (const s of [-1, 1]) box(M.slate, f.cx + s * (rx - .025), f.eave - .035, f.cz, .05, .07, f.rd);
}

function ridge(M, x0, x1, y, z, radius) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3;
    face(M.slate, [[x0, y + radius * Math.sin(a), z + radius * Math.cos(a)],
      [x1, y + radius * Math.sin(a), z + radius * Math.cos(a)],
      [x1, y + radius * Math.sin(b), z + radius * Math.cos(b)],
      [x0, y + radius * Math.sin(b), z + radius * Math.cos(b)]]);
  }
}

function gableRoof(M, f, row) {
  const left = f.cx - f.rw / 2, right = f.cx + f.rw / 2, zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const peak = 4.83;
  for (let i = 0; i < 3; i++) {
    const a = left + f.rw * i / 3, b = left + f.rw * (i + 1) / 3;
    face(M.slate, [[a, f.eave, zf], [b, f.eave, zf], [b, peak, f.cz], [a, peak, f.cz]]);
    face(M.slate, [[b, f.eave, zb], [a, f.eave, zb], [a, peak, f.cz], [b, peak, f.cz]]);
    ridge(M, a, b, row.h - .05 * Math.sqrt(3) / 2, f.cz, .05);
  }
  face(M.slate, [[left, f.eave - .10, zb], [left, f.eave - .10, zf], [left, f.eave, zf], [left, peak, f.cz], [left, f.eave, zb]]);
  face(M.slate, [[right, f.eave - .10, zf], [right, f.eave - .10, zb], [right, f.eave, zb], [right, peak, f.cz], [right, f.eave, zf]]);
  for (const z of [zb, zf]) box(M.slate, f.cx, 3.93, z, f.rw, .12, .09);
  // Keep the original wide cream unit's plan. A fitted curb exposes its low
  // louvered box above the slope instead of burying it in the roof surface.
  const vx = f.cx - .32 * f.bw, vz = f.cz - .22 * f.bd;
  const roofY = z => f.eave + (peak - f.eave) * (1 - Math.abs(z - f.cz) / (f.rd / 2));
  const zl = vz - .2925, zr = vz + .2925, curb = roofY(zr) + .012;
  for (const s of [-1, 1]) {
    const x = vx + s * .45, outline = [[x, roofY(zl), zl], [x, roofY(zr), zr], [x, curb, zr], [x, curb, zl]];
    face(M.steel, s > 0 ? outline.reverse() : outline);
  }
  for (const s of [-1, 1]) {
    const z = vz + s * .2925, outline = [[vx - .45, roofY(z), z], [vx + .45, roofY(z), z], [vx + .45, curb, z], [vx - .45, curb, z]];
    face(M.steel, s > 0 ? outline : outline.reverse());
  }
  box(M.trim, vx, curb + .06, vz, .90, .12, .585);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(M.slate, vx, curb + .028 + i * .032, vz + s * .2995, .70, .014, .014);
}

function shell(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (f.eave + .18) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (f.B) gableRoof(M, f, row); else barrelRoof(M, f, row);
  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.slate, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .2), 2.42, f.pz, .10, .28, f.pd + .4);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .2), f.pw + .4, .28, .10);
    box(M.trim, f.cx + s * (f.bw / 2 - .07), 1.81, f.front + .008, .14, 3.26, .016);
  }
  // Full original 70 cm awning depth and 13 cm solid olive fascia.
  box(M.canopy, f.px, 2.115, f.pf + .30, f.pw + .25, .13, .70);
  box(M.canopy, f.px, 2.037, f.pf + .636, f.pw + .25, .026, .028);
  for (const dx of [-.30, .30]) {
    box(M.dark, f.px + f.pw * dx, 2.025, f.pf + .18, .32, .05, .12);
    box(M.lamp, f.px + f.pw * dx, 1.991, f.pf + .18, .25, .018, .08);
  }
  // A standing sign retains its original place above the entrance parapet.
  roundedBox(M.accent, f.px, 2.695, f.pf + .08, 1.8, .75, .09, .018, soft);
  label(M.sign, [(f.sign % 2) * 256, Math.floor(f.sign / 2) * 128, 256, 75],
    f.px, 2.79, f.pf + .132, 1.72, .50, '+z', 512, 256);
  for (const s of [-1, 1]) box(M.dark, f.px + s * .57, 2.45, f.pf + .08, .035, .34, .035);
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .05, .14, .23, .10);
    box(M.lamp, 0, 0, .111, .095, .15, .022);
    box(M.dark, 0, .13, .06, .19, .03, .12);
  });
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.pf - .20) > .00001) throw Error('Unexpected L12 entrance');
  // Narrow returns join the original entrance block to the catalog door plane.
  const depth = z - f.pf;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .405, .94, f.pf + depth / 2, .07, 1.52, depth);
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
  label(M.labels, [0, 160, 256, 32], f.px, 1.94, f.pf + .008, 1.48, .115);
}

function ring(M, x, y, z, rx, ry) {
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
    face(M.brass, [[x + rx * Math.cos(a), y + ry * Math.sin(a), z],
      [x + rx * Math.cos(b), y + ry * Math.sin(b), z],
      [x + (rx - .017) * Math.cos(b), y + (ry - .017) * Math.sin(b), z],
      [x + (rx - .017) * Math.cos(a), y + (ry - .017) * Math.sin(a), z]]);
  }
}

function display(M, width, f, scene) {
  box(M.wood, 0, -.34, .116, width, .035, .04, { uv: .6 });
  if (scene === 0) {
    const xx = -.16 * width;
    ring(M, xx, .13, .126, .13, .18);
    box(M.door, xx, -.1775, .126, .035, .29, .022);
    for (const dx of [-.055, 0, .055]) box(M.trim, xx + dx, .13, .128, .006, .29, .006);
    for (const dy of [-.08, 0, .08]) box(M.trim, xx, .13 + dy, .128, .20, .006, .006);
    for (let i = 0; i < 2; i++) {
      box(M.accent, width * .25 + (i - .5) * .16, -.1725, .119, .12, .30, .025);
      box(M.trim, width * .25 + (i - .5) * .16, -.015, .123, .13, .035, .025);
    }
  } else if (scene === 0) {
    box(M.door, 0, -.20, .123, width * .76, .045, .03);
    for (const s of [-1, 1]) box(M.dark, s * width * .26, -.27, .12, .025, .12, .025);
    box(M.trim, 0, -.10, .123, .012, .18, .035);
    box(M.trim, 0, -.015, .125, width * .69, .012, .014);
    for (const s of [-1, 1]) {
      box(M.dark, s * width * .26, .17, .112, .10, .035, .022);
      cylinder(s > 0 ? M.red : M.dark, s * width * .26, .17, .125, .11, .018, { axis: 'z', seg: 12, res: 12 });
      box(M.wood, s * width * .26, .01, .125, .035, .12, .018);
    }
  } else {
    box(M.accent, -.17 * width, -.1625, .123, .24, .32, .024);
    box(M.dark, -.17 * width, .08, .12, .025, .18, .022);
    box(M.dark, -.17 * width, .16, .125, .33, .21, .022);
    box(M.screen, -.17 * width, .17, .140, .28, .15, .008);
    box(M.pot, .25 * width, -.2475, .123, .14, .15, .022);
    box(M.leafLight, .25 * width, -.0775, .129, .20, .19, .018);
    if (f.B) {
      box(M.brass, .24 * width, .21, .125, .13, .14, .022);
      box(M.brass, .24 * width, .12, .125, .025, .09, .02);
      box(M.wood, .24 * width, .065, .125, .16, .025, .025);
    }
  }
}

function window(M, x, y, z, w, h, angle, f, scene = -1) {
  local(x, y, z, angle, () => {
    // Original opaque jade panes stay flat; objects are recessed behind bars.
    box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
    }
    if (scene >= 0) display(M, w - .21, f, scene);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), .01, .117, .075, h - .20, .012);
      box(M.accent, .25 * w, -h / 2 + .19, .117, .14, .17, .02);
      box(M.trim, .25 * w, -h / 2 + .29, .12, .15, .025, .02);
    }
    box(M.trim, 0, 0, .143, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .143, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .10, w + .09, .07, .19);
  });
}

function bud(mat, x, y, z, rx, ry, rz) {
  const vertices = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y + ry, z], [x, y - ry, z]];
  const part = { material: mat, positions: vertices.flat(), normals: [-1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1, 0, 1, 0, 0, -1, 0],
    uvs: [0, .5, .25, .5, .5, .5, .75, .5, .5, 1, .5, 0], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5],
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } };
  allParts().push(part);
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

function bench(M, x, z, width = 1.36) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .20, z, .055, .40, .34);
    box(M.dark, x + s * width * .35, .59, z - .14, .04, .47, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .11, width, .05, .09, { uv: .75 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .64 + i * .12, z - .14, width, .085, .035, { uv: .75 });
}

function sportsBadge(M, f) {
  const x = f.cx + (f.B ? .38 : .355) * f.bw, y = 2.67, z = f.front;
  cylinder(M.trim, x, y, z + .025, .34, .05, { axis: 'z', seg: 20, res: 12 });
  if (f.ball) {
    cylinder(M.lamp, x, y + .02, z + .06, .16, .02, { axis: 'z', seg: 16, res: 12 });
    for (const [dx, dy] of [[0, 0], [.09, .06], [-.09, .06], [.06, -.09], [-.06, -.09]])
      cylinder(M.dark, x + dx, y + .02 + dy, z + .072, .035, .01, { axis: 'z', seg: 5, res: 12 });
  } else if (f.paddle) {
    cylinder(M.red, x - .065, y + .055, z + .060, .14, .020, { axis: 'z', seg: 16, res: 12 });
    const handle = box(M.wood, x + .015, y - .14, z + .060, .055, .23, .020);
    transform(handle, { rotZ: 28, about: [x + .015, y - .14, z + .060] });
    bud(M.lamp, x + .17, y + .15, z + .075, .06, .06, .025);
  } else {
    ring(M, x, y + .07, z + .056, .14, .18);
    box(M.door, x, y - .17, z + .059, .04, .18, .018);
    for (const dx of [-.06, 0, .06]) box(M.accent, x + dx, y + .07, z + .059, .008, .29, .018);
    for (const dy of [-.08, 0, .08]) box(M.accent, x, y + .07 + dy, z + .059, .22, .008, .018);
  }
  box(M.accent, x, 2.15, z + .018, .70, .15, .036);
  label(M.labels, [(f.sign % 2) * 128, Math.floor(f.sign / 2) * 32, 128, 32], x, 2.15, z + .042, .65, .12);
}

function equipmentTrolley(M, f) {
  const x = f.right - .65, z = f.front + .15;
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    cylinder(M.dark, x + s * .24, .055, z + t * .11, .055, .045, { axis: 'x', seg: 8, res: 12 });
    box(M.pipe, x + s * .235, .19, z + t * .115, .025, .27, .025);
    box(M.pipe, x + s * .265, .48, z + t * .125, .03, .34, .03);
  }
  box(M.steel, x, .325, z, .56, .025, .28);
  for (const t of [-1, 1]) for (const y of [.39, .50, .61]) box(M.pipe, x, y, z + t * .125, .56, .025, .025);
  for (const s of [-1, 1]) {
    box(M.pipe, x + s * .265, .61, z, .03, .025, .28);
    box(M.pipe, x + s * .235, .70, z - .125, .025, .38, .025);
  }
  box(M.pipe, x, .89, z - .125, .495, .03, .03);
  if (f.paddle) {
    for (let i = 0; i < 6; i++) bud(M.lamp, x + (i % 3 - 1) * .13, .388, z + (Math.floor(i / 3) - .5) * .11, .05, .05, .05);
    box(M.door, x, .49, z - .06, .36, .30, .05);
    box(M.trim, x, .6525, z - .06, .39, .025, .06);
  } else for (let i = 0; i < 3; i++) {
    cylinder(M.accent, x + (i - 1) * .15, .49, z, .055, .30, { seg: 8, res: 12 });
    cylinder(M.trim, x + (i - 1) * .15, .648, z, .06, .025, { seg: 8, res: 12 });
  }
}

function street(M, f) {
  const bx = f.pr + (f.right - f.pr) * .48;
  bench(M, bx, f.front + .44, f.B ? 1.55 : 1.30);
  plant(M, f.right - .31, f.front + .76, f.B ? 1.1 : .95);
  plant(M, f.B ? f.pr + .32 : f.pl - .32, f.pf + .14, .80);
  const nx = f.B ? f.pr + .87 : f.pl - .77;
  box(M.accent, nx, 1.64, f.front + .04, .91, 1.04, .08);
  label(M.labels, [f.ping ? 128 : 0, 64, 128, 96], nx, 1.69, f.front + .087, .80, .75);
  box(M.brass, nx, 1.18, f.front + .087, .78, .018, .014);
  label(M.labels, [0, 160, 256, 32], nx, 1.24, f.front + .091, .77, .09);
  // Two simple bicycle hoops are grounded on the unpaved front margin.
  const rx = f.B ? f.right - .91 : f.left + .70, rz = f.front + .57;
  for (const dx of [-.27, .27]) {
    for (const s of [-1, 1]) cylinder(M.pipe, rx + dx, .30, rz + s * .19, .028, .60, { seg: 6, res: 12 });
    cylinder(M.pipe, rx + dx, .60, rz, .028, .38, { axis: 'z', seg: 6, res: 12 });
  }
  sportsBadge(M, f);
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
    box(M.brass, .27, 1.03, .111, .025, .19, .028);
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
  for (let i = 0; i < 2; i++) {
    const x = f.B ? f.pr + .38 + i * .42 : f.pl - .82 - i * .42, bz = f.front + .25;
    roundedBox(i ? M.canopy : M.accent, x, .26, bz, .31, .52, .32, .016, soft);
    box(M.dark, x, .54, bz, .35, .04, .35);
    box(M.brass, x, .45, bz + .17, .11, .025, .020);
    label(M.labels, [i * 128, 192, 128, 32], x, .31, bz + .167, .26, .08);
  }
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
    if (Math.abs(min - low[k]) > .000002 || Math.abs(max - high[k]) > .000002) throw Error(`L12 bounds ${k}: ${min} .. ${max}, expected ${low[k]} .. ${high[k]}`);
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('canopy', f.B ? [.30, .38, .17, 1] : [.28315, .36625, .18116, 1]);
  add('door', f.ping ? (f.B ? [.27, .095, .16, 1] : [.30, .14, .075, 1]) : f.B ? [.095, .18, .28, 1] : [.13843, .26225, .22697, 1]);
  add('accent', f.ping ? (f.B ? [.29, .10, .18, 1] : [.30, .15, .085, 1]) : f.B ? [.10, .20, .30, 1] : [.115, .28, .205, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('dark', rgb(P.charcoal, .33));
  add('steel', rgb(P.steel, .47)); add('pipe', rgb(P.teal, .48));
  add('curtain', rgb(f.B ? P.lilac : P.peach)); add('lamp', rgb(P.butter));
  add('pot', rgb(f.B ? P.teal : P.clay, .72)); add('soil', rgb(P.charcoal, .24));
  add('leaf', rgb(P.sage, .35)); add('leafLight', rgb(P.mint, .49));
  add('red', [P.clay[0] / 255 * .75, P.clay[1] / 255 * .27, P.clay[2] / 255 * .22, 1]);
  add('screen', rgb(P.sky, .73));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f, row);
  entrance(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f.px + (i ? .3 : -.3) * f.pw, 1.165,
    f.pf, .23 * f.pw + .13, 1.23, 0, f, i);
  for (const z of f.sideZ) window(M, f.right, 2.39, z, .17 * f.bd + .13, .78, 90, f);
  street(M, f);
  rearDoor(M, f);
  utilities(M, f);
  exactBounds(row);
  // Comparison pass 1: the default .55 bake darkened the nested cream shells
  // and slate roofs. Preserve the source hues with the specified lighter bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
