import { readFileSync } from 'node:fs';

// Decode the binary models for this bundle without changing any assets.
const file = process.argv[2];
if (!file) throw new Error('Pass the original or refined GLB path.');
const bytes = readFileSync(file);
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
const binaryStart = 20 + bytes.readUInt32LE(12) + 8;
function values(index) {
  const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, j) => {
    const value = bytes[read](binaryStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + j * size);
    return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
  }));
}
const points = gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0), 0);
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
const records = [];
for (const node of gltf.nodes) {
  if (node.mesh === undefined) continue;
  const mesh = gltf.meshes[node.mesh];
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const primitive of mesh.primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    for (let k = 0; k < 3; k++) {
      const a = accessor.min[k] * (node.scale?.[k] ?? 1) + (node.translation?.[k] ?? 0);
      const b = accessor.max[k] * (node.scale?.[k] ?? 1) + (node.translation?.[k] ?? 0);
      lo[k] = Math.min(lo[k], a, b); hi[k] = Math.max(hi[k], a, b);
    }
  }
  for (let k = 0; k < 3; k++) { bounds.min[k] = Math.min(bounds.min[k], lo[k]); bounds.max[k] = Math.max(bounds.max[k], hi[k]); }
  records.push({ name: node.name || mesh.name, materials: mesh.primitives.map(p => gltf.materials[p.material]?.name),
    min: lo.map(n => +n.toFixed(4)), max: hi.map(n => +n.toFixed(4)), ...(node.rotation ? { rotation: node.rotation } : {}) });
}
console.log(JSON.stringify({ file, KB: +(bytes.length / 1024).toFixed(2), points,
  textures: gltf.textures?.length || 0, bounds,
  materials: gltf.materials.map(m => ({ name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })),
  ...(process.argv.includes('--source') ? { records } : {}),
  ...(process.argv.includes('--boxes') ? { parts: gltf.meshes.flatMap(mesh => mesh.primitives.flatMap(p => {
    const positions = values(p.attributes.POSITION), colors = p.attributes.COLOR_0 === undefined ? [] : values(p.attributes.COLOR_0);
    return Array.from({ length: Math.ceil(positions.length / 36) }, (_, i) => {
      const points = positions.slice(i * 36, i * 36 + 36);
      const lo = [0, 1, 2].map(k => +Math.min(...points.map(p => p[k])).toFixed(4));
      const hi = [0, 1, 2].map(k => +Math.max(...points.map(p => p[k])).toFixed(4));
      return `material ${p.material} part ${i}: ${lo.join(', ')} -> ${hi.join(', ')}; color ${colors[i * 36]?.map(c => +c.toFixed(4)).join(', ')}`;
    });
  })) } : {}),
  budget: { points: points <= 10000, bytes: bytes.length <= 450 * 1024, textures: (gltf.textures?.length || 0) <= 6 },
}, null, 2));
