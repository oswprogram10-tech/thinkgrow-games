import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld259-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

// Measured from every original, including the full 1.10 m canopy and B's hip roof.
function form(row, B) {
  const offset = row.entrance.z - row.d / 2;
  const bw = row.w - .5, bd = row.d - 1.35;
  const f = { bw, bd, cx: 0, cz: -.425 + offset, roof: B ? 5.38 : 3.98,
    z0: -row.d / 2 + offset, z1: row.entrance.z, canopyW: .75 * bw };
  f.left = -bw / 2; f.right = bw / 2;
  f.front = f.cz + bd / 2; f.back = f.cz - bd / 2;
  if (B) f.room = { x: -.18 * bw, z: f.cz - .2, w: .55 * bw, d: .7 * bd };
  return f;
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((q, i) => q - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

// A solid wall assembled around genuine display and doorway recesses.
function wall(M, axis, fixed, lo, hi, bottom, top, holes = []) {
  const ys = [...new Set([bottom, top, ...holes.flatMap(h => [h.b, h.t])])].filter(y => y >= bottom && y <= top).sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) {
    const b = ys[i - 1], t = ys[i], openings = holes.filter(h => h.b < t && h.t > b).sort((a, b) => a.l - b.l);
    let l = lo;
    for (const hole of [...openings, { l: hi, r: hi }]) {
      const r = Math.min(hi, hole.l);
      if (r > l + 1e-6) {
        const res = r - l > 2.5 && t - b > 1.3 ? 1.3 : 0;
        if (axis === 'z') box(M.wall, (l + r) / 2, (b + t) / 2, fixed, r - l, t - b, .16, { res });
        else box(M.wall, fixed, (b + t) / 2, (l + r) / 2, .16, t - b, r - l, { res });
      }
      l = Math.max(l, hole.r);
    }
  }
}

function dome(M, f, top) {
  const x = 0, z = f.cz, bottom = f.roof + .12, rx = 1.3, ry = top - bottom, seg = 24, rings = 6;
  const positions = [], normals = [], uvs = [], indices = [];
  for (let r = 0; r <= rings; r++) {
    const a = r / rings * Math.PI / 2;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg * Math.PI * 2, nx = Math.cos(a) * Math.cos(t), nz = Math.cos(a) * Math.sin(t), ny = Math.sin(a);
      positions.push(x + rx * nx, bottom + ry * ny, z + rx * nz);
      normals.push(...normal([nx / rx, ny / ry, nz / rx])); uvs.push(j / seg, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let j = 0; j < seg; j++) {
    const k = r * (seg + 1) + j;
    indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: M.glass, positions, normals, uvs, indices,
    box: { min: [-rx, bottom, z - rx], max: [rx, top, z + rx] } });
  cylinder(M.rim, x, bottom + .006, z, 1.315, .035, { seg: 24, res: 5 });
}

function hipRoom(M, f, top) {
  const r = f.room, e = 6.7, w = r.w + .4, d = r.d + .4;
  box(M.plinth, r.x, 5.555, r.z, r.w + .15, .09, r.d + .15);
  box(M.upper, r.x, 6.15, r.z, r.w, 1.1, r.d);
  const fl = [r.x - w / 2, e, r.z + d / 2], fr = [r.x + w / 2, e, r.z + d / 2];
  const bl = [r.x - w / 2, e, r.z - d / 2], br = [r.x + w / 2, e, r.z - d / 2];
  const rl = [r.x - w / 4, top, r.z], rr = [r.x + w / 4, top, r.z];
  face(M.roof, [fl, fr, rr, rl], 1.5); face(M.roof, [br, bl, rl, rr], 1.5);
  face(M.roof, [bl, fl, rl], 1.5); face(M.roof, [fr, br, rr], 1.5);
  for (const s of [-1, 1]) {
    box(M.roofEdge, r.x, e, r.z + s * d / 2, w, .12, .1);
    box(M.roofEdge, r.x + s * w / 2, e, r.z, .1, .12, d);
  }
  box(M.roofEdge, r.x, top - .018, r.z, w / 2, .036, .065);
  // Small louvered openings belong to the full rooftop room, above its plinth.
  for (const x of [r.x - r.w * .23, r.x + r.w * .23]) {
    box(M.door, x, 6.12, r.z + r.d / 2 + .018, .76, .48, .036);
    for (let i = 0; i < 5; i++) box(M.trim, x, 5.95 + i * .08, r.z + r.d / 2 + .045, .66, .028, .018);
  }
}

function shell(M, f, row, B) {
  const pane = .325 * f.bw, backX = -.28 * f.bw;
  box(M.plinth, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.floor, 0, .205, f.cz, f.bw - .22, .05, f.bd - .22);
  wall(M, 'z', f.front - .08, f.left, f.right, .18, f.roof, [{ l: -pane, r: pane, b: .18, t: 3.28 }]);
  wall(M, 'z', f.back + .08, f.left, f.right, .18, f.roof, [{ l: backX - .43, r: backX + .43, b: .18, t: 2.22 }]);
  wall(M, 'x', f.left + .08, f.back + .16, f.front - .16, .18, f.roof);
  wall(M, 'x', f.right - .08, f.back + .16, f.front - .16, .18, f.roof);
  // Low masonry skirt only; broad cream walls deliberately have no noise texture.
  for (const x of [f.left, f.right]) box(M.brick, x, .32, f.cz, .018, .28, f.bd, { uv: 1.3 });
  box(M.roofEdge, 0, f.roof + .065, f.cz, row.w - .1, .13, f.bd + .4, { res: 1.3 });
  for (const s of [-1, 1]) {
    box(M.parapet, s * (row.w / 2 - .05), f.roof + .14, f.cz, .1, .28, f.bd + .4);
    box(M.parapet, 0, f.roof + .14, f.cz + s * (f.bd / 2 + .2), row.w - .1, .28, .1);
  }
  if (B) hipRoom(M, f, row.h); else dome(M, f, row.h);
}

function homeDisplay(M, x, front, span, B, right) {
  for (const y of [.69, 1.35]) box(M.wood, x, y, front + .07, span, .045, .12);
  const colors = [M.mint, M.peach, M.lilac, M.butter];
  for (let i = 0; i < 4; i++) {
    const xx = x + (i - 1.5) * span * .23, color = colors[(i + (B ? 1 : 0)) % 4];
    box(color, xx, .84, front + .071, span * .18, .25, .09);
    box(M.trim, xx, .94, front + .125, span * .18, .035, .016);
    box(M.brass, xx, .83, front + .125, .07, .025, .016);
    if (right) {
      cylinder(color, xx, 1.48, front + .075, .105, .19, { seg: 8, res: 5 });
      cylinder(M.trim, xx, 1.585, front + .075, .115, .025, { seg: 8, res: 5 });
    } else {
      box(color, xx, 1.49, front + .075, span * .17, .23, .08);
      box(M.cream, xx, 1.49, front + .122, span * .11, .09, .012);
    }
  }
}

function arcadeDisplay(M, x, front, span, B, right) {
  if (right) {
    for (const y of [.65, 1.25]) box(M.wood, x, y, front + .07, span, .045, .13);
    for (let i = 0; i < 5; i++) {
      const xx = x + (i - 2) * span * .18, color = [M.mint, M.peach, M.butter, M.lilac, M.sky][i];
      box(color, xx, .79, front + .074, span * .15, .23, .09);
      box(M.cream, xx, .79, front + .126, span * .12, .032, .012);
      box(color, xx, 1.39, front + .075, span * .15, .22, .09);
      box(M.brass, xx, 1.51, front + .075, span * .07, .035, .04);
    }
  } else {
    box(M.brass, x, 1.76, front + .07, span * .86, .025, .04);
    for (const s of [-1, 1]) box(M.dark, x + s * span * .42, 1.2, front + .07, .025, 1.12, .04);
    for (let i = 0; i < 3; i++) {
      const xx = x + (i - 1) * span * .28, color = [M.peach, B ? M.sky : M.lilac, M.mint][i];
      box(M.brass, xx, 1.69, front + .075, .018, .13, .025);
      box(color, xx, 1.35, front + .08, span * .18, .55, .07);
      for (const s of [-1, 1]) {
        const sleeve = box(color, xx + s * span * .12, 1.45, front + .08, span * .12, .16, .07);
        transform(sleeve, { rotZ: s * 28, about: [xx + s * span * .12, 1.45, front + .08] });
      }
      box(M.trim, xx, 1.1, front + .123, span * .17, .035, .012);
    }
    box(M.wood, x, .61, front + .07, span, .045, .13);
  }
}

function shopFront(M, f, B, arcade) {
  const half = .325 * f.bw, front = f.front, gap = .5;
  for (const s of [-1, 1]) {
    const w = half - gap, x = s * (half + gap) / 2;
    // Clean, opaque mint panes reproduce the originals; displays stand within the outer frame recess.
    box(M.glass, x, 1.73, front + .035, w, 3.1, .024);
    if (arcade) arcadeDisplay(M, x, front, w - .16, B, s > 0);
    else homeDisplay(M, x, front, w - .16, B, s > 0);
  }
  box(M.glass, 0, 2.72, front + .035, 1, 1.12, .024);
  for (const k of [-2, -1, 0, 1, 2]) {
    const b = k === 0 ? 2.18 : .18;
    box(M.trim, k * .15 * f.bw, (b + 3.28) / 2, front + .13, .07, 3.28 - b, .07);
  }
  for (const y of [.215, 2.19, 3.245]) box(M.trim, 0, y, front + .13, half * 2, .07, .07);
  for (const s of [-1, 1]) box(M.trim, s * half, 1.73, front + .13, .07, 3.1, .07);
  box(M.trim, 0, .2, front + .15, half * 2 + .12, .06, .18);
}

function canopy(M, f, B, arcade) {
  const z = f.front + .55;
  box(M.canopy, 0, 2.365, z, f.canopyW, .13, 1.10);
  // Original posts remain exactly 10 cm square and meet the solid canopy underside.
  for (const s of [-1, 1]) box(M.post, s * (f.canopyW / 2 - .1), 1.15, f.z1 - .1, .1, 2.3, .1);
  box(M.canopy, 0, 2.27, f.z1 - .018, f.canopyW, .06, .036);
  for (const x of [-f.canopyW * .28, 0, f.canopyW * .28]) {
    box(M.dark, x, 2.281, f.front + .4, .17, .038, .14);
    box(M.lamp, x, 2.257, f.front + .4, .12, .01, .09);
  }
  const n = Math.floor(f.canopyW / .4);
  for (let i = 0; i < n; i++) box(M.trim, -f.canopyW / 2 + (i + .5) * f.canopyW / n, 2.27, f.z1 - .003, .07, .06, .006);
  // The sign retains its original standing position immediately above the canopy.
  for (const s of [-1, 1]) box(M.post, s * .72, 2.515, frontSign(f) - .045, .035, .3, .035);
  roundedBox(M.door, 0, 2.975, frontSign(f), 2.9, .75, .09, .025, { seg: 1, res: 5 });
  atlas(M.sign, 0, 2.975, frontSign(f) + .05, 2.78, .65, '+z', [0, ((arcade ? 2 : 0) + (B ? 1 : 0)) * 128, 512, 128], 512, 512);
}
const frontSign = f => f.front + .12;

function entry(M, f, row, B, arcade) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C18 entrances face +z');
  const depth = z - f.front, height = 2.04, bottom = .14;
  // Catalog approach points are 20 cm forward of the original centred bounds.
  // The footprint shifts by those 20 cm, preserving its exact size and the real door coordinate.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .48, 1.16, f.front + depth / 2, .07, 2.04, depth - .07);
    box(M.glass, x + s * .48, 1.48, f.front + depth / 2, .074, 1.1, depth - .2);
    box(M.trim, x + s * .48, 1.16, z - .04, .07, 2.04, .08);
  }
  box(M.trim, x, bottom + height, (z + f.front) / 2, 1.03, .07, depth);
  box(M.door, x, 1.14, z - .065, .86, 2, .08);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .205, 1.38, z - .017, .31, .95, .004);
    box(M.brass, x + s * .37, 1.14, z - .015, .022, 1.76, .02);
  }
  box(M.brass, x, 1.14, z - .015, .022, 1.84, .02);
  box(M.brass, x, .96, z - .012, .69, .035, .022);
  box(M.brass, x + .3, 1.02, z - .01, .035, .25, .02);
  box(M.plinth, x, .04, z - .21, 1.12, .08, .42);
  box(M.trim, x, .105, z - .21, .99, .05, .29);
  box(M.dark, x, .135, z - .2, .74, .01, .15);
  atlas(M.labels, x, .65, z - .008, .61, .09, '+z', [0, 96, 256, 40]);
  const lx = x + .55;
  box(M.dark, lx, 2.1, z - .1, .18, .24, .18);
  box(M.lamp, lx, 2.1, z - .006, .12, .15, .012);
  box(M.dark, lx, 2.23, z - .11, .23, .035, .21);
  const px = -.325 * f.bw - .27;
  box(M.door, px, 1.91, f.front + .021, .38, .18, .042);
  atlas(M.labels, px, 1.91, f.front + .046, .34, .14, '+z', [(B ? 1 : 0) * 128, arcade ? 48 : 0, 128, 48]);
  if (arcade) {
    const sx = f.right - .47;
    box(M.door, sx, 1.63, f.front + .035, .64, .74, .07);
    atlas(M.labels, sx, 1.63, f.front + .074, .55, .64, '+z', [128, 176, 128, 80]);
    box(M.brass, x, .085, z - .38, .74, .01, .06);
    for (let i = 0; i < 6; i++) box(M.lamp, x - .28 + i * .112, .094, z - .38, .028, .008, .032);
  } else {
    for (let i = 0; i < (B ? 2 : 1); i++) {
      box(M.wood, -1.12, .14 + i * .28, f.front + .68, .46, .28, .34);
      box(M.cream, -1.12, .14 + i * .28, f.front + .855, .25, .09, .01);
      box(M.brass, -1.12, .285 + i * .28, f.front + .68, .035, .01, .34);
    }
  }
}

