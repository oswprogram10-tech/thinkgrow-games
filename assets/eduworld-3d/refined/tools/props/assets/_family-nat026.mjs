// Twelve grasses, two habits each. Solid leaves and grains: no alpha cards.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const SPECIES = [
  { key: 'ammophila-breviligulata', head: 'dune', tint: [.46, .70, .34], young: .11, blade: .027, reach: .34, rise: .79, curl: .035, rolled: true, phase: .2, seed: 'sage' },
  { key: 'sporobolus-alterniflorus', head: 'comb', tint: [.39, .68, .30], young: .10, blade: .044, reach: .40, rise: .73, curl: .12, phase: 1.1, fingers: 4, seed: 'sage' },
  { key: 'sporobolus-anglicus', head: 'comb', tint: [.49, .72, .29], young: .08, blade: .049, reach: .35, rise: .76, curl: .065, phase: 2.3, fingers: 3, seed: 'sage' },
  { key: 'setaria-viridis', head: 'foxtail', tint: [.40, .72, .25], young: .11, blade: .041, reach: .38, rise: .72, curl: .10, phase: .7, headWidth: .020, headLength: .19, bend: .015, seed: 'green' },
  { key: 'setaria-pumila', head: 'foxtail', tint: [.48, .70, .26], young: .07, blade: .038, reach: .38, rise: .71, curl: .11, phase: 2.0, headWidth: .021, headLength: .16, bend: .025, seed: 'gold' },
  { key: 'setaria-faberi', head: 'foxtail', tint: [.39, .66, .24], young: .13, blade: .053, reach: .42, rise: .76, curl: .13, phase: 3.4, headWidth: .025, headLength: .21, bend: .105, seed: 'olive' },
  { key: 'setaria-italica', head: 'foxtail', tint: [.47, .71, .25], young: .10, blade: .059, reach: .40, rise: .74, curl: .12, phase: 1.6, headWidth: .032, headLength: .23, bend: .14, seed: 'gold' },
  { key: 'panicum-miliaceum', head: 'panicle', tint: [.47, .69, .28], young: .09, blade: .058, reach: .40, rise: .70, curl: .12, phase: 4.1, panicle: .12, droop: .035, seed: 'olive' },
  { key: 'panicum-bisulcatum', head: 'panicle', tint: [.38, .67, .30], young: .12, blade: .049, reach: .39, rise: .71, curl: .14, phase: 2.7, panicle: .10, droop: -.008, seed: 'green' },
  { key: 'panicum-dichotomiflorum', head: 'panicle', tint: [.42, .71, .29], young: .08, blade: .057, reach: .43, rise: .72, curl: .095, phase: 5.0, panicle: .14, droop: -.022, seed: 'olive' },
  { key: 'panicum-capillare', head: 'panicle', tint: [.45, .68, .27], young: .13, blade: .035, reach: .39, rise: .65, curl: .12, phase: 3.2, panicle: .17, droop: -.005, seed: 'olive', airy: true },
  { key: 'oryza-sativa', head: 'rice', tint: [.44, .73, .22], young: .09, blade: .036, reach: .36, rise: .80, curl: .07, phase: 4.7, seed: 'gold' },
];

const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, f) => a.map((v) => v * f);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const TAU = Math.PI * 2;
const color = (palette, factors) => PALETTE[palette].map((v, k) => v * factors[k] / 255).concat(1);

function random(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

function frame(direction) {
  const tangent = unit(direction);
  const side = unit(cross(Math.abs(tangent[1]) < .93 ? [0, 1, 0] : [1, 0, 0], tangent));
  return [side, unit(cross(tangent, side)), tangent];
}

// A closed, smooth low-sided tube. Curves are supplied explicitly, so counts stay small.
function tube(path, radius, material, taper = .7, sides = 4) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const [a, b] = frame(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const t = j / (path.length - 1), r = radius * (1 + (taper - 1) * t);
    for (let k = 0; k < sides; k++) {
      const angle = k / sides * TAU, n = add(mul(a, Math.cos(angle)), mul(b, Math.sin(angle)));
      P.push(...add(path[j], mul(n, r))); N.push(...n); U.push(k / sides, t);
      if (j) {
        const q = j * sides + k, next = j * sides + (k + 1) % sides;
        I.push(q - sides, next - sides, next, q - sides, next, q);
      }
    }
  }
  for (let k = 1; k < sides - 1; k++) {
    I.push(0, k + 1, k);
    const e = (path.length - 1) * sides;
    I.push(e, e + k, e + k + 1);
  }
  mesh(material, P, N, U, I);
}

