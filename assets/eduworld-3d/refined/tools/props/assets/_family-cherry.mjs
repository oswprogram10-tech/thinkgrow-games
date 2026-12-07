// Cherry family: one deterministic, low-cost canopy recipe for five species and three catalog forms.
// The four opaque texture images are identical throughout the family; species colour lives in materials.
import { allParts, roundedBox, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (a) => [...a.map((v) => v / 255), 1];
const hex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const TAU = 2 * Math.PI;
const SPECIES = [
  { name: '개벚나무', pink: mix(P.ivory, P.blush, 0.62), bark: mix(WOODS.walnut.base, P.warmGrey, 0.52) },
  { name: '벚나무', pink: mix(P.white, P.blush, 0.88), bark: mix(WOODS.walnut.base, P.clay, 0.35) },
  { name: '산벚나무', pink: mix(P.blush, P.lilac, 0.04), bark: mix(WOODS.walnut.base, P.charcoal, 0.20) },
  { name: '올벚나무', pink: mix(P.white, P.blush, 0.72), bark: mix(WOODS.walnut.base, P.sand, 0.31) },
  { name: '왕벚나무', pink: mix(P.blush, P.clay, 0.16), bark: mix(WOODS.walnut.base, P.warmGrey, 0.28) },
];

function randomFrom(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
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
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Smooth normals keep these gently lobed clumps rounded without spending points on subdivision.
function clump(material, c, r, phase, seg = 12, rings = 8) {
  const pos = [], normals = [], uv = [], indices = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = TAU * i / seg, b = Math.PI * j / rings;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    const lobe = 1 + 0.045 * Math.sin(a * 3 + phase) * Math.sin(b) ** 2 + 0.022 * Math.sin(a * 5 - phase) * Math.sin(b * 3);
    pos.push(...n.map((v, k) => c[k] + v * r[k] * lobe));
    normals.push(...unit(n.map((v, k) => v / r[k])));
    uv.push(i / seg + phase / TAU, j / rings + phase * 0.17);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    indices.push(a, b, c, b, d, c);
  }
  return mesh(material, pos, normals, uv, indices);
}

// Ring paths give a genuinely tapered trunk, rounded buttress roots, and gently bent branches.
function limb(material, path, seg = 9, repeat = 0.7) {
  const pos = [], normals = [], uv = [], indices = [];
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    const c = path[j].slice(0, 3), prev = path[Math.max(0, j - 1)], next = path[Math.min(path.length - 1, j + 1)];
    if (j) distance += Math.hypot(...sub(c, prev.slice(0, 3)));
    const axis = unit(sub(next.slice(0, 3), prev.slice(0, 3)));
    const x = unit(cross(Math.abs(axis[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], axis)), z = cross(axis, x);
    const slope = (prev[3] - next[3]) / (Math.hypot(...sub(next.slice(0, 3), prev.slice(0, 3))) || 1);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
      pos.push(...add(c, mul(radial, path[j][3])));
      normals.push(...unit(add(radial, mul(axis, slope))));
      uv.push(i / seg * TAU * path[0][3] / repeat, distance / repeat);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // Both ends are opaque, including the unobtrusive ends buried inside blossom clumps.
  for (const end of [0, path.length - 1]) {
    const at = pos.length / 3, c = path[end].slice(0, 3), other = path[end ? end - 1 : 1].slice(0, 3), n = unit(sub(c, other));
    pos.push(...c); normals.push(...n); uv.push(0.5, 0.5);
    for (let i = 0; i < seg; i++) {
      const a = end * (seg + 1) + i;
      indices.push(...(end ? [at, a, a + 1] : [at, a + 1, a]));
    }
  }
  return mesh(material, pos, normals, uv, indices);
}

function frame(n) {
  const normal = unit(n), x = unit(cross(Math.abs(normal[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], normal));
  return [x, cross(normal, x), normal];
}

// A closed eight-point leaf; the central ridge catches light and the atlas supplies the veins.
function leaf(c, length, angle, n) {
  const [a, b, normal] = frame(n), x = add(mul(a, Math.cos(angle)), mul(b, Math.sin(angle))), z = cross(normal, x);
  const outline = [[-0.5, 0], [-0.20, -0.22], [0.22, -0.20], [0.5, 0], [0.22, 0.20], [-0.20, 0.22]];
  const pos = [], normals = [], uv = [], indices = [];
  for (const [u, v] of outline) {
    pos.push(...add(c, add(mul(x, u * length), mul(z, v * length))));
    normals.push(...normal); uv.push(v / 0.44 + 0.5, u + 0.5);
  }
  for (const side of [1, -1]) {
    const at = pos.length / 3;
    pos.push(...add(c, mul(normal, side * length * 0.045))); normals.push(...mul(normal, side)); uv.push(0.5, 0.5);
    for (let i = 0; i < outline.length; i++) indices.push(...(side > 0 ? [at, i, (i + 1) % 6] : [at, (i + 1) % 6, i]));
  }
  return mesh(5, pos, normals, uv, indices);
}

// Petal rosettes sit on the crown rather than on transparent billboards.
function flower(c, radius, n, phase) {
  const [x, z, normal] = frame(n), pos = [...c], normals = [...normal], uv = [0.5, 0.5], indices = [];
  for (let i = 0; i < 20; i++) {
    const a = TAU * i / 20 + phase, r = radius * ([0.55, 0.96, 1, 0.96][i % 4]);
    pos.push(...add(c, add(mul(add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), r), mul(normal, -radius * 0.08))));
    normals.push(...normal); uv.push(0.5 + Math.cos(a) * 0.48, 0.5 + Math.sin(a) * 0.48);
    indices.push(0, i + 1, (i + 1) % 20 + 1);
  }
  mesh(3, pos, normals, uv, indices);
  const cp = add(c, mul(normal, radius * 0.025)), p = [...cp], ns = [...normal], us = [0.5, 0.5], ix = [];
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6;
    p.push(...add(cp, mul(add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), radius * 0.17)));
    ns.push(...normal); us.push(0.5, 0.5); ix.push(0, i + 1, (i + 1) % 6 + 1);
  }
  mesh(4, p, ns, us, ix);
}

