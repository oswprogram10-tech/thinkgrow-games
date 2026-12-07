import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { PALETTE } from '../../style.mjs';
import sharp from 'sharp';
import { RUN, originalColours } from './_bundle-prp144-materials.mjs';

const tools = fileURLToPath(new URL('../..', import.meta.url));
const refined = fileURLToPath(new URL('../../..', import.meta.url));
const rows = readFileSync(`${RUN}oc/runs/prp144/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const run = (program, args, cwd) => {
  const result = spawnSync(program, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
};

if (process.argv.includes('--build')) {
  for (const row of rows) run(process.execPath, ['build.mjs', '--asset', row.id], tools);
}
if (process.argv.includes('--render')) {
  const args = [`${RUN}oc/runs/prp144/cmp.png`];
  const focus = process.argv.find(a => a.startsWith('--focus='))?.slice(8);
  const distance = focus ? 6.4 : 8.5;
  for (const row of rows.filter(row => !focus || row.short.includes(focus))) args.push(`${row.name} 원본@${distance}@1.27=orig-bld/${row.short}.glb`, `${row.name} 개선@${distance}@1.27=${refined}/${basename(row.path)}`);
  run(process.execPath, ['ev.cjs', ...args], `${RUN}refine`);
}

if (!process.argv.includes('--render') || process.argv.includes('--audit')) {
  let sharedTextureHashes;
  for (const row of rows) {
    const bytes = readFileSync(`${refined}/${basename(row.path)}`), json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    let points = 0;
    const accessors = [];
    for (const mesh of json.meshes) for (const p of mesh.primitives) { const a = json.accessors[p.attributes.POSITION]; points += a.count; accessors.push(a); }
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const expected = [row.w, row.h, row.d], sizes = max.map((v, k) => v - min[k]);
    const textures = json.textures?.length || 0;
    if (points > 10000 || bytes.length > 450000 || textures > 6 || (json.images?.length || 0) > 6) throw Error(`Budget failed: ${row.short}`);
    for (let k = 0; k < 3; k++) if (Math.abs(sizes[k] - expected[k]) > 0.000002) throw Error(`Exact size failed: ${row.short} axis ${k}: ${sizes[k]}`);
    if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error(`Floor/centre failed: ${row.short}`);
    const original = originalColours(row.short);
    const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    for (const [key, name] of [['body', 'Original body paint'], ['cream', 'Original cream roof and trim'], ['glass', 'Original opaque blue windows'],
      ['red', 'Original red beacon'], ['blue', 'Original blue beacon'], ['steel', 'Original ladder and frame steel'],
      ['tyre', 'Original tyre rubber'], ['handle', 'Original ivory cab handles'], ['headlight', 'Original warm headlamp'],
      ['taillight', 'Original red rear lamps'], ['beaconCore', 'Original ivory beacon centre'], ['chassis', 'Original chassis']]) {
      const m = json.materials.find(m => m.name === name);
      if (!m || !original[key]) throw Error(`Colour audit missing ${key}`);
      const texture = m.pbrMetallicRoughness.baseColorTexture?.index;
      const effective = m.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map((v, k) => texture < 3 ? v * linear(PALETTE.white[k] / 255) : v);
      if (effective.some((v, k) => Math.abs(v - original[key][k]) > 0.000001)) throw Error(`Original colour mismatch: ${row.short} ${key}`);
    }
    for (const m of json.materials) if (m.pbrMetallicRoughness.baseColorFactor.some(v => !Number.isFinite(v) || v < 0 || v > 1)) throw Error(`Invalid material factor: ${row.short} ${m.name}`);
    const binaryStart = 28 + bytes.readUInt32LE(12);
    const textureHashes = json.images.map(image => {
      const view = json.bufferViews[image.bufferView];
      const imageBytes = bytes.subarray(binaryStart + (view.byteOffset || 0), binaryStart + (view.byteOffset || 0) + view.byteLength);
      return createHash('sha256').update(imageBytes).digest('hex');
    });
    if (!sharedTextureHashes) for (const image of json.images) {
      const view = json.bufferViews[image.bufferView];
      const metadata = await sharp(bytes.subarray(binaryStart + (view.byteOffset || 0), binaryStart + (view.byteOffset || 0) + view.byteLength)).metadata();
      if (!metadata.width || !metadata.height || metadata.width > 512 || metadata.height > 512) throw Error(`Texture dimensions exceed 512px: ${row.short}`);
    }
    if (sharedTextureHashes && textureHashes.some((hash, i) => hash !== sharedTextureHashes[i])) throw Error(`Textures not shared across bundle: ${row.short}`);
    sharedTextureHashes = textureHashes;
    console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes); ${points} points; ${textures} shared textures; ${sizes[0].toFixed(4)} x ${sizes[2].toFixed(4)} x ${sizes[1].toFixed(4)}; floor ${min[1].toFixed(4)}; centred; original colours verified`);
  }
}
