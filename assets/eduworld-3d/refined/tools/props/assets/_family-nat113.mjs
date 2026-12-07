// Five deciduous larches, with a younger and a spreading mature crown for each.
// Closed needle cushions replace alpha cards. All colour comes from style's palette/woods.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const mul = (a, s) => a.map((v) => v * s);
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

const SPECIES = {
  kaempferi: { tint: [0.54, 0.83, 0.34, 1], leaf: [1.16, 0.84, 1.02], tiers: 7, rise: 0.055, droop: 0.012, twist: 0.59, lean: 0.022, cone: 1.05,
    profile: [0.78, 1, 0.91, 0.80, 0.66, 0.50, 0.28], young: [5, 4, 4, 4, 4, 3, 3], mature: [5, 6, 5, 5, 4, 4, 3, 3] },
  olgensis:  { tint: [0.43, 0.76, 0.33, 1], leaf: [0.99, 1.11, 0.95], tiers: 7, rise: 0.10, droop: 0.008, twist: 0.91, lean: -0.027, cone: 0.86,
    profile: [0.69, 0.88, 1, 0.85, 0.73, 0.54, 0.30], young: [3, 4, 5, 4, 4, 4, 3], mature: [4, 5, 6, 5, 5, 4, 3, 3] },
  decidua:  { tint: [0.65, 0.87, 0.29, 1], leaf: [1.08, 0.91, 0.89], tiers: 7, rise: 0.025, droop: 0.10, twist: 0.73, lean: 0.038, cone: 1.12,
    profile: [0.91, 1, 0.95, 0.88, 0.78, 0.64, 0.35], young: [4, 5, 4, 4, 4, 3, 3], mature: [5, 6, 5, 4, 5, 4, 3, 3] },
  sibirica: { tint: [0.51, 0.74, 0.28, 1], leaf: [1.02, 1.04, 1.08], tiers: 7, rise: 0.075, droop: 0.018, twist: 0.47, lean: -0.014, cone: 1.18,
    profile: [0.92, 1, 0.93, 0.84, 0.69, 0.50, 0.29], young: [5, 4, 5, 4, 3, 3, 3], mature: [6, 5, 5, 5, 4, 4, 3, 3] },
  laricina: { tint: [0.45, 0.80, 0.32, 1], leaf: [0.89, 0.94, 0.91], tiers: 8, rise: 0.045, droop: 0.035, twist: 1.13, lean: 0.032, cone: 0.72,
    profile: [0.77, 0.92, 1, 0.90, 0.76, 0.62, 0.44, 0.28], young: [4, 4, 5, 4, 4, 4, 3, 3], mature: [4, 5, 5, 6, 5, 4, 3, 3] },
};

function seeded(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

function mesh(material) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  allParts().push(p);
  return p;
}

// A closed gently curved tapered shoot. Shared ring vertices keep each branch inexpensive.
function shoot(material, centers, radii, sides = 6) {
  const p = mesh(material), { positions: P, normals: N, uvs: U, indices: I } = p;
  for (let j = 0; j < centers.length; j++) {
    const tangent = unit(sub(centers[Math.min(j + 1, centers.length - 1)], centers[Math.max(0, j - 1)]));
    const u = unit(cross(Math.abs(tangent[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0], tangent));
    const v = cross(tangent, u);
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * TAU, n = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      P.push(...add(centers[j], mul(n, radii[j]))); N.push(...n);
      U.push(i / sides, centers[j][1] * 0.72 + j * 0.11);
      if (j && i < sides) {
        const b = j * (sides + 1) + i, a0 = b - sides - 1;
        I.push(a0, b + 1, b, a0, a0 + 1, b + 1);
      }
    }
  }
  for (const end of [0, centers.length - 1]) {
    const base = P.length / 3, n = unit(sub(centers[end], centers[end === 0 ? 1 : end - 1]));
    P.push(...centers[end]); N.push(...n); U.push(0.5, 0.5);
    for (let i = 0; i < sides; i++) {
      const a = end * (sides + 1) + i;
      I.push(...(end === 0 ? [base, a + 1, a] : [base, a, a + 1]));
    }
  }
  p.box = bounds(P);
  return p;
}

