import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld447-art.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const unit = v => { const length = Math.hypot(...v); return v.map(n => n / length); };

// Plans measured from all three original GLBs. These are three distinct houses,
// not the A/B shop template: the unequal wings and the left-right ridges matter.
function form(kind) {
  if (kind === 1) return {
    blocks: [
      { x: -1.41, z: -.276, w: 3.1, d: 3.3, floors: 2, roof: 'gable' },
      { x: 1.54, z: .124, w: 2.8, d: 3.5, floors: 1, roof: 'hip' },
    ], bench: [-2.55, 1.65, .76], plants: [[-2.72, 1.99, .7], [2.67, 1.96, .72]],
  };
  if (kind === 2) return {
    blocks: [{ x: -.4, z: -.60747, w: 4.4, d: 3.7, floors: 2, roof: 'hip', balcony: true }],
    bench: [-1.97, 1.65, .83], plants: [[.65, 1.7, .85], [-2.5, 1.99, .72]],
  };
  return {
    blocks: [
      { x: -1.75, z: -.5375, w: 2.6, d: 3.9, floors: 2, roof: 'gable' },
      { x: 1.75, z: -.5375, w: 2.6, d: 3.9, floors: 1, roof: 'gable' },
    ], bench: [-2.26, 1.7, 1.02], plants: [[-.87, 2.34, .84], [2.65, 1.82, .86]],
  };
}

