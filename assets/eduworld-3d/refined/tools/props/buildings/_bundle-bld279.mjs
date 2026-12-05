import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld279-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Start from reviewed bld202's plan, preserving C21's measured roof/canopy envelope.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.3225;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.145);
  return { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: { x: cx - .25 * bw, z: cz - .2 * bd, w: .36 * bw, d: .55 * bd } };
}

function face(material, vertices, repeat = 1.6) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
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

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(v => v / len)); uvs.push(j / seg, ring / 4);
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
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .83, vy = e + (H - e) * (1 - .83 / hd);
  cylinder(M.steel, x + f.bw * .25, vy + .07, vz, .07, .22, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .25, vy + .2, vz, .12, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // The roof stays dark slate, bordered by the original thin cream parapet.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 4.22, r.z, r.w + .15, .16, r.d + .15);
  box(M.wall, r.x, 4.625, r.z, r.w, .65, r.d);
  prism(M.roof, M.slate, r.x, 4.95, r.z, r.w + .4, r.d + .4, .7,
    { ridge: 'x', slab: .11, uv: 1.6, res: 0 });
  for (const s of [-1, 1]) box(M.slate, r.x, 4.895, r.z + s * (r.d / 2 + .2), r.w + .4, .11, .09);
  cylinder(M.slate, r.x, 5.65, r.z, H - 5.65, r.w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, r.x, 4.6, r.z + r.d / 2 + .016, .48, .5, .032);
  for (const s of [-1, 1]) box(M.trim, r.x + s * .26, 4.6, r.z + r.d / 2 + .024, .04, .55, .048);
  box(M.brass, r.x + .16, 4.6, r.z + r.d / 2 + .047, .025, .07, .025);
  const x = f.right - .64, z = f.cz - .25;
  for (const s of [-1, 1]) box(M.metal, x + s * .17, 4.32, z, .045, .12, .38);
  cylinder(M.steel, x, 4.65, z, .25, .55, { seg: 10, res: 8 });
  for (const yy of [4.42, 4.87]) cylinder(M.pipe, x, yy, z, .263, .03, { seg: 10, res: 8 });
  cylinder(M.steel, x, 4.96, z, .27, .06, { seg: 10, res: 8 });
  box(M.pipe, x + .3, 4.5, z, .12, .04, .04);
  box(M.pipe, x + .34, 4.39, z, .04, .24, .04);
}

function display(M, width, variant) {
  const colors = [M.mint, M.lilac, M.clay, M.sky, M.butter];
  box(M.wood, 0, -.31, .084, width, .035, .045);
  if (variant === 0) {
    // Ribboned sample gifts and a little framed event mood board.
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29, h = .22 + i % 2 * .08;
      box(colors[i], x, -.29 + h / 2, .083, width * .22, h, .024);
      box(M.trim, x, -.29 + h / 2, .1, .025, h, .008);
      box(M.trim, x, -.29 + h * .67, .103, width * .22, .022, .008);
    }
    box(M.wood, 0, .22, .08, width * .73, .31, .03);
    box(M.cream, 0, .22, .1, width * .66, .25, .008);
    for (let i = 0; i < 3; i++) box(colors[i + 1], (i - 1) * width * .19, .22, .107, width * .14, .17, .006);
  } else {
    box(M.metal, -.19 * width, -.1, .078, width * .42, .3, .026);
    box(M.sky, -.19 * width, -.09, .096, width * .34, .21, .012);
    box(M.metal, -.19 * width, -.27, .08, .045, .06, .028);
    for (let i = 0; i < 3; i++) {
      const x = width * (.08 + i * .11);
      box(colors[i], x, -.14, .082, width * .08, .31, .025);
      box(M.cream, x, -.06, .101, width * .045, .026, .007);
    }
    box(M.wood, 0, .18, .084, width, .035, .045);
    for (let i = 0; i < 3; i++) {
      box(colors[i + 2], (i - 1) * width * .27, .31, .079, width * .19, .22, .03);
      box(M.cream, (i - 1) * width * .27, .32, .101, width * .13, .12, .009);
    }
  }
}

