import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld296-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Measured T06 plans. The canopy supplies the front extent; the roof/parapet
// supplies the rear and side extents. Do not scale the details or the entrance.
export function form(row) {
  const B = row.h > 4, bw = row.w - .5, bd = row.d - 1.25, cz = -.375;
  return { B, bw, bd, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2,
    top: B ? 4.48 : 2.98, floors: B ? 3 : 2,
    pitch: B ? 4.3 / 3 : 1.4, wx: [-.28 * bw, .28 * bw],
    sideZ: [cz - .27 * bd, cz + .27 * bd] };
}

function face(material, vertices, uv = 1.6) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0] / uv, (p[2] + p[1]) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 256);
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      normals.push(...nn.map(v => v / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, h) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, z = f.cz, e = f.top;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd], bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, h, z], rr = [hw / 2, h, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, 0, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, 0, h - .015, z, hw, .03, .065);
  // A small vent penetrates the back slope without changing the ridge height.
  const vz = z - .72, vy = e + (h - e) * (1 - .72 / hd);
  cylinder(M.pipe, f.bw * .13, vy + .065, vz, .065, .2, { seg: 8, res: 8 });
  cylinder(M.slate, f.bw * .13, vy + .175, vz, .105, .035, { seg: 8, res: 8 });
}

function flatRoof(M, f) {
  const w = f.bw + .4, d = f.bd + .4;
  box(M.slate, 0, 4.545, f.cz, w, .13, d);
  // Original 10 cm parapet, with the original height and exact overall bounds.
  for (const s of [-1, 1]) {
    box(M.wall, s * w / 2, 4.62, f.cz, .1, .28, d);
    box(M.wall, 0, 4.62, f.cz + s * d / 2, w, .28, .1);
  }
  // The original full-size low rectangular rooftop unit, not a new chimney.
  const x = f.bw * .3, z = f.cz - .2 * f.bd;
  for (const s of [-1, 1]) box(M.metal, x + s * .3, 4.655, z, .07, .09, .43);
  box(M.trim, x, 4.95, z, .9, .5, .585);
  for (let i = 0; i < 4; i++) box(M.slate, x, 4.8 + i * (.32 / 3), z + .306, .72, .04, .03);
  box(M.metal, x, 4.95, z - .3005, .64, .25, .016);
  for (let i = 0; i < 3; i++) box(M.steel, x, 4.87 + i * .08, z - .315, .53, .018, .014);
  cylinder(M.pipe, -.7, 4.75, f.cz - .4, .075, .28, { seg: 8, res: 8 });
  cylinder(M.slate, -.7, 4.9, f.cz - .4, .12, .03, { seg: 8, res: 8 });
}

