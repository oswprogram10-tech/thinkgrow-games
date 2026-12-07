import { readFileSync } from 'node:fs';

export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/a160-cobra-001-v1.glb';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

// The cobra source has identity mesh transforms and stores its actual colours in
// COLOR_0, multiplied by white material factors. Read both on every build.
export function readGlb(file = ORIGINAL) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  let doc, binary;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), kind = bytes.readUInt32LE(at + 4);
    const chunk = bytes.subarray(at + 8, at + 8 + length);
    if (kind === 0x4e4f534a) doc = JSON.parse(chunk.toString('utf8'));
    if (kind === 0x004e4942) binary = chunk;
    at += length + 8;
  }
  const accessor = (index) => {
    const a = doc.accessors[index], view = doc.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [size, method, divisor] = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] }[a.componentType];
    const out = [], start = (view.byteOffset || 0) + (a.byteOffset || 0);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      const value = binary[method](start + i * (view.byteStride || width * size) + k * size);
      out.push(a.normalized ? value / divisor : value);
    }
    return out;
  };
  const primitives = doc.meshes.flatMap((m) => m.primitives.map((p) => {
    const positions = accessor(p.attributes.POSITION), raw = p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0);
    const width = raw && (doc.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3);
    const factor = doc.materials[p.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const colors = Array.from({ length: positions.length }, (_, i) => (raw ? raw[Math.floor(i / 3) * width + i % 3] : 1) * factor[i % 3]);
    return { material: p.material, positions, colors, indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(p.indices), box: bounds(positions) };
  }));
  return { bytes: bytes.length, doc, binary, accessor, primitives, box: bounds(primitives.flatMap((p) => p.positions)) };
}

export function components(source) {
  const count = source.positions.length / 3, parent = Array.from({ length: count }, (_, i) => i), seen = new Map();
  const root = (i) => { while (i !== parent[i]) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const join = (a, b) => { parent[root(a)] = root(b); };
  for (let i = 0; i < count; i++) {
    const key = source.positions.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 1e6)).join(',');
    if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
  }
  for (let i = 0; i < source.indices.length; i += 3) {
    join(source.indices[i], source.indices[i + 1]); join(source.indices[i], source.indices[i + 2]);
  }
  const groups = new Map();
  for (let i = 0; i < count; i++) { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); }
  return [...groups.values()].map((ids) => {
    const remap = new Map(ids.map((id, i) => [id, i])), positions = ids.flatMap((id) => source.positions.slice(id * 3, id * 3 + 3));
    return { positions, colors: ids.flatMap((id) => source.colors.slice(id * 3, id * 3 + 3)),
      indices: source.indices.filter((id) => remap.has(id)).map((id) => remap.get(id)), box: bounds(positions) };
  });
}