function face(material, vertices, outward) {
  let v = vertices;
  const normalOf = ps => {
    const a = ps[1].map((n, k) => n - ps[0][k]), b = ps[2].map((n, k) => n - ps[0][k]);
    return unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  };
  if (outward && normalOf(v).reduce((sum, n, k) => sum + n * outward[k], 0) < 0) v = [...v].reverse();
  const normal = normalOf(v), indices = [];
  for (let i = 1; i < v.length - 1; i++) indices.push(0, i, i + 1);
  const axes = Math.abs(normal[0]) > .8 ? [2, 1] : [0, Math.abs(normal[1]) > .5 ? 2 : 1];
  const part = { material, positions: v.flat(), normals: v.flatMap(() => normal), indices,
    uvs: v.flatMap(p => axes.map(k => p[k])),
    box: { min: [0, 1, 2].map(k => Math.min(...v.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...v.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function onWall(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function label(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
}

function ridgeCap(M, x, y, z, w) {
  // The originals already have this 10 cm hexagonal ridge trim.
  // Use the original upper and lower flats, with a precise catalog-height crest.
  const ring = [[0, .05], [-.0433, .025], [-.0433, -.025], [0, -.05], [.0433, -.025], [.0433, .025]];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    face(M.roof, [[x - w / 2, y + a[0], z + a[1]], [x + w / 2, y + a[0], z + a[1]],
      [x + w / 2, y + b[0], z + b[1]], [x - w / 2, y + b[0], z + b[1]]], [0, a[0] + b[0], a[1] + b[1]]);
  }
  for (const side of [-1, 1]) face(M.roof, ring.map(([dy, dz]) => [x + side * w / 2, y + dy, z + dz]), [side, 0, 0]);
}

function roof(M, b) {
  const { x, z, w, d, floors } = b, eave = .16 + floors * 1.65, rw = w + .3, rd = d + .3;
  const xl = x - rw / 2, xr = x + rw / 2, back = z - rd / 2, front = z + rd / 2;
  const top = eave + .7;
  if (b.roof === 'gable') {
    face(M.roof, [[xl, eave, front], [xr, eave, front], [xr, top, z], [xl, top, z]], [0, 1, 1]);
    face(M.roof, [[xr, eave, back], [xl, eave, back], [xl, top, z], [xr, top, z]], [0, 1, -1]);
    for (const [xx, side] of [[xl, -1], [xr, 1]]) face(M.roof,
      [[xx, eave - .1, back], [xx, eave - .1, front], [xx, eave, front], [xx, top, z], [xx, eave, back]], [side, 0, 0]);
    for (const zz of [back, front]) box(M.roof, x, eave - .05, zz, rw, .12, .09);
    ridgeCap(M, x, top + .025, z, rw);
  } else {
    const rl = [x - rw / 4, top, z], rr = [x + rw / 4, top, z];
    face(M.roof, [[xl, eave, front], [xr, eave, front], rr, rl], [0, 1, 1]);
    face(M.roof, [[xr, eave, back], [xl, eave, back], rl, rr], [0, 1, -1]);
    face(M.roof, [[xl, eave, back], [xl, eave, front], rl], [-1, 1, 0]);
    face(M.roof, [[xr, eave, front], [xr, eave, back], rr], [1, 1, 0]);
    for (const zz of [back, front]) box(M.roof, x, eave, zz, rw, .12, .1);
    for (const xx of [xl, xr]) box(M.roof, xx, eave, z, .1, .12, rd);
  }
}

function pane(M, x, y, z, w, h, facing, index = 0) {
  onWall(x, y, z, facing, () => {
    // Independent 6.5 cm rails, the original 3.5 cm mullions, and a real pane.
    // Glass and every rail/curtain front sit in different planes.
    box(M.glass, 0, 0, .072, w - .13, h - .13, .036);
    for (const side of [-1, 1]) {
      box(M.trim, side * (w / 2 - .0325), 0, .0625, .065, h, .075);
      box(M.trim, 0, side * (h / 2 - .0325), .0625, w - .13, .065, .075);
      decal(M.curtain, side * (w / 2 - .105), .005, .098, .065, h - .16, '+z');
    }
    box(M.trim, 0, 0, .112, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .112, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
    if (index % 5 === 0) {
      for (let i = 0; i < 3; i++) box([M.cloth, M.wood, M.sage][i], -.13 + i * .08, -h / 2 + .12 + i % 2 * .02, .112, .06, .16 + i % 2 * .04, .035);
    }
  });
}

function houseBlock(M, b, skipLowerDoor) {
  const { x, z, w, d, floors } = b;
  box(M.plinth, x, .08, z, w + .08, .16, d + .08);
  box(M.wall, x, .16 + floors * 1.65 / 2, z, w, floors * 1.65, d);
  if (floors === 2) box(M.trim, x, 1.8125, z, w + .09, .075, d + .09);
  let index = 0;
  for (let floor = 0; floor < floors; floor++) {
    const yy = 1.04 + floor * 1.65;
    const count = w > 4 ? 3 : 2, ww = Math.min(.66, w * .7 / 3) + .13;
    for (const facing of ['-z', '+z']) for (let i = 0; i < count; i++) {
      if (facing === '+z' && floor === 0 && skipLowerDoor && count === 3 && i === 1) continue;
      const xx = x + (i - (count - 1) / 2) * w / (count + 1);
      pane(M, xx, yy, z + (facing === '+z' ? 1 : -1) * d / 2, ww, .9, facing, index++);
    }
    for (const facing of ['-x', '+x']) for (let i = 0; i < 2; i++) {
      pane(M, x + (facing === '+x' ? 1 : -1) * w / 2, yy, z + (i - .5) * d / 3, .73, .9, facing, index++);
    }
  }
  roof(M, b);
}

function entry(M, row, kind, opts = {}) {
  const { x, z } = opts.entrance || row.entrance;
  const wall = opts.wall, w = opts.width || .98, start = .16, h = 1.3, front = z;
  const passage = front - wall, door = opts.secondary ? M.canopy : M.door;
  // Move the real dark leaf to the interaction marker. Solid dark jambs join
  // it to the house beneath its original canopy, without glass side walls.
  for (const s of [-1, 1]) {
    box(door, x + s * (w / 2 - .035), start + h / 2, wall + passage / 2, .07, h, passage);
    box(M.trim, x + s * (w / 2 - .035), .87, front - .013, .07, 1.42, .08);
  }
  box(M.trim, x, 1.545, wall + passage / 2, w, .07, passage + .08);
  box(door, x, start + h / 2, front - .023, w - .16, h, .046);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .23, .81, front + .007, .018, 1.1, .012);
  box(M.brass, x + .24, .81, front + .038, .027, .18, .027);
  for (const yy of [.75, .87]) box(M.brass, x + .24, yy, front + .022, .027, .018, .046);
  const end = Math.min(row.d / 2, front + .107);
  box(M.plinth, x, .04, (wall + end) / 2, 1.34, .08, end - wall);
  box(M.trim, x, .105, front - .035, 1.1, .05, .22);
  box(M.trim, x, .15, front - .075, .94, .04, .15);
  box(M.mat, x, .133, front + .005, .57, .006, .14);
  if (!opts.secondary) {
    // Existing 1.42 x .72 m blue porch, with its original 6.5 cm posts.
    box(M.canopy, x, 1.69, wall + .36, 1.42, .1, .72);
    for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, wall + .59, .065, 1.64, .065);
  }
  // Door light, bell and house number attach to the entrance jambs.
  box(M.dark, x - .43, 1.34, front + .048, .11, .18, .045);
  box(M.lamp, x - .43, 1.34, front + .07, .075, .12, .014);
  box(M.dark, x - .43, 1.444, front + .042, .14, .028, .068);
  box(M.brass, x + .43, 1.04, front + .047, .055, .1, .032);
  box(M.dark, x + .43, 1.055, front + .066, .025, .02, .008);
  box(door, x, 1.545, front + .04, opts.secondary ? .4 : .3, .13, .02);
  label(M, x, 1.545, front + .054, opts.secondary ? .36 : .26, .105,
    opts.secondary ? [170, 206, 86, 27] : [(kind - 1) * 84, 168, 84, 36]);
  if (kind === 2) label(M, x, 1.29, front + .02, .2, .07, [0, 233, 86, 23]);
}

function sign(M, kind, x, y, z, width, height) {
  box(M.wood, x, y, z + .017, width + .05, height + .025, .034);
  label(M, x, y, z + .038, width, height, [0, (kind - 1) * 56, 256, 56]);
}

function hall(M) {
  box(M.plinth, .05, .08, .3625, 1.58, .16, 3.28);
  box(M.trim, .05, .985, .3625, 1.5, 1.65, 3.2);
  box(M.roof, .05, 1.875, .3625, 1.8, .13, 3.5);
  box(M.canopy, .05, 1.94, .3625, 1.75, .16, 3.45);
  for (const x of [-.85, .95]) box(M.wall, x, 1.95, .3625, .1, .28, 3.5);
  for (const z of [-1.3875, 2.1125]) box(M.wall, .05, 1.95, z, 1.8, .28, .1);
  for (const x of [-.475, .575]) pane(M, x, .955, 1.9625, .81, 1.15, '+z', 1);
}

function stairHandrail(M, x, lowY, lowZ, highY, highZ) {
  // The source handrails are 5 cm hexagonal tubes, including their end caps.
  const rise = highY - lowY, run = lowZ - highZ, length = Math.hypot(rise, run);
  const ring = (y, z) => Array.from({ length: 6 }, (_, i) => {
    const a = i * Math.PI / 3;
    return [x + Math.cos(a) * .025, y + Math.sin(a) * .025 * run / length, z + Math.sin(a) * .025 * rise / length];
  });
  const bottom = ring(lowY, lowZ), top = ring(highY, highZ);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, a = (i + .5) * Math.PI / 3;
    face(M.canopy, [bottom[i], bottom[j], top[j], top[i]], [Math.cos(a), Math.sin(a) * run / length, Math.sin(a) * rise / length]);
  }
  face(M.canopy, bottom, [0, -rise, run]);
  face(M.canopy, top, [0, rise, -run]);
}

function stairAndBalcony(M, b) {
  const z = b.z;
  // Ten separate 20.1 cm step slabs, at the same run and rise as the original.
  for (let i = 0; i < 10; i++) {
    const yy = .1005 + i * .181, zz = z + 3.155 - i * .19;
    box(M.plinth, 2.35, yy, zz, .85, .201, .215);
    box(M.trim, 2.35, yy + .105, zz + .065, .81, .009, .045);
  }
  const lowZ = z + 3.25, highZ = z + 1.35, lowY = .6, highY = 2.41;
  for (const xx of [1.925, 2.775]) {
    stairHandrail(M, xx, lowY, lowZ, highY, highZ);
    for (const i of [0, 4, 8]) {
      const zz = z + 3.155 - i * .19, step = .201 + i * .181;
      const top = lowY + (lowZ - zz) / (lowZ - highZ) * (highY - lowY);
      box(M.canopy, xx, (step + top) / 2, zz, .035, top - step, .035);
    }
  }
  box(M.plinth, 2.29, 1.895, z + 1.175, .98, .13, .5);
  // The side opening is refined into a usable upper-family door at the landing.
  onWall(1.8, 2.595, z + 1.1, '+x', () => {
    box(M.door, 0, 0, .035, .6, 1.27, .07);
    for (const s of [-1, 1]) box(M.trim, s * .3325, 0, .04, .065, 1.27, .075);
    box(M.trim, 0, .6025, .04, .6, .065, .075);
    // Keep the original 60 x 80 cm green upper pane and thin crossbars.
    box(M.glass, 0, .17, .087, .6, .8, .036);
    box(M.trim, 0, .17, .113, .035, .8, .024);
    box(M.trim, 0, .1225, .113, .6, .035, .024);
    box(M.brass, .22, -.43, .1, .025, .17, .03);
    label(M, 0, -.36, .074, .2, .075, [86, 233, 84, 23]);
  });
  box(M.plinth, -.4, 1.905, z + 2.1, 3.9, .11, .48);
  box(M.trim, -.4, 2.4575, z + 2.34, 3.9, .055, .055);
  for (const xx of [-2.35, 1.55]) box(M.trim, xx, 2.205, z + 2.1, .045, .55, .48);
  for (let i = 0; i <= 6; i++) box(M.canopy, -2.35 + i * .65, 2.18, z + 2.34, .035, .5, .035);
  // A folded blanket hangs from the existing balcony rail, below the handrail.
  box(M.curtain, .25, 2.3, z + 2.38, .45, .28, .03);
  box(M.curtain, .25, 2.445, z + 2.345, .45, .035, .075);
  for (let i = 0; i < 3; i++) box(M.trim, .1 + i * .15, 2.3, z + 2.397, .02, .26, .004);
  plant(M, -2.03, z + 2.08, .73, 1.96);
}

function leaf(M, x, y, z, rx, ry, rz, material = M.leaf) {
  const ring = Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * Math.PI / 3) * rx, y, z + Math.sin(i * Math.PI / 3) * rz]);
  for (let i = 0; i < 6; i++) {
    face(material, [[x, y + ry, z], ring[i], ring[(i + 1) % 6]], [Math.cos((i + .5) * Math.PI / 3), 1, Math.sin((i + .5) * Math.PI / 3)]);
    face(material, [[x, y - ry, z], ring[(i + 1) % 6], ring[i]], [Math.cos((i + .5) * Math.PI / 3), -1, Math.sin((i + .5) * Math.PI / 3)]);
  }
}

