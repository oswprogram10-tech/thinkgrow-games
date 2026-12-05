import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld273-art.mjs';

const rgb = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };
const normal = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

// Start from the reviewed bld202 plan rules. C23 uses these same offsets and
// original 6.5 cm frames, 3.5 cm mullions and 10 cm canopy posts.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  const f = { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd] };
  if (B) Object.assign(f, { uw: .2 * bw + .13,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] });
  return f;
}

function face(material, vertices, uv = 1.4) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1], indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[axes[0]] / uv, v[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function leaf(material, x, y, z, rx, ry, rz, seg = 6) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 1], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 0);
  for (let j = 0; j < seg; j++) {
    indices.push(0, 1 + j, 2 + j);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, make) {
  const first = allParts().length; make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function hipRoof(M, f, row) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz;
  const e = 2.63, ridge = row.h - .025;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  cylinder(M.slate, x, ridge, z, .025, hw, { axis: 'x', seg: 8, res: 8 });
}

function terrace(M, f, row) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // The original parapet remains a thin cream edge around a dark slate terrace.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4;
  const xl = x - rw / 2, xr = x + rw / 2, b = z - rd / 2, fr = z + rd / 2;
  const e = 4.95, ridge = 5.65;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  face(M.roof, [[xl, e, fr], [xr, e, fr], [xr, ridge, z], [xl, ridge, z]]);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, ridge, z], [xr, ridge, z]]);
  face(M.slate, [[xl, e, b], [xl, 4.84, b], [xl, 4.84, fr], [xl, e, fr], [xl, ridge, z]]);
  face(M.slate, [[xr, e, fr], [xr, 4.84, fr], [xr, 4.84, b], [xr, e, b], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.slate, x, 4.895, z + s * rd / 2, rw, .11, .09);
  cylinder(M.slate, x, ridge, z, row.h - ridge, rw, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x + .15, 4.57, z + d / 2 + .016, .46, .48, .032);
  for (const s of [-1, 1]) box(M.trim, x + .15 + s * .25, 4.57, z + d / 2 + .027, .04, .52, .045);
  box(M.brass, x + .3, 4.57, z + d / 2 + .05, .025, .055, .025);
}

function groceries(M, width, alternate) {
  for (const yy of [-.29, .16]) box(M.wood, 0, yy, .077, width, .035, .045);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * width * .22;
    box([M.mint, M.butter, M.sky, M.peach][i], x, .3, .078, width * .15, .24, .022);
    box(M.paper, x, .29, .093, width * .11, .045, .008);
    if (alternate) {
      cylinder(i % 2 ? M.peach : M.butter, x, -.17, .075, .063, .19, { seg: 8, res: 8 });
      cylinder(M.brass, x, -.067, .075, .065, .022, { seg: 8, res: 8 });
    } else {
      leaf(i % 2 ? M.peach : M.leaf, x, -.185, .078, .077, .083, .02);
      box(M.leaf, x, -.091, .078, .015, .025, .015);
    }
  }
}

function stationery(M, width, alternate) {
  for (const yy of [-.29, .16]) box(M.wood, 0, yy, .077, width, .035, .045);
  const colors = [M.lilac, M.mint, M.peach, M.sky, M.butter];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * width * .22;
    box(colors[i], x, .305, .078, width * .17, .25, .024);
    box(M.paper, x, .315, .095, width * .13, .045, .008);
    box(M.brass, x - width * .055, .305, .095, .015, .22, .009);
  }
  if (alternate) {
    for (let i = 0; i < 3; i++) {
      box(colors[i + 1], -.07 + i * .015, -.25 + i * .065, .08, width * .68, .055, .025);
      box(M.paper, -.07 + i * .015, -.25 + i * .065, .098, width * .58, .025, .007);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29;
      box(colors[i + 1], x, -.2, .078, width * .17, .15, .025);
      for (let j = 0; j < 3; j++) box(colors[j + 2], x + (j - 1) * .035, -.065 + (j % 2) * .025, .078, .018, .19, .018);
    }
  }
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const angle = facing === '+x' ? 90 : facing === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    // One clean opaque jade pane, matching the originals. The shallow display
    // relief stays inside the independent frame, behind its projecting bars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .11, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .11, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
    if (display) display(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .02, .078, .06, h - .17, .018);
      box(M.pot, w * .2, -h / 2 + .13, .077, .13, .14, .025);
      leaf(M.leaf, w * .2, -h / 2 + .25, .078, .1, .12, .018);
    }
  });
}

