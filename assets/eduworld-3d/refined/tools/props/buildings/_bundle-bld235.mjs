import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld235-art.mjs';

const color = (c, s = 1) => [...c.map(v => v * s / 255), 1];
const normal = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

// Measured from every original: B expands and moves the entrance wing, and replaces the flat roof with a gable.
function form(row, B) {
  const bw = row.w - (B ? .27 : .4), bd = row.d - (B ? 1.895 : 1.625);
  const cx = B ? -.06 : 0, cz = B ? -.7525 : -.6125;
  const px = row.entrance.x, pf = row.entrance.z - .2, pw = bw * (B ? .6 : .45), pd = B ? 1.5 : .95;
  return { bw, bd, cx, cz, px, pf, pw, pd, pz: pf - pd / 2, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, top: B ? 3.98 : 3.53 };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((v, k) => v - a[k]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 5 });
  cylinder(M.sand, x, .23 * scale, z, .155 * scale, .045 * scale, { seg: 8, res: 5 });
  box(M.wood, x, .37 * scale, z, .025, .3 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .075 * scale, (.39 + i % 2 * .11) * scale, z + Math.sin(a) * .06 * scale,
      .23 * scale, .13 * scale, .11 * scale, .045 * scale, { seg: 1, res: 5 });
    transform(leaf, { rotY: i * 65, rotZ: i % 2 ? 18 : -18, about: [x, .42 * scale, z] });
  }
}

function window(M, x, y, z, w, h, facing, kind, B, index = 0) {
  local(x, y, z, facing, () => {
    // The panes are clean, opaque, flat green glass, matching the originals. Rails are separate, 65/35mm sections.
    box(M.glass, 0, 0, .086, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .0425, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .0425, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .111, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .111, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .1, w + .09, .07, .19);
    // Shallow visible room furnishings sit behind the forward mullion; the upper glass stays clear.
    if (kind === 'cafe') {
      box(M.wood, 0, -h * .28, .108, w - .21, .032, .018);
      for (let i = 0; i < 3; i++) {
        const c = [M.coral, M.gold, B ? M.lilac : M.sky][(i + index) % 3], xx = (i - 1) * (w - .27) * .25;
        box(c, xx, -h * .28 + .09 + i % 2 * .03, .115, .075, .15 + i % 2 * .06, .013);
        box(M.trim, xx + .02, -h * .28 + .09, .124, .009, .1, .006);
      }
      box(M.curtain, -w / 2 + .11, h * .14, .112, .065, h * .49, .011);
      box(M.curtain, w / 2 - .11, h * .14, .112, .065, h * .49, .011);
    } else {
      box(B ? M.lilac : M.coral, 0, -h * .26, .113, w - .23, .075, .018);
      box(M.dark, 0, -h * .19, .115, w - .3, .045, .016);
      for (const s of [-1, 1]) box(M.gold, s * (w / 2 - .17), -h * .03, .115, .022, h * .35, .014);
      for (let i = 0; i < 4; i++) box(M.mesh, (i - 1.5) * (w - .33) / 4, -h * .035, .12, .009, h * .28, .006);
    }
  });
}

function flatRoof(M, f) {
  box(M.roof, f.cx, 3.595, f.cz, f.bw + .3, .13, f.bd + .3);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .15), 3.67, f.cz, .1, .28, f.bd + .3);
    box(M.wall, f.cx, 3.67, f.cz + s * (f.bd / 2 + .15), f.bw + .3, .28, .1);
  }
  // These low, wide vents stay below the original parapet height.
  for (const s of [-1, 1]) {
    const x = f.cx + s * f.bw * .25, z = f.cz - f.bd * .23;
    box(M.steel, x, 3.705, z, .62, .09, .46);
    box(M.pipe, x, 3.767, z, .7, .034, .5);
    for (let i = 0; i < 4; i++) box(M.dark, x + (i - 1.5) * .12, 3.785, z, .065, .002, .31);
  }
}