// Thin solid folded blades, including a ridge and a rounded taper, visible from either side.
function blade(root, angle, reach, rise, width, curl, material, rolled = false, rings = 6) {
  const side = [-Math.sin(angle), 0, Math.cos(angle)], radial = [Math.cos(angle), 0, Math.sin(angle)];
  const P = [], N = [], U = [], I = [];
  const at = (t) => add(root, [radial[0] * reach * t ** 1.65, rise * (1.34 * t - .34 * t * t) - curl * t ** 5, radial[2] * reach * t ** 1.65]);
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), center = at(t);
    const tangent = unit(sub(at(Math.min(1, t + .01)), at(Math.max(0, t - .01))));
    const up = unit(cross(side, tangent));
    const profile = .018 + .982 * Math.sin(Math.PI * Math.pow(t, .78)) ** .75;
    const half = width * profile / 2, depth = (rolled ? .44 : .12) * half + .0006;
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, s = Math.cos(a), h = Math.sin(a);
      P.push(...add(center, add(mul(side, half * s), mul(up, depth * h))));
      N.push(...unit(add(mul(side, s * (rolled ? .85 : .48)), mul(up, h))));
      U.push([0, .5, 1, .5][k], 1 - t);
      if (j) {
        const q = j * 4 + k, next = j * 4 + (k + 1) % 4;
        I.push(q - 4, next, next - 4, q - 4, q, next);
      }
    }
  }
  I.push(0, 1, 2, 0, 2, 3);
  const e = (rings - 1) * 4;
  I.push(e, e + 2, e + 1, e, e + 3, e + 2);
  mesh(material, P, N, U, I);
}

// One opaque seed or a plump textured seed-head, oriented along a curved axis.
function spindle(path, radius, material, sides = 5, bump = 0) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const t = j / (path.length - 1), [a, b, tangent] = frame(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const profile = .045 + .955 * Math.sin(Math.PI * t) ** .52;
    for (let k = 0; k < sides; k++) {
      const angle = k / sides * TAU, n = add(mul(a, Math.cos(angle)), mul(b, Math.sin(angle)));
      const r = radius * profile * (1 + bump * Math.sin(j * 2.1 + k * 2.3));
      P.push(...add(path[j], mul(n, r)));
      N.push(...unit(add(n, mul(tangent, (t - .5) * 1.25)))); U.push(k / sides, t);
      if (j) {
        const q = j * sides + k, next = j * sides + (k + 1) % sides;
        I.push(q - sides, next - sides, next, q - sides, next, q);
      }
    }
  }
  for (let k = 1; k < sides - 1; k++) {
    I.push(0, k + 1, k);
    const e = (path.length - 1) * sides;
    I.push(e, e + k, e + k + 1);
  }
  mesh(material, P, N, U, I);
}

function grain(center, length, width, angle, material = 4, tilt = .35) {
  const axis = unit([Math.cos(angle) * tilt, 1, Math.sin(angle) * tilt]);
  spindle([add(center, mul(axis, -length / 2)), center, add(center, mul(axis, length / 2))], width, material, 4);
}

function foxtail(top, a, cfg, rng) {
  const length = cfg.headLength * (.86 + rng() * .2), bend = cfg.bend;
  const path = Array.from({ length: 8 }, (_, j) => {
    const t = j / 7;
    return add(top, [Math.cos(a) * (bend * t * t + .012 * t), length * t - bend * .36 * t * t, Math.sin(a) * (bend * t * t + .012 * t)]);
  });
  spindle(path, cfg.headWidth, 4, 7, .1);
  // Alternating small florets and solid bristles break up the outline without alpha.
  for (let j = 0; j < 16; j++) {
    const t = (j + 1) / 17, f = t * 7, p = mix(path[Math.floor(f)], path[Math.ceil(f)], f % 1);
    const aa = a + j * 2.39996, radial = [Math.cos(aa), .40, Math.sin(aa)];
    const r = cfg.headWidth * Math.sin(Math.PI * t) ** .52;
    const start = add(p, mul(radial, r * .8)), end = add(p, mul(radial, r + .014 + (j % 3) * .003));
    tube([start, end], .0014, 5, .14, 3);
    if (j % 5 === 4) grain(add(p, mul(radial, r * .88)), .026, .008, aa, 5);
  }
}

function comb(top, a, cfg, rng) {
  tube([top, add(top, [0, .14, 0])], .0028, 3, .2);
  for (let j = 0; j < cfg.fingers; j++) {
    const side = cfg.key.endsWith('anglicus') && j % 2 ? -1 : 1;
    const aa = a + side * (.75 + j * .27), start = add(top, [0, .02 + j * .027, 0]);
    const length = .15 - j * .018 + rng() * .015;
    const end = add(start, [Math.cos(aa) * length, .018, Math.sin(aa) * length]);
    tube([start, end], .0026, 3, .25);
    for (let k = 1; k <= 3; k++) {
      const p = mix(start, end, k / 3.5);
      grain(add(p, [0, -.008, 0]), .029, .0075, aa + Math.PI, k % 2 ? 4 : 5, .9);
    }
  }
}

