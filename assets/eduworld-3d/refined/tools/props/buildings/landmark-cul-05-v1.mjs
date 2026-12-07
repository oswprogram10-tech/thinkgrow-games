import { materialsFor, sharedTexture, addLotus, fitToRow } from './_bundle-bld417.mjs';
export default async function make(row) {
  const { materials, M } = materialsFor(3); addLotus(M, row, 3, materials);
  fitToRow(row);
  return { materials, textures: [await sharedTexture()], bake: { strength: .15 } };
}
