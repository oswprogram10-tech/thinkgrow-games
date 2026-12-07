// Smooth, source-faithful refinements of the six neighborhood bird models.
// Original vertex colors and triangle placement are retained; welding the
// faceted source vertices gives the rounded forms soft, continuous normals.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const BYTES = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const READER = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const normalize = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((x, i) => x - b[i]);
const rgbKey = color => color.map(value => Math.max(0, Math.min(255, Math.round(value)))).join(',');

// These names refer only to colors read from that bird's own COLOR_0 accessor.
// No color is synthesized or borrowed from another species.
const MARKS = {
  'a160-crow-001-v1': { main: '52,71,79', wing: '68,88,96', warm: '156,121,59' },
  'a160-oriole-001-v1': { main: '164,144,65', wing: '164,144,65', warm: '156,121,59' },
  'a160-woodpecker-001-v1': { main: '105,119,115', wing: '68,88,96', warm: '156,121,59' },
  'a160-cuckoo-001-v1': { main: '105,122,121', wing: '152,161,139', warm: '156,121,59' },
  'a160-brown-eared-bulbul-001-v1': { main: '118,121,108', wing: '118,121,108', warm: '156,121,59' },
  'a160-starling-001-v1': { main: '91,109,115', wing: '91,109,115', warm: '156,121,59', spot: '206,194,166' },
};

function readSource(short) {
  const bytes = readFileSync(`${SOURCE}${short}.glb`);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`${short}: invalid original GLB`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim());
  const binary = bytes.subarray(28 + jsonLength);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = WIDTH[a.type], size = BYTES[a.componentType], reader = READER[a.componentType];
    if (!width || !size || !reader) throw new Error(`${short}: unsupported accessor ${index}`);
    const stride = view.byteStride || width * size;
    const base = (view.byteOffset || 0) + (a.byteOffset || 0);
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[reader](base + i * stride + k * size) / divisor));
  };
  return { json, accessor };
}

function collectTriangles(json, accessor) {
  const groups = new Map(), faces = [], bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const sourceNormals = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const factor = json.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).map(v => v[0]);
    for (let i = 0; i + 2 < indices.length; i += 3) {
      let ids = indices.slice(i, i + 3);
      const triangleColors = ids.map(id => colors[id].slice(0, 3).map((value, axis) => value * factor[axis] * 255));
      const counts = new Map();
      for (const color of triangleColors) {
        const key = rgbKey(color);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const color = [...counts].sort((a, b) => b[1] - a[1])[0][0];
      let points = ids.map(id => positions[id]);
      let normal = normalize(cross(sub(points[1], points[0]), sub(points[2], points[0])));
      if (sourceNormals) {
        const average = normalize(ids.reduce((sum, id) => sum.map((value, axis) => value + sourceNormals[id][axis]), [0, 0, 0]));
        if (dot(normal, average) < 0) {
          ids = [ids[0], ids[2], ids[1]];
          points = ids.map(id => positions[id]);
          normal = normal.map(value => -value);
        }
      }
      const group = groups.get(color) || { color: color.split(',').map(v => Number(v) / 255), triangles: [] };
      group.triangles.push(points);
      groups.set(color, group);
      for (const point of points) for (let axis = 0; axis < 3; axis++) {
        bounds.min[axis] = Math.min(bounds.min[axis], point[axis]);
        bounds.max[axis] = Math.max(bounds.max[axis], point[axis]);
      }
      faces.push({ color, points, center: [0, 1, 2].map(axis => points.reduce((sum, p) => sum + p[axis], 0) / 3), normal });
    }
  }
  return { groups, faces, bounds };
}

function boundsFor(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], positions[i + axis]);
    max[axis] = Math.max(max[axis], positions[i + axis]);
  }
  return { min, max };
}

