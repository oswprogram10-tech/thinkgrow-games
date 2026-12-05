import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld253-art.mjs';

const rgba = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// Start with the reviewed bld202 plan rules, using the c15 originals' measured body depth and centre.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = -.625;
  const bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  return { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, top: B ? 4.13 : 2.63,
    windows: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    side: [cz - .27 * bd, cz + .22 * bd], uw: .2 * bw + .13,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, uv = 1.5) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((n, k) => n - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const n = cross.map(v => v / Math.hypot(...cross)), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] / uv, (p[2] + p[1]) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, rotY, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}

function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y + ry, z], [x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y - ry, z]];
  for (const [a, b, c] of [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]]) face(material, [vertices[a], vertices[b], vertices[c]]);
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .265 * scale, z, .155 * scale, .04 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .29 * scale, z, .13 * scale, .01, { seg: 8, res: 8 });
  box(M.wood, x, floor + .42 * scale, z, .028, .28 * scale, .028);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .085 * scale, floor + (.45 + (i % 2) * .11) * scale,
      z + Math.sin(a) * .065 * scale, .13 * scale, .15 * scale, .10 * scale);
  }
}

function hipRoof(M, f, H) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * hd, hw * 2 - .1, .12, .1);
    box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2 + .1);
  }
  box(M.roofEdge, x, H - .018, z, hw, .036, .075);
}

function rooftopRoom(M, f, H) {
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, b = z - rd / 2, fr = z + rd / 2;
  face(M.roof, [[xl, e, fr], [xr, e, fr], [xr, ridge, z], [xl, ridge, z]]);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, ridge, z], [xr, ridge, z]]);
  face(M.roofEdge, [[xl, e, b], [xl, 4.85, b], [xl, 4.85, fr], [xl, e, fr], [xl, ridge, z]]);
  face(M.roofEdge, [[xr, e, fr], [xr, 4.85, fr], [xr, 4.85, b], [xr, e, b], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roofEdge, x, H - .05, z, .05, rw, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.58, z + d / 2 + .014, .46, .42, .028);
  for (let i = 0; i < 4; i++) box(M.steel, x, 4.45 + i * .075, z + d / 2 + .034, .36, .025, .014);
}

function display(M, width, pharmacy, alternate) {
  for (const y of [-.28, .14]) box(M.wood, 0, y, .095, width, .035, .04);
  if (pharmacy) {
    const colors = [M.mint, M.paper, M.sky, M.peach];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .23, y = -.14 + j * .42, h = .20 + (i % 2) * .055;
      box(colors[(i + j) % 4], x, y, .094, width * .17, h, .024);
      box(M.signEdge, x, y - .015, .11, width * .17, .045, .008);
      if (alternate && j === 1) box(M.paper, x, y + h / 2 + .025, .09, width * .10, .05, .03);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .23;
      box(alternate ? M.wood : M.jar, x, -.135, .092, width * .15, .23, .03);
      box(M.brass, x, -.005, .093, width * .17, .04, .035);
      box(M.paper, x, -.13, .112, width * .09, .095, .006);
      box(M.peach, x, .27, .09, width * .15, .2, .03);
      box(M.paper, x, .27, .109, width * .11, .025, .007);
    }
  }
}

function window(M, x, y, z, w, h, rotY = 0, contents) {
  local(x, y, z, rotY, () => {
    // Original 65 mm perimeter and 35 mm mullions remain independent from the clean jade pane.
    box(M.glass, 0, 0, .085, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .045, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .045, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .117, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .120, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
    if (contents) contents(w - .2);
    else for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .01, .109, .055, h - .16, .008);
  });
}

