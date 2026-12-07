import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld320-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// The reviewed bld202 row-derived plan, using measured T07 shell and overhang offsets.
// A has a hipped roof; the B rest building and B office have full left-right gables.
function form(row, office) {
  const B = row.short.includes('-b-');
  if (office) {
    const bw = row.w - .4, bd = row.d - (B ? .49 : .4);
    return { B, office, bw, bd, cx: 0, cz: 0, left: -bw / 2, right: bw / 2,
      front: bd / 2, back: -bd / 2, top: 2.92, eave: B ? 2.96 : 3.025,
      ridge: B ? row.h - .0683 : row.h, rw: row.w, rd: row.d - (B ? .09 : 0) };
  }
  const bw = row.w - 1, bd = row.d - (B ? 1.645 : 1.65), cz = B ? -.5775 : -.575;
  return { B, office, bw, bd, cx: 0, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: 2.68, eave: 2.68,
    ridge: B ? row.h - .0683 : row.h, rw: bw + (B ? .4 : .5), rd: bd + .4,
    wx: [-.28 * bw, .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function roof(M, f, H) {
  if (f.office && !f.B) {
    // The original olive roof is a solid 15 cm slab, not a new pitched roof.
    box(M.olive, 0, 3.025, 0, f.rw, .15, f.rd);
    // A compact soffit vent attaches to its underside without raising the roof.
    box(M.steel, f.bw * .24, 2.935, -.51, .46, .03, .19);
    for (let i = 0; i < 4; i++) box(M.metal, f.bw * .24 - .15 + i * .10, 2.912, -.51, .038, .016, .13);
  } else {
    const hw = f.rw / 2, hd = f.rd / 2, z = f.cz;
    const fl = [-hw, f.eave, z + hd], fr = [hw, f.eave, z + hd];
    const bl = [-hw, f.eave, z - hd], br = [hw, f.eave, z - hd];
    const rl = [-hw * (f.B ? 1 : .5), f.ridge, z], rr = [hw * (f.B ? 1 : .5), f.ridge, z];
    face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
    if (f.B) {
      face(M.slate, [[-hw, f.eave - .1, z - hd], [-hw, f.eave - .1, z + hd], fl, rl, bl]);
      face(M.slate, [[hw, f.eave - .1, z + hd], [hw, f.eave - .1, z - hd], br, rr, fr]);
      cylinder(M.slate, 0, H - .05, z, .05, f.rw, { axis: 'x', seg: 6, res: 20 });
    } else {
      face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
      for (const s of [-1, 1]) box(M.slate, s * (hw - .05), f.eave, z, .10, .12, f.rd);
    }
    for (const s of [-1, 1]) box(M.slate, 0, f.eave - (f.B ? .05 : 0), z + s * hd,
      f.rw, .12, f.B ? .09 : .10);
  }
  if (!f.office || f.B) {
    // A low, broad vent seated in the rear slope, safely below the original ridge.
    const x = f.bw * .24, z = f.cz - f.rd * .33;
    const y = f.eave + (f.ridge - f.eave) * .34;
    box(M.steel, x, y + .025, z, .54, .19, .30);
    box(M.slate, x, y + .132, z, .60, .035, .35);
    for (let i = 0; i < 4; i++) box(M.metal, x, y - .015 + i * .035, z - .159, .40, .012, .018);
  }
}

function window(M, x, y, z, w, h, angle, scene = 0) {
  local(x, y, z, angle, () => {
    // The source uses flat opaque jade glass, 65 mm borders and 35 mm mullions.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .110, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .110, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    // Shallow room furnishings sit inside the sill and beneath the outer bars.
    if (scene === 1) {
      box(M.wood, 0, -h * .25, .103, w - .23, .025, .025);
      for (let i = 0; i < 3; i++) {
        box([M.peach, M.paper, M.sky][i], -.15 + i * .15, -h * .25 + .10, .105, .10, .17 + i % 2 * .035, .014);
      }
    } else if (scene === 2) {
      box(M.metal, .04, -.08, .104, .26, .19, .018);
      box(M.sky, .04, -.065, .115, .21, .13, .008);
      box(M.metal, .04, -.20, .105, .035, .07, .02);
      box(M.wood, .04, -.245, .104, .38, .025, .03);
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .02, .101, .055, h - .20, .01);
      box(M.pot, .13, -h / 2 + .14, .103, .105, .12, .015);
      box(M.leaf, .13, -h / 2 + .25, .106, .14, .13, .012);
    }
  });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .045, .12, .20, .09);
    box(M.lamp, 0, 0, .099, .08, .13, .018);
    box(M.metal, 0, .116, .065, .17, .032, .14);
  });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .245 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.dark, x, floor + .265 * scale, z, .119 * scale, .01, { seg: 8, res: 8 });
  box(M.wood, x, floor + .37 * scale, z, .024, .25 * scale, .024);
  for (let i = 0; i < 3; i++) {
    const yy = floor + (.41 + i * .06) * scale;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .055 * scale,
      yy, z + Math.sin(i * 2.4) * .045 * scale, .23 * scale, .22 * scale, .17 * scale, .05 * scale, soft);
    transform(p, { rotY: i * 61, about: [x, yy, z] });
  }
}

