import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, REGIONS } from './_bundle-bld241-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

// Measured on the four original GLBs, including their offset bodies, overhangs,
// 10 cm canopy posts, 6.5 cm window borders, and 3.5 cm glazing bars.
function form(row) {
  const B = row.short.includes('-b-'), raised = row.short.includes('-06-');
  const cx = row.entrance.x, cz = (raised ? -1.58125 : -.875) + (B ? .1 : 0);
  const bw = row.w - (B ? 1.15 : 1);
  const bd = row.d - (raised ? (B ? 3.9625 : 3.7625) : (B ? 2.55 : 2.35));
  const floor = raised ? 1.25 : .18, top = floor + (B ? 2.95 : 2.6);
  return { B, raised, cx, cz, bw, bd, floor, top,
    left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    canopy: floor + 2.2, canW: row.w - (B ? .15 : 0),
    ww: .115 * bw + .13, wx: [-.37, -.185, .185, .37].map(v => cx + v * bw),
    number: `number${raised ? '06' : '05'}${B ? 'B' : 'A'}`,
  };
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n); n = n.map(v => v / len);
  const side = Math.abs(n[0]) > .8, indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[side ? 2 : 0] / uv, (p[side ? 1 : 2] + p[1] * .12) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(m, key, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = REGIONS[key];
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256, (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function local(x, y, z, angle, build) {
  const first = allParts().length; build();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function beam(mat, a, b, w = .035, d = w) {
  const mid = a.map((v, k) => (v + b[k]) / 2), delta = b.map((v, k) => v - a[k]);
  const p = box(mat, ...mid, w, Math.hypot(...delta), d);
  const rotZ = -Math.atan2(delta[0], delta[1]) * 180 / Math.PI;
  const rotX = Math.atan2(delta[2], Math.hypot(delta[0], delta[1])) * 180 / Math.PI;
  transform(p, { rotZ, rotX, about: mid }); return p;
}

function leaf(mat, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let i = 0; i <= seg; i++) {
      const b = i * Math.PI * 2 / seg, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(v => v / len)); uvs.push(i / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    indices.push(0, 1 + i, 2 + i);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + i;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + i; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hip(M, x, z, w, d, eave, ridge) {
  const xl = x - w / 2, xr = x + w / 2, bz = z - d / 2, fz = z + d / 2;
  const fl = [xl, eave, fz], fr = [xr, eave, fz], bl = [xl, eave, bz], br = [xr, eave, bz];
  const rl = [x - w / 4, ridge, z], rr = [x + w / 4, ridge, z];
  face(M.roof, [fl, fr, rr, rl], 1.7); face(M.roof, [br, bl, rl, rr], 1.7);
  face(M.roof, [bl, fl, rl], 1.7); face(M.roof, [fr, br, rr], 1.7);
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * d / 2, w, .12, .1);
    box(M.slate, x + s * w / 2, eave, z, .1, .12, d);
  }
  box(M.slate, x, ridge - .018, z, w / 2, .036, .06);
}

function roof(M, f, row) {
  const w = f.bw + .5, d = f.bd + .5;
  if (!f.B) hip(M, f.cx, f.cz, w, d, f.top, f.top + .45);
  else {
    // B's original has a true gable, not the A variant's hipped ends.
    const x0 = f.cx - w / 2, x1 = f.cx + w / 2, z0 = f.cz - d / 2, z1 = f.cz + d / 2, r = f.top + .9;
    face(M.roof, [[x0, f.top, z1], [x1, f.top, z1], [x1, r, f.cz], [x0, r, f.cz]], 1.7);
    face(M.roof, [[x1, f.top, z0], [x0, f.top, z0], [x0, r, f.cz], [x1, r, f.cz]], 1.7);
    face(M.slate, [[x0, f.top - .1, z0], [x0, f.top - .1, z1], [x0, f.top, z1], [x0, r, f.cz], [x0, f.top, z0]]);
    face(M.slate, [[x1, f.top - .1, z1], [x1, f.top - .1, z0], [x1, f.top, z0], [x1, r, f.cz], [x1, f.top, z1]]);
    for (const s of [-1, 1]) box(M.slate, f.cx, f.top - .05, f.cz + s * d / 2, w, .12, .09);
    cylinder(M.slate, f.cx, r + .025, f.cz, .05, w, { axis: 'x', seg: 6, res: 20 });
  }
  if (f.B) {
    const x = f.cx - .3 * f.bw, z = f.cz + .2;
    box(M.stone, x, 3.82, z, 1.3, .16, 1.3);
    box(M.wall, x, 4.575, z, 1.15, 1.35, 1.15);
    hip(M, x, z, 1.55, 1.55, 5.25, row.h);
    for (const s of [-1, 1]) {
      box(M.trim, x + s * .535, 4.575, z + .58, .07, 1.32, .045);
      box(M.trim, x + s * .535, 4.575, z - .58, .07, 1.32, .045);
    }
    local(x, 0, z + .588, 0, () => {
      cylinder(M.brass, 0, 4.6, .018, .365, .036, { axis: 'z', seg: 20, res: 10 });
      cylinder(M.trim, 0, 4.6, .042, .33, .02, { axis: 'z', seg: 20, res: 10 });
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, cx = Math.sin(a) * .27, yy = 4.6 + Math.cos(a) * .27;
        const p = box(M.door, cx, yy, .058, .015, i % 3 ? .036 : .06, .009);
        transform(p, { rotZ: -i * 30, about: [cx, yy, .058] });
      }
      beam(M.door, [0, 4.6, .069], [0, 4.83, .069], .019);
      beam(M.door, [0, 4.6, .073], [.15, 4.52, .073], .022);
      cylinder(M.brass, 0, 4.6, .083, .035, .015, { axis: 'z', seg: 8, res: 10 });
    });
  } else {
    // The low, wide original vent is supported by a curb; never a floating chimney.
    const z = f.cz - (f.raised ? 1.55 : .4), low = f.raised ? 4.1 : 3.5, high = f.raised ? 4.28 : row.h;
    const support = f.raised ? 3.96 : 3.1;
    if (f.raised) box(M.slate, f.cx, (support + low) / 2, z, .82, low - support, .54);
    else {
      for (const s of [-1, 1]) for (const t of [-1, 1]) box(M.metal, f.cx + s * .32, (support + low) / 2, z + t * .18, .045, low - support, .045);
      box(M.metal, f.cx, low - .02, z, .86, .04, .56);
    }
    roundedBox(M.trim, f.cx, (low + high) / 2, z, .9, high - low, .585, .018, soft);
    for (let i = 0; i < 4; i++) box(M.pipe, f.cx, low + .045 + i * (high - low - .09) / 3, z + .3, .72, .021, .018);
    box(M.trim, f.cx, high - .018, z, .94, .036, .62);
  }
}

function pane(M, x, y, z, w, h, angle = 0, display = 0) {
  local(x, y, z, angle, () => {
    const iw = w - .13, ih = h - .13;
    // Opaque, flat green glass exactly follows the original; each frame is offset.
    box(M.glass, 0, 0, .077, iw, ih, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, iw, .065, .075);
    }
    box(M.trim, 0, 0, .103, .035, ih, .024);
    box(M.trim, 0, -.0475, .103, iw, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    for (const s of [-1, 1]) box(M.curtain, s * (iw / 2 - .035), .03, .100, .055, ih - .08, .006);
    if (display === 1) {
      box(M.wood, 0, -.39, .102, iw - .1, .04, .008);
      for (let i = 0; i < 3; i++) {
        box(i % 2 ? M.sky : M.clay, -.27 * iw + i * .25 * iw, -.27 + i % 2 * .02, .101, .09, .2 + i % 2 * .04, .008);
        box(M.trim, -.27 * iw + i * .25 * iw, -.22, .107, .06, .012, .004);
      }
    } else if (display === 2) {
      box(M.wood, iw * .22, -.43, .102, .17, .13, .009);
      cylinder(M.leaf, iw * .22, -.29, .107, .087, .012, { axis: 'z', seg: 8, res: 10 });
      box(M.trim, -.2 * iw, .17, .100, .19, .28, .008);
      box(M.sky, -.2 * iw, .20, .107, .135, .1, .004);
    }
  });
}

function canopy(M, f, row) {
  const z = f.front + 1.05, front = z + 1;
  box(M.canopy, f.cx, f.canopy + .065, z, f.canW, .13, 2);
  box(M.canopyDark, f.cx, f.canopy - .028, front - .075, f.canW - .1, .056, .08);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.canW / 2 - .1);
    box(M.post, x, f.canopy / 2, front - .1, .1, f.canopy, .1);
    beam(M.post, [x, f.canopy - .3, front - .1], [x, f.canopy - .03, front - .48], .045);
  }
  const stripes = Math.floor(f.canW / .55);
  for (let i = 0; i < stripes; i++) box(M.trim, f.cx - f.canW / 2 + (i + .5) * f.canW / stripes, f.canopy + .066, front - .006, .025, .088, .012);
  for (const x of f.wx) {
    box(M.post, x, f.canopy + .02, f.front + .015, .06, .08, .17);
    box(M.metal, x, f.canopy - .032, f.front + .62, .06, .064, .09);
    box(M.light, x, f.canopy - .09, f.front + .62, .28, .055, .13);
  }
  if (f.B) {
    const x = f.left - .1, back = -row.d / 2, end = f.front + .5, d = end - back;
    box(M.canopy, x, f.canopy + .065, (back + end) / 2, 1.1, .13, d);
    for (const dx of [-.45, .45]) for (const zz of [back + .1, end - .1]) {
      box(M.post, x + dx, f.canopy / 2, zz, .1, f.canopy, .1);
    }
  }
  // Retain the original standing sign's location and full 1.8 x .75 panel.
  const sy = f.floor + 2.245, sz = f.front + .38;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .67, sy + .17, f.front + .19, .045, .05, .38);
  roundedBox(M.door, f.cx, sy, sz, 1.8, .75, .09, .018, soft);
  for (const s of [-1, 1]) box(M.brass, f.cx + s * .84, sy, sz + .049, .018, .65, .012);
  const band = (f.raised ? 2 : 0) + (f.B ? 1 : 0);
  const name = decal(M.sign, f.cx, f.canopy + .265, sz + .051, 1.69, .24, '+z');
  name.uvs = [0, (band + 1) / 4, 1, (band + 1) / 4, 1, band / 4, 0, band / 4];
  atlas(M.info, 'train', f.cx, sy - .18, sz + .052, .54, .2);
}