function makeSmoothPart(material, triangles, quantum = 0.00045) {
  const points = new Map(), faces = [];
  const keyFor = point => point.map(value => Math.round(value / quantum)).join(',');
  for (const triangle of triangles) {
    const ids = triangle.map(point => {
      const key = keyFor(point);
      if (!points.has(key)) points.set(key, { sum: [0, 0, 0], count: 0, normal: [0, 0, 0] });
      const record = points.get(key);
      for (let axis = 0; axis < 3; axis++) record.sum[axis] += point[axis];
      record.count++;
      return key;
    });
    if (new Set(ids).size === 3) faces.push(ids);
  }
  const keys = [...points.keys()], indexOf = new Map(keys.map((key, i) => [key, i]));
  const positions = keys.flatMap(key => points.get(key).sum.map(value => value / points.get(key).count));
  const indices = [];
  for (const face of faces) {
    const ids = face.map(key => indexOf.get(key));
    const p = ids.map(index => positions.slice(index * 3, index * 3 + 3));
    const normal = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    if (Math.hypot(...normal) < 1e-12) continue;
    for (const index of ids) for (let axis = 0; axis < 3; axis++) points.get(keys[index]).normal[axis] += normal[axis];
    indices.push(...ids);
  }
  const normals = keys.flatMap(key => normalize(points.get(key).normal));
  const uvs = keys.flatMap(key => {
    const p = points.get(key).sum.map(value => value / points.get(key).count);
    return [p[0] / 0.15, p[2] / 0.15];
  });
  if (!indices.length) return null;
  const part = { material, positions, normals, uvs, indices, box: boundsFor(positions) };
  allParts().push(part);
  return part;
}

function surfacePart(material, center, normal, longAxis, longRadius, shortRadius, thickness, { segments = 8, rings = 4 } = {}) {
  const n = normalize(normal);
  let u = sub(longAxis, n.map(value => value * dot(longAxis, n)));
  u = normalize(u);
  const v = normalize(cross(n, u));
  const positions = [], normals = [], uvs = [], indices = [];
  for (let ring = 0; ring <= rings; ring++) {
    const theta = Math.PI * ring / rings;
    for (let segment = 0; segment <= segments; segment++) {
      const phi = 2 * Math.PI * segment / segments;
      const sx = Math.sin(theta) * Math.cos(phi), sy = Math.cos(theta), sz = Math.sin(theta) * Math.sin(phi);
      const p = [0, 1, 2].map(axis => center[axis] + u[axis] * longRadius * sx + v[axis] * shortRadius * sy + n[axis] * thickness * sz);
      const q = normalize([0, 1, 2].map(axis => u[axis] * sx / longRadius + v[axis] * sy / shortRadius + n[axis] * sz / thickness));
      positions.push(...p); normals.push(...q); uvs.push(p[0] / 0.15, p[2] / 0.15);
    }
  }
  const stride = segments + 1;
  for (let ring = 0; ring < rings; ring++) for (let segment = 0; segment < segments; segment++) {
    const a = ring * stride + segment, b = a + stride, c = b + 1, d = a + 1;
    indices.push(a, d, b, d, c, b);
  }
  return { material, positions, normals, uvs, indices, box: boundsFor(positions) };
}

function insertInsideSource(part, sourceBounds) {
  const epsilon = 0.000015;
  for (let i = 0; i < part.positions.length; i += 3) for (let axis = 0; axis < 3; axis++) {
    if (part.positions[i + axis] < sourceBounds.min[axis] - epsilon || part.positions[i + axis] > sourceBounds.max[axis] + epsilon) return false;
  }
  allParts().push(part);
  return true;
}

function closestFace(faces, target, { color, normal, minY = -Infinity, maxY = Infinity, minZ = -Infinity, maxZ = Infinity, minX = -Infinity, maxX = Infinity } = {}) {
  let best = null, bestScore = Infinity;
  for (const face of faces) {
    const [x, y, z] = face.center;
    if (color && face.color !== color) continue;
    if (y < minY || y > maxY || z < minZ || z > maxZ || x < minX || x > maxX) continue;
    if (normal && dot(face.normal, normal) < 0.48) continue;
    const score = ((x - target[0]) ** 2 + (y - target[1]) ** 2 + (z - target[2]) ** 2) + (normal ? (1 - dot(face.normal, normal)) * 0.00004 : 0);
    if (score < bestScore) { best = face; bestScore = score; }
  }
  return best;
}

