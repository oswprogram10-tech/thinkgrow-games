import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld335-art.mjs';

const rgba = (c, shade = 1) => [...c.map(v => v / 255 * shade), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 form(row, B) approach, with measurements from the C19
// originals: a central narrow shop on A, a deeper left shop wing on B.
function form(row, B) {
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const wingW = bw * (B ? .6 : .45), wingD = B ? 1.5 : .95;
  const wingX = cx - (B ? .16 * bw : 0), front = cz + bd / 2;
  return { B, cx, cz, bw, bd, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: B ? 3.98 : 3.53,
    wingX, wingW, wingD, wingZ: front + .3, wingFront: front + .3 + wingD / 2,
    wingLeft: wingX - wingW / 2, wingRight: wingX + wingW / 2,
    canopyW: bw * .75, sideZ: [-.3, 0, .3].map(t => cz + t * bd),
    sign: row.short.includes('-03-') ? (B ? 3 : 2) : B ? 1 : 0,
    produce: row.short.includes('-03-') };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function ellipsoid(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...normal);
      normals.push(...normal.map(v => v / length)); uvs.push(j / seg, r / 4);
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
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function barrelRoof(M, f, row) {
  const rx = (f.bw + .3) / 2, rise = row.h - f.eave, back = f.back - .15, front = f.front + .15;
  const arc = Array.from({ length: 17 }, (_, i) => [f.cx - rx * Math.cos(i * Math.PI / 16), f.eave + rise * Math.sin(i * Math.PI / 16)]);
  // Exactly the original 16-segment shallow elliptical barrel, with cream ends.
  for (let i = 0; i < 16; i++) {
    const a = arc[i], b = arc[i + 1];
    face(M.slate, [[...a, back], [...a, front], [...b, front], [...b, back]]);
  }
  const outline = [arc[0], arc[16], ...arc.slice(1, 16).reverse()];
  face(M.trim, outline.map(p => [...p, front]));
  face(M.trim, outline.map(p => [...p, back]).reverse());
  for (const s of [-1, 1]) box(M.slate, f.cx + s * (rx - .025), f.eave - .025, f.cz, .05, .05, f.bd + .3);
  const vx = f.cx + .39 * f.bw, vz = f.cz - .21 * f.bd;
  const surface = f.eave + rise * Math.sqrt(1 - ((vx - f.cx) / rx) ** 2);
  cylinder(M.steel, vx, surface + .055, vz, .075, .24, { seg: 8, res: 8 });
  cylinder(M.slate, vx, surface + .19, vz, .125, .045, { seg: 8, res: 8 });
}

function gableRoof(M, f, row) {
  const hw = (f.bw + .1) / 2, back = f.back - .15, front = f.front + .15, ridge = 4.83;
  const xl = f.cx - hw, xr = f.cx + hw;
  face(M.slate, [[xl, f.eave, front], [xr, f.eave, front], [xr, ridge, f.cz], [xl, ridge, f.cz]]);
  face(M.slate, [[xr, f.eave, back], [xl, f.eave, back], [xl, ridge, f.cz], [xr, ridge, f.cz]]);
  face(M.slate, [[xl, f.eave, back], [xl, f.eave, front], [xl, ridge, f.cz]]);
  face(M.slate, [[xr, f.eave, front], [xr, f.eave, back], [xr, ridge, f.cz]]);
  for (const z of [back, front]) box(M.slate, f.cx, 3.93, z, f.bw + .1, .12, .09);
  cylinder(M.slate, f.cx, row.h - .05, f.cz, .05, f.bw + .1, { axis: 'x', seg: 8, res: 20 });
  // Keep the original low, broad cream ventilation box, clear of the slope.
  const ux = f.cx - .32 * f.bw, uz = f.cz - .22 * f.bd, depth = .585;
  const roofY = z => f.eave + (ridge - f.eave) * (1 - Math.abs(z - f.cz) / ((f.bd + .3) / 2));
  const bottom = roofY(uz + depth / 2) + .015;
  for (const s of [-1, 1]) {
    const x = ux + s * .34, y = roofY(uz - depth / 2);
    box(M.steel, x, (y + bottom) / 2, uz - depth / 2 + .035, .045, bottom - y, .07);
    const frontY = roofY(uz + depth / 2 - .025);
    box(M.steel, x, (frontY + bottom) / 2, uz + depth / 2 - .025, .045, bottom - frontY, .05);
  }
  box(M.trim, ux, bottom + .08, uz, .9, .16, depth);
  for (let i = 0; i < 3; i++) box(M.pipe, ux, bottom + .035 + i * .045, uz + depth / 2 + .008, .72, .02, .016);
}

function shopRoof(M, f) {
  const width = f.wingW + .4, depth = f.wingD + .4;
  box(M.slate, f.wingX, 2.345, f.wingZ, width, .13, depth);
  // Original thin, 28 cm cream parapet enclosing the projecting flat-roofed shop.
  for (const s of [-1, 1]) {
    box(M.wall, f.wingX + s * width / 2, 2.42, f.wingZ, .1, .28, depth);
    box(M.wall, f.wingX, 2.42, f.wingZ + s * depth / 2, width, .28, .1);
  }
}

function canopy(M, f) {
  const edge = f.front + 1.1;
  box(M.canopy, f.cx, 2.365, f.front + .55, f.canopyW, .13, 1.1);
  // Measured 10 cm timber posts touch both ground and the full solid canopy.
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.canopyW / 2 - .1);
    box(M.post, x, 1.15, edge - .1, .1, 2.3, .1);
  }
  const w = f.wingW + .25, front = f.wingFront + .65;
  box(M.canopy, f.wingX, 2.115, f.wingFront + .3, w, .13, .7);
  box(M.canopy, f.wingX, 2.025, front - .014, w, .05, .028);
  for (let i = 0, n = Math.floor(w / .31); i < n; i += 2) {
    box(M.trim, f.wingX - w / 2 + (i + .5) * w / n, 2.025, front - .005, .53 * w / n, .045, .008);
  }
  // Compact shutter housings sit against the shop wall, behind the lower awning.
  const shutterWindows = f.B ? [[f.wingX - .3 * f.wingW, f.wingW * .23 + .13], [f.wingX, .88]] :
    [[f.wingX - .3 * f.wingW, f.wingW * .23 + .13], [f.wingX + .3 * f.wingW, f.wingW * .23 + .13]];
  for (const [x, width] of shutterWindows) {
    box(M.steel, x, 1.91, f.wingFront + .055, width + .08, .12, .11);
    box(M.dark, x, 1.868, f.wingFront + .115, width - .04, .018, .012);
  }
  const rect = [(f.sign % 2) * 256, Math.floor(f.sign / 2) * 128, 256, 128];
  for (const [x, y, z, width] of [[f.cx, 2.975, f.front + .12, 2], [f.wingX, 2.695, f.wingFront + .08, 1.8]]) {
    // Short returns hold each original sign in its own original location.
    for (const s of [-1, 1]) box(M.dark, x + s * width * .34, y, z - .07, .035, .38, .14);
    roundedBox(M.signEdge, x, y, z, width, .75, .09, .018, soft);
    label(M.sign, rect, x, y, z + .052, width - .09, .66, '+z', 512, 256);
  }
}

