// Smooth, source-faithful refinements of six original reptile meshes. The
// source triangles retain their positions and colour regions; coincident
// vertices are welded to make low-poly surfaces read as rounded forms.
import { readFileSync } from 'node:fs';
import { allParts, decal } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const BYTES = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const READER = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const colorKey = color => color.map(value => Math.round(value * 255)).join(',');
const unit = vector => {
  const length = Math.hypot(...vector) || 1;
  return vector.map(value => value / length);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const subtract = (a, b) => a.map((value, axis) => value - b[axis]);

function readGlb(short) {
  const bytes = readFileSync(`${SOURCE}${short}.glb`);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`${short}: invalid source GLB`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = WIDTH[a.type], size = BYTES[a.componentType], reader = READER[a.componentType];
    if (!width || !size || !reader) throw new Error(`${short}: unsupported accessor ${index}`);
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295) : 1;
    const stride = view.byteStride || width * size, base = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[reader](base + i * stride + k * size) / divisor));
  };
  return { json, accessor };
}

function collectTriangles(json, accessor) {
  const groups = new Map();
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const sourceNormals = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
    const sourceColors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const factor = json.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const indices = primitive.indices === undefined
      ? positions.map((_, i) => i)
      : accessor(primitive.indices).map(value => value[0]);
    for (let i = 0; i + 2 < indices.length; i += 3) {
      let ids = indices.slice(i, i + 3);
      const colors = ids.map(id => sourceColors[id].slice(0, 3).map((value, axis) => value * factor[axis]));
      // Keep every source face. At a colour boundary, its majority vertex
      // colour owns the face, matching the surrounding original paint region.
      const tally = new Map();
      for (const color of colors) {
        const key = colorKey(color);
        tally.set(key, (tally.get(key) || 0) + 1);
      }
      const key = [...tally].sort((a, b) => b[1] - a[1])[0][0];
      if (!groups.has(key)) groups.set(key, { color: key.split(',').map(value => Number(value) / 255), triangles: [] });
      if (sourceNormals) {
        const face = cross(subtract(positions[ids[1]], positions[ids[0]]), subtract(positions[ids[2]], positions[ids[0]]));
        const normal = ids.reduce((sum, id) => sum.map((value, axis) => value + sourceNormals[id][axis]), [0, 0, 0]);
        if (face[0] * normal[0] + face[1] * normal[1] + face[2] * normal[2] < 0) ids = [ids[0], ids[2], ids[1]];
      }
      groups.get(key).triangles.push(ids.map(id => positions[id]));
    }
  }
  return groups;
}

