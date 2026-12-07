import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld406-art.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const norm = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2], u = b.map((v, k) => v - a[k]), v = c.map((v, k) => v - a[k]);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(p => [p[0], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256, (u + rw) / 256, v / 256, u / 256, v / 256];
}

function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function window(M, x, y, z, w, h, facing, variant = 0) {
  local(x, y, z, facing, () => {
    // Flat, opaque green panes retain the originals' colour. All front layers have distinct depths.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .058, .065, h, .115);
      box(M.trim, 0, s * (h / 2 - .0325), .058, w - .13, .065, .115);
      box(M.curtain, s * (w / 2 - .105), .005, .102, .055, h - .16, .012);
    }
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    box(M.pot, variant % 2 ? -.14 : .14, -h / 2 + .12, .108, .11, .12, .015);
    box(M.leaf, variant % 2 ? -.14 : .14, -h / 2 + .23, .108, .045, .13, .017);
    if (variant % 3 === 0) for (let i = 0; i < 3; i++) box(i % 2 ? M.clay : M.door, -.1 + i * .045, -h / 2 + .1, .108, .03, .1 + i * .015, .018);
  });
}

function sign(M, kind, x, y, z, width = 1.16, height = .245) {
  roundedBox(M.wood, x, y, z + .023, width + .07, height, .046, .012, { seg: 1, res: 10 });
  atlas(M, x, y, z + .049, width, height - .06, [0, (kind - 1) * 40, 256, 40]);
}

function entry(M, kind, x, z, wall, floor = .18, h = 1.4) {
  // The leaf's outward surface lies on the catalog entrance plane, facing +z.
  const top = floor + h, center = floor + h / 2;
  box(M.door, x, center, z - .03, .72, h, .06);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .4, center, (wall + z) / 2, .08, h + .12, z - wall + .07);
    box(M.brass, x + s * .216, center, z + .009, .018, h - .2, .012);
  }
  box(M.trim, x, top + .025, (wall + z) / 2, .88, .07, z - wall + .07);
  box(M.brass, x, center, z + .009, .018, h - .2, .012);
  box(M.brass, x + .235, center, z + .04, .025, .16, .04);
  for (const yy of [center - .065, center + .065]) box(M.brass, x + .235, yy, z + .022, .025, .022, .045);
  box(M.plinth, x, .04, z + .04, .9, .08, .28);
  box(M.trim, x, .1, z + .16, .9, .08, .28);
  box(M.dark, x, .147, z + .1, .62, .014, .15);
  // A compact canvas shade is below the original roof edge and fixed to wall brackets.
  box(M.awning, x, top + .17, wall + .17, 1.06, .065, .34);
  for (let i = 0; i < 5; i++) {
    const sx = x + (i - 2) * .21;
    box(M.trim, sx, top + .204, wall + .17, .075, .003, .34);
    box(M.trim, sx, top + .12, wall + .342, .075, .07, .004);
  }
  for (const s of [-1, 1]) box(M.wood, x + s * .44, top + .08, wall + .09, .035, .16, .18);
  box(M.awning, x, top + .12, wall + .327, 1.06, .07, .026);
  sign(M, kind, x, kind === 4 ? 1.86 : top + .42, wall, 1.16, kind === 4 ? .18 : .245);
  const lx = x + .59;
  box(M.dark, lx, top - .1, wall + .055, .14, .2, .11);
  box(M.light, lx, top - .1, wall + .119, .09, .13, .018);
  box(M.dark, lx, top + .012, wall + .065, .18, .028, .15);
  box(M.trim, x - .57, top - .04, wall + .022, .28, .16, .044);
  atlas(M, x - .57, top - .04, wall + .047, .25, .14, [(kind - 1) * 64, 164, 62, 36]);
  box(M.clay, x - .6, .62, wall + .075, .25, .3, .15);
  box(M.dark, x - .6, .71, wall + .154, .18, .022, .012);
  atlas(M, x - .6, .59, wall + .154, .2, .083, [128, 204, 128, 52]);
}

function plant(M, x, z, scale = 1, floor = 0) {
  const r = .13 * scale;
  cylinder(M.pot, x, floor + .13 * scale, z, r, .26 * scale, { seg: 8, res: 10 });
  cylinder(M.clay, x, floor + .255 * scale, z, r + .012 * scale, .045 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, floor + .28 * scale, z, r * .86, .012, { seg: 8, res: 10 });
  roundedBox(M.leaf, x, floor + .48 * scale, z, .105 * scale, .43 * scale, .1 * scale, .035 * scale, { seg: 1, res: 10 });
  for (const s of [-1, 1]) {
    box(M.leaf, x + s * .08 * scale, floor + (.4 + (s + 1) * .04) * scale, z, .14 * scale, .065 * scale, .065 * scale);
    roundedBox(M.leaf, x + s * .13 * scale, floor + (.47 + (s + 1) * .04) * scale, z, .075 * scale, .19 * scale, .075 * scale, .025, { seg: 1, res: 10 });
  }
}

