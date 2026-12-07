import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, RECTS } from './_bundle-bld450-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

function bounds(positions) {
  return { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) };
}

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), normal = n.map(v => v / length), positions = vertices.flat();
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions, normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(v => [v[0], v[2]]), indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

function local(x, y, z, rotY, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? rh : rw)) / 256);
  return p;
}

function tube(material, x, y, z, r, length, axis = 'y', seg = 8) {
  return cylinder(material, x, y, z, r, length, { axis, seg, res: 10 });
}

function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y + ry, z], [x, y - ry, z], [x - rx, y, z],
    [x, y, z + rz], [x + rx, y, z], [x, y, z - rz]];
  const positions = vertices.flat(), normals = [[0, 1, 0], [0, -1, 0], [-1, 0, 0],
    [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat();
  allParts().push({ material, positions, normals, uvs: Array(12).fill(0),
    indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.95, .875, .70, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.055, .14, .255, 1], [.31, .08, .065, 1]][kind - 1]);
  add('wood', [.61721, .40198, .16513, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('clear', [.34670, .62396, .55834, .10], { alpha: 'blend' });
  add('linen', rgba(P.cream));
  add('cloth', rgba([P.peach, P.sky, P.blush][kind - 1]));
  add('iron', rgba(P.charcoal, .35));
  add('steel', rgba(P.steel, .50));
  add('pipe', rgba(P.teal, .52));
  add('pot', rgba(P.clay, .72));
  add('soil', rgba(WOODS.walnut.base, .18));
  add('leaf', [.17, .32, .12, 1]);
  add('leafLight', rgba(P.sage, .65));
  add('flower', rgba(kind === 2 ? P.butter : P.blush));
  add('lamp', rgba(P.butter));
  add('labels', [1, 1, 1, 1], { texture: 0 });
  add('timber', [1, 1, 1, 1], { texture: 1 });
  return { M, materials };
}

// Each dimension follows its original measured plan. The outer roof fascias
// (001/002) and original parapets (003) establish the exact catalog envelope.
export function form(row, kind) {
  const base = .16, wallH = 1.65, cz = -.26;
  if (kind === 1) return { kind, base, wallH, cz, w: row.w - .4, d: row.d - .92,
    front: cz + (row.d - .92) / 2, back: cz - (row.d - .92) / 2, eave: base + wallH };
  if (kind === 2) return { kind, base, wallH, cz, w: row.w - 4.1, d: row.d - .92,
    wingW: 2.4, wingD: row.d - 2.22, wingX: row.w / 2 - 1.4,
    front: cz + (row.d - .92) / 2, back: cz - (row.d - .92) / 2,
    wingFront: cz + (row.d - 2.22) / 2, wingBack: cz - (row.d - 2.22) / 2, eave: base + wallH };
  return { kind, base, wallH, w: row.w - 3.75, d: row.d - 1.1,
    leftX: -row.w / 2 + 2.05, leftZ: -.35, rightX: row.w / 2 - 1.9, rightZ: .55,
    rightW: row.w - 4.05, rightD: row.d - 1.5, front: 1.5, back: -1,
    leftFront: 1.75, leftBack: -2.45, rightFront: 2.45, rightBack: -1.35, eave: row.h - .28 };
}

function hip(M, x, z, w, d, eave, ridge) {
  const fl = [x - w / 2, eave, z + d / 2], fr = [x + w / 2, eave, z + d / 2];
  const bl = [x - w / 2, eave, z - d / 2], br = [x + w / 2, eave, z - d / 2];
  const rl = [x - w / 4, ridge, z], rr = [x + w / 4, ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, x, eave, z + s * d / 2, w, .12, .10);
    box(M.roof, x + s * w / 2, eave, z, .10, .12, d);
  }
}

function mass(M, x, z, w, d, height, belt = false) {
  box(M.plinth, x, .08, z, w + .08, .16, d + .08);
  box(M.wall, x, .16 + height / 2, z, w, height, d);
  if (belt) box(M.trim, x, 1.8125, z, w + .09, .075, d + .09);
}

function flatRoof(M, x, z, w, d, top, connector = false) {
  box(M.roof, x, top - .215, z, w, .13, d);
  if (connector) box(M.canopy, x, top - .15, z, w - .05, .16, d - .05);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * w / 2, top - .14, z, .10, .28, d);
    box(M.wall, x, top - .14, z + s * d / 2, w, .28, .10);
  }
}

