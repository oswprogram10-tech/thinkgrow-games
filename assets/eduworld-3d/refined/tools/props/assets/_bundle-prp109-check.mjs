import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { originalColours } from './_bundle-prp109-materials.mjs';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp109/';
const hashes = new Set();
for (const line of readFileSync(run + 'list.tsv', 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h] = line.split('\t');
  const b = readFileSync(root + basename(path)), length = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + length)), bin = b.subarray(28 + length);
  const primitives = j.meshes.flatMap(m => m.primitives);
  const accessors = [...new Set(primitives.map(p => p.attributes.POSITION))].map(i => j.accessors[i]);
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [+w, +d, +h];
  const textureCount = j.textures?.length || 0;
  const source = originalColours(short), paletteKeys = short.includes('-desk-') ? ['ivory', 'trim', 'leg', 'rubber'] : ['wood', 'ivory'];
  if (short === 'interior-desk-003') paletteKeys.push('brass');
  if (short === 'interior-bookshelf-003') paletteKeys.push('red', 'blue', 'yellow');
  const colourOK = paletteKeys.every(key => {
    const material = j.materials.find(m => m.name === key.toUpperCase());
    return material && source[key].every((value, k) => Math.abs(value - material.pbrMetallicRoughness.baseColorFactor[k]) < 1e-9);
  });
  const textureHashes = j.images.map(image => {
    const v = j.bufferViews[image.bufferView];
    return createHash('sha256').update(bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)).digest('hex').slice(0, 12);
  });
  hashes.add(JSON.stringify(textureHashes));
  const exact = size.every((v, k) => Math.abs(v - target[k]) < 0.000001) && Math.abs(min[1]) < 0.000001 && Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001;
  const ok = points <= 6000 && b.length <= 300000 && textureCount <= 6 && exact && colourOK;
  console.log(JSON.stringify({ id, name, bytes: b.length, KB: +(b.length / 1024).toFixed(1), points, textures: textureCount, size: size.map(v => +v.toFixed(7)).join(' x '), floor: min[1], centred: true, originalColoursExact: colourOK, pass: ok }));
  if (!ok) process.exitCode = 1;
}
console.log(`Shared texture sets: ${hashes.size} (expected 1)`);
if (hashes.size !== 1) process.exitCode = 1;
