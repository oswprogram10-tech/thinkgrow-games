// Model-specific inspection of the final files and their construction, not a
// change to the shared build or kit. Fails on an incorrect budget or placement.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { reset, allParts } from '../../kit.mjs';
import make from './_bundle-bld093.mjs';
import { SHORTS, readGlb, sourceParts } from './_bundle-bld093-source.mjs';

const near = (a, b) => Math.abs(a - b) < 2e-5;
const span = b => b.max.map((v, k) => v - b.min[k]);
const sameShape = (a, b) => a.positions.length === b.positions.length && a.positions.every((v, i) => v === b.positions[i]);
let shared;
for (const short of SHORTS) {
  const row = buildingRow('model:ew3d-' + short);
  const file = fileURLToPath(new URL('../../../ew3d-' + short + '.glb', import.meta.url));
  const { bytes, json } = readGlb(file), length = bytes.readUInt32LE(12), binary = bytes.subarray(28 + length);
  const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  assert(points <= 10000 && bytes.length <= 450 * 1024, short + ' budget');
  assert((json.textures?.length || 0) <= 6, short + ' texture count');
  assert(near(max[0] - min[0], row.w) && near(max[2] - min[2], row.d) && near(max[1] - min[1], row.h), short + ' exact size');
  assert(near(min[1], 0) && near(max[0] + min[0], 0) && near(max[2] + min[2], 0), short + ' origin');
  const hashes = [];
  for (const image of json.images) {
    assert(image.bufferView !== undefined && !image.uri);
    const view = json.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(data).metadata();
    assert(metadata.width <= 256 && metadata.height <= 256, short + ' texture resolution');
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (shared) assert.deepEqual(hashes, shared, 'Bundle textures must be reused'); else shared = hashes;
  reset();
  const result = await make(row), parts = allParts();
  assert.equal(result.bake.strength, .15);
  const leaf = parts.find(p => {
    const s = span(p.box);
    return near(s[0], .72) && near(s[1], 1.44) && near(s[2], .06) &&
      near((p.box.min[0] + p.box.max[0]) / 2, row.entrance.x) && near(p.box.max[2], row.entrance.z);
  });
  assert(leaf && row.entrance.nx === 0 && row.entrance.nz === 1, short + ' entrance');
  let preserved = 0;
  for (const source of sourceParts(row)) {
    const [r, g] = source.color, s = span(source.box);
    const roof = source.sourceMaterial === 1 && r < .13;
    const canopy = source.sourceMaterial === 1 && source.box.min[1] > 1.9 &&
      ((r > .45 && g < .20) || (r > .27 && r < .30));
    const post = source.sourceMaterial === 1 && near(source.box.min[1], 0) && s[1] > 2 && near(s[0], .10);
    const glass = source.sourceMaterial === 2 && r < .9;
    const shell = source.sourceMaterial === 0 && s[1] > 2;
    if (!(roof || canopy || post || glass || shell)) continue;
    const retained = parts.find(p => sameShape(source, p));
    assert(retained, short + ' original structural/glazing geometry'); preserved++;
    if (glass) {
      const material = result.materials[retained.material];
      assert.equal(material.texture, undefined, 'Glass must remain clean and flat');
      assert.deepEqual(material.color, source.color);
      assert.equal(material.alpha, source.alpha === 'BLEND' ? 'blend' : undefined);
    }
  }
  console.log(`${short}: ${(bytes.length / 1024).toFixed(2)} KB; ${points} points; ${json.textures.length} shared textures; ` +
    `${[row.w, row.d, row.h].join(' x ')}; floor 0; centred; entrance ${row.entrance.x},${row.entrance.z} +z; ${preserved} original structural/glass parts exact`);
}
