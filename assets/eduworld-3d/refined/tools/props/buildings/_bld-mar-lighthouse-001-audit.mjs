import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const path of process.argv.slice(2)) {
  const bytes = readFileSync(path);
  const jsonLength = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  const binary = bytes.subarray(28 + jsonLength);
  const primitives = (doc.meshes ?? []).flatMap((mesh) => mesh.primitives);
  const positions = primitives.map((p) => doc.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map((axis) => Math.min(...positions.map((a) => a.min?.[axis] ?? Infinity)));
  const max = [0, 1, 2].map((axis) => Math.max(...positions.map((a) => a.max?.[axis] ?? -Infinity)));
  const images = [];
  for (const image of doc.images ?? []) {
    if (image.bufferView === undefined) continue;
    const view = doc.bufferViews[image.bufferView];
    const info = await sharp(binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)).metadata();
    images.push({ width: info.width, height: info.height });
  }
  console.log(JSON.stringify({
    path, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2),
    points: positions.reduce((sum, a) => sum + a.count, 0),
    textures: doc.textures?.length ?? 0, images, min, max,
    dimensions: [max[0] - min[0], max[2] - min[2], max[1] - min[1]],
    meshes: doc.meshes?.map((m) => ({ name: m.name, primitives: m.primitives.length })),
    nodes: doc.nodes?.filter((n) => n.mesh !== undefined).map((n) => ({ name: n.name, mesh: n.mesh, translation: n.translation, scale: n.scale })),
    materials: doc.materials?.map((m) => m.name),
    checks: { points: positions.reduce((sum, a) => sum + a.count, 0) <= 10000, bytes: bytes.length <= 450 * 1024, textures: (doc.textures?.length ?? 0) <= 6 },
  }, null, 2));
}
