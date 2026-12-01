// Twelve wetland grasses, two habits each. Closed opaque leaves, no alpha cards.
// Geometry is deliberately economical so beds of these remain inexpensive.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, b) => a.map((v, k) => v * (Array.isArray(b) ? b[k] : b));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const rgba = rgb => [...rgb.map(v => Math.max(0, Math.min(255, v)) / 255), 1];
const green = filter => mul(PALETTE.sage, filter);
const species = {
  'phragmites-australis': { tint: [.57, .74, .39], width: .064, length: .43, rise: .16, droop: .16, culms: 7, leaves: 5, lean: .09, type: 'plume', head: mix(PALETTE.brass, PALETTE.clay, .24), headLength: .26, headWidth: .07, phase: .35 },
  'phragmites-japonicus': { tint: [.43, .71, .28], width: .050, length: .48, rise: .13, droop: .22, culms: 8, leaves: 5, lean: .17, type: 'plume', head: mix(PALETTE.clay, PALETTE.lilac, .25), headLength: .22, headWidth: .063, phase: 1.5 },
  'phragmites-karka': { tint: [.35, .66, .29], width: .077, length: .47, rise: .19, droop: .12, culms: 7, leaves: 5, lean: .08, type: 'plume', head: mix(PALETTE.brass, PALETTE.clay, .48), headLength: .29, headWidth: .09, phase: 2.6 },
  'arundo-donax': { tint: [.50, .75, .35], width: .106, length: .51, rise: .23, droop: .19, culms: 6, leaves: 6, lean: .075, type: 'plume', head: mix(PALETTE.sand, PALETTE.brass, .6), headLength: .28, headWidth: .09, thick: 1.65, phase: .9 },
  'zizania-latifolia': { tint: [.42, .79, .25], width: .088, length: .49, rise: .28, droop: .16, culms: 7, leaves: 5, lean: .14, type: 'rice', head: mix(PALETTE.brass, PALETTE.sage, .32), headLength: .24, headWidth: .12, phase: 2 },
  'zizania-palustris': { tint: [.46, .68, .27], width: .058, length: .43, rise: .18, droop: .12, culms: 8, leaves: 4, lean: .105, type: 'rice', head: mix(PALETTE.brass, PALETTE.clay, .32), headLength: .29, headWidth: .10, phase: 3.8 },
  'panicum-hemitomon': { tint: [.44, .76, .29], width: .067, length: .38, rise: .23, droop: .08, culms: 8, leaves: 5, lean: .12, type: 'open', head: mix(PALETTE.brass, PALETTE.sage, .45), headLength: .20, headWidth: .10, phase: 4.6 },
  'panicum-repens': { tint: [.54, .78, .26], width: .056, length: .47, rise: .14, droop: .13, culms: 8, leaves: 4, lean: .23, type: 'open', head: mix(PALETTE.brass, PALETTE.clay, .35), headLength: .19, headWidth: .09, phase: 5.8 },
  'glyceria-maxima': { tint: [.48, .70, .28], width: .078, length: .48, rise: .22, droop: .22, culms: 7, leaves: 5, lean: .16, type: 'open', head: mix(PALETTE.brass, PALETTE.sage, .30), headLength: .27, headWidth: .14, phase: 1.9 },
  'glyceria-fluitans': { tint: [.34, .74, .27], width: .056, type: 'floating', phase: 2.9 },
  'phalaris-arundinacea': { tint: [.53, .79, .33], width: .081, length: .37, rise: .25, droop: .14, culms: 8, leaves: 5, lean: .09, type: 'spike', head: mix(PALETTE.brass, PALETTE.clay, .30), headLength: .17, headWidth: .035, phase: 3.4 },
  'hymenachne-amplexicaulis': { tint: [.31, .64, .25], width: .105, length: .35, rise: .21, droop: .11, culms: 7, leaves: 5, lean: .10, type: 'spike', head: mix(PALETTE.brass, PALETTE.sage, .47), headLength: .25, headWidth: .023, thick: 1.35, phase: 5.1 },
};

