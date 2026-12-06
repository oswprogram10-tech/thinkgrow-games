import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld468-art.mjs';

const STOREY = 1.65;
const soft = { seg: 1, res: 20 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// Plans measured from all three originals, including their 72 cm OPEN porches.
// The entrance is the approach under the canopy, not a forward-shifted door leaf.
function form(row, kind) {
  const entryFront = row.entrance.z - .64;
  if (kind === 1) {
    const w = row.w - .4, d = row.d - 2.02;
    return { kind, w, d, z: -row.d / 2 + .2 + d / 2, floors: 7,
      entryFront, entryW: w * .7, entryD: 1.8,
      entryZ: entryFront - .9, back: -row.d / 2 + .2 };
  }
  if (kind === 2) {
    const w = row.w - .7, d = row.d - 1.22;
    return { kind, w, d, z: entryFront - (d + .3) / 2, floors: 6,
      entryFront, entryW: w + .3, entryD: d + .3,
      entryZ: entryFront - (d + .3) / 2, back: entryFront - d - .3 };
  }
  const w = row.w - .4, d = row.d - 2.42;
  return { kind, w, d, z: -row.d / 2 + .2 + d / 2, floors: 6,
    entryFront, entryW: 2.1, entryD: 2.7,
    entryZ: entryFront - 1.35, back: -row.d / 2 + .2 };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function surface(material, positions, indices, normals) {
  const p = { material, positions, indices, normals,
    uvs: positions.flatMap((_, i) => i % 3 ? [] : [positions[i], positions[i + 1]]),
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } };
  allParts().push(p);
  return p;
}

// A 65 mm border with the source's 75 mm depth, without four overlapping boxes.
// The pane is inset 6 mm. The outer returns meet the plaster, with no coplanar faces.
function frame(material, w, h) {
  const outer = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const inner = outer.map(([x, y]) => [x - Math.sign(x) * .065, y - Math.sign(y) * .065]);
  const positions = [...outer, ...inner].flatMap(([x, y]) => [x, y, .075]);
  const normals = Array.from({ length: 8 }, () => [0, 0, 1]).flat(), indices = [];
  for (const z of [0, .075]) for (const [x, y] of outer) {
    positions.push(x, y, z);
    normals.push(Math.sign(x) * Math.SQRT1_2, Math.sign(y) * Math.SQRT1_2, 0);
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    indices.push(i, j, j + 4, i, j + 4, i + 4);
    indices.push(8 + i, 8 + j, 12 + j, 8 + i, 12 + j, 12 + i);
  }
  surface(material, positions, indices, normals);
}

function sill(material, w, h) {
  const p = box(material, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  // The rear face is buried in the wall. Keep the top, underside, front and both ends.
  p.positions.splice(36, 12); p.normals.splice(36, 12); p.uvs.splice(24, 8);
  p.indices = p.indices.filter((_, i) => i < 18 || i >= 24).map(v => v >= 16 ? v - 4 : v);
}

function leaf(material, x, y, z, rx, ry, rz) {
  // Smooth-normal icosahedra read as rounded shrubs rather than pointed crystals.
  // Shared vertices also recover budget for the original partially hidden windows.
  const t = (1 + Math.sqrt(5)) / 2;
  const vertices = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
    [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const positions = [], normals = [];
  for (const v of vertices) {
    positions.push(x + v[0] / t * rx, y + v[1] / t * ry, z + v[2] / t * rz);
    const n = [v[0] / rx, v[1] / ry, v[2] / rz], length = Math.hypot(...n);
    normals.push(...n.map(c => c / length));
  }
  const indices = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4,
    11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9,
    4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  surface(material, positions, indices, normals);
}

function room(M, w, h, style) {
  const bottom = -h / 2;
  // Opaque jade source glass stays flat jade; shallow, muted silhouettes suggest rooms.
  decal(style % 3 ? M.curtain : M.fabric, (style % 2 ? -1 : 1) * (w / 2 - .034), 0, .071, .055, h - .025, '+z');
  if (style % 4 === 0) {
    decal(M.wood, 0, bottom + .12, .072, w - .09, .035, '+z');
    decal(M.book, -w * .22, bottom + .23, .072, .07, .16, '+z');
    decal(M.fabric, -w * .07, bottom + .21, .072, .07, .12, '+z');
    decal(M.pot, w * .26, bottom + .18, .072, .075, .075, '+z');
    const x = w * .26, y = bottom + .285;
    surface(M.leaf, [x, y - .08, .073, x + .067, y, .073, x, y + .08, .073, x - .067, y, .073],
      [0, 1, 2, 0, 2, 3], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  } else if (style % 4 === 1) {
    decal(M.wood, -.025, bottom + .13, .072, w - .08, .035, '+z');
    decal(M.dark, -.07, bottom + .23, .072, .2, .14, '+z');
    decal(M.screen, -.07, bottom + .24, .0735, .164, .105, '+z');
    decal(M.dark, -.07, bottom + .155, .073, .025, .04, '+z');
  }
}

function window(M, x, y, z, w = .79, h = .9, angle = 0, style = 2) {
  local(x, y, z, angle, () => {
    frame(M.trim, w, h);
    decal(M.glass, 0, 0, .069, w - .13, h - .13, '+z');
    room(M, w - .13, h - .13, style);
    decal(M.trim, 0, 0, .116, .035, h - .13, '+z');
    decal(M.trim, 0, -.0475, .118, w - .13, .035, '+z');
    sill(M.trim, w, h);
  });
}

function roof(M, x, z, w, d, top, teal = false) {
  box(M.roof, x, top + .065, z, w + .3, .13, d + .3);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (w / 2 + .15), top + .14, z, .1, .28, d + .4);
    box(M.wall, x, top + .14, z + s * (d / 2 + .15), w + .2, .28, .1);
  }
  if (teal) box(M.canopy, x, top + .13, z, w + .25, .16, d + .25);
}

function body(M, x, z, w, d, bottom, floors, color = M.wall, bands = true) {
  box(M.stone, x, bottom - .08, z, w + .08, .16, d + .08);
  box(color, x, bottom + floors * STOREY / 2, z, w, floors * STOREY, d);
  if (bands) for (let floor = 1; floor < floors; floor++) {
    box(M.trim, x, bottom + floor * STOREY + .0025, z, w + .09, .075, d + .09);
  }
}

function tower(M, f, row) {
  body(M, 0, f.z, f.w, f.d, .16, 7);
  roof(M, 0, f.z, f.w, f.d, row.h - .28);
  for (let floor = 0; floor < 7; floor++) {
    const y = 1.04 + floor * STOREY;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * f.w / 5;
      window(M, x, y, f.back, .79, .9, 180, floor + i);
      if (floor > 1 || i === 0 || i === 3) window(M, x, y, f.z + f.d / 2, .79, .9, 0, floor + i);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      window(M, s * f.w / 2, y, f.z + (i - 1) * f.d / 4, .73, .9, s * 90, floor + i + 2);
    }
  }
  body(M, 0, f.entryZ, f.entryW, f.entryD, .16, 2, M.trim);
  roof(M, 0, f.entryZ, f.entryW, f.entryD, 3.46, true);
  for (const s of [-1, 1]) window(M, s * f.entryW * .35, .955, f.entryFront, .81, 1.15, 0, s + 1);
}

function stepped(M, f, row) {
  body(M, 0, f.z, f.w, f.d, .16, 3);
  roof(M, 0, f.z, f.w, f.d, 5.11);
  body(M, 0, f.z, f.entryW, f.entryD, .16, 1, M.trim);
  roof(M, 0, f.z, f.entryW, f.entryD, 1.81, true);
  for (let i = 0; i < 6; i++) window(M, (i - 2.5) * f.entryW * .14, .955, f.entryFront, .81, 1.15, 0, i);
  for (let floor = 1; floor < 3; floor++) {
    const y = 1.04 + floor * STOREY;
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      window(M, (i - 2) * f.w / 6, y, f.z + s * f.d / 2, .79, .9, s > 0 ? 0 : 180, floor + i);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      window(M, s * f.w / 2, y, f.z + (i - 1) * f.d / 4, .73, .9, s * 90, floor + i + 2);
    }
  }
  const uw = f.w - .9, ud = f.d - .6;
  body(M, 0, f.z, uw, ud, 5.11, 3);
  roof(M, 0, f.z, uw, ud, row.h - .28);
  for (let floor = 0; floor < 3; floor++) {
    const y = 5.99 + floor * STOREY;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      window(M, (i - 1.5) * uw / 5, y, f.z + s * ud / 2, .79, .9, s > 0 ? 0 : 180, floor + i + 2);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      window(M, s * uw / 2, y, f.z + (i - .5) * ud / 3, .73, .9, s * 90, floor + i + 2);
    }
  }
  // The only original terrace equipment: its two long cream trough edges and green bed.
  // Keep the measured height and extent, without adding anything else to the terrace.
  box(M.leaf, f.w / 2 - .45, 5.23, f.z, .6, .06, 4.5);
  for (const x of [f.w / 2 - .63, f.w / 2 - .27]) box(M.trim, x, 5.42, f.z, .22, .3, 4.3);
}

