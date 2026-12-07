import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld387-art.mjs';

const soft = { seg: 1, res: 12 };
const rgb = color => [...color.map(v => v / 255), 1];
const normal = v => { const length = Math.hypot(...v); return v.map(x => x / length); };

// Measured original plans. A has three contiguous, shallow x-ridge gable
// sections; B has one z-axis elliptical barrel and a larger offset lobby.
export function form(row) {
  const B = row.short.includes('-b-'), drive = row.short.includes('-07-');
  const bw = row.w - (B ? .345 : .27), bd = row.d - (B ? 1.85 : 1.62);
  const cx = B ? -.0225 : -.06, cz = -row.d / 2 + (B ? .15 : .195) + bd / 2;
  const front = cz + bd / 2, px = row.entrance.x, pw = bw * (B ? .60 : .45), pd = B ? 1.5 : .95;
  const pz = front + .30, pf = pz + pd / 2;
  return { B, drive, index: (drive ? 2 : 0) + (B ? 1 : 0), bw, bd, cx, cz, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: B ? 3.98 : 3.53,
    rw: bw + (B ? .30 : .10), rd: bd + .30,
    px, pw, pd, pz, pf, pl: px - pw / 2, pr: px + pw / 2 };
}

function face(material, vertices, vertexNormals) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = normal([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertexNormals ? vertexNormals.flat() : vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, rotY, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
}

function leaf(mat, x, y, z, rx, ry = rx, rz = rx) {
  const vertices = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y + ry, z], [x, y - ry, z]];
  allParts().push({ material: mat, positions: vertices.flat(), normals: [-1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1, 0, 1, 0, 0, -1, 0],
    uvs: [0, .5, .25, .5, .5, .5, .75, .5, .5, 1, .5, 0], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5],
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function roof(M, f, row) {
  const l = f.cx - f.rw / 2, r = f.cx + f.rw / 2, zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  if (f.B) {
    const rx = f.rw / 2, rise = row.h - f.eave;
    const arc = Array.from({ length: 17 }, (_, i) => [f.cx + rx * Math.cos(i * Math.PI / 16), f.eave + rise * Math.sin(i * Math.PI / 16)]);
    for (let i = 0; i < 16; i++) {
      const [x, y] = arc[i], [xx, yy] = arc[i + 1];
      face(M.slate, [[x, y, zf], [x, y, zb], [xx, yy, zb], [xx, yy, zf]]);
    }
    for (const s of [-1, 1]) {
      const cap = [[f.cx, f.eave, f.cz + s * f.rd / 2], ...arc.map(([x, y]) => [x, y, f.cz + s * f.rd / 2])];
      face(M.trim, s > 0 ? cap : cap.reverse());
    }
    for (const x of [l + .025, r - .025]) box(M.slate, x, f.eave - .035, f.cz, .05, .07, f.rd);
    // The original's roof unit is buried inside the barrel and never shows: none here (main review).
  } else {
    const peak = 4.23;
    const cuts = [l, f.cx - f.bw / 6, f.cx + f.bw / 6, r];
    // Keep all three original roof sections as separate adjoining parts.
    // Shared boundaries replace the originals' overlapping coplanar edges.
    for (let i = 0; i < 3; i++) {
      const a = cuts[i], b = cuts[i + 1];
      face(M.slate, [[a, f.eave, zf], [b, f.eave, zf], [b, peak, f.cz], [a, peak, f.cz]]);
      face(M.slate, [[b, f.eave, zb], [a, f.eave, zb], [a, peak, f.cz], [b, peak, f.cz]]);
    }
    face(M.slate, [[l, f.eave - .10, zb], [l, f.eave - .10, zf], [l, f.eave, zf], [l, peak, f.cz], [l, f.eave, zb]]);
    face(M.slate, [[r, f.eave - .10, zf], [r, f.eave - .10, zb], [r, f.eave, zb], [r, peak, f.cz], [r, f.eave, zf]]);
    for (const z of [zb, zf]) box(M.slate, f.cx, 3.48, z, f.rw, .12, .09);
    const radius = .05, centerY = row.h - radius * Math.sqrt(3) / 2;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3;
      face(M.slate, [[l, centerY + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
        [r, centerY + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
        [r, centerY + radius * Math.sin(b), f.cz + radius * Math.cos(b)],
        [l, centerY + radius * Math.sin(b), f.cz + radius * Math.cos(b)]]);
    }
  }
}

function shell(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (f.eave + .18) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  roof(M, f, row);
  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.slate, f.px, 2.345, f.pz, f.pw + .40, .13, f.pd + .40);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .20), 2.42, f.pz, .10, .28, f.pd + .40);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .20), f.pw + .40, .28, .10);
  }
  // Original solid, full-depth olive canopy and its exact front extent.
  box(M.canopy, f.px, 2.115, f.pf + .292, f.pw + .25, .13, .70);
  box(M.canopy, f.px, 2.035, f.pf + .635, f.pw + .25, .03, .03);
  const count = Math.floor((f.pw + .25) / .30);
  for (let i = 0; i < count; i++) box(M.trim, f.px + (i - (count - 1) / 2) * .30, 2.10, f.pf + .646, .045, .065, .008);
  for (const s of [-1, 1]) {
    const x = f.px + s * f.pw * .37;
    box(M.dark, x, 2.017, f.pf + .19, .26, .055, .12);
    box(M.light, x, 1.982, f.pf + .19, .21, .014, .085);
  }
  roundedBox(M.accent, f.px, 2.695, f.pf + .29, 1.80, .75, .09, .018, soft);
  label(M.sign, [f.index % 2 * 256, Math.floor(f.index / 2) * 128, 256, 128], f.px, 2.695, f.pf + .341, 1.75, .70, '+z', 512, 256);
  for (const s of [-1, 1]) box(M.dark, f.px + s * .57, 2.39, f.pf + .29, .035, .42, .035);
  // Retain the original raised camera emblem on the standing sign.
  const ix = f.px - .50, iz = f.pf + .35;
  box(M.trim, ix, 2.73, iz, .36, .24, .025);
  box(M.trim, ix - .085, 2.87, iz, .11, .055, .025);
  cylinder(M.accent, ix + .025, 2.73, iz + .022, .088, .020, { axis: 'z', seg: 12, res: 12 });
  cylinder(M.glass, ix + .025, 2.73, iz + .036, .055, .012, { axis: 'z', seg: 12, res: 12 });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .045, .14, .22, .09);
    box(M.light, 0, 0, .097, .09, .145, .014);
    box(M.dark, 0, .12, .06, .19, .03, .12);
  });
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.pf - .20) > 1e-5) throw Error('Unexpected bundle entrance');
  const depth = z - f.pf;
  for (const s of [-1, 1]) {
    box(M.door, x + s * .405, .94, f.pf + depth / 2, .07, 1.52, depth);
    box(M.trim, x + s * .405, .94, z - .025, .07, 1.52, .08);
  }
  box(M.trim, x, 1.665, z - .065, .88, .07, .16);
  box(M.door, x, .88, z - .03, .72, 1.40, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .011, .018, 1.20, .022);
  box(M.brass, x + .25, .91, z + .05, .028, .23, .026);
  for (const y of [.81, 1.01]) box(M.brass, x + .25, y, z + .027, .028, .025, .054);
  box(M.stone, x, .04, z + .015, .98, .08, .30);
  box(M.trim, x, .115, z - .005, .88, .07, .23);
  box(M.trim, x, .165, z - .018, .84, .03, .14);
  box(M.dark, x, .184, z - .018, .65, .008, .12);
  label(M.labels, [0, 224, 128, 32], x - .035, 1.34, z + .026, .44, .10);
  lamp(M, x + .55, 1.73, f.pf);
  box(M.accent, x - .58, 1.85, f.pf + .025, .40, .15, .05);
  label(M.labels, [f.index % 2 * 128, Math.floor(f.index / 2) * 32, 128, 32], x - .58, 1.85, f.pf + .056, .37, .12);
  label(M.labels, [0, 128, 256, 32], f.px, 1.93, f.pf + .008, 1.47, .12);
}

