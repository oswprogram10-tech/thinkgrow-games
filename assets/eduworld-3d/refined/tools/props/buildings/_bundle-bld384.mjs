import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld384-art.mjs';

const soft = { seg: 1, res: 20 };
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// The original closed L14 water-play management halls share their entrance
// geometry with the reviewed L12 halls. Derive every plan from this catalog row.
function form(row) {
  const B = row.short.includes('-b-'), cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const pw = bw * (B ? .6 : .45), pd = B ? 1.5 : .95;
  const px = row.entrance.x, front = cz + bd / 2, pz = front + .3;
  return { B, cx, cz, bw, bd, pw, pd, px, pz, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: B ? 3.98 : 3.53,
    rw: bw + (B ? .1 : .3), rd: bd + .3, pf: pz + pd / 2,
    pl: px - pw / 2, pr: px + pw / 2 };
}

function face(mat, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
}

function roof(M, f, row) {
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  if (!f.B) {
    const arc = Array.from({ length: 17 }, (_, i) => [f.cx - f.rw / 2 * Math.cos(Math.PI * i / 16),
      f.eave + (row.h - f.eave) * Math.sin(Math.PI * i / 16)]);
    for (let i = 0; i < 16; i++) face(M.slate, [[...arc[i], zb], [...arc[i], zf], [...arc[i + 1], zf], [...arc[i + 1], zb]]);
    for (const s of [-1, 1]) {
      const outline = [[f.cx, f.eave, f.cz + s * f.rd / 2], ...arc.map(p => [...p, f.cz + s * f.rd / 2])];
      face(M.wall, s > 0 ? outline.reverse() : outline);
    }
    for (const s of [-1, 1]) box(M.slate, f.cx + s * (f.rw / 2 - .025), f.eave - .035, f.cz, .05, .07, f.rd);
  } else {
    const xl = f.cx - f.rw / 2, xr = f.cx + f.rw / 2, peak = 4.83;
    face(M.slate, [[xl, f.eave, zf], [xr, f.eave, zf], [xr, peak, f.cz], [xl, peak, f.cz]]);
    face(M.slate, [[xr, f.eave, zb], [xl, f.eave, zb], [xl, peak, f.cz], [xr, peak, f.cz]]);
    face(M.slate, [[xl, f.eave - .10, zb], [xl, f.eave - .10, zf], [xl, f.eave, zf], [xl, peak, f.cz], [xl, f.eave, zb]]);
    face(M.slate, [[xr, f.eave - .10, zf], [xr, f.eave - .10, zb], [xr, f.eave, zb], [xr, peak, f.cz], [xr, f.eave, zf]]);
    const radius = .08, cy = row.h - radius * Math.sqrt(3) / 2;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3;
      face(M.slate, [[xl, cy + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
        [xr, cy + radius * Math.sin(a), f.cz + radius * Math.cos(a)],
        [xr, cy + radius * Math.sin(b), f.cz + radius * Math.cos(b)],
        [xl, cy + radius * Math.sin(b), f.cz + radius * Math.cos(b)]]);
    }
    for (const z of [zb, zf]) box(M.slate, f.cx, f.eave - .05, z, f.rw, .10, .09);
    // The original low cream roof hatch stays a thin slab, fitted to the slope.
    const hx = f.cx - .32 * f.bw, hz = f.cz - .22 * f.bd;
    const yAt = z => f.eave + (peak - f.eave) * (1 - Math.abs(z - f.cz) / (f.rd / 2));
    const z0 = hz - .2925, z1 = hz + .2925, top = yAt(z1) + .012;
    for (const s of [-1, 1]) {
      const x = hx + s * .45, verts = [[x, yAt(z0), z0], [x, yAt(z1), z1], [x, top, z1], [x, top, z0]];
      face(M.steel, s > 0 ? verts.reverse() : verts);
    }
    for (const s of [-1, 1]) {
      const z = hz + s * .2925, verts = [[hx - .45, yAt(z), z], [hx + .45, yAt(z), z], [hx + .45, top, z], [hx - .45, top, z]];
      face(M.steel, s > 0 ? verts : verts.reverse());
    }
    box(M.trim, hx, top + .06, hz, .90, .12, .585);
  }
}

