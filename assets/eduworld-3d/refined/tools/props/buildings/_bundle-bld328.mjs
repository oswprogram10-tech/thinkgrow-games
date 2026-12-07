import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld328-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Measured separately on all four originals; roof, porch and rack margins determine the exact catalog box.
function form(row, water) {
  const B = row.short.includes('-b-'), cx = water ? (B ? -.0475 : -.06) : 0;
  const cz = B ? -.5875 : -.39;
  const bw = row.w - (water ? (B ? .595 : .57) : (B ? .5 : .45));
  const bd = row.d - (B ? 1.675 : 1.27);
  const f = { B, water, cx, cz, bw, bd, top: B ? 3.13 : 2.53,
    left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    rw: bw + (B ? .5 : .4), rd: bd + (B ? .5 : .4),
    wx: [cx - .28 * bw, cx + .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd] };
  f.porchZ = f.front + .45;
  f.porchW = bw + .45;
  f.porchEdge = f.porchZ + .575;
  f.card = (water ? 0 : 2) + (B ? 1 : 0);
  return f;
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((p, k) => p - a[k]), v = vertices[2].map((p, k) => p - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), n = cross.map(p => p / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function gable(M, x, z, w, d, e, ridge, H) {
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2;
  face(M.slate, [[l, e, f], [r, e, f], [r, ridge, z], [l, ridge, z]]);
  face(M.slate, [[r, e, b], [l, e, b], [l, ridge, z], [r, ridge, z]]);
  // Solid dark gable ends and the narrow original eave strips, without roof texturing.
  face(M.slate, [[l, e - .11, b], [l, e - .11, f], [l, e, f], [l, ridge, z], [l, e, b]]);
  face(M.slate, [[r, e - .11, f], [r, e - .11, b], [r, e, b], [r, ridge, z], [r, e, f]]);
  for (const s of [-1, 1]) box(M.slate, x, e - .05, z + s * d / 2, w, .12, .09);
  // A small hexagonal ridge cap fixes the exact catalog height without broadening the roof.
  cylinder(M.slate, x, H - .08, z, .08, w, { axis: 'x', seg: 6, res: 20 });
}

function roof(M, f, H) {
  if (!f.B) gable(M, f.cx, f.cz, f.rw, f.rd, 2.53, 3.83, H);
  else {
    const { cx: x, cz: z, rw: w, rd: d } = f, e = 3.13, hx = w / 2, hz = d / 2;
    const fl = [x - hx, e, z + hz], fr = [x + hx, e, z + hz];
    const bl = [x - hx, e, z - hz], br = [x + hx, e, z - hz];
    const rl = [x - w * .25, H, z], rr = [x + w * .25, H, z];
    face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.slate, x, 3.13, z + s * (hz - .04), w, .12, .08);
      box(M.slate, x + s * (hx - .04), 3.13, z, .08, .12, d);
    }
    box(M.slate, x, H - .015, z, w / 2, .03, .055);
  }
  // Wide, low ventilation box seated into the rear slope, always below the retained ridge.
  const vz = f.cz - 1.08, vy = f.top + ((f.B ? H : 3.83) - f.top) * (1 - 1.08 / (f.rd / 2));
  const vx = f.cx + f.bw * .20;
  box(M.steel, vx, vy + .045, vz, .47, .17, .30);
  box(M.slate, vx, vy + .14, vz, .54, .035, .36);
  for (let i = 0; i < 4; i++) box(M.dark, vx - .15 + i * .10, vy + .055, vz - .157, .025, .08, .012);
}

function shell(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // These originals have closed walls. Retain their ochre envelope and uninterrupted flat painted colour.
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.base, f.cx, .255, f.cz, f.bw + .015, .15, f.bd + .015);
  for (const s of [-1, 1]) {
    box(M.trim, f.cx + s * (f.bw / 2 - .035), (.18 + f.top) / 2, f.front + .012, .07, f.top - .18, .024);
    box(M.trim, f.cx + s * (f.bw / 2 - .035), (.18 + f.top) / 2, f.back - .012, .07, f.top - .18, .024);
  }
  if (f.B) {
    box(M.belt, f.cx, 2.12, f.front + .008, f.bw, .055, .016);
    for (const s of [-1, 1]) box(M.belt, f.cx + s * (f.bw / 2 + .008), 2.12, f.cz, .016, .055, f.bd);
  }
  box(M.deck, f.cx, .115, f.front + .45, f.bw + .25, .13, .90);
  // Board joints stay on the porch itself, rather than extending it into a paved site base.
  const n = Math.ceil((f.bw + .25) / .45);
  for (let i = 1; i < n; i++) box(M.woodEdge, f.cx - (f.bw + .25) / 2 + i * (f.bw + .25) / n,
    .181, f.front + .45, .008, .002, .88);
}

