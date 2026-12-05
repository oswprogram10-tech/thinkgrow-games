import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld344-art.mjs';

const rgba = c => [...c.map(v => v / 255), 1];

// Measured on the two originals. The overall bounds include the right-hand
// window sills and the full-depth olive canopy, rather than a surrounding base.
export function form(row, B) {
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const lw = bw * (B ? .6 : .45), ld = B ? 1.5 : .95;
  const lx = row.entrance.x, lf = row.entrance.z - .2;
  return { bw, bd, cx, cz, lw, ld, lx, lf, lz: lf - ld / 2, top: B ? 3.98 : 3.53,
    front: cz + bd / 2, back: cz - bd / 2, left: cx - bw / 2, right: cx + bw / 2,
    roofW: bw + (B ? .1 : .3), roofD: bd + .3, sideW: bd * .17 + .13,
    frontW: lw * .23 + .13, frontOffset: lw * .30 };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((n, k) => n - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), normal = cross.map(n => n / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal), uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(material, x, y, z, w, h, facing, [u, v, rw, rh], tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function mergeSurface(parts) {
  const positions = [], normals = [], uvs = [], indices = [], group = new Set(parts);
  for (const p of parts) {
    const base = positions.length / 3;
    positions.push(...p.positions); normals.push(...p.normals); uvs.push(...p.uvs);
    indices.push(...p.indices.map(i => i + base));
  }
  const all = allParts();
  for (let i = all.length - 1; i >= 0; i--) if (group.has(all[i])) all.splice(i, 1);
  all.push({ material: parts[0].material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max: [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k]))) } });
}

function barrelRoof(M, f, h) {
  const rear = f.cz - f.roofD / 2, front = f.cz + f.roofD / 2, profile = [], slopes = [];
  for (let i = 0; i <= 16; i++) {
    const t = i * Math.PI / 16;
    profile.push([f.cx + Math.cos(t) * f.roofW / 2, f.top + Math.sin(t) * (h - f.top)]);
  }
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = profile[i], [x1, y1] = profile[i + 1];
    const slope = face(M.roof, [[x1, y1, rear], [x1, y1, front], [x0, y0, front], [x0, y0, rear]]);
    slope.normals = [];
    for (const t of [(i + 1) * Math.PI / 16, (i + 1) * Math.PI / 16, i * Math.PI / 16, i * Math.PI / 16]) {
      const nx = Math.cos(t) / (f.roofW / 2), ny = Math.sin(t) / (h - f.top), len = Math.hypot(nx, ny);
      slope.normals.push(nx / len, ny / len, 0);
    }
    slopes.push(slope);
    // Cream end walls fill the original elliptical barrel; no new gable or flat cap.
    face(M.trim, [[f.cx, f.top, front], [x0, y0, front], [x1, y1, front]]);
    face(M.trim, [[f.cx, f.top, rear], [x1, y1, rear], [x0, y0, rear]]);
  }
  // A single convex roof skin avoids false dark bands between adjacent panels.
  mergeSurface(slopes);
  for (const s of [-1, 1]) box(M.roof, f.cx + s * (f.roofW / 2 - .0275), f.top - .035, f.cz, .055, .07, f.roofD);
}

function gableRoof(M, f, h) {
  const left = f.cx - f.roofW / 2, right = f.cx + f.roofW / 2;
  const rear = f.cz - f.roofD / 2, front = f.cz + f.roofD / 2, ridge = 4.83;
  face(M.roof, [[left, f.top, front], [right, f.top, front], [right, ridge, f.cz], [left, ridge, f.cz]]);
  face(M.roof, [[right, f.top, rear], [left, f.top, rear], [left, ridge, f.cz], [right, ridge, f.cz]]);
  // The original dark triangular end closures remain visible above the cream walls.
  face(M.roof, [[left, f.top, rear], [left, f.top, front], [left, ridge, f.cz]]);
  face(M.roof, [[right, f.top, front], [right, f.top, rear], [right, ridge, f.cz]]);
  for (const s of [-1, 1]) box(M.roof, f.cx, 3.93, f.cz + s * (f.roofD / 2), f.roofW, .12, .09);
  // Shallow folded ridge cap keeps the catalog's exact maximum height.
  const cap = [[f.cz - .05, h - .0866], [f.cz, h], [f.cz + .05, h - .0866]];
  for (let i = 0; i < 2; i++) face(M.roof, [[left, cap[i][1], cap[i][0]], [right, cap[i][1], cap[i][0]], [right, cap[i + 1][1], cap[i + 1][0]], [left, cap[i + 1][1], cap[i + 1][0]]].reverse());
}

