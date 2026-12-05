import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld443-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function face(material, vertices, { cols = 0, rows = 0 } = {}) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...normal), indices = [], points = [];
  if (vertices.length === 4 && cols && rows) {
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      points.push([0, 1, 2].map(k => (1 - v) * ((1 - u) * vertices[0][k] + u * vertices[1][k])
        + v * ((1 - u) * vertices[3][k] + u * vertices[2][k])));
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * (cols + 1) + i;
      indices.push(k, k + 1, k + cols + 2, k, k + cols + 2, k + cols + 1);
    }
  } else {
    points.push(...vertices);
    for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  }
  const part = { material, positions: points.flat(), normals: points.flatMap(() => normal.map(v => v / length)),
    uvs: points.flatMap(v => [v[0] + v[2], v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 256);
  return p;
}

function form(row, kind) {
  const main = kind === 1
    ? { x: 0, z: -.165, w: row.w - .4, d: row.d - .82, eave: 2.08, ridge: row.h - .0683, roofW: row.w, roofD: 3.7 }
    : kind === 2
      ? { x: 0, z: -.25, w: row.w - .5, d: row.d - 1, eave: 2.23, ridge: row.h, roofW: row.w - .1, roofD: 3 }
      : { x: -.825, z: -.3725, w: 3.5, d: 3, eave: 3.58, ridge: row.h - .0683, roofW: 3.9, roofD: 3.4 };
  const wing = kind === 3 ? { x: 1.675, z: .3275, w: 1.8, d: 2.7, eave: 2.08, ridge: 2.88, roofW: 2.2, roofD: 3.1 } : null;
  for (const f of [main, wing].filter(Boolean)) {
    f.front = f.z + f.d / 2; f.back = f.z - f.d / 2;
    f.left = f.x - f.w / 2; f.right = f.x + f.w / 2;
  }
  return { main, wing };
}

function gable(M, f, thatch = false) {
  const xl = f.x - f.roofW / 2, xr = f.x + f.roofW / 2;
  const back = f.z - f.roofD / 2, front = f.z + f.roofD / 2;
  const e = f.eave, r = f.ridge;
  const shadeGrid = { cols: 6, rows: 3 };
  face(M.roof, [[xl, e, front], [xr, e, front], [xr, r, f.z], [xl, r, f.z]], shadeGrid);
  face(M.roof, [[xr, e, back], [xl, e, back], [xl, r, f.z], [xr, r, f.z]], shadeGrid);
  // These solid coloured gable ends belong to the roof, as in the originals.
  face(M.roof, [[xl, e - .1, back], [xl, e - .1, front], [xl, e, front], [xl, r, f.z], [xl, e, back]]);
  face(M.roof, [[xr, e - .1, front], [xr, e - .1, back], [xr, e, back], [xr, r, f.z], [xr, e, front]]);
  for (const z of [back, front]) box(M.roof, f.x, e - .05, z, f.roofW, .12, .09);
  cylinder(M.roof, f.x, r + .0183, f.z, .05, f.roofW, { axis: 'x', seg: 8, res: 8 });
  if (thatch) {
    // Only the first original has these thin horizontal thatch binders.
    for (let i = -4; i <= 4; i++) {
      const t = Math.abs(i) / 4;
      box(M.binder, f.x, r - (r - e) * t + .0275, f.z + i / 4 * f.roofD / 2,
        f.roofW, .025, .025);
    }
  }
}

function hip(M, f) {
  const xl = f.x - f.roofW / 2, xr = f.x + f.roofW / 2;
  const b = f.z - f.roofD / 2, z = f.z + f.roofD / 2, e = f.eave;
  const a = [f.x - f.roofW / 4, f.ridge, f.z], c = [f.x + f.roofW / 4, f.ridge, f.z];
  const shadeGrid = { cols: 6, rows: 3 };
  face(M.roof, [[xl, e, z], [xr, e, z], c, a], shadeGrid);
  face(M.roof, [[xr, e, b], [xl, e, b], a, c], shadeGrid);
  face(M.roof, [[xl, e, b], [xl, e, z], a]);
  face(M.roof, [[xr, e, z], [xr, e, b], c]);
  for (const zz of [b, z]) box(M.roof, f.x, e, zz, f.roofW, .12, .1);
  for (const x of [xl, xr]) box(M.roof, x, e, f.z, .1, .12, f.roofD);
}

function walls(M, f, twoStoreys) {
  box(M.stone, f.x, .1, f.z, f.w + .15, .16, f.d + .15);
  box(M.wall, f.x, (.18 + f.eave) / 2, f.z, f.w, f.eave - .18, f.d, { res: 1 });
  // Original fine rear timber battens, 25 mm wide and 30 mm deep.
  for (let x = f.left; x <= f.right + .001; x += .21) {
    box(M.binder, x, (.18 + f.eave) / 2, f.back - .015, .025, f.eave - .18, .03);
  }
  for (const x of [f.left, f.right]) box(M.post, x, (.18 + f.eave) / 2, f.front + .014, .07, f.eave - .18, .07);
  for (const y of [.21, twoStoreys ? 1.91 : (.18 + f.eave) / 2 + .03, f.eave + .03]) {
    box(M.post, f.x, y, f.front + .025, f.w, .06, .06);
  }
}

function foliage(M, x, y, z, sx = .12, sy = .14, sz = .1, light = false) {
  const vertices = [[x, y + sy, z], [x - sx, y, z], [x, y, z + sz], [x + sx, y, z], [x, y, z - sz], [x, y - sy, z]];
  for (let i = 0; i < 4; i++) {
    const a = i + 1, b = (i + 1) % 4 + 1;
    face(light ? M.leafLight : M.leaf, [vertices[0], vertices[a], vertices[b]]);
    face(light ? M.leafLight : M.leaf, [vertices[5], vertices[b], vertices[a]]);
  }
}

function lattice(mat, x, y, z, w, h, vertical) {
  const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2;
  const back = z - .01, front = z + .01;
  // The concealed back and the ends inside the surround need no extra faces.
  face(mat, [[l, b, front], [r, b, front], [r, t, front], [l, t, front]]);
  if (vertical) {
    face(mat, [[l, b, back], [l, b, front], [l, t, front], [l, t, back]]);
    face(mat, [[r, b, front], [r, b, back], [r, t, back], [r, t, front]]);
  } else {
    face(mat, [[l, t, front], [r, t, front], [r, t, back], [l, t, back]]);
    face(mat, [[l, b, back], [r, b, back], [r, b, front], [l, b, front]]);
  }
}

function window(M, x, y, z, w, h, angle, contents = false) {
  local(x, y, z, angle, () => {
    decal(M.glass, 0, 0, .065, w - .13, h - .13, '+z');
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .035, .065, h, .085);
      box(M.trim, 0, s * (h / 2 - .0325), .035, w - .13, .065, .085);
      decal(M.curtain, s * (w / 2 - .12), 0, .067, .052, h - .16, '+z');
    }
    if (contents) {
      // Shallow room silhouettes sit behind the separate timber lattice.
      decal(M.wood, 0, -h / 2 + .22, .068, w - .19, .028, '+z');
      decal(M.pot, .12, -h / 2 + .28, .069, .09, .09, '+z');
      face(M.leaf, [[.12, -h / 2 + .31, .069], [.19, -h / 2 + .41, .069],
        [.12, -h / 2 + .51, .069], [.05, -h / 2 + .41, .069]]);
      for (let i = 0; i < 2; i++) decal(i ? M.accent : M.clay, -.16 + i * .075, -h / 2 + .31, .069, .055, .15, '+z');
    }
    for (const t of [-.25, 0, .25]) lattice(M.binder, t * (w - .13), 0, .08, .025, h - .13, true);
    for (const t of [-.25, 0, .25]) lattice(M.binder, 0, t * (h - .13), .082, w - .13, .022, false);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function windows(M, f, twoStoreys, wing) {
  if (!wing) {
    for (const y of twoStoreys ? [1.185, 2.885] : [1.185]) {
      for (const s of [-1, 1]) window(M, f.x + s * f.w * .28, y, f.front, .77, .91, 0, true);
    }
  }
  for (const y of twoStoreys ? [1.145, 2.845] : [1.145]) {
    for (const s of [-1, 1]) for (const t of [-.27, .27]) {
      window(M, f.x + s * f.w / 2, y, f.z + t * f.d, Math.max(.65, Math.min(.73, f.d * .25)), .83, s * 90);
    }
  }
  for (const s of [-1, 1]) window(M, f.x + s * f.w * .25, 1.22, f.back, wing ? .472 : .73, .78, 180, true);
}

function door(M, x, z, width = .72, angle = 0, floor = .18) {
  local(x, 0, z, angle, () => {
    box(M.door, 0, floor + .7, -.038, width, 1.4, .06);
    for (const s of [-1, 1]) box(M.trim, s * (width / 2 + .04), floor + .76, -.04, .08, 1.52, .08);
    box(M.trim, 0, floor + 1.48, -.04, width, .08, .08);
    for (const s of [-1, 0, 1]) box(M.binder, s * width * .3, floor + .7, -.004, .018, 1.2, .012);
    box(M.brass, width * .31, floor + .74, .015, .028, .17, .028);
    for (const y of [floor + .67, floor + .81]) box(M.brass, width * .31, y, .006, .028, .025, .03);
    box(M.trim, 0, floor - .018, -.035, width + .08, .035, .07);
  });
}

function awning(M, x, back, front, w, rearY, frontY) {
  const d = front - back, len = Math.hypot(d, rearY - frontY), angle = Math.atan2(rearY - frontY, d) * 180 / Math.PI;
  const count = 9;
  for (let i = 0; i < count; i++) {
    const p = box(i % 2 ? M.canvas : M.accent, x - w / 2 + (i + .5) * w / count,
      0, 0, w / count, .035, len);
    transform(p, { rotX: angle, move: [0, (rearY + frontY) / 2, (back + front) / 2] });
    box(i % 2 ? M.canvas : M.accent, x - w / 2 + (i + .5) * w / count, frontY - .05, front - .012, w / count, .1, .025);
  }
}

function canopyBrace(M, x, back, front, rearY, frontY) {
  const dy = frontY - rearY, dz = front - back;
  const p = box(M.timber, 0, 0, 0, .035, .035, Math.hypot(dy, dz));
  transform(p, { rotX: -Math.atan2(dy, dz) * 180 / Math.PI,
    move: [x, (rearY + frontY) / 2, (back + front) / 2] });
}

function porch(M, f, row, kind) {
  const edge = row.d / 2, x = row.entrance.x;
  const deckW = kind === 1 ? 3.2 : kind === 2 ? 4.5 : .98;
  const deckBack = kind === 1 ? 1.41 : kind === 2 ? 1 : f.front;
  const deckX = kind === 3 ? x : 0;
  box(M.wood, deckX, .115, (deckBack + edge) / 2, deckW, .13, edge - deckBack);
  for (let i = 0; i < 3; i++) {
    const z = deckBack + (i + 1) * (edge - deckBack) / 4;
    box(M.binder, deckX, .181, z, deckW, .004, .008);
  }
  // Entrance markers are 100 mm outside the catalog bounds. The door faces them from the exact footprint edge.
  // Dark timber returns attach the door to the original house; there is no glass vestibule.
  const doorZ = edge - .04;
  for (const s of [-1, 1]) box(M.door, x + s * .4, .94, (f.front + doorZ - .08) / 2,
    .08, 1.52, doorZ - .08 - f.front);
  box(M.door, x, 1.66, (f.front + doorZ - .085) / 2, .88, .08, doorZ - .085 - f.front);
  door(M, x, doorZ);
  box(M.stone, x, .035, edge - .16, .94, .07, .32);
  box(M.trim, x, .11, edge - .18, .84, .08, .28);
  box(M.dark, x, .158, edge - .16, .6, .015, .21);
  if (kind < 3) {
    const postX = kind === 1 ? 1.5 : 2.15, postZ = kind === 1 ? 1.98 : 1.72;
    for (const s of [-1, 1]) box(M.timber, s * postX, 1.03, postZ, .09, 1.7, .09);
    box(M.timber, 0, 1.86, postZ, 2 * postX + .09, .04, .055);
    awning(M, 0, f.front - .012, edge - .045, deckW, kind === 1 ? 1.98 : 2.1, 1.88);
    for (const s of [-1, 1]) canopyBrace(M, s * postX, postZ - .15, postZ, 1.88, 1.67);
  } else {
    awning(M, x, f.front - .012, edge - .045, 1.04, 1.95, 1.87);
    for (const s of [-1, 1]) canopyBrace(M, x + s * .49, f.front - .005, edge - .12, 1.57, 1.861);
    // The original wing retains its own second door and stone stair.
    const wingFront = 1.6775, wingDoor = 1.88;
    for (const s of [-1, 1]) box(M.door, 1.675 + s * .31, .94, (wingFront + wingDoor - .08) / 2,
      .08, 1.52, wingDoor - .08 - wingFront);
    box(M.door, 1.675, 1.66, (wingFront + wingDoor - .085) / 2, .7, .08, wingDoor - .085 - wingFront);
    door(M, 1.675, 1.88, .54);
    box(M.stone, 1.675, .15, 1.8125, .7, .06, .27);
    box(M.stone, 1.675, .04, 1.8575, .9, .08, .28);
    box(M.stone, 1.675, .1, 1.9775, .9, .08, .28);
  }
  const signW = kind === 3 ? 1.6 : 2.05;
  box(M.timber, x, 1.78, edge - .027, signW + .05, .275, .045);
  atlas(M.print, [0, (kind - 1) * 48, 256, 48], x, 1.78, edge - .0025, signW, .24);
  // Number plate, mailbox and warm entrance lantern all have brackets touching the returned jambs.
  box(M.accent, x - .52, 1.34, doorZ - .035, .27, .15, .07);
  atlas(M.print, [(kind - 1) * 80, 145, 80, 32], x - .52, 1.34, doorZ + .003, .245, .125);
  box(M.dark, x + .5, 1.38, doorZ - .035, .16, .23, .07);
  box(M.lamp, x + .5, 1.38, doorZ + .004, .105, .15, .01);
  box(M.dark, x + .5, 1.51, doorZ - .025, .19, .035, .1);
  box(M.accent, x - .55, .94, doorZ - .03, .25, .26, .08);
  box(M.dark, x - .55, 1.035, doorZ + .013, .17, .018, .008);
  atlas(M.print, [0, 176, 128, 32], x - .55, .9, doorZ + .014, .22, .07);
}

function pot(M, x, z, floor = .18, scale = 1) {
  cylinder(M.pot, x, floor + .11 * scale, z, .12 * scale, .22 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .22 * scale, z, .135 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .241 * scale, z, .11 * scale, .008, { seg: 8, res: 8 });
  box(M.timber, x, floor + .36 * scale, z, .02, .26 * scale, .02);
  for (let i = 0; i < 3; i++) foliage(M, x + Math.sin(i * 2.4) * .05 * scale,
    floor + (.4 + i * .08) * scale, z + Math.cos(i * 2.4) * .04 * scale, .13 * scale, .14 * scale, .1 * scale, i === 1);
}

function bench(M, x, z, w = .95, floor = .18) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .34, floor + .18, z, .05, .36, .25);
    box(M.dark, x + s * w * .34, floor + .5, z - .1, .04, .35, .04);
  }
  for (let i = -1; i <= 1; i++) box(M.wood, x, floor + .39, z + i * .085, w, .05, .073);
  for (const y of [.56, .66]) box(M.wood, x, floor + y, z - .11, w, .065, .04);
}

