import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { glb, RUN, REFINED } from './_bundle-prp148-source.mjs';

const shared = new Map();
let failed = false;
for (const line of readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n')) {
  const [, short, path, , w, d, h] = line.split('\t');
  const { json, bytes, binary, read } = glb(`${REFINED}/${basename(path)}`);
  const positionAccessors = json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION));
  const points = positionAccessors.reduce((n, i) => n + json.accessors[i].count, 0);
  const P = positionAccessors.flatMap(read);
  const min = [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])));
  const size = [0, 2, 1].map(k => max[k] - min[k]);
  const expected = [w, d, h].map(Number);
  const count = json.textures?.length || 0;
  const good = bytes.length <= 300000 && points <= 6000 && count <= 6 && size.every((v, k) => Math.abs(v - expected[k]) < 2e-6) && Math.abs(min[1]) < 1e-7 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
  failed ||= !good;
  console.log(`${good ? 'PASS' : 'FAIL'} ${short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes), ${points} points, ${count} textures; ${size.map(v => v.toFixed(5)).join(' x ')} (catalog ${expected.join(' x ')}), floor at ${min[1].toFixed(5)}`);
  for (const [i, image] of (json.images || []).entries()) {
    const v = json.bufferViews[image.bufferView], hash = createHash('sha256').update(bytes.subarray(binary + v.byteOffset, binary + v.byteOffset + v.byteLength)).digest('hex');
    if (!shared.has(i)) shared.set(i, new Set());
    shared.get(i).add(hash);
  }
}
console.log(`Unique image hashes per slot: ${[...shared].map(([i, hashes]) => `${i}=${hashes.size}`).join(', ')}`);
process.exitCode = failed ? 1 : 0;
