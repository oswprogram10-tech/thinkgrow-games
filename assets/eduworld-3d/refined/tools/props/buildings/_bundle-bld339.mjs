import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld339-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measured C19 food halls. B retains the larger, left-shifted shop extension,
// its own parapeted roof and the low gable running from left to right.
function form(row) {
  const B = row.short.includes('-b-'), cx = row.entrance.x, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const pw = bw * (B ? .6 : .45), pd = B ? 1.5 : .95;
  const front = cz + bd / 2, px = cx - (B ? .16 * bw : 0), pz = front + .3;
  return { B, cx, cz, bw, bd, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, edge: row.d / 2,
    eave: row.h - (B ? .9183 : 1.15), ridge: B ? row.h - .0683 : row.h,
    rw: bw + (B ? .1 : .3), rd: bd + .3,
    px, pz, pw, pd, pf: pz + pd / 2, pl: px - pw / 2, pr: px + pw / 2,
    wx: [px - .3 * pw, px + .3 * pw], ww: .23 * pw + .13,
    sideZ: [-.3, 0, .3].map(t => cz + t * bd), sw: .17 * bd + .13 };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function joinSurface(material, pieces, bounds) {
  const merged = { material, positions: [], normals: [], uvs: [], indices: [], box: bounds };
  for (const p of pieces) {
    const offset = merged.positions.length / 3;
    merged.positions.push(...p.positions); merged.normals.push(...p.normals); merged.uvs.push(...p.uvs);
    merged.indices.push(...p.indices.map(i => i + offset));
  }
  for (const p of pieces) allParts().splice(allParts().indexOf(p), 1);
  allParts().push(merged);
}

function roofSlope(material, corners, columns, rows) {
  const p = face(material, corners), n = p.normals.slice(0, 3);
  p.positions = []; p.normals = []; p.uvs = []; p.indices = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const u = i / columns, v = j / rows;
    const a = corners[0].map((x, k) => x + u * (corners[1][k] - x));
    const b = corners[3].map((x, k) => x + u * (corners[2][k] - x));
    const at = a.map((x, k) => x + v * (b[k] - x));
    p.positions.push(...at); p.normals.push(...n); p.uvs.push(at[0], at[2]);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const k = j * (columns + 1) + i;
    p.indices.push(k, k + 1, k + columns + 2, k, k + columns + 2, k + columns + 1);
  }
}

function barrelRoof(M, f, H) {
  const start = allParts().length;
  const rx = f.rw / 2, ry = H - f.eave, z0 = f.cz - f.rd / 2, z1 = f.cz + f.rd / 2;
  const arc = i => {
    const a = Math.PI * i / 16;
    return [f.cx - rx * Math.cos(a), f.eave + ry * Math.sin(a)];
  };
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = arc(i), [x1, y1] = arc(i + 1);
    const p = face(M.slate, [[x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0]]);
    // Smooth elliptical normals keep the original clean, continuous barrel.
    p.normals = [i, i + 1, i + 1, i].flatMap(j => {
      const a = Math.PI * j / 16, v = [-Math.cos(a) / rx, Math.sin(a) / ry, 0], l = Math.hypot(...v);
      return v.map(c => c / l);
    });
    for (const end of [-1, 1]) {
      const z = end < 0 ? z0 : z1;
      const vs = [[f.cx, f.eave, z], [x1, y1, z], [x0, y0, z]];
      face(M.trim, end > 0 ? vs : vs.reverse());
    }
  }
  // This is one continuous original roof. A single occluder prevents adjacent
  // curved strips from falsely shading one another into dark longitudinal bands.
  const roof = allParts().slice(start).filter(p => p.material === M.slate);
  joinSurface(M.slate, roof, { min: [f.cx - rx, f.eave, z0], max: [f.cx + rx, H, z1] });
}

