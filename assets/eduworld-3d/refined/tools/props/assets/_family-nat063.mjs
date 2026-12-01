// Woody groundcovers: sealed low-poly leaves and sprays, shared opaque atlases,
// species-seeded growth, and exact catalogue bounds. No alpha cards or ground pads.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const tint = (color, factors) => color.map((value, i) => value * factors[i]);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const normalize = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, t) => a.map(v => v * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function hash(text) { let n = 2166136261; for (const char of text) n = Math.imul(n ^ char.charCodeAt(0), 16777619); return n >>> 0; }
function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Greens are saturated natural shades derived from the house palette; avoid
// using unmodified pastel sage/mint, which turns nearly white in room lighting.
const SPECIES = [
  { key: 'hedera-helix', match: /서양송악|아이비/, shape: 'ivy', tile: 0, green: tint(P.sage, [.36, .59, .31]), branches: 7, nodes: 5, leaf: .175, ratio: .91, rise: .17, bend: .45, alternate: true },
  { key: 'euonymus-fortunei', match: /줄사철/, shape: 'oval', tile: 1, green: tint(P.sage, [.50, .70, .30]), branches: 8, nodes: 5, leaf: .134, ratio: .68, rise: .25, bend: -.25, flower: 1, fruit: 2 },
  { key: 'cotoneaster-dammeri', match: /크리핑코토/, shape: 'round', tile: 2, green: tint(P.sage, [.40, .64, .32]), branches: 7, nodes: 5, leaf: .139, ratio: .80, rise: .20, bend: .30, flower: 1, fruit: 3, alternate: true },
  { key: 'cotoneaster-microphyllus', match: /왜성코토/, shape: 'oval', tile: 3, green: tint(P.sage, [.37, .57, .30]), branches: 9, nodes: 5, leaf: .105, ratio: .62, rise: .26, bend: -.38, flower: 1, fruit: 3, alternate: true },
  { key: 'cotoneaster-horizontalis', match: /수평코토/, shape: 'round', tile: 4, green: tint(P.sage, [.50, .65, .25]), branches: 6, nodes: 5, leaf: .111, ratio: .91, rise: .23, bend: .12, flower: 2, fruit: 3, herringbone: true, alternate: true },
  { key: 'juniperus-horizontalis', match: /호리존탈리스/, shape: 'scale', tile: 5, green: tint(P.teal, [.40, .66, .43]), branches: 7, nodes: 4, leaf: .190, ratio: .62, rise: .22, bend: .40, conifer: true },
  { key: 'juniperus-procumbens-nana', match: /왜성향나무/, shape: 'needle', tile: 6, green: tint(P.sage, [.37, .64, .40]), branches: 8, nodes: 4, leaf: .169, ratio: .75, rise: .27, bend: -.28, conifer: true },
  { key: 'juniperus-sabina', match: /포복향나무/, shape: 'scale', tile: 7, green: tint(P.sage, [.37, .60, .23]), branches: 6, nodes: 5, leaf: .202, ratio: .50, rise: .21, bend: -.48, conifer: true },
  { key: 'microbiota-decussata', match: /미크로비오타/, shape: 'fan', tile: 8, green: tint(P.sage, [.61, .68, .29]), branches: 7, nodes: 4, leaf: .187, ratio: .86, rise: .19, bend: .24, conifer: true },
  { key: 'lonicera-pileata', match: /왜성인동/, shape: 'lance', tile: 9, green: tint(P.sage, [.43, .69, .25]), branches: 8, nodes: 5, leaf: .136, ratio: .48, rise: .22, bend: -.15, flower: 0, fruit: 4 },
  { key: 'salvia-rosmarinus-prostrate', match: /로즈마리/, shape: 'linear', tile: 10, green: tint(P.sage, [.37, .61, .29]), branches: 7, nodes: 5, leaf: .144, ratio: .13, rise: .26, bend: .30, flower: 5, rosemary: true },
];