function frontDoor(M, f, row) {
  const x = row.entrance.x, z = f.front, y = f.floor;
  // The supplied interaction point lies 15 cm (05) / 4.75 cm (06) outside
  // the catalog bounds. Keep its x axis and +z approach, and the original recessed leaf.
  box(M.door, x, y + .825, z + .145, .95, 1.65, .06);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .5225, y + .885, z + .0175, .065, 1.77, .065);
    box(M.trim, x + s * .5225, y + .885, z + .08, .065, 1.77, .08);
    box(M.glass, x + s * .23, y + 1.17, z + .182, .285, .62, .014);
  }
  box(M.trim, x, y + 1.7375, z + .08, .98, .065, .08);
  for (const dx of [-.29, 0, .29]) box(M.brass, x + dx, y + .825, z + .186, .018, 1.43, .012);
  box(M.brass, x, y + .79, z + .21, .77, .035, .025);
  box(M.brass, x + .28, y + .84, z + .24, .025, .18, .04);
  atlas(M.info, 'entrance', x - .15, y + .38, z + .181, .34, .14);
  box(M.stone, x, y - .035, z + .19, 1.04, .07, .35);
  box(M.dark, x, y + .005, z + .23, .71, .01, .21);
  if (!f.raised) {
    for (let i = 0; i < 2; i++) box(M.stone, x, .04 + i * .06, z + .30 - i * .12, .95, .08, .28);
  }
  for (const dx of [-.77, .77]) {
    box(M.metal, x + dx, y + 1.62, z + .065, .13, .23, .13);
    roundedBox(M.light, x + dx, y + 1.62, z + .145, .105, .16, .04, .012, soft);
    box(M.door, x + dx, y + 1.755, z + .1, .18, .04, .2);
  }
  box(M.door, x - .77, y + 1.88, z + .023, .37, .18, .046);
  atlas(M.info, f.number, x - .77, y + 1.88, z + .05, .34, .15);
  for (const [dx, key] of [[-.83, 'timetable'], [.83, 'route']]) {
    box(M.door, x + dx, y + .95, z + .032, .41, .63, .064);
    atlas(M.info, key, x + dx, y + .95, z + .069, .36, .57);
  }
}

