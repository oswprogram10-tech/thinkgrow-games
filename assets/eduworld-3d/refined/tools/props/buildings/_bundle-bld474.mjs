import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld474-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 10 };

// Measured from the two live/work originals. The catalog footprint includes the
// projecting sills, parapets and open porches, rather than just the house walls.
function form(row) {
  const publicWorkshop = row.short.includes('-003-');
  const bw = row.w - (publicWorkshop ? .4 : 2.63);
  const bd = row.d - (publicWorkshop ? 2.27 : 1);
  const cx = publicWorkshop ? 0 : row.entrance.x;
  const cz = -row.d / 2 + .2 + bd / 2;
  const top = row.h - (publicWorkshop ? .28 : .7683);
  const ew = publicWorkshop ? bw - 1.5 : 2.4;
  const ed = publicWorkshop ? row.d - 4.07 : row.d - .4;
  const ex = publicWorkshop ? 0 : row.w / 2 - 1.4;
  const ez = publicWorkshop ? cz + bd / 2 + .55 : 0;
  return { publicWorkshop, bw, bd, cx, cz, top, left: cx - bw / 2,
    right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    ew, ed, ex, ez, efront: ez + ed / 2, eback: ez - ed / 2,
    etop: .16 + (top - .16) / 2, storey: (top - .16) / 2,
    wx: publicWorkshop ? [-.3, -.1, .1, .3].map(t => cx + bw * t)
      : [-1, 1].map(s => cx + s * bw / 6),
    sideZ: [-1, 1].map(s => cz + s * bd / 6) };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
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
    const k = 1 + 2 * (seg + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function gableRoof(M, f, height) {
  const w = f.bw + .3, d = f.bd + .3, x = f.cx, z = f.cz, e = f.top, ridge = height - .0683;
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, fr = z + d / 2;
  // Both full-depth slopes, the left-right ridge and the slate gable ends are retained.
  face(M.roof, [[l, e, fr], [r, e, fr], [r, ridge, z], [l, ridge, z]]);
  face(M.roof, [[r, e, b], [l, e, b], [l, ridge, z], [r, ridge, z]]);
  face(M.roof, [[l, e - .1, b], [l, e - .1, fr], [l, e, fr], [l, ridge, z], [l, e, b]]);
  face(M.roof, [[r, e - .1, fr], [r, e - .1, b], [r, e, b], [r, ridge, z], [r, e, fr]]);
  for (const s of [-1, 1]) box(M.roof, x, e - .05, z + s * d / 2, w, .12, .09);
  for (const s of [-1, 1]) {
    const cap = [[l, ridge + .02, z + s * .05], [r, ridge + .02, z + s * .05],
      [r, height, z], [l, height, z]];
    face(M.roof, s > 0 ? cap : cap.reverse());
  }
}

function parapet(M, x, z, w, d, y, frontSign = false) {
  box(M.roof, x, y + .065, z, w, .13, d);
  for (const s of [-1, 1]) box(M.wall, x + s * w / 2, y + .14, z, .1, .28, d);
  box(M.wall, x, y + .14, z - d / 2, w - .1, .28, .1);
  if (!frontSign) box(M.wall, x, y + .14, z + d / 2, w - .1, .28, .1);
  else {
    // The side-workshop sign is inset into the original fascia so its face does
    // not increase the catalog's frontmost parapet extent by even a millimetre.
    const sw = w - .45, sh = .20;
    for (const s of [-1, 1]) {
      box(M.wall, x + s * (sw / 2 + (w - .1 - sw) / 4), y + .14, z + d / 2,
        (w - .1 - sw) / 2, .28, .1);
      box(M.wall, x, y + .14 + s * (.14 + sh / 2) / 2, z + d / 2,
        sw, (.28 - sh) / 2, .1);
    }
    box(M.signBack, x, y + .14, z + d / 2 + .023, sw, sh, .038);
    label(M.signs, [0, 0, 512, 128], x, y + .14, z + d / 2 + .045, sw - .03, sh - .012,
      '+z', 512, 256);
  }
}

function shell(M, f, row) {
  // Both sources are closed houses: complete side and rear masonry is retained.
  box(M.stone, f.cx, .08, f.cz, f.bw + .08, .16, f.bd + .08);
  box(M.wall, f.cx, (.16 + f.top) / 2, f.cz, f.bw, f.top - .16, f.bd, { res: .85 });
  box(M.trim, f.cx, f.etop + .0025, f.cz, f.bw + .09, .075, f.bd + .09);
  if (f.publicWorkshop) parapet(M, f.cx, f.cz, f.bw + .3, f.bd + .3, f.top);
  else gableRoof(M, f, row.h);

  box(M.stone, f.ex, .08, f.ez, f.ew + .08, .16, f.ed + .08);
  box(M.extension, f.ex, (.16 + f.etop) / 2, f.ez, f.ew, f.etop - .16, f.ed, { res: .85 });
  parapet(M, f.ex, f.ez, f.ew + .3, f.ed + .3, f.etop, !f.publicWorkshop);
  box(M.canopy, f.ex, f.etop + .13, f.ez, f.ew + .25, .16, f.ed + .25);

  if (f.publicWorkshop) {
    // The source olive slab is almost wholly buried in the teal roof. Keep it
    // buried, with a 3 mm separation instead of its original coplanar top.
    // The two cream roof arms also retain their full original dimensions.
    box(M.olive, f.ex, f.etop + .177, f.ez, 3, .06, 1.3);
    for (const s of [-1, 1]) box(M.trim, s * 1.38, 2.175, f.front + .55, .22, .31, 1.1);
    box(M.signBack, f.ex, f.etop + .14, f.efront + .214, f.ew - .4, .235, .038);
    label(M.signs, [0, 128, 512, 128], f.ex, f.etop + .14, f.efront + .237,
      f.ew - .46, .22, '+z', 512, 256);
  }
}

function roomScene(M, w, h, scene) {
  // The originals use opaque flat jade glass. Small inset silhouettes, behind
  // the mullions, suggest a room without replacing that clean pane with noise.
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .025), .015, .092, .04, h - .035, '+z');
  const bottom = -h / 2;
  if (scene === 0) {
    decal(M.woodFlat, 0, bottom + .095, .094, w - .12, .025, '+z');
    for (let i = 0; i < 3; i++) decal([M.accent, M.butter, M.sky][i], -.13 + i * .095,
      bottom + .17, .095 + i * .0003, .065, .13 + i * .015, '+z');
  } else if (scene === 1) {
    decal(M.pot, w * .23, bottom + .065, .094, .09, .11, '+z');
    foliage(M.leaf, w * .23, bottom + .19, .095, .075, .085, .003);
  }
}

