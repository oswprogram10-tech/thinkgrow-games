import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld313-art.mjs';

const soft = { seg: 1, res: 8 };
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// Plan rules measured from every original, including the inset entrance coordinates.
function form(row, tower, B) {
  const bw = row.w - .5, bd = row.d - (tower ? .69 : 1.25), cz = tower ? -.095 : -.375;
  const top = tower ? row.h - .28 : B ? 4.48 : 2.98;
  return { tower, B, bw, bd, cz, top, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, floors: B ? 3 : 2,
    sideZ: [cz - .27 * bd, cz + .27 * bd], wx: [-.28 * bw, .28 * bw] };
}

function face(material, vertices) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]), v = vertices[2].map((n, i) => n - vertices[0][i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), n = cross.map(c => c / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function local(x, y, z, facing, make) {
  const first = allParts().length, rotY = { '+z': 0, '+x': 90, '-x': -90, '-z': 180 }[facing];
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 8;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      normals.push(...nn.map(c => c / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .235 * scale, z, .143 * scale, .03 * scale, { seg: 8, res: 8 });
  box(M.wood, x, floor + .37 * scale, z, .023, .29 * scale, .023);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .07 * scale,
      floor + (.39 + i % 2 * .1) * scale, z + Math.sin(a) * .07 * scale,
      .13 * scale, .11 * scale, .1 * scale);
  }
}

function bench(M, x, z, w = 1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .35, .18, z, .05, .36, .29);
    box(M.dark, x + s * w * .35, .52, z - .12, .035, .4, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .385, z - .1 + i * .095, w, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .55 + i * .1, z - .12, w, .075, .035);
}

function window(M, x, y, z, w, h, facing, display = false, alternate = false, B = false) {
  local(x, y, z, facing, () => {
    // Original 6.5 cm borders and 3.5 cm crossbars. The jade glass remains a flat, opaque pane.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .12, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .12, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (display) {
      box(M.wood, 0, -h / 2 + .1, .106, w - .2, .028, .035);
      if (alternate) {
        const by = -h / 2 + .205;
        box(B ? M.sky : M.butter, 0, by, .107, .43, .15, .022);
        box(M.trim, 0, by + .085, .107, .44, .02, .025);
        for (const s of [-1, 1]) {
          box(M.door, s * .095, by + .018, .123, .14, .067, .008);
          cylinder(M.dark, s * .135, by - .076, .117, .04, .016, { axis: 'z', seg: 8, res: 8 });
          box(M.lamp, s * .187, by - .032, .124, .027, .024, .008);
        }
      } else for (let i = 0; i < 3; i++) {
        box([M.sky, M.clay, M.butter][i], -.19 + i * .16,
          -h / 2 + .2 + i % 2 * .03, .107, .11, .18 + i % 2 * .06, .016);
      }
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .02, .103, .065, h - .18, .012);
      box(M.pot, .16, -h / 2 + .13, .107, .13, .13, .016);
      leaf(M.leafLight, .16, -h / 2 + .255, .109, .09, .1, .012);
    }
  });
}

function hipRoof(M, f, H) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, z = f.cz, e = f.top;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd], bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, H, z], rr = [hw / 2, H, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, z + s * hd, hw * 2, .12, .1);
    box(M.roof, s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roof, 0, H - .015, z, hw, .03, .055);
  const vx = f.bw * .27, vz = z - .68, slopeY = e + (H - e) * (1 - .68 / hd);
  cylinder(M.steel, vx, slopeY + .06, vz, .065, .22, { seg: 8, res: 8 });
  cylinder(M.roof, vx, slopeY + .18, vz, .11, .035, { seg: 8, res: 8 });
}