function windowGoods(M, width, produce, alternate) {
  for (const y of [-.3, .12]) box(M.wood, 0, y, .12, width, .035, .035);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
    const x = (i - 1) * width * .29, y = -.19 + r * .41;
    if (produce || !alternate) {
      ellipsoid([M.apple, M.pear, M.orange][(i + r + (alternate ? 1 : 0)) % 3], x, y, .122, .07, .075, .022);
      box(M.leaf, x + .012, y + .08, .126, .032, .03, .012);
    } else {
      box(i % 2 ? M.pear : M.clay, x, y, .12, .12, .19, .025);
      box(M.door, x, y + .103, .12, .13, .025, .025);
      box(M.trim, x, y, .139, .09, .055, .01);
    }
  }
}

function window(M, x, y, z, w, h, angle = 0, goods) {
  local(x, y, z, angle, () => {
    // Clean, flat opaque jade glazing exactly matches the original glass.
    box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
    }
    if (goods) goods(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .015, .113, .065, h - .17, .012);
      box(M.pot, w * .22, -h / 2 + .12, .117, .11, .11, .02);
      ellipsoid(M.leaf, w * .22, -h / 2 + .22, .12, .07, .085, .017);
    }
    box(M.trim, 0, 0, .113, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .113, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .1, w + .09, .07, .19);
  });
}

