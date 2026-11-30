// Twelve submerged plant species, each with a compact and a spreading colony.
// Opaque, closed leaf meshes: no alpha cards, ground mats, labels, or impostors.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const scale = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const rgba = c => [...c.map(v => Math.max(0, Math.min(255, v)) / 255), 1];
// Chlorophyll shades of the shared sage palette; species vary warmth and depth.
const green = (r, g, b) => PALETTE.sage.map((v, k) => v * [r, g, b][k]);
function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const SPECIES = {
  'cabomba-furcata': { type: 'fan', color: green(.55, .75, .39), young: green(.73, .86, .41), stem: mix(PALETTE.clay, PALETTE.sage, .36), phase: .7 },
  'vallisneria-asiatica': { type: 'ribbon', color: green(.46, .76, .40), young: green(.63, .87, .43), twist: 1.6, width: .048, bend: .29, phase: .2 },
  'vallisneria-americana': { type: 'ribbon', color: green(.48, .69, .36), young: green(.67, .81, .42), twist: .48, width: .066, bend: .40, phase: 1.4 },
  'vallisneria-spiralis': { type: 'ribbon', color: green(.57, .78, .32), young: green(.73, .88, .38), twist: .18, width: .038, bend: .22, phase: 2.6 },
  'potamogeton-amplifolius': { type: 'broad', color: green(.54, .77, .36), young: green(.76, .88, .44), width: .112, length: .22, cup: .015, rise: .15, levels: 5, phase: 1.8 },
  'potamogeton-illinoensis': { type: 'lance', color: green(.42, .71, .37), young: green(.64, .84, .43), width: .073, length: .25, cup: .012, rise: .22, levels: 5, phase: .3 },
  'potamogeton-crispus': { type: 'curly', color: green(.66, .72, .32), young: green(.78, .81, .36), stem: mix(PALETTE.clay, PALETTE.sage, .48), width: .068, length: .23, cup: .009, rise: .12, levels: 5, phase: 2.2 },
  'potamogeton-perfoliatus': { type: 'clasp', color: green(.47, .76, .39), young: green(.66, .88, .48), width: .124, length: .18, cup: .014, rise: .17, levels: 5, phase: 3.4 },
  'potamogeton-pusillus': { type: 'fine', color: green(.54, .79, .32), young: green(.72, .90, .39), width: .018, length: .16, cup: .004, rise: .22, levels: 6, phase: 4.1 },
  'potamogeton-nodosus': { type: 'petiole', color: green(.48, .71, .31), young: green(.69, .84, .37), width: .108, length: .225, cup: .012, rise: .10, levels: 5, phase: 5.1 },
  'potamogeton-natans': { type: 'floating', color: green(.58, .77, .31), young: green(.77, .87, .42), width: .145, length: .19, cup: .009, rise: .03, levels: 5, phase: 3.0 },
  'potamogeton-gramineus': { type: 'mixed', color: green(.44, .77, .32), young: green(.65, .88, .39), width: .070, length: .22, cup: .009, rise: .20, levels: 5, phase: 5.8 },
};