function canopy(M, f, row, B, grocery) {
  const y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  const edge = z + d / 2;
  // Full solid original slab, never a narrow awning strip.
  box(M.canopy, f.cx, y, z, w, .13, d);
  box(M.canopy, f.cx, y - .045, edge, w, .08, B ? .025 : .03);
  const stripes = Math.floor(w / .36);
  for (let i = 0; i < stripes; i += 2) {
    atlas(M.trim, f.cx - w / 2 + (i + .5) * w / stripes, y - .045, edge + (B ? .014 : .016),
      w / stripes * .56, .06, '+z', [0, 0, 256, 256]);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) {
    box(M.brass, f.cx + s * .54, y + .16, sz - .023, .04, .32, .04);
    box(M.brass, f.cx + s * .54, y + .025, (f.front + sz) / 2, .04, .04, sz - f.front);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .022, soft);
  atlas(M.sign, f.cx, sy, sz + .049, 1.55, .65, '+z', [0, grocery ? 0 : 128, 512, 128], 512, 256);
}

function entry(M, f, row, B, grocery) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C23 shops need their catalog +z entrance');
  const bottom = .14, height = B ? 1.88 : 1.72, top = bottom + height;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, (f.front + z) / 2, .07, height, z - f.front);
    box(M.trim, x + s * .425, bottom + height / 2, z - .018, .07, height, .08);
  }
  box(M.trim, x, top - .035, (f.front + z) / 2, .92, .07, z - f.front + .08);
  // The outward face of the leaf lies at the catalog entrance exactly.
  box(M.door, x, bottom + (height - .1) / 2, z - .03, .78, height - .1, .06);
  for (const s of [-1, 1]) box(M.brass, x + s * .23, bottom + (height - .1) / 2, z + .01, .018, height - .26, .016);
  box(M.brass, x + .26, .95, z + .04, .026, .22, .032);
  for (const yy of [.85, 1.05]) box(M.brass, x + .26, yy, z + .02, .026, .02, .05);
  atlas(M.labels, x - .04, 1.35, z + .006, .49, .09, '+z', [0, 80, 256, 48]);
  box(M.tile, x, .04, z - .01, 1.0, .08, .4);
  box(M.trim, x, .105, z - .075, .9, .05, .26);
  box(M.dark, x, .138, z - .02, .65, .016, .17);
  const lx = x + .61;
  box(M.dark, lx, 1.66, f.front + .07, .18, .24, .14);
  box(M.lamp, lx, 1.66, f.front + .149, .11, .15, .02);
  box(M.dark, lx, 1.795, f.front + .09, .22, .03, .18);
  box(M.dark, lx, 1.18, f.front + .049, .18, .27, .098);
  box(M.sky, lx, 1.225, f.front + .104, .12, .1, .014);
  box(M.brass, lx, 1.115, f.front + .108, .105, .018, .014);
  atlas(M.labels, lx, .93, f.front + .007, .27, .055, '+z', [0, 232, 128, 24]);
  const number = (grocery ? 0 : 2) + (B ? 1 : 0);
  box(M.door, x - .6, 1.83, f.front + .018, .32, .14, .036);
  atlas(M.labels, x - .6, 1.83, f.front + .041, .3, .115, '+z', [number % 2 * 128, Math.floor(number / 2) * 40, 128, 40]);
  // Camera bracket and housing meet the preserved canopy soffit.
  const cy = B ? 2.15 : 1.95, cx = f.right - .22, cz = f.front + .22;
  box(M.dark, cx, cy - .035, cz, .055, .07, .055);
  box(M.trim, cx, cy - .1, cz + .035, .15, .08, .17);
  cylinder(M.dark, cx, cy - .1, cz + .126, .026, .016, { axis: 'z', seg: 8, res: 8 });
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .045, .07, 1.57, .09);
    box(M.trim, 0, 1.715, .045, .81, .07, .09);
    for (const dx of [-.21, 0, .21]) box(M.brass, dx, .905, .142, .018, 1.25, .014);
    box(M.brass, .23, .94, .178, .026, .17, .045);
    box(M.tile, 0, .05, .105, .88, .1, .21);
    box(M.trim, 0, .14, .07, .76, .08, .14);
    atlas(M.labels, .12, 1.98, .009, .78, .14, '+z', [0, 128, 256, 40]);
    box(M.dark, .61, 1.7, .055, .16, .21, .11);
    box(M.lamp, .61, 1.7, .119, .105, .14, .018);
  });
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * w * .36, .53, z - .115, .04, .44, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .4, z - .1 + i * .095, w, .055, .078);
  for (const y of [.58, .69]) box(M.wood, x, y, z - .12, w, .075, .035);
}

