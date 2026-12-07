import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld190';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
}
export function readGlb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, 20 + length)), bin: bytes.subarray(28 + length), bytes };
}
export function accessor(data, index) {
  const a = data.json.accessors[index], view = data.json.bufferViews[a.bufferView];
  const channels = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const divisor = a.normalized ? { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] || 1 : 1;
  return Array.from({ length: a.count * channels }, (_, i) => data.bin[read](
    (view.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / channels) * (view.byteStride || channels * size) + i % channels * size,
  ) / divisor);
}
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], positions[i]);
    max[i % 3] = Math.max(max[i % 3], positions[i]);
  }
  return { min, max };
}
export const center = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
export const dimensions = p => p.box.max.map((v, k) => v - p.box.min[k]);

// Join triangles only at equal positions and colours. This recovers the original separate fixtures
// while retaining every roof triangle, wall, pane, canopy and its original thickness.
export function pieces(data) {
  for (const node of data.json.nodes) {
    if (node.rotation || node.scale || node.matrix || node.translation?.some(v => v !== 0)) throw Error('Unexpected source transform');
  }
  const out = [];
  for (const mesh of data.json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(data, primitive.attributes.POSITION);
    const normals = accessor(data, primitive.attributes.NORMAL);
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => 1) : accessor(data, primitive.attributes.COLOR_0);
    const channels = colors.length / (positions.length / 3);
    const indices = primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(data, primitive.indices);
    const parent = Array.from({ length: indices.length / 3 }, (_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (let t = 0; t < parent.length; t++) for (let k = 0; k < 3; k++) {
      const i = indices[t * 3 + k];
      const key = [...positions.slice(i * 3, i * 3 + 3), ...colors.slice(i * channels, i * channels + channels)].map(v => v.toFixed(6)).join(',');
      if (seen.has(key)) parent[root(t)] = root(seen.get(key)); else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parent.length; t++) {
      const r = root(t);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...indices.slice(t * 3, t * 3 + 3));
    }
    for (const group of groups.values()) {
      const p = { sourceMaterial: primitive.material, sourceColor: colors.slice(group[0] * channels, group[0] * channels + channels), positions: [], normals: [], uvs: [], indices: [] };
      const vertices = new Map();
      for (const i of group) {
        const pos = positions.slice(i * 3, i * 3 + 3), n = normals.slice(i * 3, i * 3 + 3);
        const key = [...pos, ...n].map(v => v.toFixed(6)).join(',');
        if (!vertices.has(key)) {
          vertices.set(key, p.positions.length / 3);
          p.positions.push(...pos); p.normals.push(...n); p.uvs.push(0, 0);
        }
        p.indices.push(vertices.get(key));
      }
      p.box = bounds(p.positions); p.sourceIndex = out.length; out.push(p);
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--inspect') {
    for (const row of rows()) {
      const data = readGlb(`${ORIGINALS}/${row.short}.glb`);
      console.log('\n' + row.short, JSON.stringify(data.json.materials));
      console.log('nodes', JSON.stringify(data.json.nodes));
      for (const p of pieces(data)) console.log(p.sourceIndex, 'mat', p.sourceMaterial, 'rgb', p.sourceColor.map(v => +v.toFixed(5)), 'center', center(p).map(v => +v.toFixed(4)), 'size', dimensions(p).map(v => +v.toFixed(4)), 'points', p.positions.length / 3);
    }
  } else if (process.argv[2] === '--audit') {
    const sharp = (await import('sharp')).default, shared = new Map();
    for (const row of rows()) {
      const data = readGlb(`${REFINED}/${row.path.split('/').pop()}`);
      const primitives = data.json.meshes.flatMap(m => m.primitives);
      const points = primitives.reduce((sum, p) => sum + data.json.accessors[p.attributes.POSITION].count, 0);
      const positions = primitives.flatMap(p => accessor(data, p.attributes.POSITION));
      const b = bounds(positions), size = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
      const error = Math.max(...size.map((v, k) => Math.abs(v - [row.w, row.d, row.h][k])), Math.abs(b.min[1]), Math.abs(b.min[0] + b.max[0]), Math.abs(b.min[2] + b.max[2]));
      const textures = data.json.textures?.length || 0;
      const doorPrimitive = primitives.find(p => data.json.materials[p.material].name.includes('door enamel'));
      const doorPositions = accessor(data, doorPrimitive.attributes.POSITION), doorNormals = accessor(data, doorPrimitive.attributes.NORMAL);
      const customs = row.short.includes('-10-'), width = customs ? .65 : .72, height = customs ? 1.60 : 1.40;
      let doorError = 0;
      for (const sx of [-1, 1]) for (const sy of [0, 1]) {
        const expected = [row.entrance.x + sx * width / 2, .18 + sy * height, row.entrance.z];
        let distance = Infinity;
        for (let i = 0; i < doorPositions.length; i += 3) if (doorNormals[i + 2] > .99) distance = Math.min(distance, Math.hypot(...expected.map((v, k) => v - doorPositions[i + k])));
        doorError = Math.max(doorError, distance);
      }
      const imageSizes = [];
      for (let i = 0; i < (data.json.images || []).length; i++) {
        const v = data.json.bufferViews[data.json.images[i].bufferView];
        const bytes = data.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
        const metadata = await sharp(bytes).metadata();
        imageSizes.push(`${metadata.width}x${metadata.height}`);
        if (Math.max(metadata.width, metadata.height) > (i === 0 ? 512 : 256)) process.exitCode = 1;
        if (i > 0) {
          const hash = createHash('sha256').update(bytes).digest('hex');
          if (shared.has(i) && shared.get(i) !== hash) throw Error('Bundle texture was not shared');
          shared.set(i, hash);
        }
      }
      const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${row.short}.json`, 'utf8'))[row.id];
      if (manifest.file !== row.path.split('/').pop() || manifest.path !== row.path || manifest.role !== 'building') throw Error('Incorrect building manifest');
      console.log(`${row.short}: ${(data.bytes.length / 1024).toFixed(1)} KB; ${points} points; ${textures} textures (${imageSizes.join(', ')}); size ${size.map(v => v.toFixed(5)).join(' x ')}; floor ${b.min[1].toFixed(5)}; centred/size error ${error.toExponential(2)}; entrance error ${doorError.toExponential(2)}`);
      if (points > 10000 || data.bytes.length > 450 * 1024 || textures > 6 || error > 0.00002 || doorError > .00002) process.exitCode = 1;
    }
  }
}