function plant(M, x, z, scale, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .135 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .235 * scale, z, .143 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.wood, x, floor + .38 * scale, z, .025 * scale, .29 * scale, .025 * scale);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(M, x + Math.cos(a) * .065 * scale, floor + (.38 + i * .07) * scale, z + Math.sin(a) * .06 * scale,
      .13 * scale, .11 * scale, .1 * scale, i % 2 ? M.sage : M.leaf);
  }
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .34, .19, z, .045, .38, .25);
    box(M.dark, x + s * w * .34, .51, z - .105, .035, .47, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .395, z - .085 + i * .085, w, .045, .068);
  for (let i = 0; i < 2; i++) box(M.wood, x, .56 + i * .1, z - .11, w, .07, .035);
}

function airConditioner(M, b) {
  onWall(b.x - b.w / 2, 2.045, b.z + .45, '-x', () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .23, -.19, .075, .045, .035, .15);
      box(M.dark, s * .23, -.14, .018, .045, .12, .035);
    }
    roundedBox(M.trim, 0, 0, .078, .63, .32, .15, .018, { seg: 1, res: 10 });
    cylinder(M.dark, -.11, 0, .157, .125, .012, { axis: 'z', seg: 12, res: 10 });
    cylinder(M.steel, -.11, 0, .166, .047, .012, { axis: 'z', seg: 8, res: 10 });
    for (let i = 0; i < 4; i++) box(M.steel, .205, -.09 + i * .06, .16, .13, .018, .014);
    for (const yy of [-.065, .065]) box(M.steel, -.11, yy, .168, .225, .012, .012);
    box(M.pipe, .3, -.23, .035, .035, .28, .035);
  });
}

