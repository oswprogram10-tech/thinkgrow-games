import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld256-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const unit = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

// As in the reviewed shop bundles, derive the plan from the row, retaining the measured original offsets.
function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.35, cz = -.425;
  return { bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2, top: B ? 5.38 : 3.98,
    canopyW: .75 * bw, glassW: .65 * bw,
    room: [-.18 * bw, cz - .2, .55 * bw, .7 * bd] };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((n, k) => n - a[k]), v = vertices[2].map((n, k) => n - a[k]);
  const normal = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8, half = false) {
  const positions = [], normals = [], uvs = [], indices = [], rings = half ? 5 : 4;
  for (let r = 0; r <= rings; r++) {
    const a = (half ? 0 : -Math.PI / 2) + r / rings * (half ? Math.PI / 2 : Math.PI);
    for (let s = 0; s <= seg; s++) {
      const b = s / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...unit([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(s / seg, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
    const k = r * (seg + 1) + s;
    indices.push(k, k + seg + 1, k + seg + 2, k, k + seg + 2, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, half ? y : y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, facing, draw) {
  const start = allParts().length;
  draw();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function window(M, x, y, z, w, h, facing = '+z', plant = false) {
  local(x, y, z, facing, () => {
    box(M.glass, 0, 0, .028, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .035), 0, .032, .07, h, .08);
      box(M.trim, 0, s * (h / 2 - .035), .032, w - .14, .07, .08);
      box(M.curtain, s * (w / 2 - .115), .025, .048, .065, h - .18, .012);
    }
    box(M.trim, 0, 0, .066, .035, h - .14, .06);
    box(M.trim, 0, -h / 2 - .02, .062, w + .09, .06, .14);
    if (plant) {
      box(M.clay, w * .23, -h / 2 + .14, .061, .14, .15, .025);
      ellipsoid(M.leaf, w * .23, -h / 2 + .3, .062, .12, .13, .018, 6);
    }
  });
}

function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.dark, 0, 0, .035, .15, .25, .07);
    box(M.lamp, 0, 0, .08, .1, .16, .025);
    box(M.dark, 0, .13, .06, .21, .035, .12);
  });
}

function rooftop(M, f, row, B) {
  box(M.roof, 0, f.top + .065, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.trim, s * (f.bw / 2 + .2), f.top + .14, f.cz, .1, .28, f.bd + .4);
    box(M.trim, 0, f.top + .14, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  if (!B) {
    // Original skylight: 1.3 m radius and .75 m rise, with clean, opaque mint glazing.
    ellipsoid(M.glass, 0, 4.1, f.cz, 1.3, .75, 1.3, 24, true);
    cylinder(M.pipe, 0, 4.115, f.cz, 1.305, .03, { seg: 24, res: 10 });
  } else {
    const [x, z, w, d] = f.room, hw = (w + .4) / 2, hd = (d + .4) / 2;
    box(M.plinth, x, 5.52, z, w + .15, .16, d + .15);
    box(M.upper, x, 6.15, z, w, 1.1, d);
    // Four original hip slopes, with the ridge along x, at the original 7.4 m catalog height.
    const fl = [x - hw, 6.7, z + hd], fr = [x + hw, 6.7, z + hd], bl = [x - hw, 6.7, z - hd], br = [x + hw, 6.7, z - hd];
    const rl = [x - hw / 2, row.h, z], rr = [x + hw / 2, row.h, z];
    face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.roof, x, 6.7, z + s * hd, w + .4, .12, .1);
      box(M.roof, x + s * hw, 6.7, z, .1, .12, d + .4);
    }
    window(M, x - w * .24, 6.16, z + d / 2 + .008, 1.04, .57);
    window(M, x + w * .24, 6.16, z + d / 2 + .008, 1.04, .57);
    window(M, x, 6.15, z - d / 2 - .008, 1.1, .52, '-z');
  }
  // A low, wide service unit never competes with the original dome or rooftop block.
  const x = f.bw * .31, z = f.cz - .95, y = f.top + .13;
  for (const s of [-1, 1]) box(M.dark, x + s * .38, y + .04, z, .07, .08, .64);
  roundedBox(M.steel, x, y + .245, z, 1.03, .33, .64, .025, { seg: 1, res: 5 });
  for (let i = 0; i < 6; i++) box(M.dark, x - .38 + i * .15, y + .245, z + .33, .055, .21, .018);
  cylinder(M.dark, x, y + .422, z, .22, .024, { seg: 12, res: 10 });
  cylinder(M.steel, x, y + .437, z, .1, .012, { seg: 10, res: 10 });
}

