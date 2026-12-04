// Read the supplied landmark geometry so every shard, rake, diagrid and antenna
// keeps its original location, thickness and silhouette.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const SHORTS = [9, 10, 11, 12].map((n) => `landmark-sky-${String(n).padStart(2, '0')}-v1`);

export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  P.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  return { min, max };
}

export function readGlb(file) {
  const bytes = readFileSync(file);
  let json, bin;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.subarray(at, at + length));
    if (type === 0x004e4942) bin = bytes.subarray(at, at + length);
    at += length;
  }
  return { bytes, json, bin };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [method, size, maximum] = {
    5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535],
    5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1],
  }[a.componentType];
  return Array.from({ length: a.count * width }, (_, i) => glb.bin[method](
    (view.byteOffset || 0) + (a.byteOffset || 0)
    + Math.floor(i / width) * (view.byteStride || size * width) + i % width * size,
  ) / (a.normalized ? maximum : 1));
}

export function originalParts(short) {
  const glb = readGlb(SOURCE + short + '.glb'), { json } = glb, out = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some((v) => v !== 0)) throw Error('Unexpected landmark transform');
    for (const primitive of json.meshes[node.mesh].primitives) {
      const P = accessor(glb, primitive.attributes.POSITION), N = accessor(glb, primitive.attributes.NORMAL);
      const C = accessor(glb, primitive.attributes.COLOR_0);
      const channels = json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      const I = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(glb, primitive.indices);
      const tris = [], parent = [], owner = new Map();
      const root = (i) => parent[i] === i ? i : parent[i] = root(parent[i]);
      for (let i = 0; i < I.length; i += 3) {
        const id = tris.length, tri = I.slice(i, i + 3);
        tris.push(tri); parent.push(id);
        for (const v of tri) {
          const key = [...P.slice(v * 3, v * 3 + 3), ...C.slice(v * channels, (v + 1) * channels)].map((x) => x.toFixed(5)).join(',');
          if (owner.has(key)) parent[root(id)] = root(owner.get(key));
          else owner.set(key, id);
        }
      }
      const groups = new Map();
      tris.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
      for (const group of groups.values()) {
        const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
        for (const v of group) {
          const p = P.slice(v * 3, v * 3 + 3), n = N.slice(v * 3, v * 3 + 3);
          const key = [...p, ...n].map((x) => x.toFixed(6)).join(',');
          if (!seen.has(key)) {
            seen.set(key, positions.length / 3); positions.push(...p); normals.push(...n);
            uvs.push(p[0], p[1]);
          }
          indices.push(seen.get(key));
        }
        const source = json.materials[primitive.material];
        out.push({ positions, normals, uvs, indices, box: bounds(positions),
          originalColor: C.slice(group[0] * channels, (group[0] + 1) * channels),
          sourceMaterial: primitive.material, sourcePbr: source.pbrMetallicRoughness || {}, sourceAlpha: source.alphaMode });
      }
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    const parts = originalParts(short);
    console.log(short, 'components', parts.length, 'points', parts.reduce((s, p) => s + p.positions.length / 3, 0));
    const groups = new Map();
    parts.forEach((p, i) => {
      const key = `${p.sourceMaterial} ${p.originalColor.slice(0, 3).map((v) => v.toFixed(4))} pts=${p.positions.length / 3}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ i, min: p.box.min.map((v) => +v.toFixed(4)), max: p.box.max.map((v) => +v.toFixed(4)) });
    });
    for (const [key, components] of groups) console.log(key, 'n=' + components.length, JSON.stringify(components.length > 10 ? [...components.slice(0, 5), ...components.slice(-3)] : components));
  }
}
