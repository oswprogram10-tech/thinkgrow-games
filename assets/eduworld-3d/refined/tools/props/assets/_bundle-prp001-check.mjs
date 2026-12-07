import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp001';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function inspect(file, components = false) {
  const bytes = readFileSync(file);
  const jsonSize = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize).toString('utf8'));
  const binStart = 28 + jsonSize;
  const summary = { bytes: statSync(file).size, KB: +(bytes.length / 1024).toFixed(2), points: 0, textures: gltf.textures?.length || 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], geometryValid: true };
  const imageBytes = (gltf.images || []).map(image => { const v = gltf.bufferViews[image.bufferView]; return bytes.subarray(binStart + (v.byteOffset || 0), binStart + (v.byteOffset || 0) + v.byteLength); });
  summary.textureHashes = imageBytes.map(b => createHash('sha256').update(b).digest('hex'));
  const imageSize = b => {
    if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    for (let at = 2; at + 8 < b.length;) {
      if (b[at] !== 0xff) { at++; continue; }
      const marker = b[at + 1], length = b.readUInt16BE(at + 2);
      if ([0xc0, 0xc1, 0xc2].includes(marker)) return [b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)];
      if (length < 2) break;
      at += 2 + length;
    }
    return [Infinity, Infinity];
  };
  summary.textureSizes = imageBytes.map(imageSize);
  summary.opaque = (gltf.materials || []).every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
  const meshes = [];
  for (const [meshIndex, mesh] of (gltf.meshes || []).entries()) {
    const node = gltf.nodes?.find(n => n.mesh === meshIndex) || {};
    const translate = node.translation || [0, 0, 0];
    const scale = node.scale || [1, 1, 1];
    for (const p of mesh.primitives) {
      const a = gltf.accessors[p.attributes.POSITION];
      summary.points += a.count;
      const view = gltf.bufferViews[a.bufferView];
      const offset = binStart + (view.byteOffset || 0) + (a.byteOffset || 0);
      const stride = view.byteStride || 12;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bytes.readFloatLE(offset + i * stride + k * 4) * scale[k] + translate[k];
        summary.geometryValid &&= Number.isFinite(v);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
        summary.min[k] = Math.min(summary.min[k], v); summary.max[k] = Math.max(summary.max[k], v);
      }
      for (const attr of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) if (p.attributes[attr] !== undefined) summary.geometryValid &&= gltf.accessors[p.attributes[attr]].count === a.count;
      const indexAccessor = gltf.accessors[p.indices], indexView = gltf.bufferViews[indexAccessor.bufferView], indexOffset = binStart + (indexView.byteOffset || 0) + (indexAccessor.byteOffset || 0);
      summary.geometryValid &&= indexAccessor.count % 3 === 0;
      for (let i = 0; i < indexAccessor.count; i++) {
        const value = indexAccessor.componentType === 5125 ? bytes.readUInt32LE(indexOffset + i * 4) : bytes.readUInt16LE(indexOffset + i * 2);
        summary.geometryValid &&= value < a.count;
      }
      if (components) {
        const parent = Array.from({ length: a.count }, (_, i) => i), byPosition = new Map();
        const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
        const join = (i, j) => { parent[root(i)] = root(j); };
        for (let i = 0; i < a.count; i++) {
          const key = [0, 1, 2].map(k => bytes.readFloatLE(offset + i * stride + k * 4).toFixed(5)).join(',');
          if (byPosition.has(key)) join(i, byPosition.get(key)); else byPosition.set(key, i);
        }
        const ia = gltf.accessors[p.indices], iv = gltf.bufferViews[ia.bufferView];
        const io = binStart + (iv.byteOffset || 0) + (ia.byteOffset || 0), is = ia.componentType === 5125 ? 4 : 2;
        const ix = i => is === 4 ? bytes.readUInt32LE(io + i * is) : bytes.readUInt16LE(io + i * is);
        for (let i = 0; i < ia.count; i += 3) { join(ix(i), ix(i + 1)); join(ix(i), ix(i + 2)); }
        const groups = new Map();
        for (let i = 0; i < a.count; i++) {
          const key = root(i);
          if (!groups.has(key)) groups.set(key, { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], points: 0 });
          const g = groups.get(key); g.points++;
          for (let k = 0; k < 3; k++) { const v = bytes.readFloatLE(offset + i * stride + k * 4); g.min[k] = Math.min(g.min[k], v); g.max[k] = Math.max(g.max[k], v); }
        }
        const blocks = [];
        if (meshIndex === 0 && p === mesh.primitives[0]) for (let start = 0; start < 144; start += 36) {
          const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
          for (let i = start; i < start + 36; i++) for (let k = 0; k < 3; k++) { const v = bytes.readFloatLE(offset + i * stride + k * 4); mn[k] = Math.min(mn[k], v); mx[k] = Math.max(mx[k], v); }
          blocks.push({ min: mn.map(v => +v.toFixed(3)), max: mx.map(v => +v.toFixed(3)) });
        }
        meshes.push({ name: mesh.name || node.name || meshIndex, mat: gltf.materials?.[p.material]?.name, min: min.map(v => +v.toFixed(3)), max: max.map(v => +v.toFixed(3)), points: a.count, blocks, pieces: [...groups.values()].map(g => ({ min: g.min.map(v => +v.toFixed(3)), max: g.max.map(v => +v.toFixed(3)), points: g.points })) });
      }
    }
  }
  summary.size = [0, 2, 1].map(k => +(summary.max[k] - summary.min[k]).toFixed(5));
  summary.min = summary.min.map(v => +v.toFixed(5)); summary.max = summary.max.map(v => +v.toFixed(5));
  if (components) summary.components = meshes;
  return summary;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--render')) {
    const back = process.argv[process.argv.indexOf('--render') + 1] === 'back';
    const args = rows.flatMap(row => [
      `${row.name} 원본@6.8@0.85=orig-bld/${row.short}.glb`,
      `${row.name} 개선@6.8@0.85=${REFINED}/${row.path.split('/').pop()}`,
    ]);
    const rendered = spawnSync('node', ['ev.cjs', `${RUN}/cmp.png`, ...args], {
      cwd: '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine',
      env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + 0.7 : 0.55]]) }, stdio: 'inherit',
    });
    process.exit(rendered.status ?? 1);
  }
  const original = process.argv.includes('--original');
  let failed = false, firstTextures;
  for (const row of rows) {
    const file = original ? `${ORIGINAL}/${row.short}.glb` : `${REFINED}/${row.path.split('/').pop()}`;
    const data = inspect(file, original);
    const expected = [row.w, row.d, row.h];
    firstTextures ??= JSON.stringify(data.textureHashes);
    const sharedTextures = firstTextures === JSON.stringify(data.textureHashes);
    const valid = data.points <= 6000 && data.bytes <= 300000 && data.textures <= 6 && data.geometryValid && data.opaque && sharedTextures && data.textureSizes.every(size => size.every(n => n <= 512)) && data.size.every((n, i) => Math.abs(n - expected[i]) < 0.00002) && Math.abs(data.min[1]) < 0.00001 && Math.abs(data.min[0] + data.max[0]) < 0.00002 && Math.abs(data.min[2] + data.max[2]) < 0.00002;
    failed ||= !valid;
    delete data.textureHashes;
    console.log(JSON.stringify({ name: row.name, short: row.short, ...data, sharedTextures, valid }));
  }
  if (!original && failed) process.exitCode = 1;
}