function gableRoof(M, f, row) {
  const rw = f.bw + .1, rd = f.bd + .3, xl = f.cx - rw / 2, xr = f.cx + rw / 2;
  const back = f.cz - rd / 2, front = f.cz + rd / 2, e = 3.98, ridge = 4.83;
  face(M.roof, [[xl, e, front], [xr, e, front], [xr, ridge, f.cz], [xl, ridge, f.cz]]);
  face(M.roof, [[xr, e, back], [xl, e, back], [xl, ridge, f.cz], [xr, ridge, f.cz]]);
  // The original hall has dark slate gable ends as well as slate slopes.
  face(M.roof, [[xl, 3.87, back], [xl, 3.87, front], [xl, e, front], [xl, ridge, f.cz], [xl, e, back]]);
  face(M.roof, [[xr, 3.87, front], [xr, 3.87, back], [xr, e, back], [xr, ridge, f.cz], [xr, e, front]]);
  for (const s of [-1, 1]) box(M.roof, f.cx, 3.925, f.cz + s * rd / 2, rw, .11, .09);
  box(M.roof, f.cx, (ridge + row.h) / 2, f.cz, rw, row.h - ridge, .12);
  const angle = Math.atan2(.85, rd / 2) * 180 / Math.PI;
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) {
    const x = xl + i * rw / 6, z = f.cz + s * rd / 4;
    const seam = box(M.seam, x, 4.411, z, .019, .018, Math.hypot(rd / 2, .85));
    transform(seam, { rotX: s * angle, about: [x, 4.411, z] });
  }
  // Keep the original rooftop housing low and wide, attached parallel to the back slope.
  const vx = f.cx - f.bw * .32, vz = f.cz - f.bd * .22, vy = e + .85 * (1 - Math.abs(vz - f.cz) / (rd / 2));
  const unit = box(M.trim, vx, vy + .065, vz, .9, .13, .585);
  transform(unit, { rotX: -angle, about: [vx, vy, vz] });
  for (let i = 0; i < 4; i++) {
    const louver = box(M.dark, vx + (i - 1.5) * .17, vy + .134, vz, .09, .008, .36);
    transform(louver, { rotX: -angle, about: [vx, vy, vz] });
  }
}

function door(M, x, z, B, rear = false) {
  local(x, 0, z, rear ? '-z' : '+z', () => {
    const h = rear ? 1.7 : 1.72, y = .18 + h / 2;
    box(M.door, 0, y, -.028, .72, h, .056);
    for (const s of [-1, 1]) box(M.trim, s * .4075, y, -.012, .065, h + .13, .08);
    box(M.trim, 0, .18 + h + .0325, -.012, .88, .065, .08);
    for (const s of [-1, 1]) {
      box(M.gold, s * .235, y, .012, .018, h - .18, .014);
      if (!rear) box(M.glass, s * .135, y + .3, .008, .16, .48, .016);
    }
    box(M.gold, .245, y - .05, .036, .025, .24, .034);
    for (const yy of [y - .15, y + .05]) box(M.gold, .245, yy, .018, .025, .025, .055);
    box(M.sand, 0, .04, rear ? .015 : .08, .95, .08, rear ? .22 : .36);
    box(M.trim, 0, .11, -.01, .88, .06, rear ? .2 : .27);
    box(M.dark, 0, .145, rear ? .015 : .035, .62, .01, rear ? .12 : .16);
    if (!rear) atlas(M.labels, -.03, .58, .004, .48, .075, '+z', [0, 80, 256, 40]);
  });
}

