import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld254-art.mjs';

const rgb = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 form(row, B) method, measured against this bundle's originals.
// The clinics have a separate 1.4 m door canopy; both body centres are z=-.625.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = -.625;
  const bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  return { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((q, i) => q - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), normal = n.map(q => q / length), indices = [];
  const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function leaf(material, x, y, z, rx, ry, rz) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 6;
  for (let i = 0; i <= 4; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
      normals.push(...q.map(v => v / len)); uvs.push(j / seg, i / 4);
      if (i < 4 && j < seg) { const k = i * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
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

function hipRoof(M, f, H) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.roof, [fl, fr, rr, rl], 2.2); face(M.roof, [br, bl, rl, rr], 2.2);
  face(M.roof, [bl, fl, rl], 2.2); face(M.roof, [fr, br, rr], 2.2);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .018, z, hw, .036, .065);
}

function roofRoom(M, f, H) {
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.slate, x, 4.95, z, w + .4, d + .4, .7, { ridge: 'x', slab: .11, res: 0, uv: 2.2 });
  for (const s of [-1, 1]) box(M.slate, x, 4.9, z + s * (d / 2 + .2), w + .4, .12, .09);
  cylinder(M.slate, x, 5.65, z, H - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.6, z + d / 2 + .012, .45, .38, .024);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.48 + i * .07, z + d / 2 + .032, .36, .023, .016);
}

function clinicWindow(M, x, y, z, w, h, angle = 0, display = '', exam = false, B = false) {
  local(x, y, z, angle, () => {
    // Original opaque jade panes remain flat and clean. Muted interior silhouettes
    // are separated in depth from the pane and the original slender glazing bars.
    box(M.glass, 0, 0, .092, w - .13, h - .13, .026);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .095, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .095, w - .13, .065, .075);
      box(M.curtain, s * (w / 2 - .115), .01, .112, .065, h - .17, .012);
    }
    box(M.trim, 0, 0, .14, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .14, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .095, w + .09, .07, .19);
    if (display === 'waiting') {
      for (const s of [-1, 1]) {
        const xx = s * w * .23;
        roundedBox(M.interior, xx, -.23, .12, .27, .23, .016, .026, soft);
        box(M.wood, xx, -.36, .121, .29, .035, .025);
        for (const dx of [-.095, .095]) box(M.metal, xx + dx, -.42, .119, .014, .1, .014);
      }
      atlas(M.labels, w * .23, .24, .12, w * .34, .28, [exam ? 128 : 0, 150, 128, 66]);
    } else if (display === 'equipment') {
      if (exam) {
        box(M.cream, w * .16, -.29, .119, w * .42, .05, .024);
        box(M.navy, w * .17, -.12, .119, .28, .26, .02);
        box(M.sky, w * .17, -.115, .132, .2, .17, .006);
        box(M.trim, w * .17, -.245, .128, .035, .07, .012);
        box(M.cream, -w * .26, .23, .117, .25, .31, .018);
        for (let i = 0; i < 3; i++) {
          box(M.navy, -w * .26, .31 - i * .07, .132, .14 - i * .025, .015, .008);
        }
      } else {
        // The parallel bars and exercise ball distinguish rehabilitation from screening.
        for (const s of [-1, 1]) {
          box(M.steel, s * w * .25, -.255, .12, .025, .25, .02);
          box(M.wood, s * w * .25, -.11, .121, .15, .035, .025);
        }
        box(M.wood, 0, -.4, .12, w * .72, .04, .025);
        leaf(B ? M.sky : M.interior, w * .1, -.28, .119, .12, .12, .018);
        atlas(M.labels, -w * .21, .24, .12, w * .38, .28, [0, 150, 128, 66]);
      }
    } else {
      box(M.pot, w * .22, -h / 2 + .14, .119, .12, .13, .02);
      leaf(M.leaf, w * .22, -h / 2 + .26, .12, .1, .11, .016);
    }
  });
}

