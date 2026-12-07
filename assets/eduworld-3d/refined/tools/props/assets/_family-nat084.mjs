// Five alders, three habits each. Opaque, rounded foliage and real leaf silhouettes;
// all fifteen share four small textures, and species seed the branching as well as colour.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const profiles = {
  japonica: { green: [0.92, 1, 0.91], clear: 0.36, lower: 0.67, upper: 0.82, spread: 1, oval: 1.05, leaf: 0.49, phase: 0.18, bark: [0.91, 0.87, 0.75] },
  hirsuta: { green: [0.82, 0.95, 0.94], clear: 0.28, lower: 0.62, upper: 0.78, spread: 1.05, oval: 0.91, leaf: 0.67, phase: 1.26, bark: [0.83, 0.85, 0.80] },
  firma: { green: [1, 0.98, 0.76], clear: 0.32, lower: 0.64, upper: 0.81, spread: 0.97, oval: 1.15, leaf: 0.33, phase: 2.18, bark: [0.93, 0.86, 0.72] },
  maximowiczii: { green: [0.97, 1, 0.99], clear: 0.27, lower: 0.63, upper: 0.80, spread: 1.10, oval: 0.83, leaf: 0.75, phase: 0.83, bark: [0.86, 0.80, 0.68] },
  pendula: { green: [0.87, 0.95, 0.74], clear: 0.25, lower: 0.64, upper: 0.81, spread: 1.08, oval: 0.85, leaf: 0.43, phase: 2.76, bark: [0.93, 0.85, 0.71], droop: true },
};
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, n) => a.map(v => v * n);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const rgb = c => `rgb(${c.map(Math.round).join(',')})`;
function randomFor(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6D2B79F5; let n = Math.imul(s ^ (s >>> 15), 1 | s); n ^= n + Math.imul(n ^ (n >>> 7), 61 | n); return ((n ^ (n >>> 14)) >>> 0) / 4294967296; };
}
function mesh(material, positions, indices, uvs) {
  const normals = positions.map(() => 0), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3).map(v => v * 3), a = ids.map(v => positions.slice(v, v + 3));
    const n = cross(a[1].map((v, k) => v - a[0][k]), a[2].map((v, k) => v - a[0][k]));
    for (const id of ids) for (let k = 0; k < 3; k++) normals[id + k] += n[k];
  }
  for (let i = 0; i < positions.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) { normals[i + k] = n[k]; min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}