function entry(M, f, row, pharmacy) {
  const x = row.entrance.x;
  // The catalog interaction marker is 10 cm beyond the footprint. The leaf faces it at the outer building edge.
  const z = row.entrance.z - .1, leafZ = z - .085, depth = leafZ - f.front, y0 = .18, top = 1.84;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, (y0 + top) / 2, f.front + depth / 2, .07, top - y0, depth);
    box(M.trim, x + s * .425, (y0 + top) / 2, leafZ, .07, top - y0, .08);
    // Narrow jade sidelights keep this existing entrance canopy light and open from the side.
    box(M.glass, x + s * .463, 1.10, f.front + depth * .54, .012, .92, depth * .66);
    box(M.trim, x + s * .473, .62, f.front + depth * .54, .022, .035, depth * .66);
    box(M.trim, x + s * .473, 1.58, f.front + depth * .54, .022, .035, depth * .66);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .08);
  box(M.door, x, 1.00, leafZ, .78, 1.60, .056);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .17, 1.33, leafZ + .034, .22, .54, .012);
    box(M.brass, x + s * .29, .99, leafZ + .039, .018, 1.32, .014);
  }
  box(M.brass, x + .29, .95, leafZ + .07, .025, .25, .025);
  for (const y of [.84, 1.06]) box(M.brass, x + .29, y, leafZ + .05, .025, .025, .05);
  box(M.stone, x, .05, z - .16, 1.02, .1, .32);
  box(M.trim, x, .135, z - .23, .94, .07, .30);
  box(M.mat, x, .178, z - .18, .64, .016, .2);
  atlas(M.labels, [pharmacy ? 128 : 0, 48, 128, 46], x - .035, .67, leafZ + .033, .39, .12);
  const plate = pharmacy ? 2 : row.h > 4 ? 1 : 0;
  atlas(M.labels, [85 * plate, 0, 85, 48], x - .60, 1.70, f.front + .012, .30, .12);
  atlas(M.labels, [pharmacy ? 128 : 0, 196, 128, 29], x + .59, 1.78, f.front + .013, .33, .08);
  box(M.metal, x + .58, 1.56, f.front + .065, .15, .20, .13);
  box(M.lamp, x + .58, 1.56, f.front + .139, .10, .13, .024);
  box(M.metal, x + .58, 1.675, f.front + .085, .19, .035, .19);
}

function rearDoor(M, f, row) {
  const x = f.cx - .29 * f.bw, z = f.back;
  local(x, 0, z, 180, () => {
    for (const s of [-1, 1]) box(M.trim, s * .38, .965, .04, .05, 1.57, .08);
    box(M.trim, 0, 1.725, .04, .81, .05, .08);
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const dx of [-.20, 0, .20]) box(M.brass, dx, .905, .144, .018, 1.25, .012);
    box(M.brass, .22, .92, .178, .028, .16, .04);
    const depth = Math.min(.21, z + row.d / 2);
    box(M.stone, 0, .06, depth / 2, .88, .12, depth);
    box(M.trim, 0, .15, .07, .76, .06, .14);
    atlas(M.labels, [0, 96, 256, 40], 0, 1.93, .012, .62, .13);
    box(M.metal, .61, 1.60, .055, .16, .21, .11);
    box(M.lamp, .61, 1.60, .12, .10, .13, .02);
  });
}

function bench(M, x, z, width = 1.02) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .19, z, .055, .38, .29);
    box(M.metal, x + s * width * .35, .54, z - .12, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .10 + i * .10, width, .055, .08);
  for (const y of [.58, .71]) box(M.wood, x, y, z - .12, width, .09, .035);
}

