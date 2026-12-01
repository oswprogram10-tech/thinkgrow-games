import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const ROOT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/prp034`;
const rows = fs.readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file, name, w: +w, d: +d, h: +h };
});

function readGlb(file) {
  const b = fs.readFileSync(file);
  const length = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + length).toString());
  return { b, json, bin: b.subarray(28 + length) };
}

function summary(row, original = false) {
  const file = original ? `${SCRATCH}/refine/orig-bld/${row.short}.glb` : `${ROOT}/${path.basename(row.file)}`;
  const { b, json, bin } = readGlb(file);
  let points = 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const primitives = [];
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const a = json.accessors[p.attributes.POSITION], view = json.bufferViews[a.bufferView];
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    points += a.count;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const v = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
      min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
    }
    primitives.push({ material: json.materials[p.material]?.name, points: a.count, min: lo, max: hi });
  }
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  const textureHashes = (json.images || []).map(image => {
    const view = json.bufferViews[image.bufferView];
    return crypto.createHash('sha256').update(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex').slice(0, 12);
  });
  const ok = points <= 6000 && b.length <= 300000 && textureHashes.length <= 6 && size.every((v, i) => Math.abs(v - expected[i]) < 0.000002) && Math.abs(min[1]) < 0.000002 && Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002;
  return { short: row.short, KB: +(b.length / 1024).toFixed(2), bytes: b.length, points, textures: textureHashes.length, size: size.map(v => +v.toFixed(6)), catalog: expected, floor: +min[1].toFixed(6), centered: [min[0] + max[0], min[2] + max[2]].map(v => +v.toFixed(6)), ok, textureHashes, ...(original ? { nodes: json.nodes, primitives } : {}) };
}

const mode = process.argv[2] || 'check';
if (mode === 'render' || mode === 'render-back') {
  const args = [`${SCRATCH}/refine/ev.cjs`, `${RUN}/cmp.png`];
  for (const row of rows) {
    args.push(`${row.name} 원본@3.9@0.7=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@3.9@0.7=${ROOT}/${path.basename(row.file)}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: `${SCRATCH}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify(mode === 'render-back' ? [['뒤', Math.PI + .7]] : [['앞', .55]]) } });
  if (result.error) throw result.error;
  process.exitCode = result.status || 0;
} else {
  const results = rows.map(row => summary(row, mode === 'original'));
  console.log(JSON.stringify(results, null, 2));
  if (mode === 'check' && results.some(r => !r.ok)) process.exitCode = 1;
}
