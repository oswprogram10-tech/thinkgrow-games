import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld233-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

// Based on bld202's form(row, B), corrected to this bundle's measured original vertices.
function form(row, B) {
  const cx = B ? -.1375 : -.06, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .62), bd = row.d - (B ? 1.575 : 1.13);
  const f = { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, top: B ? 4.13 : 2.63,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd] };
  if (B) f.room = [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd];
  return f;
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2], u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function blob(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) for (let j = 0; j <= seg; j++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4, b = j / seg * Math.PI * 2;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
    normals.push(...norm([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, ring / 4);
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, 1 + j, 2 + j);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f, row) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63, h = 3.33;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, h, z], rr = [x + hw / 2, h, z];
  face(M.roof, [fl, fr, rr, rl], 1.8); face(M.roof, [br, bl, rl, rr], 1.8);
  face(M.roof, [bl, fl, rl], 1.8); face(M.roof, [fr, br, rr], 1.8);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roofEdge, x, h - .012, z, hw, .024, .05);
  // The original's small chimney, including its cream cap, sets A's exact total height.
  const chimneyX = x - .3 * f.bw, chimneyZ = z - .2 * f.bd;
  box(M.terracotta, chimneyX, 3.075, chimneyZ, .25, .75, .3);
  box(M.trim, chimneyX, row.h - .04, chimneyZ, .36, .08, .4);
  for (const y of [3.25, 3.35]) box(M.brass, chimneyX, y, chimneyZ + .153, .25, .014, .008);
}

