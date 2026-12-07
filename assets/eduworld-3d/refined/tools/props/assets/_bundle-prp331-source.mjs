import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(path) {
  const buffer = readFileSync(path);
  let json, bin;
  for (let at = 12; at < buffer.length;) {
    const length = buffer.readUInt32LE(at), type = buffer.readUInt32LE(at + 4);
    if (type === 0x4e4f534a) json = JSON.parse(buffer.subarray(at + 8, at + 8 + length).toString());
    if (type === 0x004e4942) bin = buffer.subarray(at + 8, at + 8 + length);
    at += 8 + length;
  }
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const formats = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5120: ['readInt8', 1] };
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], [read, size] = formats[a.componentType], width = components[a.type];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || width * size, out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) out.push(bin[read](start + i * stride + k * size));
    return out;
  }
  return { json, bin, accessor, bytes: buffer.length };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function source(short) { return readGlb(`${ORIGINALS}/${short}.glb`); }

export function originalParts(glb) {
  const parts = [];
  glb.json.meshes.forEach(mesh => mesh.primitives.forEach(primitive => {
    const positions = glb.accessor(primitive.attributes.POSITION), normals = glb.accessor(primitive.attributes.NORMAL);
    const colors = glb.accessor(primitive.attributes.COLOR_0), ca = glb.json.accessors[primitive.attributes.COLOR_0];
    const colorWidth = ca.type === 'VEC4' ? 4 : 3;
    const factor = ca.normalized ? (ca.componentType === 5121 ? 255 : 65535) : 1;
    const count = positions.length / 3, parent = Array.from({ length: count }, (_, i) => i), seen = new Map();
    const indices = primitive.indices === undefined ? Array.from({ length: count }, (_, i) => i) : glb.accessor(primitive.indices);
    function root(n) { while (parent[n] !== n) { parent[n] = parent[parent[n]]; n = parent[n]; } return n; }
    function join(a, b) { parent[root(a)] = root(b); }
    for (let i = 0; i < count; i++) {
      const key = positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(6)).join(',') + ':' + colors.slice(i * colorWidth, i * colorWidth + 3).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    for (const group of groups.values()) {
      const unique = [...new Set(group)], lookup = new Map(unique.map((v, i) => [v, i]));
      const p = unique.flatMap(i => positions.slice(i * 3, i * 3 + 3));
      parts.push({ material: primitive.material, color: colors.slice(unique[0] * colorWidth, unique[0] * colorWidth + 3).map(v => v / factor), positions: p, normals: unique.flatMap(i => normals.slice(i * 3, i * 3 + 3)), indices: group.map(i => lookup.get(i)), ...bounds(p) });
    }
  }));
  return parts;
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--audit')) {
  let sharedTextureHashes;
  for (const suffix of ['001', '002', '003']) {
    const path = fileURLToPath(new URL(`../../../ew3d-prop-edu-marinedebris-${suffix}-v1.glb`, import.meta.url));
    const glb = readGlb(path), { json } = glb;
    let points = 0, positions = [];
    const triangles = new Set();
    const triangleKey = (p, indices) => indices.map(i => p.slice(i * 3, i * 3 + 3).map(v => v.toFixed(5)).join(',')).sort().join('/');
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      points += json.accessors[p.attributes.POSITION].count;
      const local = glb.accessor(p.attributes.POSITION), indices = glb.accessor(p.indices);
      positions.push(...local);
      for (let i = 0; i < indices.length; i += 3) triangles.add(triangleKey(local, indices.slice(i, i + 3)));
    }
    const b = bounds(positions), textures = json.textures?.length || 0;
    const textureHashes = json.images.map(image => {
      const v = json.bufferViews[image.bufferView], start = v.byteOffset || 0;
      return createHash('sha256').update(glb.bin.subarray(start, start + v.byteLength)).digest('hex');
    });
    sharedTextureHashes ??= textureHashes;
    const sharedTextures = JSON.stringify(textureHashes) === JSON.stringify(sharedTextureHashes);
    let missingOriginalLessonTriangles = 0, lessonTriangles = 0;
    const original = source(`prop-edu-marinedebris-${suffix}`);
    const originalPartsList = originalParts(original);
    for (const p of originalPartsList.filter(p => p.positions.length / 3 !== 36)) {
      for (let i = 0; i < p.indices.length; i += 3) {
        lessonTriangles++;
        if (!triangles.has(triangleKey(p.positions, p.indices.slice(i, i + 3)))) missingOriginalLessonTriangles++;
      }
    }
    const missingOriginalColors = originalPartsList.filter(part => {
      const src = original.json.materials[part.material].pbrMetallicRoughness;
      const scale = src.metallicFactor > 0.3 ? 1 - src.metallicFactor : 1;
      const expected = part.color.map((v, k) => v * (src.baseColorFactor?.[k] ?? 1) * scale);
      return !json.materials.some(m => expected.every((v, k) => Math.abs(m.pbrMetallicRoughness.baseColorFactor[k] - v) < 1e-6));
    }).length;
    const target = [1.1, { '001': 0.517, '002': 0.605, '003': 0.965 }[suffix], 0.75];
    const exactSize = b.size.every((v, k) => Math.abs(v - target[k]) < 1e-6) && Math.abs(b.min[1]) < 1e-6 && Math.abs(b.center[0]) < 1e-6 && Math.abs(b.center[2]) < 1e-6;
    const pass = points <= 6000 && glb.bytes <= 300000 && textures <= 6 && sharedTextures && exactSize && !missingOriginalLessonTriangles && !missingOriginalColors;
    console.log(JSON.stringify({ model: suffix, bytes: glb.bytes, KB: +(glb.bytes / 1024).toFixed(2), points, textures, bounds: b, exactSize, sharedTextures, lessonTriangles, missingOriginalLessonTriangles, missingOriginalColors, pass }));
    if (!pass) process.exitCode = 1;
  }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const suffix of ['001', '002', '003']) {
    const short = `prop-edu-marinedebris-${suffix}`, glb = source(short), { json, accessor } = glb;
    console.log('\n' + short);
    console.log('materials', JSON.stringify(json.materials));
    console.log('nodes', JSON.stringify(json.nodes));
    json.meshes.forEach((mesh, mi) => mesh.primitives.forEach((p, pi) => {
      const b = bounds(accessor(p.attributes.POSITION));
      const round = a => a.map(v => +v.toFixed(5));
      console.log(JSON.stringify({ mesh: mi, primitive: pi, name: mesh.name, material: p.material, count: json.accessors[p.attributes.POSITION].count, center: round(b.center), size: round(b.size), min: round(b.min), max: round(b.max) }));
    }));
    originalParts(glb).forEach((p, i) => console.log(JSON.stringify({ part: i, mat: p.material, color: p.color.map(v => +v.toFixed(5)), count: p.positions.length / 3, center: p.center.map(v => +v.toFixed(5)), size: p.size.map(v => +v.toFixed(5)) })));
  }
}
