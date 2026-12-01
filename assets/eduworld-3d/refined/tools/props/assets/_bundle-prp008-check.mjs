// Read-only bundle budget and centring verification; no shared files are changed.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const models = [['449', 3.6, 3, 1.65], ['195', 3.6, 3, 1.8], ['219', 3.6, 3, 1.65], ['216', 3.6, 3, 2.5], ['245', 2.648, 2.3, 1.65], ['182', 3.6, 3, 1.65]];
const sharedImages = new Map();
let failed = false;
for (const [code, w, d, h] of models) {
  const name = `ew3d-fac-mf-${code}-v1.glb`, data = readFileSync(root + name);
  const n = data.readUInt32LE(12), j = JSON.parse(data.subarray(20, 20 + n)), bin = 28 + n;
  const accessors = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = accessors.reduce((a, p) => a + p.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const exact = size.every((v, i) => Math.abs(v - [w, d, h][i]) < 1e-5);
  const centred = Math.abs(min[0] + max[0]) < 1e-5 && Math.abs(min[2] + max[2]) < 1e-5;
  const ok = exact && centred && Math.abs(min[1]) < 1e-6 && points <= 6000 && data.length <= 300000 && j.textures.length <= 6;
  for (const [i, image] of j.images.entries()) {
    const view = j.bufferViews[image.bufferView], hash = createHash('sha256').update(data.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength)).digest('hex');
    if (!sharedImages.has(i)) sharedImages.set(i, hash);
    else if (sharedImages.get(i) !== hash) throw new Error('Bundle texture not reused: ' + i);
  }
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes), ${points} points, ${j.textures.length} textures; ${size.map(v => v.toFixed(3)).join(' x ')} (catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(3)}, centred ${centred}`);
  if (!ok) failed = true;
}
console.log(`Identical shared texture images across all six models: ${sharedImages.size}`);
if (failed) process.exitCode = 1;
