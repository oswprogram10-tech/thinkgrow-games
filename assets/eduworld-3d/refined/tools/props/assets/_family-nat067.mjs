// Nature foundation family: solid, matte, softly shaded plants, timber and stone.
// All geometry is family-local; the final fit uses real visible surface vertices.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (a, n) => a.map(x => x * n);
const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (c, factors) => c.map((x, i) => x * (Array.isArray(factors) ? factors[i] : factors));
const rgba = c => [...c.map(x => x / 255), 1];

function random(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => { seed += 0x6d2b79f5; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, indices, uvs, normals) {
  if (!normals) {
    normals = positions.map(() => 0);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map(x => x * 3);
      const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...norm(normals.slice(i, i + 3)));
  }
  const part = { material, positions, indices, normals, uvs, box: bounds(positions) };
  allParts().push(part); return part;
}

// A low-poly ellipsoid with smooth analytic normals, subtle organic lobing and an
// optional local frame. Foliage uses the left half of the shared leaf atlas.
function blob(mat, centre, radii, { seg = 10, rings = 6, phase = 0, wobble = .035, frame = null, atlas = 'foliage' } = {}) {
  const P = [], N = [], U = [], I = [];
  const turn = p => frame ? add(add(mul(frame[0], p[0]), mul(frame[1], p[1])), mul(frame[2], p[2])) : p;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const t = j / rings * Math.PI, a = i / seg * TAU;
    const direction = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    const f = 1 + wobble * Math.sin(3 * a + phase) * Math.sin(t) ** 2 + wobble * .4 * Math.sin(5 * t + phase);
    P.push(...add(centre, turn(direction.map((v, k) => v * radii[k] * f))));
    N.push(...norm(turn(direction.map((v, k) => v / radii[k]))));
    const u = i / seg, v = j / rings;
    U.push(atlas === 'foliage' ? u * .48 : atlas === 'stone' ? .51 + u * .48 : u, v);
    if (j < rings && i < seg) {
      const n = j * (seg + 1) + i;
      I.push(n, n + 1, n + seg + 2, n, n + seg + 2, n + seg + 1);
    }
  }
  return mesh(mat, P, I, U, N);
}

function frameAlong(direction, up = [0, 0, 1]) {
  const y = norm(direction), x = norm(cross(y, Math.abs(y[2]) > .9 ? [0, 1, 0] : up));
  return [x, y, norm(cross(x, y))];
}

// A tapered, closed tube. End faces use separate vertices so cut wood has its
// own circular grain and the bark retains a smooth cylindrical normal.
function tube(mat, centres, radii, { seg = 7, cap = true, cutMat = null, phase = 0 } = {}) {
  const P = [], N = [], U = [], I = [], frames = [];
  for (let j = 0; j < centres.length; j++) {
    const direction = sub(centres[Math.min(j + 1, centres.length - 1)], centres[Math.max(0, j - 1)]);
    const f = frameAlong(direction); frames.push(f);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU, rr = radii[j] * (1 + .035 * Math.sin(a * 3 + phase));
      const n = add(mul(f[0], Math.cos(a)), mul(f[2], Math.sin(a)));
      P.push(...add(centres[j], mul(n, rr))); N.push(...n); U.push(i / seg, j / (centres.length - 1));
      if (j < centres.length - 1 && i < seg) {
        const k = j * (seg + 1) + i;
        I.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
      }
    }
  }
  mesh(mat, P, I, U, N);
  if (cap) for (const end of [0, centres.length - 1]) {
    const f = frames[end], c = centres[end], sign = end === 0 ? -1 : 1;
    const p = [...c], n = [...mul(f[1], sign)], u = [cutMat === null ? .5 : .25, .5], ids = [];
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU;
      const rr = radii[end] * (1 + .035 * Math.sin(a * 3 + phase));
      p.push(...add(c, add(mul(f[0], Math.cos(a) * rr), mul(f[2], Math.sin(a) * rr))));
      n.push(...mul(f[1], sign)); u.push(cutMat === null ? .5 + .48 * Math.cos(a) : .25 + .235 * Math.cos(a), .5 + .47 * Math.sin(a));
      if (i < seg) ids.push(...(sign > 0 ? [0, i + 2, i + 1] : [0, i + 1, i + 2]));
    }
    mesh(cutMat ?? mat, p, ids, u, n);
  }
}

function branch(mat, a, b, r0, r1 = r0 * .45, seg = 6) {
  tube(mat, [a, mix(a, b, .55), b], [r0, (r0 + r1) * .52, r1], { seg });
}

