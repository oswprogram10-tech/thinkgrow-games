import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const file of process.argv.slice(2)) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
  const jsonLength = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binaryStart = 28 + jsonLength;
  const primitives = doc.meshes.flatMap(mesh => mesh.primitives);
  const positions = primitives.map(p => doc.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const images = await Promise.all((doc.images || []).map(async image => {
    const view = doc.bufferViews[image.bufferView];
    const meta = await sharp(bytes.subarray(binaryStart + (view.byteOffset || 0), binaryStart + (view.byteOffset || 0) + view.byteLength)).metadata();
    return { width: meta.width, height: meta.height, bytes: view.byteLength };
  }));
  console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
    textures: doc.textures?.length || 0, images, bounds: { min, max },
    dimensions: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    materials: doc.materials.map(m => m.name),
    nodes: process.env.HYDRO_ORIGINAL ? doc.nodes : undefined,
    primitives: process.env.HYDRO_ORIGINAL ? primitives.map((p, i) => ({ material: doc.materials[p.material]?.name, ...positions[i] })) : undefined,
    budgetOK: points <= 10000 && bytes.length <= 450 * 1024 && (doc.textures?.length || 0) <= 6
  }, null, 2));
}
