// Read-only bundle inspection; run after the four sequential builds.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld163.mjs';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld163/list.tsv';
const root = fileURLToPath(new URL('../../../', import.meta.url));
let referenceTextures;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  const row = { id, short, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  const bytes = readFileSync(root + path.split('/').at(-1));
  const jsonLen = bytes.readUInt32LE(12), j = JSON.parse(bytes.subarray(20, 20 + jsonLen)), bin = 28 + jsonLen;
  const positions = j.meshes.flatMap(m => m.primitives).map(p => j.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const bounds = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const target = [row.w, row.d, row.h];
  const imageData = (j.images || []).map(image => {
    const v = j.bufferViews[image.bufferView], data = bytes.subarray(bin + v.byteOffset, bin + v.byteOffset + v.byteLength);
    return data;
  });
  const textures = imageData.map(data => createHash('sha256').update(data).digest('hex'));
  const imageSizes = await Promise.all(imageData.map(async data => {
    const { width, height } = await sharp(data).metadata(); return [width, height];
  }));
  const checks = {
    points: points <= 10000, bytes: bytes.length <= 450 * 1024, textures: textures.length <= 6,
    bounds: bounds.every((v, k) => Math.abs(v - target[k]) < 1e-5),
    floor: Math.abs(min[1]) < 1e-6,
    centered: Math.abs(max[0] + min[0]) < 1e-5 && Math.abs(max[2] + min[2]) < 1e-5,
    sharedTextures: !referenceTextures || JSON.stringify(referenceTextures) === JSON.stringify(textures),
    textureSize: imageSizes.every(([width, height]) => width <= 256 && height <= 256),
  };
  referenceTextures ||= textures;
  reset(); await make(row);
  const parts = allParts();
  checks.geometry = parts.every(p => [...p.positions, ...p.normals, ...p.uvs].every(Number.isFinite));
  checks.entrance = parts.some(p => p.box && Math.abs(p.box.max[2] - row.entrance.z) < 1e-8 &&
    Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < 1e-8 && p.box.max[1] - p.box.min[1] > 1.7);
  console.log(JSON.stringify({ short, KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points, textures: textures.length, imageSizes, size: sizeCheck(row).line, bounds, min, max, entrance: row.entrance, checks }));
  if (Object.values(checks).some(v => !v)) process.exitCode = 1;
}
