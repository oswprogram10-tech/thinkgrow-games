import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, SIGNS, NUMBERS, RESIDENTS, RECYCLE, POST, SERVICE } from './_bundle-bld467-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 10 };

// Measured from the source vertices, rather than inferred from the catalogue names.
// In particular 002 is three aligned gabled sections, NOT three new sawtooth ridges.
function form(row, kind) {
  const bw = kind === 0 ? row.w - .3 : kind === 1 ? row.w - .36 : row.w - .4;
  const bd = row.d - (kind === 2 ? .92 : .915), cz = kind === 2 ? -.26 : -.2625;
  return { kind, bw, bd, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: kind === 0 ? 5.11 : 3.46,
    floors: kind === 0 ? 3 : 2, storey: 1.65 };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function leaf(M, x, y, z, w, h, d) {
  const bottom = [x, y - h / 2, z], top = [x, y + h / 2, z];
  const ring = [[x - w / 2, y, z], [x, y, z + d / 2], [x + w / 2, y, z], [x, y, z - d / 2]];
  for (let i = 0; i < 4; i++) {
    face(M, [bottom, ring[i], ring[(i + 1) % 4]]);
    face(M, [top, ring[(i + 1) % 4], ring[i]]);
  }
}

function gables(M, f, H) {
  const depth = f.bd + .3, rise = f.kind === 0 ? .8 : .9, e = f.top;
  const roofW = f.kind === 0 ? f.bw + .3 : f.bw + .2;
  const cuts = f.kind === 0 ? [-roofW / 2, roofW / 2] : [-roofW / 2, -1.1, 1.1, roofW / 2];
  const zb = f.cz - depth / 2, zf = f.cz + depth / 2, r = e + rise;
  for (let i = 0; i < cuts.length - 1; i++) {
    const l = cuts[i], q = cuts[i + 1], width = q - l, cx = (q + l) / 2;
    const panel = f.kind === 1 && i === 1 ? M.roofPanel : M.roof;
    face(panel, [[l, e, zf], [q, e, zf], [q, r, f.cz], [l, r, f.cz]]);
    face(panel, [[q, e, zb], [l, e, zb], [l, r, f.cz], [q, r, f.cz]]);
    face(M.roof, [[l, e - .1, zb], [q, e - .1, zb], [q, e - .1, zf], [l, e - .1, zf]]);
    if (i === 0) face(M.roof, [[l, e - .1, zb], [l, e - .1, zf], [l, e, zf], [l, r, f.cz], [l, e, zb]]);
    if (i === cuts.length - 2) face(M.roof, [[q, e - .1, zf], [q, e - .1, zb], [q, e, zb], [q, r, f.cz], [q, e, zf]]);
    for (const s of [-1, 1]) box(M.roof, cx, e - .05, f.cz + s * depth / 2, width, .12, .09);
    const cy = H - .05 * Math.cos(Math.PI / 6);
    const cap = cylinder(M.roof, cx, cy, f.cz, .05, width, { axis: 'x', seg: 6, res: 20 });
    transform(cap, { rotX: 30, about: [cx, cy, f.cz] });
  }
}

function parapet(M, x, y, z, w, d) {
  // Original 10 cm parapets; the corners meet without coincident outer faces.
  for (const s of [-1, 1]) {
    box(M.upper, x + s * (w / 2 + .1), y, z, .1, .28, d + .4);
    box(M.upper, x, y, z + s * (d / 2 + .15), w + .1, .28, .1);
  }
}

function addition(M, f) {
  box(M.roof, 0, 3.525, f.cz, f.bw + .3, .13, f.bd + .3);
  parapet(M, 0, 3.6, f.cz, f.bw + .1, f.bd);
  const u = { bw: f.bw - 1.4, bd: f.bd - .8, cx: -.65, cz: f.cz - .4 };
  u.left = u.cx - u.bw / 2; u.right = u.cx + u.bw / 2;
  u.front = u.cz + u.bd / 2; u.back = u.cz - u.bd / 2;
  // Start at the terrace's top; no added rooftop equipment, furniture or plants.
  box(M.upper, u.cx, (3.59 + 6.76) / 2, u.cz, u.bw, 6.76 - 3.59, u.bd);
  box(M.roof, u.cx, 6.825, u.cz, u.bw + .3, .13, u.bd + .3);
  parapet(M, u.cx, 6.9, u.cz, u.bw + .1, u.bd);
  box(M.trim, u.cx, 5.1125, u.cz, u.bw + .09, .075, u.bd + .09);
  // The original front balcony, including its eleven 35 mm blue uprights.
  const z = f.front + .1;
  box(M.stone, 0, 3.535, z, 5.5, .11, .7);
  box(M.trim, 0, 4.0875, z + .35, 5.5, .055, .055);
  for (const s of [-1, 1]) box(M.trim, s * 2.75, 3.835, z, .045, .55, .7);
  for (let i = 0; i <= 10; i++) box(M.canopy, -2.75 + i * .55, 3.81, z + .35, .035, .5, .035);
  return u;
}

function room(M, w, h, style, large) {
  // The source is OPAQUE jade glass, not a transparent or noisy reflection map.
  // Low-contrast, shallow room silhouettes read behind that clean flat field.
  const b = -h / 2;
  decal(M.curtain, -w / 2 + .035, 0, .119, .055, h - .025, '+z');
  if (style === 0) {
    decal(M.roomWood, 0, b + .14, .12, w * .72, .025, '+z');
    decal(M.roomDark, -.14 * w, b + .245, .121, w * .25, .16, '+z');
    decal(M.roomLight, -.14 * w, b + .255, .122, w * .2, .105, '+z');
  } else if (style === 1) {
    decal(M.roomWood, 0, b + .11, .12, w * .7, .025, '+z');
    for (let i = 0; i < 3; i++) decal([M.roomLight, M.roomClay, M.roomDark][i],
      (i - 1) * w * .16, b + .19, .121, w * .12, .13 + i * .015, '+z');
  } else if (style === 2 || large) {
    decal(M.roomClay, w * .24, b + .07, .12, w * .105, .1, '+z');
    decal(M.roomLeaf, w * .24, b + .19, .122, w * .16, .15, '+z');
    if (large) decal(M.roomLight, -w * .2, b + .15, .12, w * .27, .16, '+z');
  }
}

function window(M, x, y, z, w, h, angle, scene = 3, large = false) {
  const inset = large ? 0 : -.025, a = angle * Math.PI / 180;
  local(x + Math.sin(a) * inset, y, z + Math.cos(a) * inset, angle, () => {
    // Keep source frame 65 mm, crossing bars 35 mm and projecting sill 70 x 190 mm.
    // Opaque panes allow one backing box instead of four expensive nested jambs.
    box(M.trim, 0, 0, .05, w, h, .075);
    decal(M.glass, 0, 0, .115, w - .13, h - .13, '+z');
    room(M, w - .13, h - .13, scene, large);
    box(M.trim, 0, 0, .123, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .123, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  });
}

function windows(M, f, u) {
  if (f.kind === 0) {
    for (let floor = 0; floor < 3; floor++) for (let i = 0; i < 3; i++) {
      if (floor === 0 && i === 1) continue; // the original doorway masks this pane
      window(M, (i - 1) * f.bw / 3, .99 + floor * 1.65, f.front, 1.38, 1.18, 0, (i + floor) % 3, true);
    }
    // Preserve the little side lights of the original middle ground-floor factory window.
    for (const s of [-1, 1]) {
      box(M.trim, s * .63, .99, f.front + .05, .12, 1.18, .075);
      decal(M.glass, s * .63, .99, f.front + .115, .085, 1.05, '+z');
    }
    return;
  }
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * f.bw / 6;
      if (floor || i !== 2) window(M, x, y, f.front, .79, .9, 0, (i + floor) % 4);
      window(M, x, y, f.back, .79, .9, 180, (i + 2 * floor) % 4);
    }
    for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) {
      window(M, s * f.bw / 2, y, f.cz + i * f.bd / 4, .73, .9, s * 90, (i + floor + 4) % 4);
    }
  }
  if (!u) return;
  for (let floor = 0; floor < 2; floor++) {
    const y = 4.34 + floor * 1.65;
    for (let i = 0; i < 4; i++) {
      const x = u.cx + (i - 1.5) * u.bw / 5;
      window(M, x, y, u.front, .79, .9, 0, (i + floor + 1) % 4);
      window(M, x, y, u.back, .79, .9, 180, (i + floor + 2) % 4);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      window(M, s < 0 ? u.left : u.right, y, u.cz + (i - .5) * u.bd / 3, .73, .9, s * 90, (i + floor) % 4);
    }
  }
}

