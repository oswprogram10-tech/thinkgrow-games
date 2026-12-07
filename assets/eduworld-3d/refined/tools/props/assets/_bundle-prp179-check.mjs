// Bundle-local reproducible render and hard-budget validation.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { RUN, ORIGINALS, readGlb, loadSource, sourceParts } from './_bundle-prp179-source.mjs';

const refined = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
if (process.argv[2] === '--build') {
  for (const row of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: resolve(refined, 'tools'), stdio: 'inherit' });
    if (result.status !== 0) throw Error(`Build failed: ${row.short}`);
  }
} else if (process.argv[2] === '--geometry') {
  const { default: make } = await import('./_bundle-prp179.mjs');
  const { allParts, reset } = await import('../../kit.mjs');
  const row = rows.find(r => r.short === (process.argv[3] || 'v96-patient-transfer-vehicle-003-v1'));
  reset(); const made = await make(row);
  console.log(JSON.stringify(allParts().map((p, i) => ({ i, source: p.sourceIndex, material: made.materials[p.material].name, points: p.positions.length / 3, min: p.box.min, max: p.box.max })).sort((a, b) => b.points - a.points)));
} else if (process.argv[2] === '--render') {
  const focus = process.argv.includes('--focus');
  const selected = focus ? rows.filter(r => r.short.endsWith('003-v1')) : rows;
  const distance = focus ? 4.5 : 6.5;
  const entries = selected.flatMap(r => [
    `${r.name} 원본@${distance}@0.85=orig-bld/${r.short}.glb`,
    `${r.name} 개선@${distance}@0.85=${refined}/${basename(r.path)}`,
  ]);
  const result = spawnSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...entries], { cwd: resolve(ORIGINALS, '..'), stdio: 'inherit', env: process.env });
  if (result.status !== 0) throw Error('Comparison render failed');
  console.log(`Rendered ${RUN}/cmp.png`);
} else {
  let failed = false;
  const sharedTextures = new Map();
  for (const r of rows) {
    const path = `${refined}/${basename(r.path)}`;
    if (!existsSync(path)) { console.log(`${r.short}: not built`); failed = true; continue; }
    const glb = readGlb(path), j = glb.json;
    const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
    const points = positions.reduce((s, p) => s + p.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = size.every((v, i) => Math.abs(v - [r.w, r.d, r.h][i]) < 0.000001);
    const onFloor = Math.abs(min[1]) < 0.000001, centred = Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001;
    const textureCount = (j.textures || []).length;
    const textureSizes = [];
    const hashes = [];
    for (const image of j.images || []) {
      const v = j.bufferViews[image.bufferView], data = glb.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const meta = await sharp(data).metadata();
      textureSizes.push([meta.width, meta.height]);
      const hash = createHash('sha256').update(data).digest('hex').slice(0, 12);
      sharedTextures.set(hash, (sharedTextures.get(hash) || 0) + 1); hashes.push(hash);
    }
    const original = sourceParts(loadSource(r.short));
    const bodyColor = j.materials.find(m => m.name === 'Original body paint')?.pbrMetallicRoughness.baseColorFactor;
    const bodyColourMatches = original[5].palette[0].every((v, i) => Math.abs(v - bodyColor[i]) < 0.000001);
    const coloursPreserved = original.every(p => j.materials.some(m => p.palette[0].every((v, i) => Math.abs(v - m.pbrMetallicRoughness.baseColorFactor[i]) < 0.000001)));
    const opaqueMaterials = j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${r.short}.json`, 'utf8'));
    const manifestMatches = manifest[r.id]?.file === basename(r.path) && manifest[r.id]?.path === r.path;
    const valid = points <= 6000 && glb.bytes <= 300000 && textureCount <= 6 && textureSizes.every(s => s.every(v => v <= 512)) && exact && onFloor && centred && bodyColourMatches && coloursPreserved && opaqueMaterials && manifestMatches;
    failed ||= !valid;
    console.log(JSON.stringify({ short: r.short, bytes: glb.bytes, KB: +(glb.bytes / 1024).toFixed(2), points, textures: textureCount, textureSizes, textureHashes: hashes, size: size.map(v => +v.toFixed(7)), catalog: [r.w, r.d, r.h], floor: min[1], centred, bodyColourMatches, coloursPreserved, opaqueMaterials, manifestMatches, valid }));
  }
  console.log(JSON.stringify({ uniqueBundleTextures: sharedTextures.size, textureReuseCounts: [...sharedTextures.values()], allPassed: !failed }));
  if (failed) process.exitCode = 1;
}
