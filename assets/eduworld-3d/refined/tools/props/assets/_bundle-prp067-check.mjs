import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp067';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = () => readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function glb(path) {
  const bytes = readFileSync(path);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${path}`);
  const jsonLength = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8')), bytes };
}

if (process.argv[2] === '--originals') {
  for (const row of rows()) {
    const { json } = glb(join(ORIGINALS, row.short + '.glb'));
    console.log(row.short);
    json.materials.forEach((m, i) => console.log(' material', i, m.name, JSON.stringify(m.pbrMetallicRoughness)));
    json.meshes.forEach((mesh, i) => mesh.primitives.forEach((p) => {
      const a = json.accessors[p.attributes.POSITION];
      console.log(' primitive', i, mesh.name, 'material', p.material, 'points', a.count, 'bounds', a.min, a.max);
    }));
    console.log(' nodes', JSON.stringify(json.nodes));
  }
} else if (process.argv[2] === '--final') {
  for (const row of rows()) {
    const path = join(REFINED, basename(row.path));
    const { json } = glb(path);
    const primitives = json.meshes.flatMap((m) => m.primitives);
    const positions = primitives.map((p) => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k])));
    const max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    const textures = json.textures?.length || 0;
    const bytes = statSync(path).size;
    if (points > 6000 || bytes > 300 * 1024 || textures > 6 ||
        actual.some((v, k) => Math.abs(v - expected[k]) > 1e-6) ||
        Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) {
      throw Error(`Budget or exact bounds failed: ${row.short} ${JSON.stringify({ points, bytes, textures, min, max })}`);
    }
    console.log(`${row.short}: ${(bytes / 1024).toFixed(1)} KB, ${points} points, ${textures} textures; ${actual.map((v) => v.toFixed(4)).join(' x ')} (catalog ${expected.join(' x ')}), floor at ${min[1].toFixed(3)}`);
  }
}
