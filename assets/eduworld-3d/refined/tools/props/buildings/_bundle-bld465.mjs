import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld465-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 32 };

// Measured from all three original GLBs, including their vertex-colour groups.
// Their catalog depths include the OPEN 72 cm porch, not a forward door box.
function form(row) {
  const kind = Number(row.short.match(/shop-top-(\d+)/)?.[1]);
  if (![1, 2, 3].includes(kind)) throw Error('Unexpected shop-top row');
  const lobby = kind === 2, setback = kind === 3;
  const front = row.d / 2 - .72 - (lobby ? .94 : 0), z = front - 2.25;
  const tw = setback ? 6.2 : row.w - .4, tz = z - (setback ? .35 : 0);
  return { kind, lobby, setback, sw: 7.3, sd: 4.5, z, front, back: z - 2.25,
    tw, td: 3.9, tz, tf: tz + 1.95, tb: tz - 1.95,
    top: row.h - .28, floors: lobby ? 4 : 5, count: setback ? 5 : 6,
    doorWall: lobby ? front + .95 : front,
    canopyBack: row.d / 2 - .72,
    shopX: [-2.7375, -.9125, .9125, 2.7375] };
}

function mesh(material, positions, normals, indices, uvs) {
  const p = { material, positions, normals, indices,
    uvs: uvs || Array(positions.length / 3 * 2).fill(0),
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } };
  allParts().push(p);
  return p;
}

function face(mat, vertices, normal) {
  return mesh(mat, vertices.flat(), vertices.flatMap(() => normal), [0, 1, 2, 0, 2, 3],
    [0, 1, 1, 1, 1, 0, 0, 0]);
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, sheet = [256, 256], facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = [u / sheet[0], (v + b) / sheet[1], (u + a) / sheet[0], (v + b) / sheet[1],
    (u + a) / sheet[0], v / sheet[1], u / sheet[0], v / sheet[1]];
  return p;
}

// Shared corners soften tiny sills and mullions without changing their source
// cross-sections. All visible glass/frame/sign layers have different depths.
function smallBox(mat, x, y, z, w, h, d) {
  const vertices = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]];
  return mesh(mat, vertices.flatMap(v => [x + v[0] * w / 2, y + v[1] * h / 2, z + v[2] * d / 2]),
    vertices.flatMap(v => v.map(n => n / Math.sqrt(3))),
    [0, 1, 2, 0, 2, 3, 5, 4, 7, 5, 7, 6, 1, 5, 6, 1, 6, 2,
      4, 0, 3, 4, 3, 7, 3, 2, 6, 3, 6, 7, 4, 5, 1, 4, 1, 0]);
}

