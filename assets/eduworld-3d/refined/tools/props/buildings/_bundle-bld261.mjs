import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld261-art.mjs';

// Start with the reviewed bld202 plan rules; the c08 originals share this exact corner-shop family.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    uw: .2 * bw + .13, room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

function face(material, vertices, uv = 1) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((v, i) => v - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, r / 4);
    }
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

function hipRoof(M, f, h) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, h, z], rr = [x + hw / 2, h, z];
  face(M.roof, [fl, fr, rr, rl], 1.5); face(M.roof, [br, bl, rl, rr], 1.5);
  face(M.roof, [bl, fl, rl], 1.5); face(M.roof, [fr, br, rr], 1.5);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roofEdge, x, h - .018, z, hw, .036, .065);
}

function rooftop(M, f, h) {
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = h - .04;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.upper, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, back = z - rd / 2, front = z + rd / 2;
  face(M.roof, [[xl, e, front], [xr, e, front], [xr, ridge, z], [xl, ridge, z]], 1.5);
  face(M.roof, [[xr, e, back], [xl, e, back], [xl, ridge, z], [xr, ridge, z]], 1.5);
  face(M.roofEdge, [[xl, e, back], [xl, 4.85, back], [xl, 4.85, front], [xl, e, front], [xl, ridge, z]]);
  face(M.roofEdge, [[xr, e, front], [xr, 4.85, front], [xr, 4.85, back], [xr, e, back], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roofEdge, x, ridge, z, .04, rw, { axis: 'x', seg: 8, res: 10 });
  box(M.door, x, 4.58, z + d / 2 + .014, .43, .43, .028);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.45 + i * .075, z + d / 2 + .034, .34, .026, .016);
}

function skinDisplay(M, width, alt) {
  for (const yy of [-.28, .15]) box(M.wood, 0, yy, .085, width, .035, .06);
  const colors = [M.mint, M.cream, M.blush, M.sage];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * width * .22, h = i % 2 ? .22 : .27;
    box(colors[(i + (alt ? 1 : 0)) % 4], x, -.26 + h / 2, .087, width * .14, h, .04);
    box(M.brass, x, -.25 + h, .087, width * .095, .04, .035);
    box(M.cream, x, -.13, .113, width * .095, .055, .008);
  }
  if (alt) {
    // Folded treatment towels and a little skin-care serum display.
    for (let i = 0; i < 3; i++) box(i % 2 ? M.blush : M.cream, -.2, .1925 + i * .05, .091, width * .4, .05, .045);
    box(M.mint, width * .28, .2425, .087, .14, .15, .035);
    box(M.brass, width * .28, .3325, .087, .11, .03, .041);
  } else {
    for (let i = 0; i < 3; i++) {
      box(colors[i], (i - 1) * width * .28, .2875, .088, width * .19, .24, .035);
      box(M.cream, (i - 1) * width * .28, .2875, .111, width * .13, .075, .008);
    }
  }
}

