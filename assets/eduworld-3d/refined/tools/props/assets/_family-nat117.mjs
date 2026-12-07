// Six catalog shrubs. Closed, opaque leaf/petal meshes; no cards or ground pads.
// Dimensions are fitted from actual vertices, including the root collars.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, woodTexture } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
const tint = (c, k) => c.map((v, i) => Math.min(255, v * (Array.isArray(k) ? k[i] : k)));
const factor = c => [...c.map(v => v / 255), 1];

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  let s = seed;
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

// Smooth normals shared around each low-resolution closed mesh.
function mesh(material, vertices, indices, uvs) {
  const positions = vertices.flat(), normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3);
    const n = cross(sub(vertices[ids[1]], vertices[ids[0]]), sub(vertices[ids[2]], vertices[ids[0]]));
    for (const id of ids) for (let k = 0; k < 3; k++) normals[id * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, normals, indices, uvs: uvs || vertices.flatMap(p => [p[0], p[2]]), box: bounds(positions) };
  allParts().push(part);
  return part;
}

function blob(material, center, radius, phase = 0, seg = 10, lat = 6, lobes = 0.035) {
  const v = [add(center, [0, radius[1], 0])], uv = [[0.5, 0]], ix = [];
  for (let j = 1; j < lat; j++) {
    const b = Math.PI * j / lat;
    for (let i = 0; i < seg; i++) {
      const a = TAU * i / seg;
      const wobble = 1 + lobes * Math.sin(a * 3 + phase) * Math.sin(b * 2 + phase);
      v.push(add(center, [radius[0] * Math.sin(b) * Math.cos(a) * wobble, radius[1] * Math.cos(b), radius[2] * Math.sin(b) * Math.sin(a) * wobble]));
      uv.push([i / seg, j / lat]);
    }
  }
  const bottom = v.length;
  v.push(add(center, [0, -radius[1], 0])); uv.push([0.5, 1]);
  for (let i = 0; i < seg; i++) ix.push(0, 1 + (i + 1) % seg, 1 + i);
  for (let j = 0; j < lat - 2; j++) for (let i = 0; i < seg; i++) {
    const a = 1 + j * seg + i, b = 1 + j * seg + (i + 1) % seg, c = b + seg, d = a + seg;
    ix.push(a, b, c, a, c, d);
  }
  for (let i = 0; i < seg; i++) ix.push(bottom, bottom - seg + i, bottom - seg + (i + 1) % seg);
  return mesh(material, v, ix, uv.flat());
}

