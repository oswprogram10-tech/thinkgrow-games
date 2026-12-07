import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld203-art.mjs';

// Measurements taken from the original meshes; the envelope includes the asymmetric B side awning.
const FORMS = {
  '11a': { bw: 5.42, bd: 3.34, cx: 0, cz: -.315, wx: [-1.6802, 1.626], ww: 1.4308, backDoor: -1.5718, sideZ: [-1.2168, .4198] },
  '11b': { bw: 6.0704, bd: 3.1062, cx: -.1375, cz: -.5375, wx: [-2.01932, 1.68362], ww: 1.5869, uw: 1.34408, backDoor: -1.89792, sideZ: [-1.37617, .14586], room: [-1.6551, -1.15874, 2.18534, 1.70841] },
  '12a': { bw: 4.38, bd: 3.2, cx: 0, cz: -.315, wx: [-1.3578, 1.314], ww: 1.1812, backDoor: -1.2702, sideZ: [-1.179, .389] },
  '12b': { bw: 4.9056, bd: 2.976, cx: -.1375, cz: -.5375, wx: [-1.65824, 1.33418], ww: 1.30734, uw: 1.11112, backDoor: -1.56012, sideZ: [-1.34102, .11722], room: [-1.3639, -1.1327, 1.76602, 1.6368] },
};
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const normal = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, ring / 4);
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
  face(M.roof, [fl, fr, rr, rl], 1.4); face(M.roof, [br, bl, rl, rr], 1.4);
  face(M.roof, [bl, fl, rl], 1.4); face(M.roof, [fr, br, rr], 1.4);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, 2.63, z + s * hd, hw * 2, .12, .1);
    box(M.roofEdge, x + s * hw, 2.63, z, .1, .12, hd * 2);
  }
  box(M.roofEdge, x, h - .018, z, hw, .036, .065);
}

function gabledRoom(M, f, h) {
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.upper, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, b = z - rd / 2, fr = z + rd / 2;
  face(M.roof, [[xl, e, fr], [xr, e, fr], [xr, ridge, z], [xl, ridge, z]], 1.4);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, ridge, z], [xr, ridge, z]], 1.4);
  face(M.roofEdge, [[xl, e, b], [xl, 4.85, b], [xl, 4.85, fr], [xl, e, fr], [xl, ridge, z]]);
  face(M.roofEdge, [[xr, e, fr], [xr, 4.85, fr], [xr, 4.85, b], [xr, e, b], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roofEdge, x, h - .05, z, .05, rw, { axis: 'x', seg: 8, res: 10 });
  // A shallow shutter and louvers keep the original rooftop block visibly above the terrace.
  box(M.door, x, 4.58, z + d / 2 + .013, .43, .43, .026);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.45 + i * .075, z + d / 2 + .031, .34, .026, .016);
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const start = allParts().length;
  // Independent rails retain the original 6.5 cm border and 3.5 cm mullions; no coplanar frame/glass surfaces.
  box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .095, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .095, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  if (display) display(w - .2);
  else {
    // Small curtain edges and a sill plant stand within the window recess.
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .02, .074, .07, h - .17, .018);
    box(M.pot, w * .23, -h / 2 + .13, .077, .14, .14, .028);
    ellipsoid(M.leaf, w * .23, -h / 2 + .26, .08, .11, .12, .022, 6);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function craftDisplay(M, width, alternate = false) {
  for (const yy of [-.28, .16]) box(M.wood, 0, yy, .086, width, .035, .06);
  const colors = [M.blush, M.mint, M.lilac, M.butter, M.sky];
  if (!alternate) {
    for (let i = 0; i < 5; i++) {
      const x = -width * .4 + i * width * .2;
      ellipsoid(colors[i], x, -.17, .085, .085, .09, .027);
      box(M.cream, x, -.17, .114, .035, .15, .009);
    }
    for (let i = 0; i < 3; i++) {
      box(colors[i + 1], (i - 1) * width * .27, .3, .085, width * .19, .24, .035);
      box(M.cream, (i - 1) * width * .27, .3, .108, width * .19, .035, .01);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .22;
      box(colors[i], x, -.15, .085, width * .17, .22, .04);
      box(M.cream, x, -.15, .111, width * .14, .03, .009);
      ellipsoid(colors[(i + 2) % 5], x, .25, .086, .068, .072, .025);
    }
  }
}

