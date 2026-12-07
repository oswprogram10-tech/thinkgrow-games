import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld374-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = c => [...c.map(v => v / 255), 1];

// Measured source plans: the roof is centred 95 mm behind the catalog centre;
// the last 240 mm in front of the entrance belongs to the original two steps.
function form(row) {
  const B = row.h > 4, bw = row.w - .5, bd = row.d - .69, cz = -.095;
  const f = { B, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 3.78 : 2.98 };
  const e = row.entrance;
  if (!e || e.nx !== 0 || e.nz !== 1 || Math.abs(e.x) > 1e-6 || Math.abs(e.z - f.front - .2) > 1e-6) {
    throw Error('Unexpected T04 entrance: preserve the catalog doorway');
  }
  return f;
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((p, k) => p - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(p => p / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function roof(M, f, row) {
  if (!f.B) {
    // Original smooth four-slope hip, including its long left-right ridge.
    const hw = (row.w - .1) / 2, hd = (row.d - .29) / 2, z = f.cz;
    const fl = [-hw, f.top, z + hd], fr = [hw, f.top, z + hd];
    const bl = [-hw, f.top, z - hd], br = [hw, f.top, z - hd];
    const rl = [-hw / 2, row.h, z], rr = [hw / 2, row.h, z];
    face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.roof, 0, f.top, z + s * hd, hw * 2, .12, .1);
      box(M.roof, s * hw, f.top, z, .1, .12, hd * 2);
    }
    // A short seated vent, entirely below the source ridge height.
    const vx = .24 * f.bw, vz = f.cz - .55;
    const vy = f.top + (row.h - f.top) * (1 - .55 / hd);
    cylinder(M.metal, vx, vy + .065, vz, .065, .16, { seg: 8, res: 8 });
    cylinder(M.roof, vx, vy + .155, vz, .1, .035, { seg: 8, res: 8 });
  } else {
    box(M.roof, 0, 3.845, f.cz, row.w - .1, .13, row.d - .29);
    // Disjoint 100 mm parapet corners; original height and 280 mm fascia depth.
    for (const s of [-1, 1]) {
      box(M.cream, s * (row.w / 2 - .05), 3.92, f.cz, .1, .28, row.d - .19);
      box(M.cream, 0, 3.92, f.cz + s * (row.d / 2 - .145), row.w - .2, .28, .1);
    }
    // B's tall masonry side blade is an original landmark, not a rooftop room.
    box(M.cream, f.left + .15, 2.3, f.cz, .2, 4.2, f.bd);
    // A low exhaust box sits on, rather than sinks into, the dark flat roof.
    box(M.metal, f.bw * .22, 3.94, f.cz - .35, .57, .06, .41);
    box(M.cream, f.bw * .22, 4.035, f.cz - .35, .55, .13, .39);
    for (let i = 0; i < 4; i++) box(M.roof, f.bw * .22, 4.005 + i * .027, f.cz - .145, .43, .011, .016);
  }
}

function doorway(M, f, row, kind) {
  const { x, z } = row.entrance;
  // The outer face of the saturated door leaf is exactly on the entrance plane.
  box(M.door, x, 1.03, z - .035, .95, 1.7, .07);
  for (const s of [-1, 1]) {
    box(M.cream, x + s * .515, 1.09, f.front + .1, .08, 1.82, .2);
  }
  box(M.cream, x, 1.96, f.front + .1, .95, .08, .2);
  box(M.trim, x, .21, z + .008, .95, .055, .035);
  box(M.brass, x, 1.03, z + .009, .022, 1.53, .018);
  for (const xx of [-.294, .294]) box(M.brass, x + xx, 1.03, z + .008, .018, 1.5, .016);
  for (const xx of [-.13, .13]) {
    box(M.brass, x + xx, 1.02, z + .048, .025, .25, .025);
    for (const yy of [.92, 1.12]) box(M.brass, x + xx, yy, z + .024, .025, .022, .048);
  }
  label(M.labels, [Number(f.B) * 128, 56, 128, 28], x, 1.67, z + .013, .58, .13);
  // Two separate original stone steps: no added paving plate.
  box(M.stone, x, .04, z + .1, .9, .08, .28);
  box(M.stone, x, .1, z + .02, .9, .08, .28);
  box(M.cream, x, .16, z - .015, .88, .04, .19);
  for (let i = -2; i <= 2; i++) box(M.safety, x + i * .1, .184, z + .018, .063, .008, .1);
  // A modest solid rain hood, supported back to the door jambs.
  box(M.roof, x, 2.015, f.front + .17, 1.19, .07, .34);
  for (const s of [-1, 1]) box(M.metal, x + s * .5, 1.955, f.front + .1, .035, .08, .19);
  const ly = 1.85, lx = x + .7;
  box(M.metal, lx, ly, f.front + .035, .13, .2, .07);
  box(M.light, lx, ly, f.front + .079, .085, .135, .018);
  box(M.roof, lx, ly + .115, f.front + .065, .17, .035, .13);
  box(M.door, x - .7, 1.88, f.front + .025, .26, .15, .05);
  label(M.labels, [Number(f.B) * 128, kind * 28, 128, 28], x - .7, 1.88, f.front + .056, .235, .12);
  box(M.metal, x - .7, 1.6, f.front + .021, .1, .19, .042);
  box(M.light, x - .7, 1.645, f.front + .047, .06, .05, .01);
  cylinder(M.brass, x - .7, 1.55, f.front + .051, .018, .014, { axis: 'z', seg: 8, res: 8 });
}

function stationSign(M, f, kind) {
  // Original 1.30 x .75 board directly above the doorway.
  for (const s of [-1, 1]) box(M.metal, s * .49, 2.375, f.front + .04, .04, .56, .08);
  roundedBox(M.door, 0, 2.375, f.front + .1, 1.3, .75, .09, .012, soft);
  label(M.signs, [0, (kind * 2 + Number(f.B)) * 64, 256, 64], 0, 2.375, f.front + .151, 1.23, .67);
  // The physical frame is slightly in front of the printed pane.
  for (const s of [-1, 1]) {
    box(M.brass, s * .636, 2.375, f.front + .15, .018, .75, .014);
    box(M.brass, 0, 2.375 + s * .365, f.front + .15, 1.254, .02, .014);
  }
  // A separate compact exit/transfer plaque helps identify the two building roles.
  // Its artwork is authored at the physical aspect ratio, as is the main board.
  const px = f.left * .73, py = 2.38, card = kind * 2 + Number(f.B);
  roundedBox(M.door, px, py, f.front + .025, .43, .32, .05, .01, soft);
  const p = decal(M.wayfinding, px, py, f.front + .055, .39, .28, '+z');
  const u = card % 2 * .5, v = Math.floor(card / 2) * .5;
  p.uvs = [u, v + .5, u + .5, v + .5, u + .5, v, u, v];
}

function window(M, x, y, z, w, h, angle, kind, scene) {
  local(x, y, z, angle, () => {
    // Clean flat jade glass; all room silhouettes and frame layers are separated.
    box(M.glass, 0, 0, .04, w - .12, h - .12, .036);
    for (const s of [-1, 1]) {
      box(M.cream, s * (w / 2 - .03), 0, .035, .06, h, .07);
      box(M.cream, 0, s * (h / 2 - .03), .035, w - .12, .06, .07);
      box(M.curtain, s * (w / 2 - .09), 0, .063, .045, h - .14, .008);
    }
    // Shallow room shapes behind the visual glazing, keeping most glass clear.
    box(M.wood, 0, -h / 2 + .15, .069, w - .15, .035, .008);
    if (scene === 0) {
      box(M.metal, -.13, -h / 2 + .28, .071, .24, .18, .009);
      box(M.screen, -.13, -h / 2 + .28, .08, .195, .135, .008);
      box(M.metal, -.13, -h / 2 + .175, .073, .035, .06, .012);
      box(M.pot, .2, -h / 2 + .22, .073, .09, .11, .01);
      leaf(M.leaf, .2, -h / 2 + .34, .079, .08, .1, .01);
    } else {
      for (let i = 0; i < 3; i++) box([M.accent, M.cream, M.safety][i], (i - 1) * .16, -h / 2 + .27,
        .073, .11, .19 + i * .025, .009);
      if (kind) box(M.screen, 0, h / 2 - .18, .074, w * .55, .055, .01);
    }
    box(M.trim, 0, 0, .102, .03, h - .12, .025);
    box(M.cream, 0, -h / 2 - .02, .075, w + .08, .07, .15);
    box(M.trim, 0, h / 2 + .015, .063, w + .08, .035, .126);
  });
}

function leaf(material, x, y, z, rx, ry, rz) {
  // A small, softly faceted ellipsoid: 23 points rather than a dense sphere.
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let s = 0; s <= seg; s++) {
      const b = s / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const scaled = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...scaled);
      normals.push(...scaled.map(v => v / len)); uvs.push(s / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let s = 0; s < seg; s++) {
    indices.push(0, s + 1, s + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + s;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + s;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function planter(M, x, z, B) {
  cylinder(M.pot, x, .13, z, .12, .26, { seg: 8, res: 8 });
  cylinder(M.pot, x, .255, z, .137, .04, { seg: 8, res: 8 });
  cylinder(M.soil, x, .279, z, .109, .008, { seg: 8, res: 8 });
  box(M.wood, x, .4, z, .018, .26, .018);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .04, .44 + i * .065,
      z + Math.sin(a) * .035, .11, .13, .1);
  }
  if (B) for (const s of [-1, 1]) leaf(M.accent, x + s * .065, .61, z + .018, .035, .03, .035);
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .2, .2, z, .04, .4, .19);
    box(M.metal, x + s * .2, .49, z - .085, .03, .34, .03);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .415, z - .07 + i * .07, .6, .04, .055);
  for (const y of [.51, .62]) box(M.wood, x, y, z - .085, .6, .07, .03);
}

