import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld225-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = v => { const length = Math.hypot(...v); return v.map(x => x / length); };

function face(material, vertices) {
  const [a, b, c] = vertices, u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function localAt(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

// Measured original hipped roofs: the ridge is half the eave span and runs along x.
function hip(M, x, z, w, d, eave, top) {
  const xl = x - w / 2 + .05, xr = x + w / 2 - .05;
  const b = z - d / 2 + .05, f = z + d / 2 - .05;
  const rl = [x - (w - .1) / 4, top, z], rr = [x + (w - .1) / 4, top, z];
  face(M.roof, [[xl, eave, f], [xr, eave, f], rr, rl]);
  face(M.roof, [[xr, eave, b], [xl, eave, b], rl, rr]);
  face(M.roof, [[xl, eave, b], [xl, eave, f], rl]);
  face(M.roof, [[xr, eave, f], [xr, eave, b], rr]);
  for (const s of [-1, 1]) {
    box(M.roof, x, eave, z + s * (d / 2 - .05), w - .1, .12, .1);
    box(M.roof, x + s * (w / 2 - .05), eave, z, .1, .12, d - .1);
  }
  box(M.roofEdge, x, top - .015, z, (w - .1) / 2, .03, .055);
}

function dome(M, z, radius, eave, height) {
  const seg = 24, rings = 6;
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const a = j / rings * Math.PI / 2;
    for (let i = 0; i <= seg; i++) {
      const b = i / seg * Math.PI * 2, nx = Math.cos(a) * Math.cos(b), nz = Math.cos(a) * Math.sin(b);
      positions.push(radius * nx, eave + height * Math.sin(a), z + radius * nz);
      normals.push(...normal([nx / radius, Math.sin(a) / height, nz / radius]));
      uvs.push(i / seg, j / rings);
      if (j < rings && i < seg) {
        const k = j * (seg + 1) + i;
        indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
      }
    }
  }
  allParts().push({ material: M.roof, positions, normals, uvs, indices,
    box: { min: [-radius, eave, z - radius], max: [radius, eave + height, z + radius] } });
  cylinder(M.roofEdge, 0, eave, z, radius, .085, { seg: 24, res: 10 });
}

function pane(M, x, y, z, w, h, facing = '+z', display = false, ocean = false) {
  localAt(x, y, z, facing, () => {
    // The original opaque jade pane remains flat and untextured, behind independent frame rails.
    box(M.glass, 0, 0, .043, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .095, .035, h - .13, .024);
    box(M.trim, 0, -.05, .095, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .025, .1, w + .1, .07, .2);
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .105), .025, .068, .055, h - .2, .018);
    if (display === 'ship') {
      // The original marine museum's ship relief retains its hull, separate cabin, and mast.
      // Short hidden brackets connect the relief to the wall rather than leaving it floating.
      for (const s of [-1, 1]) box(M.steel, s * .18, .07, .075, .04, .04, .15);
      for (const s of [-1, 1]) box(M.steel, s * .23, -.27, .075, .04, .04, .15);
      box(M.steel, -.045, .4, .075, .025, .04, .15);
      const hull = [[-.54, -.12], [.54, -.12], [.315, -.435], [-.27, -.435]];
      face(M.trim, hull.map(([xx, yy]) => [xx, yy, .175]).reverse());
      face(M.trim, hull.map(([xx, yy]) => [xx, yy, .14]));
      for (let i = 0; i < hull.length; i++) {
        const a = hull[i], b = hull[(i + 1) % hull.length];
        face(M.trim, [[...a, .14], [...b, .14], [...b, .175], [...a, .175]]);
      }
      box(M.trim, 0, .096, .14, .54, .342, .035);
      box(M.trim, -.045, .411, .14, .072, .27, .035);
      for (const xx of [-.16, 0, .16]) box(M.door, xx, .12, .163, .095, .12, .012);
      box(M.brass, -.045, .49, .166, .15, .07, .018);
      for (const xx of [-.2, .03, .26]) cylinder(M.brass, xx, -.245, .185, .035, .02, { axis: 'z', seg: 8, res: 10 });
    } else if (display) {
      box(M.wood, 0, -h * .31, .082, w - .2, .035, .055);
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * w * .24;
        if (ocean) {
          const p = box(i % 2 ? M.butter : M.coral, xx, -h * .2, .074, .18, .11, .035);
          transform(p, { rotZ: i % 2 ? -12 : 12, about: [xx, -h * .2, .074] });
          box(M.cream, xx + .04, -h * .18, .098, .025, .025, .01);
        } else {
          box(i % 2 ? M.butter : M.sky, xx, -h * .19, .074, .15, .18, .035);
          box(M.cream, xx, -h * .19, .097, .1, .035, .012);
        }
      }
    } else {
      box(M.pot, w * .25, -h * .32, .077, .13, .13, .04);
      box(M.leaf, w * .25, -h * .2, .077, .19, .13, .034);
    }
  });
}