function shell(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (f.eave + .18) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  roof(M, f, row);
  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.slate, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .2), 2.42, f.pz, .10, .28, f.pd + .4);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .2), f.pw + .4, .28, .10);
    box(M.trim, f.cx + s * (f.bw / 2 - .07), (f.eave + .18) / 2, f.front + .009, .14, f.eave - .18, .018);
  }
  // Preserve the full original .70-deep solid olive canopy and standing sign.
  box(M.canopy, f.px, 2.115, f.pf + .30, f.pw + .25, .13, .70);
  box(M.canopy, f.px, 2.039, f.pf + .636, f.pw + .25, .022, .028);
  roundedBox(M.accent, f.px, 2.695, f.pf + .08, 1.80, .75, .09, .018, soft);
  label(M.sign, [0, f.B ? 128 : 0, 256, 128], f.px, 2.695, f.pf + .132, 1.74, .68);
  for (const s of [-1, 1]) box(M.dark, f.px + s * .57, 2.45, f.pf + .08, .035, .34, .035);
  for (const dx of [-.31, .31]) {
    box(M.dark, f.px + f.pw * dx, 2.025, f.pf + .18, .33, .05, .12);
    box(M.light, f.px + f.pw * dx, 1.991, f.pf + .18, .26, .018, .08);
  }
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .05, .14, .23, .10);
    box(M.light, 0, 0, .111, .095, .15, .022);
    box(M.dark, 0, .13, .06, .19, .03, .12);
  });
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance, depth = z - f.pf;
  if (nx !== 0 || nz !== 1 || Math.abs(depth - .20) > .00001) throw Error('Unexpected L14 entrance');
  // Opaque dark returns bridge the 20 cm from the block to the exact door plane.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .405, .94, f.pf + depth / 2, .07, 1.52, depth);
    box(M.trim, x + s * .405, .94, z - .025, .07, 1.52, .08);
  }
  box(M.trim, x, 1.665, f.pf + depth / 2, .88, .07, depth + .04);
  box(M.door, x, .88, z - .03, .72, 1.40, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .012, .018, 1.20, .020);
  box(M.brass, x + .25, .91, z + .052, .028, .23, .026);
  for (const yy of [.81, 1.01]) box(M.brass, x + .25, yy, z + .027, .028, .025, .054);
  box(M.stone, x, .04, z + .015, .98, .08, .30);
  box(M.trim, x, .115, z - .005, .88, .07, .23);
  box(M.trim, x, .165, z - .018, .84, .03, .14);
  box(M.dark, x, .184, z - .018, .65, .008, .12);
  label(M.labels, [0, 224, 128, 32], x, 1.34, z + .027, .46, .10);
  lamp(M, x + .55, 1.73, f.pf);
  box(M.accent, x - .58, 1.85, f.pf + .025, .40, .15, .05);
  label(M.labels, [f.B ? 128 : 0, 0, 128, 32], x - .58, 1.85, f.pf + .056, .37, .12);
  label(M.labels, [0, 128, 256, 32], x, 1.935, f.pf + .011, 1.55, .13);
}

function window(M, f, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    // Source jade glazing is opaque. Keep a clean, flat pane with recessed
    // display silhouettes and place every frame ahead of it without coplanarity.
    box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
    }
    if (scene === 0) {
      box(M.wood, 0, -.32, .12, w - .20, .035, .035, { uv: .6 });
      for (let i = 0; i < 3; i++) {
        roundedBox(i % 2 ? M.orange : M.accent, (i - 1) * w * .19, -.10, .124, w * .13, .36, .022, .018, soft);
        box(M.trim, (i - 1) * w * .19, -.04, .140, w * .10, .025, .01);
      }
    } else if (scene === 1) {
      box(M.wood, 0, -.32, .12, w - .20, .035, .035, { uv: .6 });
      box(M.dark, -.19 * w, .06, .12, .34, .23, .025);
      box(M.screen, -.19 * w, .065, .138, .28, .17, .01);
      box(M.dark, -.19 * w, -.14, .12, .035, .18, .02);
      box(M.trim, .20 * w, -.13, .12, .27, .32, .025);
      box(M.orange, .20 * w, -.13, .139, .17, .045, .014);
      box(M.orange, .20 * w, -.13, .139, .045, .17, .014);
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), 0, .117, .075, h - .20, .012);
      for (let i = 0; i < 2; i++) box(i ? M.accent : M.orange, w * .23 + (i - .5) * .10, -h / 2 + .17, .117, .07, .17, .018);
    }
    box(M.trim, 0, 0, .143, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .143, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .10, w + .09, .07, .19);
  });
}

