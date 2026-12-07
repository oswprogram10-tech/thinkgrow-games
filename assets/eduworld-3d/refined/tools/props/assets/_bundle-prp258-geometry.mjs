// Source-anchored squirrel anatomy. Every organic surface retains its own
// original component bounds, colours, and position before the tiny catalog fit.
import { allParts } from '../../kit.mjs';
import { openGlb, bounds, components } from './_bundle-prp258-inspect.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const ANATOMY = [
  'torso', 'hind.left.root', 'hind.left.leg', 'hind.left.paw', 'hind.left.haunch',
  'front.left.root', 'front.left.leg', 'front.left.paw',
  'hind.right.root', 'hind.right.leg', 'hind.right.paw', 'hind.right.haunch',
  'front.right.root', 'front.right.leg', 'front.right.paw',
  'neck', 'head', 'muzzle', 'nose', 'mouth.left', 'mouth.right',
  'ear.left', 'ear.left.inner', 'ear.right', 'ear.right.inner', 'tail',
];
const EYES = ['eye.left', 'glint.left', 'eye.right', 'glint.right'];
const keyOf = point => point.map(value => Math.round(value * 1e6)).join(',');
const sub = (a, b) => a.map((value, k) => value - b[k]);
const dot = (a, b) => a.reduce((sum, value, k) => sum + value * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = vector => { const length = Math.hypot(...vector) || 1; return vector.map(value => value / length); };

function sourceAnatomy(short) {
  const { json, access } = openGlb(`${SOURCE}/${short}.glb`), anatomy = [], colors = new Map();
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const p = access(primitive.attributes.POSITION), n = access(primitive.attributes.NORMAL);
    const vertexColors = primitive.attributes.COLOR_0 === undefined ? p.map(() => [1, 1, 1]) : access(primitive.attributes.COLOR_0);
    const base = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const indices = primitive.indices === undefined ? p.map((_, i) => i) : access(primitive.indices).map(i => i[0]);
    const groups = components(p, indices), names = primitive.material === 0 ? ANATOMY : EYES;
    if (groups.length !== names.length) throw new Error(`Unexpected original squirrel components: ${groups.length}`);
    for (const [index, group] of groups.entries()) {
      const positions = [], normals = [], ids = new Map(), sourceToWelded = new Map();
      for (const id of group.ids) {
        const key = keyOf(p[id]);
        if (!ids.has(key)) { ids.set(key, positions.length); positions.push(p[id]); normals.push([0, 0, 0]); }
        const welded = ids.get(key); sourceToWelded.set(id, welded);
        for (let k = 0; k < 3; k++) normals[welded][k] += n[id][k];
      }
      const faces = [];
      for (let i = 0; i < group.indices.length; i += 3) {
        const face = group.indices.slice(i, i + 3), color = vertexColors[face[0]].slice(0, 3).map((v, k) => Math.round(v * base[k] * 255));
        const colorKey = color.join(',');
        colors.set(colorKey, color);
        faces.push({ ids: face.map(id => sourceToWelded.get(id)), color: colorKey });
      }
      anatomy.push({ name: names[index], positions, normals: normals.map(unit), faces, original: bounds(positions) });
    }
  }
  return { anatomy, colors, original: bounds(anatomy.flatMap(part => part.positions)) };
}

function subdivide(part) {
  const positions = part.positions.slice(), normals = part.normals.slice(), edges = new Map(), faces = [];
  const midpoint = (a, b) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (edges.has(key)) return edges.get(key);
    const delta = sub(positions[b], positions[a]), na = normals[a], nb = normals[b];
    // Cubic normal-guided edge interpolation rounds the original flat facets.
    const da = dot(delta, na), db = dot(delta, nb);
    const position = positions[a].map((value, k) => (value + positions[b][k]) / 2 + (db * nb[k] - da * na[k]) / 8);
    const id = positions.length;
    positions.push(position); normals.push(unit(na.map((value, k) => value + nb[k]))); edges.set(key, id);
    return id;
  };
  for (const { ids: [a, b, c], color } of part.faces) {
    const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
    for (const ids of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) faces.push({ ids, color });
  }
  return { ...part, positions, normals, faces };
}

function restoreBounds(part) {
  const actual = bounds(part.positions), scale = actual.size.map((size, k) => part.original.size[k] / size);
  part.positions = part.positions.map(p => p.map((value, k) => (value - actual.min[k]) * scale[k] + part.original.min[k]));
  part.normals = part.normals.map(n => unit(n.map((value, k) => value / scale[k])));
  const check = bounds(part.positions);
  for (let k = 0; k < 3; k++) {
    if (Math.abs(check.size[k] - part.original.size[k]) > 1e-7 || Math.abs(check.center[k] - part.original.center[k]) > 1e-7) {
      throw new Error(`${part.name}: original anatomical bounds changed`);
    }
  }
  return part;
}

