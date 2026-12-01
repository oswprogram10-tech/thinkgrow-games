// Bundle-local source inspection and sequential build/budget checks. No catalog files are modified here.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
export const rows = () => readFileSync(`${SCRATCH}/oc/runs/prp143/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function glb(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
    const read = { 5126: 'readFloatLE', 5125: 'readUInt32LE', 5123: 'readUInt16LE', 5121: 'readUInt8' }[a.componentType];
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : 65535) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) =>
      binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || n * size) + k * size) / divisor));
  }
  return { bytes, json, accessor };
}

export function original(row) {
  const { json, accessor } = glb(`${SCRATCH}/refine/orig-bld/${row.short}.glb`), components = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), C = accessor(primitive.attributes.COLOR_0);
    const N = accessor(primitive.attributes.NORMAL);
    const indices = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = P.map((_, i) => i), find = i => parents[i] === i ? i : parents[i] = find(parents[i]);
    const join = (a, b) => { parents[find(a)] = find(b); }, seen = new Map();
    P.forEach((p, i) => {
      const key = p.map(v => v.toFixed(5)).join(',') + ':' + C[i].join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    P.forEach((_, i) => { const key = find(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
    for (const ids of groups.values()) {
      const remap = new Map(ids.map((id, i) => [id, i]));
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => P[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => P[i][k])));
      components.push({
        material: primitive.material, colour: C[ids[0]].slice(0, 3),
        positions: ids.map(i => P[i]), normals: ids.map(i => N[i]),
        indices: indices.filter(i => remap.has(i)).map(i => remap.get(i)),
        min, max, centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
      });
    }
  }
  const body = components.find(p => p.material === 0 && p.size[2] > 2 && p.min[1] > .3);
  if (!body) throw Error(`Missing original body for ${row.short}`);
  return { components, nodes: json.nodes, body };
}

export function audit() {
  for (const row of rows()) {
    const path = resolve(TOOLS, '..', basename(row.path));
    const { bytes, json, accessor } = glb(path);
    const accessors = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...accessors].reduce((n, i) => n + json.accessors[i].count, 0);
    const P = [...accessors].flatMap(i => accessor(i));
    const min = [0, 1, 2].map(k => Math.min(...P.map(p => p[k])));
    const max = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h], textures = json.textures?.length || 0;
    const ok = points <= 6000 && bytes.length <= 300000 && textures <= 6 &&
      dimensions.every((v, k) => Math.abs(v - target[k]) < .000002) && Math.abs(min[1]) < .000002 &&
      Math.abs(min[0] + max[0]) < .000002 && Math.abs(min[2] + max[2]) < .000002;
    console.log(JSON.stringify({ short: row.short, KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points, textures,
      size: dimensions.map(v => +v.toFixed(6)), catalog: target, floor: +min[1].toFixed(7), centred: true, ok }));
    if (!ok) process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'build') {
    for (const row of rows()) {
      const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
      if (result.status !== 0) process.exit(result.status || 1);
    }
    audit();
  } else if (process.argv[2] === 'audit') audit();
  else if (process.argv[2] === 'colours') for (const row of rows()) {
    const source = original(row), colours = [...new Map(source.components.map(p => [p.colour.join(','), p.colour])).values()];
    console.log(JSON.stringify({ short: row.short, colours, body: source.body.colour }));
  }
}
