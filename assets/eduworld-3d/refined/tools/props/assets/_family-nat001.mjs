// Twelve perennial species, each with compact and spreading catalog forms.
// Opaque, closed botanical meshes; one identical 256px atlas and one draw call.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, t) => a.map(v => v * t);
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map(v => v * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const SPECIES = [
  { key: 'paeonia', name: '작약', kind: 'peony', tile: 4, leaf: 'compound', green: 0, radius: .155, spread: .20, rings: [[9, 1, .008], [8, .76, .052], [6, .46, .097]] },
  { key: 'dahlia', name: '달리아', kind: 'dahlia', tile: 5, leaf: 'ovate', green: 2, radius: .148, spread: .22, rings: [[10, 1, .012], [8, .71, .042], [6, .40, .064]] },
  { key: 'chrysanthemum', name: '국화', kind: 'mum', tile: 6, leaf: 'lobed', green: 0, radius: .136, spread: .18, rings: [[12, 1, .005], [9, .72, .035], [6, .43, .06]] },
  { key: 'purpurea', name: '자주천인국', kind: 'cone', tile: 7, leaf: 'lance', green: 2, radius: .145, spread: .22, rays: 12, cone: .072, droop: -.028 },
  { key: 'pallida', name: '에키네시아 팔리다', kind: 'pallida', tile: 8, leaf: 'slender', green: 1, radius: .135, spread: .22, rays: 11, cone: .073, droop: -.145 },
  { key: 'fulgida', name: '원추천인국', kind: 'rudbeckia', tile: 9, leaf: 'ovate', green: 0, radius: .128, spread: .20, rays: 12, cone: .056, droop: -.02 },
  { key: 'hirta', name: '루드베키아', kind: 'hirta', tile: 15, leaf: 'broad', green: 2, radius: .145, spread: .19, rays: 11, cone: .061, droop: -.038 },
  { key: 'lanceolata', name: '큰금계국', kind: 'coreopsis', tile: 9, leaf: 'lance', green: 0, radius: .14, spread: .23, rays: 8, cone: .023, droop: .005 },
  { key: 'verticillata', name: '실금계국', kind: 'thread', tile: 6, leaf: 'thread', green: 1, radius: .132, spread: .23, rays: 8, cone: .026, droop: .002 },
  { key: 'gaillardia', name: '천인국', kind: 'blanket', tile: 10, leaf: 'lance', green: 2, radius: .146, spread: .21, rays: 12, cone: .032, droop: -.012 },
  { key: 'leucanthemum', name: '샤스타데이지', kind: 'daisy', tile: 11, leaf: 'broad', green: 0, radius: .152, spread: .21, rays: 15, cone: .023, droop: -.008 },
  { key: 'helenium', name: '헬레니움', kind: 'helenium', tile: 15, leaf: 'winged', green: 2, radius: .128, spread: .21, rays: 9, cone: .066, droop: -.045 },
];

function randomFor(key) {
  let s = 2166136261;
  for (const c of key) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Fixed atlas shared byte-for-byte by every species and both forms. All colors
// are PALETTE blends/shades; no cutout rectangles or transparent leaf textures.
let atlasPromise;
function atlas() {
  const colors = [
    shade(mix(P.sage, P.teal, .12), .80),
    shade(mix(P.sage, P.teal, .44), .76),
    shade(mix(P.sage, P.teal, .05), .86),
    shade(mix(P.sage, P.brass, .16), .68),
    mix(P.blush, P.peach, .08), mix(P.blush, P.lilac, .53),
    P.butter, mix(P.blush, P.lilac, .15), mix(P.blush, P.lilac, .33),
    mix(P.butter, P.brass, .17), mix(P.peach, P.clay, .43), P.ivory,
    shade(mix(P.brass, P.butter, .30), .90),
    shade(mix(P.clay, P.charcoal, .56), .66),
    shade(mix(P.sage, P.teal, .2), .58), mix(P.butter, P.brass, .34),
  ];
  atlasPromise ??= texture(256, (u, v) => {
    const ix = Math.min(3, Math.floor(u * 4)), iy = Math.min(3, Math.floor(v * 4));
    const tile = iy * 4 + ix, x = (u * 4) % 1, y = (v * 4) % 1;
    let k = 1 + .016 * Math.sin(x * 51 + y * 19) * Math.sin(y * 73);
    if (tile < 4 || tile === 14) {
      const midrib = Math.exp(-Math.pow((x - .5) * 40, 2));
      const ribs = Math.pow(Math.max(0, Math.cos((y * 6 - Math.abs(x - .5) * 1.8) * TAU)), 18);
      k *= .91 + .11 * Math.sin(Math.PI * x) + .07 * midrib + .032 * ribs;
    } else if (tile === 12 || tile === 13) {
      const dots = Math.pow(Math.max(0, Math.sin(x * 12 * Math.PI) * Math.sin(y * 12 * Math.PI)), 5);
      k *= .91 + .16 * y + .12 * dots;
    } else {
      const rib = Math.cos((x - .5) * 8 * Math.PI);
      k *= .91 + .10 * Math.sin(y * Math.PI * .9) + .018 * rib;
      if (tile === 10) return mix(shade(colors[tile], k), P.peach, y * .28);
    }
    return shade(colors[tile], k);
  }, { quality: 87 });
  return atlasPromise;
}

function uv(tile, u, v) {
  // Two-pixel gutters keep neighboring colors out of narrow petals and stems.
  return [((tile % 4) * 64 + 2 + u * 60) / 256, (Math.floor(tile / 4) * 64 + 2 + v * 60) / 256];
}

function part(positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(j => j * 3);
    const n = cross(positions.slice(b, b + 3).map((v, k) => v - positions[a + k]), positions.slice(c, c + 3).map((v, k) => v - positions[a + k]));
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normals[at + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...norm(normals.slice(i, i + 3)));
  const mesh = { material: 0, positions, normals, uvs, indices };
  mesh.box = bounds(positions); allParts().push(mesh); return mesh;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// Closed lenticular leaves/petals: rolled midribs, curved tips, smooth normals.
// A four-station petal uses 24 points including its opaque underside.
function blade(origin, angle, length, width, lift, cup, tile, { profile, stations = 4, notch = false, thickness = .003, petal = false } = {}) {
  const ts = stations === 3 ? [0, .57, 1] : stations === 6 ? [0, .18, .36, .57, .79, 1] : [0, .32, .76, 1];
  const ws = profile || (stations === 3 ? [.08, 1, .02] : stations === 6 ? [.06, .65, .44, 1, .58, .015] : [.08, .93, .78, .025]);
  const d = [Math.cos(angle), 0, Math.sin(angle)], side = [-d[2], 0, d[0]], positions = [], indices = [], uvs = [];
  for (const face of [1, -1]) for (let j = 0; j < ts.length; j++) for (let c = 0; c < 3; c++) {
    const t = ts[j], q = c - 1, round = Math.sin(Math.PI * t);
    const cut = notch && j === ts.length - 1 && c === 1 ? length * .055 : 0;
    const roundedTip = petal && j === ts.length - 1 ? Math.abs(q) * length * .07 : 0;
    const p = add(origin, add(mul(d, length * t - cut - roundedTip), mul(side, q * width * ws[j] / 2)));
    p[1] += lift * t + cup * round + (1 - q * q) * round * thickness * face;
    positions.push(...p); uvs.push(...uv(tile, c / 2, t));
  }
  const n = ts.length * 3;
  for (let j = 0; j < ts.length - 1; j++) for (let c = 0; c < 2; c++) {
    const a = j * 3 + c, b = a + 1, d0 = a + 3, e = d0 + 1;
    indices.push(a, b, e, a, e, d0, n + a, n + e, n + b, n + a, n + d0, n + e);
  }
  // At the border, duplicate surface vertices meet exactly (closed geometry).
  return part(positions, indices, uvs);
}

function tube(points, radius, tile = 3, seg = 5) {
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j < points.length; j++) {
    const direction = norm(points[Math.min(points.length - 1, j + 1)].map((v, k) => v - points[Math.max(0, j - 1)][k]));
    const right = norm(cross(direction, [0, 0, 1])), forward = cross(right, direction), r = radius * (1 - j / points.length * .27);
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU;
      positions.push(...add(points[j], add(mul(right, Math.cos(a) * r), mul(forward, Math.sin(a) * r))));
      uvs.push(...uv(tile, i / seg, j / (points.length - 1)));
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = b + seg, d = a + seg;
    indices.push(a, c, b, a, d, c);
  }
  for (let i = 1; i < seg - 1; i++) indices.push(0, (i + 1) % seg, i, (points.length - 1) * seg, (points.length - 1) * seg + i, (points.length - 1) * seg + i + 1);
  return part(positions, indices, uvs);
}

function needle(origin, angle, length, width, lift, tile) {
  const tip = add(origin, [Math.cos(angle) * length, lift, Math.sin(angle) * length]);
  const middle = lerp(origin, tip, .55), side = [-Math.sin(angle) * width / 2, 0, Math.cos(angle) * width / 2];
  const points = [origin, add(middle, mul(side, -1)), tip, add(middle, side), add(middle, [0, .002, 0]), add(middle, [0, -.002, 0])];
  return part(points.flat(), [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0, 0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 0, 5],
    [[.5, 0], [0, .55], [.5, 1], [1, .55], [.5, .55], [.5, .55]].flatMap(([u, v]) => uv(tile, u, v)));
}

function dome(origin, radius, height, tile, { pointed = false, seg = 9 } = {}) {
  const profile = pointed ? [[.58, 0], [1, .14], [.82, .57], [.38, .91], [0, 1]] : [[.65, 0], [1, .22], [.86, .66], [.43, .94], [0, 1]];
  const positions = [], indices = [], uvs = [];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i < seg; i++) {
    const a = i / seg * TAU, [r, h] = profile[j];
    positions.push(origin[0] + Math.cos(a) * r * radius, origin[1] + h * height, origin[2] + Math.sin(a) * r * radius);
    uvs.push(...uv(tile, i / seg, j / (profile.length - 1)));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = b + seg, d = a + seg;
    indices.push(a, c, b, a, d, c);
  }
  for (let i = 1; i < seg - 1; i++) indices.push(0, i, i + 1);
  return part(positions, indices, uvs);
}

function placeFlower(from, center, lean, yaw) {
  const up = norm([Math.sin(yaw) * lean, 1, Math.cos(yaw) * lean]);
  const x = norm(cross(up, [0, 0, 1])), z = cross(x, up);
  for (const p of allParts().slice(from)) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const old = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = center[k] + old[0] * x[k] + old[1] * up[k] + old[2] * z[k];
        p.normals[i + k] = n[0] * x[k] + n[1] * up[k] + n[2] * z[k];
      }
    }
    p.box = bounds(p.positions);
  }
}