function structure(M, row, f) {
  if (f.kind === 1) {
    mass(M, 0, f.cz, f.w, f.d, f.wallH);
    hip(M, 0, f.cz, f.w + .3, f.d + .3, f.eave, row.h);
    // The original narrow veranda and its upright corner posts remain.
    box(M.plinth, 0, .215, 1.79, 5.7, .11, .58);
    for (const s of [-1, 1]) {
      box(M.trim, s * 1.71, .7675, 2.08, 2.28, .055, .055);
      box(M.trim, s * 2.85, .515, 1.79, .045, .55, .58);
      box(M.trim, s * 2.85, .985, 1.99, .08, 1.65, .08);
    }
    for (let i = -5; i <= 5; i++) if (Math.abs(i * .57) > .54)
      box(M.canopy, i * .57, .49, 2.08, .035, .50, .035);
  } else if (f.kind === 2) {
    mass(M, 0, f.cz, f.w, f.d, 3.3, true);
    hip(M, 0, f.cz, f.w + .3, f.d + .3, 3.46, row.h);
    for (const s of [-1, 1]) {
      mass(M, s * f.wingX, f.cz, f.wingW, f.wingD, f.wallH);
      hip(M, s * f.wingX, f.cz, f.wingW + .3, f.wingD + .3, f.eave, 2.51);
    }
  } else {
    mass(M, f.leftX, f.leftZ, f.w, f.d, 3.3, true);
    // A small recess at the inner corner lets the original offset entrance
    // reach its catalog marker without burying the right half of the door.
    const cutX = row.entrance.x + .565, right = f.rightX + f.rightW / 2;
    const cutZ = 1.47, back = f.rightZ - f.rightD / 2, top = 1.63;
    box(M.plinth, f.rightX, .08, f.rightZ, f.rightW + .08, .16, f.rightD + .08);
    box(M.wall, (cutX + right) / 2, 1.81, f.rightZ, right - cutX, 3.3, f.rightD);
    box(M.wall, (f.rightX - f.rightW / 2 + cutX) / 2, 1.81, (back + cutZ) / 2,
      cutX - f.rightX + f.rightW / 2, 3.3, cutZ - back);
    box(M.wall, (f.rightX - f.rightW / 2 + cutX) / 2, (3.46 + top) / 2, (cutZ + f.rightFront) / 2,
      cutX - f.rightX + f.rightW / 2, 3.46 - top, f.rightFront - cutZ);
    box(M.trim, f.rightX, 1.8125, f.rightZ, f.rightW + .09, .075, f.rightD + .09);
    mass(M, row.entrance.x, .25, 1.2, 2.5, f.wallH);
    flatRoof(M, f.leftX, f.leftZ, f.w + .3, f.d + .3, row.h);
    flatRoof(M, f.rightX, f.rightZ, f.rightW + .3, f.rightD + .3, row.h);
    flatRoof(M, row.entrance.x, .25, 1.5, 2.8, 2.09, true);
  }
}

// A ring, rather than a pale slab covering the pane. Its 65 mm borders and
// 35 mm mullions keep the original frame thickness while spending 48 points.
function frame(M, w, h) {
  const a = w / 2, b = h / 2, ow = a + .065, oh = b + .065, back = -.015, front = .060;
  const outer = [[-ow, -oh], [ow, -oh], [ow, oh], [-ow, oh]];
  const inner = [[-a, -b], [a, -b], [a, b], [-a, b]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, o = outer[i], p = outer[j], u = inner[i], v = inner[j];
    face(M.trim, [[...o, front], [...p, front], [...v, front], [...u, front]]);
    face(M.trim, [[...p, back], [...p, front], [...o, front], [...o, back]]);
    face(M.trim, [[...u, back], [...u, front], [...v, front], [...v, back]]);
  }
}

