import { readFileSync } from 'node:fs';
import sharp from 'sharp';

// Read-only geometry and texture audit for this building and its original.
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const c = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 4; k++) c[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
  }
  return c;
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, ...t, 1];
}
const fmt = (a) => a.map((v) => v.toFixed(3)).join(', ');
for (const file of process.argv.slice(2).filter((arg) => !arg.startsWith('--'))) {
  const b = readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const bin = 28 + b.readUInt32LE(12), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const points = (j.meshes || []).flatMap((m) => m.primitives).reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
  const bounds = [];
  function visit(index, parent = identity) {
    const node = j.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of j.meshes[node.mesh].primitives) {
      const a = j.accessors[primitive.attributes.POSITION], v = j.bufferViews[a.bufferView];
      const pmin = [Infinity, Infinity, Infinity], pmax = [-Infinity, -Infinity, -Infinity], coordinates = [];
      if (a.componentType !== 5126) throw Error('Expected float POSITION');
      for (let i = 0; i < a.count; i++) {
        const offset = bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12);
        const p = [0, 1, 2].map((k) => b.readFloatLE(offset + 4 * k));
        const world = [0, 1, 2].map((k) => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
        if (!world.every(Number.isFinite)) throw Error('Non-finite POSITION');
        coordinates.push(world);
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], world[k]); max[k] = Math.max(max[k], world[k]);
          pmin[k] = Math.min(pmin[k], world[k]); pmax[k] = Math.max(pmax[k], world[k]);
        }
      }
      bounds.push(`${node.name || j.meshes[node.mesh].name || index} / ${j.materials?.[primitive.material]?.name || primitive.material}: ${a.count} points [${fmt(pmin)}] -> [${fmt(pmax)}]`);
      if (process.argv.includes('--components')) {
        const parent = Array.from({ length: a.count }, (_, i) => i), welded = new Map();
        const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
        const union = (a, b) => { parent[root(a)] = root(b); };
        coordinates.forEach((p, i) => {
          const key = p.map((v) => v.toFixed(5)).join(',');
          if (welded.has(key)) union(i, welded.get(key)); else welded.set(key, i);
        });
        const ia = primitive.indices !== undefined ? j.accessors[primitive.indices] : null;
        const iv = ia ? j.bufferViews[ia.bufferView] : null;
        const ind = (i) => !ia ? i : b[ia.componentType === 5125 ? 'readUInt32LE' : 'readUInt16LE'](bin + (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * (ia.componentType === 5125 ? 4 : 2));
        for (let i = 0; i < (ia?.count || a.count); i += 3) { union(ind(i), ind(i + 1)); union(ind(i), ind(i + 2)); }
        const groups = new Map();
        coordinates.forEach((p, i) => {
          const key = root(i), group = groups.get(key) || { min: [...p], max: [...p] };
          for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], p[k]); group.max[k] = Math.max(group.max[k], p[k]); }
          groups.set(key, group);
        });
        for (const { min, max } of groups.values()) bounds.push(`  component [${fmt(min)}] -> [${fmt(max)}]`);
      }
    }
    for (const child of node.children || []) visit(child, m);
  }
  for (const index of j.scenes[j.scene || 0].nodes) visit(index);
  const images = await Promise.all((j.images || []).map(async (img) => {
    const view = j.bufferViews[img.bufferView];
    const data = b.subarray(bin + (view.byteOffset || 0), bin + (view.byteOffset || 0) + view.byteLength);
    const info = await sharp(data).metadata();
    return `${info.width}x${info.height}`;
  }));
  console.log(file);
  console.log(JSON.stringify({ bytes: b.length, KB: +(b.length / 1024).toFixed(2), points, textures: j.textures?.length || 0, images,
    size: { w: +(max[0] - min[0]).toFixed(3), d: +(max[2] - min[2]).toFixed(3), h: +(max[1] - min[1]).toFixed(3) }, min, max }));
  if (process.argv.includes('--details') || process.argv.includes('--components')) console.log(bounds.join('\n'));
  if (file.includes('/refined/ew3d-bld-trn-roundhouse-001-')) {
    if (points > 10000 || b.length > 450 * 1024 || images.length > 6 || (j.textures?.length || 0) > 6) throw Error('Building exceeds budget');
    if (Math.abs(min[1]) > .00001 || Math.abs(max[0] + min[0]) > .001 || Math.abs(max[2] + min[2]) > .001) throw Error('Building is not grounded and centered');
    for (const [k, target] of [5.2, 5.86, 4.8].entries()) {
      if (Math.abs(max[k] - min[k] - target) > .00001) throw Error('Building does not match the exact catalogue size');
    }
    images.forEach((image, i) => {
      const [width, height] = image.split('x').map(Number);
      if (width > 256 || height > 256) {
        if (i !== 5 || width > 512 || height > 256) throw Error('Oversized texture outside the dedicated signboard');
      }
    });
    if ((j.materials || []).some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Building glazing must be opaque');
    console.log('PASS: exact catalogue bounds, centered footprint, y=0, point/file/texture budgets, opaque glazing.');
  }
}