function elevatedAccess(M, f, row) {
  if (!f.raised) return;
  // Original seven treads and 23 cm pilotis, with a narrow landing to join the door.
  for (const s of [-1, 1]) for (const zz of [-.35, .35]) {
    box(M.stone, f.cx + s * f.bw * .4, .625, f.cz + zz * f.bd, .23, 1.25, .23);
  }
  const end = row.d / 2, start = end - 1.285;
  for (let i = 0; i < 7; i++) {
    const cy = .0967857 + i * .1785714, z = end - .1025 - i * .18;
    box(M.stone, f.cx, cy, z, 1.1, .1935714, .205);
    box(M.trim, f.cx, cy + .098, z + .08, 1.08, .012, .028);
  }
  const front = start + .06;
  box(M.stone, f.cx, 1.17, (f.front + front) / 2, 1.1, .16, front - f.front);
  for (const s of [-1, 1]) {
    const x = f.cx + s * .49;
    box(M.metal, x, .625, front - .12, .07, 1.25, .07);
    for (const zz of [f.front + .4, front - .09]) box(M.metal, x, 1.62, zz, .035, .74, .035);
    beam(M.metal, [x, 2, f.front + .23], [x, 2, front - .04], .04);
    for (const i of [0, 3, 6]) {
      const z = end - .1025 - i * .18;
      box(M.metal, x, .19357 + i * .1785714 + .36, z, .035, .72, .035);
    }
    beam(M.metal, [x, .92, end - .10], [x, 1.99, end - 1.18], .04);
    beam(M.metal, [x, .10, end - .10], [x, 1.17, end - 1.18], .055, .11);
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .48, .22, z, .055, .44, .35);
    box(M.metal, x + s * .48, .60, z - .14, .045, .52, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .45, z - .13 + i * .12, 1.35, .065, .10);
  for (let i = 0; i < 2; i++) box(M.wood, x, .64 + i * .13, z - .15, 1.35, .105, .04);
  for (const s of [-1, 1]) box(M.metal, x + s * .55, .62, z, .035, .035, .34);
}