function tube(material, path, r0, r1 = r0 * 0.35, seg = 5) {
  const v = [], uv = [], ix = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const side = unit(cross(Math.abs(tangent[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0], tangent));
    const n = cross(tangent, side), r = r0 + (r1 - r0) * j / (path.length - 1);
    for (let i = 0; i < seg; i++) {
      const a = TAU * i / seg;
      v.push(add(path[j], add(mul(side, Math.cos(a) * r), mul(n, Math.sin(a) * r))));
      uv.push([i / seg, j / (path.length - 1) * 1.8]);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = b + seg, d = a + seg;
    ix.push(a, b, c, a, c, d);
  }
  const start = v.length; v.push(path[0]); uv.push([0.5, 0.5]);
  const end = v.length; v.push(path.at(-1)); uv.push([0.5, 0.5]);
  for (let i = 0; i < seg; i++) {
    ix.push(start, (i + 1) % seg, i);
    ix.push(end, (path.length - 1) * seg + i, (path.length - 1) * seg + (i + 1) % seg);
  }
  return mesh(material, v, ix, uv.flat());
}

function frame(normal, along = null) {
  const n = unit(normal);
  const y = unit(along ? sub(along, mul(n, dot(along, n))) : cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  return { x: unit(cross(y, n)), y, n };
}

// A ten-vertex lenticular leaf, with actual thickness and a raised midrib.
function leaf(material, base, tip, width, normal = [0, 1, 0], pointed = false, serrate = false) {
  const dir = sub(tip, base), length = Math.hypot(...dir), y = unit(dir);
  let n = unit(sub(normal, mul(y, dot(normal, y))));
  if (Math.hypot(...n) < 0.2) n = unit(cross(y, [1, 0, 0]));
  const x = unit(cross(y, n)), count = serrate ? 12 : 8, v = [], uv = [], ix = [];
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count, t = (1 - Math.cos(a)) / 2;
    const taper = pointed ? Math.pow(Math.sin(Math.PI * t), 0.45) : 1;
    const tooth = serrate && i % 2 ? 0.85 : 1;
    const side = Math.sin(a) * width / 2 * taper * tooth;
    v.push(add(base, add(mul(y, length * t), add(mul(x, side), mul(n, Math.sin(Math.PI * t) * width * 0.025)))));
    uv.push([0.5 + side / width, 1 - t]);
  }
  const mid = lerp(base, tip, 0.5);
  v.push(add(mid, mul(n, width * 0.16)), add(mid, mul(n, -width * 0.07)));
  uv.push([0.5, 0.5], [0.5, 0.5]);
  for (let i = 0; i < count; i++) ix.push(count, i, (i + 1) % count, count + 1, (i + 1) % count, i);
  return mesh(material, v, ix, uv.flat());
}

// Scalloped cupped flowers, including the closed back and colored pollen button.
function flower(material, core, center, radius, normal, petals = 4, phase = 0, narrow = false) {
  const f = frame(normal), count = petals * 4, v = [], uv = [], ix = [];
  // Lift the cupped throat above the underlying foliage, including the back.
  center = add(center, mul(f.n, radius * 0.34));
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count + phase + Math.PI / count, wave = Math.cos(petals * (a - phase));
    const r = radius * (narrow ? 0.74 + 0.26 * wave : 0.81 + 0.19 * wave);
    v.push(add(center, add(mul(f.x, r * Math.cos(a)), add(mul(f.y, r * Math.sin(a)), mul(f.n, radius * (0.12 + 0.07 * wave))))));
    uv.push([0.5 + Math.cos(a) * r / radius / 2, 0.5 + Math.sin(a) * r / radius / 2]);
  }
  v.push(add(center, mul(f.n, -radius * (petals === 5 ? 0.30 : 0.12))), add(center, mul(f.n, -radius * (petals === 5 ? 0.40 : 0.23))));
  uv.push([0.5, 0.5], [0.5, 0.5]);
  for (let i = 0; i < count; i++) ix.push(count, i, (i + 1) % count, count + 1, (i + 1) % count, i);
  const part = mesh(material, v, ix, uv.flat());
  // Shared thin rims otherwise cancel the front/back normals and turn petals dull.
  for (let i = 0; i <= count; i++) {
    const n = i === count ? f.n : unit(add(mul(f.n, 0.96), mul(unit(sub(v[i], center)), 0.14)));
    for (let k = 0; k < 3; k++) part.normals[i * 3 + k] = n[k];
  }
  if (petals === 5) blob(10, add(center, mul(f.n, -radius * 0.06)), [radius * 0.19, radius * 0.19, radius * 0.19], 0, 6, 2, 0);
  const pollen = radius * (petals === 5 ? 0.08 : 0.12);
  blob(core, add(center, mul(f.n, radius * 0.09)), [pollen, pollen, pollen], 0, 6, 2, 0);
  if (petals === 5) for (let j = 0; j < 3; j++) {
    const p = add(center, add(mul(f.y, radius * (0.34 + j * 0.11)), add(mul(f.x, radius * (j % 2 ? 0.12 : -0.08)), mul(f.n, radius * 0.02))));
    const s = radius * 0.034;
    mesh(10, [add(p, mul(f.y, s)), add(p, add(mul(f.x, -s), mul(f.y, -s))), add(p, add(mul(f.x, s), mul(f.y, -s)))], [0, 1, 2], [0, 0, 0, 1, 1, 1]);
  }
}

