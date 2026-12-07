import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld363-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Plan derived from each catalog row, checked against the original vertices.
// All are enclosed buildings; B has a full-size hipped rooftop room.
function form(row) {
  const B = row.short.includes('-b-'), senior = row.short.includes('-09-');
  const bw = row.w - .5, bd = row.d - 1.2, cz = -.35;
  return { B, senior, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 3.08 : 3.28,
    ww: bw * .25 + .13, wx: [-bw * .30, bw * .30], canopyW: bw * .55,
    room: [-bw * .20, cz - bd * .15, bw * .55, bd * .60] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } });
}

function hip(M, x, z, w, d, eave, ridge) {
  const fl = [x - w / 2, eave, z + d / 2], fr = [x + w / 2, eave, z + d / 2];
  const bl = [x - w / 2, eave, z - d / 2], br = [x + w / 2, eave, z - d / 2];
  const rl = [x - w / 4, ridge, z], rr = [x + w / 4, ridge, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * d / 2, w, .12, .10);
    box(M.slate, x + s * w / 2, eave, z, .10, .12, d);
  }
  box(M.slate, x, ridge - .012, z, w / 2, .024, .055);
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
}

function local(x, y, z, angle, build) {
  const first = allParts().length;
  build();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function plant(M, x, z, scale = 1, floor = 0, flowers = false) {
  cylinder(M.pot, x, floor + .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .25 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  box(M.wood, x, floor + .36 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, y = floor + (.40 + i % 2 * .1) * scale;
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight,
      x + Math.cos(a) * .065 * scale, y, z + Math.sin(a) * .065 * scale,
      .23 * scale, .19 * scale, .18 * scale, .065 * scale, soft);
    transform(leaf, { rotY: i * 53, about: [x, y, z] });
    if (flowers) cylinder(i % 2 ? M.butter : M.clay, x + Math.cos(a) * .10 * scale,
      y + .09 * scale, z + Math.sin(a) * .08 * scale, .055 * scale, .035, { seg: 6, res: 8 });
  }
}

function window(M, x, y, z, w, h, facing, display) {
  local(x, y, z, facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0, () => {
    // Retain the original flat opaque jade pane and thin cream frame. The
    // shallow room display sits inside the forward frame with separated planes.
    box(M.glass, 0, 0, .055, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .075);
    }
    if (display) display(w - .22, h - .20);
    else {
      for (const s of [-1, 1]) box(M.paper, s * (w / 2 - .12), .015, .092, .07, h - .16, .016);
      box(M.wood, 0, -h / 2 + .13, .102, w - .24, .035, .05);
      box(M.clay, w * .20, -h / 2 + .22, .103, .13, .15, .026);
      box(M.leaf, w * .20, -h / 2 + .36, .105, .16, .17, .027);
      for (let i = 0; i < 3; i++) box(i % 2 ? M.navy : M.butter, -w * .19,
        -h / 2 + .18 + i * .05, .105, .20, .043, .03);
    }
    box(M.trim, 0, 0, .139, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .139, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  });
}

function activityDisplay(M, width, f, right) {
  const colors = [M.clay, M.sky, M.butter, M.mint, M.lilac];
  box(M.wood, 0, -.49, .107, width, .045, .05);
  if (f.senior) {
    if (right) {
      // Low tea shelf: teapot, cups, and a pot of flowers.
      box(M.wood, 0, -.16, .102, width * .91, .035, .05);
      roundedBox(M.clay, -.20, -.04, .105, .20, .17, .028, .008, soft);
      box(M.clay, -.20, .057, .105, .14, .025, .03);
      box(M.clay, -.20, .081, .105, .035, .023, .025);
      for (const yy of [-.10, .01]) box(M.clay, -.335, yy, .108, .08, .023, .026);
      box(M.clay, -.367, -.045, .108, .023, .11, .026);
      const spout = box(M.clay, -.071, -.025, .108, .10, .035, .026);
      transform(spout, { rotZ: 28, about: [-.071, -.025, .108] });
      for (const dx of [.12, .37]) box(M.paper, dx, -.09, .11, .13, .11, .035);
      box(M.sage, width * .26, -.35, .11, .18, .23, .03);
      box(M.leaf, width * .26, -.14, .105, .28, .18, .025);
      for (let i = 0; i < 3; i++) box(colors[i], width * .26 + (i - 1) * .07,
        -.01 + i % 2 * .05, .12, .07, .08, .014);
    } else {
      // Traditional board-game table, books, and a framed landscape.
      box(M.sand, -.14, -.35, .10, width * .53, .22, .04);
      for (let i = 0; i < 4; i++) {
        box(M.wood, -.14 + (i - 1.5) * width * .10, -.35, .126, .012, .18, .008);
        box(M.wood, -.14, -.35 + (i - 1.5) * .05, .127, width * .47, .009, .008);
      }
      for (let i = 0; i < 4; i++) box(i % 2 ? M.dark : M.paper,
        -.29 + i * .10, -.35 + i % 2 * .05, .137, .035, .035, .008);
      box(M.wood, .13, .29, .095, width * .55, .40, .025);
      box(M.sky, .13, .29, .113, width * .49, .34, .014);
      box(M.sage, .13, .20, .124, width * .49, .13, .008);
      cylinder(M.butter, .30, .37, .126, .055, .012, { axis: 'z', seg: 8, res: 8 });
    }
  } else if (f.B && right) {
    // A small keyboard and a framed music sheet distinguish the expanded wing.
    box(M.navy, 0, -.24, .101, width * .83, .30, .045);
    box(M.paper, 0, -.22, .132, width * .77, .08, .012);
    for (let i = 0; i < 9; i++) box(M.dark, (i - 4) * width * .077,
      -.20, .145, .025, .048, .010);
    box(M.wood, -.12, .29, .097, .58, .47, .032);
    box(M.paper, -.12, .29, .119, .51, .40, .012);
    for (let i = 0; i < 4; i++) box(M.brass, -.12, .20 + i * .05, .129, .39, .008, .006);
    box(M.navy, -.11, .32, .138, .022, .17, .010);
    cylinder(M.navy, -.15, .24, .140, .046, .009, { axis: 'z', seg: 8, res: 8 });
  } else {
    // Children's work is presented on shelves inside the broad front windows.
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * width * .16, h = .23 + i % 3 * .05;
      box(colors[i], x, -.46 + h / 2, .105, width * .13, h, .035);
      box(M.paper, x, -.31, .129, width * .085, .021, .010);
    }
    for (let i = 0; i < 2; i++) {
      const x = (i ? 1 : -1) * width * .23;
      box(M.wood, x, .31, .095, width * .36, .48, .025);
      box(M.paper, x, .31, .114, width * .31, .42, .014);
      box(colors[(i + (right ? 2 : 0)) % 5], x, .23, .127, width * .22, .13, .008);
      face(M.clay, [[x - width * .14, .295, .134], [x + width * .14, .295, .134], [x, .40, .134]]);
      box(M.door, x, .217, .137, .035, .09, .008);
      cylinder(M.butter, x + .065, .42, .131, .05, .009, { axis: 'z', seg: 8, res: 8 });
    }
  }
}

