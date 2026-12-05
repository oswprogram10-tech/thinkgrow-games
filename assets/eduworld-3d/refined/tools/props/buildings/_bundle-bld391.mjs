import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld391-art.mjs';

const soft = { seg: 1, res: 12 };
const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];

function form(row) {
  const B = row.short.includes('-b-'), boulder = row.short.includes('-07-');
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const front = cz + bd / 2, back = cz - bd / 2;
  const pw = bw * (B ? .60 : .45), pd = B ? 1.50 : .95;
  const px = row.entrance.x, pz = front + .30, pf = pz + pd / 2;
  return { B, boulder, cx, cz, bw, bd, front, back, left: cx - bw / 2, right: cx + bw / 2,
    eave: B ? 3.98 : 3.53, pw, pd, px, pz, pf, pl: px - pw / 2, pr: px + pw / 2,
    rw: bw + (B ? .10 : .30), rd: bd + .30 };
}

function face(material, vertices, normals) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const raw = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...raw) || 1, n = raw.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: normals ? normals.flat() : vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function barrelRoof(M, f) {
  const rx = f.rw / 2, rise = 4.68 - f.eave, zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const arc = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return [f.cx - rx * Math.cos(a), f.eave + rise * Math.sin(a)];
  });
  for (let i = 0; i < 16; i++) {
    const a = arc[i], b = arc[i + 1];
    face(M.slate, [[...a, zb], [...a, zf], [...b, zf], [...b, zb]]);
  }
  for (const s of [-1, 1]) {
    const outline = [[f.cx, f.eave, f.cz + s * f.rd / 2], ...arc.map(([x, y]) => [x, y, f.cz + s * f.rd / 2])];
    face(M.wall, s > 0 ? outline.reverse() : outline);
    box(M.slate, f.cx + s * (rx - .025), f.eave - .035, f.cz, .05, .07, f.rd);
  }
}

function gableRoof(M, f, row) {
  const left = f.cx - f.rw / 2, right = f.cx + f.rw / 2;
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2, peak = 4.83;
  face(M.slate, [[left, f.eave, zf], [right, f.eave, zf], [right, peak, f.cz], [left, peak, f.cz]]);
  face(M.slate, [[right, f.eave, zb], [left, f.eave, zb], [left, peak, f.cz], [right, peak, f.cz]]);
  face(M.wall, [[left, f.eave - .06, zb], [left, f.eave - .06, zf], [left, f.eave, zf], [left, peak, f.cz], [left, f.eave, zb]]);
  face(M.wall, [[right, f.eave - .06, zf], [right, f.eave - .06, zb], [right, f.eave, zb], [right, peak, f.cz], [right, f.eave, zf]]);
  for (const z of [zb, zf]) box(M.slate, f.cx, f.eave - .05, z, f.rw, .12, .09);
  // The roof ridge stays low; the separate rooftop room, not a lifted ridge tube, reaches catalog height.
  const radius = .045, ridgeY = 4.853;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3;
    face(M.slate, [[left, ridgeY + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
      [right, ridgeY + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
      [right, ridgeY + radius * Math.sin(b), f.cz + radius * Math.cos(b)],
      [left, ridgeY + radius * Math.sin(b), f.cz + radius * Math.cos(b)]]);
  }
}

function window(M, x, y, z, w, h, facing, room = 0) {
  const sideWindow = facing === '+x' || facing === '-x';
  local(x, y, z, facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0, () => {
    box(M.glass, 0, 0, .102, w - .14, h - .14, .035);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .035), 0, .055, .07, h, sideWindow ? .04 : .085);
      box(M.trim, 0, s * (h / 2 - .035), .055, w - .14, .07, sideWindow ? .04 : .085);
    }
    // Quiet, recessed interior silhouettes behind the source-coloured flat pane.
    if (room === 1) {
      box(M.wood, -.18 * w, -.24, .068, .08, .51, .075);
      for (let i = 0; i < 4; i++) {
        const xx = -.18 * w + (i % 2) * .12, yy = -.33 + Math.floor(i / 2) * .24;
        roundedBox([M.holdCoral, M.holdGold, M.holdMint, M.holdBlue][i], xx, yy, .075, .09, .085, .075, .018, soft);
      }
      box(M.dark, .23 * w, -.32, .074, .07, .34, .05);
      for (let i = 0; i < 3; i++) box(M.accent, .23 * w, -.21 + i * .12, .10, .24, .045, .07);
    } else if (room === 2) {
      box(M.wood, 0, -.31, .07, w - .25, .045, .06);
      for (let i = -1; i <= 1; i++) {
        roundedBox(i ? M.mats : M.holdGold, i * .20, -.06, .073, .15, .42, .08, .02, soft);
        box(M.trim, i * .20, .17, .12, .16, .025, .012);
      }
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .11), .01, .072, .055, h - .20, .014);
      box(M.wood, .2 * w, -h / 2 + .14, .075, .17, .08, .07);
      box(M.leaf, .2 * w, -h / 2 + .25, .08, .12, .17, .08);
    }
    box(M.trim, 0, 0, .135, .035, h - .14, .025);
    box(M.trim, 0, -.04, .135, w - .14, .035, .025);
    box(M.trim, 0, -h / 2 - .005, sideWindow ? .055 : .07,
      w + .09, .075, sideWindow ? .04 : .14);
  });
}

