// Bundle-local inspection and strict delivery checks; never writes shared files.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp041';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const n = data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8', 20, 20 + n));
  const bin = data.subarray(28 + n);
  return { json, bin };
}

function bounds(json, primitive) {
  const a = json.accessors[primitive.attributes.POSITION];
  return { min: a.min, max: a.max };
}

function inspectOriginals() {
  for (const row of rows) {
    const { json } = glb(`${ORIGINALS}/${row.short}.glb`);
    console.log(JSON.stringify({ short: row.short, nodes: json.nodes,
      materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })),
      meshes: json.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => ({ material: p.material, ...bounds(json, p) })) })) }));
  }
}

function audit() {
  let failed = false;
  for (const row of rows) {
    const file = resolve(REFINED, basename(row.path));
    const { json, bin } = glb(file);
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const a = json.accessors[p.attributes.POSITION], v = json.bufferViews[a.bufferView];
      points += a.count;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const textures = json.textures?.length || 0, bytes = statSync(file).size;
    const dimensionsOK = size.every((n, i) => Math.abs(n - [row.w, row.d, row.h][i]) < 0.000002);
    const centered = Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002;
    const grounded = Math.abs(min[1]) < 0.000002;
    const ok = dimensionsOK && centered && grounded && points <= 6000 && bytes <= 300000 && textures <= 6;
    failed ||= !ok;
    console.log(JSON.stringify({ short: row.short, KB: +(bytes / 1024).toFixed(1), bytes, points, textures,
      size: `${size.map(n => n.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)}`,
      centered, ok }));
  }
  if (failed) process.exitCode = 1;
}

if (process.argv[2] === 'originals') inspectOriginals();
else audit();
