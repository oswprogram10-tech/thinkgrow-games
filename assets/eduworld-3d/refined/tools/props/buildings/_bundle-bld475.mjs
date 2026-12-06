import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld475-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Measured from the original: the upstairs facade steps back 0.35 m; the porch stays open.
function form(row) {
  const bw = row.w - .4, lowerD = row.d - .98, upperD = row.d - 1.28;
  const front = row.d / 2 - .73, upperFront = front - .35;
  return { bw, lowerD, upperD, front, back: front - lowerD,
    upperFront, upperBack: upperFront - upperD,
    lowerZ: front - lowerD / 2, upperZ: upperFront - upperD / 2,
    left: -bw / 2, right: bw / 2, roofY: row.h - .28 };
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 256);
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...normal);
      normals.push(...normal.map(v => v / length)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function window(M, x, y, z, w, h, angle, scene, shop = false) {
  local(x, y, z, angle, () => {
    const gw = w - .13, gh = h - .13;
    // A solid, flat original-colour pane, with a different depth for every front layer.
    box(M.glass, 0, 0, .071, gw, gh, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .11);
      box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .11);
    }
    atlas(shop ? M.shopArt : M.roomArt, 0, 0, .093, gw, gh,
      [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128]);
    box(M.trim, 0, 0, .108, .035, gh, .024);
    box(M.trim, 0, -.0475, .108, gw, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function structure(M, f, row) {
  box(M.stone, 0, .08, f.lowerZ, f.bw + .08, .16, f.lowerD + .08);
  // Sparse subdivisions localize the bake at edges without adding any wall or roof texture.
  box(M.lower, 0, .985, f.lowerZ, f.bw, 1.65, f.lowerD, { res: .65 });
  box(M.stone, 0, 1.73, f.upperZ, f.bw + .08, .16, f.upperD + .08);
  box(M.cream, 0, (1.81 + f.roofY) / 2, f.upperZ, f.bw, f.roofY - 1.81, f.upperD, { res: .65 });
  box(M.roof, 0, f.roofY + .065, f.upperZ, row.w - .1, .13, f.upperD + .3, { res: 1 });
  // The original roof is completely empty, surrounded by its four separate thin parapets.
  for (const s of [-1, 1]) {
    box(M.cream, s * (row.w / 2 - .05), row.h - .14, f.upperZ, .1, .28, f.upperD + .3);
    box(M.cream, 0, row.h - .14, f.upperZ + s * (f.upperD / 2 + .15), row.w - .1, .28, .1);
  }
}

function shopfront(M, f) {
  for (let i = 0; i < 4; i++) {
    const x = -f.bw * .375 + i * f.bw / 4;
    window(M, x, .835, f.front, 1.25, 1.11, 0, i, true);
    box(M.canopy, x, 1.5, f.front + .13, 1.63, .2, .15);
    atlas(M.labels, x, 1.51, f.front + .209, 1.45, .155,
      [i % 2 * 128, 48 + Math.floor(i / 2) * 32, 128, 24]);
    for (let j = 0; j < 5; j++) {
      decal(M.trim, x - .67 + j * .335, 1.419, f.front + .209, .045, .024, '+z');
    }
  }
  roundedBox(M.canopy, -.65, 1.99, f.upperFront + .04, 2.4, .28, .08, .012, soft);
  atlas(M.labels, -.65, 1.99, f.upperFront + .086, 2.3, .23, [0, 0, 256, 40]);
}

function entrance(M, f, row) {
  const x = row.entrance.x;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Shophouse entrance must face +z');
  // The marker is beneath the porch. Its leaf remains on the original house wall, not at the posts.
  const leafZ = f.front + .135;
  for (const s of [-1, 1]) box(M.trim, x + s * .39, .87, f.front + .04, .08, 1.42, .14);
  box(M.trim, x, 1.54, f.front + .04, .7, .08, .14);
  box(M.door, x, .81, leafZ, .7, 1.3, .06);
  for (const s of [-1, 0, 1]) box(M.doorWood, x + s * .21, .81, leafZ + .039, .018, 1.1, .012);
  box(M.brass, x + .21, .82, leafZ + .067, .026, .18, .026);
  for (const y of [.745, .895]) box(M.brass, x + .21, y, leafZ + .05, .028, .025, .04);
  atlas(M.labels, x, 1.23, leafZ + .049, .36, .12, [0, 112, 96, 32]);
  box(M.stone, x, .04, f.front + .29, 1.22, .08, .5);
  box(M.trim, x, .12, f.front + .18, .85, .08, .28);
  box(M.mat, x, .085, f.front + .405, .68, .01, .19);
  box(M.canopy, x, 1.69, row.d / 2 - .36, 1.3, .1, .72);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .47, .82, row.d / 2 - .13, .065, 1.64, .065);
  }
  const ax = f.right - .13;
  box(M.metal, ax, 1.31, f.front + .045, .12, .17, .09);
  box(M.light, ax, 1.31, f.front + .097, .08, .115, .014);
  box(M.canopy, ax, 1.06, f.front + .025, .21, .12, .05);
  atlas(M.labels, ax, 1.06, f.front + .055, .185, .09, [100, 112, 72, 32]);
  roundedBox(M.pot, ax, .72, f.front + .045, .18, .22, .09, .012, soft);
  atlas(M.labels, ax, .72, f.front + .096, .15, .065, [176, 112, 80, 32]);
  box(M.metal, ax, .775, f.front + .099, .12, .014, .012);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .105 * scale, z, .115 * scale, .21 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .209 * scale, z, .125 * scale, .026 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .226 * scale, z, .102 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .30 * scale, z, .02, .16 * scale, .02);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .045 * scale, (.35 + i * .04) * scale,
      z + Math.sin(a) * .04 * scale, .105 * scale, .12 * scale, .09 * scale);
  }
}

