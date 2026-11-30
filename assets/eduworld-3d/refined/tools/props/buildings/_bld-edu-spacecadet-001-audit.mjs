import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const verbose = process.argv.includes('--verbose');
for (const file of process.argv.slice(2).filter((arg) => arg !== '--verbose')) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const accessors = new Set(gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => p.attributes.POSITION)));
  const points = [...accessors].reduce((sum, index) => sum + gltf.accessors[index].count, 0);
  const bounds = {
    min: [0, 1, 2].map((k) => Math.min(...[...accessors].map((i) => gltf.accessors[i].min[k]))),
    max: [0, 1, 2].map((k) => Math.max(...[...accessors].map((i) => gltf.accessors[i].max[k]))),
  };
  const binOffset = 20 + jsonLength + 8;
  const images = await Promise.all((gltf.images || []).map(async (image) => {
    const view = gltf.bufferViews[image.bufferView];
    const start = binOffset + (view.byteOffset || 0);
    const { width, height } = await sharp(data.subarray(start, start + view.byteLength)).metadata();
    return { width, height };
  }));
  console.log(JSON.stringify({ file, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
    textures: gltf.textures?.length || 0, images, bounds,
    opaque: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
    ...(verbose ? { nodes: gltf.nodes.map((n) => ({ name: n.name, mesh: n.mesh, translation: n.translation, scale: n.scale })),
    meshes: gltf.meshes.map((m) => ({ name: m.name, primitives: m.primitives.map((p) => ({
      material: gltf.materials[p.material]?.name, count: gltf.accessors[p.attributes.POSITION].count,
      min: gltf.accessors[p.attributes.POSITION].min, max: gltf.accessors[p.attributes.POSITION].max,
    })) })) } : {}),
  }, null, 2));
  if (file.includes('/refined/') && (points > 10000 || data.length > 450 * 1024 || images.length > 6 ||
    images.some((image) => image.width > 512 || image.height > 256))) process.exitCode = 1;
}