function pipes(M, b) {
  const top = .16 + b.floors * 1.65 - .1;
  for (const front of [false, true]) {
    const x = b.x - b.w / 2 + .1, z = b.z + (front ? 1 : -1) * (b.d / 2 + .04);
    cylinder(M.pipe, x, (top + .18) / 2, z, .025, top - .18, { seg: 8, res: 10 });
    for (const y of [.42, 1.6, 2.8].filter(y => y < top)) box(M.dark, x, y, b.z + (front ? 1 : -1) * (b.d / 2 + .0225), .065, .028, .075);
    cylinder(M.pipe, x, top + .02, z + (front ? .055 : -.055), .025, .11, { axis: 'z', seg: 8, res: 10 });
    cylinder(M.pipe, x, .18, z + (front ? .025 : -.025), .025, .08, { axis: 'z', seg: 8, res: 10 });
  }
}

function flowerBox(M, x, sillBottom, wall, width = .48) {
  const z = wall + .12;
  for (const side of [-1, 1]) box(M.dark, x + side * width * .32, sillBottom - .13, wall + .075, .035, .13, .16);
  box(M.pot, x, sillBottom - .075, z, width, .15, .14);
  box(M.mat, x, sillBottom + .002, z, width - .04, .008, .1);
  box(M.trim, x, sillBottom - .015, z + .074, width + .02, .035, .018);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * width * .26;
    leaf(M, xx, sillBottom + .045, z, .075, .06, .048, i % 2 ? M.sage : M.leaf);
    if (i !== 1) {
      box(M.leaf, xx, sillBottom + .095, z, .012, .11, .012);
      cylinder(i ? M.curtain : M.lamp, xx, sillBottom + .153, z, .038, .034, { axis: 'z', seg: 6, res: 10 });
    }
  }
}

