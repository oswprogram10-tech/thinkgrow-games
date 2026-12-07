// Read-only audit of this bundle's final files and original lesson geometry.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';
import { loadOriginal, bounds } from './_bundle-prp312-source.mjs';
import { BASES, srgbLinear } from './_bundle-prp312-surfaces.mjs';

const triangleKey = (vertices) => vertices.map((p) => p.map((v) => Math.round(v * 1e5)).join(',')).sort().join(';');
let commonTextures;
for (let variant = 1; variant <= 3; variant++) {
  const row = assetRow(`model:ew3d-prop-edu-watershed-00${variant}`);
  const file = new URL(`../../../ew3d-prop-edu-watershed-00${variant}-v1.glb`, import.meta.url);
  const body = readFileSync(file), length = body.readUInt32LE(12);
  const json = JSON.parse(body.subarray(20, 20 + length)), bin = body.subarray(28 + length);
  const read = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
    assert([5123, 5125, 5126].includes(a.componentType));
    const bytes = a.componentType === 5123 ? 2 : 4;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
      return a.componentType === 5126 ? bin.readFloatLE(at) : a.componentType === 5123 ? bin.readUInt16LE(at) : bin.readUInt32LE(at);
    }));
  };
  const primitives = json.meshes.flatMap((m) => m.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const positionData = primitives.map((p) => read(p.attributes.POSITION));
  const b = bounds(positionData.flat(2)), size = b.min.map((v, k) => b.max[k] - v);
  assert(points <= 6000, `${row.short}: ${points} points`);
  assert(body.length <= 300000, `${row.short}: ${body.length} bytes`);
  assert((json.textures?.length || 0) <= 6, `${row.short}: too many textures`);
  for (const [k, target] of [row.w, row.h, row.d].entries()) {
    assert(Math.abs(size[k] - target) < 1e-6, `${row.short}: dimension ${k} ${size[k]} vs ${target}`);
    assert(Math.abs(k === 1 ? b.min[k] : (b.min[k] + b.max[k]) / 2) < 1e-7, `${row.short}: origin ${k}`);
  }
  for (const p of primitives) {
    const normals = read(p.attributes.NORMAL);
    assert(normals.every((n) => n.every(Number.isFinite) && Math.abs(Math.hypot(...n) - 1) < 1e-5));
    const indices = read(p.indices).flat(), count = json.accessors[p.attributes.POSITION].count;
    assert(indices.every((i) => i >= 0 && i < count));
  }

  const original = loadOriginal(row), sourceSize = original.box.min.map((v, k) => original.box.max[k] - v);
  const scale = [row.w, row.h, row.d].map((v, k) => v / sourceSize[k]);
  const mapPoint = (p) => p.map((v, k) => (v - (k === 1 ? original.box.min[k] : (original.box.min[k] + original.box.max[k]) / 2)) * scale[k]);
  for (const role of ['terrain', 'water', 'trunks', 'foliage']) {
    const group = original.roles[role], materialIndex = json.materials.findIndex((m) => m.name === `Watershed ${role} — original colour`);
    const p = primitives.find((p) => p.material === materialIndex), P = read(p.attributes.POSITION), I = read(p.indices).flat();
    const expected = group.triangles.map((tri) => triangleKey(tri.map((v) => mapPoint(v.p)))).sort();
    const actual = [];
    for (let i = 0; i < I.length; i += 3) actual.push(triangleKey(I.slice(i, i + 3).map((index) => P[index])));
    assert.deepEqual(actual.sort(), expected, `${row.short}: changed ${role} geometry`);
  }
  for (const group of Object.values(original.roles)) {
    const material = json.materials.find((m) => m.name === `Watershed ${group.name} — original colour`).pbrMetallicRoughness;
    const mask = BASES[material.baseColorTexture.index];
    for (let k = 0; k < 3; k++) {
      const actual = material.baseColorFactor[k] * srgbLinear(mask[k]);
      const expected = group.color[k] * (group.metallic > 0.3 ? 1 - group.metallic : 1);
      assert(Math.abs(actual - expected) < 1e-7, `${row.short}: colour changed on ${group.name}`);
    }
  }
  const hashes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(data).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (commonTextures) assert.deepEqual(hashes, commonTextures, 'Bundle textures must be shared');
  else commonTextures = hashes;
  console.log(`${row.short}: ${(body.length / 1024).toFixed(1)} KB (${body.length} bytes), ${points} points, ${json.textures.length} shared textures; ${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}, floor ${b.min[1].toFixed(4)}; lesson geometry and original colours verified.`);
}
