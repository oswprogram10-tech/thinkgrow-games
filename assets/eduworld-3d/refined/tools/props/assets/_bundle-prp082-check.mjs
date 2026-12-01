import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp082/list.tsv';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
let bad = false;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [, short, path, name, width, depth, height] = line.split('\t');
  const data = readFileSync(refined + basename(path));
  const j = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const pos = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = pos.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...pos.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...pos.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const target = [width, depth, height].map(Number), images = j.images?.length || 0;
  const ok = points <= 6000 && data.length <= 300 * 1024 && images <= 6
    && size.every((v, k) => Math.abs(v - target[k]) < .0001)
    && Math.abs(min[1]) < .00001 && Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001
    && j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
  console.log(`${ok ? 'PASS' : 'FAIL'} ${short} | ${(data.length / 1024).toFixed(1)} KB | ${points} points | ${images} textures | ${size.map(v => v.toFixed(4)).join(' x ')} (catalog ${target.join(' x ')}), floor at ${min[1].toFixed(4)} | ${name}`);
  bad ||= !ok;
}
process.exit(bad ? 1 : 0);