// Closed almond / lanceolate leaf: four faces around a central fold, never an
// alpha card. The same shape also makes gently curved solid grass blades.
function leaf(mat, a, b, width, { arch = .035, up = [0, 1, 0], narrow = false, thickness = .12 } = {}) {
  const direction = norm(sub(b, a));
  let side = norm(cross(direction, up));
  if (Math.hypot(...side) < .1) side = [1, 0, 0];
  const normal = norm(cross(side, direction));
  const P = [], U = [], I = [], steps = 5;
  for (let j = 0; j < steps; j++) {
    const t = j / (steps - 1), wave = Math.sin(t * Math.PI);
    const w = width * (j === 0 ? .035 : j === steps - 1 ? .008 : Math.pow(wave, narrow ? 1.2 : .75));
    const c = add(mix(a, b, t), mul(normal, arch * wave));
    const ring = [add(c, mul(side, w)), add(c, mul(normal, w * thickness)), sub(c, mul(side, w)), sub(c, mul(normal, w * thickness * .45))];
    for (let i = 0; i < 4; i++) { P.push(...ring[i]); U.push(.51 + [1, .5, 0, .5][i] * .48, 1 - t); }
    if (j < steps - 1) for (let k = 0; k < 4; k++) {
      const a = j * 4 + k, b = j * 4 + (k + 1) % 4;
      I.push(a, b + 4, b, a, a + 4, b + 4);
    }
  }
  I.push(0, 2, 1, 0, 3, 2, 16, 17, 18, 16, 18, 19);
  return mesh(mat, P, I, U);
}

// Four 128px RGB recipes, identical across the entire family. Their fine marks
// complement the large silhouettes without demanding extra geometry.
let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => {
      const leafHalf = u >= .5, x = leafHalf ? (u - .5) * 2 : u * 2;
      let k = .96 + (fbm(x, v, 8, 67) - .5) * .065;
      if (leafHalf) {
        const centre = Math.abs(x - .5);
        const veins = Math.abs(((v * 5 + Math.abs(x - .5) * 2.2) % 1) - .5);
        k += centre < .018 ? .055 : veins < .035 ? .025 : 0;
      } else {
        const xx = ((x * 8 + (Math.floor(v * 8) % 2) * .5) % 1) - .5;
        const yy = ((v * 8) % 1) - .5;
        const edge = Math.abs((xx + yy * .28) ** 2 * 5 + yy ** 2 * 1.8 - .22);
        if (edge < .055) k -= .055;
      }
      return tint(PALETTE.ivory, k);
    }),
    texture(128, (u, v) => {
      const grain = Math.sin((u * 13 + fbm(u, v * .3, 4, 81) * .55) * TAU);
      const knot = Math.sin(Math.hypot((u - .41) * 3, (v - .57) * 1.5) * 42);
      const k = .95 + (fbm(u, v, 8, 83) - .5) * .10 - (grain > .80 ? .15 : 0) - (Math.abs(knot) > .95 && Math.abs(u - .41) < .09 && Math.abs(v - .57) < .15 ? .10 : 0);
      return tint(tint(WOODS.oak.base, [.93, .76, .53]), k);
    }),
    texture(128, (u, v) => {
      const line = Math.sin((u + .035 * Math.sin(v * TAU)) * TAU * 12);
      const dot = noise(u, v, 32, 91) > .94 && v > .62;
      return tint(PALETTE.ivory, .95 + line * .018 - (dot ? .055 : 0));
    }),
    texture(128, (u, v) => {
      if (u < .5) {
        const x = (u - .25) * 4, y = (v - .5) * 2;
        const r = Math.hypot(x * 1.04, y * .96);
        const rings = Math.sin((r + .015 * Math.sin(Math.atan2(y, x) * 3)) * TAU * 5.5);
        const crack = Math.abs(Math.atan2(y, x) - .72) < .019 && r > .48;
        return tint(WOODS.pine.base, (rings > .72 ? .77 : 1.04) * (crack ? .5 : 1));
      }
      const k = .94 + (fbm((u - .5) * 2, v, 7, 99) - .5) * .16 + (noise(u, v, 128, 97) - .5) * .065;
      return tint(PALETTE.ivory, k);
    }),
  ]);
  return sharedTextures;
}

