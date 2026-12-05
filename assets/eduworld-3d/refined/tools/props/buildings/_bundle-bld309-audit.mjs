import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildingRow } from '../../build.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
let bad = false;
for (const variant of ['a', 'b']) {
  const short = `bld-cct-t10-10-${variant}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const file = `${root}ew3d-${short}.glb`, data = readFileSync(file);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
  const positions = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const accessors = positions.map(index => json.accessors[index]);
  const points = accessors.reduce((sum, accessor) => sum + accessor.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const sizes = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const exact = sizes.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < .00001);
  const centred = Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001;
  const floor = Math.abs(min[1]) < .00001, textures = json.textures?.length ?? 0;
  const ok = exact && centred && floor && points <= 10000 && data.length <= 450 * 1024 && textures <= 6;
  console.log(`${short}: ${(data.length / 1024).toFixed(1)} KB, ${points} points, ${textures} textures; ${sizes.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}; centred=${centred}; ${ok ? 'PASS' : 'FAIL'}`);
  bad ||= !ok;
}
process.exitCode = bad ? 1 : 0;
