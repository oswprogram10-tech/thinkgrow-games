import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2] ?? new URL('../../../ew3d-bld-cct-l02-01-b-v1.glb', import.meta.url);
const data = readFileSync(file);
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const binary = data.subarray(28 + jsonLength);
const positionIds = new Set(gltf.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
const points = [...positionIds].reduce((n, id) => n + gltf.accessors[id].count, 0);
const dims = await Promise.all((gltf.images ?? []).map(async (image) => {
  const view = gltf.bufferViews[image.bufferView];
  const meta = await sharp(binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)).metadata();
  return [meta.width, meta.height];
}));
console.log(JSON.stringify({
  file: String(file), bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
  textures: gltf.textures?.length ?? 0, textureDimensions: dims,
  bounds: {
    min: [0, 1, 2].map((k) => Math.min(...[...positionIds].map((id) => gltf.accessors[id].min[k]))),
    max: [0, 1, 2].map((k) => Math.max(...[...positionIds].map((id) => gltf.accessors[id].max[k]))),
  },
}, null, 2));

if (process.argv.includes('--components')) {
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const a = gltf.accessors[primitive.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    const positions = Array.from({ length: a.count }, (_, i) => [0, 1, 2].map((k) =>
      binary.readFloatLE((v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? 12) + k * 4)));
    const ia = gltf.accessors[primitive.indices], iv = gltf.bufferViews[ia.bufferView];
    const width = { 5121: 1, 5123: 2, 5125: 4 }[ia.componentType];
    const index = (i) => binary.readUIntLE((iv.byteOffset ?? 0) + (ia.byteOffset ?? 0) + i * width, width);
    const parent = Array.from({ length: a.count }, (_, i) => i);
    const root = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    const locations = new Map();
    positions.forEach((p, i) => {
      const key = p.map((n) => n.toFixed(4)).join(',');
      if (locations.has(key)) join(i, locations.get(key));
      else locations.set(key, i);
    });
    for (let i = 0; i < ia.count; i += 3) {
      join(index(i), index(i + 1)); join(index(i + 1), index(i + 2));
    }
    const groups = new Map();
    positions.forEach((p, i) => {
      const id = root(i);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(p);
    });
    const parts = [...groups.values()].map((ps) => {
      const min = [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k])));
      const max = [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k])));
      return { count: ps.length, min, max, volume: min.reduce((s, n, k) => s * (max[k] - n), 1) };
    }).filter((p) => p.volume > 0.06).sort((a, b) => b.volume - a.volume);
    console.log(gltf.materials[primitive.material].name, JSON.stringify(parts, null, 2));
  }
}

if (!process.argv.includes('--components') && (points > 10000 || data.length > 450 * 1024 || dims.length > 6)) {
  throw Error('Town building budget exceeded');
}