function window(M, x, y, z, w, h, facing, display = 0) {
  const start = allParts().length;
  // Flat original green glazing, separately modelled original 65 mm rails and
  // 35 mm mullions. All front surfaces are offset, including the displays.
  box(M.glass, 0, 0, .083, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .113, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .113, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .0975, w + .09, .07, .19);
  if (display) {
    // Equipment is within the frame recess against the opaque original pane.
    box(M.wood, 0, -h / 2 + .17, .108, w - .25, .035, .024);
    const shelfTop = -h / 2 + .1875;
    if (display === 1) {
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * (w - .35) * .25;
        cylinder(M.wood, xx, shelfTop + h * .265, .117, .025, h * .53, { seg: 6, res: 5 });
        box(M.brass, xx, -.2, .136, .03, .12, .015);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * (w - .35) * .25;
        cylinder(i % 2 ? M.clay : M.accent, xx, shelfTop + .085, .121, .085, .025, { axis: 'z', seg: 8, res: 5 });
        box(M.trim, xx, -.32, .14, .16, .018, .012);
      }
      box(M.wood, 0, .18, .111, w - .32, .028, .022);
      for (let i = 0; i < 4; i++) cylinder(M.trim, (i - 1.5) * .12, .237, .128, .043, .02, { axis: 'z', seg: 8, res: 5 });
    }
  } else {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .01, .109, .07, h - .17, .013);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function door(M, x, wall, faceZ, facing = '+z', h = 1.72) {
  const start = allParts().length, depth = Math.abs(faceZ - wall), yy = .18 + h / 2;
  for (const s of [-1, 1]) box(M.trim, s * .4075, yy, depth / 2, .065, h, depth + .08);
  box(M.trim, 0, .18 + h - .0325, depth / 2, .88, .065, depth + .08);
  box(M.door, 0, yy - .025, depth - .03, .75, h - .115, .06);
  for (const s of [-1, 1]) {
    box(M.glass, s * .185, yy + .26, depth + .008, .245, h * .39, .016);
    box(M.brass, s * .29, yy - .01, depth + .025, .018, h - .32, .014);
  }
  box(M.brass, .25, yy - .03, depth + .055, .026, .25, .028);
  for (const y of [yy - .14, yy + .08]) box(M.brass, .25, y, depth + .029, .024, .024, .05);
  const rear = facing === '-z';
  box(M.plinth, 0, .04, rear ? .065 : depth + .055, 1.02, .08, rear ? .15 : .3);
  box(M.trim, 0, .12, rear ? .04 : depth + .005, .92, .08, rear ? .16 : .22);
  box(M.dark, 0, .165, rear ? .06 : depth + .075, .66, .01, .12);
  atlas(M.art, 0, yy - .39, depth + .008, .4, .11, '+z', [3, 183, 122, 34]);
  for (const p of allParts().slice(start)) transform(p, { rotY: facing === '-z' ? 180 : 0, move: [x, 0, wall] });
}

function plant(M, x, z, size = 1) {
  cylinder(M.clay, x, .14 * size, z, .145 * size, .28 * size, { seg: 8, res: 5 });
  cylinder(M.trim, x, .265 * size, z, .155 * size, .045 * size, { seg: 8, res: 5 });
  box(M.wood, x, .42 * size, z, .025, .31 * size, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * size, (.43 + i % 2 * .1) * size, z + Math.sin(a) * .065 * size, .2 * size, .14 * size, .12 * size, .05 * size, { seg: 1, res: 5 });
    transform(leaf, { rotY: i * 59, about: [x, .46 * size, z] });
  }
}

