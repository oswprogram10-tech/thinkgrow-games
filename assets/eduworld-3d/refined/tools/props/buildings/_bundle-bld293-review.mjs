import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { sourceParts } from './_bundle-bld293-source.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld293/';
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

if (process.argv.includes('--brightness')) {
  const { data, info } = await sharp(run + 'cmp.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const sample = (x, y) => {
    const sum = [0, 0, 0];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const at = ((y + dy) * info.width + x + dx) * info.channels;
      for (let k = 0; k < 3; k++) sum[k] += data[at + k] / 49;
    }
    return sum.map(v => +v.toFixed(1));
  };
  rows.forEach((row, i) => console.log(JSON.stringify({ short: row.short,
    originalRearWallRGB: sample(620, i * 760 + 230), refinedRearWallRGB: sample(620, i * 760 + 610) })));
} else if (process.argv.includes('--render')) {
  const args = [viewer + 'ev.cjs', run + 'cmp.png'];
  for (const row of rows) args.push(`${row.name} 원본@16.7@2.52=orig-bld/${row.short}.glb`,
    `${row.name} 개선@16.7@2.52=${refined}${basename(row.path)}`);
  const result = spawnSync(process.execPath, args, { cwd: viewer, stdio: 'inherit', timeout: 180000 });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
  console.log('Final comparison: ' + run + 'cmp.png');
} else {
  let sharedImages;
  for (const row of rows) {
    const bytes = readFileSync(refined + basename(row.path)), n = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + n).toString('utf8'));
    const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = max.map((v, k) => v - min[k]);
    assert(points <= 10000, row.short + ': point budget');
    assert(bytes.length <= 450 * 1024, row.short + ': byte budget');
    assert(gltf.images.length <= 6, row.short + ': texture budget');
    for (const [actual, expected] of [[size[0], row.w], [size[2], row.d], [size[1], row.h]])
      assert(Math.abs(actual - expected) < .00001, row.short + ': exact catalog size');
    assert(Math.abs(min[1]) < .00001 && Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001, row.short + ': centered and grounded');
    const source = sourceParts(row.short);
    const slate = gltf.materials.find(m => m.name === 'Original dark slate roof and antenna');
    assert(slate && source.some(p => p.box.max[1] > 6.29), 'Original antenna retained');
    const glass = gltf.materials.find(m => m.name === 'Original clean jade glass');
    assert(glass && !glass.alphaMode && !glass.pbrMetallicRoughness.baseColorTexture, 'Original opaque clean glass retained');
    const vertexSet = new Set();
    const binary = bytes.subarray(28 + n);
    for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
      const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) vertexSet.add([0, 1, 2].map(k =>
        binary.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * 12 + k * 4).toFixed(5)).join(','));
    }
    for (const part of source) if (part.box.max[1] >= 3.4 || part.positions.length / 3 === 192)
      for (let i = 0; i < part.positions.length; i += 3)
        assert(vertexSet.has(part.positions.slice(i, i + 3).map(v => v.toFixed(5)).join(',')), 'Original roof, antenna and emblem geometry retained');
    const leaf = source.find(p => Math.abs(p.color[0] - .138) < .004 && Math.abs(p.box.min[1] - .18) < .004 &&
      p.box.max[1] < 2 && p.box.min[2] > row.entrance.z - .15 &&
      Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < .00001);
    assert(leaf && row.entrance.nx === 0 && row.entrance.nz === 1, 'Catalog-facing entrance found');
    const shift = row.entrance.z - leaf.box.max[2];
    for (let i = 0; i < leaf.positions.length; i += 3) {
      const point = leaf.positions.slice(i, i + 3); point[2] += shift;
      assert(vertexSet.has(point.map(v => v.toFixed(5)).join(',')), 'Exterior door leaf exactly on catalog entrance');
    }
    const images = [];
    for (let i = 0; i < gltf.images.length; i++) {
      const view = gltf.bufferViews[gltf.images[i].bufferView];
      const image = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const metadata = await sharp(image).metadata();
      assert(metadata.width <= (i === 0 ? 512 : 256) && metadata.height <= 256, 'Texture resolution budget');
      images.push(createHash('sha256').update(image).digest('hex'));
    }
    if (sharedImages) assert.deepEqual(images, sharedImages, 'All three textures reused across bundle');
    sharedImages = images;
    const manifest = JSON.parse(readFileSync(refined + 'manifest/building-' + row.short + '.json', 'utf8'));
    assert.equal(manifest[row.id].file, basename(row.path));
    console.log(JSON.stringify({ short: row.short, KB: +(bytes.length / 1024).toFixed(2), points,
      textures: gltf.images.length, size: `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}`,
      catalog: `${row.w} x ${row.d} x ${row.h}`, floor: min[1], entrance: row.entrance }));
  }
}
