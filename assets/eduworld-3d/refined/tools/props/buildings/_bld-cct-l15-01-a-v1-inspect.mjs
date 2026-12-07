import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
const data = readFileSync(file);
if (data.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const bin = data.subarray(28 + jsonLength);
const primitives = gltf.meshes.flatMap((m) => m.primitives);
const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
const images = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  if (view) {
    const meta = await sharp(bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
    images.push({ width: meta.width, height: meta.height, format: meta.format });
  }
}
const summary = {
  file, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
  textures: gltf.textures?.length || 0, images,
  bounds: {
    min: [0, 1, 2].map((k) => Math.min(...primitives.map((p) => gltf.accessors[p.attributes.POSITION].min?.[k] ?? 0))),
    max: [0, 1, 2].map((k) => Math.max(...primitives.map((p) => gltf.accessors[p.attributes.POSITION].max?.[k] ?? 0))),
  },
  opaque: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
};
if (process.argv.includes('--contacts')) {
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  const { default: make } = await import('./bld-cct-l15-01-a-v1.mjs');
  const row = { w: 10.84, d: 5.1532, h: 3.78, entrance: { x: -4.136, z: 2.33662, nx: 0, nz: 1 } };
  reset();
  const { materials } = await make(row);
  const parts = allParts(), connected = new Set();
  parts.forEach((p, i) => { if (p.box.min[1] < .005) connected.add(i); });
  const touching = (a, b) => [0, 1, 2].every((k) => a.min[k] <= b.max[k] + .008 && b.min[k] <= a.max[k] + .008);
  let progress = true;
  while (progress) {
    progress = false;
    for (let i = 0; i < parts.length; i++) {
      if (connected.has(i)) continue;
      if ([...connected].some((j) => touching(parts[i].box, parts[j].box))) { connected.add(i); progress = true; }
    }
  }
  const unsupported = parts.flatMap((p, index) => connected.has(index) ? [] : [{
    index, material: materials[p.material].name, bounds: p.box,
  }]);
  const entranceGlass = parts.some((p) => p.material === 2 && p.decal &&
    p.positions.every((n, i) => i % 3 !== 2 || Math.abs(n - row.entrance.z) < .00001) &&
    Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < .00001);
  summary.geometry = { parts: parts.length, groundConnected: connected.size, unsupported, entranceGlass, size: sizeCheck(row).line };
  if (unsupported.length || !entranceGlass) throw new Error(JSON.stringify(summary.geometry, null, 2));
}
if (process.argv.includes('--detail')) {
  summary.nodes = gltf.nodes;
  summary.primitives = gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => ({
    mesh: mesh.name, material: gltf.materials[p.material]?.name,
    color: gltf.materials[p.material]?.pbrMetallicRoughness?.baseColorFactor,
    points: gltf.accessors[p.attributes.POSITION].count,
    min: gltf.accessors[p.attributes.POSITION].min,
    max: gltf.accessors[p.attributes.POSITION].max,
  })));
}
if (process.argv.includes('--parts')) {
  summary.largeBoxParts = primitives.flatMap((p) => {
    const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12, result = [];
    for (let first = 0; first + 24 <= a.count; first += 24) {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = first; i < first + 24; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE(offset + stride * i + 4 * k);
        lo[k] = Math.min(lo[k], value); hi[k] = Math.max(hi[k], value);
      }
      const size = hi.map((x, k) => x - lo[k]);
      if (Math.max(...size) > 1) result.push({
        mat: p.material,
        center: hi.map((x, k) => +((x + lo[k]) / 2).toFixed(3)),
        size: size.map((x) => +x.toFixed(3)),
      });
    }
    return result;
  });
}
if (process.argv.includes('--components')) {
  summary.components = primitives.flatMap((p) => {
    const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
    const positions = [], parent = [], welded = new Map();
    for (let i = 0; i < a.count; i++) {
      const xyz = [0, 1, 2].map((k) => bin.readFloatLE(offset + stride * i + k * 4));
      positions.push(xyz);
      const key = xyz.map((x) => x.toFixed(5)).join(',');
      parent.push(welded.get(key) ?? i); welded.set(key, parent[i]);
    }
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const ia = gltf.accessors[p.indices], iv = gltf.bufferViews[ia.bufferView], io = (iv.byteOffset || 0) + (ia.byteOffset || 0);
    const bytes = ia.componentType === 5125 ? 4 : 2;
    const at = (i) => bytes === 4 ? bin.readUInt32LE(io + i * bytes) : bin.readUInt16LE(io + i * bytes);
    for (let i = 0; i < ia.count; i += 3) { const r = root(at(i)); parent[root(at(i + 1))] = r; parent[root(at(i + 2))] = r; }
    const groups = new Map();
    positions.forEach((xyz, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(xyz); });
    return [...groups.values()].map((pos) => {
      const lo = [0, 1, 2].map((k) => Math.min(...pos.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pos.map((p) => p[k])));
      return { mat: p.material, size: hi.map((x, k) => +(x - lo[k]).toFixed(3)), center: hi.map((x, k) => +((x + lo[k]) / 2).toFixed(3)) };
    }).filter((c) => Math.max(...c.size) > 1);
  });
}
console.log(JSON.stringify(summary, null, 2));
if (process.argv.includes('--check')) {
  if (points > 10000 || data.length > 450 * 1024 || summary.textures > 6 || !summary.opaque) throw new Error('Town building budget/opacity failed');
  if (images.some((i) => i.width > 512 || i.height > 512)) throw new Error('Texture dimensions failed');
  const dims = summary.bounds.max.map((n, i) => n - summary.bounds.min[i]);
  if (Math.abs(dims[0] - 10.84) > .001 || Math.abs(dims[1] - 3.78) > .001 || Math.abs(dims[2] - 5.1532) > .001 || Math.abs(summary.bounds.min[1]) > .0001) throw new Error('Exact bounds failed');
}
