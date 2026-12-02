import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { readGlb, bounds, SCRATCH } from './_bundle-prp266-source.mjs';

const rows = readFileSync(`${SCRATCH}/oc/runs/prp266/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: Number(w), d: Number(d), h: Number(h) };
});
let failed = false;
for (const row of rows) {
  const glb = readGlb(new URL(`../../../${basename(row.path)}`, import.meta.url));
  const indices = [...new Set(glb.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = indices.reduce((sum, index) => sum + glb.json.accessors[index].count, 0);
  const b = bounds(indices.flatMap(index => glb.accessor(index))), got = [b.size[0], b.size[2], b.size[1]];
  const textures = glb.json.textures?.length || 0, bytes = glb.bytes.length;
  const dimensionsOk = got.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.000002);
  const aligned = Math.abs(b.min[1]) < 0.000002 && Math.abs(b.center[0]) < 0.000002 && Math.abs(b.center[2]) < 0.000002;
  const pass = points <= 6000 && bytes <= 300000 && textures <= 6 && dimensionsOk && aligned;
  failed ||= !pass;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${row.short}: ${(bytes / 1024).toFixed(1)} KB (${bytes} bytes), ${points} points, ${textures} textures; ${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(4)}, centred ${b.center[0].toFixed(5)}, ${b.center[2].toFixed(5)}`);
}
if (failed) process.exitCode = 1;
