import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

// Measured from the four original terrain houses. The rock polygon, stepped
// gables, earth banks and open courtyard are architectural parts, not scenery.
const SIZES = [[3.1, 6.485, 3.7183], [5.15, 4.25, 3.15], [4.65, 4.44, 2.7183], [6.3, 5.4, 2.13]];
const NAMES = ['능선형 좁은 주택', '암반 그늘 주택', '흙덮개 주택', '선큰마당 주택'];
const SOFT = { seg: 1, res: 8 };
const rgba = c => [...c.map(v => v / 255), 1];
let textureCache;

async function textures() {
  if (!textureCache) textureCache = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f6ebcc"/>
      ${NAMES.map((name, i) => `<g transform="translate(0 ${i * 40})">
        <rect x="2" y="2" width="252" height="36" rx="4" fill="#215b50"/>
        <rect x="6" y="6" width="244" height="28" rx="2" fill="none" stroke="#cfb178"/>
        <text x="128" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0cb">${name}</text>
      </g>`).join('')}
      ${[5, 6, 7, 8].map((n, i) => `<g transform="translate(${i * 64} 160)">
        <rect x="1" y="1" width="62" height="30" rx="3" fill="#275e71"/>
        <text x="32" y="23" text-anchor="middle" font-family="sans-serif" font-size="21" fill="#fff2ce">${n + 11}-3</text>
      </g>`).join('')}
      <rect x="0" y="192" width="128" height="32" fill="#f4e8c9"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#255c50">우편함</text>
      <rect x="128" y="192" width="128" height="32" fill="#255d50"/>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0cf">분리수거</text>
      <rect x="0" y="224" width="128" height="32" fill="#efdfb7"/>
      <text x="64" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#694b32">어서오세요</text>
      <rect x="128" y="224" width="128" height="32" fill="#eadbc0"/>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#4e6257">작은 정원</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
  return textureCache;
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, other = {}) => {
    M[name] = materials.length;
    materials.push({ name: `bld404-${name}`, color, ...other });
  };
  add('wall', kind === 0 ? [.94, .86, .68, 1] : kind === 1 ? [.64, .36, .21, 1]
    : kind === 2 ? [.35, .155, .074, 1] : [.76, .62, .405, 1]);
  add('trim', [.98, .92, .765, 1]);
  add('stone', [.59, .535, .43, 1]);
  add('rock', [.44, .395, .31, 1]);
  add('rockEdge', [.59, .535, .43, 1]);
  add('roof', kind === 2 ? [.245, .34, .112, 1] : [.12214, .17789, .20156, 1]);
  add('earth', [.63, .35, .205, 1]);
  add('court', [.76, .62, .405, 1]);
  add('parapet', [.94, .86, .68, 1]);
  add('door', [.105, .285, .235, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('gold', [.66, .44, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 1 });
  add('dark', rgba(P.charcoal));
  add('metal', [.23, .285, .29, 1]);
  add('ac', [.8, .805, .74, 1]);
  add('lamp', [1, .83, .43, 1]);
  add('pot', rgba(P.clay));
  add('leaf', [.13, .34, .15, 1]);
  add('leafLight', [.31, .49, .19, 1]);
  add('flower', rgba(kind === 1 ? P.butter : kind === 2 ? P.blush : P.lilac));
  add('soil', [.18, .105, .055, 1]);
  add('curtain', [.96, .9, .76, 1]);
  add('book', rgba(P.peach));
  add('atlas', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(M, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 256);
}

function beam(material, a, b, thickness, depth = thickness) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), mid = a.map((v, k) => (v + b[k]) / 2);
  const p = box(material, 0, 0, 0, thickness, length, depth);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: mid });
  return p;
}

