import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, atlas, label, nameSign } from './_bundle-bld366-art.mjs';

const soft = { seg: 1, res: 8 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function materialsFor(kind) {
  const B = kind === 'B', materials = [], M = {};
  const add = (name, color, more = {}) => M[name] = materials.push({ name: `bld366-${kind}-${name}`, color, ...more }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', B ? [.267, .351, .16, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('warmWood', [.6172, .402, .1651, 1]);
  add('accent', B ? [.07, .22, .31, 1] : [.1384, .2623, .227, 1]);
  add('door', B ? [.055, .18, .26, 1] : [.075, .245, .17, 1]);
  add('mint', [.46, .72, .60, 1]); add('steel', rgb(P.steel, .48));
  add('metal', rgb(P.charcoal, .42)); add('pipe', rgb(P.teal, .54));
  add('gold', [.6584, .4397, .147, 1]); add('paper', rgb(P.cream));
  add('curtain', rgb(B ? P.peach : P.ivory)); add('pot', rgb(B ? P.teal : P.clay, .72));
  add('leaf', rgb(P.sage, .42)); add('leaf2', rgb(P.mint, .53));
  add('light', rgb(P.butter)); add('clay', rgb(P.clay, .75)); add('screen', rgb(P.sky, .63));
  for (const [name, texture] of [['sign', 0], ['info', 1], ['labels', 2], ['wood', 3], ['travel', 4]]) add(name, [1, 1, 1, 1], { texture });
  return { materials, M };
}

function face(material, vertices) {
  vertices = vertices.filter((p, i) => !vertices.slice(0, i).some(q => Math.hypot(...p.map((v, k) => v - q[k])) < 1e-8));
  if (vertices.length < 3) return;
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...cross);
  if (length < 1e-9) throw Error('Degenerate roof face');
  const normal = cross.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function ridgeCap(M, x, z, w, height) {
  const y = height - .05 * Math.sqrt(3) / 2;
  const cap = cylinder(M.roof, x, y, z, .05, w, { axis: 'x', seg: 6, res: 20 });
  transform(cap, { rotX: 30, about: [x, y, z] });
}

function gable(M, x, z, w, d, eave, ridge, height) {
  const xl = x - w / 2, xr = x + w / 2, zb = z - d / 2, zf = z + d / 2, bottom = eave - .1;
  face(M.roof, [[xl, eave, zf], [xr, eave, zf], [xr, ridge, z], [xl, ridge, z]]);
  face(M.roof, [[xr, eave, zb], [xl, eave, zb], [xl, ridge, z], [xr, ridge, z]]);
  face(M.roof, [[xl, bottom, zb], [xl, bottom, zf], [xl, eave, zf], [xl, ridge, z], [xl, eave, zb]]);
  face(M.roof, [[xr, bottom, zf], [xr, bottom, zb], [xr, eave, zb], [xr, ridge, z], [xr, eave, zf]]);
  face(M.roof, [[xl, bottom, zb], [xr, bottom, zb], [xr, bottom, zf], [xl, bottom, zf]]);
  for (const s of [-1, 1]) box(M.roof, x, eave - .05, z + s * d / 2, w, .12, .09);
  ridgeCap(M, x, z, w, height);
}

function plant(M, x, z, s = 1, ground = 0) {
  cylinder(M.pot, x, ground + .13 * s, z, .14 * s, .26 * s, { seg: 8, res: 8 });
  cylinder(M.pot, x, ground + .26 * s, z, .155 * s, .04 * s, { seg: 8, res: 8 });
  cylinder(M.metal, x, ground + .284 * s, z, .13 * s, .008, { seg: 8, res: 8 });
  box(M.warmWood, x, ground + .39 * s, z, .022, .25 * s, .022);
  for (let i = 0; i < 3; i++) {
    const y = ground + (.42 + i % 2 * .10) * s;
    const p = roundedBox(i % 2 ? M.leaf2 : M.leaf, x + Math.cos(i * 2.4) * .06 * s, y,
      z + Math.sin(i * 2.4) * .06 * s, .24 * s, .23 * s, .16 * s, .05 * s, soft);
    transform(p, { rotY: i * 63, about: [x, y, z] });
  }
}

function bench(M, x, z, w = 1.25, ground = 0, warm = false) {
  const timber = warm ? M.warmWood : M.wood;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .35, ground + .21, z, .05, .42, .32);
    box(M.metal, x + s * w * .35, ground + .57, z - .14, .04, .45, .04);
    box(M.metal, x + s * w * .43, ground + .58, z, .04, .035, .32);
  }
  for (let i = 0; i < 3; i++) box(timber, x, ground + .435, z - .12 + i * .12, w, .06, .10, { uv: .8 });
  for (let i = 0; i < 2; i++) box(timber, x, ground + .61 + i * .12, z - .14, w, .08, .04, { uv: .8 });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .045, .14, .22, .09);
    box(M.light, 0, 0, .101, .095, .15, .022);
    box(M.metal, 0, .125, .07, .19, .03, .16);
  });
}