function randomFor(text) {
  let state = 2166136261;
  for (const ch of text) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => { state += 0x6d2b79f5; let t = state; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  return { min, max };
}

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), pts = ids.map(id => positions.slice(id * 3, id * 3 + 3));
    const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) normals[id * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...norm(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Variable elliptical sections support soft stalks, rice grains, and closed blades.
function sweep(material, points, widths, depths = widths, sides = 6, fixedSide = null, leafUV = false) {
  const P = [], U = [], I = [];
  for (let i = 0; i < points.length; i++) {
    const tangent = norm(sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)]));
    const a = fixedSide || norm(cross(tangent, Math.abs(tangent[2]) < .9 ? [0, 0, 1] : [0, 1, 0]));
    const b = norm(cross(tangent, a));
    for (let j = 0; j < sides; j++) {
      const angle = j * TAU / sides;
      P.push(...add(points[i], add(mul(a, Math.cos(angle) * widths[i]), mul(b, Math.sin(angle) * depths[i]))));
      U.push(leafUV ? (Math.cos(angle) + 1) / 2 : j / sides, i / (points.length - 1));
      if (i < points.length - 1) {
        const c = i * sides + j, d = i * sides + (j + 1) % sides;
        I.push(c, d, c + sides, d, d + sides, c + sides);
      }
    }
  }
  for (const end of [0, points.length - 1]) {
    const center = P.length / 3; P.push(...points[end]); U.push(.5, end ? 1 : 0);
    for (let j = 0; j < sides; j++) {
      const a = end * sides + j, b = end * sides + (j + 1) % sides;
      I.push(...(end ? [center, a, b] : [center, b, a]));
    }
  }
  return mesh(material, P, U, I);
}

function stick(material, a, b, radius, taper = .72, sides = 5) {
  return sweep(material, [a, b], [radius, radius * taper], undefined, sides);
}

function grain(material, a, b, width, sides = 5) {
  return sweep(material, [a, mix(a, b, .20), mix(a, b, .69), b], [width * .12, width, width * .72, width * .10], undefined, sides);
}

function leaf(material, base, angle, length, width, rise, droop, twist = 0) {
  const ts = [0, .14, .30, .50, .70, .87, 1];
  const profile = [.045, .55, .91, 1, .76, .36, .025];
  const points = ts.map(t => add(base, [Math.cos(angle + twist * t) * length * t, rise * Math.sin(t * Math.PI * .83) - droop * t * t, Math.sin(angle + twist * t) * length * t]));
  const widths = profile.map(t => width * .5 * t);
  return sweep(material, points, widths, widths.map(w => Math.max(width * .012, w * .15)), 4, [-Math.sin(angle), 0, Math.cos(angle)], true);
}

