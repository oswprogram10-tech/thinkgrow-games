// Twelve turf grasses, each in an open four-crown or spreading colony.
// All leaves/bracts are closed opaque meshes; no cutout cards or ground patches.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, n) => a.map((v) => v * n);
const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const mix = (a, b, t) => lerp(a, b, t);

// Multipliers of PALETTE.sage, retaining natural chlorophyll colour rather
// than mixing green with white. Species identity seeds both crowns and blades.
const SPECIES = {
  'poa-pratensis': { tint: [.48, .74, .52], leaf: .019, rise: .62, reach: .145, bow: .17, blades: 10, head: 'pyramid', heads: 4, spread: .14, turn: .31 },
  'poa-trivialis': { tint: [.58, .81, .40], leaf: .017, rise: .65, reach: .17, bow: .24, blades: 10, head: 'open', heads: 4, spread: .17, turn: .91 },
  'poa-annua': { tint: [.61, .83, .44], leaf: .024, rise: .54, reach: .17, bow: .23, blades: 10, head: 'compact', heads: 4, spread: .11, turn: 1.57 },
  'agrostis-stolonifera': { tint: [.46, .74, .41], leaf: .014, rise: .89, reach: .195, bow: .32, blades: 11, runner: true, turn: 2.03 },
  'agrostis-capillaris': { tint: [.54, .73, .45], leaf: .012, rise: .64, reach: .16, bow: .27, blades: 10, head: 'mist', heads: 4, spread: .19, turn: 2.71 },
  'zoysia-japonica': { tint: [.53, .76, .31], leaf: .023, rise: .91, reach: .14, bow: .10, blades: 11, turn: .61 },
  'zoysia-matrella': { tint: [.43, .68, .34], leaf: .015, rise: .88, reach: .135, bow: .12, blades: 12, turn: 1.31 },
  'zoysia-pacifica': { tint: [.42, .69, .43], leaf: .011, rise: .85, reach: .18, bow: .18, blades: 12, turn: 2.31 },
  'cynodon-dactylon': { tint: [.49, .75, .38], leaf: .017, rise: .67, reach: .16, bow: .16, blades: 12, head: 'fingers', heads: 4, crowns: 2, runner: true, turn: .17 },
  'bouteloua-dactyloides': { tint: [.59, .75, .47], leaf: .021, rise: .86, reach: .20, bow: .38, blades: 11, curl: .35, turn: 1.91 },
  'eremochloa-ophiuroides': { tint: [.66, .81, .34], leaf: .028, rise: .86, reach: .185, bow: .18, blades: 10, runner: true, opposite: true, turn: 2.91 },
  'stenotaphrum-secundatum': { tint: [.42, .70, .37], leaf: .034, rise: .87, reach: .21, bow: .25, blades: 10, runner: true, opposite: true, blunt: true, turn: .76 },
};

