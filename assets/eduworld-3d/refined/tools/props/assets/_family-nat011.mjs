// nat011: twelve wetland sedges/rushes, two colony forms each. All foliage is solid,
// gently rounded geometry: no alpha cards, ground mats or invisible sizing points.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const LEAF = 0, SHOOT = 1, HUSK = 2, SEED = 3, COTTON = 4;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, s) => a.map((v, i) => v * (Array.isArray(s) ? s[i] : s));
const color = a => [...a.map(v => Math.min(255, v) / 255), 1];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));

// Color, blade width, stalk rhythm, seed shape, and clump arrangement are species
// properties; even hashed catalog IDs resolve through their actual Korean names.
const SPECIES = [
  { match: '터석코튼', key: 'eriophorum-vaginatum', kind: 'cotton', leaves: 12, width: .018, leafH: .71, spread: .30, stalks: 4, green: [.51, .67, .48], seed: 'sand', phase: .12 },
  { match: '브로드리프', key: 'eriophorum-latifolium', kind: 'cotton-broad', leaves: 11, width: .036, leafH: .67, spread: .36, stalks: 3, green: [.52, .72, .42], seed: 'sand', phase: .56 },
  { match: '우드클럽', key: 'scirpus-sylvaticus', kind: 'wood', leaves: 10, width: .034, leafH: .73, spread: .36, stalks: 3, green: [.49, .70, .39], seed: 'brass', phase: .83 },
  { match: '울그라스', key: 'scirpus-cyperinus', kind: 'wool', leaves: 11, width: .024, leafH: .76, spread: .39, stalks: 3, green: [.59, .70, .39], seed: 'clay', phase: 1.4 },
  { match: '큰고랭이', key: 'schoenoplectus-lacustris', kind: 'rush', leaves: 5, width: .020, leafH: .57, spread: .31, stalks: 9, radius: .0086, green: [.43, .67, .48], seed: 'brass', phase: .36 },
  { match: '송이고랭이', key: 'schoenoplectus-tabernaemontani', kind: 'soft-rush', leaves: 5, width: .022, leafH: .55, spread: .33, stalks: 8, radius: .010, green: [.53, .66, .61], seed: 'sand', phase: 1.77 },
  { match: '하드스템', key: 'schoenoplectus-acutus', kind: 'hard-rush', leaves: 4, width: .016, leafH: .62, spread: .27, stalks: 9, radius: .009, green: [.40, .61, .46], seed: 'clay', phase: 2.29 },
  { match: '세모고랭이', key: 'schoenoplectus-pungens', kind: 'triangle', leaves: 8, width: .023, leafH: .69, spread: .34, stalks: 6, radius: .010, green: [.63, .73, .43], seed: 'brass', phase: 2.71 },
  { match: '캘리포니아', key: 'schoenoplectus-californicus', kind: 'california', leaves: 4, width: .021, leafH: .58, spread: .35, stalks: 8, radius: .010, green: [.46, .65, .38], seed: 'clay', phase: 3.17 },
  { match: '매자기', key: 'bolboschoenus-maritimus', kind: 'sea', leaves: 9, width: .042, leafH: .70, spread: .36, stalks: 3, green: [.61, .73, .36], seed: 'brass', phase: 3.6 },
  { match: '리버불러시', key: 'bolboschoenus-fluviatilis', kind: 'river', leaves: 9, width: .047, leafH: .79, spread: .32, stalks: 3, green: [.43, .66, .37], seed: 'clay', phase: 4.14 },
  { match: '파피루스', key: 'cyperus-papyrus', kind: 'papyrus', leaves: 5, width: .018, leafH: .44, spread: .29, stalks: 3, green: [.54, .73, .39], seed: 'brass', phase: 4.72 },
];