function collectionDisplay(M, width, alternate = false) {
  box(M.wood, 0, -.27, .089, width, .035, .06);
  box(M.wood, 0, .17, .089, width, .035, .06);
  if (!alternate) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      box(M.navy, x, -.12, .08, width * .21, .27, .028);
      cylinder(M.brass, x, -.1, .105, .072, .018, { axis: 'z', seg: 10, res: 5 });
      box(i % 2 ? M.blush : M.sky, x, .3, .083, width * .2, .23, .025);
      box(M.cream, x, .3, .104, width * .13, .15, .01);
    }
  } else {
    box(M.clay, -.1, -.15, .09, width * .6, .15, .035);
    box(M.sky, -.1, -.045, .086, width * .29, .08, .029);
    for (const s of [-1, 1]) cylinder(M.dark, -.1 + s * width * .2, -.23, .114, .048, .018, { axis: 'z', seg: 8, res: 5 });
    box(M.dark, 0, .3, .082, .33, .21, .032);
    cylinder(M.brass, 0, .3, .11, .077, .026, { axis: 'z', seg: 10, res: 5 });
    box(M.brass, -.1, .43, .084, .09, .05, .032);
  }
}

function plant(M, x, z, size = 1, floor = 0) {
  const y = floor + .13 * size;
  cylinder(M.pot, x, y, z, .14 * size, .26 * size, { seg: 8, res: 5 });
  cylinder(M.trim, x, floor + .255 * size, z, .15 * size, .045 * size, { seg: 8, res: 5 });
  box(M.wood, x, floor + .39 * size, z, .028, .3 * size, .028);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .09 * size, floor + (.42 + i % 2 * .09) * size, z + Math.sin(a) * .065 * size, .13 * size, .12 * size, .08 * size, 6);
  }
}

function entry(M, f, row, B) {
  const { x, z } = row.entrance, front = f.cz + f.bd / 2, height = B ? 1.96 : 1.77, y0 = .14;
  const depth = z - front, yc = y0 + height / 2;
  // A narrow entry recess reaches the catalog's interaction point without moving the original shop windows.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, yc, front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, yc, z + .013, .07, height, .08);
    box(M.door, x + s * .425, yc + .12, front + depth * .55, .076, height * .62, depth * .63);
  }
  box(M.trim, x, y0 + height - .035, front + depth / 2, .92, .07, depth + .08);
  box(M.door, x, yc - .025, z - .028, .78, height - .12, .056);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, yc + .25, z + .008, .24, height * .38, .016);
    box(M.brass, x + s * .29, yc - .02, z + .016, .018, height - .32, .014);
  }
  box(M.brass, x + .29, .89, z + .04, .025, .25, .025);
  for (const yy of [.8, .98]) box(M.brass, x + .29, yy, z + .022, .025, .022, .044);
  box(M.plinth, x, .04, z + .04, .99, .08, .34);
  box(M.trim, x, .105, z - .055, .91, .05, .25);
  box(M.trim, x, .1525, z - .025, .83, .045, .08);
  box(M.dark, x, .134, z + .02, .64, .008, .14);
  atlas(M.labels, x - .11, .66, z + .004, .39, .075, '+z', [0, 96, 256, 49]);
  box(M.brass, x + .59, 1.62, front + .07, .14, .2, .14);
  box(M.lamp, x + .59, 1.62, front + .15, .105, .135, .045);
  box(M.dark, x + .59, 1.735, front + .11, .18, .035, .18);
  atlas(M.labels, x - .58, 1.64, front + .009, .28, .11, '+z', [(B ? 1 : 0) * 128, row.short.includes('-12-') ? 48 : 0, 128, 48]);
}

function rearDoor(M, f) {
  const z = f.cz - f.bd / 2, x = f.backDoor;
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .965, z - .04, .05, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .104, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .9, z - .143, .018, 1.25, .012);
  box(M.brass, x - .2, .9, z - .17, .028, .16, .04);
  box(M.plinth, x, .06, z - .14, .88, .12, .21);
  box(M.trim, x, .15, z - .08, .76, .06, .16);
  atlas(M.labels, x, 1.91, z - .007, .57, .14, '-z', [0, 145, 256, 45]);
  box(M.dark, x + .61, 1.65, z - .058, .17, .23, .116);
  box(M.lamp, x + .61, 1.65, z - .123, .11, .15, .02);
}

