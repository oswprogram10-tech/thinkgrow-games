import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld263-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };
const normal = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l); };

// Start with the reviewed bld202 form(row, B). All four C08 sources have
// these same measured offsets, overhangs, window spacings and rooftop proportions.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  const f = { bw, bd, cx, cz, wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd] };
  Object.assign(f, { left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2 });
  if (B) Object.assign(f, { uw: .2 * bw + .13, room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] });
  return f;
}

function face(mat, vertices, uv = 1) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((q, i) => q - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] / uv, (p[2] + p[1]) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function ellipsoid(mat, x, y, z, rx, ry, rz, seg = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, facing, make) {
  const first = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}

// The originals are closed shops. Openings here form shallow display recesses;
// there is no added facade or wall over a source cut-away.
function wall(M, axis, fixed, lo, hi, y0, y1, holes = []) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], openings = holes.filter(h => h.y0 < b && h.y1 > a).sort((a, b) => a.lo - b.lo);
    let l = lo;
    for (const h of [...openings, { lo: hi, hi }]) {
      const r = Math.min(hi, h.lo);
      if (r > l + 1e-6) {
        // A few cells on large panels prevent contact at the corner vertices
        // from shading the entire blank wall. The plaster itself stays flat.
        const res = r - l > 2.4 && b - a > 1.35 ? 1.05 : 0;
        if (axis === 'z') box(M.wall, (l + r) / 2, (a + b) / 2, fixed, r - l, b - a, .16, { res });
        else box(M.wall, fixed, (a + b) / 2, (l + r) / 2, .16, b - a, r - l, { res });
      }
      l = Math.max(l, h.hi);
    }
  }
}

function hipRoof(M, f, height) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, height, z], rr = [x + hw / 2, height, z];
  face(M.roof, [fl, fr, rr, rl], 1.6); face(M.roof, [br, bl, rl, rr], 1.6);
  face(M.roof, [bl, fl, rl], 1.6); face(M.roof, [fr, br, rr], 1.6);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roofEdge, x, height - .018, z, hw, .036, .065);
  // The small rear vent emerges from its slope, below the inherited ridge.
  const vz = z - hd * .57, roofY = e + (height - e) * .43;
  cylinder(M.steel, x + .55, roofY + .09, vz, .07, .22, { seg: 8, res: 8 });
  cylinder(M.roofEdge, x + .55, roofY + .22, vz, .13, .045, { seg: 8, res: 8 });
}

function terrace(M, f, height) {
  box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.parapet, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.parapet, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, b = z - rd / 2, fr = z + rd / 2;
  face(M.roof, [[xl, e, fr], [xr, e, fr], [xr, ridge, z], [xl, ridge, z]], 1.6);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, ridge, z], [xr, ridge, z]], 1.6);
  face(M.roofEdge, [[xl, e, b], [xl, 4.85, b], [xl, 4.85, fr], [xl, e, fr], [xl, ridge, z]]);
  face(M.roofEdge, [[xr, e, fr], [xr, 4.85, fr], [xr, 4.85, b], [xr, e, b], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roofEdge, x, ridge, z, height - ridge, rw, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.59, z + d / 2 + .014, .5, .47, .028);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.46 + i * .08, z + d / 2 + .039, .4, .025, .015);
  // Compact water tank and a low, wide ventilation unit on the original deck.
  const tx = f.cx + f.bw * .27, tz = f.cz - .35;
  box(M.dark, tx, 4.31, tz, .54, .1, .54);
  cylinder(M.steel, tx, 4.63, tz, .23, .54, { seg: 10, res: 8 });
  for (const yy of [4.4, 4.85]) cylinder(M.pipe, tx, yy, tz, .239, .03, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.925, tz, .25, .05, { seg: 10, res: 8 });
  box(M.pipe, tx + .29, 4.39, tz, .12, .04, .04);
  box(M.pipe, tx + .34, 4.33, tz, .04, .15, .04);
  box(M.steel, f.cx + .23, 4.35, f.front - .44, .55, .18, .37);
  box(M.roofEdge, f.cx + .23, 4.46, f.front - .44, .62, .04, .44);
}

function bottle(M, x, base, z, mat, w = .13, h = .22, tall = false) {
  roundedBox(mat, x, base + h / 2, z, w, h, .075, .02, soft);
  box(M.brass, x, base + h + .026, z, w * .48, .052, .052);
  box(M.cream, x, base + h * .49, z + .043, w * .62, h * .34, .01);
  if (tall) box(M.brass, x + .025, base + h + .066, z, .095, .024, .035);
}