function window(M, x, y, z, w, h, angle, show) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
    }
    if (show) show(w - .13, h - .13);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), 0, .113, .07, h - .17, .010);
      box(M.pot, w * .24, -h / 2 + .15, .115, .13, .13, .014);
      leaf(M.leafLight, w * .24, -h / 2 + .27, .12, .10, .11, .014);
    }
    box(M.trim, 0, 0, .126, .035, h - .13, .024);
    box(M.trim, 0, -.045, .126, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .10, w + .09, .07, .19);
  });
}

function display(M, f, width, side) {
  box(M.wood, 0, -.33, .115, width, .045, .024, { uv: .5 });
  if (side === 0) {
    box(M.dark, -.17 * width, -.04, .12, .04, .26, .025);
    box(M.dark, -.17 * width, .09, .13, width * .39, .23, .022);
    box(M.screen, -.17 * width, .09, .146, width * .32, .17, .008);
    box(M.cream, .25 * width, -.24, .126, width * .19, .13, .026);
    for (let i = 0; i < 3; i++) box(M.accent, .25 * width, -.22 + i * .037, .144, width * .14, .008, .009);
    box(M.brass, -.17 * width, -.265, .13, width * .34, .025, .032);
  } else {
    box(M.wood, 0, .15, .115, width, .03, .022);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      box([M.cream, M.peach, M.sky][i], x, .29, .124, width * .18, .22, .022);
      box(M.accent, x, .31, .14, width * .13, .035, .008);
    }
    if (f.drive) {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * width * .26;
        box(M.cream, x, -.19, .126, width * .16, .20, .022);
        for (const dx of [-1, 1]) box(M.red, x + dx * width * .044, -.20, .141, width * .028, .17, .01);
        leaf(M.butter, x, -.07, .14, width * .09, .05, .018);
      }
    } else {
      box(M.pot, .21 * width, -.25, .127, .16, .13, .025);
      leaf(M.leafLight, .21 * width, -.12, .15, .14, .13, .022);
      box(M.accent, -.23 * width, -.20, .13, width * .18, .20, .024);
      leaf(M.butter, -.23 * width, -.16, .148, .05, .05, .012);
    }
  }
}

