// Five summer-green maples, with species-seeded crowns and three catalog habits.
// Opaque curved leaves grow from short petioles tucked into each rounded crown.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const blend = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgb = (c, gain = [1, 1, 1]) => [...c.map((v, i) => Math.min(1, v / 255 * gain[i])), 1];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const mixPoint = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const SPECIES = [
  { key: 'acer-palmatum', gain: [.61, .94, .48], lobes: 7, depth: .29, ring: 9, upper: 5, crown: .66, vertical: .85, twist: .28, bark: .12 },
  { key: 'acer-pseudosieboldianum', gain: [.65, .90, .32], lobes: 9, depth: .53, ring: 10, upper: 6, crown: .69, vertical: .96, twist: .62, bark: .06 },
  { key: 'acer-pictum-subsp-mono', gain: [.43, .78, .38], lobes: 5, depth: .49, ring: 8, upper: 6, crown: .68, vertical: 1.15, twist: .08, bark: -.10 },
  { key: 'acer-triflorum', gain: [.68, .94, .34], lobes: 0, depth: .80, ring: 8, upper: 5, crown: .69, vertical: 1.03, twist: .86, bark: .32 },
  { key: 'acer-tataricum-subsp-ginnala', gain: [.49, .89, .42], lobes: 3, depth: .58, ring: 10, upper: 5, crown: .65, vertical: .83, twist: .47, bark: .02 },
];