function plant(M, x, z, scale = 1, ground = 0) {
  cylinder(M.pot, x, ground + .14 * scale, z, .16 * scale, .28 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, ground + .28 * scale, z, .17 * scale, .04 * scale, { seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .09 * scale,
      ground + (.42 + i % 2 * .09) * scale, z + Math.sin(a) * .08 * scale,
      .22 * scale, .2 * scale, .14 * scale, .04 * scale, { seg: 1, res: 10 });
    transform(p, { rotY: i * 40, rotZ: (i % 2 ? -1 : 1) * 20,
      about: [x + Math.cos(a) * .09 * scale, ground + (.42 + i % 2 * .09) * scale, z + Math.sin(a) * .08 * scale] });
  }
}

function bench(M, x, z, width = 1.45) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .2, z, .065, .4, .36);
    box(M.dark, x + s * width * .36, .56, z - .14, .04, .5, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .12 + i * .12, width, .055, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .64 + i * .11, z - .14, width, .08, .045);
}

function lamp(M, x, y, z, facing = '+z') {
  localAt(x, y, z, facing, () => {
    box(M.dark, 0, 0, .035, .11, .23, .07);
    box(M.lamp, 0, .005, .096, .15, .15, .065);
    box(M.dark, 0, .11, .09, .21, .045, .17);
  });
}

function door(M, x, z, height = 1.96, width = .9, facing = '+z', rear = false) {
  localAt(x, 0, z, facing, () => {
    const bottom = .14, cy = bottom + height / 2;
    box(M.door, 0, cy, -.035, width, height, .07);
    for (const s of [-1, 1]) {
      box(M.trim, s * (width / 2 + .035), cy, -.026, .07, height + .1, .1);
      box(M.brass, s * width * .34, cy, .012, .018, height - .2, .018);
    }
    box(M.trim, 0, bottom + height + .035, -.026, width + .14, .07, .1);
    if (!rear) for (const s of [-1, 1]) box(M.glass, s * width * .22, cy + .21, .01, width * .28, height * .4, .018);
    box(M.brass, width * .27, cy - .04, .037, .025, .25, .022);
    for (const dy of [-.1, .1]) box(M.brass, width * .27, cy - .04 + dy, .019, .03, .025, .038);
    box(M.plinth, 0, .035, -.08, width + .2, .07, .26);
    box(M.trim, 0, .105, -.115, width + .1, .07, .19);
    box(M.dark, 0, .144, -.06, width * .75, .008, .12);
    atlas(M.labels, 0, rear ? bottom + height + .21 : .58, .007, rear ? .53 : .48, rear ? .12 : .12,
      '+z', [rear ? 128 : 0, 224, 128, 32]);
  });
}

function sign(M, x, y, z, w, h, weather) {
  roundedBox(M.door, x, y, z - .055, w, h, .09, .018, { seg: 1, res: 10 });
  for (const s of [-1, 1]) {
    box(M.brass, x + s * (w / 2 - .016), y, z - .0075, .032, h, .015);
    box(M.brass, x, y + s * (h / 2 - .016), z - .0075, w - .064, .032, .015);
  }
  atlas(M.sign, x, y, z - .004, w - .07, h - .07, '+z', [0, weather ? 0 : 128, 512, 128], 512, 256);
}

function poster(M, x, y, z, weather, facing = '+z') {
  localAt(x, y, z, facing, () => {
    box(M.trim, 0, 0, .025, .71, .91, .05);
    atlas(M.labels, 0, 0, .055, .61, .8, '+z', [weather ? 0 : 128, 0, 128, 132]);
    box(M.dark, 0, .49, .04, .78, .045, .1);
  });
}