function mailbox(M, x, y, z) {
  roundedBox(M.cloth, x, y, z + .065, .27, .33, .13, .015, { seg: 1, res: 10 });
  box(M.dark, x, y + .09, z + .136, .2, .022, .012);
  label(M, x, y - .025, z + .137, .2, .06, [0, 206, 86, 27]);
}

function bins(M, b) {
  const back = b.z - b.d / 2;
  for (let i = 0; i < 2; i++) {
    const x = b.x + (i - .5) * .34, z = back - .085;
    box(i ? M.sage : M.cloth, x, .215, z, .28, .43, .14);
    box(M.dark, x, .4425, z, .3, .035, .16);
    label(M, x, .27, z - .076, .22, .07, [86, 206, 84, 27], '-z');
  }
}

function fitCatalog(row, start) {
  const parts = allParts().slice(start), solids = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solids.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...solids.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d];
  // Only reconcile the rounding of the measured source with the catalog;
  // a real geometry overflow is an error, never silently squeezed to fit.
  if (target.some((n, k) => Math.abs(max[k] - min[k] - n) > .006)) throw Error(`bld447 extent: ${min} .. ${max}`);
  const scale = target.map((n, k) => n / (max[k] - min[k]));
  const origin = min.map((v, k) => k === 1 ? v : (v + max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - origin[i % 3]) * scale[i % 3];
    for (let i = 0; i < p.normals.length; i += 3) p.normals.splice(i, 3, ...unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    p.box = { min: p.box.min.map((v, k) => (v - origin[k]) * scale[k]), max: p.box.max.map((v, k) => (v - origin[k]) * scale[k]) };
  }
}

export async function makeMultigeneration(row, kind) {
  const start = allParts().length, f = form(kind), materials = [], M = {};
  const add = (name, color, extra = {}) => { M[name] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', kind === 2 ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', kind === 2 ? [.115, .225, .29, 1] : kind === 3 ? [.12, .285, .245, 1] : [.13843, .26225, .22697, 1]);
  add('brass', [.61721, .40198, .16513, 1]);
  add('dark', rgb(P.charcoal)); add('steel', rgb(P.warmGrey));
  add('pipe', [.29, .39, .39, 1]);
  add('wood', [.75, .6, .4, 1], { texture: 1 });
  add('curtain', rgb(kind === 2 ? P.peach : P.cream));
  add('cloth', rgb(kind === 2 ? P.navy : kind === 3 ? P.clay : P.teal));
  add('sage', rgb(P.sage)); add('leaf', [.23, .44, .18, 1]);
  add('pot', [.65, .29, .15, 1]); add('mat', [.21, .29, .22, 1]);
  add('lamp', rgb(P.butter)); add('labels', [1, 1, 1, 1], { texture: 0 });

  for (const b of f.blocks) houseBlock(M, b, true);
  if (kind === 3) hall(M);
  const frontWall = kind === 3 ? 1.9625 : f.blocks[0].z + f.blocks[0].d / 2;
  entry(M, row, kind, { wall: frontWall });
  if (kind === 1) entry(M, row, kind, { wall: 1.874, entrance: { x: 1.54, z: 2.014 }, width: .96, secondary: true });
  if (kind === 2) stairAndBalcony(M, f.blocks[0]);

  if (kind === 1) sign(M, kind, -1.41, 2.025, 1.374, 1.6, .29);
  else if (kind === 2) sign(M, kind, -.4, 3.3, 1.24253, 1.6, .25);
  else sign(M, kind, .05, 1.95, 2.1625, 1.55, .25);

  bench(M, ...f.bench);
  for (const p of f.plants) plant(M, ...p);
  airConditioner(M, f.blocks[0]);
  for (const b of f.blocks) pipes(M, b);
  const binBlock = f.blocks.at(-1);
  bins(M, binBlock);
  if (kind === 1) {
    mailbox(M, -2.66, 1.02, frontWall);
    flowerBox(M, -1.92667, 2.2, frontWall);
  } else if (kind === 2) {
    mailbox(M, -2.3, 1.02, frontWall);
  } else {
    mailbox(M, -2.84, 1.02, 1.4125);
    flowerBox(M, -2.18333, 2.2, 1.4125, .44);
    flowerBox(M, 2.18333, .55, 1.4125, .44);
  }
  fitCatalog(row, start);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
