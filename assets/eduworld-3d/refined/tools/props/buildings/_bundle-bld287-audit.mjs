import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const R = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld287/list.tsv';
let textureHashes;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  const data = readFileSync(join(R, basename(path))), length = data.readUInt32LE(12);
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + length)), bin = 28 + length;
  const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const expected = [+w, +h, +d];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(max[k] - min[k] - expected[k]) > 2e-6 ||
      Math.abs((min[k] + max[k]) / 2 - (k === 1 ? +h / 2 : 0)) > 2e-6) {
      throw Error(`${short}: incorrect bounds ${min} .. ${max}`);
    }
  }
  if (points > 10000 || data.length > 450 * 1024 || gltf.images.length > 6) throw Error(`${short}: over budget`);
  const hashes = [];
  for (const [i, image] of gltf.images.entries()) {
    const view = gltf.bufferViews[image.bufferView];
    const bytes = data.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength);
    const { width, height } = await sharp(bytes).metadata();
    if (Math.max(width, height) > (i === 0 ? 512 : 256)) throw Error(`${short}: oversized texture ${i}`);
    hashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if (textureHashes && JSON.stringify(textureHashes) !== JSON.stringify(hashes)) throw Error('Bundle textures differ');
  textureHashes = hashes;
  const { default: make } = await import(`./${short}.mjs`);
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  reset();
  const row = { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  const made = await make(row);
  const leaf = allParts().find(p => made.materials[p.material].name === 'door' &&
    Math.abs(p.box.max[2] - row.entrance.z) < 1e-6 && p.box.max[1] < 2.1);
  if (!leaf || Math.abs((leaf.box.min[0] + leaf.box.max[0]) / 2 - row.entrance.x) > 1e-6) {
    throw Error(`${short}: leaf does not meet the entrance`);
  }
  console.log(`${short}: ${(data.length / 1024).toFixed(1)} KB; ${points} points; ${gltf.images.length} shared textures; ${sizeCheck(row).line}; entrance ${row.entrance.x}, ${row.entrance.z} facing +z`);
}
