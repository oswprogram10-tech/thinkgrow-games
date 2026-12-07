// Read the individual source mesh components, including their vertex colours.
// Body measurements and poses always come from the particular variant's GLB.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const colourKey = c => c.slice(0, 3).map(v => Math.round(v * 255)).join(',');
export const bounds = positions => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
};

export function readSource(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  const read = index => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const columns = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const formats = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
    const [width, method, divisor] = formats[a.componentType], stride = view.byteStride || width * columns;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: columns }, (_, k) => {
      const value = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * width);
      return a.normalized ? value / divisor : value;
    }));
  };
  const components = [];
  for (const node of gltf.nodes.filter(n => n.mesh !== undefined)) {
    if (node.matrix || node.rotation || node.scale || node.translation?.some(v => v !== 0)) throw Error('Unexpected source transform: ' + short);
    for (const primitive of gltf.meshes[node.mesh].primitives) {
      const positions = read(primitive.attributes.POSITION), normals = read(primitive.attributes.NORMAL);
      const colours = primitive.attributes.COLOR_0 !== undefined ? read(primitive.attributes.COLOR_0) : positions.map(() => [1, 1, 1]);
      const factor = gltf.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      const indices = primitive.indices !== undefined ? read(primitive.indices).flat() : positions.map((_, i) => i);
      const parents = positions.map((_, i) => i), shared = new Map();
      const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
      const join = (a, b) => { parents[root(a)] = root(b); };
      for (let i = 0; i < positions.length; i++) {
        const key = positions[i].map(v => v.toFixed(5)).join(',') + ':' + colourKey(colours[i]);
        if (shared.has(key)) join(i, shared.get(key)); else shared.set(key, i);
      }
      for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
      const islands = new Map();
      for (const i of indices) { const key = root(i); if (!islands.has(key)) islands.set(key, []); islands.get(key).push(i); }
      for (const sourceIndices of islands.values()) {
        const unique = [...new Set(sourceIndices)], colour = colours[unique[0]].slice(0, 3).map((v, k) => v * factor[k]);
        const component = { id: components.length, sourceMaterial: primitive.material, positions, normals, sourceIndices, colour,
          sourcePoints: unique.length, ...bounds(unique.flatMap(i => positions[i])) };
        components.push(component);
      }
    }
  }
  return { components, gltf, references: Object.fromEntries(gltf.nodes.filter(n => n.extras).map(n => [n.name, n.translation])) };
}

if (process.argv[1]?.endsWith('_bundle-prp217-source.mjs')) {
  const rows = readFileSync('/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp217/list.tsv', 'utf8').trim().split('\n');
  for (const row of rows) {
    const short = row.split('\t')[1];
    console.log('\n' + short);
    for (const c of readSource(short).components) console.log(JSON.stringify({ id: c.id, colour: colourKey(c.colour), points: c.sourcePoints,
      min: c.min.map(v => +v.toFixed(5)), max: c.max.map(v => +v.toFixed(5)), size: c.size.map(v => +v.toFixed(5)) }));
  }
}