function gableRoof(M, f, H) {
  const start = allParts().length;
  const xl = f.cx - f.rw / 2, xr = f.cx + f.rw / 2;
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  // Sparse subdivision confines the eave bake to the roof edges instead of
  // interpolating four shaded corners over each otherwise smooth slate slope.
  const columns = Math.ceil(f.rw / .8), rows = 6;
  roofSlope(M.slate, [[xl, f.eave, zf], [xr, f.eave, zf], [xr, f.ridge, f.cz], [xl, f.ridge, f.cz]], columns, rows);
  roofSlope(M.slate, [[xr, f.eave, zb], [xl, f.eave, zb], [xl, f.ridge, f.cz], [xr, f.ridge, f.cz]], columns, rows);
  face(M.slate, [[xl, f.eave, zb], [xl, f.eave, zf], [xl, f.ridge, f.cz]]);
  face(M.slate, [[xr, f.eave, zf], [xr, f.eave, zb], [xr, f.ridge, f.cz]]);
  joinSurface(M.slate, allParts().slice(start), { min: [xl, f.eave, zb], max: [xr, f.ridge, zf] });
  for (const s of [-1, 1]) box(M.slate, f.cx, f.eave - .05, f.cz + s * f.rd / 2, f.rw, .12, .09);
  cylinder(M.slate, f.cx, H - .05, f.cz, .05, f.rw, { axis: 'x', seg: 6, res: 20 });
  // Retain the original low, wide pale rooftop unit and its location.
  const x = f.cx - .32 * f.bw, z = f.cz - .22 * f.bd;
  box(M.trim, x, 4.25, z, .9, .5, .585);
  for (let i = 0; i < 4; i++) box(M.metal, x, 4.10 + i * .1067, z + .3075, .72, .04, .03);
}

function shell(M, f, H) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  // Restrained render joints and a narrow cream skirt keep the broad walls flat.
  box(M.trim, f.cx, .27, f.back - .008, f.bw, .16, .016);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .008), .27, f.cz, .016, .16, f.bd);
  if (f.B) gableRoof(M, f, H); else barrelRoof(M, f, H);

  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.slate, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .2), 2.42, f.pz, .10, .28, f.pd + .4);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .2), f.pw + .4, .28, .10);
  }
}

function bowl(M, x, y, z, warm) {
  cylinder(M.paper, x, y, z, .105, .07, { seg: 8, res: 10 });
  cylinder(warm ? M.food : M.leaf, x, y + .042, z, .087, .022, { seg: 8, res: 10 });
  for (const s of [-1, 1]) box(M.gold, x + s * .032, y + .062, z, .012, .012, .16);
}

function window(M, x, y, z, w, h, angle, scene) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    // A few objects sit in the shallow display recess behind the outer bars.
    box(M.wood, 0, -h / 2 + .19, .108, w - .24, .04, .04);
    if (scene < 2) {
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * (w - .3) * .27;
        box(i % 2 ? M.food : M.paper, xx, -h / 2 + .30, .109, (w - .3) * .19, .17, .018);
        box(M.gold, xx, -h / 2 + .40, .112, (w - .3) * .21, .035, .02);
      }
      box(M.wood, 0, .12, .108, w - .24, .035, .04);
      for (const s of [-1, 1]) {
        box(scene ? M.accent : M.pot, s * w * .23, .27, .112, .12, .25, .025);
        box(M.paper, s * w * .23, .28, .13, .075, .04, .008);
      }
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), .03, .107, .055, h - .20, .012);
      box(M.pot, w * .22, -h / 2 + .27, .115, .12, .12, .022);
      box(M.leaf, w * .22, -h / 2 + .41, .122, .16, .18, .016);
    }
    box(M.trim, 0, 0, .132, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .132, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .05, .13, .20, .10);
    box(M.lamp, 0, 0, .111, .085, .13, .022);
    box(M.metal, 0, .115, .074, .18, .03, .15);
  });
}