function utilities(M, f, B) {
  const acy = B ? 2.85 : 1.90, acx = f.cx + f.bw * .20;
  local(acx, acy, f.back, 180, () => {
    for (const s of [-1, 1]) box(M.metal, s * .26, -.27, .095, .045, .045, .19);
    roundedBox(M.trim, 0, 0, .095, .79, .48, .17, .025, soft);
    cylinder(M.metal, -.16, 0, .19, .16, .012, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.16, 0, .203, .05, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = 0; i < 5; i++) box(M.steel, -.16, -.12 + i * .06, .213, .25, .012, .01);
    for (let i = 0; i < 4; i++) box(M.metal, .23, -.105 + i * .07, .185, .18, .016, .012);
    box(M.trim, .43, -.29, .04, .04, .52, .04);
  });
  box(M.roofEdge, f.cx, f.top - .04, f.back - .07, f.bw, .07, .085);
  for (const sx of [-1, 1]) {
    const x = f.cx + sx * (f.bw / 2 - .13), top = f.top - .07;
    cylinder(M.pipe, x, (top + .15) / 2, f.back - .07, .035, top - .15, { seg: 8, res: 8 });
    for (const y of [.45, top - .3]) box(M.metal, x, y, f.back - .035, .09, .04, .07);
    cylinder(M.pipe, x, .15, f.back - .1, .035, .12, { axis: 'z', seg: 8, res: 8 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + f.bw * .25 + i * .37;
    roundedBox(i ? M.mint : M.signEdge, x, .23, f.back - .105, .29, .46, .19, .018, soft);
    box(M.metal, x, .475, f.back - .105, .32, .04, .21);
    atlas(M.labels, [0, 225, 128, 31], x, .29, f.back - .205, .24, .07, '-z');
  }
  if (B) {
    const x = f.cx + f.bw * .26, z = f.cz - .22;
    box(M.metal, x, 4.32, z, .57, .12, .57);
    cylinder(M.steel, x, 4.62, z, .255, .48, { seg: 10, res: 8 });
    for (const y of [4.42, 4.82]) cylinder(M.pipe, x, y, z, .267, .04, { seg: 10, res: 8 });
    cylinder(M.steel, x, 4.89, z, .28, .06, { seg: 10, res: 8 });
    box(M.pipe, x + .29, 4.55, z, .12, .035, .035);
    box(M.pipe, x + .33, 4.42, z, .035, .29, .035);
  } else {
    box(M.roofEdge, f.cx + .85, 2.98, f.cz - .95, .28, .32, .28);
    box(M.steel, f.cx + .85, 3.16, f.cz - .95, .35, .04, .35);
  }
}

function standingSign(M, f, B, pharmacy) {
  const y = B ? 2.705 : 2.545, z = f.front + .395;
  for (const s of [-1, 1]) {
    box(M.metal, f.cx + s * .56, y - .20, z - .045, .04, .53, .04);
    box(M.metal, f.cx + s * .56, y - .12, (f.front + z) / 2, .04, .04, z - f.front);
  }
  roundedBox(M.signEdge, f.cx, y, z, 1.65, .75, .09, .02, soft);
  const rect = pharmacy ? [0, 128, 256, 128] : [B ? 256 : 0, 0, 256, 128];
  atlas(M.sign, rect, f.cx, y, z + .051, 1.59, .69, '+z', 512, 256);
  // The original cream medical cross above the right display remains in its own place.
  const x = f.windows[1], sy = 2.05, sz = f.front + .18;
  box(M.trim, x, sy, f.front + .09, .06, .12, .18);
  box(M.trim, x, sy, sz + .009, .154, .495, .018);
  box(M.trim, x, sy, sz + .021, .495, .154, .018);
}

function frontDetails(M, f, pharmacy, B) {
  const z = f.front + .50;
  bench(M, f.windows[1], z, Math.min(1.04, f.ww * .8));
  plant(M, f.left + .25, z, B ? .95 : .82);
  plant(M, f.right - .24, z + .04, .75);
  // A small, grounded information stand sits beside the entry, below the left display.
  const ax = f.windows[0] + .15, az = z + .17;
  for (const sx of [-1, 1]) box(M.wood, ax + sx * .20, .36, az, .035, .72, .035);
  roundedBox(M.signEdge, ax, .51, az, .48, .40, .045, .018, soft);
  atlas(M.labels, [pharmacy ? 128 : 0, 136, 128, 60], ax, .51, az + .028, .44, .34);
  box(M.wood, ax, .035, az, .48, .07, .30);
}

function herbWindowBoxes(M, f, pharmacy) {
  for (const x of f.windows) {
    const z = f.front + .16;
    for (const s of [-1, 1]) box(M.metal, x + s * .23, 3.00, f.front + .11, .035, .07, .22);
    box(M.pot, x, 3.105, z, .69, .15, .22);
    box(M.soil, x, 3.185, z, .62, .012, .16);
    for (let i = 0; i < 4; i++) {
      const px = x - .24 + i * .16;
      box(M.leaf, px, 3.245, z, .018, .12, .018);
      leaf(M.leafLight, px - .03, 3.25, z, .075, .07, .05);
      leaf(M.leaf, px + .035, 3.29, z, .07, .08, .05);
      if (pharmacy) leaf(M.paper, px + .012, 3.36, z, .035, .035, .035);
    }
  }
}

export default async function make(row) {
  const B = row.h > 4, pharmacy = row.name.includes('약국'), f = form(row, B), M = {}, materials = [];
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Warm cream plaster matched to original masonry', B ? (pharmacy ? [.90, .82, .65, 1] : [.91, .83, .67, 1]) : [.89, .80, .63, 1]);
  add('trim', 'Original ivory window joinery', [.9473, .8714, .7084, 1]);
  add('stone', 'Warm sandstone plinth and steps', [.5776, .521, .4125, 1]);
  add('skirt', 'Fine pale masonry skirt', [1, 1, 1, 1], { texture: 4 });
  add('roof', 'Dark slate roof courses', [.1221, .1779, .2016, 1], { texture: 2 });
  add('roofEdge', 'Original dark slate deck and fascia', [.1221, .1779, .2016, 1]);
  add('canopy', 'Original solid coloured canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('greenCanopy', 'Original green entrance slab', [.2831, .3663, .1812, 1]);
  add('post', 'Original 100 mm timber posts', [.6172, .402, .1651, 1]);
  add('door', 'Saturated entrance paint', B && !pharmacy ? [.10, .22, .24, 1] : [.1384, .2623, .227, 1]);
  add('signEdge', 'Green medical sign casing', B && !pharmacy ? [.10, .22, .24, 1] : [.1384, .2623, .227, 1]);
  add('glass', 'Original flat opaque jade glazing', [.3467, .624, .5583, 1]);
  add('curtain', 'Soft curtain edges', rgba(B ? P.peach : P.butter));
  add('wood', 'Oiled oak bench and shelves', [1, 1, 1, 1], { texture: 3 });
  add('brass', 'Warm unpolished brass', rgba(P.brass, .72));
  add('steel', 'Matte grey steel', rgba(P.steel, .46));
  add('metal', 'Dark utility brackets', rgba(P.charcoal, .40));
  add('pipe', 'Deep green rainwater pipes', rgba(P.teal, .48));
  add('mat', 'Dark woven entrance mat', rgba(P.charcoal, .38));
  add('lamp', 'Warm porch light', rgba(P.butter));
  add('pot', 'Terracotta pots', rgba(P.clay, .72));
  add('soil', 'Dark potting soil', rgba(WOODS.walnut.base, .24));
  add('leaf', 'Saturated sage foliage', rgba(P.sage, .38));
  add('leafLight', 'Mint leaf highlights', rgba(P.mint, .52));
  add('jar', 'Amber glazed herb jars', [.29, .13, .055, 1]);
  for (const key of ['mint', 'sky', 'peach']) add(key, `Display ${key}`, rgba(P[key]));
  add('paper', 'Cream labels and medicine cartons', rgba(P.ivory));
  add('sign', 'Shared Korean medical signs', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared neighbourhood plates and notices', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .85 });
  box(M.skirt, f.cx, .29, f.cz, f.bw + .014, .22, f.bd + .014, { uv: 1.4 });
  if (B) {
    box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.wall, f.cx + s * (f.bw / 2 + .20), 4.27, f.cz, .10, .28, f.bd + .5);
      box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .20), f.bw + .3, .28, .10);
    }
    rooftopRoom(M, f, row.h);
  } else hipRoof(M, f, row.h);

  const cd = B ? 1.35 : .90, cw = f.bw + (B ? .45 : .20), cy = B ? 2.215 : 2.015;
  const canopyZ = f.front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, cy, canopyZ, cw, .13, cd);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .10), 1.075, canopyZ + cd / 2 - .10, .10, 2.15, .10);
    box(M.canopy, f.right + .20, cy - .004, f.cz, .65, .13, f.bd + .25);
  }
  // Keep the separate, full-depth green door canopy under the wider front slab.
  box(M.greenCanopy, row.entrance.x, 1.965, f.front + .80, 1.35, .13, 1.40);
  const stripes = Math.ceil(cw / .45);
  for (let i = 0; i < stripes; i++) box(M.trim, f.cx - cw / 2 + (i + .5) * cw / stripes,
    cy - .018, canopyZ + cd / 2 + .006, .065, .082, .012);
  standingSign(M, f, B, pharmacy);
  f.windows.forEach((x, i) => window(M, x, 1.155, f.front, f.ww, 1.21, 0, width => display(M, width, pharmacy, i === 1)));
  for (const z of f.side) window(M, f.right, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.windows[0], f.cx, f.windows[1]]) window(M, x, 3.555, f.front, f.uw, .75);
  entry(M, f, row, pharmacy);
  rearDoor(M, f, row);
  utilities(M, f, B);
  frontDetails(M, f, pharmacy, B);
  if (B) herbWindowBoxes(M, f, pharmacy);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