function ring(M, x, y, z, r = .27) {
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8;
    const mat = i % 4 === 0 ? M.trim : M.orange;
    face(mat, [[x + r * Math.cos(a), y + r * Math.sin(a), z],
      [x + r * Math.cos(b), y + r * Math.sin(b), z],
      [x + (r - .075) * Math.cos(b), y + (r - .075) * Math.sin(b), z],
      [x + (r - .075) * Math.cos(a), y + (r - .075) * Math.sin(a), z]]);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .16 * scale, .30 * scale, { seg: 8, res: 20 });
  cylinder(M.trim, x, .29 * scale, z, .17 * scale, .045 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, .315 * scale, z, .135 * scale, .015 * scale, { seg: 8, res: 20 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .075 * scale, zz = z + Math.sin(a) * .075 * scale;
    box(M.leaf, xx, .47 * scale, zz, .018, .30 * scale, .018);
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight, xx, (.55 + i % 2 * .10) * scale, zz, .19 * scale, .27 * scale, .12 * scale, .05 * scale, soft);
    transform(leaf, { rotZ: (i - 1.5) * 18, about: [xx, .55 * scale, zz] });
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .20, z, .055, .40, .34);
    box(M.dark, x + s * width * .35, .59, z - .14, .04, .47, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .11, width, .05, .09, { uv: .75 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .64 + i * .12, z - .14, width, .085, .035, { uv: .75 });
}

function street(M, f) {
  const bx = f.pr + (f.right - f.pr) * .48;
  bench(M, bx, f.front + .44, f.B ? 1.55 : 1.30);
  plant(M, f.right - .34, f.front + .77, f.B ? 1.05 : .95);
  plant(M, f.B ? f.pr + .32 : f.pl - .32, f.pf + .13, .80);
  // Second comparison: A's original left-hand board was hidden by its wing.
  const sx = f.pr + (f.B ? .90 : .58);
  box(M.accent, sx, 1.61, f.front + .04, .93, 1.10, .08);
  label(M.labels, [f.B ? 128 : 0, 32, 128, 96], sx, 1.64, f.front + .087, .82, .88);
  const rx = f.cx + (f.B ? .37 : .35) * f.bw;
  box(M.accent, rx, 2.68, f.front + .026, .71, .75, .052);
  ring(M, rx, 2.68, f.front + .063);
  box(M.dark, rx, 3.075, f.front + .055, .10, .08, .07);
  for (let i = 0; i < 2; i++) {
    const x = f.B ? f.pr + .39 + i * .41 : f.pl - .83 - i * .41, z = f.front + .25;
    roundedBox(i ? M.accent : M.canopy, x, .26, z, .31, .52, .32, .016, soft);
    box(M.dark, x, .54, z, .35, .04, .35);
    box(M.brass, x, .45, z + .17, .11, .025, .020);
    label(M.labels, [i * 128, 160, 128, 32], x, .31, z + .167, .26, .08);
  }
  // Keep the original turquoise right-side screen and its five cream uprights.
  local(f.right, 0, f.cz, 90, () => {
    box(M.pool, 0, 1.25, .05, f.bd * .65, 1, .08);
    for (let i = 0; i < 5; i++) box(M.trim, (i - 2) * f.bd * .15, 1.25, .10, .05, 1, .04);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * f.bd * .22;
      box(M.steel, x, 1.56, .111, .07, .06, .042);
      box(M.brass, x, 1.56, .15, .025, .025, .07);
      box(M.brass, x, 1.52, .175, .025, .06, .025);
    }
    box(M.trim, 0, 1.87, .055, .84, .18, .11);
    label(M.labels, [128, 224, 128, 32], 0, 1.87, .118, .77, .13);
  });
}

function hoseReel(M, f) {
  local(f.cx + .31 * f.bw, 1.10, f.back, 180, () => {
    box(M.dark, 0, 0, .035, .15, .34, .07);
    cylinder(M.accent, 0, 0, .065, .27, .05, { axis: 'z', seg: 16, res: 20 });
    for (let j = 0; j < 3; j++) {
      const r = .23 - j * .052;
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8;
        face(M.pool, [[r * Math.cos(a), r * Math.sin(a), .098],
          [r * Math.cos(b), r * Math.sin(b), .098],
          [(r - .035) * Math.cos(b), (r - .035) * Math.sin(b), .098],
          [(r - .035) * Math.cos(a), (r - .035) * Math.sin(a), .098]]);
      }
    }
    cylinder(M.steel, 0, 0, .107, .055, .018, { axis: 'z', seg: 8, res: 20 });
    cylinder(M.pool, -.22, -.40, .113, .019, .80, { seg: 8, res: 20 });
    box(M.brass, -.22, -.84, .113, .035, .08, .035);
  });
}