function mesh(material, P, U, I) {
  const N = P.map(() => 0);
  for (let i = 0; i < I.length; i += 3) {
    const ids = I.slice(i, i + 3), p = ids.map(id => P.slice(id * 3, id * 3 + 3));
    const normal = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += normal[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const n = unit(N.slice(i, i + 3));
    N.splice(i, 3, ...n);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  part.box = bounds(P);
  allParts().push(part);
  return part;
}
function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

// Small round tapered internodes / petioles, with a convex four- or five-sided profile.
function stem(a, b, radius, material = 3, segments = 5) {
  const direction = unit(sub(b, a)), side = unit(cross(direction, Math.abs(direction[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), up = cross(direction, side);
  const P = [], U = [], I = [];
  for (let j = 0; j < 2; j++) for (let k = 0; k < segments; k++) {
    const angle = k * TAU / segments, r = radius * (j ? .78 : 1);
    P.push(...add(j ? b : a, add(scale(side, Math.cos(angle) * r), scale(up, Math.sin(angle) * r))));
    U.push(k / segments, j);
  }
  for (let k = 0; k < segments; k++) {
    const a = k, d = (k + 1) % segments, b = k + segments, c = d + segments;
    I.push(a, d, c, a, c, b);
  }
  for (let k = 1; k < segments - 1; k++) I.push(0, k + 1, k, segments, segments + k, segments + k + 1);
  return mesh(material, P, U, I);
}

// A softly folded, closed leaf with a raised midrib and a cupped lower surface.
// Curly leaves get real waved edges; floating leaves have a broad, rounded base.
function leaf(start, angle, length, width, { rise = .15, cup = .01, material = 0, type = 'broad', curl = 0, twist = 0, stations = 6 } = {}) {
  const P = [], U = [], I = [], heading = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
  for (let j = 0; j < stations; j++) {
    const t = j / (stations - 1);
    let outline = Math.pow(Math.sin(Math.PI * t), type === 'lance' || type === 'mixed' ? .95 : .66);
    if (type === 'clasp') outline = t === 0 ? .50 : Math.pow(Math.sin(Math.PI * Math.min(.99, .20 + t * .80)), .63);
    if (type === 'floating') outline = Math.pow(Math.sin(Math.PI * t), .50) * (1.07 - .23 * t);
    if (type === 'ribbon') outline = Math.pow(Math.sin(Math.PI * (.10 + .90 * t)), .32) * (1 - .28 * t);
    if (type === 'fine') outline = Math.pow(Math.sin(Math.PI * t), .70);
    outline = Math.max(.018, outline);
    const wave = type === 'curly' ? 1 + .12 * Math.sin(t * Math.PI * 7) : 1;
    const r = width * .5 * outline * wave;
    const fold = cup * Math.sin(Math.PI * t);
    const roll = twist * (t - .20), lateral = add(scale(side, Math.cos(roll)), [0, Math.sin(roll), 0]);
    const normal = unit(cross(lateral, heading));
    const at = add(start, add(scale(heading, length * t), [0, length * rise * t + curl * Math.sin(Math.PI * t) - length * .055 * t * t, 0]));
    const edgeWave = type === 'curly' ? Math.sin(t * Math.PI * 8) * width * .075 : 0;
    const thickness = Math.max(.0006, width * .025) * outline;
    const ring = [add(at, add(scale(lateral, -r), scale(normal, edgeWave))), add(at, scale(normal, fold + thickness)), add(at, add(scale(lateral, r), scale(normal, -edgeWave))), add(at, scale(normal, fold - thickness))];
    for (const p of ring) P.push(...p);
    U.push(0, t, .5, t, 1, t, .5, t);
  }
  for (let j = 0; j < stations - 1; j++) for (let k = 0; k < 4; k++) {
    const a = j * 4 + k, b = a + 4, d = j * 4 + (k + 1) % 4, c = d + 4;
    I.push(a, c, b, a, d, c);
  }
  I.push(0, 2, 1, 0, 3, 2);
  const e = (stations - 1) * 4;
  I.push(e, e + 1, e + 2, e, e + 2, e + 3);
  return mesh(material, P, U, I);
}

// Six-vertex rounded needle, thick enough to remain legible in a distant bed.
function finger(a, b, width, material) {
  const axis = unit(sub(b, a)), side = unit(cross(axis, [0, 1, 0])), normal = cross(side, axis), mid = mix(a, b, .48);
  const P = [...a, ...add(mid, scale(side, width)), ...add(mid, scale(normal, width * .35)), ...add(mid, scale(side, -width)), ...add(mid, scale(normal, -width * .35)), ...b];
  const I = [];
  for (let k = 0; k < 4; k++) { const q = k + 1, r = (k + 1) % 4 + 1; I.push(0, q, r, 5, r, q); }
  return mesh(material, P, [ .5, 0, 0, .5, .5, .5, 1, .5, .5, .5, .5, 1 ], I);
}

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - .5) * 46, 2));
      const veins = Math.exp(-Math.pow(Math.sin((v - Math.abs(u - .5) * .47) * Math.PI * 9) * 11, 2));
      const shade = .94 + midrib * .055 - veins * .055 - Math.pow(Math.abs(u - .5) * 2, 4) * .065 + (noise(u, v, 22, 317) - .5) * .025;
      return PALETTE.ivory.map(c => c * shade);
    }),
    texture(128, (u, v) => {
      const rib = Math.exp(-Math.pow((u - .5) * 38, 2));
      const stria = .5 + .5 * Math.cos(u * TAU * 7 + Math.sin(v * TAU) * .16);
      return PALETTE.ivory.map(c => c * (.91 + rib * .07 + stria * .035 + (noise(u, v, 16, 307) - .5) * .025));
    }),
    texture(128, (u, v) => {
      const node = Math.exp(-Math.pow(Math.sin(v * Math.PI * 4) * 17, 2));
      return PALETTE.ivory.map(c => c * (.92 - node * .09 + .035 * Math.sin(u * TAU * 5) + (noise(u, v, 24, 314) - .5) * .035));
    }),
  ]);
  return sharedTextures;
}

