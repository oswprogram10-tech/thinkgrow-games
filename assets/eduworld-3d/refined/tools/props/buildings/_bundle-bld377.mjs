import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld377-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(x => x / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function materials(B) {
  const list = [], M = {};
  const add = (name, color, extra = {}) => M[name] = list.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('glass', [.346704, .62396, .55834, 1]);
  add('door', B ? [.075, .19, .27, 1] : [.13843, .26225, .22697, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('post', [.6172, .402, .1651, 1]);
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('display', [1, 1, 1, 1], { texture: 2 });
  add('metal', rgb(P.charcoal, .43)); add('steel', rgb(P.steel, .50)); add('pipe', rgb(P.teal, .53));
  add('pot', rgb(P.clay, .74)); add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .55));
  add('curtain', rgb(B ? P.peach : P.butter)); add('lamp', rgb(P.butter));
  add('accent', B ? [.68, .24, .13, 1] : [.14, .39, .31, 1]); add('dark', rgb(P.charcoal, .30));
  return { list, M };
}

function hip(M, x, z, w, d, e, ridge) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, x, e, z + s * hd, w, .12, .1);
    box(M.roof, x + s * hw, e, z, .1, .12, d);
  }
  box(M.roof, x, ridge - .016, z, hw, .032, .06);
}

function foliage(M, x, y, z, r = .12) {
  const top = [x, y + r, z], bottom = [x, y - r, z];
  const ring = [[x - r, y, z], [x, y, z + r * .72], [x + r, y, z], [x, y, z - r * .72]];
  for (let i = 0; i < 4; i++) {
    face(i % 2 ? M.leaf : M.leafLight, [top, ring[i], ring[(i + 1) % 4]]);
    face(M.leaf, [bottom, ring[(i + 1) % 4], ring[i]]);
  }
}

function plant(M, x, z, k = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * k, z, .13 * k, .24 * k, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .24 * k, z, .142 * k, .035 * k, { seg: 8, res: 8 });
  box(M.post, x, floor + .37 * k, z, .025, .27 * k, .025);
  for (let i = 0; i < 3; i++) foliage(M, x + (i - 1) * .073 * k, floor + (.39 + i % 2 * .11) * k, z, .13 * k);
}

function window(M, x, y, z, w, h, angle = 0, display = false, office = false) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display) label(M.display, [0, office ? 180 : 0, 256, office ? 76 : 170], 0, -.08, .066, w - .26, h * .64);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .02, .074, .07, h - .18, .014);
      box(M.pot, w * .21, -h / 2 + .13, .078, .12, .13, .024);
      box(M.leaf, w * .21, -h / 2 + .26, .08, .13, .15, .025);
    }
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function door(M, x, z, wall, { rear = false, tower = false, index = 0 } = {}) {
  const angle = rear ? 180 : 0, top = tower ? 1.70 : 1.94;
  local(x, 0, z, angle, () => {
    const wallOffset = rear ? z - wall : wall - z, height = top - .18;
    if (wallOffset < -.04) {
      // Solid dark jambs join the forward interaction door back to its existing wall.
      for (const s of [-1, 1]) box(M.door, s * .405, .18 + height / 2, wallOffset / 2, .07, height, -wallOffset);
      box(M.door, 0, top - .035, wallOffset / 2, .88, .07, -wallOffset);
    }
    for (const s of [-1, 1]) box(M.trim, s * .405, .18 + height / 2, -.01, .07, height, .08);
    box(M.trim, 0, top - .035, -.01, .88, .07, .08);
    box(M.door, 0, .18 + (height - .1) / 2, -.03, .72, height - .1, .06);
    for (const s of [-1, 1]) {
      box(M.post, s * .225, .18 + height * .47, .009, .018, height - .29, .018);
      if (!rear) box(M.glass, s * .15, .18 + height * .69, .009, .17, height * .28, .018);
    }
    box(M.brass, .235, .92, .043, .026, .23, .028);
    for (const yy of [.82, 1.02]) box(M.brass, .235, yy, .023, .026, .025, .048);
    box(M.stone, 0, .04, rear ? .02 : .03, rear ? .89 : .98, .08, rear ? .20 : .38);
    box(M.trim, 0, .12, -.025, .87, .08, rear ? .14 : .25);
    box(M.dark, 0, .164, .005, .64, .008, .13);
    if (!rear) label(M.labels, [0, 40, 256, 35], -.015, .58, .005, .46, .07);
  });
  if (!rear) {
    box(M.dark, x + .58, 1.56, wall + .07, .15, .22, .14);
    box(M.lamp, x + .58, 1.56, wall + .15, .105, .14, .025);
    box(M.dark, x + .58, 1.69, wall + .09, .19, .03, .18);
    box(M.door, x - .58, 1.56, wall + .026, .30, .14, .052);
    label(M.labels, [index * 128, 0, 128, 40], x - .58, 1.56, wall + .056, .28, .11);
  }
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .24, -.26, .12, .045, .045, .24);
      box(M.metal, s * .24, -.17, .027, .045, .22, .054);
    }
    roundedBox(M.trim, 0, 0, .125, .72, .46, .20, .022, soft);
    cylinder(M.metal, -.12, 0, .232, .155, .012, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.12, 0, .242, .064, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = 0; i < 5; i++) box(M.steel, .23, -.14 + i * .07, .235, .15, .023, .014);
    box(M.pipe, .32, -.29, .045, .04, .48, .05);
  });
}