function massageDisplay(M, width, alternate, B) {
  const colors = B ? [M.lilac, M.sky, M.cream] : [M.peach, M.sage, M.cream];
  for (const yy of [-.32, .12]) box(M.wood, 0, yy, .012, width, .035, .15);
  if (!alternate) {
    for (let i = 0; i < 3; i++) {
      const xx = (i - 1) * width * .26;
      roundedBox(colors[i], xx, -.235, .018, width * .23, .13, .13, .025, soft);
      roundedBox(colors[(i + 1) % 3], xx, -.11, .018, width * .23, .11, .13, .025, soft);
      box(M.cream, xx, -.17, .09, .035, .23, .009);
    }
    for (let i = 0; i < 3; i++) bottle(M, (i - 1) * width * .25, .14, .012, i === 1 ? M.amber : M.sage, .11, .18, true);
  } else {
    for (const s of [-1, 1]) bottle(M, s * width * .23, -.3, .01, s < 0 ? M.amber : M.lilac, .14, .23);
    cylinder(M.trim, 0, -.238, .01, .065, .13, { seg: 8, res: 8 });
    for (let i = 0; i < 3; i++) roundedBox(colors[i], (i - 1) * width * .25, .22, .01, width * .22, .15, .13, .025, soft);
  }
}

function perfumeDisplay(M, width, alternate, B) {
  const colors = B ? [M.lilac, M.amber, M.sky] : [M.peach, M.amber, M.sage];
  for (const yy of [-.32, .13]) box(M.wood, 0, yy, .008, width, .035, .16);
  for (let level = 0; level < 2; level++) for (let i = 0; i < 3; i++) {
    const xx = (i - 1) * width * .27, yy = level ? .15 : -.3;
    const height = .17 + ((i + level + (alternate ? 1 : 0)) % 3) * .035;
    bottle(M, xx, yy, .015, colors[(i + level) % 3], width * .115, height);
  }
  // Blotter cards distinguish the larger consultation shop's display.
  if (B) for (const s of [-1, 1]) {
    const p = box(M.cream, s * width * .31, -.405, .04, .025, .12, .014);
    transform(p, { rotZ: s * 13, about: [s * width * .31, -.405, .04] });
  }
}

function window(M, x, y, z, w, h, facing = '+z', display) {
  local(x, y, z, facing, () => {
    // One clean opaque jade pane in the source colour, with the shop objects
    // recessed behind the separate original-sized frames and glazing bars.
    box(M.glass, 0, 0, -.066, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .095, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .095, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
    if (display) display(w - .24);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .01, -.024, .07, h - .17, .024);
      box(M.pot, w * .22, -h / 2 + .13, -.012, .13, .13, .06);
      ellipsoid(M.leaf, w * .22, -h / 2 + .255, -.012, .11, .12, .05, 6);
    }
  });
}

function canopyAndSign(M, f, B, massage) {
  const y = B ? 2.215 : 2.015, d = B ? 1.35 : .9, w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // A thin cloth valance details the inherited full-depth solid canopy.
  box(M.canopy, f.cx, y - .0875, z + d / 2 - .025, w, .045, .025);
  const n = Math.ceil(w / .38);
  for (let i = 0; i < n; i += 2) decal(M.trim, f.cx - w / 2 + (i + .5) * w / n, y - .0875, z + d / 2 - .009, w / n * .58, .04, '+z');
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  // Original standing panel and daisy stay above the canopy, forward of the roof.
  for (const s of [-1, 1]) box(M.brass, f.cx + s * .55, (y + sy) / 2, sz - .025, .035, sy - y, .035);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .018, soft);
  atlas(M.sign, f.cx, sy, sz + .05, 1.57, .66, '+z', [B ? 256 : 0, massage ? 0 : 128, 256, 128], 512, 256);
}