// An oval spray of soft needles, with a slightly scalloped outline and smooth normals.
// Up to 45 vertices describe a real closed volume; there are no leaf billboards.
function cushion(material, center, size, turn, seed, tilt = 0, cone = false, simple = false) {
  const p = mesh(material), { positions: P, normals: N, uvs: U, indices: I } = p;
  const sides = cone || simple ? 6 : 8, rings = 4, ca = Math.cos(turn), sa = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt);
  const rotate = ([x, y, z]) => {
    const xx = x * ct - y * st, yy = x * st + y * ct;
    return [xx * ca - z * sa, yy, xx * sa + z * ca];
  };
  for (let j = 0; j <= rings; j++) {
    const phi = j / rings * Math.PI, yy = Math.cos(phi), radial = Math.pow(Math.sin(phi), cone ? 1 : 0.82);
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * TAU;
      const scallop = 1 + 0.095 * Math.cos(a * 3 + seed) * radial;
      const taper = cone ? 0.82 - yy * 0.22 : 1 - Math.max(0, yy) * 0.10;
      const x = radial * Math.cos(a) * scallop * taper, z = radial * Math.sin(a) * scallop * taper;
      P.push(...add(center, rotate([x * size[0], yy * size[1], z * size[2]])));
      N.push(...unit(rotate([x / size[0], yy / size[1], z / size[2]])));
      U.push(i / sides + seed * 0.137, j / rings);
      if (j < rings && i < sides) {
        const b = j * (sides + 1) + i;
        if (j > 0) I.push(b, b + 1, b + sides + 1);
        if (j < rings - 1) I.push(b + 1, b + sides + 2, b + sides + 1);
      }
    }
  }
  p.box = bounds(P);
  return p;
}

// A few rounded, closed needle tips give the silhouette a larch's fine short-shoot habit.
function needleFan(material, center, angle) {
  for (let i = 0; i < 3; i++) {
    const a = angle + i * TAU / 3;
    const end = add(center, [Math.cos(a) * 0.044, 0.067 + i * 0.006, Math.sin(a) * 0.044]);
    shoot(material, [center, mix(center, end, 0.64), end], [0.005, 0.007, 0.0018], 4);
  }
}

let sharedTextures;
function textures() {
  sharedTextures ??= (async () => {
    const bark = await texture(128, (u, v) => {
      const warp = (fbm(u, v, 5, 113) - 0.5) * 0.11;
      const groove = Math.pow(0.5 + 0.5 * Math.sin((u + warp) * TAU * 13), 10);
      const knot = Math.exp(-Math.pow((u - 0.35) * 12, 2) - Math.pow((v - 0.55) * 7, 2));
      return mul(mix(WOODS.walnut.base, WOODS.oak.base, 0.30), 1 - groove * 0.24 - knot * 0.15 + (noise(u, v, 48, 115) - 0.5) * 0.06);
    });
    const needles = await texture(256, (u, v) => {
      const x = ((u * 3 + 0.1) % 1) - 0.5, y = ((v * 2 + 0.25) % 1) - 0.5;
      const r = Math.hypot(x, y * 0.86), a = Math.atan2(y * 0.86, x);
      const fan = Math.pow(0.5 + 0.5 * Math.cos(a * 13 + r * 6), 16);
      const needle = fan * Math.max(0, Math.min(1, (0.48 - r) * 15)) * Math.min(1, r * 18);
      const center = Math.exp(-r * r * 170);
      return mul(PALETTE.sage, 0.91 + needle * 0.23 - center * 0.12 + (fbm(u, v, 8, 117) - 0.5) * 0.08);
    });
    const cones = await texture(128, (u, v) => {
      const row = Math.floor(v * 7), fv = (v * 7) % 1, fu = (u * 8 + (row % 2) * 0.5) % 1;
      const edge = fv < 0.11 + Math.sin(fu * Math.PI) * 0.16;
      return mul(mix(WOODS.walnut.base, PALETTE.clay, 0.48), edge ? 0.71 : 0.95 + Math.sin(fv * Math.PI) * 0.14);
    });
    return [bark, needles, cones];
  })();
  return sharedTextures;
}