function utilities(M, f, B) {
  const { bw, bd, cz, top } = f, back = cz - bd / 2, left = -bw / 2;
  const acZ = cz + .22, acY = 2.25;
  for (const s of [-1, 1]) box(M.dark, left - .105, acY - .265, acZ + s * .27, .21, .045, .045);
  roundedBox(M.trim, left - .115, acY, acZ, .23, .48, .78, .02, { seg: 1, res: 10 });
  cylinder(M.dark, left - .236, acY, acZ - .13, .16, .012, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, left - .242, acY, acZ - .13, .07, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.steel, left - .237, acY - .12 + i * .08, acZ + .24, .015, .02, .17);
  box(M.pipe, left - .025, acY - .47, acZ + .28, .05, .45, .045);
  for (const s of [-1, 1]) {
    const x = s * (bw / 2 - .13), z = back - .075;
    cylinder(M.pipe, x, (top + .15) / 2, z, .035, top - .15, { seg: 8, res: 10 });
    for (const y of [.45, 1.65, 2.85]) box(M.dark, x, y, back - .04, .09, .04, .08);
    cylinder(M.pipe, x, .15, back - .11, .035, .12, { axis: 'z', seg: 8, res: 10 });
  }
  const bx = bw * .16;
  for (let i = 0; i < 2; i++) {
    box(i ? M.leafLight : M.navy, bx + i * .4, .235, back - .12, .31, .47, .21);
    box(M.dark, bx + i * .4, .49, back - .12, .34, .04, .23);
    box(M.trim, bx + i * .4, .31, back - .232, .13, .09, .014);
  }
  // A framed service door is kept distinct from the two original rear windows.
  door(M, 0, back - .105, 1.68, .76, '-z', true);
  lamp(M, -.65, 1.64, back - .012, '-z');
  if (B) {
    const x = bw * .29, z = cz - .7;
    box(M.dark, x, 3.86, z, .62, .1, .62);
    cylinder(M.steel, x, 4.18, z, .27, .54, { seg: 10, res: 10 });
    for (const y of [3.96, 4.39]) cylinder(M.pipe, x, y, z, .28, .035, { seg: 10, res: 10 });
    cylinder(M.steel, x, 4.47, z, .29, .05, { seg: 10, res: 10 });
    box(M.pipe, x + .34, 4.04, z, .14, .04, .04);
    box(M.pipe, x + .4, 3.94, z, .04, .24, .04);
  } else {
    const x = 1.75, z = cz - .95;
    box(M.roof, x, 3.72, z, .4, .3, .38);
    box(M.steel, x, 3.89, z, .49, .045, .46);
  }
}

function terrace(M, f, row) {
  box(M.roof, 0, 3.745, f.cz, row.w - .1, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.trim, s * (row.w / 2 - .05), 3.82, f.cz, .1, .28, f.bd + .5);
    box(M.trim, 0, 3.82, f.cz + s * (f.bd / 2 + .2), row.w - .2, .28, .1);
  }
  const [x, z, w, d] = f.room;
  // Full original rooftop room: its visible metre-high walls stand above the terrace.
  box(M.plinth, x, 3.57, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.15, z, w, 1, d);
  hip(M, x, z, w + .5, d + .5, 4.65, row.h);
  box(M.door, x, 4.14, z + d / 2 + .018, .61, .67, .036);
  for (let i = 0; i < 5; i++) box(M.trim, x, 3.93 + i * .1, z + d / 2 + .041, .5, .035, .014);
}

function weatherDetails(M, f) {
  const x = -2.65, z = f.front + .38;
  // Stevenson screen on four legs, louvered face and a nearby rain gauge.
  for (const dx of [-.24, .24]) for (const dz of [-.16, .16]) box(M.steel, x + dx, .35, z + dz, .045, .7, .045);
  box(M.cream, x, .84, z, .62, .36, .42);
  box(M.trim, x, 1.055, z, .72, .07, .53);
  for (let i = 0; i < 5; i++) box(M.pipe, x, .7 + i * .065, z + .22, .51, .02, .02);
  cylinder(M.steel, x + .67, .31, z, .075, .62, { seg: 8, res: 10 });
  cylinder(M.sky, x + .67, .65, z, .1, .06, { seg: 8, res: 10 });
  // The weather mast stands on the flat roof, safely below the unchanged hip ridge.
  const mx = 2.65, mz = f.cz + .3;
  box(M.dark, mx, 3.85, mz, .25, .08, .25);
  cylinder(M.steel, mx, 4.39, mz, .028, 1.04, { seg: 8, res: 10 });
  box(M.brass, mx, 4.88, mz, .64, .028, .028);
  box(M.brass, mx, 4.88, mz, .028, .028, .64);
  for (const [dx, dz] of [[.3, 0], [-.3, 0], [0, .3], [0, -.3]])
    cylinder(M.sky, mx + dx, 4.9, mz + dz, .075, .065, { seg: 8, res: 10 });
  box(M.cream, mx, 4.62, mz, .53, .025, .025);
  box(M.coral, mx + .2, 4.7, mz, .16, .16, .025);
  poster(M, -2.8, 2.78, f.front + .008, true);
  // Readable wall thermometer beside the round entrance, with a bulb and real tick marks.
  const tx = 2.01, tz = f.front + .02;
  roundedBox(M.trim, tx, 1.78, tz, .23, 1.32, .04, .02, { seg: 1, res: 10 });
  box(M.coral, tx - .035, 1.72, tz + .027, .034, .88, .014);
  cylinder(M.coral, tx - .035, 1.24, tz + .028, .063, .018, { axis: 'z', seg: 10, res: 10 });
  for (let i = 0; i < 8; i++) box(M.dark, tx + .055, 1.36 + i * .115, tz + .027, i % 2 ? .045 : .07, .014, .014);
}

