import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { originalParts } from './_bundle-prp283-source.mjs';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp283/list.tsv';
const root = new URL('../../../', import.meta.url);
let sharedHashes;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h] = line.split('\t');
  const row = { id, short, name, w: +w, d: +d, h: +h };
  const bytes = readFileSync(new URL(basename(path), root));
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  const positions = json.meshes.flatMap(mesh => mesh.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const a of positions) {
    const view = json.bufferViews[a.bufferView];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const v = binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(v)) throw new Error(`${short}: non-finite geometry`);
      min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
    }
  }
  const size = min.map((v, k) => max[k] - v), expected = [row.w, row.h, row.d];
  if (size.some((v, k) => Math.abs(v - expected[k]) > 1e-6) || Math.abs(min[1]) > 1e-7 ||
    Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) {
    throw new Error(`${short}: incorrect bounds ${JSON.stringify({ min, max, expected })}`);
  }
  if (points > 6000 || bytes.length > 300000 || (json.textures?.length || 0) > 6) {
    throw new Error(`${short}: hard budget exceeded`);
  }
  const original = originalParts(row);
  for (const g of [...original.paint, ...original.metal]) {
    const reduction = g.metallic > 0.3 ? 1 - g.metallic : 1;
    const color = g.color.map(v => v * reduction);
    if (!json.materials.some(m => color.every((v, k) => Math.abs(v - m.pbrMetallicRoughness.baseColorFactor[k]) < 1e-7))) {
      throw new Error(`${short}: missing original paint or compensated metal colour`);
    }
  }
  const hashes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const { width, height } = await sharp(data).metadata();
    if (width > 512 || height > 512) throw new Error(`${short}: texture resolution exceeds the spec`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedHashes && JSON.stringify(hashes) !== JSON.stringify(sharedHashes)) throw new Error('Bundle textures differ');
  sharedHashes = hashes;
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes), ${points} points, ${json.textures.length} textures; ` +
    `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}; floor ${min[1].toFixed(4)}; centred; original colours retained`);
}
console.log('PASS: all three hard budgets, exact sizes, original colours, and shared texture images.');