function workshopScene(M, w, h, publicWorkshop, scene) {
  const bottom = -h / 2;
  for (const yy of [bottom + .19, bottom + .62]) decal(M.woodFlat, 0, yy, .094, w - .055, .025, '+z');
  if (!publicWorkshop) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * w * .25;
      decal([M.clay, M.butter, M.sky][i], x, bottom + .30, .096, .115, .18, '+z');
      decal(M.trim, x, bottom + .30, .098, .075, .014, '+z');
    }
    // A little mallet and a stack of timber blanks on the upper shelf.
    decal(M.woodFlat, -.12, bottom + .75, .096, .022, .23, '+z');
    decal(M.brass, -.12, bottom + .83, .098, .17, .07, '+z');
    for (let i = 0; i < 3; i++) decal(i === 1 ? M.butter : M.woodFlat, .12,
      bottom + .665 + i * .045, .096 + i * .0003, .19, .035, '+z');
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * w * .25;
      decal([M.clay, M.lilac, M.sky][(i + scene) % 3], x, bottom + .33, .096, .105, .23, '+z');
      decal(M.trim, x, bottom + .33, .098, .065, .012, '+z');
    }
    decal(M.woodFlat, .05, bottom + .80, .096, .29, .28, '+z');
    decal(M.paper, .05, bottom + .80, .098, .245, .235, '+z');
    foliage(M.leafLight, .05, bottom + .78, .100, .064, .06, .002);
    decal(M.clay, .05, bottom + .70, .101, .06, .06, '+z');
  }
}

function window(M, x, y, z, w, h, angle, scene, workshop = false, publicWorkshop = false) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .072, w - .13, h - .13, .036);
    // Source rails are 65 mm; mullions are 35 mm; sills remain 70 x 190 mm.
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .06, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .06, w - .13, .065, .075);
    }
    if (workshop) workshopScene(M, w - .13, h - .13, publicWorkshop, scene);
    else roomScene(M, w - .13, h - .13, scene);
    box(M.trim, 0, 0, .098, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .098, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function windows(M, f) {
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * f.storey;
    for (let i = 0; i < f.wx.length; i++) {
      window(M, f.wx[i], y, f.front, .79, .9, 0, (i + floor) % 3);
      window(M, f.wx[i], y, f.back, .79, .9, 180, (i + floor + 1) % 3);
    }
    for (let i = 0; i < f.sideZ.length; i++) {
      window(M, f.left, y, f.sideZ[i], .73, .9, -90, (i + floor) % 3);
      window(M, f.right, y, f.sideZ[i], .73, .9, 90, (i + floor + 1) % 3);
    }
  }
  const wx = f.publicWorkshop ? [-1.155, 1.155] : [f.ex - .35 * f.ew, f.ex + .35 * f.ew];
  for (let i = 0; i < wx.length; i++) window(M, wx[i], .955, f.efront + .015, .81, 1.15,
    0, i, true, f.publicWorkshop);
}