function entry(M, f, row) {
  const x = row.entrance.x, front = row.d / 2, depth = front - f.front;
  // The interaction point is .1 m beyond the exact footprint. A narrow glazed
  // porch follows its x coordinate to the edge, beneath the original door canopy.
  const bottom = .18, top = 1.83, height = top - bottom;
  // The porch floor stops before the two approach steps, so their risers remain visible.
  box(M.stone, x, .09, f.front + (depth - .32) / 2, .88, .18, depth - .32);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .405, (top + bottom) / 2, front - .04, .07, height, .08);
    box(M.trim, x + s * .405, .205, f.front + depth / 2, .07, .05, depth);
    box(M.trim, x + s * .405, top - .035, f.front + depth / 2, .07, .07, depth);
    box(M.trim, x + s * .405, .48, f.front + depth / 2, .055, .5, depth - .03);
    box(M.trim, x + s * .405, .7475, f.front + depth / 2, .055, .035, depth - .03);
    box(M.porchGlass, x + s * .405, 1.22, f.front + depth / 2, .018, .91, depth - .05);
  }
  box(M.trim, x, top - .035, front - .04, .88, .07, .08);
  box(M.door, x, .94, front - .065, .73, 1.52, .07);
  box(M.glass, x, 1.735, front - .05, .73, .08, .018);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .215, .94, front - .024, .018, 1.27, .012);
  box(M.brass, x + .23, .9, front - .008, .03, .2, .016);
  box(M.stone, x, .04, front - .16, .96, .08, .32);
  box(M.trim, x, .115, front - .18, .88, .07, .28);
  box(M.dark, x, .155, front - .14, .63, .01, .2);
  box(M.trim, x, .165, front - .035, .77, .03, .07);
  atlas(M.labels, x, 1.49, front - .023, .47, .08, [0, 74, 256, 36]);
  box(M.canopyGreen, x, 1.965, f.front + .8, 1.35, .13, 1.4);
  for (const s of [-1, 1]) box(M.brass, x + s * .405, 1.865, front - .12, .035, .08, .18);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw;
  local(x, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .045, .07, 1.57, .08);
    box(M.trim, 0, 1.715, .045, .81, .07, .08);
    for (const dx of [-.2, 0, .2]) box(M.brass, dx, .905, .142, .018, 1.25, .014);
    box(M.brass, .2, .92, .168, .03, .15, .024);
    box(M.stone, 0, .05, .12, .87, .1, .21);
    box(M.trim, 0, .14, .07, .75, .08, .14);
    atlas(M.labels, 0, 1.9, .009, .56, .13, [0, 112, 128, 34]);
    box(M.metal, .57, 1.65, .045, .14, .21, .09);
    box(M.lamp, .57, 1.65, .098, .09, .14, .016);
  });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .255 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  box(M.wood, x, floor + .37 * scale, z, .026, .25 * scale, .026);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .065 * scale,
      floor + (.4 + i * .045) * scale, z + Math.sin(a) * .05 * scale, .14 * scale, .13 * scale, .1 * scale);
  }
}

function bench(M, x, z, w = 1) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .35, .19, z, .055, .38, .26);
    box(M.metal, x + s * w * .35, .55, z - .1, .035, .35, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .08 + i * .08, w, .05, .07);
  for (const y of [.58, .7]) box(M.wood, x, y, z - .11, w, .085, .035);
}

function windowPlanter(M, x, front, exam) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .23, 2.99, front + .12, .035, .035, .24);
    box(M.metal, x + s * .23, 3.04, front + .225, .035, .13, .035);
  }
  box(M.pot, x, 3.075, front + .21, .65, .15, .18);
  box(M.dark, x, 3.153, front + .21, .59, .006, .12);
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * .19;
    leaf(M.leafLight, xx, 3.21, front + .21, .12, .09, .08);
    leaf(exam ? M.interior : M.lamp, xx, 3.29, front + .21, .05, .035, .045);
  }
}