function rootlets(at, angle, material = 3) {
  // Tiny root necks and bent runners, never a supporting disc.
  for (let k = 0; k < 2; k++) {
    const a = angle + k * 2.4, end = add(at, [Math.cos(a) * .030, -.007, Math.sin(a) * .030]);
    stem(end, add(at, [0, .014, 0]), .004, material, 4);
  }
}

function ribbons(spec, wide, rng) {
  const count = wide ? 3 : 2, bladeCount = spec.width > .05 ? 9 : 10;
  for (let c = 0; c < count; c++) {
    const a = spec.phase + c * 2.39996, root = [(c - (count - 1) / 2) * (wide ? .25 : .31), .008, Math.sin(a) * .055];
    rootlets(root, a);
    for (let k = 0; k < bladeCount; k++) {
      const angle = a + k * TAU / bladeCount + (rng() - .5) * .23;
      const height = .44 + rng() * .26, spread = spec.bend * (.5 + rng() * .65);
      const blade = leaf(root, angle, spread, spec.width * (1.22 + rng() * .50), { type: 'ribbon', rise: height / spread, cup: .003, twist: spec.twist * (k % 2 ? 1 : -.7), curl: .030, material: k % 4 === 0 ? 1 : k % 5 === 0 ? 2 : 0, stations: 9 });
      // Shape the whole blade into a gentle aquatic arc instead of a rigid wedge.
      for (let j = 0; j < blade.positions.length; j += 3) {
        const t = blade.uvs[j / 3 * 2 + 1], bend = Math.pow(t, 1.65);
        blade.positions[j] = root[0] + (blade.positions[j] - root[0]) * (.36 + .64 * bend);
        blade.positions[j + 2] = root[2] + (blade.positions[j + 2] - root[2]) * (.36 + .64 * bend);
      }
      blade.box = bounds(blade.positions);
    }
  }
}

function fans(spec, wide, rng) {
  const count = wide ? 4 : 3;
  for (let c = 0; c < count; c++) {
    const angle = spec.phase + c * 2.39996, root = [Math.cos(angle) * (wide ? .17 : .12), .009, Math.sin(angle) * .12], height = .47 + rng() * .15;
    rootlets(root, angle);
    const tip = add(root, [Math.cos(angle + .7) * .052, height, Math.sin(angle + .7) * .05]);
    stem(root, tip, .0045);
    for (let j = 0; j < 4; j++) {
      const node = mix(root, tip, .16 + j * .23);
      for (let f = 0; f < 3; f++) {
        const a = angle + j * .72 + f * TAU / 3;
        const base = add(node, [Math.cos(a) * .026, .008, Math.sin(a) * .026]);
        stem(node, base, .0022, 3, 4);
        for (let k = 0; k < 6; k++) {
          const spread = (k / 5 - .5) * 1.9, d = a + spread;
          const length = (.095 + .045 * Math.sin(k / 5 * Math.PI)) * (.88 + rng() * .18) * (j === 3 ? .82 : 1);
          const end = add(base, [Math.cos(d) * length, .018 + Math.cos(spread) * .018, Math.sin(d) * length]);
          finger(base, end, .0057, j === 3 ? 1 : (k + j + c) % 7 === 0 ? 2 : 0);
        }
      }
    }
  }
}