function panicle(top, a, cfg, rng) {
  const spread = cfg.panicle, axis = [top, add(top, [0, .075, 0]), add(top, [.014 * Math.cos(a), .165, .014 * Math.sin(a)])];
  tube(axis, .0026, 3, .2);
  for (let j = 0; j < 6; j++) {
    const t = j / 6;
    const aa = cfg.key.endsWith('bisulcatum') ? a + (j % 2 ? 1 : -1) * (.75 + Math.floor(j / 2) * .22)
      : cfg.key.endsWith('dichotomiflorum') ? a + Math.floor(j / 2) * 2.1 + (j % 2 ? .42 : -.42)
      : cfg.airy ? a + j * TAU / 6 + (rng() - .5) * .18 : a + j * 2.39996;
    const start = add(top, [0, .015 + t * (cfg.airy ? .085 : .12), 0]);
    const length = spread * (1 - t * .61) * (.86 + rng() * .2);
    const end = add(start, [Math.cos(aa) * length, (cfg.airy ? .065 : .035) - cfg.droop, Math.sin(aa) * length]);
    tube([start, end], cfg.airy ? .0014 : .0021, 3, .25, 3);
    for (let k = 0; k < (j === 5 ? 1 : 2); k++) {
      const p = mix(start, end, .64 + k * .36);
      grain(p, cfg.airy ? .022 : .028, cfg.airy ? .0060 : .0080, aa, k ? 5 : 4);
    }
  }
  grain(axis[2], .025, .006, a, 5);
}

function rice(top, a, rng) {
  const path = Array.from({ length: 6 }, (_, j) => {
    const t = j / 5;
    return add(top, [Math.cos(a) * .14 * t, .08 * Math.sin(Math.PI * t) - .045 * t, Math.sin(a) * .14 * t]);
  });
  tube(path, .003, 3, .25);
  for (let j = 1; j < 6; j++) {
    const side = j % 2 ? 1 : -1, aa = a + side * (1.0 + rng() * .25);
    const start = path[j], end = add(start, [Math.cos(aa) * .037, -.025 - j * .002, Math.sin(aa) * .037]);
    tube([start, end], .0018, 3, .2, 3);
    for (let k = 0; k < 2; k++) grain(add(mix(start, end, .55 + k * .45), [0, -.012, 0]), .038, .009, aa, k ? 5 : 4, .45);
  }
}

function dune(top, a) {
  tube([top, add(top, [0, .16, 0])], .0024, 3, .2);
  for (let j = 0; j < 5; j++) {
    const aa = a + j * 2.39996, start = add(top, [0, j * .027, 0]);
    const end = add(start, [Math.cos(aa) * (.035 - j * .004), .023, Math.sin(aa) * (.035 - j * .004)]);
    tube([start, end], .0017, 3, .2, 3);
    grain(end, .035, .0065, aa, j % 2 ? 4 : 5, .25);
  }
}

let sharedTextures;
function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) * 38) ** 2)), veins = Math.cos(u * Math.PI * 18 + Math.sin(v * 9) * .3);
      const grain = Math.sin(u * 143 + v * 239) * Math.sin(v * 107 - u * 193);
      const c = 238 + midrib * 14 + veins * 3 + grain * 1.5;
      return [c, c, c];
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 16), x = ((u * 9 + (row % 2) * .5) % 1) - .5, y = ((v * 16) % 1) - .5;
      const seam = Math.exp(-((x / .38) ** 2 + (y / .38) ** 2));
      const c = 213 + seam * 38 + Math.sin(u * 300 + v * 107) * 2;
      return [c, c, c];
    }),
  ]);
  return sharedTextures;
}

