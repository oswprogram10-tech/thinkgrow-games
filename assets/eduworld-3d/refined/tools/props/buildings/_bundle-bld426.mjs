import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { artwork } from './_bundle-bld426-art.mjs';

const soft = { seg: 1, res: 20 };
const linear = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];

// Measured source: 3.10 x 3.50 closed masonry body; three storeys;
// flat roof with a 100 mm cream parapet, one chimney, 3.20 x .65 shop canopy.
function form(row) {
  const front = row.d / 2 - .705, d = row.d - .955;
  return { w: row.w - .5, d, z: front - d / 2, front, back: front - d,
    top: row.h - .72, edge: row.d / 2, roofW: row.w - .1, roofD: row.d - .555 };
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, crop, x, y, z, w, h, face = '+z') {
  const p = decal(mat, x, y, z, w, h, face), [u, v, cw, ch] = crop;
  p.uvs = [u / 256, (v + ch) / 256, (u + cw) / 256, (v + ch) / 256,
    (u + cw) / 256, v / 256, u / 256, v / 256];
}

function shell(M, f, row) {
  box(M.stone, 0, .09, f.z, f.w + .15, .18, f.d + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.z, f.w, f.top - .18, f.d);
  // The original five cream string courses remain on the front only.
  for (const y of [.24, 1.19, 2.14, 3.09, 4.04])
    box(M.trim, 0, y, f.front + .075, f.w + .08, .08, .12);
  box(M.roof, 0, f.top + .065, f.z, f.roofW, .13, f.roofD);
  for (const s of [-1, 1]) {
    box(M.parapet, s * (row.w - .1) / 2, f.top + .14, f.z, .1, .28, f.roofD);
    box(M.parapet, 0, f.top + .14, f.z + s * f.roofD / 2, row.w - .1, .28, .1);
  }
  // Keep the chimney's original position, .35 x .40 section and 5.20 m cap.
  box(M.wall, -.7, row.h - .5, f.z - .7, .35, .8, .4);
  box(M.trim, -.7, row.h - .05, f.z - .7, .47, .1, .5);
  // Small vent holes below the original solid cap, not a taller chimney.
  for (const x of [-.79, -.7, -.61])
    decal(M.dark, x, row.h - .16, f.z - .495, .035, .055, '+z');
  for (const y of [row.h - .42, row.h - .28]) {
    decal(M.pot, -.7, y, f.z - .496, .35, .012, '+z');
    decal(M.pot, -.521, y, f.z - .7, .4, .012, '+x');
  }
}

