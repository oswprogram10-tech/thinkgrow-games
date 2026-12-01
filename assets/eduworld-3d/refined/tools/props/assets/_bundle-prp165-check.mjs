import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { originalColors, originalLayout, originalMaterials } from './_bundle-prp165-source.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/prp165`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function child(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.status}`);
}

function audit() {
  const report = [];
  for (const row of rows) {
    const file = `${refined}${basename(row.path)}`, data = readFileSync(file);
    const jsonLength = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + jsonLength));
    const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const textures = (json.textures || []).length, images = (json.images || []).length;
    const c = originalColors(row.short), l = originalLayout(row.short);
    const keys = ['body', 'steel', 'rubber', 'ivory', 'glass', 'ink', 'cleat', null, 'cream', 'cleat'];
    keys.forEach((key, i) => {
      if (key && c[key].some((v, k) => Math.abs(v - json.materials[i].pbrMetallicRoughness.baseColorFactor[k]) > 1e-7)) throw new Error(`${row.short}: wrong ${key} colour`);
    });
    if (points > 6000 || data.length > 300000 || textures > 6 || images > 6) throw new Error(`${row.short}: HARD BUDGET FAILURE`);
    if (size.some((v, k) => Math.abs(v - expected[k]) > 0.000002) || Math.abs(min[1]) > 0.000002 || Math.abs(min[0] + max[0]) > 0.000002 || Math.abs(min[2] + max[2]) > 0.000002) throw new Error(`${row.short}: dimension/centering failure ${JSON.stringify({min,max,size})}`);
    report.push({ short: row.short, bytes: data.length, KB: +(data.length / 1024).toFixed(1), points, textures,
      size: size.map(v => +v.toFixed(4)).join(' x '), floor: +min[1].toFixed(6), sourceMaterials: originalMaterials(row.short).map(m => m.name),
      cabFront: +l.cab.max[2].toFixed(5), engineFront: +(l.cab.center[2] + 0.29).toFixed(5) });
  }
  console.log(JSON.stringify(report, null, 2));
}

const action = process.argv[2] || 'audit';
if (action === 'build') for (const row of rows) child('node', ['build.mjs', '--asset', row.id], tools);
else if (action === 'render') {
  const args = rows.flatMap(row => [`${row.name} 원본@6.1@1.03=orig-bld/${row.short}.glb`, `${row.name} 개선@6.1@1.03=${refined}${basename(row.path)}`]);
  child('node', ['ev.cjs', `${run}/cmp.png`, ...args], `${scratch}/refine`);
} else if (action === 'audit') audit();
else throw new Error(`Unknown check: ${action}`);