function bench(M, x, z, width = 1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .065, .38, .3);
    box(M.dark, x + s * width * .36, .53, z - .12, .045, .45, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .11 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .13, width, .075, .035);
}

function utilities(M, f, B) {
  const left = f.cx - f.bw / 2, back = f.cz - f.bd / 2;
  // Thin brackets touch both the wall and the outdoor AC, within the original roof overhang.
  const acz = f.cz + .23, acy = B ? 2.95 : 1.82;
  for (const s of [-1, 1]) box(M.dark, left - .11, acy - .25, acz + s * .25, .22, .04, .045);
  roundedBox(M.trim, left - .125, acy, acz, .21, .46, .71, .025, { seg: 1, res: 5 });
  cylinder(M.dark, left - .236, acy, acz - .1, .16, .012, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, left - .243, acy, acz - .1, .065, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, left - .237, acy - .14 + i * .07, acz + .23, .014, .025, .16);
  box(M.trim, left - .03, acy - .4, acz + .3, .06, .42, .035);
  const top = B ? 4.24 : 2.6;
  for (const sx of [-1, 1]) {
    const x = f.cx + sx * (f.bw / 2 - .12), z = back - .07;
    cylinder(M.pipe, x, (top + .16) / 2, z, .035, top - .16, { seg: 8, res: 5 });
    for (let y = .48; y < top; y += 1.15) box(M.dark, x, y, back - .038, .09, .04, .076);
    cylinder(M.pipe, x, .16, back - .09, .035, .1, { axis: 'z', seg: 8, res: 5 });
  }
  const bx = f.cx + f.bw * .24;
  for (let i = 0; i < 2; i++) {
    box(i ? M.sage : M.navy, bx + i * .38, .23, back - .115, .29, .46, .19);
    box(M.dark, bx + i * .38, .475, back - .115, .32, .04, .21);
    box(M.trim, bx + i * .38, .29, back - .215, .11, .08, .009);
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
    // Low ridge-adjacent vent, below the existing hip ridge height.
    box(M.roofEdge, f.cx + .74, 2.98, f.cz - .95, .32, .3, .3);
    box(M.steel, f.cx + .74, 3.145, f.cz - .95, .39, .045, .37);
  }
}

