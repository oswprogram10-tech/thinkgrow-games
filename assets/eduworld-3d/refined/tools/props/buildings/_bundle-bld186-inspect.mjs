// Bundle-local geometry inspection and final budget checks; never changes assets.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

function readGlb(file) {
  const data = readFileSync(file);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  const bin = data.subarray(28 + length);
  return { data, json, bin };
}

const mode = process.argv[2];
for (const file of process.argv.slice(3)) {
  const { data, json: g, bin } = readGlb(file);
  const positions = [...new Set(g.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = positions.reduce((n, a) => n + g.accessors[a].count, 0);
  console.log(JSON.stringify({ file: basename(file), KB: +(data.length / 1024).toFixed(2), points, textures: g.textures?.length || 0 }));
  if (mode === 'original') {
    console.log('MATERIALS', JSON.stringify(g.materials));
    for (const [ni, node] of g.nodes.entries()) {
      if (node.mesh === undefined) continue;
      for (const [pi, p] of g.meshes[node.mesh].primitives.entries()) {
        const a = g.accessors[p.attributes.POSITION], v = g.bufferViews[a.bufferView];
        const stride = v.byteStride || 12;
        const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
          const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + stride * i + k * 4);
          const y = x * (node.scale?.[k] ?? 1) + (node.translation?.[k] ?? 0);
          min[k] = Math.min(min[k], y); max[k] = Math.max(max[k], y);
        }
        console.log(JSON.stringify({ node: ni, name: node.name, primitive: pi, material: p.material, points: a.count, min: min.map(x => +x.toFixed(5)), max: max.map(x => +x.toFixed(5)), rotation: node.rotation, matrix: node.matrix }));
      }
    }
  } else {
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => g.accessors[a].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => g.accessors[a].max[k])));
    console.log(JSON.stringify({ min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]], materials: g.materials.map(m => ({ name: m.name, alphaMode: m.alphaMode, color: m.pbrMetallicRoughness.baseColorFactor })) }));
    if (points > 10000 || data.length > 450 * 1024 || (g.textures?.length || 0) > 6) throw Error('Bundle budget exceeded: ' + file);
  }
}
