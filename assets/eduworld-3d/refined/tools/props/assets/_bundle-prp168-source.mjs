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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const { json, bytes, accessor } = glb(`${ORIGINALS}/${row.short}.glb`);
    console.log('\n' + row.short + ' ' + row.name + ` ${(bytes / 1024).toFixed(1)} KB`);
    console.log('materials', JSON.stringify(json.materials));
    console.log('nodes', JSON.stringify(json.nodes));
    for (const [i, mesh] of json.meshes.entries()) for (const primitive of mesh.primitives) {
      const p = accessor(primitive.attributes.POSITION), b = bounds(p);
      console.log(JSON.stringify({ mesh: i, name: mesh.name, mat: primitive.material, points: p.length / 3, min: b.min.map(n => +n.toFixed(4)), max: b.max.map(n => +n.toFixed(4)) }));
    }
  }
}
