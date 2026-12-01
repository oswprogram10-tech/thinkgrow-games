// Read-only verification of this bundle's actual exported GLBs, not estimates.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const rows = [
  ['interior-200-bar-stool-003-v1', 0.4493, 0.4113, 1.1047],
  ['interior-200-bar-stool-002-v1', 0.4069, 0.4384, 0.7381],
  ['interior-200-sled-chair-001-v1', 0.46, 0.46, 0.7411],
  ['interior-200-sled-chair-003-v1', 0.5406, 0.4462, 0.7343],
  ['interior-200-sled-chair-002-v1', 0.4656, 0.483, 0.6986],
];
const reports = [];
for (const [short, w, d, h] of rows) {
  const path = fileURLToPath(new URL(`../../../ew3d-${short}.glb`, import.meta.url));
  const buffer = readFileSync(path), jsonLength = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength));
  const binOffset = 28 + jsonLength, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const a = gltf.accessors[primitive.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    if (a.componentType !== 5126 || a.type !== 'VEC3') throw Error(`${short}: unexpected positions`);
    points += a.count;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const p = buffer.readFloatLE(binOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
      if (!Number.isFinite(p)) throw Error(`${short}: invalid point`);
      min[k] = Math.min(min[k], p); max[k] = Math.max(max[k], p);
    }
  }
  const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [w, d, h];
  const textureCount = gltf.textures?.length || 0;
  const errors = [];
  if (points > 6000) errors.push('point budget');
  if (buffer.length > 300000) errors.push('300 KB budget');
  if (textureCount > 6 || (gltf.images?.length || 0) > 6) errors.push('texture budget');
  if (actual.some((value, k) => Math.abs(value - expected[k]) > 1e-6)) errors.push('catalog bounds');
  if (Math.abs(min[1]) > 1e-7) errors.push('floor');
  if (Math.abs(min[0] + max[0]) > 1e-7 || Math.abs(min[2] + max[2]) > 1e-7) errors.push('centering');
  for (const material of gltf.materials) {
    if (material.pbrMetallicRoughness.baseColorFactor.some((v) => v < 0 || v > 1)) errors.push('material range');
    if (material.alphaMode && material.alphaMode !== 'OPAQUE') errors.push('transparency');
  }
  const report = { short, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(1), points, textures: textureCount,
    size: actual.map((v) => +v.toFixed(7)).join(' x '), catalog: expected.join(' x '), floor: min[1],
    sizeLine: `${actual.map((v) => v.toFixed(3)).join(' x ')} (catalog ${expected.join(' x ')}), floor at ${min[1].toFixed(3)}`,
    status: errors.length ? errors.join(', ') : 'PASS' };
  reports.push(report);
}
console.log(JSON.stringify(reports, null, 2));
if (reports.some((r) => r.status !== 'PASS')) process.exitCode = 1;