function flower(s, center, scale, r, index) {
  const start = allParts().length, radius = s.radius * scale, phase = r() * TAU;
  dome([0, -.028 * scale, 0], radius * .28, .032 * scale, 14, { seg: 7 });
  if (s.rings) {
    for (let ring = 0; ring < s.rings.length; ring++) {
      const [count, reach, rise] = s.rings[ring];
      for (let j = 0; j < count; j++) {
        const angle = phase + (j + (ring % 2) * .48) / count * TAU;
        const rr = radius * reach, base = .012 * scale;
        const origin = [Math.cos(angle) * base, rise * scale, Math.sin(angle) * base];
        blade(origin, angle, rr, rr * (s.kind === 'peony' ? .94 : s.kind === 'mum' ? .51 : .63),
          (ring === 2 ? .047 : s.kind === 'peony' ? .029 : .014) * scale, (.035 + ring * .011) * scale, s.tile,
          { stations: ring > 0 ? 3 : 4, thickness: .009 * scale, petal: true, profile: ring > 0 ? [.18, 1, .49] : [.16, .97, 1, .48] });
      }
    }
    dome([0, (s.kind === 'peony' ? .112 : .087) * scale, 0], radius * .18, .035 * scale, s.tile, { seg: 7 });
  } else {
    const count = s.rays, broad = ['coreopsis', 'thread', 'helenium'].includes(s.kind);
    for (let j = 0; j < count; j++) {
      const angle = phase + j / count * TAU, rr = radius * (.94 + r() * .11), root = radius * .19;
      blade([Math.cos(angle) * root, .002, Math.sin(angle) * root], angle, rr, rr * (s.kind === 'pallida' ? .27 : broad ? .64 : .37),
        s.droop * scale, (s.kind === 'pallida' ? .014 : .009) * scale, s.tile,
        { thickness: .0045 * scale, petal: true, notch: broad || s.kind === 'blanket', profile: [.18, .88, 1, .48] });
    }
    const dark = ['rudbeckia', 'hirta'].includes(s.kind), cone = ['cone', 'pallida', 'helenium', 'rudbeckia', 'hirta'].includes(s.kind);
    dome([0, .002, 0], radius * (cone ? .28 : .27), s.cone * scale, dark ? 13 : 12, { pointed: cone, seg: 10 });
  }
  // Tip the layered flower faces toward the normal game view so their cupped
  // layers remain readable; species with hanging ray petals stay more upright.
  const lean = s.rings ? .65 + r() * .23 : s.kind === 'pallida' ? .18 + r() * .15 : .32 + r() * .25;
  placeFlower(start, center, lean, .15 + index * .24 + (r() - .5) * .45);
}

