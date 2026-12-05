import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld378-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's reviewed plan, measured again against all four T09 originals.
// The wider B right-hand return makes the *whole* model centred, not the wall box.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: { x: cx - .25 * bw, z: cz - .2 * bd, w: .36 * bw, d: .55 * bd } };
}

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length; make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function hipRoof(M, f, H) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  const vz = z - .8, vy = e + (H - e) * (1 - .8 / hd);
  cylinder(M.pipe, x + .8, vy + .075, vz, .065, .23, { seg: 8, res: 8 });
  cylinder(M.slate, x + .8, vy + .2, vz, .115, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 4.22, r.z, r.w + .15, .16, r.d + .15);
  box(M.wall, r.x, 4.625, r.z, r.w, .65, r.d);
  prism(M.slate, M.slate, r.x, 4.95, r.z, r.w + .4, r.d + .4, .7,
    { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.slate, r.x, 4.895, r.z + s * (r.d / 2 + .2), r.w + .4, .11, .09);
  cylinder(M.slate, r.x, 5.65, r.z, H - 5.65, r.w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, r.x, 4.6, r.z + r.d / 2 + .02, .46, .48, .04);
  for (const s of [-1, 1]) box(M.trim, r.x + s * .255, 4.6, r.z + r.d / 2 + .025, .045, .54, .05);
  box(M.brass, r.x + .14, 4.6, r.z + r.d / 2 + .057, .025, .08, .025);
  const tx = f.cx + f.bw * .26, tz = f.cz - .45;
  for (const s of [-1, 1]) box(M.dark, tx + s * .16, 4.3, tz, .055, .08, .38);
  cylinder(M.steel, tx, 4.6, tz, .23, .52, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.82]) cylinder(M.pipe, tx, yy, tz, .243, .026, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.89, tz, .255, .055, { seg: 10, res: 8 });
  box(M.pipe, tx + .28, 4.43, tz, .1, .04, .04);
  box(M.pipe, tx + .31, 4.35, tz, .04, .2, .04);
}

function window(M, x, y, z, w, h, angle, display = -1) {
  local(x, y, z, angle, () => {
    // Flat original jade glass, original 65 mm borders and 35 mm glazing bars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display >= 0) {
      box(M.wood, 0, -.29, .084, w - .23, .035, .04);
      if (display === 0) {
        box(M.cream, -.1, .13, .079, w * .55, .38, .024);
        const route = box(M.sage, -.1, .14, .096, w * .39, .025, .014);
        transform(route, { rotZ: 24, about: [-.1, .14, .096] });
        box(M.sky, w * .18, -.15, .084, .18, .24, .03);
        box(M.clay, -w * .22, -.17, .084, .2, .2, .03);
      } else {
        for (let i = 0; i < 3; i++) {
          const xx = (i - 1) * (w - .26) * .27;
          box(i % 2 ? M.mint : M.door, xx, -.12, .08, .16, .3, .03);
          box(M.brass, xx, .045, .079, .075, .025, .028);
          box(M.cream, xx, -.12, .103, .09, .1, .012);
        }
        box(M.sky, 0, .23, .078, w * .55, .15, .026);
      }
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .02, .077, .065, h - .17, .018);
      box(M.pot, w * .23, -h / 2 + .12, .08, .12, .12, .028);
      box(M.leaf, w * .23, -h / 2 + .24, .08, .12, .15, .028);
    }
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .1, w + .09, .07, .2);
  });
}

