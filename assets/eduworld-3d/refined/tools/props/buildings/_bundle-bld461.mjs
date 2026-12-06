import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld461-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 20 };

// Plans measured from the source GLB components, including their off-centre wings.
// The third source has nine full floors and a complete, set-back tenth floor.
function form(row, kind) {
  const measured = [
    { cx: 0, cz: -.26, bw: 5.8, bd: 4.6, floors: 6, top: 10.06 },
    { cx: -.925, cz: -.635, bw: 4.9, bd: 4.4, floors: 7, top: 11.71,
      wing: { cx: 2.225, cz: .165, bw: 2.3, bd: 4.3, floors: 2, top: 3.46 } },
    { cx: 0, cz: -.81, bw: 4.8, bd: 4.6, floors: 9, top: 15.01,
      wing: { cx: 0, cz: 1.69, bw: 3.3, bd: 1.8, floors: 2, top: 3.46 },
      upper: { cx: 0, cz: -.81, bw: 2.9, bd: 3.2, floors: 1, top: 16.66, bottom: 15.01 } },
  ][kind];
  function edges(f) {
    return { ...f, bottom: f.bottom ?? .16, left: f.cx - f.bw / 2, right: f.cx + f.bw / 2,
      front: f.cz + f.bd / 2, back: f.cz - f.bd / 2 };
  }
  const f = edges(measured);
  if (f.wing) f.wing = edges(f.wing);
  if (f.upper) f.upper = edges(f.upper);
  const e = row.entrance;
  if (!e || e.nx !== 0 || e.nz !== 1 || Math.abs(e.z - (f.wing ?? f).front - .64) > 1e-6)
    throw Error('Unexpected residence entrance plan');
  return f;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

// The source's 65 mm border and 75 mm depth, with a flat ring and soft outside
// normals. Sharing the outside corners keeps every upper-floor frame inexpensive.
function frame(material, w, h) {
  const outer = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const inner = outer.map(([x, y]) => [x - Math.sign(x) * .065, y - Math.sign(y) * .065]);
  const positions = [...outer.map(p => [...p, .0625]), ...inner.map(p => [...p, .0625]),
    ...outer.map(p => [...p, -.0125])].flat();
  const normal = ([x, y], z) => {
    const n = [Math.sign(x) * (z ? .16 : 1), Math.sign(y) * (z ? .16 : 1), z ? 1 : 0];
    const l = Math.hypot(...n); return n.map(v => v / l);
  };
  const normals = [...outer.flatMap(p => normal(p, 1)), ...inner.flatMap(() => [0, 0, 1]),
    ...outer.flatMap(p => normal(p, 0))];
  const indices = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    indices.push(i, j, j + 4, i, j + 4, i + 4, i + 8, j + 8, j, i + 8, j, i);
  }
  allParts().push({ material, positions, normals, indices, uvs: positions.flatMap((v, i) => i % 3 === 2 ? [] : [v]),
    box: { min: [-w / 2, -h / 2, -.0125], max: [w / 2, h / 2, .0625] } });
}

function sill(material, w, y) {
  // Eight shared corners, with soft edge normals, retain the original 70 x 190 mm
  // sill. Only its exposed top, front and ends need triangles against the wall.
  const positions = [], normals = [], uvs = [];
  for (const z of [-.01, .18]) for (const yy of [-.035, .035]) for (const x of [-w / 2, w / 2]) {
    positions.push(x, y + yy, z);
    const n = [Math.sign(x) * .32, yy > 0 ? .7 : -.15, z > 0 ? 1 : 0], l = Math.hypot(...n);
    normals.push(...n.map(v => v / l)); uvs.push(x, z);
  }
  const indices = [4, 5, 7, 4, 7, 6, 2, 6, 7, 2, 7, 3,
    0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5];
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [-w / 2, y - .035, -.01], max: [w / 2, y + .035, .18] } });
}

