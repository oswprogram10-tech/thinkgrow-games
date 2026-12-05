import { materialsFor, sharedTexture, addHeydar, fitToRow } from './_bundle-bld417.mjs';
export default async function make(row) {
  const { materials, M } = materialsFor(2); addHeydar(M, row, 2, materials);
  fitToRow(row);
  return { materials, textures: [await sharedTexture()], bake: { strength: .15 } };
}