function head(c, base, size, angle, rand, headIndex) {
  const length = c.headLength * size, width = c.headWidth * size;
  const tip = add(base, [Math.cos(angle) * length * .15, length, Math.sin(angle) * length * .15]);
  stick(3, base, tip, .0036 * size);
  if (c.type === 'spike') {
    // Narrow cylindrical heads, not reed fans: little alternating grain lobes.
    grain(headIndex % 2 ? 5 : 4, base, tip, width, 7);
    for (let i = 0; i < 6; i++) {
      const t = .15 + i * .115, a = angle + i * 2.4;
      const at = add(mix(base, tip, t), [Math.cos(a) * width * .8, 0, Math.sin(a) * width * .8]);
      grain(i % 3 ? 4 : 5, at, add(at, [Math.cos(a) * width * .3, length * .13, Math.sin(a) * width * .3]), width * .38, 4);
    }
    return;
  }
  if (c.type === 'plume') {
    // A continuous soft plume carries overlapping tufts, rather than oat grains.
    const ts = [0, .10, .25, .45, .65, .82, 1];
    const profile = [.06, .50, .76, .70, .54, .30, .025];
    sweep(4, ts.map(t => mix(base, tip, t)), profile.map(r => r * width), profile.map(r => r * width * .80), 7);
    for (let i = 0; i < 8; i++) {
      const t = .10 + i * .095, a = angle + i * 2.39996;
      const at = mix(base, tip, t), radius = width * (.12 + .57 * Math.sin(t * Math.PI));
      const end = add(at, [Math.cos(a) * radius, length * (.18 + rand() * .055), Math.sin(a) * radius]);
      grain(i % 4 ? 4 : 5, mix(at, end, .10), end, width * (.25 + rand() * .045), 5);
    }
    return;
  }
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = .12 + i / tiers * .75, a = angle + i * 2.39996;
    const start = mix(base, tip, t);
    const radius = width * (1 - t) * 1.20 * (.85 + rand() * .3);
    const end = add(start, [Math.cos(a) * radius, length * (c.type === 'rice' ? .09 : .13), Math.sin(a) * radius]);
    stick(3, start, end, .0017 * size, .55, 4);
    // Forked, airy panicles with actual opaque grains at the branch ends.
    for (let j = 0; j < 2; j++) {
      let p = mix(start, end, .56 + j * .42);
      if (j === 0) {
        const fork = add(p, [Math.cos(a + .95) * width * .28, length * .09, Math.sin(a + .95) * width * .28]);
        stick(3, p, fork, .00125 * size, .62, 3);
        p = fork;
      }
      const q = add(p, [Math.cos(a + j * .65) * width * .16, length * (.12 + j * .055), Math.sin(a + j * .65) * width * .16]);
      grain((i + j) % 4 ? 4 : 5, p, q, width * (c.type === 'rice' ? .065 : .060), 3);
    }
  }
}

function upright(c, spread, rand) {
  const count = c.culms + (spread ? 2 : 0), stalks = [];
  for (let i = 0; i < count; i++) {
    const angle = c.phase + i * 2.39996 + rand() * .27;
    const r = i === 0 ? .018 : (.13 + rand() * .10) * (spread ? 1.42 : 1);
    const cluster = spread ? (i % 3 - 1) * .11 : 0;
    const base = [Math.cos(angle) * r + cluster, 0, Math.sin(angle) * r * (spread ? .86 : .76)];
    const height = i === 0 ? 1 : .73 + rand() * .23;
    const lean = c.lean * (.55 + rand() * .6) * (spread ? 1.25 : 1);
    const at = t => add(base, [Math.cos(angle) * lean * t * t, height * t, Math.sin(angle) * lean * t * t]);
    const radius = .0064 * (c.thick || 1) * (.85 + rand() * .26);
    sweep(3, [0, .22, .45, .67, .86, 1].map(at), [1, 1, .94, .86, .76, .50].map(v => v * radius), undefined, 6);
    // Raised nodes and overlapping lower leaf sheaths remain readable close up.
    for (const t of [.22, .45]) {
      const p = at(t), q = at(t + .011);
      stick(6, p, q, radius * 1.28, .95, 6);
    }
    const side = c.phase + i * 2.1 + rand() * .7;
    for (let j = 0; j < c.leaves; j++) {
      const t = .20 + j * (.57 / (c.leaves - 1));
      const length = c.length * (.75 + rand() * .35) * (1 - j * .055);
      const a = side + j * 2.62 + (i % 2) * .55;
      leaf((i + j) % 5 === 0 ? 2 : (i + j) % 3 === 0 ? 1 : 0, at(t), a, length, c.width * (.8 + rand() * .30), c.rise * (.75 + rand() * .3), c.droop * (.7 + rand() * .35), (rand() - .5) * .32);
    }
    stalks.push({ at, height, side });
    if (i < Math.min(count - 1, spread ? 6 : 5)) head(c, at(.98), .82 + height * .18, angle + .45, rand, i);
  }
  // A live lower skirt fills the clump without a ground disc or a false canopy.
  for (let i = 0; i < (spread ? 10 : 8); i++) {
    const a = c.phase + i * 2.39996 + rand() * .3;
    const stem = stalks[i % stalks.length];
    leaf(i % 3 ? 0 : 2, stem.at(.025 + rand() * .08), a, c.length * (.72 + rand() * .25), c.width * .82, c.rise * 1.20, c.droop * .45, (rand() - .5) * .35);
  }
}