function entrance(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('C19 entrance must face +z');
  // These catalog approach points exceed the centered GLB bounds by .30/.575 m.
  // Keep x and normal, and bring the door to the nearest possible footprint edge;
  // its handle and grounded steps also stay inside the exact catalog envelope.
  const x = row.entrance.x, z = Math.min(row.entrance.z, row.d / 2 - .07);
  const depth = z - f.wingFront, bottom = .18, top = 1.94;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .435, (top + bottom) / 2, f.wingFront + depth / 2, .07, top - bottom, depth);
    box(M.trim, x + s * .435, (top + bottom) / 2, z - .008, .07, top - bottom, .075);
  }
  box(M.trim, x, top - .035, f.wingFront + depth / 2, .94, .07, depth + .06);
  box(M.door, x, 1.025, z - .03, .8, 1.69, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .24, 1.025, z + .012, .018, 1.4, .016);
  box(M.brass, x + .28, .98, z + .046, .028, .23, .028);
  for (const yy of [.88, 1.08]) box(M.brass, x + .28, yy, z + .028, .028, .018, .046);
  box(M.stone, x, .04, z - .09, 1.02, .08, .32);
  box(M.trim, x, .115, z - .10, .94, .07, .23);
  box(M.trim, x, .165, z - .045, .84, .03, .1);
  label(M.labels, [0, 56, 256, 30], x - .025, 1.48, z + .024, .54, .075);
  box(M.dark, x + .5, 1.69, z - .06, .13, .2, .14);
  box(M.lamp, x + .5, 1.69, z + .017, .095, .135, .014);
  box(M.dark, x + .5, 1.807, z - .04, .17, .034, .17);
  box(M.signEdge, x - .59, 1.83, f.wingFront + .018, .35, .14, .036);
  label(M.labels, [(f.sign % 2) * 128, Math.floor(f.sign / 2) * 28, 128, 28], x - .59, 1.83, f.wingFront + .042, .32, .11);
}

function counter(M, x, z, w, kind = 0, wholesale = false) {
  for (const s of [-1, 1]) box(M.dark, x + s * w * .37, .075, z, .065, .15, .33);
  box(M.wood, x, .475, z, w, .65, .45);
  box(M.post, x, .815, z, w + .025, .03, .47);
  for (const y of [.27, .49, .71]) box(M.post, x, y, z + .235, w, .025, .02);
  for (const s of [-1, 1]) box(M.post, x + s * (w / 2 - .03), .475, z + .24, .035, .61, .025);
  const count = w > .8 ? 4 : 2;
  for (let i = 0; i < count; i++) {
    const xx = x + (i - (count - 1) / 2) * w / count * .87;
    box(M.post, xx, .845, z, w / count * .83, .03, .34);
    for (const dz of [-.07, .07]) ellipsoid([M.apple, M.pear, M.leafLight, M.orange][(i + kind) % 4], xx, .925, z + dz, .071, .065, .07);
  }
  label(M.labels, [0, wholesale ? 150 : 112, 256, 38], x, .61, z + .255, w * .81, .14);
  // A clipped cream price ticket stands in the produce rather than floating.
  const px = x + w * .28;
  box(M.brass, px, 1.005, z + .08, .015, .35, .015);
  box(M.trim, px, 1.125, z + .09, .34, .14, .025);
  label(M.labels, [108, 216, 148, 26], px, 1.125, z + .108, .32, .115);
}