let sharedTextures;
async function textures() {
  sharedTextures ||= Promise.all([
    texture(128, (u, v) => {
      const vein = Math.exp(-Math.pow((u - 0.5) * 95, 2));
      const side = Math.exp(-Math.pow(Math.sin((v + Math.abs(u - 0.5) * 0.7) * Math.PI * 9) * 19, 2));
      return tint(PALETTE.ivory, 0.92 + 0.045 * fbm(u, v, 5, 117) + vein * 0.05 + side * 0.025);
    }, { png: true }),
    texture(128, (u, v) => {
      const r = Math.hypot(u - 0.5, v - 0.5), a = Math.atan2(v - 0.5, u - 0.5);
      const grain = Math.sin(a * 24 + r * 6) ** 2 * 0.022;
      const dots = Math.sin(u * 96) * Math.cos(v * 91) > 0.96 && r < 0.28 ? -0.16 : 0;
      return tint(PALETTE.white, 0.9 + r * 0.13 - grain + dots);
    }, { png: true }),
    woodTexture('oak', { size: 128, seed: 117, marks: false }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 5), col = Math.floor(u * 5 + (row % 2) * 0.5), jitter = Math.sin(col * 73 + row * 31) * 0.12;
      const x = ((u * 5 + (row % 2) * 0.5) % 1 - 0.5 + jitter) / 0.49, y = (v * 5 % 1 - 0.5) / 0.63;
      const r = Math.hypot(x, y), edge = Math.exp(-Math.pow((r - 0.83) * 15, 2)), rib = Math.exp(-Math.pow(x * 35, 2));
      return tint(PALETTE.ivory, 0.94 + Math.max(0, 1 - r) * 0.035 - edge * 0.025 + rib * 0.012 + (fbm(u, v, 8, 371) - 0.5) * 0.055);
    }, { png: true }),
  ]);
  return sharedTextures;
}

function materials(species) {
  const greens = {
    boxwood: tint(PALETTE.sage, [0.45, 0.69, 0.32]),
    hydrangea: tint(PALETTE.sage, [0.34, 0.65, 0.35]),
    forsythia: tint(PALETTE.sage, [0.54, 0.80, 0.35]),
    nandina: tint(PALETTE.sage, [0.53, 0.76, 0.40]),
    juniper: tint(PALETTE.teal, [0.47, 0.74, 0.35]),
    azalea: tint(PALETTE.sage, [0.36, 0.64, 0.27]),
  };
  const flowers = {
    hydrangea: [tint(PALETTE.sky, [0.45, 0.42, 1.08]), tint(PALETTE.lilac, [0.65, 0.45, 1.08])],
    forsythia: [tint(PALETTE.butter, [1.03, 0.87, 0.18]), tint(PALETTE.butter, [1.03, 0.96, 0.32])],
    azalea: [tint(PALETTE.blush, [1, 0.33, 0.58]), tint(PALETTE.blush, [1, 0.47, 0.76])],
  };
  const green = greens[species], bloom = flowers[species] || [PALETTE.clay, PALETTE.peach];
  return [
    { name: 'Shared fine warm bark', texture: 2 },
    { name: species + ' green leaf', texture: 0, color: factor(green) },
    { name: species + ' shaded green leaf', texture: 0, color: factor(tint(green, 0.81)) },
    { name: species + ' young green leaf', texture: 0, color: factor(tint(green, [1.12, 1.10, 1.02])) },
    { name: species + ' petals', texture: 1, color: factor(bloom[0]) },
    { name: species + ' petal variation', texture: 1, color: factor(bloom[1]) },
    { name: 'Pollen and warm buds', color: factor(tint(PALETTE.butter, [0.91, 0.68, 0.20])) },
    { name: species === 'nandina' ? 'Copper new growth' : 'Fine green scale foliage', texture: species === 'nandina' ? 0 : 3, color: factor(species === 'nandina' ? tint(PALETTE.clay, [0.85, 0.62, 0.39]) : tint(green, [0.93, 0.97, 0.91])) },
    { name: species + ' dense leaflets', texture: 3, color: factor(green) },
    { name: species + ' shaded dense leaflets', texture: 3, color: factor(tint(green, 0.88)) },
    { name: 'Azalea petal freckles', color: factor(tint(PALETTE.blush, [0.57, 0.12, 0.30])) },
  ];
}

function roots(count, rand) {
  for (let i = 0; i < count; i++) {
    const a = i / count * TAU + rand() * 0.3, r = 0.08 + rand() * 0.09;
    tube(0, [[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * 0.09, 0.18, Math.sin(a) * 0.09]], 0.022, 0.013);
  }
}

