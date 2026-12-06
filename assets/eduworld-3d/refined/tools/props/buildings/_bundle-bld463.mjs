import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld463-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function faces(material, polygons) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const vertices of polygons) {
    const a = vertices[1].map((v, k) => v - vertices[0][k]);
    const b = vertices[2].map((v, k) => v - vertices[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const length = Math.hypot(...n), first = positions.length / 3;
    positions.push(...vertices.flat());
    normals.push(...vertices.flatMap(() => n.map(v => v / length)));
    uvs.push(...vertices.flatMap(v => [v[0], v[1] + v[2]]));
    for (let i = 1; i < vertices.length - 1; i++) indices.push(first, first + i, first + i + 1);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } };
  allParts().push(part);
  return part;
}

function label(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

// An extruded open frame uses 48 vertices instead of four overlapping solid bars.
// The border is the source's 65 mm; the muntins below retain their 35 mm section.
function frame(M, w, h, t = .065, back = -.0025, front = .0725) {
  const outer = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const inner = outer.map(([x, y]) => [x - Math.sign(x) * t, y - Math.sign(y) * t]);
  const polygons = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = outer[i], b = outer[j], c = inner[j], d = inner[i];
    polygons.push([[...a, front], [...b, front], [...c, front], [...d, front]]);
    polygons.push([[...a, back], [...b, back], [...b, front], [...a, front]]);
    polygons.push([[...d, front], [...c, front], [...c, back], [...d, back]]);
  }
  faces(M.trim, polygons);
}

function roomSilhouette(M, w, h, style) {
  const bottom = -h / 2, z = .085;
  // Original jade glass stays a flat, opaque pane. These restrained silhouettes
  // suggest curtains and occupied rooms without adding reflection/noise textures.
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .028), .01, .083, .045, h - .025, '+z');
  if (style % 3 === 0) {
    decal(M.wood, 0, bottom + .13, z, w - .1, .025, '+z');
    for (let i = 0; i < 3; i++) {
      decal([M.book, M.butter, M.teal][i], -.16 + i * .09, bottom + .22, z + .002,
        .065, .15 + (i % 2) * .045, '+z');
    }
  } else if (style % 3 === 1) {
    decal(M.pot, w * .22, bottom + .075, z, .095, .09, '+z');
    decal(M.leaf, w * .22, bottom + .175, z + .002, .14, .12, '+z');
    decal(M.wood, -w * .2, bottom + .07, z, .14, .025, '+z');
  } else {
    decal(M.butter, -w * .21, bottom + .12, z, .12, .14, '+z');
    decal(M.wood, -w * .21, bottom + .035, z + .002, .018, .07, '+z');
    decal(M.book, w * .17, bottom + .075, z, .15, .12, '+z');
  }
}

