import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb, original, rows, RUN, SCRATCH } from './_bundle-prp128-source.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url)), refined = fileURLToPath(new URL('../../../', import.meta.url));
const models = rows(), mode = process.argv[2] || 'check';
function execute(args, cwd, env) {
  const result = spawnSync(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed: node ${args.join(' ')}`);
}
if (mode === 'build') {
  for (const row of models) execute(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render') {
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of models) args.push(`${row.name} 원본@2.5@0.33=orig-bld/${row.short}.glb`, `${row.name} 개선@2.5@0.33=${refined}/${basename(row.path)}`);
  execute(args, `${SCRATCH}/refine`, { VIEWS: JSON.stringify([['앞', 0.55]]) });
} else if (mode === 'back') {
  const args = ['ev.cjs', `${RUN}/back.png`];
  for (const row of models) args.push(`${row.name} 원본@2.5@0.33=orig-bld/${row.short}.glb`, `${row.name} 개선@2.5@0.33=${refined}/${basename(row.path)}`);
  execute(args, `${SCRATCH}/refine`, { VIEWS: JSON.stringify([['뒤', Math.PI + 0.7]]) });
} else if (mode === 'check') {
  for (const row of models) {
    const { bytes, json } = readGlb(`${refined}/${basename(row.path)}`);
    const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((n, a) => n + a.count, 0), textures = json.textures?.length || 0;
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [row.w, row.d, row.h];
    const source = original(row.short), names = ['top', 'frame', 'accent'];
    for (const [i, name] of names.entries()) {
      const expected = source.colors[name];
      if (expected && expected.some((v, k) => Math.abs(v - json.materials[i].pbrMetallicRoughness.baseColorFactor[k]) > 1e-7)) throw new Error(`${row.short}: altered original ${name} colour`);
    }
    if (points > 6000 || bytes.length > 300000 || textures > 6) throw new Error(`${row.short}: budget failure`);
    if (size.some((v, k) => Math.abs(v - target[k]) > 1e-6) || Math.abs(min[1]) > 1e-7 || Math.abs(max[0] + min[0]) > 1e-7 || Math.abs(max[2] + min[2]) > 1e-7) throw new Error(`${row.short}: incorrect dimensions or origin`);
    console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes), ${points} points, ${textures} textures; ${size.map(v => v.toFixed(4)).join(' x ')} (catalog ${target.join(' x ')}), floor at ${min[1].toFixed(4)}; original colours verified`);
  }
} else throw new Error(`Unknown mode ${mode}`);