function flatRoof(M, f, H) {
  const rw = f.bw + .4, rd = f.bd + .4;
  box(M.roof, 0, f.top + .065, f.cz, rw, .13, rd);
  for (const s of [-1, 1]) {
    box(M.parapet, s * rw / 2, f.top + .14, f.cz, .1, .28, rd);
    box(M.parapet, 0, f.top + .14, f.cz + s * rd / 2, rw, .28, .1);
  }
  if (f.tower) {
    // Small machinery cover, entirely below the existing parapet skyline.
    box(M.steel, -.36, f.top + .17, f.cz - .18, .56, .08, .45);
    for (let i = 0; i < 4; i++) box(M.dark, -.36, f.top + .214, f.cz - .32 + i * .09, .43, .008, .035);
  } else {
    // Keep B's original low, wide rooftop unit and its exact half-metre height.
    const x = f.bw * .3, z = f.cz - .2 * f.bd;
    for (const s of [-1, 1]) box(M.dark, x + s * .3, f.top + .175, z, .06, .09, .46);
    box(M.trim, x, H - .25, z, .9, .5, .585);
    for (let i = 0; i < 4; i++) box(M.roof, x, H - .105 - i * .09, z + .299, .72, .033, .03);
    box(M.trim, x, H - .018, z, .91, .036, .595);
  }
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected bld313 entrance normal');
  const w = f.tower ? .8 : .72, bottom = .18, top = f.tower ? 1.88 : 1.58, h = top - bottom;
  // The frame returns to the wall; the front face of the leaf is at the catalog entrance.
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + .04), bottom + (h + .08) / 2,
    (f.front + z) / 2, .08, h + .08, z - f.front + .055);
  box(M.trim, x, top + .04, (f.front + z) / 2, w + .16, .08, z - f.front + .055);
  box(M.door, x, bottom + h / 2, z - .03, w, h, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * w * .215, top - .35, z + .009, w * .24, .43, .018);
    box(M.brass, x + s * w * .29, bottom + h / 2, z + .021, .018, h - .2, .014);
  }
  box(M.brass, x, bottom + h * .48, z + .039, w * .62, .025, .025);
  box(M.brass, x + w * .3, bottom + h * .5, z + .055, .028, .19, .035);
  box(M.stone, x, .04, z + (f.tower ? -.07 : .04), .9, .08, .28);
  box(M.trim, x, .105, f.tower ? row.d / 2 - .14 : z + .16, .9, .07, .28);
  box(M.dark, x, .147, z + (f.tower ? .025 : .11), .65, .014, .14);
  const lx = x + w / 2 + .19, ly = f.tower ? 1.76 : 1.58;
  box(M.dark, lx, ly, f.front + .07, .13, .2, .14);
  box(M.lamp, lx, ly, f.front + .149, .092, .12, .018);
  box(M.dark, lx, ly + .115, f.front + .08, .18, .03, .16);
  const plateX = x - w / 2 - .2;
  box(M.door, plateX, ly + .02, f.front + .022, .3, .11, .044);
  label(M.labels, [f.B ? 128 : 0, f.tower ? 32 : 0, 128, 32], plateX, ly + .02, f.front + .048, .28, .085);
  if (f.tower) {
    box(M.dark, x, 1.99, z - .012, .4, .16, .045);
    label(M.labels, [128, 160, 128, 32], x, 1.99, z + .016, .34, .1);
    box(f.B ? M.sky : M.steel, x + .58, 1.1, f.front + .11, .085, .23, .22);
    cylinder(M.brass, x + .58, 1.105, f.front + .228, .024, .018, { axis: 'z', seg: 8, res: 8 });
  } else {
    label(M.labels, [0, 160, 128, 32], x - .04, .51, z + .003, .48, .085);
  }
}

function canopyAndSign(M, f) {
  const w = .6 * f.bw, end = f.front + 1;
  box(M.canopy, 0, 2.165, f.front + .5, w, .13, 1);
  // Brackets meet both the original solid canopy and the wall.
  for (const s of [-1, 1]) {
    box(M.dark, s * w * .35, 2.04, f.front + .02, .045, .16, .07);
    const p = box(M.dark, s * w * .35, 2.035, f.front + .19, .045, .045, .39);
    transform(p, { rotX: -16, about: [s * w * .35, 2.035, f.front + .19] });
  }
  box(M.canopy, 0, 2.085, end - .012, w, .035, .024);
  for (let i = 0; i < 9; i += 2) box(M.sage, (i - 4) * w / 9, 2.085, end - .004, w / 18, .028, .008);
  // Preserve the original vertical signboard's place and size above the entrance.
  box(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09);
  label(M.sign, [0, 0, 512, 73], 0, 2.419, f.front + .151, 1.74, .31, '+z', 512, 256);
  label(M.sign, [84, 76, 408, 40], 0, 1.984, f.front + .151, 1.49, .146, '+z', 512, 256);
}