function pane(M, x, y, z, w, h, facing = '+z', curtain = true) {
  const start = allParts().length;
  box(M.glass, 0, 0, .035, w, h, .025);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 + .0325), 0, .07, .065, h + .13, .075);
    box(M.trim, 0, s * (h / 2 + .0325), .07, w, .065, .075);
  }
  box(M.trim, 0, 0, .09, .035, h, .025);
  box(M.trim, 0, -h / 2 - .08, .09, w + .2, .06, .18);
  if (curtain) for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .095), 0, .06, .13, h - .06, .018);
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function rearDoor(M, f) {
  const x = -.28 * f.bw, z = f.back;
  box(M.door, x, 1.16, z - .045, .76, 1.96, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .415, 1.18, z - .04, .07, 2, .08);
  box(M.trim, x, 2.205, z - .04, .9, .05, .08);
  box(M.brass, x + .24, 1.17, z - .093, .035, .19, .035);
  box(M.plinth, x, .06, z - .11, 1.04, .12, .22);
  box(M.trim, x, .15, z - .075, .9, .06, .15);
  atlas(M.labels, x, 1.8, z - .081, .58, .1, '-z', [0, 136, 256, 40]);
  box(M.dark, x + .66, 2.05, z - .065, .18, .23, .13);
  box(M.lamp, x + .66, 2.05, z - .14, .12, .14, .02);
  for (const xx of [f.bw * .04, f.bw * .29]) pane(M, xx, 1.94, z, 1.12, .96, '-z');
}

