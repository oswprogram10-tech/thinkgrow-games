import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
const bytes = readFileSync(file);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binStart = 20 + jsonLength + 8;
const total = gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0), 0);
const textures = await Promise.all((gltf.images || []).map(async (image) => {
  const v = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(bytes.subarray(binStart + (v.byteOffset || 0), binStart + (v.byteOffset || 0) + v.byteLength)).metadata();
  return { width: metadata.width, height: metadata.height };
}));
console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points: total, textures, meshes: gltf.meshes.length, nodes: gltf.nodes.length }, null, 2));
if (process.argv.includes('--detail')) {
  for (const [i, node] of gltf.nodes.entries()) {
    if (node.mesh === undefined) continue;
    const mesh = gltf.meshes[node.mesh];
    console.log(JSON.stringify({ i, name: node.name || mesh.name, translation: node.translation, scale: node.scale, rotation: node.rotation, matrix: node.matrix, parts: mesh.primitives.map(p => ({ material: gltf.materials?.[p.material]?.name, color: gltf.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor, min: gltf.accessors[p.attributes.POSITION].min, max: gltf.accessors[p.attributes.POSITION].max, points: gltf.accessors[p.attributes.POSITION].count })) }));
  }
}
if (process.argv.includes('--assert')) {
  if (total > 10000 || bytes.length > 450 * 1024 || textures.length > 6 || textures.some(t => t.width > 512 || t.height > 512)) throw new Error('Building budget exceeded');
  console.log('Town building budgets PASS');
}
if (process.argv.includes('--geometry')) {
  for (const p of gltf.meshes[0].primitives) {
    const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    const start = binStart + (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
    const at = i => [0, 1, 2].map(k => +bytes.readFloatLE(start + i * stride + k * 4).toFixed(3));
    console.log(JSON.stringify({ attributes: p.attributes, indices: p.indices, accessor: a, first: Array.from({ length: Math.min(a.count, 48) }, (_, i) => at(i)) }));
    for (let i = 0; i < a.count; i += 36) {
      const positions = Array.from({ length: Math.min(36, a.count - i) }, (_, k) => at(i + k));
      console.log(JSON.stringify({ material: p.material, vertex: i, min: [0, 1, 2].map(k => Math.min(...positions.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...positions.map(v => v[k]))) }));
    }
  }
}
