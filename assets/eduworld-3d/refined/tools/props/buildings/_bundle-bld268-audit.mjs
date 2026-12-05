// Read the actual exported POSITION buffers, including decals, rather than
// relying on the kit's looser sizeCheck tolerance or its analytic part bounds.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld268';
const root = new URL('../../../', import.meta.url);
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let sharedHashes;
for (const row of rows) {
  const b = readFileSync(new URL(basename(row.path), root)), jl = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  for (const mesh of j.meshes) for (const p of mesh.primitives) {
    const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
    if (a.componentType !== 5126) throw Error('Expected float POSITION');
    points += a.count;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const value = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
  const errors = [];
  if (size.some((v, i) => Math.abs(v - expected[i]) > 1e-5)) errors.push('size');
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-5 || Math.abs(min[2] + max[2]) > 1e-5) errors.push('floor/centering');
  if (points > 10000 || b.length > 450 * 1024) errors.push('budget');
  if ((j.textures?.length || 0) > 6) errors.push('texture count');
  const textureInfo = await Promise.all(j.images.map(async (image, i) => {
    const view = j.bufferViews[image.bufferView], bytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const { width, height } = await sharp(bytes).metadata();
    if (Math.max(width, height) > (i === 0 ? 512 : 256)) errors.push('texture resolution');
    return { width, height, hash: createHash('sha256').update(bytes).digest('hex') };
  }));
  const hashes = textureInfo.map(t => t.hash);
  if (sharedHashes && hashes.some((h, i) => h !== sharedHashes[i])) errors.push('bundle texture reuse');
  sharedHashes ??= hashes;
  const glass = j.materials.find(m => m.name === 'glass');
  if (glass?.alphaMode || glass?.pbrMetallicRoughness?.baseColorTexture || glass?.pbrMetallicRoughness?.baseColorFactor?.[3] !== 1) errors.push('original flat opaque glass');
  console.log(JSON.stringify({ short: row.short, KB: +(b.length / 1024).toFixed(2), points,
    size: size.map(v => +v.toFixed(6)), catalog: expected, floor: +min[1].toFixed(6),
    center: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2].map(v => +v.toFixed(6)),
    textures: textureInfo.map(t => `${t.width}x${t.height}`), sharedTextures: true,
    entranceMarkerBeyondFootprint: +(row.entrance.z - row.d / 2).toFixed(3), errors }));
  if (errors.length) process.exitCode = 1;
}