function utilities(M, f, B) {
  const top = B ? 4.23 : 2.63;
  const x = f.cx + .21 * f.bw, y = B ? 2.85 : 1.88;
  local(x, y, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .25, -.27, .1, .035, .035, .2);
      box(M.metal, s * .25, -.16, .02, .035, .23, .04);
    }
    roundedBox(M.trim, 0, 0, .115, .76, .46, .21, .025, soft);
    cylinder(M.metal, -.16, 0, .228, .155, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.16, 0, .24, .05, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.16, i * .05, .246, .26, .012, .008);
    for (let i = 0; i < 4; i++) box(M.metal, .21, -.12 + i * .08, .226, .17, .018, .012);
    box(M.trim, .42, -.3, .035, .035, .57, .04);
  });
  for (const sx of [-1, 1]) {
    const xx = f.cx + sx * (f.bw / 2 - .13), z = f.back - .065;
    cylinder(M.pipe, xx, (top + .15) / 2, z, .035, top - .15, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.2) box(M.metal, xx, yy, f.back - .035, .09, .035, .07);
    cylinder(M.pipe, xx, .15, f.back - .09, .035, .1, { axis: 'z', seg: 8, res: 8 });
  }
  box(M.pipe, f.cx, top - .05, f.back - .04, f.bw, .07, .08);
  const bx = f.cx + .26 * f.bw;
  for (let i = 0; i < 2; i++) {
    box(i ? M.leafLight : M.navy, bx + i * .34, .21, f.back - .12, .27, .42, .2);
    box(M.metal, bx + i * .34, .44, f.back - .12, .29, .04, .22);
    atlas(M.labels, bx + i * .34, .26, f.back - .225, .2, .07, [128, 112, 128, 34], '-z');
  }
  if (B) {
    const tx = f.cx + .25 * f.bw, tz = f.cz - .38;
    box(M.metal, tx, 4.31, tz, .56, .1, .56);
    cylinder(M.steel, tx, 4.62, tz, .24, .52, { seg: 10, res: 8 });
    for (const yy of [4.39, 4.85]) cylinder(M.pipe, tx, yy, tz, .252, .035, { seg: 10, res: 8 });
    cylinder(M.steel, tx, 4.9, tz, .26, .055, { seg: 10, res: 8 });
    box(M.pipe, tx + .3, 4.48, tz, .14, .035, .035);
    box(M.pipe, tx + .35, 4.38, tz, .035, .23, .035);
  } else {
    const vx = f.cx + .85, vz = f.cz - .65;
    box(M.slate, vx, 3.08, vz, .25, .29, .25);
    box(M.steel, vx, 3.24, vz, .33, .035, .31);
  }
}

