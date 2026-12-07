import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld264-art.mjs';

// Start with the reviewed bld202 plan rules. C08-10 uses the same original
// shop forms, including the asymmetric B footprint and its left-right ridge.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    windows: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    uw: .2 * bw + .13, backDoor: cx - .29 * bw,
    sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = a => { const l = Math.hypot(...a); return a.map(v => v / l); };

function face(material, vertices, uv = 1.4) {
  const [a, b, c] = vertices, u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function leaf(mat, x, y, z, rx, ry, rz, segments = 6) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring <= 3; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let s = 0; s <= segments; s++) {
      const b = s / segments * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(s / segments, ring / 4);
    }
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let s = 0; s < segments; s++) {
    indices.push(0, s + 1, s + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (segments + 1) + s;
      indices.push(k, k + segments + 2, k + 1, k, k + segments + 1, k + segments + 2);
    }
    const k = 1 + 2 * (segments + 1) + s; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, height) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, height, z], rr = [x + hw / 2, height, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roofEdge, x, height - .018, z, hw, .036, .065);
}

function terrace(M, f, height) {
  box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4;
  const xl = x - rw / 2, xr = x + rw / 2, b = z - rd / 2, fr = z + rd / 2, e = 4.95, h = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  face(M.roof, [[xl, e, fr], [xr, e, fr], [xr, h, z], [xl, h, z]]);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, h, z], [xr, h, z]]);
  face(M.roofEdge, [[xl, e, b], [xl, 4.84, b], [xl, 4.84, fr], [xl, e, fr], [xl, h, z]]);
  face(M.roofEdge, [[xr, e, fr], [xr, 4.84, fr], [xr, 4.84, b], [xr, e, b], [xr, h, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roofEdge, x, h, z, height - h, rw, { axis: 'x', seg: 8, res: 10 });
  // A shallow louver stays on the full-size rooftop room, clear of both slopes.
  box(M.door, x, 4.59, z + d / 2 + .016, .46, .43, .032);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.46 + i * .08, z + d / 2 + .04, .36, .025, .016);
}

function product(M, x, base, z, type, color, size = 1) {
  if (type === 'jar') {
    box(color, x, base + .055 * size, z, .17 * size, .11 * size, .07);
    box(M.brass, x, base + .12 * size, z, .18 * size, .02 * size, .08);
    box(M.cream, x, base + .055 * size, z + .04, .09 * size, .032 * size, .008);
  } else if (type === 'lipstick') {
    box(M.door, x, base + .07 * size, z, .075 * size, .14 * size, .06);
    box(M.brass, x, base + .148 * size, z, .08 * size, .025 * size, .065);
    box(color, x, base + .205 * size, z, .055 * size, .09 * size, .05);
  } else {
    const perfume = type === 'perfume', height = (perfume ? .19 : .25) * size;
    box(color, x, base + height / 2, z, (perfume ? .19 : .12) * size, height, .075);
    box(M.cream, x, base + height * .45, z + .043, .08 * size, .07 * size, .008);
    box(M.brass, x, base + height + .025 * size, z, .055 * size, .05 * size, .052);
    if (!perfume) box(M.door, x + .028 * size, base + height + .055 * size, z, .11 * size, .02 * size, .04);
  }
}