function planter(M, x, z, s = 1) {
  cylinder(M.clay, x, .14 * s, z, .19 * s, .28 * s, { seg: 8, res: 10 });
  cylinder(M.trim, x, .28 * s, z, .203 * s, .04 * s, { seg: 8, res: 10 });
  cylinder(M.soil, x, .303 * s, z, .17 * s, .009, { seg: 8, res: 10 });
  box(M.wood, x, .44 * s, z, .025, .28 * s, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .075 * s, (.44 + i * .06) * s, z + Math.sin(a) * .075 * s,
      .125 * s, .105 * s, .105 * s);
  }
}

function rearDoor(M, f) {
  const x = f.cx + f.bw * .20, y = f.floor;
  local(x, y, f.back, 180, () => {
    box(M.door, 0, .76, .068, .71, 1.52, .07);
    for (const s of [-1, 1]) box(M.trim, s * .39, .81, .05, .07, 1.62, .10);
    box(M.trim, 0, 1.585, .05, .85, .07, .10);
    box(M.glass, 0, 1.16, .108, .43, .38, .014);
    box(M.brass, .25, .77, .13, .025, .15, .04);
    box(M.stone, 0, -.06, .11, .93, .12, .22);
    atlas(M.info, 'staff', 0, .49, .109, .37, .16);
    box(M.door, 0, 1.82, .05, .28, .11, .10);
    box(M.light, 0, 1.81, .108, .22, .055, .016);
    if (f.raised) {
      for (const s of [-1, 1]) box(M.metal, s * .3, -y / 2, .17, .03, y, .035);
      for (let i = 0; i < 5; i++) box(M.metal, 0, -y + .12 + i * .24, .17, .62, .03, .035);
    }
  });
}