function foliage(M, x, y, z, r = .14, h = .15, flower = false) {
  const top = [x, y + h, z], bottom = [x, y - h, z];
  const ring = Array.from({ length: 5 }, (_, i) => [x + r * Math.cos(i * Math.PI * 2 / 5), y, z + r * Math.sin(i * Math.PI * 2 / 5)]);
  for (let i = 0; i < 5; i++) {
    face(i % 2 ? M.leaf : M.leafLight, [ring[i], ring[(i + 1) % 5], top]);
    face(M.leaf, [ring[(i + 1) % 5], ring[i], bottom]);
  }
  if (flower) for (const dx of [-.065, .065]) {
    cylinder(M.flower, x + dx, y + h * .7, z + .03, .04, .035, { seg: 6, res: 8 });
  }
}

function plant(M, x, z, scale = 1, ground = 0, flower = false) {
  cylinder(M.pot, x, ground + .105 * scale, z, .12 * scale, .21 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, ground + .215 * scale, z, .135 * scale, .04 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, ground + .237 * scale, z, .112 * scale, .006, { seg: 8, res: 8 });
  box(M.wood, x, ground + .33 * scale, z, .018, .2 * scale, .018);
  foliage(M, x, ground + .44 * scale, z, .14 * scale, .17 * scale, flower);
}

function window(M, x, y, z, w, h, angle, kind, detailed = true) {
  local(x, y, z, angle, () => {
    // Untextured jade pane, the original 65 mm frame and 35 mm mullions.
    // Shallow curtain/shelf silhouettes read as contents against the flat glass.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      box(M.curtain, s * (w / 2 - .095), .025, .100, .045, h - .17, .008);
    }
    if (detailed) {
      box(M.wood, 0, -h * .25, .106, w - .19, .023, .014);
      if (kind % 2 === 0) {
        for (let i = 0; i < 3; i++) box(i % 2 ? M.book : M.gold, -.13 + i * .07, -h * .25 + .075, .112, .046, .12 + i * .015, .014);
      } else {
        box(M.pot, .15, -h * .25 + .055, .111, .09, .08, .013);
        box(M.leaf, .15, -h * .25 + .14, .112, .012, .1, .014);
        for (const s of [-1, 1]) {
          const p = box(M.leafLight, .15 + s * .027, -h * .25 + .16, .113, .065, .027, .013);
          transform(p, { rotZ: s * 30, about: [.15 + s * .027, -h * .25 + .16, .113] });
        }
      }
    }
    box(M.trim, 0, 0, .119, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .122, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function door(M, x, z, kind, base = .18, top = 1.65, angle = 0) {
  local(x, 0, z, angle, () => {
    const height = top - base;
    // Leaf centre is exactly on the catalog entrance for the three closed houses.
    box(M.door, 0, base + height / 2, 0, .72, height, .06);
    for (const s of [-1, 1]) {
      box(M.door, s * .405, base + (height + .12) / 2, -.12, .07, height + .12, .06);
      box(M.trim, s * .405, base + (height + .12) / 2, -.05, .07, height + .12, .08);
    }
    box(M.door, 0, top + .085, -.12, .88, .07, .06);
    box(M.trim, 0, top + .085, -.05, .88, .07, .08);
    for (const s of [-1, 0, 1]) box(M.gold, s * .225, base + height / 2, .038, .018, height - .2, .012);
    box(M.gold, .225, base + height * .52, .068, .033, .16, .032);
    for (const y of [-.057, .057]) box(M.gold, .225, base + height * .52 + y, .048, .033, .025, .04);
    box(M.stone, 0, .04, .045, .9, .08, .28);
    box(M.stone, 0, .10, .16, .9, .08, .28);
    box(M.dark, 0, .147, .1, .58, .014, .2);
    atlas(M, [0, 224, 128, 32], 0, top - .18, .033, .42, .075);
    box(M.dark, .505, top - .08, -.085, .12, .19, .17);
    box(M.lamp, .505, top - .08, .001, .075, .12, .012);
    box(M.dark, .505, top + .025, -.035, .17, .025, .16);
    box(M.door, -.52, top - .07, -.11, .26, .14, .06);
    atlas(M, [kind * 64, 160, 64, 32], -.52, top - .07, -.078, .245, .12);
  });
}

function sign(M, kind, x, y, z, w = 1.55, angle = 0) {
  local(x, y, z, angle, () => {
    roundedBox(M.wood, 0, 0, .033, w + .06, .30, .066, .015, SOFT);
    atlas(M, [0, kind * 40, 256, 40], 0, 0, .069, w, .245);
    for (const s of [-1, 1]) cylinder(M.gold, s * (w / 2 - .025), 0, .073, .014, .008, { axis: 'z', seg: 6, res: 8 });
  });
}

function hood(M, x, y, z, w = 1.06, d = .29) {
  // A modest attached hood; the house's original main roof stays intact.
  box(M.roof, x, y, z + d / 2, w, .065, d);
  box(M.gold, x, y - .04, z + d - .014, w, .025, .028);
  for (const s of [-1, 1]) beam(M.metal, [x + s * (w / 2 - .12), y - .2, z + .015],
    [x + s * (w / 2 - .12), y - .045, z + d - .03], .025);
}

function mailbox(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    roundedBox(M.door, 0, 0, .065, .27, .29, .13, .012, SOFT);
    box(M.dark, 0, .065, .134, .19, .022, .01);
    box(M.gold, 0, .1, .139, .215, .017, .035);
    atlas(M, [0, 192, 128, 32], 0, -.04, .134, .23, .065);
  });
}

function ac(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) box(M.metal, s * .18, -.19, .11, .035, .035, .23);
    roundedBox(M.ac, 0, 0, .13, .49, .34, .22, .015, SOFT);
    cylinder(M.metal, -.07, 0, .248, .12, .012, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.ac, -.07, 0, .258, .027, .014, { axis: 'z', seg: 8, res: 8 });
    for (const yy of [-.082, -.041, 0, .041, .082]) box(M.ac, -.07, yy, .262, .22, .012, .01);
    for (let i = 0; i < 4; i++) box(M.metal, .15, -.09 + i * .055, .247, .075, .013, .012);
    box(M.trim, .28, -.16, .045, .025, .33, .028);
    box(M.trim, .245, -.31, .045, .08, .025, .028);
  });
}