function garment(M, x, y, z, color, scale = 1) {
  const w = .32 * scale, h = .43 * scale;
  box(color, x, y, z, w, h, .026);
  for (const s of [-1, 1]) {
    const p = box(color, x + s * w * .61, y + h * .29, z, w * .45, h * .38, .025);
    transform(p, { rotZ: s * 25, about: [x + s * w * .61, y + h * .29, z] });
  }
  box(M.trim, x, y + h / 2 - .015, z + .02, .085 * scale, .04, .012);
}

function storefront(M, f, row, B, mart) {
  const z = f.front;
  box(M.glass, 0, 1.73, z + .07, f.glassW, 3.1, .08);
  // Original 7 cm mullions and substantial sill, all separated from the pane's front plane.
  for (let i = -2; i <= 2; i++) {
    const h = i === 0 ? 1.11 : 3.1, y = i === 0 ? 2.725 : 1.73;
    box(M.trim, i * .15 * f.bw, y, z + .13, .07, h, .07);
  }
  for (const y of [.215, 2.19, 3.245]) box(M.trim, 0, y, z + .13, f.glassW + .06, .07, .07);
  box(M.trim, 0, .18, z + .13, f.glassW + .16, .08, .18);
  const signW = mart ? 3.35 : 3.05, signZ = z + .15, index = mart ? 2 : B ? 1 : 0;
  roundedBox(M.accent, 0, 2.975, signZ, signW, .75, .11, .025, { seg: 1, res: 5 });
  atlas(M.sign, 0, 2.975, signZ + .06, signW - .08, .66, '+z', [0, index * 84, 512, 84], 512, 256);
  // Merchandise occupies shallow display recesses while the broad glazing remains clean flat mint.
  for (const s of [-1, 1]) {
    const x = s * f.bw * .22, width = f.bw * .2;
    box(M.wood, x, .56, z + .14, width, .055, .055);
    if (!mart) {
      box(M.brass, x, 1.67, z + .137, width, .025, .025);
      for (let i = 0; i < 3; i++) {
        const gx = x + (i - 1) * width * .28;
        box(M.brass, gx, 1.53, z + .135, .014, .28, .015);
        garment(M, gx, 1.23, z + .139, [M.blush, M.navy, M.butter][(i + (B ? 1 : 0)) % 3], .9);
      }
      for (let i = 0; i < 3; i++) {
        roundedBox(i % 2 ? M.clay : M.navy, x + (i - 1) * width * .27, .6475, z + .15, width * .2, .12, .035, .015, { seg: 1, res: 5 });
      }
    } else {
      for (const yy of [.93, 1.39]) {
        box(M.wood, x, yy, z + .14, width, .04, .055);
        for (let i = 0; i < 5; i++) {
          const px = x + (i - 2) * width * .18, h = .19 + i % 2 * .08;
          box([M.butter, M.blush, M.mint, M.clay, M.navy][i], px, yy + .025 + h / 2, z + .14, width * .12, h, .03);
          box(M.trim, px, yy + .11, z + .162, width * .1, .04, .012);
        }
      }
    }
  }
  atlas(M.labels, -.76, 1.81, z + .182, .39, .13, '+z', [0, 42, 128, 38]);
  atlas(M.labels, f.glassW / 2 - .53, 1.86, z + .181, .72, .38, '+z', [mart ? 128 : 0, 84, 128, 70]);
  if (B) for (const x of [-f.bw * .25, 0, f.bw * .25]) window(M, x, 4.43, z + .006, 1.3, .71);
}

function canopy(M, f, row, B) {
  box(M.canopy, 0, 2.365, f.front + .55, f.canopyW, .13, 1.1);
  const count = Math.floor(f.canopyW / .46);
  for (let i = 0; i < count; i++) box(M.trim, -f.canopyW / 2 + (i + .5) * f.canopyW / count, 2.352, row.d / 2 - .004, .085, .08, .008);
  for (const s of [-1, 1]) {
    const x = s * (f.canopyW / 2 - .1), z = row.d / 2 - .1;
    box(M.post, x, 1.15, z, .1, 2.3, .1);
    box(M.brass, x, .055, z, .14, .11, .14);
    box(M.post, x, 2.22, f.front + .53, .1, .1, .98);
  }
  box(M.dark, 0, 2.278, f.front + .42, .58, .045, .17);
  box(M.lamp, 0, 2.247, f.front + .42, .47, .018, .12);
}