function utilities(M, f, B) {
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .1), z = f.back - .07, top = f.roof + .12;
    cylinder(M.pipe, x, (top + .18) / 2, z, .035, top - .18, { seg: 8, res: 10 });
    for (let y = .48; y < top; y += 1.35) box(M.brass, x, y, f.back - .035, .09, .04, .07);
    cylinder(M.pipe, x, .18, f.back - .12, .035, .16, { axis: 'z', seg: 8, res: 10 });
  }
  const x = f.right + .105, z = f.cz + .15, y = 2.35;
  for (const dz of [-.27, .27]) box(M.dark, f.right + .1, y - .28, z + dz, .2, .04, .055);
  roundedBox(M.trim, x, y, z, .21, .49, .78, .025, { seg: 1, res: 5 });
  cylinder(M.dark, x + .114, y, z + .12, .17, .018, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, x + .126, y, z + .12, .067, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, x + .119, y - .16 + i * .08, z - .225, .014, .024, .15);
  box(M.pipe, f.right + .035, y - .37, z - .31, .035, .58, .035);
  // A low, wide roof extractor remains lower than either original roof landmark.
  const rx = f.right - .72, rz = f.cz - .38, ry = f.roof + .13;
  for (const s of [-1, 1]) box(M.dark, rx + s * .27, ry + .055, rz, .06, .11, .44);
  box(M.trim, rx, ry + .27, rz, .85, .32, .62);
  for (let i = 0; i < 5; i++) box(M.dark, rx - .29 + i * .145, ry + .438, rz, .055, .016, .48);
  if (B) {
    const tx = f.right - .78, tz = f.back + .87, floor = f.roof + .13;
    for (const s of [-1, 1]) box(M.dark, tx + s * .18, floor + .065, tz, .06, .13, .37);
    cylinder(M.steel, tx, floor + .39, tz, .27, .55, { seg: 10, res: 5 });
    for (const y of [floor + .18, floor + .61]) cylinder(M.pipe, tx, y, tz, .282, .027, { seg: 10, res: 5, caps: false });
    cylinder(M.steel, tx, floor + .695, tz, .29, .05, { seg: 10, res: 5 });
    box(M.pipe, tx - .3, floor + .2, tz, .12, .045, .045);
    box(M.pipe, tx - .35, floor + .12, tz, .045, .24, .045);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .65 - i * .43;
    box(i ? M.mint : M.door, bx, .27, f.back - .115, .34, .54, .2);
    box(M.dark, bx, .555, f.back - .115, .36, .03, .22);
    box(M.trim, bx, .34, f.back - .222, .14, .06, .014);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .14 * scale, z, .16 * scale, .28 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, .275 * scale, z, .17 * scale, .035 * scale, { seg: 8, res: 5 });
  box(M.leaf, x, .43 * scale, z, .025, .32 * scale, .025);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4, xx = x + Math.cos(angle) * .08 * scale, zz = z + Math.sin(angle) * .08 * scale, yy = (.42 + i % 2 * .12) * scale;
    const p = box(i % 2 ? M.leaf : M.mint, xx, yy, zz, .19 * scale, .09 * scale, .11 * scale);
    transform(p, { rotY: angle * 180 / Math.PI, rotZ: i % 2 ? 25 : -25, about: [xx, yy, zz] });
  }
}