function bench(M, x, z, width, floor = 0, seat = .46) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, floor + (seat - .025) / 2, z, .055, seat - .025, .31);
    box(M.metal, x + s * width * .36, floor + seat + .10, z - .13, .04, .33, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + seat, z - .11 + i * .105, width, .05, .085, { uv: .8 });
  for (const y of [.17, .28]) box(M.wood, x, floor + seat + y, z - .13, width, .08, .035, { uv: .8 });
}

function bins(M, x, z, floor = 0, angle = 0) {
  local(x, floor, z, angle, () => {
    for (let i = 0; i < 2; i++) {
      const xx = i * .34;
      roundedBox(i ? M.olive : M.accent, xx, .25, 0, .27, .50, .23, .02, soft);
      box(M.metal, xx, .515, 0, .29, .035, .25);
      box(M.dark, xx, .43, .122, .15, .045, .014);
      atlas(M.labels, [i * 128, 96, 128, 32], xx, .29, .122, .23, .07);
    }
  });
}

function notice(M, x, y, z, angle, office = false, width = .55) {
  local(x, y, z, angle, () => {
    box(M.accent, 0, 0, .027, width, width * 1.20, .054);
    atlas(M.notices, [office ? 128 : 0, 0, 128, 160], 0, 0, .060, width - .055, width * 1.20 - .055);
  });
}

function airConditioner(M, x, y, z, angle = 180, slim = false) {
  local(x, y, z, angle, () => {
    const depth = slim ? .13 : .21;
    for (const s of [-1, 1]) {
      box(M.metal, s * .26, -.24, depth / 2, .04, .035, depth);
      box(M.metal, s * .26, -.16, .016, .04, .19, .032);
    }
    roundedBox(M.trim, 0, 0, depth / 2, .75, .43, depth, .022, soft);
    cylinder(M.dark, -.16, 0, depth + .007, .143, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.16, 0, depth + .018, .048, .01, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.16, i * .047, depth + .022, .24, .012, .01);
    for (let i = 0; i < 5; i++) box(M.pipe, .22, -.13 + i * .06, depth + .008, .15, .018, .012);
    box(M.pipe, .42, -.30, .02, .035, .43, .04);
  });
}

function restShell(M, f) {
  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (f.top + .18) / 2, f.cz, f.bw, f.top - .18, f.bd);
  // A restrained base course and corner joints leave the large cream walls flat.
  box(M.trim, 0, .245, f.cz, f.bw + .014, .13, f.bd + .014);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.trim, sx * (f.bw / 2 - .045), 1.43, f.cz + sz * (f.bd / 2 + .011), .09, 2.48, .022);
  }
  for (const x of f.wx) for (let i = 0; i < 2; i++) window(M, x, 1.1075 + i * 1.25, f.front, .77, .755, 0, i ? 0 : 1);
  for (const s of [-1, 1]) for (const z of f.sideZ) for (let i = 0; i < 2; i++) {
    window(M, s * f.bw / 2, 1.1075 + i * 1.25, z, .73, .755, s * 90, i ? 0 : 2);
  }
  for (const x of [-f.bw * .25, f.bw * .25]) window(M, x, 1.22, f.back, .73, .78, 180, 0);
}