function frontDoor(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.pf - .20) > .00002) throw Error('Unexpected L13 entrance marker');
  const width = .98, height = 1.94, wallZ = f.pf;
  // Deep, solid returns join the little entrance pavilion to the catalog door plane.
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .57, 1.08, (wallZ + z) / 2, .12, 2.16, z - wallZ);
    box(M.trim, x + s * .57, 1.08, z - .027, .12, 2.16, .09);
  }
  box(M.trim, x, 2.20, (wallZ + z) / 2, 1.26, .13, z - wallZ + .04);
  box(M.dark, x, 1.09, z - .035, width, 1.98, .08);
  box(M.door, x, 1.09, z + .013, .86, 1.88, .035);
  for (const dx of [-.39, .39]) box(M.trim, x + dx, 1.09, z + .037, .055, 1.96, .065);
  box(M.trim, x, 2.075, z + .037, .84, .055, .065);
  box(M.glass, x - .20, 1.36, z + .037, .28, .72, .014);
  box(M.trim, x - .20, 1.36, z + .047, .025, .72, .018);
  box(M.brass, x + .25, 1.03, z + .064, .035, .27, .024);
  box(M.brass, x + .25, .90, z + .051, .035, .025, .05);
  box(M.brass, x + .25, 1.16, z + .051, .035, .025, .05);
  box(M.stone, x, .045, z + .09, 1.30, .09, .38);
  box(M.trim, x, .12, z + .07, 1.12, .075, .29);
  box(M.dark, x, .163, z + .07, .82, .008, .20);
  for (let i = -4; i <= 4; i++) box(M.steel, x + i * .09, .17, z + .07, .018, .008, .16);
  label(M.labels, [0, 224, 128, 32], x, 1.72, z + .061, .40, .10);
  // Number plate, warm light and operating-hours strip touch the facade.
  roundedBox(M.accent, x - .73, 1.82, wallZ + .075, .46, .18, .05, .014, soft);
  label(M.labels, [0, f.boulder ? 64 : 0, 128, 64], x - .73, 1.82, wallZ + .105, .40, .14);
  box(M.dark, x + .72, 1.78, wallZ + .065, .14, .24, .07);
  roundedBox(M.lamp, x + .72, 1.78, wallZ + .11, .09, .14, .025, .012, soft);
}

function entranceFacade(M, f) {
  const wallFace = f.pf;
  // Three separate display fields preserve the wide entrance wing's original glazed rhythm.
  for (const s of [-1, 1]) window(M, f.px + s * 1.50, 1.30, wallFace, 1.28, 1.20, '+z', f.boulder ? 2 : 1);
  // Full-width olive slab awning and its simple original supports.
  box(M.canopy, f.px, 2.13, f.pf + .30, f.pw + .25, .14, .70);
  box(M.canopy, f.px, 2.045, f.pf + .632, f.pw + .25, .028, .034);
  for (const dx of [-.31, .31]) {
    box(M.dark, f.px + dx * f.pw, 2.015, f.pf + .20, .28, .045, .12);
    roundedBox(M.lamp, f.px + dx * f.pw, 1.981, f.pf + .20, .22, .025, .075, .008, soft);
  }
  // Standing Korean venue board on the facade, a few millimetres proud of the wall.
  roundedBox(M.signFrame, f.px, 2.76, f.pf + .10, 2.48, .68, .10, .025, soft);
  label(M.sign, [f.boulder ? 0 : 0, (f.boulder ? 128 : 0) + (f.B ? 128 : 0), 256, 128],
    f.px, 2.76, f.pf + .156, 2.36, .58, '+z', 512, 256);
  for (const s of [-1, 1]) box(M.dark, f.px + s * 1.10, 2.39, f.pf + .09, .035, .24, .035);
  frontDoor(M, f, { entrance: { ...f.row.entrance }, });
}

