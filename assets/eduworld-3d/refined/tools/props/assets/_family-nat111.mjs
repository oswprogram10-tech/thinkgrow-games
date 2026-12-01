// Southern-hemisphere conifers: five distinct habits, each with a wider mature form.
// All foliage is closed opaque geometry; the three small textures are shared by every tree.
import { allParts, texture, noise, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map(v => v * k);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const at = (angle, radius, y) => [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
const bounds = p => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], p[i]); max[k] = Math.max(max[k], p[i]);
  }
  return { min, max };
};
function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s += 0x6d2b79f5;
    let n = Math.imul(s ^ (s >>> 15), 1 | s);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function mesh(material, positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3).map(n => n * 3);
    const p = ids.map(n => positions.slice(n, n + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) normals[id + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, indices, uvs, normals, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Tapered curved wood or a fleshy, leaf-covered shoot. Circular sections keep the edges soft.
function shoot(material, path, radii, sides = 7, flatten = 1) {
  const P = [], I = [], U = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const e1 = unit(cross(tangent, Math.abs(tangent[1]) > .9 ? [0, 0, 1] : [0, 1, 0]));
    const e2 = unit(cross(tangent, e1));
    for (let s = 0; s < sides; s++) {
      const angle = s * TAU / sides;
      P.push(...add(path[j], add(mul(e1, Math.cos(angle) * radii[j]), mul(e2, Math.sin(angle) * radii[j] * flatten))));
      U.push(s / sides, j / (path.length - 1) * 2);
      if (j < path.length - 1) {
        const a = j * sides + s, b = j * sides + (s + 1) % sides;
        I.push(a, b, b + sides, a, b + sides, a + sides);
      }
    }
  }
  const start = P.length / 3; P.push(...path[0]); U.push(.5, 0);
  const end = P.length / 3; P.push(...path[path.length - 1]); U.push(.5, 1);
  const last = (path.length - 1) * sides;
  for (let s = 0; s < sides; s++) {
    const n = (s + 1) % sides;
    I.push(start, n, s, end, last + s, last + n);
  }
  return mesh(material, P, I, U);
}

// Slightly scalloped low-poly ellipsoid, used as a leaf tuft rather than a faceted sphere.
function cushion(material, center, size, angle = 0, phase = 0, rings = 5, sides = 9) {
  const P = [], I = [], U = [];
  for (let r = 0; r <= rings; r++) {
    const theta = Math.PI * r / rings;
    for (let s = 0; s < sides; s++) {
      const phi = TAU * s / sides;
      const ripple = 1 + .055 * Math.sin(phi * 3 + phase) * Math.sin(theta);
      const x = Math.cos(phi) * Math.sin(theta) * size[0] * ripple;
      const z = Math.sin(phi) * Math.sin(theta) * size[2] * ripple;
      P.push(center[0] + x * Math.cos(angle) - z * Math.sin(angle), center[1] + Math.cos(theta) * size[1], center[2] + x * Math.sin(angle) + z * Math.cos(angle));
      U.push(s / sides, r / rings);
      if (r < rings) {
        const a = r * sides + s, b = r * sides + (s + 1) % sides;
        I.push(a, b, b + sides, a, b + sides, a + sides);
      }
    }
  }
  const part = mesh(material, P, I, U);
  // Pole copies and the seam share the same smooth radial normal.
  for (let r = 0; r <= rings; r++) for (let s = 0; s < sides; s++) {
    const i = (r * sides + s) * 3;
    const p = sub(P.slice(i, i + 3), center);
    const x = p[0] * Math.cos(angle) + p[2] * Math.sin(angle);
    const z = -p[0] * Math.sin(angle) + p[2] * Math.cos(angle);
    const n0 = [x / size[0] ** 2, p[1] / size[1] ** 2, z / size[2] ** 2];
    const n = unit([n0[0] * Math.cos(angle) - n0[2] * Math.sin(angle), n0[1], n0[0] * Math.sin(angle) + n0[2] * Math.cos(angle)]);
    for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
  }
  return part;
}

// A closed, gently cupped leaf: ten points, with real silhouette and a raised midrib.
function leaf(material, base, tip, width, round = false, roll = 0) {
  const dir = sub(tip, base), forward = unit(dir);
  let side = unit(cross(forward, [0, 1, 0]));
  if (Math.hypot(side[0], side[2]) < .01) side = [1, 0, 0];
  const normal = unit(cross(side, forward));
  side = add(mul(side, Math.cos(roll)), mul(normal, Math.sin(roll)));
  const up = unit(cross(side, forward));
  const outline = [[0, 0], [.30, -.80], [round ? .67 : .54, -1], [1, 0], [round ? .67 : .54, 1], [.30, .80]];
  const P = [], U = [];
  for (const [t, w] of outline) { P.push(...add(add(base, mul(dir, t)), mul(side, w * width / 2))); U.push(.5 + w * .48, 1 - t); }
  P.push(...add(add(base, mul(dir, .51)), mul(up, width * .19)));
  U.push(.5, .49);
  P.push(...add(add(base, mul(dir, .51)), mul(up, -width * .105)));
  U.push(.5, .49);
  const I = [];
  for (let i = 0; i < 6; i++) { const n = (i + 1) % 6; I.push(6, n, i, 7, i, n); }
  return mesh(material, P, I, U);
}

// A feather with modeled opaque lobes; no alpha cards or hidden rectangular leaf planes.
function feather(material, base, tip, width, teeth = 5, thickness = .07) {
  const dir = sub(tip, base), side = unit(cross(unit(dir), [0, 1, 0]));
  const up = unit(cross(side, unit(dir))), P = [], U = [], I = [];
  const n = teeth * 2 + 2;
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    const w = width * Math.sin(Math.PI * t) ** .8 * (j % 2 ? 1 : .68);
    const center = add(add(base, mul(dir, t)), mul(up, Math.sin(Math.PI * t) * width * .13));
    for (const [x, y] of [[-w / 2, 0], [0, thickness], [w / 2, 0], [0, -thickness * .6]]) {
      P.push(...add(center, add(mul(side, x), mul(up, y * Math.sin(Math.PI * t)))));
      U.push(.5 + x / Math.max(width, .001), 1 - t);
    }
    if (j < n) for (let s = 0; s < 4; s++) {
      const a = j * 4 + s, b = j * 4 + (s + 1) % 4;
      I.push(a, b, b + 4, a, b + 4, a + 4);
    }
  }
  return mesh(material, P, I, U);
}