function restEntry(M, f, row) {
  const edge = row.d / 2, front = edge - .065, back = f.front, depth = front - back;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.z - edge - .2) > .0001) {
    throw Error('Unexpected T07 rest entrance approach');
  }
  // Catalog markers include a 20 cm approach. The door meets the footprint edge
  // on that exact x axis, with returned jambs beneath the existing full canopy.
  for (const s of [-1, 1]) {
    box(M.trim, s * .415, 1.04, (front + back) / 2, .07, 1.72, depth);
    box(M.door, s * .415, 1.12, (front + back) / 2, .074, 1.20, depth - .08);
    box(M.trim, s * .415, 1.04, front - .012, .07, 1.72, .08);
  }
  box(M.trim, 0, 1.865, (front + back) / 2, .90, .07, depth + .08);
  box(M.door, 0, .985, front - .03, .76, 1.61, .06);
  for (const x of [-.23, 0, .23]) box(M.brass, x, .99, front + .009, .018, 1.38, .018);
  for (const s of [-1, 1]) box(M.glass, s * .15, 1.35, front + .011, .19, .34, .018);
  box(M.gold, .265, .97, front + .033, .027, .20, .025);
  for (const y of [.89, 1.05]) box(M.gold, .265, y, front + .015, .027, .025, .044);
  box(M.stone, 0, .04, edge - .19, 1.02, .08, .38);
  box(M.trim, 0, .12, edge - .22, .92, .08, .31);
  box(M.dark, 0, .167, edge - .18, .65, .013, .17);
  atlas(M.labels, [0, 192, 128, 32], -.06, .66, front + .005, .39, .085);
  // The lamp is mounted on a solid return attached to the entrance jamb.
  box(M.trim, .51, 1.56, front - .052, .13, .25, .105);
  lamp(M, .51, 1.56, front - .104);
  box(M.accent, -.53, 1.63, front - .025, .22, .14, .05);
  atlas(M.labels, [Number(f.B) * 128, 0, 128, 32], -.53, 1.63, front + .006, .20, .105);
}

function rearDoor(M, f) {
  local(-f.bw * .06, 0, f.back, 180, () => {
    box(M.door, 0, .99, .056, .68, 1.62, .065);
    for (const s of [-1, 1]) box(M.trim, s * .375, 1.045, .033, .07, 1.73, .066);
    box(M.trim, 0, 1.875, .033, .82, .07, .066);
    for (const dx of [-.20, 0, .20]) box(M.brass, dx, .99, .100, .017, 1.38, .018);
    box(M.gold, .23, .98, .128, .026, .18, .032);
    box(M.stone, 0, .045, .115, .90, .09, .23);
    box(M.trim, 0, .135, .085, .81, .09, .17);
    atlas(M.labels, [0, 128, 128, 32], 0, 1.62, .105, .41, .095);
  });
  lamp(M, -f.bw * .06 + .55, 1.72, f.back, 180);
}

