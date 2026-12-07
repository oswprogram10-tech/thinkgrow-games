// Run after the four sequential builds. Checks the actual written GLBs.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const rows = [
  ['004', '미래형 스마트 트랜짓 팟', 3.1, 1.37, 2.54],
  ['001', '버스 정류장 쉼터', 3.2, 1.61, 2.6],
  ['002', '에코 그린루프 목조 쉼터', 3.2, 1.5, 2.6],
  ['003', '헤리티지 벽돌 주철 가제보 쉼터', 3.2, 1.5, 2.72],
];
let failed = false, previousTextures;
for (const [n, name, w, d, h] of rows) {
  const filename = `ew3d-prop-street-busshelter-${n}-v1.glb`;
  const b = readFileSync(new URL('../../../' + filename, import.meta.url)), jl = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
  const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, p) => sum + p.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
  const got = min.map((v, k) => max[k] - v), expected = [w, h, d];
  const errors = [];
  if (points > 6000) errors.push('points > 6000');
  if (b.length > 300000) errors.push('bytes > 300000');
  if ((j.textures || []).length > 6 || (j.images || []).length > 6) errors.push('textures > 6');
  if (got.some((v, k) => Math.abs(v - expected[k]) > 0.00001)) errors.push('catalogue bounds differ');
  if (Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) errors.push('floor or centre differs');
  if (j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) errors.push('transparent material');
  const hashes = [];
  for (const image of j.images || []) {
    const v = j.bufferViews[image.bufferView], data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const meta = await sharp(data).metadata();
    if (meta.width > 512 || meta.height > 512) errors.push('texture exceeds 512px');
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (previousTextures && JSON.stringify(hashes) !== JSON.stringify(previousTextures)) errors.push('shared texture bytes differ');
  previousTextures = hashes;
  failed ||= errors.length > 0;
  console.log(`${n} ${name}: ${(b.length / 1024).toFixed(1)} KB (${b.length} bytes), ${points} points, ${j.textures.length} textures; ${got[0].toFixed(3)} x ${got[2].toFixed(3)} x ${got[1].toFixed(3)}, floor ${min[1].toFixed(3)}, centre ${(min[0] + max[0]).toFixed(6)}, ${(min[2] + max[2]).toFixed(6)}${errors.length ? ' FAIL: ' + errors.join('; ') : ' PASS'}`);
}
process.exitCode = failed ? 1 : 0;
