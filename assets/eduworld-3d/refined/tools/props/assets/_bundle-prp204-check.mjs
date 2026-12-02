// Bundle-local audit and sequential comparison runner; does not change shared tools.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { original } from './_bundle-prp204-geometry.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const run = scratch + 'oc/runs/prp204/', viewer = scratch + 'refine/';
const tools = fileURLToPath(new URL('../../', import.meta.url)), output = resolve(tools, '..');
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(l => {
  const [id, short, path, name, w, d, h] = l.split('\t'); return { id, short, path, name, w: +w, d: +d, h: +h };
});
const action = process.argv[2] || 'audit';
if (action === 'build') {
  for (const r of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', r.id], { cwd: tools, stdio: 'inherit' });
    if (result.status) process.exit(result.status || 1);
  }
} else if (action === 'render') {
  const args = [viewer + 'ev.cjs', run + 'cmp.png'];
  for (const r of rows) args.push(`${r.name} 원본@3.5@0.82=orig-bld/${r.short}.glb`, `${r.name} 개선@3.5@0.82=${output}/${basename(r.path)}`);
  const result = spawnSync(process.execPath, args, { cwd: viewer, stdio: 'inherit' });
  process.exit(result.status || 0);
} else if (action === 'audit') {
  for (const r of rows) {
    const path = output + '/' + basename(r.path), bytes = readFileSync(path), jlen = bytes.readUInt32LE(12);
    const g = JSON.parse(bytes.subarray(20, 20 + jlen)), binary = bytes.subarray(28 + jlen);
    const positions = new Set(g.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positions].reduce((sum, i) => sum + g.accessors[i].count, 0);
    const min = [0, 1, 2].map(k => Math.min(...[...positions].map(i => g.accessors[i].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...[...positions].map(i => g.accessors[i].max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [r.w, r.d, r.h];
    const textures = g.textures?.length || 0;
    const sourceColours = new Set(original(r.short).components.map(c => c.color.slice(0, 3).map(v => v.toFixed(5)).join(',')));
    const finalColours = new Set(g.materials.map(m => m.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map(v => v.toFixed(5)).join(',')));
    const missing = [...sourceColours].filter(c => !finalColours.has(c));
    const invalid = points > 6000 || bytes.length > 300000 || textures > 6 || Math.abs(min[1]) > 0.000001 || size.some((v, i) => Math.abs(v - expected[i]) > 0.000001) || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001 || missing.length;
    const dimensions = [];
    for (const image of g.images || []) {
      const v = g.bufferViews[image.bufferView], b = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      if (image.mimeType === 'image/png') dimensions.push([b.readUInt32BE(16), b.readUInt32BE(20)]);
    }
    if (dimensions.some(([w, h]) => w > 512 || h > 512)) throw Error('Texture exceeds 512px');
    console.log(JSON.stringify({ short: r.short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(1), points, textures, size: size.map(v => +v.toFixed(7)), catalog: expected, floor: min[1], centered: [min[0] + max[0], min[2] + max[2]], originalColours: sourceColours.size, missingColours: missing, pass: !invalid }));
    if (invalid) process.exitCode = 1;
  }
} else throw Error('Expected audit, build or render');