function window(M, x, y, z, w = .79, h = .9, angle = 0, style = 0) {
  local(x, y, z, angle, () => {
    frame(M, w, h);
    decal(M.glass, 0, 0, .081, w - .13, h - .13, '+z');
    roomSilhouette(M, w - .13, h - .13, style);
    box(M.trim, 0, 0, .105, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .105, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function wallBlock(M, x, z, w, d, floors = 1, material = M.wall) {
  const height = floors * 1.65;
  box(M.stone, x, .08, z, w + .08, .16, d + .08);
  box(material, x, .16 + height / 2, z, w, height, d);
  if (floors > 1) box(M.trim, x, 1.8125, z, w + .09, .075, d + .09);
}

function flatRoof(M, x, z, w, d, top, teal = false) {
  if (teal) {
    box(M.roof, x, top + .025, z, w + .3, .05, d + .3);
    box(M.teal, x, top + .13, z, w + .25, .16, d + .25);
  } else box(M.roof, x, top + .065, z, w + .3, .13, d + .3);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (w / 2 + .15), top + .14, z, .1, .28, d + .4);
    box(M.wall, x, top + .14, z + s * (d / 2 + .15), w + .2, .28, .1);
  }
}

function supportMainRoof(M, f) {
  const left = f.x - f.w / 2 - .15, right = f.x + f.w / 2 + .15;
  const back = f.back - .15, front = f.front + .15;
  const joinX = f.towerX - f.towerW / 2 - .15;
  const joinZ = f.towerZ - f.towerD / 2 - .15;
  // The main and side-wing roofs meet at an L-shaped joint. Neither slate face
  // overlaps the other, and the cream rims butt into the side-wing parapet.
  box(M.roof, (left + joinX) / 2, f.top + .065, (back + front) / 2,
    joinX - left, .13, front - back);
  box(M.roof, (joinX + right) / 2, f.top + .065, (back + joinZ) / 2,
    right - joinX, .13, joinZ - back);
  box(M.wall, left, f.top + .14, f.z, .1, .28, f.d + .4);
  box(M.wall, f.x, f.top + .14, back, f.w + .2, .28, .1);
  const end = joinX - .05, start = left + .05;
  box(M.wall, (start + end) / 2, f.top + .14, front, end - start, .28, .1);
  const rear = back - .05, stop = joinZ - .05;
  box(M.wall, right, f.top + .14, (rear + stop) / 2, .1, .28, stop - rear);
}

function awning(M, x, y, z, width, depth = .23) {
  box(M.teal, x, y, z + depth / 2, width, .055, depth);
  box(M.teal, x, y - .045, z + depth - .018, width, .07, .036);
  for (let i = 0; i < 5; i++) box(M.trim, x + (i - 2) * width / 5,
    y - .04, z + depth + .004, .035, .055, .008);
  for (const s of [-1, 1]) box(M.metal, x + s * width * .35, y - .055, z + .035, .025, .11, .07);
}

function sign(M, kind, x, y, z, width, height, compact = false) {
  roundedBox(M.door, x, y, z + .02, width, height, .04, .01, soft);
  const crop = compact ? [10, kind * 80 + 10, 236, 28] : [2, kind * 80 + 2, 252, 76];
  label(M.signs, crop, x, y, z + .046, width - .025, height - .018);
  if (compact) for (const s of [-1, 1]) box(M.brass, x, y + s * (height / 2 - .018),
    z + .043, width - .05, .008, .012);
}

function door(M, x, z, floor = .16, height = 1.3, width = .82) {
  local(x, 0, z, 0, () => {
    // The leaf remains in the original house wall, behind the open porch posts.
    box(M.door, 0, floor + height / 2, .125, width, height, .06);
    local(0, floor + height / 2 + .06, 0, 0, () => frame(M, width + .16, height + .12, .08, 0, .1));
    for (const dx of [-width * .3, 0, width * .3]) box(M.brass, dx, floor + height / 2, .166, .018, height - .2, .012);
    box(M.brass, width * .29, floor + height * .53, .211, .027, .16, .025);
    for (const yy of [-.065, .065]) box(M.brass, width * .29, floor + height * .53 + yy, .185, .027, .025, .065);
    label(M.labels, [2, 46, 60, 60], -.12, floor + height * .73, .177, .16, .16);
    box(M.trim, 0, floor - .02, .08, width + .14, .04, .18);
    box(M.dark, 0, floor + .005, .15, width - .12, .008, .16);
  });
}

function doorLight(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .035, .11, .18, .07);
    box(M.lamp, 0, .005, .08, .075, .12, .025);
    box(M.metal, 0, .105, .065, .15, .035, .13);
  });
}

function numberAndMail(M, kind, x, z, angle = 0) {
  local(x, 0, z, angle, () => {
    box(M.door, 0, 1.47, .018, .29, .15, .036);
    label(M.labels, [kind * 84 + 2, 2, 80, 38], 0, 1.47, .042, .27, .128);
    box(M.brass, 0, 1.12, .055, .25, .27, .11);
    box(M.dark, 0, 1.19, .115, .18, .018, .012);
    label(M.labels, [2, 150, 78, 34], 0, 1.08, .116, .2, .087);
  });
}

function ramp(M, x, back, front, width, high = .075, low = .012) {
  const l = x - width / 2, r = x + width / 2;
  faces(M.stone, [
    [[l, high, back], [r, high, back], [r, low, front], [l, low, front]],
    [[l, 0, front], [r, 0, front], [r, 0, back], [l, 0, back]],
    [[l, 0, back], [r, 0, back], [r, high, back], [l, high, back]],
    [[r, 0, front], [l, 0, front], [l, low, front], [r, low, front]],
    [[l, 0, front], [l, 0, back], [l, high, back], [l, low, front]],
    [[r, 0, back], [r, 0, front], [r, low, front], [r, high, back]],
  ].map(p => p.reverse()));
  // Narrow tactile strips are contained by the original small approach pad.
  const surface = high + (low - high) * .025 / (front - back);
  for (let i = 0; i < 5; i++) box(M.butter, x + (i - 2) * .10, surface + .004,
    back + .025, .065, .008, .05);
}

