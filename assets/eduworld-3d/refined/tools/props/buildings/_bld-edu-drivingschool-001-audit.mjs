import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const files = process.argv.slice(2);
if (!files.length) throw new Error('Pass a GLB filename.');
for (const file of files) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected GLB.');
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binOffset = 20 + jsonLength + 8;
  const positionIds = gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION));
  const points = positionIds.reduce((sum, index) => sum + gltf.accessors[index].count, 0);
  const accessors = positionIds.map(index => gltf.accessors[index]);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const textures = await Promise.all((gltf.images ?? []).map(async image => {
    const view = gltf.bufferViews[image.bufferView];
    const imageBytes = bytes.subarray(binOffset + (view.byteOffset ?? 0), binOffset + (view.byteOffset ?? 0) + view.byteLength);
    const meta = await sharp(imageBytes).metadata();
    return { width: meta.width, height: meta.height, bytes: imageBytes.length };
  }));
  const result = { file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
    textureCount: gltf.textures?.length ?? 0, textures, min, max,
    size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    nodes: gltf.nodes.map(n => ({ name: n.name, translation: n.translation, scale: n.scale })),
    materials: gltf.meshes.flatMap(m => m.primitives.map(p => ({ name: gltf.materials[p.material]?.name,
      min: gltf.accessors[p.attributes.POSITION].min, max: gltf.accessors[p.attributes.POSITION].max }))) };
  console.log(JSON.stringify(result, null, 2));
  if (file.includes('/refined/') && (points > 10000 || bytes.length > 450 * 1024 || textures.length > 6)) {
    throw new Error('Town budget exceeded.');
  }
}