function crate(M, x, y, z, w = .48, d = .34, full = false) {
  box(M.wood, x, y + .025, z, w, .05, d);
  for (const s of [-1, 1]) {
    for (const yy of [.09, .2]) box(M.post, x, y + yy, z + s * (d / 2 - .018), w, .065, .036);
    box(M.wood, x + s * (w / 2 - .022), y + .13, z, .044, .21, d - .072);
  }
  if (full) for (let i = 0; i < 3; i++) ellipsoid(i % 2 ? M.pear : M.leafLight, x + (i - 1) * w * .26, y + .235, z, .068, .07, .083);
  box(M.trim, x + w * .13, y + .14, z + d / 2 + .009, .17, .075, .018);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235 * scale, z, .14 * scale, .03 * scale, { seg: 8, res: 8 });
  box(M.wood, x, .35 * scale, z, .025, .26 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const angle = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(angle) * .065 * scale,
      (.39 + i % 2 * .08) * scale, z + Math.sin(angle) * .06 * scale, .115 * scale, .125 * scale, .085 * scale);
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .3, .19, z, .055, .38, .28);
    box(M.dark, x + s * .3, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, .86, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, .86, .075, .035);
}

function rearDoor(M, f) {
  local(f.cx - .18 * f.bw, 0, f.back, 180, () => {
    box(M.door, 0, 1.035, .055, .79, 1.71, .05);
    for (const s of [-1, 1]) box(M.trim, s * .44, 1.065, .035, .07, 1.77, .07);
    box(M.trim, 0, 1.915, .035, .95, .07, .07);
    box(M.glass, 0, 1.4, .089, .46, .46, .018);
    box(M.trim, 0, 1.4, .108, .025, .46, .014);
    box(M.brass, .26, 1.04, .107, .026, .17, .03);
    box(M.stone, 0, .045, .06, 1.02, .09, .14);
    box(M.trim, 0, .135, .045, .9, .09, .09);
    label(M.labels, [0, 86, 256, 28], 0, 2.095, .008, .92, .13);
    box(M.dark, -.62, 1.72, .04, .15, .22, .08);
    box(M.lamp, -.62, 1.72, .087, .1, .15, .014);
  });
}

function utilities(M, f) {
  const x = f.cx + .12 * f.bw, y = f.B ? 2.6 : 2.25, z = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .29, y - .255, z - .06, .04, .035, .12);
    box(M.dark, x + s * .29, y - .17, z - .02, .04, .18, .04);
  }
  roundedBox(M.trim, x, y, z - .06, .84, .48, .12, .018, soft);
  cylinder(M.dark, x - .16, y, z - .126, .155, .012, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .16, y, z - .137, .045, .01, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .16, y + i * .052, z - .141, .26, .012, .008);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .23, y - .13 + i * .064, z - .126, .15, .017, .012);
  box(M.trim, x + .46, y - .28, z - .02, .04, .55, .04);
  box(M.pipe, f.cx, f.eave - .065, z - .045, f.bw, .07, .09);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, f.eave / 2, z - .075, .03, f.eave - .12, { seg: 8, res: 8 });
    for (const yy of [.45, 1.75, 3.12]) box(M.dark, px, yy, z - .04, .08, .032, .08);
    box(M.pipe, px, .1, z - .085, .06, .06, .11);
  }
  const mx = f.cx + .31 * f.bw;
  box(M.stone, mx, 1.36, z - .035, .33, .45, .07);
  box(M.steel, mx, 1.43, z - .079, .23, .14, .018);
  box(M.dark, mx, 1.43, z - .093, .15, .065, .01);
  box(M.pipe, mx, .66, z - .025, .025, .95, .05);
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .4 - i * .38;
    roundedBox(i ? M.leafLight : M.door, bx, .24, z - .057, .29, .48, .114, .014, soft);
    box(M.dark, bx, .495, z - .058, .31, .03, .116);
    label(M.labels, [i * 128, 190, 128, 28], bx, .32, z - .122, .22, .075, '-z');
  }
}

