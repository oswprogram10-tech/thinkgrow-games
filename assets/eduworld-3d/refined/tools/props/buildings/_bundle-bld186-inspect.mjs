// Bundle-local geometry inspection and final budget checks; never changes assets.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

function readGlb(file) {
  const data = readFileSync(file);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  const bin = data.subarray(28 + length);
  return { data, json, bin };
}

const mode = process.argv[2];
const textureHashes = [];
for (const file of process.argv.slice(3)) {
  const { data, json: g, bin } = readGlb(file);
  const positions = [...new Set(g.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = positions.reduce((n, a) => n + g.accessors[a].count, 0);
  console.log(JSON.stringify({ file: basename(file), KB: +(data.length / 1024).toFixed(2), points, textures: g.textures?.length || 0 }));
  if (mode === 'original' || mode === 'parts') {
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
        if (mode === 'parts') {
          const parent = Array.from({ length: a.count }, (_, i) => i), seen = new Map();
          const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
          const join = (i, j) => { parent[root(i)] = root(j); };
          const vertices = Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k => bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + stride * i + k * 4)));
          for (const [i, xyz] of vertices.entries()) {
            const key = xyz.map(x => x.toFixed(5)).join(',');
            if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
          }
          let indices = Array.from({ length: a.count }, (_, i) => i);
          if (p.indices !== undefined) {
            const ia = g.accessors[p.indices], iv = g.bufferViews[ia.bufferView], base = (iv.byteOffset || 0) + (ia.byteOffset || 0);
            const bytes = { 5121: 1, 5123: 2, 5125: 4 }[ia.componentType];
            indices = Array.from({ length: ia.count }, (_, i) => bin.readUIntLE(base + i * bytes, bytes));
          }
          for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
          const groups = new Map();
          for (let i = 0; i < a.count; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
          for (const ids of groups.values()) {
            const lo = [0, 1, 2].map(k => Math.min(...ids.map(i => vertices[i][k])));
            const hi = [0, 1, 2].map(k => Math.max(...ids.map(i => vertices[i][k])));
            const colors = [];
            if (p.attributes.COLOR_0 !== undefined) {
              const ca = g.accessors[p.attributes.COLOR_0], cv = g.bufferViews[ca.bufferView], n = ca.type === 'VEC4' ? 4 : 3, bytes = ca.componentType === 5126 ? 4 : 1;
              const offset = (cv.byteOffset || 0) + (ca.byteOffset || 0) + ids[0] * (cv.byteStride || n * bytes);
              for (let k = 0; k < n; k++) colors.push(+(bytes === 4 ? bin.readFloatLE(offset + k * 4) : bin.readUInt8(offset + k) / 255).toFixed(4));
            }
            console.log(JSON.stringify({ part: ids.length, min: lo.map(x => +x.toFixed(4)), max: hi.map(x => +x.toFixed(4)), color: colors }));
          }
        }
      }
    }
  } else {
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => g.accessors[a].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => g.accessors[a].max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    console.log(JSON.stringify({ min, max, size }));
    if (points > 10000 || data.length > 450 * 1024 || (g.textures?.length || 0) > 6) throw Error('Bundle budget exceeded: ' + file);
    if (mode === 'verify') {
      const rows = readFileSync('/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld186/list.tsv', 'utf8').trim().split('\n').map(line => line.split('\t'));
      const row = rows.find(r => basename(r[2]) === basename(file));
      if (!row) throw Error('Missing bundle row');
      const expected = row.slice(4, 7).map(Number), entrance = JSON.parse(row[7]);
      const readPositions = primitive => {
        const a = g.accessors[primitive.attributes.POSITION], v = g.bufferViews[a.bufferView];
        return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k => bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4)));
      };
      const actual = g.meshes.flatMap(m => m.primitives.flatMap(readPositions));
      const amin = [0, 1, 2].map(k => Math.min(...actual.map(p => p[k]))), amax = [0, 1, 2].map(k => Math.max(...actual.map(p => p[k])));
      const actualSize = [amax[0] - amin[0], amax[2] - amin[2], amax[1] - amin[1]];
      if (!expected.every((v, i) => Math.abs(v - actualSize[i]) < 0.00001)) throw Error('Exact size mismatch');
      if (Math.abs(amin[1]) > 0.000001 || Math.abs(amin[0] + amax[0]) > 0.00001 || Math.abs(amin[2] + amax[2]) > 0.00001) throw Error('Not centered on ground');
      const doorMaterial = g.materials.findIndex(m => m.name === 'Saturated harbour green entrance');
      const door = g.meshes.flatMap(m => m.primitives.filter(p => p.material === doorMaterial).flatMap(readPositions));
      for (const x of [-0.36, 0.36]) for (const y of [0.18, 1.58]) {
        if (!door.some(p => Math.abs(p[0] - entrance.x - x) < 0.00001 && Math.abs(p[1] - y) < 0.00001 && Math.abs(p[2] - entrance.z) < 0.00001)) throw Error('Door front does not match entrance');
      }
      const hashes = [], dimensions = [];
      for (const image of g.images) {
        const v = g.bufferViews[image.bufferView], bytes = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
        const metadata = await sharp(bytes).metadata();
        dimensions.push(`${metadata.width}x${metadata.height}`);
        if (metadata.width > 512 || metadata.height > 256) throw Error('Texture size exceeded');
        hashes.push(createHash('sha256').update(bytes).digest('hex'));
      }
      textureHashes.push(hashes.join(','));
      console.log(JSON.stringify({ verified: true, catalog: expected, actual: actualSize.map(v => +v.toFixed(6)), entrance, doorFacing: '+z', textureDimensions: dimensions }));
    }
  }
}
if (mode === 'verify') {
  if (new Set(textureHashes).size !== 1) throw Error('Bundle textures are not identical');
  console.log('PASS: all four texture payloads are reused identically across the bundle.');
}