function leaf(M, x, z, ground = .18, faceZ = 0) {
  const y = ground + .70;
  box(M.door, x, y, z - .03, .72, 1.40, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .40, ground + .76, z - .045, .08, 1.52, .10);
  box(M.trim, x, ground + 1.48, z - .045, .88, .08, .10);
  for (const dx of [-.225, 0, .225]) box(M.post, x + dx, y, z + .009, .018, 1.20, .012);
  box(M.gold, x + .23, ground + .72, z + .044, .025, .20, .028);
  for (const yy of [ground + .64, ground + .80]) box(M.gold, x + .23, yy, z + .024, .025, .02, .05);
  box(M.stone, x, .04, z - .04 + faceZ, .94, .08, .32);
  box(M.trim, x, .12, z - .08 + faceZ, .84, .08, .23);
  atlas(M.labels, [0, 192, 128, 32], x - .035, ground + .45, z + .006, .43, .10);
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  const approach = f.B ? .30 : .575;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.edge - approach) > .0001) throw Error('Unexpected C19 approach');
  // The catalog marker lies beyond the centered GLB, as in the originals.
  // Its approach line meets the main door beneath the existing shop canopy.
  const front = f.edge - .13, back = f.pf - .02, depth = front - back;
  for (const s of [-1, 1]) box(M.trim, x + s * .40, .94, (front + back) / 2, .08, 1.52, depth);
  box(M.trim, x, 1.66, (front + back) / 2, .88, .08, depth);
  leaf(M, x, front);
  box(M.dark, x, .165, front - .025, .62, .01, .15);
  const lx = x + .54;
  box(M.trim, lx, 1.52, front - .12, .20, .26, .24);
  lamp(M, lx, 1.52, front - .04);
  box(M.accent, x - .56, 1.49, front - .05, .28, .13, .10);
  atlas(M.labels, [f.B ? 128 : 0, 0, 128, 32], x - .56, 1.49, front + .006, .25, .10);
  if (f.B) {
    // The original left storefront door remains a second real food-hall access.
    leaf(M, f.px, f.pf + .155);
    lamp(M, f.px + .56, 1.70, f.pf);
  }
}

function canopiesAndSigns(M, f) {
  const cw = .75 * f.bw, edge = f.front + 1.1;
  box(M.canopy, f.cx, 2.365, f.front + .55, cw, .13, 1.1);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (cw / 2 - .10), z = edge - .10;
    box(M.post, x, 1.15, z, .10, 2.30, .10);
    box(M.gold, x, .055, z, .105, .11, .105);
    box(M.post, x, 2.26, z - .10, .10, .08, .30);
  }
  box(M.canopy, f.px, 2.115, f.pf + .30, f.pw + .25, .13, .70);
  // The main wall sign and the shop's standing sign keep both original places.
  for (const [x, y, z, w] of [[f.cx, 2.975, f.front + .12, 2], [f.px, 2.695, f.pf + .08, 1.8]]) {
    roundedBox(M.accent, x, y, z, w, .75, .09, .018, soft);
    atlas(M.sign, [0, f.B ? 128 : 0, 512, 128], x, y, z + .051, w - .075, .66, '+z', 512, 256);
    for (const s of [-1, 1]) box(M.metal, x + s * w * .32, y - .23, z - .0825, .035, .12, .075);
  }
  const count = Math.floor(cw / .44);
  for (let i = 0; i < count; i += 2) box(M.trim, f.cx - cw / 2 + (i + .5) * cw / count,
    2.355, edge + .006, cw / count * .50, .065, .012);
  for (const x of [f.cx - cw * .34, f.cx + cw * .34]) {
    box(M.metal, x, 2.28, f.front + .76, .34, .04, .12);
    box(M.lamp, x, 2.251, f.front + .76, .27, .018, .08);
  }
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .12 * s, z, .13 * s, .24 * s, { seg: 8, res: 10 });
  cylinder(M.pot, x, .245 * s, z, .145 * s, .035 * s, { seg: 8, res: 10 });
  box(M.post, x, .37 * s, z, .022, .25 * s, .022);
  for (let i = 0; i < 3; i++) {
    const y = (.41 + i % 2 * .10) * s;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .05 * s, y,
      z + Math.sin(i * 2.4) * .05 * s, .23 * s, .20 * s, .15 * s, .04 * s, soft);
    transform(p, { rotY: i * 63, about: [x, y, z] });
  }
}