function terrace(M, f, row) {
  box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Thin 10 cm parapets, not a new wall around the terrace.
  for (const s of [-1, 1]) {
    box(M.trim, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.trim, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, h = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, zb = z - rd / 2, zf = z + rd / 2;
  face(M.roof, [[xl, e, zf], [xr, e, zf], [xr, h, z], [xl, h, z]], 1.8);
  face(M.roof, [[xr, e, zb], [xl, e, zb], [xl, h, z], [xr, h, z]], 1.8);
  face(M.roofEdge, [[xl, e, zb], [xl, 4.85, zb], [xl, 4.85, zf], [xl, e, zf], [xl, h, z]]);
  face(M.roofEdge, [[xr, e, zf], [xr, 4.85, zf], [xr, 4.85, zb], [xr, e, zb], [xr, h, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  const radius = .05, capY = row.h - radius;
  cylinder(M.roofEdge, x, capY, z, radius, rw, { axis: 'x', seg: 6, res: 10 });
  box(M.door, x + .24, 4.57, z + d / 2 + .015, .43, .49, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x + .24, 4.44 + i * .075, z + d / 2 + .038, .35, .026, .016);
}

function cup(M, x, y, z, material, size = 1) {
  // Flattened display objects fit between the flat green backing pane and the glazing bars.
  const start = allParts().length, r = .066 * size;
  cylinder(material, x, y + .09 * size, z, r, .18 * size, { seg: 8, res: 10 });
  cylinder(M.cream, x, y + .188 * size, z, r * 1.08, .016 * size, { seg: 8, res: 10 });
  box(M.brass, x + .017 * size, y + .232 * size, z, .014, .075 * size, .012);
  for (const part of allParts().slice(start)) {
    for (let i = 2; i < part.positions.length; i += 3) part.positions[i] = z + (part.positions[i] - z) * .18;
    part.box.min[2] = z + (part.box.min[2] - z) * .18;
    part.box.max[2] = z + (part.box.max[2] - z) * .18;
  }
}

function drinks(M, width, alternate, B) {
  box(M.wood, 0, -.30, .083, width, .04, .045);
  for (let i = 0; i < 3; i++) cup(M, (i - 1) * width * .28, -.28, .081, [M.terracotta, M.butter, B ? M.peach : M.mint][i], .92);
  box(M.wood, 0, .12, .081, width, .035, .04);
  if (alternate) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      box([M.peach, M.butter, M.mint][i], x, .26, .077, .12, .23, .024);
      box(M.cream, x, .26, .094, .10, .045, .009);
    }
  } else {
    box(M.dark, -.16, .29, .079, .35, .29, .032);
    box(M.steel, -.16, .38, .101, .29, .065, .012);
    for (const x of [-.24, -.08]) box(M.brass, x, .27, .102, .026, .05, .015);
    cup(M, width * .31, .14, .081, M.cream, .72);
  }
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const start = allParts().length;
  box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .108, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .108, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  if (display) display(w - .2);
  else {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .015, .075, .07, h - .17, .018);
    box(M.pot, w * .23, -h / 2 + .13, .079, .13, .13, .027);
    blob(M.leaf, w * .23, -h / 2 + .245, .079, .11, .10, .014);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

function door(M, f, row, B) {
  const { x, z } = row.entrance, height = 1.52, bottom = .18, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .405, bottom + height / 2, z - .015, .07, height, .09);
  }
  box(M.trim, x, bottom + height - .04, (z + f.front) / 2, .88, .08, depth + .09);
  // Outer leaf face is exactly the interaction plane, facing +z.
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const sx of [-1, 0, 1]) box(M.brass, x + sx * .216, .88, z + .01, .018, 1.2, .014);
  box(M.brass, x + .25, .93, z + .043, .028, .23, .028);
  for (const yy of [.835, 1.025]) box(M.brass, x + .25, yy, z + .021, .028, .025, .044);
  box(M.plinth, x, .04, z + .015, .96, .08, .30);
  box(M.trim, x, .11, z - .045, .87, .06, .23);
  box(M.trim, x, .16, z - .075, .78, .04, .13);
  box(M.dark, x, .144, z + .035, .63, .008, .12);
  atlas(M.labels, x - .06, 1.24, z + .008, .43, .075, '+z', [0, 48, 256, 48]);
  const lampZ = f.front + .08, lampY = B ? 1.88 : 1.79;
  box(M.dark, x + .57, lampY, lampZ, .15, .20, .16);
  box(M.lamp, x + .57, lampY, lampZ + .09, .10, .13, .025);
  box(M.dark, x + .57, lampY + .115, lampZ + .025, .19, .035, .19);
  atlas(M.labels, x - .58, 1.73, f.front + .009, .25, .095, '+z', [B ? 128 : 0, 0, 128, 48]);
}

function rearDoor(M, f) {
  const x = f.backDoor, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .965, z - .04, .05, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const dx of [-.195, 0, .195]) box(M.brass, x + dx, .905, z - .143, .018, 1.25, .012);
  box(M.brass, x - .20, .93, z - .173, .027, .18, .035);
  box(M.plinth, x, .06, z - .12, .88, .12, .25);
  box(M.trim, x, .15, z - .08, .77, .06, .16);
  atlas(M.labels, x, 1.88, z - .008, .52, .12, '-z', [0, 96, 256, 48]);
  box(M.dark, x + .57, 1.62, z - .055, .15, .21, .11);
  box(M.lamp, x + .57, 1.62, z - .118, .10, .135, .02);
}