function canopy(M, f, charging) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9;
  const w = f.bw + (f.B ? .45 : .2), z = f.front - (f.B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // Narrow fabric trim hangs below the original solid canopy, wholly inside its depth.
  box(M.canopy, f.cx, y - .1, z + d / 2 - .02, w, .07, .032);
  const stripes = Math.floor(w / .4);
  for (let i = 0; i < stripes; i += 2) box(M.trim, f.cx - w / 2 + (i + .5) * w / stripes,
    y - .1, z + d / 2 - .006, w / stripes * .53, .06, .008);
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .04, top = sy - .255;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .55, (bottom + top) / 2, sz - .015, .04, top - bottom, .04);
  roundedBox(M.signBack, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [0, charging ? 128 : 0, 512, 128], f.cx, sy, sz + .051, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row, charging) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('T09 expects a +z entrance');
  const bottom = .18, top = f.B ? 2.07 : 1.90, height = top - bottom, depth = z - f.front;
  // Dark jambs connect the original wall to the catalog interaction point under the canopy.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .01, .07, height, .08);
  }
  box(M.door, x, top - .035, f.front + depth / 2, .92, .07, depth + .06);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + height * .66, z + .009, .23, height * .34, .018);
    box(M.brass, x + s * .285, bottom + height / 2, z + .021, .016, height - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .05, .03, .23, .027);
  for (const y of [.88, 1.08]) box(M.brass, x + .285, y, z + .03, .03, .018, .05);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .155, z - .015, .66, .012, .17);
  box(M.trim, x, .171, z - .025, .8, .018, .09);
  label(M.labels, [0, 65, 256, 35], x - .055, .63, z + .007, .46, .08);
  const lx = x + .59;
  box(M.dark, lx, 1.65, f.front + .06, .15, .2, .12);
  box(M.lamp, lx, 1.64, f.front + .13, .105, .12, .018);
  box(M.dark, lx, 1.765, f.front + .08, .2, .03, .17);
  box(M.signBack, x - .6, 1.72, f.front + .018, .31, .12, .036);
  label(M.labels, [f.B ? 128 : 0, charging ? 32 : 0, 128, 32], x - .6, 1.72, f.front + .041, .29, .095);
}

function rearDoor(M, f) {
  const x = f.backDoor, z = f.back;
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .37, .965, z - .04, .08, 1.57, .08);
  box(M.trim, x, 1.71, z - .04, .82, .08, .08);
  for (const dx of [-.2, 0, .2]) box(M.brass, x + dx, .905, z - .144, .016, 1.25, .018);
  box(M.brass, x - .21, .94, z - .173, .03, .16, .04);
  box(M.stone, x, .045, z - .12, .89, .09, .24);
  box(M.trim, x, .135, z - .07, .77, .09, .14);
  label(M.labels, [0, 100, 256, 30], x, 1.92, z - .007, .62, .13, '-z');
  box(M.dark, x + .6, 1.65, z - .06, .17, .23, .12);
  box(M.lamp, x + .6, 1.65, z - .13, .11, .15, .02);
}

function plant(M, x, z, size = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .235 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, floor + .36 * size, z, .025, .27 * size, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, y = floor + (.38 + i % 2 * .1) * size;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .07 * size, y, z + Math.sin(a) * .07 * size,
      .2 * size, .16 * size, .14 * size, .045 * size, soft);
    transform(p, { rotY: i * 53, about: [x, y, z] });
  }
}

function cabinet(M, f, charging) {
  const x = f.cx - .32 * f.bw, z = f.front + .6;
  // Preserve the original brown street cabinet and its upright landmark.
  for (const s of [-1, 1]) box(M.dark, x + s * .34, .085, z, .065, .17, .29);
  box(M.wood, x, .45, z, .9, .6, .4);
  box(M.post, x, .77, z, .93, .04, .43);
  for (const s of [-1, 1]) box(M.post, x + s * .415, .45, z + .207, .035, .55, .014);
  box(M.post, x, .45, z + .207, .025, .55, .014);
  label(M.labels, [charging ? 128 : 0, 130, 128, 60], x, .47, z + .221, .73, .31);
  box(M.post, x, 1.1, z - .04, .035, .63, .035);
  roundedBox(M.signBack, x, 1.24, z - .03, .64, .51, .06, .02, soft);
  label(M.sign, [18, charging ? 148 : 22, 90, 90], x, 1.24, z + .007, .48, .39, '+z', 512, 256);
  if (charging) {
    box(M.door, x + .3, .93, z + .02, .17, .29, .15);
    box(M.brass, x + .3, 1.083, z + .02, .075, .025, .1);
    box(M.mint, x + .3, .95, z + .102, .105, .1, .014);
  } else {
    for (let i = 0; i < 3; i++) box([M.sky, M.clay, M.mint][i], x + .22, .81 + i * .033, z + .05, .26, .03, .2);
  }
}