function pipe(M, x, top, z, angle = 0, bottom = .12) {
  local(x, 0, z, angle, () => {
    box(M.metal, 0, (top + bottom) / 2, .044, .035, top - bottom, .035);
    for (const y of [bottom + .2, top - .17]) box(M.metal, 0, y, .027, .075, .025, .065);
    box(M.metal, .035, bottom, .07, .1, .035, .085);
  });
}

function bin(M, x, z, floor = 0) {
  roundedBox(M.door, x, floor + .19, z, .24, .38, .24, .018, SOFT);
  roundedBox(M.metal, x, floor + .4, z, .27, .05, .27, .012, SOFT);
  box(M.dark, x, floor + .433, z, .1, .025, .025);
  atlas(M, [128, 192, 128, 32], x, floor + .23, z + .122, .21, .055);
}

function bench(M, x, z, w = .85, angle = 0, floor = 0) {
  local(x, floor, z, angle, () => {
    for (const xx of [-w * .36, w * .36]) {
      box(M.metal, xx, .16, 0, .045, .32, .23);
      box(M.metal, xx, .37, -.105, .04, .42, .04);
    }
    for (const zz of [-.095, 0, .095]) box(M.wood, 0, .345, zz, w, .045, .078);
    for (const yy of [.47, .57]) box(M.wood, 0, yy, -.105, w, .075, .038);
  });
}

function gable(M, x, z, w, d, eave, ridge, capTop) {
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2;
  face(M.roof, [[l, eave, f], [r, eave, f], [r, ridge, z], [l, ridge, z]]);
  face(M.roof, [[r, eave, b], [l, eave, b], [l, ridge, z], [r, ridge, z]]);
  face(M.roof, [[l, eave - .1, b], [l, eave - .1, f], [l, eave, f], [l, ridge, z], [l, eave, b]]);
  face(M.roof, [[r, eave - .1, f], [r, eave - .1, b], [r, eave, b], [r, ridge, z], [r, eave, f]]);
  for (const zz of [b, f]) box(M.roof, x, eave - .05, zz, w, .12, .09);
  // The low six-sided ridge cap sets the exact catalog height.
  const cy = capTop - .0433012701892;
  const cap = cylinder(M.roof, x, cy, z, .05, w, { axis: 'x', seg: 6, res: 8 });
  transform(cap, { rotX: 30, about: [x, cy, z] });
}