function utilities(M, f) {
  const y = f.floor + 1.9, x = f.cx - f.bw * .15;
  local(x, y, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .3, -.29, .11, .04, .05, .22);
      box(M.metal, s * .3, -.19, .02, .04, .24, .04);
    }
    roundedBox(M.trim, 0, 0, .1, .92, .5, .19, .025, soft);
    cylinder(M.pipe, -.19, 0, .204, .175, .018, { axis: 'z', seg: 12, res: 10 });
    cylinder(M.metal, -.19, 0, .218, .055, .014, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.19, i * .052, .225, .29, .012, .01);
    for (let i = 0; i < 5; i++) box(M.pipe, .26, -.14 + i * .07, .203, .21, .018, .012);
    box(M.trim, .49, -.35, .035, .035, .63, .04);
  });
  for (const s of [-1, 1]) {
    const xx = f.cx + s * (f.bw / 2 - .14), z = f.back - .06, top = f.top - .03;
    cylinder(M.pipe, xx, (top + .12) / 2, z, .034, top - .12, { seg: 8, res: 10 });
    cylinder(M.pipe, xx, top, f.back - .15, .034, .18, { axis: 'z', seg: 8, res: 10 });
    cylinder(M.pipe, xx, .12, f.back - .10, .034, .08, { axis: 'z', seg: 8, res: 10 });
    for (let yy = .4; yy < top; yy += 1.15) box(M.metal, xx, yy, f.back - .038, .095, .035, .076);
  }
  for (let i = 0; i < 2; i++) {
    const xx = f.left + .5 + i * .38;
    box(i ? M.canopy : M.door, xx, .24, f.back - .115, .3, .48, .20);
    box(M.metal, xx, .49, f.back - .115, .33, .04, .22);
    atlas(M.info, 'recycle', xx, .30, f.back - .221, .22, .1, '-z');
  }
  // Meter, cable and bracket are all connected to the original back wall.
  box(M.metal, f.right - .72, f.floor + .78, f.back - .055, .28, .37, .11);
  box(M.sky, f.right - .72, f.floor + .83, f.back - .118, .17, .09, .016);
  box(M.pipe, f.right - .72, f.floor + .32, f.back - .035, .025, .55, .04);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld241-${name}`, color, ...extra }) - 1;
  add('wall', f.B ? [.9, .81, .62, 1] : [.91, .84, .66, 1]);
  add('trim', [.947, .871, .708, 1]); add('stone', rgb(P.sand, .74));
  add('brick', [1, 1, 1, 1], { texture: 4 });
  add('roof', [.143, .209, .237, 1], { texture: 3 }); add('slate', [.122, .178, .202, 1]);
  add('canopy', f.B ? [.27, .385, .155, 1] : [.283, .366, .181, 1]);
  add('canopyDark', [.20, .29, .13, 1]); add('post', [.617, .402, .165, 1]);
  add('door', f.B ? [.12, .265, .235, 1] : [.138, .262, .227, 1]);
  add('glass', [.347, .624, .558, 1]); add('curtain', rgb(f.B ? P.peach : P.butter, .92));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brass', rgb(P.brass, .7));
  add('metal', rgb(P.charcoal, .45)); add('steel', rgb(P.steel, .60)); add('pipe', rgb(P.teal, .48));
  add('dark', rgb(P.charcoal, .34)); add('light', rgb(P.butter));
  add('clay', rgb(P.clay, .83)); add('sky', rgb(P.sky, .72));
  add('soil', rgb(P.charcoal, .26)); add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .57));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('info', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, f.floor - .08, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (f.floor + f.top) / 2, f.cz, f.bw, f.top - f.floor, f.bd);
  // Brick is confined to the skirt; all large walls keep a clean, flat warm colour.
  box(M.brick, f.cx, f.floor + .12, f.cz, f.bw + .014, .24, f.bd + .014, { uv: 1.8 });
  for (const s of [-1, 1]) for (const z of [f.back, f.front]) box(M.trim, f.cx + s * (f.bw / 2 - .055), (f.floor + f.top) / 2, z, .11, f.top - f.floor, .04);
  roof(M, f, row); canopy(M, f, row);
  f.wx.forEach((x, i) => pane(M, x, f.floor + 1.29, f.front, f.ww, 1.48, 0, i % 2 + 1));
  for (const [z, a] of [[f.cz - .19 * f.bd, 90], [f.cz + .23 * f.bd, 90]]) pane(M, f.right, f.floor + 1.38, z, .82, 1.12, a, 2);
  pane(M, f.cx - f.bw * .34, f.floor + 1.39, f.back, .88, .91, 180);
  pane(M, f.cx + f.bw * .37, f.floor + 1.52, f.back, .7, .72, 180);
  frontDoor(M, f, row); elevatedAccess(M, f, row); rearDoor(M, f); utilities(M, f);
  bench(M, f.cx + f.bw * .26, f.front + .65);
  planter(M, f.left + .34, f.front + .51, f.B ? 1.1 : 1);
  planter(M, f.right - .32, f.front + .51, .85);
  const tx = f.cx - f.bw * .245, tz = f.front + .65;
  for (const s of [-1, 1]) box(M.post, tx + s * .28, .69, tz, .045, 1.38, .055);
  roundedBox(M.door, tx, .96, tz, .69, .84, .075, .018, soft);
  atlas(M.info, f.B ? 'route' : 'timetable', tx, .96, tz + .043, .60, .75);
  box(M.canopy, tx, 1.405, tz, .79, .05, .22);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