function cloud(material, center, radius, phase = 0, seg = 12, rings = 7, lobe = 0.045) {
  const P = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const lat = -Math.PI / 2 + Math.PI * j / rings, c = Math.cos(lat), s = Math.sin(lat);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg;
      const scallop = 1 + lobe * Math.cos(a * 3 + phase) * c * c + lobe * 0.4 * Math.sin(a * 5 + j * 1.5 + phase) * c;
      P.push(center[0] + radius[0] * c * Math.cos(a) * scallop, center[1] + radius[1] * s, center[2] + radius[2] * c * Math.sin(a) * scallop);
      U.push(i / seg * 1.4 + phase, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, b + 1, a + 1, a, b, b + 1);
  }
  // Analytic normals preserve a soft seam and the rounded pole, even at few segments.
  const p = mesh(material, P, I, U);
  for (let i = 0; i < P.length; i += 3) {
    const n = unit([0, 1, 2].map(k => (P[i + k] - center[k]) / (radius[k] ** 2)));
    for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
  }
  return p;
}
function limb(material, centers, radii, seg = 7) {
  const P = [], U = [], I = [];
  let distance = 0;
  for (let j = 0; j < centers.length; j++) {
    if (j) distance += Math.hypot(...centers[j].map((v, k) => v - centers[j - 1][k]));
    const direction = unit(centers[Math.min(j + 1, centers.length - 1)].map((v, k) => v - centers[Math.max(0, j - 1)][k]));
    const x = unit(cross(Math.abs(direction[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], direction)), z = cross(x, direction);
    for (let s = 0; s <= seg; s++) {
      const a = TAU * s / seg, r = radii[j] * (1 + 0.045 * Math.sin(a * 3 + j));
      P.push(...centers[j].map((v, k) => v + r * (x[k] * Math.cos(a) + z[k] * Math.sin(a))));
      U.push(s / seg, distance / 0.65);
    }
  }
  for (let j = 0; j < centers.length - 1; j++) for (let s = 0; s < seg; s++) {
    const a = j * (seg + 1) + s, b = a + seg + 1;
    I.push(a, b + 1, a + 1, a, b, b + 1);
  }
  const b = P.length / 3; P.push(...centers[0], ...centers.at(-1)); U.push(0.5, 0.5, 0.5, 0.5);
  for (let s = 0; s < seg; s++) { I.push(b, s, s + 1); const a = (centers.length - 1) * (seg + 1) + s; I.push(b + 1, a + 1, a); }
  return mesh(material, P, I, U);
}
function leaf(material, base, length, widthRatio, angle, lift, phase) {
  const L = unit([Math.cos(angle), lift, Math.sin(angle)]), X = [-Math.sin(angle), 0, Math.cos(angle)], N = unit(cross(X, L));
  const levels = [0.16, 0.36, 0.57, 0.79, 0.93];
  const outline = [[0, 0], ...levels.map((t, i) => [Math.pow(Math.sin(Math.PI * t), widthRatio > 0.6 ? 0.65 : 0.95) * (i % 2 ? 0.49 : 0.54), t]), [0, 1], ...levels.toReversed().map((t, i) => [-Math.pow(Math.sin(Math.PI * t), widthRatio > 0.6 ? 0.65 : 0.95) * (i % 2 ? 0.49 : 0.54), t])];
  const P = [], U = [], I = [];
  for (const [x, t] of outline) {
    const serration = 1 + 0.035 * Math.sin(t * 36 + phase);
    P.push(...add(base, add(mul(L, length * t), add(mul(X, x * length * widthRatio * serration), mul(N, Math.sin(Math.PI * t) * length * 0.009)))));
    U.push(x + 0.5, 1 - t);
  }
  const top = P.length / 3, belly = add(base, mul(L, length * 0.48));
  P.push(...add(belly, mul(N, length * 0.034)), ...add(belly, mul(N, -length * 0.006))); U.push(0.5, 0.52, 0.5, 0.52);
  for (let i = 0; i < outline.length; i++) { const n = (i + 1) % outline.length; I.push(top, i, n, top + 1, n, i); }
  return mesh(material, P, I, U);
}

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const green = PALETTE.sage.map((v, i) => v * [0.77, 0.89, 0.59][i]);
  const rng = randomFor('alder shared leaf stipple');
  let sprigs = '';
  for (let i = 0; i < 90; i++) {
    const x = rng() * 256, y = rng() * 256, a = rng() * 360, s = 4 + rng() * 7;
    const c = mul(green, 0.92 + rng() * 0.18);
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      sprigs += `<path d="M0 ${s}Q${-s * 0.78} 0 0 ${-s}Q${s * 0.78} 0 0 ${s}" fill="${rgb(c)}" transform="translate(${x + dx},${y + dy}) rotate(${a})"/>`;
    }
  }
  const foliage = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${rgb(green)}"/>${sprigs}</svg>`, 256, 256);
  const barkBase = mix(WOODS.oak.base, PALETTE.warmGrey, 0.56);
  const bark = await texture(128, (u, v) => {
    const furrow = Math.pow(0.5 + 0.5 * Math.sin(u * TAU * 11 + fbm(u, v, 5, 184) * 2), 14);
    const k = 1 - furrow * 0.15 + (fbm(u, v, 8, 84) - 0.5) * 0.07;
    const dash = (v * 17 + Math.floor(u * 7) * 0.37) % 1 < 0.04 && (u * 7) % 1 > 0.2 && (u * 7) % 1 < 0.72;
    return mul(barkBase, k * (dash ? 0.72 : 1));
  });
  let veins = '';
  for (let i = 0; i < 6; i++) {
    const y = 28 + i * 14;
    veins += `<path d="M64 ${y + 13}Q${39 - i * 1.2} ${y + 5} ${12 + Math.abs(i - 2) * 5} ${y - 8}M64 ${y + 13}Q${89 + i} ${y + 5} ${116 - Math.abs(i - 2) * 5} ${y - 8}"/>`;
  }
  const leaves = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(mul(green, 1.04))}"/><path d="M64 126Q60 68 64 3" stroke="${rgb(mix(green, PALETTE.butter, 0.42))}" stroke-width="2.4" fill="none"/><g stroke="${rgb(mix(green, PALETTE.butter, 0.30))}" stroke-width="1.3" fill="none">${veins}</g></svg>`, 128, 128);
  const seed = await texture(128, (u, v) => {
    const scale = Math.sin((u * 8 + (Math.floor(v * 10) % 2) * 0.5) * TAU) * Math.sin(v * 10 * Math.PI);
    return mul(mix(WOODS.walnut.base, PALETTE.brass, 0.30), 0.88 + 0.12 * scale);
  });
  sharedTextures = [foliage, bark, leaves, seed];
  return sharedTextures;
}