function bench(M, x, z, w = 1.15) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .36, .20, z, .055, .40, .31);
    box(M.metal, x + s * w * .36, .55, z - .125, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .10 + i * .10, w, .05, .08, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .11, z - .125, w, .08, .035, { uv: .8 });
}

function counter(M, x, z, B) {
  for (const s of [-1, 1]) box(M.post, x + s * .47, .20, z, .065, .40, .32);
  box(M.post, x, .53, z, 1.20, .51, .45);
  box(M.wood, x, .805, z, 1.23, .04, .47, { uv: .8 });
  for (let i = -1; i <= 1; i++) box(M.gold, x + i * .35, .53, z + .232, .018, .41, .014);
  bowl(M, x - .30, .86, z, B);
  box(M.accent, x + .25, .945, z - .03, .25, .24, .19);
  box(M.paper, x + .25, 1.0775, z - .03, .27, .025, .21);
}

function street(M, f) {
  const z = f.front + .31;
  // The visible outer two of the original four timber vendor counters.
  counter(M, f.cx - .37 * f.bw, z - .11, f.B);
  counter(M, f.cx + .37 * f.bw, z - .11, f.B);
  if (f.B) bench(M, f.pr + 1.03, f.front + .80, 1.20);
  else bench(M, f.cx + .33 * f.bw, f.front + .70, 1.02);
  plant(M, f.pr - .08, f.edge - .23, f.B ? .90 : .72);
  plant(M, f.left + .28, f.front + .49, .95);
  // A standing menu beside the doors and a separate opening-hours plate.
  const mx = f.B ? f.px - .90 : f.pl - .34, mz = f.pf + .20;
  for (const s of [-1, 1]) box(M.post, mx + s * .20, .40, mz - .025, .04, .80, .04);
  box(M.post, mx, .02, mz, .50, .04, .30);
  box(M.post, mx, .66, mz, .50, .68, .06);
  atlas(M.labels, [f.B ? 128 : 0, 64, 128, 96], mx, .66, mz + .037, .44, .56);
  atlas(M.labels, [0, 32, 256, 32], f.px, 1.97, f.pf + .018, 1.20, .11);
  const menuX = f.cx + .37 * f.bw;
  box(M.post, menuX, 1.55, f.front + .025, .80, .68, .05);
  atlas(M.labels, [f.B ? 128 : 0, 64, 128, 96], menuX, 1.55, f.front + .056, .71, .59);
}

function windowPlanter(M, f) {
  const z = f.sideZ[1];
  for (const s of [-1, 1]) {
    box(M.metal, f.right + .065, 1.79, z + s * .25, .13, .04, .035);
    box(M.metal, f.right + .018, 1.86, z + s * .25, .036, .18, .035);
  }
  box(M.pot, f.right + .125, 1.88, z, .12, .16, .78);
  box(M.dark, f.right + .125, 1.963, z, .09, .012, .73);
  for (let i = -1; i <= 1; i++) {
    const zz = z + i * .23;
    box(M.leaf, f.right + .125, 2.02, zz, .018, .12, .018);
    box(M.leafLight, f.right + .135, 2.025, zz, .06, .08, .16);
    roundedBox(M.food, f.right + .137, 2.10, zz, .045, .065, .085, .012, soft);
  }
}

function rearDoor(M, f) {
  local(f.cx - .27 * f.bw, 0, f.back, 180, () => {
    box(M.door, 0, 1.03, .08, .76, 1.70, .06);
    for (const s of [-1, 1]) box(M.trim, s * .42, 1.09, .04, .08, 1.82, .08);
    box(M.trim, 0, 1.96, .04, .92, .08, .08);
    for (let i = 0; i < 3; i++) box(M.metal, 0, 1.53 + i * .065, .119, .46, .023, .018);
    box(M.gold, .25, 1.02, .127, .028, .21, .026);
    for (const yy of [.93, 1.11]) box(M.gold, .25, yy, .12, .028, .025, .035);
    box(M.stone, 0, .045, .075, 1.0, .09, .14);
    box(M.trim, 0, .135, .06, .88, .09, .12);
    atlas(M.labels, [0, 224, 256, 32], 0, 2.16, .008, 1.04, .14);
  });
  lamp(M, f.cx - .27 * f.bw + .65, 1.80, f.back, 180);
}