function duplex(M, f, row) {
  for (const s of [-1, 1]) {
    const x = s * f.w / 4, w = f.w / 2;
    body(M, x, f.z, w, f.d, .16, 6);
    roof(M, x, f.z, w, f.d, row.h - .28);
    for (let floor = 0; floor < 6; floor++) {
      const y = 1.04 + floor * STOREY;
      for (let i = 0; i < 2; i++) for (const side of [-1, 1]) {
        window(M, x + (i - .5) * w / 3, y, f.z + side * f.d / 2, .79, .9,
          side > 0 ? 0 : 180, floor + i + (s > 0 ? 2 : 0));
      }
      // The originals' internal windows at the shared wall are completely buried.
      for (let i = 0; i < 2; i++) window(M, s * f.w / 2, y, f.z + (i - .5) * f.d / 3, .73, .9, s * 90, floor + i + 2);
    }
  }
  body(M, 0, f.entryZ, f.entryW, f.entryD, .16, 2, M.trim);
  roof(M, 0, f.entryZ, f.entryW, f.entryD, 3.46, true);
  for (const s of [-1, 1]) window(M, s * f.entryW * .35, .955, f.entryFront, .81, 1.15, 0, s + 1);
  const loungeD = 2.6, loungeZ = f.entryFront - .15 - loungeD / 2;
  body(M, 0, loungeZ, 2.1, loungeD, 6.76, 2, M.canopy);
  roof(M, 0, loungeZ, 2.1, loungeD, row.h - .28);
  for (let floor = 0; floor < 2; floor++) {
    const y = 7.64 + floor * STOREY;
    window(M, 0, y, loungeZ + loungeD / 2, .79, .9, 0, floor);
    for (const s of [-1, 1]) window(M, s * 1.05, y, loungeZ, .73, .9, s * 90, floor);
  }
}