function bench(M, x, z, width = 1.55) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .2, z, .06, .4, .31);
    box(M.dark, x + s * width * .36, .55, z - .13, .045, .46, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .42, z - .11 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .64 + i * .105, z - .145, width, .075, .035);
}

function streetEquipment(M, f, B) {
  if (!B) {
    const x = f.left + 1.3, z = f.front + .65;
    // Two splayed boards meet at the top hinge; feet rest on the ground.
    const lean = Math.atan2(.16, .82) * 180 / Math.PI;
    for (const s of [-1, 1]) {
      const start = allParts().length;
      box(M.wood, x, .425, z, .61, .84, .045);
      box(M.accent, x, .435, z + .031, .51, .67, .016);
      atlas(M.art, x, .435, z + .044, .46, .58, '+z', [3, 3, 122, 138]);
      for (const p of allParts().slice(start)) transform(p, { rotX: s * lean, about: [x, .845, z] });
    }
    cylinder(M.dark, x, .845, z, .027, .66, { axis: 'x', seg: 8, res: 5 });
    box(M.dark, x, .25, z, .025, .025, .25);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(M.dark, x + s * .25, .0175, z + t * .16, .07, .035, .09);
  } else {
    const x = f.right - 2.97, z = f.front + .22;
    // Larger variant: a supported rental rack, four bats and two helmets.
    for (const s of [-1, 1]) {
      box(M.accent, x + s * .37, .58, z, .045, 1.16, .045);
      box(M.dark, x + s * .37, .035, z, .12, .07, .36);
    }
    box(M.accent, x, 1.145, z, .78, .045, .045);
    box(M.wood, x, .17, z + .03, .77, .07, .31);
    box(M.wood, x, .9, z, .77, .065, .08);
    for (let i = 0; i < 4; i++) {
      const xx = x - .26 + i * .17;
      cylinder(M.wood, xx, .42, z + .03, .034, .46, { seg: 6, res: 5 });
      cylinder(M.clay, xx, .77, z + .03, .018, .24, { seg: 6, res: 5 });
      cylinder(M.brass, xx, .9, z + .03, .029, .025, { seg: 6, res: 5 });
    }
    box(M.wood, x, 1.18, z, .8, .055, .32);
    for (const s of [-1, 1]) {
      roundedBox(s < 0 ? M.accent : M.clay, x + s * .19, 1.3125, z, .25, .21, .23, .065, { seg: 1, res: 5 });
      box(M.dark, x + s * .19, 1.28, z + .121, .16, .08, .018);
      box(M.accent, x + s * .19, 1.335, z + .16, .25, .025, .12);
    }
    box(M.accent, x, .99, z + .02, .64, .15, .02);
    atlas(M.art, x, .99, z + .035, .55, .12, '+z', [131, 221, 122, 32]);
  }
}