// Green is a shaded/saturated PALETTE.sage + teal mixture, never a desaturated white tint.
function green(teal, depth, saturation) {
  const c = mix(PALETTE.sage, PALETTE.teal, teal);
  return c.map((v, i) => (i === 1 ? v : v * (1 - saturation)) * depth);
}
const SPECIES = {
  'araucaria-heterophylla': { green: green(.16, .83, .32), fresh: green(.05, .96, .25), bark: mix(WOODS.oak.base, WOODS.walnut.base, .50), seed: 'Norfolk-island-whorls' },
  'araucaria-araucana': { green: green(.20, .74, .39), fresh: green(.08, .89, .32), bark: mix(WOODS.oak.base, WOODS.walnut.base, .67), seed: 'Andean-monkey-puzzle' },
  'araucaria-bidwillii': { green: green(.02, .80, .29), fresh: green(.00, .94, .23), bark: mix(WOODS.oak.base, WOODS.walnut.base, .58), seed: 'Queensland-bunya' },
  'wollemia-nobilis': { green: green(.04, .88, .33), fresh: green(.00, 1.00, .22), bark: mix(WOODS.oak.base, WOODS.walnut.base, .78), seed: 'Wollemi-flat-sprays' },
  'agathis-australis': { green: green(.00, .86, .24), fresh: green(.00, .98, .19), bark: mix(WOODS.oak.base, PALETTE.sand, .24), seed: 'New-Zealand-kauri' },
};

