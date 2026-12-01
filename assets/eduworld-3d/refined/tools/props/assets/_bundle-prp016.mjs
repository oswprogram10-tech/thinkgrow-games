import { stairs, brine, traffic, grain, emas, radar } from './_bundle-prp016-models.mjs';
import { exactSize, surfaces } from './_bundle-prp016-kit.mjs';

const makers = { 'fac-mf-516-v1': stairs, 'fac-mf-374-v1': brine, 'fac-mf-378-v1': traffic, 'fac-mf-363-v1': grain, 'fac-mf-501-v1': emas, 'fac-mf-395-v1': radar };
export default async function make(row) {
  const maker = makers[row.short];
  if (!maker) throw Error(`Unknown prp016 asset ${row.short}`);
  maker(row);
  exactSize(row);
  return surfaces();
}
