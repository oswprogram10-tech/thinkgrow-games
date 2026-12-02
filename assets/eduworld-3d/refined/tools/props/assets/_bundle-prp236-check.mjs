import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { assetRow } from '../../build.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-prp236.mjs';
import { bounds, loadGlb, originalParts, SHORTS } from './_bundle-prp236-source.mjs';

const acceptedFoxHash = '870d3f25c0211103965feb7580f18e28b9f6b33725cc121a971c176829d8697f';
const colourParts = {
  'animals-forestanimal-003': [0, 29, 3, 25, 37, 38],
  'animals-forestanimal-002': [0, 36, 28, 32, 37, 38],
  'animals-forestanimal-001': [0, 26, 22, 27, 18],
};

for (const short of SHORTS) {
  const row = assetRow('model:ew3d-' + short), source = originalParts(short);
  const glb = loadGlb(fileURLToPath(new URL('../../../ew3d-' + short + '-v1.glb', import.meta.url)));
  const positionAccessors = new Set(glb.json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
  const points = [...positionAccessors].reduce((sum, index) => sum + glb.json.accessors[index].count, 0);
  const textures = glb.json.textures?.length || 0;
  assert(points <= 6000, `${short}: exceeds 6000 points`);
  assert(glb.bytes <= 300000, `${short}: exceeds 300 KB (decimal)`);
  assert(textures <= 6, `${short}: exceeds six textures`);
  const extent = bounds([...positionAccessors].flatMap((index) => glb.accessor(index)));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) assert(Math.abs(extent.size[k] - expected[k]) < 2e-7, `${short}: incorrect catalog dimension ${k}`);
  assert(Math.abs(extent.min[1]) < 1e-7, `${short}: floor must be y=0`);
  assert(Math.abs(extent.center[0]) < 1e-7 && Math.abs(extent.center[2]) < 1e-7, `${short}: model must be centered`);
  for (const [mi, partId] of colourParts[short].entries()) {
    const original = source.parts[partId].palette[0].color, material = glb.json.materials[mi].pbrMetallicRoughness.baseColorFactor;
    for (let k = 0; k < 3; k++) assert(Math.abs(original[k] - material[k]) < 1e-8, `${short}: source colour mismatch at material ${mi}`);
  }
  reset();
  await make(row);
  let worstPartError = 0, checkedParts = 0;
  for (const part of allParts()) if (part.sourcePart !== undefined) {
    const original = source.parts[part.sourcePart], actual = bounds(part.positions);
    for (let k = 0; k < 3; k++) {
      const sizeError = Math.abs(actual.size[k] - original.size[k]) / original.size[k];
      const centerError = Math.abs(actual.center[k] - original.center[k]) / original.size[k];
      worstPartError = Math.max(worstPartError, sizeError, centerError);
      assert(sizeError < 0.03 && centerError < 0.03, `${short}: part ${part.sourcePart} axis ${k} differs from its original bounds: ${JSON.stringify({ sizeError, centerError, original: { center: original.center, size: original.size }, actual })}`);
    }
    checkedParts++;
  }
  if (short.endsWith('-002')) assert.equal(glb.hash, acceptedFoxHash, 'Accepted fox changed');
  console.log(JSON.stringify({ short, bytes: glb.bytes, KB: +(glb.bytes / 1024).toFixed(2), points, textures,
    dimensionsW_D_H: [extent.size[0], extent.size[2], extent.size[1]].map((v) => +v.toFixed(7)),
    floor: extent.min[1], sizeLine: sizeCheck(row).line, checkedParts,
    maximumSourcePartBoundsErrorPercent: +(worstPartError * 100).toFixed(5),
    acceptedFoxUnchanged: short.endsWith('-002') ? true : undefined }));
}
