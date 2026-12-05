import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleArt } from './_bundle-bld407-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

export async function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 1 ? [.75, .615, .40, 1] : [.76, .605, .37, 1]);
  add('portal', [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('parapet', [.94, .855, .66, 1]);
  add('stone', [.58, .521, .4125, 1]);
  add('sandRoof', [.76, .605, .37, 1]);
  add('slate', [.12214, .17789, .20156, 1]);
  add('door', [.075, .205, .165, 1]);
  add('doorPanel', [.105, .25, .195, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('deepGlass', [.15, .13, .10, 1]);
  add('reveal', [.27, .205, .125, 1]);
  add('clayFrame', [.5776, .31855, .18448, 1]);
  add('wood', [.6172, .402, .1651, 1]);
  add('post', [.31399, .13563, .06301, 1]);
  add('bench', rgba(WOODS.oak.base, .62));
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .44));
  add('pipe', rgba(P.teal, .42));
  add('ac', rgba(P.cream, .76));
  add('steel', rgba(P.steel, .45));
  add('pot', rgba(P.clay, .65));
  add('soil', rgba(WOODS.walnut.base, .25));
  add('leaf', [.13, .31, .075, 1]);
  add('leafLight', [.23, .43, .11, 1]);
  add('flower', rgba(kind % 2 ? P.peach : P.butter, .9));
  add('curtain', rgba(P.cream, .90));
  add('lamp', rgba(P.butter));
  add('labels', [1, 1, 1, 1], { texture: 0 });
  return { materials, M, textures: [await bundleArt()] };
}

export function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

export function atlas(M, x, y, z, w, h, facing, rect) {
  const p = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 256);
  return p;
}

export function sign(M, kind, x, y, z, w, h, facing = '+z') {
  local(x, y, z, facing, () => {
    roundedBox(M.door, 0, 0, .028, w, h, .056, .012, soft);
    atlas(M, 0, 0, .061, w - .045, h - .035, '+z', [0, kind * 40, 256, 40]);
    for (const sx of [-1, 1]) cylinder(M.brass, sx * (w / 2 - .035), 0, .065, .009, .008, { axis: 'z', seg: 6, res: 10 });
  });
}

export function numberPlate(M, kind, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.door, 0, 0, .014, .24, .12, .028);
    atlas(M, 0, 0, .032, .218, .095, '+z', [kind * 64, 160, 64, 32]);
  });
}

export function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.metal, 0, 0, .022, .12, .18, .044);
    box(M.brass, 0, 0, .056, .095, .145, .05);
    box(M.lamp, 0, 0, .085, .061, .105, .015);
    box(M.metal, 0, .086, .054, .145, .025, .11);
  });
}

// Pane, 65 mm perimeter rails and 35 mm glazing bars retain the measured originals' sizes.
// Curtains and a sill ornament sit behind the glazing bars, without a texture or streak on the jade pane.
export function window(M, x, y, z, w, h, facing = '+z', ornament = false) {
  local(x, y, z, facing, () => {
    const pw = w - .13, ph = h - .13;
    box(M.reveal, 0, 0, .027, w - .045, h - .045, .052);
    box(M.glass, 0, 0, .070, pw, ph, .018);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .043, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .043, w - .13, .065, .075);
      box(M.curtain, s * (pw / 2 - .018), .01, .083, .035, ph - .04, .006);
    }
    box(M.trim, 0, 0, .096, .035, ph, .024);
    box(M.trim, 0, -.0475, .096, pw, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .090, w + .09, .07, .19);
    if (ornament && pw > .27) {
      box(M.pot, pw * .24, -ph / 2 + .055, .087, .085, .10, .013);
      ellipsoid(M.leaf, pw * .24, -ph / 2 + .145, .087, .062, .065, .008, 6);
      box(M.bench, -pw * .22, -ph / 2 + .025, .087, .085, .04, .012);
    }
  });
}