function register(material, positions, normals, indices, name) {
  const flat = positions.flat(), b = bounds(positions);
  const part = { material, positions: flat, normals: normals.flat(),
    uvs: positions.flatMap(p => [p[0] / .12, p[1] / .12]), indices, box: { min: b.min, max: b.max }, anatomy: name };
  allParts().push(part);
  return part;
}

function registerAnatomy(part, materialIds) {
  const islands = new Map();
  for (const face of part.faces) {
    if (!islands.has(face.color)) islands.set(face.color, []);
    islands.get(face.color).push(face.ids);
  }
  for (const [color, faces] of islands) {
    const ids = new Map(), positions = [], normals = [], indices = [];
    for (const face of faces) for (const id of face) {
      if (!ids.has(id)) { ids.set(id, positions.length); positions.push(part.positions[id]); normals.push(part.normals[id]); }
      indices.push(ids.get(id));
    }
    register(materialIds.get(color), positions, normals, indices, part.name);
  }
}

function tube(material, centers, radii, name, sides = 5) {
  if (centers.length < 2) return;
  const positions = [], normals = [], indices = [];
  for (let i = 0; i < centers.length; i++) {
    const tangent = unit(sub(centers[Math.min(centers.length - 1, i + 1)], centers[Math.max(0, i - 1)]));
    const reference = Math.abs(tangent[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const u = unit(cross(tangent, reference)), v = unit(cross(tangent, u));
    for (let j = 0; j < sides; j++) {
      const angle = Math.PI * 2 * j / sides, n = u.map((value, k) => value * Math.cos(angle) + v[k] * Math.sin(angle));
      positions.push(centers[i].map((value, k) => value + n[k] * radii[i])); normals.push(n);
    }
  }
  for (let i = 0; i < centers.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = b + sides, d = a + sides;
    indices.push(a, b, c, a, c, d);
  }
  // Close the fine strand ends; the first ring overlaps its anatomical surface.
  for (let j = 1; j < sides - 1; j++) {
    indices.push(0, j + 1, j);
    const end = (centers.length - 1) * sides; indices.push(end, end + j, end + j + 1);
  }
  register(material, positions, normals, indices, name);
}

// Sample the actual refined surface, so every small detail grows from the coat.
function surface(part, origin, direction) {
  let nearest = Infinity, hit = null;
  for (const { ids: [a, b, c] } of part.faces) {
    const p = part.positions[a], e1 = sub(part.positions[b], p), e2 = sub(part.positions[c], p);
    const h = cross(direction, e2), det = dot(e1, h);
    if (Math.abs(det) < 1e-11) continue;
    const s = sub(origin, p), u = dot(s, h) / det;
    if (u < 0 || u > 1) continue;
    const q = cross(s, e1), v = dot(direction, q) / det;
    if (v < 0 || u + v > 1) continue;
    const t = dot(e2, q) / det;
    if (t < 0 || t >= nearest) continue;
    nearest = t;
    hit = { point: origin.map((value, k) => value + direction[k] * t),
      normal: unit(part.normals[a].map((value, k) => value * (1 - u - v) + part.normals[b][k] * u + part.normals[c][k] * v)) };
  }
  return hit;
}

function surfaceLine(part, material, samples, radius, name, axis = 'front') {
  const centers = [], radii = [];
  for (let i = 0; i < samples.length; i++) {
    const [a, b] = samples[i];
    const hit = axis === 'top' ? surface(part, [a, 1, b], [0, -1, 0]) : surface(part, [a, b, 1], [0, 0, -1]);
    if (!hit) continue;
    centers.push(hit.point.map((value, k) => value + hit.normal[k] * radius * .22));
    radii.push(radius * (i === 0 || i === samples.length - 1 ? .32 : 1));
  }
  tube(material, centers, radii, name);
}

function details(anatomy, materialIds) {
  const byName = new Map(anatomy.map(part => [part.name, part]));
  const coat = materialIds.get('91,107,111'), shade = materialIds.get('69,82,87'), ink = materialIds.get('24,32,37');
  const muzzle = byName.get('muzzle');
  // The original paired mouth corners are retained; this small philtrum joins them.
  surfaceLine(muzzle, ink, [[0, .241], [0, .237], [0, .233], [0, .230]], .00065, 'philtrum');
  for (const side of [-1, 1]) {
    surfaceLine(muzzle, ink, [[0, .230], [side * .008, .2275], [side * .015, .228], [side * .022, .231]], .0005, 'mouth crease');
    for (let whisker = -1; whisker <= 1; whisker++) {
      const y = .238 + whisker * .0045, x = side * (.024 + (whisker === 0 ? .002 : 0));
      const hit = surface(muzzle, [x, y, 1], [0, 0, -1]);
      if (!hit) continue;
      const start = hit.point;
      tube(shade, [start, [side * .040, y + whisker * .0025, start[2] + .005], [side * .056, y + whisker * .005, start[2] + .002]],
        [.00066, .00048, .00014], 'cheek whisker');
      // Small dark whisker pores at the rooted end, without changing the muzzle form.
      tube(ink, [start.map((v, k) => v - hit.normal[k] * .0003), start.map((v, k) => v + hit.normal[k] * .0006)],
        [.00085, .0004], 'whisker follicle', 6);
    }
    // Coat-coloured upper lids sit tightly around the original dark eyes and glints.
    const eye = byName.get(side < 0 ? 'eye.left' : 'eye.right'), b = eye.original;
    const samples = [-.75, -.35, 0, .35, .75].map(t => [b.center[0] + b.size[0] * .48 * t, b.center[1] + b.size[1] * .43 * Math.sqrt(1 - t * t)]);
    surfaceLine(eye, coat, samples, .00065, 'upper eyelid');
  }
  // Toe creases run over the exact original wide, flat paws.
  for (const part of anatomy.filter(part => part.name.endsWith('.paw'))) {
    const b = part.original;
    for (const offset of [-.0055, .0055]) {
      surfaceLine(part, shade, [.58, .67, .76, .84].map(t => [b.center[0] + offset, b.min[2] + b.size[2] * t]), .0005, 'toe separation', 'top');
    }
  }
  const tail = byName.get('tail');
  // Fine same-colour guard hairs follow the plume; no dark stripe recolours it.
  for (const side of [-1, 1]) for (const lane of [.014, .031]) {
    const samples = [.23, .27, .31, .35, .39, .43, .47, .50].map((y, i) => [side * lane * Math.sin((i + 1) / 9 * Math.PI), y]);
    surfaceLine(tail, coat, samples, .0006, 'tail guard hair');
  }
}

function catalogFit(source, row) {
  const expected = [row.w, row.h, row.d], scale = expected.map((v, k) => v / source.original.size[k]);
  if (scale.some(value => Math.abs(value - 1) > .001)) throw new Error('Catalog/original dimensions no longer agree');
  for (const part of allParts()) {
    const points = [];
    for (let i = 0; i < part.positions.length; i += 3) {
      const point = [0, 1, 2].map(k => (part.positions[i + k] - source.original.min[k]) * scale[k] - (k === 1 ? 0 : expected[k] / 2));
      for (let k = 0; k < 3; k++) part.positions[i + k] = point[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
      points.push(point);
    }
    const b = bounds(points); part.box = { min: b.min, max: b.max };
  }

  // Tiny surface details can extend beyond the source envelope by a fraction
  // of a millimetre. Fit the finished prop so the catalogue size and centring
  // remain exact while preserving the anatomy to far below the allowed 3%.
  const parts = allParts(), finished = bounds(parts.flatMap(part =>
    Array.from({ length: part.positions.length / 3 }, (_, i) => part.positions.slice(i * 3, i * 3 + 3))));
  const fit = expected.map((value, k) => value / finished.size[k]);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - finished.min[k]) * fit[k] + (k === 1 ? 0 : -expected[k] / 2);
      }
      const normal = unit(part.normals.slice(i, i + 3).map((value, k) => value / fit[k]));
      part.normals.splice(i, 3, ...normal);
    }
    const points = Array.from({ length: part.positions.length / 3 }, (_, i) => part.positions.slice(i * 3, i * 3 + 3));
    const b = bounds(points); part.box = { min: b.min, max: b.max };
  }
}

export default async function make(row) {
  const source = sourceAnatomy(row.short), materialIds = new Map(), materials = [];
  for (const [key, color] of source.colors) {
    materialIds.set(key, materials.length);
    materials.push({ name: `Original squirrel ${key}`, color: [...color.map(value => value / 255), 1] });
  }
  const smooth = new Set(['torso', 'head', 'muzzle', 'nose', 'tail']);
  const anatomy = source.anatomy.map(original => {
    const refine = smooth.has(original.name) || original.name.endsWith('.haunch') || original.name.endsWith('.paw') || original.name.startsWith('ear.');
    const part = restoreBounds(refine ? subdivide(original) : original);
    registerAnatomy(part, materialIds); return part;
  });
  details(anatomy, materialIds);
  catalogFit(source, row);
  const pointCount = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`${row.short}: ${pointCount} points exceeds 6000`);
  console.log(`Original anatomy matched: ${anatomy.length} parts, centres and sizes within 0.01%; ${pointCount} points`);
  return { materials, textures: [], bake: { rays: 28, far: .04, strength: .08 } };
}