export async function makeShop(row, kind) {
  const B = row.h > 4, craft = kind === 'craft', key = (craft ? '11' : '12') + (B ? 'b' : 'a'), f = FORMS[key];
  const materials = [], M = {};
  const add = (name, c, extra = {}) => M[name] = materials.push({ name, color: c, ...extra }) - 1;
  add('wall', rgb(B ? (craft ? P.peach : P.blush) : P.butter));
  add('upper', rgb(P.butter)); add('trim', [.947, .871, .708, 1]);
  add('cream', rgb(P.cream)); add('curtain', rgb(craft ? P.peach : P.lilac));
  add('plinth', rgb(P.sand)); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('door', craft ? [.138, .262, .227, 1] : [.12, .205, .31, 1]);
  add('glass', [.347, .624, .558, 1]); // The originals are opaque, flat green glazing.
  add('roof', [.122, .178, .202, 1], { texture: 2 }); add('roofEdge', [.122, .178, .202, 1]);
  add('canopy', B ? [.485, .159, .089, 1] : [.283, .366, .181, 1]);
  add('post', [.617, .402, .165, 1]); add('brass', rgb(P.brass, .77));
  add('steel', rgb(P.steel, .52)); add('pipe', rgb(P.teal, .56));
  add('dark', rgb(P.charcoal, .42)); add('wood', [1, 1, 1, 1], { texture: 4 });
  add('pot', rgb(P.clay, .83)); add('leaf', rgb(P.sage, .42)); add('leafLight', rgb(P.mint, .6));
  for (const color of ['blush', 'mint', 'lilac', 'butter', 'sky', 'navy', 'sage', 'clay']) add(color, rgb(P[color]));
  add('lamp', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  const front = f.cz + f.bd / 2, back = f.cz - f.bd / 2, top = B ? 4.13 : 2.63;
  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  if (B) {
    box(M.wall, f.cx, 1.165, f.cz, f.bw, 1.97, f.bd);
    box(M.upper, f.cx, 3.14, f.cz, f.bw, 1.98, f.bd);
  } else box(M.wall, f.cx, 1.405, f.cz, f.bw, 2.45, f.bd);
  // Brick is limited to the low skirt; the large painted walls remain flat and untextured.
  box(M.brick, f.cx, .295, f.cz, f.bw + .014, .23, f.bd + .014, { uv: 1.5 });
  if (B) {
    box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.upper, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
      box(M.upper, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    gabledRoom(M, f, row.h);
  } else hipRoof(M, f, row.h);

  const canopyY = B ? 2.215 : 2.015, cd = B ? 1.35 : .9, cw = f.bw + (B ? .45 : .2), cz = front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, canopyY, cz, cw, .13, cd);
  // Original full-depth canopy and post cross-sections are retained, with a narrow striped valance.
  const stripeCount = Math.ceil(cw / .46);
  for (let i = 0; i < stripeCount; i++) {
    const x = f.cx - cw / 2 + (i + .5) * cw / stripeCount;
    box(M.trim, x, canopyY - .012, cz + cd / 2 - .005, .07, .09, .01);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, cz + cd / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.cx + f.bw / 2 + .2, canopyY, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = front + .395;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .61, sy - .21, sz - .045, .045, .59, .045);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .024, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .049, 1.58, .64, '+z', [0, craft ? 0 : 128, 512, 128], 512, 256);
  for (let i = 0; i < f.wx.length; i++) pane(M, f.wx[i], 1.155, front + .012, f.ww, 1.21, '+z', width => craft ? craftDisplay(M, width, i === 1) : collectionDisplay(M, width, i === 1));
  // Retain the original round gold marker in front of the left display, now hung from the canopy.
  const markerX = f.wx[0] + .14, markerZ = front + .63, markerY = 1.075;
  const stemTop = canopyY - .065;
  box(M.brass, markerX, (stemTop + 1.2) / 2, markerZ, .022, stemTop - 1.2, .022);
  cylinder(M.brass, markerX, markerY, markerZ, .1275, .035, { axis: 'z', seg: 12, res: 5 });
  cylinder(craft ? M.door : M.cream, markerX, markerY, markerZ + .022, .099, .012, { axis: 'z', seg: 12, res: 5 });
  if (craft) {
    for (const dy of [-.035, 0, .035]) box(M.trim, markerX, markerY + dy, markerZ + .032, .125, .013, .008);
    const needle = box(M.brass, markerX + .01, markerY + .01, markerZ + .04, .012, .19, .01);
    transform(needle, { rotZ: -27, about: [markerX + .01, markerY + .01, markerZ + .04] });
  } else {
    const coin = box(M.brass, markerX, markerY, markerZ + .033, .09, .09, .008);
    transform(coin, { rotZ: 45, about: [markerX, markerY, markerZ + .033] });
  }
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, front + .012, f.uw, .75);
  for (const z of f.sideZ) pane(M, f.cx + f.bw / 2 + .012, 1.14, z, .78, .98, '+x');
  entry(M, f, row, B); rearDoor(M, f); utilities(M, f, B);
  const nearZ = front + .43;
  bench(M, f.wx[1], nearZ, Math.min(1.1, f.ww * .85));
  plant(M, f.cx - f.bw / 2 + .27, nearZ, B ? 1.06 : .87);
  plant(M, f.cx + f.bw / 2 - .24, nearZ + .1, .7);
  // A compact A-frame sits below the left shop window without obstructing the entry.
  const ax = f.wx[0] + .13, az = nearZ + .09;
  const boardY = .35 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, ax, boardY, az + s * .075, .48, .7, .035);
    transform(p, { rotX: -s * 12, about: [ax, boardY, az + s * .075] });
  }
  box(M.brass, ax, .1, az, .39, .025, .27);
  cylinder(M.brass, ax, boardY + .35 * Math.cos(Math.PI / 15), az, .015, .5, { axis: 'x', seg: 8, res: 5 });
  const boardLabel = atlas(M.labels, ax, boardY + .05, az + .0955, .41, .24, '+z', [craft ? 0 : 128, 192, 128, 64]);
  transform(boardLabel, { rotX: -12, about: [ax, boardY, az + .075] });
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