export default async function make(row) {
  const species = Object.keys(profiles).find(k => row.short.includes(`alnus-${k}-`));
  if (!species) throw new Error('Unknown nat084 alder: ' + row.short);
  const p = profiles[species], W = +row.w, D = +row.d, H = +row.h;
  const lowTree = species === 'maximowiczii' || species === 'pendula';
  const grown = row.name.includes('넓어진') || row.short.includes('-002-');
  const split = row.name.includes('갈라진') || row.short.includes('-003-');
  const rand = randomFor(species + (grown ? ':grown' : split ? ':fork' : ':basic'));
  const start = allParts().length;
  const at = (x, y, z) => [x * W, y * H, z * D];
  const phase = p.phase + rand() * 0.4;
  const foliage = [0, 1, 2], BARK = 3, LEAF = 4, LEAF_LIGHT = 5, CONE = 6, CATKIN = 7;
  const shades = [0.90, 0.99, 1.06];
  const materials = [
    ...shades.map((s, i) => ({ name: `${species} foliage ${i}`, texture: 0, color: [...p.green.map(v => Math.min(1, v * s)), 1] })),
    { name: 'Alder bark, lenticels and fine furrows', texture: 1, color: [...p.bark, 1] },
    { name: `${species} veined leaves`, texture: 2, color: [...p.green, 1] },
    { name: `${species} fresh tips`, texture: 2, color: [...p.green.map(v => Math.min(1, v * 1.045)), 1] },
    { name: 'Woody alder conelets', texture: 3, color: [0.88, 0.83, 0.71, 1] },
    { name: 'Small hanging ochre catkins', texture: 3, color: [...PALETTE.brass.map(v => v / 255), 1] },
  ];
  const stemX = split ? -0.038 : (rand() - 0.5) * 0.035, stemZ = (rand() - 0.5) * 0.028;
  const base = at(0, 0.012, 0), crotch = at(stemX, p.clear, stemZ), topStem = at(stemX + 0.045, 0.79, stemZ - 0.025);
  limb(BARK, [base, at(-0.012, p.clear * 0.48, 0.008), crotch, topStem], [W * 0.037, W * 0.029, W * 0.022, W * 0.006], 9);
  for (let i = 0; i < 6; i++) {
    const a = phase + i * TAU / 6, r = 0.061 + rand() * 0.025;
    limb(BARK, [at(0, 0.055, 0), at(Math.cos(a) * r * 0.48, 0.022, Math.sin(a) * r * 0.48), at(Math.cos(a) * r, 0.008, Math.sin(a) * r)], [W * 0.018, W * 0.012, W * 0.0025], 6);
  }
  const secondFork = at(0.14, 0.62, -0.07);
  if (split) limb(BARK, [at(-0.008, p.clear * 0.46, 0.005), at(0.065, 0.36, -0.035), secondFork, at(0.19, 0.83, -0.08)], [W * 0.024, W * 0.018, W * 0.011, W * 0.0045], 8);

  const clouds = [], outer = grown ? 9 : split ? 8 : 7, upper = grown ? 7 : 6;
  for (let ring = 0; ring < 2; ring++) {
    const count = ring ? upper : outer;
    for (let i = 0; i < count; i++) {
      const a = phase + i * TAU / count + (ring ? 0.4 : 0) + (rand() - 0.5) * 0.18;
      const r = (ring ? (grown ? 0.275 : 0.185) : (grown ? 0.32 : 0.292)) * p.spread * (0.90 + rand() * 0.20);
      const skew = split ? Math.cos(a) * 0.09 : 0;
      const y = (ring ? p.upper - (grown ? 0.012 : 0) : p.lower) + (rand() - 0.5) * 0.075 + skew;
      const c = at(Math.cos(a) * r + (split ? 0.015 : 0), y, Math.sin(a) * r);
      const radius = [(ring ? 0.164 : 0.177) * W * (0.93 + rand() * 0.12), (ring ? (grown ? 0.143 : 0.168) : (grown ? 0.158 : 0.172)) * H * p.oval * (0.93 + rand() * 0.13), (ring ? 0.16 : 0.18) * D * (0.94 + rand() * 0.12)];
      clouds.push({ c, radius, a, phase: rand() * TAU, ring });
      const origin = split && Math.cos(a) > 0.25 ? secondFork : crotch;
      const shoulder = mix(origin, c, 0.58);
      shoulder[1] = p.droop ? Math.max(shoulder[1], c[1] + H * 0.065) : shoulder[1] + 0.035 * H;
      limb(BARK, [origin, shoulder, c], [W * (ring ? 0.008 : 0.012), W * 0.006, W * 0.0023], 6);
    }
  }
  clouds.push({ c: at(split ? 0.09 : 0, lowTree ? 0.89 : 0.87, -0.015), radius: [W * (grown ? 0.19 : 0.158), H * (grown ? 0.12 : 0.139), D * (grown ? 0.19 : 0.16)], a: phase, phase: rand() * TAU, ring: 2 });
  clouds.push({ c: at(-0.05, lowTree ? 0.77 : 0.71, 0), radius: [W * 0.21, H * (lowTree ? 0.15 : 0.17), D * 0.21], a: phase + 1, phase: rand() * TAU, ring: 2 });
  if (grown) clouds.push({ c: at(0.13, 0.83, -0.10), radius: [W * 0.17, H * 0.16, D * 0.17], a: phase + 2, phase: rand() * TAU, ring: 2 });
  for (let i = 0; i < clouds.length; i++) {
    const c = clouds[i];
    cloud(foliage[(i + c.ring) % 3], c.c, c.radius, c.phase);
    // Two sprays of alternate leaves on each mass: closed blades, never alpha cards.
    for (let k = 0; k < 6; k++) {
      const spray = Math.floor(k / 3), rank = k % 3;
      const a = c.a + (spray - 0.5) * 1.30 + (rand() - 0.5) * 0.10;
      const elevation = (spray ? 0.60 : -0.10) - rank * 0.08;
      const radial = Math.sqrt(1 - elevation * elevation) * 1.01;
      const center = add(c.c, [Math.cos(a) * (c.radius[0] * radial + rank * W * 0.009), c.radius[1] * elevation, Math.sin(a) * (c.radius[2] * radial + rank * D * 0.009)]);
      const leafAngle = a + (rank === 0 ? -0.68 : rank === 1 ? 0.62 : 0.05);
      leaf(k % 3 ? LEAF : LEAF_LIGHT, center, W * (species === 'pendula' ? 0.073 : 0.081) * (0.86 + rand() * 0.28), p.leaf, leafAngle, p.droop ? -0.90 : -0.48 - rand() * 0.25, rand() * TAU);
      if (rank === 2 && i < outer) {
        const root = add(c.c, [Math.cos(a) * c.radius[0] * 0.96, c.radius[1] * (elevation + 0.19), Math.sin(a) * c.radius[2] * 0.96]);
        limb(BARK, [root, center], [W * 0.0019, W * 0.0009], 5);
      }
    }
    if (i < outer && i % 2 === 0) {
      const a = c.a, edge = add(c.c, [Math.cos(a) * c.radius[0] * 0.64, -c.radius[1] * 0.52, Math.sin(a) * c.radius[2] * 0.64]);
      const end = add(edge, [Math.cos(a) * W * 0.02, -H * 0.055, Math.sin(a) * D * 0.02]);
      limb(BARK, [edge, end], [W * 0.003, W * 0.0017], 5);
      for (let n = 0; n < 2; n++) {
        const cone = add(end, [W * (n - 0.5) * 0.021, -H * n * 0.008, D * n * 0.008]);
        cloud(CONE, cone, [W * 0.0105, H * 0.013, D * 0.0105], 0, 7, 4, 0.015);
      }
      if (i % 4 === 0) {
        const drop = add(edge, [W * 0.03, -H * 0.075, D * 0.01]);
        limb(CATKIN, [add(edge, [W * 0.03, -H * 0.015, D * 0.01]), drop], [W * 0.0055, W * 0.0042], 6);
      }
    }
  }

  // Fit the actual vertices (not invisible limit markers) to the precise catalog box.
  const parts = allParts().slice(start), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]); }
  const scale = [W, H, D].map((v, k) => v / (max[k] - min[k])), middle = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) { const v = (part.positions[i + k] - middle[k]) * scale[k]; part.positions[i + k] = v; part.normals[i + k] = n[k]; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }
    }
    part.box = { min: lo, max: hi };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`nat084 budget: ${points} points`);
  return { materials, textures: await textures(), bake: { rays: 24, far: 0.38, strength: 0.29 } };
}