function foliage(s, stem, i, r, wide) {
  const levels = s.leaf === 'thread' ? 3 : s.leaf === 'compound' ? 2 : 3;
  for (let j = 0; j < levels; j++) {
    const t = .20 + j * .17, origin = t <= .43 ? lerp(stem[0], stem[1], t / .43) : lerp(stem[1], stem[2], (t - .43) / .57);
    const angle = i * 2.39996 + j * 2.22 + r() * .5;
    const leafTile = (i + j) % 4 === 0 && s.leaf !== 'thread' ? (s.green === 2 ? 0 : 2) : s.green;
    if (s.leaf === 'thread') {
      for (let k = 0; k < 3; k++) {
        const a = angle + k * TAU / 3, tip = add(origin, [Math.cos(a) * .145, .035, Math.sin(a) * .145]);
        tube([origin, tip], .0028, 3, 4);
        for (const side of [-1, 1]) needle(lerp(origin, tip, .48), a + side * .65, .09, .012, .03, s.green);
        needle(tip, a, .065, .012, .02, s.green);
      }
    } else if (s.leaf === 'compound') {
      const tip = add(origin, [Math.cos(angle) * .17, .045, Math.sin(angle) * .17]);
      tube([origin, tip], .003, 3, 4);
      // Preserve the original peony's delicate, divided branch silhouette.
      for (const t of [.48, .78]) for (const side of [-1, 1]) {
        blade(lerp(origin, tip, t), angle + side * .91, .087 + .018 * t, .034, .024, .01, leafTile, { stations: 3, thickness: .004 });
      }
      blade(tip, angle, .118, .043, .03, .011, leafTile, { stations: 3, thickness: .004 });
    } else {
      const slender = s.leaf === 'slender', broad = ['broad', 'ovate', 'lobed'].includes(s.leaf);
      const length = (slender ? .26 : broad ? .20 : .23) * (1 - j * .10) * (wide ? 1.08 : 1);
      blade(origin, angle, length, slender ? .044 : broad ? .125 : .069, .065 + j * .02, .018, leafTile,
        { stations: s.leaf === 'lobed' ? 6 : 4, thickness: .006, profile: s.leaf === 'ovate' ? [.06, 1, .62, .015] : undefined });
      if (s.leaf === 'winged') blade(origin, angle + Math.PI, length * .63, .054, .023, .009, s.green, { stations: 3 });
    }
  }
}