function doorway(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.front - .64) > 1e-7) throw Error('Unexpected loft porch entrance');
  // OPEN porch: the leaf is at the house wall, never at the path/entrance marker.
  box(M.trim, x, .87, f.front + .06, .98, 1.42, .08);
  box(M.door, x, .81, f.front + .125, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, f.front + .164, .018, 1.1, .012);
  box(M.brass, x + .24, .84, f.front + .207, .03, .17, .03);
  for (const y of [.775, .905]) box(M.brass, x + .24, y, f.front + .188, .03, .02, .055);
  box(M.stone, x, .04, f.front + .28, 1.34, .08, .5);
  box(M.stone, x, .1, f.front + .19, 1.14, .08, .28);
  box(M.trim, x, .15, f.front + .12, 1.02, .04, .2);
  box(M.mat, x, .174, f.front + .13, .65, .008, .16);
  box(M.canopy, x, 1.69, f.front + .36, 1.42, .1, .72);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, f.front + .59, .065, 1.64, .065);
  for (let i = -1; i <= 1; i++) box(M.wood, x + i * .4, 1.634, f.front + .35, .36, .012, .6, { uv: .7 });
  const signY = f.kind === 0 ? 1.87 : 1.995, signH = f.kind === 0 ? .22 : .31;
  const signDepth = f.kind === 0 ? .2 : .07;
  box(M.door, x, signY, f.front + signDepth / 2, 1.94, signH + .045, signDepth);
  label(M.labels, SIGNS[f.kind], x, signY, f.front + signDepth + .004, 1.87, signH);
  const plateX = x - (f.kind === 0 ? .91 : .59), plateY = 1.56;
  box(M.door, plateX, plateY, f.front + .025, .24, .14, .05);
  label(M.labels, NUMBERS[f.kind], plateX, plateY, f.front + .054, .215, .105);
  const mx = x - (f.kind === 0 ? .91 : .59), mw = f.kind === 0 ? .25 : .16;
  box(M.brass, mx, 1.16, f.front + .055, mw, .24, .11);
  box(M.metal, mx, 1.215, f.front + .115, mw - .045, .025, .012);
  label(M.labels, POST, mx, 1.11, f.front + .116, mw - .025, .047);
  const lx = x + (f.kind === 0 ? .91 : .59);
  box(M.metal, lx, 1.4, f.front + .035, .15, .22, .07);
  box(M.lamp, lx, 1.4, f.front + .081, .1, .15, .022);
  box(M.metal, lx, 1.525, f.front + .06, .19, .03, .12);
  label(M.labels, RESIDENTS, x, 1.15, f.front + .162, .46, .1);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 10 });
  cylinder(M.pot, x, .26 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, .28 * scale, z, .125 * scale, .008, { seg: 8, res: 10 });
  box(M.wood, x, .37 * scale, z, .022, .18 * scale, .022);
  leaf(M.leaf, x - .055 * scale, .45 * scale, z, .3 * scale, .3 * scale, .25 * scale);
  leaf(M.leafLight, x + .055 * scale, .58 * scale, z, .24 * scale, .27 * scale, .22 * scale);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .19, z, .055, .38, .3);
    box(M.metal, x + s * width * .35, .49, z - .12, .035, .32, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .105, width, .05, .085, { uv: 1.2 });
  for (const y of [.51, .63]) box(M.wood, x, y, z - .12, width, .085, .035, { uv: 1.2 });
}

