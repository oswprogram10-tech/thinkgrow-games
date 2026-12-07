import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINAL_DIR = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORTS = ['prop-edu-pollination-002', 'prop-edu-pollination-003'];

export function readGlb(path) {
  const data = readFileSync(path);
  let json, binary;
  for (let offset = 12; offset < data.length;) {
    const length = data.readUInt32LE(offset), type = data.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8', offset + 8, offset + 8 + length));
    if (type === 0x004e4942) binary = data.subarray(offset + 8, offset + 8 + length);
    offset += length + 8;
  }
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const divisor = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] || 1 : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes) / divisor));
  }
  return { json, accessor, bytes: data.length };
}

export function originalParts(short) {
  const glb = readGlb(`${ORIGINAL_DIR}/${short}.glb`), parts = [];
  for (const primitive of glb.json.meshes.flatMap(m => m.primitives)) {
    const P = glb.accessor(primitive.attributes.POSITION);
    const N = glb.accessor(primitive.attributes.NORMAL);
    const C = glb.accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : glb.accessor(primitive.indices).flat();
    const parent = P.map((_, i) => i), seen = new Map();
    const root = x => parent[x] === x ? x : (parent[x] = root(parent[x]));
    const join = (a, b) => { a = root(a); b = root(b); if (a !== b) parent[a] = b; };
    for (let i = 0; i < P.length; i++) {
      const key = [...P[i].map(v => v.toFixed(6)), ...C[i].map(v => v.toFixed(4))].join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const key = root(I[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...I.slice(i, i + 3));
    }
    for (const indices of groups.values()) {
      const vertices = [...new Set(indices)];
      const min = [0, 1, 2].map(k => Math.min(...vertices.map(i => P[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...vertices.map(i => P[i][k])));
      const raw = C[vertices[0]].slice();
      const material = glb.json.materials[primitive.material], pbr = material.pbrMetallicRoughness;
      const base = pbr.baseColorFactor || [1, 1, 1, 1];
      const color = raw.map((v, k) => v * base[k]);
      parts.push({ P, N, C, indices, vertices, min, max, color, metal: pbr.metallicFactor || 0,
        material: material.name, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
  }
  return parts;
}

function rounded(v) { return Array.isArray(v) ? v.map(rounded) : +v.toFixed(5); }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--audit') {
    const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
    for (const short of SHORTS) {
      const glb = readGlb(`${refined}/ew3d-${short}-v1.glb`);
      const primitives = glb.json.meshes.flatMap(m => m.primitives);
      const positions = primitives.flatMap(p => glb.accessor(p.attributes.POSITION));
      const keys = new Set(positions.map(p => p.map(v => v.toFixed(6)).join(',')));
      const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
      const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
      const educational = originalParts(short).filter(p => p.material === 'EduLearningDetails' &&
        !(Math.abs(p.size[0] - 0.012) < 1e-5 && Math.abs(p.size[1] - 0.065) < 1e-5));
      const missing = educational.flatMap(p => p.vertices.map(i => p.P[i]))
        .filter(p => !keys.has(p.map(v => v.toFixed(6)).join(','))).length;
      const materials = glb.json.materials.filter(m => m.name.includes(' source '));
      const colourErrors = materials.filter(m => {
        const original = originalParts(short).find(p => m.name === `${p.material} source ${p.color.map(v => v.toFixed(6)).join(',')}`);
        if (!original) return true;
        const factor = original.metal > 0.3 ? 1 - original.metal : 1;
        return original.color.some((v, i) => Math.abs(m.pbrMetallicRoughness.baseColorFactor[i] - v * (i < 3 ? factor : 1)) > 1e-7);
      }).length;
      const textures = glb.json.textures?.length || 0;
      const report = { short, bytes: glb.bytes, KB: +(glb.bytes / 1024).toFixed(1), points: positions.length,
        textures, size: rounded([max[0] - min[0], max[2] - min[2], max[1] - min[1]]),
        min: rounded(min), max: rounded(max), missingLessonVertices: missing, colourErrors };
      console.log(JSON.stringify(report));
      if (glb.bytes > 300000 || positions.length > 6000 || textures > 6 || missing || colourErrors) process.exitCode = 1;
    }
  } else {
  for (const short of SHORTS) {
    const parts = originalParts(short);
    console.log(short);
    for (const [index, p] of parts.entries()) console.log(JSON.stringify({ index, material: p.material, metal: p.metal,
      color: rounded(p.color), size: rounded(p.size), center: rounded(p.center), triangles: p.indices.length / 3,
      uniquePositions: new Set(p.vertices.map(i => p.P[i].map(v => v.toFixed(6)).join(','))).size }));
  }
  }
}