function plant(M, x, z, s = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * s, z, .13 * s, .24 * s, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .24 * s, z, .14 * s, .035 * s, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .26 * s, z, .115 * s, .012, { seg: 8, res: 8 });
  box(M.wood, x, floor + .38 * s, z, .025, .25 * s, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .07 * s, floor + (.41 + i % 2 * .08) * s,
      z + Math.sin(a) * .06 * s, .12 * s, .13 * s, .09 * s);
  }
}

function cabinet(M, f, B, grocery) {
  const x = f.wx[0] - .045, z = f.front + .58;
  for (const s of [-1, 1]) box(M.dark, x + s * .38, .07, z, .06, .14, .3);
  box(M.wood, x, .4, z, 1, .6, .45);
  // Separate slats retain the original chest silhouette and reveal its construction.
  for (const yy of [.22, .4, .58]) box(M.post, x, yy, z + .234, .94, .025, .018);
  for (const s of [-1, 1]) box(M.wood, x + s * .46, .73, z, .08, .12, .45);
  box(M.wood, x, .695, z, 1, .07, .45);
  if (grocery) {
    for (let i = 0; i < 6; i++) {
      const xx = x - .31 + i % 3 * .3, zz = z - .09 + Math.floor(i / 3) * .18;
      leaf(i % 2 ? M.peach : M.leafLight, xx, .81, zz, .1, .085, .08);
      box(M.leaf, xx, .905, zz, .018, .025, .018);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.lilac, M.sky, M.mint][i], x - .2 + i * .015, .755 + i * .055, z, .4, .05, .29);
      box(M.paper, x - .2 + i * .015, .755 + i * .055, z + .15, .34, .024, .008);
    }
    cylinder(M.peach, x + .3, .81, z, .07, .16, { seg: 8, res: 8 });
    for (let i = 0; i < 4; i++) box([M.butter, M.lilac, M.mint, M.sky][i], x + .25 + i * .03, .97 + i % 2 * .025, z, .016, .29, .016);
  }
  const pz = z + .208;
  for (const s of [-1, 1]) box(M.brass, x + s * .14, .91, pz, .018, .42, .018);
  box(M.door, x, 1.11, pz + .014, .54, .28, .028);
  atlas(M.labels, x, 1.11, pz + .033, .5, .25, '+z', [grocery ? 0 : 128, 168, 128, 64]);
}

function utilities(M, f, B) {
  const top = B ? 4.13 : 2.63;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12), z = f.back - .075;
    cylinder(M.pipe, x, (top + .14) / 2, z, .033, top - .14, { seg: 8, res: 8 });
    for (const yy of [.4, 1.5, top - .15]) box(M.dark, x, yy, f.back - .038, .08, .035, .076);
    box(M.pipe, x, .14, z - .025, .066, .07, .13);
  }
  // Wall-mounted AC is visible from the rear and has actual touching brackets.
  const x = f.cx + f.bw * .22, y = B ? 2.7 : 1.9;
  local(x, 0, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.steel, s * .27, y - .27, .11, .04, .04, .22);
      box(M.steel, s * .27, y - .15, .022, .04, .25, .044);
    }
    roundedBox(M.trim, 0, y, .112, .8, .48, .2, .025, soft);
    cylinder(M.dark, -.17, y, .222, .165, .018, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.17, y, .236, .054, .014, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.17, y + i * .05, .249, .27, .012, .012);
    for (let i = 0; i < 4; i++) box(M.dark, .23, y - .11 + i * .075, .22, .18, .016, .018);
    box(M.trim, .43, y - .35, .04, .035, .5, .04);
  });
  for (let i = 0; i < 2; i++) {
    const xx = f.cx + f.bw * .21 + i * .34, zz = f.back - .115;
    box(i ? M.sage : M.door, xx, .23, zz, .28, .46, .19);
    box(M.dark, xx, .475, zz, .3, .035, .21);
    atlas(M.labels, xx, .29, zz - .102, .24, .05, '-z', [128, 232, 128, 24]);
  }
  if (B) {
    const x = f.right - .62, z = f.cz - .32;
    box(M.dark, x, 4.31, z, .6, .1, .57);
    cylinder(M.steel, x, 4.64, z, .25, .56, { seg: 10, res: 8 });
    for (const yy of [4.4, 4.85]) cylinder(M.pipe, x, yy, z, .261, .03, { seg: 10, res: 8 });
    cylinder(M.steel, x, 4.95, z, .275, .06, { seg: 10, res: 8 });
    box(M.pipe, x - .3, 4.45, z, .1, .04, .04);
    box(M.pipe, x - .34, 4.36, z, .04, .2, .04);
  } else {
    const x = f.cx + .65, z = f.cz - .82;
    const roofY = 2.63 + (rowHipHeight(f) - 2.63) * (1 - .82 / ((f.bd + .4) / 2));
    box(M.slate, x, roofY + .035, z, .26, .2, .25);
    box(M.steel, x, roofY + .145, z, .33, .04, .31);
  }
}