function closedBody(M, f) {
  box(M.stone, f.x, .10, f.z, f.w + .15, .16, f.d + .15);
  box(M.wall, f.x, (f.top + .18) / 2, f.z, f.w, f.top - .18, f.d);
  const front = f.z + f.d / 2, back = f.z - f.d / 2;
  const fw = f.narrow ? .605 : .77, sideW = f.narrow || f.kind === 2 ? .73 : .65;
  for (const s of [-1, 1]) {
    window(M, f.x + s * f.w * .28, 1.185, front + .03, fw, .91, 0, f.kind);
    window(M, f.x + s * f.w * .25, 1.22, back - .03, Math.min(.73, f.w * .19 + .13), .78, 180, f.kind, false);
    for (const zz of [f.z - f.d * .27, f.z + f.d * .27]) {
      window(M, f.x + s * (f.w / 2 + .03), 1.145, zz, sideW, .83, s * 90, f.kind, f.kind === 0);
    }
  }
}

function ridgeHouse(M, kind, entrance) {
  const f = { x: 0, z: -.0975, w: 2.5, d: 5.8, top: 2.28, narrow: true, kind };
  closedBody(M, f);
  gable(M, 0, -.0975, 2.9, 6.2, 2.28, 3.28, 3.3483);
  box(M.stone, 0, 2.22, -1.4975, 2.85, .16, 2.75);
  box(M.wall, 0, 2.525, -1.4975, 2.7, .45, 2.6);
  gable(M, 0, -1.4975, 3.1, 3, 2.75, 3.65, 3.7183);
  box(M.rock, -1.4, .6, -.0975, .18, 1.2, 4.8);
  door(M, entrance.x, entrance.z, kind, .18, 1.58);
  sign(M, kind, 0, 1.99, 2.8025, 1.6);
  hood(M, 0, 1.78, 2.8025, 1.06, .31);
  pipe(M, 1.19, 2.19, 2.8025);
  pipe(M, -.99, 2.18, -2.9975, 180);
  ac(M, 1.25, .53, -.1, 90);
  mailbox(M, -1.03, .43, 2.8025);
  plant(M, 1.14, 3.06, .75, 0, true);
  plant(M, -.99, -3.1575, .6);
  bin(M, -1.32, 3.06);
  bench(M, 1.36, .25, .72, 90);
  // Two short vents on the original rear raised wall, below the ridge.
  for (const x of [-.55, .55]) {
    box(M.metal, x, 2.5, -2.8095, .29, .12, .025);
    for (let i = 0; i < 3; i++) box(M.trim, x, 2.46 + i * .04, -2.826, .25, .012, .012);
  }
}

function rockHouse(M, kind, entrance) {
  const f = { x: -.025, z: .125, w: 3.6, d: 2.6, top: 1.98, kind };
  closedBody(M, f);
  for (const x of [-2.025, 1.975]) box(M.rock, x, 1.2, -.075, .5, 2.4, 3.4);
  const ring = [[-2.575, -1.675], [-1.125, -2.125], [1.875, -1.725], [2.575, -.375],
    [2.225, 1.875], [.575, 2.125], [-2.125, 1.725]];
  const peak = [.075, 3.15, -.275];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    face(M.rock, [peak, [b[0], 2.35, b[1]], [a[0], 2.35, a[1]]]);
    face(M.rockEdge, [[a[0], 2.35, a[1]], [b[0], 2.35, b[1]], [b[0], 2.13, b[1]], [a[0], 2.13, a[1]]]);
  }
  face(M.rock, ring.map(([x, z]) => [x, 2.13, z]));
  door(M, entrance.x, entrance.z, kind, .18, 1.53);
  sign(M, kind, -.025, 1.95, 1.425, 1.57);
  hood(M, -.025, 1.74, 1.425, 1.1, .29);
  mailbox(M, -1.58, .47, 1.425);
  ac(M, 1.975, .91, 1.625);
  pipe(M, -2.18, 2.06, 1.625);
  plant(M, -2.005, 1.82, .9, 0, true);
  plant(M, 1.57, 1.69, .8);
  bin(M, -.99, 1.75);
  bench(M, 2.33, .45, .83, 90);
  // A low wide ventilation grille attached to the back wall under the rock.
  box(M.metal, -.025, 1.79, -1.19, .57, .19, .03);
  for (let i = 0; i < 4; i++) box(M.trim, -.025, 1.73 + i * .04, -1.212, .51, .012, .018);
}