function window(M, x, y, z, w, h, angle, display = 0) {
  local(x, y, z, angle, () => {
    const b = .065;
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - b / 2), 0, .04, b, h, .075);
      box(M.trim, 0, s * (h / 2 - b / 2), .04, w - .13, b, .075);
    }
    box(M.trim, 0, 0, .111, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .111, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    // Recessed curtain edges and tiny equipment displays read behind the proud cream rails.
    for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .105), .015, .107, .045, h - .18, '+z');
    if (display) {
      box(M.wood, 0, -h * .29, .108, w - .21, .027, .035, { uv: .6 });
      if (display === 1) {
        box(M.dark, .10, -h * .15, .109, .20, .15, .018);
        box(M.sky, .10, -h * .15 + .008, .123, .15, .10, .008);
        box(M.dark, .10, -h * .25, .109, .035, .05, .025);
      } else {
        for (let i = 0; i < 3; i++) {
          box([M.coral, M.accent, M.gold][i], -.16 + i * .16, -h * .15, .109, .10, h * .23, .02);
          box(M.paper, -.16 + i * .16, -h * .14, .125, .07, .023, .008);
        }
      }
    }
  });
}

function windows(M, f) {
  const fh = f.B ? .8675 : .91, fy = .73 + fh / 2;
  for (let i = 0; i < 2; i++) {
    window(M, f.wx[i], fy, f.front, .77, fh, 0, i ? 2 : 1);
    for (const s of [-1, 1]) window(M, f.cx + s * f.bw / 2, 1.145, f.sideZ[i], .73, .83, s * 90, s < 0 ? 2 : 0);
    window(M, f.cx + (i ? .25 : -.25) * f.bw, 1.22, f.back, .73, .78, 180, i ? 0 : 2);
    if (f.B) {
      window(M, f.wx[i], 2.63875, f.front, .77, .8675, 0);
      for (const s of [-1, 1]) window(M, f.cx + s * f.bw / 2, 2.62, f.sideZ[i], .73, .83, s * 90);
    }
  }
}

function door(M, f, row, rear = false) {
  const x = rear ? f.cx - f.bw * .31 : row.entrance.x, z = rear ? f.back : f.front;
  local(x, 0, z, rear ? 180 : 0, () => {
    const bottom = rear ? .18 : .25, h = rear ? 1.53 : 1.4, w = rear ? .68 : .72;
    box(M.door, 0, bottom + h / 2, .125, w, h, .06);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 + .0325), bottom + h / 2, .0925, .065, h + .06, .075);
    box(M.trim, 0, bottom + h + .0275, .0925, w + .13, .065, .075);
    if (!rear) {
      for (const s of [-1, 1]) {
        box(M.glass, s * .17, 1.19, .163, .22, .48, .016);
        box(M.gold, s * .25, .88, .166, .018, 1.18, .012);
      }
      box(M.gold, 0, .89, .17, .022, 1.20, .018);
      label(M.labels, [0, 128, 256, 32], 0, .61, .166, .56, .095);
    } else {
      for (let i = 0; i < 4; i++) box(M.steel, 0, 1.30 + i * .07, .163, .39, .024, .015);
      label(M.labels, [0, 160, 256, 32], 0, 1.87, .012, .65, .13);
    }
    box(M.gold, w * .29, .89, .204, .028, .22, .028);
    for (const yy of [.80, .98]) box(M.gold, w * .29, yy, .177, .025, .025, .06);
    box(M.stone, 0, rear ? .035 : .1975, rear ? .12 : .22, .90, rear ? .07 : .035, rear ? .24 : .28);
    box(M.trim, 0, rear ? .105 : .2325, rear ? .09 : .17, .88, rear ? .07 : .035, rear ? .20 : .22);
    box(M.dark, 0, rear ? .145 : .2525, rear ? .10 : .21, .63, rear ? .01 : .005, .13);
    if (rear) box(M.trim, 0, .16, .125, .75, .04, .12);
    const lx = w / 2 + .22;
    box(M.dark, lx, 1.52, .06, .12, .18, .12);
    box(M.lamp, lx, 1.52, .132, .085, .12, .024);
    box(M.dark, lx, 1.625, .08, .17, .03, .16);
  });
  // The A catalog interaction points are 175 mm outside its exact box, beyond the open porch.
  // Preserve the source facade door and an unobstructed approach on row.entrance.x; adding a new room
  // to reach that point would change the source silhouette and violate its centered footprint.
}