function rack(M, f, charging) {
  const x = f.cx + .3 * f.bw, z = f.front + .58;
  for (let i = 0; i < 2; i++) {
    const xx = x + (i - .5) * .5;
    for (const s of [-1, 1]) {
      box(M.dark, xx + s * .16, .02, z, .11, .04, .16);
      box(M.steel, xx + s * .16, .265, z, .04, .49, .04);
    }
    box(M.steel, xx, .51, z, .36, .04, .04);
  }
  if (charging) {
    for (let i = 0; i < 2; i++) {
      const xx = x + (i - .5) * .5;
      box(M.door, xx, .76, f.front + .12, .23, .4, .24);
      box(M.mint, xx, .83, f.front + .248, .15, .1, .015);
      box(M.dark, xx + .14, .54, f.front + .18, .025, .32, .025);
      box(M.dark, xx + .075, .39, f.front + .18, .15, .025, .025);
      box(M.brass, xx + .015, .44, f.front + .18, .035, .12, .035);
    }
  }
}

function wheel(material, x, y, z) {
  // Open low-poly tyres, rather than solid discs: 65 points per tyre.
  const positions = [], normals = [], uvs = [], indices = [], seg = 12, sides = 4;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
    const a = i / seg * Math.PI * 2, b = j / sides * Math.PI * 2, r = .255 + Math.cos(b) * .025;
    positions.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z + Math.sin(b) * .025);
    normals.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
    uvs.push(i / seg, j / sides);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
    const k = i * (sides + 1) + j;
    indices.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - .28, y - .28, z - .025], max: [x + .28, y + .28, z + .025] } });
}

function bicycle(M, f, charging) {
  const x = f.cx + .3 * f.bw, z = f.front + .74;
  local(x, 0, z, 0, () => {
    const rod = (mat, a, b, thick = .035) => {
      const p = box(mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0,
        Math.hypot(b[0] - a[0], b[1] - a[1]), thick, thick);
      transform(p, { rotZ: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI,
        about: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0] });
    };
    for (const xx of [-.39, .39]) {
      wheel(M.dark, xx, .28, 0);
      for (const angle of [0, 90]) {
        const p = box(M.steel, xx, .28, .001, .48, .012, .012);
        transform(p, { rotZ: angle, about: [xx, .28, .001] });
      }
      cylinder(M.steel, xx, .28, 0, .035, .07, { axis: 'z', seg: 8, res: 8 });
    }
    const accent = charging ? M.mint : (f.B ? M.sky : M.clay);
    const rear = [-.39, .28], crank = [-.02, .28], seat = [-.17, .62], head = [.24, .64], front = [.39, .28];
    for (const [a, b] of [[rear, crank], [rear, seat], [seat, crank], [seat, head], [crank, head], [head, front]]) rod(accent, a, b);
    rod(M.steel, seat, [-.17, .69], .025);
    rod(M.steel, head, [.21, .76], .025);
    box(M.dark, -.17, .71, 0, .19, .045, .15);
    box(M.dark, .21, .77, 0, .045, .035, .24);
    box(M.steel, -.39, .57, 0, .28, .025, .15);
    rod(M.steel, rear, [-.48, .57], .018);
    box(M.door, -.4, .48, .075, .2, .16, .07);
    box(M.brass, -.4, .48, .115, .07, .025, .012);
    if (charging) box(M.door, .02, .43, .025, .15, .19, .08);
  });
}

