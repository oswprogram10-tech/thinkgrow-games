import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('Pass the GLB to audit.');
const bytes = readFileSync(file);
if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected a GLB.');
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const col = Math.floor(i / 4), row = i % 4;
    return [0, 1, 2, 3].reduce((v, k) => v + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function local(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale || [1, 1, 1];
  const [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2*y*y - 2*z*z)*sx, (2*x*y + 2*w*z)*sx, (2*x*z - 2*w*y)*sx, 0,
    (2*x*y - 2*w*z)*sy, (1 - 2*x*x - 2*z*z)*sy, (2*y*z + 2*w*x)*sy, 0,
    (2*x*z + 2*w*y)*sz, (2*y*z - 2*w*x)*sz, (1 - 2*x*x - 2*y*y)*sz, 0, tx, ty, tz, 1];
}
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], pieces = [];
function visit(id, parent) {
  const n = gltf.nodes[id], matrix = multiply(parent, local(n));
  if (n.mesh !== undefined) for (const p of gltf.meshes[n.mesh].primitives) {
    const a = gltf.accessors[p.attributes.POSITION], lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 8; k++) {
      const v = [0, 1, 2].map((axis) => k & (1 << axis) ? a.max[axis] : a.min[axis]);
      for (let axis = 0; axis < 3; axis++) {
        const q = matrix[axis]*v[0] + matrix[4+axis]*v[1] + matrix[8+axis]*v[2] + matrix[12+axis];
        min[axis] = Math.min(min[axis], q); max[axis] = Math.max(max[axis], q);
        lo[axis] = Math.min(lo[axis], q); hi[axis] = Math.max(hi[axis], q);
      }
    }
    pieces.push({ name: n.name || gltf.meshes[n.mesh].name, material: gltf.materials?.[p.material]?.name,
      points: a.count, min: lo.map(v => +v.toFixed(3)), max: hi.map(v => +v.toFixed(3)) });
  }
  for (const c of n.children || []) visit(c, matrix);
}
for (const root of gltf.scenes[gltf.scene || 0].nodes) visit(root, identity);
const sizes = (gltf.images || []).map((im) => {
  const b = gltf.bufferViews[im.bufferView];
  const jsonSize = bytes.readUInt32LE(12), binStart = 20 + jsonSize + 8;
  const image = bytes.subarray(binStart + (b.byteOffset || 0), binStart + (b.byteOffset || 0) + b.byteLength);
  if (im.mimeType === 'image/png') return [image.readUInt32BE(16), image.readUInt32BE(20)];
  let i = 2;
  while (i < image.length) {
    if (image[i] !== 255) { i++; continue; }
    const marker = image[i + 1], len = image.readUInt16BE(i + 2);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) return [image.readUInt16BE(i + 7), image.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  return null;
});
console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  textures: (gltf.textures || []).length, imageSizes: sizes,
  min: min.map(v => +v.toFixed(5)), max: max.map(v => +v.toFixed(5)),
  size: { w: +(max[0] - min[0]).toFixed(5), d: +(max[2] - min[2]).toFixed(5), h: +(max[1] - min[1]).toFixed(5) },
  opaque: gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  ...(process.argv.includes('--pieces') ? { pieces } : {}),
}, null, 2));
if (process.argv.includes('--strict')) {
  if (points > 10000 || bytes.length > 450 * 1024 || (gltf.textures || []).length > 6) throw new Error('Town budget exceeded.');
  if (Math.abs(min[0] + 2.6) > 0.002 || Math.abs(max[0] - 2.6) > 0.002 ||
      Math.abs(min[2] + 2.4) > 0.002 || Math.abs(max[2] - 2.4) > 0.002 ||
      Math.abs(min[1]) > 0.002 || Math.abs(max[1] - 5.82) > 0.002) throw new Error('Catalog bounds do not match.');
  if (sizes.some(([w, h]) => w > 512 || h > 512)) throw new Error('Oversize texture.');
  console.log('PASS: town budgets, centered catalog bounds, ground plane, texture limits.');
}