function entryAndLife(M, f, row, B) {
  box(M.plinth, f.lx, .1, f.lz, f.lw + .15, .16, f.ld + .15);
  box(M.trim, f.lx, 1.23, f.lz, f.lw, 2.1, f.ld);
  box(M.roof, f.lx, 2.345, f.lz, f.lw + .4, .13, f.ld + .4);
  // Preserve the lobby's thin cream parapet and its distinct flat roof.
  for (const s of [-1, 1]) {
    box(M.wall, f.lx + s * (f.lw / 2 + .2), 2.42, f.lz, .1, .28, f.ld + .4);
    box(M.wall, f.lx, 2.42, f.lz + s * (f.ld / 2 + .2), f.lw + .4, .28, .1);
  }
  // Full-width, solid 13 cm olive slab, preserving its original 70 cm depth.
  box(M.canopy, f.lx, 2.115, row.d / 2 - .35, f.lw + .25, .13, .7);
  box(M.canopyEdge, f.lx, 2.063, row.d / 2 - .025, f.lw + .25, .026, .05);
  for (const s of [-1, 1]) {
    const x = f.lx + s * (f.lw / 2 - .11);
    box(M.accent, x, 1.945, f.lf + .025, .045, .21, .05);
    box(M.accent, x, 2.028, f.lf + .25, .045, .044, .5);
    const brace = box(M.accent, x, 1.95, f.lf + .22, .035, .035, .38);
    transform(brace, { rotX: -22, about: [x, 1.95, f.lf + .22] });
  }
  for (const s of [-1, 1]) window(M, f.lx + s * f.frontOffset, 1.165, f.lf + .0025, f.frontW, 1.23, '+z', s < 0 ? 1 : 2);
  door(M, row.entrance.x, f.lf, row.entrance.z);
  // The standing sign is still above the canopy, supported by the parapet.
  const signW = B ? 3.25 : 2.9, signZ = row.entrance.z + .045;
  for (const s of [-1, 1]) box(M.dark, f.lx + s * signW * .36, 2.61, signZ - .04, .045, .48, .09);
  box(M.accent, f.lx, 2.725, signZ, signW, .69, .09);
  atlas(M.sign, f.lx, 2.725, signZ + .05, signW - .08, .61, '+z', [0, B ? 64 : 0, 512, 64], 512, 128);
  for (const s of [-1, 1]) {
    const x = f.lx + s * .61;
    box(M.dark, x, 1.76, f.lf + .045, .13, .22, .09);
    box(M.light, x, 1.76, f.lf + .099, .085, .15, .02);
    box(M.dark, x, 1.885, f.lf + .075, .17, .03, .16);
  }
  atlas(M.art, f.lx - .62, 1.44, f.lf + .009, .25, .08, '+z', [B ? 131 : 3, 143, 122, 37]);
  const px = B ? f.right - 1.48 : f.left + 1.24;
  box(M.trim, px, 1.72, f.front + .025, .98, 1.24, .05);
  atlas(M.art, px, 1.72, f.front + .055, .89, 1.13, '+z', [B ? 131 : 3, 3, 122, 138]);
  const bx = f.right - 1.3, bz = f.front + .46;
  bench(M, bx, bz, B ? 1.72 : 1.5);
  plant(M, f.lx - f.lw / 2 - .26, row.d / 2 - .29, B ? .9 : 1);
  plant(M, f.lx + f.lw / 2 + .3, row.d / 2 - .31, .85);
  for (let i = 0; i < 2; i++) {
    const x = f.right - .32 - i * .34, z = f.front + .89;
    box(i ? M.accent : M.canopy, x, .24, z, .27, .48, .27);
    box(M.dark, x, .49, z, .29, .035, .29);
    box(M.trim, x, .31, z + .143, .14, .055, .012);
  }
  atlas(M.art, f.lx, 1.98, f.lf + .009, 1.04, .15, '+z', [B ? 131 : 3, 221, 122, 32]);
  streetEquipment(M, f, B);
}

