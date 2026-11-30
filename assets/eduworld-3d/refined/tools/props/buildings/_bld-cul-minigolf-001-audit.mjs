import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, col = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    ...t, 1];
}
for (const file of process.argv.slice(2).filter((p) => p !== '--parts')) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  const positionIds = [...new Set(json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)))];
  const points = positionIds.reduce((sum, id) => sum + json.accessors[id].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], parts = [];
  function visit(id, parent) {
    const node = json.nodes[id], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const primitive of json.meshes[node.mesh].primitives) {
        const a = json.accessors[primitive.attributes.POSITION];
        for (let bit = 0; bit < 8; bit++) {
          const v = [0, 1, 2].map((k) => (bit & (1 << k)) ? a.max[k] : a.min[k]);
          const p = [0, 1, 2].map((k) => world[k] * v[0] + world[4 + k] * v[1] + world[8 + k] * v[2] + world[12 + k]);
          p.forEach((n, k) => { lo[k] = Math.min(lo[k], n); hi[k] = Math.max(hi[k], n); });
        }
      }
      lo.forEach((n, k) => { min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], hi[k]); });
      parts.push({ name: node.name || json.meshes[node.mesh].name, min: lo, max: hi });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  const textures = [];
  for (const img of json.images || []) {
    const view = json.bufferViews[img.bufferView];
    const meta = await sharp(bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
    textures.push({ width: meta.width, height: meta.height, bytes: view.byteLength });
  }
  const report = { file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
    textureCount: (json.textures || []).length, textures, bounds: { min, max },
    size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    opaque: (json.materials || []).every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
    ...(process.argv.includes('--parts') ? { parts } : {}) };
  console.log(JSON.stringify(report, null, 2));
  if (!file.includes('orig-bld') && (points > 10000 || bytes.length > 450 * 1024 || textures.length > 6)) process.exitCode = 1;
}