function waste(M, x, z, rear = false) {
  local(x, 0, z, rear ? 180 : 0, () => {
    for (let i = 0; i < 2; i++) {
      const bx = (i - .5) * .35;
      roundedBox(i ? M.accent : M.canopy, bx, .25, 0, .28, .50, .25, .022, soft);
      box(M.metal, bx, .515, 0, .30, .03, .27);
      box(M.metal, bx, .40, .13, .15, .055, .013);
      label(M.labels, i, 3, bx, .29, .135, .23, .07);
    }
  });
}

function shelter(M, row) {
  const fw = row.w - .4, fd = row.d - .49, postX = fw / 2 - .08, postZ = fd / 2 - .08;
  const wallZ = -fd / 2, top = 2.37, backFace = wallZ + .04;
  box(M.stone, 0, .06, 0, fw, .12, fd);
  gable(M, 0, 0, row.w, row.d - .09, 2.41, 2.91, row.h);
  for (const x of [-postX, postX]) for (const z of [-postZ, postZ]) {
    box(M.trim, x, (top + .12) / 2, z, .09, top - .12, .09);
    box(M.gold, x, .14, z, .105, .04, .105);
  }
  // Full-height, full-width SOLID jade windscreen, matching the original box.
  box(M.glass, 0, (top + .12) / 2, wallZ, fw, top - .12, .08);
  // Keep the solid end return narrow so the original open boarding area stays open.
  box(M.glass, fw / 2 - .04, (top + .12) / 2, wallZ + .15, .08, top - .12, .30);
  for (const s of [-1, 1]) bench(M, s * fw * .32, -fd * .18, fw * .22, .12, true);
  box(M.accent, 0, 1.975, backFace + .05, 1.50, .75, .09);
  nameSign(M.sign, 0, 0, 2.12, backFace + .102, 1.40, .23);
  atlas(M.travel, [8, 177, 240, 71], 0, 1.80, backFace + .103, 1.30, .27);
  box(M.trim, 0, 1.20, backFace + .035, .82, .70, .07);
  decal(M.info, 0, 1.20, backFace + .078, .74, .61, '+z');
  // A fascia repeat and two lights are attached to the roof, clear of headroom.
  box(M.accent, 0, 2.16, row.d / 2 - .10, 2.35, .25, .07);
  nameSign(M.sign, 0, 0, 2.16, row.d / 2 - .058, 2.25, .20);
  for (const x of [-.92, .92]) box(M.metal, x, 2.30, row.d / 2 - .10, .025, .055, .025);
  for (const x of [-.90, .90]) {
    box(M.metal, x, 2.37, row.d / 2 - .24, .025, .12, .025);
    box(M.light, x, 2.30, row.d / 2 - .24, .27, .025, .13);
  }
  // Open approach at the catalog entrance, rather than a door across the shelter.
  const edge = row.entrance.z;
  box(M.stone, 0, .035, (fd / 2 + edge) / 2, 1.18, .07, edge - fd / 2);
  box(M.gold, 0, .126, fd / 2 - .12, 1.22, .012, .12);
  for (let i = 0; i < 7; i++) for (const z of [fd / 2 - .15, fd / 2 - .09])
    box(M.light, -.48 + i * .16, .135, z, .035, .006, .025);
  box(M.accent, -postX, 1.18, postZ + .06, .16, .29, .04);
  label(M.labels, 1, 6, -postX, 1.24, postZ + .085, .14, .07);
  cylinder(M.gold, -postX, 1.13, postZ + .09, .035, .02, { axis: 'z', seg: 8, res: 8 });
  box(M.accent, postX, 1.72, postZ + .04, .23, .15, .045);
  label(M.labels, 0, 0, postX, 1.72, postZ + .07, .20, .105);
  // An outward-facing stop number remains a small fitting on the solid panel.
  box(M.accent, -fw / 2 + .35, 1.70, wallZ - .058, .42, .22, .036);
  label(M.labels, 0, 0, -fw / 2 + .35, 1.70, wallZ - .083, .36, .15, '-z');
  plant(M, fw / 2 - .29, .36, .65, .12);
  const binX = -fw / 2 + .20, binZ = .20;
  roundedBox(M.canopy, binX, .33, binZ, .24, .42, .25, .02, soft);
  box(M.metal, binX, .555, binZ, .26, .03, .27);
  box(M.metal, binX, .46, binZ + .132, .15, .04, .014);
  label(M.labels, 0, 3, binX, .33, binZ + .132, .20, .07);
  // One compact, attached gutter and drain fit beneath the retained roof edge.
  box(M.roof, 0, 2.34, -row.d / 2 + .03, row.w - .10, .065, .06);
  cylinder(M.pipe, -postX, 1.22, wallZ - .09, .026, 2.20, { seg: 8, res: 8 });
  const gutterZ = -row.d / 2 + .03, pipeZ = wallZ - .09;
  box(M.pipe, -postX, 2.31, (gutterZ + pipeZ) / 2, .052, .06, pipeZ - gutterZ);
  for (const y of [.38, 1.34, 2.24]) box(M.steel, -postX, y, wallZ - .055, .075, .025, .07);
}