function finishing(M, f, charging) {
  // A framed information board touches the formerly blank left wall.
  const z = f.cz + .15;
  box(M.post, f.left - .026, 1.34, z, .052, .97, .65);
  label(M.notices, [charging ? 128 : 0, 0, 128, 256], f.left - .059, 1.34, z, .58, .89, '-x');
  if (!charging) {
    const px = f.left + .16, pz = f.front + .7;
    box(M.dark, px, .025, pz, .21, .05, .17);
    cylinder(M.clay, px, .36, pz, .045, .64, { seg: 8, res: 8 });
    cylinder(M.steel, px, .755, pz, .016, .19, { seg: 8, res: 8 });
    box(M.dark, px, .86, pz, .24, .035, .045);
    // A hose runs down the pump, folds back up, and ends in its brass nozzle.
    box(M.dark, px + .065, .28, pz, .018, .45, .018);
    box(M.dark, px + .04, .505, pz, .07, .018, .018);
    box(M.dark, px + .105, .066, pz, .095, .018, .018);
    box(M.dark, px + .145, .185, pz, .018, .24, .018);
    box(M.brass, px + .145, .325, pz, .032, .065, .032);
  }
  if (!f.B) return;
  // Planters have visible brackets and sit below, rather than over, the original sills.
  for (let side = 0; side < 2; side++) {
    const x = f.wx[side], w = .67, y = 3.03, zz = f.front + .16;
    for (const s of [-1, 1]) {
      box(M.dark, x + s * .23, y - .035, f.front + .105, .03, .035, .21);
      box(M.dark, x + s * .23, y + .015, f.front + .025, .03, .13, .05);
    }
    box(charging ? M.signBack : M.pot, x, y + .055, zz, w, .15, .23);
    box(M.dark, x, y + .139, zz, w - .04, .018, .18);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * w * .28;
      box(M.leaf, xx, y + .21, zz, .018, .15, .018);
      const leaf = box(M.leafLight, xx, y + .21, zz, .13, .055, .1);
      transform(leaf, { rotZ: i * 22, about: [xx, y + .21, zz] });
      box(charging ? M.sky : M.clay, xx, y + .30, zz, .075, .055, .075);
    }
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.75 : 1.9, x = f.cx + .16 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .255, back - .1, .035, .035, .2);
    box(M.dark, x + s * .28, y - .17, back - .025, .035, .18, .04);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .221, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .05, f.bw, .07, .09);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = back - .13;
    roundedBox(i ? M.sage : M.door, bx, .23, bz, .29, .46, .19, .02, soft);
    box(M.dark, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .103, .21, .08, '-z');
  }
}

async function make(row, charging) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('door', charging ? (B ? [.10, .16, .24, 1] : [.11, .235, .27, 1]) : (B ? [.105, .23, .17, 1] : [.1384, .2623, .227, 1]));
  add('signBack', charging ? [.10, .20, .25, 1] : [.1384, .2623, .227, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgba(P.charcoal, .3)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  for (const c of ['sage', 'mint', 'sky', 'clay']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('notices', [1, 1, 1, 1], { texture: 3 });

  const top = B ? 4.13 : 2.63;
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd);
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, charging);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front, f.ww, 1.21, 0, charging ? 1 : i);
  for (const z of f.sideZ) window(M, f.right, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front, .2 * f.bw + .13, .75, 0);
  entrance(M, f, row, charging); rearDoor(M, f); cabinet(M, f, charging); rack(M, f, charging); utilities(M, f);
  bicycle(M, f, charging);
  finishing(M, f, charging);
  plant(M, f.left + .2, f.front + .2, .85);
  plant(M, f.right - .18, f.front + .59, .72);

  // No fit-by-scaling: each original architectural part determines the exact bounds.
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  for (let k = 0; k < 3; k++) {
    const target = [row.w, row.h, row.d][k];
    if (Math.abs(max[k] - min[k] - target) > 1e-6) throw Error(`T09 exact bounds axis ${k}: ${min[k]} .. ${max[k]} expected ${target}`);
  }
  if (Math.abs(min[1]) > 1e-8 || Math.abs(max[0] + min[0]) > 1e-8 || Math.abs(max[2] + min[2]) > 1e-8) throw Error('T09 must stand centred on y=0');
  // Comparison pass one: the default .55 bake made nested walls and slate too dark.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeSupport(row) { return make(row, false); }
export async function makeCharging(row) { return make(row, true); }
