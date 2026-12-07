import { allParts } from '../../kit.mjs';
import { sourceOf, materialsOf } from './_bundle-prp133-materials.mjs';
import { frame, workshop, laboratory, compact } from './_bundle-prp133-geometry.mjs';

export default async function make(row) {
  const match = row.short.match(/-(00[123])-v1$/);
  if (!match) throw Error(`Unknown prp133 variant: ${row.short}`);
  const variant = Number(match[1]), lab = row.short.includes('-lab-island-');
  const source = sourceOf(row), look = await materialsOf(source);
  const structure = frame(row, source, variant, lab);
  if (lab) laboratory(row, structure, variant); else workshop(row, structure, variant);
  compact(allParts());
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the hard limit`);
  if (look.textures.length > 6) throw Error('prp133 texture budget exceeded');
  console.log(`prp133 ${row.short}: ${points} points, ${look.textures.length} textures; source RGB top/frame/oak ` +
    [source.top, source.frame, source.shelf].map(p => p.rgb.map(Math.round).join('/')).join(' | '));
  return { ...look, bake: { strength: .4, far: .21 } };
}