async function sharedTextures() {
  const foliage = await texture(128, (u, v) => {
    const midrib = Math.exp(-(((u - .5) / .016) ** 2)) * .055;
    const vein = Math.exp(-((Math.sin((v + Math.abs(u - .5) * .65) * Math.PI * 13) / .13) ** 2)) * .025;
    const k = .94 + (fbm(u, v, 6, 111) - .5) * .065 + midrib + vein;
    return mul(PALETTE.sage, k);
  });
  const bark = await texture(128, (u, v) => {
    const warp = fbm(u, v, 5, 444) * .10;
    const furrow = Math.max(0, Math.cos((u + warp) * TAU * 13)) ** 8;
    const pores = noise(u, v, 48, 532) > .76 ? .04 : 0;
    return mul(WOODS.oak.base, .94 - furrow * .12 - pores + (fbm(u, v, 8, 490) - .5) * .08);
  });
  const scales = await texture(128, (u, v) => {
    const row = Math.floor(v * 9), x = ((u * 9 + row * .5) % 1) - .5, y = (v * 9) % 1;
    const seam = Math.abs(y - .27 - x * x * 1.8) < .10 ? .19 : 0;
    return mul(mix(WOODS.oak.base, PALETTE.brass, .3), .97 - seam + (noise(u, v, 40, 99) - .5) * .06);
  });
  return [foliage, bark, scales];
}

function trunk(H, R, rand, kauri = false, wollemia = false) {
  const radius = kauri ? R * .105 : R * .065;
  const top = kauri ? H * .81 : H * .985;
  const bend = kauri ? R * .055 : R * .018;
  const levels = [0, .035, .13, .35, .58, .80, 1];
  shoot(0, levels.map(t => [Math.sin(t * 3.7) * bend, top * t, Math.sin(t * 4.8) * bend * .7]), levels.map(t => radius * (t === 0 ? 1.7 : 1.02 - t * .86)), 9);
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7 + rand() * .20;
    shoot(0, [[0, H * .047, 0], at(a, radius * 1.4, H * .018), at(a, radius * (2.6 + rand() * .65), radius * .08)], [radius * .6, radius * .43, radius * .08], 5);
  }
  // Modest branch scars are visible on the clear trunk, without decorative rings.
  for (let i = 0; i < (kauri ? 6 : 3); i++) {
    const a = .45 + i * 2.4, y = H * (.12 + i * (kauri ? .065 : .11));
    cushion(4, at(a, radius * (1 - y / H * .85), y), [radius * .23, radius * .37, radius * .14], -a, i, 3, 6);
  }
  if (wollemia) for (let i = 0; i < 13; i++) {
    const a = i * 2.4, y = H * (.06 + i * .050);
    cushion(0, at(a, radius * (1 - y / H * .83), y), [radius * .25, radius * .34, radius * .22], a, i, 3, 5);
  }
  return radius;
}

