import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const SHORTS = [91, 92, 93, 94].map(n => `fac-mf-0${n}-v1`);

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  const bin = data.subarray(28 + length);
  const read = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [method, bytes] = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
    const values = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      let n = bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || bytes * width) + k * bytes);
      if (a.normalized && a.componentType !== 5126) n /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
      values.push(n);
    }
    return values;
  };
  return { json, read, bytes: data.length };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]);
    max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

// Keep every disconnected original solid and weld only identical face vertices.
// In particular, this keeps the open walls, thin frames, and roof forms intact.
export function sourceParts(short) {
  const { json, read } = readGlb(SOURCE + short + '.glb'), result = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some(n => n !== 0)) throw Error('Unexpected source transform');
    for (const primitive of json.meshes[node.mesh].primitives) {
      const P = read(primitive.attributes.POSITION), N = read(primitive.attributes.NORMAL);
      const C = read(primitive.attributes.COLOR_0), channels = json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      const indices = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : read(primitive.indices);
      const triangles = [], parent = [], owners = new Map();
      const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
      for (let t = 0; t < indices.length; t += 3) {
        const id = triangles.length, tri = indices.slice(t, t + 3);
        parent.push(id); triangles.push(tri);
        for (const v of tri) {
          const key = P.slice(v * 3, v * 3 + 3).map(n => n.toFixed(5)).join(',') + ':' + C.slice(v * channels, v * channels + channels).join(',');
          if (owners.has(key)) parent[root(id)] = root(owners.get(key));
          else owners.set(key, id);
        }
      }
      const groups = new Map();
      triangles.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
      for (const group of groups.values()) {
        const positions = [], normals = [], uvs = [], out = [], seen = new Map();
        for (const v of group) {
          const p = P.slice(v * 3, v * 3 + 3), n = N.slice(v * 3, v * 3 + 3), key = [...p, ...n].map(n => n.toFixed(6)).join(',');
          if (!seen.has(key)) {
            seen.set(key, positions.length / 3); positions.push(...p); normals.push(...n);
            const axis = Math.abs(n[1]) > 0.5 ? 1 : Math.abs(n[0]) > 0.5 ? 0 : 2;
            uvs.push((axis === 0 ? p[2] : p[0]) / 2, (axis === 1 ? p[2] : p[1]) / 2);
          }
          out.push(seen.get(key));
        }
        const source = json.materials[primitive.material];
        result.push({ positions, normals, uvs, indices: out, box: bounds(positions), originalColor: C.slice(group[0] * channels, group[0] * channels + channels), sourceMaterial: primitive.material, sourcePbr: source.pbrMetallicRoughness, sourceAlpha: source.alphaMode });
      }
    }
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    if (process.argv.includes('--parts')) {
      console.log(short);
      sourceParts(short).forEach((p, i) => console.log(i, 'mat', p.sourceMaterial, 'color', p.originalColor.map(n => n.toFixed(3)).join(','), 'points', p.positions.length / 3, 'box', JSON.stringify(p.box)));
    } else {
      const file = fileURLToPath(new URL(`../../../ew3d-${short}.glb`, import.meta.url));
      const { json, bytes, read } = readGlb(file);
      const primitives = json.meshes.flatMap(m => m.primitives);
      const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
      const b = bounds(primitives.flatMap(p => read(p.attributes.POSITION)));
      const dims = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
      console.log(JSON.stringify({ short, KB: +(bytes / 1024).toFixed(2), points, textures: json.textures?.length || 0, size: dims.map(n => n.toFixed(6)).join(' x '), bounds: b, pass: points <= 10000 && bytes <= 450 * 1024 && (json.textures?.length || 0) <= 6 }));
      if (points > 10000 || bytes > 450 * 1024 || (json.textures?.length || 0) > 6) process.exitCode = 1;
    }
  }
}