function materialsFor(group) {
  const materials = [];
  const put = (name, c, texture) => { materials.push({ name: 'nat067 / ' + name, color: rgba(c), texture }); return materials.length - 1; };
  // Channel tints of the house palette keep living foliage genuinely green.
  const verdant = group === 'regionalvegetation' ? [.39, .64, .28] : group === 'conifer' ? [.30, .55, .35] : [.34, .61, .32];
  return { materials, m: {
    green: put('mature green leaf', tint(PALETTE.sage, verdant), 0),
    fresh: put('fresh green leaf', tint(PALETTE.sage, [.49, .75, .35]), 0),
    deep: put('shaded green leaf', tint(PALETTE.teal, [.38, .56, .33]), 0),
    olive: put('willow yellow green', tint(PALETTE.sage, [.57, .72, .28]), 0),
    bark: put('warm furrowed bark', PALETTE.white, 1),
    cut: put('exposed growth rings', PALETTE.white, 3),
    pink: put('clear rose petals', tint(PALETTE.blush, [.92, .35, .55]), 2),
    pinkLight: put('rose petal tips', tint(PALETTE.blush, [1, .49, .66]), 2),
    gold: put('golden wildflower petals', tint(PALETTE.butter, [.98, .73, .27]), 2),
    pollen: put('ochre pollen', tint(PALETTE.brass, [.96, .58, .17]), 2),
    straw: put('warm straw seed heads', tint(PALETTE.brass, [.94, .83, .43]), 2),
    seed: put('brown cattail seeds', tint(PALETTE.clay, [.57, .43, .28]), 2),
    dark: put('wood split interior', tint(WOODS.walnut.base, [.32, .32, .27]), 1),
    stone: put('natural sage grey stone', tint(mix(PALETTE.warmGrey, PALETTE.sage, .16), [.65, .70, .64]), 3),
    stoneLight: put('sunlit mineral seams', tint(PALETTE.sand, .69), 3),
    moss: put('lichen and moss', tint(PALETTE.sage, [.49, .63, .25]), 0),
  } };
}

function foliageDetail(m, centres, rng, count = 16, slender = false) {
  for (let i = 0; i < count; i++) {
    const c = centres[i % centres.length];
    const a = rng() * TAU, t = .35 + rng() * .85;
    const p = [c[0] + Math.cos(a) * c[3] * Math.sin(t) * .965, c[1] + c[4] * Math.cos(t) * .965, c[2] + Math.sin(a) * c[5] * Math.sin(t) * .965];
    const tip = add(p, [Math.cos(a) * .075, .03 + rng() * .03, Math.sin(a) * .075]);
    leaf(i % 4 ? m.green : m.fresh, p, tip, slender ? .012 : .026, { arch: .012 });
    if (!slender) leaf(m.fresh, mix(p, tip, .3), add(p, [Math.cos(a + .8) * .08, .055, Math.sin(a + .8) * .08]), .022, { arch: .01 });
  }
}

function broadleaf(m, form, rng) {
  const lean = form === 3 ? .075 : form === 2 ? -.025 : .015;
  tube(m.bark, [[0, 0, 0], [-.012, .16, .006], [lean * .4, .40, 0], [lean, .68, .025]], [.055, .042, .034, .017], { seg: 9 });
  if (form === 3) {
    tube(m.bark, [[.01, .28, 0], [-.10, .46, -.015], [-.21, .68, -.025]], [.040, .031, .017], { seg: 8 });
    tube(m.bark, [[.01, .29, 0], [.12, .52, .01], [.21, .77, .025]], [.039, .029, .015], { seg: 8 });
  }
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .3; branch(m.bark, [0, .11, 0], [Math.cos(a) * .12, .012, Math.sin(a) * .10], .035, .014); }
  const centres = form === 1 ? [
    [0, .84, 0, .29, .21, .28], [-.23, .70, .015, .25, .23, .27], [.23, .73, .035, .25, .21, .26],
    [-.08, .70, .24, .27, .22, .25], [.10, .77, -.23, .26, .21, .24], [.05, .91, -.02, .23, .17, .22],
  ] : form === 2 ? [
    [-.28, .72, -.05, .27, .19, .27], [.26, .73, -.04, .29, .20, .29], [0, .86, 0, .33, .20, .31],
    [-.12, .70, .23, .30, .20, .26], [.22, .75, .20, .26, .19, .24], [-.12, .78, -.25, .29, .20, .25], [.16, .90, -.13, .25, .16, .22],
  ] : [
    [-.25, .68, .07, .27, .23, .26], [.24, .83, .06, .30, .24, .28], [-.15, .81, -.20, .26, .22, .26],
    [.07, .73, .26, .29, .21, .25], [.22, .94, -.15, .25, .18, .24], [-.25, .93, -.05, .22, .17, .22],
  ];
  for (let i = 0; i < centres.length; i++) {
    const c = centres[i], fork = [lean * .45, .36 + (i % 3) * .055, .0];
    branch(m.bark, fork, [c[0], c[1] - .05, c[2]], .027, .009, 7);
    blob(i % 4 === 1 ? m.fresh : i % 4 === 3 ? m.deep : m.green, c.slice(0, 3), c.slice(3), { phase: rng() * TAU, seg: 12, rings: 7 });
  }
  foliageDetail(m, centres, rng, 24);
}

