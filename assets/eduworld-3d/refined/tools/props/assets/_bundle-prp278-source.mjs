import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const ROOT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const formats = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const axis = i % 3;
    min[axis] = Math.min(min[axis], positions[i]);
    max[axis] = Math.max(max[axis], positions[i]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function readGlb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  function accessor(id) {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView];
    const [size, method, denominator] = formats[a.componentType], width = widths[a.type];
    const stride = view.byteStride || width * size, start = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => bin[method](start + i * stride + k * size) / (a.normalized ? denominator : 1)));
  }
  return { bytes, json, accessor };
}

export function readOriginal(short) {
  const { json, accessor } = readGlb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  const components = [];
  for (const node of json.nodes.filter(n => n.mesh !== undefined)) {
    if (node.rotation || node.scale || node.matrix || node.translation?.some(v => v !== 0)) throw Error(`Transformed original ${short}: inspect before using`);
    for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = accessor(primitive.attributes.POSITION), indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
      const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
      const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
      const parent = positions.map((_, i) => i), welded = new Map();
      const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
      positions.forEach((p, i) => {
        const key = p.map(v => Math.round(v * 1e6)).join(',');
        if (welded.has(key)) parent[i] = find(welded.get(key)); else welded.set(key, i);
      });
      for (let i = 0; i < indices.length; i += 3) {
        parent[find(indices[i + 1])] = find(indices[i]);
        parent[find(indices[i + 2])] = find(indices[i]);
      }
      const groups = new Map();
      positions.forEach((p, i) => {
        const root = find(i);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(i);
      });
      for (const used of groups.values()) {
        const P = used.flatMap(i => positions[i]), histogram = new Map();
        for (const i of used) {
          const key = colors[i].slice(0, 3).map((v, k) => (v * factor[k]).toFixed(7)).join(',');
          histogram.set(key, (histogram.get(key) || 0) + 1);
        }
        const dominant = [...histogram].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
        components.push({ index: components.length, node: node.name, material: primitive.material, count: used.length, box: bounds(P), color: dominant, histogram: [...histogram] });
      }
    }
  }
  const box = bounds(components.flatMap(c => [c.box.min, c.box.max].flat()));
  return { json, components, box };
}

export function rows() {
  return readFileSync(`${SCRATCH}/oc/runs/prp278/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let sharedImages;
  for (const row of rows()) {
    if (process.argv[2] === '--audit') {
      const { json, bytes, accessor } = readGlb(`${ROOT}/${basename(row.path)}`);
      const primitives = json.meshes.flatMap(mesh => mesh.primitives), positions = primitives.flatMap(p => accessor(p.attributes.POSITION).flat());
      const box = bounds(positions), points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
      const textures = json.textures?.length || 0, size = [box.size[0], box.size[2], box.size[1]], expected = [row.w, row.d, row.h];
      const exact = size.every((v, k) => Math.abs(v - expected[k]) < 1e-6) && Math.abs(box.min[1]) < 1e-7 && Math.abs(box.center[0]) < 1e-7 && Math.abs(box.center[2]) < 1e-7;
      const palette = readOriginal(row.short).components.flatMap(c => c.histogram.map(([key]) => key.split(',').map(Number)));
      const ownSourceColors = json.materials.every(m => palette.some(c => c.every((v, k) => Math.abs(v - m.pbrMetallicRoughness.baseColorFactor[k]) < 1e-6)));
      const offset = 28 + bytes.readUInt32LE(12);
      const images = (json.images || []).map(image => {
        const view = json.bufferViews[image.bufferView], start = offset + (view.byteOffset || 0);
        return createHash('sha256').update(bytes.subarray(start, start + view.byteLength)).digest('hex');
      });
      sharedImages ||= images;
      const texturesReused = JSON.stringify(images) === JSON.stringify(sharedImages);
      const manifest = JSON.parse(readFileSync(`${ROOT}/manifest/asset-${row.short}.json`, 'utf8'))[row.id];
      const manifestValid = manifest.file === basename(row.path) && manifest.path === row.path;
      const validGeometry = positions.every(Number.isFinite) && primitives.every(p => {
        const count = json.accessors[p.attributes.POSITION].count;
        return accessor(p.indices).flat().every(i => Number.isInteger(i) && i >= 0 && i < count) && ['NORMAL', 'TEXCOORD_0', 'COLOR_0'].every(key => json.accessors[p.attributes[key]].count === count);
      });
      const ok = exact && points <= 6000 && bytes.length <= 300000 && textures <= 6 && ownSourceColors && texturesReused && manifestValid && validGeometry;
      console.log(JSON.stringify({ short: row.short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures, size, min: box.min, max: box.max, exact, ownSourceColors, texturesReused, manifestValid, validGeometry, ok }));
      if (!ok) process.exitCode = 1;
    } else {
      const source = readOriginal(row.short);
      console.log(JSON.stringify({ short: row.short, box: source.box, materials: source.json.materials, nodes: source.json.nodes }));
      for (const c of source.components) console.log(JSON.stringify({ index: c.index, center: c.box.center, size: c.box.size, histogram: c.histogram }));
      if (process.argv[2] === '--profile' && row.short.endsWith('001')) {
        const glb = readGlb(`${SCRATCH}/refine/orig-bld/${row.short}.glb`), profile = new Map();
        for (const p of glb.json.meshes.flatMap(m => m.primitives)) {
          const P = glb.accessor(p.attributes.POSITION), C = glb.accessor(p.attributes.COLOR_0);
          P.forEach(([x, y, z], i) => {
            const key = [Math.hypot(x, z).toFixed(6), y.toFixed(6), C[i].slice(0, 3).map(v => v.toFixed(5)).join(',')].join('|');
            profile.set(key, (profile.get(key) || 0) + 1);
          });
        }
        console.log('circular repeated profile', [...profile].filter(([_, n]) => n >= 24));
      }
    }
  }
}