function flowerBox(M, x, z) {
  for (const s of [-1, 1]) box(M.metal, x + s * .2, 2.12, z + .08, .028, .17, .16);
  box(M.pot, x, 2.13, z + .15, .59, .13, .19);
  box(M.soil, x, 2.199, z + .15, .54, .008, .14);
  for (let i = -1; i <= 1; i++) {
    foliage(i ? M.leaf : M.leafLight, x + i * .17, 2.25, z + .15, .09, .065, .075);
    cylinder(M.flower, x + i * .17, 2.315, z + .15, .033, .018, { seg: 6, res: 8 });
  }
}

function street(M, f) {
  const x = -2.57, z = f.front + .435;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .38, .145, z, .045, .29, .25);
    box(M.metal, x + s * .38, .425, z - .095, .035, .31, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .3125, z - .09 + i * .085, 1.1, .045, .066);
  for (const y of [.43, .535]) box(M.wood, x, y, z - .095, 1.1, .075, .035);
  plant(M, -1.72, f.front + .445, .86);
  plant(M, 1.5, f.front + .455, 1);
  // A real hinged A-board: paired legs meet the floor and the printed face has its own offset.
  const bx = -.25, bz = f.front + .45, a = 12 * Math.PI / 180;
  const hingeY = .6 * Math.cos(a) + .0175 * Math.sin(a), hinge = [bx, hingeY, bz];
  for (const s of [-1, 1]) for (const side of [-1, 1]) {
    const leg = box(M.wood, bx + s * .22, hingeY - .3, bz, .035, .6, .035);
    transform(leg, { rotX: side * 12, about: hinge });
  }
  box(M.wood, bx, hingeY + .01, bz, .49, .035, .06);
  const board = roundedBox(M.wood, bx, hingeY - .26, bz + .04, .46, .46, .045, .012, soft);
  const print = atlas(M.labels, bx, hingeY - .26, bz + .068, .405, .405, [0, 152, 112, 104]);
  for (const p of [board, print]) transform(p, { rotX: -12, about: hinge });
  const cx = .71, cz = f.front + .45;
  box(M.wood, cx, .0225, cz, .46, .045, .26);
  for (const s of [-1, 1]) {
    box(M.wood, cx + s * .2125, .1425, cz, .035, .195, .26);
    for (const y of [.085, .2]) box(M.wood, cx, y, cz + s * .12, .39, .055, .02);
  }
  for (let i = 0; i < 4; i++) {
    const h = .27 + i % 2 * .04;
    box(i % 2 ? M.paper : M.flower, .55 + i * .105, .045 + h / 2, cz, .073, h, .19);
    box(M.trim, .55 + i * .105, .045 + h * .72, cz + .099, .045, .014, .008);
  }
}

