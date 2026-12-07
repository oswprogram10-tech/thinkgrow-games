import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld388-art.mjs';

const soft = { seg: 1, res: 16 };
const rgb = c => [...c.map(v => v / 255), 1];
const unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

// Plans measured from both catalog originals; the offsets make the complete
// model (including its original right-hand sills) centered, not just the hall.
function form(row) {
  const B = /-b-/.test(row.short ?? row.id ?? row.name);
  const cx = B ? -.0225 : -.06, cz = B ? -.775 : -.615;
  const bw = row.w - (B ? .345 : .27), bd = row.d - (B ? 1.85 : 1.62);
  const front = cz + bd / 2, pw = bw * (B ? .6 : .45), pd = B ? 1.5 : .95;
  const px = row.entrance.x, pz = front + .3;
  return { B, cx, cz, bw, bd, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: B ? 3.98 : 3.53,
    px, pz, pw, pd, pf: pz + pd / 2, pl: px - pw / 2, pr: px + pw / 2,
    rw: bw + (B ? .3 : .1), rd: bd + .3 };
}

function face(material, vertices, normals) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: normals ? normals.flat() : vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p);
  return p;
}

function local(x, y, z, angle, draw) {
  const start = allParts().length;
  draw();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function gableRoof(M, f, row) {
  const l = f.cx - f.rw / 2, r = f.cx + f.rw / 2;
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2, peak = 4.23;
  // Three adjoining original roof panels retain both shallow slopes and the
  // continuous left-to-right ridge. No tile texture on this smooth slate roof.
  for (let i = 0; i < 3; i++) {
    const a = l + (r - l) * i / 3, b = l + (r - l) * (i + 1) / 3;
    face(M.roof, [[a, f.eave, zf], [b, f.eave, zf], [b, peak, f.cz], [a, peak, f.cz]]);
    face(M.roof, [[b, f.eave, zb], [a, f.eave, zb], [a, peak, f.cz], [b, peak, f.cz]]);
    const yy = row.h - .05 * Math.sqrt(3) / 2;
    for (let j = 0; j < 6; j++) {
      const t = j * Math.PI / 3, u = (j + 1) * Math.PI / 3;
      face(M.roof, [[a, yy + .05 * Math.sin(t), f.cz + .05 * Math.cos(t)],
        [b, yy + .05 * Math.sin(t), f.cz + .05 * Math.cos(t)],
        [b, yy + .05 * Math.sin(u), f.cz + .05 * Math.cos(u)],
        [a, yy + .05 * Math.sin(u), f.cz + .05 * Math.cos(u)]]);
    }
  }
  face(M.roof, [[l, f.eave - .10, zb], [l, f.eave - .10, zf], [l, f.eave, zf], [l, peak, f.cz], [l, f.eave, zb]]);
  face(M.roof, [[r, f.eave - .10, zf], [r, f.eave - .10, zb], [r, f.eave, zb], [r, peak, f.cz], [r, f.eave, zf]]);
  for (const z of [zb, zf]) box(M.roof, f.cx, f.eave - .05, z, f.rw, .12, .09);
}

function barrelRoof(M, f, row) {
  const rx = f.rw / 2, ry = row.h - f.eave;
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const arc = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return [f.cx - rx * Math.cos(a), f.eave + ry * Math.sin(a)];
  });
  for (let i = 0; i < 16; i++) {
    const a = arc[i], b = arc[i + 1];
    face(M.roof, [[...a, zb], [...a, zf], [...b, zf], [...b, zb]]);
  }
  // The cream curved end walls stay solid, at both ends of the hall.
  for (const s of [-1, 1]) {
    const outline = [[f.cx, f.eave, f.cz + s * f.rd / 2], ...arc.map(v => [...v, f.cz + s * f.rd / 2])];
    face(M.trim, s > 0 ? outline.reverse() : outline);
  }
  for (const s of [-1, 1]) box(M.roof, f.cx + s * (rx - .0225), f.eave - .035, f.cz, .045, .07, f.rd);
}

