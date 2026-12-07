import { source } from './_bundle-prp105-source.mjs';
import { materialsFor } from './_bundle-prp105-textures.mjs';
import { exactBounds } from './_bundle-prp105-geometry.mjs';
import { stepped, specimen, classDisplay } from './_bundle-prp105-display.mjs';
import { flags, flowers } from './_bundle-prp105-garland.mjs';

export default async function make(row) {
  const original = source(row.short), { materials, textures, ids } = await materialsFor(original);
  if (row.short.includes('collectiondisplay')) {
    if (row.short.endsWith('002')) stepped(row, ids);
    else if (row.short.endsWith('001')) specimen(row, ids);
    else classDisplay(row, ids);
  } else if (row.short.endsWith('002')) flowers(row, original, ids);
  else flags(row, original, ids, row.short.endsWith('003'));
  exactBounds(row);
  return { materials, textures, bake: { strength: 0.3, far: 0.16, floor: !row.short.includes('garland') } };
}