function window(M, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    // Flat opaque jade glass retains the original colour; furnishings are shallow silhouettes.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (scene >= 0) display(M, w - .2, scene);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .015, .072, .065, h - .17, .012);
      box(M.pot, w * .22, -h / 2 + .13, .077, .13, .13, .025);
      foliage(M.leaf, w * .22, -h / 2 + .25, .083, .09, .105, .018);
    }
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2, edge = z + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // Three disjoint rectangles retain the wrap without coplanar slab overlaps.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const clothFront = edge + (B ? -.012 : .010);
  box(M.canopy, f.cx, y - .1, clothFront - .012, w, .07, .024);
  box(M.canopy, f.cx, y - .1425, clothFront, w, .015, .01);
  const n = Math.floor(w / .38);
  for (let i = 0; i < n; i += 2) {
    decal(M.trim, f.cx - w / 2 + (i + .5) * w / n, y - .1, clothFront + .002, w / n * .52, .06, '+z');
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395, bottom = y + .065, top = sy - .27;
  for (const s of [-1, 1]) {
    box(M.metal, f.cx + s * .57, (bottom + top) / 2, sz, .035, top - bottom, .035);
    box(M.metal, f.cx + s * .57, sy - .26, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [0, B ? 128 : 0, 512, 128], f.cx, sy, sz + .051, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C21 entrance must face +z');
  const bottom = .18, top = f.B ? 2.07 : 1.9, height = top - bottom, depth = z - f.front;
  // Returned jambs connect the original facade to the exact catalog entrance marker.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .01, .07, height, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .06);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + height * .68, z + .009, .23, height * .32, .018);
    box(M.brass, x + s * .285, bottom + height / 2, z + .02, .016, height - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .049, .03, .23, .027);
  for (const yy of [.88, 1.08]) box(M.brass, x + .285, yy, z + .03, .03, .018, .05);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.metal, x, .155, z - .015, .66, .012, .17);
  box(M.trim, x, .171, z - .025, .8, .018, .09);
  label(M.labels, [0, 38, 256, 36], x - .055, .63, z + .004, .47, .08);
  const lx = x + .55;
  box(M.metal, x + .48, 1.62, z - .075, .11, .055, .06);
  box(M.metal, lx, 1.62, z - .075, .14, .2, .15);
  box(M.lamp, lx, 1.62, z + .009, .098, .125, .018);
  box(M.metal, lx, 1.735, z - .06, .19, .03, .18);
  box(M.signEdge, x - .6, 1.73, f.front + .023, .31, .12, .046);
  label(M.labels, [f.B ? 128 : 0, 0, 128, 36], x - .6, 1.73, f.front + .052, .29, .1);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .1, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .035, .08, 1.57, .1);
    box(M.trim, 0, 1.71, .035, .81, .08, .1);
    for (const s of [-1, 0, 1]) box(M.brass, s * .2, .905, .143, .018, 1.25, .012);
    box(M.brass, .2, .93, .174, .028, .16, .04);
    box(M.stone, 0, .045, .115, .88, .09, .23);
    box(M.trim, 0, .135, .08, .76, .09, .16);
    label(M.labels, [0, 75, 256, 29], 0, 1.9, .008, .58, .13);
    box(M.metal, -.55, 1.73, .045, .18, .2, .09);
    box(M.lamp, -.55, 1.73, .098, .12, .12, .016);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .26 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .281 * scale, z, .126 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .39 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale, (.44 + i * .055) * scale,
      z + Math.sin(a) * .05 * scale, .13 * scale, .14 * scale, .11 * scale);
  }
}

function bench(M, x, z, width = .94) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.metal, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, width, .075, .035);
}

