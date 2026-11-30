import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const path of process.argv.slice(2)) {
  const bytes = readFileSync(path);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB: ' + path);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binStart = 20 + jsonLength + 8;
  const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => ({ mesh: mesh.name, ...p })));
  const positions = [...new Set(primitives.map((p) => p.attributes.POSITION))];
  const points = positions.reduce((sum, index) => sum + gltf.accessors[index].count, 0);
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  let triangles = 0;
  for (const primitive of primitives) {
    const position = gltf.accessors[primitive.attributes.POSITION];
    for (const [attribute, index] of Object.entries(primitive.attributes)) {
      if (gltf.accessors[index].count !== position.count) throw new Error('Mismatched attribute count: ' + attribute);
    }
    const view = gltf.bufferViews[position.bufferView];
    const stride = view.byteStride ?? 12;
    for (let i = 0; i < position.count; i++) for (let k = 0; k < 3; k++) {
      const value = bytes.readFloatLE(binStart + (view.byteOffset ?? 0) + (position.byteOffset ?? 0) + i * stride + k * 4);
      if (!Number.isFinite(value)) throw new Error('Non-finite position');
      if (value < position.min[k] - .00001 || value > position.max[k] + .00001) throw new Error('Position outside declared bounds');
    }
    const indices = gltf.accessors[primitive.indices], indexView = gltf.bufferViews[indices.bufferView];
    const width = indices.componentType === 5125 ? 4 : indices.componentType === 5123 ? 2 : 1;
    for (let i = 0; i < indices.count; i++) {
      const offset = binStart + (indexView.byteOffset ?? 0) + (indices.byteOffset ?? 0) + i * width;
      const index = width === 4 ? bytes.readUInt32LE(offset) : width === 2 ? bytes.readUInt16LE(offset) : bytes.readUInt8(offset);
      if (index >= position.count) throw new Error('Index outside vertex range');
    }
    triangles += indices.count / 3;
  }
  for (const index of positions) {
    const accessor = gltf.accessors[index];
    for (let k = 0; k < 3; k++) {
      bounds.min[k] = Math.min(bounds.min[k], accessor.min?.[k] ?? Infinity);
      bounds.max[k] = Math.max(bounds.max[k], accessor.max?.[k] ?? -Infinity);
    }
  }
  const images = [];
  for (const image of gltf.images ?? []) {
    const view = gltf.bufferViews[image.bufferView];
    const data = bytes.subarray(binStart + (view.byteOffset ?? 0), binStart + (view.byteOffset ?? 0) + view.byteLength);
    const metadata = await sharp(data).metadata();
    images.push({ width: metadata.width, height: metadata.height, bytes: data.length });
  }
  const size = bounds.max.map((value, i) => value - bounds.min[i]);
  const checks = {
    points: points <= 10000,
    size: bytes.length <= 450 * 1024,
    textures: (gltf.textures?.length ?? 0) <= 6,
    textureDimensions: images.every((image, i) => image.width <= (i === 4 ? 512 : 256) && image.height <= 256),
    exactBounds: size.every((value, i) => Math.abs(value - [5.2, 5.36, 4.9][i]) < .0001),
    centeredAndGrounded: bounds.min.every((value, i) => Math.abs(value - [-2.6, 0, -2.45][i]) < .0001),
    opaqueMaterials: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  };
  console.log(JSON.stringify({
    path, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
    primitivePointSum: primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0),
    triangles, bounds, textures: gltf.textures?.length ?? 0, images, checks,
  }, null, 2));
  if (Object.values(checks).some((passed) => !passed)) process.exitCode = 1;
}