function nameplate(M, f) {
  const podium = f.kind === 2;
  const w = podium ? 2.5 : Math.min(2.6, f.entryW - .24), h = podium ? .245 : .59;
  const z = f.entryFront + (podium ? .2 : 0), y = podium ? 1.95 : 2.58;
  roundedBox(M.door, 0, y, z + .025, w, h, .05, .012, soft);
  atlas(M.sign, podium ? [0, 240, 256, 16] : [0, (f.kind - 1) * 80, 256, 80],
    0, y, z + .055, w - .045, h - .025);
}

function entrance(M, f, row) {
  const front = f.entryFront, marker = row.entrance;
  if (marker.nx !== 0 || marker.nz !== 1 || Math.abs(marker.x) > 1e-8) throw Error('Unexpected coliving entrance');
  // Original door stays in the house wall, behind an open, two-post canopy.
  for (const s of [-1, 1]) box(M.trim, s * .45, .87, front + .06, .08, 1.42, .12);
  box(M.trim, 0, 1.54, front + .06, .82, .08, .12);
  box(M.door, 0, .81, front + .125, .82, 1.3, .06);
  for (const x of [-.246, 0, .246]) box(M.brass, x, .81, front + .164, .018, 1.1, .012);
  box(M.brass, .238, .81, front + .206, .028, .22, .028);
  for (const y of [.72, .9]) box(M.brass, .238, y, front + .184, .028, .024, .065);
  atlas(M.labels, [0, 36, 256, 28], 0, 1.26, front + .166, .65, .075);
  box(M.stone, 0, .04, front + .28, 1.34, .08, .5);
  box(M.trim, 0, .11, front + .18, 1.05, .06, .28);
  box(M.dark, 0, .145, front + .18, .75, .01, .22);
  // The approach reaches the actual entrance marker without becoming a large base plate.
  box(M.stone, 0, .025, (marker.z + front + .28) / 2, 1.12, .05, marker.z - front - .28);
  for (const s of [-1, 1]) box(M.trim, s * .53, .82, front + .59, .065, 1.64, .065);
  box(M.canopy, 0, 1.69, front + .36, 1.42, .1, .72);
  for (const s of [-1, 1]) {
    const brace = box(M.brass, s * .53, 1.57, front + .51, .025, .025, .22);
    transform(brace, { rotX: -38, about: [s * .53, 1.57, front + .51] });
  }
  const lx = -.66;
  box(M.metal, lx, 1.4, front + .04, .13, .2, .08);
  box(M.lamp, lx, 1.4, front + .086, .09, .13, .012);
  box(M.metal, lx, 1.51, front + .07, .17, .035, .14);
  box(M.door, .68, 1.57, front + .023, .34, .145, .046);
  atlas(M.labels, [(f.kind - 1) * 84, 0, 84, 34], .68, 1.57, front + .049, .32, .13);
  box(M.metal, .57, 1.15, front + .03, .065, .18, .06);
  for (let i = 0; i < 3; i++) decal(M.brass, .57, 1.19 - i * .04, front + .063, .032, .014, '+z');
  nameplate(M, f);
}