function frame(M, w, h) {
  const a = w / 2, b = h / 2, t = .065, z = .0625, back = -.0125;
  const corners = [[-a, -b, z], [a, -b, z], [a, b, z], [-a, b, z],
    [-a + t, -b + t, z], [a - t, -b + t, z], [a - t, b - t, z], [-a + t, b - t, z]];
  mesh(M.trim, corners.flat(), corners.flatMap(() => [0, 0, 1]),
    [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  face(M.trim, [[-a, -b, back], [-a, -b, z], [-a, b, z], [-a, b, back]], [-1, 0, 0]);
  face(M.trim, [[a, -b, z], [a, -b, back], [a, b, back], [a, b, z]], [1, 0, 0]);
  face(M.trim, [[-a, b, z], [a, b, z], [a, b, back], [-a, b, back]], [0, 1, 0]);
  // The original solid backing is replaced with an actual ring, keeping the
  // same 65 mm border and 75 mm frame depth around a flat, full jade pane.
  face(M.trim, [[-a + t, -b + t, z], [-a + t, -b + t, .018], [-a + t, b - t, .018], [-a + t, b - t, z]], [1, 0, 0]);
  face(M.trim, [[a - t, -b + t, .018], [a - t, -b + t, z], [a - t, b - t, z], [a - t, b - t, .018]], [-1, 0, 0]);
  face(M.trim, [[-a + t, b - t, .018], [-a + t, b - t, z], [a - t, b - t, z], [a - t, b - t, .018]], [0, -1, 0]);
}

function shopGoods(M, w, h, kind) {
  const y = -h / 2 + .18;
  decal(M.wood, 0, y, .056, w - .12, .035, '+z');
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * w * .19;
    if (kind === 0) {
      decal([M.accent, M.butter, M.clay, M.sky][i], x, y + .14, .06, w * .14, .23 - (i % 2) * .04, '+z');
      decal(M.trim, x, y + .18, .064, w * .09, .018, '+z');
    } else if (kind === 1 || kind === 3) {
      decal(kind === 1 ? M.bread : M.leafLight, x, y + .095, .06, w * .15, .12, '+z');
      decal(M.butter, x, y + .12, .064, w * .09, .016, '+z');
    } else {
      decal(M.pot, x, y + .085, .06, .105, .13, '+z');
      decal(M.leaf, x, y + .21, .064, .14, .15, '+z');
      decal(i % 2 ? M.butter : M.flower, x, y + .29, .068, .075, .065, '+z');
    }
  }
}

function window(M, x, y, z, w, h, angle, scene, shop = false) {
  local(x, y, z, angle, () => {
    frame(M, w, h);
    decal(M.glass, 0, 0, .049, w - .13, h - .13, '+z');
    if (shop) shopGoods(M, w - .13, h - .13, scene);
    else if (scene >= 0) atlas(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128],
      0, 0, .053, w - .14, h - .14);
    smallBox(M.trim, 0, 0, .086, .035, h - .13, .024);
    smallBox(M.trim, 0, -.0475, .083, w - .13, .035, .024);
    smallBox(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function parapet(M, y, z, w, d) {
  // Disjoint 10 cm parapet corners; the original roof remains completely bare.
  for (const s of [-1, 1]) {
    box(M.wall, s * w / 2, y + .14, z, .1, .28, d + .1);
    box(M.wall, 0, y + .14, z + s * d / 2, w - .1, .28, .1);
  }
}

function structure(M, f) {
  box(M.stone, 0, .08, f.z, 7.38, .16, 4.58);
  box(M.podium, 0, .985, f.z, f.sw, 1.65, f.sd);
  box(M.stone, 0, 1.73, f.tz, f.tw + .08, .16, 3.98);
  box(M.wall, 0, (1.81 + f.top) / 2, f.tz, f.tw, f.top - 1.81, f.td);
  for (let i = 1; i < f.floors; i++)
    box(M.trim, 0, 1.8125 + i * 1.65, f.tz, f.tw + .09, .075, f.td + .09);
  box(M.roof, 0, f.top + .065, f.tz, f.tw + .3, .13, f.td + .3);
  parapet(M, f.top, f.tz, f.tw + .3, f.td + .3);

  if (f.lobby) {
    // Keep the full projecting SOLID lobby, both its flat roof and its own
    // cream parapet. Its separate little entrance porch remains open.
    const z = f.front + .25;
    box(M.stone, 0, .08, z, 2.38, .16, 1.48);
    box(M.trim, 0, .985, z, 2.3, 1.65, 1.4);
    box(M.roof, 0, 1.875, z, 2.6, .13, 1.7);
    parapet(M, 1.81, z, 2.6, 1.7);
    box(M.canopy, 0, 1.94, z, 2.55, .16, 1.65);
    for (const s of [-1, 1]) window(M, s * .805, .955, f.doorWall, .81, 1.15, 0, 0);
  }
}

function windows(M, f) {
  let index = 0;
  for (let floor = 0; floor < f.floors; floor++) {
    const y = 2.69 + floor * 1.65;
    for (const s of [-1, 1]) {
      for (let i = 0; i < f.count; i++) {
        const x = -f.tw / 2 + f.tw * (i + 1) / (f.count + 1);
        const scene = (index++ + f.kind + floor) % 5;
        window(M, x, y, s > 0 ? f.tf : f.tb, .79, .9, s > 0 ? 0 : 180, scene < 4 ? scene : -1);
      }
      for (const dz of [-.65, .65]) {
        const scene = (index++ + floor) % 4;
        window(M, s * f.tw / 2, y, f.tz + dz, .73, .9, s * 90, scene);
      }
    }
  }
}

function storefront(M, f) {
  for (let i = 0; i < 4; i++) {
    const x = f.shopX[i];
    window(M, x, .835, f.front, 1.298, 1.11, 0, i, true);
    // Four original full-length blue fascias remain separate, not merged into
    // a new front mass. Labels sit 6 mm beyond each fascia face.
    box(M.canopy, x, 1.5, f.front + .03, 1.62, .12, .06);
    box(M.canopy, x, 1.5, f.front + .13, 1.705, .2, .15);
    // Keep Korean letter proportions rather than stretching a short shop name
    // over the entire long fascia. The complete original blue fascia remains.
    atlas(M.sign, [i * 128, 144, 128, 40], x, 1.5, f.front + .211, .64, .17, [512, 256]);
    if (f.lobby) {
      // These are the source's full 75 cm terracotta awnings, at exactly the
      // original height and depth. Only small fabric stripes are new.
      box(M.clay, x, 1.345, f.front + .4, 1.725, .09, .75);
      for (let j = -2; j <= 2; j++) decal(M.canvas, x + j * .28, 1.394, f.front + .4, .065, .74, 'up');
      for (const s of [-1, 1]) {
        smallBox(M.dark, x + s * .63, 1.21, f.front + .015, .03, .14, .03);
        smallBox(M.dark, x + s * .63, 1.28, f.front + .18, .03, .04, .36);
      }
    } else {
      box(M.canopy, x, 1.365, f.front + .21, 1.69, .045, .42);
      for (let j = -2; j <= 2; j++) decal(M.canvas, x + j * .28, 1.391, f.front + .21, .07, .409, 'up');
    }
  }
  if (f.lobby) {
    // Visual pass 2: the forward lobby hid the upper-wall sign in the first
    // street view. Mount its name on the existing front PARAPET FACE, keeping
    // the roof surface, cream border, height and projecting mass unchanged.
    const front = f.front + 1.15;
    box(M.canopy, 0, 1.95, front + .006, 2.40, .22, .012);
    atlas(M.sign, [0, (f.kind - 1) * 48, 512, 48], 0, 1.95, front + .018, 2.35, .19, [512, 256]);
  } else {
    box(M.door, 0, 2.0, f.tf + .035, 3.78, .34, .07);
    atlas(M.sign, [0, (f.kind - 1) * 48, 512, 48], 0, 2.0, f.tf + .077, 3.7, .30, [512, 256]);
  }
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - (row.d / 2 - .08)) > 1e-6)
    throw Error('Unexpected shop-top entrance approach');
  const wall = f.doorWall, door = wall + .155;
  // The marker is the approach under the canopy. As in the original, the leaf
  // stays back in the house/lobby wall, with no porch sides or vestibule box.
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .45, .87, wall + .06, .08, 1.42, .12);
    box(M.trim, x + s * .53, .82, z - .05, .065, 1.64, .065);
  }
  box(M.trim, x, 1.54, wall + .06, .82, .08, .12);
  box(M.door, x, .81, door - .03, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, door + .009, .018, 1.1, .012);
  box(M.brass, x + .24, .84, door + .046, .026, .18, .026);
  for (const y of [.77, .91]) box(M.brass, x + .24, y, door + .028, .026, .02, .055);
  box(M.glass, x, 1.48, door - .012, .78, .045, .018);
  atlas(M.labels, [0, 224, 256, 32], x, 1.25, door + .018, .56, .075);
  box(M.stone, x, .04, wall + .28, 1.34, .08, .5);
  box(M.trim, x, .12, wall + .19, 1.14, .08, .32);
  box(M.dark, x, .164, wall + .20, .74, .008, .22);
  box(M.canopy, x, 1.69, f.canopyBack + .36, 1.42, .10, .72);
  for (const dx of [-.48, -.24, 0, .24, .48])
    decal(M.canvas, x + dx, 1.744, f.canopyBack + .36, .025, .70, 'up');

  // A warm light sits on the solid door header, directly under the OPEN porch.
  box(M.dark, x, 1.585, wall + .12, .20, .055, .04);
  box(M.lamp, x, 1.585, wall + .145, .15, .035, .014);
  box(M.dark, x, 1.62, wall + .12, .23, .015, .07);
  const px = f.lobby ? .92 : -1.825, py = f.lobby ? 1.665 : 1.22;
  box(M.door, x + px, py, wall + .025, .28, .14, .05);
  atlas(M.sign, [(f.kind - 1) * 128, 224, 128, 32], x + px, py, wall + .056, .25, .12, [512, 256]);
  // Solid shop pier on 001/003; solid lobby SIDE wall on 002. Neither the
  // address hardware nor the mailboxes are mounted through window glass.
  local(f.lobby ? 1.15 : x + px, 0, f.lobby ? f.front + .25 : wall, f.lobby ? 90 : 0, () => {
    const y = f.lobby ? 1.13 : .90;
    box(M.brass, 0, y, .044, .24, .24, .088);
    box(M.dark, 0, y + .06, .094, .17, .018, .012);
    atlas(M.labels, [192, 128, 64, 32], 0, y - .03, .095, .21, .085);
  });
  atlas(M.labels, [0, 0, 85, 32], f.shopX[0], 1.15, f.front + .072, .36, .12);
}