function onBlob(c, r, n) {
  return add(c, n.map((x, k) => x * r[k]));
}

function boxwood(rand) {
  roots(5, rand);
  const clumps = [{ c: [0, 0.55, 0], r: [0.66, 0.45, 0.65] }];
  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7 + 0.17, reach = 0.51 + rand() * 0.08;
    clumps.push({ c: [Math.cos(a) * reach, 0.43 + rand() * 0.11, Math.sin(a) * reach], r: [0.37 + rand() * 0.035, 0.34 + rand() * 0.06, 0.37] });
  }
  for (const [j, { c, r }] of clumps.entries()) {
    const part = blob(8 + j % 2, c, r, rand() * TAU);
    part.uvs = part.uvs.map((v, i) => v * (i % 2 ? 2.8 : 4.6));
    tube(0, [[0, 0.07, 0], [c[0] * 0.5, 0.27, c[2] * 0.5], c], 0.017, 0.008);
    for (let k = 0; k < 15; k++) {
      const a = k * 2.399963 + j, h = 0.04 + rand() * 0.94;
      const n = [Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h)];
      const p = onBlob(c, r.map(x => x * 0.985), n), side = unit(cross(n, [0.3, 1, 0.1]));
      for (const s of [-1, 1]) leaf(1 + (k + j) % 3, p, add(p, add(mul(side, s * 0.11), mul(n, 0.045))), 0.071, n);
    }
  }
}

function hydrangea(rand) {
  roots(7, rand);
  const heads = [];
  for (let j = 0; j < 7; j++) {
    const a = j === 0 ? 0 : (j - 1) * TAU / 6 + 0.25;
    const reach = j === 0 ? 0 : 0.56 + rand() * 0.08;
    const c = [Math.cos(a) * reach, j === 0 ? 0.80 : 0.63 + rand() * 0.12, Math.sin(a) * reach];
    tube(0, [[c[0] * 0.12, 0.04, c[2] * 0.12], [c[0] * 0.6, 0.43, c[2] * 0.6], c], 0.019, 0.009);
    const lc = [c[0] * 0.9, c[1] - 0.23, c[2] * 0.9];
    blob(8 + j % 2, lc, [0.34, 0.26, 0.33], a, 10, 4);
    for (let k = 0; k < 6; k++) {
      const b = a + k * 2.39996, n = unit([Math.cos(b) * 0.8, 0.6 + rand() * 0.5, Math.sin(b) * 0.8]);
      const p = add(lc, [Math.cos(b) * 0.13, 0.05 + (k % 2) * 0.07, Math.sin(b) * 0.13]);
      leaf(1 + k % 3, p, add(p, [Math.cos(b) * 0.33, 0.03, Math.sin(b) * 0.33]), 0.21, n, true, true);
    }
    heads.push(c);
  }
  for (const [j, c] of heads.entries()) {
    blob(4 + j % 2, c, [0.20, 0.17, 0.20], j, 10, 4, 0.02);
    for (let k = 0; k < 12; k++) {
      const a = k * 2.399963 + j * 0.8, h = 0.10 + k / 12 * 0.88;
      const n = [Math.sqrt(1 - h * h) * Math.cos(a), h, Math.sqrt(1 - h * h) * Math.sin(a)];
      flower(4 + (k + j) % 2, 6, add(c, mul(n, 0.199)), 0.095 + rand() * 0.013, n, 4, a);
    }
  }
}