// Measured original dimensions, expressed in the same row-derived plan as bld305.
function form(row) {
  const B = row.short.includes('-b-'), bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  return { row, B, bw, bd, cx, cz, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, edge: row.d / 2,
    top: B ? 3.13 : 2.78, ridge: B ? 4.03 : row.h, rw: bw + .5, rd: bd + .5,
    wx: [-.37, -.185, .185, .37].map(t => cx + bw * t), ww: bw * .115 + .13 };
}

function roofHeight(f, x, z) {
  const across = 1 - Math.abs(z - f.cz) / (f.rd / 2);
  const along = f.B ? 1 : (f.rw / 2 - Math.abs(x - f.cx)) / (f.rw / 4);
  return f.top + (f.ridge - f.top) * Math.max(0, Math.min(1, across, along));
}

function terminalRoof(M, f) {
  if (f.B) gable(M, f.cx, f.cz, f.rw, f.rd, f.top, f.ridge, f.row.h);
  else {
    const xl = f.cx - f.rw / 2, xr = f.cx + f.rw / 2, zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
    const rl = [f.cx - f.rw / 4, f.ridge, f.cz], rr = [f.cx + f.rw / 4, f.ridge, f.cz];
    face(M.roof, [[xl, f.top, zf], [xr, f.top, zf], rr, rl]);
    face(M.roof, [[xr, f.top, zb], [xl, f.top, zb], rl, rr]);
    face(M.roof, [[xl, f.top, zb], [xl, f.top, zf], rl]);
    face(M.roof, [[xr, f.top, zf], [xr, f.top, zb], rr]);
    for (const s of [-1, 1]) {
      box(M.roof, f.cx, f.top, f.cz + s * f.rd / 2, f.rw, .12, .10);
      box(M.roof, f.cx + s * f.rw / 2, f.top, f.cz, .10, .12, f.rd);
    }
  }
  // A low mint rooftop ventilator rests on a wedge following the roof slope.
  const x = f.cx + f.bw * .22, z = f.cz - f.bd * .38, w = 1.20, d = .63;
  const z0 = z - d / 2, z1 = z + d / 2;
  const y0 = roofHeight(f, x, z0), y1 = roofHeight(f, x, z1), y = Math.max(y0, y1) + .02;
  const xl = x - w / 2, xr = x + w / 2;
  face(M.metal, [[xl, y0, z0], [xl, y1, z1], [xl, y, z1], [xl, y, z0]]);
  face(M.metal, [[xr, y1, z1], [xr, y0, z0], [xr, y, z0], [xr, y, z1]]);
  face(M.metal, [[xr, y0, z0], [xl, y0, z0], [xl, y, z0], [xr, y, z0]]);
  face(M.metal, [[xl, y1, z1], [xr, y1, z1], [xr, y, z1], [xl, y, z1]]);
  box(M.mint, x, y + .095, z, w, .19, d);
  box(M.mint, x, y + .201, z, w + .06, .022, d + .06);
  for (let i = 0; i < 6; i++) box(M.steel, x - .41 + i * .164, y + .09, z - d / 2 - .008, .045, .10, .016);
}

