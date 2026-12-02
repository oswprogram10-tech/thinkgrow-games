// The approved tiny rodents keep their existing builder. These larger pets are
// refined from welded source surfaces, with an exact bounding box per body part.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const mean = (a, b) => a.map((v, k) => (v + b[k]) / 2);
let furTexture;
function sharedFurTexture() {
  // Neutral micro-shadows multiply the measured coat color; no hue or pale wash.
  if (!furTexture) {
    let strokes = '';
    for (let i = 0; i < 240; i++) {
      const x = (i * 47.37) % 128, y = (i * 31.73) % 128, length = 2.2 + i % 4;
      strokes += `<path d="M${x.toFixed(2)},${y.toFixed(2)}q-0.5,${(length * .5).toFixed(2)} 0.2,${length.toFixed(2)}"/>`;
    }
    furTexture = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="white"/><g fill="none" stroke="black" stroke-opacity="0.018" stroke-width="0.55">${strokes}</g></svg>`, 128, 128);
  }
  return furTexture;
}

export function readAnimalGlb(file) {
  const bytes = readFileSync(file);
  let json, binary;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4);
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', at + 8, at + 8 + length));
    if (type === 0x004e4942) binary = bytes.subarray(at + 8, at + 8 + length);
    at += 8 + length;
  }
  function attribute(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const n = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 })[a.type];
    const width = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 })[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * n;
    const reader = ({ 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' })[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = binary[reader](start + i * stride + k * width);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (width * 8) - 1) : value;
    }));
  }
  return { json, binary, attribute, bytes: bytes.length };
}

export function bounds(vertices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of vertices) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
  }
  return { min, max, center: mean(min, max), size: sub(max, min) };
}

export function sourceParts(row) {
  const glb = readAnimalGlb(`${ORIGINALS}/${row.short}.glb`), parts = [];
  for (const mesh of glb.json.meshes) for (const primitive of mesh.primitives) {
    const P = glb.attribute(primitive.attributes.POSITION), C = glb.attribute(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? P.map((_, i) => i) : glb.attribute(primitive.indices).flat();
    const factor = glb.json.materials[primitive.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const vertices = [], colors = [], welded = new Map(), remap = [];
    P.forEach((p, i) => {
      const color = C[i].slice(0, 3).map((v, k) => v * factor[k]);
      const key = `${p.map((v) => v.toFixed(7)).join(',')}/${color.map((v) => v.toFixed(6)).join(',')}`;
      if (!welded.has(key)) { welded.set(key, vertices.length); vertices.push(p); colors.push(color); }
      remap[i] = welded.get(key);
    });
    const parent = vertices.map((_, i) => i);
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const faces = [];
    for (let i = 0; i < indices.length; i += 3) {
      const f = indices.slice(i, i + 3).map((j) => remap[j]);
      if (new Set(f).size < 3) continue;
      parent[root(f[1])] = root(f[0]); parent[root(f[2])] = root(f[0]); faces.push(f);
    }
    const groups = new Map();
    vertices.forEach((_, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    const faceGroups = new Map();
    for (const f of faces) { const r = root(f[0]); if (!faceGroups.has(r)) faceGroups.set(r, []); faceGroups.get(r).push(f); }
    for (const [key, ids] of groups) {
      const sourceFaces = faceGroups.get(key);
      if (!sourceFaces?.length) continue;
      const local = new Map(ids.map((id, i) => [id, i]));
      const v = ids.map((id) => vertices[id]);
      parts.push({ vertices: v, faces: sourceFaces.map((f) => f.map((i) => local.get(i))), color: colors[ids[0]], primitive: primitive.material, box: bounds(v) });
    }
  }
  const box = bounds(parts.flatMap((p) => p.vertices));
  const target = [row.w, row.h, row.d], center = [0, row.h / 2, 0];
  const normalize = (p) => p.map((v, k) => (v - box.center[k]) * target[k] / box.size[k] + center[k]);
  for (const p of parts) { p.vertices = p.vertices.map(normalize); p.box = bounds(p.vertices); }
  const nodes = Object.fromEntries(glb.json.nodes.filter((n) => n.translation).map((n) => [n.name, { ...n, position: normalize(n.translation) }]));
  return { parts, nodes };
}

// Loop subdivision softens the original mesh without guessing new proportions.
// Refit every component individually; no final whole-animal squash is needed.
function subdivide(mesh) {
  const { vertices: P, faces: F } = mesh, neighbors = P.map(() => new Set()), edges = new Map();
  const edgeKey = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
  for (const [a, b, c] of F) for (const [u, v, opposite] of [[a, b, c], [b, c, a], [c, a, b]]) {
    neighbors[u].add(v); neighbors[v].add(u);
    const key = edgeKey(u, v);
    if (!edges.has(key)) edges.set(key, { u, v, opposite: [] });
    edges.get(key).opposite.push(opposite);
  }
  const boundary = P.map(() => []);
  for (const e of edges.values()) if (e.opposite.length === 1) { boundary[e.u].push(e.v); boundary[e.v].push(e.u); }
  const V = P.map((p, i) => {
    if (boundary[i].length === 2) return p.map((v, k) => .75 * v + .125 * (P[boundary[i][0]][k] + P[boundary[i][1]][k]));
    const adjacent = [...neighbors[i]], n = adjacent.length;
    if (!n) return [...p];
    const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    return p.map((v, k) => (1 - n * beta) * v + beta * adjacent.reduce((sum, j) => sum + P[j][k], 0));
  });
  for (const e of edges.values()) {
    e.index = V.length;
    V.push(e.opposite.length === 2 ? P[e.u].map((v, k) => .375 * (v + P[e.v][k]) + .125 * (P[e.opposite[0]][k] + P[e.opposite[1]][k])) : mean(P[e.u], P[e.v]));
  }
  const faces = [];
  for (const [a, b, c] of F) {
    const ab = edges.get(edgeKey(a, b)).index, bc = edges.get(edgeKey(b, c)).index, ca = edges.get(edgeKey(c, a)).index;
    faces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  return { vertices: V, faces };
}

function refit(mesh, box) {
  const current = bounds(mesh.vertices);
  mesh.vertices = mesh.vertices.map((p) => p.map((v, k) => box.min[k] + (v - current.min[k]) * box.size[k] / (current.size[k] || 1)));
  return mesh;
}

function registerMesh(material, mesh, label) {
  const normals = mesh.vertices.map(() => [0, 0, 0]);
  for (const [a, b, c] of mesh.faces) {
    const n = cross(sub(mesh.vertices[b], mesh.vertices[a]), sub(mesh.vertices[c], mesh.vertices[a]));
    for (const id of [a, b, c]) for (let k = 0; k < 3; k++) normals[id][k] += n[k];
  }
  const box = bounds(mesh.vertices);
  const part = {
    material, positions: mesh.vertices.flat(), normals: normals.map(unit).flat(),
    uvs: mesh.vertices.flatMap((p) => [(p[0] - box.min[0]) / (box.size[0] || 1), (p[1] - box.min[1]) / (box.size[1] || 1)]),
    indices: mesh.faces.flat(), box: { min: box.min, max: box.max }, anatomy: label,
  };
  allParts().push(part);
  return part;
}

// A closed, gently convex blade with rounded sides and a tall pointed tip.
// Its height, thickness, spread and root location come from the original ear.
function earBlade(source) {
  const box = source.box;
  const base = source.vertices.filter((p) => p[1] < box.min[1] + box.size[1] * .2);
  const tip = source.vertices.filter((p) => p[1] > box.max[1] - box.size[1] * .2);
  const baseZ = base.reduce((sum, p) => sum + p[2], 0) / base.length;
  const tipZ = tip.reduce((sum, p) => sum + p[2], 0) / tip.length;
  const sides = 12, rings = 12, vertices = [], faces = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const profile = Math.max(.008, (1 - t) ** .88);
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides;
      const c = Math.cos(a), s = Math.sin(a);
      const z = baseZ + (tipZ - baseZ) * t;
      // Nearly flat front faces retain the original pink insert's surface;
      // rounded cross sections soften the outline without burying the insert.
      vertices.push([box.center[0] + box.size[0] / 2 * profile * Math.sign(c) * Math.abs(c) ** .72, box.min[1] + t * box.size[1], z + (box.size[2] - Math.abs(tipZ - baseZ)) / 2 * Math.sign(s) * Math.abs(s) ** .25]);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = b + sides, d = a + sides;
    faces.push([a, c, b], [a, d, c]);
  }
  for (const j of [0, rings]) {
    const id = vertices.length; vertices.push([box.center[0], box.min[1] + j / rings * box.size[1], j ? tipZ : baseZ]);
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i, b = j * sides + (i + 1) % sides;
      faces.push(j === 0 ? [id, a, b] : [id, b, a]);
    }
  }
  return refit({ vertices, faces }, box);
}

const FEATURES = {
  dog: { neck: 25, head: 26, muzzle: 27, nose: 28, ears: [31, 32], tail: 33, paws: [3, 9, 15, 21] },
  cat: { neck: 25, head: 26, muzzle: 27, nose: 28, ears: [31, 33], inner: [32, 34], tail: 35, paws: [3, 9, 15, 21] },
  chinchilla: { neck: 15, head: 16, muzzle: 17, nose: 18, ears: [21, 22], tail: 23, haunches: [4, 11], paws: [3, 7, 10, 14] },
  rabbit: { neck: 15, head: 16, muzzle: 17, nose: 18, ears: [21, 23], inner: [22, 24], tail: 25, haunches: [4, 11], paws: [3, 7, 10, 14] },
};

export default async function makeMeasuredAnimal(row, geometry) {
  const { ellipsoid, tube } = geometry, kind = row.short.slice(5, -7), feature = FEATURES[kind];
  if (!feature) throw new Error(`No measured anatomy for ${row.short}`);
  const source = sourceParts(row), bodyParts = source.parts.filter((p) => p.primitive === 0);
  const materials = [], colorMaterials = new Map();
  const materialFor = (rgb, name = 'Original animal color') => {
    const key = rgb.map((v) => v.toFixed(6)).join(',');
    if (!colorMaterials.has(key)) {
      colorMaterials.set(key, materials.length);
      materials.push({ name, color: [...rgb, 1] });
    }
    return colorMaterials.get(key);
  };
  const coat = materialFor(bodyParts[0].color, `${row.name} original coat`);
  materials[coat].texture = 0;
  const nosePart = bodyParts[feature.nose];
  const dark = materialFor(nosePart.color, 'Original charcoal nose and mouth');
  const eyeParts = source.parts.filter((p) => p.primitive === 2);
  const lightColor = eyeParts.reduce((best, p) => p.color.reduce((s, v) => s + v, 0) > best.reduce((s, v) => s + v, 0) ? p.color : best, [0, 0, 0]);
  const highlight = materialFor(lightColor, 'Original warm eye highlights');
  const measured = [];
  for (let i = 0; i < source.parts.length; i++) {
    const p = source.parts[i], bodyIndex = p.primitive === 0 ? bodyParts.indexOf(p) : -1;
    let mesh = { vertices: p.vertices.map((v) => [...v]), faces: p.faces };
    const isEar = feature.ears.includes(bodyIndex), isInner = feature.inner?.includes(bodyIndex);
    if ((kind === 'rabbit' || kind === 'cat') && (isEar || isInner)) mesh = earBlade(p);
    else if (p.primitive === 0 && [0, feature.neck, feature.head, feature.muzzle, feature.tail, ...feature.ears, ...(feature.haunches || [])].includes(bodyIndex)) mesh = refit(subdivide(mesh), p.box);
    const part = registerMesh(materialFor(p.color), mesh, `${p.primitive}:${bodyIndex >= 0 ? bodyIndex : i}`);
    measured.push({ source: p.box, refined: bounds(mesh.vertices), label: part.anatomy });
  }

  const firstDetail = allParts().length;
  const muzzle = bodyParts[feature.muzzle].box, nose = nosePart.box;
  // Six small-detail families: nostrils, philtrum, lip line, whisker follicles,
  // whiskers, toe creases/claws, ear folds, and tiny eye catchlights.
  for (const side of [-1, 1]) {
    ellipsoid(dark, [nose.center[0] + side * nose.size[0] * .25, nose.center[1] + nose.size[1] * .12, nose.max[2] - nose.size[2] * .10], nose.size.map((v) => v * .13), {}, 8, 5);
    const mouth = [side * muzzle.size[0] * .24, muzzle.center[1] - muzzle.size[1] * .28, muzzle.max[2] - muzzle.size[2] * .13];
    tube(dark, [[0, nose.min[1], nose.center[2]], [0, mouth[1] + muzzle.size[1] * .07, mouth[2]], mouth], [row.w * .0024, row.w * .0021, row.w * .0012], 5);
    for (let q = 0; q < 3; q++) {
      const y = muzzle.center[1] + (q - 1) * muzzle.size[1] * .12;
      const x = side * muzzle.size[0] * (.22 + q * .025), z = muzzle.max[2] - muzzle.size[2] * (.13 + q * .035);
      ellipsoid(dark, [x, y, z], [row.w * .0035, row.w * .0035, row.w * .0025], {}, 6, 4);
      tube(dark, [[x, y, z - row.d * .001], [side * muzzle.size[0] * .43, y + (q - 1) * row.h * .007, z + row.d * .003], [side * Math.min(row.w * .44, muzzle.size[0] * .72), y + (q - 1) * row.h * .017, z - row.d * .004]], [row.w * .0016, row.w * .0012, row.w * .00045], 5);
    }
    const eye = source.nodes[side < 0 ? 'eye.left' : 'eye.right'];
    if (eye) {
      const n = eye.extras.normal;
      const e = eye.position.map((v, k) => v + n[k] * row.w * .007);
      ellipsoid(highlight, [e[0] - side * row.w * .003, e[1] + row.w * .004, e[2]], [row.w * .004, row.w * .004, row.w * .003], {}, 8, 5);
    }
  }
  for (const index of feature.paws) {
    const paw = bodyParts[index].box;
    for (const side of [-1, 1]) {
      const x = paw.center[0] + side * paw.size[0] * .17;
      const z = paw.max[2] - paw.size[2] * .15, y = paw.center[1] + paw.size[1] * .27;
      tube(coat, [[x, y, z - paw.size[2] * .12], [x, y + paw.size[1] * .06, z]], [row.w * .0023, row.w * .001], 5);
      ellipsoid(highlight, [x, y - paw.size[1] * .11, z + paw.size[2] * .045], [paw.size[0] * .055, paw.size[1] * .06, paw.size[2] * .035], {}, 8, 5);
    }
  }
  // Fold ridges stay the source coat color: pink is only used where originally pink.
  for (const index of feature.ears) {
    const ear = bodyParts[index].box;
    const ridgeZ = ear.max[2] - ear.size[2] * .18;
    tube(coat, [[ear.center[0] - ear.size[0] * .20, ear.center[1] - ear.size[1] * .20, ridgeZ], [ear.center[0] - ear.size[0] * .26, ear.center[1], ridgeZ], [ear.center[0], ear.center[1] + ear.size[1] * .20, ridgeZ - ear.size[2] * .10]], [row.w * .0028, row.w * .0023, row.w * .0012], 6);
  }
  // Added features cannot stretch the catalog box or silently rescale body parts.
  const limits = [[-row.w / 2, row.w / 2], [0, row.h], [-row.d / 2, row.d / 2]];
  for (const part of allParts().slice(firstDetail)) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] = Math.max(limits[i % 3][0] + 1e-7, Math.min(limits[i % 3][1] - 1e-7, part.positions[i]));
    const b = bounds(Array.from({ length: part.positions.length / 3 }, (_, i) => part.positions.slice(i * 3, i * 3 + 3)));
    part.box = { min: b.min, max: b.max };
  }
  for (const p of measured) for (let k = 0; k < 3; k++) {
    if (Math.abs(p.refined.size[k] - p.source.size[k]) > 1e-6 || Math.abs(p.refined.center[k] - p.source.center[k]) > 1e-6) throw new Error(`Anatomy changed: ${row.short} ${p.label}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} exceeds 6000 points`);
  console.log(`  measured ${measured.length} original parts; exact per-part bounds; ${points} points`);
  return { materials, textures: [await sharedFurTexture()], bake: { rays: 24, far: Math.max(.008, row.h * .065), strength: .12 } };
}
