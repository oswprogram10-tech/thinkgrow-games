import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import sharp from 'sharp';
import { reset, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import make from './_bundle-prp216.mjs';
import { rows, ROOT, RUN, REFINED, readGlb, loadSource, bounds } from './_bundle-prp216-source.mjs';

const mode = process.argv[2] || 'audit';
if (mode === 'render') {
  const back = process.argv.includes('--back'), both = process.argv.includes('--both');
  const args = [];
  for (const row of rows()) {
    args.push(`${row.name} 원본@3.5@0.82=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@3.5@0.82=${REFINED}/${row.path.split('/').pop()}`);
  }
  const env = { ...process.env };
  if (!both) env.VIEWS = JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + 0.7 : 0.55]]);
  else delete env.VIEWS;
  const result = spawnSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], { cwd: `${ROOT}/refine`, env, stdio: 'inherit' });
  process.exit(result.status || 0);
} else if (mode === 'build') {
  const tools = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
  for (const row of rows()) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else {
  let images;
  for (const row of rows()) {
    const { buffer, json, accessor } = readGlb(`${REFINED}/${row.path.split('/').pop()}`);
    const positions = json.meshes.flatMap(m => m.primitives.flatMap(p => accessor(p.attributes.POSITION)));
    const b = bounds(positions), points = json.meshes.reduce((sum, m) => sum + m.primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0), 0);
    const count = json.textures?.length || 0;
    const bin = 28 + buffer.readUInt32LE(12);
    const hashes = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      return createHash('sha256').update(buffer.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength)).digest('hex');
    });
    const expected = [row.w, row.h, row.d];
    if (buffer.length > 300000 || points > 6000 || count > 6) throw Error(`${row.short}: hard budget exceeded`);
    if (b.size.some((v, k) => Math.abs(v - expected[k]) > 1e-6) || Math.abs(b.min[1]) > 1e-7 || Math.abs(b.centre[0]) > 1e-7 || Math.abs(b.centre[2]) > 1e-7) throw Error(`${row.short}: envelope or origin failed`);
    if (images && images.some((hash, i) => hashes[i] !== hash)) throw Error('Bundle textures are not shared');
    images = hashes;
    // Every original colour must still be represented by an original-surface
    // material; neutral textile factors compensate only for the shared map.
    const source = loadSource(row), sourceColours = [...new Map(source.shells.map(p => [p.color.join(','), p.color])).values()];
    reset();
    const generated = await make(row);
    const neutral = PALETTE.white.map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    let maxColourError = 0, maxPartError = 0;
    for (const shell of source.shells) {
      const made = allParts().filter(p => p.sourcePart === shell.id), envelope = bounds(made.flatMap(p => p.positions));
      for (let k = 0; k < 3; k++) maxPartError = Math.max(maxPartError, Math.abs(envelope.min[k] - shell.min[k]), Math.abs(envelope.max[k] - shell.max[k]));
      for (const part of made) {
        const m = generated.materials[part.material];
        const colour = m.color.slice(0, 3).map((v, k) => v * (m.texture !== undefined && m.texture < 3 ? neutral[k] : 1));
        for (let k = 0; k < 3; k++) maxColourError = Math.max(maxColourError, Math.abs(colour[k] - shell.color[k]));
      }
    }
    const textureSizes = [];
    for (const image of generated.textures) {
      const metadata = await sharp(image.data).metadata();
      if (metadata.width > 512 || metadata.height > 512) throw Error('Texture exceeds 512 pixels');
      textureSizes.push(`${metadata.width}x${metadata.height}`);
    }
    if (maxColourError > 1e-8 || maxPartError > 1e-6) throw Error(`${row.short}: original colour or part measurement changed`);
    // Test the actual written factors as well as the source-preserving builder.
    if (json.materials.length !== generated.materials.length || json.materials.some((m, i) => m.pbrMetallicRoughness.baseColorFactor.some((v, k) => Math.abs(v - generated.materials[i].color[k]) > 1e-9))) throw Error('Written materials differ from checked builder');
    console.log(JSON.stringify({ short: row.short, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), points, textures: count,
      size: `${b.size[0].toFixed(4)} x ${b.size[2].toFixed(4)} x ${b.size[1].toFixed(4)}`, floor: b.min[1], centered: [b.centre[0], b.centre[2]], sourceParts: source.shells.length, originalColourCount: sourceColours.length,
      maxOriginalColourError: maxColourError, maxOriginalPartError: maxPartError, textureSizes, sharedTextureHashes: hashes.map(h => h.slice(0, 12)) }));
  }
}
