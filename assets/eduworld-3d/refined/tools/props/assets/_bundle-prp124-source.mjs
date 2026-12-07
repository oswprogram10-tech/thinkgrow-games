import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp124';
export const REVIEW = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(path) {
  const data = readFileSync(path), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length).toString('utf8')), bin: data.subarray(28 + length) };
}

export const original = row => readGlb(join(REVIEW, 'orig-bld', row.short + '.glb'));

export function accessor(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const [bytes, method, divisor] = {
    5126: [4, 'readFloatLE', 1], 5123: [2, 'readUInt16LE', 65535],
    5121: [1, 'readUInt8', 255], 5125: [4, 'readUInt32LE', 4294967295],
  }[a.componentType];
  const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * bytes;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => glb.bin[method](offset + i * stride + k * bytes) / (a.normalized ? divisor : 1)));
}

export function components(row) {
  const glb = original(row), result = [];
  for (const mesh of glb.json.meshes) for (const p of mesh.primitives) {
    const positions = accessor(glb, p.attributes.POSITION);
    const colors = p.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : accessor(glb, p.attributes.COLOR_0);
    const factor = glb.json.materials[p.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const indices = p.indices === undefined ? positions.map((_, i) => i) : accessor(glb, p.indices).flat();
    const parents = positions.map((_, i) => i), weld = new Map();
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const union = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((v, i) => {
      const key = v.map(x => x.toFixed(6)).join(',') + '/' + colors[i].join(',');
      if (weld.has(key)) union(i, weld.get(key)); else weld.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
    const groups = new Map();
    positions.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    for (const ids of groups.values()) {
      const vs = ids.map(i => positions[i]);
      const min = [0, 1, 2].map(k => Math.min(...vs.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...vs.map(v => v[k])));
      const unique = [...new Map(vs.map(v => [v.map(x => x.toFixed(6)).join(','), v])).values()];
      const rgb = colors[ids[0]].slice(0, 3).map((v, k) => v * factor[k]);
      result.push({ material: glb.json.materials[p.material].name, color: rgb, min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), vertices: unique, points: ids.length });
    }
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows) {
    const g = original(row);
    console.log('\n' + row.short + ' ' + row.name);
    console.log('materials', JSON.stringify(g.json.materials));
    console.log('nodes', JSON.stringify(g.json.nodes));
    for (const [i, c] of components(row).entries()) console.log(i, c.material, 'rgb', c.color.map(v => +v.toFixed(6)), 'center', c.center.map(v => +v.toFixed(6)), 'size', c.size.map(v => +v.toFixed(6)), ...(process.argv.includes('--vertices') ? [JSON.stringify(c.vertices)] : []));
  }
}
