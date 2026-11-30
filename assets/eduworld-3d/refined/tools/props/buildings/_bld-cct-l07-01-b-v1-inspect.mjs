import { readFileSync } from 'node:fs';
import sharp from 'sharp';

// Read-only geometry and texture budget check for this cinema and its original.
for (const path of process.argv.slice(2)) {
  const buffer = readFileSync(path);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error('Not a GLB');
  const jsonLength = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const binary = buffer.subarray(28 + jsonLength);
  const positions = [...new Set(gltf.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)))];
  const points = positions.reduce((sum, index) => sum + gltf.accessors[index].count, 0);
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const geometry = [];
  const roofProfile = new Map();
  let invalidValues = 0;
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    const view = gltf.bufferViews[accessor.bufferView];
    const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0);
    const stride = view.byteStride || 12;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
      const value = binary.readFloatLE(offset + i * stride + k * 4);
      if (!Number.isFinite(value)) invalidValues++;
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      bounds.min[k] = Math.min(bounds.min[k], value); bounds.max[k] = Math.max(bounds.max[k], value);
    }
    if (primitive.material === 1) for (let i = 0; i < accessor.count; i++) {
      const x = +binary.readFloatLE(offset + i * stride).toFixed(3);
      const y = +binary.readFloatLE(offset + i * stride + 4).toFixed(3);
      if (y > 3.2) roofProfile.set(x, Math.max(roofProfile.get(x) || 0, y));
    }
    geometry.push({ material: gltf.materials?.[primitive.material]?.name, points: accessor.count,
      min: min.map(v => +v.toFixed(4)), max: max.map(v => +v.toFixed(4)) });
  }
  const images = [];
  for (const image of gltf.images || []) {
    const view = gltf.bufferViews[image.bufferView];
    const { width, height } = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
    images.push({ width, height });
  }
  const refined = gltf.asset.generator === 'eduworld-3d refined kit';
  const size = bounds.max.map((v, k) => +(v - bounds.min[k]).toFixed(4));
  console.log(JSON.stringify({ path, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), points,
    textures: gltf.textures?.length || 0, images, sizeXYZ: size,
    bounds: { min: bounds.min.map(v => +v.toFixed(4)), max: bounds.max.map(v => +v.toFixed(4)) },
    invalidValues, ...(refined ? {} : { geometry, roofProfile: [...roofProfile].sort((a, b) => a[0] - b[0]) }) }, null, 2));
  if (refined && (points > 10000 || buffer.length > 450 * 1024 || images.length > 6 || invalidValues)) {
    process.exitCode = 1;
  }
}