function random(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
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

// Ring loft with smooth elliptical normals. Six stations make a soft leaf arc;
// a seed uses two rings with separately positioned rounded endpoint vertices.
function loft(material, centers, widths, depths, sideHint, uvOffset = 0, tips = null) {
  const positions = [], normals = [], uvs = [], indices = [];
  const rings = centers.length;
  const tangents = centers.map((_, i) => unit(sub(centers[Math.min(rings - 1, i + 1)], centers[Math.max(0, i - 1)])));
  for (let i = 0; i < rings; i++) {
    const tangent = tangents[i];
    const side = unit(sub(sideHint, mul(tangent, dot(sideHint, tangent))));
    const normal = unit(cross(side, tangent));
    for (let j = 0; j < 4; j++) {
      const angle = j * Math.PI / 2;
      const p = add(centers[i], add(mul(side, Math.cos(angle) * widths[i]), mul(normal, Math.sin(angle) * depths[i])));
      const n = unit(add(mul(side, Math.cos(angle) * .65), mul(normal, Math.sin(angle))));
      positions.push(...p); normals.push(...n);
      uvs.push(j === 0 ? 1 : j === 2 ? 0 : .5, i / (rings - 1) + uvOffset);
    }
  }
  for (const end of [0, rings - 1]) {
    positions.push(...(tips ? tips[end === 0 ? 0 : 1] : centers[end]));
    normals.push(...mul(tangents[end], end === 0 ? -1 : 1));
    uvs.push(.5, end === 0 ? uvOffset : 1 + uvOffset);
  }
  const triangle = (a, b, c) => {
    const p = (i) => positions.slice(i * 3, i * 3 + 3);
    const n = add(add(normals.slice(a * 3, a * 3 + 3), normals.slice(b * 3, b * 3 + 3)), normals.slice(c * 3, c * 3 + 3));
    if (dot(cross(sub(p(b), p(a)), sub(p(c), p(a))), n) < 0) indices.push(a, c, b);
    else indices.push(a, b, c);
  };
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < 4; j++) {
    const a = i * 4 + j, b = i * 4 + (j + 1) % 4;
    triangle(a, b, b + 4); triangle(a, b + 4, a + 4);
  }
  for (let j = 0; j < 4; j++) {
    triangle(rings * 4, j, (j + 1) % 4);
    triangle(rings * 4 + 1, (rings - 1) * 4 + j, (rings - 1) * 4 + (j + 1) % 4);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function stem(a, b, radius = .003, material = 0) {
  const t = unit(sub(b, a));
  const side = unit(cross(t, Math.abs(t[1]) < .95 ? [0, 1, 0] : [1, 0, 0]));
  return loft(material, [a, b], [radius, radius * .68], [radius, radius * .68], side);
}

function grain(center, angle, length, radius, material = 2) {
  const axis = unit([Math.cos(angle) * .32, 1, Math.sin(angle) * .32]);
  const side = [Math.sin(angle), 0, -Math.cos(angle)];
  const start = add(center, mul(axis, -length / 2));
  const finish = add(center, mul(axis, length / 2));
  return loft(material, [lerp(start, finish, .30), lerp(start, finish, .70)], [radius, radius * .82], [radius * .64, radius * .58], side, 0, [start, finish]);
}

function blade(root, angle, height, reach, width, look, material, rnd) {
  const centers = [], widths = [], depths = [];
  const phases = [0, .18, .39, .62, .83, 1];
  const profile = look.blunt ? [.35, .82, 1, .96, .65, .12] : [.24, .71, 1, .91, .57, .035];
  const sway = (rnd() - .5) * .22;
  for (let i = 0; i < phases.length; i++) {
    const t = phases[i];
    const a = angle + sway * t + (look.curl || 0) * t * t;
    const out = reach * (t * .34 + t * t * .66);
    centers.push([root[0] + Math.cos(a) * out, root[1] + height * (t + look.bow * Math.sin(t * Math.PI)), root[2] + Math.sin(a) * out]);
    widths.push(width * profile[i] / 2);
    depths.push(width * (.10 + .045 * Math.sin(t * Math.PI)) * profile[i]);
  }
  return loft(material, centers, widths, depths, [-Math.sin(angle), 0, Math.cos(angle)]);
}

function panicle(root, angle, scale, look, rnd) {
  const top = [root[0] + Math.cos(angle) * .035, .97 * scale, root[2] + Math.sin(angle) * .035];
  const neck = lerp(root, top, look.head === 'fingers' ? .86 : .72);
  stem(root, neck, .0032);
  stem(neck, top, .0022);
  if (look.head === 'fingers') {
    for (let finger = 0; finger < 5; finger++) {
      const a = angle + finger * TAU / 5 + .16;
      const end = add(top, [Math.cos(a) * .12, -.025 - rnd() * .018, Math.sin(a) * .12]);
      stem(top, end, .002, 2);
      for (const t of [.27, .55, .83]) grain(lerp(top, end, t), a, .024, .0048);
    }
    return;
  }
  const levels = look.head === 'compact' ? 2 : 3;
  for (let level = 0; level < levels; level++) {
    const t = .73 + level * .09;
    const hub = lerp(root, top, t);
    for (let side = 0; side < 2; side++) {
      const a = angle + level * 1.6 + side * Math.PI + (rnd() - .5) * .25;
      const reach = look.spread * (1 - level * .23) * (.88 + rnd() * .22);
      const tip = add(hub, [Math.cos(a) * reach, .045 + rnd() * .035, Math.sin(a) * reach]);
      stem(hub, tip, .0018);
      grain(tip, a, look.head === 'compact' ? .035 : .028, look.head === 'mist' ? .005 : .007);
      grain(add(lerp(hub, tip, .60), [0, .012, 0]), a + .5, .026, look.head === 'mist' ? .0045 : .006);
    }
  }
  grain(top, angle, .033, .0065);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => {
      const central = Math.exp(-(((u - .5) / .045) ** 2));
      const veins = Math.cos(u * TAU * 5) * .023;
      const fleck = (fbm(u, v, 12, 241) - .5) * .035;
      const k = .92 + Math.sin(v * Math.PI) * .055 + central * .085 + veins + fleck;
      return PALETTE.sage.map((c) => c * k);
    }),
    texture(128, (u, v) => {
      const groove = Math.abs(Math.sin((u * 3 + v * .2) * TAU));
      const bract = (Math.sin(v * TAU * 9 + Math.sin(u * TAU) * .6) + 1) / 2;
      const k = .89 + groove * .055 + bract * .055;
      return mix(PALETTE.brass, PALETTE.sage, .24).map((c) => c * k);
    }),
  ]);
  return sharedTextures;
}