function restCanopy(M, f, row) {
  const edge = row.d / 2, y = 2.165;
  box(M.olive, 0, y, f.front + .70, row.w, .13, 1.4);
  for (const s of [-1, 1]) {
    const x = s * (row.w / 2 - .10), z = edge - .10;
    box(M.post, x, 1.05, z, .10, 2.10, .10);
    box(M.brass, x, .07, z, .105, .14, .105);
    box(M.post, x, 2.06, z - .11, .10, .08, .32);
  }
  // Original standing sign above the wall/inside the canopy, in its old place.
  box(M.accent, 0, 2.075, f.front + .10, 1.8, .75, .09);
  atlas(M.names, [256 + Number(f.B) * 128, 0, 128, 128], 0, 2.075, f.front + .151, 1.70, .66, '+z', 512, 256);
  // Readable hanging repeat and subtle valance marks on the full-width slab.
  const signY = 1.94;
  box(M.accent, 0, signY, edge - .040, 3.35, .32, .065);
  atlas(M.names, [6, Number(f.B) * 64 + 6, 244, 34], 0, signY, edge - .0015, 3.26, .25, '+z', 512, 256);
  for (const x of [-1.35, 1.35]) box(M.metal, x, 2.105, edge - .040, .022, .04, .022);
  for (let i = 0, n = Math.floor(row.w / .40); i < n; i += 2) {
    box(M.trim, -row.w / 2 + (i + .5) * row.w / n, 2.155, edge - .005, .075, .065, .010);
  }
  for (const x of [-f.bw * .26, f.bw * .26]) {
    box(M.metal, x, 2.075, f.front + .73, .32, .05, .11);
    box(M.lamp, x, 2.044, f.front + .73, .25, .012, .075);
  }
}

function restUtilities(M, f) {
  // AC and rainwater fittings use the roof overhang; none widens the footprint.
  airConditioner(M, f.left, 1.85, f.cz + .03, -90);
  for (const x of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, x, 1.39, f.back - .065, .032, 2.50, { seg: 8, res: 8 });
    box(M.pipe, x, 2.62, f.back - .135, .064, .07, .21);
    for (const y of [.45, 1.45, 2.45]) box(M.metal, x, y, f.back - .033, .082, .03, .066);
    box(M.pipe, x, .145, f.back - .10, .064, .07, .135);
  }
  bins(M, f.right - .77, f.back - .115, 0, 180);
  box(M.steel, f.left + .48, 1.43, f.back - .043, .34, .48, .086);
  box(M.brass, f.left + .59, 1.43, f.back - .094, .02, .08, .015);
  box(M.pipe, f.left + .48, .76, f.back - .02, .028, .86, .04);
}

function restDetails(M, f, row) {
  bench(M, f.wx[1], f.front + .64, f.B ? 1.48 : 1.30);
  plant(M, f.left + .33, f.front + .56, f.B ? 1 : .86);
  plant(M, f.right - .35, f.front + .61, .78);
  notice(M, -1.20, 1.27, f.front, 0, false, .48);
  // A coffee machine is fixed below the left window, leaving a clear door path.
  const x = f.wx[0], z = f.front + .36;
  box(M.metal, x, .035, z, .57, .07, .39);
  roundedBox(f.B ? M.door : M.peach, x, .56, z, .53, 1.05, .34, .025, soft);
  box(M.dark, x, .75, z + .181, .40, .42, .022);
  atlas(M.notices, [0, 160, 128, 96], x, .75, z + .199, .34, .34);
  box(M.dark, x, .39, z + .18, .33, .085, .025);
  box(M.steel, x, .34, z + .22, .37, .025, .12);
  box(M.brass, x + .17, .59, z + .198, .035, .045, .018);
  for (const s of [-1, 1]) {
    box(M.accent, s * f.bw * .28, 1.82, f.front + .035, .72, .19, .07);
    atlas(M.labels, [s < 0 ? 0 : 128, 64, 128, 32], s * f.bw * .28, 1.82, f.front + .076, .66, .14);
  }
  if (f.B) {
    // Two anchored cycle hoops distinguish the expanded rest building.
    const x = f.left + 1.02, z = f.front + .97;
    for (const dx of [-.19, .19]) {
      box(M.steel, x + dx, .018, z, .10, .036, .39);
      for (const dz of [-.15, .15]) box(M.pipe, x + dx, .31, z + dz, .035, .59, .035);
      box(M.pipe, x + dx, .615, z, .035, .035, .335);
    }
  } else {
    // A's shallow cream wall box is fixed beneath the information notice.
    box(M.trim, -1.20, .71, f.front + .055, .40, .23, .11);
    box(M.accent, -1.20, .79, f.front + .116, .29, .027, .014);
    atlas(M.labels, [0, 160, 128, 32], -1.20, .69, f.front + .117, .32, .07);
  }
}

