import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const formats = { 5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1] };
    const [method, size, divisor] = formats[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size);
      return a.normalized ? value / divisor : value;
    }));
  }
  return { json, accessor, bytes: bytes.length };
}

export function original(short) {
  const source = readGlb(ORIGINALS + short + '.glb');
  const components = [];
  for (const mesh of source.json.meshes) for (const primitive of mesh.primitives) {
    const points = source.accessor(primitive.attributes.POSITION);
    const colours = source.accessor(primitive.attributes.COLOR_0);
    const normals = source.accessor(primitive.attributes.NORMAL);
    const indices = source.accessor(primitive.indices).flat();
    const parents = points.map((_, i) => i), seen = new Map();
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    points.forEach((p, i) => {
      const key = p.map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    points.forEach((_, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
    for (const ids of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => points[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => points[i][k])));
      const color = colours[ids[0]];
      components.push({
        material: primitive.material,
        metallic: source.json.materials[primitive.material].pbrMetallicRoughness.metallicFactor,
        color, min, max, centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        points: ids.map(i => points[i]), normals: ids.map(i => normals[i]),
      });
    }
  }
  return { ...source, components };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--audit') {
    for (const n of ['001', '002', '003']) {
      const file = new URL('../../../ew3d-prop-edu-algebrabalance-' + n + '-v1.glb', import.meta.url);
      const { json, bytes } = readGlb(file);
      const pos = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
      const min = [0, 1, 2].map(k => Math.min(...pos.map(a => a.min[k])));
      const max = [0, 1, 2].map(k => Math.max(...pos.map(a => a.max[k])));
      const report = { variant: n, bytes, KB: +(bytes / 1024).toFixed(2), points: pos.reduce((n, a) => n + a.count, 0), textures: json.textures?.length || 0, min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] };
      console.log(JSON.stringify(report));
      if (report.points > 6000 || bytes > 300000 || report.textures > 6) process.exitCode = 1;
    }
  } else {
    for (const n of ['001', '002', '003']) {
      const { components } = original('prop-edu-algebrabalance-' + n);
      console.log(JSON.stringify({ variant: n, components: components.map((p, index) => ({ index, material: p.material, metallic: p.metallic, count: p.points.length, color: p.color.map(v => +v.toFixed(4)), centre: p.centre.map(v => +v.toFixed(5)), size: p.size.map(v => +v.toFixed(5)) })) }, null, 2));
    }
  }
}