function airConditioner(M, f, y, x = 0) {
  const z = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .25, y - .23, z - .1, .035, .035, .2);
    box(M.dark, x + s * .25, y - .16, z - .025, .035, .16, .05);
  }
  roundedBox(M.trim, x, y, z - .105, .73, .43, .18, .024, soft);
  cylinder(M.dark, x - .13, y, z - .205, .142, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .13, y, z - .22, .05, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .13, y + i * .045, z - .23, .24, .012, .012);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .21, y - .11 + i * .065, z - .206, .14, .017, .012);
  box(M.pipe, x + .4, y - .19, z - .03, .035, .42, .06);
}

function drains(M, f) {
  box(M.roof, 0, f.top - .06, f.back - .08, f.bw, .07, .1);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .12), length = f.top - .17;
    cylinder(M.pipe, x, .1 + length / 2, f.back - .078, .03, length, { seg: 8, res: 8 });
    for (let y = .4; y < f.top; y += 1.45) box(M.dark, x, y, f.back - .04, .075, .03, .08);
    box(M.pipe, x, .11, f.back - .12, .06, .07, .14);
  }
}

function bins(M, f) {
  for (let i = 0; i < 2; i++) {
    const x = f.right - .35 - i * .34, z = f.back - .125;
    roundedBox(i ? M.sage : M.door, x, .205, z, .26, .41, .19, .02, soft);
    box(M.dark, x, .425, z, .28, .03, .21);
    label(M.labels, [i * 128, 192, 128, 32], x, .26, z - .101, .21, .075, '-z');
  }
}

function rearDoor(M, f) {
  const x = 0, z = f.back;
  box(M.door, x, .86, z - .03, .63, 1.36, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .355, .9, z - .035, .08, 1.44, .09);
  box(M.trim, x, 1.58, z - .035, .79, .08, .09);
  box(M.brass, x - .22, .91, z - .086, .028, .16, .04);
  box(M.stone, x, .045, z - .105, .82, .09, .24);
  box(M.trim, x, .135, z - .055, .73, .09, .14);
  label(M.labels, [0, 224, 128, 32], x, 1.74, z - .008, .64, .13, '-z');
}

function notice(M, x, y, z, tower, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.door, 0, 0, .025, .46, .61, .05);
    label(M.labels, [tower ? 128 : 0, 64, 128, 96], 0, .035, .055, .41, .49);
    box(M.trim, 0, .325, .045, .51, .04, .13);
  });
}

function trafficSignal(M, f) {
  // A child-sized demonstration signal, bolted beside the safety centre's entrance.
  const x = -.77, z = f.front + .17;
  box(M.steel, x, .035, z, .21, .07, .21);
  cylinder(M.steel, x, .58, z, .028, 1.1, { seg: 8, res: 8 });
  roundedBox(M.dark, x, 1.21, z, .19, .49, .14, .025, soft);
  for (let i = 0; i < 3; i++) {
    cylinder([M.clay, M.butter, M.leafLight][i], x, 1.36 - i * .145, z + .08, .049, .025, { axis: 'z', seg: 10, res: 8 });
    box(M.dark, x, 1.421 - i * .145, z + .09, .15, .02, .12);
  }
}

function flowerBox(M, f) {
  const x = f.wx[1], y = 3.497, z = f.front + .17, w = .5;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .17, y - .055, f.front + .095, .035, .035, .19);
    box(M.dark, x + s * .17, y - .015, f.front + .022, .035, .12, .044);
  }
  box(M.door, x, y, z, w, .12, .16);
  box(M.dark, x, y + .067, z, w - .045, .014, .12);
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * .15;
    box(M.leaf, xx, y + .13, z, .014, .14, .014);
    leaf(M.leafLight, xx + .025, y + .14, z, .063, .035, .045);
    leaf(i ? M.clay : M.butter, xx, y + .22, z, .043, .035, .035);
  }
}