function fallenPetal(c, length, angle) {
  const x = [Math.cos(angle), 0, Math.sin(angle)], z = [-Math.sin(angle), 0, Math.cos(angle)];
  const shape = [[-0.52, 0], [-0.22, -0.31], [0.22, -0.27], [0.43, -0.10], [0.28, 0], [0.43, 0.10], [0.22, 0.27], [-0.22, 0.31]];
  const pos = [...add(c, [0, length * 0.07, 0])], normals = [0, 1, 0], uv = [0.5, 0.5], indices = [];
  for (let i = 0; i < shape.length; i++) {
    const [u, v] = shape[i]; pos.push(...add(c, add(mul(x, u * length), mul(z, v * length))));
    normals.push(0, 1, 0); uv.push(u + 0.5, v + 0.5); indices.push(0, (i + 1) % shape.length + 1, i + 1);
  }
  return mesh(3, pos, normals, uv, indices);
}

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const rng = randomFrom('cherry-shared-textures-v1'), f = (v) => v.toFixed(2);
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
  let bloom = `<rect width="256" height="256" fill="${hex(mix(P.white, P.blush, 0.48))}"/>`;
  for (let i = 0; i < 90; i++) bloom += `<ellipse cx="${f(rng() * 256)}" cy="${f(rng() * 256)}" rx="${f(1.4 + rng() * 2.8)}" ry="${f(0.9 + rng() * 2.2)}" fill="${hex(mix(P.white, P.blush, 0.70))}"/>`;
  for (let i = 0; i < 600; i++) {
    const x = rng() * 256, y = rng() * 256, r = 0.55 + rng() * 1.2;
    bloom += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * 1.15)}" ry="${f(r * 0.8)}" transform="rotate(${f(rng() * 180)} ${f(x)} ${f(y)})" fill="${hex(mix(P.white, P.blush, i % 3 ? 0.82 : 0.60))}"/>`;
    if (i % 5 === 0) bloom += `<circle cx="${f(x + 1.2)}" cy="${f(y - 1.1)}" r="0.65" fill="${hex(P.ivory)}"/>`;
  }
  for (let i = 0; i < 75; i++) {
    const x = rng() * 256, y = rng() * 256;
    for (let petal = 0; petal < 5; petal++) {
      const a = petal * TAU / 5;
      bloom += `<ellipse cx="${f(x + Math.cos(a) * 2)}" cy="${f(y + Math.sin(a) * 2)}" rx="2" ry="1.3" transform="rotate(${f(a * 180 / Math.PI)} ${f(x + Math.cos(a) * 2)} ${f(y + Math.sin(a) * 2)})" fill="${hex(mix(P.white, P.blush, 0.38))}"/>`;
    }
    bloom += `<circle cx="${f(x)}" cy="${f(y)}" r="0.6" fill="${hex(mix(P.butter, P.white, 0.50))}"/>`;
  }
  let bark = `<rect width="256" height="256" fill="${hex(P.white)}"/>`;
  for (let i = 0; i < 35; i++) bark += `<path d="M0 ${f(i * 8 + rng() * 3)} Q128 ${f(i * 8 + rng() * 4)} 256 ${f(i * 8 + rng() * 3)}" fill="none" stroke="${hex(mix(WOODS.walnut.base, P.warmGrey, 0.20))}" stroke-width="${f(0.8 + rng() * 1.1)}"/>`;
  for (let i = 0; i < 150; i++) {
    const x = rng() * 256, y = rng() * 256, length = 3 + rng() * 22;
    bark += `<path d="M${f(x)} ${f(y)} q${f(length * 0.5)} -1 ${f(length)} 0" fill="none" stroke="${hex(mix(P.white, P.charcoal, 0.40))}" stroke-width="${f(0.7 + rng() * 1.5)}" stroke-linecap="round"/><path d="M${f(x + 1)} ${f(y + 2)}h${f(length * 0.8)}" stroke="${hex(P.ivory)}" stroke-width="0.9"/>`;
  }
  const veins = `<rect width="128" height="128" fill="${hex(P.sage)}"/><path d="M64 0V128 M64 28L15 9 M64 48L8 26 M64 69L5 44 M64 90L9 67 M64 111L20 92 M64 28L113 9 M64 48L120 26 M64 69L123 44 M64 90L119 67 M64 111L108 92" fill="none" stroke="${hex(mix(P.sage, P.ivory, 0.42))}" stroke-width="2"/>`;
  let tags = `<rect width="512" height="512" fill="${hex(P.cream)}"/>`;
  for (let i = 0; i < SPECIES.length; i++) {
    const y = i * 102.4;
    tags += `<rect x="4" y="${y + 4}" width="504" height="94" rx="14" fill="${hex(P.ivory)}" stroke="${hex(P.sand)}" stroke-width="3"/><circle cx="25" cy="${y + 51}" r="5" fill="${hex(P.brass)}"/><circle cx="487" cy="${y + 51}" r="5" fill="${hex(P.brass)}"/><text x="256" y="${y + 76}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="64" fill="${hex(P.charcoal)}">${SPECIES[i].name}</text>`;
  }
  sharedTextures = [await drawing(svg(256, 256, bloom), 256, 256), await drawing(svg(256, 256, bark), 256, 256), await drawing(svg(128, 128, veins), 128, 128), await drawing(svg(512, 512, tags), 512, 512)];
  return sharedTextures;
}