function foliage(mat, x, y, z, w, h, d) {
  const p = [[0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1], [0, 1, 0]];
  mesh(mat, p.flatMap(v => [x + v[0] * w / 2, y + v[1] * h / 2, z + v[2] * d / 2]),
    p.flat(), [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4]);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 32 });
  cylinder(M.pot, x, .246 * scale, z, .153 * scale, .03 * scale, { seg: 8, res: 32 });
  decal(M.soil, x, .263 * scale, z, .22 * scale, .22 * scale, 'up');
  for (const s of [-1, 0, 1]) {
    foliage(s ? M.leaf : M.leafLight, x + s * .075 * scale, (.4 + (s === 0 ? .08 : 0)) * scale, z,
      .22 * scale, .33 * scale, .21 * scale);
    smallBox(s === 0 ? M.flower : M.butter, x + s * .075 * scale, (.55 + (s === 0 ? .08 : 0)) * scale,
      z + .01, .05 * scale, .05 * scale, .05 * scale);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .19, z, .05, .38, .28);
    box(M.dark, x + s * width * .35, .49, z - .12, .035, .33, .035);
  }
  for (let i = -1; i <= 1; i++) box(M.wood, x, .405, z + i * .10, width, .05, .08, { uv: .8 });
  for (const y of [.52, .64]) box(M.wood, x, y, z - .12, width, .08, .035, { uv: .8 });
}

