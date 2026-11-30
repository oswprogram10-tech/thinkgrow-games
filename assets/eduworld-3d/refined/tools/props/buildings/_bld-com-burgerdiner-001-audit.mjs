import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const row = i % 4, col = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((n, k) => n + a[k * 4 + row] * b[col * 4 + k], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}

for (const file of process.argv.slice(2).filter((v) => !v.startsWith('--'))) {
  const b = readFileSync(file), length = b.readUInt32LE(12);
  const gltf = JSON.parse(b.subarray(20, 20 + length).toString());
  const bin = b.subarray(28 + length);
  const points = gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0), 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  function visit(i, parent) {
    const node = gltf.nodes[i], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of gltf.meshes[node.mesh].primitives) {
      const a = gltf.accessors[p.attributes.POSITION];
      const view = gltf.bufferViews[a.bufferView], stride = view.byteStride || 12;
      const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      for (let j = 0; j < a.count; j++) {
        const at = (view.byteOffset || 0) + (a.byteOffset || 0) + j * stride;
        const xyz = [0, 1, 2].map((k) => bin.readFloatLE(at + k * 4));
        const v = [0, 1, 2].map((k) => xyz.reduce((n, c, l) => n + c * world[l * 4 + k], world[12 + k]));
        v.forEach((c, k) => { min[k] = Math.min(min[k], c); max[k] = Math.max(max[k], c); low[k] = Math.min(low[k], c); high[k] = Math.max(high[k], c); });
      }
      if (process.argv.includes('--structure')) console.log(JSON.stringify({ name: node.name || gltf.meshes[node.mesh].name, material: gltf.materials?.[p.material]?.name, min: low.map((v) => +v.toFixed(3)), max: high.map((v) => +v.toFixed(3)), points: a.count }));
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of gltf.scenes[gltf.scene || 0].nodes) visit(root, identity());
  const images = [];
  for (const image of gltf.images || []) {
    const view = gltf.bufferViews[image.bufferView];
    const meta = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
    images.push({ width: meta.width, height: meta.height, format: meta.format });
  }
  const result = { file, bytes: b.length, KB: +(b.length / 1024).toFixed(2), points, textures: gltf.textures?.length || 0, images, min, max, size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] }, opaque: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE') };
  console.log(JSON.stringify(result, null, 2));
  if (!process.argv.includes('--original')) {
    if (b.length > 450 * 1024 || points > 10000 || result.textures > 6) throw Error('Town budget exceeded');
    if (images.some((m) => m.width > 512 || m.height > 256)) throw Error('Texture dimensions exceed diner texture budgets');
    for (const [k, expected] of Object.entries({ w: 5.2, d: 4.8, h: 5.84 })) if (Math.abs(result.size[k] - expected) > 0.001) throw Error(`Incorrect ${k}`);
    if (Math.abs(min[1]) > 0.001 || Math.abs(min[0] + max[0]) > 0.001 || Math.abs(min[2] + max[2]) > 0.001) throw Error('Incorrect ground or footprint centring');
    if (!result.opaque) throw Error('All diner materials must be opaque');
  }
}