function pane(M, f, x, y, z, w, h, facing = '+z', mode = 'display', alternate = false) {
  const start = allParts().length;
  // A continuous opaque mint pane retains the original glass colour. The
  // miniature merchandise occupies the shallow recess behind its glazing bars.
  box(M.glass, 0, 0, .092, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .045, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .045, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .118, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .118, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
  if (mode === 'upper') {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .14), .02, .118, .12, h - .18, .012);
    box(M.wood, .2 * w, -h / 2 + .12, .126, .17, .14, .04);
    leaf(M.leaf, .2 * w, -h / 2 + .28, .13, .11, .12, .035);
  } else {
    const count = mode === 'side' ? 2 : 3, width = w - .23;
    for (let level = 0; level < 2; level++) {
      const base = -h / 2 + .16 + level * h * .39;
      box(M.wood, 0, base - .02, .123, width, .035, .075);
      for (let i = 0; i < count; i++) {
        const xx = (i - (count - 1) / 2) * width / count;
        const type = f.B ? ((i + level) % 2 ? 'lipstick' : 'perfume') : ((i + level + (alternate ? 1 : 0)) % 2 ? 'jar' : 'pump');
        product(M, xx, base, .125, type, [M.blush, M.lilac, M.mint][(i + level + (f.B ? 1 : 0)) % 3], mode === 'side' ? .76 : 1);
      }
    }
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function canopy(M, f) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9;
  const w = f.bw + (f.B ? .45 : .2), z = f.front - (f.B ? .025 : .02) + d / 2;
  // The stitched front edge defines the original depth; its backing ends 6 mm
  // behind it so no cream stripe shares the canopy's coloured front plane.
  box(M.canopy, f.cx, y, z - .003, w, .13, d - .006);
  // Narrow cream stitches leave the original solid green/terracotta slab clear.
  for (let i = 0; i < Math.ceil(w / .43); i++) {
    const xx = f.cx - w / 2 + (i + .5) * w / Math.ceil(w / .43);
    box(M.trim, xx, y - .012, z + d / 2 - .006, .06, .09, .012);
  }
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.brass, f.cx + s * .59, (y + .065 + sy) / 2, sz - .015, .035, sy - y - .065, .035);
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .051, 1.57, .65, '+z', [0, f.B ? 128 : 0, 512, 128], 512, 256);
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C08-10 entrance must face +z');
  const height = f.B ? 1.78 : 1.65, bottom = .18, cy = bottom + height / 2, depth = z - f.front;
  // Short returns join the old facade to the exact catalog interaction point.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, cy, f.front + depth / 2, .07, height + .08, depth);
    box(M.trim, x + s * .405, cy, z - .023, .07, height + .08, .085);
  }
  box(M.trim, x, bottom + height + .02, f.front + depth / 2, .88, .08, depth + .08);
  box(M.door, x, cy, z - .03, .72, height, .06);
  for (const dx of [-.216, 0, .216]) box(M.post, x + dx, cy, z + .012, .018, height - .2, .012);
  box(M.brass, x + .235, 1.01, z + .055, .027, .23, .024);
  for (const yy of [.91, 1.11]) box(M.brass, x + .235, yy, z + .03, .027, .022, .06);
  box(M.tile, x, .04, z + .055, .98, .08, .32, { uv: .7 });
  box(M.trim, x, .11, z - .015, .9, .06, .24);
  box(M.door, x, .144, z + .015, .62, .008, .14);
  box(M.brass, x - .055, 1.39, z + .025, .35, .14, .02);
  atlas(M.labels, x - .055, 1.39, z + .039, .31, .105, '+z', [20, 40, 96, 42]);
  const ly = bottom + height + .015;
  box(M.dark, x, ly, z + .035, .2, .115, .12);
  box(M.lamp, x, ly, z + .102, .14, .07, .016);
  box(M.signEdge, x + .58, 1.75, f.front + .025, .32, .15, .05);
  atlas(M.labels, x + .58, 1.75, f.front + .055, .29, .1, '+z', [f.B ? 128 : 0, 0, 128, 40]);
}

function rearDoor(M, f) {
  const x = f.backDoor, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .365, .965, z - .04, .08, 1.57, .08);
  box(M.trim, x, 1.71, z - .04, .65, .08, .08);
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const dx of [-.204, 0, .204]) box(M.post, x + dx, .905, z - .144, .018, 1.25, .012);
  box(M.brass, x - .2, .92, z - .172, .026, .19, .035);
  box(M.plinth, x, .04, z - .1, .88, .08, .26);
  box(M.trim, x, .12, z - .07, .77, .08, .18);
  atlas(M.labels, x, 1.9, z - .01, .5, .1, '-z', [0, 82, 256, 34]);
  box(M.dark, x + .56, 1.65, z - .065, .15, .22, .13);
  box(M.lamp, x + .56, 1.65, z - .14, .09, .14, .02);
}