function frontage(M, f, row) {
  for (const s of [-1, 1]) {
    window(M, f.px + s * f.pw * .30, 1.165, f.pf, f.pw * .23 + .13, 1.23, 0,
      width => display(M, f, width, s < 0 ? 0 : 1));
  }
  for (const t of [-.30, 0, .30]) window(M, f.right, 2.39, f.cz + f.bd * t, f.bd * .17 + .13, .78, 90);
  entrance(M, f, row);
  const px = f.cx - f.bw * .34, pz = f.front + .09;
  for (const yy of [1.45, 2.55]) box(M.dark, px, yy, f.front + .06, .85, .045, .12);
  roundedBox(M.accent, px, 2.0, pz + .045, 1.20, 1.60, .08, .018, soft);
  label(M.posters, [f.index % 2 * 128, Math.floor(f.index / 2) * 128, 128, 128], px, 2.0, pz + .091, 1.10, 1.48);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 - .08), 1.81, f.front + .008, .16, 3.26, .016);
  local(f.right, 1.20, f.cz + f.bd * .12, 90, () => {
    box(M.accent, 0, 0, .028, .82, .54, .056);
    label(M.labels, [f.drive ? 128 : 0, 64, 128, 64], 0, 0, .062, .75, .47);
    box(M.trim, 0, .30, .04, .89, .045, .08);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .16 * scale, .30 * scale, { seg: 8, res: 12 });
  cylinder(M.trim, x, .29 * scale, z, .17 * scale, .045 * scale, { seg: 8, res: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .07 * scale, zz = z + Math.sin(a) * .07 * scale;
    box(M.leaf, xx, .44 * scale, zz, .024, .30 * scale, .024);
    leaf(i % 2 ? M.leaf : M.leafLight, xx, (.53 + i % 2 * .11) * scale, zz, .14 * scale, .16 * scale, .11 * scale);
  }
}

function bench(M, x, z, angle = 0) {
  local(x, 0, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .43, .20, 0, .055, .40, .32);
      box(M.dark, s * .43, .56, -.14, .035, .47, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .425, -.11 + i * .11, 1.18, .05, .09, { uv: .5 });
    for (let i = 0; i < 2; i++) box(M.wood, 0, .61 + i * .11, -.14, 1.18, .08, .035, { uv: .5 });
  });
}