function randomFor(text) {
  let state = 2166136261;
  for (const c of text) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let n = Math.imul(state ^ state >>> 15, 1 | state);
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function part(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3);
    const [a, b, c] = ids.map(v => positions.slice(v * 3, v * 3 + 3));
    const n = cross(sub(b, a), sub(c, a));
    for (const id of ids) for (let k = 0; k < 3; k++) normals[id * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...norm(normals.slice(i, i + 3)));
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

// Shared cross-section sweep. Leaves use a folded, closed lens section, culms a
// rounded hexagon; triangular rushes really have triangular stems, not decals.
function sweep(material, centers, widths, thicknesses, sides, sideAxis, phase = 0) {
  const P = [], U = [], I = [];
  for (let r = 0; r < centers.length; r++) {
    const tangent = norm(sub(centers[Math.min(r + 1, centers.length - 1)], centers[Math.max(0, r - 1)]));
    const u = norm(sub(sideAxis, mul(tangent, sideAxis.reduce((n, v, i) => n + v * tangent[i], 0))));
    const v = norm(cross(tangent, u));
    for (let s = 0; s < sides; s++) {
      const a = phase + s * TAU / sides;
      P.push(...add(centers[r], add(mul(u, Math.cos(a) * widths[r]), mul(v, Math.sin(a) * thicknesses[r]))));
      U.push(sides === 4 ? [.02, .5, .98, .5][s] : s / sides, r / (centers.length - 1));
    }
    if (r) for (let s = 0; s < sides; s++) {
      const a = (r - 1) * sides + s, b = (r - 1) * sides + (s + 1) % sides;
      const c = r * sides + s, d = r * sides + (s + 1) % sides;
      I.push(a, b, d, a, d, c);
    }
  }
  // Fan the convex end polygons from an existing rim vertex. Both ends stay
  // opaque and closed, saving two points and four triangles per swept piece.
  for (let s = 1; s < sides - 1; s++) {
    I.push(0, s + 1, s);
    const base = (centers.length - 1) * sides;
    I.push(base, base + s, base + s + 1);
  }
  return part(material, P, U, I);
}

function leaf(base, angle, height, reach, width, material = LEAF, droop = .08, twist = .11) {
  const broad = width > .028;
  const ts = broad ? [0, .19, .40, .63, .84, 1] : [0, .26, .57, .82, 1];
  const profile = broad ? [.12, .65, .98, .91, .52, .025] : [.12, .80, 1, .63, .025];
  const centers = ts.map(t => {
    const a = angle + twist * Math.sin(t * Math.PI);
    const r = reach * t ** 1.4;
    return add(base, [Math.cos(a) * r, height * (t + .19 * Math.sin(Math.PI * t) - droop * t ** 3), Math.sin(a) * r]);
  });
  return sweep(material, centers, profile.map(v => v * width / 2),
    profile.map(v => v * width * .105), 4, [-Math.sin(angle), 0, Math.cos(angle)]);
}

function stem(base, tip, radius, material = SHOOT, sides = 6, bend = .012) {
  const centers = [0, .36, .73, 1].map(t => {
    const p = add(base, mul(sub(tip, base), t));
    p[0] += Math.sin(t * Math.PI) * bend;
    p[2] += Math.sin(t * Math.PI) * bend * .41;
    return p;
  });
  return sweep(material, centers, [1, .87, .66, .34].map(v => v * radius),
    [1, .87, .66, .34].map(v => v * radius), sides, [1, 0, 0]);
}

function twig(base, tip, radius = .0035, material = SHOOT, sides = 4) {
  return sweep(material, [base, tip], [radius, radius * .48], [radius, radius * .48], sides, [1, 0, .3]);
}

function bud(center, radii, material, sectors = 6, rings = 3, lean = 0, wool = false) {
  const P = [], U = [], I = [];
  P.push(...add(center, [0, radii[1], 0])); U.push(.5, 0);
  for (let r = 1; r <= rings; r++) {
    const phi = Math.PI * r / (rings + 1), y = Math.cos(phi);
    for (let s = 0; s < sectors; s++) {
      const a = s * TAU / sectors;
      const lobe = wool ? 1 + .07 * Math.cos(a * 3 + r * .8) : 1;
      const p = [Math.cos(a) * Math.sin(phi) * radii[0] * lobe + y * lean,
        y * radii[1], Math.sin(a) * Math.sin(phi) * radii[2] * lobe];
      P.push(...add(center, p)); U.push(s / sectors, r / (rings + 1));
    }
  }
  const bottom = P.length / 3; P.push(...add(center, [0, -radii[1], 0])); U.push(.5, 1);
  for (let s = 0; s < sectors; s++) {
    const next = (s + 1) % sectors;
    I.push(0, 1 + next, 1 + s);
    for (let r = 0; r < rings - 1; r++) {
      const a = 1 + r * sectors + s, b = 1 + r * sectors + next;
      I.push(a, b, b + sectors, a, b + sectors, a + sectors);
    }
    const a = 1 + (rings - 1) * sectors;
    I.push(bottom, a + s, a + next);
  }
  return part(material, P, U, I);
}

let familyTextures;
function textures() {
  // These same three 128 px images are reused byte-for-byte by all 24 models.
  return familyTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .034) ** 2)) * .10;
      const veins = Math.cos((u * 12 + Math.sin(v * 15) * .12) * TAU) * .018;
      const edge = Math.abs(u - .5) * .035;
      return shade(PALETTE.white, .92 + midrib + veins + edge + (noise(u, v, 24, 1101) - .5) * .025);
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 10), fu = ((u * 7 + (row % 2) * .5) % 1);
      const seam = Math.abs((v * 10) % 1 - .22 - .28 * Math.sin(fu * Math.PI));
      const scale = seam < .07 ? .72 : .96;
      return shade(PALETTE.white, scale + (noise(u, v, 32, 1102) - .5) * .065);
    }),
    texture(128, (u, v) => {
      const fibre = Math.sin((u * 35 + Math.sin(v * 7) * .24) * TAU) * .035;
      return shade(PALETTE.white, .96 + fibre + (noise(u, v, 28, 1103) - .5) * .04);
    }),
  ]);
}