function entry(M, f, row) {
  const { x, nx, nz } = row.entrance;
  // Catalog interaction markers lie .20 m beyond the canopy bounds on all
  // originals. Preserve the original recessed leaf and align its axis to them.
  if (nx !== 0 || nz !== 1 || Math.abs(row.entrance.z - (f.front + 1.15)) > .001)
    throw Error('Unexpected culture-center entrance');
  const z = f.front;
  for (const s of [-1, 1]) box(M.trim, x + s * .49, 1.065, z + .09, .08, 1.77, .08);
  box(M.trim, x, 1.91, z + .09, 1.06, .08, .08);
  box(M.door, x, 1.005, z + .165, .90, 1.65, .06);
  for (const dx of [-.27, 0, .27]) box(M.brass, x + dx, 1.005, z + .205, .018, 1.45, .014);
  box(M.brass, x + .27, 1.015, z + .239, .03, .23, .028);
  for (const y of [.92, 1.11]) box(M.brass, x + .27, y, z + .218, .03, .02, .045);
  box(M.stone, x, .04, z + .19, 1.04, .08, .38);
  box(M.trim, x, .12, z + .13, .98, .08, .28);
  box(M.dark, x, .165, z + .14, .69, .01, .19);
  label(M.labels, [0, 32, 256, 32], x - .035, .65, z + .201, .64, .10);
  box(M.dark, x + .70, 1.69, z + .065, .13, .23, .13);
  box(M.lamp, x + .70, 1.69, z + .139, .095, .15, .02);
  box(M.dark, x + .70, 1.82, z + .09, .19, .03, .18);
  box(M.door, x - .69, 1.77, z + .025, .30, .15, .05);
  label(M.labels, [f.senior ? 171 : f.B ? 85 : 0, 0, 85, 32],
    x - .69, 1.77, z + .055, .28, .12);
  if (f.senior) for (const s of [-1, 1]) {
    for (const yy of [.72, 1.17]) box(M.brass, x + s * .65, yy, z + .05, .03, .035, .10);
    cylinder(M.brass, x + s * .65, .945, z + .105, .019, .52, { seg: 8, res: 8 });
  }
}