let sharedTextures;
async function atlases() {
  if (sharedTextures) return sharedTextures;
  // Four reusable surface patterns. Species colour comes from palette-derived
  // material tints, leaving 64 pixels per leaf/spray instead of 32.
  const leaf = await texture(128, (u, v) => {
    const index = Math.floor(v * 2) * 2 + Math.floor(u * 2), x = (u * 2) % 1, y = (v * 2) % 1;
    const distance = Math.abs(x - .5), edge = Math.pow(distance * 2, 3);
    const midrib = Math.exp(-Math.pow((x - .5) / .014, 2));
    const phase = index === 0 ? y * 5.5 - distance * 3.8 : index === 1 ? y * 11 - distance * 4 : index === 2 ? y * 9 + distance * 5 : y * 7 - distance * 7;
    const vein = Math.pow(Math.max(0, Math.cos(phase * TAU)), index === 0 ? 28 : 10);
    const shade = .86 + .09 * Math.sin(y * Math.PI) - .09 * edge + .16 * midrib + vein * (index === 0 ? .055 : .11);
    return [255 * shade, 255 * shade, 255 * shade];
  }, { png: true });
  const bark = await texture(128, (u, v) => {
    const grain = Math.pow(Math.max(0, Math.sin(u * 13 * TAU + Math.sin(v * 12) * .5)), 16);
    const node = Math.exp(-Math.pow(Math.sin(v * 5 * Math.PI) / .07, 2)) * .07;
    return WOODS.walnut.base.map(c => c * (.80 + .05 * Math.sin(v * 21 + u * 11) - .11 * grain - node));
  }, { png: true });
  const floralColors = [mix(P.cream, P.butter, .28), mix(P.ivory, P.blush, .15), tint(P.blush, [1, .69, .78]), tint(P.clay, [1, .33, .40]), tint(P.lilac, [.45, .30, .64]), tint(P.sky, [.47, .60, 1.04]), mix(P.sky, P.lilac, .34), P.brass];
  const flowers = await texture(128, (u, v) => {
    const col = Math.floor(u * 4), row = Math.floor(v * 2), x = (u * 4) % 1 - .5, y = (v * 2) % 1 - .5, r = Math.hypot(x, y), tile = row * 4 + col;
    let color = floralColors[tile];
    if ((tile < 3 || tile === 5 || tile === 6) && r < .095) color = P.brass;
    const dotted = r < .21 && Math.sin(x * 92) * Math.sin(y * 92) > .6;
    const shade = 1.03 - .12 * r + (dotted ? -.12 : 0);
    return color.map(c => c * shade);
  }, { png: true });
  sharedTextures = [leaf, bark, flowers];
  return sharedTextures;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  return { min, max };
}
function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}
function tileUv(tile, u, v, rows = 4, columns = 4) {
  return [((tile % columns) + .025 + .95 * u) / columns, (Math.floor(tile / columns) + .025 + .95 * v) / rows];
}

