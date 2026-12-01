import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const RUN = ROOT + '/oc/runs/prp156';
const rows = readFileSync(RUN + '/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t'); return { id, short, path, name, w: +w, d: +d, h: +h };
});

if (process.argv[2] === 'render') {
  const args = [join(ROOT, 'refine/ev.cjs'), join(RUN, 'cmp.png')];
  for (const row of rows) args.push(`${row.name} 원본@6.5@0.75=orig-bld/${row.short}.glb`,
    `${row.name} 개선@6.5@0.75=${join(REFINED, basename(row.path))}`);
  execFileSync(process.execPath, args, { cwd: ROOT + '/refine', stdio: 'inherit', env: process.env });
  console.log(RUN + '/cmp.png');
} else {
  const textureHashes = new Map();
  for (const row of rows) {
    const b = readFileSync(join(REFINED, basename(row.path))), jl = b.readUInt32LE(12);
    const glb = JSON.parse(b.subarray(20, 20 + jl).toString()), bin = b.subarray(28 + jl);
    const accessors = glb.meshes.flatMap(m => m.primitives.map(p => glb.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((s, a) => s + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const textures = glb.textures?.length || 0;
    if (points > 6000 || b.length > 300000 || textures > 6) throw Error('Budget failed: ' + row.short);
    if (size.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 0.000001)
      || Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error('Bounds failed: ' + row.short);
    for (const image of glb.images || []) {
      const v = glb.bufferViews[image.bufferView], bytes = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      const hash = createHash('sha256').update(bytes).digest('hex');
      textureHashes.set(hash, (textureHashes.get(hash) || 0) + 1);
    }
    console.log(`${row.short}: ${(b.length / 1024).toFixed(1)} KB (${b.length} bytes), ${points} points, ${textures} textures; ${size.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)}, centered`);
  }
  console.log('Shared image reuse counts: ' + [...textureHashes.values()].sort((a, b) => b - a).join(', '));
}