const rowHipHeight = () => 3.305;

function upstairsPlanter(M, x, z) {
  box(M.pot, x, 3.085, z + .135, .54, .13, .2);
  box(M.soil, x, 3.155, z + .135, .48, .012, .15);
  for (const s of [-1, 1]) box(M.dark, x + s * .18, 3.005, z + .08, .035, .035, .16);
  for (let i = -1; i <= 1; i++) {
    leaf(M.leaf, x + i * .15, 3.2, z + .135, .085, .07, .055);
    leaf(i ? M.butter : M.peach, x + i * .15, 3.26, z + .135, .045, .035, .035);
  }
}

export default async function make(row) {
  const B = row.h > 4, grocery = row.name.includes('식료품'), f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', grocery ? (B ? [.89, .805, .64, 1] : [.87, .785, .62, 1]) : (B ? [.865, .78, .62, 1] : [.90, .825, .68, 1]));
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1], { texture: 2 });
  add('slate', [.12214, .17789, .20156, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]);
  add('door', B ? (grocery ? [.105, .225, .24, 1] : [.12, .185, .29, 1]) : [.13843, .26225, .22697, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('tile', [1, 1, 1, 1], { texture: 4 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('steel', rgb(P.steel, .48)); add('dark', rgb(P.charcoal, .38));
  add('pipe', rgb(P.teal, .5)); add('lamp', rgb(P.butter));
  add('paper', rgb(WOODS.birch.base)); add('pot', rgb(P.clay, .67));
  add('soil', rgb(WOODS.walnut.base, .25)); add('curtain', rgb(B ? P.lilac : P.peach));
  add('leaf', rgb(P.sage, .4)); add('leafLight', rgb(P.mint, .55));
  for (const color of ['mint', 'butter', 'sky', 'peach', 'lilac', 'sage']) add(color, rgb(P[color], .85));

  const top = B ? 4.13 : 2.63;
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd);
  // Smooth, flat walls; the limited tiled skirt adds material detail at street level.
  box(M.tile, f.cx, .27, f.cz, f.bw + .012, .18, f.bd + .012, { uv: 1.6 });
  for (const x of [f.left + .045, f.right - .045]) box(M.trim, x, 1.15, f.front + .015, .09, 1.94, .035);
  if (B) terrace(M, f, row); else hipRoof(M, f, row);
  canopy(M, f, row, B, grocery);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z',
    width => grocery ? groceries(M, width, B ? i === 0 : i === 1) : stationery(M, width, B ? i === 0 : i === 1));
  for (const z of f.sideZ) pane(M, f.right + .012, 1.14, z, .78, .98, '+x');
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, f.front + .012, f.uw, .75);
    upstairsPlanter(M, f.wx[0], f.front); upstairsPlanter(M, f.wx[1], f.front);
  }
  entry(M, f, row, B, grocery); rearDoor(M, f); cabinet(M, f, B, grocery);
  bench(M, f.wx[1], f.front + .42, Math.min(1.1, f.ww * .85));
  plant(M, f.left + .19, f.front + .53, .78);
  plant(M, f.right - .17, f.front + .7, B ? .9 : .78);
  utilities(M, f, B);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