function entrance(M, f, row) {
  const x = row.entrance.x, front = f.publicWorkshop ? f.efront : f.front;
  const porchFront = row.entrance.z + .08;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(porchFront - front - .72) > 1e-6)
    throw Error('Unexpected live/work porch entrance');
  // The interaction marker is at the open porch. The leaf stays on the house
  // wall, 48.5 cm behind it, at precisely the original leaf and frame positions.
  box(M.door, x, .81, front + .125, .82, 1.3, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .45, .87, front + .06, .08, 1.42, .08);
  box(M.trim, x, 1.54, front + .06, .82, .08, .08);
  for (const dx of [-.246, 0, .246]) box(M.woodFlat, x + dx, .81, front + .164, .018, 1.1, .012);
  box(M.brass, x + .24, .825, front + .199, .024, .17, .03);
  for (const yy of [.755, .895]) box(M.brass, x + .24, yy, front + .18, .024, .024, .04);
  box(M.signBack, x, 1.12, front + .176, .59, .085, .014);
  label(M.labels, [0, 40, 256, 32], x, 1.12, front + .186, .57, .071);
  box(M.signBack, x, .48, front + .176, .65, .088, .014);
  label(M.labels, [0, 72, 256, 30], x, .48, front + .186, .63, .074);

  box(M.stone, x, .04, front + .28, 1.34, .08, .5);
  box(M.stone, x, .085, front + .21, 1.08, .09, .36);
  box(M.trim, x, .145, front + .115, .9, .03, .15);
  box(M.dark, x, .134, front + .285, .69, .008, .16);
  // The original two 65 mm posts and the full 72 cm deep canopy stay separate.
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, front + .59, .065, 1.64, .065);
  box(M.canopy, x, 1.69, front + .36, 1.42, .1, .72);
  // A narrow awning valance dresses the existing front edge without enlarging it.
  for (let i = -3; i <= 3; i++) box(M.trim, x + i * .17, 1.675, porchFront - .004, .028, .055, .008);

  // A wall-mounted light bar fits in the original 6 cm gap between the door
  // frame and canopy; neither its housing nor its light is buried in the roof.
  box(M.metal, x, 1.608, front + .04, .20, .056, .08);
  box(M.lamp, x, 1.608, front + .088, .145, .034, .016);
  box(M.signBack, x + .66, 1.58, front + .025, .27, .12, .05);
  label(M.labels, [f.publicWorkshop ? 128 : 0, 0, 128, 40], x + .66, 1.58,
    front + .054, .25, .093);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .175, z, .045, .35, .27);
    box(M.metal, x + s * width * .35, .47, z - .105, .035, .32, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .375, z - .09 + i * .09, width, .05, .072);
  for (const yy of [.49, .6]) box(M.wood, x, yy, z - .11, width, .075, .03);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .115 * scale, z, .13 * scale, .23 * scale, { seg: 8, res: 10 });
  cylinder(M.pot, x, .2325 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, .253 * scale, z, .118 * scale, .006, { seg: 8, res: 10 });
  box(M.woodFlat, x, .35 * scale, z, .018, .2 * scale, .018);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .045 * scale,
      (.36 + i * .07) * scale, z + Math.sin(a) * .04 * scale, .115 * scale, .13 * scale, .09 * scale);
  }
}

function noticeBoard(M, x, z, publicWorkshop) {
  const a = 11 * Math.PI / 180, h = .60, thick = .03;
  const y = h / 2 * Math.cos(a) + thick / 2 * Math.sin(a);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .055, .41, h, thick);
    transform(p, { rotX: -s * 11, about: [x, y, z + s * .055] });
  }
  box(M.brass, x, y + h / 2 * Math.cos(a) - .01, z, .43, .025, .045);
  const p = label(M.labels, [publicWorkshop ? 128 : 0, 104, 128, 104], x, y + .025,
    z + .073, .355, .35);
  transform(p, { rotX: -11, about: [x, y, z + .055] });
}

