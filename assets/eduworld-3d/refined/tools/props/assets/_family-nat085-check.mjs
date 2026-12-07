// Restricted to this family's inputs/outputs; builds and renders are sequential.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat085`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const sample = [rows[1], rows[3], rows[8], rows[10], rows[12], rows[14]];
const mode = process.argv[2] || 'audit';
const selected = process.argv.includes('--sample') ? sample : rows;
function command(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`Command failed: ${args.join(' ')} (${result.status})`);
}
if (mode === 'build') {
  for (const row of selected) command(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render' || mode === 'gallery') {
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const row of mode === 'gallery' ? rows : sample) {
    if (mode === 'render') args.push(`${row.name} 원본@16.5@3.17=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@16.5@3.17=${refined}/${basename(row.path)}`);
  }
  command(args, `${scratch}/refine`, { ...process.env, VIEWS: JSON.stringify([process.argv.includes('--back') ? ['뒤', Math.PI + 0.7] : ['앞', 0.55]]) });
  console.log(`Final comparison: ${run}/cmp.png`);
} else if (mode === 'audit') {
  const stats = [], familyTextures = new Set();
  for (const row of selected) {
    const glb = readFileSync(resolve(refined, basename(row.path)));
    assert.equal(glb.readUInt32LE(0), 0x46546c67);
    assert.equal(glb.readUInt32LE(8), glb.length);
    const jsonSize = glb.readUInt32LE(12);
    const gltf = JSON.parse(glb.subarray(20, 20 + jsonSize).toString().trim());
    const binary = glb.subarray(28 + jsonSize);
    const positions = new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positions].reduce((n, i) => n + gltf.accessors[i].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const i of positions) {
      const a = gltf.accessors[i], view = gltf.bufferViews[a.bufferView];
      assert.equal(a.componentType, 5126);
      for (let v = 0; v < a.count; v++) for (let k = 0; k < 3; k++) {
        const n = binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + v * (view.byteStride || 12) + k * 4);
        assert(Number.isFinite(n));
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    const target = [row.w, row.h, row.d], dimensions = max.map((v, k) => v - min[k]);
    for (let k = 0; k < 3; k++) assert(Math.abs(dimensions[k] - target[k]) < 0.00001, `${row.short}: wrong dimension ${k}`);
    assert(Math.abs(min[1]) < 0.000001, 'Not on the floor');
    assert(Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001, 'Not centered');
    assert(points <= 6000, `${row.short}: ${points} points`);
    assert(glb.length <= 300000, `${row.short}: ${glb.length} bytes`);
    assert(gltf.textures.length <= 4);
    const textureInfo = [];
    for (const image of gltf.images) {
      const view = gltf.bufferViews[image.bufferView];
      const bytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(bytes).metadata();
      assert(metadata.width >= 128 && metadata.width <= 256 && metadata.height >= 128 && metadata.height <= 256);
      assert(!metadata.hasAlpha);
      familyTextures.add(createHash('sha256').update(bytes).digest('hex'));
      textureInfo.push(`${metadata.width}x${metadata.height}`);
    }
    for (const m of gltf.materials) {
      assert.equal(m.alphaMode || 'OPAQUE', 'OPAQUE');
      assert(m.pbrMetallicRoughness.baseColorFactor.every(v => v >= 0 && v <= 1));
      assert.equal(m.pbrMetallicRoughness.roughnessFactor, 1);
    }
    assert.equal(readFileSync(resolve(tools, 'props/assets', `${row.short}.mjs`), 'utf8'), "export { default } from './_family-nat085.mjs';\n");
    const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', `asset-${row.short}.json`), 'utf8'));
    assert.equal(manifest[row.id].file, basename(row.path));
    const stat = { short: row.short, points, KB: +(glb.length / 1024).toFixed(2), textures: textureInfo.join(', '), size: `${dimensions[0].toFixed(4)} x ${dimensions[2].toFixed(4)} x ${dimensions[1].toFixed(4)}` };
    stats.push(stat);
    console.log(`${row.short}: ${stat.KB} KB; ${points} points; ${stat.size}; floor 0; centered`);
  }
  assert.equal(familyTextures.size, 3, 'Texture reuse differs across the family');
  console.log(JSON.stringify({ count: stats.length, KB: [Math.min(...stats.map(s => s.KB)), Math.max(...stats.map(s => s.KB))], points: [Math.min(...stats.map(s => s.points)), Math.max(...stats.map(s => s.points))], sharedTextures: familyTextures.size, textureSizes: stats[0].textures }, null, 2));
} else {
  throw Error(`Unknown mode ${mode}`);
}