function porch(M, kind, row, x, front, width) {
  const marker = row.entrance;
  if (Math.abs(marker.x - x) > 1e-6 || Math.abs(marker.z - front - .64) > 1e-6 || marker.nx !== 0 || marker.nz !== 1) {
    throw Error('Supported-housing porch entrance moved');
  }
  door(M, x, front);
  box(M.stone, x, .04, front + .28, 1.34, .08, .5);
  box(M.stone, x, .12, front + .12, 1.15, .08, .2);
  // The source canopy is a 1.42 x 0.72 x 0.10 slab on 65 mm posts.
  box(M.teal, x, 1.69, front + .36, 1.42, .1, .72);
  const rampBack = front + .24, rampFront = row.d / 2;
  const foot = .075 + (.012 - .075) * (front + .59 - rampBack) / (rampFront - rampBack);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, (1.64 + foot) / 2,
    front + .59, .065, 1.64 - foot, .065);
  for (let i = 0; i < 5; i++) box(M.trim, x + (i - 2) * .22, 1.685, front + .725, .027, .065, .01);
  sign(M, kind, x, 1.94, front + .2, width - .13, .26, true);
  // The light sits against the wall under the canopy; the mailbox moves to the
  // solid right-hand return, clear of the original tall entrance windows.
  box(M.metal, x, 1.622, front + .075, .19, .035, .15);
  box(M.lamp, x, 1.5955, front + .075, .12, .02, .08);
  numberAndMail(M, kind, x + (width - .4) / 2, front - .4, 90);
  box(M.door, x, 1.525, front + .108, .29, .10, .016);
  label(M.labels, [kind * 84 + 2, 2, 80, 38], x, 1.525, front + .121, .27, .086);
  ramp(M, x, rampBack, rampFront, 2);
}

function foliage(M, x, y, z, rx, ry, rz, material = M.leaf) {
  const top = [x, y + ry, z], bottom = [x, y - ry, z];
  const ring = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz]];
  const triangles = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    triangles.push([top, ring[i], ring[j]], [bottom, ring[j], ring[i]]);
  }
  faces(material, triangles);
}

function plant(M, x, z, floor = 0, scale = 1, flower = false) {
  const s = scale;
  cylinder(M.pot, x, floor + .115 * s, z, .18 * s, .23 * s, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .2475 * s, z, .19 * s, .035 * s, { seg: 8, res: 8 });
  decal(M.soil, x, floor + .267 * s, z, .29 * s, .29 * s);
  box(M.wood, x, floor + .35 * s, z, .022 * s, .22 * s, .022 * s);
  foliage(M, x, floor + .48 * s, z, .26 * s, .22 * s, .25 * s);
  foliage(M, x + .10 * s, floor + .47 * s, z + .065 * s, .16 * s, .16 * s, .16 * s, M.leafLight);
  if (flower) for (const dx of [-.1, .06]) foliage(M, x + dx * s, floor + .69 * s, z, .06 * s, .045 * s, .06 * s, M.book);
}

function bench(M, x, z, floor = 0, angle = 0, width = 1.12) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .36, .18, 0, .055, .36, .31);
      box(M.metal, s * width * .36, .50, -.12, .04, .36, .04);
      box(M.metal, s * width * .43, .49, .02, .035, .03, .28);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .385, -.105 + i * .105, width, .05, .085, { uv: .7 });
    for (const y of [.51, .63]) box(M.wood, 0, y, -.12, width, .085, .035, { uv: .7 });
  });
}

function bins(M, x, z, angle = 0) {
  local(x, 0, z, angle, () => {
    for (let i = 0; i < 2; i++) {
      const xx = i * .30;
      box(i ? M.metal : M.door, xx, .21, 0, .25, .42, .22);
      box(M.metal, xx, .438, 0, .27, .035, .24);
      box(M.dark, xx, .36, .116, .11, .035, .012);
      label(M.labels, [i * 128 + 2, 114, 124, 30], xx, .245, .119, .23, .056);
    }
  });
}