function pane(M, x, y, z, w, h, angle, detail = 0) {
  local(x, y, z, angle, () => {
    // Original flat opaque jade pane; no noisy reflection texture or coplanar faces.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    // Shallow interior silhouettes remain behind the proud sash and sill.
    if (detail === 1) {
      box(M.wood, 0, -h * .27, .105, w - .19, .025, .02);
      box(M.dark, -.1, -h * .1, .101, w * .37, h * .25, .012);
      box(M.sky, -.1, -h * .085, .111, w * .29, h * .16, .008);
    } else if (detail === 2) {
      box(M.wood, 0, -h * .27, .105, w - .19, .028, .02);
      for (let i = 0; i < 3; i++) box([M.clay, M.sky, M.butter][i], (i - 1) * .12, -h * .14, .104, .07, h * .24, .018);
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .105), 0, .101, .055, h - .17, .012);
      box(M.pot, w * .19, -h * .29, .104, .1, .1, .018);
      foliage(M.leaf, w * .19, -h * .13, .104, .075, .085, .009);
    }
    box(M.trim, 0, 0, .103, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .103, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  const w = f.bw * .6, z = f.front + .5;
  box(M.canopy, 0, 2.165, z, w, .13, 1);
  for (const s of [-1, 1]) {
    // Wall-mounted brackets and lights touch the canopy underside.
    box(M.metal, s * w * .36, 1.99, f.front + .035, .045, .25, .07);
    const p = box(M.metal, s * w * .36, 2.025, f.front + .2, .045, .035, .45);
    transform(p, { rotX: -22, about: [s * w * .36, 2.025, f.front + .2] });
    box(M.lamp, s * w * .28, 2.09, z, .23, .02, .17);
  }
  // Restrained stripes on the top lip, offset from the solid slab by 4 mm.
  for (let i = -4; i <= 4; i += 2) decal(M.trim, i * w / 10, 2.234, f.front + .94, w / 19, .08, 'up');
  for (const s of [-1, 1]) box(M.metal, s * .64, 2.43, f.front + .028, .055, .16, .056);
  box(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09);
  label(M.sign, [0, (kind * 2 + Number(f.B)) * 64, 256, 64], 0, 2.42, f.front + .151, 1.7, .30);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.front - .14) > 1e-6) throw Error('Unexpected T06 entrance');
  // Returned jambs connect the wall to the exact catalog entrance plane.
  for (const s of [-1, 1]) box(M.trim, x + s * .4, .94, (z + f.front) / 2, .08, 1.52, z - f.front);
  box(M.trim, x, 1.66, (z + f.front) / 2, .72, .08, z - f.front);
  box(M.door, x, .9, z - .03, .72, 1.44, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .009, .018, 1.2, .012);
  box(M.brass, x + .245, .9, z + .035, .025, .18, .032);
  for (const yy of [.83, .97]) box(M.brass, x + .245, yy, z + .018, .025, .02, .04);
  box(M.stone, x, .04, z + .04, .9, .08, .28);
  box(M.trim, x, .11, z + .16, .9, .06, .28);
  label(M.labels, [128, 0, 128, 56], x, 1.28, z + .007, .47, .20);
  box(M.metal, x + .59, 1.7, f.front + .055, .15, .22, .11);
  box(M.lamp, x + .59, 1.7, f.front + .117, .1, .14, .014);
  box(M.metal, x + .59, 1.825, f.front + .075, .19, .03, .15);
  const rect = [Number(f.B) * 64, kind * 28, 64, 28];
  box(M.door, x - .59, 1.72, f.front + .023, .32, .16, .046);
  label(M.labels, rect, x - .59, 1.72, f.front + .051, .29, .13);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .12 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, .24 * scale, z, .135 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .261 * scale, z, .108 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .35 * scale, z, .022, .19 * scale, .022);
  for (let i = 0; i < 3; i++) foliage(i % 2 ? M.leafLight : M.leaf, x + (i - 1) * .06 * scale, (.4 + (i % 2) * .07) * scale, z,
    .12 * scale, .13 * scale, .1 * scale);
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .35, .19, z, .05, .38, .28);
    box(M.metal, x + s * .35, .55, z - .12, .04, .36, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .4, z - .1 + i * .09, .97, .04, .075);
  for (const y of [.56, .68]) box(M.wood, x, y, z - .12, .97, .075, .035);
}

function utilities(M, f) {
  const y = f.B ? 3.15 : 2.2;
  for (const s of [-1, 1]) {
    box(M.metal, s * .27, y - .245, f.back - .09, .035, .04, .18);
    box(M.metal, s * .27, y - .16, f.back - .025, .035, .2, .05);
  }
  roundedBox(M.trim, 0, y, f.back - .1, .79, .45, .18, .025, soft);
  cylinder(M.dark, -.15, y, f.back - .201, .15, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, -.15, y, f.back - .216, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, -.15, y + i * .05, f.back - .224, .25, .012, .012);
  for (let i = 0; i < 4; i++) box(M.pipe, .22, y - .11 + i * .07, f.back - .199, .16, .016, .014);
  box(M.pipe, .47, (y + .5) / 2, f.back - .025, .04, y - .5, .055);
  box(M.pipe, .385, y - .18, f.back - .025, .21, .04, .055);
  roundedBox(M.steel, .47, .7, f.back - .055, .24, .31, .11, .015, soft);
  box(M.dark, .47, .74, f.back - .118, .15, .08, .016);
  box(M.mint, .47, .74, f.back - .131, .1, .035, .01);
  // Gutters connect to both downpipes; brackets touch the wall.
  box(M.slate, 0, f.top - .04, f.back - .185, f.bw + .3, .07, .07);
  for (const x of [f.left + .11, f.right - .11]) {
    cylinder(M.pipe, x, (f.top + .1) / 2, f.back - .075, .028, f.top - .1, { seg: 8, res: 8 });
    box(M.pipe, x, f.top - .04, f.back - .13, .056, .056, .17);
    for (let yy = .4; yy < f.top; yy += 1.4) box(M.metal, x, yy, f.back - .035, .08, .03, .08);
    box(M.pipe, x, .11, f.back - .105, .056, .06, .13);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .4 - i * .36, z = f.front + .3;
    roundedBox(i ? M.leafLight : M.door, x, .2, z, .28, .4, .24, .02, soft);
    box(M.metal, x, .42, z, .3, .04, .26);
    label(M.labels, [i * 128, 180, 128, 30], x, .27, z + .126, .22, .075);
  }
}

