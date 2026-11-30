import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
if (!file) throw new Error('Pass a GLB filename, optionally followed by --detail.');
const buffer = readFileSync(file);
if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB.');
const jsonLength = buffer.readUInt32LE(12);
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'));
const binary = buffer.subarray(28 + jsonLength);
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives.map((primitive) => ({ mesh, primitive })));
const points = primitives.reduce((sum, { primitive }) => sum + gltf.accessors[primitive.attributes.POSITION].count, 0);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const { primitive } of primitives) {
  const accessor = gltf.accessors[primitive.attributes.POSITION];
  for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], accessor.min[axis]);
    max[axis] = Math.max(max[axis], accessor.max[axis]);
  }
}
const textures = await Promise.all((gltf.images || []).map(async (image) => {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
  return `${metadata.width}x${metadata.height}`;
}));
console.log(JSON.stringify({ file, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), points,
  textures: textures.length, textureSizes: textures, meshes: gltf.meshes.length, primitives: primitives.length,
  localBounds: { min, max }, opaque: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  withinTownBudget: points <= 10000 && buffer.length <= 450 * 1024 && textures.length <= 6,
}, null, 2));
if (process.argv.includes('--detail')) {
  for (const { mesh, primitive } of primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    console.log(JSON.stringify({ mesh: mesh.name, material: gltf.materials[primitive.material]?.name,
      count: accessor.count, min: accessor.min, max: accessor.max }));
  }
  console.log('nodes:', JSON.stringify(gltf.nodes));
}
if (process.argv.includes('--components')) {
  for (const { primitive } of primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[accessor.bufferView];
    const start = (view.byteOffset || 0) + (accessor.byteOffset || 0), stride = view.byteStride || 12;
    const positions = Array.from({ length: accessor.count }, (_, i) => [0, 1, 2].map((axis) => binary.readFloatLE(start + i * stride + axis * 4)));
    const parent = Array.from({ length: positions.length }, (_, i) => i), shared = new Map();
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((position, i) => {
      const key = position.map((v) => v.toFixed(4)).join(',');
      if (shared.has(key)) join(i, shared.get(key)); else shared.set(key, i);
    });
    const ia = gltf.accessors[primitive.indices], iv = gltf.bufferViews[ia.bufferView], offset = (iv.byteOffset || 0) + (ia.byteOffset || 0);
    const indexAt = (i) => ia.componentType === 5125 ? binary.readUInt32LE(offset + i * 4) : binary.readUInt16LE(offset + i * 2);
    for (let i = 0; i < ia.count; i += 3) { join(indexAt(i), indexAt(i + 1)); join(indexAt(i), indexAt(i + 2)); }
    const groups = new Map();
    positions.forEach((p, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(p); });
    console.log('components:', gltf.materials[primitive.material]?.name);
    for (const group of groups.values()) console.log(JSON.stringify({ points: group.length,
      min: [0, 1, 2].map((axis) => +Math.min(...group.map((p) => p[axis])).toFixed(3)),
      max: [0, 1, 2].map((axis) => +Math.max(...group.map((p) => p[axis])).toFixed(3)),
    }));
  }
}