function badge(M, f) {
  const x = f.cx + .36 * f.bw, y = 2.65, z = f.front + .025;
  cylinder(M.trim, x, y, z, .34, .045, { axis: 'z', seg: 16, res: 12 });
  cylinder(M.accent, x, y, z + .027, .27, .02, { axis: 'z', seg: 12, res: 12 });
  if (f.boulder) {
    for (const [dx, dy, mat] of [[-.13, -.04, M.holdCoral], [.02, .10, M.holdGold], [.14, -.07, M.holdMint]])
      roundedBox(mat, x + dx, y + dy, z + .05, .12, .13, .025, .025, soft);
  } else {
    for (const dx of [-.11, 0, .11]) roundedBox(M.lamp, x + dx, y + .02, z + .05, .07, .14, .025, .018, soft);
    box(M.trim, x, y - .12, z + .05, .22, .025, .025);
  }
  label(M.labels, [0, f.boulder ? 64 : 0, 128, 64], x, 2.08, f.front + .025, .72, .18);
}

function barrelY(f, x) {
  const ratio = (x - f.cx) / (f.rw / 2);
  return f.eave + (4.68 - f.eave) * Math.sqrt(Math.max(0, 1 - ratio * ratio));
}
function gableY(f, z) {
  return f.eave + (4.83 - f.eave) * (1 - Math.abs(z - f.cz) / (f.rd / 2));
}

function sideWindows(M, f) {
  for (const side of [-1, 1]) {
    const x = side > 0 ? f.right - .075 : f.left + .075, facing = side > 0 ? '+x' : '-x';
    for (const [i, t] of [-.30, 0, .30].entries()) {
      const z = f.cz + t * f.bd;
      window(M, x, 2.15, z, .92, .78, facing, i === 1 ? (f.boulder ? 2 : 1) : 0);
    }
  }
}

function serviceDoor(M, f) {
  const back = f.back;
  local(f.cx - .22 * f.bw, 0, back + .055, 180, () => {
    box(M.dark, 0, 1.02, .04, .94, 1.80, .08);
    box(M.door, 0, 1.02, .085, .78, 1.68, .045);
    for (const s of [-1, 1]) box(M.trim, s * .44, 1.02, .08, .07, 1.84, .09);
    box(M.trim, 0, 1.96, .08, .96, .07, .09);
    box(M.glass, 0, 1.42, .112, .43, .36, .012);
    box(M.trim, 0, 1.42, .122, .025, .36, .014);
    box(M.brass, .26, .95, .128, .03, .24, .025);
    for (let i = 0; i < 3; i++) box(M.steel, 0, .35 + i * .07, .12, .54, .022, .014);
    box(M.stone, 0, .045, .08, 1.12, .09, .22);
    label(M.labels, [128, 224, 128, 32], 0, 2.13, .02, .94, .14, '+z');
  });
}

function roofFixtures(M, f, row) {
  // Low, squat extractors sit on the back roof slope, never taller than the source roof fittings.
  for (let i = 0; i < 2; i++) {
    const x = f.cx + (i ? .42 : -.34) * f.bw, z = f.cz - .25 * f.bd;
    const y = f.B ? gableY(f, z) : barrelY(f, x);
    box(M.dark, x, y + .035, z, .62, .08, .34);
    box(M.trim, x, y + .09, z, .68, .035, .39);
    for (let n = -2; n <= 2; n++) box(M.steel, x + n * .105, y + .12, z + .19, .025, .10, .025);
  }
  // Original landmark: a full rooftop masonry/mechanical room rising to catalog height.
  const tx = f.B ? -2.19 - (f.boulder ? .02 : .03) : -2.08;
  const tz = f.B ? -1.2525 : -1.1375;
  const tw = 1.8, td = 1.4, bottom = 3.40;
  box(M.tower, tx, (bottom + row.h) / 2, tz, tw, row.h - bottom, td);
  box(M.towerTop, tx, row.h - .045, tz, tw + .025, .09, td + .025);
  // A small louvre and wall-mounted access rungs retain the rooftop unit's plain box profile.
  for (let i = 0; i < 3; i++) box(M.dark, tx, 4.82 + i * .12, tz + td / 2 + .018, .42, .035, .018);
  for (let i = 0; i < 3; i++) box(M.brass, tx - .53, 4.10 + i * .21, tz + td / 2 + .025, .20, .025, .025);
  box(M.trim, tx + .54, 4.05, tz + td / 2 + .02, .28, .08, .02);
}