function frontDoor(M, f, row, B, massage) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C08 shop entrance must face +z');
  const top = B ? 2.09 : 1.94, y0 = .18, height = top - y0;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, (y0 + top) / 2, (f.front + z) / 2, .07, height, z - f.front);
    box(M.trim, x + s * .425, (y0 + top) / 2, z - .012, .07, height, .08);
  }
  box(M.trim, x, top - .04, (f.front + z) / 2, .92, .08, z - f.front + .08);
  // The outer face of this saturated door is exactly at the catalog entrance.
  box(M.door, x, (y0 + top - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) box(M.brass, x + s * .24, (y0 + top - .09) / 2, z + .008, .018, height - .3, .014);
  box(M.brass, x + .24, .94, z + .03, .03, .2, .035);
  for (const yy of [.85, 1.03]) box(M.brass, x + .24, yy, z + .017, .03, .022, .04);
  box(M.plinth, x, .04, z + .015, 1, .08, .36);
  box(M.trim, x, .11, z - .055, .91, .06, .25);
  box(M.dark, x, .145, z - .032, .66, .01, .16);
  atlas(M.labels, x, 1.43, z + .005, .43, .13, '+z', [0, 80, 256, 40]);
  atlas(M.labels, x - .58, 1.73, f.front + .009, .27, .1, '+z', [B ? 128 : 0, massage ? 0 : 40, 128, 40]);
  box(M.dark, x + .59, 1.63, f.front + .065, .15, .21, .13);
  box(M.lamp, x + .59, 1.63, f.front + .139, .1, .13, .024);
  box(M.dark, x + .59, 1.755, f.front + .095, .19, .035, .19);
  box(M.door, x + .59, 1.18, f.front + .05, .23, .27, .1);
  box(M.brass, x + .59, 1.325, f.front + .07, .25, .035, .14);
  box(M.dark, x + .59, 1.245, f.front + .107, .15, .018, .014);
  box(M.cream, x + .59, 1.105, f.front + .108, .12, .04, .012);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, '-z', () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .38, .965, .045, .05, 1.57, .09);
    box(M.trim, 0, 1.725, .045, .81, .05, .09);
    for (const s of [-1, 0, 1]) box(M.brass, s * .2, .905, .144, .014, 1.25, .014);
    box(M.brass, .21, .93, .174, .03, .16, .035);
    box(M.plinth, 0, .05, .13, .88, .1, .22);
    box(M.trim, 0, .14, .1, .77, .08, .18);
    atlas(M.labels, 0, 1.92, .009, .56, .14, '+z', [0, 120, 256, 40]);
    box(M.dark, -.59, 1.66, .06, .16, .21, .12);
    box(M.lamp, -.59, 1.66, .129, .1, .13, .018);
  });
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .238 * size, z, .14 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .37 * size, z, .025, .29 * size, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * size, (.42 + i % 2 * .08) * size, z + Math.sin(a) * .065 * size,
      .12 * size, .12 * size, .08 * size, 6);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .19, z, .05, .38, .29);
    box(M.dark, x + s * width * .35, .54, z - .11, .04, .45, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .1, width, .05, .08);
  for (const yy of [.58, .7]) box(M.wood, x, yy, z - .11, width, .085, .035);
}

function utilities(M, f, B) {
  // Wall brackets support the narrow condenser inside the original eaves.
  const acy = B ? 2.88 : 1.8, acz = f.cz + .2;
  for (const s of [-1, 1]) box(M.dark, f.left - .1, acy - .24, acz + s * .24, .2, .035, .045);
  roundedBox(M.trim, f.left - .115, acy, acz, .2, .45, .67, .025, soft);
  cylinder(M.dark, f.left - .224, acy, acz - .08, .155, .014, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, f.left - .235, acy, acz - .08, .06, .012, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, f.left - .239, acy + i * .048, acz - .08, .012, .012, .26);
  for (let i = 0; i < 4; i++) box(M.steel, f.left - .225, acy - .105 + i * .07, acz + .23, .012, .025, .13);
  box(M.trim, f.left - .028, acy - .39, acz + .27, .055, .4, .035);
  const top = B ? 4.24 : 2.6;
  box(M.pipe, f.cx, top - .025, f.back - .045, f.bw, .06, .07);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .13), z = f.back - .065;
    cylinder(M.pipe, x, (top + .13) / 2, z, .032, top - .13, { seg: 8, res: 8 });
    for (let y = .4; y < top; y += 1.15) box(M.dark, x, y, f.back - .035, .08, .035, .075);
    cylinder(M.pipe, x, .13, f.back - .09, .032, .11, { axis: 'z', seg: 8, res: 8 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + f.bw * .22 + i * .34;
    box(i ? M.sage : M.door, x, .2, f.back - .12, .27, .4, .18);
    box(M.dark, x, .415, f.back - .12, .29, .03, .2);
    box(M.cream, x, .28, f.back - .217, .1, .055, .008);
  }
}

