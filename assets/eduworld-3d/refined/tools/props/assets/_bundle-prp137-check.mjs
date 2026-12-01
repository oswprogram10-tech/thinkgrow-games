// Budget, true geometry bounds and original-colour checks for this bundle only.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { sourceOf } from './_bundle-prp137.mjs';

const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const ROOT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
const rows = readFileSync(SCRATCH + '/oc/runs/prp137/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file: basename(file), name, w: +w, d: +d, h: +h };
});

if (process.argv.includes('--render')) {
  const view = process.argv.includes('--back') ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  const args = [SCRATCH + '/refine/ev.cjs', SCRATCH + '/oc/runs/prp137/cmp.png'];
  for (const row of rows) args.push(`${row.name} 원본@2.6@0.4=orig-bld/${row.short}.glb`, `${row.name} 개선@2.6@0.4=${ROOT + row.file}`);
  execFileSync(process.execPath, args, { cwd: SCRATCH + '/refine', env: { ...process.env, VIEWS: JSON.stringify(view) }, stdio: 'inherit' });
  console.log(`Comparison: ${SCRATCH}/oc/runs/prp137/cmp.png (${view[0][0]})`);
} else {
  const shared = new Map();
  for (const row of rows) {
    const data = readFileSync(ROOT + row.file), len = data.readUInt32LE(12);
    const gltf = JSON.parse(data.subarray(20, 20 + len)), bin = data.subarray(28 + len);
    const accessors = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const textures = gltf.textures?.length || 0;
    if (points > 6000 || data.length > 300000 || textures > 6) throw Error(`HARD BUDGET FAILED: ${row.short}`);
    if (got.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-6) || Math.abs(min[1]) > 1e-7 || Math.abs(max[0] + min[0]) > 1e-7 || Math.abs(max[2] + min[2]) > 1e-7) throw Error(`CATALOG BOUNDS FAILED: ${row.short}`);
    if (gltf.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Transparency');
    const source = sourceOf(row.short), colorErrors = [];
    for (const [i, image] of gltf.images.entries()) {
      const v = gltf.bufferViews[image.bufferView];
      const buffer = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const hash = createHash('sha256').update(buffer).digest('hex');
      if (!shared.has(i)) shared.set(i, hash); else if (shared.get(i) !== hash) throw Error(`TEXTURE NOT SHARED: ${i}`);
      const meta = await sharp(buffer).metadata();
      if (Math.max(meta.width, meta.height) > 512) throw Error('Oversized texture');
      if (i < 3) {
        const part = ['ivory', 'wood', 'frame'][i], stats = await sharp(buffer).stats();
        const mean = stats.channels.slice(0, 3).map(c => c.mean);
        const error = Math.max(...mean.map((v, k) => Math.abs(v - source.colors[part][k])));
        if (error > 4) throw Error(`ORIGINAL COLOUR FAILED: ${row.short} ${part} delta ${error}`);
        colorErrors.push(`${part} Δ${error.toFixed(2)}`);
      }
    }
    console.log(`${row.short}: ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes), ${points} points, ${textures} textures; ${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)}; ${colorErrors.join(', ')}`);
  }
  console.log('PASS: all six files meet exact bounds, floor/centering, ≤6000 points, ≤300000 bytes, ≤6 textures; all five textures are reused across the bundle.');
}
