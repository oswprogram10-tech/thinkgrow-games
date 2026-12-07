// Five lindens, three catalog habits each. All foliage is opaque geometry.
// Pigments are shaded PALETTE sage/butter; the three texture images are shared
// byte-for-byte by the whole family. No changes to the shared kit are needed.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const shade = (a, k) => a.map(v => v * k);
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const scaled = (a, s) => a.map(v => v * s);
const rgb = a => `rgb(${a.map(v => Math.round(v)).join(',')})`;
const factor = a => [...a.map(v => Math.min(1, v)), 1];

function hash(s) {
  let n = 2166136261;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}
function random(seed) {
  let n = seed >>> 0;
  return () => { n += 0x6d2b79f5; let t = n; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SPECIES = {
  amurensis: { pigment: [.42, .66, .29], lobes: 7, phase: .18, leaf: .076, width: .86, tip: 1.08, round: .98, lift: .0, crown: 1.00, spread: 1.00, core: 1.00, bracts: 4 },
  mandshurica: { pigment: [.48, .69, .34], lobes: 8, phase: .89, leaf: .086, width: 1.08, tip: .94, round: 1.12, lift: -.01, crown: 1.06, spread: .97, core: 1.02, bracts: 4 },
  miqueliana: { pigment: [.34, .61, .30], lobes: 7, phase: 1.46, leaf: .067, width: .76, tip: 1.22, round: .94, lift: .026, crown: .96, spread: .99, core: .91, bracts: 6 },
  megaphylla: { pigment: [.48, .65, .25], lobes: 6, phase: 2.12, leaf: .100, width: 1.13, tip: 1.03, round: 1.10, lift: -.02, crown: 1.02, spread: 1.12, core: .76, bracts: 5 },
  americana: { pigment: [.40, .72, .23], lobes: 8, phase: 2.70, leaf: .087, width: .95, tip: 1.16, round: 1.02, lift: .012, crown: 1.04, spread: 1.04, core: 1.06, bracts: 4 },
};

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  // Keep every triangle facing its supplied outward normal, including leaf backs.
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map(id => positions.slice(id * 3, id * 3 + 3));
    const face = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    const normal = [0, 1, 2].map(k => ids.reduce((s, id) => s + normals[id * 3 + k], 0));
    if (face.reduce((s, v, k) => s + v * normal[k], 0) < 0) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}

function cloud(material, center, radius, phase, segments = 12, rings = 7) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings, sp = Math.sin(phi), cp = Math.cos(phi);
    for (let i = 0; i <= segments; i++) {
      const theta = TAU * i / segments, ct = Math.cos(theta), st = Math.sin(theta);
      const swell = 1 + .055 * Math.sin(theta * 3 + phase) * sp * sp + .025 * Math.cos(theta * 5 - phi * 3 + phase) * sp;
      const p = [sp * ct * swell, cp * (1 + .025 * Math.cos(theta * 3 + phase) * sp), sp * st * swell];
      P.push(...p.map((v, k) => center[k] + radius[k] * v));
      N.push(...unit(p.map((v, k) => v / radius[k])));
      U.push(i / segments, j / rings);
    }
  }
  const stride = segments + 1;
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const k = j * stride + i;
    if (j > 0) I.push(k, k + 1, k + stride);
    if (j < rings - 1) I.push(k + 1, k + stride + 1, k + stride);
  }
  return mesh(material, P, N, U, I);
}

