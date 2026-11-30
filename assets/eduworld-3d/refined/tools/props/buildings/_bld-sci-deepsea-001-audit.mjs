import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const path of process.argv.slice(2)) {
  const bytes = readFileSync(path);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
  const positions = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const images = await Promise.all((gltf.images ?? []).map(async image => {
    const view = gltf.bufferViews[image.bufferView];
    const metadata = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
    return { width: metadata.width, height: metadata.height, bytes: view.byteLength };
  }));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const report = {
    path,
    bytes: bytes.length,
    KB: +(bytes.length / 1024).toFixed(2),
    points,
    textures: gltf.textures?.length ?? 0,
    images,
    min,
    max,
    size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    opaque: gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
    withinTownBudget: points <= 10000 && bytes.length <= 450 * 1024 && images.length <= 6,
  };
  console.log(JSON.stringify(report, null, 2));
  if (path.includes('/refined/') && !report.withinTownBudget) process.exitCode = 1;
}
