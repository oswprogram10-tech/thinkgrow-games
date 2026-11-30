import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const paths = process.argv.slice(2);
for (const path of paths) {
  const data = readFileSync(path);
  const length = data.readUInt32LE(12);
  const doc = JSON.parse(data.subarray(20, 20 + length).toString());
  const accessors = new Set(doc.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)));
  const points = [...accessors].reduce((sum, index) => sum + doc.accessors[index].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...[...accessors].map(i => doc.accessors[i].min[k])));
  const max = [0, 1, 2].map(k => Math.max(...[...accessors].map(i => doc.accessors[i].max[k])));
  console.log(JSON.stringify({ path, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
    textures: doc.textures?.length || 0, min, max, size: [0, 2, 1].map(k => +(max[k] - min[k]).toFixed(3)) }, null, 2));
  const binStart = 20 + length + 8;
  if (path.endsWith('ew3d-bld-cul-cinemastudio-001-v1.glb')) {
    const images = [];
    for (const image of doc.images || []) {
      const view = doc.bufferViews[image.bufferView];
      const metadata = await sharp(data.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength)).metadata();
      images.push([metadata.width, metadata.height]);
    }
    console.log('Embedded texture dimensions:', JSON.stringify(images));
    if (points > 10000 || data.length > 450 * 1024 || images.length > 6) throw Error('Town budget exceeded');
    if (images.some(([w, h], i) => (i === 4 ? w > 512 || h > 512 : w > 256 || h > 256))) throw Error('Texture size exceeded');
  } else {
    console.log(JSON.stringify({ nodes: doc.nodes, meshes: doc.meshes.map(m => ({ name: m.name, primitives: m.primitives.map(p => ({
      material: doc.materials[p.material]?.name, points: doc.accessors[p.attributes.POSITION].count,
      min: doc.accessors[p.attributes.POSITION].min, max: doc.accessors[p.attributes.POSITION].max,
    })) })) }, null, 2));
    const values = index => {
      const a = doc.accessors[index], view = doc.bufferViews[a.bufferView];
      const width = { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
      const size = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
      const out = [];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
        const off = binStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * width) + k * size;
        out.push(a.componentType === 5126 ? data.readFloatLE(off) : size === 4 ? data.readUInt32LE(off) : size === 2 ? data.readUInt16LE(off) : data[off]);
      }
      return out;
    };
    for (const mesh of doc.meshes) for (const primitive of mesh.primitives) {
      const positions = values(primitive.attributes.POSITION), indices = primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : values(primitive.indices);
      const parent = [], lookup = new Map(), vertex = [];
      const root = x => parent[x] === x ? x : (parent[x] = root(parent[x]));
      for (let i = 0; i < positions.length; i += 3) {
        const key = positions.slice(i, i + 3).map(v => v.toFixed(4)).join(',');
        if (!lookup.has(key)) { const n = parent.length; parent.push(n); lookup.set(key, n); }
        vertex.push(lookup.get(key));
      }
      for (let i = 0; i < indices.length; i += 3) {
        const a = root(vertex[indices[i]]);
        parent[root(vertex[indices[i + 1]])] = a;
        parent[root(vertex[indices[i + 2]])] = a;
      }
      const groups = new Map();
      for (let i = 0; i < positions.length / 3; i++) {
        const key = root(vertex[i]);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(positions.slice(i * 3, i * 3 + 3));
      }
      console.log('Connected source parts,', doc.materials[primitive.material]?.name);
      for (const group of groups.values()) {
        const min = [0, 1, 2].map(k => Math.min(...group.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...group.map(p => p[k])));
        console.log(JSON.stringify({ points: group.length, min: min.map(v => +v.toFixed(3)), max: max.map(v => +v.toFixed(3)) }));
      }
    }
  }
}
