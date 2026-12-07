import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';
import { readGlb, bounds, readOriginal } from './_bundle-prp310-geometry.mjs';

const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = [
  ['001', 1.4, 0.875, 0.8477], ['002', 1.4, 0.875, 0.8477], ['003', 1.4, 0.9, 0.9312],
];
for (const [variant, w, d, h] of rows) {
  const short = `prop-edu-stationmodule-${variant}`, glb = readGlb(join(refined, `ew3d-${short}-v1.glb`));
  const primitives = glb.json.meshes.flatMap(mesh => mesh.primitives);
  const points = primitives.reduce((sum, p) => sum + glb.json.accessors[p.attributes.POSITION].count, 0);
  const geometry = primitives.flatMap(p => glb.accessor(p.attributes.POSITION).flat()), b = bounds(geometry);
  assert(points <= 6000, `${short}: ${points} points`);
  assert(glb.bytes.length <= 300 * 1024, `${short}: ${glb.bytes.length} bytes`);
  assert((glb.json.textures?.length || 0) <= 6, `${short}: too many textures`);
  for (const [k, wanted] of [w, h, d].entries()) assert(Math.abs(b.size[k] - wanted) < 0.000001, `${short}: size ${b.size}`);
  assert(Math.abs(b.min[1]) < 0.000001 && Math.abs(b.center[0]) < 0.000001 && Math.abs(b.center[2]) < 0.000001, `${short}: floor/centering`);
  for (const image of glb.json.images) {
    const view = glb.json.bufferViews[image.bufferView];
    const metadata = await sharp(glb.binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512, `${short}: texture dimensions`);
  }
  for (const p of primitives) {
    assert(glb.accessor(p.attributes.NORMAL).flat().every(Number.isFinite), `${short}: non-finite normals`);
    assert(glb.accessor(p.indices).flat().every(index => index < glb.json.accessors[p.attributes.POSITION].count), `${short}: bad index`);
  }
  const source = readOriginal(short);
  for (const [name, piece] of [
    ['Original base colour', source.pieces.find(p => p.source === 0 && p.min[1] === 0)],
    ['Original ivory hull', source.pieces.find(p => p.source === 0 && p.size[0] > 0.6 && p.size[1] > 0.2)],
    ['Original grey metal · nonmetal compensation', source.pieces.find(p => p.source === 1 && p.size[1] > 0.5)],
  ]) {
    const material = glb.json.materials.find(m => m.name === name).pbrMetallicRoughness;
    const compensation = piece.metallic > 0.3 ? 1 - piece.metallic : 1;
    for (let k = 0; k < 3; k++) assert(Math.abs(material.baseColorFactor[k] - piece.color[k] * compensation) < 1e-8, `${short}: ${name} changed colour`);
  }
  console.log(`${short}: ${(glb.bytes.length / 1024).toFixed(1)} KB; ${points} points; ${glb.json.textures.length} textures; ${b.size[0].toFixed(4)} x ${b.size[2].toFixed(4)} x ${b.size[1].toFixed(4)}; floor ${b.min[1].toFixed(6)}; centred`);
}
