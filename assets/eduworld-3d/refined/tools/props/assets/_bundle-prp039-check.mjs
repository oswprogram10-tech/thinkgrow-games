// Bundle-local inspection and strict delivery checks; never writes assets.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp039';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function inspect(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const positionIds = [...new Set(json.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)))];
  const positions = positionIds.map(i => json.accessors[i]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  return { json, kb: statSync(file).size / 1024, points: positions.reduce((n, a) => n + a.count, 0), min, max };
}

if (process.argv.includes('--originals')) {
  for (const row of rows) {
    const original = `${run}/../../../refine/orig-bld/${row.short}.glb`;
    const { json, points, min, max } = inspect(resolve(original));
    console.log(JSON.stringify({ short: row.short, points, min, max, nodes: json.nodes,
      parts: json.meshes.flatMap(mesh => mesh.primitives.map(p => ({
        material: json.materials[p.material]?.name,
        color: json.materials[p.material]?.pbrMetallicRoughness?.baseColorFactor,
        min: json.accessors[p.attributes.POSITION].min,
        max: json.accessors[p.attributes.POSITION].max,
        points: json.accessors[p.attributes.POSITION].count,
      }))) }));
  }
} else {
  let failed = false;
  for (const row of rows) {
    const { json, kb, points, min, max } = inspect(`${refined}/${basename(row.path)}`);
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = dims.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 1e-6)
      && Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
    const textures = json.textures?.length ?? 0;
    const okay = exact && points <= 6000 && kb <= 300 && textures <= 6;
    failed ||= !okay;
    console.log(`${okay ? 'PASS' : 'FAIL'} ${row.name} | ${kb.toFixed(1)} KB | ${points} points | ${textures} textures | ${dims.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)} | centred=${exact}`);
  }
  if (failed) process.exitCode = 1;
}