function conifer(species, H, R, grown, rand) {
  const monkey = species === 'araucaria-araucana', bunya = species === 'araucaria-bidwillii', wollemi = species === 'wollemia-nobilis';
  const radius = trunk(H, R, rand, false, wollemi);
  const tiers = monkey ? 5 + grown : 6 + grown;
  const count = monkey ? 5 : wollemi ? (grown ? 5 : 4) : (grown ? 6 : 5);
  const phase = rand() * TAU;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1), y = H * (.19 + t * .68);
    const taper = bunya ? .98 - Math.pow(t, 1.5) * .63 : wollemi ? .98 - t * .80 : .98 - t * .75;
    const reach = R * taper * (1 + (rand() - .5) * .10);
    for (let b = 0; b < count; b++) {
      const angle = phase + b * TAU / count + tier * (monkey ? .35 : .56) + (rand() - .5) * .18;
      const length = reach * (wollemi ? .78 + rand() * .35 : .90 + rand() * .16);
      const yy = y + (rand() - .5) * H * .022;
      const point = f => at(angle + Math.sin(f * Math.PI) * .035, length * f, yy + H * (monkey ? .095 * f * f : -.028 * Math.sin(f * Math.PI) + .020 * f));
      const path = [at(angle, radius * .25, yy), point(.32), point(.7), point(1)];
      shoot(0, path, [radius * .36, radius * .24, radius * .15, radius * .055], 5);
      if (monkey) {
        // Thick upward-curving branches, armored by overlapping triangular scale leaves.
        const greenPath = [.18, .39, .61, .81, 1, 1.04].map(f => point(f));
        shoot(1 + (b + tier) % 2, greenPath, [R * .060, R * .068, R * .063, R * .051, R * .032, R * .009], 7);
        for (let n = 0; n < 5; n++) for (const side of [-1, 1]) {
          const f = .25 + n * .145, p = point(f), a = angle + side * .96;
          const len = R * (.21 - n * .012) * (1 - t * .35);
          leaf(n > 2 ? 2 : 1, p, add(p, at(a, len, H * .018)), len * .54, false, side * .25);
        }
        for (const f of [.45, .73]) {
          const p = add(point(f), [0, R * .048, 0]);
          leaf(2, p, add(p, at(angle, R * .19 * (1 - t * .3), H * .032)), R * .095, false, 0);
        }
        const tip = point(1.02);
        shoot(2, [point(.85), tip, add(tip, [Math.cos(angle) * R * .035, H * .057, Math.sin(angle) * R * .035])], [R * .048, R * .04, R * .005], 6);
      } else if (bunya) {
        // Dense, ovoid lance-leaf tufts; the layers remain visibly conical.
        const tuft = point(.72), l = length * .50, thick = H * (.062 - t * .018);
        cushion((tier + b) % 4 === 0 ? 2 : 1, tuft, [l, thick, R * (.20 - t * .09)], angle, rand() * TAU, 4, 7);
        const outer = point(.95);
        cushion(2, outer, [l * .53, thick * .76, R * (.14 - t * .055)], angle + .16, rand() * TAU, 3, 6);
        for (let n = 0; n < 3; n++) for (const side of [-1, 1]) {
          const p = point(.47 + n * .19), a = angle + side * .77;
          const len = R * .23 * (1 - t * .36);
          leaf(n === 2 ? 2 : 1, add(p, [0, thick * .57, 0]), add(p, at(a, len, thick * .66)), len * .44, false, side * .25);
        }
      } else if (wollemi) {
        // Two-ranked flattened needles on wide, visibly comb-shaped branch sprays.
        const width = R * (.48 - t * .20);
        cushion((b + tier) % 3 === 0 ? 2 : 1, point(.66), [length * .47, H * (.032 - t * .008), width * .40], angle, rand() * TAU, 4, 7);
        for (let n = 0; n < 4; n++) for (const side of [-1, 1]) {
          const f = .28 + n * .17, p = add(point(f), [0, H * .026, 0]);
          const len = R * (.29 - n * .020) * (1 - t * .45);
          leaf(n === 3 ? 2 : 1, p, add(p, at(angle + side * 1.08, len, H * .006)), len * .24, true, side * .18);
        }
      } else {
        // Norfolk pine: airy, horizontal fernlike branchlets, not generic foliage balls.
        feather((tier + b) % 4 === 0 ? 2 : 1, point(.13), point(1.04), R * (.22 - t * .10), 3, H * .009);
        for (let n = 0; n < 3; n++) for (const side of [-1, 1]) {
          const p = point(.33 + n * .22), a = angle + side * .98;
          const len = R * (.31 - n * .035) * (1 - t * .55);
          if (n === 0) feather(1, p, add(p, at(a, len, H * .022)), len * .40, 1, H * .004);
          else leaf(n === 2 ? 2 : 1, p, add(p, at(a, len, H * .022)), len * .23, false, side * .18);
        }
      }
      // Sparse, textured seed cones nestled at a branch junction.
      if (b === (tier + 2) % count && tier % 3 === 1) {
        const p = point(monkey ? .85 : .49), cone = R * (bunya ? .13 : .075);
        cushion(3, add(p, [0, H * .026, 0]), [cone * .8, cone * (wollemi ? 1.7 : 1.15), cone * .8], angle, .5, 4, 7);
      }
    }
  }
  // An upright apical shoot unifies the taper and reaches the exact top after fitting.
  const apex = monkey ? .10 : bunya ? .085 : .052;
  shoot(1, [[0, H * .865, 0], [R * .015, H * .948, 0], [0, H, 0]], [R * apex, R * apex * .66, R * .005], 7);
  for (let i = 0; i < 7; i++) {
    const angle = phase + i * TAU / 7, p = [0, H * (.91 + (i % 2) * .019), 0];
    leaf(2, p, at(angle, R * .14, H * (.972 + (i % 2) * .01)), R * (monkey ? .10 : .055), false, 0);
  }
}