function street(M, f, B, massage) {
  bench(M, f.wx[1], f.front + .42, Math.min(1.05, f.ww * .8));
  plant(M, f.left + .23, f.front + .46, B ? 1.03 : .85);
  plant(M, f.right - .18, f.front + .56, .72);
  const x = f.wx[0] + .15, z = f.front + .58, angle = 12, a = angle * Math.PI / 180;
  const y = .32 * Math.cos(a) + .0175 * Math.sin(a);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .07, .44, .64, .035);
    transform(p, { rotX: -s * angle, about: [x, y, z + s * .07] });
  }
  const label = atlas(M.labels, x, y + .03, z + .091, .37, .4, '+z', [massage ? 0 : 128, 160, 128, 96]);
  transform(label, { rotX: -angle, about: [x, y, z + .07] });
  box(M.brass, x, .13, z, .39, .025, .24);
  cylinder(M.brass, x, y + .32 * Math.cos(a), z, .014, .46, { axis: 'x', seg: 8, res: 8 });
}

function upperPlanters(M, f, massage) {
  for (const x of f.wx) {
    const w = Math.min(.76, f.uw * .7), z = f.front + .14;
    box(M.pot, x, 3.055, z, w, .13, .2);
    box(M.dark, x, 3.126, z, w - .04, .012, .16);
    for (const s of [-1, 1]) box(M.dark, x + s * w * .33, 2.985, f.front + .09, .035, .03, .18);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * w * .28;
      ellipsoid(i ? M.leaf : M.leafLight, xx, 3.185, z, .085, .07, .06, 6);
      cylinder(massage ? M.lilac : M.peach, xx, 3.255, z, .035, .03, { seg: 6, res: 8 });
    }
  }
}

export default async function make(row) {
  const B = row.h > 4, massage = row.short.includes('-08-'), f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  // Warm cream retains the original's red/green/blue separation in cmp.png;
  // the first pale input lost that warmth under the game's neighbourhood light.
  add('wall', rgba(massage ? (B ? [236, 213, 168] : [233, 210, 164]) : (B ? [238, 215, 171] : [234, 211, 166])));
  add('trim', [.94731, .87137, .70838, 1]); add('parapet', rgba([239, 223, 191]));
  add('cream', rgba(P.cream)); add('plinth', [.65, .59, .47, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', B ? (massage ? [.10, .19, .29, 1] : [.23, .10, .235, 1]) : [.13843, .26225, .22697, 1]);
  add('roof', [.12214, .17789, .20156, 1], { texture: 2 }); add('roofEdge', [.12214, .17789, .20156, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .43)); add('dark', rgba(P.charcoal, .36));
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .55));
  add('curtain', rgba(B ? P.lilac : P.peach));
  for (const c of ['peach', 'lilac', 'sage', 'sky']) add(c, rgba(P[c], .78));
  add('amber', [.53, .29, .065, 1]); add('lamp', rgba(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  const top = B ? 4.13 : 2.63;
  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.brick, f.cx, .27, f.cz, f.bw + .012, .18, f.bd + .012, { uv: 1.4 });
  const windows = f.wx.map(x => ({ x, y: 1.155, w: f.ww, h: 1.21 }));
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) windows.push({ x, y: 3.555, w: f.uw, h: .75, upper: true });
  const hole = (c, y, w, h) => ({ lo: c - w / 2 + .065, hi: c + w / 2 - .065, y0: y - h / 2 + .065, y1: y + h / 2 - .065 });
  wall(M, 'z', f.front - .08, f.left, f.right, .18, top, [...windows.map(w => hole(w.x, w.y, w.w, w.h)), { lo: row.entrance.x - .39, hi: row.entrance.x + .39, y0: .18, y1: B ? 2.02 : 1.87 }]);
  wall(M, 'z', f.back + .08, f.left, f.right, .18, top, [{ lo: f.backDoor - .325, hi: f.backDoor + .325, y0: .18, y1: 1.63 }]);
  wall(M, 'x', f.left + .08, f.back + .16, f.front - .16, .18, top);
  wall(M, 'x', f.right - .08, f.back + .16, f.front - .16, .18, top, f.sideZ.map(z => hole(z, 1.14, .78, .98)));
  box(M.wall, f.cx, top - .045, f.cz, f.bw - .32, .09, f.bd - .32);
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopyAndSign(M, f, B, massage);
  for (let i = 0; i < windows.length; i++) {
    const w = windows[i];
    window(M, w.x, w.y, f.front, w.w, w.h, '+z', w.upper ? undefined : width => massage ? massageDisplay(M, width, i === 1, B) : perfumeDisplay(M, width, i === 1, B));
  }
  for (const z of f.sideZ) window(M, f.right, 1.14, z, .78, .98, '+x');
  if (B) upperPlanters(M, f, massage);
  frontDoor(M, f, row, B, massage); rearDoor(M, f); utilities(M, f, B); street(M, f, B, massage);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