function utilities(M, f, row) {
  // Rear-wall condenser, drainpipes and downspout shoe are attached to the closed shell.
  const acX = f.cx + .12 * f.bw, acY = 2.18, z = f.back;
  for (const s of [-1, 1]) box(M.dark, acX + s * .32, acY - .28, z - .065, .045, .045, .13);
  roundedBox(M.trim, acX, acY, z + .035, .90, .48, .10, .022, soft);
  cylinder(M.dark, acX - .20, acY, z - .005, .15, .014, { axis: 'z', seg: 12, res: 12 });
  cylinder(M.steel, acX - .20, acY, z - .019, .055, .012, { axis: 'z', seg: 8, res: 12 });
  for (let i = -2; i <= 2; i++) box(M.steel, acX - .20, acY + i * .047, z - .019, .23, .012, .008);
  for (const side of [-1, 1]) {
    const x = side * (row.w / 2 - .085);
    cylinder(M.pipe, x, (f.eave + .12) / 2, f.back - .02, .032, f.eave - .12, { seg: 8, res: 12 });
    for (const y of [.42, 1.52, 2.62, 3.38]) box(M.dark, x, y, f.back + .015, .08, .035, .06);
    box(M.pipe, x, .09, f.back - .045, .075, .09, .13);
  }
  serviceDoor(M, f);
  roofFixtures(M, f, row);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .16 * scale, z, .16 * scale, .32 * scale, { seg: 8, res: 12 });
  cylinder(M.trim, x, .32 * scale, z, .17 * scale, .045 * scale, { seg: 8, res: 12 });
  cylinder(M.dark, x, .345 * scale, z, .13 * scale, .012 * scale, { seg: 8, res: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .07 * scale, zz = z + Math.sin(a) * .07 * scale;
    box(M.leaf, xx, .47 * scale, zz, .025, .28 * scale, .025);
    roundedBox(i % 2 ? M.leaf : M.leafLight, xx, (.57 + (i % 2) * .10) * scale, zz,
      .16 * scale, .19 * scale, .12 * scale, .035 * scale, soft);
  }
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .20, z, .055, .40, .32);
    box(M.dark, x + s * w * .36, .58, z - .13, .04, .45, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .42, z - .10 + i * .10, w, .05, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .63 + i * .12, z - .13, w, .075, .035);
}