function makeupDisplay(M, width, alt) {
  for (const yy of [-.28, .15]) box(M.wood, 0, yy, .085, width, .035, .06);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * width * .18;
    box(M.dark, x, -.18, .088, width * .10, .16, .04);
    box(i % 2 ? M.rose : M.clay, x, -.055, .088, width * .065, .09, .035);
    box(M.brass, x, -.105, .112, width * .11, .025, .008);
  }
  if (alt) {
    // Three small compacts on stands, with their original green glazing behind them.
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29;
      cylinder(M.brass, x, .3, .085, .115, .025, { axis: 'z', seg: 10, res: 5 });
      cylinder(i % 2 ? M.blush : M.lilac, x, .3, .104, .088, .012, { axis: 'z', seg: 10, res: 5 });
      box(M.dark, x, .18, .084, .13, .04, .05);
    }
  } else {
    box(M.door, 0, .2975, .086, width * .67, .26, .025);
    for (let i = 0; i < 6; i++) box([M.blush, M.clay, M.lilac][i % 3], (i % 3 - 1) * width * .18, .25 + Math.floor(i / 3) * .12, .106, width * .15, .09, .01);
  }
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const start = allParts().length;
  box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .13, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .13, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  if (display) display(w - .2);
  else {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .02, .077, .07, h - .17, .018);
    box(M.pot, w * .23, -h / 2 + .13, .078, .14, .14, .028);
    leaf(M.leaf, w * .23, -h / 2 + .26, .082, .11, .12, .022);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, floor + .255 * scale, z, .15 * scale, .045 * scale, { seg: 8, res: 5 });
  box(M.wood, x, floor + .39 * scale, z, .028, .3 * scale, .028);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .09 * scale, floor + (.42 + i % 2 * .09) * scale,
      z + Math.sin(a) * .065 * scale, .13 * scale, .12 * scale, .08 * scale);
  }
}

function entry(M, f, row, B, makeup) {
  const { x, z } = row.entrance, h = B ? 1.96 : 1.77, bottom = .14, yc = bottom + h / 2, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, yc, f.front + depth / 2, .07, h, depth);
    box(M.trim, x + s * .425, yc, z + .013, .07, h, .08);
    box(M.door, x + s * .425, yc + .12, f.front + depth * .55, .076, h * .62, depth * .63);
  }
  box(M.trim, x, bottom + h - .035, f.front + depth / 2, .92, .07, depth + .08);
  box(M.door, x, yc - .025, z - .028, .78, h - .12, .056);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, yc + .25, z + .008, .24, h * .38, .016);
    box(M.brass, x + s * .29, yc - .02, z + .016, .018, h - .32, .014);
  }
  box(M.brass, x + .29, .89, z + .04, .025, .25, .025);
  for (const yy of [.8, .98]) box(M.brass, x + .29, yy, z + .022, .025, .022, .044);
  box(M.plinth, x, .04, z + .04, .99, .08, .34);
  box(M.trim, x, .105, z - .055, .91, .05, .25);
  box(M.trim, x, .1525, z - .025, .83, .045, .08);
  box(M.dark, x, .134, z + .02, .64, .008, .14);
  atlas(M.labels, x - .11, .66, z + .004, .39, .075, '+z', [0, 96, 256, 49]);
  box(M.brass, x + .59, 1.62, f.front + .07, .14, .2, .14);
  box(M.lamp, x + .59, 1.62, f.front + .15, .105, .135, .045);
  box(M.dark, x + .59, 1.735, f.front + .11, .18, .035, .18);
  atlas(M.labels, x - .58, 1.64, f.front + .009, .28, .11, '+z', [(B ? 1 : 0) * 128, makeup ? 48 : 0, 128, 48]);
}

function rearDoor(M, f) {
  const z = f.back, x = f.backDoor;
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .965, z - .04, .05, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .104, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .9, z - .143, .018, 1.25, .012);
  box(M.brass, x - .2, .9, z - .17, .028, .16, .04);
  box(M.plinth, x, .06, z - .14, .88, .12, .21);
  box(M.trim, x, .15, z - .08, .76, .06, .16);
  atlas(M.labels, x, 1.91, z - .008, .57, .14, '-z', [0, 145, 256, 45]);
  box(M.dark, x + .61, 1.65, z - .058, .17, .23, .116);
  box(M.lamp, x + .61, 1.65, z - .123, .11, .15, .02);
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .19, z, .065, .38, .3);
    box(M.dark, x + s * w * .36, .53, z - .12, .045, .45, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .11 + i * .105, w, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .13, w, .075, .035);
}

