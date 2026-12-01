import { readFileSync } from 'node:fs';
import { RUN, originalColours } from './_bundle-prp144-materials.mjs';

const rows = readFileSync(`${RUN}oc/runs/prp144/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const components = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
for (const row of rows) {
  if (process.argv.includes('--parts') && !row.short.includes(process.argv[process.argv.indexOf('--parts') + 1])) continue;
  const bytes = readFileSync(`${RUN}refine/orig-bld/${row.short}.glb`);
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const dataStart = jsonLength + 28;
  const attribute = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], n = dimensions[a.type];
    const [width, method, divisor] = components[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) =>
      bytes[method](dataStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || n * width) + k * width) / (a.normalized ? divisor : 1)));
  };
  const groups = new Map(), partBounds = [];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = attribute(primitive.attributes.POSITION);
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : attribute(primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    if (process.argv.includes('--parts') && primitive.material === 0) {
      for (let i = 0; i < positions.length; i += 36) {
        const ps = positions.slice(i, i + 36);
        partBounds.push({ offset: i, count: ps.length, c: colors[i].map(v => +v.toFixed(4)),
          min: [0, 1, 2].map(k => +Math.min(...ps.map(p => p[k])).toFixed(4)),
          max: [0, 1, 2].map(k => +Math.max(...ps.map(p => p[k])).toFixed(4)) });
      }
    }
    for (let i = 0; i < positions.length; i++) {
      const c = colors[i].slice(0, 3).map((v, k) => v * factor[k]);
      const key = c.map(v => v.toFixed(4)).join(',');
      if (!groups.has(key)) groups.set(key, { c, positions: [] });
      groups.get(key).positions.push(positions[i]);
    }
  }
  const round = v => +v.toFixed(4);
  const summarize = ({ c, positions }) => ({
    color: c.map(round), count: positions.length,
    min: [0, 1, 2].map(k => round(Math.min(...positions.map(p => p[k])))),
    max: [0, 1, 2].map(k => round(Math.max(...positions.map(p => p[k])))),
  });
  console.log(JSON.stringify(process.argv.includes('--palette') ? { short: row.short, sampled: originalColours(row.short) } : { short: row.short, nodes: json.nodes, materials: json.materials,
    sampled: originalColours(row.short), groups: [...groups.values()].sort((a, b) => b.positions.length - a.positions.length).map(summarize),
    ...(partBounds.length ? { partBounds } : {}) }, null, process.argv.includes('--parts') ? 2 : undefined));
}
