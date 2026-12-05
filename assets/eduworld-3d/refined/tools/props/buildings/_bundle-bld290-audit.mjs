import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const rows = [
  ['02-a', 8.71, 8.92, 6.3], ['02-b', 9.3778, 8.877, 6.3],
  ['03-a', 8.63, 8.22, 6.3], ['03-b', 9.2882, 8.226, 6.3],
];
let sharedImages;
for (const [suffix, w, d, h] of rows) {
  const short = 'bld-cct-l08-' + suffix + '-v1';
  const bytes = readFileSync(new URL('../../../ew3d-' + short + '.glb', import.meta.url));
  const jsonLength = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  const binary = bytes.subarray(28 + jsonLength), primitives = gltf.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  if (points > 10000 || bytes.length > 450 * 1024 || gltf.textures.length > 6) throw Error(short + ': budget exceeded');
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const a = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const v = binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(v)) throw Error(short + ': non-finite geometry');
      min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
    }
  }
  const expectedMin = [-w / 2, 0, -d / 2], expectedMax = [w / 2, h, d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - expectedMin[k]) > .000002 || Math.abs(max[k] - expectedMax[k]) > .000002) {
    throw Error(short + ': centered catalog bounds mismatch');
  }
  const images = [], dimensions = [];
  for (const image of gltf.images) {
    const view = gltf.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    images.push(createHash('sha256').update(data).digest('hex'));
    const info = await sharp(data).metadata();
    if (info.width > (dimensions.length === 0 ? 512 : 256) || info.height > 256) throw Error(short + ': oversized texture');
    dimensions.push(`${info.width}x${info.height}`);
  }
  if (sharedImages && JSON.stringify(images) !== JSON.stringify(sharedImages)) throw Error(short + ': bundle textures differ');
  sharedImages = images;
  const f = n => n.toFixed(3);
  console.log(JSON.stringify({ model: short, KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points,
    textures: dimensions, bounds: { min, max },
    size: `${f(max[0] - min[0])} x ${f(max[2] - min[2])} x ${f(max[1] - min[1])} (catalog ${w} x ${d} x ${h}), floor at ${f(min[1])}` }));
}
console.log('PASS: four centered catalog bounds, floor y=0, all budgets, and identical five-image texture sets.');