function forsythia(rand) {
  roots(8, rand);
  for (let j = 0; j < 10; j++) {
    const a = j * TAU / 10 + rand() * 0.21, r = 0.76 + rand() * 0.18;
    const high = 0.76 + rand() * 0.25;
    const control = [[Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], [Math.cos(a) * r * 0.10, high * 1.02, Math.sin(a) * r * 0.10], [Math.cos(a) * r * 0.56, high * 1.30, Math.sin(a) * r * 0.56], [Math.cos(a) * r, high * 0.83, Math.sin(a) * r]];
    const path = Array.from({ length: 6 }, (_, i) => {
      const t = i / 5;
      return control[0].map((_, k) => (1 - t) ** 3 * control[0][k] + 3 * (1 - t) ** 2 * t * control[1][k] + 3 * (1 - t) * t * t * control[2][k] + t ** 3 * control[3][k]);
    });
    tube(0, path, 0.014, 0.004);
    const side = [Math.cos(a + Math.PI / 2), 0, Math.sin(a + Math.PI / 2)];
    for (let k = 0; k < 6; k++) {
      const t = 0.12 + k * 0.15, seg = Math.min(4, Math.floor(t * 5)), p = lerp(path[seg], path[seg + 1], t * 5 - seg);
      for (const s of [-1, 1]) {
        const dir = add(mul(side, s * 0.20), [Math.cos(a) * 0.075, 0.06, Math.sin(a) * 0.075]);
        leaf(1 + (k + j) % 3, p, add(p, dir), 0.074, [0, 1, 0], true);
      }
      const n = unit([Math.cos(a) * 0.45 + side[0] * (k % 2 ? 0.5 : -0.5), 0.7, Math.sin(a) * 0.45 + side[2] * (k % 2 ? 0.5 : -0.5)]);
      flower(4 + (j + k) % 2, 6, add(p, mul(n, 0.035)), 0.095 + rand() * 0.015, n, 4, a, true);
    }
    flower(5, 6, path.at(-1), 0.095, unit([Math.cos(a), 0.7, Math.sin(a)]), 4, a, true);
  }
}

function nandina(rand) {
  roots(7, rand);
  for (let j = 0; j < 7; j++) {
    const a = TAU * j / 7 + 0.19 + rand() * 0.16;
    const r = j === 0 ? 0.13 : 0.42 + rand() * 0.16, high = j === 0 ? 1.13 : 0.76 + rand() * 0.30;
    const base = [Math.cos(a) * 0.10, 0, Math.sin(a) * 0.10], top = [Math.cos(a) * r, high, Math.sin(a) * r];
    tube(0, [base, lerp(base, top, 0.5), top], 0.015, 0.006);
    for (let tier = 0; tier < 3; tier++) {
      const t = 0.37 + tier * 0.24, node = lerp(base, top, t);
      for (let s = 0; s < 2; s++) {
        const b = a + (s ? 1 : -1) * (0.95 + tier * 0.22), len = 0.38 - tier * 0.055;
        const end = add(node, [Math.cos(b) * len, 0.10 + tier * 0.025, Math.sin(b) * len]);
        tube(0, [node, end], 0.0043, 0.0018, 4);
        const side = [Math.cos(b + Math.PI / 2), 0, Math.sin(b + Math.PI / 2)];
        for (let k = 0; k < 3; k++) {
          const p = lerp(node, end, 0.29 + k * 0.24);
          for (const sign of [-1, 1]) {
            const lenLeaf = (0.17 - k * 0.017) * (0.9 + rand() * 0.18);
            const dir = add(mul(side, lenLeaf * sign), [Math.cos(b) * 0.055, 0.036, Math.sin(b) * 0.055]);
            const mat = tier === 2 && j % 3 === 0 ? 7 : 1 + (j + k) % 3;
            leaf(mat, p, add(p, dir), 0.050 - k * 0.004, [0, 1, 0], true);
          }
        }
        leaf(tier === 2 && j % 3 === 0 ? 7 : 3, end, add(end, [Math.cos(b) * 0.14, 0.04, Math.sin(b) * 0.14]), 0.045, [0, 1, 0], true);
      }
    }
  }
}