function bough(points, radii, segments = 7, material = 0, ground = false) {
  const P = [], N = [], U = [], I = [];
  let length = 0;
  for (let j = 0; j < points.length; j++) {
    if (j) length += Math.hypot(...sub(points[j], points[j - 1]));
    const tangent = unit(sub(points[Math.min(points.length - 1, j + 1)], points[Math.max(0, j - 1)]));
    const ref = Math.abs(tangent[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
    const r = unit(cross(tangent, ref)), u = cross(tangent, r);
    for (let i = 0; i <= segments; i++) {
      const a = TAU * i / segments, n = add(scaled(r, Math.cos(a)), scaled(u, Math.sin(a)));
      const p = add(points[j], scaled(n, radii[j] * (1 + .04 * Math.sin(a * 3))));
      if (ground) p[1] = Math.max(0, p[1]);
      P.push(...p); N.push(...n); U.push(i / segments, length / .85);
    }
  }
  const stride = segments + 1;
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < segments; i++) {
    const k = j * stride + i;
    I.push(k, k + 1, k + stride, k + 1, k + stride + 1, k + stride);
  }
  for (const end of [0, points.length - 1]) {
    const tangent = unit(sub(points[end], points[end === 0 ? 1 : end - 1])), c = P.length / 3;
    P.push(...points[end]); N.push(...tangent); U.push(.5, .5);
    for (let i = 0; i < segments; i++) I.push(c, end * stride + i, end * stride + i + 1);
  }
  return mesh(material, P, N, U, I);
}

function heart(material, center, outward, length, width, roll, tip = 1, round = 1, narrow = false) {
  const n = unit(outward), ref = Math.abs(n[1]) > .94 ? [0, 0, 1] : [0, 1, 0];
  const r0 = unit(cross(ref, n)), u0 = cross(n, r0);
  const r = add(scaled(r0, Math.cos(roll)), scaled(u0, Math.sin(roll)));
  const u = add(scaled(u0, Math.cos(roll)), scaled(r0, -Math.sin(roll)));
  const outline = narrow
    ? [[0, -.5], [-.16, -.36], [-.21, -.05], [-.14, .28], [0, .57], [.15, .26], [.21, -.06], [.15, -.36]]
    : [[0, -.31], [-.20, -.49], [-.40, -.43], [-.51, -.23], [-.47, .035], [-.29, .30], [0, .59 * tip], [.26, .33], [.46, .09], [.51, -.18], [.40, -.41], [.17, -.49]];
  const P = [], N = [], U = [], I = [], count = outline.length + 1;
  for (const side of [1, -1]) {
    const bulge = side === 1 ? length * .055 : -length * .012;
    P.push(...add(center, scaled(n, bulge))); N.push(...scaled(n, side)); U.push(.5, .48);
    for (const [x, y] of outline) {
      const fold = (Math.abs(x) * -.035 + .005) * length;
      P.push(...add(add(add(center, scaled(r, x * width * round)), scaled(u, y * length)), scaled(n, fold + (side === -1 ? -.008 * length : 0))));
      N.push(...unit(add(scaled(n, side), scaled(r, x * side * .24)))); U.push(.5 + x * .91, .53 - y * .82);
    }
    const offset = side === 1 ? 0 : count;
    for (let i = 0; i < outline.length; i++) I.push(offset, offset + i + 1, offset + (i + 1) % outline.length + 1);
  }
  return mesh(material, P, N, U, I);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = (async () => {
    const bark = await texture(128, (u, v) => {
      const wave = u * 11 + .14 * Math.sin(v * TAU * 2) + .09 * Math.sin(v * TAU * 5);
      const crease = Math.pow(.5 + .5 * Math.cos(TAU * wave), 13);
      const knot = Math.hypot((u - .53) * 1.9, (v - .41) * 3.5);
      const knotLine = knot < .18 ? Math.pow(.5 + .5 * Math.sin(knot * 125), 10) * .12 : 0;
      return shade(WOODS.walnut.base, 1.08 - crease * .22 - knotLine + (fbm(u, v, 12, 89) - .5) * .12);
    });
    const rnd = random(89061), sage = PALETTE.sage;
    let pattern = `<rect width="256" height="256" fill="${rgb(sage)}"/>`;
    for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) {
      const px = x * 39 + (y % 2) * 18 + rnd() * 12, py = y * 37 + rnd() * 12, a = rnd() * 90 - 45;
      const fill = rgb(shade(sage, .92 + rnd() * .13));
      pattern += `<g transform="translate(${px},${py}) rotate(${a})"><path d="M0 15C-21 7-16-14-5-12Q0-11 0-6Q5-16 13-9C23 2 10 10 0 15Z" fill="${fill}"/><path d="M0 13L0-6M0 5L-8-1M0 2L8-5" fill="none" stroke="${rgb(shade(sage, .88))}" stroke-width=".8" opacity=".42"/></g>`;
    }
    const foliage = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${pattern}</svg>`, 256, 256);
    const light = mix(sage, PALETTE.butter, .16), dark = shade(sage, .83);
    const veins = `<path d="M64 121Q65 75 64 8M64 91L31 106M64 82L22 82M64 68L24 56M64 52L36 36M64 37L48 21M64 92L98 106M64 81L108 81M64 67L103 54M64 51L91 34M64 36L79 21" stroke="${rgb(dark)}" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M65 119L65 12" stroke="${rgb(light)}" stroke-width="1.2"/>`;
    const leaf = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(sage)}"/>${veins}</svg>`, 128, 128);
    return [bark, foliage, leaf];
  })();
  return sharedTextures;
}