function plant(M, x, z, size = 1, floor = 0, flowers = false) {
  cylinder(M.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .235 * size, z, .14 * size, .035 * size, { seg: 8, res: 10 });
  cylinder(M.soil, x, floor + .255 * size, z, .115 * size, .008, { seg: 8, res: 10 });
  box(M.wood, x, floor + .375 * size, z, .018, .25 * size, .018);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .07 * size, floor + (.38 + i % 2 * .13) * size,
      z + Math.sin(a) * .06 * size, .13 * size, .12 * size, .09 * size);
  }
  if (flowers) for (const s of [-1, 1]) leaf(M.blush, x + s * .08 * size, floor + .59 * size, z, .065 * size, .05 * size, .05 * size);
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .18, z, .06, .36, .3);
    box(M.dark, x + s * w * .36, .49, z - .12, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .38, z - .105 + i * .105, w, .045, .085);
  for (const yy of [.52, .63]) box(M.wood, x, yy, z - .12, w, .075, .035);
}

function aFrame(M, f) {
  const x = f.windows[0], z = f.front + .5, cy = .35 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, cy, z + s * .075, .48, .7, .035);
    transform(p, { rotX: -s * 12, about: [x, cy, z + s * .075] });
  }
  box(M.brass, x, .1, z, .4, .025, .27);
  cylinder(M.brass, x, cy + .35 * Math.cos(Math.PI / 15), z, .015, .5, { axis: 'x', seg: 8, res: 10 });
  const art = atlas(M.labels, x, cy + .035, z + .0955, .41, .36, '+z', [f.B ? 128 : 0, 116, 128, 100]);
  transform(art, { rotX: -12, about: [x, cy, z + .075] });
}

function finishing(M, f, row) {
  // Consultation cards occupy the old gap beside the entry rather than glass.
  const x = row.entrance.x - .6;
  roundedBox(M.signEdge, x, 1.35, f.front + .05, .24, .27, .1, .015, { seg: 1, res: 5 });
  box(M.brass, x, 1.46, f.front + .105, .19, .022, .02);
  atlas(M.labels, x, 1.3, f.front + .105, .2, .07, '+z', [0, 216, 128, 40]);
  if (!f.B) return;
  for (const c of f.windows) {
    const width = f.uw * .7, z = f.front + .18, bottom = 3.01;
    // Brackets join the original wall and sill; the box and every stem rest on
    // their supports. Leave the middle window clear above the standing sign.
    for (const s of [-1, 1]) box(M.brass, c + s * width * .32, bottom + .015, f.front + .1, .035, .09, .2);
    box(M.wood, c, bottom + .035, z, width, .05, .2);
    box(M.pot, c, bottom + .105, z + .085, width, .14, .03);
    for (const s of [-1, 1]) box(M.pot, c + s * (width / 2 - .015), bottom + .105, z, .03, .14, .17);
    box(M.soil, c, bottom + .135, z, width - .06, .025, .14);
    for (let i = -1; i <= 1; i++) {
      const xx = c + i * width * .28;
      box(M.leaf, xx, bottom + .205, z, .014, .13, .014);
      leaf(M.leafLight, xx - .045, bottom + .21, z, .085, .045, .06);
      leaf(M.leaf, xx + .04, bottom + .255, z, .07, .05, .055);
      leaf(i === 0 ? M.blush : M.lilac, xx, bottom + .31, z, .05, .04, .045);
    }
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, z = f.cz + .2, y = f.B ? 2.85 : 1.67;
  for (const s of [-1, 1]) box(M.dark, f.left - .11, y - .24, z + s * .23, .22, .04, .045);
  roundedBox(M.trim, f.left - .12, y, z, .2, .44, .66, .023, { seg: 1, res: 5 });
  cylinder(M.dark, f.left - .23, y, z - .1, .15, .018, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, f.left - .242, y, z - .1, .052, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, f.left - .239, y + i * .05, z + .2, .015, .019, .14);
  box(M.trim, f.left - .027, y - .38, z + .26, .054, .36, .032);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12), zz = f.back - .072;
    cylinder(M.pipe, x, (top + .15) / 2, zz, .032, top - .15, { seg: 8, res: 10 });
    cylinder(M.pipe, x, top - .02, f.back - .145, .032, .15, { axis: 'z', seg: 8, res: 10 });
    for (let yy = .45; yy < top; yy += 1.2) box(M.dark, x, yy, f.back - .04, .085, .035, .08);
    cylinder(M.pipe, x, .16, f.back - .092, .032, .1, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + f.bw * .23 + i * .36, zz = f.back - .12;
    box(i ? M.mint : M.door, x, .21, zz, .28, .42, .19);
    box(M.dark, x, .435, zz, .3, .03, .21);
    atlas(M.labels, x, .28, zz - .101, .18, .056, '-z', [128, 216, 128, 40]);
  }
  if (f.B) {
    const x = f.cx + f.bw * .24, zz = f.cz - .35, base = 4.26;
    for (const s of [-1, 1]) box(M.dark, x + s * .16, base + .06, zz, .055, .12, .36);
    cylinder(M.steel, x, base + .39, zz, .25, .54, { seg: 10, res: 10 });
    for (const yy of [base + .17, base + .61]) cylinder(M.pipe, x, yy, zz, .262, .026, { seg: 10, res: 10 });
    cylinder(M.steel, x, base + .685, zz, .27, .05, { seg: 10, res: 10 });
    box(M.pipe, x + .3, base + .21, zz, .1, .045, .045);
    box(M.pipe, x + .335, base + .145, zz, .035, .19, .035);
  } else {
    const x = f.cx + .7, zz = f.cz - 1.02;
    box(M.roofEdge, x, 2.995, zz, .27, .25, .26);
    box(M.steel, x, 3.135, zz, .34, .035, .32);
  }
}