function juniper(rand) {
  roots(4, rand);
  const tiers = [{ y: 0.32, reach: 0.58, r: [0.42, 0.29, 0.40], n: 7 }, { y: 0.57, reach: 0.34, r: [0.34, 0.28, 0.31], n: 5 }, { y: 0.82, reach: 0.11, r: [0.27, 0.29, 0.25], n: 3 }];
  tube(0, [[0, 0, 0], [0.03, 0.45, 0], [0.01, 0.97, 0.02]], 0.028, 0.008);
  for (const [t, tier] of tiers.entries()) for (let j = 0; j < tier.n; j++) {
    const a = TAU * j / tier.n + t * 0.83 + rand() * 0.1;
    const c = [Math.cos(a) * tier.reach, tier.y + rand() * 0.045, Math.sin(a) * tier.reach];
    const part = blob(j % 3 === 0 ? 7 : 8 + j % 2, c, tier.r, a, 10, 6, 0.05);
    part.uvs = part.uvs.map((v, i) => v * (i % 2 ? 2.7 : 5.6));
    for (let k = 0; k < 5; k++) {
      const b = a + (k - 2) * 0.36, p = add(c, [Math.cos(b) * tier.r[0] * 0.65, tier.r[1] * 0.44, Math.sin(b) * tier.r[2] * 0.65]);
      const tip = add(p, [Math.cos(b) * 0.13, 0.10 + rand() * 0.03, Math.sin(b) * 0.13]);
      leaf(k % 2 ? 3 : 7, p, tip, 0.054, unit([Math.cos(b) * 0.4, 1, Math.sin(b) * 0.4]), true);
      leaf(7, lerp(p, tip, 0.3), add(p, [Math.cos(b + 0.55) * 0.15, 0.085, Math.sin(b + 0.55) * 0.15]), 0.045, [0, 1, 0], true);
    }
  }
}

function azalea(rand) {
  roots(6, rand);
  const clumps = [];
  for (let j = 0; j < 7; j++) {
    const a = j === 0 ? 0 : (j - 1) * TAU / 6 + 0.4, reach = j === 0 ? 0 : 0.53 + rand() * 0.07;
    const c = [Math.cos(a) * reach, j === 0 ? 0.53 : 0.39 + rand() * 0.09, Math.sin(a) * reach];
    const r = [0.39, 0.31, 0.37];
    blob(8 + j % 2, c, r, a, 10, 6);
    tube(0, [[0, 0.03, 0], [c[0] * 0.6, 0.24, c[2] * 0.6], c], 0.016, 0.006);
    for (let k = 0; k < 9; k++) {
      const b = k * 2.399963 + a, h = 0.10 + rand() * 0.84;
      const n = [Math.cos(b) * Math.sqrt(1 - h * h), h, Math.sin(b) * Math.sqrt(1 - h * h)];
      const p = onBlob(c, r.map(x => x * 0.96), n), side = unit(cross(n, [0.1, 1, 0.2]));
      leaf(1 + k % 3, p, add(p, add(mul(side, 0.17), mul(n, 0.03))), 0.075, n, true);
    }
    clumps.push({ c, r, a });
  }
  for (const [j, { c, r, a }] of clumps.entries()) for (let k = 0; k < 6; k++) {
    const b = a + k * 2.399963, h = 0.23 + k / 6 * 0.72;
    const n = [Math.cos(b) * Math.sqrt(1 - h * h), h, Math.sin(b) * Math.sqrt(1 - h * h)];
    const p = onBlob(c, r, n);
    flower(4 + (k + j) % 2, 6, p, 0.13 + rand() * 0.025, n, 5, b);
  }
}

function fit(row, first) {
  const parts = allParts().slice(first), total = bounds(parts.flatMap(p => p.positions));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (total.max[k] - total.min[k]));
  const center = [(total.min[0] + total.max[0]) / 2, total.min[1], (total.min[2] + total.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 4000) throw new Error(`${row.short}: ${count} points exceeds 4000`);
}

export default async function make(row) {
  const species = /회양목/.test(row.name) ? 'boxwood' : /수국/.test(row.name) ? 'hydrangea' : /개나리/.test(row.name) ? 'forsythia' : /남천/.test(row.name) ? 'nandina' : /향나무/.test(row.name) ? 'juniper' : /철쭉/.test(row.name) ? 'azalea' : null;
  if (!species) throw new Error(`Unknown shrub species: ${row.name} (${row.short})`);
  const rand = random(hash(species + ':' + row.short)), first = allParts().length;
  ({ boxwood, hydrangea, forsythia, nandina, juniper, azalea })[species](rand);
  fit(row, first);
  return { materials: materials(species), textures: await textures(), bake: { rays: 24, far: 0.13, strength: 0.26 } };
}