// Four-sided tapered twigs, including closed ends; 10 points each.
function twig(a, b, radius, endRadius = radius * .61) {
  const along = normalize(b.map((v, i) => v - a[i]));
  const right = normalize(cross(along, Math.abs(along[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
  const up = cross(right, along), positions = [], normals = [], uvs = [], indices = [];
  for (let end = 0; end < 2; end++) for (let j = 0; j < 4; j++) {
    const angle = j / 4 * TAU, normal = add(mul(right, Math.cos(angle)), mul(up, Math.sin(angle)));
    positions.push(...add(end ? b : a, mul(normal, end ? endRadius : radius)));
    normals.push(...normal); uvs.push(j / 4, end * 1.6);
  }
  positions.push(...a, ...b); normals.push(...mul(along, -1), ...along); uvs.push(.5, 0, .5, 1);
  for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; indices.push(j, k, 4 + j, k, 4 + k, 4 + j, 8, k, j, 9, 4 + j, 4 + k); }
  for (let j = 0; j < indices.length; j += 3) [indices[j + 1], indices[j + 2]] = [indices[j + 2], indices[j + 1]];
  return mesh(1, positions, normals, uvs, indices);
}

function outline(shape) {
  if (shape === 'ivy') return [[0, -.49], [.25, -.31], [.46, -.39], [.34, -.08], [.49, .11], [.19, .20], [0, .53], [-.19, .20], [-.49, .11], [-.34, -.08], [-.46, -.39], [-.25, -.31]];
  if (shape === 'needle') return [[0, -.53], [.16, -.32], [.43, -.22], [.21, -.08], [.46, .06], [.15, .20], [0, .55], [-.15, .20], [-.46, .06], [-.21, -.08], [-.43, -.22], [-.16, -.32]];
  if (shape === 'fan' || shape === 'scale') {
    const o = [[0, -.5]];
    for (let j = 0; j < 3; j++) { const y = -.30 + j * .29, width = shape === 'fan' ? .46 - j * .055 : .44 - j * .115; o.push([width * .6, y - .08], [width, y + .04]); }
    o.push([0, .55]);
    for (let j = 2; j >= 0; j--) { const y = -.30 + j * .29, width = shape === 'fan' ? .46 - j * .055 : .44 - j * .115; o.push([-width, y + .04], [-width * .6, y - .08]); }
    return o;
  }
  if (shape === 'linear') return [[0, -.5], [.43, -.25], [.43, .28], [0, .52], [-.43, .28], [-.43, -.25]];
  return Array.from({ length: 8 }, (_, j) => { const a = j / 8 * TAU; return [Math.sin(a) * .5, -Math.cos(a) * .5]; });
}

// A sealed gently domed leaf/spray: its silhouette is actual geometry on both sides.
function leaf(s, base, angle, length, width, lift, shade, material = 0, customOutline, floralTile) {
  const o = customOutline || outline(s.shape), n = o.length, positions = [], normals = [], uvs = [], indices = [];
  const forward = normalize([Math.sin(angle), lift, Math.cos(angle)]), right = [Math.cos(angle), 0, -Math.sin(angle)], up = normalize(cross(forward, right));
  const bulge = length * (s.conifer ? .115 : material === 2 ? .075 : .045);
  const surface = s.shape === 'fan' ? 3 : s.shape === 'needle' || s.rosemary ? 1 : s.conifer ? 2 : 0;
  const tile = floralTile ?? surface;
  const uvAt = (x, z) => material === 2 ? tileUv(tile, x + .5, .5 - z, 2) : tileUv(tile, x + .5, .5 - z, 2, 2);
  for (const [x, z] of o) {
    positions.push(...add(base, add(mul(right, x * width), mul(forward, z * length))));
    normals.push(...normalize(add(mul(up, .85), add(mul(right, x * .32), mul(forward, z * .22)))));
    uvs.push(...uvAt(x, z));
  }
  positions.push(...add(base, mul(up, bulge)), ...add(base, mul(up, -bulge * .45)));
  normals.push(...up, ...mul(up, -1)); uvs.push(...uvAt(0, 0), ...uvAt(0, 0));
  const area = o.reduce((sum, p, j) => sum + p[0] * o[(j + 1) % n][1] - p[1] * o[(j + 1) % n][0], 0);
  for (let j = 0; j < n; j++) { const k = (j + 1) % n; indices.push(...(area > 0 ? [n, k, j, n + 1, j, k] : [n, j, k, n + 1, k, j])); }
  const part = mesh(material, positions, normals, uvs, indices);
  // Per-leaf tone is included in UV atlas selection/material factors below.
  if (material === 0 && shade < .33) part.material = 3;
  if (material === 0 && shade > .80) part.material = 4;
  return part;
}

function flower(s, at, radius, tile, angle, rng) {
  const o = Array.from({ length: 15 }, (_, j) => { const a = j / 15 * TAU, r = .5 * (j % 3 === 1 ? 1 : .79); return [Math.sin(a) * r, Math.cos(a) * r]; });
  const dummy = { ...s, conifer: false };
  leaf(dummy, at, angle, radius * 2, radius * 2, .08 + rng() * .3, .5, 2, o, tile);
}
function berry(s, at, r, tile) {
  const o = Array.from({ length: 8 }, (_, j) => [Math.sin(j / 8 * TAU) * .5, Math.cos(j / 8 * TAU) * .5]);
  const berryShape = { ...s, conifer: true };
  leaf(berryShape, at, 0, r * 2, r * 2, .3, .5, 2, o, tile);
}

function broadleaf(s, rng, wide) {
  const root = [wide ? -.07 : .01, .012, wide ? .04 : -.025], branchCount = s.branches + (wide ? 1 : 0);
  twig([root[0], -.008, root[2]], [root[0] + .004, .065, root[2] - .005], .014, .009);
  for (let b = 0; b < branchCount; b++) {
    const angle = b / branchCount * TAU + (rng() - .5) * .43 + .4, span = .32 + rng() * .11;
    const reach = wide && b < 3 ? 1.17 : 1, rise = s.rise * (.56 + rng() * .44), bend = s.bend * (.6 + rng() * .6);
    let previous = root;
    for (let j = 1; j <= s.nodes; j++) {
      const t = j / s.nodes, a = angle + bend * t, at = [root[0] + Math.sin(a) * span * t * reach, .032 + Math.sin(t * Math.PI * .67) * rise, root[2] + Math.cos(a) * span * t];
      if (j === 1 || j === 3 || j === s.nodes) { twig(previous, at, .0078 * (1 - t * .57), .0033); previous = at; }
      const count = s.alternate ? 1 : 2;
      for (let side = 0; side < count; side++) {
        const sign = count === 1 ? (j % 2 ? 1 : -1) : side ? 1 : -1;
        const la = a + sign * (s.herringbone ? 1.17 : .79 + rng() * .45);
       // Keep individual leaves small enough to expose the branching habit;
       // the catalog footprint comes from the airy twig network, not foliage blobs.
       const length = s.leaf * (.78 + rng() * .39) * .58 * (wide ? .94 : 1);
        const petiole = [at[0] + Math.sin(la) * length * .18, at[1] + .003, at[2] + Math.cos(la) * length * .18];
        if (!s.herringbone && j % 2 === 0) twig(at, [at[0] + Math.sin(la) * length * .65, at[1] + .013, at[2] + Math.cos(la) * length * .65], .0023, .0013);
        const center = [petiole[0] + Math.sin(la) * length * .32, petiole[1] + .010, petiole[2] + Math.cos(la) * length * .32];
        leaf(s, center, la, length, length * s.ratio, .06 + rng() * .38, rng());
        if (s.alternate) leaf(s, [at[0] + Math.sin(la + 2) * length * .27, at[1] - .020, at[2] + Math.cos(la + 2) * length * .27], la + 2, length * .83, length * s.ratio * .87, .13, rng());
        if (s.herringbone) {
          const end = [at[0] + Math.sin(la) * length * 1.2, at[1] + .016, at[2] + Math.cos(la) * length * 1.2];
          twig(at, end, .0022, .001);
          leaf(s, end, la + sign * .55, length * .8, length * s.ratio * .82, .12, rng());
        }
      }
      if (s.flower !== undefined && j >= s.nodes - 2) {
        const offset = [at[0] + Math.sin(a + 1.4) * .043, at[1] + .044, at[2] + Math.cos(a + 1.4) * .043];
        flower(s, offset, .029 + rng() * .006, s.flower, a, rng);
        if (s.fruit !== undefined && j === s.nodes) berry(s, [offset[0] - .032, offset[1] - .006, offset[2] + .023], .012, s.fruit);
      }
    }
  }
}

function conifer(s, rng, wide) {
  const root = [wide ? -.065 : 0, .02, -.01], count = s.branches + (wide ? 1 : 0);
  twig([root[0], -.008, root[2]], add(root, [0, .04, 0]), .019, .011);
  for (let b = 0; b < count; b++) {
    const angle = b / count * TAU + (rng() - .5) * .35, span = .34 + rng() * .10, rise = s.rise * (.60 + rng() * .40);
    let prev = root;
    for (let j = 1; j <= s.nodes; j++) {
      const t = j / s.nodes, a = angle + s.bend * t, at = [root[0] + Math.sin(a) * span * t * (wide && b < 3 ? 1.16 : 1), .025 + rise * Math.sin(t * Math.PI * .63), root[2] + Math.cos(a) * span * t];
      twig(prev, at, .008 * (1 - t * .65), .0025); prev = at;
       for (const sign of [-1, 1]) {
         const la = a + sign * (s.shape === 'fan' ? .81 : .68), length = s.leaf * (.79 + rng() * .28) * .58;
        const center = add(at, [Math.sin(la) * length * .29, .014, Math.cos(la) * length * .29]);
        leaf(s, center, la, length, length * s.ratio, .23 + rng() * .45, rng());
      }
      leaf(s, add(at, [Math.sin(a) * .024, .018, Math.cos(a) * .024]), a, s.leaf * .85, s.leaf * s.ratio * .67, .42, rng());
    }
  }
}

function rosemary(s, rng) {
  const root = [0, .015, 0];
  twig([0, -.008, 0], [0, .065, 0], .012, .007);
  for (let b = 0; b < s.branches; b++) {
    const angle = b / s.branches * TAU + (rng() - .5) * .4, span = .30 + rng() * .13, rise = .17 + rng() * .12;
    let previous = root;
    for (let j = 1; j <= 5; j++) {
      const t = j / 5, a = angle + .32 * t, at = [Math.sin(a) * span * t, .02 + Math.sin(t * 1.4) * rise, Math.cos(a) * span * t];
      twig(previous, at, .0058 * (1 - .55 * t), .0022); previous = at;
       for (const sign of [-1, 1]) for (let layer = 0; layer < 2; layer++) {
         const la = a + sign * (.7 + layer * .43), length = s.leaf * (.70 + rng() * .22) * .58;
        leaf(s, add(at, [Math.sin(la) * length * .35, layer * .009, Math.cos(la) * length * .35]), la, length, length * s.ratio * 1.55, .28 + layer * .45, rng());
      }
      if (j >= 3) {
        const pos = add(at, [Math.sin(a + 1.4) * .028, .028, Math.cos(a + 1.4) * .028]);
        flower(s, pos, .052, 5, a, rng);
        if (j >= 4) flower(s, add(pos, [.014, .035, -.009]), .034, 6, a + .6, rng);
      }
    }
  }
}

function fitToCatalog(parts, row) {
  const boxes = parts.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k]))), max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const normal = normalize(part.normals.slice(i, i + 3).map((n, k) => n / scale[k]));
      part.normals.splice(i, 3, ...normal);
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const s = SPECIES.find(s => s.match.test(row.name));
  if (!s) throw Error('Unrecognized nat063 species: ' + row.name + ' / ' + row.short);
  const wide = /넓게|비대칭/.test(row.name), rng = random(hash(s.key) ^ (wide ? 0x7e6a3b21 : 0x39a4c65d));
  const first = allParts().length;
  if (s.rosemary) rosemary(s, rng);
  else if (s.conifer) conifer(s, rng, wide);
  else broadleaf(s, rng, wide);
  const parts = allParts().slice(first);
  fitToCatalog(parts, row);
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat063 geometry budget exceeded: ${row.short} ${points}`);
  const green = s.green.map(c => Math.pow(Math.min(255, c * 1.10) / 255, 2.2));
  const leafTint = factors => [...green.map((c, i) => c * factors[i]), 1];
  return {
    materials: [
      { name: s.key + '-veined-green', texture: 0, color: leafTint([1, 1, 1]) },
      { name: 'shared-soft-walnut-twigs', texture: 1 },
      { name: s.key + '-flowers-and-fruit', texture: 2 },
      { name: s.key + '-deep-green', texture: 0, color: leafTint([.83, .91, .83]) },
      { name: s.key + '-new-growth', texture: 0, color: leafTint([1, 1, .90]) },
    ],
    textures: await atlases(),
    bake: { rays: 24, far: Math.max(.025, row.h * .25), strength: .27 },
  };
}