function roofVent(M, f, row) {
  if (f.B) return; // the original barrel roof carries no rooftop unit (main review)
  const x = f.cx - f.bw * .32, z = f.cz - f.bd * .22;
  const roofY = xx => {
    const rx = f.rw / 2, angle = Math.acos(Math.max(-1, Math.min(1, -(xx - f.cx) / rx)));
    const i = Math.min(15, Math.floor(angle / Math.PI * 16));
    const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
    const xa = f.cx - rx * Math.cos(a), xb = f.cx - rx * Math.cos(b);
    const t = (xx - xa) / (xb - xa);
    return f.eave + (row.h - f.eave) * (Math.sin(a) * (1 - t) + Math.sin(b) * t);
  };
  const y = f.B ? roofY(x + .45) + .008 : 4.23 - .7 * Math.abs(z - f.cz) / (f.rd / 2);
  if (f.B) {
    // A fitted solid curb exposes the original low, wide unit on the barrel,
    // without exceeding the ridge or turning its 90 cm box into a chimney.
    for (const s of [-1, 1]) {
      const zz = z + s * .2925;
      const v = [[x - .45, roofY(x - .45), zz], [x + .45, roofY(x + .45), zz], [x + .45, y, zz], [x - .45, y, zz]];
      face(M.steel, s > 0 ? v : v.reverse());
      const xx = x + s * .45, yy = roofY(xx);
      const end = [[xx, yy, z - .2925], [xx, yy, z + .2925], [xx, y, z + .2925], [xx, y, z - .2925]];
      face(M.steel, s > 0 ? end.reverse() : end);
    }
    box(M.trim, x, y + .07, z, .90, .14, .585);
    for (let i = 0; i < 3; i++) box(M.roof, x, y + .025 + i * .035, z + .300, .72, .016, .015);
  } else {
    const angle = Math.atan(.7 / (f.rd / 2)), slope = -angle * 180 / Math.PI;
    const by = y + .0375 / Math.cos(angle), cy = y + .1025 / Math.cos(angle);
    const base = box(M.steel, x, by, z, .60, .075, .36);
    transform(base, { rotX: slope, about: [x, by, z] });
    const cap = box(M.trim, x, cy, z, .64, .055, .39);
    transform(cap, { rotX: slope, about: [x, cy, z] });
  }
}

function shell(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (f.eave + .18) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (f.B) barrelRoof(M, f, row); else gableRoof(M, f, row);
  roofVent(M, f, row);
  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.roof, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .2), 2.42, f.pz, .10, .28, f.pd + .4);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .2), f.pw + .4, .28, .10);
  }
  // Original 70 cm-deep olive canopy, still a substantial 13 cm slab.
  box(M.canopy, f.px, 2.115, f.pf + .30, f.pw + .25, .13, .70);
  roundedBox(M.accent, f.px, 2.695, f.pf + .08, 1.8, .75, .09, .015, soft);
  label(M.sign, [0, f.B ? 128 : 0, 256, 128], f.px, 2.695, f.pf + .132, 1.73, .68);
  for (const s of [-1, 1]) box(M.dark, f.px + s * .58, 2.44, f.pf + .08, .035, .29, .035);
  for (const s of [-1, 1]) {
    box(M.trim, f.cx + s * (f.bw / 2 - .065), (f.eave + .18) / 2, f.front + .012, .13, f.eave - .18, .024);
    box(M.trim, f.cx + s * (f.bw / 2 - .065), (f.eave + .18) / 2, f.back - .012, .13, f.eave - .18, .024);
  }
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .035, .14, .22, .07);
    box(M.lamp, 0, 0, .082, .095, .145, .024);
    box(M.dark, 0, .12, .050, .19, .035, .10);
  });
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.pf - .2) > .00001) throw Error('Unexpected L07 entrance marker');
  const depth = z - f.pf;
  for (const s of [-1, 1]) {
    // Dark solid returns connect the catalog door plane to the entrance wing.
    box(M.door, x + s * .405, .94, f.pf + depth / 2, .07, 1.52, depth);
    box(M.trim, x + s * .405, .94, z - .025, .07, 1.52, .08);
  }
  box(M.trim, x, 1.665, f.pf + depth / 2, .88, .07, depth + .04);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .010, .018, 1.20, .020);
  box(M.brass, x + .235, .91, z + .050, .025, .23, .026);
  for (const yy of [.81, 1.01]) box(M.brass, x + .235, yy, z + .027, .025, .025, .054);
  box(M.stone, x, .04, z + .10, .96, .08, .28);
  box(M.trim, x, .115, z + .01, .87, .07, .23);
  box(M.dark, x, .154, z + .005, .66, .008, .15);
  label(M.labels, [0, 32, 128, 32], x - .025, 1.33, z + .023, .45, .11);
  lamp(M, x + .54, 1.77, f.pf);
  box(M.accent, x - .58, 1.85, f.pf + .025, .39, .15, .05);
  label(M.labels, [f.B ? 128 : 0, 0, 128, 32], x - .58, 1.85, f.pf + .057, .37, .12);
  label(M.labels, [0, 64, 256, 32], f.px, 1.947, f.pf + .008, Math.min(1.85, f.pw * .51), .115);
  for (const s of [-1, 1]) {
    box(M.dark, f.px + s * f.pw * .30, 2.025, f.pf + .20, .31, .05, .13);
    box(M.lamp, f.px + s * f.pw * .30, 1.991, f.pf + .20, .24, .018, .08);
  }
}