function cottonHead(at, size, broad, random) {
  bud(add(at, [0, -.007, 0]), [.012, .014, .012], HUSK, 4, 1);
  bud(add(at, [0, size * .43, 0]), [size * .78, size * .93, size * .72], COTTON, 6, 3, .003, true);
  for (let i = 0; i < 2; i++) {
    const a = i * Math.PI + random() * .6;
    bud(add(at, [Math.cos(a) * size * .54, size * .35, Math.sin(a) * size * .54]),
      [size * .45, size * (broad ? .72 : .65), size * .43], COTTON, 5, 1, .002, true);
  }
}

function seedSpray(at, cfg, random, drooping = false) {
  const shapes = {
    wood: [5, .062, .013, 1.18], wool: [5, .058, .022, 1.36],
    rush: [3, .041, .017, 1.45], 'soft-rush': [4, .039, .018, 1.08],
    'hard-rush': [2, .031, .018, 1.65], triangle: [3, .032, .016, 1.46],
    california: [4, .065, .017, 1.6], sea: [3, .036, .025, 1.45], river: [4, .058, .021, 1.64],
  };
  const [count, spread, big, slender] = shapes[cfg.kind];
  for (let i = 0; i < count; i++) {
    const a = cfg.phase + i * 2.39996 + random() * .4;
    const radius = spread * (.65 + random() * .65);
    const end = add(at, [Math.cos(a) * radius, (drooping ? -.018 : .014) + random() * .025, Math.sin(a) * radius]);
    twig(at, end, .0028);
    bud(end, [big * .70, big * slender, big * .65], i % 3 ? SEED : HUSK, 5, 2, drooping ? .006 : .002, cfg.kind === 'wool');
  }
}

function umbrella(at, cfg, random) {
  const rotation = random() * TAU;
  for (let i = 0; i < 11; i++) {
    const a = rotation + i * TAU / 11 + (random() - .5) * .14;
    const reach = .19 * (.78 + random() * .43);
    const end = add(at, [Math.cos(a) * reach, -.016 - random() * .016, Math.sin(a) * reach]);
    const middle = add(at, [Math.cos(a) * reach * .54, .024, Math.sin(a) * reach * .54]);
    sweep(i % 3 ? LEAF : SHOOT, [at, middle, end], [.0035, .0028, .0008], [.0035, .0028, .0008], 3, [-Math.sin(a), 0, Math.cos(a)]);
    if (i % 2 === 0) {
      const fork = add(at, [Math.cos(a + .14) * reach * .87, -.016, Math.sin(a + .14) * reach * .87]);
      twig(middle, fork, .0017, SHOOT, 4);
    }
    bud(end, [.010, .017, .009], SEED, 4, 1);
  }
  for (let i = 0; i < 2; i++) leaf(at, rotation + i * 2.8, .024, .18, .012, LEAF, .6, .07);
  bud(at, [.012, .009, .012], SHOOT, 5, 2);
}

