import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../../../', import.meta.url));
const rows = [
  ['fac-mf-045-v1', 6.9302, 5.54, 3.14],
  ['fac-mf-046-v1', 6.1752, 4.94, 4.0383],
  ['fac-mf-047-v1', 4.9227, 5.74, 6.2],
  ['fac-mf-048-v1', 10.4375, 7.6608, 3.72],
];
let failed = false;
for (const [short, w, d, h] of rows) {
  const file = `${out}ew3d-${short}.glb`, bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const accessors = gltf.meshes.flatMap(mesh => mesh.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const exact = got.every((n, i) => Math.abs(n - [w, d, h][i]) < 0.00001) && Math.abs(min[1]) < 0.000001;
  const centered = Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001;
  const textures = gltf.textures?.length || 0, kb = statSync(file).size / 1024;
  const ok = points <= 10000 && kb <= 450 && textures <= 6 && exact && centered;
  failed ||= !ok;
  console.log(JSON.stringify({ short, kb: +kb.toFixed(2), points, textures, size: got.map(n => +n.toFixed(6)), floor: min[1], centered, exact, ok }));
}
if (failed) process.exitCode = 1;
