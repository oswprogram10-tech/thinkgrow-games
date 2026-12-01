// Family-local sequential builds, comparison renders, and independent GLB budget/bounds audit.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat045`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2] || 'verify';
if (command === 'build') {
  for (const row of rows) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
} else if (command === 'render') {
  const extra = process.argv.includes('--extra');
  const spread = process.argv.includes('--spread'), back = process.argv.includes('--back');
  const keys = extra ? ['sedum-sarmentosum', 'delosperma-nubigenum', 'alyssum-montanum', 'arabis-caucasica'] : ['sedum-acre', 'sedum-album', 'phedimus-spurius', 'delosperma-cooperi', 'aurinia-saxatilis', 'aubrieta-deltoidea'];
  const items = [];
  for (const key of keys) {
    const row = rows.find(row => row.short.includes(key) && (!spread || row.short.includes('-002-')));
    const label = row.name.split(' · ')[0], distance = Math.max(row.w, row.d) * 2.0;
    items.push(`${label} 원본@${distance}@${row.h * 0.5}=${scratch}/refine/orig-bld/${row.short}.glb`);
    items.push(`${label} 개선@${distance}@${row.h * 0.5}=${refined}/${basename(row.path)}`);
  }
  const stem = `${extra ? 'cmp-extra' : 'cmp'}${spread ? '-spread' : ''}${back ? '-back' : ''}`;
  execFileSync(process.execPath, ['ev.cjs', `${run}/${stem}.png`, ...items], { cwd: `${scratch}/refine`, env: { ...process.env, VIEWS: JSON.stringify(back ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]]) }, stdio: 'inherit' });
} else if (command === 'verify') {
  const results = [], textureHashes = new Set();
  const { createHash } = await import('node:crypto');
  for (const row of rows) {
    const file = `${refined}/${basename(row.path)}`, buffer = readFileSync(file);
    const jsonLength = buffer.readUInt32LE(12), json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
    const binStart = 28 + jsonLength, bin = buffer.subarray(binStart);
    const positionIds = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positionIds].reduce((n, index) => n + json.accessors[index].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const id of positionIds) {
      const a = json.accessors[id], view = json.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        assert(Number.isFinite(value)); min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    for (const [k, size] of [row.w, row.h, row.d].entries()) assert(Math.abs(max[k] - min[k] - size) < 1e-6, `${row.short} incorrect axis ${k}`);
    assert(Math.abs(min[1]) < 1e-7 && Math.abs(max[0] + min[0]) < 1e-7 && Math.abs(max[2] + min[2]) < 1e-7, `${row.short} floor or centering`);
    assert(points <= 3000 && buffer.length <= 150 * 1024, `${row.short} budget`);
    assert(json.textures.length <= 4 && json.materials.every(m => !m.alphaMode && m.pbrMetallicRoughness.baseColorFactor[3] === 1));
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      assert(data.readUInt32BE(16) >= 128 && data.readUInt32BE(16) <= 256 && data.readUInt32BE(20) >= 128 && data.readUInt32BE(20) <= 256);
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
    }
    assert.equal(readFileSync(resolve(tools, 'props/assets', `${row.short}.mjs`), 'utf8'), "export { default } from './_family-nat045.mjs';\n");
    results.push({ short: row.short, KB: +(buffer.length / 1024).toFixed(2), points, size: `${row.w} x ${row.d} x ${row.h}` });
  }
  assert.equal(textureHashes.size, 3, 'The family should reuse exactly three identical maps.');
  console.table(results);
  console.log(`${results.length} assets verified; ${Math.min(...results.map(r => r.KB))}–${Math.max(...results.map(r => r.KB))} KB; ${Math.min(...results.map(r => r.points))}–${Math.max(...results.map(r => r.points))} points; three shared opaque 128 px maps; exact size, centered, y=0.`);
} else throw Error(`Unknown command ${command}`);
