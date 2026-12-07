import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { rows, readGlb, REFINED, RUN, ORIGINALS, loadSource } from './_bundle-prp208-source.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refine = ORIGINALS.replace(/\/orig-bld$/, '');
function run(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed: node ${args.join(' ')}`);
}
if (process.argv.includes('--build')) {
  for (const row of rows()) run(['build.mjs', '--asset', row.id], tools);
}
if (process.argv.includes('--render')) {
  const detail = process.argv.includes('--detail');
  const feet = process.argv.includes('--feet');
  const camera = feet ? '1.7@0.21' : detail ? '1.9@1.2' : '3.5@0.82';
  const args = (detail || feet ? rows().filter((_, i) => i === 0 || i === 4) : rows()).flatMap((row) => [
    `${row.name} 원본@${camera}=orig-bld/${row.short}.glb`,
    `${row.name} 개선@${camera}=${REFINED}${basename(row.path)}`,
  ]);
  const views = process.argv.includes('--back') ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  run(['ev.cjs', `${RUN}/cmp.png`, ...args], refine, { ...process.env, VIEWS: JSON.stringify(views) });
}
if (process.argv.includes('--audit')) {
  const textureHashes = new Set();
  for (const row of rows()) {
    const glb = readGlb(`${REFINED}${basename(row.path)}`), j = glb.json;
    const accessors = new Set(j.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
    const points = [...accessors].reduce((n, i) => n + j.accessors[i].count, 0);
    const positions = [...accessors].flatMap((i) => glb.accessor(i));
    const min = [0, 1, 2].map((k) => Math.min(...positions.map((p) => p[k])));
    const max = [0, 1, 2].map((k) => Math.max(...positions.map((p) => p[k])));
    const size = max.map((v, k) => v - min[k]);
    const target = [row.w, row.h, row.d];
    const dimensionError = Math.max(...size.map((v, k) => Math.abs(v - target[k])));
    if (dimensionError > 1e-6 || Math.abs(min[1]) > 1e-7 || Math.abs(max[0] + min[0]) > 1e-6 || Math.abs(max[2] + min[2]) > 1e-6)
      throw new Error(`${row.short}: catalog bounds or centering failed`);
    if (points > 6000 || glb.buffer.length > 300000 || (j.textures || []).length > 6)
      throw new Error(`${row.short}: hard budget failed`);
    const original = loadSource(row);
    const originalColors = new Set(original.components.map((c) => c.color.slice(0, 3).map((v) => v.toFixed(6)).join(',')));
    const usedColors = new Set(j.materials.map((m) => {
      const p = m.pbrMetallicRoughness, factor = p.baseColorTexture?.index === 0 ? (246 / 255) ** 2.2 : 1;
      return p.baseColorFactor.slice(0, 3).map((v) => (v * factor).toFixed(6)).join(',');
    }));
    if ([...originalColors].some((c) => !usedColors.has(c))) throw new Error(`${row.short}: missing source color`);
    const jsonLength = glb.buffer.readUInt32LE(12), bin = glb.buffer.subarray(jsonLength + 28);
    const textureSizes = [];
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
      const { width, height } = await sharp(data).metadata();
      if (width > 512 || height > 512) throw new Error('Texture exceeds 512 px');
      textureSizes.push(`${width}x${height}`);
    }
    console.log(JSON.stringify({ short: row.short, bytes: glb.buffer.length, KB: +(glb.buffer.length / 1024).toFixed(1), points,
      textures: j.textures.length, textureSizes, size: `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}`,
      floor: +min[1].toFixed(7), centerXZ: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2].map((n) => +n.toFixed(7)),
      originalColorsPreserved: originalColors.size, dimensionError }));
  }
  if (textureHashes.size !== 2) throw new Error(`Expected 2 shared textures; got ${textureHashes.size}`);
  console.log('PASS: all hard limits, exact catalog bounds, floor, centering, source colors, and two bundle-shared textures.');
}
