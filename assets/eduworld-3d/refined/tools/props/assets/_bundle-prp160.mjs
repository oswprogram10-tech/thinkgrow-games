import { originalLook } from './_bundle-prp160-source.mjs';
import { finish } from './_bundle-prp160-common.mjs';
import handTruck from './_bundle-prp160-hand-truck.mjs';
import forklift from './_bundle-prp160-forklift.mjs';

export default async function make(row) {
  const look = originalLook(row.short);
  (look.forklift ? forklift : handTruck)(row, look);
  return finish(row, look);
}
