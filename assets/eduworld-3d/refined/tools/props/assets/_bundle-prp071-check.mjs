// Read-only geometry, source-finish and embedded-texture audit for this bundle.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SOURCES } from './_bundle-prp071-materials.mjs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(ROOT + 'oc/runs/prp071/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function readGlb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  return { bytes, json, bin: bytes.subarray(28 + length) };
}
function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const width = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * width) + k * bytes;
    let value = a.componentType === 5126 ? glb.bin.readFloatLE(at) :
      a.componentType === 5121 ? glb.bin.readUInt8(at) : a.componentType === 5123 ? glb.bin.readUInt16LE(at) : glb.bin.readUInt32LE(at);
    if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    return value;
  }));
}
function check(ok, message) { if (!ok) throw new Error(message); }

const hashes = [];
for (const row of rows) {
  const source = readGlb(ROOT + 'refine/orig-bld/' + row.short + '.glb');
  const finish = source.json.meshes.flatMap(m => m.primitives).flatMap(p => {
    const factor = source.json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    return accessor(source, p.attributes.COLOR_0).map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
  });
  const colours = [...new Set(finish.map(c => c.map(v => v.toFixed(5)).join(',')))];
  for (const key of ['wood', 'ivory']) check(colours.includes(SOURCES[row.short][key].map(v => v.toFixed(5)).join(',')), `${row.short}: original ${key} colour changed`);

  const glb = readGlb(REFINED + 'ew3d-' + row.short + '.glb');
  const primitives = glb.json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + glb.json.accessors[p.attributes.POSITION].count, 0);
  const positions = primitives.flatMap(p => accessor(glb, p.attributes.POSITION));
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const catalog = [row.w, row.d, row.h];
  check(size.every((v, k) => Math.abs(v - catalog[k]) < 0.00001), `${row.short}: catalog size is off`);
  check(Math.abs(min[1]) < 0.000001 && Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001, `${row.short}: floor/centering is off`);
  check(points <= 6000, `${row.short}: ${points} points exceeds 6000`);
  check(glb.bytes.length <= 300000, `${row.short}: ${glb.bytes.length} bytes exceeds 300 KB`);
  check((glb.json.textures?.length || 0) <= 6, `${row.short}: texture budget exceeded`);
  check(glb.json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), `${row.short}: transparent material`);
  const images = glb.json.images.map(image => {
    const view = glb.json.bufferViews[image.bufferView];
    return createHash('sha256').update(glb.bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex');
  });
  hashes.push(images);
  console.log(`${row.name}: ${(glb.bytes.length / 1024).toFixed(1)} KB (${glb.bytes.length} bytes), ${points} points, ${images.length} textures`);
  console.log(`  ${size.map(v => v.toFixed(4)).join(' x ')} (catalog ${catalog.join(' x ')}), floor at ${min[1].toFixed(4)}, centered x/z`);
  console.log(`  Original linear finishes: ${colours.join(' / ')}`);
}
check(hashes.every(h => h.every((v, i) => v === hashes[0][i])), 'Textures are not reused identically across the bundle');
console.log('PASS: all six embedded textures are identical across the three variants; all budgets and exact bounds pass.');
