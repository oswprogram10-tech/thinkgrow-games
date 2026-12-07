// Carex family: opaque, closed folded blades, loose seedheads, and one shared RGB atlas.
// The species controls colour, blade section, habit, and its deterministic random stream.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (a, k) => a.map(v => v * k);
const pigment = (a, b) => a.map((v, i) => v * b[i] / 255);
const green = pigment(P.sage, P.mint);
const blue = pigment(P.teal, P.mint);
const olive = pigment(P.sage, P.brass);
const bronze = pigment(P.clay, P.brass);
const SPECIES = [
  { key: 'morrowii', base: tint(green, .85), tip: mix(green, P.sage, .13), edge: mix(P.butter, P.sage, .40), width: .027, spread: .31, droop: .24, curl: .03, twist: .10, leaves: 21, stems: 3, spike: .053, habit: 'fountain', stripe: 'edge' },
  { key: 'oshimensis', base: mix(green, olive, .37), tip: mix(olive, P.butter, .24), edge: tint(green, .91), width: .025, spread: .34, droop: .42, curl: .05, twist: -.10, leaves: 22, stems: 2, spike: .043, habit: 'cascade', stripe: 'gold' },
  { key: 'conica', base: tint(green, .75), tip: tint(green, .97), edge: mix(P.sage, P.butter, .15), width: .021, spread: .29, droop: .16, curl: 0, twist: .03, leaves: 22, stems: 2, spike: .040, habit: 'compact', stripe: 'fine' },
  { key: 'pensylvanica', base: mix(green, olive, .24), tip: mix(green, P.sage, .27), width: .017, spread: .39, droop: .42, curl: .04, twist: .18, leaves: 23, stems: 2, spike: .048, habit: 'meadow' },
  { key: 'divulsa', base: tint(green, .81), tip: mix(green, olive, .12), width: .024, spread: .35, droop: .27, curl: .02, twist: -.18, leaves: 21, stems: 3, spike: .039, habit: 'loose', branching: true },
  { key: 'flacca', base: tint(blue, .88), tip: tint(mix(P.sky, P.teal, .75), .83), width: .027, spread: .30, droop: .19, curl: 0, twist: .06, leaves: 20, stems: 3, spike: .066, habit: 'upright' },
  { key: 'laxiculmis', base: mix(green, blue, .55), tip: mix(blue, P.sage, .29), width: .035, spread: .37, droop: .40, curl: .03, twist: .24, leaves: 20, stems: 3, spike: .052, habit: 'broad' },
  { key: 'comans', base: mix(olive, green, .28), tip: mix(olive, P.sand, .39), width: .013, spread: .41, droop: .63, curl: .15, twist: .35, leaves: 24, stems: 2, spike: .026, habit: 'hair', branching: true },
  { key: 'testacea', base: mix(olive, green, .15), tip: mix(bronze, P.clay, .60), width: .018, spread: .40, droop: .43, curl: .12, twist: -.29, leaves: 22, stems: 2, spike: .029, habit: 'orange', branching: true },
  { key: 'buchananii', base: mix(bronze, olive, .20), tip: mix(bronze, P.clay, .20), width: .016, spread: .25, droop: .19, curl: .12, twist: .19, leaves: 22, stems: 2, spike: .033, habit: 'leather', branching: true },
  { key: 'flagellifera', base: mix(bronze, olive, .58), tip: mix(bronze, P.sand, .23), width: .015, spread: .43, droop: .73, curl: .19, twist: -.43, leaves: 23, stems: 2, spike: .028, habit: 'weeping', branching: true },
  { key: 'muskingumensis', base: tint(green, .91), tip: mix(green, P.sage, .24), width: .028, spread: .26, droop: .16, curl: .02, twist: .08, leaves: 10, stems: 3, spike: .030, habit: 'palm' },
];
const RESERVED = [mix(P.sand, P.brass, .42), tint(mix(P.brass, P.clay, .42), .74), tint(olive, .76), mix(P.clay, P.brass, .38)];
let sharedAtlas;
function atlas() {
  sharedAtlas ??= texture(256, (u, v) => {
    const col = Math.min(3, Math.floor(u * 4)), row = Math.min(3, Math.floor(v * 4));
    const tile = row * 4 + col, x = (u * 4) % 1, y = (v * 4) % 1;
    if (tile >= 12) {
      const ribs = .96 + .035 * Math.cos(x * Math.PI * 14);
      const scales = Math.sin(y * 54 + Math.floor(x * 6) * 2.4) > .55 ? .91 : 1;
      return tint(RESERVED[tile - 12], ribs * scales * (.78 + .22 * (1 - y)));
    }
    const profile = SPECIES[tile], t = 1 - y;
    let color = mix(profile.base, profile.tip, Math.pow(t, profile.habit === 'orange' ? .65 : .85));
    if (profile.stripe === 'edge' && (x < .12 || x > .88)) color = mix(color, profile.edge, .69);
    if (profile.stripe === 'gold') color = mix(profile.edge, color, Math.abs(x - .5) < .22 ? 1 : .15);
    if (profile.stripe === 'fine' && (x < .06 || x > .94)) color = mix(color, profile.edge, .38);
    const rib = .95 + .055 * Math.cos((x - .5) * Math.PI * 2) + .022 * Math.cos(x * Math.PI * 12);
    const vein = Math.abs(x - .5) < .018 ? .92 : 1;
    const softMottle = 1 + .015 * Math.sin(x * 23 + y * 17) * Math.sin(y * 39);
    return tint(color, rib * vein * softMottle * (.69 + .31 * Math.min(1, t * 3.3)));
  }, { png: true });
  return sharedAtlas;
}
function randomFor(seedText) {
  let s = 2166136261;
  for (const ch of seedText) s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));
