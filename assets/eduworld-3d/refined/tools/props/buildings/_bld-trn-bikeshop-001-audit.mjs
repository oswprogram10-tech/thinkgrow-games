import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const original = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/bld-trn-bikeshop-001.glb';
const refined = new URL('../../../ew3d-bld-trn-bikeshop-001-v1.glb', import.meta.url);
const file = process.argv.includes('--original') ? original : refined;
const buffer = readFileSync(file);
if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
const jsonLength = buffer.readUInt32LE(12);
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
const binaryOffset = 20 + jsonLength + 8;
const primitives = gltf.meshes.flatMap((m) => m.primitives);
const positions = primitives.map((p) => gltf.accessors[p.attributes.POSITION]);
const min = [0, 1, 2].map((k) => Math.min(...positions.map((p) => p.min[k])));
const max = [0, 1, 2].map((k) => Math.max(...positions.map((p) => p.max[k])));
const pointCount = positions.reduce((sum, p) => sum + p.count, 0);
const textures = await Promise.all((gltf.images || []).map(async (image) => {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(buffer.subarray(binaryOffset + (view.byteOffset || 0), binaryOffset + (view.byteOffset || 0) + view.byteLength)).metadata();
  return { width: metadata.width, height: metadata.height, bytes: view.byteLength };
}));
const report = {
  file: String(file),
  bytes: buffer.length,
  KB: +(buffer.length / 1024).toFixed(2),
  pointCount,
  bounds: { min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] },
  textureCount: textures.length,
  textures,
  materials: gltf.materials.map((m) => m.name),
  ...(process.argv.includes('--original') ? { nodes: gltf.nodes, meshes: gltf.meshes.map((m) => ({ name: m.name, primitives: m.primitives.map((p) => ({ material: p.material, accessor: gltf.accessors[p.attributes.POSITION] })) })) } : {}),
};
console.log(JSON.stringify(report, null, 2));
if (!process.argv.includes('--original')) {
  if (pointCount > 10000 || buffer.length > 450 * 1024 || textures.length > 6) throw new Error('Town building budget exceeded');
  if (textures.some((t) => t.width > 512 || t.height > 512)) throw new Error('Texture dimension exceeded');
  const expected = [5.3, 4.9, 5.6];
  if (report.bounds.size.some((n, i) => Math.abs(n - expected[i]) > 0.001)) throw new Error('Exact dimensions differ');
  if (Math.abs(min[1]) > 0.0001 || Math.abs(min[0] + max[0]) > 0.001 || Math.abs(min[2] + max[2]) > 0.001) throw new Error('Building is not grounded and centred');
}