function canopy(M, f) {
  gable(M, f.cx, f.porchZ, f.porchW, 1.06, 2.08, 2.43, 2.4983);
  const postZ = f.front + .82;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 + .025);
    box(M.post, x, 1.13, postZ, .09, 1.90, .09);
    box(M.gold, x, .235, postZ, .098, .11, .098);
    box(M.post, x, 2.02, postZ - .08, .09, .08, .23);
  }
  // Standing sign retained at the source wall position, with a readable repeat on the canopy fascia.
  box(M.accent, f.cx, 2.075, f.front + .10, 1.8, .75, .09);
  for (const s of [-1, 1]) box(M.gold, f.cx + s * .72, 2.16, f.front + .045, .045, .52, .11);
  label(M.names, [68, f.card * 64 + 7, 425, 27], f.cx, 2.32, f.front + .152, 1.64, .13, '+z', 512, 256);
  const sz = f.porchEdge - .05;
  for (const s of [-1, 1]) box(M.dark, f.cx + s * .95, 1.97, sz - .04, .025, .13, .04);
  roundedBox(M.accent, f.cx, 1.825, sz, 3.10, .35, .065, .018, soft);
  label(M.names, [0, f.card * 64, 512, 64], f.cx, 1.825, sz + .04, 3.00, .30, '+z', 512, 256);
  // A fine cream leading edge reads as the original dark canopy with a little fabric valance.
  for (let i = 0; i < 12; i++) if (i % 2 === 0) box(M.trim,
    f.cx - f.porchW / 2 + (i + .5) * f.porchW / 12, 2.018, f.porchEdge - .004, f.porchW / 12 * .65, .055, .008);
  if (f.B) {
    const left = f.left, right = f.cx - f.bw * .1, front = f.front + 1.395, back = f.front - .025;
    for (const xx of [left, right]) for (const zz of [back + .075, front - .075]) {
      box(M.deck, xx, 1.075, zz, .09, 2.15, .09);
      box(M.gold, xx, .055, zz, .095, .11, .095);
    }
    for (let i = 0; i < 7; i++) box(M.post, left + (right - left) * i / 6, 2.195,
      (back + front) / 2, .065, .09, front - back + .06);
    // Pergola remains open between the individual rafters.
    box(M.deck, (left + right) / 2, 2.135, front - .075, right - left + .09, .10, .09);
  }
}

function plant(M, x, z, floor = .18, scale = 1) {
  cylinder(M.pot, x, floor + .12 * scale, z, .135 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.gold, x, floor + .235 * scale, z, .146 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.woodEdge, x, floor + .36 * scale, z, .025, .26 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, y = floor + (.40 + i % 2 * .10) * scale;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .065 * scale, y,
      z + Math.sin(a) * .065 * scale, .22 * scale, .18 * scale, .15 * scale, .045 * scale, soft);
    transform(p, { rotY: i * 53, about: [x, y, z] });
  }
}

function bench(M, x, z, f) {
  const width = f.water ? 1.10 : .96, floor = .18;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .37, floor + .19, z, .055, .38, .27);
    box(M.dark, x + s * width * .37, floor + .52, z - .11, .045, .43, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .405, z - .09 + i * .09, width, .05, .075, { uv: .7 });
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .60 + i * .105, z - .11, width, .075, .035, { uv: .7 });
}

function ring(M, x, y, z, radius = .205) {
  const n = 12, inner = radius * .61, d = .05;
  const p = (r, a, zz) => [x + r * Math.cos(a), y + r * Math.sin(a), z + zz];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
    const m = i % 3 === 0 ? M.paper : M.coral;
    face(m, [p(inner, a, d / 2), p(radius, a, d / 2), p(radius, b, d / 2), p(inner, b, d / 2)]);
    face(m, [p(radius, a, -d / 2), p(radius, b, -d / 2), p(radius, b, d / 2), p(radius, a, d / 2)]);
    face(m, [p(inner, b, -d / 2), p(inner, a, -d / 2), p(inner, a, d / 2), p(inner, b, d / 2)]);
  }
}