function bench(M, x, z, w = 1.0) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .34, .18, z, .045, .36, .27);
    box(M.metal, x + s * w * .34, .49, z - .12, .03, .32, .03);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .385, z + (i - 1) * .1, w, .05, .08);
  for (const y of [.49, .6]) box(M.wood, x, y, z - .12, w, .075, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .115 * scale, z, .14 * scale, .23 * scale, { seg: 8, res: 20 });
  cylinder(M.pot, x, .236 * scale, z, .155 * scale, .032 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, .255 * scale, z, .128 * scale, .006, { seg: 8, res: 20 });
  box(M.wood, x, .35 * scale, z, .022, .22 * scale, .022);
  for (let i = 0; i < 3; i++) leaf(i % 2 ? M.leafLight : M.leaf, x + (i - 1) * .07 * scale,
    (.4 + (i % 2) * .11) * scale, z, .14 * scale, .17 * scale, .12 * scale);
}

function flowerBox(M, x, y, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .2, y - .11, z + .13, .03, .04, .26);
    box(M.metal, x + s * .2, y - .06, z + .018, .03, .1, .036);
  }
  box(M.pot, x, y, z + .23, .64, .16, .23);
  box(M.soil, x, y + .083, z + .23, .58, .006, .17);
  for (let i = 0; i < 3; i++) {
    leaf(i % 2 ? M.leafLight : M.leaf, x + (i - 1) * .18, y + .18, z + .23, .12, .1, .095);
    leaf(M.flower, x + (i - 1) * .18, y + .275, z + .23, .05, .04, .045);
  }
}

function airConditioner(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .26, -.215, .095, .03, .035, .19);
      box(M.metal, s * .26, -.13, .018, .03, .19, .036);
    }
    roundedBox(M.trim, 0, 0, .095, .76, .4, .13, .014, soft);
    cylinder(M.dark, -.15, 0, .169, .14, .016, { axis: 'z', seg: 10, res: 20 });
    cylinder(M.steel, -.15, 0, .182, .032, .009, { axis: 'z', seg: 8, res: 20 });
    for (let i = -2; i <= 2; i++) decal(M.steel, -.15, i * .044, .189, .24, .011, '+z');
    for (let i = 0; i < 4; i++) decal(M.pipe, .205, -.105 + i * .07, .164, .17, .017, '+z');
    box(M.pipe, .41, -.15, .043, .035, .52, .06);
    box(M.pipe, .36, .08, .043, .1, .035, .06);
  });
}

function utilities(M, f) {
  const back = f.back, top = f.kind === 2 ? 5.05 : .16 + f.floors * STOREY - .1;
  for (const s of [-1, 1]) {
    const x = s * (f.w / 2 - .15);
    cylinder(M.pipe, x, (top + .12) / 2, back - .065, .028, top - .12, { seg: 6, res: 20 });
    box(M.pipe, x, top - .02, back - .035, .12, .16, .07);
    box(M.pipe, x, .13, back - .1, .056, .06, .13);
    for (const y of [.35, 3.55, top - .2]) box(M.metal, x, y, back - .028, .075, .035, .056);
  }
  airConditioner(M, f.w / 2, 3.52, f.z + .08, 90);
  airConditioner(M, -(f.kind === 2 ? f.w - .9 : f.w) / 2,
    f.kind === 3 ? 5.17 : 6.82, f.z - .15, -90);
  const bx = f.kind === 1 ? 2.03 : f.kind === 2 ? -2.72 : 2.0;
  const bz = f.entryFront + (f.kind === 2 ? .29 : -.15);
  for (let i = 0; i < 2; i++) {
    const x = bx + i * .32;
    box(i ? M.leafLight : M.canopy, x, .21, bz, .26, .42, .27);
    box(M.metal, x, .438, bz, .285, .035, .29);
    box(M.dark, x, .375, bz + .142, .12, .035, .014);
    atlas(M.labels, [i * 128, 68, 128, 28], x, .23, bz + .142, .22, .06);
  }
}