function canopy(M, f, B) {
  const depth = B ? 1.35 : .9, w = f.bw + (B ? .45 : .2), y = B ? 2.215 : 2.015;
  const z = f.front - (B ? .025 : .02) + depth / 2;
  box(M.canopy, f.cx, y, z, w, .13, depth);
  const stripes = Math.ceil(w / .44);
  for (let i = 0; i < stripes; i++) box(M.trim, f.cx - w / 2 + (i + .5) * w / stripes, y - .012, z + depth / 2 - .006, .065, .09, .012);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + depth / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.brass, f.cx + s * .57, (y + .065 + sy) / 2, sz - .025, .035, sy - y - .065, .035);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .022, { seg: 1, res: 10 });
  atlas(M.sign, f.cx, sy, sz + .05, 1.56, .65, '+z', [0, B ? 128 : 0, 512, 128], 512, 256);
  return { w, depth, y, z };
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .11 * size, z, .12 * size, .22 * size, { seg: 8, res: 10 });
  cylinder(M.trim, x, .215 * size, z, .128 * size, .035 * size, { seg: 8, res: 10 });
  box(M.wood, x, .31 * size, z, .025, .2 * size, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    blob(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .07 * size, (.36 + i % 2 * .08) * size, z + Math.sin(a) * .06 * size, .13 * size, .12 * size, .09 * size);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .18, z, .055, .36, .29);
    box(M.dark, x + s * width * .36, .50, z - .11, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .385, z - .1 + i * .095, width, .05, .075);
  for (const yy of [.55, .65]) box(M.wood, x, yy, z - .12, width, .07, .035);
}

function herbBox(M, f, x, alternate) {
  const z = f.front + .19, w = .68;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .24, 3.04, f.front + .095, .04, .19, .19);
    box(M.terracotta, x + s * (w / 2 - .015), 3.15, z, .03, .17, .22);
  }
  box(M.terracotta, x, 3.075, z, w, .045, .22);
  box(M.terracotta, x, 3.15, z + .095, w, .17, .03);
  box(M.dark, x, 3.195, z, w - .06, .018, .16);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * .20;
    box(M.leaf, xx, 3.26, z, .018, .12, .018);
    blob(i % 2 ? M.leaf : M.leafLight, xx, 3.30 + i % 2 * .035, z, .105, .09, .07);
    if (i !== 1) blob(alternate ? M.butter : M.peach, xx, 3.395, z, .04, .035, .035);
  }
}

function utilities(M, f, B) {
  const x = f.left - .105, z = f.cz + .12, y = B ? 2.89 : 1.43;
  for (const s of [-1, 1]) box(M.dark, f.left - .09, y - .24, z + s * .22, .18, .045, .05);
  roundedBox(M.trim, x, y, z, .19, .43, .64, .023, { seg: 1, res: 10 });
  cylinder(M.steel, x - .103, y, z - .08, .148, .015, { axis: 'x', seg: 12, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.dark, x - .116, y + i * .047, z - .08, .014, .012, .25);
  for (let i = 0; i < 4; i++) box(M.steel, x - .109, y - .13 + i * .08, z + .23, .012, .023, .11);
  box(M.pipe, f.left - .025, y - .44, z + .25, .045, .43, .035);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .10), pz = f.back - .07;
    cylinder(M.pipe, px, (f.top + .16) / 2, pz, .032, f.top - .16, { seg: 8, res: 10 });
    for (const yy of [.4, 1.5, f.top - .15]) box(M.brass, px, yy, f.back - .04, .08, .03, .08);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.cx + f.bw * .24 + i * .32;
    box(i ? M.sage : M.door, bx, .21, f.back - .115, .25, .42, .19);
    box(M.dark, bx, .44, f.back - .115, .28, .04, .21);
    box(M.trim, bx, .28, f.back - .218, .09, .065, .012);
  }
  if (B) {
    const tx = f.cx + f.bw * .27, tz = f.cz - .32;
    for (const s of [-1, 1]) box(M.dark, tx + s * .16, 4.315, tz, .06, .11, .36);
    cylinder(M.steel, tx, 4.64, tz, .245, .54, { seg: 10, res: 10 });
    for (const yy of [4.40, 4.86]) cylinder(M.pipe, tx, yy, tz, .255, .025, { seg: 10, res: 10 });
    cylinder(M.steel, tx, 4.94, tz, .263, .06, { seg: 10, res: 10 });
    box(M.pipe, tx + .28, 4.48, tz, .10, .04, .04);
    box(M.pipe, tx + .32, 4.38, tz, .04, .24, .04);
    box(M.trim, f.cx + .35, 4.36, f.cz + .34, .54, .20, .41);
    for (let i = 0; i < 4; i++) box(M.dark, f.cx + .155 + i * .13, 4.467, f.cz + .34, .055, .014, .31);
  }
}