function utilities(M, x, back, width, top) {
  local(x, 0, back, 180, () => {
    const y = top > 3 ? 1.995 : .39, ax = -.2 * width;
    for (const s of [-1, 1]) {
      box(M.metal, ax + s * .23, y - .19, .085, .035, .035, .17);
      box(M.metal, ax + s * .23, y - .11, .018, .035, .16, .036);
    }
    roundedBox(M.trim, ax, y, .085, .67, .33, .17, .018, soft);
    cylinder(M.dark, ax - .12, y, .177, .12, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, ax - .12, y, .19, .037, .008, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, ax - .12, y + i * .039, .19, .205, .012, .012);
    for (let i = 0; i < 3; i++) box(M.metal, ax + .2, y - .08 + i * .08, .177, .15, .018, .012);
    box(M.pipe, ax + .37, y - .19, .034, .032, .4, .068);
    box(M.roof, 0, top - .015, .12, width + .12, .045, .06);
    for (const px of [-width / 2 + .11, width / 2 - .11]) {
      cylinder(M.pipe, px, (top + .07) / 2, .065, .028, top - .13, { seg: 8, res: 8 });
      box(M.pipe, px, top - .045, .085, .056, .056, .13);
      box(M.pipe, px, .1, .1, .056, .056, .13);
      for (const yy of [.3, top * .56, top - .19]) box(M.metal, px, yy, .034, .075, .03, .068);
    }
  });
}

function flowerBox(M, x, y, z, width = .59) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .33, y - .055, z + .09, .025, .03, .18);
    box(M.metal, x + s * width * .33, y - .005, z + .012, .025, .10, .024);
  }
  box(M.pot, x, y, z + .14, width, .13, .19);
  decal(M.soil, x, y + .067, z + .14, width - .035, .15);
  for (const s of [-1, 1]) {
    foliage(M, x + s * width * .25, y + .14, z + .14, .12, .08, .08, M.leafLight);
    foliage(M, x + s * width * .25, y + .22, z + .14, .05, .035, .045, M.book);
  }
}

// Plans measured from the three originals; the catalog includes the entrance pad.
function form(row, kind) {
  const back = -row.d / 2 + .2;
  if (kind === 0) {
    const w = row.w - .4, rearD = 1.55, wingW = 1.55;
    const rearZ = back + rearD / 2, innerBack = back + rearD;
    const front = row.entrance.z - .55, wingD = front - innerBack;
    return { back, w, rearD, rearZ, innerBack, front, wingW, wingD,
      wingX: (w - wingW) / 2, wingZ: (front + innerBack) / 2, top: row.h - .28 };
  }
  if (kind === 1) {
    const w = (row.w - .6) / 2, d = row.d - 2.39;
    return { back, w, d, z: back + d / 2, x: (row.w - w - .4) / 2,
      front: back + d, entryX: row.entrance.x, entryFront: row.entrance.z - .64,
      entryW: 2.1, entryD: 2.7, top: row.h - .28 };
  }
  const w = row.w - .75, d = row.d - 3.04, x = -.075;
  return { back, w, d, x, z: back + d / 2, front: back + d,
    entryX: row.entrance.x, entryFront: row.entrance.z - .64, entryW: 2.8, entryD: 2.3,
    towerX: row.w / 2 - .85, towerZ: -.12, towerW: 1.3, towerD: 2.5, top: row.h - .28 };
}

