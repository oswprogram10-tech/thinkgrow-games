import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const shorts = ['bld-cct-l09-04-a-v1', 'bld-cct-l09-04-b-v1', 'bld-cct-l09-05-a-v1', 'bld-cct-l09-05-b-v1'];
const round = n => +n.toFixed(5);
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const row = i % 4, col = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
});
function localMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, ...t, 1];
}

export function inspect(file, detail = false) {
  const data = readFileSync(file);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const binaryOffset = 28 + data.readUInt32LE(12);
  const attribute = (index, width) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const stride = v.byteStride || width * bytes, start = binaryOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    const read = o => a.componentType === 5126 ? data.readFloatLE(o) : a.componentType === 5125 ? data.readUInt32LE(o) : a.componentType === 5123 ? data.readUInt16LE(o) : data.readUInt8(o);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => read(start + i * stride + k * bytes) / (a.normalized ? (bytes === 1 ? 255 : 65535) : 1)));
  };
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const parts = [];
  const visit = (index, parent = identity) => {
    const node = json.nodes[index];
    const matrix = multiply(parent, localMatrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION];
      const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      for (let mask = 0; mask < 8; mask++) {
        const v = [0, 1, 2].map(k => (mask & (1 << k) ? accessor.max : accessor.min)[k]);
        const p = [0, 1, 2].map(k => matrix[k] * v[0] + matrix[4 + k] * v[1] + matrix[8 + k] * v[2] + matrix[12 + k]);
        for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], p[k]); high[k] = Math.max(high[k], p[k]); }
      }
      for (let k = 0; k < 3; k++) { bounds.min[k] = Math.min(bounds.min[k], low[k]); bounds.max[k] = Math.max(bounds.max[k], high[k]); }
      const components = [];
      if (detail) {
        const ps = attribute(primitive.attributes.POSITION, 3), colors = primitive.attributes.COLOR_0 === undefined ? null : attribute(primitive.attributes.COLOR_0, json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3);
        const ids = primitive.indices === undefined ? ps.map((_, i) => i) : attribute(primitive.indices, 1).flat();
        const parents = ps.map((_, i) => i), keys = new Map();
        const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
        const join = (a, b) => { parents[root(b)] = root(a); };
        ps.forEach((p, i) => { const key = p.map(round).join(',') + ':' + (colors?.[i].map(round).join(',') || ''); if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i); });
        for (let i = 0; i < ids.length; i += 3) { join(ids[i], ids[i + 1]); join(ids[i], ids[i + 2]); }
        const groups = new Map();
        ps.forEach((p, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
        for (const group of groups.values()) {
          const lo = [0, 1, 2].map(k => Math.min(...group.map(i => ps[i][k]))), hi = [0, 1, 2].map(k => Math.max(...group.map(i => ps[i][k])));
          components.push({ center: lo.map((v, k) => round((v + hi[k]) / 2)), size: lo.map((v, k) => round(hi[k] - v)), color: colors?.[group[0]].map(round), points: group.length });
        }
      }
      parts.push({ name: node.name || json.meshes[node.mesh].name || `mesh-${node.mesh}`, material: primitive.material,
        center: low.map((v, k) => round((v + high[k]) / 2)), size: low.map((v, k) => round(high[k] - v)),
        min: low.map(round), max: high.map(round), points: accessor.count, ...(detail ? { components } : {}) });
    }
    for (const child of node.children || []) visit(child, matrix);
  };
  for (const root of json.scenes[json.scene || 0].nodes) visit(root);
  const points = json.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0), 0);
  return { file, kb: round(data.length / 1024), points, textures: json.textures?.length || 0,
    min: bounds.min.map(round), max: bounds.max.map(round),
    size: bounds.min.map((v, k) => round(bounds.max[k] - v)),
    ...(detail ? { materials: json.materials.map((m, index) => ({ index, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })), parts } : {}) };
}

async function verify(short, textureHashes) {
  const row = buildingRow(`model:ew3d-${short}`), file = `${refined}/ew3d-${short}.glb`;
  const result = inspect(file);
  assert(result.points <= 10000, `${short}: point budget`);
  assert(result.kb <= 450, `${short}: file budget`);
  assert(result.textures <= 6, `${short}: texture budget`);
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) assert(Math.abs(result.size[k] - expected[k]) < .00001, `${short}: dimension ${k}`);
  assert(Math.abs(result.min[1]) < .00001, `${short}: floor`);
  assert(Math.abs(result.min[0] + result.max[0]) < .00001, `${short}: x center`);
  assert(Math.abs(result.min[2] + result.max[2]) < .00001, `${short}: z center`);
  assert(row.entrance.x === 0 && row.entrance.nx === 0 && row.entrance.nz === 1, `${short}: entrance direction`);
  const data = readFileSync(file), json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const binaryOffset = 28 + data.readUInt32LE(12), images = [];
  for (let i = 0; i < json.images.length; i++) {
    const view = json.bufferViews[json.images[i].bufferView];
    const bytes = data.subarray(binaryOffset + view.byteOffset, binaryOffset + view.byteOffset + view.byteLength);
    const { width, height } = await sharp(bytes).metadata();
    assert(width <= (i === 0 ? 512 : 256) && height <= 256, `${short}: texture resolution`);
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (textureHashes[i]) assert.equal(hash, textureHashes[i], `${short}: shared texture ${i}`);
    else textureHashes[i] = hash;
    images.push(`${width}x${height}`);
  }
  const manifest = JSON.parse(readFileSync(`${refined}/manifest/building-${short}.json`, 'utf8'));
  assert.equal(manifest[row.id].file, `ew3d-${short}.glb`);
  assert.equal(manifest[row.id].path, row.path);
  assert.equal(manifest[row.id].refines, row.hash);
  return { short, kb: result.kb, points: result.points, textures: images,
    sizeLine: `${result.size[0].toFixed(3)} x ${result.size[2].toFixed(3)} x ${result.size[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${result.min[1].toFixed(3)}`,
    entranceBeyondFootprint: round(row.entrance.z - result.max[2]), verified: true };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const originals = process.argv.includes('--originals');
  const textureHashes = [];
  for (const short of (process.argv.includes('--first') ? shorts.slice(0, 2) : shorts)) {
    console.log(JSON.stringify(process.argv.includes('--verify') ? await verify(short, textureHashes) : inspect(originals ? `${scratch}/refine/orig-bld/${short}.glb` : `${refined}/ew3d-${short}.glb`, originals)));
  }
}
