// Eight low-poly fern species, each in compact and spreading multi-crown forms.
// Opaque, closed leaf meshes carry the silhouette; textures only add veins.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const tint = (palette, factors) => palette.map((v, i) => v * factors[i] / 255);
const green = factors => tint(PALETTE.sage, factors);

const SPECIES = [
  { key: 'adiantum', name: '아디안툼', kind: 'fan', green: [.43, .74, .36], young: [.56, .82, .40], pairs: 4, width: .13, reach: .39, rise: .64, phase: .27, root: .80 },
  { key: 'dryopteris', name: '홍지네고사리', kind: 'lance', green: [.39, .65, .27], young: [.54, .75, .31], pairs: 12, width: .19, reach: .43, rise: .72, phase: 1.36, root: .92, copper: true },
  { key: 'polystichum', name: '나도히초미', kind: 'auricle', green: [.25, .57, .37], young: [.38, .68, .40], pairs: 12, width: .16, reach: .41, rise: .79, phase: 2.23, root: .94 },
  { key: 'matteuccia', name: '타조고사리', kind: 'feather', green: [.44, .76, .27], young: [.58, .83, .30], pairs: 12, width: .16, reach: .35, rise: .94, phase: .82, root: .76 },
  { key: 'osmunda', name: '고비', kind: 'divided', green: [.49, .68, .28], young: [.62, .77, .34], pairs: 12, width: .19, reach: .44, rise: .80, phase: 2.94, root: 1.02 },
  { key: 'athyrium', name: '일본개고사리', kind: 'painted', green: [.64, .78, .84], young: [.72, .86, .90], pairs: 12, width: .17, reach: .48, rise: .66, phase: 1.88, root: .84 },
  { key: 'asplenium', name: '골고사리', kind: 'strap', green: [.32, .71, .27], young: [.49, .79, .31], pairs: 0, width: .12, reach: .40, rise: .83, phase: .43, root: .88 },
  { key: 'thelypteris', name: '처녀고사리', kind: 'slender', green: [.43, .72, .40], young: [.56, .80, .44], pairs: 12, width: .18, reach: .47, rise: .76, phase: 2.61, root: .96 },
];