function street(M, f, arcade) {
  const x = f.canopyW * .31, z = f.front + .56;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .43, .19, z, .065, .38, .32);
    box(M.dark, x + s * .43, .54, z - .13, .04, .46, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .415, z - .11 + i * .11, 1.18, .055, .09);
  for (const y of [.61, .73]) box(M.wood, x, y, z - .13, 1.18, .085, .035);
  plant(M, -f.canopyW / 2 + .24, f.front + .54, 1.12);
  plant(M, f.canopyW / 2 - .2, f.front + .76, .8);
  const ax = -f.canopyW * .29, az = f.front + .72;
  const ay = .395 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, ax, ay, az + s * .075, .58, .79, .035);
    transform(p, { rotX: -s * 12, about: [ax, ay, az + s * .075] });
  }
  box(M.brass, ax, .12, az, .5, .025, .31);
  const label = atlas(M.labels, ax, ay + .03, az + .101, .49, .47, '+z', [arcade ? 128 : 0, 176, 128, 80]);
  transform(label, { rotX: -12, about: [ax, ay, az + .075] });
}

export async function makeTownShop(row, kind) {
  const B = /-b-v1$/.test(row.short || row.id), arcade = kind === 'arcade', f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.942, .867, .716, 1] : [.9473, .8714, .7084, 1]); add('upper', [.8632, .7758, .6038, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('parapet', [.9473, .8714, .7084, 1]);
  add('plinth', [.5776, .521, .4125, 1]); add('floor', rgba(P.cream));
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('roof', [.1221, .1779, .2016, 1]); add('roofEdge', [.1221, .1779, .2016, 1]);
  add('canopy', [.2831, .3663, .1812, 1]); add('post', [.6172, .402, .1651, 1]);
  add('door', B ? (arcade ? [.27, .13, .085, 1] : [.11, .205, .31, 1]) : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .624, .5583, 1]); add('rim', [.27, .47, .41, 1]);
  add('brass', rgba(P.brass, .78)); add('steel', rgba(P.steel, .5));
  add('pipe', rgba(P.teal, .57)); add('dark', rgba(P.charcoal, .5));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.peach));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('pot', rgba(P.clay, .9));
  add('leaf', rgba(P.sage, .45)); add('lamp', rgba(P.butter));
  for (const name of ['mint', 'peach', 'lilac', 'butter', 'sky']) add(name, rgba(P[name]));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  shell(M, f, row, B); shopFront(M, f, B, arcade); canopy(M, f, B, arcade);
  entry(M, f, row, B, arcade); rearDoor(M, f); utilities(M, f, B); street(M, f, arcade);
  // Small framed clerestories add depth without changing the original storey heights.
  if (B) for (const x of [-f.bw * .3, 0, f.bw * .3]) pane(M, x, 4.43, f.front, 1.38, .66);
  if (B) for (const x of [-f.bw * .17, f.bw * .23]) pane(M, x, 4.43, f.back, 1.38, .66, '-z');
  for (const z of [f.cz - .25 * f.bd, f.cz + .31 * f.bd]) pane(M, f.right, 1.72, z, .95, 1.08, '+x');
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