function coniferTier(mat, x, bottom, z, radius, height, phase) {
  const profile = [[.025, 1], [.25, .87], [.56, .52], [.85, .24], [1, .11], [1.01, .055], [.90, 0], [.01, -.015]];
  const P = [], N = [], U = [], I = [], seg = 12;
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * TAU, [r, y] = profile[j], scallop = 1 + .055 * Math.cos(a * 6 + phase) * (1 - y);
    P.push(x + Math.cos(a) * r * radius * scallop, bottom + y * height, z + Math.sin(a) * r * radius * scallop);
    const n = norm([Math.cos(a), j >= 6 ? -.65 : .48, Math.sin(a)]); N.push(...n);
    U.push(i / seg * .48, j / (profile.length - 1));
    if (j < profile.length - 1 && i < seg) { const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  }
  mesh(mat, P, I, U, N);
}

function conifer(m, form, rng) {
  const n = form === 2 ? 5 : form === 3 ? 4 : 3;
  const lean = form === 3 ? .12 : -.015;
  tube(m.bark, [[0, 0, 0], [lean * .3, .45, 0], [lean, .98, .025]], [.045, .03, .008], { seg: 8 });
  if (form === 3) {
    tube(m.bark, [[-.015, .38, -.035], [-.09, .70, -.045], [-.15, 1.01, -.04]], [.029, .023, .014], { seg: 7, cutMat: m.cut });
  }
  for (let j = 0; j < n; j++) {
    const f = j / (n - 1), r = .46 - f * .27, b = .13 + f * .59, h = form === 2 ? .30 : .35;
    const x = form === 3 ? [-.07, .065, -.005, .16][j] : lean * f;
    coniferTier(j % 2 ? m.fresh : m.green, x, b, 0, r, h, rng() * TAU);
    for (let k = 0; k < 5; k++) {
      const a = k * TAU / 5 + j * .85;
      const p = [x + Math.cos(a) * r * .64, b + h * .32, Math.sin(a) * r * .64];
      leaf(k % 3 ? m.green : m.fresh, p, add(p, [Math.cos(a) * r * .30, -.01, Math.sin(a) * r * .30]), .018, { arch: .014, narrow: true });
    }
  }
}

function deadwood(m, form, rng) {
  if (form === 3) {
    tube(m.bark, [[0, 0, 0], [-.015, .27, .015], [.025, .61, .005], [.025, .94, .01]], [.105, .089, .071, .054], { seg: 9, cutMat: m.cut });
    tube(m.bark, [[.005, .43, .0], [-.16, .65, .02], [-.36, .89, .015]], [.069, .052, .038], { seg: 8, cutMat: m.cut });
    tube(m.bark, [[.02, .49, .005], [.15, .75, -.025], [.29, 1.01, -.04]], [.066, .048, .033], { seg: 8, cutMat: m.cut });
    tube(m.bark, [[.01, .40, -.015], [.12, .56, -.15], [.21, .71, -.26]], [.048, .035, .024], { seg: 7, cutMat: m.cut });
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + .2;
      branch(m.bark, [0, .09, 0], [Math.cos(a) * .17, .009, Math.sin(a) * .17], .048, .017);
    }
    return;
  } else if (form === 2) {
    tube(m.bark, [[-.5, .25, 0], [-.18, .24, -.015], [.17, .26, 0], [.5, .27, .012]], [.21, .225, .215, .20], { seg: 12, cutMat: m.cut });
    tube(m.bark, [[-.13, .36, -.02], [-.10, .58, .015], [-.14, .71, .0]], [.07, .055, .045], { seg: 7, cutMat: m.cut });
    tube(m.bark, [[.24, .30, -.10], [.32, .40, -.28]], [.065, .032], { seg: 7, cutMat: m.cut });
    for (let i = 0; i < 5; i++) blob(m.moss, [-.32 + i * .13, .465, .01 + rng() * .045], [.065, .013, .06], { seg: 7, rings: 4, phase: rng() });
  } else {
    const height = .70;
    tube(m.bark, [[0, .02, 0], [-.025, .13, 0], [.0, height * .62, .015], [.035, height, .01]], [.32, .30, .25, .235], { seg: 12, cutMat: m.cut });
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + .15;
      tube(m.bark, [[Math.cos(a) * .18, .19, Math.sin(a) * .18], [Math.cos(a) * .32, .06, Math.sin(a) * .32], [Math.cos(a) * (.46 + rng() * .04), .025, Math.sin(a) * .44]], [.115, .075, .025], { seg: 6, cutMat: m.cut });
    }
    tube(m.bark, [[-.18, .30, .03], [-.36, .42, .04], [-.45, .46, .03]], [.085, .06, .045], { seg: 7, cutMat: m.cut });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.8;
      blob(m.moss, [Math.cos(a) * .28, .09, Math.sin(a) * .28], [.065, .022, .06], { seg: 7, rings: 4 });
    }
  }
}