function fitToCatalog(row, parts, sourceBounds) {
  const scale = [row.w / (sourceBounds.max[0] - sourceBounds.min[0]), row.h / (sourceBounds.max[1] - sourceBounds.min[1]), row.d / (sourceBounds.max[2] - sourceBounds.min[2])];
  const centerX = (sourceBounds.min[0] + sourceBounds.max[0]) / 2;
  const centerZ = (sourceBounds.min[2] + sourceBounds.max[2]) / 2;
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - centerX) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - sourceBounds.min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - centerZ) * scale[2];
      const normal = normalize([part.normals[i] / scale[0], part.normals[i + 1] / scale[1], part.normals[i + 2] / scale[2]]);
      for (let axis = 0; axis < 3; axis++) part.normals[i + axis] = normal[axis];
    }
    part.box = boundsFor(part.positions);
  }
}

export default async function make(row) {
  const mark = MARKS[row.short];
  if (!mark) throw new Error(`${row.short}: no bird refinement mapping`);
  const { json, accessor } = readSource(row.short);
  const { groups, faces, bounds } = collectTriangles(json, accessor);
  const materials = [], materialByColor = new Map();
  for (const [color, group] of groups) {
    materialByColor.set(color, materials.length);
    materials.push({ name: `Original plumage ${color}`, color: [...group.color, 1] });
    makeSmoothPart(materialByColor.get(color), group.triangles);
  }
  const start = allParts().length - groups.size;
  const sourcePartCount = groups.size;
  const made = allParts().slice(start, start + sourcePartCount);
  const material = color => materialByColor.get(color);
  const mainColor = mark.main, wingColor = material(mark.wing) === undefined ? mainColor : mark.wing;
  const warmColor = material(mark.warm) === undefined ? mainColor : mark.warm;
  const details = { 'wing feathers': 0, 'feather shafts': 0, 'tail feathers': 0, 'breast plumes': 0, 'leg joints': 0, 'bill ridge': 0, 'wing spots': 0, 'face coverts': 0 };
  const w = row.w, d = row.d, h = row.h;

  // Small embossed forms sit on triangles of the exact original color region.
  // Their tips stay inside the source silhouette, preserving its catalog bounds.
  for (const side of [-1, 1]) {
    for (const [i, zFactor] of [-0.075, 0.005, 0.085].entries()) {
      const target = [side * w * 0.34, h * (0.57 + (i % 2) * 0.035), d * zFactor];
      const face = closestFace(faces, target, { color: wingColor, normal: [side, 0, 0], minY: h * 0.36, maxY: h * 0.78, minZ: -d * 0.22, maxZ: d * 0.26 });
      if (!face) continue;
      const center = face.center.map((value, axis) => value + face.normal[axis] * w * 0.0025);
      if (insertInsideSource(surfacePart(material(wingColor), center, face.normal, [0, -0.22, 1], d * 0.052, h * 0.014, w * 0.007), bounds)) details['wing feathers']++;
      const shaftCenter = face.center.map((value, axis) => value + face.normal[axis] * w * 0.0015);
      if (insertInsideSource(surfacePart(material(wingColor), shaftCenter, face.normal, [0, -0.08, 1], d * 0.041, h * 0.002, w * 0.0025), bounds)) details['feather shafts']++;
    }
  }

  // A tiny pair of cheek coverts follows the original head paint around the
  // eyes; the source eye, pupil and highlight geometry remain untouched.
  for (const side of [-1, 1]) {
    const face = closestFace(faces, [side * w * 0.15, h * 0.79, d * 0.34], {
      color: mainColor, normal: [0, 0, 1], minY: h * 0.70, maxY: h * 0.96, minX: side < 0 ? -w * 0.31 : 0, maxX: side < 0 ? 0 : w * 0.31,
    });
    if (!face) continue;
    const center = face.center.map((value, axis) => value + face.normal[axis] * d * 0.002);
    if (insertInsideSource(surfacePart(material(mainColor), center, face.normal, [1, 0, 0], w * 0.014, h * 0.009, d * 0.003), bounds)) details['face coverts']++;
  }

  // The starling's pale wing spots are part of its own source paint; add a few
  // rounded raised marks only over those same pale wing regions.
  if (mark.spot && material(mark.spot) !== undefined) for (const side of [-1, 1]) for (const zFactor of [-0.055, 0.045]) {
    const face = closestFace(faces, [side * w * 0.34, h * 0.61, d * zFactor], { color: mark.spot, normal: [side, 0, 0], minY: h * 0.43, maxY: h * 0.78, minZ: -d * 0.2, maxZ: d * 0.2 });
    if (!face) continue;
    const center = face.center.map((value, axis) => value + face.normal[axis] * w * 0.001);
    if (insertInsideSource(surfacePart(material(mark.spot), center, face.normal, [0, 0, 1], d * 0.014, h * 0.009, w * 0.002), bounds)) details['wing spots']++;
  }

  // Individual tail feathers follow the original rear fan, with their original
  // body color and rounded ends.
  for (const xFactor of [-0.055, 0, 0.055]) {
    const face = closestFace(faces, [w * xFactor, h * 0.52, bounds.min[2] + d * 0.13], {
      color: mainColor, minY: h * 0.38, maxY: h * 0.68, minZ: bounds.min[2] + d * 0.01, maxZ: bounds.min[2] + d * 0.34,
    });
    if (!face) continue;
    const center = face.center.map((value, axis) => value + face.normal[axis] * w * 0.0012);
    if (insertInsideSource(surfacePart(material(mainColor), center, face.normal, [0, 0, -1], d * 0.052, h * 0.016, w * 0.008), bounds)) details['tail feathers']++;
  }

  // Three tiny overlapping breast coverts are sampled directly from the
  // original front-facing body surface, retaining the bird's own body color.
  for (const xFactor of [-0.045, 0, 0.045]) {
    const face = closestFace(faces, [w * xFactor, h * 0.44, d * 0.22], {
      color: mainColor, normal: [0, 0, 1], minY: h * 0.34, maxY: h * 0.59, minX: -w * 0.14, maxX: w * 0.14,
    });
    if (!face) continue;
    const center = face.center.map((value, axis) => value + face.normal[axis] * d * 0.002);
    if (insertInsideSource(surfacePart(material(mainColor), center, face.normal, [1, 0, 0], w * 0.020, h * 0.014, d * 0.006), bounds)) details['breast plumes']++;
  }

  // Same-color ankle joints add a tiny articulation cue without changing the
  // source's thin legs, feet, or ground clearance.
  for (const side of [-1, 1]) {
    const face = closestFace(faces, [side * w * 0.22, h * 0.13, d * 0.015], {
      color: warmColor, normal: [side, 0, 0], minY: h * 0.035, maxY: h * 0.30, minX: side < 0 ? bounds.min[0] : 0, maxX: side < 0 ? 0 : bounds.max[0],
    });
    if (!face) continue;
    const center = face.center.map((value, axis) => value + face.normal[axis] * w * 0.001);
    if (insertInsideSource(surfacePart(material(warmColor), center, face.normal, [0, 1, 0], h * 0.012, d * 0.007, w * 0.006), bounds)) details['leg joints']++;
  }

  // A soft ridge follows each original ochre bill. It is the same color and
  // lies within the source bill, keeping the beak direction and size intact.
  const bill = closestFace(faces, [0, h * 0.82, d * 0.42], {
    color: warmColor, minY: h * 0.66, maxY: bounds.max[1], minZ: d * 0.18, maxZ: bounds.max[2],
  });
  if (bill) {
    const center = bill.center.map((value, axis) => value + bill.normal[axis] * w * 0.002);
    if (insertInsideSource(surfacePart(material(warmColor), center, bill.normal, [0, 0, 1], d * 0.030, h * 0.009, w * 0.005), bounds)) details['bill ridge']++;
  }

  const totalPoints = allParts().slice(start).reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (totalPoints > 6000) throw new Error(`${row.short}: ${totalPoints} POSITION points exceeds the 6000-point bundle limit`);
  fitToCatalog(row, allParts().slice(start), bounds);
  console.log(`${row.short}: refined smooth plumage; added ${Object.entries(details).filter(([, count]) => count).map(([name, count]) => `${name} ${count}`).join(', ') || 'no overlay details'}`);
  return { materials, textures: [], bake: { rays: 40, far: Math.max(0.025, h * 0.055), strength: 0.22 } };
}
