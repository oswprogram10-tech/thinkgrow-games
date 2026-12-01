// Audit or render just this bundle. No shared tooling or other bundle output is changed.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/prp030'), refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

if (process.argv.includes('--render') || process.argv.includes('--back')) {
  const back = process.argv.includes('--back'), args = ['ev.cjs', join(run, back ? 'cmp-back.png' : 'cmp.png')];
  for (const row of rows) args.push(`${row.name} 원본@9.5@1.54=orig-bld/${row.short}.glb`, `${row.name} 개선@9.5@1.54=${join(refined, basename(row.path))}`);
  const rendered = spawnSync(process.execPath, args, { cwd: join(scratch, 'refine'), env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + 0.7 : 0.55]]) }, stdio: 'inherit' });
  if (rendered.status !== 0) throw new Error('Marine comparison render failed');
  console.log(join(run, back ? 'cmp-back.png' : 'cmp.png'));
} else {
  const hashes = [];
  for (const row of rows) {
    const data = readFileSync(join(refined, basename(row.path))), jsonLength = data.readUInt32LE(12);
    const j = JSON.parse(data.subarray(20, 20 + jsonLength)), start = 28 + jsonLength;
    const refs = new Set(j.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)));
    const points = [...refs].reduce((sum, i) => sum + j.accessors[i].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const i of refs) {
      const a = j.accessors[i], bv = j.bufferViews[a.bufferView];
      for (let n = 0; n < a.count; n++) for (let k = 0; k < 3; k++) {
        const x = data.readFloatLE(start + (bv.byteOffset || 0) + (a.byteOffset || 0) + n * (bv.byteStride || 12) + k * 4);
        if (!Number.isFinite(x)) throw new Error(`${row.short}: invalid coordinate`);
        min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
      }
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], want = [row.w, row.d, row.h];
    const error = Math.max(...got.map((v, k) => Math.abs(v - want[k])), Math.abs(min[1]), Math.abs((min[0] + max[0]) / 2), Math.abs((min[2] + max[2]) / 2));
    if (points > 10000 || data.length > 450 * 1024 || j.images.length > 6 || error > 0.00001) throw new Error(`${row.short}: budget or exact-size failure (${points}, ${data.length}, ${error})`);
    const texHashes = j.images.map(image => { const v = j.bufferViews[image.bufferView]; return createHash('sha256').update(data.subarray(start + v.byteOffset, start + v.byteOffset + v.byteLength)).digest('hex'); });
    hashes.push(texHashes.join(','));
    console.log(`${row.short}\t${(data.length / 1024).toFixed(1)} KB\t${points} points\t${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${want.join(' x ')}), floor at ${min[1].toFixed(4)}\t${j.images.length} textures`);
  }
  if (new Set(hashes).size !== 1) throw new Error('Bundle textures should be identical across every GLB');
  console.log('PASS: exact dimensions, centered x/z, floor y=0, budgets, finite vertices, and six byte-identical shared textures.');
}