function window(M, x, y, z, w, h, angle, scene = 0) {
  local(x, y, z, angle, () => {
    const k = .065, iw = w - 2 * k, ih = h - 2 * k;
    for (const s of [-1, 1]) {
      box(M.trim, s * (w - k) / 2, 0, .035, k, h, .075);
      box(M.trim, 0, s * (h - k) / 2, .035, iw, k, .075);
    }
    // Original opaque jade. The pane and frame/muntins have distinct depths.
    // Keep the source pane's 36 mm depth: its back meets the frame while its
    // clean front stays 5 mm behind the curtain/detail silhouettes.
    box(M.glass, 0, 0, .077, iw, ih, .036);
    if (scene) {
      for (const s of [-1, 1]) decal(M.curtain, s * (iw / 2 - .02), .012, .1, .035, ih - .025, '+z');
      const base = -ih / 2;
      if (scene === 1) {
        decal(M.wood, -.01, base + .135, .102, iw - .1, .025, '+z');
        decal(M.book, -.12, base + .215, .105, .055, .135, '+z');
        decal(M.butter, -.05, base + .195, .106, .045, .095, '+z');
        decal(M.curtain, .12, base + .24, .104, .12, .13, '+z');
        decal(M.brass, .12, base + .15, .107, .02, .055, '+z');
      } else {
        decal(M.pot, -.13, base + .07, .103, .09, .11, '+z');
        decal(M.leaf, -.13, base + .185, .106, .135, .13, '+z');
        decal(M.wood, .07, base + .09, .103, .18, .025, '+z');
      }
    }
    box(M.trim, 0, 0, .106, .035, ih, .024);
    box(M.trim, 0, -.0475, .108, iw, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function windows(M, f) {
  for (let floor = 0; floor < 3; floor++) {
    const y = 1.145 + floor * (4.3 / 3);
    for (const side of [-1, 1]) {
      for (const z of [f.z - .945, f.z + .945])
        window(M, side * f.w / 2, y, z, .73, .83, side * 90, (floor + (z > 0 ? 1 : 0)) % 3);
      if (floor > 0)
        window(M, side * .868, y + .008333, f.front, .719, .846667, 0, floor === 1 ? 2 : 1);
    }
  }
  for (const s of [-1, 1]) window(M, s * .775, 1.22, f.back, .719, .78, 180, s > 0 ? 1 : 2);
}

function storefront(M, f, row) {
  // Preserve the full-width SOLID olive slab, its full .65 m projection,
  // its 120 mm thickness, and its 1.80 m underside.
  box(M.olive, 0, 1.86, f.edge - .325, row.w - .4, .12, .65);
  for (const s of [-1, 1]) box(M.trim, s * 1.35, .975, f.front + .25, .1, 1.55, .12);
  box(M.trim, 0, .245, f.front + .18, 2.8, .09, .16);
  box(M.trim, 0, 1.685, f.front + .18, 2.8, .07, .16);
  for (const s of [-1, 1]) {
    const x = s * .91, z = f.front + .232;
    box(M.glass, x, .99, z - .012, .82, 1.36, .024);
    label(M.display, [s < 0 ? 0 : 128, 0, 128, 256], x, .99, z + .004, .82, 1.36);
    box(M.trim, s * .505, .99, z + .022, .045, 1.38, .045);
  }

  // The supplied navigation marker is 100 mm beyond the catalog's front edge.
  // Place its centred, outward-facing doorway at that edge, with the original
  // dark green jambs continuing back to the closed storefront.
  const doorFront = f.edge - .05;
  const depth = doorFront - f.front;
  for (const s of [-1, 1]) {
    box(M.door, row.entrance.x + s * .405, .93, f.front + depth / 2, .07, 1.5, depth);
    box(M.trim, row.entrance.x + s * .435, .93, doorFront - .035, .065, 1.5, .07);
  }
  box(M.door, row.entrance.x, 1.645, f.front + depth / 2, .74, .07, depth);
  box(M.trim, row.entrance.x, 1.675, doorFront - .035, .805, .065, .07);
  box(M.door, row.entrance.x, .88, doorFront - .03, .74, 1.4, .06);
  for (const x of [-.216, 0, .216]) box(M.brass, row.entrance.x + x, .88, doorFront + .008, .018, 1.2, .012);
  box(M.brass, row.entrance.x + .21, .89, doorFront + .036, .028, .16, .025);
  for (const y of [.82, .96]) box(M.brass, row.entrance.x + .21, y, doorFront + .02, .028, .018, .04);
  box(M.stone, row.entrance.x, .04, f.edge - .15, 1.04, .08, .3);
  box(M.stone, row.entrance.x, .115, f.edge - .21, .9, .07, .3);
  box(M.dark, row.entrance.x, .153, f.edge - .19, .65, .006, .22);
  box(M.metal, row.entrance.x, 1.78, f.edge - .15, .2, .04, .17);
  box(M.lamp, row.entrance.x, 1.754, f.edge - .15, .145, .012, .12);
  label(M.labels, [130, 2, 124, 52], row.entrance.x, 1.35, doorFront + .017, .31, .13);
  box(M.olive, 0, 2.025, f.edge - .06, 2.84, .21, .045);
  decal(M.sign, 0, 2.025, f.edge - .0325, 2.8, .195, '+z');
  box(M.door, -1.35, 1.5, f.front + .325, .24, .13, .03);
  label(M.labels, [2, 2, 122, 52], -1.35, 1.5, f.front + .345, .22, .11);
  // A small shop card on the glass, below the canopy and separate from the
  // complete building-name board above it.
  label(M.labels, [3, 64, 250, 70], -.91, 1.45, f.front + .245, .59, .165);
}

function foliage(M, x, y, z, radius = .11, material = M.leaf) {
  // A low-poly rounded crown, instead of expensive overlapping rounded boxes.
  const positions = [x, y - radius, z], normals = [0, -1, 0], uvs = [0, 1], indices = [];
  for (let ring = 0; ring < 3; ring++) {
    const latitude = (ring - 1) * Math.PI / 4;
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3, n = [Math.cos(latitude) * Math.cos(a), Math.sin(latitude), Math.cos(latitude) * Math.sin(a)];
      positions.push(x + radius * n[0], y + radius * n[1], z + radius * n[2]);
      normals.push(...n); uvs.push(j / 6, (ring + 1) / 4);
    }
  }
  positions.push(x, y + radius, z); normals.push(0, 1, 0); uvs.push(.5, 0);
  for (let j = 0; j < 6; j++) {
    const next = (j + 1) % 6;
    indices.push(0, 1 + next, 1 + j);
    for (let ring = 0; ring < 2; ring++) {
      const k = 1 + ring * 6;
      indices.push(k + j, k + next, k + 6 + next, k + j, k + 6 + next, k + 6 + j);
    }
    indices.push(13 + j, 13 + next, 19);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - radius, y - radius, z - radius], max: [x + radius, y + radius, z + radius] } });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .115 * scale, z, .12 * scale, .23 * scale, { seg: 8, res: 20 });
  cylinder(M.pot, x, .225 * scale, z, .135 * scale, .035 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, .247 * scale, z, .106 * scale, .009, { seg: 8, res: 20 });
  box(M.wood, x, .35 * scale, z, .018, .22 * scale, .018);
  foliage(M, x - .045 * scale, .42 * scale, z, .13 * scale);
  foliage(M, x + .055 * scale, .55 * scale, z, .105 * scale, M.leafLight);
}