function window(M, x, y, z, w, h, angle, scene = 0) {
  local(x, y, z, angle, () => {
    frame(M.trim, w, h);
    const iw = w - .13, ih = h - .13;
    // The original is opaque flat jade glass. No reflection noise or transparency.
    decal(M.glass, 0, 0, .09, iw, ih, '+z');
    for (const s of [-1, 1]) decal(M.curtain, s * (iw / 2 - .043), .02, .096, .066, ih - .04, '+z');
    if (scene % 4 === 0) {
      decal(M.wood, 0, -ih / 2 + .12, .099, iw * .7, .035, '+z');
      decal(M.accent, -iw * .19, -ih / 2 + .22, .101, iw * .19, .17, '+z');
      decal(M.leaf, iw * .21, -ih / 2 + .24, .101, iw * .14, .16, '+z');
      decal(M.pot, iw * .21, -ih / 2 + .15, .104, iw * .14, .08, '+z');
    } else if (scene % 4 === 1) {
      decal(M.curtainShade, 0, -ih * .28, .1, iw * .7, ih * .2, '+z');
      decal(M.butter, -iw * .18, -ih * .22, .103, iw * .25, ih * .09, '+z');
    }
    decal(M.trim, 0, 0, .116, .035, ih, '+z');
    decal(M.trim, 0, -.0475, .119, iw, .035, '+z');
    sill(M.trim, w + .09, -h / 2 - .005);
  });
}

function roof(M, f, blueInset = false) {
  box(M.roof, f.cx, f.top + .065, f.cz, f.bw + .3, .13, f.bd + .3);
  // The low wing's blue roof panel is present in both sources that have a wing.
  if (blueInset) box(M.canopy, f.cx, f.top + .13, f.cz, f.bw + .25, .16, f.bd + .25);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .15), f.top + .14, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, f.top + .14, f.cz + s * (f.bd / 2 + .15), f.bw + .2, .28, .1);
  }
}

function shell(M, f, isWing = false) {
  box(M.stone, f.cx, f.bottom - .08, f.cz, f.bw + .08, .16, f.bd + .08);
  box(isWing ? M.trim : M.wall, f.cx, (f.bottom + f.top) / 2, f.cz, f.bw, f.top - f.bottom, f.bd);
  for (let floor = 1; floor < f.floors; floor++)
    box(M.trim, f.cx, f.bottom + floor * 1.65 + .0025, f.cz, f.bw + .09, .075, f.bd + .09);
  roof(M, f, isWing);
}

function towerWindows(M, f, kind, upper = false) {
  const n = upper ? 2 : 4;
  for (let floor = 0; floor < f.floors; floor++) {
    const y = f.bottom + .88 + floor * 1.65;
    for (let i = 0; i < n; i++) {
      const x = f.cx + ((i + 1) / (n + 1) - .5) * f.bw;
      window(M, x, y, f.back, .79, .9, 180, floor + i + 2);
      // The source's projecting entrance hides these ground/first-floor windows.
      if (!(kind === 2 && !upper && floor < 2) && !(kind === 0 && !floor && (i === 1 || i === 2)))
        window(M, x, y, f.front, .79, .9, 0, floor + i);
    }
    const sides = upper ? 2 : 3;
    for (let i = 0; i < sides; i++) {
      const z = f.cz + ((i + 1) / (sides + 1) - .5) * f.bd;
      window(M, f.left, y, z, .73, .9, -90, floor + i + 2);
      if (!(kind === 1 && floor < 2)) window(M, f.right, y, z, .73, .9, 90, floor + i + 1);
    }
  }
}

function balconies(M, f) {
  const width = f.bw - .1, cx = f.cx, z = f.front + .3;
  for (let floor = 0; floor < f.floors; floor++) {
    const base = .16 + floor * 1.65;
    box(M.stone, cx, base + .055, z, width, .11, .58);
    // Retain the source's 80 mm full-height end posts and 45 mm side panels.
    for (const s of [-1, 1]) {
      box(M.trim, cx + s * width / 2, base + .825, f.front + .5, .08, 1.65, .08);
      box(M.trim, cx + s * width / 2, base + .355, z, .045, .55, .58);
    }
    if (floor) box(M.trim, cx, base + .6075, f.front + .59, width, .055, .055);
    else for (const s of [-1, 1]) box(M.trim, cx + s * (width / 4 + .3), base + .6075,
      f.front + .59, width / 2 - .6, .055, .055);
    for (let j = 0; j <= 10; j++) {
      const x = cx + (j / 10 - .5) * width;
      if (!floor && Math.abs(x - cx) < .62) continue;
      box(M.rail, x, base + .33, f.front + .59, .035, .5, .035);
    }
  }
}

