import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const path of process.argv.slice(2)) {
  const buf = readFileSync(path), len = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + len).toString());
  const binStart = 20 + len + 8;
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const positions = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const images = [];
  for (const image of gltf.images ?? []) {
    const view = gltf.bufferViews[image.bufferView];
    const meta = await sharp(buf.subarray(binStart + (view.byteOffset ?? 0), binStart + (view.byteOffset ?? 0) + view.byteLength)).metadata();
    images.push({ width: meta.width, height: meta.height });
  }
  const gate = primitives.find(p => gltf.materials[p.material].name === 'Front entrance gate doors');
  const gateBounds = gate ? gltf.accessors[gate.attributes.POSITION] : null;
  const result = { path, bytes: buf.length, KB: +(buf.length / 1024).toFixed(2), points: positions.reduce((sum, a) => sum + a.count, 0), byMaterial: primitives.map(p => ({ material: gltf.materials[p.material].name, points: gltf.accessors[p.attributes.POSITION].count })), textures: (gltf.textures ?? []).length, images, min, max, size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] }, gate: gateBounds && { min: gateBounds.min, max: gateBounds.max } };
  console.log(JSON.stringify(result, null, 2));
  if (path.includes('/refined/') && (result.points > 10000 || result.bytes > 450 * 1024 || result.textures > 6 || images.some(i => i.width > 256 || i.height > 256))) process.exitCode = 1;
}
