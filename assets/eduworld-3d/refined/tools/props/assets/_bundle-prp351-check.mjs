import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ORIGINALS, SHORTS, accessorValues, bounds, readGlb, sourceParts } from './_bundle-prp351-source.mjs';

const OUTPUT = new URL('../../../', import.meta.url);
const catalog = [[1.1, 0.7, 0.49], [1.1, 0.7, 0.7213]];
const vertexKey = (p) => p.map((v) => v.toFixed(7)).join(',');
const triangleKey = (points) => points.map(vertexKey).sort().join('|');
const colorKey = (color) => color.map((v) => v.toFixed(6)).join(',');
const atlasHashes = [];

for (const [model, short] of SHORTS.entries()) {
  const file = new URL(`ew3d-${short}-v1.glb`, OUTPUT);
  const original = readGlb(`${ORIGINALS}/${short}.glb`), output = readGlb(file);
  const { json } = output;
  const primitives = json.meshes.flatMap((m) => m.primitives);
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  const allPositions = primitives.flatMap((p) => accessorValues(output, p.attributes.POSITION));
  const box = bounds(allPositions), size = [box.size[0], box.size[2], box.size[1]];
  const triangleSet = new Map();
  for (const primitive of primitives) {
    const P = accessorValues(output, primitive.attributes.POSITION);
    const N = accessorValues(output, primitive.attributes.NORMAL);
    const I = accessorValues(output, primitive.indices).flat();
    const material = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    for (let i = 0; i < I.length; i += 3) {
      const key = `${triangleKey(I.slice(i, i + 3).map((j) => P[j]))}#${colorKey(material)}`;
      triangleSet.set(key, (triangleSet.get(key) || 0) + 1);
    }
    for (const i of I) assert(i < P.length, `${short}: invalid geometry index`);
    for (const normal of N) assert(Math.abs(Math.hypot(...normal) - 1) < 0.001, `${short}: invalid surface normal`);
  }
  let sourceLessonTriangles = 0;
  for (const part of sourceParts(original)) {
    const metallic = part.sourceMaterial.pbrMetallicRoughness?.metallicFactor || 0;
    const factor = metallic > 0.3 ? 1 - metallic : 1;
    const expected = part.color.map((v, k) => k < 3 ? v * factor : v);
    assert(json.materials.some((m) => m.pbrMetallicRoughness.baseColorFactor.every((v, k) => Math.abs(v - expected[k]) < 1e-6)), `${short}: missing original part colour`);
    if (part.material === 0 || (part.material === 1 && part.max[1] < 0.26)) continue;
    for (let i = 0; i < part.indices.length; i += 3) {
      const key = `${triangleKey(part.indices.slice(i, i + 3).map((j) => part.positions[j]))}#${colorKey(expected)}`;
      assert(triangleSet.get(key) > 0, `${short}: original lesson triangle or its face colour changed`);
      triangleSet.set(key, triangleSet.get(key) - 1);
      sourceLessonTriangles++;
    }
  }
  assert(points <= 6000, `${short}: ${points} points > 6000`);
  assert(output.bytes <= 300000, `${short}: ${output.bytes} bytes > 300000`);
  assert((json.textures?.length || 0) <= 6, `${short}: too many textures`);
  // Catalog heights are rounded to four decimal places; original vertices are
  // retained rather than moving the lesson by the 0.015 mm rounding difference.
  size.forEach((v, axis) => assert(Math.abs(v - catalog[model][axis]) < 0.00005, `${short}: incorrect catalog axis ${axis}`));
  assert(Math.abs(box.min[1]) < 1e-7, `${short}: not on floor`);
  assert(Math.abs(box.center[0]) < 1e-7 && Math.abs(box.center[2]) < 1e-7, `${short}: not centered`);
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView];
    const bytes = output.binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    assert(image.mimeType === 'image/png' && bytes.readUInt32BE(16) <= 512 && bytes.readUInt32BE(20) <= 512, `${short}: oversize texture`);
    atlasHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  console.log(JSON.stringify({ short, bytes: output.bytes, KB: +(output.bytes / 1024).toFixed(2), points,
    textures: json.textures?.length || 0, size: size.map((v) => +v.toFixed(7)), floor: box.min[1],
    centerXZ: [box.center[0], box.center[2]], originalLessonTrianglesPreserved: sourceLessonTriangles,
    limits: 'PASS (6000 points / 300000 bytes / 6 textures)' }));
}
assert(new Set(atlasHashes).size === 1, 'Label atlas is not reused across bundle');
console.log('PASS: exact original lesson triangles, original material colours, centered footprints, shared label texture, and all budgets.');