function entrance(M, row, f, kind) {
  const entry = f.wing ?? f, x = row.entrance.x, wall = entry.front, front = row.d / 2;
  const lift = kind === 0 ? .11 : 0;
  // The entrance marker is the open porch's approach. Keep the leaf at its
  // measured wall position; the source porch has no side or front walls.
  for (const s of [-1, 1]) box(M.trim, x + s * .45, .87 + lift, wall + .06, .08, 1.42, .08);
  box(M.trim, x, 1.54 + lift, wall + .06, .82, .08, .08);
  box(M.door, x, .81 + lift, wall + .125, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81 + lift, wall + .164, .018, 1.1, .012);
  for (const y of [.75, .91]) box(M.brass, x + .2378, y + lift, wall + .185, .03, .025, .05);
  box(M.brass, x + .2378, .83 + lift, wall + .214, .026, .185, .025);
  if (kind === 0) {
    box(M.stone, x, .08, wall + .655, 1.18, .16, .13);
    box(M.trim, x, .295, wall + .16, .98, .05, .3);
    box(M.dark, x, .325, wall + .21, .7, .01, .17);
  } else {
    box(M.stone, x, .04, wall + .28, 1.34, .08, .5);
    box(M.stone, x, .08, front - .17, 1.18, .16, .34);
    box(M.trim, x, .135, wall + .16, .98, .05, .3);
    box(M.dark, x, .165, wall + .21, .7, .01, .17);
  }
  for (const s of [-1, 1]) {
    const floor = kind === 0 ? .27 : 0;
    box(M.trim, x + s * .53, (floor + 1.64) / 2, wall + .59, .065, 1.64 - floor, .065);
    box(M.brass, x + s * .53, floor + .1, wall + .59, .075, .2, .075);
  }
  box(M.canopy, x, 1.69, front - .36, 1.42, .1, .72);
  box(M.trim, x, 1.632, front - .025, 1.42, .016, .035);
  // On the balcony block, attach the sign to the existing first-floor rail so
  // neither the projecting slab nor its balusters obscures the Korean lettering.
  const sy = kind === 0 ? 2.15 : 2.43, sw = kind === 0 ? 2.1 : 2.2;
  const sz = wall + (kind === 0 ? .635 : .05), sd = kind === 0 ? .08 : .1;
  roundedBox(M.door, x, sy, sz, sw + .08, .45, sd, .02, soft);
  label(M.sign, [0, kind * 64, 512, 64], x, sy, sz + sd / 2 + .006, sw, .39, '+z', 512, 256);
  const px = x - (kind === 1 ? .94 : .9);
  box(M.door, px, 1.72, wall + .03, .36, .19, .06);
  label(M.labels, [kind * 85, 0, 85, 40], px, 1.72, wall + .066, .33, .155);
  const mail = () => {
    box(M.brass, 0, 1.39, .05, .27, .24, .1);
    box(M.dark, 0, 1.45, .107, .19, .025, .014);
    label(M.labels, [0, 40, 256, 24], 0, 1.34, .117, .23, .04);
  };
  if (kind === 0) local(px, 0, wall, 0, mail);
  else local(entry.right, 0, entry.front - .33, 90, mail);
  const lx = x + (kind === 1 ? .93 : .9);
  box(M.metal, lx, 1.72, wall + .045, .13, .21, .09);
  box(M.lamp, lx, 1.72, wall + .1, .09, .13, .02);
  box(M.metal, lx, 1.84, wall + .08, .17, .035, .16);
  for (const dx of [-.23, .23]) box(M.lamp, x + dx, 1.628, wall + .36, .18, .015, .2);
  if (f.wing) {
    const wing = f.wing;
    for (let i = 0; i < (kind === 1 ? 2 : 3); i++) {
      if (kind === 2 && i === 1) continue;
      const wx = wing.cx + ((i + .5) / (kind === 1 ? 2 : 3) - .5) * wing.bw * (kind === 1 ? 1.4 : 1.05);
      window(M, wx, .955, wing.front, .81, 1.15, 0, i);
    }
  }
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 8, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (const yy of [-.45, .45]) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, rr = Math.sqrt(1 - yy * yy);
    const n = [Math.cos(a) * rr, yy, Math.sin(a) * rr];
    positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
    const normal = [n[0] / rx, n[1] / ry, n[2] / rz], l = Math.hypot(...normal);
    normals.push(...normal.map(v => v / l)); uvs.push(i / seg, (yy + 1) / 2);
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    const a = 1 + i, b = 1 + (i + 1) % seg, c = a + seg, d = b + seg;
    indices.push(0, a, b, a, c, d, a, d, b, c, top, d);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function planter(M, x, z, scale) {
  const profile = [[.12, 0], [.15, .23], [.165, .23], [.165, .275], [.135, .275]];
  const positions = [], normals = [], uvs = [], indices = [], seg = 8;
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= seg; i++) {
    const [r, y] = profile[j], a = i / seg * Math.PI * 2;
    positions.push(x + Math.cos(a) * r * scale, y * scale, z + Math.sin(a) * r * scale);
    normals.push(...(j === 4 ? [0, 1, 0] : [Math.cos(a), .05, Math.sin(a)])); uvs.push(i / seg, y);
    if (j < profile.length - 1 && i < seg) {
      const k = j * (seg + 1) + i;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
  }
  allParts().push({ material: M.pot, positions, normals, uvs, indices,
    box: { min: [x - .165 * scale, 0, z - .165 * scale], max: [x + .165 * scale, .275 * scale, z + .165 * scale] } });
  const soil = { material: M.soil, positions: [x, .276 * scale, z], normals: [0, 1, 0], uvs: [.5, .5], indices: [],
    box: { min: [x - .133 * scale, .276 * scale, z - .133 * scale], max: [x + .133 * scale, .278 * scale, z + .133 * scale] } };
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2;
    soil.positions.push(x + Math.cos(a) * .133 * scale, .276 * scale, z + Math.sin(a) * .133 * scale);
    soil.normals.push(0, 1, 0); soil.uvs.push(.5 + Math.cos(a) / 2, .5 + Math.sin(a) / 2);
    soil.indices.push(0, 1 + (i + 1) % seg, 1 + i);
  }
  allParts().push(soil);
}