function officeShell(M, f) {
  box(M.stone, 0, .06, 0, f.bw, .12, f.bd);
  box(M.floor, 0, .128, 0, f.bw - .02, .016, f.bd - .02);
  // The jade rear screen and all four original 9 cm posts are retained. Front
  // and side cut-aways stay open, with no new facade or enclosing glass wall.
  box(M.jadeWall, 0, 1.52, f.back, f.bw, 2.8, .08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.trim, sx * (f.bw / 2 - .08), 1.52, sz * (f.bd / 2 - .08), .09, 2.8, .09);
    box(M.brass, sx * (f.bw / 2 - .08), .18, sz * (f.bd / 2 - .08), .094, .12, .094);
    if (f.B) {
      const z = sz * (f.bd / 2 - .08), high = f.eave + (f.ridge - f.eave) * (1 - (Math.abs(z) + .045) / (f.rd / 2));
      box(M.trim, sx * (f.bw / 2 - .08), (2.92 + high) / 2, z, .09, high - 2.92, .09);
    }
  }
  for (const sx of [-1, 1]) box(M.trim, sx * (f.bw / 2 - .08), 2.925, 0, .09, .09, f.bd - .07);
  box(M.trim, 0, 2.925, f.back + .04, f.bw - .16, .09, .09);
  box(M.trim, 0, 2.925, 0, f.bw - .16, .07, .09);
  box(M.trim, 0, 2.925, f.front - .02, f.bw - .16, .07, .09);
  // Narrow joints and a skirting board give the exposed room a finished floor.
  box(M.trim, 0, .21, f.back + .049, f.bw - .18, .15, .018);
  for (let i = 1; i < 6; i++) box(M.stone, -f.bw / 2 + i * f.bw / 6, .138, 0, .012, .003, f.bd - .05);
  box(M.stone, 0, .138, .32, f.bw - .05, .003, .012);
}

function booth(M, f) {
  const x = -f.bw * .30, z = 0;
  box(M.booth, x, .945, z, 1.10, 1.65, 1.0);
  box(M.trim, x, 1.755, z, 1.10, .03, 1.0);
  window(M, x, 1.115, .50, .83, .83, 0, 2);
  for (const s of [-1, 1]) box(M.trim, x + s * .50, .47, .506, .045, .64, .012);
  box(M.trim, x, .31, .506, 1.04, .035, .012);
  // Full framed staff door on the booth's right-hand wall, not across the open room.
  local(x + .55, 0, -.02, 90, () => {
    box(M.door, 0, .88, .027, .57, 1.43, .054);
    for (const s of [-1, 1]) box(M.trim, s * .315, .92, .026, .06, 1.52, .052);
    box(M.trim, 0, 1.65, .026, .69, .06, .052);
    box(M.glass, 0, 1.28, .065, .38, .36, .022);
    box(M.gold, .20, .87, .081, .025, .17, .028);
    box(M.trim, 0, .15, .10, .72, .06, .20);
  });
  lamp(M, x + .42, 1.56, .50);
  box(M.accent, x, .49, .516, .68, .16, .032);
  atlas(M.labels, [128, 128, 128, 32], x, .49, .538, .62, .12);
}

