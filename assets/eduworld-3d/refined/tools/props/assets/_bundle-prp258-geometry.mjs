// Rebuild the squirrel from its own GLB surface and vertex colours. Coincident
// source vertices are welded per colour island so the shape stays faithful
// while smooth normals remove the original's hard low-poly facets.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENT_BYTES = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const COMPONENT_READ = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const normalize = vector => {
  const length = Math.hypot(...vector) || 1;
  return vector.map(value => value / length);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const pointKey = point => point.map(value => Math.round(value * 1000000)).join(',');

function openGlb(short) {
  const bytes = readFileSync(`${SOURCE}/${short}.glb`);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`${short}: invalid source GLB`);
  let offset = 12, json, binary;
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', offset, offset + length));
    if (type === 0x004e4942) binary = bytes.subarray(offset, offset + length);
    offset += length;
  }
  if (!json || !binary) throw new Error(`${short}: incomplete source GLB`);
  return { json, binary };
}

function readAccessor(json, binary, index) {
  const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
  const width = WIDTH[accessor.type], bytes = COMPONENT_BYTES[accessor.componentType], reader = COMPONENT_READ[accessor.componentType];
  if (!width || !bytes || !reader) throw new Error(`Unsupported source accessor ${index}`);
  const stride = view.byteStride || width * bytes;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const max = accessor.componentType === 5121 ? 255 : accessor.componentType === 5123 ? 65535 : 4294967295;
  const divisor = accessor.normalized ? max : 1;
  return Array.from({ length: accessor.count }, (_, row) => Array.from({ length: width }, (_, column) =>
    binary[reader](start + row * stride + column * bytes) / divisor));
}

function makeSourceData(short) {
  const { json, binary } = openGlb(short), triangles = [], normals = new Map();
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const colorGroups = new Map();

  for (const mesh of json.meshes || []) for (const primitive of mesh.primitives || []) {
    const positions = readAccessor(json, binary, primitive.attributes.POSITION);
    const sourceNormals = primitive.attributes.NORMAL === undefined ? null : readAccessor(json, binary, primitive.attributes.NORMAL);
    const colors = primitive.attributes.COLOR_0 === undefined
      ? positions.map(() => [1, 1, 1])
      : readAccessor(json, binary, primitive.attributes.COLOR_0);
    const colorAccessor = primitive.attributes.COLOR_0 === undefined ? null : json.accessors[primitive.attributes.COLOR_0];
    const factor = json.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const indices = primitive.indices === undefined
      ? positions.map((_, index) => index)
      : readAccessor(json, binary, primitive.indices).map(index => index[0]);

    for (const position of positions) for (let axis = 0; axis < 3; axis++) {
      bounds.min[axis] = Math.min(bounds.min[axis], position[axis]);
      bounds.max[axis] = Math.max(bounds.max[axis], position[axis]);
    }
    if (sourceNormals) for (let i = 0; i < positions.length; i++) {
      const key = pointKey(positions[i]);
      if (!normals.has(key)) normals.set(key, [0, 0, 0]);
      const sum = normals.get(key);
      for (let axis = 0; axis < 3; axis++) sum[axis] += sourceNormals[i][axis];
    }

    for (let i = 0; i + 2 < indices.length; i += 3) {
      const ids = indices.slice(i, i + 3);
      const tally = new Map();
      for (const id of ids) {
        const color = colors[id].slice(0, 3).map((value, axis) => {
          const scale = colorAccessor?.componentType === 5126 ? 255 : colorAccessor?.normalized ? 255 : 1;
          return Math.max(0, Math.min(255, Math.round(value * scale * factor[axis])));
        });
        const key = color.join(',');
        tally.set(key, (tally.get(key) || 0) + 1);
      }
      const colorKey = [...tally].sort((a, b) => b[1] - a[1])[0][0];
      if (!colorGroups.has(colorKey)) colorGroups.set(colorKey, { color: colorKey.split(',').map(Number), faces: [] });
      const face = ids.map(id => positions[id]);
      const sourceNormal = ids.map(id => sourceNormals?.[id] || [0, 1, 0]);
      colorGroups.get(colorKey).faces.push(face);
      triangles.push({ face, sourceNormal });
    }
  }

  for (const [key, sum] of normals) normals.set(key, normalize(sum));
  return { bounds, colorGroups, normals };
}

function faceComponents(faces) {
  const parent = new Map();
  const find = key => {
    if (!parent.has(key)) parent.set(key, key);
    if (parent.get(key) !== key) parent.set(key, find(parent.get(key)));
    return parent.get(key);
  };
  const join = (a, b) => {
    const first = find(a), second = find(b);
    if (first !== second) parent.set(second, first);
  };
  for (const face of faces) {
    const keys = face.map(pointKey);
    join(keys[0], keys[1]); join(keys[0], keys[2]);
  }
  const groups = new Map();
  for (const face of faces) {
    const root = find(pointKey(face[0]));
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(face);
  }
  return [...groups.values()];
}

function positionTransform(bounds, row) {
  const originalSize = bounds.max.map((value, axis) => value - bounds.min[axis]);
  const target = [row.w, row.h, row.d];
  const scale = target.map((value, axis) => value / originalSize[axis]);
  const center = [0, 1, 2].map(axis => (bounds.min[axis] + bounds.max[axis]) / 2);
  const transformPoint = point => [
    (point[0] - center[0]) * scale[0],
    (point[1] - bounds.min[1]) * scale[1],
    (point[2] - center[2]) * scale[2],
  ];
  return { scale, transformPoint };
}