function blossom(m, c, radius, petalMat, rng, petals = 5) {
  const phase = rng() * TAU;
  for (let i = 0; i < petals; i++) {
    const a = phase + i * TAU / petals;
    blob(i % 3 === 0 && petalMat === m.pink ? m.pinkLight : petalMat,
      add(c, [Math.cos(a) * radius * .57, .003, Math.sin(a) * radius * .57]),
      [radius * .54, radius * .20, radius * .36],
      { seg: 7, rings: 4, wobble: .02, frame: [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]], atlas: 'petal' });
  }
  blob(m.pollen, add(c, [0, radius * .12, 0]), [radius * .27, radius * .19, radius * .27], { seg: 8, rings: 4, atlas: 'petal' });
}

function flowers(m, form, rng) {
  if (form === 3) {
    const points = [[-.49, .025, -.12], [-.32, .045, .07], [-.10, .035, -.02], [.14, .043, .12], [.32, .035, -.06], [.48, .04, .10]];
    tube(m.green, points, points.map(() => .012), { seg: 6 });
    for (let j = 0; j < points.length; j++) {
      const c = points[j];
      for (const side of [-1, 1]) {
        const b = add(c, [.015 + rng() * .10, .015, side * (.13 + rng() * .07)]);
        branch(m.green, c, mix(c, b, .3), .009, .004, 5);
        leaf(j % 3 ? m.green : m.fresh, mix(c, b, .2), b, .052, { arch: .017 });
        if (j % 2) leaf(m.deep, c, add(c, [-.10, .01, side * .08]), .04, { arch: .013 });
      }
    }
    return;
  }
  const positions = [[-.29, .90, -.14], [.0, .73, -.22], [.28, .82, -.08], [-.20, .66, .19], [.13, .98, .19], [.35, .62, .22]];
  const count = form === 2 ? 5 : 6;
  for (let i = 0; i < count; i++) {
    const [x, h, z] = positions[i], tilt = (rng() - .5) * .055;
    const base = [x - tilt, .005, z - .018], head = [x, h - (form === 2 ? .16 : .025), z];
    tube(m.green, [base, mix(base, head, .55), head], [.012, .010, .008], { seg: 6 });
    for (let j = 0; j < 2; j++) {
      const p = mix(base, head, .24 + j * .25), a = i * 1.7 + j * 2.6;
      leaf(j ? m.fresh : m.green, p, add(p, [Math.cos(a) * (form === 2 ? .16 : .11), form === 2 ? .32 : .15, Math.sin(a) * .13]), form === 2 ? .044 : .026, { arch: .02, narrow: form === 2 });
    }
    // A small green calyx joins every flower head to its stem.
    for (let s = 0; s < 3; s++) {
      const a = s * TAU / 3 + i;
      leaf(m.green, add(head, [0, -.018, 0]), add(head, [Math.cos(a) * .060, .028, Math.sin(a) * .060]), .018, { arch: .008 });
    }
    if (form === 1) blossom(m, head, .095 + rng() * .012, m.gold, rng, 5);
    else {
      blob(m.pink, add(head, [0, .045, 0]), [.064, .075, .064], { seg: 8, rings: 5, atlas: 'petal' });
      for (let p = 0; p < 6; p++) {
        const a = p * TAU / 6 + i * .8, f = frameAlong([Math.cos(a) * .20, 1, Math.sin(a) * .20]);
        blob(p % 3 === 0 ? m.pinkLight : m.pink, add(head, [Math.cos(a) * .046, .073 + (p % 2) * .008, Math.sin(a) * .046]), [.041, .088, .034], { seg: 7, rings: 5, wobble: .02, frame: f, atlas: 'petal' });
      }
    }
  }
  if (form === 1) for (let i = 0; i < 2; i++) {
    const start = [i ? .28 : -.29, .43, i ? -.08 : -.14];
    const end = add(start, [i ? .07 : -.07, .15, -.015]);
    branch(m.green, start, end, .006, .004, 5);
    blob(m.gold, end, [.033, .047, .031], { seg: 7, rings: 4, atlas: 'petal' });
  }
}