function board(M, x, z) {
  const y = .35 * Math.cos(11 * Math.PI / 180) + .0175 * Math.sin(11 * Math.PI / 180);
  const first = allParts().length;
  box(M.wood, x, y, z + .055, .44, .70, .035);
  atlas(M.labels, [128, 32, 128, 88], x, y + .025, z + .079, .38, .48);
  for (const p of allParts().slice(first)) transform(p, { rotX: -11, about: [x, y, z + .055] });
  const rear = box(M.wood, x, y, z - .055, .44, .70, .035);
  transform(rear, { rotX: 11, about: [x, y, z - .055] });
  box(M.brass, x, y + .35 * Math.cos(11 * Math.PI / 180) - .0075, z, .46, .025, .06);
}

function flowerBox(M, f, x, floor) {
  const y = 2.10 + floor * 1.65, z = f.tf + .18;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .23, y - .045, f.tf + .10, .025, .16, .20);
  }
  smallBox(M.accent, x, y, z, .72, .14, .19);
  decal(M.soil, x, y + .073, z, .66, .14, 'up');
  for (const s of [-1, 0, 1]) {
    foliage(M.leafLight, x + s * .21, y + .14, z, .23, .15, .18);
    smallBox(s === 0 ? M.butter : M.flower, x + s * .21, y + .21, z + .02, .055, .045, .055);
  }
}

function aircon(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .21, -.09, .0175, .03, .26, .035);
      box(M.dark, s * .21, -.22, .08, .03, .026, .16);
    }
    roundedBox(M.steel, 0, -.025, .09, .68, .36, .14, .014, soft);
    atlas(M.labels, [0, 128, 96, 80], -.14, -.025, .167, .31, .30);
    atlas(M.labels, [96, 128, 96, 80], .205, -.025, .168, .20, .29);
    box(M.pipe, .365, -.23, .02, .025, .42, .04);
    box(M.pipe, .29, -.44, .02, .175, .025, .04);
  });
}

function utilities(M, f) {
  aircon(M, f.tw / 2, 3.58, f.tz, 90);
  aircon(M, -.95, 5.19, f.tb, 180);
  for (const x of [-f.tw / 2 + .14, f.tw / 2 - .14]) {
    // Continuous rear elevation pipe, held on stand-off brackets where the
    // residential wall retreats from the podium. No pipe lies on a roof/ledge.
    const top = f.top - .045, bottom = .12, z = Math.min(f.back, f.tb) - .012;
    cylinder(M.pipe, x, (top + bottom) / 2, z, .026, top - bottom, { seg: 8, res: 32 });
    for (let y = .35; y < top; y += 1.65) {
      const wall = y < 1.81 ? f.back : f.tb;
      box(M.dark, x, y, (wall + z) / 2, .075, .025, wall - z + .026);
    }
    box(M.pipe, x, top - .015, (f.tb + z) / 2, .052, .04, f.tb - z + .026);
    box(M.dark, x, .03, z + .004, .12, .06, .06);
  }
  // Wall-mounted service meter fits within the existing foundation's rear edge.
  box(M.steel, 1.85, 1.03, f.back - .014, .31, .46, .028);
  local(1.85, 1.03, f.back - .029, 180, () => {
    decal(M.dark, 0, .08, .002, .22, .12, '+z');
    decal(M.trim, 0, .08, .005, .16, .065, '+z');
  });
  for (const x of [-2.75, 2.75]) {
    smallBox(M.stone, x, .5, f.back - .009, .018, .48, .018);
  }
}