function randomFor(text) {
  let state = 2166136261;
  for (const ch of text) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => {
    state += 0x6D2B79F5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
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

function mesh(material, vertices, uvs, indices, flip = false) {
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const positions = vertices.flat(), normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    normals.splice(i, 3, ...n);
  }
  const part = { material, positions, normals, uvs: uvs.flat(), indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Four-sided, smooth-normal curved stems: only 22 points for a five-ring rachis.
function stem(material, path, radius, steps = 4) {
  const vertices = [], uvs = [], indices = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = path(t);
    const tangent = unit(sub(path(Math.min(1, t + .015)), path(Math.max(0, t - .015))));
    const side = unit(cross(tangent, Math.abs(tangent[1]) > .95 ? [1, 0, 0] : [0, 1, 0]));
    const normal = unit(cross(side, tangent));
    const r = radius * (1 - .74 * t);
    for (let j = 0; j < 4; j++) {
      const a = j * TAU / 4;
      vertices.push(add(p, add(mul(side, Math.cos(a) * r), mul(normal, Math.sin(a) * r))));
      uvs.push([j / 4, t]);
    }
    if (i) for (let j = 0; j < 4; j++) {
      const a = (i - 1) * 4 + j, b = (i - 1) * 4 + (j + 1) % 4;
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
  }
  vertices.push(path(0), path(1)); uvs.push([.5, 0], [.5, 1]);
  for (let j = 0; j < 4; j++) {
    indices.push(vertices.length - 2, (j + 1) % 4, j);
    indices.push(vertices.length - 1, steps * 4 + j, steps * 4 + (j + 1) % 4);
  }
  return mesh(material, vertices, uvs, indices, true);
}

const OUTLINES = {
  lance: [[0, 0], [.51, .14], [1, .36], [.84, .65], [.42, .87], [0, 1], [-.39, .86], [-.82, .64], [-.94, .35], [-.45, .13]],
  oval: [[0, 0], [.67, .10], [1, .32], [.94, .63], [.59, .88], [0, 1], [-.58, .88], [-.96, .63], [-1, .32], [-.63, .10]],
  feather: [[0, 0], [.92, .16], [1, .45], [.42, .81], [0, 1], [-.38, .81], [-.91, .45], [-.83, .16]],
  slender: [[0, 0], [.63, .16], [1, .48], [.40, .82], [0, 1], [-.35, .82], [-.86, .48], [-.57, .16]],
  fan: [[0, 0], [.24, .29], [.91, .62], [1, .89], [.42, 1], [-.44, 1], [-1, .87], [-.88, .61]],
  auricle: [[0, 0], [1, .13], [.87, .48], [.35, .82], [0, 1], [-.29, .82], [-.76, .48], [-.61, .17]],
  painted: [[0, 0], [1, .23], [.84, .57], [.39, .83], [0, 1], [-.34, .81], [-.76, .56], [-.86, .23]],
};

// Six outline vertices keep many fine, opaque pinnae within the instancing budget.
const PINNAE = {
  lance: [[0, 0], [.76, .12], [1, .38], [.45, .76], [0, 1], [-.78, .34]],
  auricle: [[0, 0], [1, .09], [.78, .38], [.36, .78], [0, 1], [-.66, .28]],
  feather: [[0, 0], [.85, .11], [1, .40], [.35, .79], [0, 1], [-.88, .38]],
  divided: [[0, 0], [.87, .13], [1, .39], [.52, .72], [0, 1], [-.87, .40]],
  painted: [[0, 0], [1, .18], [.82, .43], [.31, .79], [0, 1], [-.76, .31]],
  slender: [[0, 0], [.67, .15], [1, .43], [.30, .81], [0, 1], [-.79, .39]],
};

// A softly inflated solid leaflet, with a rounded outline and a raised central vein.
function leaflet(material, origin, direction, length, width, kind, twist = 0, normalHint = [0, 1, 0]) {
  const forward = unit(direction);
  const side0 = unit(cross(normalHint, forward));
  const up0 = unit(cross(forward, side0));
  const side = add(mul(side0, Math.cos(twist)), mul(up0, Math.sin(twist)));
  const up = unit(cross(forward, side));
  const outline = PINNAE[kind] || OUTLINES[kind] || OUTLINES.lance;
  const at = (x, t, lift) => add(origin, add(mul(forward, length * t), add(mul(side, x * width / 2), mul(up, lift))));
  const vertices = outline.map(([x, t]) => at(x, t, length * .045 * Math.sin(t * Math.PI)));
  const center = kind === 'fan' ? .64 : .46;
  vertices.push(at(0, center, width * .075), at(0, center, -width * .045));
  const n = outline.length, uvs = outline.map(([x, t]) => [.5 + x * .48, 1 - t]);
  uvs.push([.5, 1 - center], [.5, 1 - center]);
  const indices = [];
  for (let j = 0; j < n; j++) indices.push(n, (j + 1) % n, j, n + 1, j, (j + 1) % n);
  mesh(material, vertices, uvs, indices);
}

function frondPath(root, angle, reach, height, droop = .21) {
  const radial = [Math.sin(angle), 0, Math.cos(angle)];
  return t => add(root, add(mul(radial, reach * Math.pow(t, 1.42)), [0, height * (Math.sin(t * 1.84) - droop * t * t), 0]));
}

function compound(root, angle, reach, height, spec, rand, fresh, order) {
  const path = frondPath(root, angle, reach, height, spec.kind === 'feather' ? .10 : .20);
  const stemMat = spec.kind === 'painted' ? 5 : 3;
  stem(stemMat, path, .0038, 4);
  const sideways = [Math.cos(angle), 0, -Math.sin(angle)];
  for (let i = 0; i < spec.pairs; i++) {
    const s = i / (spec.pairs - 1), t = .16 + s * .78;
    const envelope = Math.pow(1 - s * .96, .80) * (.72 + .28 * Math.sin(Math.min(1, s * 3.5) * Math.PI / 2));
    const length = spec.width * 1.78 * envelope * (.96 + rand() * .08);
    const tangent = unit(sub(path(t + .014), path(t - .014)));
    const leafNormal = unit(cross(tangent, sideways));
    for (const sign of [-1, 1]) {
      const offset = sign > 0 ? .006 : -.006;
      const start = path(t + offset);
      const direction = add(mul(sideways, sign), mul(tangent, .26));
      const proportion = { divided: .27, slender: .21, feather: .20, painted: .23, auricle: .24 }[spec.kind] || .22;
      const width = length * proportion;
      const material = fresh ? 4 : ((i + order) % 5 === 0 ? 1 : (i + order) % 6 === 0 ? 2 : 0);
      leaflet(material, start, direction, length, width, spec.kind, sign * (.035 + rand() * .07), leafNormal);
    }
  }
  leaflet(fresh ? 4 : 1, path(.93), sub(path(1), path(.89)), .045, .009, spec.kind);
}

function maidenhair(root, angle, reach, height, spec, rand, order) {
  const trunk = frondPath(root, angle, reach * .42, height * .69, .08);
  stem(3, trunk, .0027, 3);
  const lowerSide = [Math.cos(angle), 0, -Math.sin(angle)];
  for (const sign of [-1, 1]) {
    leaflet(order % 4 === 0 ? 1 : 0, trunk(.28), add(mul(lowerSide, sign), [Math.sin(angle) * .5, .45, Math.cos(angle) * .5]), .066, .068, 'fan', sign * .10);
  }
  for (const sign of [-1, 1]) {
    const armAngle = angle + sign * .78;
    const branchRoot = trunk(.57);
    const arm = frondPath(branchRoot, armAngle, reach * .72, height * .30, .34);
    stem(3, arm, .0019, 3);
    const sideways = [Math.cos(armAngle), 0, -Math.sin(armAngle)];
    const face = unit([Math.sin(armAngle) * .48, .80, Math.cos(armAngle) * .48]);
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
      const t = .16 + i * .23;
      const direction = add(mul(sideways, side), [Math.sin(armAngle) * .43, -.15, Math.cos(armAngle) * .43]);
      const size = (.076 + rand() * .008) * (1 - i * .13);
      leaflet((i + order) % 4 === 0 ? 1 : 0, arm(t), direction, size, size * 1.02, 'fan', side * .11, face);
    }
  }
}

function strap(root, angle, reach, height, rand, material) {
  const path = frondPath(root, angle, reach, height, .14 + rand() * .15);
  stem(3, t => path(t * .30), .0058, 2);
  const vertices = [], uvs = [], indices = [];
  const side = [Math.cos(angle), 0, -Math.sin(angle)];
  const width = .090 + rand() * .026;
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = path(.14 + .86 * t);
    const half = width * Math.pow(Math.sin(Math.PI * t), .60) * (.59 - .17 * t);
    const wave = Math.sin(t * Math.PI * 7 + angle) * half * .09;
    const ridge = .008 * Math.sin(Math.PI * t);
    const up = unit(cross(unit(sub(path(Math.min(1, .155 + .86 * t)), path(.125 + .86 * t))), side));
    vertices.push(add(p, add(mul(side, -half), mul(up, wave))), add(p, mul(up, ridge)), add(p, add(mul(side, half), mul(up, -wave))), add(p, mul(up, -ridge * .55)));
    uvs.push([0, 1 - t], [.5, 1 - t], [1, 1 - t], [.5, 1 - t]);
    if (i) for (let j = 0; j < 4; j++) {
      const a = (i - 1) * 4 + j, b = (i - 1) * 4 + (j + 1) % 4;
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
  }
  mesh(material, vertices, uvs, indices, true);
}

function fiddlehead(root, angle, height, material) {
  const side = [Math.sin(angle), 0, Math.cos(angle)];
  const path = t => {
    if (t < .56) return add(root, add(mul(side, t * .025), [0, height * t / .56, 0]));
    const a = (t - .56) / .44 * Math.PI * 1.60;
    const radius = height * .12 * (1 - .55 * (t - .56) / .44);
    return add(root, add(mul(side, .014 + radius * Math.sin(a)), [0, height + radius * (1 - Math.cos(a)), 0]));
  };
  stem(material, path, .007, 8);
}

let sharedTextures;
async function leafTextures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const x = Math.abs(u - .5), midrib = Math.exp(-Math.pow(x / .015, 2));
      const branch = Math.abs(Math.sin((v + x * .65) * Math.PI * 10));
      const vein = branch < .12 && x > .027 ? .045 * (1 - x) : 0;
      const shade = .94 + midrib * .045 + vein + (noise(u, v, 18, 62) - .5) * .025;
      return PALETTE.ivory.map(c => c * shade);
    }, { quality: 88 }),
    texture(128, (u, v) => {
      const vein = Math.exp(-Math.pow((u - .5) / .017, 2));
      const ribs = Math.pow(Math.max(0, Math.cos((v + Math.abs(u - .5) * .28) * Math.PI * 25)), 12);
      return PALETTE.ivory.map(c => c * (.94 + vein * .05 + ribs * .025 + (noise(u, v, 14, 6262) - .5) * .018));
    }, { quality: 88 }),
  ]);
  return sharedTextures;
}