function reeds(m, form, rng) {
  if (form === 1) {
    for (let i = 0; i < 27; i++) {
      const a = i * 2.39996 + rng() * .35, clump = i % 3;
      const base = [Math.cos(clump * 2.3) * .10, 0, Math.sin(clump * 2.3) * .09];
      const h = .53 + rng() * .46, reach = .14 + rng() * .28;
      leaf(i % 5 === 0 ? m.fresh : i % 5 === 1 ? m.deep : m.green, base, [base[0] + Math.cos(a) * reach, h, base[2] + Math.sin(a) * reach], .020 + rng() * .013,
        { arch: .045, up: [Math.cos(a), .1, Math.sin(a)], narrow: true, thickness: .10 });
    }
    return;
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39996, r = .13 + (i % 3) * .09;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = .79 + rng() * .21, lean = [(rng() - .5) * .06, 0, (rng() - .5) * .05];
    const b = [x, 0, z], top = add([x, h - .16, z], lean);
    tube(m.green, [b, mix(b, top, .45), top], [.018, .014, .010], { seg: 5 });
    for (const t of [.34, .62]) {
      const c = mix(b, top, t), r = .018 - t * .006;
      tube(m.fresh, [add(c, [0, -.003, 0]), add(c, [0, .003, 0])], [r, r], { seg: 5 });
    }
    if (form === 2) {
      const end = add(top, [.065, .17, .008]);
      branch(m.straw, top, end, .008, .003, 5);
      blob(m.straw, mix(top, end, .53), [.025, .075, .022], { seg: 7, rings: 4, frame: frameAlong(sub(end, top)), atlas: 'petal' });
      for (let j = 0; j < 6; j++) {
        const p = mix(top, end, j / 6);
        for (const s of [-1, 1]) leaf(j % 3 ? m.straw : m.gold, p, add(p, [s * .043, .055, s * .023]), .019, { arch: .005, narrow: true });
      }
    } else {
      blob(m.seed, add(top, [0, .055, 0]), [.039, .103, .039], { seg: 8, rings: 6, wobble: .01, atlas: 'petal' });
      branch(m.seed, add(top, [0, .135, 0]), add(top, [0, .18, 0]), .0035, .0018, 5);
    }
    for (let j = 0; j < (form === 3 ? 3 : 2); j++) {
      const p = form === 3 ? [x * .9, .015, z * .9] : mix(b, top, .27 + j * .20);
      const aa = a + j * 1.9;
      leaf(j % 2 ? m.fresh : m.green, p, add(p, [Math.cos(aa) * .20, form === 3 ? .49 + rng() * .28 : .24, Math.sin(aa) * .18]), form === 3 ? .025 : .022,
        { arch: .025, up: [Math.cos(aa), 0, Math.sin(aa)], narrow: true });
    }
  }
}

function bamboo(m, rng) {
  for (let i = 0; i < 4; i++) {
    const x = [-.19, .04, .21, -.03][i], z = [-.07, .10, -.10, -.15][i], h = [1, .91, .82, .73][i];
    const lean = (i - 1.5) * .012, base = [x, 0, z], top = [x + lean, h, z + .012];
    tube(i % 2 ? m.green : m.fresh, [base, mix(base, top, .5), top], [.032, .028, .023], { seg: 7 });
    // Upright young leaves finish each cane rather than leaving a bare cut tip.
    for (let j = 0; j < 3; j++) {
      const a = i * 1.8 + j * 2.2;
      const start = mix(base, top, .87 + j * .025);
      leaf(j % 2 ? m.green : m.fresh, start, add(start, [Math.cos(a) * .16, .07 + j * .014, Math.sin(a) * .12]), .026, { arch: .012, narrow: true });
    }
    for (let j = 1; j <= 7; j++) {
      const t = j / 8, c = mix(base, top, t);
      tube(m.fresh, [add(c, [0, -.004, 0]), add(c, [0, .004, 0])], [.033 - t * .009, .033 - t * .009], { seg: 7 });
      if (j < 3 || (j + i) % 2) continue;
      const s = (j + i) % 3 ? -1 : 1;
      const end = add(c, [s * (.15 + rng() * .10), .04 + rng() * .03, .018]);
      branch(m.green, c, end, .006, .002, 5);
      for (let k = 0; k < 5; k++) {
        const p = mix(c, end, .25 + k * .15), side = k % 2 ? 1 : -1;
        leaf(k % 3 ? m.green : m.fresh, p, add(p, [s * .14, side * .06 + .045, side * .13]), .029, { arch: .012, narrow: true });
      }
    }
  }
}