function stripedAwning(M, x, z) {
  const width = 1.5, y = 2.26, depth = .32;
  // Every stripe is one solid adjoining section; the pitched slab touches the wall at its high edge.
  for (let i = 0; i < 10; i++) {
    const xx = x - width / 2 + (i + .5) * width / 10;
    const p = box(i % 2 ? M.trim : M.navy, xx, y, z + depth / 2, width / 10, .045, depth);
    transform(p, { rotX: 10, about: [xx, y, z + depth / 2] });
    box(i % 2 ? M.trim : M.navy, xx, y - .058, z + depth - .005, width / 10, .075, .024);
  }
  for (const s of [-1, 1]) box(M.brass, x + s * .63, y - .08, z + .14, .025, .04, .28);
}

function portico(M, f, B) {
  const width = f.bw * .78, z = f.front + .35;
  box(M.wall, 0, 3.05, z, width, .2, 1.05);
  for (const t of [-1, -1 / 3, 1 / 3, 1]) {
    const x = t * (f.bw * .3 - .005);
    box(M.trim, x, 1.55, f.front + .55, .16, 2.8, .16);
    box(M.plinth, x, .075, f.front + .55, .25, .15, .25);
    box(M.trim, x, .2, f.front + .55, .22, .1, .22);
    box(M.trim, x, 2.89, f.front + .55, .23, .12, .23);
  }
  if (B) {
    // Original six-sided narrow gable, including its triangular ends and full 6.97 m length.
    const b = -2.334, fr = f.extentFront;
    face(M.roof, [[-.55, 3.15, fr], [0, 3.7, fr], [0, 3.7, b], [-.55, 3.15, b]]);
    face(M.roof, [[0, 3.7, fr], [.55, 3.15, fr], [.55, 3.15, b], [0, 3.7, b]]);
    face(M.roof, [[-.55, 3.05, fr], [.55, 3.05, fr], [.55, 3.15, fr], [0, 3.7, fr], [-.55, 3.15, fr]]);
    face(M.roof, [[.55, 3.05, b], [-.55, 3.05, b], [-.55, 3.15, b], [0, 3.7, b], [.55, 3.15, b]]);
    for (const s of [-1, 1]) box(M.roofEdge, s * .55, 3.1, (b + fr) / 2, .09, .12, fr - b);
    cylinder(M.roofEdge, 0, 3.725, (b + fr) / 2, .0433, fr - b, { axis: 'z', seg: 6, res: 10 });
    // Fine posts ground the projecting end without changing the original canopy section.
    for (const s of [-1, 1]) box(M.trim, s * .49, 1.525, fr - .13, .09, 3.05, .09);
  }
}