function window(M, x, y, z, w = .66, h = .77, angle = 0, detail = 0) {
  local(x, y, z, angle, () => {
    frame(M, w, h);
    decal(M.glass, 0, 0, .023, w, h, '+z');
    for (const s of [-1, 1]) decal(detail % 2 ? M.cloth : M.linen,
      s * (w / 2 - .045), .015, .027, .075, h - .06, '+z');
    // A low shelf, books or a small pot sit behind a clean, flat cover pane.
    if (detail) {
      box(M.wood, 0, -h / 2 + .11, .027, w * .71, .025, .016);
      if (detail % 3) {
        for (let i = 0; i < 3; i++) decal(i % 2 ? M.cloth : M.wood,
          -.13 + i * .07, -h / 2 + .18, .037, .045, .115 + (i % 2) * .035, '+z');
      } else {
        decal(M.pot, .13, -h / 2 + .18, .037, .12, .11, '+z');
        leaf(M.leafLight, .13, -h / 2 + .29, .037, .085, .105, .007);
      }
    }
    decal(M.clear, 0, 0, .048, w, h, '+z');
    box(M.trim, 0, 0, .075, .035, h, .024);
    box(M.trim, 0, -.0475, .075, w, .035, .024);
    box(M.trim, 0, -h / 2 - .070, .075, w + .22, .070, .19);
  });
}

function windows(M, row, f) {
  let detail = 0;
  const pane = (x, y, z, w = .66, angle = 0) => window(M, x, y, z, w, .77, angle, ++detail);
  if (f.kind === 1) {
    for (let i = -2; i <= 2; i++) {
      const x = i * f.w / 6;
      pane(x, 1.04, f.back, .66, 180);
      if (i) pane(x, 1.04, f.front);
    }
    for (const s of [-1, 1]) for (const z of [f.cz - f.d / 6, f.cz + f.d / 6])
      pane(s * f.w / 2, 1.04, z, .60, s * 90);
  } else if (f.kind === 2) {
    for (const y of [1.04, 2.69]) for (const s of [-1, 1]) {
      pane(s * f.w / 6, y, f.back, .66, 180);
      // The lower pair is partly occluded by the original entrance passage.
      pane(s * f.w / 6, y, f.front);
    }
    for (const s of [-1, 1]) {
      for (const z of [f.cz - f.d / 4, f.cz, f.cz + f.d / 4]) pane(s * f.w / 2, 2.69, z, .60, s * 90);
      for (const offset of [-.4, .4]) {
        pane(s * f.wingX + offset, 1.04, f.wingFront, .56);
        pane(s * f.wingX + offset, 1.04, f.wingBack, .56, 180);
      }
      for (const z of [f.cz - f.wingD / 6, f.cz + f.wingD / 6])
        pane(s * (row.w / 2 - .2), 1.04, z, .60, s * 90);
    }
  } else {
    for (const y of [1.04, 2.69]) {
      for (const offset of [-f.w / 4, 0, f.w / 4]) {
        pane(f.leftX + offset, y, f.leftFront, .6475);
        pane(f.leftX + offset, y, f.leftBack, .6475, 180);
      }
      for (const z of [f.leftZ - f.d / 4, f.leftZ, f.leftZ + f.d / 4])
        pane(f.leftX - f.w / 2, y, z, .60, -90);
      for (const offset of [-f.rightW / 6, f.rightW / 6]) {
        pane(f.rightX + offset, y, f.rightFront);
        pane(f.rightX + offset, y, f.rightBack, .66, 180);
      }
      for (const z of [f.rightZ - f.rightD / 6, f.rightZ + f.rightD / 6])
        pane(f.rightX + f.rightW / 2, y, z, .60, 90);
      // Only the portions of the inner walls exposed beyond the other wing.
      pane(f.leftX + f.w / 2, y, -1.4, .60, 90);
    }
  }
}