function streetDetails(M, f) {
  const y = f.kind === 1 ? 5.37 : f.kind === 2 ? 7.02 : 3.72;
  const z = f.kind === 2 ? f.z + (f.d - .6) / 2 : f.z + f.d / 2;
  const wx = f.kind === 1 ? 1.5 : f.kind === 2 ? 1.68 : 2.1333333333;
  for (const s of [-1, 1]) flowerBox(M, s * wx, y, z);
  bench(M, f.kind === 1 ? -2.12 : f.kind === 2 ? 2.22 : -2.04,
    f.entryFront - (f.kind === 2 ? -.32 : .1), f.kind === 1 ? .9 : 1.05);
  for (const s of [-1, 1]) plant(M, s * (f.kind === 2 ? .99 : f.kind === 1 ? .88 : 1.39),
    f.entryFront + .26, s > 0 ? .85 : 1.0);
  const px = f.kind === 2 ? -f.entryW / 2 + .32 : f.kind === 1 ? -1.32 : -.77;
  const py = f.kind === 2 ? 1.05 : 2.0;
  roundedBox(M.wood, px, py, f.entryFront + .028, .42, .55, .056, .012, soft);
  atlas(M.labels, [(f.kind - 1) * 84, 134, 84, 116], px, py, f.entryFront + .062, .37, .5);
  // A small group mailbox on the entry wall, with separate doors and brass slots.
  const mx = f.kind === 2 ? 1.45 : f.kind === 1 ? 1.03 : .69;
  for (let i = 0; i < 3; i++) {
    box(M.mail, mx + (i - 1) * .18, f.kind === 2 ? 1.68 : 1.98, f.entryFront + .04, .165, .21, .08);
    box(M.dark, mx + (i - 1) * .18, f.kind === 2 ? 1.71 : 2.01, f.entryFront + .083, .11, .016, .006);
    box(M.brass, mx + (i - 1) * .18 + .04, f.kind === 2 ? 1.62 : 1.92, f.entryFront + .085, .018, .018, .01);
  }
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`Coliving exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Coliving point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/coliving-(\d+)/)[1]);
  if (![1, 2, 3].includes(kind)) throw Error('Unknown coliving model');
  const f = form(row, kind), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.96, .885, .7, 1] : kind === 3 ? [.94, .86, .68, 1] : [.9473, .8714, .7084, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', kind === 2 ? [.085, .16, .235, 1] : kind === 3 ? [.075, .21, .26, 1] : [.13843, .26225, .22697, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .38)); add('dark', rgba(P.charcoal, .25));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(P.cream, .91)); add('fabric', rgba(kind === 2 ? P.lilac : P.peach, .79));
  add('book', rgba(kind === 3 ? P.lilac : P.clay, .68)); add('screen', rgba(P.sky, .71));
  add('pot', rgba(kind === 1 ? P.clay : kind === 2 ? P.sky : P.peach, .68));
  add('soil', rgba(WOODS.walnut.base, .22));
  add('leaf', [.2307, .314, .1095, 1]); add('leafLight', [.28315, .36625, .18116, 1]);
  add('flower', rgba(kind === 2 ? P.blush : P.butter, .85));
  add('lamp', rgba(P.butter)); add('mail', rgba(kind === 1 ? P.teal : P.navy, .61));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  if (kind === 1) tower(M, f, row);
  else if (kind === 2) stepped(M, f, row);
  else duplex(M, f, row);
  entrance(M, f, row); utilities(M, f); streetDetails(M, f);
  exactBounds(row);
  // The first comparison showed the default .55 AO darkening both jade glass and
  // nested cream bands. Keep their source hues and lower the bake, as specified.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