function welcomeCabinet(M, f) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  // Original brown metre-wide cabinet and crossed cream ribbons remain recognisable.
  for (const s of [-1, 1]) box(M.metal, x + s * .37, .065, z, .07, .13, .32);
  box(M.wood, x, .43, z, 1, .66, .45);
  box(M.post, x, .78, z, 1.025, .04, .47);
  for (const s of [-1, 1]) box(M.post, x + s * .465, .43, z + .233, .035, .59, .02);
  box(M.post, x, .43, z + .233, .025, .59, .02);
  label(M.labels, [0, 106, 256, 68], x, .47, z + .249, .82, .25);
  for (const s of [-1, 1]) {
    const p = box(M.trim, x - .27, .96, z + .24, .055, .48, .02);
    transform(p, { rotZ: s * 30, about: [x - .27, .96, z + .24] });
  }
  box(M.post, x + .23, .86, z, .37, .12, .23);
  for (let i = 0; i < 3; i++) {
    box([M.lilac, M.mint, M.clay][i], x + .13 + i * .1, .98, z - .02, .083, .22, .04);
    box(M.cream, x + .13 + i * .1, 1.0, z + .006, .057, .11, .008);
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.8 : 1.9, x = f.cx + .15 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .27, y - .25, back - .1, .035, .035, .2);
    box(M.metal, x + s * .27, y - .17, back - .025, .035, .18, .05);
  }
  roundedBox(M.trim, x, y, back - .105, .77, .46, .18, .025, soft);
  cylinder(M.metal, x - .14, y, back - .205, .153, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .14, y, back - .219, .053, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .14, y + i * .05, back - .229, .25, .011, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .16, .015, .012);
  box(M.trim, x + .44, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .05, f.bw, .07, .09);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.metal, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = back - .13;
    box(i ? M.leafLight : M.signEdge, bx, .23, bz, .29, .46, .19);
    box(M.metal, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 175, 128, 31], bx, .3, bz - .103, .21, .08, '-z');
  }
}

function eventFinishing(M, f) {
  if (!f.B) {
    // Two short strings hang from the solid canopy, clear of the doorway.
    const edge = f.front + .88, y = 1.925;
    for (const x of f.wx) {
      const width = f.ww * .78;
      for (const s of [-1, 1]) box(M.metal, x + s * width / 2, 1.94, edge - .035, .014, .04, .014);
      box(M.brass, x, y, edge - .035, width, .012, .012);
      for (let i = 0; i < 5; i++) {
        const xx = x + (i - 2) * width / 5, z = edge - .027;
        face([M.mint, M.butter, M.clay, M.lilac, M.sky][i],
          [[xx - .052, y - .006, z], [xx, y - .105, z], [xx + .052, y - .006, z]]);
      }
    }
    return;
  }
  // Brackets return to the wall; boxes stay below the original upper window sills.
  for (let index = 0; index < 2; index++) {
    const x = f.wx[index], y = 3.0, z = f.front + .18, width = .76;
    for (const s of [-1, 1]) {
      box(M.metal, x + s * width * .34, y - .09, f.front + .105, .035, .035, .21);
      box(M.metal, x + s * width * .34, y - .04, f.front + .025, .035, .13, .05);
    }
    box(index ? M.pot : M.signEdge, x, y, z, width, .15, .23);
    box(M.soil, x, y + .078, z, width - .05, .012, .18);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * width * .28;
      box(M.leaf, xx, y + .13, z, .018, .13, .018);
      foliage(i % 2 ? M.leafLight : M.leaf, xx, y + .15, z, .1, .06, .07);
      roundedBox(index ? M.butter : M.lilac, xx, y + .23, z, .075, .055, .075, .018, soft);
    }
  }
}

export default async function make(row) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1], { texture: 2 });
  add('glass', [.3467, .624, .5583, 1]); add('door', B ? [.10, .205, .26, 1] : [.1384, .2623, .227, 1]);
  add('signEdge', B ? [.10, .19, .255, 1] : [.1384, .2623, .227, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 4 });
  add('metal', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('soil', rgba(P.warmGrey, .26));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  for (const c of ['mint', 'sky', 'lilac', 'clay', 'butter']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  const top = B ? 4.13 : 2.63;
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0, i);
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, 0);
  entrance(M, f, row); rearDoor(M, f); utilities(M, f); welcomeCabinet(M, f);
  bench(M, f.cx + f.bw * .30, f.front + .57, B ? 1.1 : .94);
  plant(M, f.cx + .75, f.front + .38, .82);
  plant(M, f.left + .28, f.front + .39, .78);
  // A small notice case is attached to the otherwise blank left wall.
  box(M.wood, f.left - .025, 1.4, f.cz + .2, .05, .62, .56);
  label(M.labels, [0, 106, 256, 68], f.left - .057, 1.48, f.cz + .2, .5, .23, '-x');
  label(M.labels, [0, 211, 256, 45], f.left - .058, 1.23, f.cz + .2, .5, .1, '-x');
  eventFinishing(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