function makePart(material, triangles, quantum) {
  const points = new Map(), faces = [];
  for (const triangle of triangles) {
    const face = triangle.map(point => {
      const key = point.map(value => Math.round(value / quantum)).join(',');
      let record = points.get(key);
      if (!record) {
        record = { sum: [0, 0, 0], count: 0, normal: [0, 0, 0] };
        points.set(key, record);
      }
      for (let axis = 0; axis < 3; axis++) record.sum[axis] += point[axis];
      record.count++;
      return key;
    });
    if (new Set(face).size === 3) faces.push(face);
  }
  const keys = [...points.keys()], indicesByKey = new Map(keys.map((key, index) => [key, index]));
  const positions = keys.flatMap(key => points.get(key).sum.map(value => value / points.get(key).count));
  const indices = [];
  for (const face of faces) {
    const ids = face.map(key => indicesByKey.get(key));
    const p = ids.map(index => positions.slice(index * 3, index * 3 + 3));
    const normal = cross(subtract(p[1], p[0]), subtract(p[2], p[0]));
    if (Math.hypot(...normal) < 1e-12) continue;
    ids.forEach(index => {
      const n = points.get(keys[index]).normal;
      for (let axis = 0; axis < 3; axis++) n[axis] += normal[axis];
    });
    indices.push(...ids);
  }
  const normals = keys.flatMap(key => unit(points.get(key).normal));
  const uvs = keys.flatMap(key => {
    const p = points.get(key).sum.map(value => value / points.get(key).count);
    return [p[0] / 0.15, p[1] / 0.15];
  });
  if (!indices.length) return null;
  const min = [0, 1, 2].map(axis => Math.min(...positions.filter((_, i) => i % 3 === axis)));
  const max = [0, 1, 2].map(axis => Math.max(...positions.filter((_, i) => i % 3 === axis)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function connectedTriangleSets(triangles, quantum) {
  const parent = new Map();
  const find = key => {
    if (!parent.has(key)) parent.set(key, key);
    if (parent.get(key) !== key) parent.set(key, find(parent.get(key)));
    return parent.get(key);
  };
  const join = (a, b) => {
    const rootA = find(a), rootB = find(b);
    if (rootA !== rootB) parent.set(rootB, rootA);
  };
  const vertexKey = point => point.map(value => Math.round(value / quantum)).join(',');
  for (const triangle of triangles) {
    const keys = triangle.map(vertexKey);
    join(keys[0], keys[1]); join(keys[0], keys[2]);
  }
  const sets = new Map();
  for (const triangle of triangles) {
    const root = find(vertexKey(triangle[0]));
    if (!sets.has(root)) sets.set(root, []);
    sets.get(root).push(triangle);
  }
  return [...sets.values()];
}

function shellScutes(row, materials) {
  // The source carapace is the large olive component; the smaller, lighter
  // 151/161/107 regions are the existing head/face accents, not the shell.
  const shellMaterial = materials.findIndex(material => colorKey(material.color.slice(0, 3)) === '107,125,86');
  if (shellMaterial < 0) return;
  const shellParts = allParts().filter(part => part.material === shellMaterial);
  const min = [0, 1, 2].map(axis => Math.min(...shellParts.map(part => part.box.min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...shellParts.map(part => part.box.max[axis])));
  const centerX = (min[0] + max[0]) / 2, centerZ = (min[2] + max[2]) / 2;
  const rx = (max[0] - min[0]) / 2, rz = (max[2] - min[2]) / 2;
  const darkShell = materials.length;
  const scuteColor = materials.find(material => colorKey(material.color.slice(0, 3)) === '151,161,107')?.color || [0.592, 0.631, 0.42, 1];
  materials.push({ name: 'Original lighter shell scute detailing', color: [...scuteColor.slice(0, 3), 1] });
  const fallbackY = (xRatio, zRatio) => {
    const radial = Math.max(0.08, 1 - xRatio * xRatio - zRatio * zRatio);
    return min[1] + (max[1] - min[1]) * Math.sqrt(radial);
  };
  const topAt = (x, z, xRatio, zRatio) => {
    let highest = -Infinity;
    for (const part of shellParts) for (let i = 0; i < part.indices.length; i += 3) {
      const a = part.positions.slice(part.indices[i] * 3, part.indices[i] * 3 + 3);
      const b = part.positions.slice(part.indices[i + 1] * 3, part.indices[i + 1] * 3 + 3);
      const c = part.positions.slice(part.indices[i + 2] * 3, part.indices[i + 2] * 3 + 3);
      const denominator = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(denominator) < 1e-12) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / denominator;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / denominator;
      if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) highest = Math.max(highest, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
    }
    return Number.isFinite(highest) ? highest : fallbackY(xRatio, zRatio);
  };
  const point = (xRatio, zRatio) => {
    const x = centerX + xRatio * rx, z = centerZ + zRatio * rz;
    return [x, topAt(x, z, xRatio, zRatio), z];
  };
  const radius = Math.max(0.0008, Math.min(row.w, row.d) * 0.0028);
  const etch = (a, b, alongZ) => {
    const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2;
    const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const width = Math.max(0.001, radius * 2);
    const y = Math.max(a[1], b[1]) + Math.max(0.001, row.h * 0.0035);
    decal(darkShell, x, y, z, alongZ ? width : length * 1.08, alongZ ? length * 1.08 : width, 'up');
  };
  // Fine, curved boundaries suggest the central and paired side scutes while
  // staying well inside the source shell's outline.
  for (const xRatio of [-0.34, 0, 0.34]) {
    const points = Array.from({ length: 21 }, (_, i) => point(xRatio, -0.73 + 1.46 * i / 20));
    for (let i = 0; i < points.length - 1; i++) etch(points[i], points[i + 1], true);
  }
  for (const zRatio of [-0.48, 0, 0.48]) {
    const halfWidth = 0.72 * Math.sqrt(1 - zRatio * zRatio);
    const points = Array.from({ length: 17 }, (_, i) => point(-halfWidth + 2 * halfWidth * i / 16, zRatio));
    for (let i = 0; i < points.length - 1; i++) etch(points[i], points[i + 1], false);
  }
}

function exactCatalogFit(row) {
  const parts = allParts();
  const min = [0, 1, 2].map(axis => Math.min(...parts.map(part => part.box.min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...parts.map(part => part.box.max[axis])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - (min[0] + max[0]) / 2) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - (min[2] + max[2]) / 2) * scale[2];
      const normal = unit([part.normals[i] / scale[0], part.normals[i + 1] / scale[1], part.normals[i + 2] / scale[2]]);
      normal.forEach((value, axis) => { part.normals[i + axis] = value; });
    }
    part.box = {
      min: [0, 1, 2].map(axis => Math.min(...part.positions.filter((_, i) => i % 3 === axis))),
      max: [0, 1, 2].map(axis => Math.max(...part.positions.filter((_, i) => i % 3 === axis))),
    };
  }
}

export default async function make(row) {
  const { json, accessor } = readGlb(row.short);
  const groups = collectTriangles(json, accessor), materials = [], materialByColor = new Map();
  const weld = 0.00045;
  for (const group of groups.values()) {
    const key = colorKey(group.color);
    if (!materialByColor.has(key)) {
      materialByColor.set(key, materials.length);
      materials.push({ name: `Original reptile color ${key}`, color: [...group.color, 1] });
    }
    for (const component of connectedTriangleSets(group.triangles, weld)) makePart(materialByColor.get(key), component, weld);
  }
  exactCatalogFit(row);
  if (row.short.includes('turtle') || row.short.includes('tortoise')) {
    shellScutes(row, materials);
    exactCatalogFit(row);
  }
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds the 6000-point bundle limit`);
  return { materials, textures: [], bake: { rays: 40, far: Math.max(0.025, row.h * 0.16), strength: 0.24 } };
}