function ticketDisplay(M, w, equipment, B) {
  box(M.wood, 0, -.34, .109, w - .07, .045, .045);
  if (equipment) {
    box(M.dark, -.12 * w, -.235, .119, .24, .12, .027);
    box(M.steel, -.12 * w, -.12, .121, .33, .15, .031);
    cylinder(M.dark, -.12 * w + .16, -.10, .145, .065, .025, { axis: 'z', seg: 12, res: 12 });
    for (const dx of [-.10, .10]) {
      cylinder(M.brass, -.12 * w + dx, .045, .126, .087, .025, { axis: 'z', seg: 12, res: 12 });
      cylinder(M.dark, -.12 * w + dx, .045, .144, .025, .014, { axis: 'z', seg: 8, res: 12 });
    }
    box(M.pot, w * .30, -.25, .12, .11, .14, .024);
    leaf(M.leafLight, w * .30, -.11, .131, .08, .12, .012);
  } else {
    box(M.accent, -.16 * w, -.205, .119, .25, .23, .025);
    box(M.dark, -.16 * w, -.015, .119, .035, .15, .025);
    box(M.dark, -.16 * w, .10, .122, .34, .22, .025);
    box(M.screen, -.16 * w, .11, .141, .28, .15, .009);
    box(M.paper, w * .26, -.29, .122, .16, .05, .026);
    box(M.paper, w * .26 + .025, -.25, .126, .12, .035, .026);
    box(B ? M.violet : M.pot, w * .28, .14, .121, .17, .22, .02);
    box(M.brass, w * .28, .13, .136, .11, .022, .01);
  }
}

function window(M, x, y, z, w, h, angle = 0, display) {
  local(x, y, z, angle, () => {
    // Original flat jade glazing remains opaque; inset display silhouettes sit
    // between its backing and the projecting original mullions, never coplanar.
    box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
    }
    if (display) display(w - .19);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), 0, .116, .075, h - .18, .012);
      for (let i = 0; i < 3; i++) box(i % 2 ? M.pot : M.accent, w * .17 + (i - 1) * .07, -h / 2 + .16, .119, .052, .18 + i % 2 * .04, .02);
    }
    box(M.trim, 0, 0, .143, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .143, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .10, w + .09, .07, .19);
  });
}

