// Building-local GLB inspection; also enforces the town asset's strict budgets.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const original = process.argv.includes('--original');
const file = original
  ? '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/bld-edu-architecture-001.glb'
  : new URL('../../../ew3d-bld-edu-architecture-001-v1.glb', import.meta.url);
const bytes = readFileSync(file);
if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error('Expected a GLB');
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binary = bytes.subarray(28 + jsonLength);
function colorRuns(primitive) {
  const position = gltf.accessors[primitive.attributes.POSITION], color = gltf.accessors[primitive.attributes.COLOR_0];
  if (!color) return [];
  const positionView = gltf.bufferViews[position.bufferView], colorView = gltf.bufferViews[color.bufferView];
  const colorSize = color.type === 'VEC4' ? 4 : 3, colorBytes = color.componentType === 5126 ? 4 : 1;
  const runs = [];
  for (let i = 0; i < position.count; i++) {
    const offset = (colorView.byteOffset || 0) + (color.byteOffset || 0) + i * (colorView.byteStride || colorSize * colorBytes);
    const c = Array.from({ length: colorSize }, (_, k) => colorBytes === 4 ? +binary.readFloatLE(offset + k * 4).toFixed(3) : binary[offset + k]);
    const key = c.join(','), last = runs.at(-1);
    if (last?.key !== key) runs.push({ key, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
    const run = runs.at(-1); run.count++;
    for (let k = 0; k < 3; k++) {
      const value = binary.readFloatLE((positionView.byteOffset || 0) + (position.byteOffset || 0) + i * (positionView.byteStride || 12) + k * 4);
      run.min[k] = Math.min(run.min[k], +value.toFixed(3)); run.max[k] = Math.max(run.max[k], +value.toFixed(3));
    }
  }
  return runs;
}
const positionIds = new Set(gltf.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)));
const points = [...positionIds].reduce((sum, id) => sum + gltf.accessors[id].count, 0);
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
for (const id of positionIds) for (let axis = 0; axis < 3; axis++) {
  bounds.min[axis] = Math.min(bounds.min[axis], gltf.accessors[id].min?.[axis] ?? Infinity);
  bounds.max[axis] = Math.max(bounds.max[axis], gltf.accessors[id].max?.[axis] ?? -Infinity);
}
const images = await Promise.all((gltf.images || []).map(async image => {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
  return { width: metadata.width, height: metadata.height, format: metadata.format };
}));
console.log(JSON.stringify({ file: String(file), bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  textures: gltf.textures?.length || 0, images, bounds,
  dimensions: { w: bounds.max[0] - bounds.min[0], d: bounds.max[2] - bounds.min[2], h: bounds.max[1] - bounds.min[1] },
  ...(original ? { nodes: gltf.nodes, meshes: gltf.meshes.map(mesh => ({ name: mesh.name, primitives: mesh.primitives.map(p => ({
    material: gltf.materials[p.material]?.name, ...gltf.accessors[p.attributes.POSITION], colorRuns: colorRuns(p)
  })) })) } : {}) }, null, 2));
if (!original) {
  if (points > 10000 || bytes.length > 450 * 1024 || (gltf.textures?.length || 0) > 6) throw Error('Town asset exceeds its budget');
  if (images.some(image => image.width > 512 || image.height > 256)) throw Error('Oversized texture');
  if (images.filter(image => image.width > 256 || image.height > 256).length > 1) throw Error('Only the sign atlas may use 512 pixels');
  if (gltf.materials.some(material => material.alphaMode && material.alphaMode !== 'OPAQUE')) throw Error('Windows and signs must remain opaque');
  for (const [axis, expected] of [[0, 5.3], [1, 5.88], [2, 4.9]]) {
    if (Math.abs(bounds.max[axis] - bounds.min[axis] - expected) > .002) throw Error('Wrong model dimensions');
  }
  if (Math.abs(bounds.min[1]) > .001 || Math.abs(bounds.max[0] + bounds.min[0]) > .001 || Math.abs(bounds.max[2] + bounds.min[2]) > .001) throw Error('Model must be centred and grounded');
}
