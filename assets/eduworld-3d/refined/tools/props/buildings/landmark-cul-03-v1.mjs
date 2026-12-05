import { materialsFor, sharedTexture, addPyramid, fitToRow } from './_bundle-bld417.mjs';
export default async function make(row) {
  const { materials, M } = materialsFor(1); addPyramid(M, row, 1, materials);
  fitToRow(row);
  return { materials, textures: [await sharedTexture()], bake: { strength: .15 } };
}