function windowPlanter(M, x, front, makeup) {
  // Rear straps and horizontal brackets connect the projecting box to the wall.
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .2, 3.0, front + .025, .035, .18, .05);
    box(M.dark, x + s * .2, 2.98, front + .125, .035, .04, .25);
  }
  box(M.pot, x, 3.055, front + .2, .59, .14, .18);
  box(M.dark, x, 3.123, front + .2, .52, .012, .13);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * .17;
    leaf(i % 2 ? M.leafLight : M.leaf, xx, 3.19, front + .245, .095, .09, .025);
    if (makeup) leaf(i % 2 ? M.blush : M.rose, xx, 3.27, front + .25, .045, .04, .025);
  }
}

function utilities(M, f, B) {
  const left = f.cx - f.bw / 2, back = f.back, acz = f.cz + .23, acy = B ? 2.95 : 1.82;
  for (const s of [-1, 1]) box(M.dark, left - .11, acy - .25, acz + s * .25, .22, .04, .045);
  roundedBox(M.trim, left - .125, acy, acz, .21, .46, .71, .025, { seg: 1, res: 5 });
  cylinder(M.dark, left - .236, acy, acz - .1, .16, .012, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, left - .243, acy, acz - .1, .065, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, left - .237, acy - .14 + i * .07, acz + .23, .014, .025, .16);
  box(M.trim, left - .03, acy - .4, acz + .3, .06, .42, .035);
  const top = B ? 4.24 : 2.6;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12), z = back - .07;
    cylinder(M.pipe, x, (top + .16) / 2, z, .035, top - .16, { seg: 8, res: 5 });
    for (let y = .48; y < top; y += 1.15) box(M.dark, x, y, back - .038, .09, .04, .076);
    cylinder(M.pipe, x, .16, back - .09, .035, .1, { axis: 'z', seg: 8, res: 5 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + f.bw * .24 + i * .38;
    box(i ? M.sage : M.door, x, .23, back - .115, .29, .46, .19);
    box(M.dark, x, .475, back - .115, .32, .04, .21);
    box(M.trim, x, .29, back - .215, .11, .08, .009);
  }
  if (B) {
    const x = f.cx + f.bw * .25, z = f.cz - .3;
    box(M.dark, x, 4.31, z, .58, .1, .6);
    cylinder(M.steel, x, 4.65, z, .26, .58, { seg: 10, res: 5 });
    for (const yy of [4.4, 4.87]) cylinder(M.pipe, x, yy, z, .273, .04, { seg: 10, res: 5 });
    cylinder(M.steel, x, 4.965, z, .28, .05, { seg: 10, res: 5 });
    box(M.pipe, x + .32, 4.49, z, .12, .045, .045);
    box(M.pipe, x + .36, 4.38, z, .045, .24, .045);
  } else {
    // Mounted just above the back slope, not sunk into the hipped roof.
    box(M.roofEdge, f.cx + .74, 2.98, f.cz - .95, .32, .3, .3);
    box(M.steel, f.cx + .74, 3.145, f.cz - .95, .39, .045, .37);
  }
}