function canopyAndSign(M, f) {
  box(M.canopy, 0, 2.215, f.front + .45, f.canopyW, .13, 1);
  for (const s of [-1, 1]) {
    box(M.door, s * f.canopyW * .37, 2.105, f.front + .11, .055, .10, .22);
    const brace = box(M.door, s * f.canopyW * .37, 2.02, f.front + .17, .045, .045, .38);
    transform(brace, { rotX: -28, about: [s * f.canopyW * .37, 2.02, f.front + .17] });
    box(M.dark, s * .54, 2.135, f.front + .47, .26, .03, .13);
    box(M.lamp, s * .54, 2.115, f.front + .47, .20, .012, .09);
  }
  for (const s of [-1, 1]) box(M.door, s * .63, 2.795, f.front + .05, .07, .49, .10);
  roundedBox(M.door, 0, 2.795, f.front + .13, 1.8, .75, .09, .018, soft);
  label(M.sign, [f.B && !f.senior ? 256 : 0, f.senior ? 128 : 0, 256, 128],
    0, 2.795, f.front + .18, 1.74, .68, '+z', 512, 256);
}

function bench(M, x, z, width, armrests = false) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .34, .19, z, .06, .38, .30);
    box(M.dark, x + s * width * .34, .53, z - .11, .04, .46, .04);
    if (armrests) {
      box(M.dark, x + s * width * .43, .49, z, .035, .20, .035);
      box(M.wood, x + s * width * .43, .595, z, .075, .045, .32);
    }
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .10 + i * .10, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .60 + i * .11, z - .12, width, .075, .035);
}

function noticeBoard(M, f) {
  local(f.right, 1.34, f.front - .43, 90, () => {
    roundedBox(M.door, 0, 0, .027, .52, 1.04, .054, .016, soft);
    box(M.paper, 0, 0, .063, .45, .96, .018);
    label(M.labels, [0, 128, 256, 32], 0, .35, .079, .42, .105);
    label(M.labels, [0, f.senior ? 224 : f.B ? 192 : 160, 256, 32],
      0, .14, .080, .42, .10);
    for (let i = 0; i < 3; i++) {
      box(i % 2 ? M.sky : M.sand, -.13, -.04 - i * .12, .081, .10, .07, .012);
      box(M.wood, .06, -.04 - i * .12, .082, .20, .014, .010);
    }
    label(M.labels, [0, 32, 256, 32], 0, -.36, .079, .42, .07);
  });
}

function rearDoor(M, f) {
  const x = f.bw * .19, z = f.back;
  box(M.door, x, 1.0, z - .044, .79, 1.64, .07);
  for (const s of [-1, 1]) box(M.trim, x + s * .44, 1.045, z - .05, .07, 1.73, .10);
  box(M.trim, x, 1.875, z - .05, .95, .07, .10);
  box(M.brass, x - .25, .98, z - .10, .03, .17, .05);
  box(M.trim, x, .07, z - .075, 1.01, .14, .25);
  box(M.stone, x, .16, z - .04, .91, .04, .16);
  box(M.dark, x + .67, 1.71, z - .055, .14, .20, .11);
  box(M.lamp, x + .67, 1.71, z - .12, .10, .13, .02);
}