function utilities(M, f) {
  const dx = f.cx - .24 * f.bw;
  local(dx, 0, f.back, 180, () => {
    box(M.door, 0, 1.055, .055, .80, 1.75, .05);
    for (const s of [-1, 1]) box(M.trim, s * .445, 1.09, .04, .07, 1.82, .08);
    box(M.trim, 0, 1.965, .04, .96, .07, .08);
    box(M.glass, 0, 1.49, .09, .50, .40, .018);
    box(M.trim, 0, 1.49, .109, .025, .40, .018);
    box(M.brass, .27, 1.03, .111, .025, .19, .028);
    box(M.brass, .15, 1.03, .124, .26, .025, .023);
    box(M.stone, 0, .045, .065, 1.02, .09, .13);
    box(M.trim, 0, .135, .05, .90, .09, .10);
    label(M.labels, [0, 192, 256, 32], 0, 2.16, .011, 1.20, .15);
  });
  lamp(M, dx + .66, 1.86, f.back, 180);
  const ax = f.cx + .12 * f.bw, ay = f.B ? 2.52 : 2.34;
  for (const s of [-1, 1]) {
    box(M.dark, ax + s * .30, ay - .27, f.back - .06, .04, .04, .12);
    box(M.dark, ax + s * .30, ay - .17, f.back - .02, .04, .18, .04);
  }
  roundedBox(M.trim, ax, ay, f.back - .06, .87, .49, .12, .020, soft);
  cylinder(M.dark, ax - .17, ay, f.back - .127, .16, .014, { axis: 'z', seg: 12, res: 20 });
  cylinder(M.steel, ax - .17, ay, f.back - .141, .05, .010, { axis: 'z', seg: 8, res: 20 });
  for (let i = -2; i <= 2; i++) box(M.steel, ax - .17, ay + i * .053, f.back - .141, .27, .013, .009);
  for (let i = 0; i < 5; i++) box(M.pipe, ax + .23, ay - .14 + i * .067, f.back - .127, .19, .017, .012);
  box(M.trim, ax + .48, ay - .32, f.back - .023, .045, .63, .046);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .13);
    cylinder(M.pipe, x, (f.eave + .10) / 2, f.back - .065, .032, f.eave - .10, { seg: 8, res: 20 });
    for (let y = .45; y < f.eave; y += 1.1) box(M.dark, x, y, f.back - .032, .08, .035, .064);
    box(M.pipe, x, .10, f.back - .09, .065, .07, .12);
  }
  if (f.B) {
    box(M.pipe, f.cx, f.eave - .10, f.back - .075, f.bw - .20, .065, .07);
    // Shallow service cabinet and insulated pipe visibly belong to this variant.
    box(M.accent, f.right - .64, 1.20, f.back - .04, .52, .70, .08);
    for (let i = 0; i < 4; i++) box(M.steel, f.right - .64, 1.05 + i * .09, f.back - .087, .35, .022, .014);
  } else {
    for (const s of [-1, 1]) {
      box(M.pipe, f.cx + s * (f.bw / 2 + .11), f.eave - .07, f.cz, .055, .07, f.bd + .24);
      box(M.pipe, f.cx + s * (f.bw / 2 - .01), f.eave - .07, f.back - .065, .29, .055, .055);
    }
    const x = f.cx - .36 * f.bw, z = f.cz - .24 * f.bd;
    const surface = f.eave + (4.68 - f.eave) * Math.sqrt(1 - ((x - f.cx) / (f.rw / 2)) ** 2);
    cylinder(M.steel, x, surface + .065, z, .085, .24, { seg: 8, res: 20 });
    cylinder(M.slate, x, surface + .195, z, .14, .045, { seg: 8, res: 20 });
  }
  hoseReel(M, f);
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(min - lo[k]) > .000002 || Math.abs(max - hi[k]) > .000002) throw Error(`L14 bound ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('pool', [.191, .533, .503, 1]);
  add('canopy', f.B ? [.31, .38, .175, 1] : [.28315, .36625, .18116, 1]);
  add('door', f.B ? [.075, .18, .28, 1] : [.13843, .26225, .22697, 1]);
  add('accent', f.B ? [.10, .23, .34, 1] : [.115, .28, .205, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('dark', rgb(P.charcoal, .33));
  add('steel', rgb(P.steel, .47)); add('pipe', rgb(P.teal, .48));
  add('curtain', rgb(f.B ? P.sky : P.peach)); add('light', rgb(P.butter));
  add('pot', rgb(f.B ? P.clay : P.teal, .72)); add('soil', rgb(P.charcoal, .24));
  add('leaf', rgb(P.sage, .35)); add('leafLight', rgb(P.mint, .49));
  add('orange', [.82, .275, .10, 1]); add('screen', rgb(P.sky, .73));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f, row);
  entrance(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f, f.px + (i ? .3 : -.3) * f.pw, 1.165,
    f.pf, .23 * f.pw + .13, 1.23, 0, i);
  for (const t of [-.3, 0, .3]) window(M, f, f.right, 2.39, f.cz + t * f.bd, .17 * f.bd + .13, .78, 90);
  street(M, f);
  utilities(M, f);
  exactBounds(row);
  // First comparison: the default .55 bake darkened the nested entrance wing
  // and the barrel's overlapping bounds. Preserve the source hues instead.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
