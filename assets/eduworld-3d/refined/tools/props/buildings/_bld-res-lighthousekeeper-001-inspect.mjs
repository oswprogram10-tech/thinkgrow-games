import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const path of process.argv.slice(2)) {
  const buffer = readFileSync(path);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString('utf8'));
  const binStart = 20 + buffer.readUInt32LE(12) + 8;
  const imageSizes = await Promise.all((json.images ?? []).map(async image => {
    const view = json.bufferViews[image.bufferView];
    const start = binStart + (view.byteOffset ?? 0);
    const { width, height } = await sharp(buffer.subarray(start, start + view.byteLength)).metadata();
    return [width, height];
  }));
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const positions = [...new Set(primitives.map(p => p.attributes.POSITION))];
  const points = positions.reduce((sum, index) => sum + json.accessors[index].count, 0);
  const min = [0, 1, 2].map(axis => Math.min(...positions.map(i => json.accessors[i].min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...positions.map(i => json.accessors[i].max[axis])));
  console.log(JSON.stringify({ path, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), points,
    textures: json.textures?.length ?? 0, imageSizes, min, max,
    size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    opaque: json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
    ...(process.env.DETAIL ? { nodes: json.nodes, primitives: primitives.map(p => ({
      material: json.materials[p.material], positions: json.accessors[p.attributes.POSITION]
    })) } : {}) }, null, 2));
  if (!process.env.DETAIL && (points > 10000 || buffer.length > 450 * 1024 || (json.textures?.length ?? 0) > 6)) {
    throw new Error('Town building budget exceeded');
  }
  if (imageSizes.some(([w, h]) => w > 512 || h > 512) || imageSizes.filter(([w, h]) => w > 256 || h > 256).length > 1) {
    throw new Error('Texture size budget exceeded');
  }
}
