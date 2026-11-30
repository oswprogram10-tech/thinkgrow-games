import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const file of process.argv.slice(2)) {
  const buf = readFileSync(file);
  const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString());
  const binStart = 28 + buf.readUInt32LE(12);
  let points = 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const primitives = [];
  for (const mesh of gltf.meshes ?? []) for (const p of mesh.primitives) {
    const a = gltf.accessors[p.attributes.POSITION];
    points += a.count;
    if (a.min && a.max) for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], a.min[i]);
      max[i] = Math.max(max[i], a.max[i]);
    }
    primitives.push({ mesh: mesh.name, material: gltf.materials?.[p.material]?.name, points: a.count, min: a.min, max: a.max });
  }
  const images = [];
  for (const image of gltf.images ?? []) {
    const view = gltf.bufferViews[image.bufferView];
    const data = buf.subarray(binStart + (view.byteOffset ?? 0), binStart + (view.byteOffset ?? 0) + view.byteLength);
    const { width, height } = await sharp(data).metadata();
    images.push({ width, height });
  }
  console.log(JSON.stringify({ file, bytes: buf.length, KB: +(buf.length / 1024).toFixed(2), points,
    textureCount: gltf.textures?.length ?? 0, images, min, max,
    dimensions: max.map((v, i) => +(v - min[i]).toFixed(4)),
    nodes: process.env.ORIGINAL_DETAIL ? gltf.nodes : undefined,
    primitives: process.env.ORIGINAL_DETAIL ? primitives : undefined,
  }, null, 2));
}