function roleDetails(M, f, kind) {
  // Customer notice cabinet, fixed beside the entrance under the original canopy.
  const x = f.wx[0], z = f.front;
  box(M.door, x, .45, z + .047, .59, .45, .094);
  label(M.labels, [kind * 128, 60, 128, 116], x, .45, z + .101, .54, .4);
  const rx = f.left + .38, rz = f.front + .42;
  // Compact parking-ticket / transit-card terminal within the footprint.
  box(M.stone, rx, .055, rz, .33, .11, .27);
  roundedBox(M.door, rx, .575, rz, .25, .93, .21, .025, soft);
  box(M.dark, rx, .78, rz + .113, .17, .18, .016);
  box(M.sky, rx, .79, rz + .127, .125, .1, .012);
  box(M.brass, rx, .6, rz + .118, .13, .02, .018);
  label(M.labels, [kind * 128, 212, 128, 32], rx, .42, rz + .114, .19, .06);
  if (kind) {
    // A stop-map board uses the existing blank central rear wall, above the AC.
    box(M.door, 0, f.B ? 4.02 : 2.67, f.back - .027, .67, .39, .054);
    label(M.labels, [128, 60, 128, 116], 0, f.B ? 4.02 : 2.67, f.back - .06, .6, .33, '-z');
  }
  if (f.B) {
    box(M.metal, .79, 2.86, f.front + .028, .09, .13, .056);
    box(M.metal, .79, 2.86, f.front + .11, .035, .035, .18);
    roundedBox(M.trim, .79, 2.86, f.front + .22, .19, .11, .2, .015, soft);
    cylinder(M.dark, .79, 2.86, f.front + .326, .035, .012, { axis: 'z', seg: 8, res: 8 });
  }
}

function exactBounds(row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of allParts()) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  for (const [k, target] of [row.w, row.h, row.d].entries()) {
    const low = k === 1 ? 0 : -target / 2;
    if (Math.abs(min[k] - low) > 1e-6 || Math.abs(max[k] - low - target) > 1e-6) throw Error(`T06 bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${low} .. ${low + target}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`T06 point budget: ${points}`);
}

export default async function make(row) {
  const kind = row.short.includes('-05-') ? 1 : 0, f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .7, 1] : [.94731, .87137, .70838, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('roof', [.12214, .17789, .20156, 1], { texture: 2 });
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', f.B ? [.1, .205, .28, 1] : [.13843, .26225, .22697, 1]);
  add('canopy', [.28315, .36625, .18116, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('brick', [1, 1, 1, 1], { texture: 4 });
  add('metal', rgba(P.charcoal, .43)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .5));
  add('curtain', rgba(f.B ? P.sky : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .58)); add('dark', rgba(P.charcoal, .32));
  for (const c of ['mint', 'sky', 'clay', 'butter']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // Second comparison: sample large walls locally instead of spreading the
  // occlusion of their roof/foundation corners over each entire facade.
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .6 });
  box(M.brick, 0, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.5 });
  if (f.B) flatRoof(M, f); else hipRoof(M, f, row.h);
  for (let floor = 0; floor < f.floors; floor++) {
    const h = .5 * f.pitch + .13, y = .73 + .25 * f.pitch + floor * f.pitch;
    for (let i = 0; i < 2; i++) pane(M, f.wx[i], y, f.front, .77, h, 0, floor === 0 ? i + 1 : 0);
    const sw = Math.min(.6, .2 * f.bd) + .13;
    for (const z of f.sideZ) for (const side of [-1, 1]) pane(M, side * f.bw / 2, 1.145 + floor * f.pitch, z, sw, .83, side * 90, floor % 2 ? 2 : 0);
  }
  for (const x of [-f.bw / 4, f.bw / 4]) pane(M, x, 1.22, f.back, .73, .78, 180, 0);
  canopy(M, f, kind); entrance(M, f, row, kind); utilities(M, f); roleDetails(M, f, kind);
  bench(M, f.wx[1], f.front + .46);
  plant(M, -.7, f.front + .42, f.B ? .95 : .8);
  plant(M, f.right - .29, f.front + .7, .9);
  exactBounds(row);
  // First comparison: the default .55 bake darkened the original cream walls.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