function safetyCentre(M, f, row) {
  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.trim, 0, .23, f.cz, f.bw + .018, .1, f.bd + .018);
  if (f.B) flatRoof(M, f, row.h); else hipRoof(M, f, row.h);
  for (let floor = 0; floor < f.floors; floor++) {
    const pitch = (f.top - .18) / f.floors;
    const fy = .18 + floor * pitch + pitch * .45 + .335;
    for (let i = 0; i < 2; i++) window(M, f.wx[i], fy, f.front, .77, pitch * .5 + .13, '+z', floor === 0, i === 1, f.B);
    for (const z of f.sideZ) for (const s of [-1, 1]) window(M, s * f.bw / 2, 1.145 + floor * pitch, z, .73, .83, s > 0 ? '+x' : '-x');
  }
  for (const s of [-1, 1]) window(M, s * f.bw * .25, 1.22, f.back, .73, .78, '-z');
  entrance(M, f, row); canopyAndSign(M, f); rearDoor(M, f);
  trafficSignal(M, f);
  bench(M, f.wx[1], f.front + .37, .93);
  plant(M, f.left + .26, f.front + .42, f.B ? 1 : .83);
  notice(M, f.wx[0], 1.84, f.front, false);
  if (f.B) flowerBox(M, f);
  drains(M, f); airConditioner(M, f, f.B ? 2.45 : 2.13, f.bw * .18); bins(M, f);
}

function elevatorTower(M, f, row) {
  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.glass, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  flatRoof(M, f, row.h);
  // The original front uprights are 8 cm square. Keep the full jade sides exposed.
  for (const s of [-1, 1]) box(M.trim, s * f.bw / 2, (f.top - .03 + .15) / 2, f.front + .07, .08, f.top - .18, .08);
  box(M.trim, 0, .2, f.front + .035, f.bw + .08, .065, .08);
  entrance(M, f, row);
  box(M.door, 0, 2.38, f.front + .04, Math.min(1.72, f.bw - .2), .49, .08);
  label(M.sign, [0, 128, 512, 128], 0, 2.38, f.front + .086, Math.min(1.64, f.bw - .28), .41, '+z', 512, 256);
  // Thin floor separators give scale to the opaque original glazing.
  for (const y of [f.top * .57, f.top - .6]) {
    box(M.pipe, 0, y, f.front + .016, f.bw - .08, .035, .032);
    for (const s of [-1, 1]) box(M.pipe, s * (f.bw / 2 + .014), y, f.cz, .028, .035, f.bd);
  }
  notice(M, f.right, 1.36, f.cz + .13, true, '+x');
  if (f.B) {
    const y = f.top - .85;
    box(M.door, 0, y, f.front + .022, .78, .2, .044);
    label(M.labels, [128, 224, 128, 32], 0, y, f.front + .049, .72, .14);
  }
  const bx = f.left + .31, bz = f.front + .235;
  bench(M, bx, bz, .47);
  plant(M, f.right - .23, f.front + .22, .72);
  drains(M, f); airConditioner(M, f, f.top - .73, .14); bins(M, f);
}

export default async function make(row) {
  const tower = row.short.includes('-09-'), B = row.short.includes('-b-'), f = form(row, tower, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('parapet', [.94, .86, .68, 1]);
  add('stone', [.5776, .521, .4125, 1]); add('roof', [.1221, .1779, .2016, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', B ? [.105, .215, .265, 1] : [.1384, .2623, .227, 1]);
  add('canopy', B ? [.26, .355, .17, 1] : [.2831, .3663, .1812, 1]);
  add('brass', [.6584, .4397, .147, 1]); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgb(P.charcoal, .36)); add('steel', rgb(P.steel, .48)); add('pipe', rgb(P.teal, .48));
  add('curtain', rgb(B ? P.lilac : P.peach, .83)); add('lamp', rgb(P.butter));
  add('pot', rgb(P.clay, .7)); add('leaf', rgb(P.sage, .38)); add('leafLight', rgb(P.mint, .53));
  for (const name of ['sage', 'sky', 'clay', 'butter']) add(name, rgb(P[name], .8));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  if (tower) elevatorTower(M, f, row); else safetyCentre(M, f, row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