function utilities(M, f) {
  local(f.right, 1.03, -.65, 90, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .23, -.235, .09, .035, .035, .18);
      box(M.metal, s * .23, -.165, .023, .035, .14, .045);
    }
    roundedBox(M.trim, 0, 0, .09, .65, .42, .18, .023, soft);
    cylinder(M.metal, -.12, 0, .182, .142, .008, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.12, 0, .19, .045, .008, { axis: 'z', seg: 8, res: 8 });
    for (const s of [-1, 1]) {
      box(M.steel, -.12 + s * .14, 0, .187, .018, .28, .024);
      box(M.steel, -.12, s * .14, .187, .28, .018, .024);
    }
    for (let i = -2; i <= 2; i++) box(M.steel, -.12, i * .045, .192, .276, .012, .008);
    for (let i = -2; i <= 2; i++) box(M.metal, .225, i * .05, .186, .12, .013, .012);
    box(M.pipe, .3, -.35, .033, .04, .3, .04);
  });
  for (const x of [f.left + .19, f.right - .19]) {
    const top = f.roofY - .045, z = f.upperBack - .045;
    cylinder(M.pipe, x, (top + .12) / 2, z, .028, top - .12, { seg: 8, res: 8 });
    box(M.pipe, x, top - .025, f.upperBack - .025, .056, .056, .09);
    for (const y of [.38, 1.8, 3.19]) {
      const wall = y < 1.81 ? f.back : f.upperBack;
      box(M.metal, x, y, (wall + z - .028) / 2, .078, .025, wall - z + .028);
    }
    box(M.pipe, x, .12, z - .015, .056, .06, .105);
  }
  for (let i = 0; i < 2; i++) {
    const x = 2.27 + i * .38, z = f.back - .1;
    roundedBox(i ? M.canopy : M.leaf, x, .205, z, .28, .41, .18, .015, soft);
    box(M.metal, x, .426, z, .30, .032, .20);
    atlas(M.labels, x, .26, z - .096, .23, .09, [i ? 188 : 120, 152, 64, 32], '-z');
  }
  box(M.trim, -.7, .98, f.back - .035, .22, .31, .07);
  box(M.metal, -.7, 1.02, f.back - .076, .13, .08, .012);
  box(M.pipe, -.7, .52, f.back - .025, .025, .62, .05);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('cream', [.94, .86, .68, 1]); add('lower', [.41254, .37124, .29177, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('canopy', [.14413, .28744, .34191, 1]);
  add('glass', [.3467, .62396, .55834, 1]); add('door', [.13843, .26225, .22697, 1]);
  add('doorWood', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('labels', [1, 1, 1, 1], { texture: 0 }); add('shopArt', [1, 1, 1, 1], { texture: 1 });
  add('roomArt', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });
  add('metal', rgba(P.charcoal, .44)); add('steel', rgba(P.steel, .55)); add('pipe', rgba(P.teal, .56));
  add('pot', rgba(P.clay, .73)); add('soil', rgba(WOODS.walnut.base, .25));
  add('leaf', rgba(P.sage, .40)); add('leafLight', rgba(P.mint, .60));
  add('flower', rgba(P.peach, .85)); add('paper', rgba(P.butter)); add('light', rgba(P.butter));
  add('mat', rgba(P.teal, .35));
  structure(M, f, row);
  shopfront(M, f);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      window(M, (i - 2) * f.bw / 6, 2.69, side > 0 ? f.upperFront : f.upperBack,
        .79, .9, side > 0 ? 0 : 180, i % 4);
    }
    for (const z of [f.upperZ - .55, f.upperZ + .55]) {
      window(M, side * f.bw / 2, 2.69, z, .73, .9, side * 90, side > 0 ? 1 : 0);
    }
  }
  entrance(M, f, row);
  for (const x of [-f.bw / 3, f.bw / 6]) flowerBox(M, x, f.upperFront);
  street(M, f);
  utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