function fitToCatalog(parts, row) {
  const all = parts.flatMap((p) => p.positions);
  const box = bounds(all);
  const target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / (box.max[k] - box.min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - box.min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      }
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const species = row.short.replace(/^nature-landscape-plus-/, '').replace(/-\d{3}-v\d+$/, '');
  const look = SPECIES[species];
  if (!look) throw Error(`Unknown nat024 species: ${row.short}`);
  const wide = /넓게|퍼진/.test(row.name) || /-002-/.test(row.short);
  const rnd = random(species + (wide ? ':spread' : ':basic'));
  const start = allParts().length;
  const count = (look.crowns || 4) + (wide ? 2 : 0);
  const roots = [];
  const layout = count === 2 ? [[-.26, -.12], [.23, .14]] : count === 4
    ? [[-.32, -.015], [.025, -.32], [.30, -.04], [-.035, .30]]
    : [[-.32, -.19], [-.03, -.30], [.29, -.20], [-.28, .18], [.035, .28], [.32, .15]];
  const layoutTurn = .55 + Math.sin(look.turn * 3) * .12;
  for (let i = 0; i < count; i++) {
    const x = layout[i][0] + (rnd() - .5) * .052;
    const z = layout[i][1] + (rnd() - .5) * .063;
    roots.push([Math.cos(layoutTurn) * x + Math.sin(layoutTurn) * z, 0, -Math.sin(layoutTurn) * x + Math.cos(layoutTurn) * z]);
  }
  for (let crown = 0; crown < count; crown++) {
    const root = roots[crown];
    const growth = .70 + rnd() * .30;
    const fan = look.turn + rnd() * TAU;
    const blades = look.blades - (wide ? 2 : 0);
    // Sheath, alternating young upright leaves, rolled edges, midrib, arching
    // older leaves, and seed-bearing tillers provide detail without tiny pieces.
    stem(root, add(root, [0, .135 * growth, 0]), .009, 1);
    for (let i = 0; i < blades; i++) {
      const a = look.opposite ? fan + (i % 2) * Math.PI + (rnd() - .5) * 1.35 : fan + i * 2.399963 + (rnd() - .5) * .24;
      const young = i % 4 === 0;
      const rise = look.rise * growth * (young ? .97 : .64 + rnd() * .31);
      const reach = look.reach * (young ? .4 : .68 + rnd() * .56);
      const base = add(root, [Math.cos(a) * .007, .008 + i % 3 * .009, Math.sin(a) * .007]);
      blade(base, a, rise, reach, look.leaf * (.75 + rnd() * .42), look, i % 4 === 0 ? 1 : 0, rnd);
    }
    if (look.head && crown < look.heads) panicle(add(root, [0, .025, 0]), fan + .5, growth, look, rnd);
  }
  if (look.runner) {
    // Short living stolons connect selected crowns. These are stems, never mats.
    const connections = wide ? 3 : 1;
    for (let i = 0; i < connections; i++) {
      const a = add(roots[i], [0, .02, 0]);
      const b = add(roots[(i + 1) % count], [0, .02, 0]);
      stem(a, b, look.blunt ? .005 : .0035, 1);
      const mid = lerp(a, b, .53);
      blade(mid, look.turn + i, look.rise * .23, .075, look.leaf * .65, look, 0, rnd);
    }
  }
  const made = allParts().slice(start);
  fitToCatalog(made, row);
  const points = made.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat024 geometry budget: ${points} points`);
  const color = look.tint.map((v) => v ** 2.2);
  return {
    materials: [
      { name: `${species} living leaf and fine ribs`, texture: 0, color: [...color, 1] },
      { name: `${species} young folds and sheaths`, texture: 0, color: [...color.map((v, k) => v * (k === 1 ? 1.13 : 1.04)), 1] },
      { name: `${species} warm seed bracts`, texture: 1, color: [.80, .88, .56, 1] },
    ],
    textures: await textures(),
    bake: { rays: 32, far: Math.max(.025, row.h * .32), strength: .23 },
  };
}