export function deepWindow(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    // A real 8 cm reveal around the original 20 x 38 cm dark aperture.
    box(M.deepGlass, 0, -.005, .030, .20, .38, .018);
    for (const s of [-1, 1]) {
      box(M.clayFrame, s * .1275, 0, .058, .055, .49, .11);
      box(M.clayFrame, 0, s * .2175, .058, .20, .055, .11);
    }
    box(M.wood, 0, -.005, .047, .016, .36, .012);
    box(M.stone, 0, -.253, .076, .345, .025, .13);
  });
}

export function door(M, x, z, { facade = z - .14, w = .72, h = 1.4, bottom = .18, facing = '+z', stepShift = 0 } = {}) {
  const depth = z - facade, yc = bottom + h / 2;
  local(x, 0, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.door, s * (w / 2 + .035), yc, -depth / 2, .07, h + .09, depth + .035);
      box(M.trim, s * (w / 2 + .04), yc + .03, -depth + .055, .08, h + .12, .08);
    }
    box(M.trim, 0, bottom + h + .08, -depth + .055, w + .16, .08, .08);
    box(M.door, 0, yc, -.030, w, h, .06);
    for (const s of [-1, 1]) box(M.doorPanel, s * w * .24, yc, .007, w * .38, h - .18, .014);
    for (const s of [-1, 0, 1]) box(M.wood, s * w * .30, yc, .020, .018, h - .20, .012);
    box(M.brass, w * .30, yc, .047, .026, .16, .028);
    for (const yy of [yc - .055, yc + .055]) box(M.brass, w * .30, yy, .031, .026, .021, .043);
    box(M.stone, 0, .04, .04 + stepShift, .90, .08, .28);
    box(M.stone, 0, .10, .16 + stepShift, .90, .08, .28);
    box(M.trim, 0, bottom - .01, .015, w + .06, .02, .11);
  });
}

export function flatRoof(M, x, eave, z, w, d, pale = false) {
  box(pale ? M.sandRoof : M.slate, x, eave + .065, z, w, .13, d);
  for (const s of [-1, 1]) {
    box(M.parapet, x + s * w / 2, eave + .14, z, .10, .28, d - .10);
    box(M.parapet, x, eave + .14, z + s * d / 2, w + .10, .28, .10);
  }
}

export function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8) {
  const P = [x, y - ry, z], N = [0, -1, 0], U = [.5, 0], I = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      P.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], l = Math.hypot(...nn);
      N.push(...nn.map(v => v / l)); U.push(j / seg, ring / 4);
    }
  }
  const top = P.length / 3; P.push(x, y + ry, z); N.push(0, 1, 0); U.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    I.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; I.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; I.push(k, top, k + 1);
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

export function dome(material, cx, y0, cz, r, h, seg = 32, rings = 8) {
  const P = [], N = [], U = [], I = [], stride = seg + 1;
  for (let i = 0; i <= rings; i++) {
    const a = i / rings * Math.PI / 2, rr = r * Math.cos(a), yy = y0 + h * Math.sin(a);
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), r / h * Math.sin(a), Math.cos(a) * Math.sin(b)], l = Math.hypot(...n);
      P.push(cx + rr * Math.cos(b), yy, cz + rr * Math.sin(b)); N.push(...n.map(v => v / l)); U.push(j / seg, i / rings);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const k = i * stride + j; I.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - r, y0, cz - r], max: [cx + r, y0 + h, cz + r] } });
}

export function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .115 * scale, z, .125 * scale, .23 * scale, { seg: 8, res: 10 });
  cylinder(M.pot, x, floor + .235 * scale, z, .14 * scale, .04 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, floor + .258 * scale, z, .11 * scale, .008, { seg: 8, res: 10 });
  box(M.wood, x, floor + .36 * scale, z, .02, .23 * scale, .02);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .055 * scale, floor + (.36 + .07 * i) * scale, z + Math.sin(a) * .05 * scale,
      .115 * scale, .11 * scale, .08 * scale, 6);
  }
  for (let i = 0; i < 2; i++) {
    const px = x + (i ? .055 : -.04) * scale, pz = z + (i ? -.025 : .045) * scale;
    box(M.leaf, px, floor + .555 * scale, pz, .012, .13 * scale, .012);
    cylinder(M.flower, px, floor + .624 * scale, pz, .029 * scale, .025 * scale, { seg: 6, res: 10 });
  }
}