function bench(M, x, z, width = .8, floor = 0) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, floor + .18, z, .055, .36, .22);
    box(M.dark, x + s * width * .35, floor + .49, z - .1, .035, .4, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .385, z - .09 + i * .09, width, .045, .07);
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .55 + i * .09, z - .11, width, .065, .035);
}

function flowerBox(M, x, wall) {
  // Brackets reach the wall; foliage remains below the original window opening.
  for (const s of [-1, 1]) box(M.dark, x + s * .21, .57, wall + .075, .032, .19, .15);
  box(M.pot, x, .605, wall + .13, .62, .14, .17);
  box(M.trim, x, .683, wall + .13, .65, .025, .19);
  box(M.soil, x, .699, wall + .13, .55, .012, .12);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * .18;
    box(M.leaf, xx, .74, wall + .13, .15, .07, .105);
    cylinder(M.clay, xx, .789, wall + .13, .037, .025, { seg: 6, res: 10 });
    cylinder(M.light, xx, .806, wall + .13, .016, .012, { seg: 6, res: 10 });
  }
}

function pipe(M, x, back, top, bottom = .18) {
  cylinder(M.pipe, x, (top + bottom) / 2, back - .055, .026, top - bottom, { seg: 8, res: 10 });
  for (const y of [bottom + .26, top - .24]) box(M.dark, x, y, back - .028, .074, .035, .056);
  cylinder(M.pipe, x, top - .015, back - .023, .026, .1, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.pipe, x, bottom, back - .085, .026, .11, { axis: 'z', seg: 8, res: 10 });
}

function utilities(M, f, kind) {
  const left = -f.w / 2, back = f.z - f.d / 2, acz = f.z - .05, y = 1.64;
  // The shallow compressor and brackets fit inside the source's existing sill/roof extents.
  for (const s of [-1, 1]) box(M.dark, left - .075, y - .19, acz + s * .22, .15, .04, .035);
  roundedBox(M.trim, left - .085, y, acz, .16, .36, .59, .018, { seg: 1, res: 10 });
  cylinder(M.dark, left - .17, y, acz - .08, .12, .014, { axis: 'x', seg: 12, res: 10 });
  for (const angle of [45, 135]) {
    const blade = box(M.pipe, left - .18, y, acz - .08, .005, .18, .025);
    transform(blade, { rotX: angle, about: [left - .18, y, acz - .08] });
  }
  cylinder(M.pipe, left - .176, y, acz - .08, .038, .014, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.pipe, left - .173, y - .105 + i * .066, acz + .2, .014, .018, .12);
  box(M.trim, left - .025, y - .37, acz + .24, .05, .42, .033);
  for (const s of [-1, 1]) pipe(M, s * (f.w / 2 - .2), back, kind === 4 ? 1.96 : 2.23);
  for (let i = 0; i < 2; i++) {
    const x = -.33 + i * .36;
    box(i ? M.door : M.awning, x, .22, back - .09, .28, .44, .17);
    box(M.dark, x, .455, back - .09, .3, .035, .19);
    atlas(M, x, .29, back - .181, .23, .09, [0, 204, 128, 52], '-z');
  }
  if (kind !== 4) {
    // Low ventilation caps add roof services without raising the catalog skyline.
    const roofTop = kind === 2 ? 2.28 : 2.31;
    for (const x of [-.55, .6]) {
      box(M.pipe, x, roofTop + .025, f.z + .4, .16, .05, .18);
      box(M.trim, x, roofTop + .06, f.z + .4, .24, .035, .25);
    }
  }
}

function flatRoof(M, x, z, w, d, eave = 2.18, roofMaterial = M.roof) {
  box(roofMaterial, x, eave + .065, z, w + .4, .13, d + .4);
  for (const s of [-1, 1]) {
    box(M.parapet, x + s * (w / 2 + .2), eave + .14, z, .1, .28, d + .4);
    box(M.parapet, x, eave + .14, z + s * (d / 2 + .2), w + .4, .28, .1);
  }
}