// An exact affine fit of the actual vertices, not an invisible bounds object.
function fitCatalog(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]);
  }
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : size[k] / 2);
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.name.includes(s.name) || row.short.includes(s.key));
  if (!spec) throw new Error(`Unknown nat062 species: ${row.name}`);
  const spread = /넓게|비대칭/.test(row.name) || /002/.test(row.short);
  const rand = randomFor(spec.key + ':' + row.short + ':' + row.name);
  const first = allParts().length;
  const base = green(spec.green), young = green(spec.young);
  const copper = tint(PALETTE.clay, [.93, .74, .49]);
  const rachis = spec.kind === 'fan' ? tint(PALETTE.charcoal, [.54, .57, .43]) : tint(PALETTE.sage, [.35, .48, .22]);
  const materials = [
    { name: `${spec.key}: mature green vein`, color: [...base, 1], texture: 0 },
    { name: `${spec.key}: fresh green tips`, color: [...young, 1], texture: 0 },
    { name: `${spec.key}: sheltered leaf`, color: [...mul(base, .86), 1], texture: 0 },
    { name: `${spec.key}: tapered rachis`, color: [...rachis, 1], texture: 1 },
    { name: `${spec.key}: ${spec.copper ? 'copper young frond' : 'new growth'}`, color: [...(spec.copper ? copper : young), 1], texture: 0 },
    { name: `${spec.key}: plum rachis`, color: [...tint(PALETTE.lilac, [.45, .29, .35]), 1], texture: 1 },
    { name: `${spec.key}: broad rippled blade`, color: [...base, 1], texture: 1 },
  ];
  const roots = spread ? [[-.23, .15, 1.00], [.20, -.21, .90], [-.15, -.30, .75], [.24, .28, .81]] : [[-.19, .12, .92], [.18, .09, 1.00], [-.04, -.24, .84]];
  let order = 0;
  for (let c = 0; c < roots.length; c++) {
    const [x, z, size] = roots[c];
    const turn = spec.phase * .33;
    const root = [(x * Math.cos(turn) + z * Math.sin(turn)) * spec.root + (rand() - .5) * .045, 0, (z * Math.cos(turn) - x * Math.sin(turn)) * spec.root + (rand() - .5) * .050];
    const count = spec.kind === 'strap' ? 6 : spread && c > 1 ? 2 : 3;
    for (let f = 0; f < count; f++, order++) {
      const angle = spec.phase + c * 1.13 + f * TAU / count + (rand() - .5) * .37;
      const tier = spec.kind === 'fan' ? [1.04, .65, .83][f % 3] : f === 0 ? 1.04 : .94;
      const height = spec.rise * size * (.85 + rand() * .22) * tier;
      const reach = spec.reach * size * (.86 + rand() * .26) * (f === 0 ? .72 : 1.12);
      const fresh = spec.copper && ((c + f) % 3 === 0);
      if (spec.kind === 'strap') strap(root, angle, reach, height, rand, f % 4 === 0 ? 1 : 6);
      else if (spec.kind === 'fan') maidenhair(root, angle, reach, height, spec, rand, order);
      else compound(root, angle, reach, height, spec, rand, fresh, order);
    }
    // A small living crown is made of petiole bases, never a ground mat.
    for (let k = 0; k < 2; k++) {
      const a = spec.phase + k * 2.4 + c;
      leaflet(1, add(root, [0, .012, 0]), [Math.sin(a) * .55, 1, Math.cos(a) * .55], spec.kind === 'fan' ? .065 : .10, spec.kind === 'fan' ? .045 : .024, spec.kind === 'fan' ? 'fan' : 'lance');
    }
    if (c === 0) fiddlehead(add(root, [.027, 0, -.019]), spec.phase, .23, spec.copper ? 4 : spec.kind === 'painted' ? 5 : 1);
  }
  fitCatalog(allParts().slice(first), row);
  return { materials, textures: await leafTextures(), bake: { rays: 32, far: Math.min(row.h * .20, .10), strength: .28 } };
}