function wallWithOpenings(M, f, rear, holes) {
  const z = rear ? f.back + .10 : f.front - .10;
  let start = f.left + .20;
  for (const hole of [...holes].sort((a, b) => a.x - b.x)) {
    const left = hole.x - hole.w / 2, right = hole.x + hole.w / 2;
    if (left > start) box(M.wall, (start + left) / 2, (.18 + f.top) / 2, z, left - start, f.top - .18, .20);
    if (hole.low > .18) box(M.wall, hole.x, (.18 + hole.low) / 2, z, hole.w, hole.low - .18, .20);
    if (hole.high < f.top) box(M.wall, hole.x, (hole.high + f.top) / 2, z, hole.w, f.top - hole.high, .20);
    start = right;
  }
  if (start < f.right - .20) box(M.wall, (start + f.right - .20) / 2, (.18 + f.top) / 2,
    z, f.right - .20 - start, f.top - .18, .20);
}

function shell(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .10), (.18 + f.top) / 2, f.cz, .20, f.top - .18, f.bd);
  const holes = f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 }));
  holes.push({ x: f.cx, w: 1.11, low: .18, high: 2.21 });
  wallWithOpenings(M, f, false, holes);
  wallWithOpenings(M, f, true, [{ x: f.cx - .29 * f.bw, w: .86, low: .18, high: 1.96 },
    { x: f.cx, w: 1.15, low: 1.18, high: 2.24 }]);
  box(M.wall, f.cx, 1.975, f.front - .10, 1.11, .05, .20);
  box(M.paper, f.cx, .195, f.cz, f.bw - .4, .03, f.bd - .4);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .008), .29, f.cz, .016, .13, f.bd);
  box(M.trim, f.cx, .29, f.back - .008, f.bw, .13, .016);
}

function window(M, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      box(M.curtain, s * (w / 2 - .12), .025, .103, .055, h - .20, .012);
    }
    box(M.trim, 0, 0, .125, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .125, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (scene >= 0) {
      box(M.warmWood, 0, -.39, .108, w - .24, .045, .045);
      if (scene % 2 === 0) {
        box(M.metal, .16, -.22, .109, .31, .25, .018);
        box(M.screen, .16, -.21, .125, .25, .17, .01);
        box(M.metal, .16, -.355, .109, .035, .07, .022);
        for (let i = 0; i < 2; i++) {
          box(i ? M.clay : M.paper, -.22 - i * .11, -.25, .11, .075, .25, .025);
          box(M.gold, -.22 - i * .11, -.20, .129, .05, .018, .009);
        }
      } else {
        for (let i = 0; i < 3; i++) {
          box([M.accent, M.clay, M.gold][i], -.24 + i * .23, -.22, .11, .16, .28 + i % 2 * .035, .024);
          box(M.paper, -.24 + i * .23, -.20, .128, .10, .065, .008);
        }
      }
    }
  });
}