function drain(M, x, back, top) {
  cylinder(M.pipe, x, (top + .16) / 2, back - .07, .033, top - .16, { seg: 8, res: 8 });
  for (let y = .45; y < top; y += 1.1) box(M.metal, x, y, back - .038, .09, .035, .076);
  cylinder(M.pipe, x, .16, back - .12, .033, .16, { axis: 'z', seg: 8, res: 8 });
}

function bins(M, x, back) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * .33;
    box(i ? M.door : M.accent, xx, .215, back - .12, .27, .43, .20);
    box(M.dark, xx, .4475, back - .12, .30, .035, .23);
    label(M.labels, [i * 128, 148, 128, 40], xx, .29, back - .225, .22, .07, '-z');
  }
}

function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .18, z, .055, .36, .26);
    box(M.metal, x + s * width * .36, .51, z - .1, .045, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .39, z - .1 + i * .095, width, .06, .075);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .10, z - .12, width, .07, .035);
}

function ring(material, x, y, z, radius, r = .025) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 12, tube = 4;
  for (let i = 0; i <= seg; i++) for (let k = 0; k <= tube; k++) {
    const a = i * Math.PI * 2 / seg, b = k * Math.PI * 2 / tube;
    positions.push(x + (radius + r * Math.cos(b)) * Math.cos(a), y + (radius + r * Math.cos(b)) * Math.sin(a), z + r * Math.sin(b));
    normals.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)); uvs.push(i / seg, k / tube);
    if (i < seg && k < tube) { const n = i * (tube + 1) + k; indices.push(n, n + 1, n + tube + 2, n, n + tube + 2, n + tube + 1); }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - radius - r, y - radius - r, z - r], max: [x + radius + r, y + radius + r, z + r] } });
}

function bicycle(M, x, z, angle = 0, k = 1) {
  local(x, 0, z, angle, () => {
    const beam = (mat, x1, y1, x2, y2, thick = .035) => {
      const p = box(mat, 0, 0, 0, thick * k, Math.hypot(x2 - x1, y2 - y1) * k, thick * k);
      transform(p, { rotZ: -Math.atan2(x2 - x1, y2 - y1) * 180 / Math.PI,
        move: [(x1 + x2) * k / 2, (y1 + y2) * k / 2, 0] });
    };
    for (const s of [-1, 1]) {
      ring(M.dark, s * .43 * k, .295 * k, 0, .27 * k, .025 * k);
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI / 3;
        beam(M.steel, s * .43 - Math.cos(a) * .245, .295 - Math.sin(a) * .245,
          s * .43 + Math.cos(a) * .245, .295 + Math.sin(a) * .245, .009);
      }
    }
    for (const p of [[-.43, .295, -.19, .68], [-.19, .68, .08, .295], [.08, .295, -.43, .295],
      [-.19, .68, .27, .68], [.27, .68, .08, .295], [.43, .295, .22, .83]]) beam(M.accent, ...p);
    beam(M.metal, -.19, .68, -.23, .79); beam(M.metal, .22, .83, .37, .87);
    box(M.dark, -.24 * k, .80 * k, 0, .23 * k, .055 * k, .12 * k);
    box(M.dark, .36 * k, .87 * k, 0, .05 * k, .035 * k, .27 * k);
    box(M.wood, .43 * k, .72 * k, .035, .22 * k, .18 * k, .16 * k);
    beam(M.metal, .02, .30, -.10, .02, .018);
  });
}

