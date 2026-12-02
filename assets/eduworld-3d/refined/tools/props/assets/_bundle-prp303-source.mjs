// Source measurements and colour references for this bundle only.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}

function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1];
  const [tx, ty, tz] = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

export async function inspectGlb(path) {
  const file = await readFile(path);
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const bin = file.subarray(28 + jsonLength);
  const attribute = (index, i) => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const components = a.type === 'VEC4' ? 4 : a.type === 'VEC3' ? 3 : a.type === 'VEC2' ? 2 : 1;
    const bytes = a.componentType === 5121 ? 1 : a.componentType === 5123 ? 2 : 4;
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || components * bytes);
    if (a.componentType === 5121) return Array.from({ length: components }, (_, k) => bin.readUInt8(offset + k) / (a.normalized ? 255 : 1));
    return [0, 1, 2].map((k) => bin.readFloatLE(offset + k * 4));
  };
  const point = (index, i) => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12);
    return [0, 1, 2].map((k) => bin.readFloatLE(offset + k * 4));
  };
  const parts = [];
  const visit = (index, parent = IDENTITY) => {
    const node = gltf.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) {
      gltf.meshes[node.mesh].primitives.forEach((p, pi) => {
        const a = gltf.accessors[p.attributes.POSITION];
        const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < a.count; i++) {
          const v = point(p.attributes.POSITION, i);
          const at = [0, 1, 2].map((k) => world[k] * v[0] + world[k + 4] * v[1] + world[k + 8] * v[2] + world[k + 12]);
          for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], at[k]); max[k] = Math.max(max[k], at[k]); }
        }
        const colors = p.attributes.COLOR_0;
        const colorCounts = new Map();
        for (let i = 0; i < a.count; i++) {
          const c = colors !== undefined ? attribute(colors, i).map((v) => Math.round(v * 255)) : [255, 255, 255];
          const key = c.join(','); colorCounts.set(key, (colorCounts.get(key) || 0) + 1);
        }
        const indexAccessor = gltf.accessors[p.indices], iview = gltf.bufferViews[indexAccessor.bufferView];
        const indexOffset = (iview.byteOffset || 0) + (indexAccessor.byteOffset || 0), indexBytes = indexAccessor.componentType === 5123 ? 2 : 4;
        const readIndex = (i) => indexBytes === 2 ? bin.readUInt16LE(indexOffset + i * indexBytes) : bin.readUInt32LE(indexOffset + i * indexBytes);
        const triangleCount = Math.floor(indexAccessor.count / 3), parent = Int32Array.from({ length: triangleCount }, (_, i) => i);
        const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
        const join = (a, b) => { a = root(a); b = root(b); if (a !== b) parent[b] = a; };
        const firstAt = new Map();
        for (let ti = 0; ti < triangleCount; ti++) for (let j = 0; j < 3; j++) {
          const v = point(p.attributes.POSITION, readIndex(ti * 3 + j));
          const key = v.map((n) => Math.round(n * 1e5)).join(',');
          if (firstAt.has(key)) join(ti, firstAt.get(key)); else firstAt.set(key, ti);
        }
        const groups = new Map();
        for (let ti = 0; ti < triangleCount; ti++) {
          const r = root(ti); if (!groups.has(r)) groups.set(r, { count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], colors: new Map() });
          const group = groups.get(r); group.count += 3;
          for (let j = 0; j < 3; j++) {
            const vi = readIndex(ti * 3 + j), v = point(p.attributes.POSITION, vi), at = [0, 1, 2].map((k) => world[k] * v[0] + world[k + 4] * v[1] + world[k + 8] * v[2] + world[k + 12]);
            for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], at[k]); group.max[k] = Math.max(group.max[k], at[k]); }
            const c = colors !== undefined ? attribute(colors, vi).slice(0, 3).map((v) => Math.round(v * 255)) : [255, 255, 255];
            const key = c.join(','); group.colors.set(key, (group.colors.get(key) || 0) + 1);
          }
        }
        const components = [...groups.values()].map((group) => ({ count: group.count, min: group.min, max: group.max,
          size: group.min.map((v, k) => group.max[k] - v), colors: Object.fromEntries([...group.colors].sort((x, y) => y[1] - x[1]).slice(0, 4)) })).sort((x, y) => y.count - x.count);
        parts.push({ name: node.name || gltf.meshes[node.mesh].name || `node-${index}:${pi}`, material: p.material,
          count: a.count, min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
          colors: Object.fromEntries([...colorCounts].sort((x, y) => y[1] - x[1]).slice(0, 20)), components });
      });
    }
    (node.children || []).forEach((child) => visit(child, world));
  };
  (gltf.scenes[gltf.scene || 0].nodes || []).forEach((index) => visit(index));
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.max[k])));
  const points = gltf.meshes.reduce((s, mesh) => s + mesh.primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0), 0);
  return { path, bytes: file.length, points, textures: gltf.textures?.length || 0, min, max,
    size: min.map((v, k) => max[k] - v), materials: gltf.materials.map((m) => ({ name: m.name,
      color: m.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1],
      metallic: m.pbrMetallicRoughness?.metallicFactor ?? 1,
      texture: m.pbrMetallicRoughness?.baseColorTexture?.index })), parts };
}

export const loadOriginal = (short) => inspectGlb(`${ORIGINALS}/${short}.glb`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const refined = process.argv.includes('--refined');
  for (const suffix of ['001', '003', '002']) {
    const short = `prop-edu-soundvibration-${suffix}`;
    const model = refined ? await inspectGlb(`${REFINED}ew3d-${short}-v1.glb`) : await loadOriginal(short);
    console.log(JSON.stringify(model, (_, value) => typeof value === 'number' ? Math.round(value * 1e6) / 1e6 : value, 2));
    if (refined && (model.points > 6000 || model.bytes > 300 * 1024 || model.textures > 6)) process.exitCode = 1;
  }
}