function pondweed(spec, wide, rng) {
  const count = wide ? 5 : 4;
  for (let c = 0; c < count; c++) {
    const angle = spec.phase + c * 2.39996, radial = c === 0 ? .035 : wide ? .16 : .12;
    const root = [Math.cos(angle) * radial, .008, Math.sin(angle) * radial], height = .43 + rng() * .16;
    const lean = .035 + rng() * .045, tip = add(root, [Math.cos(angle + .7) * lean, height, Math.sin(angle + .7) * lean]);
    rootlets(root, angle);
    // Two internodes give each stalk a slight natural elbow.
    const elbow = add(mix(root, tip, .51), [Math.cos(angle - .7) * .014, 0, Math.sin(angle - .7) * .014]);
    stem(root, elbow, spec.type === 'fine' ? .003 : .0047);
    stem(elbow, tip, spec.type === 'fine' ? .0024 : .0038);
    for (let j = 0; j < spec.levels; j++) {
      const t = .15 + j * .77 / Math.max(1, spec.levels - 1), node = t < .51 ? mix(root, elbow, t / .51) : mix(elbow, tip, (t - .51) / .49);
      const leafAngle = angle + j * (spec.type === 'clasp' ? 2.40 : 2.72) + (rng() - .5) * .23;
      for (let side = 0; side < 2; side++) {
        const a = leafAngle + side * Math.PI + side * .20;
        let type = spec.type, length = spec.length * (.76 + rng() * .30) * (j === spec.levels - 1 ? .70 : 1), width = spec.width * (.85 + rng() * .28);
        if (type === 'mixed' && j < 2) { width *= .40; type = 'lance'; }
        if (type === 'petiole' && j < 2) { width *= .70; type = 'lance'; }
        if (type === 'floating' && j < 2) { width *= .66; length *= 1.12; type = 'lance'; }
        const petiole = spec.type === 'petiole' ? .047 : spec.type === 'floating' ? .045 : spec.type === 'clasp' || spec.type === 'curly' ? 0 : .013;
        const start = add(node, [Math.cos(a) * petiole, petiole * .35, Math.sin(a) * petiole]);
        if (petiole) stem(node, start, .0019, 3, 4);
        const material = j === spec.levels - 1 ? 1 : (c + j + side) % 5 === 0 ? 2 : 0;
        leaf(start, a, length, width, { type, rise: spec.rise + (rng() - .5) * .13, cup: spec.cup, curl: .008, material, stations: type === 'curly' ? 9 : type === 'fine' ? 4 : 6 });
      }
    }
    // Folded growing tip, a distinct small detail with no invented flowers.
    leaf(mix(root, tip, .96), angle + .6, .035, spec.width * .36, { rise: 1.0, cup: .003, material: 1, type: 'lance', stations: 4 });
    if ((spec.type === 'fine' || spec.type === 'mixed') && c % 2 === 0) {
      const branchAngle = angle + .95, fork = mix(root, tip, .36);
      const branchTip = add(fork, [Math.cos(branchAngle) * .075, height * .42, Math.sin(branchAngle) * .075]);
      stem(fork, branchTip, .0024, 3, 4);
      for (let j = 0; j < 3; j++) {
        const node = mix(fork, branchTip, .28 + j * .31);
        for (const side of [-1, 1]) leaf(node, branchAngle + side * (1.1 + j * .20), spec.length * .57, spec.width * (spec.type === 'fine' ? .80 : .63), { type: 'lance', rise: .28, cup: .003, material: j === 2 ? 1 : 0, stations: 4 });
      }
    }
  }
}

function fit(row) {
  const parts = allParts(), boxes = parts.map(p => bounds(p.positions));
  const lo = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k]))), hi = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const factors = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (part.positions[i + k] - (k === 1 ? lo[k] : (lo[k] + hi[k]) / 2)) * factors[k];
    }
    // Recompute normals after curved blades and exact anisotropic fitting.
    const P = part.positions, N = P.map(() => 0);
    for (let i = 0; i < part.indices.length; i += 3) {
      const ids = part.indices.slice(i, i + 3), q = ids.map(id => P.slice(id * 3, id * 3 + 3));
      const n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
      for (const id of ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
    }
    part.normals = [];
    for (let i = 0; i < N.length; i += 3) part.normals.push(...unit(N.slice(i, i + 3)));
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(k => row.short.includes(k));
  if (!key) throw Error(`nat020: unknown species ${row.short}`);
  const spec = SPECIES[key], wide = /넓게|퍼진/.test(row.name) || row.short.includes('-002-');
  const rng = random(`${key}:${wide ? 'spreading' : 'compact'}`);
  if (spec.type === 'ribbon') ribbons(spec, wide, rng);
  else if (spec.type === 'fan') fans(spec, wide, rng);
  else pondweed(spec, wide, rng);
  fit(row);
  const leafTexture = spec.type === 'ribbon' || spec.type === 'fine' || spec.type === 'fan' ? 1 : 0;
  return {
    materials: [
      { name: `${key} mature leaf`, texture: leafTexture, color: rgba(spec.color) },
      { name: `${key} fresh folded growth`, texture: leafTexture, color: rgba(spec.young) },
      { name: `${key} leaf shade`, texture: leafTexture, color: rgba(spec.color.map(v => v * .88)) },
      { name: `${key} nodes and petioles`, texture: 2, color: rgba(spec.stem || spec.color.map(v => v * .83)) },
    ],
    textures: await textures(),
  };
}