function utilities(M, f) {
  const z = f.cz + .05, y = 2.05;
  for (const s of [-1, 1]) box(M.dark, f.right + .09, y - .27, z + s * .25, .18, .04, .05);
  roundedBox(M.trim, f.right + .12, y, z, .22, .49, .78, .02, soft);
  cylinder(M.dark, f.right + .237, y, z - .12, .17, .014, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, f.right + .242, y, z - .12, .07, .012, { axis: 'x', seg: 8, res: 8 });
  for (let i = 0; i < 4; i++) box(M.steel, f.right + .239, y - .14 + i * .09, z + .22, .014, .025, .18);
  box(M.pipe, f.right + .035, 1.74, z + .34, .04, .47, .04);
  box(M.pipe, 0, f.B ? 3.10 : f.top - .035, f.back - .19, f.bw + .38, .065, .07);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .12), pz = f.back - .07;
    cylinder(M.pipe, x, (f.top + .17) / 2, pz, .035, f.top - .17, { seg: 8, res: 8 });
    box(M.pipe, x, f.top - .035, f.back - .13, .055, .055, .14);
    for (const yy of [.48, 1.7, f.top - .22]) box(M.dark, x, yy, f.back - .035, .08, .035, .07);
    cylinder(M.pipe, x, .17, f.back - .10, .035, .13, { axis: 'z', seg: 8, res: 8 });
  }
  for (let i = 0; i < 2; i++) {
    const x = -f.bw * .16 + i * .37;
    box(i ? M.sage : M.navy, x, .255, f.back - .115, .29, .51, .20);
    box(M.dark, x, .53, f.back - .115, .32, .04, .23);
    label(M.labels, [i * 128, 96, 128, 32], x, .34, f.back - .221, .21, .075, '-z');
  }
}

function roofs(M, f, row) {
  if (!f.B) {
    hip(M, 0, f.cz, f.bw + .4, f.bd + .4, f.top, row.h);
    const z = f.cz - 1.03, y = f.top + (row.h - f.top) * (1 - 1.03 / ((f.bd + .4) / 2));
    cylinder(M.steel, f.bw * .20, y + .025, z, .08, .20, { seg: 8, res: 8 });
    cylinder(M.slate, f.bw * .20, y + .14, z, .14, .04, { seg: 8, res: 8 });
    return;
  }
  box(M.slate, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, s * (f.bw / 2 + .2), 3.22, f.cz, .10, .28, f.bd + .4);
    box(M.wall, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .10);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 3.14, z, w + .15, .16, d + .15);
  box(M.upper, x, 3.845, z, w, 1.25, d);
  hip(M, x, z, w + .4, d + .4, 4.47, row.h);
  window(M, x, 3.86, z + d / 2, 1.17, .65, '+z', null);
  const tx = f.right - .64, tz = f.cz - .67;
  for (const dx of [-.16, .16]) box(M.dark, tx + dx, 3.26, tz, .055, .10, .41);
  cylinder(M.steel, tx, 3.57, tz, .26, .52, { seg: 10, res: 8 });
  for (const yy of [3.35, 3.79]) cylinder(M.pipe, tx, yy, tz, .271, .035, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 3.86, tz, .28, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .30, 3.50, tz, .09, .04, .04);
  box(M.pipe, tx + .35, 3.38, tz, .04, .34, .04);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('upper', [.96, .885, .70, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('slate', [.1221, .1779, .2016, 1]);
  add('canopy', f.senior ? [.30, .37, .17, 1] : f.B ? [.31, .365, .16, 1] : [.2831, .3663, .1812, 1]);
  add('door', f.senior ? [.21, .28, .13, 1] : f.B ? [.10, .19, .29, 1] : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('stone', [.5776, .5210, .4125, 1]); add('brass', [.6172, .402, .1651, 1]);
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .54));
  add('dark', rgba(P.charcoal, .38)); add('lamp', rgba(P.butter));
  add('paper', rgba(P.ivory)); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('pot', rgba(f.senior ? P.clay : f.B ? P.navy : P.clay, .75));
  add('leaf', [.07, .25, .10, 1]); add('leafLight', [.17, .40, .13, 1]);
  for (const name of ['sand', 'clay', 'sky', 'navy', 'sage', 'butter', 'mint', 'lilac']) add(name, rgba(P[name], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  roofs(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.44, f.front, f.ww, 1.78, '+z',
    width => activityDisplay(M, width, f, i === 1));
  entry(M, f, row); canopyAndSign(M, f);
  window(M, f.right, 1.48, f.cz + .89, 1.13, 1.10, '+x', null);
  window(M, f.left, 1.52, f.cz + .40, 1.20, 1.14, '-x', null);
  rearDoor(M, f); noticeBoard(M, f); utilities(M, f);
  bench(M, -f.bw * .30, f.front + .61, f.senior ? 1.34 : 1.13, f.senior);
  plant(M, f.left + .28, f.front + .55, 1.02, 0, f.senior);
  plant(M, f.bw * .36, f.front + .54, f.senior ? 1.10 : .94, 0, f.senior);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