function entry(M, row, f) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Villa entrance must face +z');
  const front = f.front, depth = z - front, passageZ = (front + z) / 2;
  // Open porch as in the original: the door stays in the wall under the
  // canopy on its two posts; the interaction point is in front of it.
  const dz = front + .03;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .45, .87, dz, .08, 1.42, .06);
    box(M.trim, x + s * .53, .82, z - .05, .065, 1.64, .065);
  }
  box(M.trim, x, 1.545, dz, .98, .07, .06);
  box(M.door, x, .81, dz + .01, .82, 1.3, .05);
  for (const dx of [-.246, 0, .246]) box(M.wood, x + dx, .81, dz + .041, .018, 1.10, .012);
  box(M.brass, x + .235, .86, dz + .066, .024, .18, .024);
  for (const y of [.785, .935]) box(M.brass, x + .235, y, dz + .052, .032, .022, .038);
  box(M.canopy, x, 1.69, front + .36, 1.42, .10, .72);
  box(M.door, x, 1.515, front + .9 > z ? z - .018 : front + .74, 1.08, .23, .036);
  atlas(M.labels, RECTS.names[f.kind - 1], x, 1.515, (front + .9 > z ? z - .018 : front + .74) + .021, 1.035, .20);
  box(M.plinth, x, .04, z - .085, 1.34, .08, .33);
  box(M.trim, x, .12, z - .07, 1.05, .08, .18);
  box(M.iron, x, .166, z - .015, .66, .012, .075);

  const wallZ = f.kind === 3 ? f.leftFront : front;
  const wallX = x - (f.kind === 1 ? .65 : f.kind === 2 ? 1.2 : .75);
  const lampY = f.kind === 3 ? 1.98 : 1.34, numberY = f.kind === 3 ? 1.98 : 1.04;
  const numberX = wallX - (f.kind === 3 ? .32 : 0), mailX = wallX - (f.kind === 3 ? .66 : 0);
  const mailY = f.kind === 3 ? 1.98 : .75, numberW = f.kind === 1 ? .26 : .31;
  box(M.iron, wallX, lampY, wallZ + .023, .13, .22, .046);
  roundedBox(M.lamp, wallX, lampY, wallZ + .075, .11, .15, .075, .012, soft);
  for (const s of [-1, 1]) box(M.canopy, wallX, lampY + s * .10, wallZ + .07, .17, .035, .14);
  box(M.door, numberX, numberY, wallZ + .027, numberW, .18, .054);
  atlas(M.labels, RECTS.numbers[f.kind - 1], numberX, numberY, wallZ + .058, numberW - .02, .14);
  box(M.door, mailX, mailY, wallZ + .045, .23, .29, .09);
  box(M.iron, mailX, mailY + .07, wallZ + .096, .18, .018, .012);
  atlas(M.labels, RECTS.mail, mailX, mailY - .06, wallZ + .094, .20, .075);
}

function awning(M, x, y, z, width) {
  local(x, y, z, 0, () => {
    const depth = .28, start = allParts().length;
    box(M.canopy, 0, 0, depth / 2, width, .03, depth);
    const stripes = Math.floor(width / .16);
    for (let i = 0; i < stripes; i++) decal(M.linen,
      (i - (stripes - 1) / 2) * .16, .0175, depth / 2, .055, depth - .008, 'up');
    for (const p of allParts().slice(start)) transform(p, { rotX: 12 });
    box(M.canopy, 0, -.077, .274, width, .05, .02);
    for (const s of [-1, 1]) box(M.iron, s * width * .34, -.074, .062, .025, .14, .124);
  });
}

function bikeRack(M, x, z) {
  for (const dx of [-.30, 0, .30]) {
    for (const dz of [-.16, .16]) {
      box(M.iron, x + dx, .0125, z + dz, .07, .025, .07);
      tube(M.steel, x + dx, .19, z + dz, .017, .38);
    }
    tube(M.steel, x + dx, .38, z, .017, .32, 'z');
  }
}

function planter(M, x, z, scale = 1, floor = 0) {
  tube(M.pot, x, floor + .115 * scale, z, .12 * scale, .23 * scale);
  tube(M.trim, x, floor + .225 * scale, z, .133 * scale, .035 * scale);
  tube(M.soil, x, floor + .246 * scale, z, .108 * scale, .008);
  for (const s of [-1, 0, 1]) leaf(s ? M.leaf : M.leafLight,
    x + s * .065 * scale, floor + .385 * scale, z, .09 * scale, .16 * scale, .085 * scale);
}

function flowerbox(M, x, y, z, w, angle = 0) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) box(M.iron, s * w * .32, -.07, .08, .03, .18, .16);
    box(M.pot, 0, 0, .135, w, .15, .20);
    box(M.trim, 0, .075, .135, w + .03, .035, .22);
    box(M.soil, 0, .097, .135, w - .055, .01, .16);
    for (let i = 0; i < 4; i++) {
      const px = (i - 1.5) * w / 4;
      leaf(i % 2 ? M.leafLight : M.leaf, px, .17, .135, .105, .10, .09);
      leaf(M.flower, px + .015, .255, .17, .035, .028, .03);
    }
  });
}