const TAU = Math.PI * 2;
function mesh() { return { material: 0, positions: [], normals: [], uvs: [], indices: [] }; }
function vertex(m, p, tile, u, t) {
  const i = m.positions.length / 3;
  m.positions.push(...p);
  m.uvs.push(((tile % 4) + .035 + .93 * u) / 4, (Math.floor(tile / 4) + .035 + .93 * (1 - t)) / 4);
  return i;
}
function quad(m, a, b, c, d) { m.indices.push(a, b, c, a, c, d); }

// A closed lens section gives every blade a soft ridge and a visible reverse side.
function blade(m, tile, root, angle, height, reach, width, droop, curl, twist, sway = 0, detail = 7) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)];
  const lateral = [-radial[2], 0, radial[0]];
  const pathAt = t => {
    const out = reach * Math.pow(t, 1.28), bend = Math.max(0, (t - .68) / .32);
    return add(root, add(scale(radial, out - curl * reach * bend * bend), add(scale(lateral, sway * Math.sin(t * Math.PI) * t + curl * reach * bend * bend), [0, height * (t - droop * Math.pow(t, 3)), 0])));
  };
  const rings = {
    4: [0, .34, .69, .93],
    5: [0, .25, .50, .75, .94],
    6: [0, .21, .42, .63, .82, .95],
    7: [0, .22, .44, .62, .77, .88, .96],
  }[detail];
  const base = m.positions.length / 3;
  for (const t of rings) {
    const center = pathAt(t);
    const direction = unit(sub(pathAt(Math.min(1, t + .002)), pathAt(Math.max(0, t - .002))));
    const across = unit(add(lateral, scale(radial, Math.sin(t * Math.PI) * twist)));
    const normal = unit(cross(across, direction));
    const halfWidth = width * (.18 + .82 * Math.sin(Math.PI * Math.pow(t, .66))) / 2;
    const depth = width * .065 * (.3 + .7 * Math.sin(Math.PI * t));
    for (const [s, n, u] of [[-1, 0, 0], [0, 1, .5], [1, 0, 1], [0, -1, .5]]) vertex(m, add(center, add(scale(across, s * halfWidth), scale(normal, n * depth))), tile, u, t);
  }
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < 4; k++) quad(m, base + j * 4 + k, base + j * 4 + (k + 1) % 4, base + (j + 1) * 4 + (k + 1) % 4, base + (j + 1) * 4 + k);
  m.indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
  const tip = vertex(m, pathAt(1), tile, .5, 1);
  const last = base + (rings.length - 1) * 4;
  for (let k = 0; k < 4; k++) m.indices.push(last + k, last + (k + 1) % 4, tip);
  return pathAt(1);
}
function stem(m, a, b, radius, tile = 14) {
  const direction = unit(sub(b, a));
  const x = unit(cross(direction, Math.abs(direction[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
  const z = cross(direction, x), base = m.positions.length / 3, sides = 5;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < sides; i++) {
    const angle = i / sides * TAU, center = ring ? b : a, r = radius * (ring ? .72 : 1);
    vertex(m, add(center, add(scale(x, Math.cos(angle) * r), scale(z, Math.sin(angle) * r))), tile, i / (sides - 1), ring);
  }
  for (let i = 0; i < sides; i++) quad(m, base + i, base + (i + 1) % sides, base + sides + (i + 1) % sides, base + sides + i);
  for (let i = 1; i < sides - 1; i++) m.indices.push(base, base + i + 1, base + i, base + sides, base + sides + i, base + sides + i + 1);
}
function seed(m, center, radius, length, tile, lean = [0, 1, 0]) {
  const y = unit(lean), x = unit(cross(y, Math.abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), z = cross(y, x);
  const base = m.positions.length / 3, sides = 5;
  const bottom = vertex(m, add(center, scale(y, -length / 2)), tile, .5, 0);
  for (let ring = 1; ring <= 3; ring++) {
    const theta = ring * Math.PI / 4;
    for (let i = 0; i < sides; i++) {
      const angle = i / sides * TAU;
      const p = add(center, add(scale(y, -Math.cos(theta) * length / 2), add(scale(x, Math.cos(angle) * Math.sin(theta) * radius), scale(z, Math.sin(angle) * Math.sin(theta) * radius))));
      vertex(m, p, tile, i / (sides - 1), ring / 4);
    }
  }
  const top = vertex(m, add(center, scale(y, length / 2)), tile, .5, 1);
  for (let i = 0; i < sides; i++) {
    m.indices.push(bottom, base + 1 + (i + 1) % sides, base + 1 + i);
    for (let j = 0; j < 2; j++) quad(m, base + 1 + j * sides + i, base + 1 + j * sides + (i + 1) % sides, base + 1 + (j + 1) * sides + (i + 1) % sides, base + 1 + (j + 1) * sides + i);
    m.indices.push(base + 11 + i, base + 11 + (i + 1) % sides, top);
  }
}
function seedStem(m, profile, root, angle, random) {
  const direction = [Math.cos(angle), 0, Math.sin(angle)];
  const height = .91 + random() * .21;
  const top = add(root, add(scale(direction, .035 + random() * .065), [0, height, 0]));
  stem(m, root, top, .0033);
  if (profile.branching) {
    for (let j = 0; j < 3; j++) {
      const t = .70 + j * .105, attach = mix(root, top, t), a = angle + j * 2.5;
      const end = add(attach, [Math.cos(a) * (.060 - j * .010), .035, Math.sin(a) * (.060 - j * .010)]);
      stem(m, attach, end, .0022);
      seed(m, end, .008, profile.spike, 12, [.2 * Math.cos(a), 1, .2 * Math.sin(a)]);
    }
  } else {
    for (let j = 0; j < 3; j++) {
      const center = mix(root, top, .91 + j * .042);
      seed(m, add(center, [Math.cos(angle + j * 2.8) * .004, 0, Math.sin(angle + j * 2.8) * .004]), .006, profile.spike * .43, j === 0 ? 13 : 12, sub(top, root));
    }
  }
}
function palm(m, tile, root, profile, random, wide) {
  const stems = 3;
  for (let i = 0; i < stems; i++) {
    const angle = i * 2.39 + random() * .7;
    const h = .74 + random() * .31;
    const top = add(root, [Math.cos(angle) * .10, h, Math.sin(angle) * .10]);
    stem(m, root, top, .005, tile);
    for (let tier = 0; tier < 2; tier++) {
      const at = mix(root, top, tier ? .98 : .68), count = tier ? (wide ? 5 : 6) : (wide ? 2 : 3);
      for (let j = 0; j < count; j++) blade(m, tile, at, angle + j * TAU / count + tier * .5, .075 + random() * .025, .17 + random() * .060, profile.width * (.82 + random() * .25), .94, .02, .08, 0, 6);
    }
    seed(m, add(top, [0, .025, 0]), .009, .035, 12);
  }
  for (let i = 0; i < (wide ? 3 : 6); i++) blade(m, tile, root, i * 2.399 + random(), .65 + random() * .12, .12 + random() * .12, profile.width * .70, .18, 0, .1, 0, 5);
}
function fit(m, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], m.positions[i + k]); max[k] = Math.max(max[k], m.positions[i + k]); }
  const target = [row.w, row.h, row.d], factor = target.map((v, k) => v / (max[k] - min[k]));
  for (let i = 0; i < m.positions.length; i += 3) for (let k = 0; k < 3; k++) m.positions[i + k] = (m.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * factor[k];
  m.normals = m.positions.map(() => 0);
  for (let i = 0; i < m.indices.length; i += 3) {
    const ids = m.indices.slice(i, i + 3), p = ids.map(v => m.positions.slice(v * 3, v * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) m.normals[id * 3 + k] += n[k];
  }
  for (let i = 0; i < m.normals.length; i += 3) {
    const normal = unit(m.normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) m.normals[i + k] = normal[k];
  }
  m.box = { min: [-row.w / 2, 0, -row.d / 2], max: [row.w / 2, row.h, row.d / 2] };
}

export default async function make(row) {
  const tile = SPECIES.findIndex(profile => row.short.includes('carex-' + profile.key + '-'));
  if (tile < 0) throw new Error(`Unknown nat007 species: ${row.name}`);
  const profile = SPECIES[tile];
  const wide = row.name.includes('넓게') || /-002-/.test(row.short);
  const random = randomFor(profile.key + (wide ? ':spread' : ':paired'));
  const m = mesh();
  const centers = wide ? [[-.22, 0, -.10], [.20, 0, -.06], [.015, 0, .18]] : [[-.205, 0, -.025], [.205, 0, .03]];
  const speciesAngle = random() * TAU;
  for (let c = 0; c < centers.length; c++) {
    const root = add(centers[c], [(random() - .5) * .035, 0, (random() - .5) * .025]);
    if (profile.habit === 'palm') { palm(m, tile, root, profile, random, wide); continue; }
    const count = wide ? Math.round(profile.leaves * .62) : profile.leaves;
    const phase = speciesAngle + c * 1.17;
    for (let i = 0; i < count; i++) {
      const angle = phase + i * 2.399963 + (random() - .5) * .37;
      const inner = i % 5 === 0;
      const h = (.76 + random() * .24) * (inner ? 1.08 : 1);
      const reach = profile.spread * (.57 + random() * .43) * (inner ? .25 : 1);
      const start = add(root, [Math.cos(angle) * .024 * random(), .002 * random(), Math.sin(angle) * .024 * random()]);
      blade(m, tile, start, angle, h, reach, profile.width * (.77 + random() * .40), inner ? profile.droop * .12 : profile.droop * (.80 + random() * .20), profile.curl, profile.twist, (random() - .5) * .03, inner ? 5 : 7);
    }
    // Leaf sheaths are attached to the stems, never a ground disc or mat.
    for (let i = 0; i < 3; i++) {
      const angle = phase + i * 2.1;
      blade(m, 15, root, angle, .12 + random() * .03, .018, .024, .17, 0, 0, 0, 4);
    }
    const stemCount = wide ? Math.max(2, profile.stems - 1) : profile.stems;
    for (let i = 0; i < stemCount; i++) seedStem(m, profile, root, phase + i * 2.2, random);
  }
  fit(m, row);
  allParts().push(m);
  return {
    materials: [{ name: 'Carex opaque matte leaves and seed ribs', texture: 0 }],
    textures: [await atlas()],
    bake: { rays: 32, far: row.h * .12, strength: .24 },
  };
}