function fit(row, firstPart) {
  const parts = allParts().slice(firstPart), whole = bounds(parts.flatMap((p) => p.positions));
  const scale = [row.w / (whole.max[0] - whole.min[0]), row.h / (whole.max[1] - whole.min[1]), row.d / (whole.max[2] - whole.min[2])];
  const origin = [(whole.min[0] + whole.max[0]) / 2, whole.min[1], (whole.min[2] + whole.max[2]) / 2];
  for (const part of parts) {
    for (let j = 0; j < part.positions.length; j += 3) {
      for (let k = 0; k < 3; k++) part.positions[j + k] = (part.positions[j + k] - origin[k]) * scale[k];
      const n = unit(part.normals.slice(j, j + 3).map((v, k) => v / scale[k]));
      part.normals.splice(j, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const cfg = SPECIES.find((s) => row.short.includes(s.key));
  if (!cfg) throw new Error(`Unknown nat026 species: ${row.name} (${row.short})`);
  const wide = /넓게|002-v1/.test(`${row.name} ${row.short}`), rng = random(`${cfg.key}/${wide ? 'spreading' : 'paired'}`);
  const first = allParts().length, crowns = wide ? 3 : 2;
  for (let c = 0; c < crowns; c++) {
    const ca = cfg.phase + (c / crowns) * TAU + (rng() - .5) * .2;
    const root = wide ? [Math.cos(ca) * .21, 0, Math.sin(ca) * .18] : [(c ? 1 : -1) * .18, 0, Math.sin(ca) * .075];
    const crownHeight = .92 + rng() * .14;
    const leafCount = wide ? 13 : 15;
    for (let j = 0; j < leafCount - 2; j++) {
      const a = cfg.phase + j * 2.39996 + c * .8 + (rng() - .5) * .4;
      const outer = j < leafCount * .66, reach = cfg.reach * (outer ? .70 + rng() * .35 : .20 + rng() * .35);
      const rise = cfg.rise * crownHeight * (outer ? .81 + rng() * .25 : 1.00 + rng() * .16);
      const base = add(root, [Math.cos(a) * .008, 0, Math.sin(a) * .008]);
      blade(base, a, reach, rise, cfg.blade * (.72 + rng() * .4), cfg.curl * (outer ? 1 : .38), j % 5 === 0 ? 1 : j % 3 === 0 ? 2 : 0, cfg.rolled, j % 4 === 0 ? 7 : 6);
    }
    // Two articulated flowering culms per crown, with leaf sheaths at real joints.
    const culms = cfg.head === 'dune' && !wide ? 3 : 2;
    for (let j = 0; j < culms; j++) {
      const a = ca + j * 1.9 + rng() * .55, sway = .105 + rng() * .11;
      const height = (.77 + rng() * .10) * crownHeight;
      const path = [root, add(root, [Math.cos(a) * sway * .12, height * .32, Math.sin(a) * sway * .12]), add(root, [Math.cos(a) * sway * .50, height * .67, Math.sin(a) * sway * .50]), add(root, [Math.cos(a) * sway, height, Math.sin(a) * sway])];
      tube(path, .0054, 3, .53, 5);
      for (let k = 1; k < 3; k++) {
        const p = path[k];
        tube([add(p, [0, -.004, 0]), add(p, [0, .005, 0])], .0064, 2, .9, 4);
      }
      if (j < 2) {
        const joint = path[j + 1];
        blade(joint, a + (j ? -1.15 : 1.15), cfg.reach * (j ? .45 : .64), cfg.rise * (j ? .21 : .34), cfg.blade * .96, cfg.curl * .38, j ? 1 : 0, cfg.rolled, 7);
      }
      const top = path[3];
      if (cfg.head === 'foxtail') foxtail(top, a, cfg, rng);
      else if (cfg.head === 'comb') comb(top, a, cfg, rng);
      else if (cfg.head === 'panicle') panicle(top, a, cfg, rng);
      else if (cfg.head === 'rice') rice(top, a, rng);
      else dune(top, a);
    }
  }
  fit(row, first);
  const green = color('sage', cfg.tint);
  const young = color('sage', cfg.tint.map((v, k) => v * (1 + cfg.young * (k === 1 ? .75 : .55))));
  const seed = cfg.seed === 'gold' ? color('brass', [.86, .82, .54]) : cfg.seed === 'green' ? color('sage', [.52, .74, .26]) : cfg.seed === 'olive' ? color('sage', [.66, .70, .32]) : color('sage', [.57, .73, .40]);
  return {
    materials: [
      { name: `${cfg.key} living green blade`, color: green, texture: 0 },
      { name: 'Fresh unfurling blades', color: young, texture: 0 },
      { name: 'Shaded folds and culm collars', color: green.map((v, k) => k === 3 ? 1 : v * .86), texture: 0 },
      { name: 'Jointed green culms and seed branches', color: color('sage', cfg.tint.map((v, k) => v * (k === 0 ? 1.12 : 1))), texture: 0 },
      { name: `${cfg.key} seed heads`, color: seed, texture: 1 },
      { name: 'Seed husks and bristle highlights', color: seed.map((v, k) => k === 3 ? 1 : v * 1.09), texture: 1 },
    ],
    textures: await textures(),
    bake: { strength: .25, far: Math.min(.14, row.h * .22), rays: 32 },
  };
}