function add(material, positions, uvs, indices, normals) {
  if (!normals) {
    normals = new Array(positions.length).fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const ids = indices.slice(i, i + 3).map(v => v * 3);
      const a = positions.slice(ids[0], ids[0] + 3), b = positions.slice(ids[1], ids[1] + 3), c = positions.slice(ids[2], ids[2] + 3);
      const n = cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k]));
      for (const id of ids) for (let k = 0; k < 3; k++) normals[id + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const part = { material, positions, normals, uvs, indices };
  updateBounds(part); allParts().push(part); return part;
}
function updateBounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}
function clump(material, center, radii, phase, sides = 10, rings = 6, atlas = null) {
  const p = [], n = [], uv = [], ix = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const a = i / sides * TAU, b = j / rings * Math.PI;
    const ripple = 1 + (.073 * Math.sin(a * 3 + phase) + .023 * Math.cos(a * 5 - phase)) * Math.sin(b) ** 2;
    const v = [Math.sin(b) * Math.cos(a) * ripple, Math.cos(b), Math.sin(b) * Math.sin(a) * ripple];
    p.push(...v.map((x, k) => center[k] + x * radii[k]));
    n.push(...unit(v.map((x, k) => x / radii[k])));
    if (atlas === null) uv.push(i / sides * 1.7 + phase, j / rings * 1.2);
    else uv.push((atlas % 3 + .035 + .93 * i / sides) / 3, (Math.floor(atlas / 3) + .035 + .93 * j / rings) / 2);
    if (i < sides && j < rings) { const q = j * (sides + 1) + i; ix.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1); }
  }
  return add(material, p, uv, ix, n);
}
function bough(material, nodes, radii, sides = 7) {
  const p = [], n = [], uv = [], ix = [];
  for (let j = 0; j < nodes.length; j++) {
    const direction = unit(nodes[Math.min(j + 1, nodes.length - 1)].map((v, k) => v - nodes[Math.max(0, j - 1)][k]));
    const u = unit(cross(direction, Math.abs(direction[1]) > .92 ? [1, 0, 0] : [0, 1, 0])), v = cross(direction, u);
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * TAU, normal = plus(u.map(x => x * Math.cos(a)), v, Math.sin(a));
      p.push(...plus(nodes[j], normal, radii[j])); n.push(...normal); uv.push(i / sides * 1.3, nodes[j][1] * .7);
      if (j < nodes.length - 1 && i < sides) { const q = j * (sides + 1) + i; ix.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1); }
    }
  }
  // Small flat caps sit inside the next branch/crown or at the root tip.
  for (const j of [0, nodes.length - 1]) {
    const c = p.length / 3; p.push(...nodes[j]); n.push(0, j ? 1 : -1, 0); uv.push(.5, .5);
    const base = j * (sides + 1);
    for (let i = 0; i < sides; i++) ix.push(c, base + i + (j ? 0 : 1), base + i + (j ? 1 : 0));
  }
  return add(material, p, uv, ix, n);
}
function leafOutline(species) {
  if (!species.lobes) return Array.from({ length: 12 }, (_, i) => {
    const a = i / 12 * TAU; return [Math.sin(a) * .43 * (1 - .13 * Math.cos(a)), Math.cos(a) * .88];
  });
  const outline = [[-.12, -.30]], count = species.lobes;
  for (let i = 0; i < count; i++) {
    const arc = count === 3 ? 2.50 : 3.36, a = -arc / 2 + i / (count - 1) * arc;
    const centrality = 1 - Math.abs(i - (count - 1) / 2) / ((count - 1) / 2);
    const length = count === 3 ? .78 + centrality * .47 : .61 + centrality * .51;
    for (const [offset, scale] of [[-.055, .93], [0, 1], [.055, .93]]) outline.push([Math.sin(a + offset) * length * (count === 3 ? .86 : 1), Math.cos(a + offset) * length]);
    if (i < count - 1) { const m = a + arc / (count - 1) / 2, depth = count === 3 ? .34 : species.depth; outline.push([Math.sin(m) * depth, Math.cos(m) * depth]); }
  }
  outline.push([.12, -.30]); return outline;
}
function leaf(material, anchor, size, normal, spin, species, narrow = false) {
  const n = unit(normal), axis = unit(cross(n, Math.abs(n[1]) > .95 ? [1, 0, 0] : [0, 1, 0]));
  const vertical = cross(n, axis), u = plus(axis.map(x => x * Math.cos(spin)), vertical, Math.sin(spin)), v = cross(n, u);
  const center = plus(plus(anchor, v, .34 * size), n, .018 * size);
  const outline = leafOutline(species), coords = [[0, .10], ...outline], p = [], uv = [], ns = [], ix = [];
  for (let side = 0; side < 2; side++) for (let i = 0; i < coords.length; i++) {
    const [x, y] = coords[i], curl = i ? .034 * (x * x + y * y) : .10;
    p.push(...plus(plus(plus(center, u, x * size * (narrow ? .85 : 1)), v, y * size), n, curl * size + (side ? -.003 : .003)));
    ns.push(...n.map(x => x * (side ? -1 : 1)));
    // Left half of the shared texture = palmate veins, right = pinnate veins.
    const tx = Math.max(.015, Math.min(.985, (x + 1.15) / 2.3));
    uv.push(tx * .5 + (species.lobes ? 0 : .5), Math.max(.01, Math.min(.99, 1 - (y + .94) / 2.15)));
  }
  const count = coords.length;
  for (let i = 1; i < count; i++) { const j = i === count - 1 ? 1 : i + 1; ix.push(0, j, i, count, count + i, count + j); }
  const blade = add(material, p, uv, ix, ns);
  // The petiole begins within the canopy and meets the blade's actual base.
  bough(0, [plus(plus(anchor, v, -.16 * size), n, -.065 * size), plus(center, v, -.29 * size)], [size * .023, size * .014], 4);
  return blade;
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = (async () => {
    const css = c => `rgb(${c.map(Math.round).join(',')})`;
    const base = PALETTE.sage, light = blend(base, PALETTE.butter, .18), shade = base.map(v => v * .93);
    const rng = random('nat077-shared-opaque-foliage');
    let marks = '';
    // Five tiles in one shared atlas: 7-, 9-, 5-lobed, trifoliate, 3-lobed.
    // These are opaque painted leaf motifs, never alpha-cutout foliage cards.
    for (let tile = 0; tile < SPECIES.length; tile++) {
      const species = SPECIES[tile], x0 = tile % 3 * 256 / 3, y0 = Math.floor(tile / 3) * 128;
      const outline = leafOutline(species), shape = outline.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${-y}`).join(' ') + 'Z';
      marks += `<defs><clipPath id="tile${tile}"><rect x="${x0}" y="${y0}" width="${256 / 3}" height="128"/></clipPath></defs><g clip-path="url(#tile${tile})">`;
      for (let i = 0; i < 24; i++) {
        const x = x0 + (i % 4 + .20 + rng() * .55) * 256 / 12, y = y0 + (Math.floor(i / 4) + .35 + rng() * .3) * 128 / 6;
        const a = rng() * 220 - 110, s = 4.6 + rng() * 2.5, color = css(i % 4 ? light : shade);
        let motif = `<path d="${shape}" fill="${color}"/><path d="M0 .25V-1" fill="none" stroke="${css(base)}" stroke-width=".11" stroke-linecap="round"/>`;
        if (!species.lobes) motif = `<g transform="translate(0 -.35)">${motif}</g><g transform="translate(-.43 .20) rotate(-35) scale(.78)">${motif}</g><g transform="translate(.43 .20) rotate(35) scale(.78)">${motif}</g>`;
        marks += `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${motif}</g>`;
      }
      marks += '</g>';
    }
    const foliage = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(base)}"/>${marks}</svg>`, 256, 256);
    let veins = '';
    const veinColor = css(blend(PALETTE.sage, PALETTE.butter, .55));
    for (let i = -4; i <= 4; i++) { const a = i * .34; veins += `<path d="M64 190 Q${64 + Math.sin(a) * 27} 127 ${64 + Math.sin(a) * 61} ${123 - Math.cos(a) * 113}"/>`; }
    for (let i = 0; i < 5; i++) { const y = 50 + i * 31; veins += `<path d="M192 ${y + 39}Q167 ${y + 15} 149 ${y} M192 ${y + 39}Q216 ${y + 15} 235 ${y}"/>`; }
    const detail = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(base)}"/><g fill="none" stroke="${veinColor}" stroke-width="2" stroke-linecap="round" opacity=".65">${veins}<path d="M64 245V20M192 245V12" stroke-width="3"/></g></svg>`, 256, 256);
    const barkBase = blend(WOODS.walnut.base, WOODS.oak.base, .39);
    const bark = await texture(128, (u, v) => {
      const wave = Math.sin((u + Math.sin(v * TAU * 2) * .014) * TAU * 19);
      const grain = Math.max(0, wave) ** 14, fleck = noise(u, v, 40, 77);
      return barkBase.map(c => c * (.98 - grain * .17 + (fleck - .5) * .07));
    });
    return [foliage, detail, bark];
  })();
  return sharedTextures;
}
function fitToCatalog(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    updateBounds(part);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.short.includes(s.key));
  if (!species) throw Error(`Unknown nat077 species: ${row.short}`);
  const wide = row.name.includes('넓어진'), split = row.name.includes('갈라진'), form = wide ? 2 : split ? 3 : 1;
  const rng = random(`${species.key}:${row.short}:${form}`), start = allParts().length;
  const W = row.w, D = row.d, H = row.h, P = (x, y, z) => [x * W, y * H, z * D];
  const tone = rgb(PALETTE.sage, species.gain);
  const materials = [
    { name: 'Soft grained maple bark', texture: 2, color: rgb(PALETTE.sand, [.98 + species.bark * .3, .91, .85 - species.bark * .2]) },
    { name: `${species.key} crown green`, texture: 0, color: tone },
    { name: 'Canopy shade green', texture: 0, color: tone.map((v, k) => k === 3 ? 1 : v * .86) },
    { name: 'Sunward green shoots', texture: 0, color: tone.map((v, k) => k === 3 ? 1 : Math.min(1, v * 1.10)) },
    { name: 'Opaque veined maple leaves', texture: 1, color: tone.map((v, k) => k === 3 ? 1 : Math.min(1, v * 1.13)) },
    { name: 'Young leaf variation', texture: 1, color: rgb(blend(PALETTE.sage, PALETTE.butter, .16), species.gain.map(v => v * 1.10)) },
    { name: 'Branch collars and peeling bark', texture: 2, color: rgb(blend(PALETTE.clay, PALETTE.sand, .44), [1, .94, .87]) },
  ];
  const girth = Math.min(W, D) * (species.lobes === 3 ? .026 : .031);
  const lean = split ? -.088 : (rng() - .5) * .033, trunk = [P(0, .025, 0), P(lean * .3, split ? .17 : .22, .006), P(lean, split ? .40 : .43, -.012), P(lean * .9, .61, .01)];
  bough(0, trunk, [girth * 1.23, girth * .90, girth * .65, girth * .26], 9);
  // Root buttresses taper into the floor, never into a separate mat.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + .18, r = .062 + rng() * .024;
    bough(0, [P(Math.cos(a) * .009, .075, Math.sin(a) * .009), P(Math.cos(a) * r * .60, .025, Math.sin(a) * r * .60), P(Math.cos(a) * r, .008, Math.sin(a) * r)], [girth * .54, girth * .27, girth * .075], 5);
  }
  if (split) bough(0, [trunk[1], P(.123, .40, .055), P(.215, .65, .035)], [girth * .86, girth * .55, girth * .20], 8);
  if (species.lobes === 3 && !split) bough(0, [trunk[1], P(-.05, .40, .045), P(-.14, .60, .07)], [girth * .62, girth * .37, girth * .14], 7);

  const clusters = [], ring = species.ring + (wide ? 2 : 0), upper = species.upper + (wide ? 1 : 0);
  const offset = species.twist + (split ? .31 : 0);
  for (let i = 0; i < ring; i++) {
    const a = offset + i / ring * TAU + (rng() - .5) * .20;
    const spread = .300 + (rng() - .5) * .068, side = split ? .028 * Math.cos(a - .4) : 0;
    const y = species.crown + (rng() - .5) * .16 + (i % 3 === 0 ? -.035 : .012) + (split ? .080 * Math.cos(a - .45) : 0);
    clusters.push({ c: P(Math.cos(a) * (spread + side), y, Math.sin(a) * spread), r: P(.145 + rng() * .028, (.140 + rng() * .020) * species.vertical * (wide ? .93 : 1), .144 + rng() * .027), a, outer: true });
  }
  for (let i = 0; i < upper; i++) {
    const a = offset + .48 + i / upper * TAU;
    const reach = .157 + (rng() - .5) * .05;
    clusters.push({ c: P(Math.cos(a) * reach + (split ? .038 : 0), .82 + (rng() - .5) * .095 + (split ? .04 * Math.cos(a) : 0), Math.sin(a) * reach), r: P(.157 + rng() * .025, .145 * species.vertical, .156 + rng() * .024), a, outer: false });
  }
  clusters.push({ c: P(split ? .065 : -.018, .853, .005), r: P(.175, .142 * species.vertical, .17), a: .3, outer: false });
  if (species.lobes === 5) clusters.push({ c: P(.01, .88, -.06), r: P(.157, .159, .154), a: 2, outer: false });
  if (species.lobes === 3) clusters.push({ c: P(split ? .045 : -.02, .724, .025), r: P(.218, .150, .214), a: 1.5, outer: false });

  for (let i = 0; i < ring; i++) {
    const cluster = clusters[i], fork = split && Math.cos(cluster.a) > .1 ? P(.123, .40, .055) : mixPoint(trunk[1], trunk[2], .72);
    const joint = mixPoint(fork, cluster.c, .53); joint[1] -= H * .035;
    bough(0, [fork, joint, plus(cluster.c, [0, -H * .025, 0])], [girth * .51, girth * .29, girth * .09], 6);
    if (i % 2 === 0) {
      const target = clusters[ring + i % upper].c;
      bough(0, [joint, mixPoint(joint, target, .70)], [girth * .24, girth * .055], 5);
    }
  }
  // Small branch collars / bark lenticels, with cinnamon flakes on triflorum.
  for (let i = 0; i < (species.lobes === 0 ? 6 : 3); i++) {
    const a = .5 + i * 2.3, y = .13 + i * .042, x = lean * y / .43 * W;
    clump(6, [x + Math.sin(a) * girth * .81, H * y, Math.cos(a) * girth * .81], [girth * .26, H * (species.lobes === 0 ? .022 : .009), girth * .17], i, 6, 3);
  }
  for (let i = 0; i < clusters.length; i++) {
    const cluster = clusters[i], phase = rng() * TAU;
    clump(i % 6 === 0 ? 3 : i % 5 === 0 ? 2 : 1, cluster.c, cluster.r, phase, 10, 6, SPECIES.indexOf(species));
    // Small identifiable sprays overlap the shell and soften its silhouette.
    for (let j = 0; j < (species.lobes === 3 ? 3 : 2); j++) {
      const azimuth = cluster.a + (j === 2 ? -1.25 : j ? .72 : -.35), elevation = j === 2 ? .57 : j ? .84 : .27;
      const radial = [Math.cos(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.sin(azimuth) * Math.cos(elevation)];
      const n = unit(radial.map((v, k) => v / cluster.r[k]));
      const surface = plus(cluster.c, radial.map((v, k) => v * cluster.r[k]), .995);
      const size = Math.min(W, D) * (species.lobes === 3 ? .043 : species.lobes ? .055 : .045) * (.88 + rng() * .24), spin = phase + j * 1.8;
      if (species.lobes) leaf(j ? 5 : 4, surface, size, n, spin, species);
      else {
        const axis = unit(cross(n, Math.abs(n[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), vertical = cross(n, axis);
        const across = plus(axis.map(x => x * Math.cos(spin)), vertical, Math.sin(spin)), along = cross(n, across);
        const tip = plus(surface, along, size * .31);
        leaf(5, tip, size, n, spin, species, true);
        for (const side of [-1, 1]) leaf(4, plus(plus(surface, across, side * size * .30), along, -.03 * size), size * .79, n, spin - side * .63, species, true);
      }
    }
  }
  const parts = allParts().slice(start);
  fitToCatalog(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures: await textures(), bake: { rays: 32, far: Math.min(.30, H * .06), strength: .25 } };
}