function earthHouse(M, kind, entrance) {
  const f = { x: 0, z: -.02, w: 3.7, d: 3.6, top: 1.98, kind };
  closedBody(M, f);
  gable(M, 0, -.02, 4.2, 3.9, 2, 2.65, 2.7183);
  for (const s of [-1, 1]) {
    box(M.earth, s * 2, .55, -.02, .65, 1.1, 3.6);
    box(M.roof, s * 1.9, 1.5, -.17, .55, .8, 3.3);
  }
  // Retain the full rear earth bank, with a shallow inset grille in its face.
  for (const s of [-1, 1]) box(M.earth, s * 1.25, .9, -1.87, 1.8, 1.8, .7);
  box(M.earth, 0, .78, -1.87, .7, 1.56, .7);
  box(M.earth, 0, 1.77, -1.87, .7, .06, .7);
  door(M, entrance.x, entrance.z, kind, .18, 1.53);
  sign(M, kind, 0, 1.79, 1.78, 1.48);
  hood(M, 0, 1.66, 1.78, 1.1, .27);
  mailbox(M, -1.57, .51, 1.78);
  ac(M, 1.69, 1.46, 1.78);
  plant(M, -1.85, 1.9, .95, 0, true);
  plant(M, 1.79, 1.9, .85, 0, true);
  bin(M, -2.13, 2.04);
  pipe(M, -1.74, 1.89, 1.78);
  // Low wide earth-tube outlet, never a chimney on the smooth green roof.
  box(M.metal, 0, 1.65, -2.175, .7, .18, .06);
  for (let i = 0; i < 4; i++) box(M.trim, 0, 1.59 + i * .04, -2.2135, .62, .012, .013);
  bench(M, -1.15, 2.07, .72);
}

function flatWing(M, x, z, w, d) {
  box(M.stone, x, .08, z, w + .15, .16, d + .15);
  box(M.wall, x, 1, z, w, 1.7, d);
  box(M.court, x, 1.915, z, w + .4, .13, d + .4);
  for (const s of [-1, 1]) {
    box(M.parapet, x + s * (w / 2 + .2), 1.99, z, .1, .28, d + .4);
    box(M.parapet, x, 1.99, z + s * (d / 2 + .2), w + .4, .28, .1);
  }
}

function gardenArch(M, x, z) {
  // Original slender 120 mm post and cream curved arch, in the YZ plane.
  box(M.gold, x, .825, z, .12, 1.35, .12);
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 10, b = Math.PI * (i + 1) / 10;
    beam(M.trim, [x, 1.18 + .34 * Math.sin(a), z + .49 * Math.cos(a)],
      [x, 1.18 + .34 * Math.sin(b), z + .49 * Math.cos(b)], .065, .065);
  }
}

function gardenGate(M, entrance, kind) {
  const z = entrance.z, x = entrance.x;
  // A low real gate on the interaction marker; the open court remains visible.
  for (const s of [-1, 1]) {
    box(M.wood, x + s * .45, .52, z, .075, 1.04, .075);
    box(M.gold, x + s * .45, 1.055, z, .11, .04, .11);
    for (const y of [.2, .7]) beam(M.wood, [x + s * .485, y, z],
      [x + s * 1.45, y, 2.45], .055, .05);
  }
  for (const y of [.25, .7]) box(M.door, x, y, z, .81, .075, .055);
  for (let i = 0; i < 7; i++) box(M.door, x - .33 + i * .11, .46, z, .055, .69, .05);
  box(M.gold, x + .29, .68, z + .047, .08, .025, .035);
  for (const y of [.24, .74]) box(M.metal, x - .39, y, z + .033, .1, .04, .014);
  box(M.stone, x, .035, z, .96, .07, .2);
  box(M.door, x - .45, .9, z + .052, .3, .16, .03);
  atlas(M, [kind * 64, 160, 64, 32], x - .45, .9, z + .07, .28, .14);
}