function dockingRail(M, x, z, angle = 0, k = 1) {
  local(x, 0, z, angle, () => {
    const wx = .43 * k;
    for (const s of [-1, 1]) {
      box(M.steel, wx, .035, s * .07, .36, .07, .035);
      box(M.metal, wx + s * .15, .012, 0, .07, .024, .22);
    }
    for (const sx of [-1, 1]) cylinder(M.steel, wx + sx * .16, .205, -.11, .018, .41, { seg: 8, res: 8 });
    cylinder(M.steel, wx, .41, -.11, .018, .32, { axis: 'x', seg: 8, res: 8 });
  });
}

function pump(M, x, z) {
  roundedBox(M.metal, x, .025, z, .23, .05, .17, .018, soft);
  cylinder(M.accent, x, .27, z, .037, .48, { seg: 8, res: 8 });
  cylinder(M.steel, x, .56, z, .018, .17, { seg: 8, res: 8 });
  box(M.dark, x, .66, z, .24, .045, .055);
  box(M.dark, x + .08, .22, z + .025, .022, .36, .023);
  box(M.dark, x + .045, .405, z + .025, .09, .025, .023);
  box(M.brass, x + .08, .055, z + .025, .045, .035, .03);
}

function repairBox(M, x, front, z) {
  // The original wooden repair counter and its bicycle emblem stay in the same street-side position.
  box(M.wood, x, .45, z, .90, .60, .40);
  for (const s of [-1, 1]) box(M.metal, x + s * .32, .075, z, .06, .15, .28);
  box(M.post, x, .765, z, .94, .03, .43);
  box(M.door, x, .44, z + .207, .74, .22, .014);
  label(M.labels, [0, 110, 256, 36], x, .44, z + .218, .70, .17);
  // Restore the original crossed-spanner landmark, standing over the wooden repair counter.
  box(M.metal, x, .86, front + .82, .035, .21, .09);
  for (const angle of [-35, 35]) {
    const first = allParts().length;
    box(M.trim, 0, 0, 0, .06, .51, .028);
    box(M.trim, 0, -.255, 0, .105, .08, .028);
    box(M.trim, 0, .20, 0, .15, .055, .028);
    for (const s of [-1, 1]) box(M.trim, s * .061, .265, 0, .038, .125, .028);
    for (const p of allParts().slice(first)) transform(p, { rotZ: angle, move: [x, 1.16, front + .815 + (angle > 0 ? .035 : 0)] });
  }
}