function entry(M, f, row, B, mart) {
  const x = row.entrance?.x ?? 0, z = f.front + .155;
  // The catalog interaction marker is .2 m beyond the footprint. Keep the original recessed shop door and a
  // clear approach on that axis; the outer step reaches the exact footprint edge, without expanding the mesh.
  for (const s of [-1, 1]) box(M.trim, x + s * .465, 1.12, z, .07, 1.88, .09);
  box(M.trim, x, 2.025, z, .86, .07, .09);
  box(M.door, x, 1.08, z + .025, .86, 1.8, .065);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .21, 1.46, z + .068, .24, .72, .018);
    box(M.brass, x + s * .31, 1.09, z + .091, .023, .27, .027);
    box(M.door, x + s * .21, .32, z + .067, .38, .16, .018);
  }
  box(M.brass, x, 1.095, z + .08, .025, 1.7, .02);
  box(M.plinth, x, .03, f.front + .875, 1.06, .06, .45);
  box(M.plinth, x, .06, f.front + .55, 1.02, .12, .4);
  box(M.trim, x, .09, f.front + .29, .98, .18, .32);
  box(M.dark, x, .184, f.front + .28, .75, .008, .19);
  lamp(M, x - .68, 1.83, f.front + .015);
  const index = mart ? 2 : B ? 1 : 0;
  box(M.accent, -f.glassW / 2 - .35, 1.85, f.front + .032, .41, .2, .064);
  atlas(M.labels, -f.glassW / 2 - .35, 1.85, f.front + .07, .38, .16, '+z', [index * 84, 0, 84, 40]);
}

function plant(M, x, z, size = 1) {
  cylinder(M.clay, x, .15 * size, z, .18 * size, .3 * size, { seg: 8, res: 10 });
  cylinder(M.trim, x, .29 * size, z, .19 * size, .04 * size, { seg: 8, res: 10 });
  box(M.wood, x, .43 * size, z, .035, .32 * size, .035);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .09 * size, (.49 + i % 2 * .13) * size,
      z + Math.sin(a) * .07 * size, .16 * size, .16 * size, .11 * size, 6);
  }
}

function bench(M, x, z, w = 1.3) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .35, .2, z, .07, .4, .32);
    box(M.dark, x + s * w * .35, .52, z - .12, .045, .45, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .12 + i * .11, w, .05, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .61 + i * .1, z - .14, w, .075, .035);
}

function saleBoard(M, x, z, mart) {
  const angle = 12, cy = .36 * Math.cos(Math.PI / 15) + .02 * Math.sin(Math.PI / 15) + .00001;
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, cy, z + s * .08, .5, .72, .04);
    transform(p, { rotX: -s * angle, about: [x, cy, z + s * .08] });
  }
  const p = atlas(M.labels, x, cy + .045, z + .103, .43, .48, '+z', [mart ? 128 : 0, 84, 128, 70]);
  transform(p, { rotX: -angle, about: [x, cy, z + .08] });
  box(M.brass, x, .12, z, .42, .025, .34);
}

function cart(M, x, z) {
  for (const sx of [-1, 1]) {
    box(M.steel, x + sx * .19, .27, z, .027, .36, .027);
    box(M.steel, x + sx * .19, .53, z - .2, .026, .48, .026);
    for (const sz of [-1, 1]) cylinder(M.dark, x + sx * .2, .065, z + sz * .18, .065, .036, { axis: 'x', seg: 8, res: 10 });
  }
  box(M.steel, x, .13, z, .4, .027, .43);
  box(M.steel, x, .44, z, .43, .027, .44);
  box(M.clay, x, .775, z - .2, .46, .04, .04);
  for (const y of [.48, .7]) {
    for (const s of [-1, 1]) {
      box(M.steel, x + s * .22, y, z, .02, .02, .45);
      box(M.steel, x, y, z + s * .22, .44, .02, .02);
    }
  }
  for (const s of [-1, 0, 1]) box(M.steel, x + s * .15, .57, z + .22, .016, .24, .016);
}

function airConditioner(M, f, B) {
  const x = f.bw / 2, z = f.cz + .2, y = B ? 3.02 : 2.05;
  for (const s of [-1, 1]) box(M.dark, x + .1, y - .265, z + s * .27, .2, .05, .04);
  roundedBox(M.trim, x + .11, y, z, .2, .49, .78, .024, { seg: 1, res: 5 });
  cylinder(M.dark, x + .217, y, z + .12, .17, .014, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, x + .228, y, z + .12, .061, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.steel, x + .216, y - .15 + i * .07, z - .23, .015, .025, .16);
  box(M.pipe, x + .035, y - .45, z - .31, .045, .44, .045);
}