function flowerBox(M, x, y, z) {
  for (const s of [-1, 1]) box(M.dark, x + s * .21, y - .06, z + .065, .03, .16, .13);
  box(M.wood, x, y, z + .13, .63, .16, .18);
  box(M.soil, x, y + .083, z + .13, .58, .009, .13);
  for (let i = -1; i <= 1; i++) {
    foliage(M, x + i * .18, y + .16, z + .13, .1, .085, .065, i === 0);
    cylinder(M.flower, x + i * .18, y + .245, z + .13, .038, .035, { seg: 6, res: 8 });
  }
}

function utilities(M, f, kind) {
  // Compact wall-mounted condenser and visible L brackets, wholly under the eaves.
  local(f.left, 1.78, f.z, -90, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .22, -.23, .09, .035, .035, .18);
      box(M.dark, s * .22, -.15, .018, .035, .19, .035);
    }
    roundedBox(M.trim, 0, 0, .075, .63, .4, .15, .018, soft);
    cylinder(M.dark, -.115, 0, .158, .135, .015, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.115, 0, .171, .04, .01, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.115, i * .043, .181, .23, .01, .01);
    for (let i = -2; i <= 2; i++) box(M.pipe, .19, i * .05, .154, .13, .012, .01);
    box(M.trim, .35, -.29, .022, .035, .39, .044);
  });
  // Wall pipes end below the eave; nothing is installed on a roof.
  for (const x of [f.left + .09, f.right - .09]) {
    cylinder(M.pipe, x, (f.eave + .18) / 2 - .07, f.back - .07, .027, f.eave - .32, { seg: 8, res: 8 });
    for (const y of [.4, 1.55, f.eave - .2]) box(M.dark, x, y, f.back - .046, .07, .024, .093);
    box(M.pipe, x, .12, f.back - .095, .055, .065, .11);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.x + .18 + i * .3, z = f.back - .13;
    roundedBox(i ? M.accent : M.clay, x, .22, z, .245, .44, .18, .017, soft);
    box(M.dark, x, .452, z, .26, .035, .2);
    atlas(M.print, [128, 176, 128, 32], x, .29, z - .103, .21, .07, '-z');
  }
}

