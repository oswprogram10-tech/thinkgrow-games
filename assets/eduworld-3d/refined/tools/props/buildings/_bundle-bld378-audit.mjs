import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = [
  ['04-a', 4.96, 4.33, 3.33], ['04-b', 5.7702, 4.551, 5.7183],
  ['05-a', 5.12, 5.1, 3.33], ['05-b', 5.9494, 5.2671, 5.7183],
];
let sharedImages;
for (const [short, w, d, h] of rows) {
  const file = `${root}/ew3d-bld-cct-t09-${short}-v1.glb`, bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length), primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  const positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  if (points > 10000 || bytes.length > 450 * 1024 || json.textures.length > 6) throw Error(`${short}: exceeded budget`);
  if (size.some((n, k) => Math.abs(n - [w, d, h][k]) > 1e-5)) throw Error(`${short}: incorrect bounds`);
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error(`${short}: incorrect origin`);
  const images = [];
  for (const image of json.images) {
    const v = json.bufferViews[image.bufferView], data = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    const info = await sharp(data).metadata();
    if (info.width > 512 || info.height > 256) throw Error('Oversize texture');
    images.push({ width: info.width, height: info.height, hash: createHash('sha256').update(data).digest('hex').slice(0, 12) });
  }
  if (sharedImages && JSON.stringify(images) !== sharedImages) throw Error('Bundle textures differ');
  sharedImages = JSON.stringify(images);
  console.log(JSON.stringify({ model: short, KB: +(bytes.length / 1024).toFixed(1), points, size: size.map(n => n.toFixed(4)).join(' x '), floor: min[1], centred: true, textures: images }));
}