function palm(m, rng) {
  const trunk = [[-.07, 0, .01], [-.06, .20, .015], [-.02, .46, 0], [.025, .69, -.012], [.015, .83, -.005]];
  tube(m.bark, trunk, [.047, .045, .038, .031, .029], { seg: 9 });
  for (let i = 0; i < 11; i++) {
    const t = .08 + i * .065, c = t < .46 ? mix(trunk[0], trunk[2], t / .46) : mix(trunk[2], trunk[4], (t - .46) / .37);
    tube(m.seed, [add(c, [0, -.004, 0]), add(c, [0, .004, 0])], [.046 - t * .019, .046 - t * .019], { seg: 8 });
  }
  const crown = trunk.at(-1);
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + .4;
    leaf(i % 2 ? m.fresh : m.green, crown, add(crown, [Math.cos(a) * .12, .14, Math.sin(a) * .12]), .029, { arch: .02, narrow: true });
  }
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + .15, length = .42 + rng() * .09;
    const at = t => add(crown, [Math.cos(a) * length * t, .13 * Math.sin(t * Math.PI) - .09 * t * t, Math.sin(a) * length * t]);
    const centres = Array.from({ length: 7 }, (_, j) => at(j / 6));
    tube(m.green, centres, centres.map((_, j) => .010 - j * .0012), { seg: 5 });
    leaf(m.green, crown, at(1), .045, { arch: .09, narrow: true });
    for (let j = 1; j <= 6; j++) {
      const t = j / 7, p = at(t), span = .17 * Math.sin(t * Math.PI) + .025;
      for (const s of [-1, 1]) {
        const end = add(p, [Math.cos(a) * .06 - Math.sin(a) * span * s, -.025 - .035 * t, Math.sin(a) * .06 + Math.cos(a) * span * s]);
        leaf((j + i) % 4 ? m.green : m.fresh, p, end, .022 + Math.sin(t * Math.PI) * .011, { arch: .012, narrow: true });
      }
    }
  }
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; blob(m.seed, add(crown, [Math.cos(a) * .045, -.055, Math.sin(a) * .045]), [.028, .040, .028], { seg: 7, rings: 4, atlas: 'bark' }); }
}

function willow(m, rng) {
  tube(m.bark, [[0, 0, 0], [-.02, .20, 0], [.01, .48, .015], [.04, .77, 0]], [.047, .037, .028, .014], { seg: 8 });
  const centres = [[0, .88, -.04, .30, .19, .30], [-.27, .76, 0, .28, .19, .29], [.27, .77, .015, .28, .20, .28], [0, .73, .24, .30, .20, .26], [.02, .76, -.26, .31, .20, .24]];
  for (let i = 0; i < centres.length; i++) {
    const c = centres[i]; branch(m.bark, [.015, .43, 0], c.slice(0, 3), .025, .010);
    blob(i % 3 ? m.green : m.olive, c.slice(0, 3), c.slice(3), { seg: 11, rings: 6, phase: rng() * TAU });
  }
  for (let i = 0; i < 14; i++) {
    const a = i * TAU / 14 + .2, r = .33 + rng() * .07;
    const top = [Math.cos(a) * r, .79 + rng() * .05, Math.sin(a) * r];
    const length = .27 + rng() * .20;
    const end = add(top, [Math.cos(a) * .045, -length, Math.sin(a) * .045]);
    const middle = mix(top, end, .5); middle[0] += Math.cos(a) * .018;
    tube(m.green, [top, middle, end], [.005, .003, .0015], { seg: 4, cap: false });
    for (let j = 0; j < 7; j++) {
      const p = mix(top, end, .07 + j * .12), s = j % 2 ? 1 : -1;
      leaf((i + j) % 3 ? m.green : m.olive, p, add(p, [-Math.sin(a) * s * .04, -.085, Math.cos(a) * s * .04]), .012, { arch: .005, narrow: true });
    }
  }
}