function fitToCatalog({ w, d, h }) {
  const parts = allParts(), box = bounds(parts.flatMap((p) => p.positions));
  const scale = [w, h, d].map((v, k) => v / (box.max[k] - box.min[k]));
  const centre = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map((k) => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - centre[k]) * scale[k];
        part.normals[i + k] = n[k];
      }
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, speciesName = row.name.split(' · ')[0];
  const species = SPECIES.find((s) => s.name === speciesName);
  if (!species) throw Error(`Unknown cherry species: ${row.name}`);
  const form = /갈라진|비대칭/.test(row.name) ? 3 : /넓어진/.test(row.name) ? 2 : /-003-/.test(row.short) ? 3 : /-002-/.test(row.short) ? 2 : 1;
  const rand = randomFrom(row.short), range = (a, b) => a + rand() * (b - a), point = (x, y, z) => [x * W, y * H, z * D];
  const BARK = 0, BASE = 6, BOARD = 7, LABEL = 8, BARK_DASH = 9;
  const materials = [
    { name: `${speciesName} · cherry bark`, texture: 1, color: tint(species.bark) },
    { name: `${speciesName} · blossoms`, texture: 0, color: tint(species.pink) },
    { name: 'Blossom shaded variation', texture: 0, color: tint(mix(species.pink, P.blush, 0.23)) },
    { name: 'Fresh petals', texture: 0, color: tint(mix(species.pink, P.white, 0.40)) },
    { name: 'Tiny pollen centres', color: tint(P.butter) },
    { name: 'Fresh cherry leaves', texture: 2 },
    { name: 'Soft earthen petal disc', color: tint(mix(P.sand, P.cream, 0.35)) },
    { name: 'Rounded botanical nameplate', color: tint(P.cream) },
    { name: 'Korean species name', texture: 3 },
    { name: 'Cherry lenticel marks', texture: 1, color: tint(mix(species.bark, P.charcoal, 0.20)) },
  ];

  // A low, softly bevelled earth disc, with no grass or rectangular ground mat.
  const ground = Math.min(W, D) * 0.205, discY = H * 0.0035;
  limb(BASE, [[0, 0, 0, ground * 0.94], [0, discY * 0.55, 0, ground], [0, discY, 0, ground * 0.96]], 32, W);
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7 + range(-0.12, 0.12), reach = H * range(0.095, 0.15);
    limb(BARK, [[Math.cos(a) * reach, discY * 0.7, Math.sin(a) * reach, H * 0.003], [Math.cos(a) * reach * 0.58, H * 0.026, Math.sin(a) * reach * 0.58, H * 0.016], [Math.cos(a) * H * 0.018, H * 0.10, Math.sin(a) * H * 0.018, H * 0.025]], 7);
  }
  const forkY = form === 3 ? 0.33 : form === 2 ? 0.34 : 0.40;
  const trunkNodes = [[0.002, 0.09, -0.002, 0.034], [-0.008, 0.23, 0.004, 0.028], [0.012, forkY, 0, 0.023]];
  limb(BARK, [[0, discY, 0, H * 0.052], ...trunkNodes.map(([x, y, z, r]) => [...point(x, y, z), H * r])], 12);

  // Short, flattened lenticels sit on the front bark, like the horizontal pores of a cherry trunk.
  for (let y = 0.105; y < forkY - 0.035; y += 0.026) {
    const target = y + range(-0.006, 0.006), hi = trunkNodes.findIndex((n) => n[1] >= target), lo = Math.max(0, hi - 1);
    const a = trunkNodes[lo], b = trunkNodes[Math.max(0, hi)], t = Math.max(0, Math.min(1, (target - a[1]) / (b[1] - a[1] || 1)));
    const cx = (a[0] * (1 - t) + b[0] * t) * W, cy = target * H;
    const cz = (a[2] * (1 - t) + b[2] * t) * D, radius = H * (a[3] * (1 - t) + b[3] * t);
    const width = H * range(0.014, 0.025), tall = H * range(0.0022, 0.0036), half = width / 2;
    const surfaceZ = cz + Math.sqrt(Math.max(0, radius * radius - half * half)) + H * 0.0005;
    const pos = [cx - half, cy - tall / 2, surfaceZ, cx + half, cy - tall / 2, surfaceZ, cx + half, cy + tall / 2, surfaceZ, cx - half, cy + tall / 2, surfaceZ];
    mesh(BARK_DASH, pos, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  }

  const leaders = form === 3
    ? [[-0.19, 0.72, 0.075], [0.22, 0.65, 0.085]]
    : form === 2 ? [[-0.15, 0.64, -0.03], [0.15, 0.65, 0.035], [0.01, 0.78, -0.07]] : [[-0.07, 0.76, -0.04], [0.11, 0.69, 0.06]];
  for (let i = 0; i < leaders.length; i++) {
    const tip = leaders[i];
    const fork = form === 3;
    limb(BARK, [[...point(0.012, forkY - 0.015, fork ? 0.035 : 0), H * (fork ? 0.026 : i ? 0.019 : 0.022)], [...point(tip[0] * 0.50, (forkY + tip[1]) * 0.50, fork ? 0.08 : tip[2] * 0.6), H * (fork ? 0.020 : 0.014)], [...point(...tip), H * (fork ? 0.010 : 0.007)]], 9);
  }

  const crowns = [];
  const crown = (x, y, z, rx, ry, rz, small = false) => {
    const c = point(x + range(-0.009, 0.009), y + range(-0.008, 0.008), z + range(-0.009, 0.009));
    const r = [rx * W, ry * H, rz * D], phase = range(0, TAU), material = rand() < 0.28 ? 2 : rand() < 0.15 ? 3 : 1;
    clump(material, c, r, phase, small ? 10 : 12, small ? 6 : 8);
    crowns.push({ c, r, phase, small });
  };
  if (form === 1 || form === 2) {
    const wide = form === 2, count = wide ? 10 : 8;
    crown(-0.02, wide ? 0.86 : 0.86, -0.025, 0.16, wide ? 0.13 : 0.16, 0.16);
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count + 0.16;
      crown(Math.cos(a) * (wide ? 0.32 : 0.29), (wide ? 0.73 : 0.735) + Math.cos(a * 2) * 0.035, Math.sin(a) * (wide ? 0.32 : 0.29), range(0.115, 0.145), wide ? range(0.115, 0.14) : range(0.137, 0.165), range(0.115, 0.145));
    }
    for (let i = 0; i < (wide ? 5 : 3); i++) {
      const a = TAU * i / (wide ? 5 : 3) + 0.4;
      crown(Math.cos(a) * 0.15, wide ? 0.835 : 0.843, Math.sin(a) * 0.15, 0.125, wide ? 0.125 : 0.143, 0.125);
    }
    for (let i = 0; i < (wide ? 4 : 2); i++) {
      const a = TAU * (i + 0.5) / (wide ? 4 : 2);
      crown(Math.cos(a) * 0.24, wide ? 0.69 : 0.69, Math.sin(a) * 0.24, 0.105, wide ? 0.10 : 0.12, 0.105);
    }
  } else {
    crown(-0.19, 0.855, -0.025, 0.15, 0.163, 0.15);
    for (let i = 0; i < 8; i++) {
      const a = TAU * i / 8;
      crown(-0.18 + Math.cos(a) * 0.18, 0.78 + Math.cos(a + 1) * 0.035, Math.sin(a) * 0.26, range(0.108, 0.137), range(0.13, 0.157), range(0.115, 0.14));
    }
    for (let i = 0; i < 5; i++) {
      const a = TAU * i / 5 + 0.35;
      crown(0.28 + Math.cos(a) * 0.105, 0.67 + Math.cos(a) * 0.025, 0.04 + Math.sin(a) * 0.225, 0.12, 0.127, 0.125);
    }
    crown(-0.23, 0.76, 0.12, 0.11, 0.12, 0.11);
    crown(-0.21, 0.85, -0.20, 0.12, 0.14, 0.12);
  }

  // Branches terminate well inside their own clumps; front branches remain visible below the skirt.
  for (let i = 1; i < crowns.length; i += 2) {
    const tip = crowns[i].c, leader = leaders[form === 3 && tip[0] > W * 0.1 ? 1 : i % leaders.length];
    const start = point(leader[0] * 0.45, form === 2 ? 0.43 : form === 3 ? 0.43 : 0.47, leader[2] * 0.4);
    limb(BARK, [[...start, H * 0.012], [(start[0] + tip[0]) * 0.52, tip[1] - H * 0.11, (start[2] + tip[2]) * 0.52, H * 0.008], [tip[0], tip[1] - H * 0.02, tip[2], H * 0.003]], 7);
  }
  const mainCrowns = [...crowns];
  for (let i = 0; i < 10; i++) {
    const parent = mainCrowns[1 + i % (mainCrowns.length - 1)], a = i * 2.399963 + 0.4;
    const x = parent.c[0] / W + Math.cos(a) * parent.r[0] / W * 0.72;
    const z = parent.c[2] / D + Math.sin(a) * parent.r[2] / D * 0.72;
    crown(x, parent.c[1] / H + range(-0.045, 0.065), z, range(0.055, 0.083), range(0.052, 0.077), range(0.057, 0.081), true);
  }

  for (let i = 0; i < 30; i++) {
    const cluster = mainCrowns[1 + i % (mainCrowns.length - 1)], a = i * 2.399963;
    const n = unit([Math.cos(a), range(0.35, 0.9), Math.sin(a)]);
    const theta = Math.atan2(n[2], n[0]), phi = Math.acos(n[1]);
    const surface = 1 + 0.045 * Math.sin(theta * 3 + cluster.phase) * Math.sin(phi) ** 2 + 0.022 * Math.sin(theta * 5 - cluster.phase) * Math.sin(phi * 3);
    const c = cluster.c.map((v, k) => v + n[k] * (cluster.r[k] * surface + H * 0.007));
    leaf(c, H * range(0.034, 0.046), a, n);
    if (i < 12) flower(c, H * range(0.014, 0.020), n, a);
  }
  for (let i = 0; i < 28; i++) {
    const a = range(0, TAU), r = ground * Math.sqrt(range(0.10, 0.88));
    fallenPetal([Math.cos(a) * r, discY + H * 0.0006, Math.sin(a) * r], H * range(0.014, 0.024), range(0, TAU));
  }

  const tagX = W * 0.20, tagZ = D * 0.22, tagY = H * 0.14, tagW = Math.min(W, D) * 0.22, tagH = tagW * 0.46;
  limb(BARK, [[tagX, discY, tagZ, H * 0.0055], [tagX, tagY + tagH * 0.20, tagZ, H * 0.004]], 7);
  roundedBox(BOARD, tagX, tagY, tagZ, tagW, tagH, H * 0.012, tagH * 0.12, { seg: 2, res: 10 });
  const tag = decal(LABEL, tagX, tagY, tagZ + H * 0.0061, tagW * 0.95, tagH * 0.85, '+z');
  const speciesIndex = SPECIES.indexOf(species);
  for (let i = 0; i < tag.uvs.length; i += 2) {
    tag.uvs[i] = 0.01 + tag.uvs[i] * 0.98;
    tag.uvs[i + 1] = (speciesIndex * 102.4 + 4 + tag.uvs[i + 1] * 94) / 512;
  }

  fitToCatalog(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`Cherry family point budget exceeded: ${points}`);
  return { materials, textures: await textures(), bake: { far: H * 0.045, strength: 0.28 } };
}