function utilities(M, f) {
  const x = f.cx + .12 * f.bw, y = 2.40, z = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .28, y - .27, z - .06, .035, .04, .12);
    box(M.metal, x + s * .28, y - .19, z - .02, .035, .20, .04);
  }
  roundedBox(M.trim, x, y, z - .05, .79, .47, .10, .025, soft);
  cylinder(M.dark, x - .15, y, z - .106, .155, .014, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .15, y, z - .119, .055, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, z - .127, .26, .012, .012);
  for (let i = 0; i < 4; i++) box(M.metal, x + .22, y - .11 + i * .075, z - .106, .17, .018, .014);
  box(M.trim, x + .45, y - .32, z - .022, .04, .58, .044);
  // Gutters and full-height drainpipes remain inside the original overhang.
  const top = f.eave - .08;
  box(M.pipe, f.cx, top, f.back - .05, f.bw, .07, .08);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, px, (top + .12) / 2, f.back - .065, .032, top - .12, { seg: 8, res: 10 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.metal, px, yy, f.back - .03, .08, .035, .06);
    box(M.pipe, px, .115, f.back - .09, .064, .07, .10);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .39, bz = f.back - .065;
    roundedBox(i ? M.accent : M.pot, bx, .23, bz, .29, .46, .13, .018, soft);
    box(M.dark, bx, .48, bz, .32, .04, .15);
    atlas(M.labels, [i * 128, 160, 128, 32], bx, .30, bz - .071, .23, .08, '-z');
  }
  const vx = f.cx + .30 * f.bw, vz = f.cz - .34 * f.bd;
  const roofY = f.B ? f.eave + (f.ridge - f.eave) * (1 - Math.abs(vz - f.cz) / (f.rd / 2))
    : f.eave + (f.ridge - f.eave) * Math.sqrt(1 - ((vx - f.cx) / (f.rw / 2)) ** 2);
  box(M.steel, vx, roofY + .015, vz, .50, .16, .39);
  box(M.slate, vx, roofY + .115, vz, .57, .04, .44);
  for (let i = 0; i < 4; i++) box(M.metal, vx - .165 + i * .11, roofY + .03, vz - .203, .025, .07, .016);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.70, .64, .51, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('glass', [.3467, .6240, .5583, 1]);
  add('door', f.B ? [.09, .19, .18, 1] : [.1384, .2623, .227, 1]);
  add('canopy', f.B ? [.31, .38, .18, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('gold', [.6584, .4397, .147, 1]);
  add('accent', f.B ? [.09, .22, .255, 1] : [.115, .265, .195, 1]);
  add('wood', [.85, .78, .66, 1], { texture: 2 });
  add('metal', rgba(P.charcoal, .42)); add('dark', rgba(P.charcoal, .28));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('paper', rgba(P.cream)); add('lamp', rgba(P.butter)); add('food', rgba(P.clay, .85));
  add('curtain', rgba(f.B ? P.sky : P.peach, .80)); add('pot', rgba(f.B ? P.teal : P.clay, .65));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  shell(M, f, row.h);
  canopiesAndSigns(M, f);
  window(M, f.wx[0], 1.165, f.pf + .01, f.ww, 1.23, 0, 0);
  if (f.B) window(M, f.pr - .30, 1.165, f.pf + .01, .48, 1.23, 0, 1);
  else window(M, f.wx[1], 1.165, f.pf + .01, f.ww, 1.23, 0, 1);
  for (const z of f.sideZ) window(M, f.right + .01, 2.39, z, f.sw, .78, 90, 2);
  if (f.B) windowPlanter(M, f);
  entrance(M, f, row);
  street(M, f);
  rearDoor(M, f);
  utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