function shopForm(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function shopRoof(M, f, row) {
  if (!f.B) {
    hip(M, f.cx, f.cz, f.bw + .4, f.bd + .4, 2.63, row.h);
    const z = f.cz - .85, y = 2.63 + .7 * (1 - .85 / ((f.bd + .4) / 2));
    cylinder(M.steel, f.cx + .8, y + .08, z, .075, .22, { seg: 8, res: 8 });
    cylinder(M.roof, f.cx + .8, y + .20, z, .12, .04, { seg: 8, res: 8 });
    return;
  }
  box(M.roof, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.roof, x, 4.95, z, w + .4, d + .4, .7, { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.roof, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  cylinder(M.roof, x, 5.65, z, row.h - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.61, z + d / 2 + .015, .47, .44, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.48 + i * .075, z + d / 2 + .038, .38, .023, .016);
  const tx = f.right - .65, tz = f.cz - .25;
  for (const s of [-1, 1]) box(M.metal, tx + s * .17, 4.31, tz, .045, .10, .38);
  cylinder(M.steel, tx, 4.64, tz, .24, .56, { seg: 10, res: 8 });
  for (const yy of [4.39, 4.89]) cylinder(M.pipe, tx, yy, tz, .252, .03, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.96, tz, .265, .06, { seg: 10, res: 8 });
}

function shopCanopy(M, f) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9, w = f.bw + (f.B ? .45 : .2);
  const z = f.front - (f.B ? .025 : .02) + d / 2, edge = z + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // A restrained striped valance hangs below, retaining the full solid original canopy above it.
  box(M.canopy, f.cx, y - .10, edge - .012, w, .07, .024);
  const count = Math.floor(w / .38);
  for (let i = 0; i < count; i += 2) box(M.trim, f.cx - w / 2 + (i + .5) * w / count,
    y - .10, edge - .005, w / count * .52, .058, .008);
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395, top = sy - .34;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .55, (y + .06 + top) / 2, sz - .02, .04, top - y - .06, .04);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [256, f.B ? 128 : 0, 256, 128], f.cx, sy, sz + .05, 1.57, .66, '+z', 512, 256);
}

export async function makeRental(row) {
  const B = row.h > 4, f = shopForm(row, B), { list: mats, M } = materials(B);
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd);
  shopRoof(M, f, row); shopCanopy(M, f);
  f.wx.forEach(x => window(M, x, 1.155, f.front, f.ww, 1.21, 0, true));
  for (const z of [f.cz - .27 * f.bd, f.cz + .22 * f.bd]) window(M, f.right, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front, .2 * f.bw + .13, .75);
  door(M, row.entrance.x, row.entrance.z, f.front, { index: 1 });
  const rearX = f.cx - .29 * f.bw;
  door(M, rearX, f.back - .08, f.back, { rear: true });
  label(M.labels, [0, 75, 256, 35], rearX, 2.10, f.back - .008, .61, .13, '-z');
  repairBox(M, f.wx[0] - .05, f.front, f.front + .60);
  pump(M, f.left + .24, f.front + .54);
  ac(M, f.left, B ? 2.95 : 1.85, f.cz + .15, -90);
  for (const sx of [-1, 1]) drain(M, f.cx + sx * (f.bw / 2 - .11), f.back, top - .04);
  bins(M, f.cx + .4, f.back);
  plant(M, f.right - .17, f.front + .56, .88);
  bicycle(M, f.wx[1], f.front + .54, 0, .78);
  dockingRail(M, f.wx[1], f.front + .54, 0, .78);
  check(row);
  return { materials: mats, textures: await bundleTextures(), bake: { strength: .15 } };
}

function towerForm(row, B) {
  const cx = row.entrance.x, cz = B ? .075 : 0;
  const bw = B ? 2.354688 : 2.1024, bd = B ? 1.65075 : 1.775;
  const stem = row.h - 2.82;
  return { B, cx, cz, bw, bd, stem, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    pw: B ? 4.41504 : 3.942, pd: B ? 3.13642 : 3.3725,
    rw: B ? 2 * (row.w / 2 + cx - .05) : row.w - .1,
    rd: B ? 2 * (row.d / 2 - cz - .05) : row.d - .1 };
}

function towerHead(M, f, row) {
  const y = f.stem, base = y + .2, top = y + 1.45;
  box(M.trim, f.cx, y + .1, f.cz, f.pw, .2, f.pd);
  const gw = f.pw - .1752, gd = f.pd - .1775;
  box(M.glass, f.cx, (base + top) / 2, f.cz, gw, top - base, gd);
  // The original 6 cm front uprights, plus matching corner bars, remain slender.
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) box(M.trim, f.cx + s * (gw / 2 - .0438), (base + top) / 2,
      f.cz + t * (gd / 2 + .0355), .06, top - base, .06);
    box(M.trim, f.cx, (base + top) / 2, f.cz + s * (gd / 2 + .0355), .06, top - base, .06);
  }
  for (const s of [-1, 1]) {
    const zz = f.cz + s * (gd / 2 + .004), facing = s > 0 ? '+z' : '-z';
    label(M.display, [0, 180, 256, 76], f.cx - gw * .23, base + .32, zz, gw * .36, .36, facing);
    if (f.B) label(M.display, [0, 180, 256, 76], f.cx + gw * .23, base + .32, zz, gw * .32, .33, facing);
  }
  hip(M, f.cx, f.cz, f.rw, f.rd, top, top + .55);
  cylinder(M.roof, f.cx, row.h - .6, f.cz, .035, 1.2, { seg: 8, res: 8 });
}

