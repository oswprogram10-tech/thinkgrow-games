import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((v, k) => v + a[k * 4 + r] * b[c * 4 + k], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2*y*y - 2*z*z)*s[0], (2*x*y + 2*z*w)*s[0], (2*x*z - 2*y*w)*s[0], 0,
    (2*x*y - 2*z*w)*s[1], (1 - 2*x*x - 2*z*z)*s[1], (2*y*z + 2*x*w)*s[1], 0,
    (2*x*z + 2*y*w)*s[2], (2*y*z - 2*x*w)*s[2], (1 - 2*x*x - 2*y*y)*s[2], 0, ...t, 1];
}
export const point = (m, p, vector = false) => [0, 1, 2].map(k => m[k]*p[0] + m[4+k]*p[1] + m[8+k]*p[2] + (vector ? 0 : m[12+k]));
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i+k]); max[k] = Math.max(max[k], positions[i+k]);
  }
  return { min, max, size: max.map((v, k) => v-min[k]), center: max.map((v, k) => (v+min[k])/2) };
}
export function readGlb(path) {
  const bytes = readFileSync(path);
  let gltf, bin;
  for (let offset = 12; offset < bytes.length;) {
    const n = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset+4);
    if (type === 0x4e4f534a) gltf = JSON.parse(bytes.subarray(offset+8, offset+8+n).toString());
    if (type === 0x004e4942) bin = bytes.subarray(offset+8, offset+8+n);
    offset += 8+n;
  }
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, n = sizes[a.type];
    const readers = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1] };
    const [reader, width] = readers[a.componentType], stride = v.byteStride || n*width;
    const scale = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] || 1 : 1;
    return Array.from({ length: a.count*n }, (_, i) => bin[reader]((v.byteOffset||0)+(a.byteOffset||0)+Math.floor(i/n)*stride+(i%n)*width)/scale);
  }
  const parts = [];
  function visit(index, parent = IDENTITY) {
    const node = gltf.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const [pi, p] of gltf.meshes[node.mesh].primitives.entries()) {
      const source = accessor(p.attributes.POSITION), positions = [];
      for (let i = 0; i < source.length; i += 3) positions.push(...point(world, source.slice(i, i+3)));
      const sourceNormals = p.attributes.NORMAL === undefined ? source.map(() => 0) : accessor(p.attributes.NORMAL), normals = [];
      for (let i = 0; i < sourceNormals.length; i += 3) {
        const normal = point(world, sourceNormals.slice(i, i+3), true), length = Math.hypot(...normal)||1;
        normals.push(...normal.map(v => v/length));
      }
      const colors = p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0);
      parts.push({ name: node.name || gltf.meshes[node.mesh].name || `mesh-${node.mesh}-${pi}`, material: p.material,
        colors, colorSize: p.attributes.COLOR_0 === undefined ? 0 : gltf.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3,
        positions, normals, uvs: p.attributes.TEXCOORD_0 === undefined ? positions.flatMap((_, i) => i%3 === 0 ? [0, 0] : []) : accessor(p.attributes.TEXCOORD_0),
        indices: p.indices === undefined ? Array.from({ length: positions.length/3 }, (_, i) => i) : accessor(p.indices),
        box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const node of gltf.scenes[gltf.scene || 0].nodes) visit(node);
  return { gltf, bin, bytes: bytes.length, parts, bounds: bounds(parts.flatMap(p => p.positions)), accessor };
}
export function components(model) {
  const result = [];
  for (const part of model.parts) {
    const byVertex = new Map(), triangles = [];
    for (let i = 0; i < part.indices.length; i += 3) {
      const vertices = part.indices.slice(i, i+3), index = triangles.length;
      const color = part.colors ? part.colors.slice(vertices[0]*part.colorSize, vertices[0]*part.colorSize+part.colorSize) : [1, 1, 1, 1];
      const keys = vertices.map(v => `${color.map(c => c.toFixed(4))}|${part.positions.slice(v*3, v*3+3).map(c => c.toFixed(5))}`);
      triangles.push({ vertices, color, keys });
      for (const key of keys) { if (!byVertex.has(key)) byVertex.set(key, []); byVertex.get(key).push(index); }
    }
    const seen = new Set();
    for (let i = 0; i < triangles.length; i++) {
      if (seen.has(i)) continue;
      const queue = [i], selected = []; seen.add(i);
      while (queue.length) {
        const at = queue.pop(), triangle = triangles[at]; selected.push(triangle);
        for (const key of triangle.keys) for (const neighbor of byVertex.get(key)) if (!seen.has(neighbor)) { seen.add(neighbor); queue.push(neighbor); }
      }
      const map = new Map(), positions = [], normals = [], uvs = [], indices = [];
      for (const triangle of selected) for (const v of triangle.vertices) {
        if (!map.has(v)) { map.set(v, positions.length/3); positions.push(...part.positions.slice(v*3, v*3+3)); normals.push(...part.normals.slice(v*3, v*3+3)); uvs.push(...part.uvs.slice(v*2, v*2+2)); }
        indices.push(map.get(v));
      }
      result.push({ material: part.material, color: triangles[i].color, positions, normals, uvs, indices, box: bounds(positions) });
    }
  }
  return result;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), detailed = args.includes('--components'), audit = args.includes('--audit');
  for (const arg of args.filter(a => !a.startsWith('--'))) {
    const path = arg.startsWith('/') ? arg : `${ORIGINALS}${arg}.glb`, model = readGlb(path);
    const round = a => a.map(v => +v.toFixed(5));
    if (audit) {
      const accessors = new Set(model.gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
      const points = [...accessors].reduce((n, a) => n+model.gltf.accessors[a].count, 0);
      const textures = model.gltf.textures?.length || 0, textureSizes = [];
      for (const image of model.gltf.images || []) {
        const view = model.gltf.bufferViews[image.bufferView], start = view.byteOffset || 0;
        const metadata = await sharp(model.bin.subarray(start, start+view.byteLength)).metadata();
        textureSizes.push([metadata.width, metadata.height]);
      }
      const short = model.gltf.nodes.find(n => n.name?.startsWith('prop-edu-probability-'))?.name;
      const catalog = { 'prop-edu-probability-001': [0.7919, 1.2, 0.6701], 'prop-edu-probability-002': [1.0179, 0.5325, 0.75], 'prop-edu-probability-003': [1.1, 0.9379, 0.6368] }[short];
      const exactSize = !!catalog && catalog.every((v, k) => Math.abs(v-model.bounds.size[k]) < 1e-6);
      const centeredAndGrounded = Math.abs(model.bounds.min[1]) < 1e-7 && [0, 2].every(k => Math.abs(model.bounds.center[k]) < 1e-7);
      const original = short ? readGlb(`${ORIGINALS}${short}.glb`) : null;
      const sourceColorsRetained = !!original && components(original).every(p => {
        const pbr = original.gltf.materials[p.material].pbrMetallicRoughness, metallic = pbr.metallicFactor || 0;
        const color = p.color.slice(0, 3).map((v, k) => v*(pbr.baseColorFactor?.[k] ?? 1)*(metallic > 0.3 ? 1-metallic : 1));
        return model.gltf.materials.some(m => m.name.startsWith('Original-') && color.every((v, k) => Math.abs(v-m.pbrMetallicRoughness.baseColorFactor[k]) < 1e-7));
      });
      const valid = points <= 6000 && model.bytes <= 300*1024 && textures <= 6 && textureSizes.every(s => s.every(n => n <= 512));
      console.log(JSON.stringify({ path, bytes: model.bytes, KB: +(model.bytes/1024).toFixed(2), points, textures, textureSizes,
        size: { w: model.bounds.size[0], d: model.bounds.size[2], h: model.bounds.size[1] },
        floor: model.bounds.min[1], center: [model.bounds.center[0], model.bounds.center[2]], budgetsPassed: valid,
        exactSize, centeredAndGrounded, sourceColorsRetained }));
      if (!valid || !exactSize || !centeredAndGrounded || !sourceColorsRetained) process.exitCode = 1;
      continue;
    }
    console.log(JSON.stringify({ path, KB: +(model.bytes/1024).toFixed(2), bounds: model.bounds,
      points: model.parts.reduce((n, p) => n+p.positions.length/3, 0), textures: (model.gltf.textures || []).length,
      materials: model.gltf.materials, parts: model.parts.map(p => ({ name: p.name, material: p.material,
        points: p.positions.length/3, center: round(p.box.center), size: round(p.box.size) })) }, null, 2));
    if (detailed) components(model).forEach((p, i) => console.log(JSON.stringify({ i, material: p.material, color: round(p.color), points: p.positions.length/3, center: round(p.box.center), size: round(p.box.size) })));
  }
}