export default async function make(row) {
  const B = row.h > 4, exam = row.name.includes('건강검진'), f = form(row, B);
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('C15 clinic entrance must face +z');
  const materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', B ? [.925, .835, .675, 1] : [.8632, .7758, .6038, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('cream', rgb(P.cream));
  add('stone', [.5776, .521, .4125, 1]); add('brick', [1, 1, 1, 1], { texture: 4 });
  add('roof', [.1221, .1779, .2016, 1], { texture: 2 }); add('slate', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('canopyGreen', [.2831, .3663, .1812, 1]);
  add('door', B ? (exam ? [.125, .19, .29, 1] : [.11, .205, .275, 1]) : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .624, .5583, 1]); add('porchGlass', [.3467, .624, .5583, .44], { alpha: 'blend' });
  add('curtain', rgb(exam ? (B ? P.lilac : P.peach) : (B ? P.sky : P.butter), .82));
  add('interior', rgb(exam ? P.sky : P.mint, .65)); add('sky', rgb(P.sky, .6));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('post', [.6172, .402, .1651, 1]);
  add('brass', rgb(P.brass, .65)); add('steel', rgb(P.steel, .5));
  add('metal', rgb(P.charcoal, .43)); add('dark', rgb(P.charcoal, .34));
  add('pipe', rgb(P.teal, .5)); add('pot', rgb(P.clay, .72));
  add('leaf', rgb(P.sage, .37)); add('leafLight', rgb(P.mint, .52));
  add('navy', rgb(P.navy, .6)); add('lamp', rgb(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  const top = B ? 4.13 : 2.63;
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // Interior wall vertices keep eave/floor occlusion local to those edges instead
  // of interpolating the shaded corner colours across an entire cream facade.
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd, { res: .8 });
  box(M.brick, f.cx, .285, f.cz, f.bw + .014, .21, f.bd + .014, { uv: 1.4 });
  for (const xx of [f.left + .035, f.right - .035]) box(M.trim, xx, 1.18, f.front + .018, .07, 2, .036);
  if (B) {
    box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.trim, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
      box(M.trim, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    roofRoom(M, f, row.h);
  } else hipRoof(M, f, row.h);

  const canopyY = B ? 2.215 : 2.015, cd = B ? 1.35 : .9, cw = f.bw + (B ? .45 : .2);
  const canopyZ = f.front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, canopyY, canopyZ, cw, .13, cd);
  const count = Math.ceil(cw / .42);
  for (let i = 0; i < count; i++) box(M.trim, f.cx - cw / 2 + (i + .5) * cw / count,
    canopyY - .008, canopyZ + cd / 2 + .004, .055, .09, .012);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, canopyZ + cd / 2 - .1, .1, 2.15, .1);
    // Same wraparound silhouette, partitioned at the corner rather than overlapping
    // the horizontal top faces of the original two canopy slabs.
    box(M.canopy, f.right + .2, canopyY, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, canopyY, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) {
    box(M.post, f.cx + s * .59, sy - .23, sz - .04, .04, .53, .04);
    box(M.metal, f.cx + s * .59, sy - .07, (sz + f.front) / 2, .035, .035, sz - f.front);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  const signIndex = (exam ? 2 : 0) + (B ? 1 : 0);
  atlas(M.sign, f.cx, sy, sz + .05, 1.58, .67,
    [signIndex % 2 * 256, Math.floor(signIndex / 2) * 128, 256, 128], '+z', 512, 256);

  f.wx.forEach((x, i) => clinicWindow(M, x, 1.155, f.front + .012, f.ww, 1.21, 0, i ? 'equipment' : 'waiting', exam, B));
  for (const z of f.sideZ) clinicWindow(M, f.right + .012, 1.14, z, .78, .98, 90, '', exam, B);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) clinicWindow(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, 0, '', exam, B);
    for (const x of f.wx) windowPlanter(M, x, f.front, exam);
  }
  // Preserve the small medical cross above the right-hand ground-floor window.
  box(M.canopyGreen, f.wx[1], 2.05, f.front + .085, .54, .54, .17);
  box(M.trim, f.wx[1], 2.05, f.front + .18, .154, .495, .035);
  box(M.trim, f.wx[1], 2.05, f.front + .203, .495, .154, .035);
  entry(M, f, row); rearDoor(M, f); utilities(M, f, B);
  bench(M, f.wx[1] + .03, f.front + .47, Math.min(1.04, f.ww * .78));
  plant(M, f.left + .27, f.front + .45, exam ? 1.02 : .87);
  plant(M, f.right - .23, f.front + .63, .72);
  atlas(M.labels, row.entrance.x - .58, 1.68, f.front + .022, .25, .09,
    [signIndex % 2 * 128, Math.floor(signIndex / 2) * 36, 128, 36]);
  // A shallow framed notice fits the original narrow pier between window and door.
  roundedBox(M.door, row.entrance.x - .68, 1.235, f.front + .03, .33, .52, .06, .018, soft);
  atlas(M.labels, row.entrance.x - .68, 1.32, f.front + .064, .285, .28, [exam ? 128 : 0, 150, 128, 66]);
  atlas(M.labels, row.entrance.x - .68, 1.065, f.front + .064, .285, .1, [0, 216, 256, 40]);
  box(M.trim, row.entrance.x + .57, 1.14, f.front + .035, .12, .18, .07);
  cylinder(M.door, row.entrance.x + .57, 1.14, f.front + .079, .035, .018, { axis: 'z', seg: 8, res: 8 });
  box(M.metal, row.entrance.x + .58, 1.65, f.front + .065, .13, .21, .13);
  box(M.lamp, row.entrance.x + .58, 1.65, f.front + .139, .09, .14, .018);
  box(M.metal, row.entrance.x + .58, 1.77, f.front + .09, .17, .03, .18);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