function leaf(mat, x, y, z, rx, ry, rz) {
  const v = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y + ry, z], [x, y - ry, z]];
  allParts().push({ material: mat, positions: v.flat(), normals: [[-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1], [0, 1, 0], [0, -1, 0]].flat(),
    uvs: [0, .5, .25, .5, .5, .5, .75, .5, .5, 1, .5, 0], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5],
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function plant(M, x, z, B, scale = 1) {
  cylinder(B ? M.violet : M.pot, x, .15 * scale, z, .16 * scale, .30 * scale, { seg: 8, res: 12 });
  cylinder(M.trim, x, .29 * scale, z, .17 * scale, .045 * scale, { seg: 8, res: 12 });
  cylinder(M.soil, x, .317 * scale, z, .135 * scale, .015 * scale, { seg: 8, res: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .075 * scale, zz = z + Math.sin(a) * .075 * scale;
    box(M.leaf, xx, .43 * scale, zz, .018, .23 * scale, .018);
    leaf(i % 2 ? M.leaf : M.leafLight, xx, (.54 + i % 2 * .08) * scale, zz, .13 * scale, .16 * scale, .105 * scale);
  }
}

function bench(M, x, z, B) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .49, .205, z, .055, .41, .37);
    box(M.dark, x + s * .49, .61, z - .15, .045, .48, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .435, z - .12 + i * .12, 1.42, .05, .095, { uv: .7 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .66 + i * .12, z - .15, 1.42, .085, .04, { uv: .7 });
  if (B) {
    box(M.violet, x + .31, .49, z, .29, .06, .28);
    box(M.paper, x - .30, .48, z, .24, .03, .17);
  }
}

function posterCase(M, f) {
  const x = f.cx - f.bw * .34, z = f.front + .11;
  for (const dx of [-.45, .45]) for (const yy of [1.35, 2.65])
    box(M.dark, x + dx, yy, f.front + .06, .075, .065, .12);
  box(M.accent, x, 2, z + .04, 1.20, 1.6, .08);
  label(M.poster, [f.B ? 128 : 0, 0, 128, 192], x, 2, z + .087, 1.08, 1.46);
  for (const s of [-1, 1]) box(M.brass, x + s * .565, 2, z + .089, .025, 1.53, .022);
  for (const s of [-1, 1]) box(M.brass, x, 2 + s * .755, z + .089, 1.13, .025, .022);
  box(M.dark, x, 2.84, z + .005, .75, .045, .19);
  box(M.dark, x, 2.84, f.front + .04, .16, .045, .08);
  box(M.lamp, x, 2.812, z + .035, .60, .015, .12);
}

function utilities(M, f) {
  const x = f.right - .68, z = f.front;
  for (const s of [-1, 1]) box(M.dark, x + s * .28, 2.62, z + .13, .045, .13, .26);
  roundedBox(M.steel, x, 2.88, z + .15, .82, .43, .30, .025, soft);
  cylinder(M.dark, x - .14, 2.88, z + .312, .15, .025, { axis: 'z', seg: 16, res: 12 });
  cylinder(M.steel, x - .14, 2.88, z + .331, .038, .018, { axis: 'z', seg: 8, res: 12 });
  for (let i = 0; i < 5; i++) box(M.trim, x - .14, 2.77 + i * .055, z + .338, .27, .012, .014);
  for (let i = 0; i < 4; i++) box(M.dark, x + .23, 2.77 + i * .07, z + .309, .17, .018, .012);
  box(M.pipe, x + .40, 1.52, z + .07, .035, 2.43, .035);
  box(M.pipe, x + .365, 2.72, z + .12, .08, .035, .13);
  for (const xx of [f.left + .12, f.right - .16]) {
    cylinder(M.pipe, xx, (f.eave + .2) / 2, f.front + .058, .033, f.eave - .2, { seg: 8, res: 12 });
    for (const y of [.5, 1.65, 2.8]) box(M.dark, xx, y, f.front + .026, .09, .025, .052);
    box(M.pipe, xx, .19, f.front + .105, .066, .066, .12);
    if (!f.B) box(M.pipe, xx, f.eave - .035, f.front + .115, .066, .066, .16);
    else {
      const gx = xx < f.cx ? f.cx - f.rw / 2 + .025 : f.cx + f.rw / 2 - .025;
      box(M.pipe, (xx + gx) / 2, f.eave - .035, f.front + .058, Math.abs(xx - gx) + .035, .055, .055);
    }
  }
  // A real rear service door, framed and stepped, stays inside the roof extent.
  const dx = f.cx + f.bw * .20;
  local(dx, 0, f.back, 180, () => {
    box(M.door, 0, .97, .03, .76, 1.62, .06);
    for (const s of [-1, 1]) box(M.trim, s * .41, .99, .045, .06, 1.69, .09);
    box(M.trim, 0, 1.805, .045, .88, .06, .09);
    box(M.glass, 0, 1.41, .069, .44, .32, .018);
    box(M.brass, .25, .96, .084, .025, .22, .025);
    box(M.stone, 0, .04, f.B ? .065 : .0875, 1.02, .08, f.B ? .14 : .185);
    box(M.trim, 0, .12, .045, .89, .08, .14);
    label(M.labels, [0, 160, 128, 32], 0, .61, .067, .59, .13, '+z');
    box(M.canopy, 0, 1.97, .065, 1.08, .07, .13);
  });
  lamp(M, dx - .62, 1.78, f.back, 180);
  for (const xx of [f.cx - f.bw * .28, f.cx - f.bw * .10]) {
    box(M.steel, xx, 2.47, f.back - .027, .94, .43, .054);
    for (let i = 0; i < 5; i++) box(M.dark, xx, 2.33 + i * .07, f.back - .062, .77, .023, .016);
  }
}

function street(M, f) {
  const bx = f.B ? f.right - 1.55 : (f.pr + f.right) / 2;
  bench(M, bx, f.front + .42, f.B);
  plant(M, f.pr + .38, f.pf + .10, f.B, f.B ? 1.08 : .92);
  plant(M, f.pl - .38, f.pf + .10, f.B, .77);
  for (let i = 0; i < 2; i++) {
    const xx = f.right - .35 - i * .34, zz = f.front + .75;
    roundedBox(i ? M.steel : M.accent, xx, .26, zz, .27, .52, .29, .018, soft);
    box(M.dark, xx, .525, zz, .29, .035, .31);
    box(M.dark, xx, .39, zz + .151, .17, .052, .015);
    label(M.labels, [i ? 128 : 0, 96, 128, 32], xx, .255, zz + .153, .23, .08);
  }
  // Freestanding screening notice, set beside the wing rather than blocking it.
  const xx = f.pr + .80, zz = f.pf + .23;
  const start = allParts().length;
  for (const s of [-1, 1]) {
    box(M.wood, xx + s * .255, .44, zz, .04, .88, .04);
  }
  box(M.wood, xx, .63, zz, .60, .68, .045);
  label(M.poster, [f.B ? 128 : 0, 0, 128, 192], xx, .63, zz + .030, .52, .60);
  for (const p of allParts().slice(start)) transform(p, {
    rotX: 8, about: [xx, 0, zz], move: [0, .02 * Math.sin(8 * Math.PI / 180) + 1e-8, 0],
  });
  for (const s of [-1, 1]) {
    const leg = box(M.wood, xx + s * .255, .44, zz + .36, .04, .88, .04);
    transform(leg, { rotX: -16, about: [xx + s * .255, 0, zz + .36],
      move: [0, .02 * Math.sin(16 * Math.PI / 180) + 1e-8, 0] });
    box(M.dark, xx + s * .255, .25, zz + .17, .025, .025, .29);
  }
  // Wing-side visitor information remains clear of the front windows.
  local(f.pr, 1.28, f.pz + .05, 90, () => {
    box(M.accent, 0, 0, .025, .52, .82, .05);
    label(M.poster, [f.B ? 128 : 0, 0, 128, 192], 0, .02, .057, .45, .69);
  });
}

export default async function make(row) {
  const f = form(row), textures = await bundleTextures();
  const materials = [], M = {};
  const add = (name, values) => { M[name] = materials.length; materials.push({ name: `cinema-${name}`, ...values }); };
  add('wall', { color: f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1] });
  add('trim', { color: [.947, .871, .708, 1] });
  add('stone', { color: [.64, .575, .435, 1] });
  add('roof', { color: [.122, .178, .202, 1] });
  add('canopy', { color: [.283, .366, .181, 1] });
  add('glass', { color: [.347, .624, .558, 1] });
  add('door', { color: f.B ? [.09, .235, .285, 1] : [.105, .265, .185, 1] });
  add('accent', { color: f.B ? [.075, .22, .31, 1] : [.075, .25, .16, 1] });
  add('brass', { color: [.617, .402, .165, 1] });
  add('dark', { color: [.075, .105, .115, 1] });
  add('steel', { color: rgb(P.steel) });
  add('pipe', { color: rgb(P.warmGrey) });
  add('lamp', { color: rgb(P.butter) });
  add('paper', { color: rgb(P.ivory) });
  add('curtain', { color: [.75, .79, .60, 1] });
  add('screen', { color: [.12, .31, .35, 1] });
  add('pot', { color: [.59, .255, .13, 1] });
  add('violet', { color: [.31, .21, .39, 1] });
  add('soil', { color: [.16, .115, .065, 1] });
  add('leaf', { color: [.16, .36, .13, 1] });
  add('leafLight', { color: [.30, .49, .18, 1] });
  add('sign', { texture: 0 });
  add('labels', { texture: 1 });
  add('poster', { texture: 2 });
  add('wood', { texture: 3 });
  shell(M, f, row);
  entrance(M, f, row);
  for (const s of [-1, 1]) window(M, f.px + s * f.pw * .3, 1.165, f.pf,
    f.pw * .23 + .13, 1.23, 0, w => ticketDisplay(M, w, s > 0, f.B));
  for (const dz of [-.30, 0, .30]) window(M, f.right, 2.39, f.cz + dz * f.bd,
    f.bd * .17 + .13, .78, 90);
  posterCase(M, f);
  utilities(M, f);
  street(M, f);
  for (const p of allParts()) {
    const n = p.positions.length / 3;
    if (!Number.isInteger(n) || p.normals.length !== n * 3 || p.uvs.length !== n * 2 ||
      ![...p.positions, ...p.normals, ...p.uvs].every(Number.isFinite) ||
      p.indices.some(i => !Number.isInteger(i) || i < 0 || i >= n)) throw Error('Invalid cinema geometry');
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Cinema point budget exceeded: ${points}`);
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  if (min.some((v, k) => Math.abs(v - expectedMin[k]) > 1e-7) ||
    max.some((v, k) => Math.abs(v - expectedMax[k]) > 1e-7)) throw Error(`Cinema catalog bounds mismatch: ${JSON.stringify({ min, max })}`);
  // The comparison renderer darkens the nested shell/roof heavily at .55.
  return { materials, textures, bake: { strength: .15 } };
}