function doors(M, f) {
  const x = f.row.entrance.x, z = f.front;
  // The catalog z is an approach marker 15 cm beyond the canopy footprint.
  // Keep the real double door on the measured front wall, under the canopy.
  if (f.row.entrance.nx !== 0 || f.row.entrance.nz !== 1 || Math.abs(x - f.cx) > 1e-6 ||
      Math.abs(f.row.entrance.z - f.edge - .15) > 1e-6) throw Error('Unexpected entrance approach');
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .5225, 1.065, z + .08, .065, 1.77, .08);
    box(M.door, x + s * .242, 1.005, z + .145, .466, 1.65, .06);
    box(M.glass, x + s * .242, 1.37, z + .183, .29, .57, .016);
    box(M.gold, x + s * .065, .99, z + .218, .024, .22, .024);
    for (const y of [.895, 1.085]) box(M.gold, x + s * .065, y, z + .197, .024, .022, .055);
  }
  box(M.trim, x, 1.9175, z + .08, 1.11, .065, .08);
  box(M.trim, x, 1.065, z + .196, .035, 1.77, .022);
  box(M.glass, x, 2.105, z + .077, .98, .08, .036);
  for (const s of [-1, 1]) box(M.trim, x, 2.105 + s * .0725, z + .03, 1.11, .065, .075);
  box(M.stone, x, .04, z + .18, 1.11, .08, .40);
  box(M.trim, x, .12, z + .14, 1.01, .08, .32);
  box(M.metal, x, .165, z + .14, .79, .01, .22);
  // Six compact tactile tiles lead from the approach edge to the original step.
  const pathBack = z + .49, pathFront = f.edge - .04, tileD = (pathFront - pathBack) / 6;
  for (let i = 0; i < 6; i++) {
    const pz = pathBack + (i + .5) * tileD;
    box(M.gold, x, .006, pz, .29, .012, tileD - .018);
    for (const dx of [-.075, 0, .075]) box(M.light, x + dx, .015, pz, .022, .006, tileD - .07);
  }
  lamp(M, x + .69, 1.84, z);
  box(M.accent, x - .71, 1.84, z + .029, .30, .18, .058);
  label(M.labels, f.B ? 1 : 0, 1, x - .71, 1.84, z + .065, .26, .13);
  label(M.labels, 0, 6, x - .23, .70, z + .179, .28, .075);
  local(f.cx - .29 * f.bw, 0, f.back, 180, () => {
    box(M.door, 0, 1.02, .065, .72, 1.68, .06);
    for (const s of [-1, 1]) box(M.trim, s * .395, 1.07, .035, .07, 1.78, .09);
    box(M.trim, 0, 1.925, .035, .86, .07, .09);
    for (let i = 0; i < 3; i++) box(M.steel, 0, 1.60 + i * .055, .107, .43, .018, .016);
    box(M.gold, .23, 1.0, .13, .025, .20, .026);
    box(M.stone, 0, .045, .12, .96, .09, .24);
    box(M.trim, 0, .135, .095, .86, .09, .19);
    label(M.labels, 1, 2, 0, 2.16, .008, .73, .14);
  });
  lamp(M, f.cx - .29 * f.bw + .62, 1.83, f.back, 180);
}

function canopies(M, f) {
  const w = f.bw + 1, z = f.front + 1.05;
  box(M.canopy, f.cx, 2.445, z, w, .13, 2);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (w / 2 - .10);
    box(M.post, x, 1.19, f.edge - .10, .10, 2.38, .10);
    box(M.gold, x, .045, f.edge - .10, .105, .09, .105);
    box(M.post, x, 2.345, f.edge - .18, .10, .07, .26);
  }
  if (f.B) {
    // The original return is on -x. Split the overlap to avoid coplanar slabs.
    const back = f.cz - (f.bd + 1) / 2, front = f.front + .05;
    box(M.canopy, f.left - .10, 2.445, (back + front) / 2, 1.10, .13, front - back);
    box(M.canopy, f.left - .575, 2.445, f.front + .275, .15, .13, .45);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
    local(f.left - .60, 2.20, f.cz - .80, -90, () => {
      box(M.metal, 0, .15, 0, .025, .10, .025);
      box(M.accent, 0, 0, 0, .90, .21, .055);
      label(M.labels, 1, 5, 0, 0, .034, .82, .145);
    });
  }
  const index = f.B ? 2 : 1;
  box(M.accent, f.cx, 2.425, f.front + .12, 1.8, .75, .09);
  nameSign(M.sign, index, f.cx, 2.425, f.front + .172, 1.70, .64);
  // A small readable fascia repeats the original standing sign's Korean name.
  box(M.accent, f.cx, 2.20, f.edge - .10, 3.62, .29, .07);
  nameSign(M.sign, index, f.cx, 2.20, f.edge - .058, 3.52, .225);
  for (const dx of [-1.45, 1.45]) box(M.metal, f.cx + dx, 2.365, f.edge - .10, .025, .06, .025);
  for (const dx of [-f.bw * .25, f.bw * .25]) {
    box(M.metal, f.cx + dx, 2.36, f.front + 1.24, .36, .04, .12);
    box(M.light, f.cx + dx, 2.333, f.front + 1.24, .29, .014, .08);
  }
  for (const s of [-1, 1]) {
    const x = f.cx + s * f.bw * .32;
    box(M.metal, x, 2.31, f.edge - .12, .025, .14, .025);
    box(M.accent, x, 2.15, f.edge - .12, .82, .19, .055);
    label(M.labels, Number(s > 0), 5, x, 2.15, f.edge - .086, .76, .135);
  }
}

