import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp138/list.tsv';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const fingerprints = new Map();
let failed = false;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h] = line.split('\t');
  const data = readFileSync(resolve(refined, basename(path)));
  const jl = data.readUInt32LE(12), json = JSON.parse(data.toString('utf8', 20, 20 + jl));
  const bin = 28 + jl, used = json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION));
  const points = used.reduce((n, a) => n + json.accessors[a].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const ai of used) {
    const a = json.accessors[ai], view = json.bufferViews[a.bufferView];
    const start = bin + (view.byteOffset || 0) + (a.byteOffset || 0);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const v = data.readFloatLE(start + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(v)) throw Error(short + ': invalid position');
      min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
    }
  }
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const target = [+w, +d, +h];
  const sizeOK = dimensions.every((v, i) => Math.abs(v - target[i]) < 1e-6)
    && Math.abs(min[1]) < 1e-7 && Math.abs(max[0] + min[0]) < 1e-7 && Math.abs(max[2] + min[2]) < 1e-7;
  const textures = json.textures?.length || 0;
  let imagesOK = true;
  for (let i = 0; i < (json.images || []).length; i++) {
    const image = json.images[i], v = json.bufferViews[image.bufferView];
    const bytes = data.subarray(bin + (v.byteOffset || 0), bin + (v.byteOffset || 0) + v.byteLength);
    const meta = await sharp(bytes).metadata();
    if (meta.width > 512 || meta.height > 512) imagesOK = false;
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (fingerprints.has(i) && fingerprints.get(i) !== hash) throw Error('Texture ' + i + ' is not shared across the bundle');
    fingerprints.set(i, hash);
  }
  const ok = sizeOK && points <= 6000 && data.length <= 300000 && textures <= 6 && imagesOK;
  if (!ok) failed = true;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${short} | ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes) | ${points} points | ${textures} textures`);
  console.log(`  ${dimensions.map((n) => n.toFixed(6)).join(' x ')} (catalog ${target.join(' x ')}), floor at ${min[1].toFixed(6)}, centred x/z ${((min[0] + max[0]) / 2).toFixed(6)} / ${((min[2] + max[2]) / 2).toFixed(6)}`);
}
console.log(`Shared texture images: ${fingerprints.size}; hard limits: 6000 points, 300000 bytes, 6 textures; dimensions checked from every POSITION value.`);
process.exitCode = failed ? 1 : 0;
