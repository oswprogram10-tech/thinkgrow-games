import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld349-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const normalize = v => { const length = Math.hypot(...v); return v.map(n => n / length); };

// Original cct-t02-10 plans: identical entry placement, two/three classroom floors,
// a hip roof on A, and a flat roof with a thin parapet and low HVAC unit on B.
function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.25, cz = -.375, floors = B ? 3 : 2;
  const top = row.h - (B ? .72 : .7), floor = (top - .18) / floors;
  return { bw, bd, cz, floors, top, floor, front: cz + bd / 2, back: cz - bd / 2,
    windowX: bw * .28, sideZ: [cz - bd * .27, cz + bd * .27], canopyW: bw * .6 };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((v, i) => v - a[i]);
  const n = normalize([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
}

function local(x, y, z, facing, make) {
  const first = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(first)) transform(part, { rotY, move: [x, y, z] });
}

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let r = 1; r <= 3; r++) for (let i = 0; i <= seg; i++) {
    const a = -Math.PI / 2 + r * Math.PI / 4, b = i / seg * 2 * Math.PI;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
    normals.push(...normalize([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(i / seg, r / 4);
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    indices.push(0, i + 1, i + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + i;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    indices.push(1 + 2 * (seg + 1) + i, top, 2 + 2 * (seg + 1) + i);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function plant(M, x, z, size = 1, floor = 0, flowers = false) {
  cylinder(M.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .237 * size, z, .14 * size, .035 * size, { seg: 8, res: 10 });
  box(M.wood, x, floor + .35 * size, z, .025 * size, .23 * size, .025 * size);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .065 * size, zz = z + Math.sin(a) * .065 * size;
    foliage(i % 2 ? M.leaf : M.leafLight, xx, floor + (.37 + i % 2 * .12) * size, zz, .12 * size, .12 * size, .09 * size);
    if (flowers && i < 3) foliage(M.flower, xx, floor + (.46 + i % 2 * .12) * size, zz, .05 * size, .045 * size, .045 * size);
  }
}

function pane(M, x, y, z, w, h, facing, variant = 0) {
  local(x, y, z, facing, () => {
    // Untextured original green glass; borders are individual 65 mm rails.
    decal(M.glass, 0, 0, .095, w - .13, h - .13, '+z');
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      decal(M.curtain, s * (w / 2 - .115), .01, .100, .075, h - .17, '+z');
    }
    box(M.trim, 0, 0, .103, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .103, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    // Quiet classroom silhouettes inside the recess leave most of every pane clean.
    if (variant % 3 === 0) {
      for (let i = 0; i < 3; i++) box([M.book, M.folder, M.brass][i], -.12 + i * .09, -h / 2 + .13 + i % 2 * .025, .107, .065, .14 + i % 2 * .05, .012);
    } else if (variant % 3 === 1) {
      box(M.pot, w * .22, -h / 2 + .12, .107, .10, .10, .012);
      foliage(M.leaf, w * .22, -h / 2 + .22, .106, .078, .09, .012);
    } else {
      box(M.dark, -.10, -h / 2 + .18, .107, .24, .14, .012);
      box(M.screen, -.10, -h / 2 + .185, .117, .20, .10, .008);
      box(M.dark, -.10, -h / 2 + .08, .107, .025, .06, .012);
    }
  });
}

function roofs(M, f, row, B) {
  const w = f.bw + .4, d = f.bd + .4, x = w / 2, z0 = f.cz - d / 2, z1 = f.cz + d / 2;
  if (!B) {
    const e = f.top, ridge = row.h, r = w / 4;
    face(M.roof, [[-x, e, z1], [x, e, z1], [r, ridge, f.cz], [-r, ridge, f.cz]]);
    face(M.roof, [[x, e, z0], [-x, e, z0], [-r, ridge, f.cz], [r, ridge, f.cz]]);
    face(M.roof, [[-x, e, z0], [-x, e, z1], [-r, ridge, f.cz]]);
    face(M.roof, [[x, e, z1], [x, e, z0], [r, ridge, f.cz]]);
    for (const s of [-1, 1]) {
      box(M.roof, 0, e, f.cz + s * d / 2, w, .12, .1);
      box(M.roof, s * w / 2, e, f.cz, .1, .12, d);
    }
    // A shallow capped vent sits on the rear roof slope, below the original ridge.
    const vx = .7, vz = f.cz - .9, roofY = e + .7 * (1 - .9 / (d / 2));
    box(M.roof, vx, roofY + .055, vz, .23, .16, .24);
    box(M.steel, vx, roofY + .15, vz, .31, .04, .30);
  } else {
    box(M.roof, 0, f.top + .065, f.cz, w, .13, d);
    for (const s of [-1, 1]) {
      box(M.parapet, s * w / 2, f.top + .14, f.cz, .1, .28, d);
      box(M.parapet, 0, f.top + .14, f.cz + s * d / 2, w, .28, .1);
    }
    const ux = f.bw * .3, uz = f.cz - f.bd * .2, bottom = row.h - .5;
    // Retain the original low/wide 0.9 x 0.585 x 0.5 rooftop louver box.
    for (const s of [-1, 1]) box(M.steel, ux + s * .29, (f.top + .13 + bottom) / 2, uz, .07, bottom - f.top - .13, .47);
    box(M.trim, ux, bottom + .245, uz, .9, .49, .585);
    box(M.trim, ux, row.h - .01, uz, .9, .02, .585);
    for (let i = 0; i < 4; i++) box(M.roof, ux, bottom + .10 + i * .1066667, uz + .308, .72, .04, .03);
  }
}

function entrance(M, f, row, B) {
  const { x, z } = row.entrance;
  const dh = 1.4, doorBase = .18, cy = doorBase + dh / 2;
  for (const s of [-1, 1]) box(M.trim, x + s * .4075, .94, f.front + .075, .065, 1.52, .17);
  box(M.trim, x, 1.6675, f.front + .075, .88, .065, .17);
  box(M.door, x, cy, z - .03, .72, dh, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .009, .018, 1.2, .018);
  for (const yy of [.81, 1.01]) box(M.brass, x + .27, yy, z + .025, .024, .025, .05);
  box(M.brass, x + .27, .91, z + .052, .024, .22, .024);
  box(M.step, x, .04, z + .17, .94, .08, .26);
  box(M.step, x, .11, z + .015, .89, .06, .30);
  box(M.trim, x, .16, z - .055, .80, .04, .16);
  box(M.dark, x, .146, z + .015, .63, .008, .15);
  atlas(M.labels, x - .62, 1.47, f.front + .012, .28, .088, '+z', [B ? 128 : 0, 0, 128, 40]);
  box(M.dark, x + .62, 1.51, f.front + .075, .15, .23, .15);
  box(M.lamp, x + .62, 1.51, f.front + .16, .11, .15, .025);
  box(M.dark, x + .62, 1.642, f.front + .11, .19, .035, .22);
  box(M.dark, x + .60, .98, f.front + .03, .06, .12, .06);
  box(M.brass, x + .60, .99, f.front + .065, .025, .025, .012);
  // Same full-depth solid olive entrance canopy, attached at the original height.
  box(M.canopy, 0, 2.165, f.front + .5, f.canopyW, .13, 1.0);
  box(M.canopyEdge, 0, 2.12, f.front + .993, f.canopyW, .06, .014);
  for (const s of [-1, 1]) {
    const p = box(M.door, s * f.canopyW * .36, 2.01, f.front + .19, .04, .035, .46);
    transform(p, { rotX: -28, about: [s * f.canopyW * .36, 2.01, f.front + .19] });
  }
  box(M.lamp, 0, 2.078, f.front + .56, .36, .04, .19);
  // The standing board keeps the original silhouette and bus icon position.
  box(M.signBacking, 0, 2.225, f.front + .10, 1.8, .75, .09);
  atlas(M.signs, 0, 2.42, f.front + .151, 1.74, .30, '+z', [0, B ? 64 : 0, 512, 64], 512, 128);
  atlas(M.labels, 0, 1.99, f.front + .151, .70, .109, '+z', [0, 40, 256, 40]);
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .36, .18, z, .055, .36, .27);
    box(M.dark, x + s * .36, .46, z - .11, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .385, z - .10 + i * .09, .96, .05, .073, { uv: 1 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .51 + i * .09, z - .12, .96, .068, .032, { uv: 1 });
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .44, .47, z, .035, .17, .035);
    box(M.wood, x + s * .44, .56, z, .055, .035, .24, { uv: 1 });
  }
}

function utilities(M, f, B) {
  const left = -f.bw / 2, acy = B ? 2.45 : 1.81;
  for (const s of [-1, 1]) {
    box(M.steel, left - .10, acy - .23, f.cz + s * .23, .2, .035, .04);
    box(M.steel, left - .014, acy - .12, f.cz + s * .23, .028, .25, .04);
  }
  roundedBox(M.trim, left - .115, acy, f.cz, .21, .42, .66, .025, { seg: 1, res: 10 });
  cylinder(M.dark, left - .226, acy, f.cz - .11, .145, .014, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, left - .236, acy, f.cz - .11, .056, .008, { axis: 'x', seg: 8, res: 10 });
  for (const angle of [0, 60, 120]) {
    const grille = box(M.steel, left - .242, acy, f.cz - .11, .008, .265, .012);
    transform(grille, { rotX: angle, about: [left - .242, acy, f.cz - .11] });
  }
  for (let i = 0; i < 4; i++) box(M.steel, left - .227, acy - .12 + i * .08, f.cz + .20, .014, .022, .14);
  box(M.pipe, left - .027, acy - .44, f.cz + .22, .054, .39, .035);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .12), top = f.top - .04;
    cylinder(M.pipe, x, (top + .15) / 2, f.back - .065, .028, top - .15, { seg: 8, res: 10 });
    const fromY = top - .02, toY = f.top + (B ? .065 : 0), dy = toY - fromY, dz = .135;
    const neck = cylinder(M.pipe, x, (fromY + toY) / 2, f.back - .1325, .028, Math.hypot(dy, dz), { axis: 'z', seg: 8, res: 10 });
    transform(neck, { rotX: Math.atan2(dy, dz) * 180 / Math.PI, about: [x, (fromY + toY) / 2, f.back - .1325] });
    for (let y = .44; y < top; y += 1.18) box(M.steel, x, y, f.back - .038, .08, .034, .076);
    cylinder(M.pipe, x, .15, f.back - .09, .028, .10, { axis: 'z', seg: 8, res: 10 });
  }
  // Modest equipment is wall-mounted; the original has no rear door to replace.
  const meterX = f.bw * .31;
  box(M.trim, meterX, 2.03, f.back - .085, .39, .48, .17);
  box(M.dark, meterX, 2.08, f.back - .176, .20, .12, .016);
  box(M.pipe, meterX, .96, f.back - .035, .026, 1.69, .035);
  for (let i = 0; i < 2; i++) {
    const x = -.20 + i * .37;
    box(i ? M.folder : M.signBacking, x, .245, f.back - .12, .29, .49, .23);
    box(M.dark, x, .505, f.back - .12, .32, .035, .25);
    atlas(M.labels, x, .29, f.back - .241, .25, .078, '-z', [0, 216, 128, 40]);
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), f = form(row, B), M = {}, materials = [];
  const add = (name, color, more = {}) => M[name] = materials.push({ name, color, ...more }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('parapet', B ? [.96, .885, .70, 1] : [.947, .871, .708, 1]);
  add('plinth', [.57758, .521, .41254, 1]); add('step', rgb(P.sand, .86));
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', B ? [.11, .225, .245, 1] : [.13843, .26225, .22697, 1]);
  add('canopy', B ? [.265, .35, .165, 1] : [.28315, .36625, .18116, 1]);
  add('canopyEdge', [.22, .30, .14, 1]);
  add('signBacking', B ? [.075, .18, .235, 1] : [.10, .235, .18, 1]);
  add('brass', [.61721, .40198, .16513, 1]); add('dark', rgb(P.charcoal, .38));
  add('steel', rgb(P.steel, .5)); add('pipe', rgb(P.teal, .55));
  add('curtain', rgb(B ? P.sky : P.peach, .92));
  add('book', rgb(B ? P.clay : P.navy, .72)); add('folder', rgb(B ? P.sky : P.sage, .74));
  add('screen', rgb(P.sky, .8)); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('pot', rgb(B ? P.navy : P.clay, .78)); add('flower', rgb(B ? P.butter : P.blush));
  add('leaf', rgb(P.sage, .38)); add('leafLight', rgb(P.mint, .55)); add('lamp', rgb(P.butter));
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.plinth, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .7 });
  box(M.brick, 0, .285, f.cz, f.bw + .014, .21, f.bd + .014, { uv: 1.6 });
  for (let level = 1; level < f.floors; level++) {
    const y = .18 + level * f.floor;
    box(M.trim, 0, y + .035, f.front + .012, f.bw, .055, .024);
    for (const s of [-1, 1]) box(M.trim, s * (f.bw / 2 + .012), y + .035, f.cz, .024, .055, f.bd);
  }
  for (let level = 0; level < f.floors; level++) {
    const y = .73 + level * f.floor;
    for (const s of [-1, 1]) {
      pane(M, s * f.windowX, y + (.83 + (B ? .0166667 : 0)) / 2, f.front, .77, .83 + (B ? .0166667 : 0), '+z', level + (s > 0 ? 1 : 0));
      for (let j = 0; j < 2; j++) pane(M, s * f.bw / 2, y + .415, f.sideZ[j], .73, .83, s > 0 ? '+x' : '-x', level + j + (B ? 1 : 0));
    }
  }
  for (const s of [-1, 1]) pane(M, s * f.bw * .25, 1.22, f.back, .73, .78, '-z', s > 0 ? 1 : 0);
  roofs(M, f, row, B);
  entrance(M, f, row, B);
  utilities(M, f, B);
  const side = B ? 1 : -1;
  bench(M, side * (f.windowX + .08), f.front + .32);
  plant(M, -side * (f.bw / 2 - .26), f.front + .28, B ? 1.08 : .95, 0, true);
  plant(M, side * (f.bw / 2 - .22), f.front + .26, .73);
  // A wall-mounted road-safety noticeboard and readable upper-classroom plaques.
  local(f.bw / 2, 1.16, f.cz, '+x', () => {
    box(M.signBacking, 0, 0, .04, .67, .51, .08);
    atlas(M.labels, 0, 0, .087, .61, .458, '+z', [B ? 128 : 0, 120, 128, 96]);
  });
  if (B) {
    box(M.signBacking, 0, 3.23, f.front + .025, .76, .21, .05);
    atlas(M.labels, 0, 3.23, f.front + .056, .70, .18, '+z', [128, 80, 128, 40]);
    local(f.bw / 2, 2.56, f.cz, '+x', () => {
      box(M.signBacking, 0, 0, .026, .66, .22, .052);
      atlas(M.labels, 0, 0, .058, .60, .18, '+z', [0, 80, 128, 40]);
    });
  } else {
    const x = f.windowX, y = .73 + f.floor - .11;
    for (const s of [-1, 1]) box(M.steel, x + s * .20, y - .035, f.front + .07, .035, .07, .14);
    box(M.pot, x, y, f.front + .11, .57, .12, .14);
    box(M.dark, x, y + .063, f.front + .11, .51, .008, .10);
    for (let i = 0; i < 3; i++) {
      const xx = x + (i - 1) * .16;
      box(M.leaf, xx, y + .10, f.front + .11, .013, .08, .013);
      foliage(M.leafLight, xx, y + .12, f.front + .11, .085, .065, .065);
      foliage(M.flower, xx, y + .18, f.front + .12, .045, .04, .04);
    }
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
