import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld316-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's reviewed plan, measured against all four C12 originals.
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
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), n = cross.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...nn);
      normals.push(...nn.map(v => v / length)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, H) {
  const x = f.cx, z = f.cz, hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .85, vy = e + (H - e) * (1 - .85 / hd);
  cylinder(M.steel, x + f.bw * .25, vy + .08, vz, .075, .24, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .25, vy + .205, vz, .13, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Retain the original thin cream parapet and complete raised rooftop room.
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
  box(M.door, r.x, 4.59, r.z + r.d / 2 + .016, .48, .48, .032);
  for (const s of [-1, 1]) box(M.trim, r.x + s * .26, 4.59, r.z + r.d / 2 + .024, .04, .53, .048);
  box(M.brass, r.x + .16, 4.59, r.z + r.d / 2 + .047, .025, .07, .025);
  const tx = f.right - .64, tz = f.cz - .25;
  for (const s of [-1, 1]) box(M.dark, tx + s * .17, 4.32, tz, .045, .12, .38);
  cylinder(M.steel, tx, 4.65, tz, .25, .55, { seg: 10, res: 8 });
  for (const yy of [4.42, 4.87]) cylinder(M.pipe, tx, yy, tz, .263, .03, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.96, tz, .27, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .3, 4.5, tz, .12, .04, .04);
  box(M.pipe, tx + .34, 4.39, tz, .04, .24, .04);
}

function packet(M, x, y, z, width, height, index) {
  box([M.butter, M.mint, M.blush, M.sky][index % 4], x, y, z, width, height, .028);
  atlas(M.labels, [index % 4 * 64, 224, 64, 32], x, y + height * .05, z + .02, width * .83, height * .63);
  box(M.cream, x, y - height * .33, z + .018, width * .65, .022, .008);
}

function display(M, width, garden, alternate) {
  for (const y of [-.31, .13]) box(M.wood, 0, y, .087, width, .035, .045);
  if (!garden) {
    for (let level = 0; level < 2; level++) for (let i = 0; i < 4; i++) {
      packet(M, (i - 1.5) * width * .23, -.145 + level * .44, .079, width * .18, .27, i + level + (alternate ? 1 : 0));
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      cylinder(i === 1 ? M.teal : M.pot, x, -.19, .088, .085, .22, { seg: 8, res: 8 });
      cylinder(M.trim, x, -.07, .088, .096, .035, { seg: 8, res: 8 });
      if (alternate) {
        box(M.leaf, x, .04, .083, .02, .22, .025);
        leaf(M.leafLight, x, .09, .083, .1, .12, .025);
      }
      box([M.butter, M.mint, M.sky][i], x, .29, .08, width * .2, .27, .033);
      box(M.cream, x, .3, .105, width * .12, .04, .012);
    }
  }
}

function window(M, x, y, z, w, h, angle = 0, scene) {
  local(x, y, z, angle, () => {
    // Original flat jade glazing, 65 mm borders and 35 mm bars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (scene) scene(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .02, .074, .06, h - .17, .016);
      box(M.pot, w * .22, -h / 2 + .13, .08, .12, .13, .027);
      leaf(M.leaf, w * .22, -h / 2 + .25, .084, .09, .11, .022);
    }
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, garden) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9;
  const w = f.bw + (f.B ? .45 : .2), z = f.front - (f.B ? .025 : .02) + d / 2, edge = z + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // A slim striped valance hangs from the full-depth original solid canopy.
  box(M.canopy, f.cx, y - .1, edge - .02, w, .07, .024);
  const count = Math.floor(w / .36);
  for (let i = 0; i < count; i += 2) {
    box(M.trim, f.cx - w / 2 + (i + .5) * w / count, y - .1, edge - .004, w / count * .63, .062, .008);
  }
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // Disjoint top faces preserve the wraparound canopy without coplanar overlap.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .065, top = sy - .29;
  for (const s of [-1, 1]) {
    box(M.dark, f.cx + s * .57, (bottom + top) / 2, sz, .035, top - bottom, .035);
    box(M.dark, f.cx + s * .57, sy - .26, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  atlas(M.sign, [f.B ? 256 : 0, garden ? 128 : 0, 256, 128], f.cx, sy, sz + .052, 1.57, .67, '+z', 512, 256);
}

function entrance(M, f, row, garden) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C12 entrance must face +z');
  const bottom = .18, top = f.B ? 1.98 : 1.83, height = top - bottom, depth = z - f.front;
  // Returned jambs connect the original facade to the catalog interaction point.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .025, .07, height, .09);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .04);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 0, 1]) box(M.post, x + s * .23, bottom + height / 2 - .03, z + .01, .018, height - .29, .014);
  box(M.brass, x + .27, .96, z + .044, .03, .21, .028);
  for (const yy of [.87, 1.05]) box(M.brass, x + .27, yy, z + .025, .03, .023, .05);
  box(M.stone, x, .04, z - .01, 1.0, .08, .38);
  box(M.trim, x, .115, z - .055, .91, .07, .28);
  box(M.dark, x, .157, z - .02, .65, .014, .16);
  box(M.trim, x, .172, z - .027, .79, .016, .08);
  atlas(M.labels, [0, 65, 256, 35], x - .055, 1.32, z + .022, .48, .082);
  const lx = x + .58;
  box(M.dark, lx, 1.67, f.front + .058, .14, .2, .116);
  box(M.lamp, lx, 1.67, f.front + .125, .095, .13, .018);
  box(M.dark, lx, 1.785, f.front + .075, .18, .03, .15);
  box(M.door, x - .59, 1.73, f.front + .02, .31, .12, .04);
  atlas(M.labels, [f.B ? 128 : 0, garden ? 32 : 0, 128, 32], x - .59, 1.73, f.front + .046, .29, .095);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    // Independent jambs, header, dark leaf, handle and two real steps.
    box(M.door, 0, .905, .1, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .035, .08, 1.57, .1);
    box(M.trim, 0, 1.71, .035, .81, .08, .1);
    for (const s of [-1, 0, 1]) box(M.post, s * .2, .905, .143, .018, 1.25, .012);
    box(M.brass, .2, .93, .174, .028, .16, .04);
    box(M.stone, 0, .045, .115, .88, .09, .23);
    box(M.trim, 0, .135, .08, .76, .09, .16);
    atlas(M.labels, [0, 100, 256, 30], 0, 1.92, .008, .58, .13);
    box(M.dark, -.56, 1.69, .045, .16, .2, .09);
    box(M.lamp, -.56, 1.69, .098, .11, .12, .016);
  });
}

