// Family-scoped build, binary budget audit, and visual comparisons. No unrelated outputs.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const tools = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const refined = resolve(tools, '..');
const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat049';
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const rows = readFileSync(resolve(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2], selection = process.argv.slice(3).map(Number);
const selected = selection.length ? rows.filter((_, i) => selection.includes(i)) : rows;
function exec(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): ${args.join(' ')}`);
}
if (command === 'build') {
  for (const row of selected) exec(['build.mjs', '--asset', row.id], tools);
} else if (command === 'render') {
  const sample = selection.length ? selected : [rows[0], rows[6], rows[10], rows[14], rows[16], rows[18]];
  if (sample.length > 6) throw new Error('At most six species in one comparison');
  const args = ['ev.cjs', resolve(run, 'cmp.png')];
  for (const row of sample) {
    const distance = Math.max(row.h * 2.05, row.w * 2.5), look = row.h * 0.43;
    for (const [label, path] of [['원본', resolve(viewer, 'orig-bld', row.short + '.glb')], ['개선', resolve(refined, basename(row.path))]]) {
      args.push(`${row.name} ${label}@${distance}@${look}=${path}`);
    }
  }
  exec(args, viewer, { ...process.env, VIEWS: '[["앞",0.55]]' });
} else if (command === 'audit') {
  const report = [], familyTextures = new Set();
  for (const row of selected) {
    const expected = "export { default } from './_family-nat049.mjs';\n";
    if (readFileSync(resolve(tools, 'props/assets', row.short + '.mjs'), 'utf8') !== expected) throw new Error(`Wrapper differs: ${row.short}`);
    const binary = readFileSync(resolve(refined, basename(row.path)));
    const jsonLength = binary.readUInt32LE(12), json = JSON.parse(binary.subarray(20, 20 + jsonLength).toString());
    const binOffset = 20 + jsonLength + 8;
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION];
      points += accessor.count;
      const view = json.bufferViews[accessor.bufferView], offset = binOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = binary.readFloatLE(offset + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw new Error(`Invalid coordinate: ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const images = json.images || [];
    if (images.length > 4) throw new Error(`Texture budget exceeded: ${row.short}`);
    for (const image of images) {
      const view = json.bufferViews[image.bufferView];
      const data = binary.subarray(binOffset + (view.byteOffset || 0), binOffset + (view.byteOffset || 0) + view.byteLength);
      familyTextures.add(createHash('sha256').update(data).digest('hex'));
      const sharp = (await import('sharp')).default;
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error(`Texture size or alpha invalid: ${row.short}`);
    }
    for (const material of json.materials) {
      if (material.alphaMode && material.alphaMode !== 'OPAQUE') throw new Error(`Nonopaque material: ${row.short}`);
      if (material.pbrMetallicRoughness.roughnessFactor !== 1) throw new Error(`Nonmatte material: ${row.short}`);
    }
    const dimensions = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(max[k] - min[k] - dimensions[k]) > 1e-6) throw new Error(`Size mismatch: ${row.short}`);
      if (Math.abs(k === 1 ? min[k] : max[k] + min[k]) > 1e-6) throw new Error(`Floor or center mismatch: ${row.short}`);
    }
    if (points > 4000 || binary.length > 200000) throw new Error(`Budget exceeded: ${row.short}: ${points} points, ${binary.length} bytes`);
    report.push({ short: row.short, points, KB: +(binary.length / 1024).toFixed(2), textures: images.length });
  }
  console.table(report);
  console.log(JSON.stringify({ models: report.length, points: [Math.min(...report.map(r => r.points)), Math.max(...report.map(r => r.points))], KB: [Math.min(...report.map(r => r.KB)), Math.max(...report.map(r => r.KB))], uniqueSharedTextures: familyTextures.size, exactBoundsAndFloor: true }));
} else throw new Error('Use build, render, or audit, optionally followed by zero-based row indices.');
