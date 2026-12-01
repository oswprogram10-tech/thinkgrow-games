import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp005';
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

if (process.argv[2] === 'render') {
  const args = rows.flatMap((row) => [
    `${row.name} 원본@9.5@1.13=orig-bld/${row.short}.glb`,
    `${row.name} 개선@9.5@1.13=${refined}/${basename(row.path)}`,
  ]);
  // The front-only mode puts the six original/refined pairs directly beside each other.
  const views = process.argv[3] === 'front' ? [['앞', .55]] : [['앞', .55], ['뒤', Math.PI + .7]];
  const result = spawnSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], {
    cwd: viewer, stdio: 'inherit',
    env: { ...process.env, VIEWS: JSON.stringify(views) },
  });
  process.exit(result.status ?? 1);
} else {
  let bad = false;
  const textureSets = [];
  for (const row of rows) {
    const b = readFileSync(`${refined}/${basename(row.path)}`), length = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + length));
    const ps = j.meshes.flatMap((m) => m.primitives), count = ps.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0);
    const aa = ps.map((p) => j.accessors[p.attributes.POSITION]);
    const min = [0, 1, 2].map((k) => Math.min(...aa.map((a) => a.min[k])));
    const max = [0, 1, 2].map((k) => Math.max(...aa.map((a) => a.max[k])));
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [row.w, row.d, row.h];
    const centered = Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001;
    const exact = got.every((n, k) => Math.abs(n - target[k]) < .00001) && Math.abs(min[1]) < .00001;
    const textures = j.textures?.length || 0;
    const ok = count <= 10000 && b.length <= 450 * 1024 && exact && centered && textures <= 6;
    bad ||= !ok;
    textureSets.push(j.images.map((im) => {
      const v = j.bufferViews[im.bufferView], start = 28 + length + (v.byteOffset || 0);
      return b.subarray(start, start + v.byteLength).toString('base64');
    }));
    console.log(`${row.short} | ${(b.length / 1024).toFixed(1)} KB | ${count} points | ${textures} textures | ` +
      `${got.map((n) => n.toFixed(3)).join(' x ')} (catalog ${target.join(' x ')}), floor at ${min[1].toFixed(3)} | ` +
      `center ${((min[0] + max[0]) / 2).toFixed(6)},${((min[2] + max[2]) / 2).toFixed(6)} | ${ok ? 'PASS' : 'FAIL'}`);
  }
  const reused = textureSets.every((ts) => JSON.stringify(ts) === JSON.stringify(textureSets[0]));
  console.log(`All six texture images reused byte for byte across the bundle: ${reused}`);
  process.exit(bad || !reused ? 1 : 0);
}
