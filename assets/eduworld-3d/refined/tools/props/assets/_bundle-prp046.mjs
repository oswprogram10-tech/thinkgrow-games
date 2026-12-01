import { allParts } from '../../kit.mjs';
import { bookshelf, cart } from './_bundle-prp046-geometry.mjs';
import { makeMaterials } from './_bundle-prp046-materials.mjs';

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  if (row.short.includes('bookshelf-divider')) bookshelf(row, variant);
  else if (row.short.includes('projector-cart')) cart(row, variant);
  else throw Error(`Unexpected bundle prp046 asset: ${row.short}`);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return makeMaterials(variant);
}