function fitToCatalog(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const target = [row.w, row.h, row.d], scales = target.map((v, k) => v / (max[k] - min[k]));
  const mid = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - mid[k]) * scales[k];
      const n = norm(p.normals.slice(i, i + 3).map((v, k) => v / scales[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const s = SPECIES.find(s => row.name.includes(s.name));
  if (!s) throw new Error(`nat001: unrecognized species ${row.name} (${row.short})`);
  const wide = /넓게|비대칭/.test(row.name), r = randomFor(`${s.key}:${wide ? 'spreading' : 'compact'}`);
  const start = allParts().length, phase = r() * TAU, count = s.rings ? 3 : wide ? 4 : 3;
  let primaryStem;
  for (let i = 0; i < count; i++) {
    const angle = phase + i * (TAU / count) + (r() - .5) * .35;
    const spread = s.spread * (wide ? 1.22 : .87) * (.8 + r() * .3);
    const height = i === 0 ? .89 : .70 + r() * .16;
    const center = [Math.cos(angle) * spread, height, Math.sin(angle) * spread * (wide ? .74 : .9)];
    const root = [center[0] * .19, .002, center[2] * .19];
    const stem = [root, [center[0] * .46 + .015 * Math.sin(angle + 1), height * .43, center[2] * .43], center];
    if (i === 0) primaryStem = stem;
    tube(stem, s.rings ? .008 : .0065);
    foliage(s, stem, i, r, wide);
    flower(s, center, i === 0 ? 1 : .84 + r() * .13, r, i);
  }
  if (wide) {
    const branch = primaryStem[1], bud = add(branch, [Math.cos(phase + .8) * .13, .18, Math.sin(phase + .8) * .13]);
    tube([branch, bud], .0048);
    dome(add(bud, [0, -.015, 0]), .028, .032, 14, { seg: 7 });
    dome(bud, .024, .041, s.tile, { seg: 7 });
  }
  // The species-specific basal rosette makes the plant read as a clump at game
  // distance, while retaining open space between the flowering stems.
  for (let i = 0; i < (s.leaf === 'thread' ? 12 : 4); i++) {
    const a = phase + i * 2.399963 + r() * .4, origin = [Math.cos(a) * .025, .025, Math.sin(a) * .025];
    if (s.leaf === 'thread') needle(origin, a, .16 + r() * .06, .013, .09, s.green);
    else blade(origin, a, s.leaf === 'slender' ? .28 : .21 + r() * .04, s.leaf === 'slender' ? .04 : s.leaf === 'compound' ? .045 : .09,
      .095 + r() * .025, .02, s.green, { thickness: .006 });
  }
  const parts = allParts().slice(start);
  fitToCatalog(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat001: ${row.short} has ${points} points, budget 2500`);
  return {
    materials: [{ name: 'nat001-opaque-matte-botanical-atlas', texture: 0 }],
    textures: [await atlas()],
    bake: { strength: .28, far: Math.min(.075, row.h * .12), rays: 32 },
  };
}