function street(M, f) {
  const z = f.front + (f.lobby ? 1.12 : .46);
  plant(M, -3.32, z - .04, f.kind === 1 ? 1.02 : .88);
  plant(M, f.lobby ? 1.65 : .92, z - .08, .73);
  bench(M, f.lobby ? 2.62 : 1.97, z, f.lobby ? 1.13 : 1.05);
  board(M, -2.14, z + .015);
  const cx = f.lobby ? -1.48 : -1.15, cz = f.front + (f.lobby ? 1.09 : .35);
  box(M.wood, cx, .09, cz, .43, .18, .28, { uv: .7 });
  for (const yy of [.065, .125]) decal(M.dark, cx, yy, cz + .146, .35, .012, '+z');
  for (const s of [-1, 0, 1]) {
    if (f.kind === 1) {
      smallBox([M.clay, M.butter, M.accent][s + 1], cx + s * .105, .265, cz, .075, .23 + s * .025, .15);
      decal(M.trim, cx + s * .105, .28, cz + .081, .045, .016, '+z');
    } else if (f.lobby) {
      smallBox(M.bread, cx + s * .115, .23, cz, .10, .12, .20);
      decal(M.butter, cx + s * .115, .294, cz, .055, .12, 'up');
    } else {
      foliage(s ? M.leafLight : M.flower, cx + s * .115, .24, cz, .13, .14, .14);
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = 3.39 - i * .37, bz = f.front + (f.lobby ? 1.43 : .37);
    smallBox(i ? M.accent : M.door, x, .225, bz, .28, .45, .24);
    smallBox(M.dark, x, .466, bz, .30, .032, .26);
    atlas(M.labels, [85 + i * 85, 0, 85, 32], x, .28, bz + .127, .23, .09);
    smallBox(M.dark, x, .51, bz + .04, .10, .05, .02);
  }
  const wx = f.tw * (f.setback ? 1 / 3 : 5 / 14);
  flowerBox(M, f, -wx, f.setback ? 1 : 0);
  flowerBox(M, f, wx, f.lobby ? 1 : 0);
}

function exactBounds(row) {
  const parts = allParts();
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k]));
    const max = Math.max(...parts.map(p => p.box.max[k]));
    // Coplanar decals carry a 1 mm conservative box in kit.mjs. They may extend
    // that culling box, but their real coordinates must stay in the envelope.
    const pmin = Math.min(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k)));
    const pmax = Math.max(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k)));
    if (Math.abs(pmin - lo[k]) > 1e-6 || Math.abs(pmax - hi[k]) > 1e-6)
      throw Error(`${row.short}: bounds ${k}: ${pmin} .. ${pmax}, expected ${lo[k]} .. ${hi[k]} (boxes ${min} .. ${max})`);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds 10000`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .7, 1], [.95, .865, .67, 1]][f.kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('podium', [.41254, .37124, .29177, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('clay', [.48515, .15896, .08866, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.085, .22, .29, 1], [.25, .17, .105, 1]][f.kind - 1]);
  add('accent', rgba([P.teal, P.navy, P.sage][f.kind - 1], .58));
  add('dark', rgba(P.charcoal, .38)); add('steel', rgba(P.steel, .55));
  add('brass', [.65837, .43966, .14703, 1]); add('pipe', rgba(P.sand, .70));
  add('canvas', rgba(f.lobby ? P.butter : P.cream, .91));
  add('pot', [.48515, .15896, .08866, 1]); add('soil', rgba(WOODS.walnut.base, .2));
  add('leaf', [.15, .32, .105, 1]); add('leafLight', rgba(P.sage, .62));
  add('flower', rgba(f.kind === 2 ? P.lilac : P.blush));
  add('butter', rgba(P.butter, .85)); add('sky', rgba(P.sky, .8));
  add('bread', rgba(WOODS.oak.base, .82)); add('lamp', rgba(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('rooms', [1, 1, 1, 1], { texture: 1, alpha: 'mask' });
  add('labels', [1, 1, 1, 1], { texture: 2 });
  add('wood', [1, 1, 1, 1], { texture: 3 });

  structure(M, f);
  windows(M, f);
  storefront(M, f);
  entrance(M, f, row);
  utilities(M, f);
  street(M, f);
  exactBounds(row);
  // Visual pass 1: the .55 default visibly darkened the cream walls, full jade
  // panes and nested slate/parapet. Keep their hues, with the requested .15 bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