function floating(c, spread, rand) {
  // Prostrate parallel culms and undulating, linear floating blades: y stays low.
  const count = spread ? 7 : 5;
  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * (spread ? .063 : .057);
    const phase = c.phase + rand() * 1.2;
    const points = Array.from({ length: 7 }, (_, j) => {
      const t = j / 6;
      return [-.48 + t * (.90 + rand() * .07), .012 + .018 * Math.sin(t * Math.PI) ** 2, z + Math.sin(t * TAU + phase) * .023];
    });
    sweep(3, points, points.map(() => .004), undefined, 5);
    // Long rounded narrow leaves depart along the runner, rather than a mat.
    for (let j = 0; j < 3; j++) {
      const p = points[j + 1], sign = (i + j) % 2 ? 1 : -1;
      leaf((i + j) % 4 ? 0 : 2, p, sign * (.13 + rand() * .26), .26 + rand() * .12, c.width * (.68 + rand() * .28), .030 + rand() * .025, .018, sign * .13);
      stick(6, add(p, [-.007, 0, 0]), add(p, [.007, 0, 0]), .005, 1, 5);
    }
    leaf(i % 3 ? 0 : 1, points[0], Math.PI + .13 * Math.sin(phase), .15 + rand() * .07, c.width * .7, .023, .013);
  }
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-(((u - .5) / .018) ** 2)), edge = Math.abs(u - .5) * 2;
      const veins = Math.cos(u * TAU * 9 + Math.sin(v * TAU) * .16) * .014;
      const grain = Math.sin(u * 97 + v * 173) * Math.sin(v * 211) * .006;
      return mul(PALETTE.ivory, .91 + rib * .075 - edge * .027 + veins + grain);
    }),
    texture(128, (u, v) => {
      const fiber = Math.sin(u * TAU * 13 + Math.sin(v * TAU) * .45) * .022;
      const speckle = Math.sin(u * 193 + v * 83) * Math.sin(v * 181 - u * 41) * .016;
      return mul(PALETTE.ivory, .93 + fiber + speckle);
    }),
  ]);
  return sharedTextures;
}

function fit(row, start) {
  const parts = allParts().slice(start), boxes = parts.map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k]))), max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = norm(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const key = Object.keys(species).find(key => row.short.includes(key));
  if (!key) throw new Error(`Unknown nat048 species: ${row.name} (${row.short})`);
  const c = species[key], spread = /넓게|넓어진/.test(row.name) || /-002-v1$/.test(row.short);
  const rand = randomFor(`${key}:${spread ? 'spreading' : 'compact'}`), start = allParts().length;
  if (c.type === 'floating') floating(c, spread, rand); else upright(c, spread, rand);
  fit(row, start);
  const base = green(c.tint), stem = mix(base, PALETTE.brass, .14), seed = c.head || PALETTE.brass;
  return {
    materials: [
      { name: `${key} mature parallel-veined green blades`, texture: 0, color: rgba(base) },
      { name: `${key} shaded green blades`, texture: 0, color: rgba(mul(base, [.82, .88, .78])) },
      { name: `${key} fresh blade tips`, texture: 0, color: rgba(mul(base, [1.08, 1.07, .96])) },
      { name: `${key} fibrous jointed culms and panicle twigs`, texture: 1, color: rgba(stem) },
      { name: `${key} seed head`, texture: 1, color: rgba(seed) },
      { name: `${key} shaded ripe spikelets`, texture: 1, color: rgba(mul(seed, [.85, .83, .78])) },
      { name: `${key} raised green leaf-sheath collars`, texture: 1, color: rgba(mix(base, PALETTE.brass, .25)) },
    ],
    textures: await textures(),
    bake: { rays: 32, far: Math.min(.11, row.h * .09), strength: .25 },
  };
}