function fitToCatalog(row) {
  const parts = allParts(), b = bounds(parts.flatMap((p) => p.positions));
  const scale = [row.w / (b.max[0] - b.min[0]), row.h / (b.max[1] - b.min[1]), row.d / (b.max[2] - b.min[2])];
  const origin = [(b.max[0] + b.min[0]) / 2, b.min[1], (b.max[2] + b.min[2]) / 2];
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
  const species = Object.keys(SPECIES).find((name) => row.short.includes(`larix-${name}-`));
  if (!species) throw new Error(`Unknown larch: ${row.short}`);
  const look = SPECIES[species], mature = /성장|확장/.test(row.name) || /-002-/.test(row.short);
  const random = seeded(`larch:${species}:${mature ? 'spreading' : 'young'}`);
  const BARK = 0, LEAF = 1, TIPS = 2, CONE = 3;
  const H = 3.4, trunkAt = (y) => [look.lean * Math.sin(y * 3.5) + y * look.lean, y * H, Math.sin(y * 5) * 0.022];
  const tiers = Math.min(8, look.tiers + (mature ? 1 : 0)), phase = random() * TAU;
  const trunk = Array.from({ length: 10 }, (_, i) => trunkAt(i / 9));
  // A modest root flare and six roots run into the actual ground plane.
  shoot(BARK, trunk, trunk.map((_, i) => 0.095 * Math.pow(1 - i / 10, 1.1) + 0.008), 8);
  for (let i = 0; i < 6; i++) {
    const a = phase + i * TAU / 6 + random() * 0.22, len = 0.16 + random() * 0.09;
    shoot(BARK, [[Math.cos(a) * len, 0.024, Math.sin(a) * len], [Math.cos(a) * 0.10, 0.082, Math.sin(a) * 0.10], trunkAt(0.065)], [0.023, 0.044, 0.044], 5);
  }

  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), y = 0.17 + f * 0.72;
    const profileAt = f * (look.profile.length - 1), i = Math.floor(profileAt);
    const crown = look.profile[i] * (1 - (profileAt - i)) + look.profile[Math.min(i + 1, look.profile.length - 1)] * (profileAt - i);
    const spread = crown * (mature ? 1.10 : 1);
    const branches = (mature ? look.mature : look.young)[t];
    const at = trunkAt(y);
    const innerSize = [0.19 + crown * 0.045, 0.095 + crown * 0.020, 0.19 + crown * 0.045];
    cushion(t % 3 === 1 ? TIPS : LEAF, add(at, [0, 0.04, 0]), innerSize, t * 0.3, t, 0, false, true);
    for (let j = 0; j < branches; j++) {
      const a = phase + t * look.twist + j * TAU / branches + (random() - 0.5) * 0.33;
      const length = spread * (0.88 + random() * 0.23), c = Math.cos(a), s = Math.sin(a);
      const yJitter = (random() - 0.5) * 0.05;
      const path = (q) => add(at, [c * length * q, look.rise * H * Math.sin(q * Math.PI * 0.7) - look.droop * H * q * q + yJitter * q, s * length * q]);
      const radius = 0.027 * (1 - f * 0.65) * (mature ? 1.08 : 1);
      shoot(BARK, [path(0), path(0.52), path(1.04)], [radius, radius * 0.60, 0.007], 6);
      for (let n = 0; n < 2; n++) {
        const q = n === 0 ? 0.50 : 0.94;
        const side = n === 0 ? -1 : 1, offset = (0.075 + crown * 0.035) * side;
        const center = add(path(q), [-s * offset, 0.055 - look.droop * n * 0.12, c * offset]);
        shoot(BARK, [path(q - 0.15), center], [0.012, 0.006], 5);
        const tuft = (0.68 + crown * 0.32) * (0.93 + random() * 0.14);
        const size = [0.245 * look.leaf[0] * tuft, 0.155 * look.leaf[1] * tuft, 0.195 * look.leaf[2] * tuft];
        const tip = (t + j + n) % 4 === 0;
        cushion(tip ? TIPS : LEAF, center, size, a + side * 0.20, random() * 10, (look.rise - look.droop * 1.4) * (n ? 1.7 : 0.7));
        if (n === 1 && t % 2 === 0 && j === t % branches) {
          needleFan(TIPS, add(center, [0, size[1] * 0.84, 0]), a);
        }
        // Small upright woody cones sit on short lateral shoots, as in the originals.
        if (n === 1 && t > 1 && t < tiers - 1 && (t + j) % 4 === 0) {
          const coneAt = add(center, [-s * 0.10, size[1] * 0.80 + 0.035, c * 0.10]);
          cushion(CONE, coneAt, [0.042 * look.cone, 0.072 * look.cone, 0.042 * look.cone], a, t + j, 0.10, true);
        }
      }
    }
  }
  cushion(TIPS, trunkAt(0.968), [0.18 * look.leaf[0], 0.15 * look.leaf[1], 0.18 * look.leaf[2]], phase, 3, 0.04);
  needleFan(TIPS, add(trunkAt(0.968), [0, 0.15 * look.leaf[1] * 0.86, 0]), phase);
  fitToCatalog(row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds family budget`);
  const tint = look.tint, fresh = tint.map((v, k) => k === 3 ? 1 : Math.min(1, v * [1.23, 1.12, 1.17][k]));
  return {
    materials: [
      { name: 'Larch bark · warm furrows and knots', texture: 0 },
      { name: `${species} · soft green needle rosettes`, texture: 1, color: tint },
      { name: `${species} · fresh short shoots`, texture: 1, color: fresh },
      { name: 'Larch cones · overlapping woody scales', texture: 2 },
    ],
    textures: await textures(),
    bake: { rays: 32, far: 0.34, strength: 0.32 },
  };
}
