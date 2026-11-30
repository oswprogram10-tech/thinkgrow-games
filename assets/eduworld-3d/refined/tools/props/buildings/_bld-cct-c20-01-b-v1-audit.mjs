import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const args = process.argv.slice(2);
for (const file of args.filter((a) => !a.startsWith('--'))) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected a GLB');
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const binary = bytes.subarray(28 + length);
  const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
  const positionAccessors = [...new Set(primitives.map((p) => p.attributes.POSITION))];
  const points = positionAccessors.reduce((n, i) => n + gltf.accessors[i].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const index of positionAccessors) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    if (a.componentType !== 5126) throw new Error('Expected float POSITION data');
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const value = binary.readFloatLE((v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? 12) + k * 4);
      if (!Number.isFinite(value)) throw new Error('Non-finite vertex');
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const images = [];
  if (args.includes('--boxes')) for (const p of primitives) {
    const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    const boxes = [];
    for (let base = 0; base + 35 < a.count; base += 36) {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = base; i < base + 36; i++) for (let k = 0; k < 3; k++) {
        const n = binary.readFloatLE((v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? 12) + k * 4);
        lo[k] = Math.min(lo[k], n); hi[k] = Math.max(hi[k], n);
      }
      boxes.push({ min: lo.map((n) => +n.toFixed(4)), max: hi.map((n) => +n.toFixed(4)) });
    }
    console.log(JSON.stringify({ material: gltf.materials[p.material].name, boxes }, null, 2));
  }
  for (const image of gltf.images ?? []) {
    const v = gltf.bufferViews[image.bufferView];
    const meta = await sharp(binary.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)).metadata();
    images.push({ width: meta.width, height: meta.height, bytes: v.byteLength });
  }
  console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
    bounds: { min, max, size: max.map((v, i) => +(v - min[i]).toFixed(5)) },
    textures: gltf.textures?.length ?? 0, images,
    ...(args.includes('--detail') ? { nodes: gltf.nodes, primitives: primitives.map((p) => ({
      material: gltf.materials[p.material], accessor: gltf.accessors[p.attributes.POSITION],
    })) } : {}),
  }, null, 2));
  if (args.includes('--check')) {
    if (points > 10000 || bytes.length > 450 * 1024 || (gltf.textures?.length ?? 0) > 6) throw new Error('Town budget exceeded');
    if (images.some((i) => i.width > 512 || i.height > 512)) throw new Error('Oversized texture');
    if (Math.abs(min[1]) > 0.0001) throw new Error('Building is not on y=0');
    for (const [axis, expected] of [[0, 7.1744], [1, 12], [2, 5.3916]]) {
      if (Math.abs(max[axis] - min[axis] - expected) > 0.0001) throw new Error('Incorrect exact dimensions');
    }
    if (Math.abs(min[0] + max[0]) > 0.0001 || Math.abs(min[2] + max[2]) > 0.0001) throw new Error('Off-centre footprint');
    console.log('PASS: exact size, centred footprint, ground contact, finite vertices, and town budgets.');
  }
}