function ordinaryHouse(M, row, kind) {
  const vault = kind === 4, f = { w: vault ? 4.8 : 4.1, d: vault ? 3.5 : 3.2, z: vault ? -.1275 : -.095 };
  const front = f.z + f.d / 2, back = f.z - f.d / 2, wallH = vault ? 1.8 : 2;
  box(M.plinth, 0, .1, f.z, f.w + .15, .16, f.d + .15);
  box(M.wall, 0, .18 + wallH / 2, f.z, f.w, wallH, f.d);
  for (const s of [-1, 1]) {
    window(M, s * f.w * .28, 1.185, front, .77, .91, '+z', s + 1);
    window(M, s * f.w * .25, 1.22, back, .73, .78, '-z', s + 2);
    for (const [i, z] of [f.z - f.d * .27, f.z + f.d * .27].entries()) window(M, s * f.w / 2, 1.145, z, .73, .83, s > 0 ? '+x' : '-x', i);
  }
  entry(M, kind, row.entrance.x, row.entrance.z, front, .18, vault ? 1.35 : 1.4);
  if (vault) vaults(M, f);
  else flatRoof(M, 0, f.z, f.w, f.d);
  if (kind === 1) for (const s of [-1, 1]) {
    box(M.wall, s * 1.9, .75, 1.705, .36, 1.5, .45);
    box(M.wall, s * 1.9, 1.51, 1.705, .36, .025, .45);
  }
  utilities(M, f, kind);
  // Small objects sit in the existing shallow entrance apron, never on an added plaza.
  plant(M, -.72, row.entrance.z + .09, .72);
  plant(M, kind === 1 ? 1.57 : 1.53, row.entrance.z + .1, .78);
  bench(M, vault ? -1.72 : -1.14, front + .21, vault ? .8 : .62);
  flowerBox(M, f.w * .28, front);
  if (kind === 3) towers(M);
}

function towers(M) {
  // Both original shafts keep their 0.8 m section, unequal heights, collars and 1 m square caps.
  for (const [x, top, collar] of [[-1.5, 4.42, 3.5], [1.45, 3.72, 2.8]]) {
    const z = -.895;
    box(M.wall, x, (.1 + top - .12) / 2, z, .8, top - .22, .8);
    box(M.trim, x, collar, z, .95, .1, .95);
    box(M.wall, x, top - .06, z, 1, .12, 1);
    for (const dx of [-.21, 0, .21]) {
      box(M.dark, x + dx, collar + .31, -.48, .07, .52, .04);
      for (let j = 0; j < 4; j++) box(M.wood, x + dx, collar + .12 + j * .11, -.454, .074, .018, .018);
    }
  }
}

function vaults(M, f) {
  // Three parallel half cylinders: original 0.85 m radius, 1.98 m springline and front/back axis.
  const r = .85, eave = 1.98, z0 = f.z - 1.85, z1 = f.z + 1.85, n = 16;
  for (const x of [-1.6, 0, 1.6]) {
    const arc = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI - i * Math.PI / n; arc.push([x + Math.cos(a) * r, eave + Math.sin(a) * r]); }
    for (let i = 0; i < n; i++) {
      const a = arc[i], b = arc[i + 1];
      face(M.wall, [[a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0]]);
    }
    const front = arc.map(p => [p[0], p[1], z1]);
    face(M.wall, front.reverse());
    face(M.wall, arc.map(p => [p[0], p[1], z0]));
  }
}

