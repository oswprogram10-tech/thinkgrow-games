import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp168';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = () => readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function glb(path) {
  const bytes = readFileSync(path);
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(bytes.subarray(offset + 8, offset + 8 + length).toString());
    if (type === 0x004e4942) binary = bytes.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length;
  }
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const [size, method] = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || n * size;
    return Array.from({ length: a.count * n }, (_, i) => {
      let value = binary[method](start + Math.floor(i / n) * stride + (i % n) * size);
      if (a.normalized && a.componentType !== 5126) value /= { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535, 5125: 4294967295 }[a.componentType];
      return value;
    });
  };
  return { json, binary, bytes: bytes.length, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function components(source, primitive) {
  const P = source.accessor(primitive.attributes.POSITION);
  const C = primitive.attributes.COLOR_0 === undefined ? null : source.accessor(primitive.attributes.COLOR_0);
  const colorSize = C ? C.length / (P.length / 3) : 0;
  const indices = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : source.accessor(primitive.indices);
  const parents = Array.from({ length: P.length / 3 }, (_, i) => i), byPosition = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const join = (a, b) => { parents[root(b)] = root(a); };
  for (let i = 0; i < P.length / 3; i++) {
    const key = P.slice(i * 3, i * 3 + 3).map(n => n.toFixed(5)).join(',');
    if (byPosition.has(key)) join(i, byPosition.get(key)); else byPosition.set(key, i);
  }
  for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < P.length / 3; i++) {
    const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i);
  }
  return [...groups.values()].map(vertices => {
    const positions = vertices.flatMap(i => P.slice(i * 3, i * 3 + 3)), box = bounds(positions);
    const colors = new Map();
    if (C) for (const i of vertices) {
      const color = C.slice(i * colorSize, i * colorSize + 3).map(n => +n.toFixed(5));
      const key = color.join(','); colors.set(key, (colors.get(key) || 0) + 1);
    }
    return { vertices, positions, ...box, colors: [...colors.entries()].sort((a, b) => b[1] - a[1]) };
  });
}

export function originalModel(row) {
  const source = glb(`${ORIGINALS}/${row.short}.glb`);
  const groups = source.json.meshes[0].primitives.map(primitive => {
    const colors = source.accessor(primitive.attributes.COLOR_0);
    const width = colors.length / source.json.accessors[primitive.attributes.POSITION].count;
    const factor = source.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    return components(source, primitive).map(component => ({
      ...component,
      color: colors.slice(component.vertices[0] * width, component.vertices[0] * width + 3).map((v, k) => v * factor[k]),
      center: component.min.map((v, k) => (v + component.max[k]) / 2),
      size: component.min.map((v, k) => component.max[k] - v),
    }));
  });
  return { ...source, groups };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows().filter(row => !process.argv[2] || row.short.includes(process.argv[2]))) {
    const source = glb(`${ORIGINALS}/${row.short}.glb`), { json, bytes, accessor } = source;
    console.log('\n' + row.short + ' ' + row.name + ` ${(bytes / 1024).toFixed(1)} KB`);
    console.log('materials', JSON.stringify(json.materials));
    console.log('nodes', JSON.stringify(json.nodes));
    for (const [i, mesh] of json.meshes.entries()) for (const primitive of mesh.primitives) {
      const p = accessor(primitive.attributes.POSITION), b = bounds(p);
      console.log(JSON.stringify({ mesh: i, name: mesh.name, mat: primitive.material, points: p.length / 3, min: b.min.map(n => +n.toFixed(4)), max: b.max.map(n => +n.toFixed(4)) }));
      for (const [ci, component] of components(source, primitive).entries()) {
        console.log(JSON.stringify({ component: ci, points: component.vertices.length, min: component.min.map(n => +n.toFixed(4)), max: component.max.map(n => +n.toFixed(4)), colors: component.colors }));
        if (process.argv.includes('--geometry') && ci < 4) {
          const unique = [...new Map(component.positions.reduce((out, _, k, p) => k % 3 ? out : [...out, [p.slice(k, k + 3).map(v => v.toFixed(6)).join(','), p.slice(k, k + 3)]], [])).values()];
          console.log('vertices', JSON.stringify(unique));
        }
      }
    }
  }
}