function fit(row, parts) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = Object.keys(SPECIES).find(k => row.short.includes(`tilia-${k}-`));
  if (!species) throw Error(`Unrecognised nat089 species: ${row.short}`);
  const cfg = SPECIES[species], rnd = random(hash(species) ^ hash(row.short));
  const form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const start = allParts().length, W = row.w, H = row.h, D = row.d;
  const at = (x, y, z) => [x * W, y * H, z * D];
  const limbRandom = random(hash(`linden-limbs:${species}`));
  const stemAngle = (limbRandom() - .5) * 1.15, lean = (limbRandom() - .5) * .045;
  const forkHeight = form === 2 ? .22 + limbRandom() * .065 : .37 + limbRandom() * .045;
  const stemAt = (x, y, z) => at(x * Math.cos(stemAngle) + z * Math.sin(stemAngle) + lean * y, y, z * Math.cos(stemAngle) - x * Math.sin(stemAngle));
  const phase = cfg.phase + (form === 2 ? .38 : form * .19);
  const fork = stemAt(form === 2 ? -.045 : -.013, forkHeight, -.012);
  const trunk = [at(0, .022, 0), stemAt(.006, .15, -.004), fork];
  if (form !== 2) trunk.push(stemAt(.013, .66, .018));
  bough(trunk, form === 2 ? [H * .034, H * .029, H * .025] : [H * .034, H * .027, H * .021, H * .008], 9, 0, true);
  // Flattened root ends sit on the soil, without a separate base or ground disc.
  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5 + (rnd() - .5) * .3, reach = .064 + rnd() * .018;
    bough([at(0, .075, 0), at(Math.cos(a) * reach * .52, .032, Math.sin(a) * reach * .52), at(Math.cos(a) * reach, .008, Math.sin(a) * reach)], [H * .022, H * .015, H * .003], 6, 0, true);
  }
  const leaderSpan = .89 + limbRandom() * .22;
  const leaders = form === 2 ? [stemAt(-.20 * leaderSpan, .64 + limbRandom() * .035, .075), stemAt(.19 / leaderSpan, .71 + limbRandom() * .05, -.085)] : [stemAt(-.055, .66, .015), stemAt(.06, .72, -.025)];
  leaders.forEach((end, i) => bough([fork, stemAt((i ? .10 : -.115) * leaderSpan, form === 2 ? forkHeight + .16 + limbRandom() * .03 : .53, (i ? -.047 : .047)), end], [H * (form === 2 ? .024 : .017), H * (form === 2 ? .018 : .014), H * .006], 7));

  const lobes = [], count = cfg.lobes + (form === 1 ? 2 : 0);
  // Broad, overlapping limb fans make the original full crown legible at a distance.
  for (let i = 0; i < count; i++) {
    const a = phase + i * TAU / count + (rnd() - .5) * .19;
    const reach = (.275 + (rnd() - .5) * .045 + (form === 1 ? .015 : 0)) * cfg.spread;
    const asym = form === 2 ? .052 * Math.cos(a - .4) : 0;
    const shoulder = species === 'megaphylla' ? .022 * Math.cos(a * 3 + phase) : species === 'miqueliana' ? .015 * Math.sin(a * 2) : -.009 * Math.cos(a + phase);
    const c = at(Math.cos(a) * reach + (form === 2 ? .025 : 0), .69 + cfg.lift + (rnd() - .5) * .086 + asym + shoulder, Math.sin(a) * reach);
    const r = [W * (.198 + rnd() * .031), H * (.154 + rnd() * .031) * cfg.crown * (species === 'miqueliana' ? 1.055 : 1), D * (.196 + rnd() * .035)];
    lobes.push({ c, r, a });
    const root = form === 2 ? mix(fork, leaders[i % 2], .56) : mix(fork, leaders[i % 2], .25);
    const middle = mix(leaders[i % 2], c, .52); middle[1] -= H * .034;
    bough([root, middle, c], [H * .015, H * .010, H * .004], 6);
  }
  lobes.push({ c: at(form === 2 ? -.08 : -.02, .79 + cfg.lift, .015), r: [W * .25 * cfg.core, H * .19 * cfg.core, D * .24 * cfg.core], a: phase });
  for (let i = 0; i < 3; i++) {
    const a = phase + i * TAU / 3;
    lobes.push({ c: at(Math.cos(a) * .135 + (form === 2 ? .035 : 0), .82 + (rnd() - .5) * .04 + (form === 2 ? .036 * Math.cos(a) : 0), Math.sin(a) * .135), r: [W * .185, H * .17, D * .18], a });
  }
  lobes.forEach(({ c, r }, i) => cloud(i % 4 === 0 || i >= count + 1 ? 2 : i % 7 === 0 ? 3 : 1, c, r, rnd() * TAU));
  for (let i = 0; i < count; i += 2) {
    const { c, r, a } = lobes[i];
    cloud(i % 3 === 0 ? 2 : 1, add(c, [Math.cos(a) * r[0] * .64, -H * .035, Math.sin(a) * r[2] * .64]), [W * .102, H * .105, D * .10], phase + i, 10, 6);
  }

  // Folded, cordate leaves give each species a true leaf silhouette and visible veins.
  lobes.forEach(({ c, r, a }, i) => {
    const leaves = i < count ? 4 : 3;
    for (let j = 0; j < leaves; j++) {
      const theta = a + (j - 2) * .71 + (rnd() - .5) * .35;
      const ny = j === 0 ? .82 : .12 + rnd() * .55, horizontal = Math.sqrt(1 - ny * ny);
      const n = [Math.cos(theta) * horizontal, ny, Math.sin(theta) * horizontal];
      const center = c.map((v, k) => v + r[k] * n[k] * 1.055);
      const length = H * cfg.leaf * (.86 + rnd() * .30);
      heart(4, center, unit(n.map((v, k) => v / r[k])), length, length * cfg.width, (rnd() - .5) * 1.5, cfg.tip, cfg.round);
    }
    if (i < count) {
      // A hanging heart at the shoulder breaks the round edge with a real leaf,
      // while the paired upper leaves stay small enough to read as foliage.
      const n = unit([Math.cos(a), -.28, Math.sin(a)]);
      const center = c.map((v, k) => v + r[k] * n[k] * 1.065);
      const length = H * cfg.leaf * .83;
      heart(4, center, n, length, length * cfg.width, Math.PI + (rnd() - .5) * .6, cfg.tip, cfg.round);
    }
    if (i >= count || i % 2 !== 0) return;
    const direction = unit([Math.cos(a), .62, Math.sin(a)]);
    const sprig = c.map((v, k) => v + r[k] * direction[k] * 1.12);
    bough([c.map((v, k) => v + r[k] * direction[k] * .88), sprig], [H * .003, H * .0018], 5);
    for (let j = 0; j < 3; j++) {
      const position = add(sprig, [(j - 1) * Math.cos(a + 1.57) * H * .028, j === 1 ? H * .025 : 0, (j - 1) * Math.sin(a + 1.57) * H * .028]);
      const normal = unit([Math.cos(a + (j - 1) * .55) * .75, .8, Math.sin(a + (j - 1) * .55) * .75]);
      const length = H * cfg.leaf * (.76 + j * .08);
      heart(4, position, normal, length, length * cfg.width, (j - 1) * .78, cfg.tip, cfg.round);
    }
  });

  // Linden bracts and a few beadlike seedlets, deliberately subordinate to leaves.
  for (let i = 0; i < cfg.bracts; i++) {
    const lobe = lobes[(i * 2 + form) % count], a = lobe.a, n = [Math.cos(a), .2, Math.sin(a)];
    const anchor = lobe.c.map((v, k) => v + lobe.r[k] * [n[0] * .65, -.72, n[2] * .65][k]);
    const end = add(anchor, [Math.cos(a) * H * .012, -H * .065, Math.sin(a) * H * .012]);
    bough([anchor, end], [H * .0024, H * .0015], 5);
    heart(5, add(anchor, [0, -H * .015, 0]), n, H * .071, H * .061, .5, 1, 1, true);
    for (let j = 0; j < 3; j++) {
      const fruit = add(end, [(j - 1) * H * .014, Math.abs(j - 1) * H * .009, Math.sin(j * 2.4) * H * .009]);
      cloud(6, fruit, [H * .009, H * .010, H * .009], j, 6, 4);
    }
  }
  fit(row, allParts().slice(start));
  const pigment = cfg.pigment;
  return {
    materials: [
      { name: 'Warm grooved linden bark', texture: 0 },
      { name: `${species} living green`, texture: 1, color: factor(pigment) },
      { name: `${species} sunlit green`, texture: 1, color: factor(shade(pigment, 1.22)) },
      { name: `${species} shaded green`, texture: 1, color: factor(shade(pigment, .86)) },
      { name: `${species} folded heart leaves`, texture: 2, color: factor(shade(pigment, 1.08)) },
      { name: 'Soft lime linden bracts', texture: 2, color: factor(mix(pigment, PALETTE.butter.map(v => v / 255), .30)) },
      { name: 'Small warm green seedlets', color: [...mix(PALETTE.sage, PALETTE.brass, .32).map(v => v / 255 * .67), 1] },
    ],
    textures: await textures(),
    bake: { far: Math.min(W, D, H) * .065, strength: .27 },
  };
}