function menu(M, f, B) {
  const x = f.wx[0] + .09, z = f.front + (B ? .77 : .57), y = .35 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .075, .45, .70, .035);
    transform(p, { rotX: -s * 12, about: [x, y, z + s * .075] });
  }
  cylinder(M.brass, x, y + .35 * Math.cos(Math.PI / 15), z, .015, .47, { axis: 'x', seg: 8, res: 10 });
  box(M.brass, x, .10, z, .35, .025, .27);
  const label = atlas(M.labels, x, y + .025, z + .0955, .39, .42, '+z', [B ? 128 : 0, 144, 128, 112]);
  transform(label, { rotX: -12, about: [x, y, z + .075] });
}

export default async function make(row) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.87, .755, .56, 1] : [.8632, .7758, .6038, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('cream', rgb(P.cream));
  add('plinth', [.5776, .5210, .4125, 1]); add('skirt', [1, 1, 1, 1], { texture: 4 });
  add('roof', [.1221, .1779, .2016, 1], { texture: 2 }); add('roofEdge', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('door', B ? [.105, .238, .228, 1] : [.1384, .2623, .227, 1]);
  add('post', [.6172, .402, .1651, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('brass', rgb(P.brass, .78)); add('steel', rgb(P.steel, .52)); add('dark', rgb(P.charcoal, .42));
  add('pipe', rgb(P.teal, .57)); add('wood', [1, 1, 1, 1], { texture: 3 });
  add('terracotta', [.5089, .2874, .2016, 1]); add('pot', rgb(P.clay, .86));
  add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .62));
  add('curtain', rgb(B ? P.peach : P.butter)); add('lamp', rgb(P.butter));
  for (const c of ['mint', 'peach', 'butter', 'sage']) add(c, rgb(P[c]));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('pickup', [1, 1, 1, 1], { texture: 5 });

  box(M.plinth, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // Sparse wall vertices keep occluded sill/eave corners from darkening each entire flat facade.
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .8 });
  box(M.skirt, f.cx, .295, f.cz, f.bw + .012, .23, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row); else hipRoof(M, f, row);
  canopy(M, f, B);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z', width => drinks(M, width, i === 1, B));
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
  if (B) for (let i = 0; i < 2; i++) herbBox(M, f, f.wx[i], i === 1);
  for (const z of f.sideZ) pane(M, f.right + .012, 1.14, z, .78, .98, '+x');
  // Keep the smaller central serving window and its projecting cream shelf distinct.
  pane(M, f.right + .027, 1.14, f.cz, 1.23, .68, '+x', width => {
    box(M.wood, 0, -.18, .083, width, .035, .04);
    for (const s of [-1, 1]) cup(M, s * .23, -.16, .081, s < 0 ? M.butter : M.peach, .72);
  });
  box(M.trim, f.right + .18, .755, f.cz, .38, .07, 1.30);
  for (const s of [-1, 1]) {
    box(M.dark, f.right + .07, .65, f.cz + s * .43, .14, .14, .035);
    box(M.dark, f.right + .12, .7025, f.cz + s * .43, .24, .035, .035);
  }
  box(M.door, f.right + .025, 1.81, f.cz, .05, .17, .91);
  decal(M.pickup, f.right + .054, 1.81, f.cz, .87, .145, '+x');
  door(M, f, row, B); rearDoor(M, f); utilities(M, f, B);
  bench(M, f.wx[1], f.front + .42, B ? 1.10 : .98);
  plant(M, f.left + .22, f.front + .56, B ? 1.03 : .88);
  plant(M, f.right - .19, f.front + .63, .74);
  menu(M, f, B);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
