import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const file of process.argv.slice(2)) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binStart = 20 + jsonLength + 8;
  const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
  const positions = primitives.map((p) => gltf.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const bounds = {
    min: [0, 1, 2].map((i) => Math.min(...positions.map((a) => a.min?.[i] ?? Infinity))),
    max: [0, 1, 2].map((i) => Math.max(...positions.map((a) => a.max?.[i] ?? -Infinity))),
  };
  const images = [];
  for (const image of gltf.images ?? []) {
    const v = gltf.bufferViews[image.bufferView];
    const metadata = await sharp(bytes.subarray(binStart + (v.byteOffset ?? 0), binStart + (v.byteOffset ?? 0) + v.byteLength)).metadata();
    images.push({ width: metadata.width, height: metadata.height });
  }
  const components = [];
  if (process.env.PARTS) for (const primitive of primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    const view = gltf.bufferViews[accessor.bufferView];
    const start = binStart + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const vertices = Array.from({ length: accessor.count }, (_, i) => [0, 1, 2].map((k) => bytes.readFloatLE(start + i * (view.byteStride ?? 12) + k * 4)));
    const parents = vertices.map((_, i) => i);
    const root = (i) => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const join = (a, b) => { parents[root(a)] = root(b); };
    const seen = new Map();
    vertices.forEach((v, i) => { const key = v.map((x) => x.toFixed(4)).join(','); if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i); });
    let indices = vertices.map((_, i) => i);
    if (primitive.indices !== undefined) {
      const a = gltf.accessors[primitive.indices], v = gltf.bufferViews[a.bufferView], s = binStart + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
      const width = a.componentType === 5125 ? 4 : 2;
      indices = Array.from({ length: a.count }, (_, i) => width === 4 ? bytes.readUInt32LE(s + i * width) : bytes.readUInt16LE(s + i * width));
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    vertices.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(v); });
    for (const values of groups.values()) {
      const lo = [0, 1, 2].map((k) => Math.min(...values.map((v) => v[k]))), hi = [0, 1, 2].map((k) => Math.max(...values.map((v) => v[k])));
      components.push({ material: primitive.material, center: lo.map((x, k) => +((x + hi[k]) / 2).toFixed(4)), size: lo.map((x, k) => +(hi[k] - x).toFixed(4)), points: values.length });
    }
  }
  console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textureCount: gltf.textures?.length ?? 0, images, bounds,
    materials: gltf.materials?.map((m) => m.name), ...(components.length ? { components } : {}),
    ...(process.env.DETAIL ? { nodes: gltf.nodes, geometry: gltf.meshes.map((m) => ({ name: m.name, primitives: m.primitives.map((p) => ({ material: gltf.materials?.[p.material]?.name, ...gltf.accessors[p.attributes.POSITION] })) })) } : {}),
  }, null, 2));
  if (file.includes('/refined/') && (points > 10000 || bytes.length > 450 * 1024 || images.length > 6 || images.some((m) => m.width > 512 || m.height > 512))) process.exitCode = 1;
}