function courtyard(M, row, f) {
  box(M.floor, 0, .03, -.575, f.w, .06, 5.7);
  wallBlock(M, 0, f.rearZ, f.w, f.rearD);
  for (const s of [-1, 1]) wallBlock(M, s * f.wingX, f.wingZ, f.wingW, f.wingD);
  // Disjoint dark roof panels retain the U, its narrow rear strip and cream seams.
  const roofBack = -row.d / 2 + .05, seam = f.innerBack + .15, roofFront = f.front + .15;
  box(M.roof, 0, f.top + .065, (roofBack + seam) / 2, f.w + .3, .13, seam - roofBack);
  for (const s of [-1, 1]) {
    box(M.roof, s * f.wingX, f.top + .065, (seam + roofFront) / 2,
      f.wingW + .3, .13, roofFront - seam);
    box(M.wall, s * (row.w / 2 - .05), f.top + .14, (roofBack + roofFront) / 2,
      .1, .28, roofFront - roofBack + .1);
    box(M.wall, s * (f.wingX - f.wingW / 2 - .15), f.top + .14, (seam + roofFront) / 2,
      .1, .28, roofFront - seam - .1);
    box(M.wall, s * f.wingX, f.top + .14, roofFront, f.wingW + .2, .28, .1);
  }
  box(M.wall, 0, f.top + .14, roofBack, f.w + .2, .28, .1);
  box(M.wall, 0, f.top + .14, seam, f.w + .2, .28, .1);
  for (let i = -2; i <= 2; i++) window(M, i * f.w / 6, 1.04, f.back, .79, .9, 180, i + 2);
  for (const s of [-1, 1]) {
    window(M, s * f.w / 2, 1.04, f.rearZ, .73, .9, s * 90, 1);
    window(M, s * f.w / 6, 1.04, f.innerBack, .79, .9, 0, s + 1);
    for (const z of [f.wingZ - f.wingD / 6, f.wingZ + f.wingD / 6]) {
      window(M, s * f.w / 2, 1.04, z, .73, .9, s * 90, 1);
      window(M, s * (f.wingX - f.wingW / 2), 1.04, z, .73, .9, -s * 90, 0);
    }
    window(M, s * f.wingX, 1.04, f.front, f.wingW * .35 + .13, .9, 0, s + 1);
    awning(M, s * f.wingX, 1.59, f.front, 1.02);
  }
  box(M.trim, 0, .08, -.575, 1.9, .04, 5.7);
  box(M.trim, 0, .11, f.front + .075, 1.9, .10, .15);
  ramp(M, row.entrance.x, f.front + .15, row.d / 2, 2, .16);
  door(M, 0, f.innerBack, .16, 1.25, .86);
  box(M.stone, 0, .11, f.innerBack + .20, 1.2, .10, .4);
  doorLight(M, .65, 1.4, f.innerBack);
  sign(M, 0, 0, 1.655, f.innerBack, 2.65, .25);
  numberAndMail(M, 0, -f.wingX + .53, f.front);
  sign(M, 0, f.wingX, 1.95, f.front + .20, 1.50, .23, true);
  // The original has a symmetric pair of low potted shrubs in the open court.
  for (const x of [-.6, .6]) plant(M, x, -.975, .07, .9);
  bench(M, -1.60, .30, .06, 90);
  plant(M, 1.5, 1.77, .06, .75, true);
  for (const s of [-1, 1]) {
    const x = s * (f.wingX - f.wingW / 2 - .10), start = -.9, end = 1.97;
    cylinder(M.wood, x, .50, (start + end) / 2, .025, end - start, { axis: 'z', seg: 8, res: 8, uv: .7 });
    for (const z of [start + .08, .65, end - .08]) box(M.metal, x + s * .04, .47, z, .12, .055, .035);
  }
  utilities(M, 0, f.back, f.w, f.top);
  bins(M, 3.1, f.front + .48);
}

function residences(M, row, f) {
  for (const s of [-1, 1]) wallBlock(M, s * f.x, f.z, f.w, f.d, 2);
  // Each original block keeps its separate roof, with the characteristic central seam.
  const roofDepth = f.d + .3, roofWidth = row.w / 2 - .14;
  for (const s of [-1, 1]) box(M.roof, s * (row.w / 4 + .02), f.top + .065, f.z,
    roofWidth, .13, roofDepth);
  for (const s of [-1, 1]) {
    box(M.wall, s * (row.w / 2 - .05), f.top + .14, f.z, .1, .28, f.d + .4);
    box(M.wall, 0, f.top + .14, f.z + s * (f.d / 2 + .15), row.w - .2, .28, .1);
  }
  box(M.wall, 0, f.top + .14, f.z, .18, .28, f.d + .2);
  for (const s of [-1, 1]) for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (const xx of [-f.w / 6, f.w / 6]) {
      const x = s * f.x + xx;
      window(M, x, y, f.back, .79, .9, 180, floor + Number(xx > 0));
      window(M, x, y, f.front, .79, .9, 0, floor + Number(xx > 0));
      if (floor) awning(M, x, 3.23, f.front, .87, .21);
    }
    for (let i = -1; i <= 1; i++) window(M, s * (f.x + f.w / 2), y,
      f.z + i * f.d / 4, .73, .9, s * 90, i + floor + 1);
  }
  const ez = f.entryFront - f.entryD / 2;
  wallBlock(M, f.entryX, ez, f.entryW, f.entryD, 1, M.trim);
  flatRoof(M, f.entryX, ez, f.entryW, f.entryD, 1.81, true);
  for (const s of [-1, 1]) window(M, s * .735, .955, f.entryFront, .81, 1.15, 0, s + 1);
  porch(M, 1, row, f.entryX, f.entryFront, f.entryW + .4);
  for (const s of [-1, 1]) flowerBox(M, s * (f.x + f.w / 6), .49, f.front);
  bench(M, 2.24, f.front + .35, 0, 0, 1.03);
  plant(M, -1.43, f.entryFront + .30, 0, .8, true);
  plant(M, 1.43, f.entryFront + .30, 0, .72);
  bins(M, -3.1, f.front + .40);
  utilities(M, 0, f.back, row.w - .4, f.top);
}

