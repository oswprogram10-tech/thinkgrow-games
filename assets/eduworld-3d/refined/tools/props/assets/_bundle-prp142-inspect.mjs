import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const OUTPUT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function glb(file) {
  const bytes = fs.readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  return { json, bin, bytes: bytes.length };
}
export function accessor(g, index) {
  const a = g.json.accessors[index], v = g.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const widths = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const methods = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  const width = widths[a.componentType], stride = v.byteStride || components * width;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, c) =>
    g.bin[methods[a.componentType]]((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + c * width)));
}
const f = n => Math.round(n * 100000) / 100000;
const mode = process.argv[2] || 'original';
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const rows = fs.readFileSync(`${ROOT}/oc/runs/prp142/list.tsv`, 'utf8').trim().split('\n').map(l => l.split('\t'));
  let sharedTextures;
  for (const [id, short, library, name, w, d, h] of rows) {
    if (mode === 'shape' && !short.includes('-001-')) continue;
    const g = glb(mode === 'verify' ? path.join(OUTPUT, path.basename(library)) : `${ROOT}/refine/orig-bld/${short}.glb`);
    const j = g.json;
    const primitives = (j.meshes || []).flatMap(m => m.primitives.map(p => ({ mesh: m.name, ...p })));
    if (mode === 'verify') {
      const vertices = primitives.flatMap(p => accessor(g, p.attributes.POSITION));
      const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])));
      const max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
      const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      const target = [w, d, h].map(Number);
      const points = primitives.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
      const textures = (j.textures || []).length;
      const textureInfo = await Promise.all((j.images || []).map(async image => {
        const view = j.bufferViews[image.bufferView], bytes = g.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
        const metadata = await sharp(bytes).metadata();
        return { width: metadata.width, height: metadata.height, hash: createHash('sha256').update(bytes).digest('hex') };
      }));
      const hashes = textureInfo.map(t => t.hash).join(',');
      sharedTextures ??= hashes;
      const geometryValid = primitives.every(p => {
        const count = j.accessors[p.attributes.POSITION].count;
        return accessor(g, p.indices).flat().every(i => i >= 0 && i < count) && accessor(g, p.attributes.NORMAL).flat().every(Number.isFinite);
      });
      const original = glb(`${ROOT}/refine/orig-bld/${short}.glb`);
      const op = original.json.meshes[0].primitives[0], oc = accessor(original, op.attributes.COLOR_0).find(v => v[0] > 0.4);
      const rc = j.materials[0].pbrMetallicRoughness.baseColorFactor;
      const ratios = oc.slice(0, 3).map((v, k) => rc[k] / v);
      const bodyHueMatches = Math.max(...ratios) - Math.min(...ratios) < 0.0001;
      const valid = geometryValid && bodyHueMatches && hashes === sharedTextures && textureInfo.every(t => t.width <= 512 && t.height <= 512) && points <= 6000 && g.bytes <= 300000 && textures <= 6 && actual.every((v, i) => Math.abs(v - target[i]) < 0.00001) && Math.abs(min[1]) < 0.00001 && Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001;
      console.log(JSON.stringify({ short, KB: f(g.bytes / 1024), bytes: g.bytes, points, textures, textureSizes: textureInfo.map(t => `${t.width}x${t.height}`), sharedTextures: hashes === sharedTextures, bodyHueMatches, geometryValid, size: actual.map(f), catalog: target, min: min.map(f), max: max.map(f), valid }));
      if (!valid) process.exitCode = 1;
    } else if (mode === 'shape') {
      console.log(short);
      for (const p of primitives) {
        const positions = accessor(g, p.attributes.POSITION), colors = accessor(g, p.attributes.COLOR_0);
        const selected = positions.filter((v, i) => (p.material === 0 && colors[i][0] > 0.4) || (p.material === 2 && Math.abs(colors[i][0] - 0.55834) < 0.0001));
        console.log(JSON.stringify({ mat: p.material, vertices: [...new Set(selected.map(v => v.map(f).join(',')))] }));
      }
    } else if (mode === 'parts') {
      console.log(short);
      for (const p of primitives) {
        const positions = accessor(g, p.attributes.POSITION);
        const colors = accessor(g, p.attributes.COLOR_0);
        const indices = p.indices === undefined ? positions.map((_, i) => i) : accessor(g, p.indices).flat();
        const parents = positions.map((_, i) => i);
        const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
        const join = (a, b) => { parents[root(a)] = root(b); };
        const seen = new Map();
        positions.forEach((v, i) => {
          const key = v.map(f).join(',') + '/' + colors[i].map(f).join(',');
          if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
        });
        for (let t = 0; t < indices.length; t += 3) { join(indices[t], indices[t + 1]); join(indices[t], indices[t + 2]); }
        const groups = new Map();
        positions.forEach((v, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
        for (const ids of groups.values()) {
          const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
          const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
          console.log(JSON.stringify({ mat: p.material, count: ids.length, color: colors[ids[0]].map(f), min: min.map(f), max: max.map(f) }));
        }
      }
    } else {
      console.log(JSON.stringify({ short, name, materials: j.materials, nodes: j.nodes, meshes: primitives.map(p => ({ mesh: p.mesh, material: p.material, points: j.accessors[p.attributes.POSITION].count, min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })) }));
    }
  }
}