function flowerBoxes(M, f) {
  // These are lower facade fittings, well below the roofs and the existing terrace.
  const y = f.kind === 0 ? 1.91 : 2.08;
  for (const s of [-1, 1]) {
    const x = s * f.bw / 3, z = f.front + .27;
    for (const side of [-1, 1]) box(M.metal, x + side * .19, y - .095, f.front + .16, .035, .035, .32);
    box(M.door, x, y, z, .62, .16, .2);
    decal(M.soil, x, y + .083, z, .57, .15, 'up');
    for (const side of [-1, 1]) {
      const xx = x + side * .16;
      box(M.leaf, xx, y + .17, z, .016, .18, .016);
      leaf(side < 0 ? M.leaf : M.leafLight, xx, y + .19, z, .22, .18, .17);
      leaf(M.lamp, xx, y + .315, z, .075, .075, .065);
    }
  }
}

function utilities(M, f) {
  const ax = f.kind === 0 ? 1.44 : f.right - .36, ay = 2.64;
  local(ax, ay, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .2, -.23, .09, .035, .04, .18);
      box(M.metal, s * .2, -.13, .018, .035, .23, .036);
    }
    roundedBox(M.trim, 0, 0, .095, .56, .42, .15, .012, soft);
    cylinder(M.metal, -.1, 0, .176, .145, .012, { axis: 'z', seg: 10, res: 10 });
    cylinder(M.steel, -.1, 0, .189, .043, .01, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.1, i * .047, .186, .245, .012, .012);
    for (let i = 0; i < 4; i++) box(M.pipe, .18, -.12 + i * .075, .176, .11, .018, .012);
    box(M.pipe, .3, -.24, .03, .036, .48, .06);
  });
  for (const px of [f.left + .12, f.right - .12]) {
    const top = f.top - .12;
    cylinder(M.pipe, px, (top + .18) / 2, f.back - .075, .028, top - .18, { seg: 8, res: 10 });
    box(M.pipe, px, top - .015, f.back - .115, .056, .056, .16);
    box(M.pipe, px, .18, f.back - .09, .056, .056, .09);
    for (const y of [.45, 1.65, top - .25]) box(M.metal, px, y, f.back - .035, .08, .035, .07);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .32 - i * .35, z = f.back - .1;
    box(i ? M.bin : M.door, x, .2, z, .28, .4, .17);
    box(M.metal, x, .42, z, .3, .04, .19);
    label(M.labels, RECYCLE, x, .27, z - .089, .23, .055, '-z');
  }
}