function street(M, f) {
  // Place street furniture in the unused front margin, within the exact box.
  const bx = f.B ? f.pr + 1.30 : f.pr + .92, bz = f.front + .36;
  bench(M, bx, bz);
  plant(M, f.B ? f.pr + .38 : f.pl - .38, f.front + .40, f.B ? 1.1 : .95);
  plant(M, f.right - .34, f.front + .36, .78);
  if (f.B) {
    const x = f.pr + .48, z = f.front + .78;
    box(M.dark, x, .07, z, .37, .14, .28);
    box(M.accent, x, .62, z, .28, 1.02, .18);
    box(M.trim, x, 1.02, z + .105, .22, .22, .03);
    label(M.labels, [f.drive ? 128 : 0, 64, 128, 64], x, 1.02, z + .126, .20, .18);
    box(M.dark, x, .68, z + .106, .16, .07, .024);
    box(M.brass, x, .56, z + .112, .13, .035, .024);
  } else {
    const x = f.pl - .71, z = f.front + .72;
    for (const s of [-1, 1]) {
      const part = box(M.wood, x, .48, z + s * .14, .58, .94, .045, { uv: .5 });
      transform(part, { rotX: -s * 12, about: [x, .48, z + s * .14] });
      box(M.dark, x, .008, z + s * (.14 + .47 * Math.sin(Math.PI / 15)), .59, .016, .055);
    }
    const start = allParts().length;
    box(M.accent, x, .54, z + .171, .50, .66, .014);
    label(M.labels, [f.drive ? 128 : 0, 64, 128, 64], x, .54, z + .184, .46, .59);
    for (const part of allParts().slice(start)) transform(part, { rotX: -12, about: [x, .48, z + .14] });
    box(M.brass, x, .55, z, .025, .025, .23);
  }
}

function rearDoor(M, x, z) {
  local(x, 0, z, 180, () => {
    box(M.door, 0, .98, .026, .75, 1.64, .052);
    for (const s of [-1, 1]) box(M.trim, s * .41, .99, .04, .07, 1.74, .08);
    box(M.trim, 0, 1.825, .04, .89, .07, .08);
    box(M.glass, 0, 1.45, .059, .43, .30, .014);
    box(M.brass, .25, .96, .082, .028, .23, .028);
    box(M.stone, 0, .035, .005, .98, .07, .28);
    box(M.trim, 0, .11, 0, .87, .08, .20);
    box(M.dark, 0, .155, .015, .67, .01, .15);
    for (let i = 0; i < 3; i++) box(M.steel, 0, .34 + i * .06, .062, .42, .018, .012);
    label(M.labels, [0, 192, 256, 32], 0, 2.04, .012, .79, .12);
  });
}

function utilities(M, f) {
  const x = f.cx - f.bw * .24, z = f.back;
  rearDoor(M, x, z + .005);
  lamp(M, x + .63, 1.77, z, 180);
  const ax = f.cx + f.bw * .12, ay = 2.27;
  for (const s of [-1, 1]) box(M.dark, ax + s * .31, ay - .28, z - .06, .035, .05, .12);
  roundedBox(M.trim, ax, ay, z - .06, .88, .51, .12, .018, soft);
  cylinder(M.dark, ax - .19, ay, z - .126, .165, .012, { axis: 'z', seg: 12, res: 12 });
  cylinder(M.steel, ax - .19, ay, z - .140, .06, .012, { axis: 'z', seg: 8, res: 12 });
  for (let i = -2; i <= 2; i++) box(M.steel, ax - .19, ay + i * .055, z - .139, .28, .012, .008);
  for (let i = 0; i < 5; i++) box(M.pipe, ax + .23, ay - .14 + i * .07, z - .127, .20, .018, .014);
  box(M.trim, ax + .50, ay - .33, z - .027, .045, .66, .054);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .15);
    const top = f.eave - .15;
    cylinder(M.pipe, px, (top + .1) / 2, z - .062, .033, top - .1, { seg: 8, res: 12 });
    for (let y = .5; y < top; y += 1.15) box(M.dark, px, y, z - .033, .085, .035, .066);
    box(M.pipe, px, .12, z - .08, .066, .07, .12);
    if (f.B) {
      const gx = f.cx + s * (f.rw / 2 - .025);
      box(M.pipe, (gx + px) / 2, top, z - .062, Math.abs(gx - px) + .05, .05, .05);
      box(M.pipe, gx, f.eave - .10, z - .062, .05, .10, .05);
    } else {
      const gz = f.cz - f.rd / 2 - .005;
      box(M.pipe, px, top, (gz + z - .062) / 2, .06, .06, Math.abs(gz - z + .062) + .06);
      box(M.pipe, px, f.eave - .11, gz, .055, .10, .055);
    }
  }
  // Roof drainage follows the original roof axis and overhang.
  if (f.B) for (const s of [-1, 1]) box(M.pipe, f.cx + s * (f.rw / 2 - .025), f.eave - .05, f.cz, .05, .09, f.rd - .02);
  else for (const s of [-1, 1]) box(M.pipe, f.cx, f.eave - .07, f.cz + s * (f.rd / 2 + .005), f.rw, .06, .055);
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .41;
    roundedBox(i ? M.canopy : M.accent, bx, .255, z - .06, .32, .51, .12, .018, soft);
    box(M.dark, bx, .525, z - .06, .35, .03, .15);
    label(M.labels, [i * 128, 160, 128, 32], bx, .32, z - .127, .28, .09, '-z');
  }
  box(M.trim, f.left + .52, 1.13, z - .035, .43, .57, .07);
  box(M.accent, f.left + .52, 1.19, z - .078, .28, .17, .016);
  for (let i = 0; i < 3; i++) box(M.pipe, f.left + .52, .97 + i * .055, z - .077, .26, .013, .014);
  // Low wall vent; the projecting lobby roof stays clear and slate.
  const vx = f.cx + f.bw * .31, vy = f.eave - .55;
  box(M.trim, vx, vy, z - .035, .68, .31, .07);
  for (let i = 0; i < 4; i++) box(M.slate, vx, vy - .09 + i * .06, z - .077, .54, .023, .014);
}

