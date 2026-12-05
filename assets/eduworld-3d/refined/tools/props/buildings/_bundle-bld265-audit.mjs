import { readFileSync, statSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld265';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const originals = process.argv.includes('--originals');

for (const line of readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h, entry] = line.split('\t');
  const file = originals ? join(ORIGINAL, short + '.glb') : join(HERE, '../../..', basename(path));
  const data = readFileSync(file), jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8'));
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
  console.log(`\n${id} ${name}: ${(statSync(file).size / 1024).toFixed(2)} KB; ${points} points; ${gltf.textures?.length || 0} textures`);
  if (originals) {
    console.log('CATALOG', { w: +w, d: +d, h: +h, entrance: JSON.parse(entry) });
    console.log('MATERIALS', JSON.stringify(gltf.materials.map(m => ({ name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })), null, 1));
    for (const node of gltf.nodes) {
      if (node.mesh === undefined) continue;
      const mesh = gltf.meshes[node.mesh];
      const bounds = mesh.primitives.map(p => {
        const a = gltf.accessors[p.attributes.POSITION];
        return { material: gltf.materials[p.material]?.name, min: a.min, max: a.max };
      });
      console.log(JSON.stringify({ node: node.name, translation: node.translation, scale: node.scale, rotation: node.rotation, bounds }));
    }
  } else {
    const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => gltf.accessors[p.attributes.POSITION].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => gltf.accessors[p.attributes.POSITION].max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [+w, +d, +h];
    console.log(`${dimensions.map(v => v.toFixed(4)).join(' x ')} (catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(4)}`);
    console.log('BOUNDS', JSON.stringify({ min, max, centerXZ: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2] }));
    const binStart = 20 + jsonLength + 8;
    const textures = (gltf.images || []).map(image => {
      const view = gltf.bufferViews[image.bufferView], offset = binStart + (view.byteOffset || 0);
      return image.mimeType === 'image/png' ? [data.readUInt32BE(offset + 16), data.readUInt32BE(offset + 20)] : image.mimeType;
    });
    console.log('TEXTURE DIMENSIONS', JSON.stringify(textures));
    if (points > 10000 || data.length > 450 * 1024 || (gltf.textures?.length || 0) > 6 || dimensions.some((n, i) => Math.abs(n - expected[i]) > .0001) || Math.abs(min[1]) > .0001 || Math.abs(min[0] + max[0]) > .0001 || Math.abs(min[2] + max[2]) > .0001) {
      throw Error('Bundle geometry or budget check failed: ' + short);
    }
  }
}