function officeFurniture(M, f, row) {
  // Original bench locations and warm wooden seats, now with actual supports.
  // The left seat is set just behind the booth rather than intersecting its box.
  bench(M, -.32 * f.bw, -.77, .22 * f.bw, .136, .429);
  bench(M, .32 * f.bw, -.18 * f.bd, .22 * f.bw, .136, .429);
  const ix = 2 + Number(f.B);
  box(M.accent, 0, 2.525, f.back + .10, 1.50, .75, .09);
  atlas(M.names, [256 + Number(f.B) * 128, 128, 128, 128], 0, 2.525, f.back + .151, 1.41, .66, '+z', 512, 256);
  notice(M, .98, 1.74, f.back + .04, 0, true, .50);
  // A small computer desk and chair make the cut-away read as a working office.
  const x = .18, z = f.back + .35;
  for (const s of [-1, 1]) box(M.metal, x + s * .36, .54, z, .045, .81, .34);
  box(M.wood, x, .965, z, .85, .04, .43);
  box(M.metal, x, 1.16, z - .05, .36, .28, .045);
  box(M.sky, x, 1.17, z - .02, .29, .19, .016);
  box(M.metal, x, 1.00, z - .04, .035, .08, .04);
  box(M.metal, x, .994, z + .12, .30, .014, .11);
  box(M.paper, x + .29, 1.01, z + .04, .18, .05, .20);
  box(M.accent, x, .54, z + .49, .37, .065, .36);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.metal, x + sx * .145, .32, z + .49 + sz * .13, .027, .37, .027);
  for (const sx of [-1, 1]) box(M.metal, x + sx * .145, .74, z + .65, .027, .37, .027);
  roundedBox(M.accent, x, .87, z + .65, .37, .24, .045, .025, soft);
  bins(M, f.right - .78, f.front - .30, .136);
  plant(M, f.left + .30, f.front - .31, .72, .136);
  plant(M, f.right - .31, f.back + .40, .65, .136);
  // Entrance remains the original unobstructed passage at the catalog marker.
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected office entrance normal');
  box(M.stone, row.entrance.x, .025, row.entrance.z - .15, 1.04, .05, .30);
  box(M.dark, row.entrance.x, .145, f.front - .16, .79, .018, .26);
  for (const x of [-f.bw * .20, f.bw * .20]) {
    box(M.metal, x, 2.87, 0, .35, .04, .16);
    box(M.lamp, x, 2.843, 0, .28, .014, .11);
  }
  box(M.accent, 0, 2.73, f.front - .02, 3.02, .32, .07);
  atlas(M.names, [6, ix * 64 + 6, 244, 34], 0, 2.73, f.front + .021, 2.94, .24, '+z', 512, 256);
  for (const x of [-1.22, 1.22]) box(M.metal, x, 2.925, f.front - .02, .025, .07, .025);
  box(M.accent, f.left + .08, 2.04, f.front - .052, .30, .15, .04);
  atlas(M.labels, [Number(f.B) * 128, 32, 128, 32], f.left + .08, 2.04, f.front - .026, .27, .11);
  if (f.B) {
    const x = 1.08, z = f.front - .39;
    box(M.metal, x, .16, z, .46, .048, .37);
    box(M.metal, x, .55, z, .11, .74, .14);
    roundedBox(M.accent, x, 1.08, z, .43, .39, .20, .025, soft);
    box(M.dark, x, 1.10, z + .108, .35, .25, .016);
    atlas(M.notices, [128, 160, 128, 96], x, 1.10, z + .123, .30, .20);
    box(M.gold, x + .13, .94, z + .118, .04, .035, .018);
    box(M.steel, x, .83, z + .075, .40, .035, .29);
    box(M.accent, x, .73, z + .235, .32, .16, .035);
    atlas(M.labels, [128, 160, 128, 32], x, .73, z + .258, .29, .11);
  } else {
    const x = f.right - 1.23, z = f.back + .23;
    roundedBox(M.trim, x, .61, z, .36, .94, .30, .022, soft);
    box(M.accent, x, .74, z + .157, .28, .27, .018);
    for (const s of [-1, 1]) {
      box(s < 0 ? M.sky : M.peach, x + s * .065, .78, z + .184, .035, .04, .037);
      box(M.steel, x + s * .065, .73, z + .182, .018, .07, .034);
    }
    box(M.steel, x, .57, z + .19, .28, .025, .12);
    cylinder(M.sky, x, 1.22, z, .115, .28, { seg: 8, res: 8 });
    cylinder(M.paper, x, 1.083, z, .08, .035, { seg: 8, res: 8 });
    atlas(M.labels, [0, 224, 128, 32], x, .45, z + .158, .27, .07);
  }
}