function plant(M, x, z, scale = 1, flower = false) {
  cylinder(M.pot, x, .13 * scale, z, .16 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .26 * scale, z, .178 * scale, .04 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .283 * scale, z, .148 * scale, .006, { seg: 8, res: 8 });
  box(M.wood, x, .4 * scale, z, .026, .26 * scale, .026);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale, (.44 + i * .065) * scale,
      z + Math.sin(a) * .055 * scale, .14 * scale, .17 * scale, .12 * scale);
  }
  if (flower) cylinder(M.blush, x, .73 * scale, z, .06 * scale, .035, { seg: 6, res: 8 });
  box(M.wood, x + .095 * scale, .375 * scale, z + .105 * scale, .014, .18 * scale, .014);
  box(M.cream, x + .095 * scale, .445 * scale, z + .11 * scale, .095 * scale, .065 * scale, .015);
  box(M.leaf, x + .095 * scale, .445 * scale, z + .12 * scale, .05 * scale, .015 * scale, .006);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .29);
    box(M.dark, x + s * width * .36, .55, z - .115, .035, .43, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .1, width, .05, .08);
  for (const y of [.59, .71]) box(M.wood, x, y, z - .115, width, .08, .035);
}

function shopDetails(M, f, garden) {
  // Preserve the original landmark row of three potted plants at the left window.
  const x = f.cx - .32 * f.bw, z = f.front + .58, spacing = f.B ? .45 : .4;
  for (let i = -1; i <= 1; i++) plant(M, x + i * spacing, z, f.B ? 1.03 : .94, garden && i === 1);
  bench(M, f.wx[1], f.front + .42, Math.min(1.1, f.ww * .8));
  const lx = f.left - .024, lz = f.cz + .1;
  box(M.wood, lx, 1.43, lz, .048, .65, .58);
  atlas(M.labels, [garden ? 128 : 0, 130, 128, 60], lx - .03, 1.49, lz, .51, .3, '-x');
  atlas(M.labels, [0, 65, 256, 35], lx - .031, 1.22, lz, .5, .075, '-x');
  if (!garden) {
    // A shallow seed-packet display fastened below the shop window.
    const px = f.wx[0], pz = f.front + .19;
    box(M.wood, px, .49, pz, .82, .22, .16);
    for (let i = 0; i < 3; i++) packet(M, px + (i - 1) * .24, .59, pz + .07, .19, .23, i + (f.B ? 1 : 0));
    for (const s of [-1, 1]) box(M.dark, px + s * .28, .44, f.front + .09, .03, .16, .18);
  } else {
    // Garden tools rest on a narrow ground tray and a rail bolted to the wall.
    const tx = f.right - .18, tz = f.front + .09;
    box(M.wood, tx, .67, tz, .34, .055, .12);
    box(M.stone, tx, .04, f.front + .15, .36, .08, .2);
    for (const s of [-1, 1]) {
      box(M.dark, tx + s * .12, .67, f.front + .04, .03, .035, .08);
      box(M.post, tx + s * .1, .65, tz + .07, .028, .94, .028);
      const hx = tx + s * .1, hz = tz + .07;
      if (s < 0) {
        box(M.steel, hx, .1825, hz, .13, .135, .035);
        face(M.steel, [[hx - .065, .115, hz + .0175], [hx, .08, hz + .0175], [hx + .065, .115, hz + .0175]]);
        face(M.steel, [[hx + .065, .115, hz - .0175], [hx, .08, hz - .0175], [hx - .065, .115, hz - .0175]]);
      } else {
        box(M.steel, hx, .245, hz, .17, .04, .035);
        for (const dx of [-.06, 0, .06]) box(M.steel, hx + dx, .16, hz, .025, .16, .035);
      }
    }
    box(M.teal, f.wx[1] + .16, .55, f.front + .43, .24, .24, .17);
    box(M.brass, f.wx[1] + .32, .58, f.front + .43, .14, .045, .045);
    for (const s of [-1, 1]) box(M.teal, f.wx[1] + .16 + s * .07, .715, f.front + .43, .025, .12, .04);
    box(M.teal, f.wx[1] + .16, .78, f.front + .43, .165, .025, .04);
  }
}