export function bench(M, x, z, width = 1.0, facing = '+z', floor = 0) {
  local(x, floor, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .35, .175, 0, .05, .35, .23);
      box(M.metal, s * width * .35, .47, -.09, .035, .33, .035);
    }
    for (let i = 0; i < 3; i++) box(M.bench, 0, .375, -.08 + i * .08, width, .05, .065);
    for (const yy of [.52, .63]) box(M.bench, 0, yy, -.09, width, .08, .03);
  });
}

export function ac(M, x, y, z, facing = '-z', depth = .20) {
  local(x, y, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .22, -.24, depth / 2, .045, .045, depth + .04);
      box(M.metal, s * .22, -.16, .02, .045, .15, .04);
    }
    roundedBox(M.ac, 0, 0, depth / 2 + .01, .63, .39, depth, .02, soft);
    atlas(M, -.105, 0, depth + .016, .29, .29, '+z', [0, 192, 64, 64]);
    for (let i = 0; i < 4; i++) box(M.steel, .20, -.12 + i * .075, depth + .018, .12, .016, .012);
    box(M.pipe, .27, -.34, .028, .035, .26, .045);
  });
}

export function drain(M, x, z, top, facing = '-z', bottom = .14) {
  local(x, 0, z, facing, () => {
    cylinder(M.pipe, 0, (top + bottom) / 2, .065, .029, top - bottom, { seg: 8, res: 10 });
    for (const y of [.38, top * .58, top - .15]) box(M.metal, 0, y, .034, .085, .025, .07);
    box(M.pipe, 0, top - .03, .035, .058, .058, .12);
    cylinder(M.pipe, 0, bottom, .095, .029, .12, { axis: 'z', seg: 8, res: 10 });
  });
}

export function bins(M, x, z, facing = '-z', floor = 0, depth = .19) {
  local(x, floor, z, facing, () => {
    for (let i = 0; i < 2; i++) {
      box(i ? M.pipe : M.door, i * .30, .20, depth / 2 + .01, .245, .40, depth);
      box(M.metal, i * .30, .416, depth / 2 + .01, .26, .032, depth + .02);
      atlas(M, i * .30, .26, depth + .017, .16, .07, '+z', [128, 224, 128, 32]);
    }
  });
}

export function mailbox(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.door, 0, 0, .052, .23, .26, .104);
    box(M.brass, 0, .07, .11, .16, .017, .012);
    atlas(M, 0, -.04, .111, .17, .08, '+z', [128, 192, 128, 32]);
  });
}

export function vent(M, x, y, z) {
  cylinder(M.steel, x, y + .0475, z, .065, .095, { seg: 8, res: 10 });
  cylinder(M.slate, x, y + .1075, z, .09, .025, { seg: 8, res: 10 });
}

export function exact(row) {
  const ps = allParts().filter(p => !p.decal), lo = [0, 1, 2].map(k => Math.min(...ps.map(p => p.box.min[k]))), hi = [0, 1, 2].map(k => Math.max(...ps.map(p => p.box.max[k])));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(hi[k] - lo[k] - expected[k]) > 1e-6) throw Error(`bld407 exact axis ${k}: ${lo[k]} .. ${hi[k]} expected ${expected[k]}`);
  if (Math.abs(lo[0] + hi[0]) > 1e-6 || Math.abs(lo[2] + hi[2]) > 1e-6 || Math.abs(lo[1]) > 1e-6) throw Error('bld407 must stand on zero and be centred');
  const count = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`bld407 point budget exceeded: ${count}`);
  for (const p of allParts()) if (!Number.isInteger(p.material)) throw Error('bld407 undefined material');
}
