import fs from 'node:fs';
import sharp from 'sharp';

const original = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/bld-cct-c09-01-b-v1.glb';
const refined = new URL('../../../ew3d-bld-cct-c09-01-b-v1.glb', import.meta.url);
const file = process.argv.includes('--original') ? original : refined;
const data = fs.readFileSync(file);
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const binStart = 20 + jsonLength + 8;
const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
const points = positions.reduce((sum, a) => sum + a.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
const textures = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  if (!view) continue;
  const bytes = data.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
  const meta = await sharp(bytes).metadata();
  textures.push({ width: meta.width, height: meta.height, bytes: bytes.length });
}
console.log(JSON.stringify({ file: String(file), bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, textures, min, max, size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] } }, null, 2));
if (process.argv.includes('--original')) {
  console.log(JSON.stringify({ nodes: gltf.nodes, materials: gltf.materials, meshes: gltf.meshes.map(m => ({ name: m.name, primitives: m.primitives.map(p => ({ material: p.material, ...gltf.accessors[p.attributes.POSITION] })) })) }, null, 2));
  const groups = new Map();
  const roofVertices = new Set();
  for (const primitive of gltf.meshes.flatMap(m => m.primitives)) {
    const pa = gltf.accessors[primitive.attributes.POSITION], ca = gltf.accessors[primitive.attributes.COLOR_0];
    const pv = gltf.bufferViews[pa.bufferView], cv = gltf.bufferViews[ca.bufferView];
    const comps = ca.type === 'VEC4' ? 4 : 3;
    for (let i = 0; i < pa.count; i++) {
      const p = [0, 1, 2].map(k => data.readFloatLE(binStart + (pv.byteOffset || 0) + (pa.byteOffset || 0) + i * (pv.byteStride || 12) + k * 4));
      if (p[1] > 4.4) roofVertices.add(p.map(v => +v.toFixed(4)).join(','));
      const c = [0, 1, 2].map(k => ca.componentType === 5126 ? data.readFloatLE(binStart + (cv.byteOffset || 0) + (ca.byteOffset || 0) + i * (cv.byteStride || comps * 4) + k * 4) : data.readUInt8(binStart + (cv.byteOffset || 0) + (ca.byteOffset || 0) + i * (cv.byteStride || comps) + k) / 255);
      const key = c.map(v => v.toFixed(2)).join(',');
      const g = groups.get(key) || { color: key, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      g.count++; p.forEach((v, k) => { g.min[k] = Math.min(g.min[k], v); g.max[k] = Math.max(g.max[k], v); }); groups.set(key, g);
    }
  }
  console.log(JSON.stringify([...groups.values()].sort((a, b) => b.count - a.count).slice(0, 24), null, 2));
  console.log('Upper roof vertices:', [...roofVertices]);
} else {
  if (points > 10000 || data.length > 450 * 1024 || (gltf.textures || []).length > 6) throw new Error('Town building budget exceeded');
  if (textures.some(t => t.width > 512 || t.height > 512)) throw new Error('Texture size exceeded');
  console.log('PASS: point, file-size, and texture budgets');
}