function plant(M, x, z, scale = 1) {
  planter(M, x, z, scale);
  box(M.wood, x, .42 * scale, z, .027, .29 * scale, .027);
  for (let i = 0; i < 3; i++) {
    const y = (.42 + i * .09) * scale, xx = x + (i % 2 ? -.06 : .05) * scale;
    foliage(i % 2 ? M.leafLight : M.leaf, xx, y, z, .14 * scale, .15 * scale, .12 * scale);
  }
}

function bench(M, x, z, w = 1.05) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .34, .2, z, .055, .4, .28);
    box(M.metal, x + s * w * .34, .51, z - .11, .035, .3, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .105 + i * .105, w, .05, .085);
  for (const y of [.54, .65]) box(M.wood, x, y, z - .11, w, .08, .035);
}

function airConditioner(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .23, -.23, .085, .035, .04, .17);
      box(M.metal, s * .23, -.14, .025, .035, .21, .05);
    }
    roundedBox(M.trim, 0, 0, .08, .72, .42, .14, .018, soft);
    cylinder(M.dark, -.14, 0, .16, .145, .012, { axis: 'z', seg: 12, res: 20 });
    cylinder(M.steel, -.14, 0, .17, .045, .01, { axis: 'z', seg: 8, res: 20 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.14, i * .045, .18, .23, .012, .01);
    for (let i = 0; i < 4; i++) box(M.pipe, .2, -.11 + i * .07, .16, .14, .016, .015);
    box(M.pipe, .39, -.09, .035, .035, .32, .07);
  });
}

function services(M, f, kind) {
  const px = f.left + .12, top = f.top - .08;
  cylinder(M.pipe, px, (top + .12) / 2, f.back - .07, .03, top - .12, { seg: 8, res: 20 });
  box(M.pipe, px, top, f.back - .04, .06, .06, .08);
  box(M.pipe, px, .12, f.back - .105, .06, .06, .13);
  for (let y = .5; y < top; y += 2.1) box(M.metal, px, y, f.back - .035, .09, .035, .07);
  // Mounted in the blank spandrels, not on a roof or over a window.
  airConditioner(M, f.cx + f.bw * .29, 1.765, f.back, 180);
  airConditioner(M, f.cx - f.bw * .12, 5.065, f.back, 180);
  for (let i = 0; i < 2; i++) {
    const x = f.right - .25 - i * .36, z = f.back - .095;
    box(i ? M.rail : M.accent, x, .22, z, .28, .44, .18);
    box(M.metal, x, .456, z, .3, .032, .2);
    label(M.labels, [i * 128, 64, 128, 24], x, .31, z - .102, .24, .055, '-z');
  }
  const entry = f.wing ?? f, z = entry.front + .3;
  if (kind === 0) {
    local(0, .27, 0, 0, () => {
      bench(M, f.cx + 1.92, z, .95);
      plant(M, f.cx - 2.3, z, .83);
    });
  } else if (kind === 1) {
    bench(M, f.cx - .62, f.front + .29, 1.16);
    plant(M, f.cx - 1.5, f.front + .27, .95);
    plant(M, entry.right - .16, entry.front + .34, .7);
  } else {
    bench(M, entry.cx + 1.13, entry.front + .3, .72);
    plant(M, entry.cx - 1.25, entry.front + .33, .83);
  }
  const nx = kind === 0 ? f.left + .65 : kind === 1 ? f.cx + .4 : entry.cx - .95;
  const nz = kind === 2 ? entry.front : f.front, ny = kind === 2 ? 3 : 2.01;
  box(M.brass, nx, ny, nz + .028, .46, .26, .056);
  label(M.labels, [kind * 85, 88, 85, 76], nx, ny, nz + .062, .42, .23);
}