function exactBounds(row) {
  const all = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...all.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...all.map(b => b.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6)
    throw Error(`Loft exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  const count = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`Loft over point budget: ${count}`);
}

export async function makeLoft(row, kind) {
  const f = form(row, kind), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.54, .295, .205, 1], [.525, .275, .19, 1], [.50888, .28744, .20156, 1]][kind]);
  add('upper', [.94731, .87137, .70838, 1]); add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]); add('roof', [.12214, .17789, .20156, 1]);
  add('roofPanel', [.11786, .17166, .1945, 1]);
  add('glass', [.3467, .62396, .55834, 1]); add('canopy', [.14413, .28744, .34191, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.075, .205, .245, 1], [.075, .14, .235, 1]][kind]);
  add('brass', [.65837, .43966, .14703, 1]); add('metal', rgba(P.charcoal, .38));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48)); add('mat', rgba(P.charcoal, .31));
  add('curtain', rgba([P.cream, P.sky, P.lilac][kind], .86));
  add('roomWood', [.32, .48, .37, 1]); add('roomDark', [.23, .42, .4, 1]);
  add('roomLight', [.47, .65, .57, 1]); add('roomClay', [.43, .5, .37, 1]);
  add('roomLeaf', [.22, .45, .32, 1]);
  add('pot', rgba([P.clay, P.sky, P.peach][kind], .65)); add('soil', rgba(WOODS.walnut.base, .26));
  add('leaf', rgba(P.sage, .37)); add('leafLight', rgba(P.mint, .46));
  add('bin', rgba(P.sage, .5)); add('lamp', rgba(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 1 }); add('labels', [1, 1, 1, 1], { texture: 0 });

  box(M.stone, 0, .08, f.cz, f.bw + .08, .16, f.bd + .08);
  box(M.wall, 0, (f.top + .16) / 2, f.cz, f.bw, f.top - .16, f.bd);
  for (let floor = 1; floor < f.floors; floor++) box(M.trim, 0, .1625 + floor * 1.65,
    f.cz, f.bw + .09, .075, f.bd + .09);
  let u;
  if (kind === 2) u = addition(M, f); else gables(M, f, row.h);
  windows(M, f, u); doorway(M, f, row); utilities(M, f); flowerBoxes(M, f);
  bench(M, kind === 0 ? 1.94 : -f.bw / 3, f.front + .45, kind === 0 ? 1.18 : 1.05);
  plant(M, f.left + .29, f.front + .43, .95);
  plant(M, f.right - .3, f.front + .43, .8);
  exactBounds(row);
  // The initial comparison showed .55 AO darkening both the slate roof and the
  // nested cream addition. Preserve their original hues with the requested light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