function notice(M, f, kind) {
  const x = f.right, z = f.cz + .36;
  local(x, 0, z, 90, () => {
    roundedBox(M.door, 0, 1.33, .039, .66, .88, .078, .012, soft);
    label(M.labels, [kind * 128, 112, 128, 88], 0, 1.33, .084, .6, .8);
    box(M.cream, 0, 1.81, .075, .74, .045, .15);
    for (const s of [-1, 1]) box(M.metal, s * .25, 1.22, .012, .035, .53, .024);
  });
}

function utilities(M, f, kind) {
  // Closed rear wall receives a real framed staff door, rather than a flat decal.
  local(-f.bw * .18, 0, f.back, 180, () => {
    box(M.door, 0, .9, .045, .59, 1.44, .09);
    for (const s of [-1, 1]) box(M.cream, s * .33, .94, .04, .07, 1.52, .08);
    box(M.cream, 0, 1.66, .04, .59, .08, .08);
    box(M.brass, .2, .94, .12, .027, .16, .025);
    box(M.stone, 0, .045, .13, .77, .09, .24);
    box(M.cream, 0, .14, .095, .65, .1, .16);
    box(M.trim, 0, 1.42, .099, .42, .06, .016);
    for (let i = 0; i < 4; i++) box(M.metal, 0, .43 + i * .07, .099, .38, .022, .016);
    label(M.labels, [0, 230, 256, 26], 0, 1.82, .013, .65, .105);
  });
  const ax = f.bw * .26, ay = f.B ? 2.8 : 2.16;
  for (const s of [-1, 1]) {
    box(M.metal, ax + s * .22, ay - .24, f.back - .09, .035, .04, .18);
    box(M.metal, ax + s * .22, ay - .13, f.back - .025, .035, .22, .05);
  }
  roundedBox(M.cream, ax, ay, f.back - .1, .66, .4, .18, .018, soft);
  cylinder(M.dark, ax - .11, ay, f.back - .198, .13, .016, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.metal, ax - .11, ay, f.back - .212, .037, .01, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.metal, ax - .11, ay + i * .04, f.back - .213, .22, .012, .008);
  for (let i = 0; i < 4; i++) box(M.trim, ax + .2, ay - .105 + i * .068, f.back - .196, .14, .018, .012);
  box(M.trim, ax + .36, ay - .25, f.back - .035, .035, .52, .06);
  for (const px of [f.left + .12, f.right - .12]) {
    const top = f.top - .04;
    cylinder(M.trim, px, (top + .12) / 2, f.back - .062, .028, top - .12, { seg: 8, res: 8 });
    box(M.trim, px, top, f.back - .125, .056, .056, .18);
    for (const y of [.35, 1.6, top - .15]) box(M.metal, px, y, f.back - .03, .076, .03, .06);
    box(M.trim, px, .12, f.back - .1, .056, .055, .13);
  }
  box(M.roof, 0, f.top - .035, f.back - .19, f.bw + .32, .055, .07);
  // Paired compact bins stay inside the source rear overhang.
  for (let i = 0; i < 2; i++) {
    const x = f.right - .27 - i * .29, z = f.back - .11;
    box(i ? M.leaf : M.door, x, .19, z, .23, .38, .18);
    box(M.metal, x, .395, z, .25, .03, .2);
    label(M.labels, [i * 128, 202, 128, 26], x, .25, z - .098, .19, .06, '-z');
  }
  if (kind) box(M.stone, -.34 * f.bw, .16, f.back + .12, .16, .32, .2);
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(p => p.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`T04 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
}

async function makeEntrance(row, kind) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `T04 ${name}`, color, ...extra }) - 1;
  add('wall', f.B ? [.30, .64, .56, 1] : [.3467, .624, .5583, 1]);
  add('cream', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('door', f.B ? [.095, .235, .285, 1] : [.1384, .2623, .227, 1]);
  add('brass', [.6584, .4397, .147, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('trim', rgba(P.teal)); add('curtain', rgba(P.cream));
  add('metal', [.26, .32, .33, 1]); add('dark', [.08, .135, .14, 1]);
  add('light', rgba(P.butter)); add('screen', [.11, .235, .25, 1]);
  add('accent', rgba(kind ? P.clay : f.B ? P.butter : P.sage));
  add('safety', [.85, .62, .14, 1]); add('pot', rgba(P.clay));
  add('soil', [.19, .12, .065, 1]); add('leaf', [.18, .37, .16, 1]);
  add('leafLight', [.35, .52, .2, 1]);
  add('signs', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('wayfinding', [1, 1, 1, 1], { texture: 3 });
  const textures = await bundleTextures();
  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // The source is closed on all four sides. Retain its complete solid wall mass.
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  roof(M, f, row);
  doorway(M, f, row, kind);
  stationSign(M, f, kind);
  notice(M, f, kind);
  window(M, f.right, 2.27, f.cz - .57, .79, .7, 90, kind, 0);
  window(M, f.left, 1.65, f.cz + .28, .85, .78, -90, kind, 1);
  if (f.B) {
    window(M, f.right, 3.18, f.cz + .27, .96, .46, 90, kind, 1);
    // Slim route-colour band, below the original cream roof fascia.
    box(M.accent, 0, 3.56, f.front + .012, f.bw - .42, .065, .024);
  }
  planter(M, -f.bw * .34, f.front + .26, f.B);
  bench(M, f.bw * .34, f.front + .22);
  utilities(M, f, kind);
  exactBounds(row);
  // The first comparison showed darkening from the close roof/frame overlaps.
  // Keep the original colours and reduce only the baked shade, as requested.
  return { materials, textures, bake: { strength: .15 } };
}

export const subway = row => makeEntrance(row, 0);
export const transfer = row => makeEntrance(row, 1);