function details(M, f, row, kind) {
  const z = kind === 1 ? 1.8 : kind === 2 ? 1.5 : 1.36;
  const x = kind === 3 ? -1.82 : -1.05;
  bench(M, x, z, kind === 2 ? 1.15 : .95, kind === 3 ? 0 : .18);
  if (kind < 3) {
    pot(M, kind === 1 ? 1.15 : 1.65, z, .18, .9);
    pot(M, kind === 1 ? -1.36 : -1.95, z - .03, .18, .7);
  } else {
    pot(M, -.94, 1.78, 0, .9);
    pot(M, 2.43, 1.86, 0, .85);
    for (const s of [-1, 1]) flowerBox(M, f.x + s * f.w * .28, 2.25, f.front);
  }
  utilities(M, f, kind);
}

function checkBounds(row) {
  const p = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...p.map(p => p.box.min[k])), max = Math.max(...p.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`Minka exact bounds axis ${k}: ${min} .. ${max}, target ${target[k]}`);
    }
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Minka point budget exceeded: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/00([123])$/)?.[1]);
  if (!kind || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected minka row');
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('roof', kind === 3 ? [.12214, .17789, .20156, 1] : [.624, .4452, .1812, 1]);
  add('binder', [.61721, .40198, .16513, 1]);
  add('post', [.18447, .08228, .04231, 1]);
  add('timber', [.31399, .13563, .06301, 1]);
  add('door', kind === 2 ? [.29, .115, .045, 1] : [.31399, .13563, .06301, 1]);
  add('glass', [.89627, .807, .5972, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 1 });
  add('accent', rgba(kind === 3 ? P.navy : kind === 2 ? P.clay : P.sage, kind === 2 ? .49 : .43));
  add('canvas', rgba(P.cream)); add('curtain', rgba(P.ivory));
  add('dark', rgba(P.charcoal, .35)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .42));
  add('lamp', rgba(P.butter)); add('pot', rgba(P.clay, .68)); add('clay', rgba(WOODS.walnut.base, .65));
  add('soil', rgba(WOODS.walnut.base, .22)); add('leaf', rgba(P.sage, .32)); add('leafLight', rgba(P.mint, .46));
  add('flower', rgba(kind === 3 ? P.blush : P.butter));
  add('print', [1, 1, 1, 1], { texture: 0 });
  const { main, wing } = form(row, kind);
  walls(M, main, kind === 3);
  if (kind === 2) hip(M, main); else gable(M, main, kind === 1);
  windows(M, main, kind === 3, false);
  if (wing) { walls(M, wing, false); gable(M, wing); windows(M, wing, false, true); }
  porch(M, main, row, kind);
  details(M, main, row, kind);
  checkBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
