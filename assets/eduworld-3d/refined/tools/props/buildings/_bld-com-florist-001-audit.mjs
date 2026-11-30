// Verify the actual GLB accessor totals, opaque materials, image dimensions and catalog bounds.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-com-florist-001-v1.glb', import.meta.url);
const bytes = readFileSync(file);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binOffset = 28 + jsonLength;
let points = 0;
const winding = [];
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
  const a = gltf.accessors[primitive.attributes.POSITION];
  points += a.count;
  for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], a.min[k]);
    max[k] = Math.max(max[k], a.max[k]);
  }
  const read = (accessorIndex) => {
    const accessor = gltf.accessors[accessorIndex], view = gltf.bufferViews[accessor.bufferView];
    const width = accessor.type === 'VEC3' ? 3 : 1;
    const size = accessor.componentType === 5126 || accessor.componentType === 5125 ? 4 : 2;
    const offset = binOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0);
    return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = offset + i * (view.byteStride || width * size) + k * size;
      return accessor.componentType === 5126 ? bytes.readFloatLE(at)
        : accessor.componentType === 5125 ? bytes.readUInt32LE(at) : bytes.readUInt16LE(at);
    }));
  };
  const positions = read(primitive.attributes.POSITION), normals = read(primitive.attributes.NORMAL);
  const indices = read(primitive.indices).flat();
  let reversed = 0, valid = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), [p, q, r] = ids.map(id => positions[id]);
    const u = q.map((v, k) => v - p[k]), v = r.map((v, k) => v - p[k]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...cross) < 1e-10) continue;
    const normal = [0, 1, 2].map(k => ids.reduce((sum, id) => sum + normals[id][k], 0));
    if (cross.reduce((sum, value, k) => sum + value * normal[k], 0) < -1e-10) reversed++;
    valid++;
  }
  winding.push({ material: gltf.materials[primitive.material].name, valid, reversed });
}
const images = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const start = binOffset + (view.byteOffset || 0);
  const { width, height } = await sharp(bytes.subarray(start, start + view.byteLength)).metadata();
  images.push({ width, height, bytes: view.byteLength });
}
const dimensions = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
const opaque = gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
const ok = points <= 10000 && bytes.length <= 450 * 1024 && images.length <= 6 && opaque
  && winding.every(p => p.reversed === 0)
  && images.every((i, n) => i.width <= (n === 5 ? 512 : 256) && i.height <= (n === 5 ? 512 : 256))
  && Math.abs(dimensions.w - 5.1) < .001 && Math.abs(dimensions.d - 4.8) < .001
  && Math.abs(dimensions.h - 5.2336) < .001 && Math.abs(min[1]) < .001
  && Math.abs(min[0] + max[0]) < .001 && Math.abs(min[2] + max[2]) < .001;
console.log(JSON.stringify({ file: file.pathname, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2),
  points, textures: images.length, images, min, max, dimensions, opaque, winding, ok }, null, 2));
if (!ok) process.exitCode = 1;