function surfboard(material, x, y, z) {
  const outline = [[-.085, -.68], [.085, -.68], [.135, -.51], [.145, -.10], [.13, .36],
    [.075, .58], [0, .68], [-.075, .58], [-.13, .36], [-.145, -.10], [-.135, -.51]];
  const point = (i, depth) => [x + outline[i][0], y + outline[i][1], z + depth];
  face(material, outline.map((_, i) => point(i, .0325)));
  face(material, outline.map((_, i) => point(i, -.0325)).reverse());
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    face(material, [point(i, -.0325), point(j, -.0325), point(j, .0325), point(i, .0325)]);
  }
}

function equipment(M, f) {
  if (f.water) {
    // Original right-hand three-level timber rack and three separate paddles, at original thickness.
    const x = f.right + .12, span = f.bd * .65, z = f.cz;
    for (const zz of [z - f.bd * .28, z + f.bd * .28]) box(M.post, x, 1.20, zz, .10, 2.20, .10);
    for (const yy of [.69, 1.29, 1.89]) box(M.deck, x, yy, z, .38, .08, span);
    for (let i = 0; i < 3; i++) {
      const zz = z + (i - 1) * f.bd * .20, px = f.right + .32;
      box(M.paper, px, 1.10, zz, .0434, 1.70, .05);
      roundedBox(M.paddle, f.right + .32, 1.825, zz, .05, .45, .16, .018, soft);
      box(M.dark, f.right + .291, 1.43, zz, .035, .08, .07);
    }
    // Compact, separate equipment bags rest on the original shelves.
    for (let i = 0; i < 2; i++) {
      box(i ? M.coral : M.accent, x + .012, .87, z + (i ? .42 : -.42), .22, .28, .38);
      box(M.gold, x + .128, .89, z + (i ? .42 : -.42), .015, .22, .045);
    }
    // A two-panel life jacket rests on the middle shelf; straps join the buoyancy panels.
    local(f.right + .24, 1.49, f.cz + .44, 90, () => {
      for (const s of [-1, 1]) box(M.coral, s * .085, 0, 0, .13, .32, .10);
      box(M.coral, 0, .125, 0, .30, .07, .10);
      box(M.gold, 0, -.035, .056, .28, .035, .012);
    });
    const rx = f.cx + f.bw / 2 + .025, rz = f.front + .88;
    box(M.dark, rx, 1.24, rz - .018, .06, .12, .10);
    ring(M, rx, 1.11, rz + .055);
  } else {
    // A pair of surfboards sits on a low wall-mounted rack between the original side windows.
    local(f.right, 0, f.cz, 90, () => {
      for (const xx of [-.30, .30]) box(M.post, xx, .90, .095, .065, 1.44, .19);
      box(M.post, 0, .36, .105, .85, .065, .23);
      for (let i = 0; i < 2; i++) {
        const xx = (i - .5) * .34;
        surfboard(i ? M.coral : M.accent, xx, 1.0725, .145);
        box(M.paper, xx, 1.0725, .185, .035, 1.04, .012);
        box(M.gold, xx, .7025, .189, .25, .07, .013);
      }
      box(M.gold, 0, 1.05, .199, .83, .045, .045);
    });
  }
  // The original wall sign's wave/round crest remains legible as a small marine emblem.
  cylinder(M.gold, f.cx, 2.075, f.front + .155, .13, .018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.accent, f.cx, 2.075, f.front + .168, .103, .012, { axis: 'z', seg: 12, res: 10 });
  for (let i = 0; i < 3; i++) box(M.paper, f.cx, 2.025 + i * .045, f.front + .178, .13, .012, .008);
}

