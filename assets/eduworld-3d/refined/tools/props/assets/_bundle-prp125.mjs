import { makeBeanbag } from './_bundle-prp125-beanbag.mjs';
import { makeOttoman } from './_bundle-prp125-ottoman.mjs';

export default async function make(row) {
  if (row.short.includes('-beanbag-')) return makeBeanbag(row);
  if (row.short.includes('-ottoman-')) return makeOttoman(row);
  throw new Error(`Not a prp125 prop: ${row.short}`);
}
