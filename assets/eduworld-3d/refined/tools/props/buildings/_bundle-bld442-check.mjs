import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const expected = [[8.6, 5.2, 5.39], [8.15, 6.32, 7.04], [7.8, 6.6, 5.39]];
const root = fileURLToPath(new URL('../../../', import.meta.url));
let sharedTextures;
for (let i = 1; i <= 3; i++) {
  const short = `bld-res-urban-worker-dorm-00${i}-v1`, data = readFileSync(`${root}ew3d-${short}.glb`);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
  const positions = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
  const accessors = [...positions].map(a => json.accessors[a]);
  const points = accessors.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const [w, d, h] = expected[i - 1], wanted = [[-w / 2, 0, -d / 2], [w / 2, h, d / 2]];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - wanted[0][k]) > 1e-5 || Math.abs(max[k] - wanted[1][k]) > 1e-5)
    throw Error(`${short}: incorrect axis ${k} bounds`);
  if (points > 10000 || data.length > 450 * 1024 || json.images.length > 6) throw Error(`${short}: over budget`);
  const binary = data.subarray(28 + data.readUInt32LE(12)), textureHashes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], pixels = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const { width, height } = await sharp(pixels).metadata();
    if (width > 256 || height > 256) throw Error(`${short}: texture exceeds 256 pixels`);
    textureHashes.push(createHash('sha256').update(pixels).digest('hex'));
  }
  if (sharedTextures && JSON.stringify(textureHashes) !== JSON.stringify(sharedTextures)) throw Error('Bundle textures are not shared');
  sharedTextures = textureHashes;
  console.log(`${short}: ${(data.length / 1024).toFixed(2)} KB; ${points} points; ${json.images.length} textures; ` +
    `${(max[0] - min[0]).toFixed(3)} x ${(max[2] - min[2]).toFixed(3)} x ${(max[1] - min[1]).toFixed(3)} ` +
    `(catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(3)}`);
}