function utilities(M, f) {
  const x = f.cx + f.bw * .12, y = f.B ? 2.58 : 1.92, z = f.back - .10;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .26, y - .26, f.back - .115, .04, .04, .25);
    box(M.dark, x + s * .26, y - .18, f.back - .02, .04, .18, .04);
  }
  roundedBox(M.paper, x, y, z, .72, .46, .22, .025, soft);
  cylinder(M.dark, x - .13, y, z - .12, .15, .018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .13, y, z - .135, .055, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .13, y + i * .045, z - .138, .25, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .20, y - .13 + i * .065, z - .117, .15, .018, .012);
  box(M.paper, x + .40, y - .30, f.back - .025, .035, .52, .05);
  for (const s of [-1, 1]) {
    const xx = f.cx + s * (f.bw / 2 - .13);
    cylinder(M.pipe, xx, (f.top + .15) / 2, f.back - .075, .031, f.top - .15, { seg: 8, res: 10 });
    for (const yy of [.42, 1.40, f.top - .2]) box(M.dark, xx, yy, f.back - .035, .08, .03, .07);
    box(M.pipe, xx, .13, f.back - .10, .062, .09, .14);
  }
  box(M.pipe, f.cx, f.top - .065, f.back - .055, f.bw, .06, .075);
  for (let i = 0; i < 2; i++) {
    const xx = f.right - .30 - i * .35, zz = f.back - .12;
    box(i ? M.accent : M.paddle, xx, .22, zz, .27, .44, .20);
    box(M.dark, xx, .46, zz, .29, .04, .22);
    label(M.labels, [i * 128, 192, 128, 32], xx, .28, zz - .108, .21, .085, '-z');
  }
  const px = f.cx - .62, pz = f.front + .024;
  box(M.accent, px, 1.53, pz, .32, .15, .048);
  label(M.labels, [f.B ? 128 : 0, f.water ? 0 : 32, 128, 32], px, 1.53, pz + .031, .29, .115);
}

function street(M, f) {
  const pz = f.front + .44;
  bench(M, f.wx[1], pz, f);
  plant(M, f.left + .22, pz, .18, f.B ? .90 : .78);
  plant(M, f.right - .22, pz, .18, .66);
  // A compact rental/safety notice on the wall beside the door.
  const nx = f.cx - f.bw * .15;
  box(M.accent, nx, 1.08, f.front + .032, .37, .47, .064);
  label(M.labels, [f.water ? 0 : 128, 64, 128, 64], nx, 1.08, f.front + .071, .32, .40);
  // Two supports, feet, hinge and clear wall separation make the small A-frame a real object.
  const ax = f.wx[0], az = pz + .11, cy = .18 + .305 * Math.cos(Math.PI / 15) + .014 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, ax, cy, az + s * .065, .43, .61, .028, { uv: .5 });
    transform(p, { rotX: -s * 12, about: [ax, cy, az + s * .065] });
  }
  box(M.gold, ax, .24, az, .33, .022, .23);
  cylinder(M.gold, ax, cy + .294, az, .013, .45, { axis: 'x', seg: 8, res: 10 });
  const p = label(M.labels, [f.water ? 0 : 128, 64, 128, 64], ax, cy + .03, az + .087,
    .35, .36);
  transform(p, { rotX: -12, about: [ax, cy, az + .065] });
}

export async function makeClubhouse(row, kind) {
  const f = form(row, kind === 'water'), materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', f.B ? [.68, .424, .135, 1] : [166 / 255, 104 / 255, 30 / 255, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('base', [.50, .33, .14, 1]); add('belt', [.74, .50, .22, 1]);
  add('glass', [.3467, .624, .5583, 1]); add('slate', [.1221, .1779, .2016, 1]);
  add('deck', [.6172, .402, .1651, 1]); add('post', [.314, .1356, .063, 1]);
  const accent = f.water ? (f.B ? [.075, .16, .255, 1] : [.10, .26, .19, 1])
    : (f.B ? [.32, .105, .075, 1] : [.065, .27, .27, 1]);
  add('accent', accent); add('door', f.B ? [.065, .17, .23, 1] : [.1384, .2623, .227, 1]);
  add('paddle', f.B ? rgb(P.sky, .65) : [.1912, .5333, .5029, 1]);
  add('gold', [.6584, .4397, .147, 1]); add('coral', rgb(f.B ? P.butter : P.clay, .80));
  add('steel', rgb(P.steel, .48)); add('pipe', rgb(P.teal, .46)); add('dark', rgb(P.charcoal, .38));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('woodEdge', [.43, .28, .115, 1]);
  add('paper', rgb(P.cream)); add('curtain', rgb(f.B ? P.peach : P.sand)); add('sky', rgb(P.sky, .74));
  add('lamp', rgb(P.butter)); add('pot', rgb(f.B ? P.teal : P.clay, .65));
  add('leaf', rgb(P.sage, .39)); add('leafLight', rgb(P.mint, .52));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f); roof(M, f, row.h); windows(M, f); door(M, f, row); door(M, f, row, true);
  canopy(M, f); equipment(M, f); utilities(M, f); street(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