function kauri(H, R, grown, rand) {
  const radius = trunk(H, R, rand, true);
  const phase = rand() * TAU, count = grown ? 8 : 7;
  for (let i = 0; i < count; i++) {
    const a = phase + i * TAU / count + (rand() - .5) * .12;
    const endpoint = at(a, R * (.63 + rand() * .12), H * (.73 + rand() * .045));
    const elbow = at(a + .1, R * .36, H * .65);
    shoot(0, [[0, H * (.46 + (i % 3) * .04), 0], elbow, endpoint], [radius * .67, radius * .43, radius * .12], 7);
    cushion(i % 3 === 0 ? 2 : 1, endpoint, [R * .37, H * (.105 + rand() * .022), R * .30], a + .2, rand() * TAU, 6, 10);
    const upper = at(a + .20, R * .47, H * (.87 + rand() * .025));
    shoot(0, [elbow, upper], [radius * .26, radius * .08], 6);
    cushion(i % 2 ? 1 : 2, upper, [R * .36, H * .105, R * .29], a, rand() * TAU, 6, 10);
    // Sunlit leaf fans sit on the upper crown, so leathery broad leaves read at game distance.
    for (let fan = 0; fan < 2; fan++) {
      const p = add(upper, at(a + fan * .7, R * .10, H * .087));
      for (const side of [-1, 1]) {
        const len = R * (.19 + fan * .015);
        leaf(2, p, add(p, at(a + side * .66 + fan * .3, len, H * .012)), len * .64, true, side * .15);
      }
    }
    // Paired thick, round-ended kauri leaves break up the rounded crown edges.
    for (let j = 0; j < 3; j++) {
      const p = add(endpoint, at(a + (j - 1) * .5, R * .23, H * .045));
      for (const side of [-1, 1]) {
        const len = R * (.19 + rand() * .045), la = a + side * .72;
        leaf(j === 2 ? 2 : 1, p, add(p, at(la, len, H * .025)), len * .52, true, side * .40);
      }
    }
    if (i % 3 === 1) {
      const p = add(endpoint, [0, -H * .07, 0]);
      cushion(3, p, [R * .055, R * .065, R * .055], a, .4, 4, 7);
    }
  }
  cushion(2, [R * .025, H * .918, -R * .03], [R * .34, H * .112, R * .32], phase, 1.2, 6, 10);
}

function fit(row) {
  const parts = allParts(), box = bounds(parts.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, i) => v / (box.max[i] - box.min[i]));
  const center = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) { part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k]; part.normals[i + k] = n[k]; }
    }
    part.box = bounds(part.positions);
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw new Error(`nat111 geometry budget exceeded: ${count} points`);
}

export default async function make(row) {
  const species = Object.keys(SPECIES).find(key => row.short.includes(key));
  if (!species) throw new Error(`Unknown nat111 species: ${row.short}`);
  const look = SPECIES[species];
  const grown = /-002-v1$/.test(row.short) || /성장|확장|넓어진/.test(row.name) ? 1 : 0;
  const rand = random(`${look.seed}/${grown ? 'expanded' : 'basic'}`);
  const H = Number(row.h), R = Math.min(Number(row.w), Number(row.d)) / 2;
  if (species === 'agathis-australis') kauri(H, R, grown, rand);
  else conifer(species, H, R, grown, rand);
  fit(row);
  const foliageTint = c => [...c.map((v, i) => Math.min(1, v / PALETTE.sage[i])), 1];
  return {
    materials: [
      { name: 'matte furrowed bark', texture: 1, color: [...look.bark.map((v, i) => v / WOODS.oak.base[i]), 1] },
      { name: `${species} mature green`, texture: 0, color: foliageTint(look.green) },
      { name: `${species} fresh green`, texture: 0, color: foliageTint(look.fresh) },
      { name: 'overlapping warm seed-cone scales', texture: 2 },
      { name: 'healed bark branch scars', texture: 1, color: [...look.bark.map((v, i) => v * .80 / WOODS.oak.base[i]), 1] },
    ],
    textures: await sharedTextures(),
    bake: { rays: 24, far: Math.min(.45, H * .06), strength: .28 },
  };
}