function courtyard(M, row) {
  // U-shaped, roofless courtyard: the front and the entire original central opening stay open.
  box(M.courtFloor, 0, .035, 0, 5.8, .07, 4.8);
  const blocks = [[0, -1.7, 5.8, 1.4], [-2.2, .7, 1.4, 3.4], [2.2, .7, 1.4, 3.4]];
  for (const [x, z, w, d] of blocks) {
    box(M.plinth, x, .08, z, w + .15, .16, d + .15);
    box(M.wall, x, 1.15, z, w, 2, d);
    flatRoof(M, x, z, w, d, 2.15, M.courtRoof);
  }
  for (const s of [-1, 1]) {
    window(M, s * 1.1, 1.105, -1, .63, .81, '+z', 1);
    for (const z of [-.5, .5]) window(M, s * 1.5, 1.105, z, .61, .81, s < 0 ? '+x' : '-x', 2);
    // Original small outer wooden ventilation shutters.
    box(M.wood, s * 2.93, 1.545, 0, .055, .49, .31);
    box(M.dark, s * 2.967, 1.54, 0, .018, .38, .2);
    for (let i = 0; i < 4; i++) box(M.wood, s * 2.98, 1.4 + i * .09, 0, .018, .025, .22);
    for (const z of [-.55, .7]) {
      box(M.brass, s * 1.36, .975, z, .12, 1.65, .12);
      // Original four curved shade arches, with their original 12 cm thickness.
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = Math.PI - i * Math.PI / n, b = Math.PI - (i + 1) * Math.PI / n;
        const za = z + Math.cos(a) * .52, zb = z + Math.cos(b) * .52, ya = 1.48 + Math.sin(a) * .37, yb = 1.48 + Math.sin(b) * .37;
        const p = box(M.trim, s * 1.36, (ya + yb) / 2, (za + zb) / 2, .12, .055, Math.hypot(zb - za, yb - ya));
        transform(p, { rotX: -Math.atan2(yb - ya, zb - za) * 180 / Math.PI, about: [s * 1.36, (ya + yb) / 2, (za + zb) / 2] });
      }
    }
  }
  entry(M, 2, 0, -.86, -1, .15, 1.4);
  // A low timber wicket identifies the catalog interaction point at the open court entrance.
  // It occupies only 0.9 m of a 3 m opening; no facade or roof spans the courtyard.
  const gateZ = row.entrance.z;
  for (const s of [-1, 1]) box(M.wood, s * .49, .44, gateZ - .025, .075, .88, .075);
  box(M.door, 0, .34, gateZ - .025, .9, .59, .05);
  for (let i = 0; i < 7; i++) box(M.brass, (i - 3) * .12, .34, gateZ + .008, .012, .48, .012);
  box(M.brass, .32, .5, gateZ + .032, .09, .022, .045);
  box(M.plinth, 0, .035, gateZ - .025, .99, .07, .22);
  sign(M, 2, -2.2, 1.85, 2.4, 1.2);
  box(M.trim, -1.67, 1.5, 2.423, .28, .16, .046);
  atlas(M, -1.67, 1.5, 2.45, .25, .14, [64, 164, 62, 36]);
  bench(M, -.77, .48, .9, .07);
  for (const [x, z, scale] of [[-1.05, 1.55, 1.1], [1.04, 1.52, .9], [.95, -.45, .72]]) plant(M, x, z, scale, .07);
  // Small clay jars and a low table make the open court visibly inhabited.
  box(M.wood, -.76, .42, 1.12, .64, .06, .4);
  for (const x of [-.98, -.54]) box(M.dark, x, .23, 1.12, .04, .38, .3);
  cylinder(M.trim, -.76, .49, 1.12, .11, .08, { seg: 8, res: 10 });
  // An outdoor washing niche is fixed to the inner right wing, clear of its windows and arches.
  box(M.trim, 1.28, .34, 1.42, .36, .54, .48);
  box(M.pot, 1.28, .635, 1.42, .4, .09, .52);
  box(M.soil, 1.25, .684, 1.42, .25, .008, .36);
  cylinder(M.pipe, 1.47, .85, 1.42, .023, .34, { seg: 8, res: 10 });
  cylinder(M.pipe, 1.395, 1.006, 1.42, .023, .16, { axis: 'x', seg: 8, res: 10 });
  box(M.brass, 1.445, .97, 1.42, .04, .07, .04);
  box(M.brass, 1.445, 1.01, 1.42, .1, .018, .025);
  utilities(M, { w: 5.8, d: 1.4, z: -1.7 }, 2);
}

export async function makeDry(row, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 1 ? [.5776, .3185, .1845, 1] : [.7084, .5711, .3663, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('parapet', [.8632, .7758, .6038, 1]);
  add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('courtRoof', [.7084, .5711, .3663, 1]);
  add('courtFloor', [.7084, .5711, .3663, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', [.1384, .2623, .227, 1]);
  add('brass', [.6172, .402, .1651, 1]);
  add('wood', [1, 1, 1, 1], { texture: 1 });
  add('labels', [1, 1, 1, 1], { texture: 0 });
  add('curtain', rgb(P.cream)); add('pot', rgb(P.clay)); add('clay', rgb(P.peach));
  add('leaf', [.19, .36, .19, 1]); add('soil', [.15, .09, .04, 1]);
  add('dark', [.15, .1301, .0999, 1]); add('pipe', [.31, .36, .34, 1]);
  add('light', rgb(P.butter)); add('awning', kind === 1 ? [.33, .3, .115, 1] : [.27, .38, .25, 1]);
  const textures = await bundleTextures();
  if (kind === 2) courtyard(M, row); else ordinaryHouse(M, row, kind);
  return { materials, textures, bake: { strength: .15 } };
}
