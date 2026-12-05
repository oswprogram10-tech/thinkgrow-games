import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, MAIN, LABELS } from './_bundle-bld255-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 12 };

// All principal proportions were measured from the C18 originals. In particular the
// shop canopy is 75% of the body width, a full 1.10 m deep, on 10 cm timber posts.
export function form(row, B) {
  const bw = row.w - .5, front = row.d / 2 - 1.1, back = -row.d / 2 + .25;
  return { bw, bd: front - back, front, back, z: (front + back) / 2,
    top: B ? 5.38 : 3.98, canopyW: bw * .75, shopW: bw * .65,
    roomX: -bw * .18, roomZ: -.625, roomW: bw * .55, roomD: (front - back) * .7 };
}

function face(material, vertices) {
  const [a, b, c] = vertices, u = b.map((q, k) => q - a[k]), v = c.map((q, k) => q - a[k]);
  const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n0), n = n0.map(q => q / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(m, f, height) {
  const x = f.roomX, z = f.roomZ, hw = (f.roomW + .4) / 2, hd = (f.roomD + .4) / 2, y = 6.7;
  const fl = [x - hw, y, z + hd], fr = [x + hw, y, z + hd];
  const bl = [x - hw, y, z - hd], br = [x + hw, y, z - hd];
  const rl = [x - hw / 2, height, z], rr = [x + hw / 2, height, z];
  face(m.roof, [fl, fr, rr, rl]); face(m.roof, [br, bl, rl, rr]);
  face(m.roof, [bl, fl, rl]); face(m.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(m.roof, x, y, z + s * hd, hw * 2, .12, .1);
    box(m.roof, x + s * hw, y, z, .1, .12, hd * 2);
  }
  box(m.roof, x, height - .018, z, hw, .036, .065);
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8, half = false) {
  const rings = half ? 6 : 4, positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= rings; i++) {
    const angle = half ? i / rings * Math.PI / 2 : -Math.PI / 2 + i / rings * Math.PI;
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, p = [Math.cos(angle) * Math.cos(a), Math.sin(angle), Math.cos(angle) * Math.sin(a)];
      positions.push(x + rx * p[0], y + ry * p[1], z + rz * p[2]);
      const n = [p[0] / rx, p[1] / ry, p[2] / rz], length = Math.hypot(...n);
      normals.push(...n.map(v => v / length)); uvs.push(j / seg, i / rings);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const k = i * (seg + 1) + j;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, half ? y : y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function shell(m, f) {
  const half = f.bw / 2, t = .22, open = f.shopW / 2, rearX = -f.bw * .28, rearW = .88;
  const wallShade = { res: 1.6 };
  box(m.plinth, 0, .09, f.z, f.bw + .15, .18, f.bd + .15, { uv: 2 });
  for (const s of [-1, 1]) box(m.wall, s * (half - t / 2), (.18 + f.top) / 2, f.z, t, f.top - .18, f.bd, wallShade);
  for (const [a, b] of [[-half + t, rearX - rearW / 2], [rearX + rearW / 2, half - t]]) {
    box(m.wall, (a + b) / 2, (.18 + f.top) / 2, f.back + t / 2, b - a, f.top - .18, t, wallShade);
  }
  box(m.wall, rearX, (2.15 + f.top) / 2, f.back + t / 2, rearW, f.top - 2.15, t, wallShade);
  for (const s of [-1, 1]) {
    box(m.wall, s * (half + open) / 2, (.18 + f.top) / 2, f.front - t / 2, half - open, f.top - .18, t, wallShade);
  }
  box(m.wall, 0, (3.28 + f.top) / 2, f.front - t / 2, f.shopW, f.top - 3.28, t, wallShade);
  box(m.interior, 0, .19, f.z, f.bw - .44, .035, f.bd - .44);
  // A low skirt and slender corner quoins finish the original cream wall mass.
  for (const s of [-1, 1]) {
    box(m.trim, s * (half + .012), .30, f.z, .024, .16, f.bd);
    box(m.trim, s * (half - .045), (f.top + .18) / 2, f.front + .012, .09, f.top - .18, .035);
    box(m.trim, s * (half - .045), (f.top + .18) / 2, f.back - .012, .09, f.top - .18, .035);
  }
}

function mainRoof(m, f, row, B) {
  box(m.roof, 0, f.top + .065, f.z, row.w - .1, .13, row.d - .95, { res: 1.6 });
  // Four independent 10 cm parapet walls; their slate centre stays exposed.
  for (const s of [-1, 1]) {
    box(m.parapet, s * (row.w / 2 - .05), f.top + .14, f.z, .1, .28, row.d - .95);
    box(m.parapet, 0, f.top + .14, f.z + s * (row.d - .95) / 2, row.w - .1, .28, .1);
  }
  if (B) {
    box(m.stone, f.roomX, 5.52, f.roomZ, f.roomW + .15, .16, f.roomD + .15);
    box(m.upper, f.roomX, 6.15, f.roomZ, f.roomW, 1.1, f.roomD);
    hipRoof(m, f, row.h);
    for (const s of [-1, 1]) box(m.trim, f.roomX + s * (f.roomW / 2 - .04), 6.15, f.roomZ + f.roomD / 2 + .012, .08, 1.1, .035);
    for (const xx of [f.roomX - f.roomW * .25, f.roomX + f.roomW * .25]) window(m, xx, 6.14, f.roomZ + f.roomD / 2, 1.12, .59);
    const xx = f.roomX + f.roomW / 2;
    box(m.door, xx + .025, 6.06, f.roomZ, .05, .89, .60);
    for (const s of [-1, 1]) box(m.trim, xx + .04, 6.06, f.roomZ + s * .33, .08, .96, .06);
    box(m.trim, xx + .04, 6.54, f.roomZ, .08, .06, .72);
    box(m.stone, xx + .12, 5.555, f.roomZ, .32, .09, .75);
    box(m.brass, xx + .063, 6.01, f.roomZ + .19, .025, .13, .035);
    atlas(m.labels, LABELS.roof, xx + .069, 6.36, f.roomZ, .31, .14, '+x');
  } else {
    // The broad jade dome keeps the original 1.30 m radius and 0.75 m rise.
    ellipsoid(m.glass, 0, 4.1, -.425, 1.3, row.h - 4.1, 1.3, 24, true);
    cylinder(m.domeRim, 0, 4.12, -.425, 1.305, .035, { seg: 24, res: 10 });
    // Four slim curved glazing bars follow the dome, stopping below its crown
    // so the original catalog height remains the exact highest point.
    for (let meridian = 0; meridian < 4; meridian++) {
      const a = meridian * Math.PI / 2, rise = row.h - 4.1;
      const at = (theta, side) => {
        const phi = a + side * .008 / 1.3, r = Math.cos(theta) * 1.3;
        return [(r + .008) * Math.cos(phi), 4.1 + rise * Math.sin(theta) + .008 * Math.sin(theta), -.425 + (r + .008) * Math.sin(phi)];
      };
      for (let i = 0; i < 8; i++) {
        const lo = i / 8 * 1.36, hi = (i + 1) / 8 * 1.36;
        face(m.domeRim, [at(lo, -1), at(hi, -1), at(hi, 1), at(lo, 1)]);
      }
    }
  }
}

function window(m, x, y, z, w, h, facing = '+z') {
  const start = allParts().length;
  box(m.glass, 0, 0, .029, w - .14, h - .14, .026);
  for (const s of [-1, 1]) {
    box(m.trim, s * (w / 2 - .035), 0, .045, .07, h, .09);
    box(m.trim, 0, s * (h / 2 - .035), .045, w - .14, .07, .09);
    box(m.interior, s * (w / 2 - .12), 0, .048, .065, h - .17, .009);
  }
  box(m.metal, 0, 0, .065, .035, h - .14, .035);
  box(m.trim, 0, -h / 2 - .025, .06, w + .08, .05, .18);
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function bag(m, x, y, z, color, scale = 1) {
  box(color, x, y + .12 * scale, z, .24 * scale, .24 * scale, .055);
  for (const s of [-1, 1]) box(m.brass, x + s * .057 * scale, y + .26 * scale, z, .018, .065 * scale, .028);
  box(m.brass, x, y + .292 * scale, z, .13 * scale, .018, .028);
}

function storefront(m, f, row, department, B) {
  const front = f.front, width = f.shopW, paneY = (.18 + 3.28) / 2;
  // Flat, opaque jade glass preserves the original glazing colour and silhouette.
  box(m.glass, 0, paneY, front + .07, width, 3.1, .045);
  for (let i = -2; i <= 2; i++) box(m.trim, i * f.bw * .15, paneY, front + .13, .07, 3.1, .07);
  for (const y of [.215, 3.245]) box(m.trim, 0, y, front + .13, width + .06, .07, .07);
  // Displays occupy a shallow recess behind the original projecting mullions.
  for (const s of [-1, 1]) {
    const x = s * width * .32, displayW = width * .24;
    box(m.wood, x, .51, front + .113, displayW, .065, .07);
    if (department) {
      bag(m, x - .32, .56, front + .116, m.blush, 1.2);
      bag(m, x + .32, .56, front + .116, m.sage, .95);
      box(m.wood, x, 1.63, front + .107, displayW, .04, .04);
      for (const dx of [-.40, 0, .40]) {
        box(m.brass, x + dx, 1.73, front + .12, .015, .16, .018);
        box(s > 0 ? m.sky : m.clay, x + dx, 1.32, front + .113, .28, .50, .047);
        for (const side of [-1, 1]) box(s > 0 ? m.sky : m.clay, x + dx + side * .1775, 1.50, front + .113, .075, .14, .047);
        box(m.interior, x + dx, 1.56, front + .145, .08, .05, .012);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const xx = x + (i - 1.5) * .30;
        box([m.clay, m.sky, m.blush, m.sage][(i + (B ? 2 : 0)) % 4], xx, .72 + i % 2 * .06, front + .116, .22, .34 + i % 2 * .12, .055);
        box(m.interior, xx, .76 + i % 2 * .06, front + .148, .15, .045, .009);
      }
      box(m.wood, x, 1.47, front + .112, displayW, .055, .065);
      bag(m, x - .34, 1.50, front + .115, B ? m.sky : m.blush);
      bag(m, x + .27, 1.50, front + .115, B ? m.blush : m.clay, .85);
    }
    box(m.interior, x - s * displayW * .43, 1.40, front + .104, .055, 1.55, .025);
  }

  const canopyZ = front + .55, edge = front + 1.1;
  box(m.canopy, 0, 2.365, canopyZ, f.canopyW, .13, 1.1);
  for (const s of [-1, 1]) {
    const px = s * (f.canopyW / 2 - .10);
    box(m.post, px, 1.15, edge - .1, .1, 2.3, .1);
    box(m.brass, px, .055, edge - .1, .105, .11, .105);
  }
  // Restrained narrow stripes sit on the original solid green canopy's fascia.
  for (let i = 0; i < 18; i++) {
    const x = -f.canopyW / 2 + (i + .5) * f.canopyW / 18;
    box(m.trim, x, 2.357, edge - .004, .048, .084, .008);
  }
  for (const s of [-1, 1]) box(m.lamp, s * f.canopyW * .26, 2.289, front + .31, .46, .022, .10);

  const key = department ? 'department' : B ? 'mallB' : 'mallA', sw = department ? 2.25 : 2.48;
  roundedBox(m.accent, 0, 2.975, front + .125, sw, .75, .09, .025, soft);
  atlas(m.mainSign, MAIN[key], 0, 2.975, front + .176, sw - .07, .69, '+z', 512, 384);
  for (const s of [-1, 1]) box(m.accent, s * sw * .30, 2.975, front + .06, .07, .11, .12);
  atlas(m.labels, LABELS.open, -.03, 2.055, front + .166, .90, .135);
  const address = department ? 'addressDepartment' : B ? 'addressB' : 'addressA';
  const nx = f.bw / 2 - .49;
  box(m.accent, nx, 2.76, front + .025, .44, .24, .05);
  atlas(m.labels, LABELS[address], nx, 2.76, front + .056, .40, .19);
  box(m.accent, -nx, 1.72, front + .025, .55, .43, .05);
  atlas(m.labels, LABELS[key], -nx, 1.72, front + .056, .51, .39);
}

function entry(m, f, row) {
  const x = row.entrance?.x ?? 0;
  // These catalog interaction points are 20 cm beyond the bounding footprint.
  // The real door faces them at the exact front edge; its threshold stays in-bounds.
  const z = Math.min(row.entrance?.z ?? row.d / 2, row.d / 2), back = f.front + .17, doorZ = z - .125;
  const dz = doorZ - back, yc = (.18 + 2.2) / 2;
  for (const s of [-1, 1]) {
    box(m.accent, x + s * .49, yc, back + dz / 2, .075, 2.02, dz);
    box(m.trim, x + s * .49, yc, doorZ - .022, .075, 2.02, .10);
  }
  box(m.trim, x, 2.165, (back + doorZ) / 2, 1.055, .07, dz + .10);
  for (const s of [-1, 1]) {
    box(m.door, x + s * .227, 1.155, doorZ - .025, .43, 1.95, .065);
    box(m.glass, x + s * .227, 1.64, doorZ + .016, .29, .67, .016);
    box(m.brass, x + s * .085, 1.02, doorZ + .027, .024, .30, .026);
    for (const y of [.89, 1.15]) box(m.brass, x + s * .085, y, doorZ + .015, .024, .022, .05);
  }
  box(m.stone, x, .09, (f.front + z - .025) / 2, 1.12, .18, z - f.front - .175);
  box(m.trim, x, .055, z - .05, 1.18, .11, .10);
  box(m.dark, x, .176, z - .27, .78, .012, .19);
  atlas(m.labels, LABELS.welcome, x, 2.17, doorZ + .034, .79, .085);
  box(m.accent, x + .67, 1.90, f.front + .12, .16, .23, .24);
  box(m.lamp, x + .67, 1.90, f.front + .251, .11, .15, .022);
  box(m.dark, x + .67, 2.035, f.front + .15, .21, .04, .28);
}

function rearDoor(m, f) {
  const x = -f.bw * .28, z = f.back;
  box(m.door, x, 1.145, z - .022, .74, 1.93, .07);
  for (const s of [-1, 1]) box(m.trim, x + s * .41, 1.145, z - .035, .08, 2.02, .105);
  box(m.trim, x, 2.155, z - .035, .90, .075, .105);
  box(m.stone, x, .07, z - .11, 1, .14, .21);
  box(m.trim, x, .16, z - .085, .84, .04, .15);
  box(m.brass, x - .25, 1.02, z - .077, .03, .19, .035);
  for (let i = 0; i < 4; i++) box(m.metal, x, .43 + i * .07, z - .061, .44, .024, .013);
  box(m.accent, x, 2.36, z - .025, .91, .21, .05);
  atlas(m.labels, LABELS.service, x, 2.36, z - .057, .84, .16, '-z');
  box(m.dark, x + .64, 1.98, z - .065, .17, .23, .13);
  box(m.lamp, x + .64, 1.98, z - .14, .11, .15, .02);
}

function plant(m, x, z, scale = 1) {
  cylinder(m.pot, x, .15 * scale, z, .18 * scale, .3 * scale, { seg: 8, res: 10 });
  cylinder(m.brass, x, .30 * scale, z, .19 * scale, .035 * scale, { seg: 8, res: 10 });
  cylinder(m.dark, x, .324 * scale, z, .15 * scale, .015, { seg: 8, res: 10 });
  box(m.wood, x, .44 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? m.leafLight : m.leaf, x + Math.cos(a) * .10 * scale, (.48 + i % 2 * .13) * scale,
      z + Math.sin(a) * .08 * scale, .15 * scale, .17 * scale, .12 * scale, 6);
  }
}

function bench(m, x, z, width = 1.15) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * width * .36, .20, z, .055, .40, .31);
    box(m.metal, x + s * width * .36, .56, z - .12, .045, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, .425, z - .11 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(m.wood, x, .63 + i * .11, z - .13, width, .08, .04);
}

function street(m, f, department, B) {
  const key = department ? 'department' : B ? 'mallB' : 'mallA', z = f.front + .63;
  bench(m, f.canopyW * .29, z, B ? 1.25 : 1.08);
  plant(m, -f.canopyW / 2 + .28, z + .03, 1.03);
  plant(m, f.bw / 2 - .37, f.front + .41, B ? 1.15 : .95);
  const ax = -f.canopyW * .25, az = z + .03, angle = 10;
  const ay = .4 * Math.cos(angle * Math.PI / 180) + .02 * Math.sin(angle * Math.PI / 180);
  for (const s of [-1, 1]) {
    const p = box(m.wood, ax, ay, az + s * .06, .59, .8, .04);
    transform(p, { rotX: -s * angle, about: [ax, ay, az + s * .06] });
  }
  box(m.brass, ax, .12, az, .49, .025, .28);
  const label = atlas(m.labels, LABELS[key], ax, ay + .07, az + .087, .51, .40);
  transform(label, { rotX: -angle, about: [ax, ay, az + .06] });
  const bx = f.bw / 2 - .40;
  for (let i = 0; i < 2; i++) {
    const xx = bx - i * .36, bz = f.back - .105;
    roundedBox(i ? m.accent : m.sage, xx, .25, bz, .29, .50, .19, .025, soft);
    box(m.dark, xx, .515, bz, .31, .04, .21);
    atlas(m.labels, LABELS[i ? 'paper' : 'recycle'], xx, .28, bz - .103, .23, .11, '-z');
  }
  if (B) trolley(m, -f.bw / 2 + .44, f.front + .48);
}

function trolley(m, x, z) {
  // A compact wire shopping trolley is parked beside the facade pier.
  for (const s of [-1, 1]) {
    box(m.steel, x + s * .22, .66, z, .025, .025, .46);
    box(m.steel, x, .66, z + s * .22, .46, .025, .025);
    box(m.metal, x + s * .17, .18, z, .025, .035, .44);
    for (const t of [-1, 1]) {
      box(m.steel, x + s * .22, .48, z + t * .22, .025, .36, .025);
      box(m.steel, x + s * .17, .235, z + t * .17, .025, .14, .025);
      cylinder(m.dark, x + s * .20, .06, z + t * .17, .06, .045, { axis: 'x', seg: 6, res: 10 });
    }
    box(m.steel, x + s * .22, .73, z + .24, .025, .17, .025);
  }
  for (const xx of [-.18, 0, .18]) box(m.steel, x + xx, .31, z, .025, .025, .45);
  for (const zz of [-.22, .22]) box(m.steel, x, .48, z + zz, .46, .018, .018);
  box(m.accent, x, .815, z + .24, .49, .038, .045);
  bag(m, x, .3225, z - .05, m.blush, .9);
}

function utilities(m, f, B) {
  for (const x of [-f.bw / 2 + .13, f.bw / 2 - .13]) {
    cylinder(m.pipe, x, (f.top + .09) / 2, f.back - .055, .035, f.top - .09, { seg: 8, res: 10 });
    for (const y of [.40, 1.75, f.top - .25]) box(m.metal, x, y, f.back - .018, .10, .035, .075);
    box(m.pipe, x, .075, f.back - .07, .065, .09, .16);
    box(m.pipe, x, f.top - .04, f.back + .02, .065, .07, .16);
  }
  const acx = f.bw / 2 - 1.28, acy = B ? 2.55 : 2.05, z = f.back - .10;
  for (const s of [-1, 1]) box(m.metal, acx + s * .32, acy - .29, f.back - .06, .07, .045, .23);
  roundedBox(m.steel, acx, acy, z, .85, .53, .20, .025, soft);
  cylinder(m.dark, acx - .17, acy, z - .11, .17, .018, { axis: 'z', seg: 12, res: 10 });
  for (const angle of [0, 60, 120]) {
    const p = box(m.steel, acx - .17, acy, z - .122, .025, .27, .008);
    transform(p, { rotZ: angle, about: [acx - .17, acy, z - .122] });
  }
  cylinder(m.steel, acx - .17, acy, z - .125, .067, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(m.metal, acx + .25, acy - .16 + i * .08, z - .109, .18, .021, .015);
  box(m.pipe, acx + .36, acy - .37, f.back - .018, .035, .40, .035);
  const vx = f.bw * .32, vz = f.z - f.bd * .31, floor = f.top + .13;
  box(m.metal, vx, floor + .045, vz, 1.1, .09, .76);
  box(m.steel, vx, floor + .22, vz, .95, .26, .62);
  box(m.metal, vx, floor + .365, vz, 1.05, .03, .72);
  for (let i = 0; i < 5; i++) box(m.dark, vx - .34 + i * .17, floor + .22, vz + .319, .065, .15, .016);
  if (B) {
    const x = f.bw * .29, z = .75;
    box(m.metal, x, floor + .0175, z, .72, .035, .72);
    cylinder(m.steel, x, floor + .36, z, .34, .65, { seg: 12, res: 10 });
    for (const y of [floor + .07, floor + .64]) cylinder(m.metal, x, y, z, .35, .04, { seg: 12, res: 10 });
    cylinder(m.steel, x, floor + .71, z, .36, .06, { seg: 12, res: 10 });
    box(m.pipe, x + .39, floor + .22, z, .1, .045, .045);
    box(m.pipe, x + .43, floor + .12, z, .045, .24, .045);
  }
}

export default async function make(row) {
  const B = row.h > 6, department = row.name.includes('백화점'), f = form(row, B);
  const materials = [], m = {}, add = (key, color, extra = {}) => m[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', rgba(department ? [241, 222, 181] : B ? [238, 226, 195] : [244, 231, 202]));
  add('upper', [.863, .776, .604, 1]); add('trim', [.947, .871, .708, 1]);
  add('parapet', [.863, .776, .604, 1]); add('stone', [.578, .521, .413, 1]);
  add('roof', [.122, .178, .202, 1]); add('glass', [.347, .624, .558, 1]);
  add('domeRim', [.29, .50, .45, 1]);
  add('canopy', B ? [.26, .38, .22, 1] : [.283, .366, .181, 1]);
  add('post', [.617, .402, .165, 1]);
  add('door', B ? [.09, .18, .28, 1] : [.138, .262, .227, 1]);
  add('accent', department ? [.10, .27, .20, 1] : B ? [.10, .18, .32, 1] : [.09, .30, .29, 1]);
  add('brass', rgba(P.brass, .8)); add('metal', rgba(P.charcoal, .6));
  add('steel', rgba(P.steel, .6)); add('pipe', rgba(P.teal, .6));
  add('dark', rgba(P.charcoal, .38)); add('interior', rgba(P.cream));
  add('pot', rgba(P.clay, .78)); add('leaf', rgba(P.sage, .50)); add('leafLight', rgba(P.mint, .65));
  for (const color of ['blush', 'sky', 'clay', 'sage']) add(color, rgba(P[color]));
  add('lamp', rgba(P.butter)); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('plinth', [1, 1, 1, 1], { texture: 3 });
  add('mainSign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  shell(m, f); mainRoof(m, f, row, B); storefront(m, f, row, department, B);
  entry(m, f, row); rearDoor(m, f); street(m, f, department, B); utilities(m, f, B);
  for (const side of [-1, 1]) {
    for (const z of [f.z - f.bd * .25, f.z + f.bd * .22]) window(m, side * f.bw / 2, B ? 3.64 : 2.13, z, 1.1, .95, side > 0 ? '+x' : '-x');
  }
  for (const x of [f.bw * .02, f.bw * .25]) window(m, x, B ? 3.90 : 2.85, f.back, 1.20, .70, '-z');
  if (B) for (const x of [-f.bw * .28, 0, f.bw * .28]) window(m, x, 4.30, f.front, 1.45, .76);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
