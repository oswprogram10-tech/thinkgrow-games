import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { SCRATCH, readGlb, readOriginal, rgbKey } from './_bundle-prp221-source.mjs';

const OUT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(`${SCRATCH}/oc/runs/prp221/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

if (process.argv[2] === 'render') {
  const args = [`${SCRATCH}/refine/ev.cjs`, `${SCRATCH}/oc/runs/prp221/cmp.png`];
  for (const r of rows) args.push(`${r.name} 원본@3.5@0.82=orig-bld/${r.short}.glb`, `${r.name} 개선@3.5@0.82=${OUT}/${basename(r.path)}`);
  const result = spawnSync(process.execPath, args, { cwd: `${SCRATCH}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) } });
  process.exit(result.status ?? 1);
} else if (process.argv[2] === 'back') {
  const args = [`${SCRATCH}/refine/ev.cjs`, `${SCRATCH}/oc/runs/prp221/cmp.png`];
  for (const r of rows) args.push(`${r.name} 원본@3.5@0.82=orig-bld/${r.short}.glb`, `${r.name} 개선@3.5@0.82=${OUT}/${basename(r.path)}`);
  const result = spawnSync(process.execPath, args, { cwd: `${SCRATCH}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['뒤', Math.PI + .7]]) } });
  process.exit(result.status ?? 1);
} else if (process.argv[2] === 'full') {
  const args = [`${SCRATCH}/refine/ev.cjs`, `${SCRATCH}/oc/runs/prp221/cmp.png`];
  for (const r of rows) args.push(`${r.name} 원본@3.5@0.82=orig-bld/${r.short}.glb`, `${r.name} 개선@3.5@0.82=${OUT}/${basename(r.path)}`);
  const env = { ...process.env }; delete env.VIEWS;
  const result = spawnSync(process.execPath, args, { cwd: `${SCRATCH}/refine`, stdio: 'inherit', env });
  process.exit(result.status ?? 1);
} else {
  const textureHashes = [];
  for (const r of rows) {
    const file = `${OUT}/${basename(r.path)}`, { bytes, json: j, binary, accessor } = readGlb(file);
    const accessors = [...new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
    const points = accessors.reduce((n, a) => n + j.accessors[a].count, 0);
    const positions = accessors.flatMap(a => accessor(a));
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const sizes = [0, 2, 1].map(k => max[k] - min[k]);
    const exact = sizes.every((v, i) => Math.abs(v - [r.w, r.d, r.h][i]) < .000002) && Math.abs(min[1]) < 1e-7 && Math.abs(min[0] + max[0]) < 1e-7 && Math.abs(min[2] + max[2]) < 1e-7;
    const sourceColors = [...new Set(readOriginal(r.short).components.map(c => rgbKey(c.color)))];
    const originalsPresent = sourceColors.every(c => j.materials.some(m => m.name === `original ${c}`));
    const hash = j.images.map(im => {
      const view = j.bufferViews[im.bufferView];
      return createHash('sha256').update(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex').slice(0, 12);
    });
    textureHashes.push(hash);
    const manifest = JSON.parse(readFileSync(`${OUT}/manifest/asset-${r.short}.json`, 'utf8'))[r.id];
    if (points > 6000 || bytes.length > 300000 || j.textures.length > 6 || !exact || !originalsPresent || manifest.file !== basename(r.path)) throw Error(`Audit failed: ${r.short}`);
    console.log(`${r.short}: ${(bytes.length / 1024).toFixed(1)} KiB (${bytes.length} bytes); ${points} points; ${j.textures.length} textures; ${sizes.map(v => v.toFixed(4)).join(' x ')} (catalog ${r.w} x ${r.d} x ${r.h}), floor at ${min[1].toFixed(4)}; centered; ${sourceColors.length} original colors retained`);
  }
  if (!textureHashes.every(h => JSON.stringify(h) === JSON.stringify(textureHashes[0]))) throw Error('Bundle textures are not identical');
  console.log('PASS: all five texture images are reused identically across all six figures.');
}