export async function makeShop(row, kind) {
  const B = row.h > 4, makeup = kind === 'makeup', f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', rgb(makeup ? (B ? [239, 225, 196] : [242, 230, 205]) : (B ? [242, 231, 204] : [238, 228, 200])));
  add('upper', rgb(makeup ? [239, 225, 196] : [242, 231, 204]));
  add('trim', [.947, .871, .708, 1]); add('cream', rgb(P.cream));
  add('curtain', rgb(makeup ? P.blush : P.sage)); add('plinth', rgb(P.sand));
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('door', makeup ? (B ? [.22, .075, .16, 1] : [.30, .11, .21, 1]) : (B ? [.085, .23, .20, 1] : [.138, .262, .227, 1]));
  // Original flat opaque green panes, with separate frames and recessed product displays.
  add('glass', [.347, .624, .558, 1]);
  add('roof', [.122, .178, .202, 1], { texture: 2 }); add('roofEdge', [.122, .178, .202, 1]);
  add('canopy', B ? [.485, .159, .089, 1] : [.283, .366, .181, 1]);
  add('post', [.617, .402, .165, 1]); add('brass', rgb(P.brass, .77));
  add('steel', rgb(P.steel, .52)); add('pipe', rgb(P.teal, .56)); add('dark', rgb(P.charcoal, .42));
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('pot', rgb(makeup ? P.blush : P.clay, .83));
  add('leaf', rgb(P.sage, .42)); add('leafLight', rgb(P.mint, .60)); add('rose', [.65, .18, .27, 1]);
  for (const color of ['blush', 'mint', 'lilac', 'sage', 'clay']) add(color, rgb(P[color]));
  add('lamp', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.plinth, f.cx, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  if (B) {
    box(M.wall, f.cx, 1.165, f.cz, f.bw, 1.97, f.bd);
    box(M.upper, f.cx, 3.14, f.cz, f.bw, 1.98, f.bd);
  } else box(M.wall, f.cx, 1.405, f.cz, f.bw, 2.45, f.bd);
  box(M.brick, f.cx, .295, f.cz, f.bw + .014, .23, f.bd + .014, { uv: 1.5 });
  if (B) {
    box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.upper, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
      box(M.upper, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    rooftop(M, f, row.h);
  } else hipRoof(M, f, row.h);

  const canopyY = B ? 2.215 : 2.015, cd = B ? 1.35 : .9, cw = f.bw + (B ? .45 : .2);
  const cz = f.front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, canopyY, cz, cw, .13, cd);
  // A shallow valance hangs from the solid original slab. Its stripes sit 6 mm forward
  // of the backing, below the slab, so no surfaces compete in the same plane.
  box(M.canopy, f.cx, canopyY - .0925, cz + cd / 2 - .026, cw, .057, .04);
  const stripeCount = Math.ceil(cw / .46);
  for (let i = 0; i < stripeCount; i++) box(M.trim, f.cx - cw / 2 + (i + .5) * cw / stripeCount, canopyY - .0925, cz + cd / 2 - .003, .07, .05, .006);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, cz + cd / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.cx + f.bw / 2 + .2, canopyY, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .61, sy - .21, sz - .045, .045, .59, .045);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .024, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .049, 1.58, .64, '+z', [0, makeup ? 128 : 0, 512, 128], 512, 256);
  for (let i = 0; i < f.wx.length; i++) pane(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z', width => makeup ? makeupDisplay(M, width, i === 1) : skinDisplay(M, width, i === 1));
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, f.front + .012, f.uw, .75);
    for (const x of f.wx) windowPlanter(M, x, f.front, makeup);
  }
  for (const z of f.sideZ) pane(M, f.cx + f.bw / 2 + .012, 1.14, z, .78, .98, '+x');
  entry(M, f, row, B, makeup); rearDoor(M, f); utilities(M, f, B);
  const nearZ = f.front + .43;
  bench(M, f.wx[1], nearZ, Math.min(1.1, f.ww * .85));
  plant(M, f.cx - f.bw / 2 + .27, nearZ, B ? 1.06 : .87);
  plant(M, f.cx + f.bw / 2 - .24, nearZ + .1, .7);
  const ax = f.wx[0] + .13, az = nearZ + .09;
  const boardY = .35 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, ax, boardY, az + s * .075, .48, .7, .035);
    transform(p, { rotX: -s * 12, about: [ax, boardY, az + s * .075] });
  }
  box(M.brass, ax, .1, az, .39, .025, .27);
  cylinder(M.brass, ax, boardY + .35 * Math.cos(Math.PI / 15), az, .015, .5, { axis: 'x', seg: 8, res: 5 });
  const boardLabel = atlas(M.labels, ax, boardY + .05, az + .0955, .41, .24, '+z', [makeup ? 128 : 0, 192, 128, 64]);
  transform(boardLabel, { rotX: -12, about: [ax, boardY, az + .075] });
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