function residenceLife(M, f, kind) {
  if (kind === 0) {
    // Laundry belongs on an existing balcony, well below its ceiling.
    const base = .16 + 2 * 1.65, z = f.front + .37;
    for (const x of [.8, 2.08]) box(M.metal, x, base + .64, z, .022, 1.06, .022);
    box(M.metal, 1.44, base + 1.17, z, 1.3, .022, .022);
    for (let i = 0; i < 2; i++) {
      const x = 1.11 + i * .59;
      box(i ? M.curtainShade : M.curtain, x, base + .895, z + .005, .35, .45, .012);
      for (const s of [-1, 1]) box(M.brass, x + s * .12, base + 1.14, z + .012, .023, .075, .027);
    }
    for (const [floor, x] of [[1, -1.95], [3, 1.9], [4, -1.9]]) {
      const bottom = .27 + floor * 1.65, zz = f.front + .36;
      box(M.pot, x, bottom + .07, zz, .58, .14, .21);
      decal(M.soil, x, bottom + .143, zz, .51, .16, 'up');
      for (const s of [-1, 1]) {
        foliage(M.leafLight, x + s * .15, bottom + .25, zz, .13, .14, .105);
        foliage(M.butter, x + s * .15, bottom + .36, zz, .05, .045, .045);
      }
    }
  } else if (kind === 1) {
    // The full solid common-living wing gets a pair of clean, framed side windows.
    for (const z of [-.8, 1.05]) window(M, f.wing.right, 2.65, z, .85, .9, 90, 0);
  } else {
    const e = f.wing;
    for (const s of [-1, 1]) for (const dx of [.59, .66])
      box(M.wood, s * dx, .92, e.front + .023, .03, 1.32, .046);
    // Two small inverted-U cycle stands sit alongside the projecting entrance.
    for (const x of [1.97, 2.32]) {
      for (const z of [1.96, 2.42]) {
        box(M.metal, x, .0125, z, .1, .025, .1);
        cylinder(M.steel, x, .29, z, .017, .53, { seg: 6, caps: false, res: 20 });
      }
      cylinder(M.steel, x, .555, 2.19, .017, .46, { axis: 'z', seg: 6, caps: false, res: 20 });
    }
  }
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...bounds.map(b => b.min[k])), max = Math.max(...bounds.map(b => b.max[k]));
    if (Math.abs(min - lo[k]) > 1e-6 || Math.abs(max - hi[k]) > 1e-6)
      throw Error(`Residence bounds ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`Residence point budget exceeded: ${points}`);
}

export async function makeResidence(row, kind) {
  const f = form(row, kind), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .7, 1], [.9473, .8714, .7084, 1]][kind]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('rail', [.14413, .28744, .34191, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', [[.075, .235, .18, 1], [.065, .095, .23, 1], [.065, .18, .24, 1]][kind]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('steel', rgba(P.steel, .48));
  add('pipe', rgba(P.teal, .48)); add('dark', rgba(P.charcoal, .25));
  add('curtain', rgba([P.cream, P.lilac, P.sky][kind], .94));
  add('curtainShade', rgba([P.peach, P.lilac, P.mint][kind], .6));
  add('accent', rgba([P.clay, P.lilac, P.teal][kind], .68));
  add('pot', rgba([P.clay, P.sky, P.peach][kind], .72));
  add('leaf', rgba(P.sage, .35)); add('leafLight', rgba(P.mint, .53));
  add('soil', rgba(WOODS.walnut.base, .22)); add('lamp', rgba(P.butter)); add('butter', rgba(P.butter, .86));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f);
  towerWindows(M, f, kind);
  if (f.wing) shell(M, f.wing, true);
  if (f.upper) { shell(M, f.upper); towerWindows(M, f.upper, kind, true); }
  if (kind === 0) balconies(M, f);
  entrance(M, row, f, kind);
  services(M, f, kind);
  residenceLife(M, f, kind);
  exactBounds(row);
  // The initial comparison showed the default .55 bake making the nested window
  // details, slate/parapets and cream facades darker than the unbaked originals.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
