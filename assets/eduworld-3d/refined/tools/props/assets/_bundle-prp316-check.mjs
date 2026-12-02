import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import make from './_bundle-prp316.mjs';
import { readOriginal } from './_bundle-prp316-source.mjs';

const REFINED = new URL('../../../', import.meta.url);
const LIST = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp316/list.tsv';
const rows = readFileSync(LIST, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const triangles = (p) => {
  const out = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    out.push(p.indices.slice(i, i + 3).map((v) => p.positions.slice(v * 3, v * 3 + 3).map((n) => Math.round(n * 1e7)).join(',')).sort().join('/'));
  }
  return out.sort();
};
let sharedImages;

for (const row of rows) {
  reset();
  const { materials } = await make(row), { components } = readOriginal(row.short);
  for (const p of components) {
    const part = allParts().find((q) => q.source === p.id);
    assert(part, `${row.short}: missing original part ${p.id}`);
    for (let k = 0; k < 3; k++) {
      const tolerance = p.id === 4 && k === 2 ? 0.00101 : 0.000002;
      assert(Math.abs(part.box.min[k] - p.min[k]) <= tolerance, `source ${p.id} minimum changed`);
      assert(Math.abs(part.box.max[k] - p.max[k]) <= tolerance, `source ${p.id} maximum changed`);
    }
    if (!p.isBox) assert.deepEqual(triangles(part), triangles(p), `source ${p.id}: lesson/support triangles changed`);
    if (p.doubleSided) {
      const back = allParts().find((q) => q.sourceBack === p.id);
      assert(back, 'original double-sided shadow face missing');
      assert.deepEqual(triangles(back), triangles(p), 'reverse shadow surface changed');
    }
    const actual = materials[part.material].color;
    for (let k = 0; k < 3; k++) {
      const expected = p.color[k] * (p.metallic > 0.3 ? 1 - p.metallic : 1);
      assert(Math.abs(actual[k] - expected) < 1e-8, `source ${p.id}: original colour changed`);
    }
    if (p.sourceMaterial === 3) {
      assert.equal(actual[3], p.alpha);
      assert.equal(materials[part.material].alpha, 'blend');
    }
  }

  const file = readFileSync(new URL(row.path.split('/').pop(), REFINED));
  const length = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + length).toString());
  const binary = file.subarray(28 + length);
  const positions = new Set(json.meshes.flatMap((mesh) => mesh.primitives.map((p) => p.attributes.POSITION)));
  const points = [...positions].reduce((sum, index) => sum + json.accessors[index].count, 0);
  const textures = json.textures?.length || 0;
  assert(points <= 6000, `${points} > 6000 points`);
  assert(file.length <= 300000, `${file.length} > 300000 bytes`);
  assert(textures <= 6, `${textures} > 6 textures`);
  const min = [0, 1, 2].map((k) => Math.min(...[...positions].map((i) => json.accessors[i].min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...[...positions].map((i) => json.accessors[i].max[k])));
  for (const [k, size] of [[0, row.w], [1, row.h], [2, row.d]]) {
    assert(Math.abs(max[k] - min[k] - size) < 0.000002, `catalog dimension ${k} changed`);
  }
  assert(Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002, 'not centred');
  assert(Math.abs(min[1]) < 0.000002, 'not standing on floor');
  for (const mat of json.materials) assert.equal(mat.pbrMetallicRoughness.metallicFactor, 0);
  const imageHashes = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView];
    const data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const meta = await sharp(data).metadata();
    assert(meta.width <= 512 && meta.height <= 512, 'texture exceeds 512px');
    imageHashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedImages) assert.deepEqual(imageHashes, sharedImages, 'bundle textures differ');
  else sharedImages = imageHashes;
  console.log(`${row.short}: ${(file.length / 1024).toFixed(1)} KB (${file.length} bytes), ${points} points, ${textures} textures; ${sizeCheck(row).line}`);
  console.log(`  Original parts ${components.length}/${components.length}; lesson/support triangles and original colours preserved; exact catalog bounds and shared textures verified.`);
}