function rocks(m, form, rng) {
  const specs = form === 1 ? [[0, .29, 0, .49, .32, .46], [-.37, .085, .24, .13, .085, .12]] : form === 2 ?
    [[0, .17, 0, .49, .18, .46], [-.015, .40, -.015, .45, .16, .40], [.035, .64, -.05, .36, .18, .32]] :
    [[-.19, .42, -.02, .30, .43, .40], [.245, .30, .08, .235, .31, .32]];
  for (let i = 0; i < specs.length; i++) {
    const c = specs[i];
    blob(m.stone, c.slice(0, 3), c.slice(3), { seg: 11, rings: 6, phase: rng() * TAU, wobble: .09, atlas: 'stone' });
    for (let j = 0; j < 5; j++) {
      const a = rng() * TAU, r = .35 + rng() * .42;
      const p = [c[0] + Math.cos(a) * c[3] * r, c[1] + c[4] * Math.sqrt(1 - r * r) * 1.005, c[2] + Math.sin(a) * c[5] * r];
      blob(j % 3 ? m.moss : m.stoneLight, p, [.024 + rng() * .02, .007, .022 + rng() * .02], { seg: 7, rings: 4, wobble: .13, atlas: j % 3 ? 'foliage' : 'stone' });
    }
  }
}

function shrubs(m, form, rng) {
  const centres = form === 2 ? [[-.36, .39, 0, .19, .36, .37], [-.12, .42, -.02, .20, .39, .40], [.12, .41, .015, .20, .38, .39], [.36, .39, 0, .19, .36, .37]] :
    [[-.25, .35, -.055, .28, .31, .36], [.22, .34, .07, .31, .32, .35], [0, .45, -.15, .30, .29, .31], [-.06, .27, .23, .31, .25, .28]];
  for (let i = 0; i < centres.length; i++) {
    const c = centres[i];
    branch(m.bark, [c[0], 0, c[2]], [c[0] + .025, .36, c[2]], .025, .009);
    blob(form === 3 ? (i % 2 ? m.fresh : m.green) : (i % 3 === 1 ? m.deep : m.green), c.slice(0, 3), c.slice(3), { seg: 11, rings: 6, phase: rng() * TAU });
  }
  foliageDetail(m, centres, rng, form === 2 ? 32 : 24);
  if (form === 3) {
    const blooms = [[-.29, .58, .23], [.12, .61, .32], [.32, .57, -.04], [-.23, .64, -.10], [.05, .76, -.16], [-.44, .45, .01], [.37, .42, .23]];
    for (const p of blooms) { branch(m.green, add(p, [0, -.10, 0]), p, .007, .004, 5); blossom(m, p, .087, m.pink, rng, 5); }
  }
}

function fit(row) {
  const parts = allParts();
  const boxes = parts.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((size, k) => size / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  let points = 0;
  for (const p of parts) {
    points += p.positions.length / 3;
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = norm(p.normals.slice(i, i + 3).map((x, k) => x / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
  if (points > 4000) throw Error(`${row.short}: ${points} points exceeds family budget`);
}

export default async function make(row) {
  const group = row.short.replace(/^nature-/, '').replace(/-\d+$/, '');
  const form = Number(row.short.match(/(\d+)$/)?.[1] || 1);
  const rng = random('nat067:' + group + ':' + row.name);
  const { materials, m } = materialsFor(group);
  if (group === 'broadleaf') broadleaf(m, form, rng);
  else if (group === 'conifer') conifer(m, /전나무/.test(row.name) ? 2 : form, rng);
  else if (group === 'deadwood') deadwood(m, form, rng);
  else if (group === 'flowers') flowers(m, /튤립/.test(row.name) ? 2 : /덩굴/.test(row.name) ? 3 : form, rng);
  else if (group === 'reeds') reeds(m, /부들/.test(row.name) ? 3 : form, rng);
  else if (group === 'regionalvegetation') {
    if (/대나무/.test(row.name) || form === 1) bamboo(m, rng);
    else if (/야자수/.test(row.name) || form === 2) palm(m, rng);
    else willow(m, rng);
  } else if (group === 'rocks') rocks(m, form, rng);
  else if (group === 'shrub') shrubs(m, form, rng);
  else throw Error('Unknown nature family member: ' + row.short);
  fit(row);
  return { materials, textures: await textures(), bake: { strength: .30, far: Math.max(.035, Math.min(.32, row.h * .12)), rays: 32 } };
}
