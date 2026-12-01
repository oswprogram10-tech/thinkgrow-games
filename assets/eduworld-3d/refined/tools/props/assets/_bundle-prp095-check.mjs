import { execFileSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import make from './_bundle-prp095.mjs';
import { rows, readGlb, REFINED, RUN, ORIGINALS, accessorValues } from './_bundle-prp095-source.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const command = process.argv[2] || 'audit';

if (command === 'build') {
  for (const row of rows()) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
} else if (command === 'render' || command === 'back') {
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of rows()) args.push(`${row.name} 원본@3.6@0.57=${ORIGINALS}/${row.short}.glb`, `${row.name} 개선@3.6@0.57=${REFINED}${basename(row.path)}`);
  execFileSync(process.execPath, args, { cwd: viewer, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([[command === 'back' ? '뒤' : '앞', command === 'back' ? Math.PI + .7 : .55]]) } });
} else if (command === 'geometry') {
  for (const row of rows()) {
    reset(); const { textures } = await make(row);
    console.log(row.short, allParts().reduce((n, p) => n + p.positions.length / 3, 0), 'points', textures.length, 'textures', sizeCheck(row).line);
  }
} else {
  let failed = false;
  for (const row of rows()) {
    const { json, bin, bytes } = readGlb(REFINED + basename(row.path));
    const accessors = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...accessors].reduce((n, i) => n + json.accessors[i].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const index of accessors) for (const p of accessorValues(json, bin, index)) p.forEach((v, k) => { min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v); });
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = got.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 1e-6) && Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
    const okay = exact && points <= 6000 && bytes <= 300000 && (json.images?.length || 0) <= 6;
    failed ||= !okay;
    console.log(`${row.short}: ${(bytes / 1024).toFixed(1)} KB (${bytes} bytes), ${points} points, ${json.images.length} textures; ${got.map(v => v.toFixed(7)).join(' x ')}; floor ${min[1].toFixed(7)}; ${okay ? 'PASS' : 'FAIL'}`);
    console.log('  Main material factors:', json.materials.slice(0, 4).map(m => ({ name: m.name, colour: m.pbrMetallicRoughness.baseColorFactor })));
  }
  if (failed) process.exitCode = 1;
}