function street(M, f) {
  const bx = f.pr + (f.right - f.pr) * .47, bz = f.front + .43;
  bench(M, bx, bz, f.B ? 1.5 : 1.25);
  plant(M, f.right - .32, f.front + .72, f.B ? 1.03 : .9);
  plant(M, f.B ? f.pr + .32 : f.pl - .31, f.pf + .17, .78);
  const nx = f.B ? f.pr + .76 : f.pl - .76;
  box(M.signFrame, nx, 1.60, f.front + .035, .82, 1.06, .08);
  label(M.labels, [f.boulder ? 128 : 0, f.B ? 64 : 0, 128, 64], nx, 1.63, f.front + .08, .72, .83);
  // Two hoops for visitor bikes and a pair of sorting bins by the wall.
  const rx = f.B ? f.right - .92 : f.left + .68, rz = f.front + .59;
  for (const dx of [-.24, .24]) {
    for (const s of [-1, 1]) cylinder(M.steel, rx + dx, .29, rz + s * .17, .025, .58, { seg: 6, res: 12 });
    cylinder(M.steel, rx + dx, .58, rz, .025, .34, { axis: 'z', seg: 6, res: 12 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.B ? f.pr + .34 + i * .39 : f.pl - .33 - i * .39, z = f.front + .22;
    roundedBox(i ? M.mint : M.accent, x, .28, z, .28, .54, .30, .025, soft);
    box(M.dark, x, .56, z, .31, .035, .32);
    box(M.brass, x, .43, z + .157, .11, .022, .018);
    label(M.labels, [i * 128, 224, 128, 32], x, .31, z + .157, .23, .07);
  }
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), low = [-row.w / 2, 0, -row.d / 2], high = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(min - low[k]) > .00001 || Math.abs(max - high[k]) > .00001)
      throw Error(`L13 exact bounds ${k}: ${min} .. ${max}; expected ${low[k]} .. ${high[k]}`);
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  f.row = row;
  const materialKeys = ['wall', 'trim', 'stone', 'slate', 'glass', 'canopy', 'door', 'accent', 'brass', 'dark',
    'steel', 'lamp', 'pipe', 'curtain', 'wood', 'tower', 'towerTop', 'pot', 'leaf', 'leafLight', 'benchWood',
    'holdCoral', 'holdGold', 'holdMint', 'holdBlue', 'mats', 'sign', 'labels', 'blind', 'red'];
  const add = (name, color, extra = {}) => {
    const key = materialKeys[materials.length];
    if (!key) throw Error(`Unexpected material ${name}`);
    M[key] = materials.push({ name, color, ...extra }) - 1;
  };
  add('warm cream walls', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('ivory frame and stone trim', [.95, .90, .77, 1]);
  add('warm stone foundation', rgb(P.sand, .76));
  add('dark slate roof', [.12214, .17789, .20156, 1]);
  add('flat jade window glass', [.3467, .62396, .55834, 1]);
  add('olive shop canopy', f.B ? [.30, .38, .17, 1] : [.28315, .36625, .18116, 1]);
  add('deep saturated entrance door', f.B ? [.085, .19, .32, 1] : [.10, .29, .24, 1]);
  add('sign frame', f.B ? [.105, .22, .32, 1] : [.10, .30, .25, 1]);
  add('brass hardware', [.65837, .43966, .14703, 1]);
  add('dark iron and recess', rgb(P.charcoal, .42));
  add('painted steel', rgb(P.steel, .50));
  add('warm lamp', rgb(P.butter, .96));
  add('drainpipe', f.B ? [.26, .38, .48, 1] : [.24, .40, .35, 1]);
  add('curtains', rgb(f.B ? P.sky : P.peach, .85));
  add('oak', [1, 1, 1, 1], { texture: 2 });
  add('terracotta rooftop block', f.B ? [.48, .25, .16, 1] : [.62, .37, .24, 1]);
  add('roof block cap', f.B ? [.55, .30, .19, 1] : [.69, .42, .28, 1]);
  add('sage planter', rgb(P.sage, .72)); add('mint foliage', rgb(P.mint, .49));
  add('leaf shade', rgb(P.sage, .38)); add('bench wood', rgb(WOODS.oak.base, .88));
  add('climbing hold coral', f.B ? [.78, .30, .28, 1] : [.82, .29, .20, 1]);
  add('climbing hold gold', [.92, .64, .20, 1]); add('climbing hold mint', [.20, .54, .40, 1]);
  add('climbing hold blue', [.24, .42, .70, 1]); add('bouldering mats', f.B ? [.26, .34, .58, 1] : [.22, .46, .47, 1]);
  add('Korean sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('number and activity labels', [1, 1, 1, 1], { texture: 1 });
  add('cream window blind', [.88, .84, .73, 1]);
  add('red climbing accent', f.B ? [.59, .20, .24, 1] : [.72, .24, .15, 1]);

  // A narrow footprint foundation meets y=0 exactly without adding a forecourt.
  box(M.stone, 0, .06, 0, row.w, .12, row.d);
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (f.eave + .18) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (f.B) gableRoof(M, f, row); else barrelRoof(M, f);
  // Closed, low entrance pavilion, with the original broad footprint and separate canopy roof.
  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.wall, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  for (const s of [-1, 1]) {
    box(M.trim, f.px + s * (f.pw / 2 - .06), 1.22, f.pf - .03, .12, 2.08, .10);
    box(M.trim, f.px + s * (f.pw / 2 + .04), 2.42, f.pz, .10, .28, f.pd + .35);
  }
  box(M.slate, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  entranceFacade(M, f);
  for (const [i, t] of [-.30, 0, .30].entries()) {
    const z = f.cz + t * f.bd;
    for (const side of [-1, 1]) window(M, side > 0 ? f.right - .075 : f.left + .075,
      2.23, z, .98, .82, side > 0 ? '+x' : '-x', i === 1 ? (f.boulder ? 2 : 1) : 0);
  }
  badge(M, f);
  utilities(M, f, row);
  street(M, f);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