function support(M, row, f) {
  wallBlock(M, f.x, f.z, f.w, f.d, 2);
  supportMainRoof(M, f);
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = -2; i <= 2; i++) {
      const x = f.x + i * f.w / 6;
      window(M, x, y, f.back, .79, .9, 180, i + floor + 2);
      if (i < 2 && (floor || i >= 0)) window(M, x, y, f.front, .79, .9, 0, i + floor + 2);
      if (floor && i < 0) awning(M, x, 3.23, f.front, .86, .21);
    }
    for (let i = -1; i <= 1; i++) window(M, f.x - f.w / 2, y,
      f.z + i * f.d / 4, .73, .9, -90, i + floor + 1);
    window(M, f.x + f.w / 2, y, f.z - f.d / 4, .73, .9, 90, floor);
  }
  const ez = f.entryFront - f.entryD / 2;
  wallBlock(M, f.entryX, ez, f.entryW, f.entryD, 1, M.trim);
  flatRoof(M, f.entryX, ez, f.entryW, f.entryD, 1.81, true);
  for (const s of [-1, 1]) window(M, f.entryX + s * .98, .955, f.entryFront, .81, 1.15, 0, s + 1);
  wallBlock(M, f.towerX, f.towerZ, f.towerW, f.towerD, 2, M.teal);
  flatRoof(M, f.towerX, f.towerZ, f.towerW, f.towerD, f.top);
  // Retain the source's pale, thin cap, not a new rooftop box or equipment.
  box(M.trim, f.towerX, row.h - .075, f.towerZ, 1.4, .15, 2.6);
  for (let floor = 0; floor < 2; floor++) window(M, f.towerX, 1.015 + floor * 1.65,
    f.towerZ + f.towerD / 2, .48, 1.03, 0, floor + 1);
  porch(M, 2, row, f.entryX, f.entryFront, f.entryW + .4);
  flowerBox(M, .925, .49, f.front, .60);
  bench(M, .65, f.front + .40, 0, 0, 1.1);
  plant(M, -.50, f.entryFront + .25, 0, .85, true);
  plant(M, 1.56, 1.53, 0, .75);
  bins(M, 2.35, 1.56);
  utilities(M, f.x, f.back, f.w, f.top);
  local(f.entryX + f.entryW / 2, 0, f.entryFront - .95, 90, () => {
    box(M.brass, 0, 1.1, .02, .49, .38, .04);
    label(M.labels, [2, 190, 124, 62], 0, 1.1, .046, .46, .23);
  });
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...bounds.map(b => b.min[k])), max = Math.max(...bounds.map(b => b.max[k]));
    if (Math.abs(min - lo[k]) > 1e-6 || Math.abs(max - hi[k]) > 1e-6) {
      throw Error(`bld463 exact bounds axis ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
    }
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld463 point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short?.match(/home-00([123])/)[1] ?? row.id.match(/home-00([123])/)[1]) - 1;
  const f = form(row, kind), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.9473, .8714, .7084, 1], [.96, .885, .72, 1], [.95, .875, .71, 1]][kind]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('floor', [.7084, .5711, .3663, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('teal', [.14413, .28744, .34191, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.075, .17, .23, 1], [.07, .23, .22, 1]][kind]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('steel', rgba(P.steel, .48));
  add('dark', rgba(P.charcoal, .23)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(kind === 1 ? P.lilac : P.cream, .92));
  add('pot', [.48515, .15896, .08866, 1]);
  add('soil', rgba(WOODS.walnut.base, .23));
  add('leaf', [.28315, .36625, .18116, 1]); add('leafLight', rgba(P.mint, .48));
  add('book', rgba([P.clay, P.sky, P.blush][kind], .72));
  add('butter', rgba(P.butter, .85)); add('lamp', rgba(P.butter));
  add('signs', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });
  [courtyard, residences, support][kind](M, row, f);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
