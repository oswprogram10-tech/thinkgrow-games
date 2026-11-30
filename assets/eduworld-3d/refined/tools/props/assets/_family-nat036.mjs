// Floating aquatic plants: opaque, closed leaves and petals, with species-seeded
// clumps. Three small neutral textures are shared by every species in the family.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const tint = (base, channels) => base.map((v, i) => Math.min(255, v * channels[i]));
const rgba = c => [...c.map(v => v / 255), 1];
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const normalize = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hash = text => [...text].reduce((s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
function random(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let a = Math.imul(seed ^ seed >>> 15, 1 | seed);
    a ^= a + Math.imul(a ^ a >>> 7, 61 | a);
    return ((a ^ a >>> 14) >>> 0) / 4294967296;
  };
}

// Palette-based botanical tints keep the natural greens and individual flower
// hues clear in the game's bright light instead of turning into pale mint.
const SPECIES = {
  'nelumbo-nucifera': { lotus: true, leaf: [.43, .69, .37], flower: tint(PALETTE.blush, [1, .62, .77]), inner: tint(PALETTE.blush, [1.02, .86, .96]), aspect: .96, wave: .018, radius: .145, petals: [8, 6, 4], petalWidth: .49, rise: .085 },
  'nelumbo-lutea': { lotus: true, leaf: [.49, .72, .34], flower: tint(PALETTE.butter, [1.03, .94, .30]), inner: tint(PALETTE.butter, [1.04, 1.02, .59]), aspect: 1.08, wave: .013, radius: .139, petals: [8, 6, 3], petalWidth: .53, rise: .078 },
  'nymphaea-tetragona': { leaf: [.40, .66, .36], flower: tint(PALETTE.blush, [1, .65, .83]), inner: tint(PALETTE.blush, [1.03, .85, .96]), aspect: .88, wave: .004, notch: .22, radius: .103, petals: [7, 6, 3], petalWidth: .43, rise: .060 },
  'nymphaea-alba': { leaf: [.44, .68, .34], flower: tint(PALETTE.blush, [1.02, .77, .86]), inner: mix(PALETTE.ivory, PALETTE.blush, .17), aspect: 1.04, wave: .006, notch: .16, radius: .130, petals: [9, 6, 4], petalWidth: .40, rise: .073 },
  'nymphaea-odorata': { leaf: [.43, .64, .38], flower: tint(PALETTE.blush, [1.02, .56, .76]), inner: tint(PALETTE.blush, [1.03, .79, .96]), aspect: .97, wave: .005, notch: .20, radius: .121, petals: [9, 6, 4], petalWidth: .44, rise: .069 },
  'nymphaea-caerulea': { leaf: [.38, .66, .40], flower: tint(PALETTE.sky, [.43, .59, 1.08]), inner: tint(PALETTE.sky, [.67, .75, 1.10]), aspect: 1.10, wave: .009, notch: .25, radius: .125, petals: [10, 7, 4], petalWidth: .30, rise: .083, pointed: true },
  'nymphaea-nouchali': { leaf: [.44, .69, .32], flower: tint(PALETTE.lilac, [.52, .53, 1.05]), inner: tint(PALETTE.sky, [.62, .69, 1.11]), aspect: .92, wave: .007, notch: .30, radius: .130, petals: [9, 6, 4], petalWidth: .25, rise: .074, pointed: true },
  'nymphaea-lotus': { leaf: [.39, .63, .31], flower: tint(PALETTE.blush, [.96, .72, .85]), inner: mix(PALETTE.ivory, PALETTE.blush, .12), aspect: 1.02, wave: .012, notch: .18, radius: .129, petals: [8, 6, 4], petalWidth: .37, rise: .084, toothed: true },
  'nymphaea-mexicana': { leaf: [.50, .71, .34], flower: tint(PALETTE.butter, [1.02, .94, .31]), inner: tint(PALETTE.butter, [1.04, 1.02, .64]), aspect: .94, wave: .006, notch: .27, radius: .117, petals: [7, 6, 3], petalWidth: .43, rise: .068 },
  'nuphar-lutea': { cup: true, leaf: [.48, .66, .32], flower: tint(PALETTE.butter, [1.06, 1.08, .30]), inner: tint(PALETTE.butter, [1.06, 1.08, .44]), aspect: 1.27, wave: .010, notch: .38, radius: .071, petals: [5], petalWidth: .93, rise: .059 },
};

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
    const n = cross([0, 1, 2].map(k => positions[b + k] - positions[a + k]), [0, 1, 2].map(k => positions[c + k] - positions[a + k]));
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normals[at + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...normalize(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices };
  bounds(part); allParts().push(part); return part;
}
function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}
function stem(material, start, end, radius, bend = .012) {
  const mid = mix(start, end, .52); mid[0] += bend; mid[2] -= bend * .7;
  const path = [start, mid, end], p = [], uv = [], ix = [], seg = 6;
  for (let j = 0; j < path.length; j++) {
    const tangent = normalize(path[Math.min(2, j + 1)].map((v, k) => v - path[Math.max(0, j - 1)][k]));
    const right = normalize(cross(tangent, [0, 0, 1])), forward = cross(tangent, right);
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, r = radius * (1 - .12 * j);
      p.push(...path[j].map((v, k) => v + r * (Math.cos(a) * right[k] + Math.sin(a) * forward[k]))); uv.push(i / seg, j / 2);
    }
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = b + seg, d = a + seg;
    ix.push(a, b, c, a, c, d);
  }
  p.push(...start, ...end); uv.push(.5, 0, .5, 1);
  for (let i = 0; i < seg; i++) ix.push(18, (i + 1) % seg, i, 19, 12 + i, 12 + (i + 1) % seg);
  return mesh(material, p, uv, ix);
}
function pad(material, cx, cy, cz, radius, aspect, angle, config, phase) {
  const n = config.lotus ? 18 : 22, edge = [], p = [], uv = [], ix = [];
  const rotate = (x, z) => [cx + x * Math.cos(angle) + z * Math.sin(angle), cz - x * Math.sin(angle) + z * Math.cos(angle)];
  for (let i = 0; i < n; i++) {
    if (!config.lotus && i === n - 1) { edge.push([0, .065, -.002]); continue; }
    const a = config.lotus ? i / n * TAU : config.notch + i / (n - 2) * (TAU - 2 * config.notch);
    const scallop = 1 + .022 * Math.sin(a * 5 + phase) + (config.toothed ? (i % 2 ? .022 : -.012) : 0);
    const x = Math.sin(a) * scallop * (config.cup ? 1 + .18 * Math.cos(a) : 1), z = Math.cos(a) * scallop * aspect;
    edge.push([x, z, config.wave * (.55 + .45 * Math.sin(a * 4 + phase))]);
  }
  function vertex(x, y, z) { const [rx, rz] = rotate(x, z); p.push(rx, cy + y, rz); uv.push(.5 + x / (2.12 * radius), .5 + z / (2.12 * radius * aspect)); }
  vertex(0, config.lotus ? -.008 : .004, 0);
  for (const t of [.52, 1]) for (const [x, z, y] of edge) vertex(x * radius * t, y * t + .009 * Math.sin(t * Math.PI), z * radius * t);
  for (const [x, z, y] of edge) vertex(x * radius, y - .009, z * radius);
  vertex(0, -.009, 0);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = 1 + i, b = 1 + j, c = 1 + n + i, d = 1 + n + j, e = 1 + 2 * n + i, f = 1 + 2 * n + j;
    ix.push(0, a, b, a, c, d, a, d, b, c, e, f, c, f, d, 1 + 3 * n, f, e);
  }
  return mesh(material, p, uv, ix);
}
function petal(material, cx, cy, cz, angle, length, width, rise, pointed = false, offset = 0) {
  const p = [], uv = [], ix = [];
  // Rounded petals have a softened eight-sided outline and one central keel;
  // the blue star lilies keep a narrower, pointed eight-vertex top surface.
  const vertices = pointed
    ? [[0, 0], [.30, -1], [.30, 0], [.30, 1], [.73, -.52], [.73, 0], [.73, .52], [1, 0]]
    : [[0, 0], [.23, -.68], [.58, -1], [.86, -.65], [1, 0], [.86, .65], [.58, 1], [.23, .68], [.54, 0]];
  const topCount = vertices.length;
  for (const bottom of [false, true]) for (const [t, across] of vertices) {
    const along = offset + length * t, x = across * width * (.8 + .2 * Math.sin(t * Math.PI));
    const y = rise * t ** 1.28 + Math.sin(t * Math.PI) * width * .16 * (1 - across * across) - (bottom ? .004 : 0);
    p.push(cx + Math.sin(angle) * along + Math.cos(angle) * x, cy + y, cz + Math.cos(angle) * along - Math.sin(angle) * x);
    uv.push(.5 + across * .47, t);
  }
  const faces = pointed
    ? [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 4, 7, 5, 5, 7, 6]
    : Array.from({ length: 8 }, (_, i) => [8, i, (i + 1) % 8]).flat();
  ix.push(...faces);
  for (let i = 0; i < faces.length; i += 3) ix.push(faces[i] + topCount, faces[i + 2] + topCount, faces[i + 1] + topCount);
  const outline = pointed ? [0, 3, 6, 7, 4, 1] : [0, 7, 6, 5, 4, 3, 2, 1];
  for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; ix.push(a, b, b + topCount, a, b + topCount, a + topCount); }
  return mesh(material, p, uv, ix);
}
function orb(material, cx, cy, cz, rx, ry, rz) {
  const p = [cx, cy + ry, cz], uv = [.5, .5], ix = [], seg = 8;
  for (let j = 1; j < 4; j++) {
    const theta = j / 4 * Math.PI;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, x = Math.sin(theta) * Math.sin(a), z = Math.sin(theta) * Math.cos(a);
      p.push(cx + x * rx, cy + Math.cos(theta) * ry, cz + z * rz); uv.push(.5 + x * .48, .5 + z * .48);
    }
  }
  p.push(cx, cy - ry, cz); uv.push(.5, .5);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; ix.push(0, 1 + i, 1 + j, 25, 17 + j, 17 + i); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) {
    const a = 1 + j * seg + i, b = 1 + j * seg + (i + 1) % seg;
    ix.push(a, a + seg, b + seg, a, b + seg, b);
  }
  return mesh(material, p, uv, ix);
}

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const x = (u - .5) * 2, z = (v - .5) * 2, r = Math.hypot(x, z), a = Math.atan2(x, z);
      const spoke = Math.abs(Math.sin(a * 7 + .055 * Math.sin(r * 8)));
      const veins = spoke < .027 / Math.max(.2, r) ? .12 : 0;
      const fine = Math.abs(Math.sin(r * 41 + Math.sin(a * 7) * 3)) < .11 && spoke < .45 ? .035 : 0;
      const val = PALETTE.white[0] * (.97 - veins - fine - .025 * r + (noise(u, v, 16, 36) - .5) * .034);
      return [val, val, val];
    }, { png: true }),
    texture(128, (u, v) => {
      const edge = Math.abs(u - .5) * 2;
      const val = PALETTE.white[0] * (.84 + .13 * v - .10 * edge ** 3 + .018 * Math.cos(u * Math.PI * 12) + (noise(u, v, 30, 39) - .5) * .022);
      return [val, val, val];
    }, { png: true }),
    texture(128, (u, v) => {
      const x = u - .5, y = v - .5, r = Math.hypot(x, y), a = Math.atan2(y, x);
      const dot = Math.hypot(((u * 9 + .5) % 1) - .5, ((v * 9 + .5) % 1) - .5) < .17;
      const val = PALETTE.white[0] * (dot ? .62 : .92 - .08 * r + .035 * Math.sin(a * 10));
      return [val, val, val];
    }, { png: true }),
  ]);
  return sharedTextures;
}
function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : size[k] / 2);
      const n = normalize(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    bounds(part);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(s => row.short.includes(s));
  if (!key) throw Error(`Unknown nat036 species: ${row.name} / ${row.short}`);
  const c = SPECIES[key], wide = /넓게|넓어진/.test(row.name) || /-002-/.test(row.short);
  const rng = random(hash(key) ^ (wide ? 0x325E17 : 0xA691B2));
  const partsStart = allParts().length;
  const leafColor = tint(PALETTE.sage, c.leaf);
  const materials = [
    { name: `${key} mature green / radial veins`, color: rgba(leafColor), texture: 0 },
    { name: `${key} young leaf green`, color: rgba(tint(leafColor, [1.12, 1.06, .94])), texture: 0 },
    { name: `${key} curved petioles`, color: rgba(tint(leafColor, [.73, .83, .70])), texture: 1 },
    { name: `${key} outer petals`, color: rgba(c.flower), texture: 1 },
    { name: `${key} inner petals`, color: rgba(c.inner), texture: 1 },
    { name: `${key} golden pollen and seeds`, color: rgba(tint(PALETTE.butter, [1, c.cup ? 1.04 : .83, .32])), texture: 2 },
  ];

  const positions = wide
    ? [[-.34, -.17], [-.03, -.34], [.30, -.24], [.34, .16], [.03, .33], [-.32, .25], [-.03, .025]]
    : [[-.25, -.22], [.20, -.29], [.28, .15], [-.10, .33], [-.30, .10]];
  if (c.lotus) positions.push(...(wide ? [[-.12, -.11], [.13, .12]] : [[-.06, -.07], [.13, .11]]));
  const speciesRotation = (rng() - .5) * .6;
  for (let i = 0; i < positions.length; i++) {
    let [x, z] = positions[i];
    [x, z] = [x * Math.cos(speciesRotation) + z * Math.sin(speciesRotation), z * Math.cos(speciesRotation) - x * Math.sin(speciesRotation)];
    x += (rng() - .5) * .07; z += (rng() - .5) * .07;
    const radius = (.225 + rng() * .047) * (i === positions.length - 1 ? .88 : 1);
    const y = c.lotus ? [.12, .51, .31, .09, .46, .60, .38, .26, .56][i] + rng() * .025 : .016 + (i % 3) * .015;
    const angle = Math.atan2(x, z) + (rng() - .5) * .9;
    pad(i % 4 === 1 ? 1 : 0, x, y, z, radius, c.aspect * (.96 + rng() * .08), angle, c, rng() * TAU);
    stem(2, [x * .83, 0, z * .82], [x, y, z], c.lotus ? .007 : .0045, (rng() - .5) * .035);
  }

  const blooms = wide
    ? c.lotus ? [[-.26, -.10], [.24, -.08], [.015, .30]] : [[-.24, -.03], [.17, .09], [-.01, .28]]
    : [[-.17, .025], [.18, -.095]];
  for (let b = 0; b < blooms.length; b++) {
    let [x, z] = blooms[b]; x += (rng() - .5) * .075; z += (rng() - .5) * .09;
    const y = c.lotus ? wide ? [.66, .70, .62][b] : .65 + b * .045 : .085 + (b % 2) * .026;
    const r = c.radius * (b === 1 ? .86 : 1), rotation = rng() * TAU;
    stem(2, [x * .88, 0, z * .82], [x, y + .012, z], c.lotus ? .008 : .0055, (rng() - .5) * .045);
    for (let s = 0; s < (c.cup ? 3 : 4); s++) petal(1, x, y - .009, z, rotation + s * TAU / (c.cup ? 3 : 4), r * .67, r * .16, .013, true, .005);
    for (let layer = 0; layer < c.petals.length; layer++) {
      const count = c.petals[layer], len = r * (1 - layer * .23), lift = c.rise * (c.cup ? 1 : c.lotus ? .80 : .62) * (1 - layer * .18);
      for (let i = 0; i < count; i++) {
        const a = rotation + TAU * (i + (layer % 2) * .47) / count;
        petal(layer ? 4 : 3, x, y + layer * .007, z, a, len, r * c.petalWidth * (1 - layer * .18), lift, c.pointed, r * .08);
      }
    }
    const centerY = c.cup ? y + .056 : y + (c.lotus ? .050 : .041);
    orb(5, x, centerY, z, r * (c.cup ? .46 : .27), c.cup ? .006 : .008, r * (c.cup ? .46 : .27));
  }
  // One smaller, closed bud prevents the flowers from all reading as copies.
  const bx = wide ? .29 : -.04, bz = wide ? -.13 : -.23, by = c.lotus ? .54 : .077;
  stem(2, [bx * .85, 0, bz * .82], [bx, by, bz], .0045, .009);
  orb(3, bx, by + .025, bz, c.cup ? .020 : .022, .032, .022);
  for (let i = 0; i < 3; i++) petal(1, bx, by - .004, bz, i * TAU / 3, .027, .009, .045, true);

  const parts = allParts().slice(partsStart);
  fit(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`${row.short}: ${points} points exceeds 2500`);
  return { materials, textures: await textures(), bake: { strength: .30, far: .15, floor: false } };
}
