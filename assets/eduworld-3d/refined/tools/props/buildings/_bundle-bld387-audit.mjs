import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const rounded = values => values.map(v => +v.toFixed(5));
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, col = Math.floor(i / 4);
    return a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [a, b, c] = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
    2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...t, 1];
}
export function audit(file, verbose = false) {
  const buffer = readFileSync(file), jsonLength = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const binOffset = 28 + jsonLength, parts = [];
  function values(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const start = binOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => {
      const value = buffer[method](start + i * (v.byteStride || count * bytes) + k * bytes);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  function walk(index, parent) {
    const node = gltf.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of gltf.meshes[node.mesh].primitives) {
      const accessor = gltf.accessors[primitive.attributes.POSITION];
      const view = gltf.bufferViews[accessor.bufferView];
      const start = binOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      const pmin = [Infinity, Infinity, Infinity], pmax = [-Infinity, -Infinity, -Infinity];
      const unique = new Map();
      for (let i = 0; i < accessor.count; i++) {
        const offset = start + i * (view.byteStride || 12), p = [0, 1, 2].map(k => buffer.readFloatLE(offset + k * 4));
        const world = [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]);
        for (let k = 0; k < 3; k++) {
          pmin[k] = Math.min(pmin[k], world[k]); pmax[k] = Math.max(pmax[k], world[k]);
          min[k] = Math.min(min[k], world[k]); max[k] = Math.max(max[k], world[k]);
        }
        unique.set(rounded(world).join(','), rounded(world));
      }
      const material = gltf.materials?.[primitive.material];
      parts.push({ name: node.name || gltf.meshes[node.mesh].name, material: material?.name,
        min: rounded(pmin), max: rounded(pmax), count: accessor.count,
        ...(verbose ? { color: material?.pbrMetallicRoughness?.baseColorFactor, metal: material?.pbrMetallicRoughness?.metallicFactor,
          alpha: material?.alphaMode, ...(unique.size <= 30 ? { vertices: [...unique.values()] } : {}) } : {}) });
      if (verbose && process.argv.includes('--components')) {
        const positions = values(primitive.attributes.POSITION), colors = values(primitive.attributes.COLOR_0);
        const indices = values(primitive.indices).flat(), parent = positions.map((_, i) => i), weld = new Map();
        const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
        const join = (a, b) => { parent[root(a)] = root(b); };
        positions.forEach((p, i) => { const key = rounded(p).join(','); if (weld.has(key)) join(i, weld.get(key)); else weld.set(key, i); });
        for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
        const groups = new Map();
        positions.forEach((p, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
        for (const group of groups.values()) {
          const points = group.map(i => positions[i].map((_, k, p) => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]));
          const cmin = rounded([0, 1, 2].map(k => Math.min(...points.map(p => p[k]))));
          const cmax = rounded([0, 1, 2].map(k => Math.max(...points.map(p => p[k]))));
          parts.push({ component: true, min: cmin, max: cmax, color: rounded([0, 1, 2].map(k => group.reduce((sum, i) => sum + colors[i][k], 0) / group.length)),
            ...(cmax[1] > 3.5 && group.length < 150 ? { vertices: [...new Map(points.map(p => [rounded(p).join(','), rounded(p)])).values()] } : {}) });
        }
      }
    }
    for (const child of node.children || []) walk(child, m);
  }
  for (const node of gltf.scenes[gltf.scene || 0].nodes) walk(node, identity());
  const points = gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0), 0);
  return { file, KB: +(statSync(file).size / 1024).toFixed(2), points, textures: gltf.textures?.length || 0,
    min: rounded(min), max: rounded(max), size: rounded([max[0] - min[0], max[2] - min[2], max[1] - min[1]]), ...(verbose ? { parts } : {}) };
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const rows = readFileSync(`${ROOT}/oc/runs/bld387/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
  const original = process.argv.includes('--original');
  const short = process.argv.find(arg => arg.startsWith('bld-cct'));
  for (const row of rows.filter(row => !short || row[1] === short)) {
    const file = original ? `${ROOT}/refine/orig-bld/${row[1]}.glb` : `${REFINED}/${row[2].split('/').pop()}`;
    const result = audit(file, process.argv.includes('--verbose'));
    if (!original) {
      const catalog = row.slice(4, 7).map(Number);
      result.catalog = catalog;
      result.sizeOK = result.size.every((v, k) => Math.abs(v - catalog[k]) < .00002);
      result.centeredAndGrounded = result.min[1] === 0 && [0, 2].every(k => Math.abs(result.min[k] + result.max[k]) < .00002);
      result.budgetOK = result.points <= 10000 && result.KB <= 450 && result.textures <= 6;
      if (!result.sizeOK || !result.centeredAndGrounded || !result.budgetOK) process.exitCode = 1;
    }
    const parts = result.parts;
    delete result.parts;
    console.log(JSON.stringify(result));
    for (const part of parts || []) console.log(JSON.stringify(part));
  }
  if (process.argv.includes('--pixels')) {
    const { default: sharp } = await import('sharp');
    const image = `${ROOT}/oc/runs/bld387/cmp.png`;
    for (let i = 0; i < rows.length; i++) {
      const samples = [];
      for (const offset of [0, 376]) {
        const { data, info } = await sharp(image).extract({ left: 700, top: i * 752 + 256 + offset, width: 12, height: 12 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        samples.push([0, 1, 2].map(channel => {
          let sum = 0;
          for (let k = channel; k < data.length; k += info.channels) sum += data[k];
          return +(sum / (info.width * info.height)).toFixed(2);
        }));
      }
      console.log(JSON.stringify({ short: rows[i][1], rearWallOriginalRGB: samples[0], rearWallRefinedRGB: samples[1] }));
    }
  }
}
