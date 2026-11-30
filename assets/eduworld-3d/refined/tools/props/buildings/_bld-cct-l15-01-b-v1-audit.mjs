import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
const data = readFileSync(file);
if (data.readUInt32LE(0) !== 0x46546c67) throw Error('Expected GLB');
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const bin = data.subarray(28 + jsonLength);
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
const positions = (primitive) => {
  const a = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
  const offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || 12;
  return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map((k) => bin.readFloatLE(offset + i * stride + k * 4)));
};
const bounds = (points) => ({
  min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
  max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))),
});
const summary = {
  file, bytes: data.length, KB: +(data.length / 1024).toFixed(2),
  points: primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0),
  textures: gltf.textures?.length || 0,
  bounds: bounds(primitives.flatMap(positions)),
  opaque: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  images: [],
};
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView], offset = view.byteOffset || 0;
  const meta = await sharp(bin.subarray(offset, offset + view.byteLength)).metadata();
  summary.images.push({ width: meta.width, height: meta.height, format: meta.format });
}
if (process.argv.includes('--original')) {
  summary.nodes = gltf.nodes;
  summary.components = primitives.flatMap((p) => {
    const xyz = positions(p), parent = [], welded = new Map();
    xyz.forEach((point, i) => {
      const key = point.map((n) => n.toFixed(5)).join(',');
      parent.push(welded.get(key) ?? i); welded.set(key, parent[i]);
    });
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const ia = gltf.accessors[p.indices], iv = gltf.bufferViews[ia.bufferView];
    const io = (iv.byteOffset || 0) + (ia.byteOffset || 0), bytes = ia.componentType === 5125 ? 4 : 2;
    const at = (i) => bytes === 4 ? bin.readUInt32LE(io + bytes * i) : bin.readUInt16LE(io + bytes * i);
    for (let i = 0; i < ia.count; i += 3) {
      const a = root(at(i)); parent[root(at(i + 1))] = a; parent[root(at(i + 2))] = a;
    }
    const groups = new Map();
    xyz.forEach((point, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(point); });
    return [...groups.values()].map((points) => {
      const b = bounds(points), dims = b.max.map((n, i) => n - b.min[i]);
      return {
        material: gltf.materials[p.material]?.name || p.material,
        size: dims.map((n) => +n.toFixed(3)),
        center: b.max.map((n, i) => +((n + b.min[i]) / 2).toFixed(3)),
      };
    }).filter((c) => Math.max(...c.size) > 1);
  });
}
if (process.argv.includes('--check')) {
  const expected = [11.5808, 5.2683, 5.337];
  const dims = summary.bounds.max.map((n, k) => n - summary.bounds.min[k]);
  if (summary.points > 10000 || summary.bytes > 450 * 1024 || summary.textures > 6) throw Error('Town budget exceeded');
  if (!summary.opaque) throw Error('Glass must be opaque');
  if (summary.images.some((im) => Math.max(im.width, im.height) > 256 && !(im.width === 512 && im.height <= 256))) throw Error('Texture budget exceeded');
  if (dims.some((n, k) => Math.abs(n - expected[k]) > .001)) throw Error('Exact catalog dimensions failed');
  if (Math.abs(summary.bounds.min[1]) > .0001 || Math.abs(summary.bounds.min[0] + summary.bounds.max[0]) > .0001 || Math.abs(summary.bounds.min[2] + summary.bounds.max[2]) > .0001) throw Error('Center/floor failed');

  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  const { default: make } = await import('./bld-cct-l15-01-b-v1.mjs');
  const row = { w: expected[0], h: expected[1], d: expected[2], entrance: { x: -4.39232, z: 2.04781, nx: 0, nz: 1 } };
  reset();
  const { materials } = await make(row), parts = allParts(), connected = new Set();
  parts.forEach((p, i) => { if (p.box.min[1] < .005) connected.add(i); });
  const touching = (a, b) => [0, 1, 2].every((k) => a.min[k] <= b.max[k] + .008 && b.min[k] <= a.max[k] + .008);
  let progress = true;
  while (progress) {
    progress = false;
    parts.forEach((p, i) => {
      if (!connected.has(i) && [...connected].some((j) => touching(p.box, parts[j].box))) { connected.add(i); progress = true; }
    });
  }
  summary.geometry = {
    parts: parts.length, groundConnected: connected.size,
    unsupported: parts.flatMap((p, i) => connected.has(i) ? [] : [{ index: i, material: materials[p.material].name, bounds: p.box }]),
    entranceAtAnchor: parts.some((p) => p.decal && materials[p.material].name === 'Opaque reflected glass' &&
      p.positions.every((n, i) => i % 3 !== 2 || Math.abs(n - row.entrance.z) < .00001) &&
      Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < .00001),
    size: sizeCheck(row).line,
  };
  if (summary.geometry.unsupported.length || !summary.geometry.entranceAtAnchor) {
    console.log(JSON.stringify(summary, null, 2));
    throw Error('Support/entrance check failed');
  }
}
console.log(JSON.stringify(summary, null, 2));