function bench(M, x, z, floor = 0, width = 1.02) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .35, floor + .18, z, .045, .36, .24);
    box(M.iron, x + s * width * .35, floor + .48, z - .10, .035, .42, .035);
  }
  for (const dz of [-.075, .075]) box(M.timber, x, floor + .385, z + dz, width, .05, .13);
  for (const dy of [.56, .665]) box(M.timber, x, floor + dy, z - .10, width, .075, .035);
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .23, -.233, .085, .035, .035, .17);
      box(M.iron, s * .23, -.15, .018, .035, .17, .036);
    }
    roundedBox(M.trim, 0, 0, .085, .65, .43, .17, .018, soft);
    tube(M.iron, -.115, 0, .178, .15, .016, 'z', 12);
    tube(M.steel, -.115, 0, .190, .038, .012, 'z');
    for (let i = -2; i <= 2; i++) decal(M.steel, -.115, i * .046, .199, .22, .012, '+z');
    for (let i = 0; i < 4; i++) decal(M.iron, .20, -.12 + i * .075, .179, .12, .018, '+z');
    box(M.trim, .37, -.18, .028, .035, .36, .056);
  });
}

function drain(M, x, back, top) {
  const z = back - .065;
  tube(M.pipe, x, (top + .1) / 2, z, .027, top - .1);
  box(M.pipe, x, top, back - .055, .054, .054, .14);
  box(M.pipe, x, .1, back - .10, .054, .054, .12);
  for (const y of [.35, top - .28]) box(M.iron, x, y, back - .025, .08, .026, .08);
}

function bins(M, x, back) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * .31, z = back - .105;
    box(i ? M.canopy : M.door, xx, .20, z, .25, .40, .17);
    roundedBox(M.iron, xx, .413, z, .28, .026, .19, .009, soft);
    atlas(M.labels, RECTS.recycle, xx, .25, z - .088, .23, .065, '-z');
  }
}

function street(M, row, f) {
  if (f.kind === 1) {
    bench(M, -1.82, 1.79, .27, .90);
    planter(M, 2.53, 1.82, .72, .27);
    flowerbox(M, 1.1833, .43, f.front, .68);
    for (const s of [-1, 1]) awning(M, s * f.w / 3, 1.61, f.front, .92);
    ac(M, -3.12, 1.04, f.back, 180);
    for (const s of [-1, 1]) drain(M, s * (f.w / 2 - .15), f.back, 1.77);
    bins(M, 2.15, f.back);
  } else if (f.kind === 2) {
    bench(M, 2.25, 1.83, 0, 1.05);
    planter(M, -1.17, 2.43, .96);
    planter(M, 1.18, 2.43, .72);
    for (const s of [-1, 1]) flowerbox(M, s * 2.2, .43, f.wingFront, 1.34);
    for (const s of [-1, 1]) awning(M, s * f.wingX, 1.63, f.wingFront, 1.67);
    bikeRack(M, -2.27, 1.89);
    ac(M, .65, 1.99, f.back, 180);
    for (const s of [-1, 1]) drain(M, s * 1.35, f.back, 3.40);
    bins(M, 2.50, f.wingBack);
  } else {
    bench(M, -2.25, 2.12, 0, 1.0);
    planter(M, -.98, 2.21, .88);
    flowerbox(M, f.leftX, 2.08, f.leftFront, .66);
    for (const y of [1.61, 3.26]) awning(M, -2.6, y, f.leftFront, .91);
    ac(M, -2.1375, 1.99, f.leftBack, 180);
    drain(M, -3.35, f.leftBack, 3.445);
    drain(M, 3.34, f.rightBack, 3.445);
    bins(M, 2.56, f.rightBack);
  }
}

function check(row) {
  const parts = allParts(), solid = parts.filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...solid.map(p => p.box.min[k])), max = Math.max(...solid.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6)
      throw Error(`Villa exact bounds axis ${k}: ${min} .. ${max}; target ${target[k]}`);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Villa point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/villa-(\d+)/)[1]), f = form(row, kind), { M, materials } = palette(kind);
  structure(M, row, f); windows(M, row, f); entry(M, row, f); street(M, row, f);
  check(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