function utilities(M, f, row, B) {
  // Rear utility door, step, light, fan unit, and gutter outlets fit under the
  // original roof overhang; none of these grow the catalog footprint.
  const x = f.cx + f.bw * .23;
  door(M, x, f.back, f.back - .075, '-z', 1.83);
  box(M.dark, x - .62, 1.7, f.back - .04, .14, .21, .08);
  box(M.light, x - .62, 1.7, f.back - .089, .09, .14, .018);
  const ax = f.cx - f.bw * .25, ay = 1.6, az = f.back - .0675;
  for (const s of [-1, 1]) box(M.dark, ax + s * .3, ay - .3, f.back - .055, .055, .055, .11);
  roundedBox(M.trim, ax, ay, az, .88, .52, .125, .023, { seg: 1, res: 5 });
  cylinder(M.dark, ax + .18, ay, f.back - .135, .18, .01, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.steel, ax + .18, ay, f.back - .142, .066, .008, { axis: 'z', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, ax - .22, ay - .14 + i * .07, f.back - .136, .19, .02, .012);
  box(M.trim, ax - .4, ay - .46, f.back - .032, .045, .47, .064);
  for (const s of [-1, 1]) {
    const xx = f.cx + s * (f.bw / 2 - .12), top = f.top - .07;
    cylinder(M.pipe, xx, (top + .13) / 2, f.back - .065, .032, top - .13, { seg: 8, res: 5 });
    for (const yy of [.45, 1.65, 2.85]) box(M.dark, xx, yy, f.back - .035, .085, .035, .07);
    cylinder(M.pipe, xx, .13, f.back - .095, .032, .08, { axis: 'z', seg: 8, res: 5 });
    if (B) {
      cylinder(M.pipe, xx, top, f.back - .1075, .032, .085, { axis: 'z', seg: 8, res: 5 });
    } else {
      const edge = f.cx + s * (f.roofW / 2 - .035), run = Math.abs(edge - xx);
      cylinder(M.roof, edge, f.top - .025, f.cz, .03, f.roofD, { axis: 'z', seg: 8, res: 20 });
      cylinder(M.pipe, (xx + edge) / 2, top, f.back - .065, .025, run, { axis: 'x', seg: 8, res: 5 });
      cylinder(M.pipe, edge, (top + f.top - .025) / 2, f.back - .065, .025, f.top - .025 - top, { seg: 8, res: 5 });
    }
  }
  if (B) {
    // Original low, wide roof unit, deliberately kept below the gable ridge.
    const vx = f.cx - f.bw * .32, vz = f.cz - f.bd * .22;
    box(M.trim, vx, 4.25, vz, .9, .5, .585);
    box(M.trim, vx, 4.49, vz, .94, .02, .615);
    for (let i = 0; i < 4; i++) box(M.roof, vx, 4.1 + i * .1067, vz + .297, .72, .04, .03);
  } else {
    const vx = f.cx - 3.25, vz = f.cz - 2.5;
    box(M.roof, vx, 4.39, vz, .82, .22, .5);
    box(M.steel, vx, 4.505, vz, .86, .03, .54);
    for (let i = 0; i < 4; i++) box(M.dark, vx - .28 + i * .185, 4.525, vz, .07, .01, .34);
  }
  for (let i = 0; i < 2; i++) {
    const xx = f.left + 1.5 + i * .31;
    box(M.roof, xx, 2.85, f.back - .023, .18, .34, .046);
    for (let j = 0; j < 3; j++) box(M.trim, xx, 2.75 + j * .09, f.back - .052, .13, .023, .012);
  }
}

export default async function make(row) {
  const B = row.short ? row.short.includes('-10-b-') : row.name.includes('B'), f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', B ? [.065, .135, .23, 1] : [.13843, .26225, .22697, 1]);
  add('accent', B ? [.085, .155, .26, 1] : [.12, .28, .215, 1]);
  add('canopy', [.28315, .36625, .18116, 1]);
  add('canopyEdge', [.245, .325, .145, 1]);
  add('plinth', [.64, .57, .43, 1]);
  add('wood', rgba(WOODS.oak.base));
  add('brass', [.61721, .40198, .16513, 1]);
  add('dark', rgba(P.charcoal)); add('steel', [.36, .39, .4, 1]);
  add('pipe', rgba(P.sand)); add('clay', rgba(P.clay));
  add('leaf', [.18, .37, .16, 1]); add('leafLight', [.35, .52, .22, 1]);
  add('curtain', rgba(B ? P.sky : P.cream)); add('light', rgba(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('art', [1, 1, 1, 1], { texture: 1 });
  const textures = await bundleTextures();
  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  // Slim painted damp course introduces the variant accent without recolouring
  // the original large, flat cream walls.
  for (const s of [-1, 1]) {
    box(M.accent, f.cx, .315, f.cz + s * (f.bd / 2 + .012), f.bw, .15, .024);
    box(M.accent, f.cx + s * (f.bw / 2 + .012), .315, f.cz, .024, .15, f.bd);
  }
  if (B) gableRoof(M, f, row.h); else barrelRoof(M, f, row.h);
  for (const z of [f.cz - f.bd * .3, f.cz, f.cz + f.bd * .3]) window(M, f.right + .0025, 2.39, z, f.sideW, .78, '+x');
  entryAndLife(M, f, row, B);
  utilities(M, f, row, B);
  return { materials, textures, bake: { strength: .15 } };
}