function courtHouse(M, kind, entrance) {
  // The original U plan consists of three CLOSED wings around an OPEN court.
  box(M.court, 0, .035, .05, 5.7, .07, 4.8);
  flatWing(M, 0, -1.65, 5.7, 1.4);
  flatWing(M, -2.15, .75, 1.4, 3.4);
  flatWing(M, 2.15, .75, 1.4, 3.4);
  for (const s of [-1, 1]) {
    window(M, s * 1.05, 1.105, -.95, .63, .81, 0, kind);
    for (const z of [-.45, .55]) window(M, s * 1.45, 1.105, z, .61, .81, -s * 90, kind);
    gardenArch(M, s * 1.31, -.5);
    gardenArch(M, s * 1.31, .75);
    box(M.earth, s * 2.9, .625, -.25, .5, 1.25, 4.3);
    box(M.earth, s * 2.89, 1.245, .05, .035, .49, .31);
    box(M.dark, s * 2.921, 1.24, .05, .022, .38, .2);
  }
  box(M.earth, 0, .7, -2.45, 6.1, 1.4, .5);
  // Retain the recessed house entrance as well as the courtyard gate.
  door(M, 0, -.825, kind, .15, 1.425);
  sign(M, kind, 0, 1.69, -.95, 1.52);
  hood(M, 0, 1.5, -.95, 1.05, .28);
  gardenGate(M, entrance, kind);
  sign(M, kind, -2.15, 1.665, 2.45, 1.14);
  mailbox(M, -1.93, 1.14, 2.45);
  ac(M, 2.85, 1.55, -1.6, 90);
  pipe(M, -2.6, 1.82, -2.35, 180, 1.42);
  pipe(M, 2.85, 1.8, 1.65, 90, 1.28);
  plant(M, -.83, -.34, .85, .07, true);
  plant(M, 1.02, 1.48, 1, .07);
  plant(M, -1.03, 1.76, .8, .07, true);
  bench(M, -.94, .6, .8, 90, .07);
  bin(M, 1.08, -.23, .07);
  // Only the courtyard's existing paving gets joints and a small drain.
  for (const z of [.45, 1.3, 2.12]) box(M.stone, 0, .073, z, 2.7, .006, .012);
  box(M.metal, .84, .078, -.48, .32, .012, .12);
  for (let i = 0; i < 6; i++) box(M.stone, .71 + i * .05, .087, -.48, .016, .01, .10);
  // A low roof hatch, without adding a new rooftop room or chimney.
  box(M.trim, 2.1, 2.005, -1.72, .65, .05, .44);
  box(M.metal, 2.1, 2.036, -1.72, .53, .012, .32);
}

export default async function make(row) {
  const kind = Number(row.short?.match(/terrain-00([5-8])/u)?.[1]
    ?? row.id?.match(/terrain-00([5-8])/u)?.[1]) - 5;
  if (!(kind >= 0 && kind < 4)) throw new Error('bld404: unrecognised terrain house');
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw new Error('bld404: expected a +z entrance');
  const [w, d, h] = SIZES[kind], scale = [row.w / w, row.h / h, row.d / d];
  const entrance = { x: row.entrance.x / scale[0], z: row.entrance.z / scale[2] };
  const { materials, M } = palette(kind), first = allParts().length;
  [ridgeHouse, rockHouse, earthHouse, courtHouse][kind](M, kind, entrance);
  for (const part of allParts().slice(first)) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] *= scale[i % 3];
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n);
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / len;
    }
    part.box = { min: part.box.min.map((v, k) => v * scale[k]), max: part.box.max.map((v, k) => v * scale[k]) };
  }
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