function officeUtilities(M, f) {
  airConditioner(M, f.bw * .24, 1.91, f.back - .04, 180, true);
  for (const x of [f.left + .14, f.right - .14]) {
    cylinder(M.pipe, x, 1.54, f.back - .092, .027, 2.72, { seg: 8, res: 8 });
    box(M.pipe, x, 2.87, f.back - .12, .055, .07, .11);
    for (const y of [.40, 1.56, 2.72]) box(M.metal, x, y, f.back - .064, .075, .025, .048);
    box(M.pipe, x, .18, f.back - .11, .055, .065, .095);
  }
  const ex = f.left + .53;
  box(M.steel, ex, 1.38, f.back - .084, .36, .52, .088);
  box(M.brass, ex + .11, 1.38, f.back - .135, .02, .09, .014);
  box(M.pipe, ex, .73, f.back - .06, .028, .83, .04);
  box(M.accent, 0, 2.37, f.back - .052, 1.69, .39, .024);
  atlas(M.notices, [128, 160, 128, 96], 0, 2.37, f.back - .071, .47, .33, '-z');
  for (let i = 0; i < 4; i++) box(M.steel, -.47, 2.25 + i * .073, f.back - .072, .50, .025, .018);
}

function assertBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const targetMin = [-row.w / 2, 0, -row.d / 2], targetMax = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - targetMin[k]) > 1e-6 || Math.abs(max[k] - targetMax[k]) > 1e-6) {
    throw Error(`T07 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${targetMin[k]} .. ${targetMax[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`T07 point budget exceeded: ${points}`);
}

async function makeBuilding(row, office) {
  const f = form(row, office), M = {}, materials = [];
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld320-${name}`, color, ...extra }) - 1;
  // Original linear colors; cream is corrected for the game's pale renderer.
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .5210, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('glass', [.3467, .6240, .5583, 1]);
  add('jadeWall', f.B ? [.30, .59, .51, 1] : [.3467, .6240, .5583, 1]);
  add('booth', f.B ? [.96, .885, .70, 1] : [.9473, .8714, .7084, 1]);
  add('olive', f.B ? [.255, .350, .15, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .4020, .1651, 1]); add('brass', [.6172, .4020, .1651, 1]);
  add('gold', [.6584, .4397, .1470, 1]);
  const accent = f.B ? [.085, .16, .28, 1] : [.1384, .2623, .2270, 1];
  add('door', accent); add('accent', accent); add('metal', rgba(P.charcoal, .44));
  add('dark', rgba(P.charcoal, .29)); add('steel', rgba(P.steel, .50)); add('pipe', rgba(P.teal, .50));
  add('paper', rgba(P.cream)); add('curtain', rgba(f.B ? P.peach : P.ivory));
  add('floor', rgba(P.sand)); add('sky', rgba(P.sky, .78)); add('peach', rgba(P.clay, .85));
  add('pot', rgba(f.B ? P.teal : P.clay, .72)); add('leaf', rgba(P.sage, .41));
  add('leafLight', rgba(P.mint, .55)); add('lamp', rgba(P.butter));
  for (const [key, texture] of [['names', 0], ['labels', 1], ['notices', 2], ['wood', 3]]) add(key, [1, 1, 1, 1], { texture });

  if (office) {
    officeShell(M, f); roof(M, f, row.h); booth(M, f);
    officeFurniture(M, f, row); officeUtilities(M, f);
  } else {
    restShell(M, f); roof(M, f, row.h); restCanopy(M, f, row);
    restEntry(M, f, row); rearDoor(M, f); restUtilities(M, f); restDetails(M, f, row);
  }
  assertBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeRest(row) { return makeBuilding(row, false); }
export async function makeOffice(row) { return makeBuilding(row, true); }
