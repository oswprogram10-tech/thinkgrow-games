import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const models = [
  [494, 2.8085], [497, 2.2], [491, 0.45], [492, 2.2], [498, 2], [496, 0.45],
];
const root = new URL('../../../', import.meta.url);
let shared;
for (const [id, height] of models) {
  const name = `ew3d-fac-mf-${id}-v1.glb`, file = new URL(name, root), b = readFileSync(file);
  const jsonLength = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jsonLength));
  const binary = 28 + jsonLength;
  const indices = new Set(j.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
  const positions = [...indices].map((i) => j.accessors[i]);
  const points = positions.reduce((sum, p) => sum + p.count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...positions.map((p) => p.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...positions.map((p) => p.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [5, 3, height];
  const hashes = j.images.map((im) => {
    const v = j.bufferViews[im.bufferView];
    return createHash('sha256').update(b.subarray(binary + v.byteOffset, binary + v.byteOffset + v.byteLength)).digest('hex');
  });
  for (const i of indices) {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView];
    for (let n = 0; n < a.count * 3; n++) {
      if (!Number.isFinite(b.readFloatLE(binary + (v.byteOffset || 0) + (a.byteOffset || 0) + 4 * n))) throw Error(`${name}: non-finite position`);
    }
  }
  if (points > 10000 || b.length > 450 * 1024 || j.textures.length > 6) throw Error(`${name}: exceeds budget`);
  if (size.some((n, k) => Math.abs(n - expected[k]) > 0.000002)) throw Error(`${name}: size ${size} != ${expected}`);
  if (Math.abs(min[1]) > 0.000002 || Math.abs(min[0] + max[0]) > 0.000002 || Math.abs(min[2] + max[2]) > 0.000002) throw Error(`${name}: floor or center mismatch`);
  if (j.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`${name}: non-opaque material`);
  if (shared && hashes.some((hash, i) => shared[i] !== hash)) throw Error(`${name}: bundle texture mismatch`);
  shared = hashes;
  console.log(`${name}: ${(b.length / 1024).toFixed(1)} KB | ${points} points | ${size.map((v) => v.toFixed(4)).join(' x ')} | floor ${min[1].toFixed(4)} | ${j.textures.length} shared textures`);
}
console.log('All six assets meet the exact dimensions, centered floor, point, file, opacity, and shared-texture requirements.');
