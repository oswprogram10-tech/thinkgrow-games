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
  const binStart = 20 + jsonLength + 8;
  const accessor = index => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const base = binStart + (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * count;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => data[read](base + i * stride + k * bytes) / (a.normalized ? (2 ** (bytes * 8) - 1) : 1)));
  };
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
      for (const primitive of mesh.primitives) {
        const positions = accessor(primitive.attributes.POSITION), colors = accessor(primitive.attributes.COLOR_0), indices = accessor(primitive.indices).flat();
        const parents = positions.map((_, i) => i), unique = new Map();
        const root = i => parents[i] === i ? i : parents[i] = root(parents[i]);
        const union = (a, b) => { parents[root(a)] = root(b); };
        positions.forEach((v, i) => {
          const key = v.map(n => n.toFixed(5)).join(',') + '/' + colors[i].map(n => n.toFixed(4)).join(',');
          if (unique.has(key)) union(i, unique.get(key)); else unique.set(key, i);
        });
        for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
        const components = new Map();
        positions.forEach((v, i) => { const r = root(i); if (!components.has(r)) components.set(r, []); components.get(r).push(i); });
        for (const component of components.values()) {
          const min = [0, 1, 2].map(k => Math.min(...component.map(i => positions[i][k]))), max = [0, 1, 2].map(k => Math.max(...component.map(i => positions[i][k])));
          console.log(JSON.stringify({ points: component.length, color: colors[component[0]].map(v => +v.toFixed(4)), center: min.map((v, k) => +((v + max[k]) / 2).toFixed(4)), size: min.map((v, k) => +(max[k] - v).toFixed(4)) }));
        }
      }
    }
  } else {
    const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => gltf.accessors[p.attributes.POSITION].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => gltf.accessors[p.attributes.POSITION].max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [+w, +d, +h];
    console.log(`${dimensions.map(v => v.toFixed(4)).join(' x ')} (catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(4)}`);
    console.log('BOUNDS', JSON.stringify({ min, max, centerXZ: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2] }));
    for (const p of primitives) {
      const a = gltf.accessors[p.attributes.POSITION];
      const axisLimits = [expected[0], expected[2], expected[1]];
      if (a.min.some((v, k) => v < -axisLimits[k] / 2 - .001) || a.max.some((v, k) => v > axisLimits[k] / 2 + .001)) console.log('OVERRUN', gltf.materials[p.material].name, JSON.stringify({ min: a.min, max: a.max }));
    }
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