function passengerDetails(M, f) {
  for (const s of [-1, 1]) bench(M, f.cx + s * f.bw * .27, f.edge - .65, f.B ? 1.32 : 1.22);
  plant(M, f.left + .22, f.edge - .42, .78);
  plant(M, f.right - .20, f.edge - .42, f.B ? .90 : .70);
  const kx = f.left + .46, kz = f.front + .53;
  box(M.metal, kx, .025, kz, .45, .05, .35);
  roundedBox(M.accent, kx, .61, kz, .40, 1.12, .30, .025, soft);
  box(M.metal, kx, .84, kz + .157, .32, .31, .014);
  atlas(M.travel, [8, 177, 240, 71], kx, .84, kz + .171, .28, .22);
  box(M.metal, kx, .56, kz + .158, .25, .03, .016);
  box(M.gold, kx, .52, kz + .19, .27, .025, .08);
  label(M.labels, 0, 4, kx, 1.075, kz + .157, .34, .08);
  const ix = f.cx - f.bw * .277;
  box(M.accent, ix, 1.69, f.front + .035, .46, .75, .07);
  decal(M.info, ix, 1.69, f.front + .078, .40, .65, '+z');
  local(f.right, 1.62, f.cz + .48, 90, () => {
    box(M.accent, 0, 0, .035, 1.10, .80, .07);
    atlas(M.travel, [0, 0, 256, 170], 0, 0, .078, 1.01, .70);
  });
  if (f.B) {
    const x = f.right - .70, z = f.front + .60;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(M.metal, x + sx * .20, .09,
      z + sz * .15, .075, .045, { axis: 'x', seg: 8, res: 8 });
    box(M.steel, x, .18, z, .51, .04, .43);
    for (const s of [-1, 1]) box(M.steel, x + s * .21, .52, z - .20, .03, .68, .03);
    box(M.metal, x, .87, z - .20, .45, .04, .04);
    roundedBox(M.clay, x - .06, .39, z + .03, .29, .38, .28, .025, soft);
    box(M.gold, x - .06, .39, z + .177, .018, .34, .014);
    box(M.metal, x - .06, .60, z + .03, .15, .04, .04);
  }
}

function utilities(M, f) {
  const x = f.cx + .29 * f.bw, y = f.B ? 2.19 : 1.98, z = f.back - .12;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .26, y - .26, z, .04, .04, .27);
    box(M.metal, x + s * .26, y - .18, f.back - .025, .04, .20, .05);
  }
  roundedBox(M.trim, x, y, z, .78, .48, .22, .025, soft);
  cylinder(M.metal, x - .15, y, z - .12, .16, .02, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, z - .136, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .048, z - .14, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.steel, x + .23, y - .14 + i * .07, z - .118, .16, .018, .012);
  box(M.pipe, x + .44, y - .35, f.back - .025, .045, .57, .05);
  const gy = f.top - (f.B ? .05 : 0), gz = f.cz - f.rd / 2;
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (gy + .12) / 2, f.back - .065, .032, gy - .12, { seg: 8, res: 8 });
    box(M.pipe, px, gy - .035, (gz + f.back - .065) / 2, .064, .07, f.back - .065 - gz);
    for (const py of [.40, 1.45, gy - .18]) box(M.steel, px, py, f.back - .034, .085, .03, .068);
    box(M.pipe, px, .12, f.back - .095, .064, .07, .12);
  }
  waste(M, f.right - .73, f.back - .12, true);
  const ex = f.left + .38;
  box(M.metal, ex, 1.36, f.back - .014, .42, .58, .028);
  box(M.steel, ex, 1.36, f.back - .054, .37, .52, .067);
  box(M.gold, ex + .12, 1.35, f.back - .094, .017, .07, .014);
  box(M.pipe, ex, .72, f.back - .032, .032, .76, .034);
}

function assertBounds(row) {
  const parts = allParts().filter(p => !p.decal), min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const want = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - want[k]) > 1e-6) throw Error(`Bounds ${k}: ${max[k] - min[k]} != ${want[k]}`);
  if (Math.abs(min[1]) > 1e-8 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error('Building not grounded and centered');
}

export async function makeShelter(row) {
  const { materials, M } = materialsFor('shelter');
  shelter(M, row); assertBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeTerminal(row) {
  const f = form(row), { materials, M } = materialsFor(f.B ? 'B' : 'A');
  shell(M, f); terminalRoof(M, f);
  for (let i = 0; i < f.wx.length; i++) window(M, f.wx[i], 1.47, f.front, f.ww, 1.48, 0, i + Number(f.B));
  window(M, f.cx, 1.71, f.back, 1.15, 1.06, 180);
  doors(M, f); canopies(M, f); passengerDetails(M, f); utilities(M, f);
  assertBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
