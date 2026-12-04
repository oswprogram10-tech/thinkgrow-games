import { createHash } from 'node:crypto';
import { readGlb, bounds } from './_bundle-bld028-source.mjs';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const expected = {
  27: [8.3322, 5.74, 3.95], 28: [4.9522, 4.74, 4.247],
  29: [12.18, 4.54, 2.79], 30: [7.8468, 6.24, 2.98],
};
const textureSets = [];
for (const n of [27, 28, 29, 30]) {
  const { bytes, json, accessor } = readGlb(`${root}/ew3d-fac-mf-0${n}-v1.glb`);
  const primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const q = bounds(primitives.flatMap(p => accessor(p.attributes.POSITION).flat()));
  const size = [q.max[0] - q.min[0], q.max[2] - q.min[2], q.max[1] - q.min[1]];
  const wanted = expected[n];
  if (size.some((v, k) => Math.abs(v - wanted[k]) > 0.000002)) throw Error(`Wrong size ${n}: ${size}`);
  if (Math.abs(q.min[1]) > 0.000001 || Math.abs(q.min[0] + q.max[0]) > 0.000002 || Math.abs(q.min[2] + q.max[2]) > 0.000002) throw Error('Not grounded/centered: ' + n);
  if (points > 15000 || bytes.length > 700 * 1024 || (json.textures?.length || 0) > 6) throw Error('Budget exceeded: ' + n);
  const gl = json.materials.find(m => m.name === 'Original clean flat glazing');
  const original = readGlb(`/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/fac-mf-0${n}-v1.glb`);
  const pane = original.json.meshes[0].primitives.find(p => p.material === 2);
  const sourceColor = original.accessor(pane.attributes.COLOR_0)[0];
  if (gl.pbrMetallicRoughness.baseColorTexture || gl.pbrMetallicRoughness.baseColorFactor.some((v, k) => Math.abs(v - sourceColor[k]) > 1e-8)) throw Error('Changed glass: ' + n);
  const hashes = json.images.map(image => {
    const view = json.bufferViews[image.bufferView], start = 28 + bytes.readUInt32LE(12) + (view.byteOffset || 0);
    return createHash('sha256').update(bytes.subarray(start, start + view.byteLength)).digest('hex');
  });
  textureSets.push(hashes);
  console.log(`fac-mf-0${n}-v1 | ${(bytes.length / 1024).toFixed(1)} KB | ${points} points | ${size.map(v => v.toFixed(4)).join(' x ')} | floor ${q.min[1].toFixed(4)} | ${json.textures.length} textures | flat original glass PASS`);
}
if (textureSets.slice(1).some(s => JSON.stringify(s) !== JSON.stringify(textureSets[0]))) throw Error('Textures were not reused');
console.log('All five texture payloads are identical across all four models. All dimensions, centers and budgets PASS.');
