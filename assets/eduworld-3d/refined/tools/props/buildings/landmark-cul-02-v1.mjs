import { materialsFor, sharedTexture, addGuggenheim, fitToRow } from './_bundle-bld417.mjs';
export default async function make(row) {
  const { materials, M } = materialsFor(0); addGuggenheim(M, row, 0, materials);
  fitToRow(row);
  return { materials, textures: [await sharedTexture()], bake: { strength: .15 } };
}