function flowerBox(M, x, y, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .215, y - .045, z + .025, .025, .15, .05);
    box(M.metal, x + s * .215, y - .105, z + .16, .025, .025, .32);
  }
  roundedBox(M.pot, x, y - .045, z + .26, .58, .12, .17, .01, soft);
  box(M.soil, x, y + .017, z + .26, .53, .006, .12);
  for (let i = 0; i < 5; i++) {
    const px = x + (i - 2) * .101;
    box(M.leaf, px, y + .055, z + .26, .012, .075, .012);
    foliage(M, px, y + .088, z + .26, .061, i % 2 ? M.leafLight : M.leaf);
    foliage(M, px + .014, y + .14, z + .28, .026, i % 2 ? M.butter : M.book);
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .245, .18, z, .04, .36, .26);
    box(M.metal, x + s * .245, .42, z - .11, .03, .3, .035);
  }
  for (let i = 0; i < 3; i++) roundedBox(M.wood, x, .365, z - .09 + i * .09, .66, .045, .075, .008, soft);
  for (const y of [.46, .565]) roundedBox(M.wood, x, y, z - .125, .66, .075, .03, .006, soft);
}

function utilities(M, f) {
  for (const s of [-1, 1]) {
    const x = s * (f.w / 2 + .05), z = f.back + .15;
    cylinder(M.metal, x, 2.32, z, .024, 4.28, { seg: 8, res: 20 });
    for (const y of [.38, 1.65, 3.1, 4.35]) box(M.brass, x - s * .025, y, z, .07, .025, .06);
    box(M.metal, x, 4.455, (f.back - .15 + z) / 2, .05, .035, .3);
  }
  // AC in the gap between the original side windows; 210 mm maximum projection.
  local(f.w / 2, 2.1, f.z + .03, 90, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .18, -.19, .105, .035, .03, .21);
      box(M.metal, s * .18, -.12, .02, .035, .18, .04);
    }
    roundedBox(M.trim, 0, 0, .105, .5, .3, .19, .018, soft);
    cylinder(M.metal, -.085, 0, .207, .105, .013, { axis: 'z', seg: 12, res: 20 });
    cylinder(M.steel, -.085, 0, .216, .078, .008, { axis: 'z', seg: 12, res: 20 });
    for (const dx of [-.045, 0, .045]) box(M.metal, -.085 + dx, 0, .224, .012, .15, .01);
    for (const y of [-.07, -.035, 0, .035, .07]) box(M.metal, .145, y, .207, .09, .012, .009);
    cylinder(M.stone, .29, -.36, .04, .015, .75, { seg: 6, res: 20 });
  });
  // Keep the original roof flat and slate. A low wide vent sits on it.
  box(M.metal, .8, f.top + .18, f.z - .65, .5, .1, .35);
  box(M.steel, .8, f.top + .25, f.z - .65, .58, .04, .43);
  for (let i = 0; i < 3; i++) box(M.dark, .8, f.top + .15 + i * .025, f.z - .47, .34, .01, .01);
}

function street(M, f) {
  bench(M, -.99, f.edge - .19);
  plant(M, 1.025, f.edge - .19);
  plant(M, -1.46, f.edge - .195, .72);
  roundedBox(M.olive, 1.435, .205, f.edge - .18, .24, .41, .24, .018, soft);
  roundedBox(M.door, 1.435, .4175, f.edge - .18, .26, .035, .26, .008, soft);
  label(M.labels, [3, 144, 121, 52], 1.435, .28, f.edge - .055, .205, .085);
  // Mailbox on a solid side wall, connected to the masonry.
  local(-f.w / 2, .66, f.front - .2, -90, () => {
    roundedBox(M.pot, 0, 0, .065, .25, .28, .13, .015, soft);
    box(M.dark, 0, .065, .135, .18, .018, .012);
    label(M.labels, [132, 144, 121, 52], 0, -.035, .139, .2, .085);
  });
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => { M[name] = materials.length; materials.push({ name, color, ...extra }); };
  // Main colours are the source's measured linear vertex colours, not the
  // misleading white baseColorFactor of its three packed materials.
  add('wall', [.5089, .2874, .2016, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('parapet', [.94, .86, .68, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('olive', [.2831, .3663, .1812, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', [.1384, .2623, .227, 1]);
  add('brass', linear(P.brass));
  add('metal', linear(P.charcoal));
  add('steel', linear(P.steel));
  add('lamp', linear(P.butter));
  add('curtain', linear(P.cream));
  add('wood', linear(WOODS.oak.base));
  add('pot', linear(P.clay));
  add('leaf', [.14, .3, .115, 1]);
  add('leafLight', [.25, .425, .18, 1]);
  add('soil', [.16, .105, .065, 1]);
  add('dark', [.065, .095, .08, 1]);
  add('book', linear(P.peach));
  add('butter', linear(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('display', [1, 1, 1, 1], { texture: 2 });
  const textures = await artwork(row.name);
  shell(M, f, row);
  windows(M, f);
  storefront(M, f, row);
  utilities(M, f);
  street(M, f);
  flowerBox(M, -.868, 2.105, f.front);
  flowerBox(M, .868, 3.538333, f.front);
  return { materials, textures, bake: { strength: .15 } };
}