function service(M, f, B, mart) {
  const x = -f.bw * .25, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .445, 1.12, z - .04, .07, 1.88, .08);
  box(M.trim, x, 2.025, z - .04, .96, .07, .08);
  box(M.door, x, 1.075, z - .065, .82, 1.79, .065);
  box(M.brass, x - .27, 1.06, z - .114, .03, .23, .034);
  box(M.plinth, x, .06, z - .12, 1.02, .12, .24);
  box(M.trim, x, .15, z - .07, .88, .06, .14);
  atlas(M.labels, x, 2.22, z - .009, .77, .21, '-z', [128, 42, 128, 38]);
  lamp(M, x + .65, 1.81, z - .006, '-z');
  if (mart) {
    const lx = f.bw * .14;
    box(M.accent, lx, 1.36, z - .04, 2.19, 2.4, .08);
    for (let i = 0; i < 10; i++) box(M.steel, lx, .3 + i * .23, z - .088, 2.04, .19, .023);
    box(M.trim, lx, 2.65, z - .07, 2.3, .12, .14);
    atlas(M.labels, lx, 2.91, z - .009, .94, .19, '-z', [128, 158, 128, 26]);
  } else window(M, f.bw * .15, 2.27, z - .008, 1.65, .82, '-z', true);
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .15), top = f.top + .14;
    cylinder(M.pipe, px, (top + .16) / 2, z - .07, .037, top - .16, { seg: 8, res: 10 });
    for (let y = .5; y < top; y += 1.2) box(M.dark, px, y, z - .04, .11, .035, .08);
    cylinder(M.pipe, px, .16, z - .11, .037, .1, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.bw * .36 + i * .38;
    box(i ? M.accent : M.canopy, bx, .24, z - .12, .3, .48, .21);
    box(M.dark, bx, .495, z - .12, .32, .04, .22);
    atlas(M.labels, bx, .29, z - .232, .23, .08, '-z', [i * 85, 222, 85, 34]);
  }
  airConditioner(M, f, B);
}

export default async function make(row) {
  const mart = row.short.includes('-04-'), B = row.h > 6, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', mart ? rgb([244, 228, 197]) : B ? rgb([239, 222, 185]) : [.9473, .8714, .7084, 1]);
  add('upper', [.9473, .8714, .7084, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', [.2831, .3663, .1812, 1]); add('post', [.6172, .402, .1651, 1]);
  add('door', B && !mart ? [.09, .16, .27, 1] : [.1384, .2623, .227, 1]);
  add('accent', B && !mart ? [.09, .16, .27, 1] : [.1384, .2623, .227, 1]);
  add('plinth', [.5776, .521, .4125, 1]); add('brass', rgb(P.brass, .74));
  add('steel', rgb(P.steel, .52)); add('dark', rgb(P.charcoal, .43)); add('pipe', rgb(P.teal, .57));
  add('curtain', rgb(B ? P.lilac : P.peach)); add('lamp', rgb(P.butter));
  add('leaf', rgb(P.sage, .42)); add('leafLight', rgb(P.mint, .59));
  for (const name of ['clay', 'blush', 'navy', 'butter', 'mint']) add(name, rgb(P[name], name === 'navy' ? .65 : 1));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('brick', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });

  box(M.plinth, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // Intermediate wall vertices avoid carrying the floor/eave occlusion across an entire flat facade.
  box(M.wall, 0, (f.top + .18) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: 1.1 });
  box(M.brick, 0, .3, f.cz, f.bw + .012, .24, f.bd + .012, { uv: 1.5 });
  rooftop(M, f, row, B); storefront(M, f, row, B, mart); canopy(M, f, row, B); entry(M, f, row, B, mart);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 + .007), facing = s > 0 ? '+x' : '-x';
    for (const z of [f.cz - f.bd * .23, f.cz + f.bd * .27]) window(M, x, B ? 4.26 : 2.07, z, 1.2, .93, facing, true);
  }
  service(M, f, B, mart);
  plant(M, -f.canopyW / 2 + .35, f.front + .52, B ? 1.1 : .9);
  plant(M, f.canopyW / 2 - .32, f.front + .55, .76);
  saleBoard(M, -f.bw * .18, f.front + .62, mart);
  if (mart) {
    cart(M, f.bw * .19, f.front + .58);
    cart(M, f.bw * .25, f.front + .58);
    bench(M, -f.bw * .42, f.front + .46, .78);
  } else bench(M, f.bw * .2, f.front + .56, 1.3);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