export default async function make(row) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  // Warm cream was measured against the original's (223,214,186) front-wall
  // pixels. Reduce the excess blue of the first pass without an ochre shift.
  add('wall', rgba(B ? [236, 214, 168] : [238, 216, 170]));
  add('trim', [.947, .871, .708, 1]); add('cream', rgba(P.cream));
  add('plinth', [.64, .58, .46, 1]); add('tile', [1, 1, 1, 1], { texture: 3 });
  add('roof', [.122, .178, .202, 1], { texture: 4 }); add('roofEdge', [.122, .178, .202, 1]);
  add('canopy', B ? [.485, .159, .089, 1] : [.283, .366, .181, 1]);
  add('post', [.617, .402, .165, 1]); add('door', B ? [.115, .245, .24, 1] : [.138, .262, .227, 1]);
  add('glass', [.347, .624, .558, 1]); // Original C08-10 glazing is fully opaque.
  add('signEdge', B ? [.31, .135, .215, 1] : [.138, .262, .227, 1]);
  add('brass', [.658, .44, .147, 1]); add('steel', [.30, .34, .36, 1]);
  add('dark', rgba(P.charcoal, .42)); add('pipe', rgba(P.teal, .56));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('pot', rgba(B ? P.blush : P.clay, .85));
  add('soil', [.12, .09, .06, 1]); add('leaf', rgba(P.sage, .44)); add('leafLight', rgba(P.mint, .6));
  for (const color of ['blush', 'lilac', 'mint']) add(color, rgba(P[color]));
  add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, B ? 2.155 : 1.405, f.cz, f.bw, B ? 3.95 : 2.45, f.bd, { res: .85 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f);
  for (let i = 0; i < 2; i++) pane(M, f, f.windows[i], 1.155, f.front, f.ww, 1.21, '+z', 'display', i === 1);
  for (const z of f.sideZ) pane(M, f, f.right, 1.14, z, .78, .98, '+x', 'side');
  if (B) for (const x of [f.windows[0], f.cx, f.windows[1]]) pane(M, f, x, 3.555, f.front, f.uw, .75, '+z', 'upper');
  entrance(M, f, row); rearDoor(M, f); utilities(M, f);
  bench(M, f.windows[1], f.front + .39, B ? 1.15 : 1.02);
  plant(M, f.left + .22, f.front + .42, B ? .95 : .83, 0, true);
  plant(M, f.right - .16, f.front + .57, .72, 0, B);
  aFrame(M, f);
  finishing(M, f, row);
  // The first comparison showed the default .55 bake darkening the nested
  // facade/roof boxes. Preserve their colours and soften only that baked shade.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