function registerSurface(material, faces, transformPoint, normals, scale) {
  const pointIds = new Map(), positions = [], vertexNormals = [], uvs = [], indices = [];
  for (const face of faces) for (const point of face) {
    const key = pointKey(point);
    let index = pointIds.get(key);
    if (index === undefined) {
      index = pointIds.size;
      pointIds.set(key, index);
      const transformed = transformPoint(point);
      positions.push(...transformed);
      const n = normals.get(key) || [0, 1, 0];
      vertexNormals.push(...normalize(n.map((value, axis) => value / scale[axis])));
      uvs.push(transformed[0] / 0.12, transformed[1] / 0.12);
    }
    indices.push(index);
  }
  const min = [0, 1, 2].map(axis => Math.min(...positions.filter((_, i) => i % 3 === axis)));
  const max = [0, 1, 2].map(axis => Math.max(...positions.filter((_, i) => i % 3 === axis)));
  allParts().push({ material, positions, normals: vertexNormals, uvs, indices, box: { min, max } });
}

function registerTube(material, points, radii, transformPoint, scale, sides = 5) {
  const centers = points.map(transformPoint), radiusScale = (scale[0] + scale[1] + scale[2]) / 3;
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < centers.length; i++) {
    const tangent = normalize(centers[Math.min(centers.length - 1, i + 1)].map((value, axis) => value - centers[Math.max(0, i - 1)][axis]));
    const reference = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = normalize(cross(tangent, reference)), v = normalize(cross(tangent, u));
    for (let j = 0; j < sides; j++) {
      const angle = Math.PI * 2 * j / sides, radius = radii[i] * radiusScale;
      const normal = u.map((value, axis) => value * Math.cos(angle) + v[axis] * Math.sin(angle));
      positions.push(...centers[i].map((value, axis) => value + normal[axis] * radius));
      normals.push(...normal); uvs.push(i / (centers.length - 1), j / sides);
    }
  }
  for (let i = 0; i < centers.length - 1; i++) for (let j = 0; j < sides; j++) {
    const next = (j + 1) % sides, a = i * sides + j, b = i * sides + next, c = (i + 1) * sides + next, d = (i + 1) * sides + j;
    indices.push(a, b, c, a, c, d);
  }
  const min = [0, 1, 2].map(axis => Math.min(...positions.filter((_, i) => i % 3 === axis)));
  const max = [0, 1, 2].map(axis => Math.max(...positions.filter((_, i) => i % 3 === axis)));
  allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
}

function addSmallDetails(source, row, materialByColor, colorGroups) {
  const luminance = color => color[0] * 0.2126 + color[1] * 0.7152 + color[2] * 0.0722;
  const coat = [...colorGroups.values()].sort((a, b) => b.faces.length - a.faces.length)[0].color;
  const faceDetail = [...colorGroups.values()]
    .map(group => group.color)
    .filter(color => color.join(',') !== coat.join(',') && luminance(color) >= 24 && luminance(color) <= 55)
    .sort((a, b) => Math.abs(luminance(a) - 34) - Math.abs(luminance(b) - 34))[0];
  if (!faceDetail) return;

  const { transformPoint, scale } = positionTransform(source.bounds, row);
  const material = materialByColor.get(faceDetail.join(','));
  // A few fine cheek whiskers grow directly from the muzzle, staying within
  // the original face silhouette and using one of the source's dark accents.
  for (const side of [-1, 1]) for (let whisker = -1; whisker <= 1; whisker++) {
    const y = 0.237 + whisker * 0.004;
    registerTube(material, [
      [side * 0.021, y, 0.263],
      [side * 0.039, y + whisker * 0.004, 0.267],
      [side * 0.055, y + whisker * 0.008, 0.264],
    ], [0.0007, 0.00055, 0.00025], transformPoint, scale, 5);
  }

  // Short toe grooves sit on top of the four original compact paws.
  for (const x of [-0.0528, 0.0528]) for (const z of [0.0582, 0.1284]) for (const side of [-1, 1]) {
    registerTube(material, [
      [x + side * 0.0022, 0.0192, z + 0.008],
      [x + side * 0.0026, 0.0198, z + 0.014],
    ], [0.00028, 0.0002], transformPoint, scale, 5);
  }
}

export default async function make(row) {
  const source = makeSourceData(row.short), materials = [], materialByColor = new Map();
  const { transformPoint, scale } = positionTransform(source.bounds, row);

  for (const [key, group] of source.colorGroups) {
    const material = materials.length;
    materialByColor.set(key, material);
    materials.push({ name: `Original squirrel color ${key}`, color: [...group.color.map(value => value / 255), 1] });
    for (const component of faceComponents(group.faces)) registerSurface(material, component, transformPoint, source.normals, scale);
  }
  addSmallDetails(source, row, materialByColor, source.colorGroups);

  const pointCount = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`${row.short}: ${pointCount} POSITION points exceeds the 6000-point limit`);
  return { materials, textures: [], bake: { rays: 36, far: Math.max(0.025, row.h * 0.12), strength: 0.12 } };
}