function annex(M, f, row) {
  const w = 2.94336, d = 2.31105;
  const x = row.w / 2 - .25 - w / 2, z = -row.d / 2 + .25 + d / 2;
  box(M.stone, x, .1, z, w + .15, .16, d + .15);
  box(M.wall, x, 1.13, z, w, 1.90, d);
  box(M.roof, x, 2.145, z, w + .4, .13, d + .4);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (w / 2 + .2), 2.22, z, .1, .28, d + .4);
    box(M.wall, x, 2.22, z + s * (d / 2 + .2), w + .4, .28, .1);
  }
  window(M, x + .48, 1.15, z + d / 2, 1.08, .90, 0, true, true);
  window(M, x + w / 2, 1.17, z, 1.15, .91, 90, true);
  door(M, x + .22, z - d / 2 - .11, z - d / 2, { rear: true, tower: true });
  ac(M, x + w / 2, 1.63, z - .65, 90);
  box(M.steel, x + .35, 2.32, z - .20, .64, .22, .47);
  box(M.roof, x + .35, 2.45, z - .20, .70, .04, .53);
  for (let i = 0; i < 4; i++) box(M.metal, x + .35, 2.255 + i * .037, z + .041, .52, .014, .016);
  plant(M, x + w / 2 - .23, z + d / 2 + .23, .78);
  bins(M, x + w / 2 - .74, z - d / 2);
}

export async function makeOperations(row) {
  const B = row.h > 8.5, f = towerForm(row, B), { list: mats, M } = materials(B);
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.stem) / 2, f.cz, f.bw, f.stem - .18, f.bd);
  towerHead(M, f, row);
  door(M, row.entrance.x, row.entrance.z, f.front, { tower: true });
  roundedBox(M.door, f.cx, 2.175, f.front + .09, 1.0, .75, .09, .018, soft);
  label(M.sign, [0, B ? 128 : 0, 256, 128], f.cx, 2.175, f.front + .14, .94, .66, '+z', 512, 256);
  ac(M, f.left, 2.65, f.cz - .05, -90);
  drain(M, f.cx - f.bw / 2 + .13, f.back, f.stem - .05);
  // A small inset service window keeps the unbroken tower shaft recognisable.
  window(M, f.left, 4.05, f.cz, .62, .78, -90);
  if (B) annex(M, f, row);
  else {
    bench(M, f.left - .45, f.cz + .03, .76);
    bins(M, f.cx + .25, f.back);
  }
  plant(M, f.left + .12, f.front + .44, .85);
  const bx = f.right + (B ? .90 : .49), bz = B ? -row.d / 2 + .25 + 2.31105 + .42 : f.cz + .05;
  bicycle(M, bx, bz, B ? 0 : 90, .76);
  dockingRail(M, bx, bz, B ? 0 : 90, .76);
  check(row);
  return { materials: mats, textures: await bundleTextures(), bake: { strength: .15 } };
}

function check(row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected T09 entrance direction');
  const ps = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...ps.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...ps.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > .00002) {
    throw Error(`T09 exact size axis ${k}: ${min[k]} .. ${max[k]}, expected ${target[k]}`);
  }
  if (Math.abs(min[0] + max[0]) > .00002 || Math.abs(min[2] + max[2]) > .00002 || Math.abs(min[1]) > .000001) {
    throw Error(`T09 must be centred and grounded: ${min} .. ${max}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`T09 point budget: ${points}`);
}