function porch(M, f, row, B, kind, real) {
  box(M.sand, f.px, .1, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.1, f.pd);
  box(M.roof, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .2), 2.42, f.pz, .1, .28, f.pd + .4);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .2), f.pw + .4, .28, .1);
  }
  // The original canopy is a full-depth solid green slab, extending to the catalog's front bound.
  box(M.canopy, f.px, 2.115, row.entrance.z + .1, f.pw + .25, .13, .7);
  const count = Math.ceil((f.pw + .25) / .32);
  for (let i = 0; i < count; i++) box(M.sand, f.px - (f.pw + .25) / 2 + (i + .5) * (f.pw + .25) / count,
    2.103, row.d / 2 - .006, .045, .09, .012);
  // Independent posts support the original standing sign above the entrance roof.
  for (const s of [-1, 1]) box(M.door, f.px + s * .63, 2.59, f.pf + .06, .04, .4, .04);
  roundedBox(M.door, f.px, 2.695, f.pf + .08, 1.8, .75, .09, .018, { seg: 1, res: 5 });
  atlas(M.sign, f.px, 2.695, f.pf + .13, 1.73, .68, '+z', [0, { dart: 0, board: 128, comic: 256 }[real], 512, 128], 512, 512);
  // Retain the original circular cream badge within the standing green sign.
  const badgeX = f.px - .575;
  cylinder(M.trim, badgeX, 2.695, f.pf + .15, .205, .024, { axis: 'z', seg: 16, res: 5 });
  if (kind === 'cafe') {
    box(M.coral, badgeX - .05, 2.675, f.pf + .169, .115, .12, .012);
    box(M.gold, badgeX + .055, 2.735, f.pf + .17, .1, .12, .014);
    box(M.door, badgeX + .055, 2.64, f.pf + .171, .1, .05, .016);
  } else {
    box(M.door, badgeX, 2.63, f.pf + .17, .24, .035, .014);
    for (const s of [-1, 1]) box(M.gold, badgeX + s * .085, 2.605, f.pf + .17, .025, .05, .014);
    cylinder(M.coral, badgeX, 2.75, f.pf + .17, .055, .016, { axis: 'z', seg: 10, res: 5 });
  }
  const ww = f.pw * .23 + .13;
  for (let i = 0; i < 2; i++) window(M, f.px + (i ? 1 : -1) * f.pw * .3, 1.165, f.pf + .0025, ww, 1.23, '+z', kind, B, i);
  // A narrow, solid reveal carries the door to the exact entrance interaction plane.
  const depth = row.entrance.z - f.pf;
  for (const s of [-1, 1]) box(M.trim, f.px + s * .4075, 1.04, f.pf + depth / 2, .065, 1.85, depth);
  box(M.trim, f.px, 1.9325, f.pf + depth / 2, .88, .065, depth);
  door(M, row.entrance.x, row.entrance.z, B);
  const lx = f.px + .57;
  box(M.dark, lx, 1.93, f.pf + .075, .12, .18, .15);
  box(M.lamp, lx, 1.93, f.pf + .16, .083, .13, .035);
  box(M.dark, lx, 2.032, f.pf + .12, .17, .027, .22);
  const labelIndex = { dart: 0, board: 2, comic: 3 }[real] + (real === 'dart' && B ? 1 : 0);
  atlas(M.labels, f.px - .58, 1.94, f.pf + .007, .31, .1, '+z', [labelIndex % 2 * 128, Math.floor(labelIndex / 2) * 40, 128, 40]);
  // Small notice to the side of the opening, mounted above the sill.
  atlas(M.labels, f.px + f.pw / 2 - .16, .31, f.pf + .008, .24, .13, '+z', [kind === 'cafe' ? 0 : 128, 157, 128, 65]);
}

function bench(M, x, z, B) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .4, .185, z, .06, .37, .3);
    box(M.dark, x + s * .4, .52, z - .12, .045, .44, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .395, z - .1 + i * .1, 1.04, .05, .08);
  for (let i = 0; i < 2; i++) box(B ? M.gold : M.wood, x, .59 + i * .1, z - .13, 1.04, .073, .035);
}

function playDetails(M, f, B, kind) {
  const x = f.px + f.pw * .3, w = B ? .9 : .62, z = f.pf;
  // A real shallow cubby stands under the right display, clear of the window and the door.
  box(M.wood, x, .345, z + .015, w, .3, .03);
  for (const yy of [.215, .475]) box(M.wood, x, yy, z + .145, w + .04, .035, .25);
  for (const s of [-1, 1]) {
    box(M.wood, x + s * w / 2, .345, z + .145, .035, .26, .25);
    box(M.dark, x + s * w * .37, .105, z + .235, .04, .21, .045);
  }
  for (const s of [-1, 1]) box(M.wood, x + s * w / 6, .345, z + .145, .025, .26, .25);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * w / 3;
    if (kind === 'cafe') {
      box([M.coral, M.lilac, M.gold][i], xx - .025, .31 + i % 2 * .02, z + .12, w * .12, .145 + i % 2 * .04, .12);
      box(M.sky, xx + .035, .29, z + .16, w * .07, .11, .14);
      box(M.trim, xx - .025, .34, z + .183, w * .08, .012, .006);
    } else {
      for (const s of [-1, 1]) {
        roundedBox(i === 1 ? M.coral : M.door, xx + s * w * .06, .26, z + .145, w * .09, .055, .17, .012, { seg: 1, res: 5 });
        box(M.trim, xx + s * w * .06, .24, z + .145, w * .095, .014, .17);
      }
    }
  }
  // The readable notice is backed by a frame fixed to the wall below the front side window.
  local(f.right, 1.24, f.cz + f.bd * .3, '+x', () => {
    box(M.trim, 0, 0, .02, .55, .34, .04);
    atlas(M.labels, 0, 0, .044, .49, .28, '+z', [kind === 'cafe' ? 0 : 128, 157, 128, 65]);
  });
}

