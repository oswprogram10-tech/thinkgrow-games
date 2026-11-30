import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2] || new URL('../../../ew3d-bld-res-windmillhouse-001-v1.glb', import.meta.url);
const b = readFileSync(file);
if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('Invalid GLB header');
const jsonLength = b.readUInt32LE(12);
const g = JSON.parse(b.subarray(20, 20 + jsonLength).toString());
const bin = b.subarray(28 + jsonLength);
const positions = g.meshes.flatMap(m => m.primitives.map(p => g.accessors[p.attributes.POSITION]));
const points = positions.reduce((n, a) => n + a.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
const images = await Promise.all((g.images || []).map(async i => {
  const v = g.bufferViews[i.bufferView];
  const m = await sharp(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).metadata();
  return { width: m.width, height: m.height, bytes: v.byteLength };
}));
const report = {
  bytes: b.length, KB: +(b.length / 1024).toFixed(2), points,
  textures: (g.textures || []).length, images, min, max,
  size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(x => +x.toFixed(3)),
  nodes: g.nodes.map(n => ({ name: n.name, mesh: n.mesh, translation: n.translation, rotation: n.rotation, scale: n.scale })),
  primitives: g.meshes.flatMap(m => m.primitives.map(p => ({
    material: g.materials[p.material]?.name,
    count: g.accessors[p.attributes.POSITION].count,
    min: g.accessors[p.attributes.POSITION].min,
    max: g.accessors[p.attributes.POSITION].max,
  }))),
};
console.log(JSON.stringify(report, null, 2));
if (!process.argv[2]) {
  if (points > 10000 || b.length > 450 * 1024 || images.length > 6) throw new Error('Town budget exceeded');
  if (images.some(i => i.width > 256 || i.height > 256)) throw new Error('Texture exceeds 256 px');
  if (Math.abs(min[1]) > 0.0001 || Math.abs(min[0] + max[0]) > 0.001 || Math.abs(min[2] + max[2]) > 0.001) throw new Error('Model not grounded and centered');
  if (g.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error('Nonopaque material');
  const expected = [4.96, 4.56, 5.92];
  if (report.size.some((v, i) => Math.abs(v - expected[i]) > 0.002)) throw new Error('Catalog dimensions differ');
  console.log('PASS: town budgets, texture dimensions, opaque materials, centered footprint, exact size, ground contact.');
}