function makeMaterials(weather, B) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', weather ? [.8632, .7758, .6038, 1] : B ? [.9, .753, .509, 1] : [.8632, .7758, .6038, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('cream', rgb(P.cream));
  add('plinth', [.5776, .521, .4125, 1]); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('roof', [.1221, .1779, .2016, 1]); add('roofEdge', [.112, .161, .18, 1]);
  add('door', weather ? [.1384, .2623, .227, 1] : B ? [.12, .22, .31, 1] : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .624, .5583, 1]); add('brass', [.6172, .402, .1651, 1]);
  add('steel', rgb(P.steel, .5)); add('pipe', rgb(P.teal, .48)); add('dark', rgb(P.charcoal, .36));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('pot', rgb(P.clay, .68));
  add('leaf', rgb(P.sage, .34)); add('leafLight', rgb(P.mint, .46));
  add('curtain', rgb(weather ? P.butter : B ? P.sky : P.peach));
  add('sky', rgb(P.sky)); add('butter', rgb(P.butter)); add('coral', rgb(P.clay)); add('navy', rgb(P.navy, .54));
  add('lamp', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

export async function makeMuseum(row, weather = false) {
  const B = row.h > 5, { materials, M } = makeMaterials(weather, B);
  let f;
  if (weather) {
    const bd = row.d - 2.5083, back = -row.d / 2 + .25;
    f = { bw: row.w - .5, bd, cz: back + bd / 2, front: back + bd, top: 3.68,
      room: [-1.818285, -1.6872, 3.32035, 3.5291] };
  } else if (B) {
    const bd = 5.2364, back = -row.d / 2 + .25;
    f = { bw: row.w - .5, bd, cz: back + bd / 2, front: back + bd, top: 3.68,
      room: [-2.00376, -2.395765, 3.65904, 3.24657], extentFront: row.d / 2 };
  } else {
    // The A catalog's approach point is .175 m outside its nominal centered footprint.
    // Retain exact depth and original roof span; shift its plan .175 m to reach that point.
    const offset = row.entrance.z - row.d / 2, bd = 5.48, back = -row.d / 2 + .25 + offset;
    f = { bw: row.w - .5, bd, cz: back + bd / 2, front: back + bd, top: 3.38,
      extentFront: row.entrance.z, offset };
  }
  box(M.plinth, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  // A limited masonry skirt leaves the large original cream wall planes completely flat.
  box(M.brick, 0, .29, f.cz, f.bw + .015, .22, f.bd + .015, { uv: 1.6 });
  if (B) terrace(M, f, row);
  else hip(M, 0, f.cz, row.w, f.bd + .5, 3.38, row.h);

  const back = f.cz - f.bd / 2;
  for (const s of [-1, 1]) pane(M, s * f.bw * .325, 1.32, back - .012, 1.26, 1.32, '-z');
  for (const s of [-1, 1]) pane(M, f.bw / 2 + .012, 1.58, f.cz + s * f.bd * .255, 1.22, 1.32, '+x', true, !weather);
  utilities(M, f, B);

  if (weather) {
    const drumZ = f.front + .2, radius = 1.81829;
    cylinder(M.trim, 0, 1.485, drumZ, radius, 2.65, { seg: 24, res: 10 });
    dome(M, drumZ, radius + .12, 2.81, .75);
    const ez = row.entrance.z;
    const faceZ = drumZ + radius, depth = ez - faceZ;
    for (const s of [-1, 1]) box(M.trim, s * .505, 1.06, faceZ + (depth - .13) / 2, .1, 1.84, depth + .155);
    box(M.trim, 0, 1.96, faceZ + (depth - .13) / 2, 1.11, .12, depth + .155);
    door(M, row.entrance.x, ez, 1.69, .9);
    sign(M, 0, 2.325, row.d / 2, 1.3, .75, true);
    for (const s of [-1, 1]) lamp(M, s * .7, 1.6, drumZ + Math.sqrt(radius * radius - .7 * .7) - .025);
    box(M.door, -2.04, 1.95, f.front + .022, .34, .14, .044);
    atlas(M.labels, -2.04, 1.95, f.front + .049, .3, .11, '+z', [0, 136, 128, 36]);
    for (const s of [-1, 1]) pane(M, s * 2.8, 1.55, f.front + .012, 1.15, 1.32, '+z', true);
    weatherDetails(M, f);
    bench(M, 2.75, f.front + .46, 1.5);
    plant(M, -3.6, f.front + .5, .85);
    plant(M, 3.75, f.front + .5, .8);
  } else {
    portico(M, f, B);
    const ez = row.entrance.z - (B ? 0 : .05), start = f.front - .025;
    // The small entry recess reaches the specified entrance under the original deep portico.
    for (const s of [-1, 1]) box(M.trim, s * .5, 1.14, (start + ez) / 2, .09, 2, ez - start);
    box(M.trim, 0, 2.14, (start + ez) / 2, 1.09, .12, ez - start + .07);
    door(M, row.entrance.x, ez, 1.96, .87);
    sign(M, 0, 2.61, Math.min(ez + .035, f.extentFront - .01), 1.7, .64, false);
    lamp(M, .69, 1.88, f.front + .012);
    atlas(M.labels, -.69, 1.88, f.front + .025, .32, .12, '+z', [128, 136, 128, 36]);
    pane(M, -f.bw * .33, 1.43, f.front + .012, 1.35, 1.3, '+z', 'ship', true);
    pane(M, f.bw * .325, 1.43, f.front + .012, 1.35, 1.3, '+z', true, true);
    if (B) stripedAwning(M, f.bw * .325, f.front);
    poster(M, -1.5, 1.56, f.front + .01, false);
    bench(M, f.bw / 2 - .86, f.front + .38, 1.35);
    plant(M, -f.bw / 2 + .35, f.front + .42, .95);
    plant(M, f.bw / 2 - .24, f.front + .5, .7);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