function upperPlanters(M, f, garden) {
  if (!f.B) return;
  for (let side = 0; side < 2; side++) {
    const x = f.wx[side], z = f.front + .17, w = Math.min(.74, .14 * f.bw);
    for (const s of [-1, 1]) {
      box(M.dark, x + s * w * .34, 3.01, f.front + .02, .035, .2, .04);
      box(M.dark, x + s * w * .34, 2.91, f.front + .1, .035, .04, .2);
    }
    box(side ? M.pot : M.door, x, 3.01, z, w, .18, .22);
    box(M.soil, x, 3.104, z, w - .045, .008, .175);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * w * .28;
      box(M.leaf, xx, 3.16, z, .018, .11, .018);
      leaf(i % 2 ? M.leafLight : M.leaf, xx, 3.2, z, .09, .085, .075);
      if (garden) {
        cylinder(side ? M.blush : M.butter, xx, 3.3, z, .045, .035, { seg: 6, res: 8 });
      } else {
        box(M.wood, xx + .045, 3.18, z + .045, .012, .15, .012);
        box(M.cream, xx + .045, 3.25, z + .052, .07, .045, .012);
      }
    }
  }
}

function utilities(M, f) {
  const y = f.B ? 2.76 : 1.92, x = f.cx + .16 * f.bw;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .255, f.back - .1, .035, .035, .2);
    box(M.dark, x + s * .28, y - .16, f.back - .025, .035, .2, .05);
  }
  roundedBox(M.trim, x, y, f.back - .105, .79, .47, .18, .026, soft);
  cylinder(M.dark, x - .15, y, f.back - .204, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, f.back - .218, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, f.back - .221, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, f.back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .33, f.back - .03, .04, .57, .06);
  const top = f.B ? 4.17 : 2.6;
  box(M.slate, f.cx, top - .02, f.back - .18, f.bw + .2, .07, .08);
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (top + .12) / 2, f.back - .07, .033, top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, top - .055, f.back - .13, .066, .066, .18);
    for (const yy of [.38, 1.5, top - .2]) box(M.dark, px, yy, f.back - .038, .085, .035, .076);
    box(M.pipe, px, .12, f.back - .1, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .37, bz = f.back - .12;
    roundedBox(i ? M.leafLight : M.door, bx, .23, bz, .28, .46, .19, .02, soft);
    box(M.dark, bx, .475, bz, .3, .035, .21);
    atlas(M.labels, [i * 128, 192, 128, 32], bx, .29, bz - .103, .2, .065, '-z');
  }
}

export async function makeShop(row, garden = false) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('door', garden ? (B ? [.19, .245, .175, 1] : [.115, .255, .23, 1]) : (B ? [.105, .205, .26, 1] : [.13843, .26225, .22697, 1]));
  add('glass', [.346704, .62396, .55834, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('dark', rgba(P.charcoal, .35)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('pot', [.48515, .15896, .08866, 1]); add('soil', rgba(WOODS.walnut.base, .23));
  add('leaf', [.23, .314, .11, 1]); add('leafLight', rgba(P.sage, .55));
  add('curtain', rgba(B ? P.peach : P.butter)); add('lamp', rgba(P.butter)); add('cream', rgba(P.cream));
  for (const c of ['butter', 'mint', 'blush', 'sky', 'teal']) add(c, rgba(P[c], .85));

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd);
  // Only the low masonry skirt uses texture; plaster and smooth roofs stay flat.
  box(M.skirt, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, garden);
  for (let i = 0; i < 2; i++) {
    window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0, w => display(M, w, garden, i === 1));
  }
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
  entrance(M, f, row, garden); rearDoor(M, f); shopDetails(M, f, garden);
  upperPlanters(M, f, garden); utilities(M, f);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) {
    throw Error(`C12 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${target[k]})`);
  }
  if (Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6 || Math.abs(min[1]) > 1e-6) {
    throw Error('C12 must be centered and stand at y = 0');
  }
  // Comparison 1: default AO visibly darkened the nested walls and roof slopes.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