function craftCrate(M, x, z, publicWorkshop) {
  // Small ground-level stock crates fit beneath the original projecting sills.
  // The workshop's two variants display timber blanks or little ceramic pots.
  box(M.wood, x, .025, z, .44, .05, .15);
  for (const s of [-1, 1]) {
    box(M.wood, x + s * .1975, .13, z, .045, .21, .15);
    for (const yy of [.10, .19]) box(M.wood, x, yy, z + s * .065, .44, .04, .02);
  }
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * .115;
    if (publicWorkshop) {
      cylinder([M.clay, M.sky, M.lilac][i], xx, .155, z, .045, .21, { seg: 8, res: 10 });
      cylinder([M.clay, M.sky, M.lilac][i], xx, .2625, z, .052, .025, { seg: 8, res: 10 });
      foliage(i % 2 ? M.leafLight : M.leaf, xx, .285, z, .052, .045, .04);
    } else box(i === 1 ? M.butter : M.woodFlat, xx, .18 - i * .02, z, .075, .26 - i * .04, .065);
  }
}

function utilities(M, f) {
  const y = 1.995, x = f.cx, back = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .235, y - .18, back - .065, .035, .035, .13);
    box(M.metal, x + s * .235, y - .115, back - .018, .035, .13, .036);
  }
  roundedBox(M.trim, x, y, back - .087, .68, .32, .15, .018, soft);
  cylinder(M.dark, x - .12, y, back - .169, .115, .014, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.steel, x - .12, y, back - .180, .037, .008, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .12, y + i * .037, back - .183, .19, .008, .008);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .19, y - .09 + i * .06, back - .168, .15, .012, .012);
  box(M.pipe, x + .36, y - .21, back - .027, .035, .42, .054);

  const top = f.top - .1;
  box(M.roof, f.cx, top + .01, back - .105, f.bw + .16, .055, .07);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (top + .13) / 2, back - .045, .025, top - .13, { seg: 8, res: 10 });
    box(M.pipe, px, top - .01, back - .075, .05, .05, .11);
    for (const yy of [.42, 1.69, 3.17]) box(M.metal, px, yy, back - .025, .07, .03, .05);
    box(M.pipe, px, .13, back - .065, .05, .05, .09);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .28 - i * .31, bz = back - .09;
    box(i ? M.olive : M.door, bx, .185, bz, .245, .37, .16);
    box(M.metal, bx, .3875, bz, .265, .035, .18);
    label(M.labels, [i * 128, 208, 128, 32], bx, .23, bz - .084, .19, .055, '-z');
  }
}

function street(M, f) {
  if (f.publicWorkshop) {
    bench(M, 2.05, 1.11, .59);
    plant(M, -2.14, 1.68, .95);
    plant(M, 1.34, 2.55, .83);
    noticeBoard(M, 2.10, 1.93, true);
    craftCrate(M, -1.155, 2.24, true);
  } else {
    bench(M, -2.13, 1.92, .68);
    plant(M, -2.65, 1.88, .8);
    plant(M, -.12, 1.96, .88);
    noticeBoard(M, -.15, 1.64, false);
    for (const x of [f.ex - .35 * f.ew, f.ex + .35 * f.ew]) craftCrate(M, x, 2.185, false);
  }
}

function exactBounds(row) {
  const parts = allParts();
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`live/work point budget exceeded: ${points}`);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => Math.min(...p.positions.filter((_, i) => i % 3 === k)))));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6)
    throw Error(`live/work exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.publicWorkshop ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('extension', [.9473, .8714, .7084, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('olive', [.23074, .31399, .10946, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', f.publicWorkshop ? [.075, .17, .255, 1] : [.13843, .26225, .22697, 1]);
  add('signBack', f.publicWorkshop ? rgba(P.clay, .56) : rgba(P.teal, .38));
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .38)); add('dark', rgba(P.charcoal, .24));
  add('steel', rgba(P.steel, .46)); add('pipe', rgba(P.teal, .48));
  add('woodFlat', rgba(WOODS.oak.base, .72));
  add('curtain', rgba(f.publicWorkshop ? P.lilac : P.cream, .92));
  add('pot', rgba(f.publicWorkshop ? P.clay : P.peach, .72));
  add('soil', rgba(WOODS.walnut.base, .22));
  add('leaf', rgba(P.sage, .34)); add('leafLight', rgba(P.mint, .51));
  add('accent', rgba(f.publicWorkshop ? P.lilac : P.clay, .78));
  add('clay', rgba(P.clay, .78)); add('butter', rgba(P.butter, .85));
  add('sky', rgba(P.sky, .75)); add('lilac', rgba(P.lilac, .76));
  add('paper', rgba(P.cream)); add('lamp', rgba(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('signs', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });

  shell(M, f, row);
  windows(M, f);
  entrance(M, f, row);
  utilities(M, f);
  street(M, f);
  exactBounds(row);
  // The first comparison showed the default .55 bake darkening the nested
  // cream shells and slate roofs. Keep the source hues with the light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
