import { readFileSync, statSync, existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/prp038`;
const refined = resolve(import.meta.dirname, '../../..');
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function inspect(file) {
  const bytes = readFileSync(file);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const attrs = json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION));
  const accessors = attrs.map(i => json.accessors[i]);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  return { bytes, json, accessors, min, max, points: accessors.reduce((n, a) => n + a.count, 0) };
}

if (process.argv.includes('--render')) {
  const args = rows.flatMap(row => [
    `${row.name} 원본@3.4@0.81=orig-bld/${row.short}.glb`,
    `${row.name} 개선@3.4@0.81=${refined}/${basename(row.path)}`,
  ]);
  const result = spawnSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], {
    cwd: `${scratch}/refine`, stdio: 'inherit',
    env: { ...process.env, VIEWS: JSON.stringify(process.argv.includes('--back') ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]]) },
  });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(`Comparison rendered: ${run}/cmp.png (${statSync(`${run}/cmp.png`).size} bytes)`);
} else if (process.argv.includes('--originals')) {
  for (const row of rows) {
    const { bytes, json, points } = inspect(`${scratch}/refine/orig-bld/${row.short}.glb`);
    const positions = json.accessors[json.meshes[0].primitives[0].attributes.POSITION];
    const view = json.bufferViews[positions.bufferView];
    const start = 28 + bytes.readUInt32LE(12) + (view.byteOffset || 0) + (positions.byteOffset || 0);
    const boxes = [];
    for (let base = 0; base < positions.count; base += 24) {
      const coords = Array.from({ length: Math.min(24, positions.count - base) }, (_, i) =>
        [0, 1, 2].map(k => bytes.readFloatLE(start + ((base + i) * 3 + k) * 4)));
      boxes.push({ min: [0, 1, 2].map(k => +Math.min(...coords.map(p => p[k])).toFixed(5)),
        max: [0, 1, 2].map(k => +Math.max(...coords.map(p => p[k])).toFixed(5)) });
    }
    console.log(JSON.stringify({ name: row.name, points, boxes,
      nodes: json.nodes.map(n => ({ name: n.name, mesh: n.mesh, translation: n.translation, scale: n.scale })),
      primitives: json.meshes.flatMap(m => m.primitives.map(p => ({
        material: json.materials[p.material]?.name,
        color: json.materials[p.material]?.pbrMetallicRoughness?.baseColorFactor,
        ...json.accessors[p.attributes.POSITION],
      }))),
    }));
  }
} else {
  let failed = false;
  const imageHashes = new Map();
  for (const row of rows) {
    const file = `${refined}/${basename(row.path)}`;
    if (!existsSync(file)) { console.log(`MISSING ${file}`); failed = true; continue; }
    const { bytes, json, min, max, points } = inspect(file);
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    const exact = size.every((v, i) => Math.abs(v - target[i]) < 0.000002);
    const centred = Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002;
    const floor = Math.abs(min[1]) < 0.000002;
    const binOffset = 28 + bytes.readUInt32LE(12);
    const hashes = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      const hash = createHash('sha256').update(bytes.subarray(binOffset + (view.byteOffset || 0), binOffset + (view.byteOffset || 0) + view.byteLength)).digest('hex').slice(0, 12);
      imageHashes.set(hash, (imageHashes.get(hash) || 0) + 1);
      return hash;
    });
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const ok = exact && centred && floor && points <= 6000 && bytes.length <= 300000 && hashes.length <= 6 && opaque;
    failed ||= !ok;
    console.log(JSON.stringify({ name: row.name, short: row.short, KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length,
      points, textures: hashes.length, size: size.map(v => +v.toFixed(7)), catalog: target,
      floor: +min[1].toFixed(7), centred, exact, opaque, hashes, ok }));
  }
  console.log(JSON.stringify({ sharedImages: [...imageHashes].filter(([, count]) => count > 1), passed: !failed }));
  if (failed) process.exitCode = 1;
}