function fitToCatalog(start, row) {
  const parts = allParts().slice(start);
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const center = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = norm(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat011 point budget: ${row.short}, ${points}`);
}

export default async function make(row) {
  const cfg = SPECIES.find(s => row.name.includes(s.match));
  if (!cfg) throw Error(`Unknown nat011 species: ${row.name}`);
  const spreading = row.name.includes('넓게');
  const random = randomFor(`${cfg.key}:${spreading ? 'spreading' : 'basic'}:${row.short}`);
  const start = allParts().length;
  const green = shade(PALETTE.sage, cfg.green);
  const seedBase = mix(WOODS.walnut.base, PALETTE[cfg.seed], .36);
  const materials = [
    { name: `${cfg.key} ridged leaf`, texture: 0, color: color(green) },
    { name: `${cfg.key} fresh culm`, texture: 0, color: color(mix(green, PALETTE.mint, .11)) },
    { name: `${cfg.key} sheath and dark husk`, texture: 1, color: color(shade(seedBase, .76)) },
    { name: `${cfg.key} warm seed scales`, texture: 1, color: color(seedBase) },
    { name: 'soft ivory cotton fibres', texture: 2, color: color(PALETTE.ivory) },
  ];
  const centers = spreading ? [[-.25, 0, -.13], [.23, 0, -.12], [.015, 0, .23]] : [[-.22, 0, .06], [.22, 0, -.06]];
  const isRush = ['rush', 'soft-rush', 'hard-rush', 'triangle', 'california'].includes(cfg.kind);
  centers.forEach((base0, clump) => {
    const base = add(base0, [(random() - .5) * .055, 0, (random() - .5) * .06]);
    const size = .90 + random() * .13;
    const rotation = cfg.phase + random() * .8 + clump * 1.63;
    for (let i = 0; i < cfg.leaves; i++) {
      const angle = rotation + i * 2.39996 + (random() - .5) * .24;
      const height = cfg.leafH * size * (.63 + random() * .42);
      const reach = cfg.spread * (.62 + random() * .49);
      leaf(base, angle, height, reach, cfg.width * (isRush ? 1 : 1.22) * (.76 + random() * .40), i % 4 ? LEAF : SHOOT, .10 + random() * .15);
    }
    for (let i = 0; i < 2; i++) leaf(base, rotation + i * 2.2, cfg.leafH * .81, cfg.spread * .34,
      cfg.width * 1.1, SHOOT, .08);
    // Small, tapered basal sheaths are botanical parts, never a ground patch.
    for (let i = 0; i < 2; i++) leaf(base, rotation + i * 2.7, .12, .035, .014, HUSK, .12);
    const stalks = cfg.kind === 'papyrus' && spreading ? 2 : cfg.stalks;
    for (let i = 0; i < stalks; i++) {
      const a = rotation + i * 2.39996;
      const height = (.78 + random() * .22) * size;
      const fan = isRush ? .18 + random() * .12 : .10 + random() * .10;
      const tip = add(base, [Math.cos(a) * fan, height, Math.sin(a) * fan]);
      const root = add(base, [Math.cos(a) * .010, 0, Math.sin(a) * .010]);
      const radius = cfg.radius || (cfg.kind === 'papyrus' ? .009 : .0062);
      stem(root, tip, radius * (.84 + random() * .22), i % 4 ? LEAF : SHOOT, cfg.kind === 'triangle' ? 3 : 6,
        cfg.kind === 'hard-rush' ? .003 : .012);
      if (cfg.kind === 'cotton') {
        cottonHead(tip, .053 * (.9 + random() * .15), false, random);
      } else if (cfg.kind === 'cotton-broad') {
        for (let j = 0; j < 2; j++) {
          const end = add(tip, [Math.cos(a + j * 2) * .035, -.005 - j * .025, Math.sin(a + j * 2) * .035]);
          twig(add(tip, [0, -.045, 0]), end, .0035);
          cottonHead(end, .048, true, random);
        }
      } else if (cfg.kind === 'papyrus') {
        umbrella(tip, cfg, random);
      } else if (isRush) {
        if (i % 2 === 0) {
          const side = add(tip, [Math.cos(a) * .018, -.10, Math.sin(a) * .018]);
          twig(add(tip, [0, -.12, 0]), side);
          seedSpray(side, cfg, random, cfg.kind === 'california');
        }
      } else {
        seedSpray(tip, cfg, random, cfg.kind === 'wool');
        if (cfg.kind === 'sea' || cfg.kind === 'river' || cfg.kind === 'wood') {
          leaf(add(tip, [0, -.035, 0]), a + .8, .018, .11, cfg.width * .68, LEAF, .3);
        }
        if (cfg.kind === 'river') leaf(add(base, mul(sub(tip, base), .42)), a - .6, .20, .20, cfg.width * .72, SHOOT, .13);
      }
    }
  });
  fitToCatalog(start, row);
  return { materials, textures: await textures(), bake: { rays: 24, far: row.h * .13, strength: .28 } };
}