export default async function make(row) {
  const f = form(row), textures = await bundleTextures(), materials = [];
  const mat = (name, color, texture) => { materials.push({ name, ...(color ? { color } : {}), ...(texture !== undefined ? { texture } : {}) }); return materials.length - 1; };
  const accent = [rgb([37, 93, 75]), rgb([41, 79, 112]), rgb([120, 80, 60]), rgb([115, 59, 85])][f.index];
  const M = {
    wall: mat('Clear pale cream masonry', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]),
    trim: mat('Cream limestone frames', [.947, .871, .708, 1]),
    slate: mat('Original smooth dark slate', [.12214, .17789, .20156, 1]),
    canopy: mat('Original solid olive canopy', [.28315, .36625, .18116, 1]),
    glass: mat('Original clean opaque green glass', [.34670, .62396, .55834, 1]),
    door: mat('Saturated entrance paint', f.B && f.drive ? [.24, .075, .12, 1] : f.B ? [.07, .22, .24, 1] : [.105, .255, .19, 1]),
    accent: mat('Variant sign and equipment paint', accent),
    stone: mat('Warm stone plinth and steps', [.70, .64, .49, 1]),
    dark: mat('Dark powder coated steel', rgb(P.charcoal)),
    steel: mat('Galvanized small fittings', rgb(P.steel)),
    brass: mat('Warm brass door furniture', rgb(P.brass)),
    pipe: mat('Rainwater goods', [.30, .36, .35, 1]),
    wood: mat('Oak bench and counter wood', null, 3),
    sign: mat('Shared Korean cinema sign atlas', null, 0),
    labels: mat('Shared neighbourhood labels', null, 1),
    posters: mat('Shared cinema programme posters', null, 2),
    light: mat('Warm lamp diffusers', rgb(P.butter)),
    curtain: mat('Cream curtain edges', rgb(P.cream)),
    pot: mat('Terracotta planters', rgb(P.clay)),
    leaf: mat('Evergreen leaves', [.19, .39, .22, 1]),
    leafLight: mat('Fresh leaves', [.36, .54, .25, 1]),
    cream: mat('Display paper and popcorn', rgb(P.ivory)),
    peach: mat('Peach display', rgb(P.peach)), sky: mat('Blue display', rgb(P.sky)),
    red: mat('Popcorn stripes', [.66, .20, .17, 1]),
    butter: mat('Golden display accents', rgb(P.butter)),
    screen: mat('Monitor behind glazing', [.18, .47, .49, 1]),
  };
  shell(M, f, row);
  frontage(M, f, row);
  street(M, f);
  utilities(M, f);
  return { materials, textures, bake: { strength: .15 } };
}
