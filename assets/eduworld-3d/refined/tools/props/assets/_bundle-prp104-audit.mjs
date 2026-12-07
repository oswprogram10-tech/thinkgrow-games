import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { SCRATCH, source, components, readGlb, bounds } from './_bundle-prp104-source.mjs';

const rows = readFileSync(`${SCRATCH}/oc/runs/prp104/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
if (process.argv.includes('--source')) {
  for (const row of rows) {
    const model = source(row.short);
    console.log(JSON.stringify({ short: row.short, colors: model.colors, parts: components(model).map((p, index) => ({ index, count: p.vertices.length, min: p.min, max: p.max, colors: p.colors })) }));
  }
} else {
  let failed = false;
  let sharedTextureHashes;
  for (const row of rows) {
    const original = source(row.short);
    const model = readGlb(`/home/user/thinkgrow-games/assets/eduworld-3d/refined/${basename(row.path)}`);
    const b = bounds(model.primitives.flatMap(p => p.positions));
    const size = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
    const points = model.primitives.reduce((n, p) => n + p.positions.length, 0);
    const textures = model.json.textures?.length || 0;
    const imageChecks = [];
    for (const image of model.json.images || []) {
      const view = model.json.bufferViews[image.bufferView];
      const bytes = model.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const info = await sharp(bytes).metadata();
      imageChecks.push({ width: info.width, height: info.height, hash: createHash('sha256').update(bytes).digest('hex') });
    }
    const textureHashes = imageChecks.map(image => image.hash);
    if (!sharedTextureHashes) sharedTextureHashes = textureHashes;
    const sharedTextures = textureHashes.every((hash, index) => hash === sharedTextureHashes[index]);
    const geometryValid = model.primitives.every(p => p.positions.flat().every(Number.isFinite) && p.normals.flat().every(Number.isFinite) && p.indices.every(i => Number.isInteger(i) && i >= 0 && i < p.positions.length));
    const colors = model.json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness.baseColorFactor }));
    const matches = original.colors.map(c => ({ color: c.color, retained: colors.some(m => m.color.every((v, i) => Math.abs(v - c.color[i]) < 0.00001)) }));
    const exact = size.every((n, i) => Math.abs(n - [row.w, row.d, row.h][i]) < 0.00001);
    const centered = Math.abs(b.min[0] + b.max[0]) < 0.00001 && Math.abs(b.min[2] + b.max[2]) < 0.00001 && Math.abs(b.min[1]) < 0.00001;
    const ok = points <= 10000 && model.bytes <= 450000 && textures <= 6 && exact && centered && matches.every(c => c.retained) && geometryValid && sharedTextures && imageChecks.every(image => image.width <= 512 && image.height <= 512);
    failed ||= !ok;
    console.log(JSON.stringify({ short: row.short, KB: +(model.bytes / 1024).toFixed(2), bytes: model.bytes, points, textures, size, min: b.min, max: b.max, exact, centered, geometryValid, sharedTextures, textureSizes: imageChecks.map(({ width, height }) => [width, height]), originalColorMatches: matches, ok }));
  }
  if (failed) process.exitCode = 1;
}
