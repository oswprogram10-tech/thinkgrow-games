import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUN, originalColours } from './_bundle-prp144-materials.mjs';

const tools = fileURLToPath(new URL('../..', import.meta.url));
const refined = fileURLToPath(new URL('../../..', import.meta.url));
const rows = readFileSync(`${RUN}oc/runs/prp144/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const run = (program, args, cwd) => {
  const result = spawnSync(program, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
};

if (process.argv.includes('--build')) {
  for (const row of rows) run(process.execPath, ['build.mjs', '--asset', row.id], tools);
}
if (process.argv.includes('--render')) {
  const args = [`${RUN}oc/runs/prp144/cmp.png`];
  for (const row of rows) args.push(`${row.name} 원본@8.5@1.27=orig-bld/${row.short}.glb`, `${row.name} 개선@8.5@1.27=${refined}/${basename(row.path)}`);
  run(process.execPath, ['ev.cjs', ...args], `${RUN}refine`);
}

if (!process.argv.includes('--render') || process.argv.includes('--audit')) {
  for (const row of rows) {
    const bytes = readFileSync(`${refined}/${basename(row.path)}`), json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    let points = 0;
    const accessors = [];
    for (const mesh of json.meshes) for (const p of mesh.primitives) { const a = json.accessors[p.attributes.POSITION]; points += a.count; accessors.push(a); }
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const expected = [row.w, row.h, row.d], sizes = max.map((v, k) => v - min[k]);
    const textures = json.textures?.length || 0;
    if (points > 10000 || bytes.length > 450 * 1024 || textures > 6) throw Error(`Budget failed: ${row.short}`);
    for (let k = 0; k < 3; k++) if (Math.abs(sizes[k] - expected[k]) > 0.000002) throw Error(`Exact size failed: ${row.short} axis ${k}: ${sizes[k]}`);
    if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error(`Floor/centre failed: ${row.short}`);
    const original = originalColours(row.short);
    for (const [key, name] of [['body', 'Original body paint'], ['cream', 'Original cream roof and trim'], ['glass', 'Original opaque blue windows']]) {
      const m = json.materials.find(m => m.name === name);
      if (!m || !original[key]) throw Error(`Colour audit missing ${key}`);
    }
    console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${textures} textures; ${sizes[0].toFixed(4)} x ${sizes[2].toFixed(4)} x ${sizes[1].toFixed(4)}; floor ${min[1].toFixed(4)}; centred`);
  }
}
