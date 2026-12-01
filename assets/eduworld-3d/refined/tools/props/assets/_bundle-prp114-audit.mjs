// Bundle-local GLB inspection; never changes models or shared build infrastructure.
import { readFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp114';
export const REFINE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const OUTPUT = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = () => readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function glb(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const types = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
    const [bytes, method, divisor] = types[a.componentType];
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = binary[method](offset + i * stride + k * bytes);
      return a.normalized ? Math.max(-1, value / divisor) : value;
    }));
  }
  return { data, json, binary, accessor };
}

function bounds(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of points) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
  }
  return { min: min.map(v => +v.toFixed(5)), max: max.map(v => +v.toFixed(5)) };
}

export function audit(file) {
  const g = glb(file), { json: j } = g;
  const primitives = j.meshes.flatMap(m => m.primitives);
  const positionIndices = [...new Set(primitives.map(p => p.attributes.POSITION))];
  const all = positionIndices.flatMap(i => g.accessor(i));
  const b = bounds(all);
  return {
    file: basename(file), bytes: g.data.length, KB: +(g.data.length / 1024).toFixed(1),
    points: positionIndices.reduce((s, i) => s + j.accessors[i].count, 0),
    textures: (j.textures || []).length, ...b,
    size: [0, 2, 1].map(k => +(b.max[k] - b.min[k]).toFixed(5)),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const originals = process.argv.includes('--originals');
  for (const row of rows()) {
    const file = originals ? join(REFINE, 'orig-bld', row.short + '.glb') : join(OUTPUT, basename(row.path));
    if (!existsSync(file)) { console.log(JSON.stringify({ short: row.short, missing: true })); continue; }
    const g = glb(file);
    console.log(JSON.stringify({ short: row.short, ...audit(file) }));
    if (!originals) continue;
    console.log(JSON.stringify({ materials: g.json.materials, nodes: g.json.nodes }));
    for (const mesh of g.json.meshes) for (const p of mesh.primitives) {
      const positions = g.accessor(p.attributes.POSITION);
      const colors = p.attributes.COLOR_0 === undefined ? null : g.accessor(p.attributes.COLOR_0);
      const counts = new Map();
      if (colors) for (let i = 0; i < colors.length; i++) {
        const key = colors[i].map(v => Math.round(v * 255)).join(',');
        if (!counts.has(key)) counts.set(key, []);
        counts.get(key).push(positions[i]);
      }
      console.log(JSON.stringify({ primitive: p.material, points: positions.length, bounds: bounds(positions), colors: [...counts].map(([rgb, points]) => ({ rgb, count: points.length, ...bounds(points) })) }));
      // Seat is an 84-vertex chamfered slab; remaining runs expose original part layout.
      if (process.argv.includes('--parts')) {
        const runs = [];
        for (let i = 0; i < positions.length; i++) {
          const color = colors?.[i].join(',') || '';
          if (runs.at(-1)?.color !== color) runs.push({ color, start: i, count: 0 });
          runs.at(-1).count++;
        }
        for (const run of runs) {
          console.log(JSON.stringify({ run: run.start, count: run.count, rgb: colors?.[run.start].map(v => Math.round(v * 255)), ...bounds(positions.slice(run.start, run.start + run.count)) }));
          if (run.count % 36 === 0) for (let i = run.start; i < run.start + run.count; i += 36) {
            console.log(JSON.stringify({ part: i, ...bounds(positions.slice(i, i + 36)) }));
          }
        }
      }
    }
  }
}
