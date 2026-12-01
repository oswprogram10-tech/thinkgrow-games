import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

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
  // One view per model makes each original/refined pair adjacent in the two-column viewer.
  // Render the full front sheet and full back sheet sequentially, then join them into cmp.png.
  const sheets = [];
  for (const views of [[['앞', 0.55]], [['뒤', Math.PI + 0.7]]]) {
    execFileSync(process.execPath, args, { cwd: ROOT + '/refine', stdio: 'inherit',
      env: { ...process.env, VIEWS: JSON.stringify(views) } });
    sheets.push(readFileSync(join(RUN, 'cmp.png')));
  }
  const a = await sharp(sheets[0]).metadata(), b = await sharp(sheets[1]).metadata();
  await sharp(sheets[0]).extend({ top: 0, left: 0, right: 0, bottom: b.height, background: '#e6e5d9' })
    .composite([{ input: sheets[1], top: a.height, left: 0 }]).png().toFile(join(RUN, 'cmp.png'));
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