function handcart(M, f) {
  const x = f.wingLeft + .68, z = f.wingFront + .37;
  box(M.door, x, .14, z, 1.02, .055, .36);
  for (const s of [-1, 1]) cylinder(M.dark, x + s * .38, .09, z, .09, .055, { axis: 'x', seg: 8, res: 8 });
  for (const s of [-1, 1]) box(M.pipe, x + s * .43, .58, z - .16, .035, .87, .035);
  box(M.pipe, x, .9975, z - .16, .895, .035, .035);
  crate(M, x - .255, .168, z, .46, .32, false);
  crate(M, x + .255, .168, z, .46, .32, true);
  crate(M, x - .255, .403, z, .46, .32, true);
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), low = [-row.w / 2, 0, -row.d / 2], high = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(min - low[k]) > 2e-6 || Math.abs(max - high[k]) > 2e-6) {
      throw Error(`C19 exact bounds axis ${k}: ${min} .. ${max}; expected ${low[k]} .. ${high[k]}`);
    }
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('canopy', B ? [.297, .375, .177, 1] : [.28315, .36625, .18116, 1]);
  add('door', B ? [.095, .18, .265, 1] : [.13843, .26225, .22697, 1]);
  add('signEdge', B ? [.095, .18, .265, 1] : [.13843, .26225, .22697, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('dark', rgba(P.charcoal, .36)); add('steel', rgba(P.steel, .47)); add('pipe', rgba(P.teal, .47));
  add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter)); add('pot', rgba(P.clay, .72));
  add('leaf', rgba(P.sage, .35)); add('leafLight', rgba(P.mint, .48)); add('soil', rgba(WOODS.walnut.base, .26));
  add('apple', [P.blush[0] / 255 * .72, P.blush[1] / 255 * .19, P.blush[2] / 255 * .12, 1]);
  add('orange', [P.butter[0] / 255 * .9, P.butter[1] / 255 * .47, P.butter[2] / 255 * .12, 1]);
  add('pear', rgba(P.butter, .83)); add('clay', rgba(P.clay, .75));

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  box(M.stone, f.wingX, .1, f.wingZ, f.wingW + .15, .16, f.wingD + .15);
  box(M.wall, f.wingX, 1.23, f.wingZ, f.wingW, 2.1, f.wingD);
  if (B) gableRoof(M, f, row); else barrelRoof(M, f, row);
  shopRoof(M, f); canopy(M, f);
  for (let i = 0; i < 2; i++) {
    const x = B && i === 1 ? f.wingX : f.wingX + (i ? .3 : -.3) * f.wingW;
    const w = B && i === 1 ? .88 : f.wingW * .23 + .13;
    window(M, x, 1.165, f.wingFront, w, 1.23, 0, width => windowGoods(M, width, f.produce, i === 1));
  }
  for (const z of f.sideZ) window(M, f.right, 2.39, z, f.bd * .17 + .13, .78, 90);
  entrance(M, f, row); rearDoor(M, f); utilities(M, f);
  counter(M, f.cx + .37 * f.bw, f.front + .2, 1.2, f.produce ? 1 : 0, f.produce && B);
  if (B) {
    counter(M, f.wingRight + .27, f.front + .33, .44, 2, f.produce);
    handcart(M, f);
  } else counter(M, f.cx - .37 * f.bw, f.front + .2, 1.2, 2);
  bench(M, B ? f.wingRight + 1.05 : f.wingRight + .72, f.front + .79);
  plant(M, f.right - .35, f.front + .87, B ? 1 : .85);
  plant(M, f.left + .4, f.front + .86, .75);
  exactBounds(row);
  // The first comparison showed .55 occlusion darkening both nested cream walls
  // and the barrel roof. Keep the source hues and use the requested lighter bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