function utilities(M, f, B, kind) {
  // AC and pipework are shallow enough to remain inside the original overhangs.
  const z = f.cz + .28, x = f.right + .085, y = 1.25;
  for (const s of [-1, 1]) box(M.dark, x - .02, y - .255, z + s * .25, .14, .04, .055);
  roundedBox(M.trim, x, y, z, .17, .46, .72, .018, { seg: 1, res: 5 });
  cylinder(M.dark, x + .092, y, z - .12, .155, .014, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, x + .103, y, z - .12, .058, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.pipe, x + .095, y - .14 + i * .07, z + .22, .012, .02, .15);
  box(M.trim, f.right + .027, y - .39, z + .31, .054, .35, .035);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .15), pz = f.back - .055, height = f.top - .19;
    cylinder(M.pipe, px, .15 + height / 2, pz, .032, height, { seg: 8, res: 5 });
    box(M.pipe, px, f.top - .035, f.back - .018, .064, .075, .1);
    for (let y = .4; y < height; y += 1.1) box(M.dark, px, y, f.back - .02, .08, .035, .09);
    cylinder(M.pipe, px, .15, pz - .018, .032, .1, { axis: 'z', seg: 8, res: 5 });
  }
  const bx = f.cx + f.bw * .29;
  for (let i = 0; i < 2; i++) {
    const xx = bx + i * .36;
    box(i ? M.canopy : M.door, xx, .225, f.back - .09, .29, .45, .18);
    box(M.dark, xx, .47, f.back - .09, .32, .04, .19);
    atlas(M.labels, xx, .3, f.back - .181, .24, .065, '-z', [i * 128, 224, 128, 32]);
  }
  door(M, f.cx - f.bw * .23, f.back - .045, B, true);
  atlas(M.labels, f.cx - f.bw * .23, 2.08, f.back - .008, .65, .14, '-z', [0, 120, 256, 35]);
  box(M.dark, f.cx - f.bw * .23 + .63, 1.86, f.back - .055, .14, .22, .11);
  box(M.lamp, f.cx - f.bw * .23 + .63, 1.86, f.back - .12, .09, .15, .025);
}

export async function makeBuilding(row, real) {
  const kind = real === 'dart' ? 'park' : 'cafe';
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, c, extra = {}) => { M[name] = materials.push({ name, color: c, ...extra }) - 1; };
  add('wall', B ? [.85, .73, .53, 1] : [.863157, .775822, .603827, 1]);
  add('trim', [.947306, .871367, .708376, 1]); add('sand', [.57758, .520996, .412543, 1]);
  add('roof', [.122139, .177888, .201556, 1]); add('seam', [.101, .149, .169, 1]);
  add('door', B ? [.105, .245, .228, 1] : [.138432, .262251, .226966, 1]);
  add('canopy', B ? [.24, .35, .14, 1] : [.283149, .366253, .181164, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('bollard', [.191202, .533276, .502886, 1]);
  add('gold', [.617207, .401978, .165132, 1]); add('steel', color(P.steel, .51));
  add('pipe', color(P.teal, .62)); add('dark', color(P.charcoal, .38));
  add('pot', color(P.clay, .86)); add('leaf', color(P.sage, .44)); add('leafLight', color(P.mint, .57));
  add('coral', color(P.clay)); add('sky', color(P.sky)); add('lilac', color(P.lilac));
  add('curtain', color(B ? P.butter : P.peach)); add('mesh', color(P.cream, .67)); add('lamp', color(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.sand, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.7 });
  if (B) gableRoof(M, f, row); else flatRoof(M, f);
  porch(M, f, row, B, kind, real);
  for (let i = 0; i < 3; i++) window(M, f.right, 2.39, f.cz + (i - 1) * f.bd * .3, f.bd * .17 + .13, .78, '+x', kind, B, i);
  utilities(M, f, B, kind);
  for (const s of [-1, 1]) {
    const xx = B && s < 0 ? f.left + .17 : f.cx + s * f.bw * .35;
    const zz = B && s < 0 ? f.pf + .24 : f.front + .3;
    cylinder(M.sand, xx, .075, zz, .22, .15, { seg: 12, res: 5 });
    cylinder(M.bollard, xx, .7, zz, .22, 1.1, { seg: 12, res: 5 });
    cylinder(M.trim, xx, 1.12, zz, .222, .075, { seg: 12, res: 5 });
  }
  const benchX = B ? (f.px + f.pw / 2 + f.right) / 2 : f.cx + f.bw * .35;
  bench(M, benchX, f.front + .87, B);
  playDetails(M, f, B, kind);
  plant(M, f.px + f.pw / 2 + .36, f.pf + .2, B ? 1 : .82);
  plant(M, B ? f.left + .2 : f.px - f.pw / 2 - .35, B ? f.front + .2 : f.pf + .2, .73);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
